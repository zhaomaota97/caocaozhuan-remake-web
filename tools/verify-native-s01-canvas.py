"""Compare a native S_01 client capture with the aligned Web canvas."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]


def region(image: Image.Image, box: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    return (box[0], box[1], min(box[2], image.width), min(box[3], image.height))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--native",
        type=Path,
        default=ROOT / "tests/fixtures/native-s01-client-selected.png",
    )
    parser.add_argument(
        "--web",
        type=Path,
        default=ROOT / "tests/fixtures/native-s01-client-web-phase4.png",
    )
    parser.add_argument("--top", type=int, default=56)
    parser.add_argument("--bottom", type=int, default=8)
    parser.add_argument("--map-width", type=int, default=960)
    parser.add_argument("--expect-zero-except-right", action="store_true")
    parser.add_argument("--report", type=Path)
    parser.add_argument('--expect-zero', action='store_true')
    args = parser.parse_args()

    native_path = args.native.resolve()
    web_path = args.web.resolve()
    native = Image.open(native_path).convert("RGB")
    web = Image.open(web_path).convert("RGB")
    if native.size != web.size:
        raise SystemExit(f"canvas size mismatch: native={native.size}, web={web.size}")

    width, height = native.size
    battle_bottom = height - args.bottom
    boxes = {
        "full": (0, 0, width, height),
        "hud": (0, 0, width, args.top),
        "battlefield": (0, args.top, width, battle_bottom),
        "insideMapWidth": (0, args.top, args.map_width, battle_bottom),
        "rightOfMapWidth": (args.map_width, args.top, width, battle_bottom),
        "bottomBand": (0, battle_bottom, width, height),
    }
    regions = {}
    for name, box in boxes.items():
        crop = region(native, box)
        difference = ImageChops.difference(native.crop(crop), web.crop(crop)).convert("L")
        histogram = difference.histogram()
        total = (crop[2] - crop[0]) * (crop[3] - crop[1])
        regions[name] = {
            "box": list(crop),
            "differentPixels": total - histogram[0],
            "totalPixels": total,
        }

    full_difference = ImageChops.difference(native, web)
    report = {
        "native": str(native_path.relative_to(ROOT)),
        "web": str(web_path.relative_to(ROOT)),
        "size": [width, height],
        "nativePixelSha256": hashlib.sha256(native.tobytes()).hexdigest(),
        "webPixelSha256": hashlib.sha256(web.tobytes()).hexdigest(),
        "regions": regions,
        "differenceBounds": list(full_difference.getbbox() or ()),
    }
    encoded = json.dumps(report, indent=2) + "\n"
    print(encoded)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(encoded, encoding="utf-8")
    if args.expect_zero or args.expect_zero_except_right:
        if regions['full']['differentPixels']:
            raise SystemExit(
                'S_01 canvas has {} differing pixels'.format(
                    regions['full']['differentPixels']
                )
            )
    elif args.expect_zero_except_right:
        unexpected = (
            regions["hud"]["differentPixels"]
            + regions["insideMapWidth"]["differentPixels"]
            + regions["bottomBand"]["differentPixels"]
        )
        if unexpected:
            raise SystemExit(f"S_01 canvas has {unexpected} unexpected pixels outside the right edge")


if __name__ == "__main__":
    main()
