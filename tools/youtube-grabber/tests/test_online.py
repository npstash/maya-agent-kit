"""Target tests: real downloads from YouTube. Run them with "run.sh test -m target"."""

import subprocess
from pathlib import Path

import pytest

from ffmpeg import locate_ffmpeg
from grabber import Mode, grab

# "Me at the zoo": the first YouTube video, 19 seconds.
SHORT_VIDEO: str = "https://www.youtube.com/watch?v=jNQXAC9IVRw"
TOOL_ASSETS: Path = Path(__file__).resolve().parent.parent / ".local_assets"


def codecs(path: Path, ffmpeg_dir: Path | None) -> list[str]:
    ffprobe = "ffprobe" if ffmpeg_dir is None else str(ffmpeg_dir / "ffprobe")
    result = subprocess.run(
        args=[ffprobe, "-v", "error", "-show_entries", "stream=codec_name", "-of", "csv=p=0", str(path)],
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.split()


@pytest.mark.target
@pytest.mark.target_youtube
@pytest.mark.parametrize(argnames=("mode", "suffix", "expected"), argvalues=[(Mode.AUDIO, ".mp3", ["mp3"]), (Mode.VIDEO, ".mp4", ["h264", "aac"])])
def test_real_download(tmp_path: Path, mode: Mode, suffix: str, expected: list[str]) -> None:
    ffmpeg_dir = locate_ffmpeg(assets_dir=TOOL_ASSETS)
    path = grab(url=SHORT_VIDEO, mode=mode, output_dir=tmp_path, ffmpeg_dir=ffmpeg_dir)
    assert path.is_file()
    assert path.suffix == suffix
    assert path.parent == tmp_path.resolve()
    assert sorted(codecs(path=path, ffmpeg_dir=ffmpeg_dir)) == sorted(expected)
