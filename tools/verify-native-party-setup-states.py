"""Verify captured dynamic resource-236 states against state-matched Web tests."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_NATIVE = Path("tests/fixtures/native-party-setup-states")
DEFAULT_WEB_CROP = (184, 104, 783, 559)
STATES = {
    "initial-2": {
        "native": "party-state-initial-2.png",
        "web": "analysis/r01-s01-web-party-final-2of7.png",
        "regions": {"full": (0, 0, 599, 455)},
    },
    "enabled-5": {
        "native": "party-state-enabled-5.png",
        "web": "analysis/r01-s01-web-party-selected5-2of7.png",
        "regions": {
            "roster": (4, 6, 404, 302),
            "selected": (4, 318, 404, 446),
            "count": (0, 296, 132, 320),
            "buttons": (410, 426, 599, 455),
        },
    },
    "sort-hover-0": {
        "native": "party-state-sort-hover-0.png",
        "web": "analysis/r01-s01-web-party-selected5-sorthover0.png",
        "regions": {
            "roster": (4, 6, 404, 302),
            "selected": (4, 318, 404, 446),
            "count": (0, 296, 132, 320),
            "buttons": (410, 426, 599, 455),
        },
    },
    "sort-hover-1": {
        "native": "party-state-sort-hover-1.png",
        "web": "analysis/r01-s01-web-party-selected5-sorthover1.png",
        "regions": {
            "roster": (4, 6, 404, 302),
            "selected": (4, 318, 404, 446),
            "count": (0, 296, 132, 320),
            "buttons": (410, 426, 599, 455),
        },
    },
}
EXPECTED_NATIVE_SHA256 = {
    "party-state-initial-2.png":
        "3b461e83e62c4fcca5e5b63d1667c60aa06e15d6eabe2a07a9e85f4ac1915dc5",
    "party-state-enabled-5.png":
        "ffc9c8389ea863374f0662c655c5fac2bd5b06480beb09f1de4077c89f9f7678",
    "party-state-sort-hover-0.png":
        "ffc9c8389ea863374f0662c655c5fac2bd5b06480beb09f1de4077c89f9f7678",
    "party-state-sort-hover-1.png":
        "ffc9c8389ea863374f0662c655c5fac2bd5b06480beb09f1de4077c89f9f7678",
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--native-dir", type=Path, default=ROOT / DEFAULT_NATIVE)
    parser.add_argument("--web-crop", default="184,104,783,559")
    parser.add_argument("--json", type=Path)
    args = parser.parse_args()
    crop = tuple(int(value) for value in args.web_crop.split(","))
    if len(crop) != 4:
        raise SystemExit("--web-crop must be left,top,right,bottom")

    report: dict[str, object] = {"states": {}}
    failures = 0
    for state, definition in STATES.items():
        native_path = args.native_dir / definition["native"]
        web_path = ROOT / definition["web"]
        native_hash = hashlib.sha256(native_path.read_bytes()).hexdigest()
        expected_hash = EXPECTED_NATIVE_SHA256[definition["native"]]
        if native_hash != expected_hash:
            raise SystemExit(
                f"{state}: native fixture hash mismatch {native_hash}"
            )
        native = Image.open(native_path).convert("RGB")
        web = Image.open(web_path).convert("RGB").crop(crop)
        if native.size != web.size:
            raise SystemExit(
                f"{state}: size mismatch native={native.size} web={web.size}"
            )
        state_report = {}
        for region, box in definition["regions"].items():
            first = native.crop(box)
            second = web.crop(box)
            total = first.width * first.height
            first_bytes = first.tobytes()
            second_bytes = second.tobytes()
            same = sum(
                first_bytes[offset:offset + 3]
                == second_bytes[offset:offset + 3]
                for offset in range(0, len(first_bytes), 3)
            )
            state_report[region] = {
                "box": list(box), "same": same, "total": total,
                "ratio": same / total,
            }
            failures += total - same
        report["states"][state] = state_report
        print(f"{state}: {state_report}")

    report["differentPixels"] = failures
    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    if failures:
        raise SystemExit(f"dynamic party states differ in {failures} pixels")


if __name__ == "__main__":
    main()
