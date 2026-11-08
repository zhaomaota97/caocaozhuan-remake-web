import {defineNativeFunction} from '../registry';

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
    evidence:
      'docs/native-main/pseudocode/00481080.c; callback append value and ' +
      'success/failure result'
  },
  (callback:number,host:NativeCallbackHost):boolean=>
    host.appendCallback(callback)
);

/** Original 0x481100 callback registration with zero/-1 result semantics. */
export const nativeRegisterProcessCallback=defineNativeFunction(
  {
    address:'0x00481100',
    name:'FUN_00481100',
    evidence:
      'docs/native-main/pseudocode/00481100.c; native zero/-1 result mapping'
  },
  (callback:number,host:NativeCallbackHost):number=>
    nativeAppendProcessCallback(callback,host)?0:-1
);
