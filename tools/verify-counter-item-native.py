"""Exercise the native item-0x57 counter restoration path in one process.

The probe calls the original 0x41DC43 dispatcher and 0x41CCDF HP controller.
Eligibility, item amount calculation, target binding, HP clamping, inventory
decrement and target/owner refresh ordering stay native. The blocking
presentation leaves are replaced with argument recorders so the probe can run
without a visible game window or audio.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_EXE = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe"
DEFAULT_OUTPUT = ROOT / "docs" / "reverse-engineering" / "native-counter-item-dispatch.json"

FRIDA_SCRIPT = r"""
const ITEM_ID = 87;
const OWNER_SLOT = 4;
const TARGET_SLOT = 9;
let maximum = 100;
let selectedSlot = TARGET_SLOT;
let presentationFrames = [];
let cameraCalls = [];
let refreshCalls = [];
const keep = [];

function replace(rva, ret, args, abi, callback) {
  const callbacks = new NativeCallback(callback, ret, args, abi);
  keep.push(callbacks);
  Interceptor.replace(Process.mainModule.base.add(rva), callbacks);
}

function hideProcessWindows() {
  try {
    const user32 = Process.platform === 'windows' ? Module.load('user32.dll') : null;
    if (!user32) return;
    const getWindowThreadProcessId = new NativeFunction(
      user32.getExportByName('GetWindowThreadProcessId'), 'uint32',
      ['pointer', 'pointer']
    );
    const showWindow = new NativeFunction(
      user32.getExportByName('ShowWindow'), 'int', ['pointer', 'int']
    );
    const enumWindows = new NativeFunction(
      user32.getExportByName('EnumWindows'), 'int', ['pointer', 'pointer']
    );
    const callback = new NativeCallback((hwnd) => {
      const owner = Memory.alloc(4);
      getWindowThreadProcessId(hwnd, owner);
      if (owner.readU32() === Process.id) showWindow(hwnd, 0);
      return 1;
    }, 'int', ['pointer', 'pointer']);
    keep.push(callback);
    enumWindows(callback, ptr(0));
  } catch (_) {
    // Direct native calls do not require a window; failure to hide is non-fatal.
  }
}

