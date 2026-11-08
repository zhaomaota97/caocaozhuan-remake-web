import {defineNativeFunction} from '../registry';
import {
  nativeRefreshMousePosition,
  type NativeMouseState,type NativeMouseTrackingHost
} from './battleWindowProcedures';
import {
  nativeResourceViewPointer,
  type NativeResourceView,type NativeResourceViewDependencies
} from './frameResource';

export interface NativeCursorTrackerState {
  /** Native +0x00 main-window handle. */
  mainWindow:unknown;
  /** Native +0x04 window that most recently supplied pointer input. */
  cursorWindow:unknown;
  /** Native dwords from +0x08 through at least +0x3C. */
  bytes:Uint8Array;
}

function readCursorDword(
  state:NativeCursorTrackerState,offset:number
):number{
  if(offset<8||offset+4>state.bytes.length){
    throw new RangeError('Native cursor-tracker state is truncated');
  }
  return new DataView(
    state.bytes.buffer,
    state.bytes.byteOffset,
    state.bytes.byteLength
  ).getInt32(offset,true);
}

function writeCursorDword(
  state:NativeCursorTrackerState,offset:number,value:number
):void{
  if(offset<8||offset+4>state.bytes.length){
    throw new RangeError('Native cursor-tracker state is truncated');
  }
  new DataView(
    state.bytes.buffer,
    state.bytes.byteOffset,
    state.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

function cursorMouseState(
  state:NativeCursorTrackerState
):NativeMouseState{
  return {bytes:state.bytes,window:state.cursorWindow};
}

export interface NativeCursorArrayState {
  cursors:unknown[];
}

export interface NativeCursorArrayHost {
  applicationInstance:unknown;
  loadCursor(instance:unknown,resource:number):unknown;
}

const INDIVIDUAL_CURSOR_RESOURCES=Uint16Array.from([
  0x7b,0x7f,0x79,0x78,0x7a,0x75,
  0x76,0x74,0x73,0x77,0x7d,0x7e
]);

const SYSTEM_CURSOR_RESOURCES=Uint16Array.from([
  0x7f00,0x7f01,0x7f02,0x7f03,0x7f04,
  0x7f82,0x7f83,0x7f84,0x7f85,0x7f86,
  0x7f88,0x7f8a
]);

/**
 * Original 0x425C60. The function fills the fixed 24-entry cursor table in
 * the original interleaved order: twelve application cursors followed by
 * twelve system cursors. It stops at the first failed load, leaving every
 * already-written slot untouched and every later slot unchanged.
 */
export const nativeLoadCursorTable425c60=defineNativeFunction(
  {
    address:'0x00425C60',
    name:'FUN_00425c60',
    evidence:'docs/native-main/pseudocode/00425c60.c'
  },
  (
    state:NativeCursorArrayState,host:NativeCursorArrayHost
  ):0|1=>{
    if(state.cursors.length<0x18){
      throw new RangeError('Native cursor table is truncated');
    }
    let index=0;
    for(const resource of INDIVIDUAL_CURSOR_RESOURCES){
      const cursor=host.loadCursor(host.applicationInstance,resource);
      state.cursors[index++]=cursor;
      if(cursor===0)return 0;
    }
    for(const resource of SYSTEM_CURSOR_RESOURCES){
      const cursor=host.loadCursor(null,resource);
      state.cursors[index++]=cursor;
      if(cursor===0)return 0;
    }
    return 1;
  }
);

export interface NativeCursorPositionHost {
  mainWindow:unknown;
  clientToScreen(
    window:unknown,point:{x:number;y:number}
  ):{x:number;y:number};
  setCursorPosition(x:number,y:number):void;
  setCursor(index:number):void;
}

/**
 * Original 0x426241. The incoming point is copied to the client point at
 * +0x18/+0x1C and to the screen point at +0x10/+0x14. ClientToScreen then
 * mutates only the latter pair before SetCursorPos consumes it.
 */
export const nativeSetCursorAtPoint426241=defineNativeFunction(
  {
    address:'0x00426241',
    name:'FUN_00426241',
    evidence:'docs/native-main/pseudocode/00426241.c'
  },
  (
    state:NativeCursorTrackerState,window:unknown,
    point:{x:number;y:number},host:NativeCursorPositionHost
  ):void=>{
    writeCursorDword(state,0x18,point.x);
    writeCursorDword(state,0x1c,point.y);
    writeCursorDword(state,0x10,readCursorDword(state,0x18));
    writeCursorDword(state,0x14,readCursorDword(state,0x1c));
    const screen=host.clientToScreen(window,{
      x:readCursorDword(state,0x10),
      y:readCursorDword(state,0x14)
    });
    writeCursorDword(state,0x10,screen.x);
    writeCursorDword(state,0x14,screen.y);
    host.setCursorPosition(
      readCursorDword(state,0x10),readCursorDword(state,0x14)
    );
  }
);

/**
 * Original 0x425BE0 wrapper around 0x426241. The native stack-local point is
 * passed unchanged with the global main-window handle.
 */
export const nativeSetMainCursorAtPoint425be0=defineNativeFunction(
  {
    address:'0x00425BE0',
    name:'FUN_00425be0',
    evidence:'docs/native-main/pseudocode/00425be0.c'
  },
  (
    state:NativeCursorTrackerState,x:number,y:number,
    host:NativeCursorPositionHost
  ):void=>{
    nativeSetCursorAtPoint426241(
      state,host.mainWindow,{x:x|0,y:y|0},host
    );
  }
);

/**
 * Original 0x425FE0. This initializes the cursor dwords, converts the native
 * 320x240 centered logical point through ClientToScreen, moves the pointer,
 * and restores cursor-table entry zero.
 */
export const nativeInitializeCursorTracker425fe0=defineNativeFunction(
  {
    address:'0x00425FE0',
    name:'FUN_00425fe0',
    evidence:'docs/native-main/pseudocode/00425fe0.c'
  },
  (
    state:NativeCursorTrackerState,host:NativeCursorPositionHost
  ):void=>{
    state.mainWindow=host.mainWindow;
    writeCursorDword(state,0x08,0);
    writeCursorDword(state,0x0c,0);
    writeCursorDword(state,0x10,0x140);
    writeCursorDword(state,0x14,0x0f0);
    writeCursorDword(state,0x18,0x140);
    writeCursorDword(state,0x1c,0x0f0);
    const screen=host.clientToScreen(host.mainWindow,{
      x:readCursorDword(state,0x10),
      y:readCursorDword(state,0x14)
    });
    writeCursorDword(state,0x10,screen.x);
    writeCursorDword(state,0x14,screen.y);
    host.setCursorPosition(screen.x,screen.y);
    host.setCursor(0);
  }
);

/**
 * Original 0x425C48 startup wrapper. It preserves the native success return
 * after reinitializing the shared cursor tracker.
 */
export const nativeReinitializeCursorTracker425c48=defineNativeFunction(
  {
    address:'0x00425C48',
    name:'FUN_00425c48',
    evidence:'docs/native-main/pseudocode/00425c48.c'
  },
  (
    state:NativeCursorTrackerState,host:NativeCursorPositionHost
  ):1=>{
    nativeInitializeCursorTracker425fe0(state,host);
    return 1;
  }
);

/**
 * Original 0x42608C one-time cursor hide. A zero +0x08 field is already in
 * the hidden state, so the native function neither calls ShowCursor nor
 * writes the field in that branch.
 */
export const nativeHideCursor42608c=defineNativeFunction(
  {
    address:'0x0042608C',
    name:'FUN_0042608c',
    evidence:'docs/native-main/pseudocode/0042608c.c'
  },
  (
    state:NativeCursorTrackerState,
    host:{showCursor(command:number):void}
  ):void=>{
    if(readCursorDword(state,0x08)===0)return;
    host.showCursor(0);
    writeCursorDword(state,0x08,0);
  }
);

export interface NativeCursorPointTarget {
  x:number;
  y:number;
  /** Pointer target returned by the original function. */
  offset:0x18|0x20;
}

function cursorPoint(
  state:NativeCursorTrackerState,offset:0x18|0x20
):NativeCursorPointTarget{
  return {
    x:readCursorDword(state,offset),
    y:readCursorDword(state,offset+4),
    offset
  };
}

function mouseButtonStateIs(
  state:NativeCursorTrackerState,
  left:number,right:number
):boolean{
  return (
    readCursorDword(state,0x28)===left
    ||readCursorDword(state,0x30)===right
  );
}

/**
 * Original 0x4264C1 cursor-hit point selector. The native function returns a
 * pointer to either +0x18 (live client cursor) or +0x20 (last held point).
 * The offset is exposed with the projected point so callers retain the
 * original branch identity.
 */
export const nativeGetCursorHitPoint4264c1=defineNativeFunction(
  {
    address:'0x004264C1',
    name:'FUN_004264c1',
    evidence:'docs/native-main/pseudocode/004264c1.c'
  },
  (
    state:NativeCursorTrackerState,window:unknown,
    host:NativeMouseTrackingHost
  ):NativeCursorPointTarget=>{
    host.pumpOne();
    const active=host.activeWindow();
    if(window!==active||state.cursorWindow!==active){
      return cursorPoint(state,0x20);
    }
    nativeRefreshMousePosition(cursorMouseState(state),window,host);
    const rect=host.clientRect(window);
    const x=readCursorDword(state,0x18);
    const y=readCursorDword(state,0x1c);
    if(
      x<rect.left||y<rect.top||rect.right<x||rect.bottom<y
    ){
      return cursorPoint(state,0x20);
    }
    host.pumpOne();
    if(
      mouseButtonStateIs(state,1,2)
      ||mouseButtonStateIs(state,5,6)
    ){
      nativeRefreshMousePosition(cursorMouseState(state),window,host);
      return cursorPoint(state,0x18);
    }
    return cursorPoint(state,0x20);
  }
);

export interface NativeCursorGridHost
  extends NativeMouseTrackingHost,NativeResourceViewDependencies {
  memoryAt(pointer:number,size:number):Uint8Array;
}

/**
 * Original 0x42666A. The live client cursor is refreshed, then mapped with
 * an unsigned 8-pixel x shift and 16-pixel y shift into the 80x28 image
 * grid at the native 200000-byte offset. Out-of-range cells return 0xFF.
 */
export const nativeReadCursorGridByte42666a=defineNativeFunction(
  {
    address:'0x0042666A',
    name:'FUN_0042666a',
    evidence:'docs/native-main/pseudocode/0042666a.c'
  },
  (
    state:NativeCursorTrackerState,view:NativeResourceView,
    host:NativeCursorGridHost
  ):number=>{
    nativeRefreshMousePosition(
      cursorMouseState(state),host.mainWindow(),host
    );
    const x=(
      readCursorDword(state,0x18)-readCursorDword(state,0x38)
    )>>>3;
    const y=(
      readCursorDword(state,0x1c)-readCursorDword(state,0x3c)
    )>>>4;
    if(y<2||x>0x4f||y>0x1b)return 0xff;
    const offset=(Math.imul(y,0x50)+200000+x)>>>0;
    const pointer=nativeResourceViewPointer(view,offset,0,4);
    return host.memoryAt(pointer,1)[0]??0;
  }
);
