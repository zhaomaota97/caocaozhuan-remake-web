"""Transcode the four native startup AVIs into browser-decodable WebM assets."""
from __future__ import annotations

import argparse
import subprocess
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"
DEFAULT_OUTPUT = ROOT / "public" / "assets" / "video"
VIDEOS = ("Press", "Logo", "Open", "End")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    for name in VIDEOS:
        source = args.source / f"{name}.avi"
        target = args.output / f"{name}.webm"
        if not source.is_file():
            raise SystemExit(f"missing native video: {source}")
        startup = name in ("Press", "Logo")
        crf = "20" if startup else "35"
        audio_bitrate = "96k" if startup else "48k"
        subprocess.run(
            [
                ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
                "-i", str(source),
                "-c:v", "libvpx-vp9", "-crf", crf, "-b:v", "0",
                "-deadline", "good", "-cpu-used", "5", "-row-mt", "1",
                # Keep VP9 Profile 0 in the decoder path supported by both
                # software and hardware browsers. Without an explicit pixel
                # format, RGB24 LOGO.AVI becomes profile-1 gbrp and can show
                # chroma artifacts on some Windows GPU decoders.
                "-pix_fmt", "yuv420p", "-color_range", "tv",
                "-colorspace", "bt470bg", "-color_primaries", "bt470bg",
                "-color_trc", "smpte170m",
                "-c:a", "libopus", "-b:a", audio_bitrate, str(target),
            ],
            check=True,
        )
        print(f"{name}: {source.stat().st_size} -> {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
