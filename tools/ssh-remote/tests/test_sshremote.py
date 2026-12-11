"""Tests of sshremote.py with the fake credential store of maya-auth and a fake SSH connection.

A process has one credential store: the session fixture `store` makes it, and each test uses it.
"""
import io
from pathlib import Path
from typing import cast

import paramiko
import pytest
from maya_auth import CredentialStore, CredentialStoreFactory, FakeSecret, FakeSystem, SecretNotFoundError

import sshremote as sr

VAULT = "vault-example"
URLS: dict[str, str] = {
    "NUC15 SSH in LAN": "ssh://192.168.100.209",
    "ZOTAC2 SSH in LAN": "ssh://zotac:2222",
    "BAD SSH": "https://bad",
    "TWO SSH a": "ssh://a",
    "TWO SSH b": "ssh://b",
}
SECRETS: dict[str, dict[str, str]] = {
    "NUC15 SSH in LAN": {"username": "nestor", "password": "ssh-pw"},
    "NUC15 SUDO": {"username": "nestor", "password": "sudo-pw"},
    "ZOTAC2 SSH in LAN": {"username": "nestor", "password": ""},
    "BAD SSH": {"username": "nestor", "password": "pw"},
}


@pytest.fixture(scope="session")
def store() -> CredentialStore:
    """The one credential store of the test process: the fake preset with the systems of URLS and SECRETS."""
    return CredentialStoreFactory.fake(
        secrets=[FakeSecret(vault=VAULT, system=system, key=key, value=value)
                 for system, secrets in SECRETS.items() for key, value in secrets.items()],
        systems=[FakeSystem(vault=VAULT, system=system, url=url) for system, url in URLS.items()])


NUC = ("NUC15 SSH in LAN", "NUC15 SUDO")


class FakeChannel:
    def __init__(self, result: tuple[bytes, bytes, int]) -> None:
        self.out, self.err, self.status = result
        self.command: str | None = None
        self.stdin = b""
        self.closed_write = False

    def exec_command(self, command: str) -> None:
        self.command = command

    def sendall(self, data: bytes) -> None:
        self.stdin += data

    def shutdown_write(self) -> None:
        self.closed_write = True

    def recv_ready(self) -> bool:
        return bool(self.out)

    def recv(self, n: int) -> bytes:
        data, self.out = self.out[:n], self.out[n:]
        return data

    def recv_stderr_ready(self) -> bool:
        return bool(self.err)

    def recv_stderr(self, n: int) -> bytes:
        data, self.err = self.err[:n], self.err[n:]
        return data

    def exit_status_ready(self) -> bool:
        return True

    def recv_exit_status(self) -> int:
        return self.status

    def close(self) -> None:
        pass


class FakeClient:
    """Each new channel gives the next (stdout, stderr, status) of `results`."""

    def __init__(self, *results: tuple[bytes, bytes, int]) -> None:
        self.results = list(results)
        self.channels: list[FakeChannel] = []

    def get_transport(self) -> "FakeClient":
        return self

    def open_session(self) -> FakeChannel:
        self.channels.append(FakeChannel(self.results.pop(0)))
        return self.channels[-1]


def as_ssh(client: FakeClient) -> paramiko.SSHClient:
    """The fake in the place of a real client."""
    return cast(paramiko.SSHClient, client)


def test_resolve_takes_the_exact_system_names(store: CredentialStore) -> None:
    assert sr.resolve(store, VAULT, *NUC) == sr.Target(VAULT, "NUC15 SSH in LAN", "NUC15 SUDO", "192.168.100.209", 22)
    assert sr.resolve(store, VAULT, "ZOTAC2 SSH in LAN") == sr.Target(VAULT, "ZOTAC2 SSH in LAN", None, "zotac", 2222)
    t = sr.resolve(store, VAULT, "TWO SSH b", "NUC15 SUDO")
    assert (t.ssh_system, t.sudo_system, t.hostname) == ("TWO SSH b", "NUC15 SUDO", "b")


