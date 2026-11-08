import {describe,expect,it} from 'vitest';
import {
  nativeGetCursorHitPoint4264c1,
  nativeHideCursor42608c,
  nativeInitializeCursorTracker425fe0,
  nativeLoadCursorTable425c60,
  nativeReadCursorGridByte42666a,
  nativeReinitializeCursorTracker425c48,
  nativeSetCursorAtPoint426241,
  nativeSetMainCursorAtPoint425be0,
  type NativeCursorTrackerState
} from '../../src/native/functions/cursorTracking';

function tracker():NativeCursorTrackerState{
  return {
    mainWindow:'main',
    cursorWindow:'main',
    bytes:new Uint8Array(0x40)
  };
}

function view(state:NativeCursorTrackerState):DataView{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

describe('native cursor tracking',()=>{
  it('loads all 24 cursor resources in 0x425C60 order',()=>{
    const state={cursors:Array.from({length:24},()=> 'unset' as unknown)};
    const calls:string[]=[];
    const host={
      applicationInstance:'app',
      loadCursor:(instance:unknown,resource:number):unknown=>{
        calls.push(`${String(instance)}:${resource}`);
        return `${String(instance)}:${resource}`;
      }
    };
    expect(nativeLoadCursorTable425c60(state,host)).toBe(1);
    expect(calls).toEqual([
      'app:123','app:127','app:121','app:120','app:122','app:117',
      'app:118','app:116','app:115','app:119','app:125','app:126',
      'null:32512','null:32513','null:32514','null:32515','null:32516',
      'null:32642','null:32643','null:32644','null:32645','null:32646',
      'null:32648','null:32650'
    ]);
    expect(state.cursors[0]).toBe('app:123');
    expect(state.cursors[23]).toBe('null:32650');

    const failed={cursors:Array.from({length:24},()=> 'unset' as unknown)};
    let callsAfterFailure=0;
    expect(nativeLoadCursorTable425c60(failed,{
      applicationInstance:'app',
      loadCursor:(instance,resource)=>{
        if(resource===0x7f)return 0;
        callsAfterFailure++;
        return `${String(instance)}:${resource}`;
      }
    })).toBe(0);
    expect(callsAfterFailure).toBe(1);
    expect(failed.cursors[0]).toBe('app:123');
    expect(failed.cursors[1]).toBe(0);
    expect(failed.cursors[2]).toBe('unset');
  });

  it('preserves the 0x426241 client and screen point write order',()=>{
    const state=tracker();
    const events:string[]=[];
    nativeSetCursorAtPoint426241(state,'main',{x:10,y:20},{
      ...state,
      clientToScreen:(window,point)=>{
        events.push(`screen:${String(window)}:${point.x}:${point.y}`);
        return {x:point.x+100,y:point.y+200};
      },
      setCursorPosition:(x,y)=>events.push(`position:${x}:${y}`),
      setCursor:index=>events.push(`cursor:${index}`)
    });
    const data=view(state);
    expect(data.getInt32(0x10,true)).toBe(110);
    expect(data.getInt32(0x14,true)).toBe(220);
    expect(data.getInt32(0x18,true)).toBe(10);
    expect(data.getInt32(0x1c,true)).toBe(20);
    expect(events).toEqual(['screen:main:10:20','position:110:220']);
  });

  it('initializes and reinitializes the 0x425FE0/425C48 state',()=>{
    const state=tracker();
    const events:string[]=[];
    const host={
      ...state,
      mainWindow:'main',
      clientToScreen:()=>{
        events.push('screen');
        return {x:420,y:340};
      },
      setCursorPosition:(x:number,y:number)=>
        events.push(`position:${x}:${y}`),
      setCursor:(index:number)=>events.push(`cursor:${index}`)
    };
    nativeInitializeCursorTracker425fe0(state,host);
    const data=view(state);
    expect(state.mainWindow).toBe('main');
    expect([
      data.getInt32(0x08,true),data.getInt32(0x0c,true),
      data.getInt32(0x10,true),data.getInt32(0x14,true),
      data.getInt32(0x18,true),data.getInt32(0x1c,true)
    ]).toEqual([0,0,420,340,0x140,0x0f0]);
    expect(events).toEqual(['screen','position:420:340','cursor:0']);

    data.setInt32(0x10,0,true);
    expect(nativeReinitializeCursorTracker425c48(state,host)).toBe(1);
    expect(events.slice(-3)).toEqual([
      'screen','position:420:340','cursor:0'
    ]);
  });

  it('delegates the 0x425BE0 stack point to 0x426241',()=>{
    const state=tracker();
    const positions:number[][]=[];
    nativeSetMainCursorAtPoint425be0(state,7,9,{
      ...state,
      mainWindow:'main',
      clientToScreen:(_window,point)=>point,
      setCursorPosition:(x,y)=>positions.push([x,y]),
      setCursor:()=>{}
    });
    expect(positions).toEqual([[7,9]]);
    expect(view(state).getInt32(0x18,true)).toBe(7);
    expect(view(state).getInt32(0x1c,true)).toBe(9);
  });

  it('hides 0x42608C only from the visible state',()=>{
    const state=tracker();
    const commands:number[]=[];
    nativeHideCursor42608c(state,{showCursor:value=>commands.push(value)});
    expect(commands).toEqual([]);
    view(state).setInt32(0x08,1,true);
    nativeHideCursor42608c(state,{showCursor:value=>commands.push(value)});
    nativeHideCursor42608c(state,{showCursor:value=>commands.push(value)});
    expect(commands).toEqual([0]);
    expect(view(state).getInt32(0x08,true)).toBe(0);
  });

  it('selects +0x18 or +0x20 through all 0x4264C1 gates',()=>{
    const state=tracker();
    const events:string[]=[];
    const host={
      pumpOne:()=>events.push('pump'),
      activeWindow:()=>{
        events.push('active');
        return 'main';
      },
      mainWindow:()=> 'main',
      cursorPosition:()=>({x:12,y:20}),
      screenToClient:()=>{
        events.push('client');
        return {x:3,y:4};
      },
      clientRect:()=>({left:0,top:0,right:10,bottom:10})
    };
    view(state).setInt32(0x20,0x21,true);
    view(state).setInt32(0x24,0x22,true);
    view(state).setInt32(0x28,1,true);
    events.length=0;
    expect(nativeGetCursorHitPoint4264c1(state,'main',host)).toEqual({
      x:3,y:4,offset:0x18
    });
    expect(events).toEqual([
      'pump','active','active','client','pump','active','client'
    ]);

    events.length=0;
    state.cursorWindow='other';
    expect(nativeGetCursorHitPoint4264c1(state,'main',host)).toEqual({
      x:0x21,y:0x22,offset:0x20
    });
    expect(events).toEqual(['pump','active']);

    state.cursorWindow='main';
    view(state).setInt32(0x28,1,true);
    host.clientRect=()=>({left:4,top:5,right:10,bottom:10});
    events.length=0;
    expect(nativeGetCursorHitPoint4264c1(state,'main',host).offset).toBe(0x20);
    expect(events).toEqual(['pump','active','active','client']);
  });

  it('maps 0x42666A with unsigned 8x16 shifts and the native 0x50 stride',()=>{
    const state=tracker();
    view(state).setInt32(0x38,100,true);
    view(state).setInt32(0x3c,50,true);
    const pointers:number[]=[];
    let cursor={x:108,y:82};
    const host={
      pumpOne:()=>{},
      activeWindow:()=> 'main',
      mainWindow:()=> 'main',
      cursorPosition:()=>cursor,
      screenToClient:()=>cursor,
      clientRect:()=>({left:0,top:0,right:640,bottom:440}),
      allocate:()=>0,
      memoryAt:(pointer:number)=>{
        pointers.push(pointer);
        return Uint8Array.of(0x5a);
      }
    };
    const resourceView={limit:0x100000,basePointer:0x1000,mode:4};
    expect(nativeReadCursorGridByte42666a(state,resourceView,host)).toBe(0x5a);
    expect(pointers).toEqual([0x1000+200000+2*0x50+1]);

    cursor={x:108,y:66};
    pointers.length=0;
    expect(nativeReadCursorGridByte42666a(state,resourceView,host)).toBe(0xff);
    expect(pointers).toEqual([]);

    cursor={x:740,y:82};
    expect(nativeReadCursorGridByte42666a(state,resourceView,host)).toBe(0xff);
  });
});
