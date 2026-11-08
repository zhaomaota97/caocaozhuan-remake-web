import {describe,expect,it} from 'vitest';
import {
  nativeExitWorkerThread,nativeForwardThreadStatus,nativeGetThreadStatus,
  nativeInitializeThreadGlobals,nativeShutdownWorkerThread,
  nativeTerminateWorkerThread
} from '../../src/native/functions/threadState';

function state(values:number[]):{bytes:Uint8Array}{
  const bytes=new Uint8Array(Math.max(6,values.length)*4);
  const view=new DataView(bytes.buffer);
  values.forEach((value,index)=>view.setInt32(index*4,value,true));
  return {bytes};
}

describe('native worker thread state',()=>{
  it('preserves 0x47C32A/47C521 completion status',()=>{
    const handle=state([0x1234]);
    const calls:string[]=[];
    const host={
      getExitCodeThread:(value:number)=>{
        calls.push(`status:${value}`);return 0x103;
      },
      terminateThread:()=>{},
      pumpMessage:()=>{},
      exitThread:()=>{}
    };
    expect(nativeGetThreadStatus(handle,host)).toBe(0);
    nativeForwardThreadStatus(handle,host);
    expect(calls).toEqual(['status:4660','status:4660']);
    expect(nativeGetThreadStatus(state([0]),host)).toBe(1);
  });

  it('preserves 0x47C434/47C468 termination before pumping',()=>{
    const first=state([0x1234,0,0,0]);
    const calls:string[]=[];
    nativeTerminateWorkerThread(first,{
      getExitCodeThread:()=>0,
      terminateThread:handle=>calls.push(`terminate:${handle}`),
      pumpMessage:()=>{},
      exitThread:()=>{}
    });
    expect(calls).toEqual(['terminate:4660']);
    expect(new Int32Array(first.bytes.buffer)[0]).toBe(0);
    expect(new Int32Array(first.bytes.buffer)[2]).toBe(0);

    const second=state([0x1234,0,1,0]);
    let pumps=0;
    nativeShutdownWorkerThread(second,{
      getExitCodeThread:()=>0,
      terminateThread:()=>{throw new Error('terminate must not run');},
      pumpMessage:()=>{
        pumps++;
        if(pumps===2)new DataView(second.bytes.buffer).setInt32(0,0,true);
      },
      exitThread:()=>{}
    });
    expect(pumps).toBe(2);
    expect(new DataView(second.bytes.buffer).getInt32(0xc,true)).toBe(1);
  });

  it('preserves 0x47C3CC exit and drain branches',()=>{
    const exited=state([1,0,5,1]);
    const calls:string[]=[];
    expect(nativeExitWorkerThread(exited,{
      getExitCodeThread:()=>0,
      terminateThread:()=>{},
      pumpMessage:()=>{},
      exitThread:code=>calls.push(`exit:${code}`)
    })).toBe('exited');
    expect(calls).toEqual(['exit:0']);
    expect([...new Int32Array(exited.bytes.buffer).slice(0,3)])
      .toEqual([0,0,0]);

    const drained=state([0,0,0,0,1,0]);
    let pumps=0;
    expect(nativeExitWorkerThread(drained,{
      getExitCodeThread:()=>0,
      terminateThread:()=>{},
      pumpMessage:()=>{
        pumps++;
        new DataView(drained.bytes.buffer).setInt32(0x10,0,true);
      },
      exitThread:()=>{}
    })).toBe('drained');
    expect(pumps).toBe(1);
    expect(new DataView(drained.bytes.buffer).getInt32(0x14,true)).toBe(0);
  });

  it('preserves 0x47C608 vector and registration order',()=>{
    const record={bytes:Uint8Array.from({length:0x24},()=>0xaa)};
    const calls:string[]=[];
    nativeInitializeThreadGlobals(record,{
      getExitCodeThread:()=>0,
      terminateThread:()=>{},
      pumpMessage:()=>{},
      exitThread:()=>{},
      call:(address,...args)=>calls.push(`${address}:${args.join(',')}`)
        ?? 0,
      appendCallback:(callback:number)=>{
        calls.push(callback.toString(16));return true;
      }
    });
    const view=new DataView(record.bytes.buffer);
    expect([
      0,4,8,0xc,0x10,0x18,0x1c,0x20
    ].map(offset=>view.getUint32(offset,true))).toEqual(Array(8).fill(0));
    expect([...record.bytes.slice(0x14,0x18)]).toEqual([0xaa,0xaa,0xaa,0xaa]);
    expect(calls).toEqual(['47c638']);
  });
});