def test_resolve_errors(store: CredentialStore) -> None:
    with pytest.raises(SecretNotFoundError, match="the system 'NUC15' in the vault"):
        sr.resolve(store, VAULT, "NUC15")                          # no search by prefix
    with pytest.raises(sr.RemoteError, match="needs a url ssh://"):
        sr.resolve(store, VAULT, "BAD SSH")
    with pytest.raises(SecretNotFoundError, match="the system 'nope' in the vault"):
        sr.resolve(store, VAULT, "NUC15 SSH in LAN", sudo_system="nope")
    with pytest.raises(sr.RemoteError, match="needs a url ssh://"):
        sr.resolve(store, VAULT, "NUC15 SUDO")                     # a system without a url


def test_the_tool_has_no_hosts_command(store: CredentialStore) -> None:
    with pytest.raises(SystemExit):
        sr.main(["--vault", VAULT, "hosts"], store=store)


def test_a_blank_password_is_an_error(store: CredentialStore) -> None:
    with pytest.raises(sr.RemoteError, match="has no password"):
        sr._login(store, VAULT, "ZOTAC2 SSH in LAN")


def test_connect_rejects_unknown_host_keys_and_uses_only_the_password(store: CredentialStore, monkeypatch: pytest.MonkeyPatch) -> None:
    seen: dict[str, object] = {}

    class Client:
        def load_system_host_keys(self) -> None:
            seen["known_hosts"] = True

        def set_missing_host_key_policy(self, policy: object) -> None:
            seen["policy"] = policy

        def connect(self, host: str, port: int, **kw: object) -> None:
            seen.update(host=host, port=port, **kw)

    monkeypatch.setattr(paramiko, "SSHClient", Client)
    sr.connect(store, sr.resolve(store, VAULT, *NUC))
    assert isinstance(seen["policy"], paramiko.RejectPolicy) and seen["known_hosts"]
    assert (seen["host"], seen["username"], seen["password"]) == ("192.168.100.209", "nestor", "ssh-pw")
    assert seen["look_for_keys"] is False and seen["allow_agent"] is False


def test_an_unknown_host_key_gives_the_command_for_the_user(store: CredentialStore, monkeypatch: pytest.MonkeyPatch) -> None:
    class Client:
        def load_system_host_keys(self) -> None: ...

        def set_missing_host_key_policy(self, policy: object) -> None: ...

        def close(self) -> None: ...

        def connect(self, *a: object, **kw: object) -> None:
            raise paramiko.SSHException("Server '192.168.100.209' not found in known_hosts")

    monkeypatch.setattr(paramiko, "SSHClient", Client)
    with pytest.raises(sr.RemoteError, match=r"ssh -p 22 nestor@192\.168\.100\.209") as e:
        sr.connect(store, sr.resolve(store, VAULT, *NUC))
    assert "ssh-pw" not in str(e.value)


def test_exec_without_sudo(store: CredentialStore) -> None:
    client, out, err = FakeClient((b"hi\n", b"warn\n", 3)), io.BytesIO(), io.BytesIO()
    assert sr.run_command(store, as_ssh(client), sr.resolve(store, VAULT, *NUC), "echo hi", False, out, err) == 3
    assert (out.getvalue(), err.getvalue()) == (b"hi\n", b"warn\n")
    assert client.channels[0].command == "echo hi" and client.channels[0].stdin == b""


def test_sudo_sends_the_password_on_stdin_only_if_sudo_asks(store: CredentialStore) -> None:
    client, out = FakeClient((b"", b"a password is required\n", 1), (b"0\n", b"", 0)), io.BytesIO()
    assert sr.run_command(store, as_ssh(client), sr.resolve(store, VAULT, *NUC), "id -u", True, out, io.BytesIO()) == 0
    probe, run = client.channels
    assert probe.command == "sudo -n -- sh -c true" and probe.stdin == b""
    assert run.command == "sudo -k -S -p '' -- sh -c 'id -u'"
    assert run.stdin == b"sudo-pw\n" and run.closed_write
    assert out.getvalue() == b"0\n"
    assert "sudo-pw" not in probe.command + run.command


