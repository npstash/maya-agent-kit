"""Unit tests of the client against a mock of the HTTP API."""

import json
from collections.abc import Callable
from pathlib import Path

import anyio
import httpx2
import pytest

from client import TranscriptionClient, TranscriptionError, TranscriptionRequest, Transcription

Handler = Callable[[httpx2.Request], httpx2.Response]

VERBOSE = {
    "text": "hello world",
    "language": "en",
    "duration": 1.5,
    "segments": [{"start": 0.0, "end": 1.5, "text": "hello world", "language": "en"}],
    "model": ["whisper-turbo-gpu", "parakeet-npu"],
    "transcriptions": [],
    "warnings": [{"code": "prompt_ignored", "message": "no prompt"}],
}


def make_request(audio: Path, language: str | None = None, audio_preprocessing: bool | None = None) -> TranscriptionRequest:
    return TranscriptionRequest(
        audio=audio,
        model="whisper",
        language=language,
        prompt=None,
        priority=False,
        audio_preprocessing=audio_preprocessing,
        speakers=None,
    )


def transcribe(handler: Handler, request: TranscriptionRequest) -> Transcription:
    client = TranscriptionClient(url="http://service:1/", transport=httpx2.MockTransport(handler=handler))

    async def run() -> Transcription:
        return await client.transcribe(request=request)

    return anyio.run(run)


@pytest.fixture
def audio(tmp_path: Path) -> Path:
    path = tmp_path / "clip.mp3"
    path.write_bytes(b"ID3audio")
    return path


def test_transcribe_sends_form_and_parses_result(audio: Path) -> None:
    seen: list[httpx2.Request] = []

    def handler(request: httpx2.Request) -> httpx2.Response:
        seen.append(request)
        return httpx2.Response(status_code=200, json=VERBOSE)

    result = transcribe(handler=handler, request=make_request(audio=audio, language="de", audio_preprocessing=True))
    assert result.text == "hello world"
    assert result.language == "en"
    assert result.duration == 1.5
    assert result.model == ["whisper-turbo-gpu", "parakeet-npu"]
    assert [warning.code for warning in result.warnings] == ["prompt_ignored"]
    request = seen[0]
    assert str(request.url) == "http://service:1/v1/audio/transcriptions"
    body = request.read().decode("latin-1")
    for name, value in [
        ("model", "whisper"),
        ("response_format", "verbose_json"),
        ("priority", "false"),
        ("language", "de"),
        ("audio_preprocessing", "true"),
    ]:
        assert f'name="{name}"\r\n\r\n{value}\r\n' in body
    assert 'name="file"; filename="clip.mp3"' in body
    assert "ID3audio" in body


def test_transcribe_omits_unset_fields(audio: Path) -> None:
    seen: list[str] = []

    def handler(request: httpx2.Request) -> httpx2.Response:
        seen.append(request.read().decode("latin-1"))
        return httpx2.Response(status_code=200, json={"text": "x"})

    result = transcribe(handler=handler, request=make_request(audio=audio))
    assert result.model == [] and result.warnings == [] and result.language is None
    for name in ["language", "prompt", "audio_preprocessing", "speakers"]:
        assert f'name="{name}"' not in seen[0]


def test_openai_error_gives_code_and_message(audio: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        error = {"error": {"message": "too big", "type": "invalid_request_error", "code": "upload_too_large", "param": None}}
        return httpx2.Response(status_code=413, json=error)

    with pytest.raises(TranscriptionError, match="413 upload_too_large for http://service:1/v1/audio/transcriptions: too big"):
        transcribe(handler=handler, request=make_request(audio=audio))


def test_other_error_gives_status_and_body(audio: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(status_code=502, text="bad gateway")

    with pytest.raises(TranscriptionError, match="502 for http://service:1/v1/audio/transcriptions: bad gateway"):
        transcribe(handler=handler, request=make_request(audio=audio))


def test_unreachable_service_gives_url(audio: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        raise httpx2.ConnectError("refused")

    with pytest.raises(TranscriptionError, match="http://service:1 is not reachable"):
        transcribe(handler=handler, request=make_request(audio=audio))


def test_missing_file_gives_error(tmp_path: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        raise AssertionError("no request expected")

    with pytest.raises(TranscriptionError, match="Cannot read"):
        transcribe(handler=handler, request=make_request(audio=tmp_path / "missing.wav"))


def test_answer_that_is_not_valid_gives_error(audio: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(status_code=200, json={"no_text": True})

    with pytest.raises(TranscriptionError, match="not valid"):
        transcribe(handler=handler, request=make_request(audio=audio))


def test_model_as_text_and_null_lists_are_accepted(audio: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(status_code=200, json={"text": "hello", "model": "whisper-1", "warnings": None})

    result = transcribe(handler=handler, request=make_request(audio=audio))
    assert result.model == ["whisper-1"] and result.warnings == []


def test_path_with_nul_byte_gives_error(tmp_path: Path) -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        raise AssertionError("no request expected")

    with pytest.raises(TranscriptionError, match="is not valid"):
        transcribe(handler=handler, request=make_request(audio=tmp_path / "a\x00b"))


def test_list_models_keeps_all_fields() -> None:
    entries = [
        {"id": "whisper-turbo-gpu", "object": "model", "engine": "whisper", "traits": []},
        {"id": "whisper-turbo-parakeet-combo", "object": "model", "primary": "whisper-turbo-gpu", "guard": "parakeet-npu"},
    ]

    def handler(request: httpx2.Request) -> httpx2.Response:
        assert request.method == "GET" and request.url.path == "/v1/models"
        return httpx2.Response(status_code=200, content=json.dumps({"object": "list", "data": entries}).encode())

    client = TranscriptionClient(url="http://service:1", transport=httpx2.MockTransport(handler=handler))

    async def run() -> object:
        return await client.list_models()

    assert anyio.run(run) == entries
