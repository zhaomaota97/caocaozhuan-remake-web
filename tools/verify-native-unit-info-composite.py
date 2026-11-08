"""Verify a unit-information child layer composed over its native root window."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--capture", type=Path,
        default=ROOT / "analysis/live-startup-20261103-043406",
    )
    parser.add_argument(
        "--web", type=Path,
        default=ROOT / "test-results/unit-information-mode3-slot0-web-client.png",
    )
    parser.add_argument("--x", type=int, default=432)
    parser.add_argument("--y", type=int, default=248)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()

    capture = args.capture if args.capture.is_absolute() else ROOT / args.capture
    web_path = args.web if args.web.is_absolute() else ROOT / args.web
    root = Image.open(capture / "unit-information-row-window.png").convert("RGB")
    child = Image.open(capture / "unit-information-row-frame-00.png").convert("RGB")
    web = Image.open(web_path).convert("RGB")
    if root.size != web.size:
        raise SystemExit(
            f"root/Web size mismatch: native={root.size} web={web.size}"
        )
    if args.x < 0 or args.y < 0:
        raise SystemExit("child origin must be non-negative")
    if args.x + child.width > root.width or args.y + child.height > root.height:
        raise SystemExit(
            f"child layer {child.size} at ({args.x},{args.y}) exceeds {root.size}"
        )

    expected = root.copy()
    expected.paste(child, (args.x, args.y))
    difference = ImageChops.difference(expected, web)
    changed = [
        (index % root.width, index // root.width)
        for index, pixel in enumerate(difference.get_flattened_data())
        if pixel != (0, 0, 0)
    ]
    bounds = None
    if changed:
        xs = [x for x, _ in changed]
        ys = [y for _, y in changed]
        bounds = {
            "left": min(xs), "right": max(xs),
            "top": min(ys), "bottom": max(ys),
        }
    report = {
        "status": "exact" if not changed else "mismatch",
        "capture": str(capture.relative_to(ROOT)),
        "web": str(web_path.relative_to(ROOT)),
        "rootSize": list(root.size),
        "childSize": list(child.size),
        "childOrigin": [args.x, args.y],
        "differentPixels": len(changed),
        "bounds": bounds,
    }
    if args.report:
        report_path = args.report if args.report.is_absolute() else ROOT / args.report
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(
            json.dumps(report, indent=2) + "\\n", encoding="utf-8"
        )
    print(
        "native unit-info composite: "
        f"{len(changed)} differing pixels"
        + (f" within {bounds}" if bounds else "")
    )
    if changed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
