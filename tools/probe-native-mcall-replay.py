'''Record native 0x421879 -> 0x403014 timing and call order.'''
from __future__ import annotations

import argparse
import json
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_EXE = ROOT.parent / 'sanguozhi' / 'analysis' / 'runtime-game' / 'Ekd5.exe'
DEFAULT_OUTPUT = ROOT / 'docs' / 'reverse-engineering' / 'native-mcall-replay.json'

FRIDA_SCRIPT = r'''
const calls={frames:[],draws:[],sounds:[],waits:[],finalSinks:0};
const keep=[];
function replace(rva,ret,args,abi,callback){
  const value=new NativeCallback(callback,ret,args,abi);
  keep.push(value);
  Interceptor.replace(Process.mainModule.base.add(rva),value);
}
function hideWindows(){
  try{
    const user32=Module.load('user32.dll');
    const getPid=new NativeFunction(user32.getExportByName('GetWindowThreadProcessId'),'uint32',['pointer','pointer']);
    const show=new NativeFunction(user32.getExportByName('ShowWindow'),'int',['pointer','int']);
    const enumerate=new NativeFunction(user32.getExportByName('EnumWindows'),'int',['pointer','pointer']);
    const callback=new NativeCallback(hwnd=>{
      const owner=Memory.alloc(4);getPid(hwnd,owner);
      if(owner.readU32()===Process.id)show(hwnd,0);
      return 1;
    },'int',['pointer','pointer']);
    keep.push(callback);enumerate(callback,ptr(0));
  }catch(_){}
}

rpc.exports={
  capture(){
    hideWindows();
    const base=Process.mainModule.base;
    replace(0x284f,'uint32',['pointer'],'fastcall',()=>0);
    replace(0x2a2e,'uint32',['pointer','uint32'],'thiscall',(state,index)=>{
      const frame=index&255;
      calls.frames.push(frame);
      state.add(0x58).writeU8(frame);
      return 1;
    });
    replace(0x2cb5,'void',['pointer','int','int','int'],'thiscall',
      (_state,x,y,first)=>calls.draws.push({x:x|0,y:y|0,first:first?1:0}));
    replace(0x7e09b,'void',['pointer','pointer','uint32','int','pointer'],
      'mscdecl',()=>{calls.finalSinks++;});
    replace(0x1e5db,'void',[],'mscdecl',()=>{});
    replace(0x1e5f6,'void',[],'mscdecl',()=>{});
    replace(0x3340,'void',['pointer','int'],'thiscall',
      (_timer,ticks)=>calls.waits.push(ticks|0));
    replace(0x2c4e0,'void',[],'mscdecl',()=>{});
    replace(0x7467a,'void',['pointer','int','int'],'thiscall',
      (_audio,id,once)=>calls.sounds.push({id:id|0,once:once|0}));
    Interceptor.flush();

    const state=base.add(0x92788);
    state.writeByteArray(new Uint8Array(0x80));
    state.writeU32(2);
    state.add(0x1c).writeU8(30);
    state.add(0x20).writeU32(2);
    state.add(0x2c).writeU8(0);
    state.add(0x40).writeU8(0);
    const replay=new NativeFunction(
      base.add(0x21879),'void',['int','int'],'mscdecl'
    );
    replay(100,200);
    Interceptor.flush();
    return calls;
  }
};
'''


def main() -> int:
    parser=argparse.ArgumentParser()
    parser.add_argument('--exe',type=Path,default=DEFAULT_EXE)
    parser.add_argument('--output',type=Path,default=DEFAULT_OUTPUT)
    args=parser.parse_args()
    exe=args.exe.resolve()
    if not exe.is_file():
        raise FileNotFoundError(exe)

    device=frida.get_local_device()
    pid=device.spawn([str(exe)],cwd=str(exe.parent))
    session=None
    try:
        session=device.attach(pid)
        script=session.create_script(FRIDA_SCRIPT)
        script.load()
        calls=script.exports_sync.capture()
        failures=[]
        if calls['frames']!=list(range(30)):
            failures.append('0x403014 frame loads are not 0..29')
        expected_draws=[{'x':100,'y':200,'first':1 if frame==0 else 0}
            for frame in range(30)]
        if calls['draws']!=expected_draws:
            failures.append('0x402CB5 draw arguments/order differ')
        if calls['sounds']!=[{'id':100,'once':1}]:
            failures.append('0x403147 first-frame sound differ')
        if calls['waits']!=[2]*30+[4]:
            failures.append('native waits are not 2x30 then 4')
        if calls['finalSinks']!=1:
            failures.append('final 0x47E09B draw count is not 1')

        report={
            'nativeEntry':'0x421879',
            'nativeBody':'0x403014',
            'scope':('Original replay wrapper and frame loop; fixed global state is '
                'initialized for 30 frames, while resource parsing, frame draw, '
                'timer, message pump and sound sinks are controlled.'),
            'calls':calls,
            'failures':failures,
        }
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        frame_count=len(calls['frames'])
        wait_count=len(calls['waits'])
        print(f'Native MCall replay: {frame_count} frames, '
            f'{wait_count} waits, {len(failures)} failures')
        for failure in failures:
            print(f'- {failure}')
        return 1 if failures else 0
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__=='__main__':
    raise SystemExit(main())
