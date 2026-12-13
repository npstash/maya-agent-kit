"""Unit tests of the ffmpeg selection: system ffmpeg, static build, unsupported platforms."""

import hashlib
import io
import tarfile
import threading
import urllib.error
import urllib.request
from pathlib import Path

import pytest

import ffmpeg
from ffmpeg import STATIC_BUILDS, FfmpegError, StaticBuild, download_file, locate_ffmpeg


def found(cmd: str) -> str | None:
    return f"/usr/bin/{cmd}"


def missing(cmd: str) -> str | None:
    return None


def no_download(url: str, target: Path) -> None:
    raise AssertionError(f"unexpected download of {url}")


def make_archive(folder: str, names: tuple[str, ...] = ("ffmpeg", "ffprobe")) -> bytes:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:xz") as tar:
        for name in names:
            data = b"#!/bin/sh\n"
            info = tarfile.TarInfo(name=f"{folder}/bin/{name}")
            info.size = len(data)
            info.mode = 0o755
            tar.addfile(tarinfo=info, fileobj=io.BytesIO(initial_bytes=data))
    return buffer.getvalue()


def fake_build(monkeypatch: pytest.MonkeyPatch, machine: str, payload: bytes) -> StaticBuild:
    real = STATIC_BUILDS[machine]
    fake = StaticBuild(archive=real.archive, sha256=hashlib.sha256(payload).hexdigest())
    monkeypatch.setitem(dic=ffmpeg.STATIC_BUILDS, name=machine, value=fake)
    return fake


def leftovers(target_dir: Path, build: StaticBuild) -> list[str]:
    return sorted(p.name for p in target_dir.iterdir() if p.name not in (build.folder, ".lock"))


def test_system_ffmpeg_is_used(tmp_path: Path) -> None:
    result = locate_ffmpeg(assets_dir=tmp_path, which=found, system="Linux", machine="x86_64", download=no_download)
    assert result is None


def test_darwin_without_ffmpeg_names_brew(tmp_path: Path) -> None:
    with pytest.raises(FfmpegError, match="brew install ffmpeg"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Darwin", machine="arm64", download=no_download)


def test_unsupported_platform_fails(tmp_path: Path) -> None:
    with pytest.raises(FfmpegError, match="no static build"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="riscv64", download=no_download)


@pytest.mark.parametrize(argnames="machine", argvalues=["x86_64", "aarch64"])
def test_static_build_is_downloaded_and_extracted(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, machine: str
) -> None:
    payload = make_archive(folder=STATIC_BUILDS[machine].folder)
    build = fake_build(monkeypatch=monkeypatch, machine=machine, payload=payload)
    urls: list[str] = []

    def download(url: str, target: Path) -> None:
        urls.append(url)
        target.write_bytes(data=payload)

    result = locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine=machine, download=download)

    assert result == tmp_path / "ffmpeg" / build.folder / "bin"
    assert (result / "ffmpeg").is_file()
    assert (result / "ffprobe").is_file()
    assert urls == [f"{ffmpeg.RELEASE_URL}/{build.archive}"]
    assert leftovers(target_dir=tmp_path / "ffmpeg", build=build) == []


def test_installed_static_build_is_not_downloaded_again(tmp_path: Path) -> None:
    bin_dir = tmp_path / "ffmpeg" / STATIC_BUILDS["x86_64"].folder / "bin"
    bin_dir.mkdir(parents=True)
    result = locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="x86_64", download=no_download)
    assert result == bin_dir


def test_checksum_mismatch_fails_and_leaves_nothing(tmp_path: Path) -> None:
    def download(url: str, target: Path) -> None:
        target.write_bytes(data=b"not the pinned archive")

    with pytest.raises(FfmpegError, match="Checksum mismatch"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="x86_64", download=download)
    assert leftovers(target_dir=tmp_path / "ffmpeg", build=STATIC_BUILDS["x86_64"]) == []
    assert not (tmp_path / "ffmpeg" / STATIC_BUILDS["x86_64"].folder).exists()


def test_archive_without_binaries_is_not_installed(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    folder = STATIC_BUILDS["x86_64"].folder
    payload = make_archive(folder=folder, names=("ffmpeg",))
    fake_build(monkeypatch=monkeypatch, machine="x86_64", payload=payload)

    def download(url: str, target: Path) -> None:
        target.write_bytes(data=payload)

    with pytest.raises(FfmpegError, match="no bin/ffmpeg and bin/ffprobe"):
        locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="x86_64", download=download)
    assert not (tmp_path / "ffmpeg" / folder).exists()


def test_concurrent_calls_download_once(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    payload = make_archive(folder=STATIC_BUILDS["x86_64"].folder)
    build = fake_build(monkeypatch=monkeypatch, machine="x86_64", payload=payload)
    calls: list[str] = []
    results: list[Path | None] = []

    def download(url: str, target: Path) -> None:
        calls.append(url)
        target.write_bytes(data=payload)

    def run() -> None:
        results.append(
            locate_ffmpeg(assets_dir=tmp_path, which=missing, system="Linux", machine="x86_64", download=download)
        )

    threads = [threading.Thread(target=run) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()

    assert len(calls) == 1
    assert results == [tmp_path / "ffmpeg" / build.folder / "bin"] * 4


def test_download_error_becomes_ffmpeg_error(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    def fail(url: str, timeout: float) -> None:
        raise urllib.error.URLError(reason="timed out")

    monkeypatch.setattr(target=urllib.request, name="urlopen", value=fail)
    with pytest.raises(FfmpegError, match="timed out"):
        download_file(url="https://example.invalid/a.tar.xz", target=tmp_path / "a.tar.xz")
