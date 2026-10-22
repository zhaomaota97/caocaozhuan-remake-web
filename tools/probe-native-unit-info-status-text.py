"""Capture original 0x478A0F status-control text without showing a window."""

import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"
OUTPUT = ROOT / "tests" / "fixtures" / "native-unit-info-status-text.json"
ACTOR_SIZE = 0x24


def main() -> None:
    cases = [{"slot": 0xFF, "stateMask": 0, "modifierOffset": -1, "value": 0, "flags": 0}]
    for mask in range(16):
        cases.append(
            {
                "slot": 0,
                "stateMask": mask,
                "modifierOffset": -1,
                "value": 3,
                "flags": 0,
            }
        )
        cases.append(
            {
                "slot": 0,
                "stateMask": mask,
                "modifierOffset": -1,
                "value": 3,
                "flags": 2,
            }
        )
    for offset in (0x18, 0x1A, 0x19, 0x1B, 0x1C):
        for value in (0, 1, 2, 3, 4, 5, 255):
            cases.append(
                {
                    "slot": 0,
                    "stateMask": 0,
                    "modifierOffset": offset,
                    "value": value,
                    "flags": 0,
                }
            )
    cases.append(
        {
            "slot": 0,
            "stateMask": 0x1E,
            "modifierOffset": -1,
            "value": 3,
            "flags": 2,
        }
    )

    device = frida.get_local_device()
    pid = device.spawn([str(RUNTIME / "Ekd5.exe")], cwd=str(RUNTIME))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(
            r"""
rpc.exports = {
  capture(cases, actorSize) {
    const base = Process.mainModule.base;
    const actor = base.add(0xb2c50);
    const setWindowText = Module.getGlobalExportByName("SetWindowTextA");
    const statusText = new NativeFunction(
      base.add(0x78a0f), "void", ["pointer", "uint8"], "mscdecl"
    );
    let capture = false;
    let bytes = [];
    const listener = Interceptor.attach(setWindowText, {
      onEnter(args) {
        if (!capture || !args[0].equals(ptr(0))) return;
        bytes = [];
        for (let index = 0; index < 256; index++) {
          const value = args[1].add(index).readU8();
          if (value === 0) break;
          bytes.push(value);
        }
      }
    });
    const rows = [];
    for (const row of cases) {
      actor.writeByteArray(new Uint8Array(actorSize));
      if (row.stateMask) actor.add(0x1e).writeU8(row.stateMask);
      if (row.flags) actor.add(0x0d).writeU8(row.flags);
      if (row.modifierOffset >= 0) {
        actor.add(row.modifierOffset).writeU8(row.value);
      }
      bytes = [];
      capture = true;
      statusText(ptr(0), row.slot);
      capture = false;
      rows.push({...row, output: bytes});
    }
    listener.detach();
    return rows;
  }
};
"""
        )
        script.load()
        rows = script.exports_sync.capture(cases, ACTOR_SIZE)
    finally:
        device.kill(pid)
        if session:
            try:
                session.detach()
            except frida.InvalidOperationError:
                pass

    for row in rows:
        row["text"] = bytes(row.pop("output")).decode("cp936")
    OUTPUT.write_text(
        json.dumps(rows, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Captured {len(rows)} native 0x478A0F status rows")


if __name__ == "__main__":
    main()
