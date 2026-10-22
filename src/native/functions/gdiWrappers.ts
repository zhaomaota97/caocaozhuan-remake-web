import {defineNativeFunction} from '../registry';

/** Original 0x47F961 global GDI-state clear. */
export const nativeResetGdiState=defineNativeFunction(
  {
    address:'0x0047F961',name:'FUN_0047f961',
    evidence:'docs/native-main/pseudocode/0047f961.c'
  },
  (state:{value:number}):0=>{
    state.value=0;
    return 0;
  }
);

/** Original 0x47FB05 global GDI-state assignment. */
export const nativeSetGdiState=defineNativeFunction(
  {
    address:'0x0047FB05',name:'FUN_0047fb05',
    evidence:'docs/native-main/pseudocode/0047fb05.c'
  },
  (state:{value:number},value:number):void=>{
    state.value=value;
  }
);

export interface NativeGdiDrawingHost {
  setDibColorTable(
    dc:unknown,start:number,count:number,colors:unknown
  ):void;
  createDibSection(
    dc:unknown,info:unknown,bits:{value:unknown}
  ):void;
  getObjectDword(handle:unknown,size:number,offset:number):number;
  bitBlt(
    destination:unknown,x:number,y:number,width:number,height:number,
    source:unknown,sourceX:number,sourceY:number,operation:number
  ):void;
  acquireScreenDC():unknown;
  createCompatibleDC(dc:unknown):unknown;
  setStretchBltMode(dc:unknown,mode:number):void;
  releaseScreenDC(dc:unknown):void;
}

/** Original 0x47F402 palette table update. */
export const nativeSetDibColorTable=defineNativeFunction(
  {
    address:'0x0047F402',name:'FUN_0047f402',
    evidence:'docs/native-main/pseudocode/0047f402.c'
  },
  (
    dc:unknown,start:number,count:number,colors:unknown,
    host:NativeGdiDrawingHost
  ):void=>host.setDibColorTable(dc,start,count,colors)
);

/** Original 0x47F3CC DIB-section creation with a bits-pointer output. */
export const nativeCreateDibSection=defineNativeFunction(
  {
    address:'0x0047F3CC',name:'FUN_0047f3cc',
    evidence:'docs/native-main/pseudocode/0047f3cc.c'
  },
  (
    dc:unknown,info:unknown,bits:{value:unknown},
    host:NativeGdiDrawingHost
  ):void=>host.createDibSection(dc,info,bits)
);

/** Original 0x47F3E6 BITMAP dword accessor after GetObjectA(handle,0x18). */
export const nativeGetBitmapObjectDword=defineNativeFunction(
  {
    address:'0x0047F3E6',name:'FUN_0047f3e6',
    evidence:'docs/native-main/pseudocode/0047f3e6.c'
  },
  (handle:unknown,host:NativeGdiDrawingHost):number=>
    host.getObjectDword(handle,0x18,20)
);

/** Original 0x47F41B opaque SRCCOPY BitBlt wrapper. */
export const nativeBitBlt=defineNativeFunction(
  {
    address:'0x0047F41B',name:'FUN_0047f41b',
    evidence:'docs/native-main/pseudocode/0047f41b.c'
  },
  (
    destination:unknown,x:number,y:number,width:number,height:number,
    source:unknown,sourceX:number,sourceY:number,
    host:NativeGdiDrawingHost
  ):void=>host.bitBlt(
    destination,x,y,width,height,source,sourceX,sourceY,0xcc0020
  )
);

/** Original 0x47FEB5 callback repetition for the positive count only. */
export const nativeRepeatCallback=defineNativeFunction(
  {
    address:'0x0047FEB5',name:'FUN_0047feb5',
    evidence:'docs/native-main/pseudocode/0047feb5.c'
  },
  (
    callback:(value:number)=>void,count:number,value:number
  ):number=>{
    for(let remaining=count|0;remaining>0;remaining--)callback(value&255);
    return count|0;
  }
);

/** Original 0x47F33E compatible drawing context and stretch mode 3. */
export const nativeCreateCompatibleDrawingContext=defineNativeFunction(
  {
    address:'0x0047F33E',name:'FUN_0047f33e',
    evidence:'docs/native-main/pseudocode/0047f33e.c'
  },
  (host:NativeGdiDrawingHost):unknown=>{
    const screen=host.acquireScreenDC();
    const dc=host.createCompatibleDC(screen);
    if(dc!==0&&dc!==undefined)host.setStretchBltMode(dc,3);
    host.releaseScreenDC(screen);
    return dc;
  }
);

export interface NativeBitmapStorage {
  kind:number;
  handle:unknown;
}

export interface NativeBitmapStorageHost {
  unlock(handle:unknown):void;
  free(handle:unknown):void;
  releaseKindTwo():void;
}

/**
 * Original 0x47F9B6 bitmap-storage release. Kind 1 unlocks before freeing;
 * kind 2 delegates to 0x47F96B. The storage kind is cleared last.
 */
export const nativeReleaseBitmapStorage=defineNativeFunction(
  {
    address:'0x0047F9B6',name:'FUN_0047f9b6',
    evidence:'docs/native-main/pseudocode/0047f9b6.c'
  },
  (state:NativeBitmapStorage,host:NativeBitmapStorageHost):void=>{
    if(state.kind===1){
      host.unlock(state.handle);
      host.free(state.handle);
    }else if(state.kind===2){
      host.releaseKindTwo();
    }
    state.kind=0;
  }
);
