"""Unit tests of the server: tool registration, output folder, repository root."""

from pathlib import Path

import anyio
import pytest

import server
from grabber import Mode
from ffmpeg import FfmpegError
from mcp.server.mcpserver.exceptions import ToolError
from server import NoRepositoryError, make_server, repo_root


def test_repo_root_finds_git_folder(tmp_path: Path) -> None:
    (tmp_path / ".git").mkdir()
    nested = tmp_path / "a" / "b"
    nested.mkdir(parents=True)
    assert repo_root(start=nested) == tmp_path


def test_repo_root_without_repository_fails(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(target=Path, name="exists", value=lambda self: False)
    with pytest.raises(NoRepositoryError, match="No repository above"):
        repo_root(start=Path("/a/b"))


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


def test_tool_accepts_absolute_output_dir(tmp_path: Path) -> None:
    arguments = {"url": "u", "mode": "audio", "output_dir": str(tmp_path / "abs")}
    seen = call_tool(root=tmp_path / "root", default_dir=tmp_path / "default", arguments=arguments)
    assert seen == [tmp_path / "abs"]


def test_tool_error_reaches_client(tmp_path: Path) -> None:
    def failing_grab(url: str, mode: Mode, output_dir: Path) -> Path:
        raise FfmpegError("ffmpeg is not installed")

    mcp_server = make_server(root=tmp_path, default_output_dir=tmp_path / "default")

    async def run() -> None:
        await mcp_server.call_tool(name="youtube_grab", arguments={"url": "u", "mode": "audio"})

    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(target=server, name="_grab", value=failing_grab)
        with pytest.raises(ToolError, match="ffmpeg is not installed"):
            anyio.run(run)
