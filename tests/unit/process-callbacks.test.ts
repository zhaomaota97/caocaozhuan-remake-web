import {expect,it} from 'vitest';
import {
  nativeAppendProcessCallback,nativeRegisterActionControllerCallback,
  nativeRegisterEventControllerCallback,
  nativeRegisterEventControllerCallbackAlternate,
  nativeRegisterProcessCallback,nativeShutdownActionController,
  nativeShutdownEventController,nativeShutdownEventControllerAlternate
} from '../../src/native/functions/processCallbacks';

it('registers process callbacks with native zero/-1 results',()=>{
  const callbacks:number[]=[];
  const host={appendCallback:(callback:number)=>{
    callbacks.push(callback);return true;
  }};
  expect(nativeAppendProcessCallback(1,host)).toBe(true);
  expect(nativeRegisterProcessCallback(2,host)).toBe(0);
  expect(nativeRegisterActionControllerCallback(host)).toBe(0);
  expect(nativeRegisterEventControllerCallback(host)).toBe(0);
  expect(nativeRegisterEventControllerCallbackAlternate(host)).toBe(0);
  expect(callbacks).toEqual([
    1,2,0x45e68b,0x45f880,0x45f8bf
  ]);
  expect(nativeRegisterProcessCallback(3,{
    appendCallback:()=>false
  })).toBe(-1);
});

it('preserves three action/event shutdown call orders',()=>{
  const calls:string[]=[];
  const host={
    call:(address:string,index:number)=>{
      calls.push(`call:${address}:${index.toString(16)}`);return 0;
    },
    appendCallback:(callback:number)=>{
      calls.push(`callback:${callback.toString(16)}`);return true;
    }
  };
  nativeShutdownActionController(host);
  nativeShutdownEventController(host);
  nativeShutdownEventControllerAlternate(host);
  expect(calls).toEqual([
    'call:45f6b0:4b5e98','callback:45e68b',
    'call:461c20:4b5f80','callback:45f880',
    'call:461c40:4b6028','callback:45f8bf'
  ]);
});
