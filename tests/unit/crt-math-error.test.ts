import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeDispatchMathError484c60,
  nativeHandleMathException482de0,
  type NativeCrtMathErrorHost,
  type NativeCrtMathExceptionHost,
  type NativeCrtMathErrorState,
  type NativeCrtMathTableEntry
} from '../../src/native/functions/crtMathError';

function entries():NativeCrtMathTableEntry[]{
  return [
    {id:11,exceptionCode:0xc0000005,value:1},
    {id:4,exceptionCode:0xc000001d,value:1},
    {id:4,exceptionCode:0xc0000096,value:1},
    {id:8,exceptionCode:0xc000008d,value:1},
    {id:8,exceptionCode:0xc000008e,value:1},
    {id:8,exceptionCode:0xc000008f,value:1},
    {id:8,exceptionCode:0xc0000090,value:1},
    {id:8,exceptionCode:0xc0000091,value:1},
    {id:8,exceptionCode:0xc0000092,value:1},
    {id:8,exceptionCode:0xc0000093,value:1}
  ];
}

function state():NativeCrtMathErrorState{
  return {
    entries:entries(),
    handlers:{event2:1,event15:1,event21:1,event22:1},
    threadState:77,
    formatterState:0x8c,
    clearStart:3,
    clearCount:7
  };
}

function host():NativeCrtMathErrorHost&{exits:number[][]}{
  const exits:number[][]=[];
  return {
    exits,
    exit(code,quick,cleanup):never{
      exits.push([code,quick,cleanup]);
      throw new Error('exit');
    }
  };
}

describe('native CRT math-error dispatcher 0x484C60',()=>{
  it('runs and clears an independent global handler',()=>{
    const runtime=state();
    const calls:number[][]=[];
    runtime.handlers.event2=(...args)=>calls.push(args);
    expect(nativeDispatchMathError484c60(2,runtime,host())).toBe(0);
    expect(calls).toEqual([[2]]);
    expect(runtime.handlers.event2).toBe(0);
    expect(runtime.threadState).toBe(77);
  });

  it('returns zero without clearing when a handler slot is one',()=>{
    const runtime=state();
    expect(nativeDispatchMathError484c60(15,runtime,host())).toBe(0);
    expect(runtime.handlers.event15).toBe(1);
  });

  it('clears and restores the native thread state around event four',()=>{
    const runtime=state();
    const observed:number[]=[];
    runtime.entries[1]!.value=(event)=>{
      observed.push(event,runtime.threadState,runtime.formatterState);
    };
    expect(nativeDispatchMathError484c60(4,runtime,host())).toBe(0);
    expect(observed).toEqual([4,0,0x8c]);
    expect(runtime.entries[1]!.value).toBe(0);
    expect(runtime.threadState).toBe(77);
  });

  it('clears only the configured range and passes formatter 0x8c for event eight',()=>{
    const runtime=state();
    runtime.threadState=99;
    runtime.formatterState=17;
    const observed:number[][]=[];
    runtime.entries[3]!.value=(...args)=>{
      observed.push([
        ...args,runtime.threadState,runtime.formatterState
      ]);
    };
    expect(nativeDispatchMathError484c60(8,runtime,host())).toBe(0);
    expect(observed).toEqual([[8,0x8c,0,0x8c]]);
    expect(runtime.entries.slice(0,3).map(entry=>entry.exceptionCode))
      .toEqual([0xc0000005,0xc000001d,0xc0000096]);
    expect(runtime.entries.slice(3).map(entry=>entry.exceptionCode))
      .toEqual([0,0,0,0,0,0,0]);
    expect(runtime.entries[3]!.value).toBeTypeOf('function');
    expect(runtime.threadState).toBe(99);
    expect(runtime.formatterState).toBe(17);
  });

  it('preserves unsupported ids and the zero-handler exit path',()=>{
    const runtime=state();
    const exitHost=host();
    expect(nativeDispatchMathError484c60(3,runtime,exitHost)).toBe(
      0xffffffff
    );
    runtime.handlers.event22=0;
    expect(()=>nativeDispatchMathError484c60(22,runtime,exitHost))
      .toThrow('exit');
    expect(exitHost.exits).toEqual([[3,1,0]]);
  });
});

function exceptionHost(value=7):NativeCrtMathExceptionHost&{codes:number[]}{
  const codes:number[]=[];
  return {
    codes,
    unhandledExceptionFilter(code):number{
      codes.push(code);
      return value;
    }
  };
}

describe('native structured math exception bridge 0x482DE0',()=>{
  it('delegates missing and zero handlers to the platform filter',()=>{
    const runtime=state();
    const host=exceptionHost(9);
    expect(nativeHandleMathException482de0(
      0xc0000000,runtime,host
    )).toBe(9);
    runtime.entries[0]!.value=0;
    expect(nativeHandleMathException482de0(
      0xc0000005,runtime,host
    )).toBe(9);
    expect(host.codes).toEqual([0xc0000000,0xc0000005]);
  });

  it('preserves handler sentinels five and one',()=>{
    const runtime=state();
    const host=exceptionHost();
    runtime.entries[0]!.value=5;
    expect(nativeHandleMathException482de0(
      0xc0000005,runtime,host
    )).toBe(1);
    expect(runtime.entries[0]!.value).toBe(0);
    runtime.entries[1]!.value=1;
    expect(nativeHandleMathException482de0(
      0xc000001d,runtime,host
    )).toBe(0xffffffff);
  });

  it('sets the thread state around a non-event-eight handler',()=>{
    const runtime=state();
    const observed:number[]=[];
    runtime.entries[1]!.value=(event)=>{
      observed.push(event,runtime.threadState);
    };
    expect(nativeHandleMathException482de0(
      0xc000001d,runtime,exceptionHost()
    )).toBe(0xffffffff);
    expect(observed).toEqual([4,0xc000001d]);
    expect(runtime.entries[1]!.value).toBe(0);
    expect(runtime.threadState).toBe(77);
  });

  it('clears the event-eight range before the native formatter comparison',()=>{
    const runtime=state();
    const observed:number[]=[];
    runtime.entries[4]!.value=(event,formatter)=>{
      observed.push(event,formatter,runtime.threadState);
    };
    expect(nativeHandleMathException482de0(
      0xc000008e,runtime,exceptionHost()
    )).toBe(0xffffffff);
    expect(observed).toEqual([8,0x8c,0xc000008e]);
    expect(runtime.entries[4]!.exceptionCode).toBe(0);
    expect(runtime.threadState).toBe(77);
    expect(runtime.formatterState).toBe(0x8c);
  });
});
