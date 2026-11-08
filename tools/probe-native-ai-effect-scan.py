"""Probe the 0x4391DC target-generator relation byte without showing the game."""

from pathlib import Path
import json
import sys

import frida


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"


def main() -> None:
    cases = [
        {"effect": effect, "targetShape": shape}
        for effect in (0, 22, 26, 39, 40, 44, 64, 67)
        for shape in (0, 1, 12, 13)
    ]
    device = frida.get_local_device()
    pid = device.spawn(
        [str(RUNTIME / "Ekd5.exe")],
        cwd=str(RUNTIME),
    )
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(
            """
rpc.exports = {run(cases) {
  const b = Process.mainModule.base;
  const actor = Memory.alloc(0x24);
  const coordinates = Memory.alloc(2);
  const callbacks = [];
  let current;

  function replace(offset, ret, args, abi, callback) {
    const value = new NativeCallback(callback, ret, args, abi);
    callbacks.push(value);
    Interceptor.replace(b.add(offset), value);
  }

  replace(0x18c90, 'uint8', ['pointer'], 'mscdecl',
    () => current.targetShape);
  replace(0x25b50, 'uint8', ['pointer'], 'mscdecl',
    () => 0);
  replace(0x35991, 'uint8', ['pointer'], 'mscdecl',
    () => 0);
  replace(0x36586, 'uint8',
    ['pointer', 'pointer', 'uint', 'uint8', 'int8'], 'thiscall',
    (_self, _xy, shape, relation) => {
      current.shapeArgument = shape;
      current.relationArgument = relation;
      b.add(0x0ac748).writeByteArray([0x23, 0x24, 0xff]);
      return 0;
    });
  replace(0x395ae, 'uint32',
    ['pointer', 'uint8', 'uint8'], 'thiscall',
    (_self, target, effect) => {
      current.leaf.push({target, effect});
      return target === 0x23 ? 20 : 30;
    });
  Interceptor.flush();

  const scan = new NativeFunction(
    b.add(0x391dc), 'uint32', ['pointer', 'pointer'], 'thiscall'
  );
  coordinates.writeByteArray([5, 5]);
  actor.writeByteArray(new Uint8Array(0x24));
  actor.add(8).writeU8(0x23);

  const rows = [];
  for (const entry of cases) {
    current = {
      effect: entry.effect,
      targetShape: entry.targetShape,
      shapeArgument: null,
      relationArgument: null,
      leaf: []
    };
    b.add(0x0ac7ac).writeByteArray([entry.effect, 0xff]);
    b.add(0x0b2c2c).writeU8(0xff);
    b.add(0x0b2c40).writeU8(0xff);
    const score = scan(actor, coordinates);
    rows.push({
      ...current,
      score,
      resultTarget: b.add(0x0b2c2c).readU8(),
      resultEffect: b.add(0x0b2c40).readU8()
    });
  }
  return rows;
}};
"""
        )
        script.load()
        rows = script.exports_sync.run(cases)
        for row in rows:
            effect = row["effect"]
            group = 0 if effect < 0x27 or 0x40 <= effect <= 0x43 else 1
            expected_relation = 0x80 | group
            expected_shape = 0x80 | row["targetShape"]
            if (
                row["relationArgument"] != expected_relation
                or row["shapeArgument"] != expected_shape
                or [leaf["target"] for leaf in row["leaf"]] != [0x23, 0x24]
            ):
                raise RuntimeError(f"Unexpected native effect-scan row: {row}")
        print(json.dumps(rows, indent=2))
        print(
            f"Native AI effect scan: {len(rows)}/{len(rows)} rows passed",
            file=sys.stderr,
        )
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__ == "__main__":
    main()
