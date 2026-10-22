import {describe,expect,it} from 'vitest';
import {
  nativeInsertionSortIndexes,nativeInvokeMenuComparator,nativeSortCharacterIndexes,
  nativeSortCharacterIndexesDefault
} from '../../src/native/functions/indexSort';

function positiveAttribute(bytes:Uint8Array,offset:number,value:number){
  bytes[offset]=value;
}

describe('native byte-index sorting',()=>{
  it('preserves 0x46CFC3 virtual call and reverse flag',()=>{
    const object={bytes:new Uint8Array(1)};
    const calls:string[]=[];
    const host={
      invokeSlot1c:(
        actual:typeof object,first:unknown,second:unknown,extra:unknown
      )=>{
        calls.push(
          `${actual===object}:${String(first)}:${String(second)}:${String(extra)}`
        );
        return 7;
      }
    };
    expect(nativeInvokeMenuComparator(
      'a','b',{object,reverse:0,extra:'x'},host
    )).toBe(7);
    expect(nativeInvokeMenuComparator(
      'a','b',{object,reverse:1,extra:'x'},host
    )).toBe(-7);
    expect(calls).toEqual(['true:a:b:x','true:a:b:x']);
  });

  it('preserves 0x45BDC3 ascending and descending insertion branches',()=>{
    const ascending=Uint8Array.from([3,1,2]);
    nativeInsertionSortIndexes({
      values:ascending,count:3,descending:0,compare:(a,b)=>a-b
    });
    expect([...ascending]).toEqual([1,2,3]);

    const descending=Uint8Array.from([1,3,2]);
    nativeInsertionSortIndexes({
      values:descending,count:3,descending:1,compare:(a,b)=>a-b
    });
    expect([...descending]).toEqual([3,2,1]);
  });

  it('preserves all six 0x45DE9C comparator selectors',()=>{
    const records=Array.from({length:3},()=>({bytes:new Uint8Array(0x48)}));
    records[0].bytes[0]=30;records[1].bytes[0]=10;records[2].bytes[0]=20;
    for(const record of records){
      record.bytes[0x2e]=0xff;
      record.bytes[0x31]=0xff;
      record.bytes[0x34]=0xff;
    }
    for(const [slot,value] of [[0,29],[1,9],[2,19]] as const){
      positiveAttribute(records[slot].bytes,0x15,value);
      positiveAttribute(records[slot].bytes,0x16,value);
      positiveAttribute(records[slot].bytes,0x17,value);
      positiveAttribute(records[slot].bytes,0x2c,value);
      records[slot].bytes[0x2b]=slot*3;
    }
    for(const selector of [2,3,4,5]){
      const indexes=Uint8Array.from([0,1,2]);
      nativeSortCharacterIndexes({
        indexes,count:3,selector,records,items:[]
      });
      expect([...indexes],`selector ${selector}`).toEqual([0,2,1]);
    }
    const firstWords=Uint8Array.from([0,1,2]);
    nativeSortCharacterIndexes({
      indexes:firstWords,count:3,selector:0,records,items:[]
    });
    expect([...firstWords]).toEqual([1,2,0]);
    const weaponOrder=Uint8Array.from([0,1,2]);
    nativeSortCharacterIndexes({
      indexes:weaponOrder,count:3,selector:1,records,items:[]
    });
    expect([...weaponOrder]).toEqual([0,1,2]);
    const defaultOrder=Uint8Array.from([0,1,2]);
    nativeSortCharacterIndexesDefault({
      indexes:defaultOrder,count:3,records,items:[]
    });
    expect([...defaultOrder]).toEqual([0,1,2]);
    const unchanged=Uint8Array.from([2,1,0]);
    nativeSortCharacterIndexes({
      indexes:unchanged,count:3,selector:6,records,items:[]
    });
    expect([...unchanged]).toEqual([2,1,0]);
  });
});
