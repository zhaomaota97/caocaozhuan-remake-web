import {expect,it} from 'vitest';
import {
  nativeAdvanceCoreCounter402544,nativeCoreSelector406d87,
  nativeCoreStatePredicate403262,nativeInitializeCoreState403420,
  nativeInitializeCoreState403600,nativeRepeatCoreCallback403380,
  nativeInitializeCoreAnimation44f8a0,nativeSetCoreSelector406f54
} from '../../src/native/functions/coreStateAccessors';

it('advances the 0x402544 dword and returns base plus old value',()=>{
  const state={bytes:new Uint8Array(0x1c)};
  const data=new DataView(state.bytes.buffer);
  data.setInt32(0x10,100,true);data.setInt32(0x18,7,true);
  expect(nativeAdvanceCoreCounter402544(state,5)).toBe(107);
  expect(data.getInt32(0x18,true)).toBe(12);
});

it('preserves all 0x403262 predicate branches',()=>{
  const state={bytes:new Uint8Array(0x59)};
  state.bytes[0x40]=1;state.bytes[0x58]=0;
  expect(nativeCoreStatePredicate403262(state)).toBe(1);
  state.bytes[0x40]=2;
  expect(nativeCoreStatePredicate403262(state)).toBe(0);
  state.bytes[0x40]=3;
  expect(nativeCoreStatePredicate403262(state)).toBe(1);
});

it('runs the 0x403380 callback with the advancing pointer',()=>{
  const calls:number[]=[];
  nativeRepeatCoreCallback403380(1,2,3,address=>calls.push(address));
  expect(calls).toEqual([1,3,5]);
  nativeRepeatCoreCallback403380(1,2,0,address=>calls.push(address));
  expect(calls).toEqual([1,3,5]);
});

it('initializes both core state layouts',()=>{
  const first={bytes:new Uint8Array(0x11).fill(0xff)};
  nativeInitializeCoreState403420(first);
  expect([...first.bytes.slice(0,5)]).toEqual([0,0,0,0,0x32]);
  expect(first.bytes.slice(5).every(value=>value===0)).toBe(true);
  const second={bytes:new Uint8Array(0x11).fill(0xff)};
  nativeInitializeCoreState403600(second);
  expect([...second.bytes.slice(0,4)]).toEqual([0xff,0xff,0x10,0x10]);
  expect(second.bytes.slice(4).every(value=>value===0)).toBe(true);
});

it('reads all 0x406D87 selector families',()=>{
  const state={bytes:new Uint8Array(0x21)};
  state.bytes.set([1,2,3,4,5],0x15);
  new DataView(state.bytes.buffer).setUint32(0x1c,0x12345678,true);
  state.bytes[0x20]=7;
  expect([0,1,2,3,4].map(selector=>
    nativeCoreSelector406d87(state,selector)
  )).toEqual([1,2,3,4,5]);
  expect(nativeCoreSelector406d87(state,5)).toBe(0x12345678);
  expect(nativeCoreSelector406d87(state,6)).toBe(0x78);
  expect(nativeCoreSelector406d87(state,7)).toBe(7);
  expect(nativeCoreSelector406d87(state,8)).toBe(0);
});

it('sets every 0x406F54 selector with native caps',()=>{
  const state={bytes:new Uint8Array(0x21)};
  for(let selector=0;selector<5;selector++){
    nativeSetCoreSelector406f54(state,selector,0xff);
  }
  expect([...state.bytes.slice(0x15,0x1a)]).toEqual([0xff,0xff,0xff,0xff,0xff]);
  nativeSetCoreSelector406f54(state,0,1);
  expect(state.bytes[0x15]).toBe(1);
  nativeSetCoreSelector406f54(state,5,900);
  nativeSetCoreSelector406f54(state,6,0xfe);
  expect(new DataView(state.bytes.buffer).getUint32(0x1c,true)).toBe(500);
  expect(state.bytes[0x20]).toBe(0xfa);
});

it('initializes the 0x44F8A0 animation state fields',()=>{
  const state={bytes:new Uint8Array(0x524).fill(0x7f)};
  nativeInitializeCoreAnimation44f8a0(state);
  const data=new DataView(state.bytes.buffer);
  expect(data.getUint32(0x14,true)).toBe(0);
  expect(data.getUint32(0x520,true)).toBe(0);
});
