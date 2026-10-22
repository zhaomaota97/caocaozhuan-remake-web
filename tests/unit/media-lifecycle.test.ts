import {expect,it} from 'vitest';
import {
  nativeCloseMciDevice,nativeDestroyCursorArray,
  nativeDestroyCursorArrayWrapper,nativeDestroyCursorArrayWrapper425ba0,
  nativeDestroyCursorArrayWrapper41efaf,nativeMciDeviceOpen,
  nativeOpenAvivideoDevice,nativeOpenAvivideoDeviceWrapper,
  nativeOpenAvivideoDeviceWrapper41ef70,
  nativeOpenAvivideoDeviceWrapper41f7fe
} from '../../src/native/functions/mediaLifecycle';

it('preserves MCI open and close command semantics',()=>{
  const commands:string[]=[];
  const host={
    openAvivideo:()=>{commands.push('open');return true;},
    sendCommand:(id:number,message:number,flags:number)=>{
      commands.push(`command:${id}:${message}:${flags}`);return 0;
    }
  };
  expect(nativeMciDeviceOpen({deviceId:0xffffffff})).toBe(false);
  expect(nativeMciDeviceOpen({deviceId:7})).toBe(true);
  expect(nativeOpenAvivideoDevice(host)).toBe(true);
  nativeOpenAvivideoDeviceWrapper(host);
  nativeOpenAvivideoDeviceWrapper41f7fe(host);
  nativeOpenAvivideoDeviceWrapper41ef70(host);
  nativeCloseMciDevice({deviceId:0xffffffff},host);
  nativeCloseMciDevice({deviceId:7},host);
  expect(commands).toEqual([
    'open','open','open','open','command:7:2057:0'
  ]);
});

it('destroys exactly 24 cursors through every wrapper',()=>{
  const destroyed:number[]=[];
  const host={destroyCursor:(index:number)=>destroyed.push(index)};
  nativeDestroyCursorArray(host);
  expect(destroyed).toEqual(Array.from({length:24},(_,index)=>index));
  for(const invoke of [
    nativeDestroyCursorArrayWrapper,
    nativeDestroyCursorArrayWrapper425ba0,
    nativeDestroyCursorArrayWrapper41efaf
  ]){
    destroyed.length=0;
    invoke(host);
    expect(destroyed).toHaveLength(24);
  }
});
