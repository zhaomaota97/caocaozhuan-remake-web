import {
  nativeThunk45e66a,nativeThunk45f85f,nativeThunk45f89e,
  type NativeThunkHost
} from './thunks';
import {
  nativeRegisterProcessCallback,
  type NativeCallbackHost
} from './processCallbackRegistry';
import {defineNativeFunction} from '../registry';

export {
  nativeAppendProcessCallback,nativeRegisterProcessCallback,
  type NativeCallbackHost
} from './processCallbackRegistry';

/** Original 0x45E679 action-controller callback registration. */
export const nativeRegisterActionControllerCallback=defineNativeFunction(
  {
    address:'0x0045E679',
    name:'FUN_0045e679',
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
    evidence:'docs/native-main/pseudocode/0045f88f.c'
  },
  (host:NativeThunkHost&NativeCallbackHost):number=>{
    nativeThunk45f89e(host);
    return nativeRegisterEventControllerCallbackAlternate(host);
  }
);
