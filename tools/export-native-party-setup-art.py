"""Export the three U_SELECT.E5 slot backgrounds used by 0x45EA9F."""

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
    for index, pixels in entries(source):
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
    manifest = ROOT / "data/mappings/native-party-setup-art.json"
    manifest.write_text(
        json.dumps(
            {
                "source": "U_select.e5",
                "nativeLoader": "0x41FB35",
                "nativeSlotBlit": "0x45EA9F",
                "nativeSlotDraw": "0x45CD34",
                "backgrounds": selected,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(selected)} native party-setup slot backgrounds")


if __name__ == "__main__":
    main()
