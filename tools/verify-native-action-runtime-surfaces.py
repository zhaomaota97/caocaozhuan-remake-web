# Verify synchronized pre/post native action surfaces and source buffers.
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CAPTURE = ROOT / 'analysis/live-startup-20261103-175314'
WIDTH = 1552
HEIGHT = 928
FIELD_LEFT = 0
FIELD_RIGHT = 960
FIELD_TOP = 56
FIELD_BOTTOM = 832


def fnv1a(data: bytes) -> int:
    value = 0x811C9DC5
    for byte in data:
        value = ((value ^ byte) * 0x01000193) & 0xFFFFFFFF
    return value


def payloads(path: Path):
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        yield row.get("payload", row)


def inside_any(x: int, y: int, rectangles: list[tuple[int, int, int, int]]) -> bool:
    return any(
        left <= x < right and top <= y < bottom
        for left, top, right, bottom in rectangles
    )


def verify_buffers(capture: Path, events: list[dict]) -> tuple[list[dict], list[str]]:
    rows = []
    failures = []
    for event in events:
        if event.get("event") != "native-unit-action-frame-buffer":
            continue
        name = event.get("binary")
        if not isinstance(name, str):
            failures.append(f"frame buffer event has no binary: {event}")
            continue
        path = capture / name
        if not path.is_file():
            failures.append(f"missing action frame buffer: {name}")
            continue
        data = path.read_bytes()
        expected = int(event.get("width", -1)) * int(event.get("height", -1))
        actual_hash = fnv1a(data)
        expected_hash = int(event.get("hash", -1)) & 0xFFFFFFFF
        if len(data) != expected:
            failures.append(f"{name}: {len(data)} bytes, expected {expected}")
        if actual_hash != expected_hash:
            failures.append(
                f"{name}: hash {actual_hash:#010x}, expected {expected_hash:#010x}"
            )
        rows.append({
            "binary": name,
            "unitId": event.get("unitId"),
            "action": event.get("actionType"),
            "blitIndex": event.get("blitIndex"),
            "slot": event.get("slot"),
            "width": event.get("width"),
            "height": event.get("height"),
            "hash": actual_hash,
        })
    return rows, failures


