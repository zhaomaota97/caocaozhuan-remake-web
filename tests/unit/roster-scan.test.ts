import {expect,it} from 'vitest';
import {
  nativeClassifyDirection42855f,nativeCollectRosterRecords427e77,
  nativeInitializeRosterRecords426bd5
} from '../../src/native/functions/rosterScan';

it('initializes all 128 roster records through 0x426BD5',()=>{
  const records=new Map<number,{bytes:Uint8Array}>();
  nativeInitializeRosterRecords426bd5({
    record:(pointer)=>{
      const record={bytes:new Uint8Array(0x40).fill(0xff)};
      records.set(pointer,record);return record;
    }
  });
  expect(records.size).toBe(0x80);
  const first=records.get(0x0049cf68)!;
  const last=records.get(0x0049cf68+0x7f*0x40)!;
  const view=new DataView(first.bytes.buffer);
  expect([view.getUint16(0x28,true),view.getUint16(0x2e,true),
    view.getUint32(0x10,true)]).toEqual([0,0,0]);
  expect(new DataView(last.bytes.buffer).getUint32(0x10,true)).toBe(0);
});

it('collects 0x427E77 records with both marker bits',()=>{
  const records=new Map<number,{bytes:Uint8Array}>();
  for(let index=0;index<0x80;index++){
    const record={bytes:new Uint8Array(0x40)};
    new DataView(record.bytes.buffer).setUint16(
      0x28,index===2||index===0x7f?0x8001:0x8000,true
    );
    records.set(0x0049cf68+index*0x40,record);
  }
  const state={count:0,records:[] as number[]};
  nativeCollectRosterRecords427e77(state,{
    record:(pointer)=>records.get(pointer)!
  });
  expect(state.count).toBe(2);
  expect(state.records).toEqual([
    0x0049cf68+2*0x40,0x0049cf68+0x7f*0x40
  ]);
});

it('classifies the four 0x42855F direction branches',()=>{
  expect(nativeClassifyDirection42855f(0,0,10,20)).toBe(2);
  expect(nativeClassifyDirection42855f(0,0,20,10)).toBe(1);
  expect(nativeClassifyDirection42855f(0,20,10,0)).toBe(0);
  expect(nativeClassifyDirection42855f(10,0,0,20)).toBe(2);
  expect(nativeClassifyDirection42855f(20,0,0,10)).toBe(3);
  expect(nativeClassifyDirection42855f(10,-1,0,0)).toBe(0xffff0003);
});
