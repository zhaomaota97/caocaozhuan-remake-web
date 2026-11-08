"""Execute the complete native opcode-50 effect target path on a synthetic map."""

import argparse
import hashlib
import json
from pathlib import Path

import frida


REPO = Path(__file__).resolve().parents[3]
DEFAULT_GAME_ROOT = Path(
    r"C:\Users\40902\Desktop\sanguozhi\analysis\runtime-game"
)


SCRIPT = r"""
rpc.exports.run=function(){
  const b=Process.mainModule.base,rva=a=>b.add(a-0x400000);
  const distances=Memory.alloc(0x44c00);
  const map=Memory.alloc(0x1900);
  const paths=Memory.alloc(0x8000);
  function view(a,size,data){
    const p=rva(a);
    p.add(0).writeU32(0);
    p.add(4).writeU32(size);
    p.add(8).writeU32(0);
    p.add(0xc).writePointer(data);
    p.add(0x10).writeU8(1);
    p.add(0x14).writeU8(0);
  }
  view(0x4aab68,0x44c00,distances);
  view(0x4aeb38,0x1900,map);
  view(0x4ae4c8,0x8000,paths);
  map.writeByteArray(new Uint8Array(0x1900));
  map.add(2).writeU16(20);
  map.add(4).writeU16(20);
  map.add(6).writeU16(1);
  rva(0x49cf68).writeByteArray(new Uint8Array(128*0x40));
  const table=rva(0x49cf68);
  function effect(slot,identity,x,y){
    const record=table.add(slot*0x40);
    record.add(4).writeU16(x);
    record.add(6).writeU16(y);
    record.add(0xa).writeU16(3);
    record.add(0xc).writeU16(3);
    record.add(0x28).writeU16(0x8000);
    record.add(0x30).writeU16(4);
    record.add(0x3a).writeU16(identity);
    return record;
  }
  const record=effect(22,0x1012,5,5);
  rva(0x498070).writeU32(0);
  const target=new NativeFunction(
    rva(0x429159),'uint',['int16','uint16','uint16','uint16']
  );
  const result=target(0x1012,8,8,2);
  const path=[];
  for(let index=0;index<16;index++)path.push(paths.add(index).readU8());
  const cells=[];
  for(let y=0;y<20;y++)for(let x=0;x<20;x++){
    const value=distances.add((y*20+x)*2).readU16();
    if(value!==0xfefe&&value!==0xfeff)cells.push([x,y,value]);
  }
  const secondRecord=effect(23,0x1013,6,6);
  const secondResult=target(0x1013,9,9,2);
  const secondPath=[];
  for(let index=0;index<16;index++)secondPath.push(paths.add(0x400+index).readU8());
  return {
    result,
    path,
    cells,
    record:{
      word0:record.add(0).readU16()&0xffff,
      x:record.add(4).readU16()&0xffff,
      y:record.add(6).readU16()&0xffff,
      width:record.add(0xa).readU16()&0xffff,
      height:record.add(0xc).readU16()&0xffff,
      active:record.add(0x28).readU16()&0xffff,
      terrain:record.add(0x2a).readU16()&0xffff,
      pathOffset:record.add(0x3e).readU16()&0xffff,
      pathBit:record.add(0x3c).readU16()&0xffff,
      state:record.add(0x30).readU16()&0xffff,
      terrainPointer:(record.add(0x34).readU32()>>>0),
      identity:record.add(0x3a).readU16()&0xffff
    },
    secondResult,
    secondPath,
    secondRecord:{
      pathOffset:secondRecord.add(0x3e).readU16()&0xffff,
      pathBit:secondRecord.add(0x3c).readU16()&0xffff,
      state:secondRecord.add(0x30).readU16()&0xffff,
      identity:secondRecord.add(0x3a).readU16()&0xffff
    }
  };
};
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--game-root", type=Path, default=DEFAULT_GAME_ROOT)
    parser.add_argument(
        "--output",
        type=Path,
        default=REPO / "analysis/native-effect-target-path-validation.json",
    )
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
        result = script.exports_sync.run()
    finally:
        device.kill(pid)
        if session is not None:
            session.detach()

    expected_path = [1, 1, 1, 2, 2, 2, 0x12, 0xEF]
    passed = (
        result["result"] == 0
        and result["path"][: len(expected_path)] == expected_path
        and len([cell for cell in result["cells"] if cell[2] != 0xFEFE]) == 63
        and result["record"]["state"] == 2
        and result["record"]["pathOffset"] == 0
        and result["record"]["pathBit"] == 0
        and result["record"]["terrainPointer"] == 0x48B920
        and result["secondResult"] == 0
        and result["secondPath"][: len(expected_path)] == expected_path
        and result["secondRecord"]["pathBit"] == 1
        and result["secondRecord"]["pathOffset"] == 0x400
        and result["secondRecord"]["state"] == 2
    )
    output = {
        "scope": "native 0x429159 -> 0x429266 -> 0x42869C controlled map",
        "executable": str(executable),
        "sha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "call": {
            "identity": "0x1012",
            "targetX": 8,
            "targetY": 8,
            "trailing": 2,
            "object": {"slot": 22, "x": 5, "y": 5, "width": 3, "height": 3},
        },
        "result": result,
        "expectedPath": expected_path,
        "passed": passed,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"native opcode-50 effect target: "
        f"{'passed' if passed else 'FAILED'} -> {args.output}"
    )
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
