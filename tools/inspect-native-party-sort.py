"""Inspect the 0x45DAF5/0x45E3F9 resource-236 sort rows."""

import argparse
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]


def palette_lookup(palette: list[int]) -> list[int]:
    lookup = [0] * 4096
    for red in range(16):
        for green in range(16):
            for blue in range(16):
                color = (red, green, blue)
                dominant = max(range(3), key=lambda channel: color[channel])
                best_maximum = 65535
                best_total = 65535
                result = 0
                for index in range(10, 246):
                    differences = [
                        abs(color[channel] - palette[index * 3 + channel])
                        for channel in range(3)
                    ]
                    maximum = max(differences)
                    total = sum(differences)
                    candidate = palette[index * 3:index * 3 + 3]
                    candidate_dominant = max(
                        range(3), key=lambda channel: candidate[channel]
                    )
                    if (
                        maximum <= best_maximum
                        and total <= best_total
                        and dominant == candidate_dominant
                    ):
                        result = index
                        best_maximum = maximum
                        best_total = total
                lookup[red * 256 + green * 16 + blue] = result
    return lookup


def tint(source: bytes, palette: list[int], lookup: list[int]) -> bytes:
    target = (0xF0, 0x00, 0x70)
    reference = 0x3D
    denominator = sum(palette[reference * 3:reference * 3 + 3]) * 0x10
    result = bytearray(source)
    for offset, index in enumerate(source):
        if index == 0:
            continue
        source_sum = sum(palette[index * 3:index * 3 + 3])
        channels = [
            min(15, source_sum * target[channel] // denominator)
            for channel in range(3)
        ]
        result[offset] = lookup[
            channels[0] * 256 + channels[1] * 16 + channels[2]
        ]
    return bytes(result)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--native", type=Path,
        default=ROOT / "analysis/live-startup-20261101-154255/window-320-2.png"
    )
    args = parser.parse_args()
    roster = (
        ROOT / "public/assets/native-extracted/party-setup/u-select-roster.bin"
    ).read_bytes()
    palettes = json.loads(
        (ROOT / "data/mappings/scene-palettes.json").read_text(encoding="utf-8")
    )
    raw = palettes["scenes"]["21"]
    native_palette = raw + [0] * (768 - len(raw))
    display_palette = [
        native_palette[(index // 3) * 3 + (1, 2, 0)[index % 3]]
        for index in range(768)
    ]
    lookup = palette_lookup(native_palette)
    native = Image.open(args.native).convert("RGB")
    web = Image.open(
        ROOT / "analysis/r01-s01-web-party-textshadow-2of7.png"
    ).convert("RGB").crop((184, 104, 783, 559))
    background_target = native.crop((100, 200, 140, 240))
    background_matches = []
    for source_y in range(186, 210):
        for source_x in range(86, 110):
            same = 0
            for y in range(40):
                for x in range(40):
                    index = roster[(source_y + y) * 400 + source_x + x]
                    rgb = tuple(
                        display_palette[index * 3 + channel] * 16
                        for channel in range(3)
                    )
                    if rgb == background_target.getpixel((x, y)):
                        same += 1
            background_matches.append((same, source_x, source_y))
    print("background", sorted(background_matches, reverse=True)[:10])
    target = native.crop((307, 255, 395, 271))
    matches = []
    for source_y in range(240, 252):
        for source_x in range(295, 306):
            indices = bytearray()
            for y in range(16):
                start = (source_y + y) * 400 + source_x
                indices.extend(roster[start:start + 88])
            tinted = tint(indices, native_palette, lookup)
            same = 0
            for offset, index in enumerate(tinted):
                rgb = tuple(
                    display_palette[index * 3 + channel] * 16
                    for channel in range(3)
                )
                if rgb == target.getpixel((offset % 88, offset // 88)):
                    same += 1
            matches.append((same, source_x, source_y))
    print(sorted(matches, reverse=True)[:20])
    for top in (248, 270):
        source = bytearray()
        for row in range(16):
            start = (top + row) * 400 + 302
            source.extend(roster[start:start + 88])
        tinted = tint(source, native_palette, lookup)
        native_same = 0
        web_same = 0
        for offset, index in enumerate(tinted):
            rgb = tuple(
                display_palette[index * 3 + channel] * 16
                for channel in range(3)
            )
            x = 307 + offset % 88
            y = top + 7 + offset // 88
            native_same += rgb == native.getpixel((x, y))
            web_same += rgb == web.getpixel((x, y))
        print(
            "row", top,
            "native", native_same,
            "web", web_same,
            "total", len(tinted)
        )


if __name__ == "__main__":
    main()
