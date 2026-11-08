"""Compare the state-matched native/Web resource-236 client surfaces."""

import argparse
import json
from pathlib import Path

from PIL import Image


DEFAULT_NATIVE = Path(
    "analysis/live-startup-20261101-154255/window-320-2.png"
)
DEFAULT_WEB = Path("analysis/r01-s01-web-party-final-2of7.png")
DEFAULT_WEB_CROP = (184, 104, 783, 559)

REGIONS = {
    "full": (0, 0, 599, 455),
    "candidate": (4, 6, 404, 116),
    "roster": (4, 6, 404, 192),
    "selected": (4, 318, 404, 446),
    "detail": (404, 6, 599, 470),
    "portrait": (416, 18, 476, 104),
    "buttons": (410, 426, 599, 455),
}


def parse_crop(value: str) -> tuple[int, int, int, int]:
    parts = tuple(int(part) for part in value.split(","))
    if len(parts) != 4:
        raise argparse.ArgumentTypeError("crop must be left,top,right,bottom")
    return parts  # type: ignore[return-value]


def exact_pixels(first: Image.Image, second: Image.Image) -> int:
    first_bytes = first.tobytes()
    second_bytes = second.tobytes()
    return sum(
        first_bytes[offset:offset + 3] == second_bytes[offset:offset + 3]
        for offset in range(0, len(first_bytes), 3)
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--native", type=Path, default=DEFAULT_NATIVE)
    parser.add_argument("--web", type=Path, default=DEFAULT_WEB)
    parser.add_argument("--web-crop", type=parse_crop, default=DEFAULT_WEB_CROP)
    parser.add_argument("--json", type=Path)
    parser.add_argument("--fail-under", type=float)
    args = parser.parse_args()

    native = Image.open(args.native).convert("RGB")
    full_web = Image.open(args.web).convert("RGB")
    web = full_web.crop(args.web_crop)
    if native.size != (599, 455) or web.size != native.size:
        raise SystemExit(
            f"client size mismatch: native={native.size} web={web.size}"
        )

    results = {}
    for name, box in REGIONS.items():
        native_region = native.crop(box)
        web_region = web.crop(box)
        total = native_region.width * native_region.height
        same = exact_pixels(native_region, web_region)
        results[name] = {
            "box": box,
            "same": same,
            "total": total,
            "ratio": same / total,
        }

    payload = {
        "native": str(args.native),
        "web": str(args.web),
        "webCrop": args.web_crop,
        "regions": results,
    }
    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(
            json.dumps(payload, indent=2) + "\n", encoding="utf-8"
        )
    for name, result in results.items():
        print(
            f"{name:10s} {result['same']:6d}/{result['total']:6d} "
            f"{result['ratio'] * 100:6.2f}%"
        )
    if (
        args.fail_under is not None
        and results["full"]["ratio"] * 100 < args.fail_under
    ):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
