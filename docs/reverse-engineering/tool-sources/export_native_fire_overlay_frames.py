"""Extract the repeating native fire-overlay phases from a battle sequence."""

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


REPO = Path(__file__).resolve().parents[3]


def parse_crop(value: str) -> tuple[int, int, int, int]:
    values = tuple(int(part) for part in value.split(","))
    if len(values) != 4:
        raise argparse.ArgumentTypeError("crop must be left,top,right,bottom")
    return values


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sequence-dir", type=Path, required=True)
    parser.add_argument("--crop", type=parse_crop, required=True)
    parser.add_argument(
        "--output-dir", type=Path,
        default=REPO / "public/assets/effects/fire-overlay",
    )
    parser.add_argument(
        "--metadata", type=Path,
        default=REPO / "data/mappings/fire-overlay-phase.json",
    )
    args = parser.parse_args()
    args.sequence_dir=args.sequence_dir.resolve()

    ordered: list[tuple[str, Image.Image, list[str]]] = []
    by_hash: dict[str, tuple[Image.Image, list[str]]] = {}
    for path in sorted(args.sequence_dir.glob("battle-sequence-*.png")):
        crop = Image.open(path).convert("RGB").crop(args.crop)
        digest = hashlib.sha256(crop.tobytes()).hexdigest()[:12]
        if digest not in by_hash:
            by_hash[digest] = (crop, [])
            ordered.append((digest, crop, by_hash[digest][1]))
        by_hash[digest][1].append(path.name)
    if len(ordered) != 4:
        raise SystemExit(
            f"expected four fire phases, found {len(ordered)}"
        )

    args.output_dir.mkdir(parents=True, exist_ok=True)
    phases = []
    for index, (digest, crop, sources) in enumerate(ordered):
        source = crop.load()
        output = Image.new("RGBA", crop.size, (0, 0, 0, 0))
        target = output.load()
        for y in range(crop.height):
            for x in range(crop.width):
                red, green, blue = source[x, y]
                if (
                    (red > 70 and red > green + 5 and blue < 80)
                    or (red > 170 and green > 90 and blue < 100)
                ):
                    target[x, y] = (red, green, blue, 255)
        path = args.output_dir / f"phase-{index}.png"
        output.save(path)
        phases.append({
            "index": index,
            "hash": digest,
            "path": str(path.relative_to(REPO)).replace("\\", "/"),
            "sourceFrames": sources,
        })

    metadata = {
        "source": str(args.sequence_dir.relative_to(REPO)).replace("\\", "/"),
        "crop": list(args.crop),
        "tileSize": [48, 48],
        "intervalMs": 400,
        "phases": phases,
    }
    args.metadata.parent.mkdir(parents=True, exist_ok=True)
    args.metadata.write_text(
        json.dumps(metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(f"native fire overlay phases: {len(phases)} -> {args.output_dir}")


if __name__ == "__main__":
    main()
