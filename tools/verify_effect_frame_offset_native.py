"""Capture native 0x42B010 PMAPOBJ frame-offset arithmetic."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GAME_ROOT = Path(r"C:\Users\40902\Desktop\sanguozhi\analysis\runtime-game")
DEFAULT_OUTPUT = ROOT / "tests" / "fixtures" / "native-effect-frame-offset.json"


SCRIPT = r"""
rpc.exports.run=function(){
  const base=Process.mainModule.base;
  const rva=address=>base.add(address-0x400000);
  const record=Memory.alloc(0x40);
  const offset=new NativeFunction(
    rva(0x42b010),'uint',['pointer'],'fastcall'
  );
  let state=0x31415927;
  function next(){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state;
  }
  const cases=[];
  for(let caseIndex=0;caseIndex<256;caseIndex++){
    const resourceBase=(next()|0);
    const row=next()%20;
    const frame=next()&0xffff;
    record.add(0x10).writeS32(resourceBase);
    record.add(0x2a).writeU16(row);
    record.add(0x2e).writeU16(frame);
    cases.push({caseIndex,resourceBase,row,frame,
      result:offset(record)>>>0});
  }
  return cases;
};
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--game-root", type=Path, default=DEFAULT_GAME_ROOT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    executable = args.game_root / "Ekd5.exe"
    if not executable.is_file():
        raise SystemExit(f"Missing native executable: {executable}")

    device = frida.get_local_device()
    pid = device.spawn([str(executable)], cwd=str(args.game_root))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(SCRIPT)
        script.load()
        cases = script.exports_sync.run()
    finally:
        device.kill(pid)
        if session is not None:
            session.detach()

    output = {
        "scope": "native 0x42B010 PMAPOBJ frame-offset arithmetic",
        "executable": str(executable),
        "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "caseCount": len(cases),
        "cases": cases,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    print(f"native effect frame offset: {len(cases)} cases -> {args.output}")


if __name__ == "__main__":
    main()
