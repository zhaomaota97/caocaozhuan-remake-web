import {describe,expect,it} from 'vitest';
import {
  nativeCharacterRecordPointer,nativeClearRecordByte00,
  nativeClearRecordDword00,nativeClearRecordWord00,nativeMirrorRecordDwords,
  nativeSetRecordDword00_455d93,nativeSetRecordDword00_45f650,
  nativeSetRecordDword08,nativeSetRecordDword0c,nativeSetRecordDword10,
  nativeSetRecordDword10_9f,nativeSetRecordDword18,nativeSetRecordDword1c,
  nativeSetRecordDword20,nativeSetRecordDword24,nativeSetRecordDword50,
  nativeSetRecordWord00Ffff,nativeTextByteNeedsSecond,
  nativeTripleRecordByte13,nativeTripleRecordByte14,nativeTripleRecordByte15,
  nativeUnsignedFloorSubtract,nativeCopyNullTerminated,nativeFormatUnitName,
  nativeSetRecordDwords00_04,nativeCopyFiveDwordsIn,nativeCopyFiveDwordsOut,
  nativeInitializeStringValue,nativeReadRecordWords1e20,
  nativeCopyRecordWords1e20,nativePositionsEqual,nativeDirectionBit,
  nativeFindIndexedByte,nativeSetTripleByte2f,nativeSetTripleByte30,
  nativeSetRecordDwords00_04_08,nativeDecrementRecordByte78,
  nativeCopyTwoBytes,nativeWriteTwoBytes,nativeReadTriplet,
  nativeUppercaseAscii,nativeClearRecord10,nativeFloorToMultiple,
  nativeFillBytes,nativeFillWords,nativeWordDiv8Ceil,
  nativeSetMaskedWord00,nativeSetMaskedWord28,nativeEffectRelationClass,
  nativeEffectRadius,nativeSetRecordByte0dBits,nativeFlagsToDirection,
  nativeEffectSingleTarget,nativeDeriveRecordByte09,
  nativeFindLongIndexedByte,nativeInitializeThreeDwords,
  nativeSplitBy10000,nativeClearFiveDwords,nativeInitializeVectorValue,
  nativeInitializeGlobalVectorValue,
  nativeStringLength,
  nativeStringCompare,nativeFillMemory,nativeBlendRowsAnd,
  nativeBlendRowsOr,nativeBlendRowsXor
} from '../../src/native/functions/recordLeaves';

