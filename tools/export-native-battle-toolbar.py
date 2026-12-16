"""Export the normal battle toolbar used by 0x475D21.

The native startup path is 0x476894 -> 0x476203 -> 0x475D21. It loads bitmap
resource 106 and the ten-entry TBBUTTON table at 0x48E9B0. This is distinct
from the compact 0x476063 toolbar with resource 302 and table 0x48EA78.
"""
from __future__ import annotations

import io
import json
import struct
from pathlib import Path

import pefile
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE_ROOT = ROOT.parent / "sanguozhi"
IMAGE_DIRECTORY = ROOT / "public/assets/ui/battle-toolbar-full"
MAPPING = ROOT / "data/mappings/battle-toolbar-full.json"


def read_menu_labels(pe: pefile.PE) -> dict[int, str]:
    menus = next(t for t in pe.DIRECTORY_ENTRY_RESOURCE.entries if t.id == 4)
    leaf = menus.directory.entries[0].directory.entries[0].data.struct
    raw = pe.get_data(leaf.OffsetToData, leaf.Size)
    version, offset = struct.unpack_from("<HH", raw)
    if version != 0:
        raise ValueError("Unsupported menu resource version")

    labels: dict[int, str] = {}

    def walk(position: int) -> int:
        while True:
            flags = struct.unpack_from("<H", raw, position)[0]
            position += 2
            command = None
            if not flags & 0x10:
                command = struct.unpack_from("<H", raw, position)[0]
                position += 2
            end = position
            while raw[end:end + 2] != b"\0\0":
                end += 2
            title = raw[position:end].decode("utf-16le")
            position = end + 2
            if command:
                labels[command] = title
            if flags & 0x10:
                position = walk(position)
            if flags & 0x80:
                return position

    walk(4 + offset)
    return labels


def read_bitmap(pe: pefile.PE, resource_id: int) -> Image.Image:
    resources = next(
        t for t in pe.DIRECTORY_ENTRY_RESOURCE.entries if t.id == 2
    )
    entry = next(e for e in resources.directory.entries if e.id == resource_id)
    leaf = entry.directory.entries[0].data.struct
    dib = pe.get_data(leaf.OffsetToData, leaf.Size)
    header_size = struct.unpack_from("<I", dib)[0]
    bits = struct.unpack_from("<H", dib, 14)[0]
    colors = struct.unpack_from("<I", dib, 32)[0]
    if not colors:
        colors = 1 << bits if bits <= 8 else 0
    bitmap_header = b"BM" + struct.pack(
        "<IHHI", 14 + len(dib), 0, 0, 14 + header_size + colors * 4
    )
    return Image.open(io.BytesIO(bitmap_header + dib)).convert("RGBA")


def main() -> None:
    pe = pefile.PE(str(NATIVE_ROOT / "Ekd5.exe"))
    labels = read_menu_labels(pe)
    image = read_bitmap(pe, 106)
    if image.size != (288, 28):
        raise ValueError(f"Unexpected native toolbar bitmap size {image.size}")

    IMAGE_DIRECTORY.mkdir(parents=True, exist_ok=True)
    image.save(IMAGE_DIRECTORY / "strip.png")
    for resource_id in (350, 351):
        indicator = read_bitmap(pe, resource_id)
        if indicator.size != (16, 16):
            raise ValueError(
                f"Unexpected native toolbar indicator size {indicator.size}"
            )
        pixels = indicator.load()
        for y in range(indicator.height):
            for x in range(indicator.width):
                if pixels[x, y] == (247, 0, 255, 255):
                    pixels[x, y] = (0, 0, 0, 0)
        indicator.save(IMAGE_DIRECTORY / f"indicator-{resource_id}.png")
    raw_buttons = pe.get_data(0x8E9B0, 10 * 20)
    buttons = []
    for index in range(10):
        bitmap, command, state, style = struct.unpack_from(
            "<iiBB", raw_buttons, index * 20
        )
        row = {
            "order": index,
            "commandId": command,
            "bitmapIndex": bitmap,
            "separator": bool(style & 1),
            "nativeState": state,
        }
        if not row["separator"]:
            row["label"] = labels.get(command)
            tile = image.crop(
                (bitmap * 24, 0, (bitmap + 1) * 24, 28)
            )
            path = IMAGE_DIRECTORY / f"command-{command}.png"
            tile.save(path)
            row["url"] = f"/assets/ui/battle-toolbar-full/command-{command}.png"
        buttons.append(row)

    result = {
        "bitmapResource": 106,
        "buttonTable": "0x48E9B0",
        "createFunction": "0x475D21",
        "startupCallChain": ["0x476894", "0x476203", "0x475D21"],
        "width": 24,
        "height": 28,
        "stripSize": list(image.size),
        "buttons": buttons,
    }
    MAPPING.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Exported native battle bitmap {image.size} and {len(buttons)} buttons")


if __name__ == "__main__":
    main()
