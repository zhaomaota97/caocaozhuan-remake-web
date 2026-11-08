from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--capture-dir",
        type=Path,
        default=Path("analysis/live-startup-20261101-151700"),
    )
    parser.add_argument("--image", default="native-player-selected.png")
    parser.add_argument("--top", type=int, default=56)
    parser.add_argument(
        "--web-actors",
        type=Path,
        default=Path("analysis/r01-s01-web-actors-current.json"),
    )
    parser.add_argument("--report", type=Path)
    return parser.parse_args()


def active_actors(path: Path) -> list[dict[str, int]]:
    selected = None
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line:
            continue
        event = json.loads(line)
        if event.get("event") == "new-game-player-selected":
            selected = event
    if selected is None:
        raise RuntimeError("new-game-player-selected event is missing")
    raw = bytes.fromhex(selected["actor_table"])
    actors = []
    for slot in range(0x73):
        record = raw[slot * 0x24 : (slot + 1) * 0x24]
        status = record[0x0C]
        if status == 0:
            continue
        actors.append(
            {
                "slot": slot,
                "unitId": record[0] | record[1] << 8,
                "x": record[6],
                "y": record[7],
                "status": status,
                "flags": record[0x0D],
                "direction": record[0x0F],
                "hp": int.from_bytes(record[0x10:0x14], "little"),
                "statusFlags": record[0x1E],
            }
        )
    return actors


def flip(image: Image.Image) -> Image.Image:
    return image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)


def score(cell: Image.Image, frame: Image.Image) -> dict[str, int | float]:
    source = frame.convert("RGBA")
    actual = cell.convert("RGBA")
    matching = 0
    opaque = 0
    total_delta = 0
    for (sr, sg, sb, sa), (ar, ag, ab, _aa) in zip(
        source.getdata(), actual.getdata()
    ):
        if sa == 0:
            continue
        opaque += 1
        delta = abs(sr - ar) + abs(sg - ag) + abs(sb - ab)
        total_delta += delta
        if delta == 0:
            matching += 1
    return {
        "matching": matching,
        "opaque": opaque,
        "ratio": matching / opaque if opaque else 0,
        "meanDelta": total_delta / opaque if opaque else 999999,
    }


def main() -> None:
    args = parse_args()
    source = Image.open(args.capture_dir / args.image).convert("RGB")
    actors = active_actors(args.capture_dir / "events.jsonl")
    web_units = []
    if args.web_actors.exists():
        web_units = json.loads(args.web_actors.read_text(encoding="utf-8"))["units"]
    web_by_unit_id = {unit["unitId"]: unit for unit in web_units}
    web_by_slot = {unit["slot"]: unit for unit in web_units}
    assets = []
    for art in range(151):
        path = Path(f"public/assets/animations/movement/mov-{art:03d}.png")
        if not path.exists():
            continue
        image = Image.open(path).convert("RGBA")
        for frame in range(image.width // 48):
            assets.append(
                (
                    art,
                    frame,
                    image.crop((frame * 48, 0, (frame + 1) * 48, 48)),
                )
            )

    rows = []
    for actor in actors:
        left = actor["x"] * 48
        top = args.top + actor["y"] * 48
        cell = source.crop((left, top, left + 48, top + 48))
        web = web_by_unit_id.get(actor["unitId"]) or web_by_slot.get(actor["slot"])
        expected_art = web["art"] if web else None
        candidates = []
        for art, frame, image in assets:
            if expected_art is not None and art != expected_art:
                continue
            for mirrored in (False, True):
                candidate = flip(image) if mirrored else image
                result = score(cell, candidate)
                candidates.append(
                    {
                        "art": art,
                        "frame": frame,
                        "mirrored": mirrored,
                        **result,
                    }
                )
        candidates.sort(
            key=lambda item: (
                -item["matching"],
                item["meanDelta"],
                item["art"],
                item["frame"],
            )
        )
        rows.append({**actor, "webArt": expected_art, "best": candidates[:8]})

    report = {"capture": str(args.capture_dir / args.image), "actors": rows}
    encoded = json.dumps(report, indent=2)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(encoded + "\n", encoding="utf-8")
    print(encoded)


if __name__ == "__main__":
    main()
