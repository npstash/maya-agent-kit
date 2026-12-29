"""Run gh, or git against GitHub, with the token of a vault system.

    run.sh --vault VAULT --system NAME [--vault-start FOLDER] gh ARGS ...
    run.sh --vault VAULT --system NAME [--vault-start FOLDER] git ARGS ...

The command runs in the working folder and gives its exit code. The search for the vault starts in FOLDER, else in
the working folder. Only the command gets the token: in the
variable GH_TOKEN of its environment. The token never goes to a command line, a file or the output.

A forced `git push` does not start when the new head has no common history with the branch on the remote.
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


# The options of git and of `git push` that take their value from the next argument.
GIT_OPTIONS_WITH_VALUE: frozenset[str] = frozenset({"-C", "-c", "--git-dir", "--work-tree", "--namespace"})
PUSH_OPTIONS_WITH_VALUE: frozenset[str] = frozenset({"-o", "--push-option", "--repo", "--receive-pack", "--exec"})
FORCE_OPTIONS: tuple[str, ...] = ("--force", "--force-with-lease", "--force-if-includes")
DEFAULT_REMOTE = "origin"
HEAD = "HEAD"
BRANCH_PREFIX = "refs/heads/"
# The exit code of `git merge-base` when the two commits have no common ancestor.
NO_MERGE_BASE = 1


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


@dataclass(frozen=True)
class Push:
    """A `git push` command line: the options of git before `push`, and the arguments of the push."""
    git_options: tuple[str, ...]
    forced: bool
    remote: str
    refspecs: tuple[str, ...]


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


def is_force_option(option: str) -> bool:
    if option.startswith("--"):
        return option.split("=")[0] in FORCE_OPTIONS
    return "f" in option


def parse_push(rest: tuple[str, ...]) -> Push | None:
    """The push of a git command line. None for each other git command."""
    git_options: list[str] = []
    position = 0
    while position < len(rest) and rest[position].startswith("-"):
        size = 2 if rest[position] in GIT_OPTIONS_WITH_VALUE else 1
        git_options.extend(rest[position:position + size])
        position += size
    if position >= len(rest) or rest[position] != "push":
        return None
    forced = False
    names: list[str] = []
    position += 1
    while position < len(rest):
        argument = rest[position]
        position += 2 if argument in PUSH_OPTIONS_WITH_VALUE else 1
        if not argument.startswith("-"):
            names.append(argument)
        elif is_force_option(option=argument):
            forced = True
    remote = names[0] if names else DEFAULT_REMOTE
    return Push(git_options=tuple(git_options), forced=forced, remote=remote, refspecs=tuple(names[1:]) or (HEAD,))


def git_output(git_options: tuple[str, ...], arguments: tuple[str, ...],
               environment: dict[str, str]) -> subprocess.CompletedProcess[str]:
    command = command_line(program=Program.GIT, rest=(*git_options, *arguments))
    return subprocess.run(args=command, env=environment, check=False, capture_output=True, text=True)


def unrelated_forced_push(rest: tuple[str, ...], environment: dict[str, str]) -> str | None:
    """The reason to refuse a git command: a forced push of a head that has no common history with the branch on
    the remote. Such a push closes an open pull request of the branch. None for each other command."""
    push = parse_push(rest=rest)
    if push is None:
        return None
    for refspec in push.refspecs:
        if not (push.forced or refspec.startswith("+")):
            continue
        source, separator, target = refspec.removeprefix("+").partition(":")
        if not separator:
            target = source
        if target == HEAD:
            branch = git_output(git_options=push.git_options, arguments=("symbolic-ref", "--short", "-q", HEAD),
                                environment=environment)
            target = branch.stdout.strip()
        if not source or not target:
            continue
        reference = target if target.startswith("refs/") else f"{BRANCH_PREFIX}{target}"
        listed = git_output(git_options=push.git_options, arguments=("ls-remote", push.remote, reference),
                            environment=environment)
        remote_head = listed.stdout.split(maxsplit=1)[0] if listed.stdout.strip() else ""
        if listed.returncode != 0 or not remote_head:
            continue
        base = git_output(git_options=push.git_options, arguments=("merge-base", source, remote_head),
                          environment=environment)
        if base.returncode == NO_MERGE_BASE:
            return (f"error: the forced push does not start: {source} has no common history with {reference} on "
                    f"{push.remote} ({remote_head[:10]}). In a shallow clone, fetch more history.")
    return None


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
    environment = program_environment(token=token)
    if arguments.program is Program.GIT:
        reason = unrelated_forced_push(rest=arguments.rest, environment=environment)
        if reason is not None:
            print(reason, file=sys.stderr)
            return 1
    return subprocess.run(args=command, env=environment, check=False).returncode


def main(argv: list[str]) -> int:
    arguments = parse(argv=argv)
    try:
        return run(store=default_store(vault_start=arguments.vault_start), arguments=arguments)
    except (CredentialStoreError, OSError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main(argv=sys.argv[1:]))
