"""Trace the native S_01 968x832 client's eight-pixel right edge over time."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--capture-dir",
        type=Path,
        default=ROOT / "analysis/live-startup-20261102-015007",
    )
    parser.add_argument("--map", type=Path, default=ROOT / "public/assets/maps/battle-01.png")
    parser.add_argument("--top", type=int, default=56)
    parser.add_argument("--camera-y", type=int, default=48)
    parser.add_argument("--bottom", type=int, default=8)
    parser.add_argument("--map-width", type=int, default=960)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()

    battle_map = Image.open(args.map).convert("RGB")
    rows = []
    paths = sorted(args.capture_dir.glob("window-*.png"))
    for name in ("native-campaign-hover-unit.png", "native-campaign-hover-empty.png", "native-player-selected.png"):
        path = args.capture_dir / name
        if path.exists():
            paths.append(path)
    for path in paths:
        image = Image.open(path).convert("RGB")
        if image.size != (968, 832):
            continue
        non_black = 0
        wrap_matches = 0
        wrap_total = 0
        ys = []
        for screen_y in range(args.top, image.height - args.bottom):
            source_y = screen_y - (args.top - args.camera_y)
            for x in range(args.map_width, image.width):
                pixel = image.getpixel((x, screen_y))
                if pixel != (0, 0, 0):
                    non_black += 1
                    ys.append(screen_y)
                if 0 <= source_y < battle_map.height:
                    wrap_total += 1
                    if pixel == battle_map.getpixel((x - args.map_width, source_y)):
                        wrap_matches += 1
        rows.append(
            {
                "file": path.name,
                "nonBlack": non_black,
                "wrapMatches": wrap_matches,
                "wrapSamples": wrap_total,
                "yBounds": [min(ys), max(ys) + 1] if ys else None,
            }
        )
    report = {"captureDir": str(args.capture_dir), "frames": rows}
    encoded = json.dumps(report, indent=2) + "\n"
    print(encoded)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(encoded, encoding="utf-8")


if __name__ == "__main__":
    main()
