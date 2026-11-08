"""Capture native 0x42789D clipped projection-mask writes."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GAME_ROOT = Path(r"C:\Users\40902\Desktop\sanguozhi\analysis\runtime-game")
DEFAULT_OUTPUT = ROOT / "tests" / "fixtures" / "native-projection-mask.json"


SCRIPT = r"""
rpc.exports.run=function(){
  const base=Process.mainModule.base;
  const rva=address=>base.add(address-0x400000);
  const table=rva(0x49f1c0);
  const clear=new Uint8Array(10000*2);
  const clip=new NativeFunction(
    rva(0x42789d),'uint',['uint16','int16','int16','int16']
  );
  function hash(bytes){
    let value=0x811c9dc5;
    for(let index=0;index<bytes.length;index++){
      value=Math.imul((value^bytes[index])>>>0,0x01000193)>>>0;
    }
    return value;
  }
  let state=0x2468ace1;
  function next(){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state;
  }
  const cases=[];
  for(let caseIndex=0;caseIndex<128;caseIndex++){
    const x=(next()%3001)-1500;
    const y=(next()%1201)-400;
    const width=1+(next()%192);
    const height=1+(next()%192);
    const result=clip(x&0xffff,y,width,height)>>>0;
    let first=-1,last=-1,nonzero=0;
    for(let index=0;index<10000;index++){
      if(table.add(index*2).readU16()!==0){
        if(first<0)first=index;
        last=index;nonzero++;
      }
    }
    cases.push({caseIndex,x,y,width,height,result,first,last,nonzero,
      tableHash:hash(new Uint8Array(table.readByteArray(20000)))});
    table.writeByteArray(clear);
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
        "scope": "native 0x42789D/0x427789 clipped projection-mask writes",
        "executable": str(executable),
        "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "caseCount": len(cases),
        "cases": cases,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    print(f"native projection mask: {len(cases)} cases -> {args.output}")


if __name__ == "__main__":
    main()
