import {describe,expect,it} from 'vitest';
import {
  nativeBeginWindowUpdate,nativeChangeToolbarBitmap,
  nativeCenterWindow,nativeChildClientRect,
  nativeDestroyControlLifecycle,nativeDestroyStaticControl,
  nativeDestroyGlobalToolbarControl,
  nativeDestroyToolbarControl,nativeDestroyToolbarControlInner,
  nativeDestroyToolbarOwner,nativeDestroyToolbarOwner46250e,
  nativeDestroyToolbarOwner4727c0,
  nativeEndWindowUpdate,nativeFitTabWidths,nativeIncrementCaptureCounter,
  nativeInitializeControl463322,nativeInitializeControlLifecycle,
  nativeInitializeWindowControl47b3c0,
  nativeQueryToolbarState,nativeReleaseCommandReference,
  nativeSetToolbarCommandArray,nativeSetSelectedCommand,
  nativeDrawToolbarText
} from '../../src/native/functions/toolbarControl';

describe('native toolbar control helpers',()=>{
  it('preserves the 0x46250E/4727C0/4727F0 owner teardown chain',()=>{
    const child={bytes:new Uint8Array(4)};
    new DataView(child.bytes.buffer).setUint32(0,0,true);
    const parent={bytes:new Uint8Array(4)};
    new DataView(parent.bytes.buffer).setUint32(0,0x22,true);
    const freed:string[]=[];
    const host={
      resolve:(pointer:number)=>pointer===0x22?child:undefined,
      freeNode:(node:{bytes:Uint8Array})=>{
        freed.push(node===child?'child':'parent');
      }
    };
    expect(nativeDestroyToolbarOwner46250e(parent,host)).toBeUndefined();
    expect(freed).toEqual(['child']);
    nativeDestroyToolbarOwner(parent,1,host);
    expect(freed).toEqual(['child','child','parent']);
    expect(nativeDestroyToolbarOwner4727c0(child,1,host)).toBe(child);
    expect(freed.at(-1)).toBe('child');
  });

  it('constructs 0x463322 derived-control fields in native order',()=>{
    const state={
      currentVtable:0,window:99,oldWindowProc:88,controller:'controller',
      field0c:'a',field10:'b'
    };
    const global={count:4};
    expect(nativeInitializeControl463322(state,global)).toBe(state);
    expect(state).toEqual({
      currentVtable:0x486f10,window:0,oldWindowProc:0,
      controller:'controller',field0c:0,field10:0
    });
    expect(global.count).toBe(5);
  });

  it('constructs the 0x47B3C0 derived window-control fields',()=>{
    const state={
      currentVtable:0,window:99,oldWindowProc:88,controller:'controller',
      field0c:'a',field10:'b'
    };
    const global={count:1};
    expect(nativeInitializeWindowControl47b3c0(state,global)).toBe(state);
    expect(state).toEqual({
      currentVtable:0x4876f0,window:0,oldWindowProc:0,
      controller:'controller',field0c:0,field10:0
    });
    expect(global.count).toBe(2);
  });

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
    const registry={head:{
      window:119,controller:'first',
      next:{window:7,controller:'controller'}
    }};
    const global={count:2,registry};
    const record={bytes:new Uint8Array(0x60)};
    new DataView(record.bytes.buffer).setUint32(0x18,0x5151,true);
    new DataView(record.bytes.buffer).setUint32(0x44,0x1234,true);
    new DataView(record.bytes.buffer).setUint32(0x48,0x77,true);
    const state={
      currentVtable:0,window:7,oldWindowProc:0x1234,
      controller:record
    };
    nativeInitializeControlLifecycle(state,global);
    state.window=7;
    state.oldWindowProc=0x1234;
    expect(global.count).toBe(3);
    global.count=2;
    const host={
      setVtable:(_state:typeof state,address:number)=>
        calls.push(`vtable:${address}`),
      releaseExtra:(value:unknown)=>calls.push(`extra:${String(value)}`),
      destroyExtension:(value:unknown)=>
        calls.push(`extension:${String(value)}`),
      releaseNode:(node:{window:number})=>calls.push(`remove:${node.window}`),
      setWindowProc:(window:number,procedure:number)=>{
        calls.push(`wndproc:${window}:${procedure}`);
        return procedure;
      },
      releaseRegistry:(value:unknown)=>
        calls.push(`registry:${value===registry}`)
    };
    nativeDestroyToolbarControl(state,global,host);
    expect(calls).toEqual([
      'vtable:4747040','extra:20817',
      'remove:119','wndproc:119:4660',
      'remove:7','wndproc:7:4660','registry:true'
    ]);
    expect(state.currentVtable).toBe(0x486f00);
    expect(global.registry).toBeUndefined();
    expect(state.oldWindowProc).toBe(0);
    expect(new DataView(record.bytes.buffer).getUint32(0x44,true)).toBe(0);
    expect(new DataView(record.bytes.buffer).getUint32(0x48,true)).toBe(0x77);
    calls.length=0;
    global.count=2;
    nativeDestroyToolbarControlInner(state,global,host);
    nativeDestroyStaticControl(state,global,host);
    nativeDestroyControlLifecycle(state,global,host);
    expect(calls.length).toBeGreaterThan(0);
  });

  it('forwards 0x478606 through global toolbar destruction',()=>{
    const record={bytes:new Uint8Array(0x60)};
    const state={
      currentVtable:0x487420,window:0,oldWindowProc:0,
      controller:record
    };
    const global={count:2};
    nativeDestroyGlobalToolbarControl(state,global,{
      setVtable:()=>{},
      releaseExtra:()=>{},
      destroyExtension:()=>{},
      remove:()=>{},
      setWindowProc:()=>0,
      releaseRegistry:()=>{}
    });
    expect(state.currentVtable).toBe(0x486f00);
    expect(global.count).toBe(0);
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

  it('preserves child-rect and centered-window coordinate transforms',()=>{
    const child=nativeChildClientRect(7,{
      parent:()=>3,
      clientToScreen:(_window,point)=>{
        point.x+=10;point.y+=20;return true;
      },
      screenToClient:(_window,point)=>{
        point.x-=3;point.y-=4;return true;
      },
      clientRect:()=>({left:0,top:0,right:100,bottom:50})
    });
    expect(child).toEqual({
      rect:{left:7,top:16,right:107,bottom:66},result:1
    });
    const calls:string[]=[];
    nativeCenterWindow(7,3,{
      windowRect:window=>window===7
        ?{left:300,top:200,right:400,bottom:280}
        :{left:10,top:20,right:200,bottom:220},
      isVisible:()=>true,
      isIconic:()=>false,
      workArea:()=>({left:0,top:0,right:500,bottom:500}),
      setWindowPosition:(window,x,y,flags)=>
        calls.push(`${window}:${x}:${y}:${flags}`)
    });
    expect(calls).toEqual(['7:55:80:5']);
  });

  it('preserves 0x464D2B and 0x464D62 owner state',()=>{
    const selection={selected:4};
    const calls:string[]=[];
    nativeSetSelectedCommand(selection,8,true,value=>
      calls.push(`notify:${value}`));
    expect(selection.selected).toBe(8);
    nativeSetSelectedCommand(selection,8,false,value=>
      calls.push(`notify:${value}`));
    expect(selection.selected).toBe(-1);
    const draws:string[]=[];
    nativeDrawToolbarText('text',{left:1,top:2,right:3,bottom:4},0x20,{
      textColor:()=>0,
      specialMode:()=>false,
      itemEnabled:()=>false,
      command:()=>0x1000015,
      draw:(text,rect,flags,color,shadow)=>
        draws.push(`${text}:${rect.left}:${flags}:${color}:${shadow}`)
    });
    expect(calls).toEqual(['notify:8','notify:8']);
    expect(draws).toEqual(['text:1:32:0:16777235']);
  });
});
