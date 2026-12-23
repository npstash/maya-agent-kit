"""Run gh, or git against GitHub, with the token of a vault system.

    run.sh --vault VAULT --system NAME [--vault-start FOLDER] gh ARGS ...
    run.sh --vault VAULT --system NAME [--vault-start FOLDER] git ARGS ...

The command runs in the working folder and gives its exit code. The search for the vault starts in FOLDER, else in
the working folder. Only the command gets the token: in the
variable GH_TOKEN of its environment. The token never goes to a command line, a file or the output.
"""
from __future__ import annotations

import argparse
import enum
import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

from maya_creds import CredentialStore, CredentialStoreError, CredentialStoreFactory

TOKEN_KEY = "token"

# git asks only gh for the login, and gh gives the token of GH_TOKEN. The addresses of SSH remotes become HTTPS.
GIT_OPTIONS: tuple[str, ...] = (
    "-c", "credential.helper=",
    "-c", "credential.helper=!gh auth git-credential",
    "-c", "url.https://github.com/.insteadOf=git@github.com:",
    "-c", "url.https://github.com/.insteadOf=ssh://git@github.com/",
)


class Program(enum.StrEnum):
    GH = "gh"
    GIT = "git"


@dataclass(frozen=True)
class Arguments:
    vault: str
    system: str
    vault_start: Path
    program: Program
    rest: tuple[str, ...]


def parse(argv: list[str]) -> Arguments:
    parser = argparse.ArgumentParser(prog="github", description="Run gh, or git against GitHub, with the token "
                                     "of a vault system.")
    parser.add_argument("--vault", metavar="NAME", required=True, help="the name of the vault, e.g. vault-example")
    parser.add_argument("--system", metavar="NAME", required=True, help="the exact name of the GitHub system")
    parser.add_argument("--vault-start", metavar="FOLDER", type=Path, default=None,
                        help="the folder where the search for vaults/<vault> starts (default: the working folder)")
    parser.add_argument("program", type=Program, choices=list(Program), help="the program to run")
    parser.add_argument("rest", nargs=argparse.REMAINDER, metavar="ARGS", help="the arguments of the program")
    values = parser.parse_args(args=argv)
    vault_start: Path = values.vault_start if values.vault_start is not None else Path.cwd()
    return Arguments(vault=values.vault, system=values.system, vault_start=vault_start, program=values.program,
                     rest=tuple(values.rest))


def command_line(program: Program, rest: tuple[str, ...]) -> list[str]:
    options = GIT_OPTIONS if program is Program.GIT else ()
    return [program.value, *options, *rest]


def program_environment(token: str) -> dict[str, str]:
    """The environment of the program. git must not read the configuration of the user and of the computer: it can
    change the HTTPS addresses to SSH."""
    return {**os.environ, "GH_TOKEN": token, "GIT_TERMINAL_PROMPT": "0",
            "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"}


def default_store(vault_start: Path) -> CredentialStore:
    """The default store. Its vault source takes the working folder at its start as the start of the search, so the
    store is made in `vault_start`. The working folder then goes back."""
    previous = Path.cwd()
    os.chdir(vault_start)
    try:
        return CredentialStoreFactory.default()
    finally:
        os.chdir(previous)


def run(store: CredentialStore, arguments: Arguments) -> int:
    with store.preload() as preload:
        preload.read(vault=arguments.vault, system=arguments.system, key=TOKEN_KEY)
    token = store.get_secret(vault=arguments.vault, system=arguments.system, key=TOKEN_KEY)
    command = command_line(program=arguments.program, rest=arguments.rest)
    return subprocess.run(args=command, env=program_environment(token=token), check=False).returncode


def main(argv: list[str]) -> int:
    arguments = parse(argv=argv)
    try:
        return run(store=default_store(vault_start=arguments.vault_start), arguments=arguments)
    except (CredentialStoreError, OSError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main(argv=sys.argv[1:]))
