"""Export U_SELECT.E5 slot backgrounds and 0x45DAF5 candidate cards."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parents[1]
TOOL_SOURCES = ROOT / "docs/reverse-engineering/tool-sources"
sys.path.insert(0, str(TOOL_SOURCES))

from export_map_layouts import entries  # noqa: E402


ROLES = ("optional", "threshold", "required")


def main() -> None:
    source = ROOT / "public/assets/native-extracted/runtime-game/U_select.e5"
    destination = ROOT / "public/assets/native-extracted/party-setup"
    destination.mkdir(parents=True, exist_ok=True)
    selected = []
    layout = None
    roster_background = None
    selected_background = None
    for index, pixels in entries(source):
        if index == 3:
            layout = pixels
            roster_background = pixels
            continue
        if index == 4:
            selected_background = pixels
            continue
        if index >= len(ROLES):
            continue
        if len(pixels) != 50 * 50:
            raise ValueError(
                f"U_select.e5 entry {index}: {len(pixels)} pixels, expected 2500"
            )
        path = destination / f"u-select-{index:03d}.bin"
        path.write_bytes(pixels)
        selected.append(
            {
                "index": index,
                "role": ROLES[index],
                "width": 50,
                "height": 50,
                "url": "/" + path.relative_to(ROOT / "public").as_posix(),
            }
        )
    if len(selected) != len(ROLES):
        raise ValueError("U_select.e5 does not expose all three slot backgrounds")
    if layout is None or len(layout) != 400 * 296:
        raise ValueError("U_select.e5 entry 3 must be the 400x296 layout surface")
    if selected_background is None or len(selected_background) != 400 * 128:
        raise ValueError("U_select.e5 entry 4 must be the 400x128 selected surface")
    roster_path = destination / "u-select-roster.bin"
    selected_path = destination / "u-select-selected.bin"
    roster_path.write_bytes(roster_background)
    selected_path.write_bytes(selected_background)
    cards = []
    for row in range(4):
        for column in range(7):
            width, height = 0x38, 0x40
            source_x, source_y = 8 + column * width, 8 + row * 0x48
            pixels = bytearray(width * height)
            for y in range(height):
                start = (source_y + y) * 400 + source_x
                pixels[y * width:(y + 1) * width] = layout[start:start + width]
            path = destination / f"u-select-card-{row}-{column}.bin"
            path.write_bytes(pixels)
            cards.append(
                {
                    "row": row,
                    "column": column,
                    "x": source_x,
                    "y": source_y,
                    "width": width,
                    "height": height,
                    "url": "/" + path.relative_to(ROOT / "public").as_posix(),
                }
            )
    manifest = ROOT / "data/mappings/native-party-setup-art.json"
    manifest.write_text(
        json.dumps(
            {
                "source": "U_select.e5",
                "nativeLoader": "0x41FB35",
                "nativeSlotBlit": "0x45EA9F",
                "nativeSlotDraw": "0x45CD34",
                "nativeCapture": "0x45DAF5",
                "panels": {
                    "roster": {
                        "width": 400,
                        "height": 296,
                        "url": "/" + roster_path.relative_to(ROOT / "public").as_posix(),
                    },
                    "selected": {
                        "width": 400,
                        "height": 128,
                        "url": "/" + selected_path.relative_to(ROOT / "public").as_posix(),
                    },
                },
                "backgrounds": selected,
                "candidateCards": cards,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(selected)} native party-setup slot backgrounds")


if __name__ == "__main__":
    main()
