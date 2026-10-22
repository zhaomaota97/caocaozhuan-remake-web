import {defineNativeFunction} from '../registry';
import {
  nativeConstantZero480612,nativeConstantZero47f96c
} from './miscNativeFunctions';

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

export interface NativeGdiPaletteHost extends NativeGdiDrawingHost {
  createPalette(entries:Uint8Array):unknown;
  selectPalette(dc:unknown,palette:unknown):unknown;
  realizePalette(dc:unknown):void;
  restorePalette(dc:unknown,palette:unknown):unknown;
  deleteObject(object:unknown):void;
}

export interface NativeDibFormatHost {
  acquireScreenDC():unknown;
  probeDeviceCaps(index:number):void;
  releaseScreenDC(dc:unknown):void;
}

export interface NativeDisplayDepthHost {
  createDisplayDC():unknown;
  deviceCaps(dc:unknown,index:number):number;
  deleteDC(dc:unknown):void;
}

/** Original 0x4096A0 display bit-depth query with temporary DC. */
export const nativeGetDisplayBitDepth4096a0=defineNativeFunction(
  {
    address:'0x004096A0',name:'FUN_004096a0',
    evidence:'docs/native-main/pseudocode/004096a0.c'
  },
  (dc:unknown|undefined,host:NativeDisplayDepthHost):number=>{
    const temporary=dc===0||dc===undefined;
    const context=temporary?host.createDisplayDC():dc;
    const depth=host.deviceCaps(context,0x0c);
    if(temporary)host.deleteDC(context);
    return depth;
  }
);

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

export interface NativeCommandImageState {
  bytes:Uint8Array;
}

/**
 * Original 0x45C01B CCommandManager::ClearAllCmdImages. Four bitmap storage
 * records at +0x38/+0x4C/+0x60/+0x74 are released in ascending order.
 */
