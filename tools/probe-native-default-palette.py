#!/usr/bin/env python3
"""Capture the palette installed by original Ekd5.exe 0x47CD4F."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import frida


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--runtime",
        type=Path,
        default=Path("../sanguozhi/analysis/runtime-game"),
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/mappings/native-default-display-palette.json"),
    )
    args = parser.parse_args()
    runtime = args.runtime.resolve()
    executable = runtime / "Ekd5.exe"
    if not executable.exists():
        raise FileNotFoundError(executable)

    device = frida.get_local_device()
    pid = device.spawn([str(executable)], cwd=str(runtime))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(
            """
rpc.exports.capture = function () {
  const base = Process.mainModule.base;
  const initialize = new NativeFunction(
    base.add(0x7cd4f), 'void', [], 'mscdecl'
  );
  initialize();
  return {
    entries: Array.from(
      new Uint8Array(base.add(0xb9548).readByteArray(1024))
    )
  };
};
"""
        )
        script.load()
        result = script.exports_sync.capture()
    finally:
        if session:
            session.detach()
        device.kill(pid)

    entries = bytes(result["entries"])
    document = {
        "source": "Ekd5.exe:0x47CD4F -> 0x47F445 -> 0x4B9548",
        "systemDependent": True,
        "start": 0,
        "end": 256,
        "sha256": hashlib.sha256(entries).hexdigest(),
        "entriesHex": entries.hex(),
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(document, indent=2) + "\n",
        encoding="utf-8",
    )
    palette = [entries[index * 4:index * 4 + 4] for index in (0x27, 0x3A)]
    print(f"Captured 0x47CD4F palette; sample entries: {palette}")


if __name__ == "__main__":
    main()
