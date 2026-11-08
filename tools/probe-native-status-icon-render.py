"""Capture final 0x43EB1F status-icon indices with real Mark.e5 bytes."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_EXE = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe"
DEFAULT_MARK = ROOT.parent / "sanguozhi" / "Mark.e5"
DEFAULT_PALETTE = ROOT.parent / "sanguozhi" / "analysis" / "native-actor-status-icons.json"

FRIDA_SCRIPT = r"""
rpc.exports.capture=function(markBytes,palette){
  const b=Process.mainModule.base;
  const keep=[];
  const mark=Memory.alloc(0x1c7e0);
  mark.writeByteArray(markBytes);
  const source=Memory.alloc(0x900);
  source.writeByteArray(new Uint8Array(0x900));
  const destination=Memory.alloc(0x900);
  const actor=b.add(0xb2c50);
  const view=b.add(0xb4250);
  let calls=[];
  function replace(rva,ret,args,abi,callback){
    const value=new NativeCallback(callback,ret,args,abi);
    keep.push(value);
    Interceptor.replace(b.add(rva),value);
  }
  replace(0x3e572,'pointer',['int'],'mscdecl',()=>source);
  replace(0x7fa40,'pointer',['pointer','uint','uint','uint'],'thiscall',
    (_bank,offset)=>mark.add(offset));
  replace(0x7d281,'void',['int','int','int','int'],'mscdecl',()=>{});
  Interceptor.flush();
  b.add(0x97770).writeByteArray(palette);
  new NativeFunction(b.add(0x2fcc6),'void',['pointer'],'mscdecl')(b.add(0x97770));
  view.writeU32(0);
  view.add(0x14).writeU32(48);
  view.add(0x18).writeU32(48);
  b.add(0xbd044).writeS32(0);
  b.add(0xb8a48).writeS32(0);
  b.add(0xb8598).writeS32(0);
  b.add(0xb859c).writeS32(0);
  b.add(0xb9220).writeS32(48);
  b.add(0xb9ae0).writeS32(48);
  b.add(0xba570).writeS32(48);
  b.add(0xb88b8).writeS32(7);
  b.add(0xba3e0).writeS32(4);
  b.add(0xbd120).writeS32(0);
  b.add(0xbd124).writeS32(0);
  b.add(0xbd128).writeS32(47);
  b.add(0xbd12c).writeS32(47);
  Interceptor.attach(b.add(0x51913),{onEnter(args){
    calls.push({
      x:args[0].toString(),y:args[1].toUInt32(),
      width:args[2].toUInt32(),height:args[3].toUInt32(),
      sourceOffset:args[4].sub(mark).toInt32(),mode:args[5].toUInt32()
    });
  }});
  Interceptor.flush();
  const draw=new NativeFunction(
    b.add(0x3eb1f),'void',['pointer','pointer','int'],'mscdecl'
  );
  const rows=[];
  for(let status=0;status<32;status++)for(let phase=0;phase<8;phase++){
    actor.writeByteArray(new Uint8Array(36));
    actor.add(13).writeU8(6);
    actor.add(16).writeU32(1);
    actor.add(30).writeU8(status);
    b.add(0xb3d08+5).writeU8(phase);
    destination.writeByteArray(new Uint8Array(0x900).fill(1));
    calls=[];
    draw(destination,ptr(0),0);
    rows.push({
      status,phase,
      calls,
      pixels:Array.from(new Uint8Array(destination.readByteArray(0x900)))
    });
  }
  return rows;
};
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--exe", type=Path, default=DEFAULT_EXE)
    parser.add_argument("--mark", type=Path, default=DEFAULT_MARK)
    parser.add_argument("--palette-source", type=Path, default=DEFAULT_PALETTE)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    mark = args.mark.read_bytes()
    if len(mark) != 0x1C7E0:
        raise RuntimeError(f"Unexpected Mark.e5 size {len(mark)}")
    palette = json.loads(args.palette_source.read_text(encoding="utf-8"))["palette"]
    if len(palette) != 768:
        raise RuntimeError("Native status palette must contain 768 bytes")

    device = frida.get_local_device()
    pid = device.spawn([str(args.exe.resolve())], cwd=str(args.exe.parent))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(FRIDA_SCRIPT)
        script.load()
        rows = script.exports_sync.capture(list(mark), palette)
        report = {
            "source": "Mark.e5 through original 0x43EB1F",
            "nativeRenderer": "0x43EB1F",
            "nativeResourceQuery": "0x47FA40",
            "markSha256": "c182371ea2478721bf64962f206eb4b984bda2c28107ecc0bdd5526d94f120a9",
            "scope": "0x43EB1F status/phase resource selection and 0x451913 icon calls with real Mark.e5 bytes; destination pixels are not reconstructed",
            "total": len(rows),
            "rows": rows,
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(report, separators=(",", ":")) + "\n", encoding="utf-8"
        )
        print(f"Captured {len(rows)} native status-icon rows")
        return 0
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__ == "__main__":
    raise SystemExit(main())