function dword(record:{bytes:Uint8Array},offset:number):number{
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

describe('zero-callee native record leaves',()=>{
  it('preserves pointer and record clearing returns',()=>{
    expect(nativeCharacterRecordPointer(0)).toBe(0x004a1b68);
    expect(nativeCharacterRecordPointer(0x1ff)).toBe(0x004a1b68+0x1ff*0x48);
    expect(nativeCharacterRecordPointer(0x200)).toBe(0);
    const record={bytes:new Uint8Array(0x60).fill(0xaa)};
    expect(nativeClearRecordDword00(record)).toBe(record);
    expect(dword(record,0)).toBe(0);
    expect(nativeClearRecordWord00(record)).toBe(record);
    expect(record.bytes[0]|(record.bytes[1]<<8)).toBe(0);
    expect(nativeSetRecordWord00Ffff(record)).toBe(record);
    expect(record.bytes[0]|(record.bytes[1]<<8)).toBe(0xffff);
    expect(nativeClearRecordByte00(record)).toBe(record);
    expect(record.bytes[0]).toBe(0);
  });

  it('writes every fixed native dword offset',()=>{
    const record={bytes:new Uint8Array(0x60)};
    nativeSetRecordDword10_9f(record);
    expect(dword(record,0x10)).toBe(0x9f);
    nativeSetRecordDword00_455d93(record,0x11223344);
    nativeSetRecordDword00_45f650(record,0x55667788);
    expect(dword(record,0)).toBe(0x55667788);
    nativeSetRecordDword0c(record,0x0c);
    nativeSetRecordDword10(record,0x10);
    nativeSetRecordDword50(record,0x50);
    nativeSetRecordDword24(record,0x24);
    nativeSetRecordDword08(record,8);
    nativeSetRecordDword18(record,0x18);
    nativeSetRecordDword1c(record,0x1c);
    nativeSetRecordDword20(record,0x20);
    expect([
      dword(record,8),dword(record,0x0c),dword(record,0x10),dword(record,0x18),
      dword(record,0x1c),dword(record,0x20),dword(record,0x24),dword(record,0x50)
    ]).toEqual([8,0x0c,0x10,0x18,0x1c,0x20,0x24,0x50]);
    nativeMirrorRecordDwords(record,0x12345678);
    expect([dword(record,0),dword(record,4)]).toEqual([0x12345678,0x12345678]);
  });

  it('reads the three-byte indexed records and text-byte class',()=>{
    const record={bytes:new Uint8Array(0x1b)};
    record.bytes[0x13]=1;record.bytes[0x14]=2;record.bytes[0x15]=3;
    record.bytes[0x16]=4;record.bytes[0x17]=5;record.bytes[0x18]=6;
    expect([
      nativeTripleRecordByte13(record,0),nativeTripleRecordByte14(record,0),
      nativeTripleRecordByte15(record,0),nativeTripleRecordByte13(record,1),
      nativeTripleRecordByte14(record,1),nativeTripleRecordByte15(record,1)
    ]).toEqual([1,2,3,4,5,6]);
    expect([0x7f,0x80,0xfe,0xff].map(nativeTextByteNeedsSecond))
      .toEqual([0,1,1,0]);
  });

  it('preserves unsigned floor subtraction and NUL copy',()=>{
    expect(nativeUnsignedFloorSubtract(9,4)).toBe(5);
    expect(nativeUnsignedFloorSubtract(4,4)).toBe(0);
    expect(nativeUnsignedFloorSubtract(3,4)).toBe(0);
    const output=new Uint8Array(8).fill(0xaa);
    const source=Uint8Array.from([0x41,0xb2,0xdc,0]);
    expect(nativeCopyNullTerminated(output,source)).toBe(output);
    expect([...output]).toEqual([0x41,0xb2,0xdc,0,0xaa,0xaa,0xaa,0xaa]);
  });

  it('formats the native unit name without ASCII digit bytes',()=>{
    const record={bytes:new Uint8Array(0x48)};
    record.bytes.set([0x41,0x31,0xb2,0xdc,0x32,0x43,0],8);
    record.bytes.set([0xaa,0xaa],0x37);
    expect([...nativeFormatUnitName(record)]).toEqual([0x41,0xb2,0xdc,0x43]);
    expect([...record.bytes.slice(0x37,0x3c)])
      .toEqual([0x41,0xb2,0xdc,0x43,0]);
  });

  it('preserves five-dword copies and paired word operations',()=>{
    const record={bytes:new Uint8Array(0x40)};
    expect(nativeSetRecordDwords00_04(record,7,9)).toBe(record);
    expect([dword(record,0),dword(record,4)]).toEqual([7,9]);
    nativeCopyFiveDwordsIn(record,[1,2,3,4,5]);
    const output=new Uint32Array(5);
    nativeCopyFiveDwordsOut(record,output);
    expect([...output]).toEqual([1,2,3,4,5]);
    expect(nativeInitializeStringValue(record)).toBe(record);
    expect([dword(record,0x10),dword(record,0x14)]).toEqual([0,0]);
    record.bytes[0x1e]=0x34;record.bytes[0x1f]=0x12;
    record.bytes[0x20]=0x78;record.bytes[0x21]=0x56;
    expect(nativeReadRecordWords1e20(record)).toEqual([0x1234,0x5678]);
    nativeCopyRecordWords1e20(record);
    expect(nativeReadRecordWords1e20(record)).toEqual([0x1234,0x5678]);
    expect([record.bytes[0x22]|(record.bytes[0x23]<<8),
      record.bytes[0x24]|(record.bytes[0x25]<<8)]).toEqual([0x1234,0x5678]);
  });

  it('preserves coordinate, direction-bit and indexed-byte selections',()=>{
    const first={bytes:Uint8Array.from([3,4])};
    const second={bytes:Uint8Array.from([3,4])};
    const third={bytes:Uint8Array.from([3,5])};
    expect(nativePositionsEqual(first,second)).toBe(1);
    expect(nativePositionsEqual(first,third)).toBe(0);
    expect([0,1,2,3,4].map(nativeDirectionBit))
      .toEqual([0x20,0x08,0x40,0x10,0x40]);
    const record={bytes:new Uint8Array(0x20)};
    record.bytes[4]=3;
    record.bytes.set([7,8,9],0x0a);
    expect(nativeFindIndexedByte(record,8)).toBe(1);
    expect(nativeFindIndexedByte(record,9)).toBe(2);
    expect(nativeFindIndexedByte(record,6)).toBe(0xff);
  });

  it('preserves triplet setters, three-dword writes and bounded decrement',()=>{
    const record={bytes:new Uint8Array(0x80)};
    nativeSetTripleByte2f(record,1,0x22);
    nativeSetTripleByte30(record,1,0x33);
    expect(record.bytes[0x32]).toBe(0x22);
    expect(record.bytes[0x33]).toBe(0x33);
    nativeSetRecordDwords00_04_08(record,1,2,3);
    expect([dword(record,0),dword(record,4),dword(record,8)]).toEqual([1,2,3]);
    record.bytes[0x78]=2;
    nativeDecrementRecordByte78(record);
    expect(record.bytes[0x78]).toBe(1);
    nativeDecrementRecordByte78(record);
    nativeDecrementRecordByte78(record);
    expect(record.bytes[0x78]).toBe(0);
  });

  it('preserves cursors, triplet reads, fills and masked words',()=>{
    const source={bytes:Uint8Array.from([1,2,3,4])};
    const target={bytes:new Uint8Array(8)};
    expect(nativeCopyTwoBytes(target,source,1)).toBe(3);
    expect([...target.bytes.slice(0,2)]).toEqual([2,3]);
    expect(nativeWriteTwoBytes(source,target,4)).toBe(6);
    expect([...target.bytes.slice(4,6)]).toEqual([1,2]);
    const character={bytes:new Uint8Array(0x40)};
    character.bytes.set([5,6,7],0x31);
    expect([...nativeReadTriplet(character,target,1).bytes.slice(0,3)])
      .toEqual([5,6,7]);
    expect([0x60,0x61,0x7a,0x7b].map(nativeUppercaseAscii))
      .toEqual([0x60,0x41,0x5a,0x7b]);
    const cleared={bytes:new Uint8Array(0x40).fill(0xaa)};
    expect(nativeClearRecord10(cleared)).toBe(cleared);
    expect([...cleared.bytes.slice(0,0x11)]).toEqual([
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
    ]);
    expect(nativeFloorToMultiple(7,23)).toBe(21);
    expect(nativeFloorToMultiple(0,23)).toBe(23);
    const bytes=new Uint8Array(5);
    nativeFillBytes(bytes,3,9);
    expect([...bytes]).toEqual([9,9,9,0,0]);
    const words=new Uint16Array(4);
    nativeFillWords(words,2,0x1234);
    expect([...words]).toEqual([0x1234,0x1234,0,0]);
    expect([0,1,7,8,9,-1].map(nativeWordDiv8Ceil))
      .toEqual([0,1,1,1,2,8192]);
    nativeSetMaskedWord00(cleared,0x1234,0xff00);
    expect(cleared.bytes[0]|(cleared.bytes[1]<<8)).toBe(0x1200);
    nativeSetMaskedWord28(cleared,0x5678,0x00ff);
    expect(cleared.bytes[0x28]|(cleared.bytes[0x29]<<8)).toBe(0xaa78);
  });

  it('preserves native effect category and selector predicates',()=>{
    expect([0x11,0x12,0x16,0x17].map(nativeEffectRelationClass))
      .toEqual([0,1,1,0]);
    expect([0x11,0x12,0x13,0x15,0x16,0x17].map(nativeEffectRadius))
      .toEqual([0,0x19,0x14,0x0f,0x14,0]);
    expect([0,8,0x10,0x20,0x40].map(nativeFlagsToDirection))
      .toEqual([2,1,3,0,2]);
    expect([4,5,6,0x0b,0x0d,0x1d,0x1e].map(nativeEffectSingleTarget))
      .toEqual([0,1,1,1,0,1,0]);
    const record={bytes:new Uint8Array(0x114)};
    record.bytes[0x0d]=0xaa;
    nativeSetRecordByte0dBits(record,0x40);
    expect(record.bytes[0x0d]).toBe(0xea);
    record.bytes[8]=3;record.bytes[0x110]=4;
    nativeDeriveRecordByte09(record);
    expect(record.bytes[9]).toBe(0xff);
    record.bytes[8]=4;
    nativeDeriveRecordByte09(record);
    expect(record.bytes[9]).toBe(4);
    record.bytes[0x108]=3;
    record.bytes.set([7,8,9],0x28);
    expect(nativeFindLongIndexedByte(record,8)).toBe(1);
    expect(nativeFindLongIndexedByte(record,6)).toBe(0xff);
    expect(nativeInitializeThreeDwords(record)).toBe(record);
    expect([dword(record,0),dword(record,4),dword(record,8)]).toEqual([0,0,1]);
  });

  it('preserves text, fill, split and rectangle blend helpers',()=>{
    expect(nativeSplitBy10000(123456,0)).toBe(12);
    expect(nativeSplitBy10000(123456,1)).toBe(3456);
    const record={bytes:new Uint8Array(0x20).fill(0xaa)};
    expect(nativeClearFiveDwords(record)).toBe(record);
    expect([...record.bytes.slice(0,20)]).toEqual(Array(20).fill(0));
    expect(record.bytes[20]).toBe(0xaa);
    const vector={bytes:new Uint8Array(0x24).fill(0xaa)};
    expect(nativeInitializeVectorValue(vector)).toBe(vector);
    expect([
      dword(vector,0),dword(vector,4),dword(vector,8),
      dword(vector,0xc),dword(vector,0x10),
      dword(vector,0x18),dword(vector,0x1c),dword(vector,0x20)
    ]).toEqual(Array(8).fill(0));
    expect(dword(vector,0x14)).toBe(0xaaaaaaaa);
    vector.bytes.fill(0xaa);
    expect(nativeInitializeGlobalVectorValue(vector)).toBe(vector);
    expect(dword(vector,0)).toBe(0);
    expect(nativeStringLength(Uint8Array.from([1,2,0,3]))).toBe(2);
    expect(nativeStringCompare(
      Uint8Array.from([1,2,0]),Uint8Array.from([1,3,0])
    )).toBe(1);
    expect(nativeStringCompare(
      Uint8Array.from([1,4,0]),Uint8Array.from([1,3,0])
    )).toBe(-1);
    expect(nativeStringCompare(
      Uint8Array.from([1,2,0]),Uint8Array.from([1,2,0])
    )).toBe(0);
    expect(nativeStringCompare(
      Uint8Array.from([0]),Uint8Array.from([1,0])
    )).toBe(1);
    expect(nativeStringCompare(
      Uint8Array.from([1,0]),Uint8Array.from([0])
    )).toBe(-1);
    expect(nativeStringCompare(
      Uint8Array.from([1,0]),Uint8Array.from([1,2,0])
    )).toBe(1);
    expect(nativeStringCompare(
      Uint8Array.from([1,2,0]),Uint8Array.from([1,0])
    )).toBe(-1);
    expect(nativeStringCompare(
      Uint8Array.from([0]),Uint8Array.from([0])
    )).toBe(0);
    const memory=new Uint8Array(6);
    nativeFillMemory(memory,5,7);
    expect([...memory]).toEqual([7,7,7,7,7,0]);
    const source=Uint8Array.from([3,7,3,7,9,9]);
    const destination=Uint8Array.from([5,1,6,2,9,9]);
    nativeBlendRowsAnd(2,2,3,3,source,destination);
    expect([...destination]).toEqual([1,1,6,2,9,9]);
    destination.set([5,1,6,2,9,9]);
    nativeBlendRowsOr(2,2,3,3,source,destination);
    expect([...destination]).toEqual([7,7,6,7,9,9]);
    destination.set([5,1,6,2,9,9]);
    nativeBlendRowsXor(2,2,3,3,source,destination,0);
    expect([...destination]).toEqual([6,6,6,5,0,9]);
  });
});
