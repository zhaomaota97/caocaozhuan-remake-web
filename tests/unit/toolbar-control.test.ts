import {describe,expect,it} from 'vitest';
import {
  nativeBeginWindowUpdate,nativeChangeToolbarBitmap,
  nativeDestroyControlLifecycle,nativeDestroyStaticControl,
  nativeDestroyToolbarControl,nativeDestroyToolbarControlInner,
  nativeEndWindowUpdate,nativeFitTabWidths,nativeIncrementCaptureCounter,
  nativeInitializeControlLifecycle,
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

  it('preserves the 0x475790/475830/463C83/46279F destruction order',()=>{
    const calls:string[]=[];
    const registry={head:{window:7,controller:'controller'}};
    const global={count:1,registry};
    const state={
      currentVtable:0,window:7,oldWindowProc:0x1234,
      controller:'controller',extraBuffer:'extra',extension:'extension'
    };
    nativeInitializeControlLifecycle(state,global);
    state.window=7;
    state.oldWindowProc=0x1234;
    expect(global.count).toBe(2);
    global.count=1;
    const host={
      setVtable:(_state:typeof state,address:number)=>
        calls.push(`vtable:${address}`),
      releaseExtra:(value:unknown)=>calls.push(`extra:${String(value)}`),
      destroyExtension:(value:unknown)=>
        calls.push(`extension:${String(value)}`),
      remove:(_registry:typeof registry,window:number)=>
        calls.push(`remove:${window}`),
      setWindowProc:(window:number,procedure:number)=>{
        calls.push(`wndproc:${window}:${procedure}`);
        return procedure;
      },
      releaseRegistry:(value:unknown)=>
        calls.push(`registry:${value===registry}`)
    };
    nativeDestroyToolbarControl(state,global,host);
    expect(calls).toEqual([
      'vtable:4747040','extra:extra','extension:extension',
      'remove:7','wndproc:7:4660','registry:true'
    ]);
    expect(state.currentVtable).toBe(0x486f00);
    expect(global.registry).toBeUndefined();
    expect(state.oldWindowProc).toBe(0);
    calls.length=0;
    global.count=1;
    nativeDestroyToolbarControlInner(state,global,host);
    nativeDestroyStaticControl(state,global,host);
    nativeDestroyControlLifecycle(state,global,host);
    expect(calls.length).toBeGreaterThan(0);
  });

  it('preserves 0x4640CD tab fitting order and item-zero remainder',()=>{
    const calls:string[]=[];
    const widths=[20,30,50];
    nativeFitTabWidths({window:9,count:3},{
      clientWidth:()=>120,
      itemWidth:index=>widths[index]!,
      send:(window,message,wParam,lParam)=>{
        calls.push(`send:${window}:${message}:${wParam}:${lParam}`);
        return message===0x101d?widths[wParam]!:0;
      },
      showWindow:(window,visible)=>
        calls.push(`show:${window}:${visible}`),
      mulDiv:(value,numerator,denominator)=>
        Math.floor(value*numerator/denominator)
    });
    expect(calls).toEqual([
      'send:9:4125:0:0','send:9:4125:1:0','send:9:4125:2:0',
      'show:9:false',
      'send:9:4126:2:60','send:9:4126:1:36','send:9:4126:0:24',
      'show:9:true'
    ]);
  });
});