export const nativeClearAllCommandImages=defineNativeFunction(
  {
    address:'0x0045C01B',
    name:'ClearAllCmdImages',
    evidence:'docs/native-main/pseudocode/0045c01b.c'
  },
  (
    state:NativeCommandImageState,host:NativeBitmapStorageHost
  ):void=>{
    if(state.bytes.length<0x84){
      throw new RangeError('Native command-image state is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    for(const base of [0x38,0x4c,0x60,0x74]){
      const storage:NativeBitmapStorage={
        kind:state.bytes[base+0x10]!,
        handle:view.getUint32(base+8,true)
      };
      nativeReleaseBitmapStorage(storage,host);
      state.bytes[base+0x10]=storage.kind;
    }
  }
);

/** Original 0x42B5CD three-bitmap global release order. */
export const nativeClearCommandBitmapSet=defineNativeFunction(
  {
    address:'0x0042B5CD',
    name:'FUN_0042b5cd',
    evidence:'docs/native-main/pseudocode/0042b5cd.c'
  },
  (
    states:readonly [NativeBitmapStorage,NativeBitmapStorage,
      NativeBitmapStorage],
    host:NativeBitmapStorageHost
  ):void=>{
    for(const state of states)nativeReleaseBitmapStorage(state,host);
  }
);

export interface NativeGlobalBitmapStorageHost
  extends NativeBitmapStorageHost {
  bitmapStorage(address:number):NativeBitmapStorage;
}

/** Original 0x42B57D ten global bitmap-storage releases. */
export const nativeClearGlobalBitmapStores42b57d=defineNativeFunction(
  {
    address:'0x0042B57D',name:'FUN_0042b57d',
    evidence:'docs/native-main/pseudocode/0042b57d.c'
  },
  (host:NativeGlobalBitmapStorageHost):void=>{
    for(const address of [
      0x004af478,0x004a1110,0x004aab68,0x004af4a8,
      0x004ae4c8,0x004af490,0x004aeb50
    ]){
      nativeReleaseBitmapStorage(host.bitmapStorage(address),host);
    }
    nativeClearCommandBitmapSet([
      host.bitmapStorage(0x004ae4a8),
      host.bitmapStorage(0x004aab80),
      host.bitmapStorage(0x004aeb38)
    ],host);
  }
);

export interface NativeImageByteState {
  bytes:Uint8Array;
}

/** Original 0x42E42B palette-index image recolor loop. */
export const nativeRecolorImageBytes42e42b=defineNativeFunction(
  {
    address:'0x0042E42B',name:'FUN_0042e42b',
    evidence:'docs/native-main/pseudocode/0042e42b.c'
  },
  (
    image:Uint8Array,width:number,height:number,flag:number
  ):void=>{
    const matching=(flag!==0?0x12:0x1f)&0xff;
    const replacement=(flag!==0?0x28:0x3a)&0xff;
    for(let row=0;row<height;row++){
      for(let column=0;column<width;column++){
        const offset=row*width+column;
        image[offset]=image[offset]===matching?0x12:replacement;
      }
    }
  }
);

/** Original 0x4297A8 three-global dword clear. */
export const nativeClearPresentationGlobals4297a8=defineNativeFunction(
  {
    address:'0x004297A8',name:'FUN_004297a8',
    evidence:'docs/native-main/pseudocode/004297a8.c'
  },
  (state:{first:number;second:number;third:number}):void=>{
    state.first=0;
    state.second=0;
    state.third=0;
  }
);

/**
 * Original 0x47F56C black 256-entry palette installation. PALETTEENTRY
 * channels are zero and flags are 4 (PC_NOCOLLAPSE).
 */
export const nativeInstallBlackPalette=defineNativeFunction(
  {
    address:'0x0047F56C',name:'FUN_0047f56c',
    evidence:'docs/native-main/pseudocode/0047f56c.c'
  },
  (host:NativeGdiPaletteHost):void=>{
    const entries=new Uint8Array(0x400);
    for(let index=0;index<0x100;index++)entries[index*4+3]=4;
    const dc=host.acquireScreenDC();
    const created=host.createPalette(entries);
    const previous=host.selectPalette(dc,created);
    host.realizePalette(dc);
    const selected=host.restorePalette(dc,previous);
    host.deleteObject(selected);
    host.releaseScreenDC(dc);
  }
);

/** Original 0x47F36E DIB format initialization after GETBITSPIXEL access. */
export const nativeInitializeDibFormat=defineNativeFunction(
  {
    address:'0x0047F36E',name:'FUN_0047f36e',
    evidence:'docs/native-main/pseudocode/0047f36e.c'
  },
  (
    record:{bytes:Uint8Array},host:NativeDibFormatHost
  ):void=>{
    if(record.bytes.length<0x2c){
      throw new RangeError('Native DIB format record is truncated');
    }
    const dc=host.acquireScreenDC();
    host.probeDeviceCaps(0x0c);
    host.releaseScreenDC(dc);
    const data=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    for(const offset of [0x10,0x14,0x18,0x1c,0x20,0x24]){
      data.setUint32(offset,0,true);
    }
    record.bytes[0x28]=0;
    record.bytes[0x2a]=0;
    record.bytes[0x29]=0;
    record.bytes[0x2b]=0;
    data.setUint32(0,0x28,true);
    data.setUint32(4,1,true);
    data.setUint32(8,1,true);
    data.setUint16(0x0c,1,true);
    data.setUint16(0x0e,8,true);
  }
);

export interface NativeDibStorageState {
  size:number;
  handle:unknown;
  pointer:unknown;
  kind:number;
}

export interface NativeDibAllocationHost {
  allocateAndLock(size:number):{handle:unknown;pointer:unknown}|undefined;
}

/**
 * Original 0x47F975 one-shot DIB backing allocation. The requested size is
 * stored before allocation; kind becomes one only after GlobalAlloc and
 * GlobalLock both succeed.
 */
export const nativeAllocateDibStorage=defineNativeFunction(
  {
    address:'0x0047F975',name:'FUN_0047f975',
    evidence:'docs/native-main/pseudocode/0047f975.c'
  },
  (
    state:NativeDibStorageState,size:number,flags:number,
    host:NativeDibAllocationHost
  ):boolean=>{
    if(state.kind!==0)return false;
    state.size=size>>>0;
    if((flags&7)===0)return false;
    const allocation=host.allocateAndLock(size>>>0);
    if(!allocation)return false;
    state.handle=allocation.handle;
    state.pointer=allocation.pointer;
    state.kind=1;
    return true;
  }
);

/**
 * Original 0x47F9E2 0x4000-block size normalization and allocator warm-up.
 * Both called helper entries are the verified constant-zero functions.
 */
export const nativeNormalizeDibAllocationSize=defineNativeFunction(
  {
    address:'0x0047F9E2',name:'FUN_0047f9e2',
    evidence:'docs/native-main/pseudocode/0047f9e2.c'
  },
  (size:number,slot:number,count:number):number=>{
    let normalized=size>>>0;
    if(normalized>0x3fff)normalized%=0x4000;
    let current=slot|0;
    let remaining=count|0;
    while(remaining!==0&&current<4){
      nativeConstantZero47f96c();
      remaining--;
      current++;
    }
    return (nativeConstantZero480612()+normalized)|0;
  }
);

export interface NativeProcessExitState {
  shutdownFlag:number;
  exiting:number;
  exitCode:number;
  mainWindow:unknown;
}

/**
 * Original 0x47F304 first-exit gate. It clears state dword +0x14, marks the
 * process exiting, stores the code, destroys the main window and exits.
 */
export const nativeRequestProcessExit=defineNativeFunction(
  {
    address:'0x0047F304',name:'FUN_0047f304',
    evidence:'docs/native-main/pseudocode/0047f304.c'
  },
  (
    state:NativeProcessExitState,code:number,
    host:{destroyWindow(window:unknown):void;exitProcess(code:number):void}
  ):void=>{
    if(state.exiting!==0)return;
    state.shutdownFlag=0;
    state.exitCode=code>>>0;
    state.exiting=1;
    host.destroyWindow(state.mainWindow);
    host.exitProcess(code>>>0);
  }
);