def verify_surfaces(capture: Path, events: list[dict]) -> tuple[dict, list[str]]:
    failures: list[str] = []
    surfaces = {
        event.get("prefix"): event
        for event in events
        if event.get("event") == "runtime-snapshot"
        and event.get("kind") == "working-surface"
    }
    bases = sorted(
        key.removesuffix("-pre-")
        for key in surfaces
        if isinstance(key, str) and key.endswith("-pre-")
    )
    pairs = []
    for base in bases:
        pre_key = base + "-pre-"
        post_key = base + "-post-"
        if post_key not in surfaces:
            failures.append(f"{base}: missing post surface")
            continue
        pre_path = capture / f"{base}-pre-snapshot-working-surface.bin"
        post_path = capture / f"{base}-post-snapshot-working-surface.bin"
        palette_path = capture / f"{base}-post-snapshot-display-palette.bin"
        if not pre_path.is_file() or not post_path.is_file() or not palette_path.is_file():
            failures.append(f"{base}: missing surface or palette file")
            continue
        before = pre_path.read_bytes()
        after = post_path.read_bytes()
        palette = palette_path.read_bytes()
        if len(before) != WIDTH * HEIGHT or len(after) != WIDTH * HEIGHT:
            failures.append(f"{base}: invalid working-surface size")
            continue
        if len(palette) != 0x400:
            failures.append(f"{base}: invalid display palette size")
            continue

        start = float(surfaces[pre_key].get("observedAt", 0))
        end = float(surfaces[post_key].get("observedAt", 0))
        rectangles = [
            (
                int(event["x"]), int(event["y"]),
                int(event["x"]) + int(event["width"]),
                int(event["y"]) + int(event["height"]),
            )
            for event in events
            if event.get("event") == "native-unit-action-frame"
            and start <= float(event.get("observedAt", 0)) <= end
            and (event.get("backtrace") or [None])[0] != "0x3ec16"
        ]
        changed = 0
        outside = 0
        left, top, right, bottom = WIDTH, HEIGHT, -1, -1
        for y in range(FIELD_TOP, FIELD_BOTTOM):
            row = y * WIDTH
            for x in range(FIELD_LEFT, FIELD_RIGHT):
                if before[row + x] == after[row + x]:
                    continue
                changed += 1
                left = min(left, x)
                top = min(top, y)
                right = max(right, x)
                bottom = max(bottom, y)
                if not inside_any(x, y, rectangles):
                    outside += 1
        if rectangles and outside:
            failures.append(
                f"{base}: {outside}/{changed} changed pixels outside native action rectangles"
            )
        pairs.append({
            "prefix": base,
            "changedPixels": changed,
            "actionRectangles": len(rectangles),
            "outsideActionRectangles": outside,
            "bounds": None if right < 0 else [left, top, right + 1, bottom + 1],
        })

    screenshot_checks = []
    for base in (
        "action-474-6-frame-001",
        "action-146-0-frame-000",
        "action-234-9-frame-001",
        "action-334-4-frame-000",
        "action-3-6-frame-000",
    ):
        label = "-".join(base.split("-")[1:3])
        frame = base.rsplit("-", 1)[-1]
        screenshot = capture / f"native-unit-action-{label}-{frame}.png"
        surface = capture / f"{base}-post-snapshot-working-surface.bin"
        palette_file = capture / f"{base}-post-snapshot-display-palette.bin"
        if not screenshot.is_file():
            failures.append(f"{base}: missing cross-check screenshot")
            continue
        image = Image.open(screenshot).convert("RGB")
        pixels = image.load()
        indexed = surface.read_bytes()
        palette = palette_file.read_bytes()
        different = 0
        for y in range(FIELD_TOP, FIELD_BOTTOM):
            row = y * WIDTH
            for x in range(FIELD_LEFT, FIELD_RIGHT):
                index = indexed[row + x]
                expected = (
                    palette[index * 4 + 2],
                    palette[index * 4 + 1],
                    palette[index * 4],
                )
                if pixels[x, y] != expected:
                    different += 1
        screenshot_checks.append({
            "prefix": base,
            "differentPixels": different,
            "fieldPixels": (FIELD_RIGHT - FIELD_LEFT) * (FIELD_BOTTOM - FIELD_TOP),
        })
        if different:
            failures.append(
                f"{base}: post surface differs from native screenshot at {different} pixels"
            )

    synchronized = [
        row for row in pairs
        if row["changedPixels"] and row["actionRectangles"]
        and row["outsideActionRectangles"] == 0
    ]
    if len(synchronized) < 9:
        failures.append(f"only {len(synchronized)} synchronized action-surface pairs")
    return {
        "preSurfaces": len(bases),
        "postSurfaces": sum(base + "-post-" in surfaces for base in bases),
        "surfacePairs": pairs,
        "synchronizedActionPairs": len(synchronized),
        "screenshotCrossChecks": screenshot_checks,
    }, failures


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("capture", nargs="?", default=str(DEFAULT_CAPTURE))
    parser.add_argument(
        "--report",
        default=str(ROOT / "analysis/native-action-runtime-surfaces.json"),
    )
    args = parser.parse_args()
    capture = Path(args.capture).resolve()
    events = list(payloads(capture / "events.jsonl"))
    buffers, buffer_failures = verify_buffers(capture, events)
    surfaces, surface_failures = verify_surfaces(capture, events)
    failures = buffer_failures + surface_failures
    report = {
        "capture": str(capture),
        "sourceBuffers": len(buffers),
        "surfaces": surfaces,
        "bufferEvents": buffers,
        "failures": failures,
    }
    report_path = Path(args.report).resolve()
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({
        "sourceBuffers": len(buffers),
        "preSurfaces": surfaces["preSurfaces"],
        "postSurfaces": surfaces["postSurfaces"],
        "synchronizedActionPairs": surfaces["synchronizedActionPairs"],
        "screenshotCrossChecks": len(surfaces["screenshotCrossChecks"]),
        "failures": failures,
    }, indent=2))
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
