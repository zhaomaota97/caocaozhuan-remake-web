import {defineNativeFunction} from '../registry';

export interface NativeMciDeviceState {
  deviceId:number;
}

export interface NativeMciLifecycleHost {
  openAvivideo():boolean;
  sendCommand(deviceId:number,message:number,flags:number):number;
}

/** Original 0x41F690 open-device predicate for DAT_00497AE0. */
export const nativeMciDeviceOpen=defineNativeFunction(
  {
    address:'0x0041F690',
    name:'FUN_0041f690',
    evidence:'docs/native-main/pseudocode/0041f690.c'
  },
  (state:NativeMciDeviceState):boolean=>state.deviceId!==0xffffffff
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
