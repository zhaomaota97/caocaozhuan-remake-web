import {expect,it} from 'vitest';
import {
  nativeDispatchResourceIndex426923,
  nativeInitializeThunks425b70,
  nativeRosterRecordHighBit426af3,
  nativeRoundWordToMultiple4269a5
} from '../../src/native/functions/resourceIndex';

it('dispatches 0x426923 character identities and generic resources',()=>{
  const record={bytes:new Uint8Array(0x60)};
  record.bytes.set([0x41,0x42,0],8);
  const pointers:number[]=[];
  expect(nativeDispatchResourceIndex426923(0x1002,{
    characterRecord:(pointer)=>{
      pointers.push(pointer);return record;
    }
  })).toBe(0x004a1b68+2*0x48+0x37);
  expect(pointers).toEqual([0x004a1b68+2*0x48]);
  expect([...record.bytes.subarray(0x37,0x39)]).toEqual([0x41,0x42]);
  expect(nativeDispatchResourceIndex426923(0x2000,{
    characterRecord:()=>{throw new Error('unexpected character');}
  })).toBe(0x004a1104);
});

it('rounds unsigned words to the native 0x4269A5 multiple',()=>{
  expect(nativeRoundWordToMultiple4269a5(8,8)).toBe(8);
  expect(nativeRoundWordToMultiple4269a5(8,9)).toBe(16);
  expect(nativeRoundWordToMultiple4269a5(0x10,0xffff)).toBe(0);
  expect(()=>nativeRoundWordToMultiple4269a5(0,3)).toThrow();
});

it('reads the current roster high bit through 0x426AF3',()=>{
  const record={bytes:new Uint8Array(0x2a)};
  new DataView(record.bytes.buffer).setUint16(0x28,0x8001,true);
  expect(nativeRosterRecordHighBit426af3(
    {value:5},{characterRecord:()=>record}
  )).toBe(1);
  expect(nativeRosterRecordHighBit426af3(
    {value:0xffff},{characterRecord:()=>record}
  )).toBe(0);
});

it('runs the 0x425B70 thunk order',()=>{
  const calls:string[]=[];
  nativeInitializeThunks425b70({
    call:(address:string)=>{
      calls.push(address);return 0;
    },
    appendCallback:(callback:number)=>{
      calls.push(callback.toString(16));return true;
    }
  });
  expect(calls).toEqual(['41f8e0','425ba0']);
});
