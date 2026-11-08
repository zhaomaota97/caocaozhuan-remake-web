import {expect,it} from 'vitest';
import {
  nativeClassifyDirection42855f,nativeCollectRosterRecords427e77,
  nativeCollectAvailableCharacterIds,
  nativeInitializeClassTables426c32,nativeInitializeRosterRecords426bd5,
  nativeSelectOldestClass427040,nativeUpdateClassAges426f52,
  nativeFillMapIndices4276f3
} from '../../src/native/functions/rosterScan';

it('collects 0x4768C0 available character ids through index 0xAD',()=>{
  const output=new Uint32Array(0x200).fill(7);
  const count=nativeCollectAvailableCharacterIds(output,{
    characterRecord:index=>{
      const bytes=new Uint8Array(0x48);
      bytes[0x2a]=index===0||index===3||index===0xad?0:1;
      return {bytes};
    }
  });
  expect(count).toBe(3);
  expect([...output.slice(0,5)]).toEqual([0,3,0xad,0xffffffff,0xffffffff]);
});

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

it('initializes 0x426C32 class, age and roster state',()=>{
  const state={
    classes:new Uint8Array(0xf).fill(1),
    ages:new Uint8Array(0xf).fill(2),
    rosterIndex:{value:7}
  };
  const records=new Map<number,{bytes:Uint8Array}>();
  nativeInitializeClassTables426c32(state,{
    record:(pointer)=>{
      const record={bytes:new Uint8Array(0x40)};
      records.set(pointer,record);return record;
    }
  });
  expect([...state.classes]).toEqual(new Array(0xf).fill(0xff));
  expect([...state.ages]).toEqual(new Array(0xf).fill(0));
  expect(state.rosterIndex.value).toBe(0xffff);
  expect(records.size).toBe(0x80);
});

it('updates and selects 0x426F52/7040 class ages',()=>{
  const state={
    classes:new Uint8Array(0xf),
    ages:Uint8Array.from([5,0xff,3]),
    rosterIndex:{value:0}
  };
  nativeUpdateClassAges426f52(state,2);
  expect([...state.ages.slice(0,3)]).toEqual([6,0xff,0]);
  state.ages.set([1,9,4],0);
  state.classes[1]=0xff;
  expect(nativeSelectOldestClass427040(state)).toBe(2);
});

it('fills 0x4276F3 at a 200-word row stride',()=>{
  const values=new Int16Array(50*200);
  nativeFillMapIndices4276f3(values);
  expect([...values.slice(0,4)]).toEqual([0,1,2,3]);
  expect(values[79]).toBe(79);
  expect([...values.slice(80,200)].every(value=>value===0)).toBe(true);
  expect([...values.slice(200,204)]).toEqual([80,81,82,83]);
  expect(values[200+79]).toBe(159);
});
