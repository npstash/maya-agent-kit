"""Download the audio, or the audio and the video, of a YouTube video with yt-dlp."""

import logging
from enum import Enum
from pathlib import Path

import yt_dlp

LOG: logging.Logger = logging.getLogger(name="youtube-grabber")

AUDIO_CODEC: str = "mp3"
AUDIO_QUALITY_KBPS: str = "192"
MAX_HEIGHT: int = 1080
# The original audio stream over plain HTTPS, without dynamic range compression; no conversion.
ORIGINAL_FORMAT: str = "ba[protocol=https][format_id!*=drc]/ba[protocol=https]/bestaudio"
OUTPUT_TEMPLATE: str = "%(title)s [%(id)s].%(ext)s"


class Mode(str, Enum):
    AUDIO = "audio"
    ORIGINAL = "original"
    VIDEO = "video"


class GrabError(RuntimeError):
    pass


def build_options(mode: Mode, output_dir: Path, ffmpeg_dir: Path | None) -> dict[str, object]:
    options: dict[str, object] = {
        "outtmpl": str(output_dir / OUTPUT_TEMPLATE),
        "noplaylist": True,
        "quiet": True,
        "noprogress": True,
        # stdout is the MCP channel: yt-dlp writes only to this logger, which writes to stderr.
        "logger": LOG,
    }
    if ffmpeg_dir is not None:
        options["ffmpeg_location"] = str(ffmpeg_dir)
    if mode is Mode.AUDIO:
        options["format"] = "bestaudio/best"
        options["postprocessors"] = [
            {"key": "FFmpegExtractAudio", "preferredcodec": AUDIO_CODEC, "preferredquality": AUDIO_QUALITY_KBPS},
        ]
    elif mode is Mode.ORIGINAL:
        options["format"] = ORIGINAL_FORMAT
    else:
        h = MAX_HEIGHT
        # Prefer H.264 and AAC. If they do not exist, take the best streams up to the height limit.
        options["format"] = (
            f"bv*[height<={h}][vcodec^=avc1]+ba[acodec^=mp4a]/b[height<={h}][ext=mp4]/bv*[height<={h}]+ba/b"
        )
        options["merge_output_format"] = "mp4"
    return options


def grab(url: str, mode: Mode, output_dir: Path, ffmpeg_dir: Path | None) -> Path:
    """Download the URL into output_dir and return the absolute path of the final file."""
    output_dir.mkdir(parents=True, exist_ok=True)
    options = build_options(mode=mode, output_dir=output_dir, ffmpeg_dir=ffmpeg_dir)
    try:
        with yt_dlp.YoutubeDL(params=options) as ydl:
            # noplaylist does not stop a URL without a video id, e.g. a playlist page or a channel.
            preview = ydl.extract_info(url=url, download=False, process=False)
            if isinstance(preview, dict) and preview.get("_type") == "playlist":
                raise GrabError(f"{url} is a playlist or a channel. Give the URL of one video.")
            info = ydl.extract_info(url=url, download=True)
    except yt_dlp.utils.DownloadError as error:
        raise GrabError(str(error)) from error
    downloads = info.get("requested_downloads") if isinstance(info, dict) else None
    if not isinstance(downloads, list) or not downloads or not isinstance(downloads[0], dict):
        raise GrabError(f"yt-dlp did not report a downloaded file for {url}")
    filepath = downloads[0].get("filepath")
    if not isinstance(filepath, str):
        raise GrabError(f"yt-dlp did not report the path of the file for {url}")
    return Path(filepath).resolve()
