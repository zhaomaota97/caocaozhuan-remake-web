"""Probe original 0x462005/0x462174 output from a suspended Ekd5 process."""

import csv
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"
ITEM_CSV = ROOT / "data" / "mappings" / "items.csv"
OUTPUT = ROOT / "tests" / "fixtures" / "native-equipment-effect-text.json"


def item_payload() -> tuple[bytes, list[int]]:
    with ITEM_CSV.open(encoding="utf-8-sig", newline="") as source:
        rows = list(csv.DictReader(source))
    records = [bytes.fromhex(row["disk_hex"]) for row in rows]
    if len(records) != 104 or any(len(record) != 0x19 for record in records):
        raise ValueError("Expected all 104 native 25-byte item definitions")
    return b"".join(records), [int(row["id"]) for row in rows]


def main() -> None:
    payload, item_ids = item_payload()
    levels = [0, 1, 2, 3, 9, 10, 255]
    device = frida.get_local_device()
    pid = device.spawn(
        [str(RUNTIME / "Ekd5.exe")],
        cwd=str(RUNTIME),
    )
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(
            r"""
rpc.exports = {
  capture(payload, itemIds, levels) {
    const base = Process.mainModule.base;
    const input = Memory.alloc(payload.length);
    input.writeByteArray(payload);
    const decode = new NativeFunction(
      base.add(0xc537), "pointer", ["pointer", "pointer"], "thiscall"
    );
    for (let index = 0; index < itemIds.length; index++) {
      decode(base.add(0xa1140 + index * 0x19), input.add(index * 0x19));
    }
    const primary = new NativeFunction(
      base.add(0x62005), "void",
      ["pointer", "pointer", "int", "uint8"], "thiscall"
    );
    const additional = new NativeFunction(
      base.add(0x62174), "void", ["pointer", "int"], "mscdecl"
    );
    const output = Memory.alloc(256);
    function text() {
      const bytes = [];
      for (let index = 0; index < 256; index++) {
        const value = output.add(index).readU8();
        if (value === 0) return bytes;
        bytes.push(value);
      }
      throw new Error("Native equipment text is unterminated");
    }
    const rows = [];
    for (const level of levels) {
      for (const itemId of itemIds) {
        output.writeByteArray(new Uint8Array(256));
        primary(ptr(0), output, itemId, level);
        const effect = text();
        output.writeByteArray(new Uint8Array(256));
        additional(output, itemId);
        rows.push({itemId, level, effect, additional: text()});
      }
    }
    for (const itemId of [0xff]) {
      output.writeByteArray(new Uint8Array(256));
      primary(ptr(0), output, itemId, 0);
      const effect = text();
      output.writeByteArray(new Uint8Array(256));
      additional(output, itemId);
      rows.push({itemId, level: 0, effect, additional: text()});
    }
    return rows;
  }
};
"""
        )
        script.load()
        rows = script.exports_sync.capture(list(payload), item_ids, levels)
    finally:
        device.kill(pid)
        if session:
            try:
                session.detach()
            except frida.InvalidOperationError:
                pass

    for row in rows:
        row["effectText"] = bytes(row.pop("effect")).decode("cp936")
        row["additionalEffectText"] = bytes(
            row.pop("additional")
        ).decode("cp936")
    OUTPUT.write_text(
        json.dumps(rows, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Captured {len(rows)} native equipment effect rows "
        f"({len(item_ids)} items plus 0xff across {len(levels)} levels)"
    )


if __name__ == "__main__":
    main()
