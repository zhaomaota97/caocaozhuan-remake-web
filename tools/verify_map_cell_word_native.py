"""Capture native 0x4270D3 map-cell lookup and unsigned bound behavior."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GAME_ROOT = Path(r"C:\Users\40902\Desktop\sanguozhi\analysis\runtime-game")
DEFAULT_OUTPUT = ROOT / "tests" / "fixtures" / "native-map-cell-word.json"


SCRIPT = r"""
rpc.exports.run=function(){
  const base=Process.mainModule.base;
  const rva=address=>base.add(address-0x400000);
  const map=Memory.alloc(0x4000);
  const view=rva(0x4aeb38);
  view.writeByteArray(new Uint8Array(0x14));
  view.add(4).writeU32(0x4000);
  view.add(0xc).writeU32(map.toUInt32());
  view.add(0x10).writeU8(1);
  const lookup=new NativeFunction(
    rva(0x4270d3),'uint16',['uint16','uint16','uint16']
  );
  let state=0x10293847;
  function next(){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state;
  }
  const cases=[];
  for(let caseIndex=0;caseIndex<256;caseIndex++){
    const width=1+(next()%20),height=1+(next()%20),layers=1+(next()%4);
    map.add(2).writeU16(width);map.add(4).writeU16(height);
    map.add(6).writeU16(layers);
    const words=layers*width*height;
    for(let index=0;index<words;index++){
      map.add(0x10+index*2).writeU16((0x1000+index*7)&0xffff);
    }
    const x=(next()%32)-8,y=(next()%32)-8,z=(next()%8)-2;
    cases.push({caseIndex,width,height,layers,x,y,z,
      result:lookup(x&0xffff,y&0xffff,z&0xffff)});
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
        "scope": "native 0x4270D3 unsigned map-cell lookup",
        "executable": str(executable),
        "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "caseCount": len(cases),
        "cases": cases,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    print(f"native map-cell word: {len(cases)} cases -> {args.output}")


if __name__ == "__main__":
    main()
