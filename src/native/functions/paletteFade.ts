import {defineNativeFunction} from '../registry';
import {
  nativeScheduleWait,nativeWaitForTimer,type NativeTimer
} from './clock';
import {
  nativeUploadDisplayPalette,type NativePaletteUploadHost,
  type NativePaletteUploadState
} from './palette';
import {nativeFillMemory} from './recordLeaves';
import {
  nativePumpWindowMessages,type NativeMessagePumpHost
} from './windowMessages';
import {
  nativeSetSurfaceDrawMode,type NativeSurfaceDrawState
} from './windowDrawingState';

/** Original 0x40709A signed palette selector with optional doubling. */
export const nativePaletteSelector40709a=defineNativeFunction(
  {
    address:'0x0040709A',name:'FUN_0040709a',
    evidence:'docs/native-main/pseudocode/0040709a.c'
  },
  (record:{bytes:Uint8Array},selector:number,double:number):number=>{
    const offsets=[0x21,0x22,0x23,0x24,0x25];
    const offset=offsets[selector];
    if(offset===undefined)return 0;
    const raw=record.bytes[offset]??0;
    let value=raw<0x80?raw:raw-0x100;
    if(double!==0)value=(value<<1)<<24>>24;
    return value;
  }
);

function selectorImplementation(
  selector:number,record:{bytes:Uint8Array},double:number
):number{
  return nativePaletteSelector40709a(record,selector,double);
}

export const nativePaletteSelector41de30=defineNativeFunction(
  {
    address:'0x0041DE30',name:'FUN_0041de30',
    evidence:'docs/native-main/pseudocode/0041de30.c'
  },
  (record:{bytes:Uint8Array},double:number):number=>
    selectorImplementation(0,record,double)
);
export const nativePaletteSelector41de70=defineNativeFunction(
  {
    address:'0x0041DE70',name:'FUN_0041de70',
    evidence:'docs/native-main/pseudocode/0041de70.c'
  },
  (record:{bytes:Uint8Array},double:number):number=>
    selectorImplementation(1,record,double)
);
export const nativePaletteSelector41deb0=defineNativeFunction(
  {
    address:'0x0041DEB0',name:'FUN_0041deb0',
    evidence:'docs/native-main/pseudocode/0041deb0.c'
  },
  (record:{bytes:Uint8Array},double:number):number=>
    selectorImplementation(2,record,double)
);
export const nativePaletteSelector41def0=defineNativeFunction(
  {
    address:'0x0041DEF0',name:'FUN_0041def0',
    evidence:'docs/native-main/pseudocode/0041def0.c'
  },
  (record:{bytes:Uint8Array},double:number):number=>
    selectorImplementation(4,record,double)
);
export const nativePaletteSelector41df30=defineNativeFunction(
  {
    address:'0x0041DF30',name:'FUN_0041df30',
    evidence:'docs/native-main/pseudocode/0041df30.c'
  },
  (record:{bytes:Uint8Array},double:number):number=>
    selectorImplementation(3,record,double)
);

export interface NativePaletteFadeState {
  palette:Uint8Array;
  upload:NativePaletteUploadState;
  draw:NativeSurfaceDrawState;
  timer:NativeTimer;
}

export interface NativePaletteFadeHost
  extends NativePaletteUploadHost,NativeMessagePumpHost {
  displayDepth():number;
  nowMs():number;
  prepareWindow():void;
  finishWindow():void;
}

/** Shared exact 0x41E405 palette level used by native and asynchronous hosts. */
export function nativeShadePalette41e405(
  destination:Uint8Array,source:Uint8Array,level:number
):void{
  const factor=level*10;
  for(let index=10;index<0xf6;index++){
    const offset=index*3;
    destination[offset]=Math.trunc(
      (source[offset]??0)*factor/100
    )&0xff;
    destination[offset+1]=Math.trunc(
      (source[offset+1]??0)*factor/100
    )&0xff;
    destination[offset+2]=Math.trunc(
      (source[offset+2]??0)*factor/100
    )&0xff;
  }
}

function uploadPaletteSlice(
  state:NativePaletteFadeState,
  source:Uint8Array,host:NativePaletteFadeHost
):void{
  nativeUploadDisplayPalette(
    state.upload,10,0xec,source.subarray(30),host
  );
}

function waitNativeTicks(
  state:NativePaletteFadeState,ticks:number,
  host:NativePaletteFadeHost
):void{
  nativeScheduleWait(state.timer,ticks,host.nowMs());
  nativeWaitForTimer(state.timer,host.nowMs,host.pumpOne);
}

/** Original 0x41E231 palette fade to black or staged fade-out. */
export const nativeFadeOutPalette41e231=defineNativeFunction(
  {
    address:'0x0041E231',name:'FUN_0041e231',
    evidence:'docs/native-main/pseudocode/0041e231.c'
  },
  (
    state:NativePaletteFadeState,staged:number,
    host:NativePaletteFadeHost
  ):void=>{
    const local=new Uint8Array(0x300);
    nativeFillMemory(local,0x300,0);
    if(staged===0){
      uploadPaletteSlice(state,local,host);
      return;
    }
    const depth=host.displayDepth();
    for(let level=10;level>=0;level--){
      nativePumpWindowMessages(host);
      nativeShadePalette41e405(local,state.palette,level);
      uploadPaletteSlice(state,local,host);
      if(depth===8)waitNativeTicks(state,1,host);
    }
  }
);

/** Original 0x41E222 immediate palette clear wrapper. */
export const nativeClearPalette41e222=defineNativeFunction(
  {
    address:'0x0041E222',name:'FUN_0041e222',
    evidence:'docs/native-main/pseudocode/0041e222.c'
  },
  (state:NativePaletteFadeState,host:NativePaletteFadeHost):void=>{
    nativeFadeOutPalette41e231(state,0,host);
  }
);

/** Original 0x41E405 staged palette fade-in followed by full restore. */
export const nativeFadeInPalette41e405=defineNativeFunction(
  {
    address:'0x0041E405',name:'FUN_0041e405',
    evidence:'docs/native-main/pseudocode/0041e405.c'
  },
  (state:NativePaletteFadeState,host:NativePaletteFadeHost):void=>{
    const depth=host.displayDepth();
    const eighth=Number(depth===8);
    nativeSetSurfaceDrawMode(state.draw,7);
    const local=new Uint8Array(0x300);
    for(let level=0;level<10;level++){
      nativePumpWindowMessages(host);
      nativeShadePalette41e405(local,state.palette,level);
      uploadPaletteSlice(state,local,host);
      if(eighth!==0)waitNativeTicks(state,1,host);
    }
    uploadPaletteSlice(state,state.palette,host);
    waitNativeTicks(state,3,host);
    host.finishWindow();
  }
);

/** Original 0x41E5C2 window preparation followed by staged fade-out. */
export const nativePrepareAndFade41e5c2=defineNativeFunction(
  {
    address:'0x0041E5C2',name:'FUN_0041e5c2',
    evidence:'docs/native-main/pseudocode/0041e5c2.c'
  },
  (state:NativePaletteFadeState,host:NativePaletteFadeHost):void=>{
    host.prepareWindow();
    nativeFadeOutPalette41e231(state,1,host);
  }
);
