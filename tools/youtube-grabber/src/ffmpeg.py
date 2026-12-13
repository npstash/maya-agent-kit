"""Find ffmpeg: use the system ffmpeg, or download a pinned static build."""

import fcntl
import hashlib
import os
import platform
import shutil
import tarfile
import tempfile
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

RELEASE_URL: str = "https://github.com/BtbN/FFmpeg-Builds/releases/download/autobuild-2026-11-30-12-45"
DOWNLOAD_TIMEOUT_SECONDS: float = 60.0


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


class Which(Protocol):
    def __call__(self, cmd: str) -> str | None: ...


class Download(Protocol):
    def __call__(self, url: str, target: Path) -> None: ...


def download_file(url: str, target: Path) -> None:
    try:
        with urllib.request.urlopen(url=url, timeout=DOWNLOAD_TIMEOUT_SECONDS) as response, target.open(
            mode="wb"
        ) as out:
            shutil.copyfileobj(fsrc=response, fdst=out)
    except OSError as error:
        raise FfmpegError(f"Download of {url} failed: {error}") from error


def system_which(cmd: str) -> str | None:
    return shutil.which(cmd=cmd)


def locate_ffmpeg(
    assets_dir: Path,
    which: Which = system_which,
    system: str = platform.system(),
    machine: str = platform.machine(),
    download: Download = download_file,
) -> Path | None:
    """Return the folder of a static ffmpeg build, or None if the system ffmpeg is on the PATH."""
    if which(cmd="ffmpeg") and which(cmd="ffprobe"):
        return None
    if system == "Darwin":
        raise FfmpegError("ffmpeg is not installed. Install it with: brew install ffmpeg")
    build = STATIC_BUILDS.get(machine) if system == "Linux" else None
    if build is None:
        raise FfmpegError(f"ffmpeg is not installed, and no static build exists for {system}-{machine}")
    target_dir = assets_dir / "ffmpeg"
    target_dir.mkdir(parents=True, exist_ok=True)
    # The lock serializes installs of concurrent calls and of other server processes.
    with (target_dir / ".lock").open(mode="w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if not (target_dir / build.folder).is_dir():
            install_static_build(build=build, target_dir=target_dir, download=download)
    return target_dir / build.folder / "bin"


def install_static_build(build: StaticBuild, target_dir: Path, download: Download) -> None:
    """Download, check and extract into temporary paths, then move the folder into place in one step."""
    handle, archive_name = tempfile.mkstemp(dir=target_dir, suffix=".tar.xz")
    os.close(handle)
    archive = Path(archive_name)
    staging = Path(tempfile.mkdtemp(dir=target_dir))
    try:
        download(url=build.url, target=archive)
        with archive.open(mode="rb") as data:
            digest = hashlib.file_digest(data, "sha256").hexdigest()
        if digest != build.sha256:
            raise FfmpegError(f"Checksum mismatch for {build.archive}: expected {build.sha256}, got {digest}")
        with tarfile.open(name=archive, mode="r:xz") as tar:
            tar.extractall(path=staging, filter="data")
        bin_dir = staging / build.folder / "bin"
        if not (bin_dir / "ffmpeg").is_file() or not (bin_dir / "ffprobe").is_file():
            raise FfmpegError(f"{build.archive} has no bin/ffmpeg and bin/ffprobe")
        os.rename(src=staging / build.folder, dst=target_dir / build.folder)
    finally:
        archive.unlink(missing_ok=True)
        shutil.rmtree(path=staging, ignore_errors=True)
