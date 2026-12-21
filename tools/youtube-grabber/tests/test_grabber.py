"""Unit tests of the yt-dlp options and of the result path. yt-dlp is a mock made from its real API."""

from pathlib import Path
from unittest import mock

import pytest
import yt_dlp

import grabber
from grabber import ORIGINAL_FORMAT, GrabError, Mode, build_options, grab

URL: str = "https://www.youtube.com/watch?v=abc"


def test_audio_options_give_mp3_192(tmp_path: Path) -> None:
    options = build_options(mode=Mode.AUDIO, output_dir=tmp_path, ffmpeg_dir=None)
    assert options["format"] == "bestaudio/best"
    assert options["postprocessors"] == [
        {"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": "192"},
    ]
    assert "merge_output_format" not in options
    assert "ffmpeg_location" not in options
    assert options["noplaylist"] is True
    assert options["outtmpl"] == str(tmp_path / "%(title)s [%(id)s].%(ext)s")


def test_video_options_give_mp4_up_to_1080p(tmp_path: Path) -> None:
    options = build_options(mode=Mode.VIDEO, output_dir=tmp_path, ffmpeg_dir=None)
    selector = options["format"]
    assert isinstance(selector, str)
    assert selector.startswith("bv*[height<=1080][vcodec^=avc1]+ba[acodec^=mp4a]/")
    assert "height>" not in selector
    assert options["merge_output_format"] == "mp4"
    assert "postprocessors" not in options


def test_static_ffmpeg_is_passed(tmp_path: Path) -> None:
    options = build_options(mode=Mode.AUDIO, output_dir=tmp_path, ffmpeg_dir=tmp_path / "bin")
    assert options["ffmpeg_location"] == str(tmp_path / "bin")


def test_yt_dlp_logs_to_logger_not_stdout(tmp_path: Path) -> None:
    options = build_options(mode=Mode.VIDEO, output_dir=tmp_path, ffmpeg_dir=None)
    assert options["logger"] is grabber.LOG
    assert options["quiet"] is True


VIDEO_PREVIEW: dict[str, str] = {"_type": "url", "url": URL}


def fake_youtube_dl(info: object, preview: object = VIDEO_PREVIEW) -> mock.MagicMock:
    instance = mock.MagicMock(spec=yt_dlp.YoutubeDL)
    instance.__enter__.return_value = instance
    instance.extract_info.side_effect = [preview, info]
    return instance


def test_grab_returns_final_path(tmp_path: Path) -> None:
    final = tmp_path / "out" / "Title [abc].mp3"
    instance = fake_youtube_dl(info={"requested_downloads": [{"filepath": str(final)}]})
    with mock.patch.object(target=yt_dlp, attribute="YoutubeDL", return_value=instance) as factory:
        result = grab(url=URL, mode=Mode.AUDIO, output_dir=tmp_path / "out", ffmpeg_dir=None)
    assert result == final.resolve()
    assert (tmp_path / "out").is_dir()
    factory.assert_called_once()
    assert instance.extract_info.call_args_list == [
        mock.call(url=URL, download=False, process=False),
        mock.call(url=URL, download=True),
    ]


def test_grab_without_reported_file_fails(tmp_path: Path) -> None:
    instance = fake_youtube_dl(info={"id": "abc"})
    with mock.patch.object(target=yt_dlp, attribute="YoutubeDL", return_value=instance):
        with pytest.raises(GrabError, match="did not report a downloaded file"):
            grab(url=URL, mode=Mode.VIDEO, output_dir=tmp_path, ffmpeg_dir=None)


def test_download_error_becomes_grab_error(tmp_path: Path) -> None:
    instance = fake_youtube_dl(info=None)
    instance.extract_info.side_effect = yt_dlp.utils.DownloadError(msg="Video unavailable")
    with mock.patch.object(target=yt_dlp, attribute="YoutubeDL", return_value=instance):
        with pytest.raises(GrabError, match="Video unavailable"):
            grab(url=URL, mode=Mode.AUDIO, output_dir=tmp_path, ffmpeg_dir=None)


def test_playlist_url_is_refused_before_download(tmp_path: Path) -> None:
    instance = fake_youtube_dl(info=None, preview={"_type": "playlist", "id": "PL1"})
    with mock.patch.object(target=yt_dlp, attribute="YoutubeDL", return_value=instance):
        with pytest.raises(GrabError, match="playlist or a channel"):
            grab(url=URL, mode=Mode.AUDIO, output_dir=tmp_path, ffmpeg_dir=None)
    instance.extract_info.assert_called_once_with(url=URL, download=False, process=False)


def test_original_mode_keeps_the_audio_stream(tmp_path: Path) -> None:
    options = build_options(mode=Mode.ORIGINAL, output_dir=tmp_path, ffmpeg_dir=None)
    assert options["format"] == ORIGINAL_FORMAT
    assert "postprocessors" not in options
