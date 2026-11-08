"""Execute original 0x427FF2 with controlled map words and tile indices."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import random
import struct

import frida


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"


SCRIPT = r"""
rpc.exports = { capture(cases) {
 const base = Process.mainModule.base;
 const keep = [];
 let calls = [];
 let lastResourceOffset = 0;
 function replace(rva, ret, args, abi, callback) {
  const native = new NativeCallback(callback, ret, args, abi);
  keep.push(native);
  Interceptor.replace(base.add(rva), native);
 }
 const noop = () => {};
 replace(0x27e77, "void", [], "mscdecl", () => {calls.push(["427e77"]);});
 replace(0x27c37, "void", [], "mscdecl", () => {calls.push(["427c37"]);});
 replace(0x7d281, "void", ["int", "int", "int", "int"], "mscdecl",
  (x, y, width, height) => {calls.push(["47d281", x, y, width, height]);});
 replace(0x7cae3, "void", ["pointer"], "mscdecl",
  value => {calls.push(["47cae3", value.isNull() ? 0 : value.toUInt32()]);});
 replace(0x7d1f1, "void", ["int", "int", "int"], "mscdecl",
  (x, y, mode) => {calls.push(["47d1f1", x, y, mode]);});
 replace(0x7fa40, "pointer", ["pointer", "uint", "int", "int"], "thiscall",
  (_resource, offset) => {
   lastResourceOffset = offset >>> 0;
   calls.push(["47fa40", lastResourceOffset]);
   return ptr(offset + 0x100000);
  });
 replace(0x7e09b, "void",
  ["pointer", "pointer", "int", "int", "pointer"], "mscdecl",
  (x, y, width, height, _resource) => {
   calls.push(["47e09b", x.toUInt32(), y.toUInt32(), width, height,
    lastResourceOffset]);
  });
 replace(0x27a94, "void", [], "mscdecl", () => {calls.push(["427a94"]);});
 const render = new NativeFunction(base.add(0x27ff2), "void", [], "mscdecl");
 return cases.map(row => {
  const wordBytes = Uint8Array.from(
   row.words.match(/../g).map(value => parseInt(value, 16))
  );
  base.add(0x9f1c0).writeByteArray(wordBytes);
  const tile = Memory.alloc(row.tileIndices.length * 2);
  tile.writeByteArray(Uint8Array.from(
   row.tileIndices.flatMap(value => [value & 0xff, (value >>> 8) & 0xff])
  ));
  base.add(0x9cea4).writePointer(tile);
  base.add(0x9ceb0).writeU32(row.rowStride >>> 0);
  base.add(0x9cef0).writeU16(row.startX & 0xffff);
  calls = [];
  lastResourceOffset = 0;
  render();
  return {calls};
 });
}};
"""


def word_hex(words: list[int]) -> str:
    return b"".join(struct.pack("<H", value & 0xFFFF) for value in words).hex()


def make_case(
    name: str,
    words: list[int],
    tile_indices: list[int],
    row_stride: int,
    start_x: int,
) -> dict:
    assert len(words) == 4000
    needed = 49 * row_stride + 80
    if len(tile_indices) < needed:
        tile_indices = tile_indices + [
            (index * 37 + 11) & 0xFFFF
            for index in range(len(tile_indices), needed)
        ]
    else:
        tile_indices = tile_indices[:needed]
    return {
        "id": name,
        "words": word_hex(words),
        "tileIndices": tile_indices,
        "rowStride": row_stride,
        "startX": start_x,
    }


def cases() -> list[dict]:
    rows: list[dict] = []
    tile_indices = [(index * 37 + 11) & 0xFFFF for index in range(40000)]
    for value in range(4):
        words = [0] * 4000
        words[0] = value
        rows.append(make_case(
            f"single_word_{value}", words, tile_indices, 200, 0x28
        ))

    words = [0] * 4000
    for value in (4, 5, 0x8000, 0xFFFF):
        words[1] = value
    rows.append(make_case(
        "ignored_high_bits", words, tile_indices, 200, 0x28
    ))

    words = [0] * 4000
    for index in (0, 79, 80, 79 + 49 * 80, 3999):
        words[index] = 3
    rows.append(make_case(
        "word_walk_edges", words, tile_indices, 200, 0x28
    ))

    words = [3] * 4000
    rows.append(make_case(
        "dense_all_words", words, tile_indices, 400, 0
    ))
    for start_x in (0xFFF8, 0xFFFF):
        words = [0] * 4000
        words[0] = 1
        rows.append(make_case(
            f"x_wrap_{start_x:04x}", words, tile_indices, 200, start_x
        ))

    generator = random.Random(0x427FF2)
    depths = [1, 16, 80, 200, 400, 800]
    for case_index in range(256):
        words = [0] * 4000
        for cell in generator.sample(range(4000), generator.randrange(1, 33)):
            words[cell] = generator.randrange(0x10000)
        case_tiles = [
            generator.choice([
                0, 1, 2, 63, 64, 127, 128, 255, 256, 0x7FFF, 0x8000, 0xFFFF
            ])
            if generator.random() < 0.35
            else (index * generator.randrange(1, 97) + case_index) & 0xFFFF
            for index in range(0x32 * max(depths))
        ]
        rows.append(make_case(
            f"sparse_{case_index:03d}", words, case_tiles,
            generator.choice(depths),
            generator.choice([0, 8, 0x28, 0x7FF8, 0xFFFF]),
        ))
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis" / "native-map-mask-427ff2.json",
    )
    args = parser.parse_args()
    device = frida.get_local_device()
    pid = device.spawn([str(RUNTIME / "Ekd5.exe")], cwd=str(RUNTIME))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(SCRIPT)
        script.load()
        definitions = cases()
        captured = script.exports_sync.capture(definitions)
        rows = []
        for definition, result_row in zip(definitions, captured):
            tile_bytes = b"".join(
                struct.pack("<H", value & 0xFFFF)
                for value in definition["tileIndices"]
            )
            rows.append({
                "id": definition["id"],
                "words": definition["words"],
                "tileIndices": tile_bytes.hex(),
                "tileIndexCount": len(definition["tileIndices"]),
                "rowStride": definition["rowStride"],
                "startX": definition["startX"],
                "calls": result_row["calls"],
            })
        result = {
            "scope": (
                "unmodified original 0x427FF2 with controlled 4000-word mask, "
                "tile-index table, row stride and start X; all renderer leaves "
                "intercepted to preserve call order and blit arguments"
            ),
            "rows": rows,
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"native 0x427FF2 cases={len(rows)} evidence={args.output}")
    finally:
        if session:
            session.detach()
        device.kill(pid)


if __name__ == "__main__":
    main()
