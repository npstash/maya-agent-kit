"""Client of a server with the OpenAI transcription API."""

from dataclasses import dataclass, field
from pathlib import Path
from typing import BinaryIO, Literal

import httpx2
from pydantic import JsonValue, TypeAdapter, ValidationError

Speakers = Literal["none", "identify", "diarize"]

# The time limit for the connection. A transcription has no time limit, because long audio takes minutes.
CONNECT_TIMEOUT_S: float = 10.0


class TranscriptionError(RuntimeError):
    pass


@dataclass(frozen=True)
class TranscriptionRequest:
    audio: Path
    model: str
    language: str | None
    prompt: str | None
    priority: bool
    audio_preprocessing: bool | None
    speakers: Speakers | None


@dataclass(frozen=True)
class ResultWarning:
    code: str
    message: str


@dataclass(frozen=True)
class Transcription:
    text: str
    language: str | None = None
    duration: float | None = None
    model: list[str] = field(default_factory=list)
    warnings: list[ResultWarning] = field(default_factory=list)


@dataclass(frozen=True)
class _RawTranscription:
    # Other services can give model as one text, or null in place of a list.
    text: str
    language: str | None = None
    duration: float | None = None
    model: str | list[str] | None = None
    warnings: list[ResultWarning] | None = None


@dataclass(frozen=True)
class _ErrorDetail:
    message: str
    code: str | None = None


@dataclass(frozen=True)
class _ErrorBody:
    error: _ErrorDetail


@dataclass(frozen=True)
class _ModelList:
    data: list[dict[str, JsonValue]]


def _form(request: TranscriptionRequest) -> dict[str, str]:
    """Return the text fields of the form. A field without a value is not in the form."""
    form = {"model": request.model, "response_format": "verbose_json", "priority": _flag(value=request.priority)}
    if request.language is not None:
        form["language"] = request.language
    if request.prompt is not None:
        form["prompt"] = request.prompt
    if request.audio_preprocessing is not None:
        form["audio_preprocessing"] = _flag(value=request.audio_preprocessing)
    if request.speakers is not None:
        form["speakers"] = request.speakers
    return form


def _flag(value: bool) -> str:
    return "true" if value else "false"


class TranscriptionClient:
    def __init__(self, url: str, transport: httpx2.AsyncBaseTransport | None = None) -> None:
        self.url = url.rstrip("/")
        self._transport = transport

    async def transcribe(self, request: TranscriptionRequest) -> Transcription:
        """Send the audio file and return the result of verbose_json."""
        try:
            handle = request.audio.open(mode="rb")
        except OSError as error:
            raise TranscriptionError(f"Cannot read {request.audio}: {error.strerror}") from error
        except ValueError as error:
            raise TranscriptionError(f"The path {request.audio!r} is not valid: {error}") from error
        with handle:
            response = await self._send(
                method="POST",
                path="/v1/audio/transcriptions",
                data=_form(request=request),
                files={"file": (request.audio.name, handle)},
            )
        raw = _parse(model=_RawTranscription, response=response)
        models = [raw.model] if isinstance(raw.model, str) else raw.model or []
        return Transcription(
            text=raw.text,
            language=raw.language,
            duration=raw.duration,
            model=models,
            warnings=raw.warnings or [],
        )

    async def list_models(self) -> list[dict[str, JsonValue]]:
        """Return the entries of GET /v1/models with all their fields."""
        response = await self._send(method="GET", path="/v1/models", data=None, files=None)
        return _parse(model=_ModelList, response=response).data

    async def _send(
        self,
        method: Literal["GET", "POST"],
        path: str,
        data: dict[str, str] | None,
        files: dict[str, tuple[str, BinaryIO]] | None,
    ) -> httpx2.Response:
        timeout = httpx2.Timeout(timeout=None, connect=CONNECT_TIMEOUT_S)
        async with httpx2.AsyncClient(timeout=timeout, transport=self._transport, trust_env=False) as http:
            try:
                response = await http.request(method=method, url=self.url + path, data=data, files=files)
            except httpx2.TransportError as error:
                reason = str(error) or type(error).__name__
                raise TranscriptionError(f"The transcription service at {self.url} is not reachable: {reason}") from error
            except (httpx2.HTTPError, httpx2.InvalidURL) as error:
                reason = str(error) or type(error).__name__
                raise TranscriptionError(f"The request to {self.url + path} failed: {reason}") from error
        if response.status_code >= 400:
            raise TranscriptionError(_error_text(response=response))
        return response


def _error_text(response: httpx2.Response) -> str:
    """Return the message of an error in the OpenAI error form, else the status and the body."""
    status = f"The transcription service answered {response.status_code}"
    url = response.request.url
    try:
        detail = TypeAdapter(type=_ErrorBody).validate_json(response.content).error
    except ValidationError:
        return f"{status} for {url}: {response.text[:500]}"
    code = f" {detail.code}" if detail.code else ""
    return f"{status}{code} for {url}: {detail.message}"


def _parse[ResultT](model: type[ResultT], response: httpx2.Response) -> ResultT:
    try:
        return TypeAdapter(type=model).validate_json(response.content)
    except ValidationError as error:
        raise TranscriptionError(f"The transcription service gave an answer that is not valid: {error}") from error
