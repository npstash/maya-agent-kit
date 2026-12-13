"""Unit tests of the ffmpeg selection: system ffmpeg, static build, unsupported platforms."""

import hashlib
import io
import tarfile
from pathlib import Path

import pytest

import ffmpeg
from ffmpeg import STATIC_BUILDS, FfmpegError, StaticBuild, locate_ffmpeg


def found(name: str) -> str | None:
    return f"/usr/bin/{name}"


def missing(name: str) -> str | None:
    return None


def no_download(url: str, target: Path) -> None:
    raise AssertionError(f"unexpected download of {url}")


def make_archive(folder: str) -> bytes:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:xz") as tar:
        for name in ("ffmpeg", "ffprobe"):
            data = b"#!/bin/sh\n"
            info = tarfile.TarInfo(name=f"{folder}/bin/{name}")
            info.size = len(data)
            info.mode = 0o755
            tar.addfile(tarinfo=info, fileobj=io.BytesIO(data))
    return buffer.getvalue()


def test_system_ffmpeg_is_used(tmp_path: Path) -> None:
    result = locate_ffmpeg(assets_dir=tmp_path, which=found, system="Linux", machine="x86_64", download=no_download)
    assert result is None


def test_darwin_without_ffmpeg_names_brew(tmp_path: Path) -> None:
    with pytest.raises(FfmpegError, match="brew install ffmpeg"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Darwin", machine="arm64", download=no_download)


def test_unsupported_platform_fails(tmp_path: Path) -> None:
    with pytest.raises(FfmpegError, match="no static build"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="riscv64", download=no_download)


@pytest.mark.parametrize("machine", ["x86_64", "aarch64"])
def test_static_build_is_downloaded_and_extracted(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, machine: str
) -> None:
    real = STATIC_BUILDS[machine]
    payload = make_archive(folder=real.folder)
    fake = StaticBuild(archive=real.archive, sha256=hashlib.sha256(payload).hexdigest())
    monkeypatch.setitem(ffmpeg.STATIC_BUILDS, machine, fake)
    urls: list[str] = []

    def download(url: str, target: Path) -> None:
        urls.append(url)
        target.write_bytes(payload)

    result = locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine=machine, download=download)

    assert result == tmp_path / "ffmpeg" / real.folder / "bin"
    assert (result / "ffmpeg").is_file()
    assert (result / "ffprobe").is_file()
    assert urls == [f"{ffmpeg.RELEASE_URL}/{real.archive}"]
    assert not (tmp_path / "ffmpeg" / real.archive).exists()


def test_installed_static_build_is_not_downloaded_again(tmp_path: Path) -> None:
    bin_dir = tmp_path / "ffmpeg" / STATIC_BUILDS["x86_64"].folder / "bin"
    bin_dir.mkdir(parents=True)
    (bin_dir / "ffmpeg").write_bytes(b"")
    (bin_dir / "ffprobe").write_bytes(b"")
    result = locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="x86_64", download=no_download)
    assert result == bin_dir


def test_checksum_mismatch_fails_and_removes_archive(tmp_path: Path) -> None:
    def download(url: str, target: Path) -> None:
        target.write_bytes(b"not the pinned archive")

    with pytest.raises(FfmpegError, match="Checksum mismatch"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="x86_64", download=download)
    assert not (tmp_path / "ffmpeg" / STATIC_BUILDS["x86_64"].archive).exists()
