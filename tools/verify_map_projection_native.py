"""Capture native 0x4272C5 map-to-screen projection cases."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GAME_ROOT = Path(r"C:\Users\40902\Desktop\sanguozhi\analysis\runtime-game")
DEFAULT_OUTPUT = ROOT / "tests" / "fixtures" / "native-map-projection.json"


SCRIPT = r"""
rpc.exports.run=function(){
  const base=Process.mainModule.base;
  const rva=address=>base.add(address-0x400000);
  const map=Memory.alloc(0x1900);
  const view=rva(0x4aeb38);
  view.writeByteArray(new Uint8Array(0x14));
  view.add(4).writeU32(0x1900);
  view.add(0xc).writeU32(map.toUInt32());
  view.add(0x10).writeU8(1);
  const first=Memory.alloc(4),second=Memory.alloc(4);
  const project=new NativeFunction(
    rva(0x4272c5),'void',['pointer','pointer','int16']
  );
  const readWord=new NativeFunction(rva(0x426bb6),'uint16',['uint']);
  let state=0xabcdef01;
  function next(){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state;
  }
  const cases=[];
  for(let caseIndex=0;caseIndex<256;caseIndex++){
    const x=(next()%512)-128;
    const y=(next()%512)-128;
    const depth=(next()%512)-128;
    const originX=next()&0xff;
    const originY=next()&0xff;
    const dimension8=(next()%401)-100;
    map.add(8).writeU16(dimension8&0xffff);
    rva(0x49ceb4).writeU8(originX);
    rva(0x49ceb6).writeU8(originY);
    first.add(0).writeS16(x);
    second.add(0).writeS16(y);
    project(first,second,depth);
    cases.push({caseIndex,x,y,depth,originX,originY,dimension8,
      resourceWord:readWord(8),
      screenX:first.add(0).readS16(),screenY:second.add(0).readS16()});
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
        "scope": "native 0x4272C5 signed 16-bit map projection",
        "executable": str(executable),
        "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "caseCount": len(cases),
        "cases": cases,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    print(f"native map projection: {len(cases)} cases -> {args.output}")


if __name__ == "__main__":
    main()
