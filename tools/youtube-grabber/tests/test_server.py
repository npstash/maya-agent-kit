"""Unit tests of the server: tool registration, output folder, repository root."""

from pathlib import Path

import anyio
import pytest

import server
from grabber import Mode
from server import make_server, repo_root


def test_repo_root_finds_git_folder(tmp_path: Path) -> None:
    (tmp_path / ".git").mkdir()
    nested = tmp_path / "a" / "b"
    nested.mkdir(parents=True)
    assert repo_root(start=nested) == tmp_path


def test_repo_root_falls_back_to_start(tmp_path: Path) -> None:
    assert repo_root(start=tmp_path) in (tmp_path, *tmp_path.parents)


def call_tool(root: Path, default_dir: Path, arguments: dict[str, str]) -> list[Path]:
    seen: list[Path] = []

    def fake_grab(url: str, mode: Mode, output_dir: Path) -> Path:
        seen.append(output_dir)
        return output_dir / "file.mp3"

    mcp_server = make_server(root=root, default_output_dir=default_dir)

    async def run() -> None:
        await mcp_server.call_tool(name="youtube_grab", arguments=arguments)

    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(target=server, name="_grab", value=fake_grab)
        anyio.run(run)
    return seen


def test_tool_uses_default_output_dir(tmp_path: Path) -> None:
    seen = call_tool(root=tmp_path, default_dir=tmp_path / "default", arguments={"url": "u", "mode": "audio"})
    assert seen == [tmp_path / "default"]


def test_tool_resolves_relative_output_dir_against_root(tmp_path: Path) -> None:
    arguments = {"url": "u", "mode": "video", "output_dir": "sub/dir"}
    seen = call_tool(root=tmp_path, default_dir=tmp_path / "default", arguments=arguments)
    assert seen == [(tmp_path / "sub" / "dir").resolve()]


def test_tool_is_listed() -> None:
    mcp_server = make_server(root=Path("/r"), default_output_dir=Path("/r/out"))

    async def names() -> list[str]:
        return [tool.name for tool in await mcp_server.list_tools()]

    assert anyio.run(names) == ["youtube_grab"]
