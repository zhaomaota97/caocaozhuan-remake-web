import {defineNativeFunction} from '../registry';
import type {NativeLeafRecord} from './recordLeaves';

export interface NativeMciDeviceState {
  deviceId:number;
}

export interface NativeMciLifecycleHost {
  openAvivideo():boolean;
  sendCommand(
    deviceId:number,message:number,flags:number,parameter?:number
  ):number;
}

/** Original 0x41F8E0 fixed video/window rectangle state initialization. */
export const nativeInitializeVideoState=defineNativeFunction(
  {
    address:'0x0041F8E0',
    name:'FUN_0041f8e0',
    evidence:'docs/native-main/pseudocode/0041f8e0.c'
  },
  (record:NativeLeafRecord):NativeLeafRecord=>{
    if(record.bytes.length<0x40)throw new RangeError('Native video state is truncated');
    const view=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    for(const offset of [8,0x0c,0x20,0x24,0x28,0x2c,0x30,0x34,0x38,0x3c]){
      view.setUint32(offset,0,true);
    }
    view.setUint32(0x18,0x140,true);
    view.setUint32(0x1c,0xf0,true);
    view.setUint32(0x10,0x140,true);
    view.setUint32(0x14,0xf0,true);
    return record;
  }
);

/** Original 0x41F690 open-device predicate for DAT_00497AE0. */
export const nativeMciDeviceOpen=defineNativeFunction(
  {
    address:'0x0041F690',
    name:'FUN_0041f690',
    evidence:'docs/native-main/pseudocode/0041f690.c'
  },
  (state:NativeMciDeviceState):boolean=>state.deviceId!==0xffffffff
);

export interface NativeMciPlaybackHost extends NativeMciLifecycleHost {
  ensureDevice():boolean;
  parentWindow():number;
}

/** Original 0x41F7A1 fixed MCI play command and device fallback. */
export const nativePlayMciWindow=defineNativeFunction(
  {
    address:'0x0041F7A1',
    name:'FUN_0041f7a1',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041f7a1.c'
  },
  (
    state:NativeMciDeviceState,window:number,host:NativeMciPlaybackHost
  ):boolean=>{
    host.sendCommand(state.deviceId,0x0806,1,window&0xffff);
    if(nativeMciDeviceOpen(state))return true;
    return host.ensureDevice();
  }
);

/** Original 0x41F8C9 parent-window MCI play entry. */
export const nativePlayMciParentWindow=defineNativeFunction(
  {
    address:'0x0041F8C9',
    name:'FUN_0041f8c9',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041f8c9.c'
  },
  (state:NativeMciDeviceState,host:NativeMciPlaybackHost):void=>{
    nativePlayMciWindow(state,host.parentWindow(),host);
  }
);

/** Original 0x41F76B MCI close command for DAT_00497AE0. */
export const nativeCloseMciDevice=defineNativeFunction(
  {
    address:'0x0041F76B',
    name:'FUN_0041f76b',
    evidence:'docs/native-main/pseudocode/0041f76b.c'
  },
  (state:NativeMciDeviceState,host:NativeMciLifecycleHost):void=>{
    if(nativeMciDeviceOpen(state)){
      host.sendCommand(state.deviceId,0x0809,0);
    }
  }
);

/** Original 0x41F8BA MCI close wrapper. */
export const nativeCloseMciDeviceWrapper=defineNativeFunction(
  {
    address:'0x0041F8BA',
    name:'FUN_0041f8ba',
    evidence:'docs/native-main/pseudocode/0041f8ba.c'
  },
  (state:NativeMciDeviceState,host:NativeMciLifecycleHost):void=>{
    nativeCloseMciDevice(state,host);
  }
);

export interface NativeGlobalLifecycleHost {
  clearString(address:number):void;
  frame(address:number):NativeLeafRecord;
  invoke(address:string):number;
}

/** Original 0x41EF4F fixed string object 0x497A78 destruction. */
export const nativeDestroyMediaString41ef4f=defineNativeFunction(
  {
    address:'0x0041EF4F',
    name:'FUN_0041ef4f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041ef4f.c'
  },
  (host:NativeGlobalLifecycleHost):void=>host.clearString(0x00497a78)
);

/** Original 0x41EF8E fixed video state 0x497AA0 initialization. */
export const nativeInitializeMediaState41ef8e=defineNativeFunction(
  {
    address:'0x0041EF8E',
    name:'FUN_0041ef8e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041ef8e.c'
  },
  (host:NativeGlobalLifecycleHost):void=>{
    nativeInitializeVideoState(host.frame(0x00497aa0));
  }
);