def test_sudo_without_a_password_prompt_sends_no_password(store: CredentialStore) -> None:
    client = FakeClient((b"", b"", 0), (b"0\n", b"", 0))
    sr.run_command(store, as_ssh(client), sr.resolve(store, VAULT, *NUC), "id -u", True, io.BytesIO(), io.BytesIO())
    assert (client.channels[1].command or "").startswith("sudo -n ") and client.channels[1].stdin == b""


def test_sudo_needs_a_sudo_system(store: CredentialStore) -> None:
    with pytest.raises(sr.RemoteError, match="--sudo needs --sudo-system"):
        sr.run_command(store, as_ssh(FakeClient()), sr.resolve(store, VAULT, "ZOTAC2 SSH in LAN"), "id", True, io.BytesIO(), io.BytesIO())


def test_upload_with_sudo_goes_through_a_temporary_file(store: CredentialStore, tmp_path: Path) -> None:
    calls: list[tuple[str, str]] = []

    class Sftp:
        def put(self, local: str, remote: str) -> None:
            calls.append(("put", remote))

        def remove(self, remote: str) -> None:
            calls.append(("remove", remote))

        def close(self) -> None:
            pass

    client = FakeClient((b"", b"", 0), (b"", b"", 0))
    setattr(client, "open_sftp", Sftp)
    target = sr.resolve(store, VAULT, *NUC)
    assert sr.upload(store, as_ssh(client), target, tmp_path / "f", "/etc/x y", True, io.BytesIO()) == 0
    tmp = calls[0][1]
    assert calls == [("put", tmp), ("remove", tmp)]
    assert client.channels[1].command == f"sudo -n -- sh -c 'cat {tmp} > '\"'\"'/etc/x y'\"'\"''"


def test_exec_cli_joins_the_arguments(store: CredentialStore, monkeypatch: pytest.MonkeyPatch) -> None:
    seen: dict[str, object] = {}

    class Client(FakeClient):
        def close(self) -> None:
            pass

    monkeypatch.setattr(sr, "connect", lambda store, target: Client())
    def run_stub(s: object, c: object, t: object, cmd: str, sudo: bool, out: object, err: object) -> int:
        seen.update(cmd=cmd, sudo=sudo)
        return 5

    monkeypatch.setattr(sr, "run_command", run_stub)

    def run(*a: str) -> int:
        return sr.main(["--vault", VAULT, "exec", "--system", NUC[0], *a], store=store)

    assert run("--sudo", "--sudo-system", NUC[1], "--", "ls", "-l", "a b") == 5
    assert seen == {"cmd": "ls -l 'a b'", "sudo": True}
    run("--", "ls | wc -l")
    assert seen["cmd"] == "ls | wc -l"


def test_errors_go_to_stderr_with_exit_code_1(store: CredentialStore, capsys: pytest.CaptureFixture[str]) -> None:
    assert sr.main(["--vault", VAULT, "exec", "--system", "X", "--", "ls"], store=store) == 1
    assert f"error: no source gives the system 'X' in the vault '{VAULT}'" in capsys.readouterr().err


def test_sudo_needs_the_sudo_system_option(store: CredentialStore, capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit):
        sr.main(["--vault", VAULT, "exec", "--system", NUC[0], "--sudo", "--", "ls"], store=store)
    assert "--sudo needs --sudo-system NAME" in capsys.readouterr().err
    with pytest.raises(SystemExit):
        sr.main(["--vault", VAULT, "exec", "NUC15", "--", "ls"], store=store)   # --system is required


def test_the_vault_has_no_default(store: CredentialStore, capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit):
        sr.main(["exec", "--system", NUC[0], "--", "ls"], store=store)
    assert "the following arguments are required: --vault" in capsys.readouterr().err
    with pytest.raises(SystemExit):
        sr.main(["--vault-home", "vaults/vault-example", "exec", "--system", NUC[0], "--", "ls"], store=store)
