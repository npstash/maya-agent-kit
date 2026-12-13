"""Find ffmpeg: use the system ffmpeg, or download a pinned static build."""

import hashlib
import platform
import shutil
import tarfile
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

RELEASE_URL: str = "https://github.com/BtbN/FFmpeg-Builds/releases/download/autobuild-2026-11-30-12-45"


@dataclass(frozen=True)
class StaticBuild:
    archive: str
    sha256: str

    @property
    def folder(self) -> str:
        return self.archive.removesuffix(".tar.xz")

    @property
    def url(self) -> str:
        return f"{RELEASE_URL}/{self.archive}"


STATIC_BUILDS: dict[str, StaticBuild] = {
    "x86_64": StaticBuild(
        archive="ffmpeg-n9.1-7-gb19b76de55-linux64-gpl-9.1.tar.xz",
        sha256="1baa4ab43583a6c9882e7c7e61ed3bf16f8f09254c9a4265d616c30fe1fdf173",
    ),
    "aarch64": StaticBuild(
        archive="ffmpeg-n9.1-7-gb19b76de55-linuxarm64-gpl-9.1.tar.xz",
        sha256="4d1269102e02fc809d6564c8c914b955e8210c7cda4a0ae6abaa8601a6388c0f",
    ),
}


class FfmpegError(RuntimeError):
    pass


def download_file(url: str, target: Path) -> None:
    with urllib.request.urlopen(url=url) as response, target.open(mode="wb") as out:
        shutil.copyfileobj(fsrc=response, fdst=out)


def locate_ffmpeg(
    assets_dir: Path,
    which: Callable[[str], str | None] = shutil.which,
    system: str = platform.system(),
    machine: str = platform.machine(),
    download: Callable[[str, Path], None] = download_file,
) -> Path | None:
    """Return the folder of a static ffmpeg build, or None if the system ffmpeg is on the PATH."""
    if which("ffmpeg") and which("ffprobe"):
        return None
    if system == "Darwin":
        raise FfmpegError("ffmpeg is not installed. Install it with: brew install ffmpeg")
    build = STATIC_BUILDS.get(machine) if system == "Linux" else None
    if build is None:
        raise FfmpegError(f"ffmpeg is not installed, and no static build exists for {system}-{machine}")
    bin_dir = assets_dir / "ffmpeg" / build.folder / "bin"
    if (bin_dir / "ffmpeg").is_file() and (bin_dir / "ffprobe").is_file():
        return bin_dir
    install_static_build(build=build, target_dir=assets_dir / "ffmpeg", download=download)
    return bin_dir


def install_static_build(build: StaticBuild, target_dir: Path, download: Callable[[str, Path], None]) -> None:
    target_dir.mkdir(parents=True, exist_ok=True)
    archive = target_dir / build.archive
    download(build.url, archive)
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    if digest != build.sha256:
        archive.unlink()
        raise FfmpegError(f"Checksum mismatch for {build.archive}: expected {build.sha256}, got {digest}")
    with tarfile.open(name=archive, mode="r:xz") as tar:
        tar.extractall(path=target_dir, filter="data")
    archive.unlink()
