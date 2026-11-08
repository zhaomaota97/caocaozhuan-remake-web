import {expect,it} from 'vitest';
import {
  nativeCloseMciDevice,nativeDestroyCursorArray,
  nativeDestroyCursorArrayWrapper,nativeDestroyCursorArrayWrapper425ba0,
  nativeDestroyCursorArrayWrapper41efaf,nativeMciDeviceOpen,
  nativeOpenAvivideoDevice,nativeOpenAvivideoDeviceWrapper,
  nativeOpenAvivideoDeviceWrapper41ef70,
  nativeOpenAvivideoDeviceWrapper41f7fe,nativeInitializeVideoState,
  nativePlayMciWindow,nativePlayMciParentWindow,
  nativeCloseMciDeviceWrapper,nativeDestroyMediaString41ef4f,
  nativeInitializeMediaState41ef8e,nativeDestroyMediaState41ef40,
  nativeDestroyMediaState41ef7f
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

it('preserves the 0x41F8E0 fixed video state',()=>{
  const record={bytes:new Uint8Array(0x40).fill(0xff)};
  nativeInitializeVideoState(record);
  const view=new DataView(record.bytes.buffer);
  expect(view.getUint32(0x10,true)).toBe(0x140);
  expect(view.getUint32(0x14,true)).toBe(0xf0);
  expect(view.getUint32(0x18,true)).toBe(0x140);
  expect(view.getUint32(0x1c,true)).toBe(0xf0);
  for(const offset of [8,0xc,0x20,0x24,0x2c,0x30,0x3c]){
    expect(view.getUint32(offset,true)).toBe(0);
  }
});

it('sends the 0x41F7A1 play command and uses the fallback only when closed',()=>{
  const calls:string[]=[];
  const host={
    openAvivideo:()=>true,
    sendCommand:(id:number,message:number,flags:number,parameter?:number)=>{
      calls.push(`cmd:${id}:${message}:${flags}:${parameter}`);return 0;
    },
    ensureDevice:()=>{calls.push('ensure');return true;},
    parentWindow:()=>0x1234
  };
  expect(nativePlayMciWindow({deviceId:7},0x1234,host)).toBe(true);
  expect(nativePlayMciWindow({deviceId:0xffffffff},5,host)).toBe(true);
  nativePlayMciParentWindow({deviceId:0xffffffff},host);
  expect(calls).toEqual([
    'cmd:7:2054:1:4660',
    'cmd:4294967295:2054:1:5','ensure',
    'cmd:4294967295:2054:1:4660','ensure'
  ]);
});

it('preserves the fixed global media teardown ordering',()=>{
  const calls:string[]=[];
  const record={bytes:new Uint8Array(0x40)};
  const host={
    clearString:(address:number)=>calls.push(`string:${address.toString(16)}`),
    frame:(address:number)=>{calls.push(`frame:${address.toString(16)}`);return record;},
    appendCallback:(callback:number)=>{
      calls.push(`callback:${callback.toString(16)}`);return true;
    }
  };
  nativeDestroyMediaString41ef4f(host);
  nativeInitializeMediaState41ef8e(host);
  calls.length=0;
  nativeDestroyMediaState41ef40(host);
  expect(calls).toEqual(['string:497a78','callback:41ef70']);
  calls.length=0;
  nativeDestroyMediaState41ef7f(host);
  expect(calls).toEqual(['frame:497aa0','callback:41efaf']);
  nativeCloseMciDeviceWrapper({deviceId:7},{
    openAvivideo:()=>true,
    sendCommand:(id,message,flags)=>{calls.push(`close:${id}:${message}:${flags}`);return 0;}
  });
  expect(calls.at(-1)).toBe('close:7:2057:0');
});
