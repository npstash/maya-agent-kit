"""Run commands on remote Linux machines over SSH, with the credentials from the vault.

The passwords go from the vault to paramiko and to the stdin of sudo. They never go to a
command line, an environment variable, a file or the output.

    run.sh --vault VAULT exec --system NAME [--sudo --sudo-system NAME] -- CMD ...
    run.sh --vault VAULT upload --system NAME LOCAL REMOTE [--sudo --sudo-system NAME]
    run.sh --vault VAULT download --system NAME REMOTE LOCAL

The user gives the exact vault and system names. The tool does not search the vault for them.
The credentials come from the credential store of maya-creds. A process has one store.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import shlex
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol
from urllib.parse import urlsplit

import paramiko
from maya_creds import CredentialStore, CredentialStoreError, CredentialStoreFactory

CONNECT_TIMEOUT = 15     # seconds
FINGERPRINT_KEY = "host_key_fingerprint"   # the secret of the SSH system with the SHA256 fingerprint of the host key
POLL = 0.05              # seconds between reads of a channel


class ByteSink(Protocol):
    """Where the output of a remote command goes, e.g. sys.stdout.buffer."""

    def write(self, data: bytes, /) -> object: ...


class RemoteError(RuntimeError):
    pass


@dataclass(frozen=True)
class Target:
    """The vault and the vault systems of one host. No secrets."""

    vault: str
    ssh_system: str
    sudo_system: str | None
    hostname: str
    port: int


def parse_url(system: str, url: str | None) -> tuple[str, int]:
    parts = urlsplit(url or "")
    if parts.scheme != "ssh" or not parts.hostname:
        raise RemoteError(f"system {system!r} needs a url ssh://HOST[:PORT], not {url!r}")
    return parts.hostname, parts.port or 22


def resolve(store: CredentialStore, vault: str, system: str, sudo_system: str | None = None) -> Target:
    """The target of the SSH system `system` in the vault `vault`. The names must be exact."""
    url = store.get_credential(vault=vault, system=system).url
    if sudo_system is not None:
        store.get_credential(vault=vault, system=sudo_system)
    hostname, port = parse_url(system, url)
    return Target(vault, system, sudo_system, hostname, port)


def _login(store: CredentialStore, vault: str, system: str) -> tuple[str, str]:
    secrets = store.get_credential(vault=vault, system=system).secrets
    for key in ("username", "password"):
        if not secrets.get(key):
            raise RemoteError(f"system {system!r} has no {key}; add it to the vault")
    return secrets["username"], secrets["password"]


def _expected_fingerprint(store: CredentialStore, vault: str, system: str) -> str:
    fingerprint = store.get_credential(vault=vault, system=system).secrets.get(FINGERPRINT_KEY, "").strip()
    if not fingerprint:
        raise RemoteError(f"system {system!r} has no {FINGERPRINT_KEY}; add the SHA256 fingerprint of the "
                          "host key to the vault")
    return fingerprint


def fingerprint(key: paramiko.PKey) -> str:
    """The SHA256 fingerprint of a host key, as ssh-keygen -l shows it."""
    digest = base64.b64encode(hashlib.sha256(key.asbytes()).digest()).decode("ascii").rstrip("=")
    return f"SHA256:{digest}"


class HostKeyMismatch(paramiko.SSHException):
    """The host key of the server does not have the fingerprint of the vault."""


class FingerprintPolicy(paramiko.MissingHostKeyPolicy):
    """Accept only the host key with the fingerprint of the vault."""

    def __init__(self, expected: str) -> None:
        self.expected = expected

    def missing_host_key(self, client: paramiko.SSHClient, hostname: str, key: paramiko.PKey) -> None:
        actual = fingerprint(key=key)
        if actual != self.expected:
            raise HostKeyMismatch(f"the {key.get_name()} host key has the fingerprint {actual}, "
                                  f"not {self.expected} of the vault")


def connect(store: CredentialStore, target: Target) -> paramiko.SSHClient:
    """Log in with the password. Accept only the host key with the fingerprint of the SSH system."""
    user, password = _login(store, target.vault, target.ssh_system)
    expected = _expected_fingerprint(store=store, vault=target.vault, system=target.ssh_system)
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(FingerprintPolicy(expected=expected))
    try:
        client.connect(target.hostname, target.port, username=user, password=password,
                       look_for_keys=False, allow_agent=False, timeout=CONNECT_TIMEOUT)
    except paramiko.SSHException as exc:
        client.close()
        raise RemoteError(f"{target.hostname}: {exc}") from None
    except OSError as exc:
        client.close()
        raise RemoteError(f"{target.hostname}:{target.port}: {exc}") from None
    return client


def _drain(channel: paramiko.Channel, out: ByteSink, err: ByteSink) -> int:
    """Copy stdout and stderr of the channel until the command stops. Return the exit status."""
    while True:
        busy = False
        if channel.recv_ready():
            out.write(channel.recv(32768)); busy = True
        if channel.recv_stderr_ready():
            err.write(channel.recv_stderr(32768)); busy = True
        if channel.exit_status_ready() and not channel.recv_ready() and not channel.recv_stderr_ready():
            status: int = channel.recv_exit_status()
            return status
        if not busy:
            time.sleep(POLL)


def _run(client: paramiko.SSHClient, command: str, out: ByteSink, err: ByteSink, stdin: bytes = b"") -> int:
    transport = client.get_transport()
    if transport is None:
        raise RemoteError("the SSH connection is closed")
    channel = transport.open_session()
    try:
        channel.exec_command(command)
        if stdin:
            channel.sendall(stdin)
        channel.shutdown_write()
        return _drain(channel, out, err)
    finally:
        channel.close()


class _Sink:
    def write(self, data: bytes) -> None:
        pass


def sudo_command(command: str, with_password: bool) -> str:
    """sudo to root. -k makes sudo always read the password from stdin."""
    flags = "-k -S -p ''" if with_password else "-n"
    return f"sudo {flags} -- sh -c {shlex.quote(command)}"


def run_command(store: CredentialStore, client: paramiko.SSHClient, target: Target, command: str,
                sudo: bool, out: ByteSink, err: ByteSink) -> int:
    if not sudo:
        return _run(client, command, out, err)
    if not target.sudo_system:
        raise RemoteError("--sudo needs --sudo-system NAME")
    # sudo asks for the password of the SSH user; the SUDO system holds it.
    _, password = _login(store, target.vault, target.sudo_system)
    # Send the password only if sudo asks for it. Else it would go to the stdin of the command.
    if _run(client, sudo_command("true", False), _Sink(), _Sink()) == 0:
        return _run(client, sudo_command(command, False), out, err)
    return _run(client, sudo_command(command, True), out, err, (password + "\n").encode())


def upload(store: CredentialStore, client: paramiko.SSHClient, target: Target, local: Path, remote: str,
           sudo: bool, err: ByteSink) -> int:
    sftp = client.open_sftp()
    try:
        if not sudo:
            sftp.put(str(local), remote)
            return 0
        tmp = f"/tmp/ssh-remote-{time.time_ns()}"
        sftp.put(str(local), tmp)
        try:
            # cat keeps the owner and the mode of an existing file.
            return run_command(store, client, target, f"cat {shlex.quote(tmp)} > {shlex.quote(remote)}",
                               True, _Sink(), err)
        finally:
            sftp.remove(tmp)
    finally:
        sftp.close()


def download(client: paramiko.SSHClient, remote: str, local: Path) -> int:
    sftp = client.open_sftp()
    try:
        sftp.get(remote, str(local))
    finally:
        sftp.close()
    return 0


def main(argv: list[str] | None = None, store: CredentialStore | None = None) -> int:
    """The CLI. Without `store`, make the store of the process with CredentialStoreFactory.default()."""
    ap = argparse.ArgumentParser(prog="ssh-remote", description="Remote Linux machines over SSH, "
                                 "with the credentials from the vault.")
    ap.add_argument("--vault", metavar="NAME", required=True, help="the name of the vault, e.g. vault-main")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def host_parser(name: str, help: str) -> argparse.ArgumentParser:
        p = sub.add_parser(name, help=help)
        p.add_argument("--system", required=True, help="the exact name of the SSH system")
        p.add_argument("--sudo-system", help="the exact name of the sudo system; --sudo needs it")
        return p

    p = host_parser("exec", "run a command; the exit code is that of the command")
    p.add_argument("--sudo", action="store_true")
    p = host_parser("upload", "copy a local file to the host")
    p.add_argument("local", type=Path)
    p.add_argument("remote")
    p.add_argument("--sudo", action="store_true")
    p = host_parser("download", "copy a file from the host")
    p.add_argument("remote")
    p.add_argument("local", type=Path)
    argv = sys.argv[1:] if argv is None else argv
    split = argv.index("--") if "--" in argv else len(argv)
    argv, command = argv[:split], argv[split + 1:]     # the command of exec follows --
    a = ap.parse_args(argv)

    if (a.cmd == "exec") != bool(command):
        ap.error("give a command after -- only to exec")
    if getattr(a, "sudo", False) and not a.sudo_system:
        ap.error("--sudo needs --sudo-system NAME")
    try:
        store = store if store is not None else CredentialStoreFactory.default()
        target = resolve(store, a.vault, a.system, a.sudo_system)
        client = connect(store, target)
        try:
            if a.cmd == "exec":
                cmd = command[0] if len(command) == 1 else shlex.join(command)
                return run_command(store, client, target, cmd, a.sudo,
                                   sys.stdout.buffer, sys.stderr.buffer)
            if a.cmd == "upload":
                return upload(store, client, target, a.local, a.remote, a.sudo, sys.stderr.buffer)
            return download(client, a.remote, a.local)
        finally:
            client.close()
    except (RemoteError, CredentialStoreError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
