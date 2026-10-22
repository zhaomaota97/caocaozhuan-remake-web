import {describe,expect,it} from 'vitest';
import {
  nativeBeginWindowUpdate,nativeChangeToolbarBitmap,
  nativeEndWindowUpdate,nativeIncrementCaptureCounter,
  nativeQueryToolbarState,nativeReleaseCommandReference,
  nativeSetToolbarCommandArray
} from '../../src/native/functions/toolbarControl';

describe('native toolbar control helpers',()=>{
  it('preserves the 0x463F9C and 0x463D83 message packets',()=>{
    const calls:string[]=[];
    expect(nativeQueryToolbarState({
      send:(message,wParam,state)=>{
        calls.push(`query:${message}:${wParam}:${[...state]}`);
        state[3]=0x7b;
        return 0x7b;
      }
    },0x1234)).toBe(0x7b);
    expect(nativeChangeToolbarBitmap({
      send:(message,wParam,state)=>{
        calls.push(`bitmap:${message}:${wParam}:${[...state]}`);
        return 1;
      }
    },0x1ab,7)).toBe(true);
    expect(calls).toEqual([
      'query:4101:0:4,4660,0,0',
      'bitmap:4103:0:15,171,0,0,-1,32,-1,7'
    ]);
  });

  it('replaces the native command dword array at 0x463CFB',()=>{
    const released:Uint32Array[]=[];
    const state={count:2,values:Uint32Array.from([1,2])};
    nativeSetToolbarCommandArray(state,3,[3,4,5,6],{
      release:values=>released.push(values!)
    });
    expect(released).toHaveLength(1);
    expect(state.count).toBe(3);
    expect([...state.values!]).toEqual([3,4,5]);
  });

  it('preserves capture and command-reference counters',()=>{
    const calls:string[]=[];
    const state={counter:0};
    const captured={window:'toolbar'};
    nativeIncrementCaptureCounter(state,{
      capturedWindow:()=>captured,
      toolbarWindow:()=>captured,
      releaseCapture:()=>calls.push('release')
    });
    expect(state.counter).toBe(1);
    expect(calls).toEqual(['release']);
    const reference={references:2};
    nativeReleaseCommandReference(reference,()=>calls.push('zero-1'));
    expect(reference.references).toBe(1);
    nativeReleaseCommandReference(reference,()=>calls.push('zero-2'));
    expect(reference.references).toBe(0);
    expect(calls).toEqual(['release','zero-2']);
  });

  it('preserves nested 0x463F36/0x463F67 update locking',()=>{
    const calls:string[]=[];
    const state={lockCount:0};
    const host={
      lock:(window:unknown)=>calls.push(`lock:${String(window)}`),
      unlock:()=>calls.push('unlock')
    };
    nativeBeginWindowUpdate(state,'window',host);
    nativeBeginWindowUpdate(state,'window',host);
    expect(state.lockCount).toBe(2);
    expect(calls).toEqual(['lock:window']);
    nativeEndWindowUpdate(state,host);
    expect(state.lockCount).toBe(1);
    nativeEndWindowUpdate(state,host);
    nativeEndWindowUpdate(state,host);
    expect(state.lockCount).toBe(0);
    expect(calls).toEqual(['lock:window','unlock','unlock']);
  });
});
