"""Export every native Smlmap.e5 entry with its matching battlefield palette."""

from __future__ import annotations

import json
import base64
import sys
from pathlib import Path

from PIL import Image

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parents[1]
TOOL_SOURCES = ROOT / "docs/reverse-engineering/tool-sources"
sys.path.insert(0, str(TOOL_SOURCES))

from export_map_layouts import entries  # noqa: E402


def main() -> None:
    source = ROOT / "public/assets/native-extracted/runtime-game/Smlmap.e5"
    destination = ROOT / "public/assets/maps"
    metadata = []
    for map_id, pixels in entries(source):
        battlefield_path = destination / f"battle-{map_id:02d}.png"
        battlefield = Image.open(battlefield_path)
        width, height = battlefield.width // 8, battlefield.height // 8
        if len(pixels) != width * height:
            raise ValueError(
                f"map {map_id}: minimap has {len(pixels)} cells, "
                f"expected {width}x{height}"
            )
        palette = battlefield.getpalette()
        if palette is None:
            raise ValueError(f"{battlefield_path}: missing indexed palette")
        image = Image.frombytes("P", (width, height), pixels)
        image.putpalette(palette)
        output = destination / f"minimap-{map_id:02d}.png"
        image.save(output)
        metadata.append(
            {
                "mapId": map_id,
                "width": width,
                "height": height,
                "cellSize": 6,
                "url": f"/assets/maps/minimap-{map_id:02d}.png",
                "resource": f"Smlmap.e5 entry {map_id}",
                "nativeLoad": "0x44A971",
                "nativeUnitOverlay": "0x44A436",
                "nativeViewport": "0x44A6DB",
            }
        )
    manifest = ROOT / "data/mappings/native-minimaps.json"
    manifest.write_text(
        json.dumps(
            {
                "source": "Smlmap.e5",
                "scaleDivisor": 8,
                "maps": metadata,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    palettes = {}
    for map_id in range(len(metadata)):
        battlefield = Image.open(destination / f"battle-{map_id:02d}.png")
        palette = battlefield.getpalette()
        if palette is None:
            raise ValueError(f"battle-{map_id:02d}.png: missing indexed palette")
        palettes[str(map_id)] = base64.b64encode(
            bytes(palette[:768])
        ).decode("ascii")
    (ROOT / "data/mappings/map-palettes.json").write_text(
        json.dumps({"source": "battle-*.png", "maps": palettes}, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(metadata)} native minimaps")


if __name__ == "__main__":
    main()
