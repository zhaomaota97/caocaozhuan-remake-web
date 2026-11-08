import {describe,expect,it} from 'vitest';
import {
  nativeCreateUiThread47c2aa,
  nativeSetUiThreadPriority47c2ff,
  nativeStartUiThread47c5b4,
  nativeUiThreadEntry47c647,
  nativeUiThreadLoad47c66b
} from '../../src/native/functions/threadUi';

function threadState(){
  return{bytes:new Uint8Array(0x24)};
}

function readDword(state:{bytes:Uint8Array},offset:number):number{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getUint32(offset,true);
}

function writeDword(
  state:{bytes:Uint8Array},offset:number,value:number
):void{
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setUint32(offset,value,true);
}

describe('native auxiliary UI thread',()=>{
  it('creates a suspended UI thread and applies priority before field reset',()=>{
    const state=threadState();
    writeDword(state,8,9);
    const calls:unknown[][]=[];
    nativeCreateUiThread47c2aa(state,'47c647',2,{
      createThread:(start,flags)=>{
        calls.push(['create',start,flags]);
        return{handle:0x1234,threadId:7};
      },
      setThreadPriority:(handle,priority)=>{
        calls.push(['priority',handle,priority]);
        return true;
      },
      getExitCodeThread:()=>0,
      resumeThread:()=>{},
      pumpOne:()=>{},
      call:()=>0
    });
    expect([readDword(state,0),readDword(state,4),readDword(state,8)])
      .toEqual([0x1234,7,0]);
    expect(calls).toEqual([
      ['create','47c647',4],
      ['priority',0x1234,2]
    ]);
  });

  it('calls fatal teardown when priority and entry loads fail',()=>{
    const calls:string[]=[];
    const state=threadState();
    writeDword(state,0,0x1234);
    nativeSetUiThreadPriority47c2ff(state,0,{
      setThreadPriority:()=>false,
      call:(address)=>{calls.push(address);return 0;}
    });
    expect(calls).toEqual(['42b5f0']);
    calls.length=0;
    expect(nativeUiThreadEntry47c647({
      call:(address)=>{calls.push(address);return 0;}
    })).toBe(-1);
    expect(calls).toEqual(['47c66b']);
  });

  it('preserves the create-thread failure and +8 untouched branch',()=>{
    const state=threadState();
    writeDword(state,8,9);
    const calls:string[]=[];
    nativeCreateUiThread47c2aa(state,'47c647',1,{
      createThread:(routine:string,flags:number)=>{
        calls.push(`create:${routine}:${flags}`);
        return{handle:0,threadId:5};
      },
      setThreadPriority:()=>{throw new Error('priority must not run');},
      getExitCodeThread:()=>0,
      resumeThread:()=>{},
      pumpOne:()=>{},
      call:(address:string)=>calls.push(address)
    } as never);
    expect(calls).toEqual(['create:47c647:4','42b5f0']);
    expect([readDword(state,0),readDword(state,4),readDword(state,8)])
      .toEqual([0,5,9]);
  });

  it('loads the auxiliary UI path and 0x384000-byte payload',()=>{
    const calls:unknown[][]=[];
    let fileState:unknown;
    expect(nativeUiThreadLoad47c66b({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='403320')fileState=args[0];
        if(address==='47c534')return 0x100;
        if(address==='47c556')return 0x200;
        return address==='418f5c'||address==='419167'?1:0;
      }
    })).toBe(1);
    expect(calls).toEqual([
      ['403320',fileState],['47c534',0x004b7558],
      ['47c556',0x004b7558],['418f5c',fileState,0x100,0],
      ['419167',fileState,0x200,0x384000],['4192c5',fileState],
      ['47c5a9'],['418f49',fileState]
    ]);
    expect(calls[0]![1]).toBe(fileState);
    expect(calls[3]![1]).toBe(fileState);
    expect(calls[4]![1]).toBe(fileState);
    expect(calls[5]![1]).toBe(fileState);
    expect(calls[7]![1]).toBe(fileState);
  });

  it('preserves both auxiliary UI file failure cleanup paths',()=>{
    const failedOpen:string[]=[];
    expect(nativeUiThreadLoad47c66b({
      call:(address,...args)=>{
        failedOpen.push(address);
        if(address==='47c534')return 1;
        if(address==='47c556')return 2;
        if(address==='418f5c')return 0;
        return 0;
      }
    })).toBe(0);
    expect(failedOpen).toEqual([
      '403320','47c534','47c556','418f5c','418f49'
    ]);

    const failedRead:string[]=[];
    expect(nativeUiThreadLoad47c66b({
      call:(address,...args)=>{
        failedRead.push(address);
        if(address==='47c534')return 1;
        if(address==='47c556')return 2;
        if(address==='418f5c')return 1;
        if(address==='419167')return 0;
        return 0;
      }
    })).toBe(0);
    expect(failedRead).toEqual([
      '403320','47c534','47c556','418f5c','419167','4192c5','418f49'
    ]);
  });

  it('waits before parameter writes and thread start',()=>{
    const calls:string[]=[];
    const state=threadState();
    writeDword(state,0,0x2222);
    writeDword(state,8,1);
    let status=0;
    expect(nativeStartUiThread47c5b4(state,0x1111,0x2222,{
      createThread:(routine,flags)=>{
        calls.push(`create:${routine}:${flags}`);
        return{handle:0x1234,threadId:1};
      },
      setThreadPriority:(handle,priority)=>{
        calls.push(`priority:${handle}:${priority}`);return true;
      },
      getExitCodeThread:(handle)=>{
        calls.push(`status:${handle}`);
        return status++===0?0x103:0;
      },
      resumeThread:(handle)=>calls.push(`resume:${handle}`),
      pumpOne:()=>calls.push('pump'),
      call:()=>0
    })).toBe(1);
    expect(calls).toEqual([
      'status:8738','pump','status:8738',
      'create:47c647:4','priority:4660:1','resume:4660'
    ]);
    expect([
      readDword(state,0),readDword(state,4),readDword(state,8),
      readDword(state,0x18),readDword(state,0x20)
    ]).toEqual([0x1234,1,1,0x1111,0x2222]);
  });
});
