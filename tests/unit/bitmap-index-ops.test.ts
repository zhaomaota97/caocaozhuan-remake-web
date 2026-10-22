import {expect,it} from 'vitest';
import {
  NATIVE_CLASS_ID_TABLE_49EFB0,NATIVE_INPUT_CLASS_TABLE_48B9D8,
  nativeAllocateFlagBit4284c5,nativeCompressWordFlags427f8e,
  nativeCopyAndClearImageWorkArea4266ed,nativeLookupClassId426efe,
  nativeMapInputClass427f04,nativeReleaseFlagBit42852f,
  nativeAdvanceInputClass427f2e
} from '../../src/native/functions/bitmapIndexOps';

it('copies then clears the 0x4266ED image work area',()=>{
  const buffer=new Uint8Array(0x960);
  const source=new Uint8Array(0x960);
  source.fill(7);
  const pointers:number[]=[];
  nativeCopyAndClearImageWorkArea4266ed(
    {limit:0x100000,basePointer:0x1000,mode:4},source,{
      allocate:()=>0,
      memoryAt:(pointer,size)=>{
        pointers.push(pointer);return buffer.subarray(0,size);
      }
    }
  );
  expect(pointers).toEqual([0x1000+200000,0x1000+200000]);
  expect(buffer.every(value=>value===0)).toBe(true);
});

it('uses the captured 0x426AFE and 0x427F04 tables',()=>{
  expect([...NATIVE_CLASS_ID_TABLE_49EFB0]).toEqual([
    65,0,100,0,100,0,105,0,116,0,105,0,111,0,110
  ]);
  expect(nativeLookupClassId426efe(65)).toBe(0);
  expect(nativeLookupClassId426efe(100)).toBe(2);
  expect(nativeLookupClassId426efe(0x99)).toBe(15);
  const output={value:-1};
  expect(nativeMapInputClass427f04(Uint8Array.of(240),output)).toBe(240);
  expect(output.value).toBe(2);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[16]).toBe(1);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[254]).toBe(1);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[8]).toBe(255);
  expect([...nativeAdvanceInputClass427f2e(Uint8Array.from([1,2,3]))])
    .toEqual([2,3]);
});

it('compresses the first 4000 0x427F8E words only',()=>{
  const words=new Uint16Array(4001);
  words.set([0,1,2,3,0xffff],0);
  words[4000]=2;
  nativeCompressWordFlags427f8e(words);
  expect([...words.slice(0,5)]).toEqual([0,0,1,1,1]);
  expect(words[4000]).toBe(2);
});

it('allocates and releases 0x4284C5/852F flag bits',()=>{
  const state={value:0b1011};
  expect(nativeAllocateFlagBit4284c5(state)).toBe(2);
  expect(state.value).toBe(0b1111);
  nativeReleaseFlagBit42852f(state,2);
  expect(state.value).toBe(0b1011);
  state.value=0xffffffff;
  expect(nativeAllocateFlagBit4284c5(state)).toBe(0xffff);
});
