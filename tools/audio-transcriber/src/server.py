"""MCP server audio-transcriber on stdio. It gives the tools transcribe_audio and list_transcription_models."""

import argparse
import logging
import sys
from dataclasses import dataclass
from pathlib import Path

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp_types import ToolAnnotations
from pydantic import JsonValue

from client import ResultWarning, Speakers, TranscriptionClient, TranscriptionError, TranscriptionRequest

VERSION: str = "0.1.0"
DEFAULT_MODEL: str = "default"


class NoRepositoryError(RuntimeError):
    pass


@dataclass(frozen=True)
class TranscriptionResult:
    text: str | None
    path: str | None
    language: str | None
    duration: float | None
    model: list[str]
    warnings: list[ResultWarning]


def repo_root(start: Path) -> Path:
    """Return the first folder from start upwards that has a .git entry."""
    for folder in (start, *start.parents):
        if (folder / ".git").exists():
            return folder
    raise NoRepositoryError(f"No repository above {start}. Start the server in a repository.")


def make_server(client: TranscriptionClient, root: Path, default_model: str, output_dir: Path) -> MCPServer[object]:
    server: MCPServer[object] = MCPServer(name="audio-transcriber", version=VERSION)

    @server.tool(
        annotations=ToolAnnotations(read_only_hint=False, destructive_hint=True, open_world_hint=False),
    )
    async def transcribe_audio(
        path: str,
        model: str | None = None,
        language: str | None = None,
        prompt: str | None = None,
        priority: bool = False,
        audio_preprocessing: bool | None = None,
        speakers: Speakers | None = None,
        save: bool = False,
    ) -> TranscriptionResult:
        """Transcribe an audio file and return the text, the detected language, the duration and the models.

        path: the audio file, absolute or relative to the repository root. Each format that ffmpeg reads.
        model: the ID of a model or an alias from list_transcription_models. Without it, the server default.
        language: ISO 639-1 code that forces the language. Without it, the service detects the language.
        prompt: vocabulary for the model, if the model supports it.
        priority: true puts the request before the normal requests of the service. Default false.
        audio_preprocessing: true transcribes only the speech parts. Without it, the service default.
        speakers: none, identify or diarize. Some services ignore it.
        save: true writes the text to a file and returns its path in place of the text. Use it for long audio.
        """
        try:
            audio = root / Path(path).expanduser()
        except RuntimeError as error:
            raise ToolError(f"The path {path!r} is not valid: {error}") from error
        request = TranscriptionRequest(
            audio=audio,
            model=model or default_model,
            language=language,
            prompt=prompt,
            priority=priority,
            audio_preprocessing=audio_preprocessing,
            speakers=speakers,
        )
        try:
            result = await client.transcribe(request=request)
        except TranscriptionError as error:
            # A ToolError gives its message to the client. Other exceptions give only a generic message.
            raise ToolError(str(error)) from error
        text: str | None = result.text
        saved: str | None = None
        if save:
            target = output_dir / f"{audio.name}.txt"
            try:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(data=result.text, encoding="utf-8")
            except OSError as error:
                raise ToolError(f"Cannot write {target}: {error.strerror}") from error
            text, saved = None, str(target)
        return TranscriptionResult(
            text=text,
            path=saved,
            language=result.language,
            duration=result.duration,
            model=result.model,
            warnings=result.warnings,
        )

    @server.tool(
        annotations=ToolAnnotations(read_only_hint=True, destructive_hint=False, open_world_hint=False),
    )
    async def list_transcription_models() -> list[dict[str, JsonValue]]:
        """List the models and the aliases of the transcription service, with all their properties."""
        try:
            return await client.list_models()
        except TranscriptionError as error:
            raise ToolError(str(error)) from error

    return server


def main() -> None:
    parser = argparse.ArgumentParser(description="MCP server audio-transcriber on stdio")
    parser.add_argument("--url", required=True, help="base URL of the transcription service without /v1, e.g. http://127.0.0.1:38445")
    parser.add_argument("--model", default=DEFAULT_MODEL, help=f"model when a call gives none; default {DEFAULT_MODEL}")
    parser.add_argument("--output-dir", type=Path, default=None, help="folder of the saved texts; relative to the working folder")
    args = parser.parse_args()
    logging.basicConfig(stream=sys.stderr, level=logging.INFO)
    root = repo_root(start=Path.cwd())
    output_dir = args.output_dir
    if not isinstance(output_dir, Path):
        output_dir = root / ".local_assets" / "audio-transcriber"
    url = args.url
    model = args.model
    if not isinstance(url, str) or not isinstance(model, str):
        raise TypeError("--url and --model must be text")
    server = make_server(
        client=TranscriptionClient(url=url), root=root, default_model=model, output_dir=output_dir.resolve()
    )
    server.run(transport="stdio")


if __name__ == "__main__":
    main()
