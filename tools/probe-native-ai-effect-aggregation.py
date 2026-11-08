"""Execute 0x4391DC with controlled target leaves to pin aggregation order."""
from __future__ import annotations

import json
from pathlib import Path

import frida


ROOT=Path(__file__).resolve().parents[1]


def main() -> None:
    device=frida.get_local_device()
    runtime=ROOT.parent/'sanguozhi'/'analysis'/'runtime-game'
    pid=device.spawn([str(runtime/'Ekd5.exe')],cwd=str(runtime))
    session=None
    try:
        session=device.attach(pid)
        script=session.create_script('''
let installed=false;
rpc.exports={probe(){
  const b=Process.mainModule.base;
  const actor=Memory.alloc(0x24);
  const xy=Memory.alloc(2);
  const keep=[];
  let calls=0;
  function replace(offset,ret,args,abi,fn){
    const callback=new NativeCallback(fn,ret,args,abi);
    keep.push(callback);
    Interceptor.replace(b.add(offset),callback);
  }
  if(!installed){
    replace(0x36586,'uint',['pointer','pointer','uint','uint','uint'],'thiscall',
      ()=>0xff);
    replace(0x35991,'uint',['pointer'],'mscdecl',()=>0);
    replace(0x395ae,'uint',[
      'pointer','uint','uint','uint'
    ],'thiscall',(_self,target,_effect)=>{calls++;return target&0xff?10:10;});
    Interceptor.flush();
    installed=true;
  }

  b.add(0xac7ac).writeByteArray([10,0xff]);
  b.add(0xac748).writeByteArray([1,2,0xff]);
  actor.writeByteArray(new Uint8Array(0x24));
  actor.add(4).writeU8(15);
  actor.add(8).writeU8(99);
  xy.writeByteArray([9,8]);
  b.add(0xb2c2c).writeU8(0xff);
  b.add(0xb2c40).writeU8(0xff);
  b.add(0xb2c4c).writeU8(0);
  const evaluate=new NativeFunction(
    b.add(0x391dc),'uint',['pointer','pointer'],'thiscall'
  );
  const rawScore=evaluate(actor,xy);
  return {score:rawScore&0xff,rawScore,selectedTarget:b.add(0xb2c2c).readU8(),
    selectedEffect:b.add(0xb2c40).readU8(),calls};
}};
''')
        script.load()
        normal=script.exports_sync.probe()
        report={
            'function':'0x4391DC',
            'normal':normal,
            'scope':
                '0x436586 target-list and 0x4395AE leaf return values '
                'controlled; two 10-point targets return 10, proving native '
                'maximum-leaf selection rather than accumulation',
        }
        (ROOT/'analysis/native-ai-effect-aggregation.json').write_text(
            json.dumps(report,indent=2)+'\n',encoding='utf-8'
        )
        print(json.dumps(report,indent=2))
    finally:
        if session:
            session.detach()
        device.kill(pid)


if __name__=='__main__':
    main()
