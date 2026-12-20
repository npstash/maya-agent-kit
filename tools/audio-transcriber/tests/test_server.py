"""Unit tests of the server: tool registration, paths, default model, saved text, errors."""

from pathlib import Path

import anyio
import httpx2
import pytest
from mcp.server.mcpserver.exceptions import ToolError
from mcp_types import CallToolResult

from client import TranscriptionClient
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


class Service:
    """Records the forms of the requests and answers with a fixed result or error."""

    def __init__(self, status_code: int = 200) -> None:
        self.bodies: list[str] = []
        self.status_code = status_code

    def handle(self, request: httpx2.Request) -> httpx2.Response:
        self.bodies.append(request.read().decode("latin-1"))
        if self.status_code != 200:
            error = {"error": {"message": "busy", "type": "server_error", "code": "service_stopping", "param": None}}
            return httpx2.Response(status_code=self.status_code, json=error)
        return httpx2.Response(status_code=200, json={"text": "hello", "language": "en", "duration": 2.0, "model": ["m"]})


def call(service: Service, root: Path, arguments: dict[str, str | bool]) -> dict[str, object]:
    client = TranscriptionClient(url="http://service:1", transport=httpx2.MockTransport(handler=service.handle))
    mcp_server = make_server(client=client, root=root, default_model="combo", output_dir=root / "out")

    async def run() -> object:
        return await mcp_server.call_tool(name="transcribe_audio", arguments=arguments)

    result = anyio.run(run)
    if not isinstance(result, CallToolResult) or not isinstance(result.structured_content, dict):
        raise TypeError(f"unexpected result {result!r}")
    return result.structured_content


@pytest.fixture
def root(tmp_path: Path) -> Path:
    (tmp_path / "rec").mkdir()
    (tmp_path / "rec" / "talk.wav").write_bytes(b"RIFF")
    return tmp_path


def test_tools_are_listed(tmp_path: Path) -> None:
    mcp_server = make_server(client=TranscriptionClient(url="http://x"), root=tmp_path, default_model="d", output_dir=tmp_path)

    async def names() -> list[str]:
        return [tool.name for tool in await mcp_server.list_tools()]

    assert anyio.run(names) == ["transcribe_audio", "list_transcription_models"]


def test_relative_path_and_default_model(root: Path) -> None:
    service = Service()
    result = call(service=service, root=root, arguments={"path": "rec/talk.wav"})
    assert result["text"] == "hello" and result["path"] is None and result["language"] == "en"
    assert 'filename="talk.wav"' in service.bodies[0]
    assert 'name="model"\r\n\r\ncombo\r\n' in service.bodies[0]
    assert 'name="priority"\r\n\r\nfalse\r\n' in service.bodies[0]


def test_absolute_path_model_and_priority(root: Path) -> None:
    service = Service()
    arguments: dict[str, str | bool] = {"path": str(root / "rec" / "talk.wav"), "model": "whisper", "priority": True}
    call(service=service, root=root / "other", arguments=arguments)
    assert 'name="model"\r\n\r\nwhisper\r\n' in service.bodies[0]
    assert 'name="priority"\r\n\r\ntrue\r\n' in service.bodies[0]


def test_save_writes_text_and_returns_path(root: Path) -> None:
    result = call(service=Service(), root=root, arguments={"path": "rec/talk.wav", "save": True})
    target = root / "out" / "talk.wav.txt"
    assert result["text"] is None and result["path"] == str(target)
    assert target.read_text(encoding="utf-8") == "hello"


def test_failed_save_gives_reason(root: Path) -> None:
    (root / "out").write_text(data="a file in place of the folder", encoding="utf-8")
    with pytest.raises(ToolError, match="Cannot write"):
        call(service=Service(), root=root, arguments={"path": "rec/talk.wav", "save": True})


def test_service_error_reaches_client(root: Path) -> None:
    with pytest.raises(ToolError, match="503 service_stopping for http://service:1/v1/audio/transcriptions: busy"):
        call(service=Service(status_code=503), root=root, arguments={"path": "rec/talk.wav"})


def test_list_models_returns_entries(tmp_path: Path) -> None:
    entries = [{"id": "whisper", "object": "model", "alias_of": "whisper-turbo-gpu"}]

    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(status_code=200, json={"object": "list", "data": entries})

    client = TranscriptionClient(url="http://service:1", transport=httpx2.MockTransport(handler=handler))
    mcp_server = make_server(client=client, root=tmp_path, default_model="d", output_dir=tmp_path)

    async def run() -> object:
        return await mcp_server.call_tool(name="list_transcription_models", arguments={})

    result = anyio.run(run)
    if not isinstance(result, CallToolResult) or not isinstance(result.structured_content, dict):
        raise TypeError(f"unexpected result {result!r}")
    assert result.structured_content["result"] == entries
