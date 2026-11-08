from __future__ import annotations

import base64
import json
from collections import Counter
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
CAPTURE = ROOT / "analysis/live-startup-20261101-151700"
# 0x44A2FC blits the 216x50 client after the parent wrapper's (+1,+3) inset.
WEATHER_RECT = (407, 4, 623, 54)
WIDTH = 216
HEIGHT = 50
FRAME_SIZE = 0x2A30
MAP_ID = "1"


def channels(palette: bytes, order: tuple[int, int, int], scale: int) -> list[tuple[int, int, int]]:
    return [
        tuple(min(255, palette[index * 3 + channel] * scale) for channel in order)  # type: ignore[misc]
        for index in range(256)
    ]


def main() -> None:
    native = Image.open(CAPTURE / "native-player-selected.png").convert("RGB")
    native_pixels = list(native.crop(WEATHER_RECT).getdata())

    map_data = json.loads((ROOT / "data/mappings/map-palettes.json").read_text())
    scene_data = json.loads((ROOT / "data/mappings/scene-palettes.json").read_text())
    candidates = []
    for index, encoded in [(MAP_ID, map_data["maps"][MAP_ID])]:
        palette = base64.b64decode(encoded)
        for order in ((0, 1, 2), (2, 1, 0), (1, 2, 0), (1, 0, 2)):
            candidates.append((f"map:{index}:{order}", channels(palette, order, 1)))
    for index, palette_values in [(MAP_ID, scene_data["scenes"][MAP_ID])]:
        palette = bytes(palette_values)
        for order in ((0, 1, 2), (2, 1, 0), (1, 2, 0), (1, 0, 2)):
            for scale in (1, 16):
                candidates.append(
                    (f"scene:{index}:{order}:x{scale}", channels(palette, order, scale))
                )

    results = []
    for resource in range(5):
        source = (ROOT / f"public/assets/native-extracted/Weather/resource_{resource:04d}.bin").read_bytes()
        for frame in range(4):
            indexed = source[frame * FRAME_SIZE : frame * FRAME_SIZE + WIDTH * HEIGHT]
            native_by_index = [Counter() for _ in range(256)]
            for offset, value in enumerate(indexed):
                native_by_index[value][native_pixels[offset]] += 1
            structure = sum(
                counter.most_common(1)[0][1] for counter in native_by_index if counter
            )
            for name, palette in candidates:
                matches = sum(
                    native_by_index[index][palette[index]]
                    for index in range(256)
                )
                results.append(
                    {
                        "matches": matches,
                        "total": WIDTH * HEIGHT,
                        "resource": resource,
                        "frame": frame,
                        "palette": name,
                        "structure": structure,
                    }
                )
    results.sort(
        key=lambda row: (
            -row["structure"],
            -row["matches"],
            row["resource"],
            row["frame"],
        )
    )
    families = {}
    for family in ("map", "scene"):
        families[family] = next(
            row for row in results if row["palette"].startswith(f"{family}:")
        )
    print(json.dumps({"families": families, "best": results[:40]}, indent=2))


if __name__ == "__main__":
    main()
