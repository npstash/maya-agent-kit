"""MCP server youtube-grabber on stdio. It gives the tool youtube_grab."""

import argparse
import logging
import sys
from pathlib import Path

import anyio.to_thread
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp_types import ToolAnnotations

from ffmpeg import FfmpegError, locate_ffmpeg
from grabber import GrabError, Mode, grab

VERSION: str = "0.2.0"
TOOL_ASSETS: Path = Path(__file__).resolve().parent.parent / ".local_assets"


class NoRepositoryError(RuntimeError):
    pass


def repo_root(start: Path) -> Path:
    """Return the first folder from start upwards that has a .git entry."""
    for folder in (start, *start.parents):
        if (folder / ".git").exists():
            return folder
    raise NoRepositoryError(f"No repository above {start}. Start the server in a repository.")


def make_server(root: Path, default_output_dir: Path) -> MCPServer[object]:
    server: MCPServer[object] = MCPServer(name="youtube-grabber", version=VERSION)

    @server.tool(
        annotations=ToolAnnotations(read_only_hint=False, destructive_hint=False, open_world_hint=True),
    )
    async def youtube_grab(url: str, mode: Mode, output_dir: str | None = None) -> str:
        """Download a YouTube video into a single file and return its absolute path.

        mode "audio" gives an MP3 at 192 kbps. mode "original" gives the original audio stream without
        a conversion (usually Opus in WebM, or AAC in M4A). mode "video" gives an MP4 (H.264 and AAC if available),
        up to 1080p. output_dir is optional. A relative path starts at the repository root.
        The default is .local_assets/youtube-grabber/ in the repository root.
        """
        target = default_output_dir if output_dir is None else root / Path(output_dir).expanduser()
        try:
            path = await anyio.to_thread.run_sync(lambda: _grab(url=url, mode=mode, output_dir=target.resolve()))
        except (FfmpegError, GrabError) as error:
            # A ToolError gives its message to the client. Other exceptions give only a generic message.
            raise ToolError(str(error)) from error
        return str(path)

    return server


def _grab(url: str, mode: Mode, output_dir: Path) -> Path:
    ffmpeg_dir = locate_ffmpeg(assets_dir=TOOL_ASSETS)
    return grab(url=url, mode=mode, output_dir=output_dir, ffmpeg_dir=ffmpeg_dir)


def main() -> None:
    parser = argparse.ArgumentParser(description="MCP server youtube-grabber on stdio")
    parser.add_argument("--output-dir", type=Path, default=None, help="default output folder; relative to the working folder")
    args = parser.parse_args()
    logging.basicConfig(stream=sys.stderr, level=logging.INFO)
    root = repo_root(start=Path.cwd())
    output_dir = args.output_dir
    if not isinstance(output_dir, Path):
        output_dir = root / ".local_assets" / "youtube-grabber"
    make_server(root=root, default_output_dir=output_dir.resolve()).run(transport="stdio")


if __name__ == "__main__":
    main()
