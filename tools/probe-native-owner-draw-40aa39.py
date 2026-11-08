"""Execute original 0x40AA39 with controlled tile/palette inputs."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import random

import frida


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"


SCRIPT = r"""
rpc.exports = { capture(cases) {
 const base = Process.mainModule.base;
 const keep = [];
 let depth = 0;
 let count = 0;
 let indexed = 0;
 let remap = null;

 function replace(rva, ret, args, abi, callback) {
  const native = new NativeCallback(callback, ret, args, abi);
  keep.push(native);
  Interceptor.replace(base.add(rva), native);
 }

 replace(0x7e9f1, "void", ["int", "int", "pointer"], "mscdecl",
  (_start, _count, output) => {
   output.writeU8(indexed);
   output.add(1).writeU8(0);
   output.add(2).writeU8(0);
  });
 replace(0x96a0, "int", ["pointer"], "mscdecl", () => depth);
 replace(0x9eec, "uint", ["pointer"], "fastcall", () => count);
 replace(0x306aa, "void",
  ["pointer", "int", "int", "uchar", "uchar", "uchar", "uchar", "int"],
  "mscdecl",
  (source, width, height, channel0, channel1, channel2, transparent, mode) => {
   remap = {
    source: String(source), width, height, channel0, channel1, channel2,
    transparent, mode
   };
  });

 const applyColor = new NativeFunction(
  base.add(0xaa39), "uint", ["pointer", "uint", "int"], "thiscall"
 );
 return cases.map(row => {
  const info = Memory.alloc(row.info.length);
  info.writeByteArray(row.info);
  const pixels = Memory.alloc(1);
  pixels.writeU8(0);
  const tile = Memory.alloc(0x38);
  tile.writeByteArray(new Array(0x38).fill(0));
  tile.writePointer(info);
  tile.add(4).writePointer(pixels);
  tile.add(0x18).writeS32(row.valid ? 1 : 0);
  base.add(0x97770).writeByteArray(row.palette);
  depth = row.depth;
  count = row.count;
  info.add(0x20).writeU32(count >>> 0);
  indexed = row.indexed;
  remap = null;
  const infoBefore = Array.from(new Uint8Array(info.readByteArray(row.info.length)));
  const result = applyColor(tile, row.color, row.mode);
  return {
   ...row,
   result,
   remap,
   infoBefore,
   infoAfter: Array.from(new Uint8Array(info.readByteArray(row.info.length)))
  };
 });
}};
"""


def info_record(total: int, length: int = 0x428, count: int = 3) -> list[int]:
    info = bytearray(((index * 13 + 5) & 0xFF) for index in range(length))
    info[0x80] = total & 0xFF
    info[0x81] = (total >> 8) & 0xFF
    info[0x82] = (total >> 16) & 0xFF
    return list(info[: max(0x88, 0x28 + count * 4)])


def cases() -> list[dict]:
    palette = [(index * 7 + index // 3 + 3) & 0xFF for index in range(768)]
    rows = [
        ("low_depth_8_threshold_0e", 8, True, 0x0E, 0x123456, 3, 3, 0x210),
        ("low_depth_8_threshold_0f", 8, True, 0x0F, 0x123456, 0, 3, 0x210),
        ("low_invalid_depth_9_threshold_0f", 9, False, 0x0F, 0x0100007F, 7, 3, 0x210),
        ("low_depth_8_palette_0e", 8, True, 0x0E, 0x010000FF, 1, 3, 0x210),
        ("low_depth_8_palette_ff", 8, True, 0xFF, 0x01ABCDEF, 2, 3, 0x210),
    ]
    for name, depth, valid, indexed, color, mode, count, total in rows:
        row_info = info_record(total, count=count)
        row_info[0x28:0x28 + count * 4] = [
            value for index in range(count) for value in (index + 1, index + 2, index + 3)
        ][:count * 4]
        yield {
            "id": name,
            "depth": depth,
            "valid": valid,
            "indexed": indexed,
            "color": color,
            "mode": mode,
            "count": count,
            "info": row_info,
            "palette": palette,
        }

    high = [
        ("high_plain_black", 0x000000, 0),
        ("high_plain_white", 0xFFFFFF, 0),
        ("high_plain_red_bgr", 0x0000FF, 0),
        ("high_plain_green_bgr", 0x00FF00, 0),
        ("high_plain_blue_bgr", 0xFF0000, 0),
        ("high_plain_mixed", 0x123456, 0),
        ("high_plain_semantic_flag_zero_low", 0x01000000, 0),
        ("high_palette_index_zero", 0x01000000, 1),
        ("high_palette_index_one", 0x01000001, 1),
        ("high_palette_index_ff", 0x010000FF, 1),
        ("high_mode_one", 0x654321, 1),
    ]
    for name, color, mode in high:
        yield {
            "id": name,
            "depth": 9,
            "valid": True,
            "indexed": 0,
            "color": color,
            "mode": mode,
            "count": 3,
            "info": info_record(0x210, count=3),
            "palette": palette,
        }

    for index in range(256):
        yield {
            "id": f"palette_index_{index:02x}",
            "depth": 9,
            "valid": True,
            "indexed": 0,
            "color": 0x01000000 | index,
            "mode": index & 7,
            "count": 3,
            "info": info_record(0x210, count=3),
            "palette": palette,
        }

    for value in range(256):
        for shift, channel in ((0, "b"), (8, "g"), (16, "r")):
            yield {
                "id": f"plain_{channel}_{value:02x}",
                "depth": 9,
                "valid": True,
                "indexed": value,
                "color": value << shift,
                "mode": value & 7,
                "count": 3,
                "info": info_record(0x210, count=3),
                "palette": palette,
            }

    for name, total, count in [
        ("high_zero_total", 0, 3),
        ("high_count_zero", 0x210, 0),
        ("high_count_one", 0x210, 1),
        ("high_count_two", 0x210, 2),
        ("high_count_five", 0x210, 5),
        ("high_count_low_word_ignores_high_word", 0x210, 0x10002),
        ("high_count_low_word_zero", 0x210, 0x10000),
        ("high_total_one_caps_channels", 1, 3),
    ]:
        yield {
            "id": name,
            "depth": 9,
            "valid": True,
            "indexed": 0xFF,
            "color": 0xFFFFFFFF,
            "mode": 4,
            "count": count,
            "info": info_record(total, count=max(5, count & 0xFFFF)),
            "palette": palette,
        }

    generator = random.Random(0x40AA39)
    for index in range(128):
        count = generator.choice([0, 1, 2, 3, 5, 16, 64])
        case_palette = [generator.randrange(256) for _ in range(768)]
        yield {
            "id": f"interaction_{index:03d}",
            "depth": generator.choice([8, 9, 16, 24]),
            "valid": generator.choice([True, True, False]),
            "indexed": generator.randrange(256),
            "color": generator.getrandbits(32),
            "mode": generator.randrange(-2, 8),
            "count": count,
            "info": info_record(
                generator.randrange(0, 766),
                count=max(5, count),
            ),
            "palette": case_palette,
        }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis" / "native-owner-draw-40aa39.json",
    )
    args = parser.parse_args()

    device = frida.get_local_device()
    pid = device.spawn([str(RUNTIME / "Ekd5.exe")], cwd=str(RUNTIME))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(SCRIPT)
        script.load()
        rows = script.exports_sync.capture(list(cases()))
        result = {
            "scope": (
                "unmodified original 0x40AA39 with controlled tile, DIB palette, "
                "display depth, indexed-row byte and 0x409EEC count; 0x4096A0, "
                "0x409EEC, 0x47E9F1 and 0x4306AA are intercepted as typed leaves; "
                "all 256 channel values, all 256 palette indices, branch boundaries "
                "and 128 fixed-seed interaction cases"
            ),
            "rows": rows,
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"native 0x40AA39 cases={len(rows)} evidence={args.output}")
    finally:
        if session:
            session.detach()
        device.kill(pid)


if __name__ == "__main__":
    main()
