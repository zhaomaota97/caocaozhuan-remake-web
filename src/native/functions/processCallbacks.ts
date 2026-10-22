import {defineNativeFunction} from '../registry';
import {
  nativeThunk45e66a,nativeThunk45f85f,nativeThunk45f89e,
  type NativeThunkHost
} from './thunks';

export interface NativeCallbackHost {
  appendCallback(callback:number):boolean;
}

/**
 * Original 0x481080 dynamic callback append. Capacity growth and allocation
 * are host sinks; failure is reported without appending the callback.
 */
export const nativeAppendProcessCallback=defineNativeFunction(
  {
    address:'0x00481080',
    name:'FUN_00481080',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00481080.c'
  },
  (callback:number,host:NativeCallbackHost):boolean=>
    host.appendCallback(callback)
);

/** Original 0x481100 callback registration with zero/-1 result semantics. */
export const nativeRegisterProcessCallback=defineNativeFunction(
  {
    address:'0x00481100',
    name:'FUN_00481100',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00481100.c'
  },
  (callback:number,host:NativeCallbackHost):number=>
    nativeAppendProcessCallback(callback,host)?0:-1
);

/** Original 0x45E679 action-controller callback registration. */
export const nativeRegisterActionControllerCallback=defineNativeFunction(
  {
    address:'0x0045E679',
    name:'FUN_0045e679',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e679.c'
  },
  (host:NativeCallbackHost):number=>
    nativeRegisterProcessCallback(0x0045e68b,host)
);

/** Original 0x45E65B action-controller destructor and callback registration. */
export const nativeShutdownActionController=defineNativeFunction(
  {
    address:'0x0045E65B',
    name:'FUN_0045e65b',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e65b.c'
  },
  (host:NativeThunkHost&NativeCallbackHost):number=>{
    nativeThunk45e66a(host);
    return nativeRegisterActionControllerCallback(host);
  }
);

/** Original 0x45F86E event-controller callback registration. */
export const nativeRegisterEventControllerCallback=defineNativeFunction(
  {
    address:'0x0045F86E',
    name:'FUN_0045f86e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f86e.c'
  },
  (host:NativeCallbackHost):number=>
    nativeRegisterProcessCallback(0x0045f880,host)
);

/** Original 0x45F850 event-controller destructor and callback registration. */
export const nativeShutdownEventController=defineNativeFunction(
  {
    address:'0x0045F850',
    name:'FUN_0045f850',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f850.c'
  },
  (host:NativeThunkHost&NativeCallbackHost):number=>{
    nativeThunk45f85f(host);
    return nativeRegisterEventControllerCallback(host);
  }
);

/** Original 0x45F8AD alternate event-controller callback registration. */
export const nativeRegisterEventControllerCallbackAlternate=defineNativeFunction(
  {
    address:'0x0045F8AD',
    name:'FUN_0045f8ad',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f8ad.c'
  },
  (host:NativeCallbackHost):number=>
    nativeRegisterProcessCallback(0x0045f8bf,host)
);

/** Original 0x45F88F alternate event-controller shutdown. */
export const nativeShutdownEventControllerAlternate=defineNativeFunction(
  {
    address:'0x0045F88F',
    name:'FUN_0045f88f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f88f.c'
  },
  (host:NativeThunkHost&NativeCallbackHost):number=>{
    nativeThunk45f89e(host);
    return nativeRegisterEventControllerCallbackAlternate(host);
  }
);