/** Original 0x41EF40 string and player close sequence. */
export const nativeDestroyMediaState41ef40=defineNativeFunction(
  {
    address:'0x0041EF40',
    name:'FUN_0041ef40',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041ef40.c'
  },
  (host:NativeGlobalLifecycleHost):void=>{
    nativeDestroyMediaString41ef4f(host);
    host.invoke('41ef5e');
  }
);

/** Original 0x41EF7F state initialization and cursor teardown sequence. */
export const nativeDestroyMediaState41ef7f=defineNativeFunction(
  {
    address:'0x0041EF7F',
    name:'FUN_0041ef7f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041ef7f.c'
  },
  (host:NativeGlobalLifecycleHost):void=>{
    nativeInitializeMediaState41ef8e(host);
    host.invoke('41ef9d');
  }
);

/** Original 0x41F072 fixed avivideo MCI open query. */
export const nativeOpenAvivideoDevice=defineNativeFunction(
  {
    address:'0x0041F072',
    name:'FUN_0041f072',
    evidence:'docs/native-main/pseudocode/0041f072.c'
  },
  (host:NativeMciLifecycleHost):boolean=>host.openAvivideo()
);

/** Original 0x41F05F avivideo open wrapper. */
export const nativeOpenAvivideoDeviceWrapper=defineNativeFunction(
  {
    address:'0x0041F05F',
    name:'FUN_0041f05f',
    evidence:'docs/native-main/pseudocode/0041f05f.c'
  },
  (host:NativeMciLifecycleHost):void=>{
    nativeOpenAvivideoDevice(host);
  }
);

/** Original 0x41F7FE avivideo open wrapper. */
export const nativeOpenAvivideoDeviceWrapper41f7fe=defineNativeFunction(
  {
    address:'0x0041F7FE',
    name:'FUN_0041f7fe',
    evidence:'docs/native-main/pseudocode/0041f7fe.c'
  },
  (host:NativeMciLifecycleHost):void=>{
    nativeOpenAvivideoDevice(host);
  }
);

/** Original 0x41EF70 avivideo nested open wrapper. */
export const nativeOpenAvivideoDeviceWrapper41ef70=defineNativeFunction(
  {
    address:'0x0041EF70',
    name:'FUN_0041ef70',
    evidence:'docs/native-main/pseudocode/0041ef70.c'
  },
  (host:NativeMciLifecycleHost):void=>{
    nativeOpenAvivideoDeviceWrapper(host);
  }
);

export interface NativeCursorLifecycleHost {
  destroyCursor(index:number):void;
}

/** Original 0x425FA8 fixed 24-cursor destruction loop. */
export const nativeDestroyCursorArray=defineNativeFunction(
  {
    address:'0x00425FA8',
    name:'FUN_00425fa8',
    evidence:'docs/native-main/pseudocode/00425fa8.c'
  },
  (host:NativeCursorLifecycleHost):void=>{
    for(let index=0;index<0x18;index++)host.destroyCursor(index);
  }
);

/** Original 0x425BAF cursor-array destruction wrapper. */
export const nativeDestroyCursorArrayWrapper=defineNativeFunction(
  {
    address:'0x00425BAF',
    name:'FUN_00425baf',
    evidence:'docs/native-main/pseudocode/00425baf.c'
  },
  (host:NativeCursorLifecycleHost):void=>{
    nativeDestroyCursorArray(host);
  }
);

/** Original 0x425BA0 cursor-array wrapper. */
export const nativeDestroyCursorArrayWrapper425ba0=defineNativeFunction(
  {
    address:'0x00425BA0',
    name:'FUN_00425ba0',
    evidence:'docs/native-main/pseudocode/00425ba0.c'
  },
  (host:NativeCursorLifecycleHost):void=>{
    nativeDestroyCursorArrayWrapper(host);
  }
);

/** Original 0x41EFAF cursor-array wrapper. */
export const nativeDestroyCursorArrayWrapper41efaf=defineNativeFunction(
  {
    address:'0x0041EFAF',
    name:'FUN_0041efaf',
    evidence:'docs/native-main/pseudocode/0041efaf.c'
  },
  (host:NativeCursorLifecycleHost):void=>{
    nativeDestroyCursorArrayWrapper(host);
  }
);
