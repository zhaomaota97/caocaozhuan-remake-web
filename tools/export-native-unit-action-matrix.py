"""Export representative native unit-action screen crops and opaque counts."""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CAPTURE = ROOT / "analysis" / "live-startup-20261102-045258"
MATCHES = CAPTURE / "native-unit-action-source-matches.json"
OUTPUT = ROOT / "tests" / "fixtures" / "native-unit-action-matrix"
def main() -> None:
    document = json.loads(MATCHES.read_text(encoding="utf-8"))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, object]] = []
    for action_row in document["actions"]:
        action = int(action_row["action"])
        for match in action_row["matches"]:
            left, top = int(match["x"]), int(match["y"])
            width, height = int(match["width"]), int(match["height"])
            capture_frame = 0
            capture = CAPTURE / f"native-unit-action-101-{action}-{capture_frame:03d}.png"
            crop = Image.open(capture).convert("RGB").crop(
                (left, top, left + width, top + height)
            )
            target = OUTPUT / f"action-{action}-source-{match['sourceIndex']}.png"
            crop.save(target, optimize=True)

            folder = str(match["kind"])
            resource = ROOT / "public" / "assets" / "native-extracted" / folder
            source = (resource / "resource_0135.bin").read_bytes()
            side = width * height
            frame = int(match["frame"])
            opaque = sum(
                1 for value in source[frame * side : (frame + 1) * side]
                if value
            )
            surface_offset = match.get("surfaceOffset")
            if surface_offset is None:
                if action in (6, 7):
                    surface_offset = (int(match["sourceIndex"]) % 4) * 0x1000
                elif action == 8:
                    surface_offset = (
                        0, 0x900, 0, 0x900,
                        0x1200, 0x1b00, 0x1200, 0x1b00,
                        0, 0x900, 0, 0x900,
                        0x1200, 0x1b00, 0x1200, 0x1b00,
                    )[int(match["sourceIndex"])]
                else:
                    raise ValueError(
                        f"no native surface offset for action {action} "
                        f"source {match['sourceIndex']}"
                    )
            manifest.append(
                {
                    **match,
                    "surfaceOffset": surface_offset,
                    "action": action,
                    "captureFrame": capture_frame,
                    "file": target.name,
                    "opaquePixels": opaque,
                }
            )
    (OUTPUT / "manifest.json").write_text(
        json.dumps({"fixtures": manifest}, indent=2) + "\n", encoding="utf-8"
    )
    print(f"exported {len(manifest)} native action crops")


if __name__ == "__main__":
    main()