rpc.exports = {
  capture() {
    hideProcessWindows();
    const module = Process.mainModule;
    const base = module.base;
    replace(0x721b, 'uint32', ['pointer', 'uint32'], 'fastcall', () => maximum);
    replace(0x724a, 'uint32', ['pointer', 'uint32'], 'fastcall', () => maximum);
    replace(0x1c762, 'void', ['pointer', 'int8'], 'thiscall', (action) => {
      action.add(0x1c).writeU32(1);
    });
    replace(0x55123, 'void', ['pointer', 'uint8', 'uint8', 'uint32'], 'thiscall',
      (_view, cellX, cellY) => {
        cameraCalls.push([cellX & 255, cellY & 255]);
      });
    replace(0x5533d, 'uint8', ['pointer', 'uint8', 'int8', 'int8', 'uint8'],
      'thiscall', () => selectedSlot);
    replace(0x50984, 'void',
      ['uint8', 'uint8', 'int32', 'int32', 'uint32', 'uint32', 'uint32', 'int32'],
      'mscdecl', (slot, ownerSlot, hpChange, mpChange, item0, item1, finalFlag, zeroMode) => {
        presentationFrames.push([
          slot & 255, ownerSlot & 255, hpChange | 0, mpChange | 0,
          item0 >>> 0, item1 >>> 0, finalFlag >>> 0, zeroMode | 0
        ]);
      });
    replace(0x79a01, 'void', ['uint32'], 'mscdecl', (unitId) => {
      refreshCalls.push(unitId >>> 0);
    });
    Interceptor.flush();

    const actorTable = base.add(0xb2c50);
    const characterTable = base.add(0xa1b68);
    const itemTable = base.add(0xa1140);
    const common = base.add(0xb0770);
    const action = Memory.alloc(0x40);
    const dispatch = new NativeFunction(
      base.add(0x1dc43), 'uint32',
      ['pointer', 'uint8', 'uint8', 'int', 'int'], 'thiscall'
    );

    const rows = [];
    for (const targetMode of [0, 1]) {
      for (const selected of [OWNER_SLOT, TARGET_SLOT, 255]) {
        for (const freeUse of [0, 1]) {
          for (const stock of [0, 1]) {
            for (const value of [0, 1, 30, 254, 255]) {
              for (const current of [0, 1, 70, 99]) {
                if (targetMode === 0 && selected !== OWNER_SLOT) continue;
                selectedSlot = selected;
                maximum = 100;
                presentationFrames = [];
                cameraCalls = [];
                refreshCalls = [];
                action.writeByteArray(new Uint8Array(0x40));
                itemTable.add(ITEM_ID * 0x19).writeByteArray(new Uint8Array(0x19));
                itemTable.add(ITEM_ID * 0x19 + 0x11).writeU8(63);
                itemTable.add(ITEM_ID * 0x19 + 0x15).writeU8(value);
                actorTable.writeByteArray(new Uint8Array(0x24 * 115));
                characterTable.writeByteArray(new Uint8Array(0x48 * 512));
                for (const slot of [OWNER_SLOT, TARGET_SLOT]) {
                  actorTable.add(slot * 0x24).writeU32(7 + slot);
                  actorTable.add(slot * 0x24 + 0x10).writeU32(current);
                  actorTable.add(slot * 0x24 + 0x14).writeU32(50);
                  actorTable.add(slot * 0x24 + 6).writeU8(5 + slot);
                  actorTable.add(slot * 0x24 + 7).writeU8(6 + slot);
                }
                common.writeByteArray(new Uint8Array(0x2a8));
                common.add(0x26b).writeU8(stock);

                const result = dispatch(action, ITEM_ID, OWNER_SLOT, targetMode, freeUse);
                const effectiveSlot = result === 0 ? 255 : (targetMode === 0 ? OWNER_SLOT : selected);
                const hp = effectiveSlot === 255
                  ? actorTable.add(TARGET_SLOT * 0x24 + 0x10).readU32()
                  : actorTable.add(effectiveSlot * 0x24 + 0x10).readU32();
                rows.push({
                  targetMode,
                  selected,
                  freeUse,
                  stock,
                  value,
                  current,
                  result: result >>> 0,
                  actionSelected: action.add(3).readU8(),
                  actionSuccess: action.add(0x1c).readU32() >>> 0,
                  finalTargetHp: actorTable.add(TARGET_SLOT * 0x24 + 0x10).readU32(),
                  finalOwnerHp: actorTable.add(OWNER_SLOT * 0x24 + 0x10).readU32(),
                  finalStock: common.add(0x26b).readU8(),
                  presentationFrames: presentationFrames.slice(),
                  cameraCalls: cameraCalls.slice(),
                  refreshCalls: refreshCalls.slice(),
                  observedHp: hp
                });
              }
            }
          }
        }
      }
    }
    return rows;
  }
};
"""


def expected_row(row: dict[str, Any]) -> dict[str, Any]:
    target_mode = row["targetMode"]
    selected = row["selected"]
    cancelled = target_mode != 0 and selected == 255
    success = not cancelled
    effective_slot = row["selected"] if target_mode != 0 else 4
    if target_mode == 0:
        effective_slot = 4
    current = row["current"]
    value = row["value"]
    maximum = 100
    amount = maximum - current if value == 255 else min(value, maximum - current)
    final_hp = min(maximum, current + amount) if success else current
    final_stock = row["stock"] - (1 if success and row["freeUse"] == 0 and row["stock"] else 0)
    presentation = []
    camera = []
    refresh = []
    if success:
        presentation = [[effective_slot, 4, -amount, 0, 0, 0, 0, 1]]
        camera = [[5 + effective_slot, 6 + effective_slot]]
        refresh = [7 + effective_slot, 7 + 4]
    return {
        "result": 1 if success else 0,
        "actionSelected": effective_slot if success else 255,
        "actionSuccess": 1 if success else 0,
        "finalTargetHp": final_hp if effective_slot == 9 else current,
        "finalOwnerHp": final_hp if effective_slot == 4 else current,
        "finalStock": final_stock,
        "presentationFrames": presentation,
        "cameraCalls": camera,
        "refreshCalls": refresh,
        "observedHp": final_hp,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--exe", type=Path, default=DEFAULT_EXE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    exe = args.exe.resolve()
    if not exe.is_file():
        raise FileNotFoundError(exe)

    device = frida.get_local_device()
    pid = device.spawn([str(exe)], cwd=str(exe.parent))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(FRIDA_SCRIPT)
        script.load()
        rows = script.exports_sync.capture()
        for row in rows:
            expected = expected_row(row)
            row["match"] = all(row[key] == value for key, value in expected.items())
        passed = sum(bool(row["match"]) for row in rows)
        report = {
            "nativeEntry": "0x41DC43",
            "nativeController": "0x41CCDF",
            "itemId": 87,
            "category": 63,
            "total": len(rows),
            "passed": passed,
            "scope": (
                "Original dispatcher/controller, external target selector, item amount, "
                "HP clamp, inventory decrement and refresh order; blocking presentation "
                "and camera leaves record arguments without drawing."
            ),
            "rows": rows,
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(report, separators=(",", ":")) + "\n", encoding="utf-8"
        )
        print(f"Native counter item dispatch: {passed}/{len(rows)}")
        if passed != len(rows):
            for row in rows:
                if not row["match"]:
                    print(json.dumps(row, indent=2))
                    break
            return 1
        return 0
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__ == "__main__":
    raise SystemExit(main())
