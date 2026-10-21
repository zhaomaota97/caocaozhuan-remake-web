"""Export Ekd5.exe RT_GROUP_ICON 137 as the native confirmation image."""

from __future__ import annotations

import argparse
import io
import struct
from pathlib import Path

import pefile
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
GROUP_ICON_ID = 137


def resources(pe: pefile.PE, resource_type: int) -> dict[int, bytes]:
    root = next(
        entry for entry in pe.DIRECTORY_ENTRY_RESOURCE.entries
        if entry.id == resource_type
    )
    result: dict[int, bytes] = {}
    for entry in root.directory.entries:
        language = entry.directory.entries[0].data.struct
        result[entry.id] = pe.get_data(language.OffsetToData, language.Size)
    return result


def build_icon(group: bytes, images: dict[int, bytes]) -> bytes:
    reserved, icon_type, count = struct.unpack_from("<HHH", group)
    if reserved != 0 or icon_type != 1 or count < 1:
        raise ValueError("Unsupported RT_GROUP_ICON header")
    entries = []
    payloads = []
    offset = 6 + 16 * count
    for index in range(count):
        width, height, colors, reserved, planes, bits, size, image_id = (
            struct.unpack_from("<BBBBHHIH", group, 6 + index * 14)
        )
        if reserved != 0:
            raise ValueError("Unsupported RT_GROUP_ICON entry")
        image = images.get(image_id)
        if image is None or len(image) != size:
            raise ValueError(f"RT_ICON {image_id} does not match group size")
        entries.append(
            struct.pack(
                "<BBBBHHII", width, height, colors, 0, planes, bits, size, offset
            )
        )
        payloads.append(image)
        offset += size
    return struct.pack("<HHH", 0, 1, count) + b"".join(entries) + b"".join(payloads)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--exe", required=True, type=Path)
    args = parser.parse_args()
    pe = pefile.PE(str(args.exe))
    group = resources(pe, 14)[GROUP_ICON_ID]
    images = resources(pe, 3)
    icon = Image.open(io.BytesIO(build_icon(group, images))).convert("RGBA")
    target = ROOT / "public/assets/ui/native-confirm-137.png"
    target.parent.mkdir(parents=True, exist_ok=True)
    icon.save(target)
    print(f"Exported RT_GROUP_ICON {GROUP_ICON_ID} to {target}")


if __name__ == "__main__":
    main()
