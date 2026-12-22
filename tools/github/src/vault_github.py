"""Run gh, or git against GitHub, with the token of a vault system.

    run.sh --vault VAULT --system NAME gh ARGS ...
    run.sh --vault VAULT --system NAME git ARGS ...

The command runs in the working folder and gives its exit code. Only the command gets the token: in the
variable GH_TOKEN of its environment. The token never goes to a command line, a file or the output.
"""
from __future__ import annotations

import argparse
import enum
import os
import subprocess
import sys
from dataclasses import dataclass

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
    program: Program
    rest: tuple[str, ...]


def parse(argv: list[str]) -> Arguments:
    parser = argparse.ArgumentParser(prog="github", description="Run gh, or git against GitHub, with the token "
                                     "of a vault system.")
    parser.add_argument("--vault", metavar="NAME", required=True, help="the name of the vault, e.g. vault-example")
    parser.add_argument("--system", metavar="NAME", required=True, help="the exact name of the GitHub system")
    parser.add_argument("program", type=Program, choices=list(Program), help="the program to run")
    parser.add_argument("rest", nargs=argparse.REMAINDER, metavar="ARGS", help="the arguments of the program")
    values = parser.parse_args(args=argv)
    return Arguments(vault=values.vault, system=values.system, program=values.program, rest=tuple(values.rest))


def command_line(program: Program, rest: tuple[str, ...]) -> list[str]:
    options = GIT_OPTIONS if program is Program.GIT else ()
    return [program.value, *options, *rest]


def program_environment(token: str) -> dict[str, str]:
    """The environment of the program. git must not read the configuration of the user and of the computer: it can
    change the HTTPS addresses to SSH."""
    return {**os.environ, "GH_TOKEN": token, "GIT_TERMINAL_PROMPT": "0",
            "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"}


def run(store: CredentialStore, arguments: Arguments) -> int:
    with store.preload() as preload:
        preload.read(vault=arguments.vault, system=arguments.system, key=TOKEN_KEY)
    token = store.get_secret(vault=arguments.vault, system=arguments.system, key=TOKEN_KEY)
    command = command_line(program=arguments.program, rest=arguments.rest)
    return subprocess.run(args=command, env=program_environment(token=token), check=False).returncode


def main(argv: list[str]) -> int:
    arguments = parse(argv=argv)
    try:
        return run(store=CredentialStoreFactory.default(), arguments=arguments)
    except (CredentialStoreError, OSError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main(argv=sys.argv[1:]))
