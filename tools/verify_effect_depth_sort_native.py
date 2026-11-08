"""Capture native 0x427C37 projection/depth ordering for synthetic records."""

from __future__ import annotations

import argparse
import hashlib
import json
import time
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GAME_ROOT = Path(r"C:\Users\40902\Desktop\sanguozhi\analysis\runtime-game")
DEFAULT_OUTPUT = ROOT / "tests" / "fixtures" / "native-effect-depth-order.json"


SCRIPT = r"""
rpc.exports.run=function(){
  const base=Process.mainModule.base;
  const rva=address=>base.add(address-0x400000);
  new NativeFunction(rva(0x427b5c),'void',[])();
  const collect=new NativeFunction(rva(0x427e77),'void',[]);
  const sort=new NativeFunction(rva(0x427c37),'void',[]);
  let state=0x13579bdf;
  function next(){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state;
  }
  const cases=[];
  for(let caseIndex=0;caseIndex<128;caseIndex++){
    const count=2+(next()%31);
    const table=rva(0x49cf68);
    table.writeByteArray(new Uint8Array(128*0x40));
    const input=[];
    for(let index=0;index<count;index++){
      const record=table.add(index*0x40);
      const x=next()%100;
      const y=next()%100;
      const depth=next()%21;
      const identity=0x1000+index;
      record.add(4).writeU16(x);
      record.add(6).writeU16(y);
      record.add(8).writeU16(depth);
      record.add(0x26).writeU16(next()&0xffff);
      record.add(0x28).writeU16(0x8001);
      record.add(0x3a).writeU16(identity);
      const priority=rva(0x498080).add((y*100+x)*2).readU16();
      input.push({identity,x,y,depth,priority});
    }
    collect();
    sort();
    const order=[];
    for(let index=0;index<count;index++){
      order.push(ptr(rva(0x49efc0).add(index*4).readU32()).add(0x3a).readU16());
    }
    cases.push({caseIndex,input,order});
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
        device.resume(pid)
        time.sleep(1.0)
        cases = script.exports_sync.run()
    finally:
        device.kill(pid)
        if session is not None:
            session.detach()

    output = {
        "scope": "native 0x427B5C/0x427C37 depth ordering",
        "executable": str(executable),
        "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "caseCount": len(cases),
        "recordCount": sum(len(row["input"]) for row in cases),
        "cases": cases,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8")
    print(
        f"native effect depth ordering: {len(cases)} cases / "
        f"{output['recordCount']} records -> {args.output}"
    )


if __name__ == "__main__":
    main()
