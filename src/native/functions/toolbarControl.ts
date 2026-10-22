import {defineNativeFunction} from '../registry';

export interface NativeToolbarStateHost {
  send(message:number,wParam:number,state:Int32Array):number;
}

/** Original 0x463F9C toolbar state query wrapper. */
export const nativeQueryToolbarState=defineNativeFunction(
  {
    address:'0x00463F9C',name:'FUN_00463f9c',
    evidence:'docs/native-main/pseudocode/00463f9c.c'
  },
  (host:NativeToolbarStateHost,value:number):number=>{
    const state=Int32Array.from([4,value|0,0,0]);
    host.send(0x1005,0,state);
    return state[3]!;
  }
);

/** Original 0x463D83 toolbar bitmap-change wrapper. */
export const nativeChangeToolbarBitmap=defineNativeFunction(
  {
    address:'0x00463D83',name:'FUN_00463d83',
    evidence:'docs/native-main/pseudocode/00463d83.c'
  },
  (host:NativeToolbarStateHost,command:number,bitmap:number):boolean=>{
    const state=Int32Array.from([
      0x0f,command&0xff,0,0,0xffffffff,0x20,0xffffffff,bitmap|0
    ]);
    return host.send(0x1007,0,state)!==-1;
  }
);

export interface NativeToolbarArrayState {
  count:number;
  values?:Uint32Array;
}

export interface NativeToolbarArrayHost {
  release(values:Uint32Array|undefined):void;
}

/** Original 0x463CFB toolbar command-array replacement. */
export const nativeSetToolbarCommandArray=defineNativeFunction(
  {
    address:'0x00463CFB',name:'FUN_00463cfb',
    evidence:'docs/native-main/pseudocode/00463cfb.c'
  },
  (
    state:NativeToolbarArrayState,count:number,
    values:ArrayLike<number>,host:NativeToolbarArrayHost
  ):void=>{
    const length=count&0xff;
    if(state.values)host.release(state.values);
    state.count=length;
    state.values=new Uint32Array(length);
    for(let index=0;index<length;index++){
      state.values[index]=(values[index]??0)>>>0;
    }
  }
);

export interface NativeCaptureCounterState {
  counter:number;
}

export interface NativeCaptureHost {
  capturedWindow():unknown;
  toolbarWindow():unknown;
  releaseCapture():void;
}

/** Original 0x463E67 capture-release counter. */
export const nativeIncrementCaptureCounter=defineNativeFunction(
  {
    address:'0x00463E67',name:'FUN_00463e67',
    evidence:'docs/native-main/pseudocode/00463e67.c'
  },
  (state:NativeCaptureCounterState,host:NativeCaptureHost):void=>{
    state.counter=(state.counter+1)|0;
    if(host.capturedWindow()===host.toolbarWindow())host.releaseCapture();
  }
);

/** Original 0x463E95 command reference-count release. */
export const nativeReleaseCommandReference=defineNativeFunction(
  {
    address:'0x00463E95',name:'FUN_00463e95',
    evidence:'docs/native-main/pseudocode/00463e95.c'
  },
  (state:{references:number},onZero:()=>void):void=>{
    state.references=(state.references-1)|0;
    if(state.references<1){
      state.references=0;
      onZero();
    }
  }
);

export interface NativeWindowUpdateState {
  lockCount:number;
}

export interface NativeWindowUpdateHost {
  lock(window:unknown):void;
  unlock():void;
}

/** Original 0x463F36 nested window-update lock entry. */
export const nativeBeginWindowUpdate=defineNativeFunction(
  {
    address:'0x00463F36',name:'FUN_00463f36',
    evidence:'docs/native-main/pseudocode/00463f36.c'
  },
  (
    state:NativeWindowUpdateState,window:unknown,
    host:NativeWindowUpdateHost
  ):void=>{
    const previous=state.lockCount;
    state.lockCount=(state.lockCount+1)|0;
    if(previous===0)host.lock(window);
  }
);

/** Original 0x463F67 nested window-update lock exit. */
export const nativeEndWindowUpdate=defineNativeFunction(
  {
    address:'0x00463F67',name:'FUN_00463f67',
    evidence:'docs/native-main/pseudocode/00463f67.c'
  },
  (
    state:NativeWindowUpdateState,host:NativeWindowUpdateHost
  ):void=>{
    state.lockCount=(state.lockCount-1)|0;
    if(state.lockCount<1){
      state.lockCount=0;
      host.unlock();
    }
  }
);
