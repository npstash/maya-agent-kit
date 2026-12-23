"""Tests of vault_github.py with the fake credential store of maya-creds and a program `gh` that records its call.

A process has one credential store and one preload: the module fixture `calls` makes them.
"""
import os
import subprocess
import sys
from pathlib import Path

import pytest
from maya_creds import CredentialStore, CredentialStoreFactory, FakeSecret
from maya_creds.testing import make_vault

import vault_github as vg

VAULT = "vault-example"
SYSTEM = "GitHub example"
TOKEN = "token-of-the-fake"
SCRIPT = Path(vg.__file__)
RECORDER = """#!/bin/sh
printf '%s\\n' "$GH_TOKEN" "$GIT_TERMINAL_PROMPT" "$PWD" "$@" > "$RECORD"
exit 3
"""


@pytest.fixture(scope="session")
def store() -> CredentialStore:
    return CredentialStoreFactory.fake(secrets=[FakeSecret(vault=VAULT, system=SYSTEM, key="token", value=TOKEN)])


def test_gh_gets_the_token_only_in_its_environment(store: CredentialStore, tmp_path: Path,
                                                   monkeypatch: pytest.MonkeyPatch,
                                                   capfd: pytest.CaptureFixture[str]) -> None:
    program = tmp_path / "gh"
    program.write_text(RECORDER, encoding="utf-8")
    program.chmod(0o755)
    record = tmp_path / "record"
    monkeypatch.setenv(name="PATH", value=f"{tmp_path}{os.pathsep}{os.environ['PATH']}")
    monkeypatch.setenv(name="RECORD", value=str(record))
    monkeypatch.chdir(tmp_path)

    arguments = vg.parse(argv=["--vault", VAULT, "--system", SYSTEM, "gh", "pr", "list", "--json", "title"])
    code = vg.run(store=store, arguments=arguments)

    assert code == 3
    assert record.read_text(encoding="utf-8").splitlines() == [TOKEN, "0", str(tmp_path), "pr", "list", "--json", "title"]
    assert "GH_TOKEN" not in os.environ
    output = capfd.readouterr()
    assert TOKEN not in output.out + output.err


@pytest.mark.parametrize("remote", ["git@github.com:owner/name.git", "ssh://git@github.com/owner/name.git",
                                    "https://github.com/owner/name.git"])
def test_git_uses_https_for_each_address_of_github(remote: str, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # A user can have the opposite change of the addresses in the own configuration.
    monkeypatch.setenv(name="HOME", value=str(tmp_path))
    monkeypatch.delenv(name="GIT_CONFIG_GLOBAL", raising=False)
    subprocess.run(args=["git", "config", "--global", "url.git@github.com:.insteadOf", "https://github.com/"], check=True)
    subprocess.run(args=["git", "init", "--quiet", str(tmp_path)], check=True)
    subprocess.run(args=["git", "-C", str(tmp_path), "remote", "add", "origin", remote], check=True)
    command = vg.command_line(program=vg.Program.GIT, rest=("-C", str(tmp_path), "ls-remote", "--get-url", "origin"))
    result = subprocess.run(args=command, env=vg.program_environment(token=TOKEN), check=True, capture_output=True, text=True)
    assert result.stdout.strip() == "https://github.com/owner/name.git"


def test_git_asks_only_gh_for_the_login(tmp_path: Path) -> None:
    subprocess.run(args=["git", "init", "--quiet", str(tmp_path)], check=True)
    subprocess.run(args=["git", "-C", str(tmp_path), "config", "credential.helper", "store"], check=True)
    command = vg.command_line(program=vg.Program.GIT, rest=("-C", str(tmp_path), "config", "--get-all", "credential.helper"))
    result = subprocess.run(args=command, env=vg.program_environment(token=TOKEN), check=True, capture_output=True, text=True)
    # An empty value clears the helpers before it.
    assert result.stdout.splitlines() == ["store", "", "!gh auth git-credential"]


@pytest.mark.parametrize("argv", [["gh", "pr", "list"], ["--vault", VAULT, "gh"], ["--vault", VAULT, "--system", SYSTEM, "curl"]])
def test_the_vault_the_system_and_a_known_program_are_necessary(argv: list[str]) -> None:
    with pytest.raises(SystemExit):
        vg.parse(argv=argv)


def test_the_search_for_the_vault_starts_in_the_working_folder(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(tmp_path)
    assert vg.parse(argv=["--vault", VAULT, "--system", SYSTEM, "gh"]).vault_start == tmp_path


def test_the_search_for_the_vault_starts_in_the_given_folder(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # A separate process makes the default store: this process has the fake store.
    start = tmp_path / "workspace"
    make_vault(home=start / "vaults" / VAULT, systems={SYSTEM: {"token": TOKEN}})
    work = tmp_path / "work"
    work.mkdir()
    program = tmp_path / "gh"
    program.write_text(RECORDER, encoding="utf-8")
    program.chmod(0o755)
    record = tmp_path / "record"
    monkeypatch.setenv(name="PATH", value=f"{tmp_path}{os.pathsep}{os.environ['PATH']}")
    monkeypatch.setenv(name="RECORD", value=str(record))
    monkeypatch.delenv(name="CREDS_TRANSPORT_SOCKET", raising=False)

    result = subprocess.run(args=[sys.executable, str(SCRIPT), "--vault", VAULT, "--system", SYSTEM,
                                  "--vault-start", str(start), "gh", "repo", "view"],
                            cwd=work, check=False, capture_output=True, text=True)

    assert result.returncode == 3, result.stderr
    assert record.read_text(encoding="utf-8").splitlines() == [TOKEN, "0", str(work), "repo", "view"]
