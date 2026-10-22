import {describe,expect,it} from 'vitest';
import {
  nativeAsciiDigit,nativeActorBoundedByte05,nativeEffectFamilyMask,
  nativeGridColumnCoordinate,nativeGridColumnCoordinateAlt,
  nativeGridRowCoordinate,nativeGridRowCoordinateAlt,
  nativeIndexedResourceBase,nativeItemCategoryClass,nativeItemDefinitionIdentity,
  nativeItemDefinitionPointer,nativeItemDualFlag,nativeMapCellInBounds,
  nativeRecordPointer3d10,nativeTerrainGroupA,nativeTerrainGroupB,
  nativeInterpreterIndexedByte,
  nativeTwoBitCombination,nativeProduct2428,nativeActorIndexedByte11,
  nativeActorIndexedByte02,nativeActorIndexedByte09,
  nativePointerFirstDwordEqualsOne,nativeItemRecordIndex,
  nativeActorPercentByte12,nativeInterpreterArrayDword,
  nativeInterpreterArrayLength,nativeConfigRecordPointer2044,
  nativeConfigBit10Clear,nativeTerrainRecordPointer,nativeIndexEqualsZero,
  nativeRosterRecordPointer,nativePackedWordShift3,nativePointerWord00,
  nativeMapRecordOffset,nativeActorIndexedByte1e,nativeActorIndexedByte00,
  nativeSceneGlobalPointer,nativeBattleAtOrAboveTwoThirds,
  nativeGridCellOffset,nativePointerArrayDword,nativeWindowPointer508,
  nativeWindowPointer50c,nativeSubclassWindowClassName,
  nativeHeaderControlClassName,nativeWindowIndexedByte08,
  nativeWindowIndexedByte18,nativeSignedNonNegative,
  nativeActorByte16NonZero,nativeGdrvControlClassName,nativeToolbarClassName,
  nativeResetRecord10,nativeIdentityRecord425,nativeIdentityValue44f940,
  nativeIdentityRecord04,nativeIdentityRecord2cb,nativeMapDimensionIdentity,
  nativeResetRecordWordPair,nativeCompareRecordFirstWords,
  nativeIdentityValue418aa0,nativeHasFlaggedRecord,nativeScrollCoordinate,
  nativeScrollThumbOffset,nativeLookupGlobalDword,nativeLookupUnitRecordIndex,
  nativeClearSixDwordGroups,nativeResetSixDwordGroups,
  nativeInitializeTextRectangle,nativeInitializeTextRectangle840,
  nativeInitializeTextRectangleFa70,nativeInitializeTextRectangle810,
  nativeInitializeZeroTextRectangle
} from '../../src/native/functions/miscNativeFunctions';

describe('additional misc native functions',()=>{
  it('preserves 0x474290/4742C0 scroll geometry and clamps',()=>{
    const record={bytes:new Uint8Array(0x18)};
    const view=new DataView(record.bytes.buffer);
    view.setInt32(4,20,true);
    view.setInt32(8,0x60,true);
    view.setInt32(0xc,50,true);
    view.setInt32(0x10,200,true);
    view.setInt32(0x14,100,true);
    expect(nativeScrollThumbOffset(record)).toBe(48);
    expect(nativeScrollCoordinate(record,56)).toBe(62);
    expect(nativeScrollCoordinate(record,1000)).toBe(150);
  });

  it('scans 0x474237 records for byte +0x16',()=>{
    const record={bytes:new Uint8Array(0x40)};
    record.bytes[0]=2;
    expect(nativeHasFlaggedRecord(record)).toBe(0);
    record.bytes[8+1*0x18+0x16]=1;
    expect(nativeHasFlaggedRecord(record)).toBe(1);
    record.bytes[0]=0;
    expect(nativeHasFlaggedRecord(record)).toBe(0);
  });

  it('looks up every 0x479694 and 0x4796DC fixed-table boundary',()=>{
    const dwords={address:0x4b6cf0,bytes:new Uint8Array(0x200*4)};
    new DataView(dwords.bytes.buffer).setUint32(0x1ff*4,123,true);
    expect(nativeLookupGlobalDword(123,dwords)).toBe(0x1ff);
    expect(nativeLookupGlobalDword(124,dwords)).toBe(0xffff);

    const units={address:0x4b2c50,bytes:new Uint8Array(0x73*0x24)};
    new DataView(units.bytes.buffer).setUint32(0x72*0x24,77,true);
    expect(nativeLookupUnitRecordIndex(77,units)).toBe(0x72);
    expect(nativeLookupUnitRecordIndex(78,units)).toBe(0xffff);
  });

  it('clears the five 0x473179 six-dword groups',()=>{
    const record={bytes:new Uint8Array(0x80).fill(0xaa)};
    nativeClearSixDwordGroups(record);
    const view=new DataView(record.bytes.buffer);
    for(const base of [0,0x18,0x30,0x48,0x60]){
      expect(Array.from({length:6},(_,index)=>view.getUint32(base+index*4,true)))
        .toEqual(Array(6).fill(0));
    }
    expect(record.bytes[0x78]).toBe(0);
    expect(record.bytes[0x79]).toBe(0xaa);
    record.bytes[0]=0xaa;
    expect(nativeResetSixDwordGroups(record)).toBe(record);
    expect(record.bytes[0]).toBe(0);
  });

  it('initializes 0x42FAB0 and 0x42F840 text rectangles',()=>{
    const first={bytes:new Uint8Array(0x18).fill(0xaa)};
    expect(nativeInitializeTextRectangle(
      first,3,4,5,6,7,8,9
    )).toBe(first);
    const firstView=new DataView(first.bytes.buffer);
    expect(Array.from({length:5},(_,index)=>
      firstView.getInt32(index*4,true)
    )).toEqual([24,4,40,6,7]);
    expect([first.bytes[0x14],first.bytes[0x15]]).toEqual([8,9]);

    const second={bytes:new Uint8Array(0x18).fill(0xaa)};
    expect(nativeInitializeTextRectangle840(
      second,3,4,5,6,7
    )).toBe(second);
    const secondView=new DataView(second.bytes.buffer);
    expect(Array.from({length:6},(_,index)=>
      secondView.getInt32(index*4,true)
    )).toEqual([24,4,5,6,7,0]);

    expect(nativeInitializeTextRectangleFa70(
      first,1,2,3,4,5,6,7
    )).toBe(first);
    expect(firstView.getInt32(0,true)).toBe(8);
    expect(nativeInitializeTextRectangle810(
      second,2,3,4,5,6
    )).toBe(second);
    expect(secondView.getInt32(0,true)).toBe(16);
    const empty={bytes:new Uint8Array(0x18).fill(0xaa)};
    expect(nativeInitializeZeroTextRectangle(empty)).toBe(empty);
    expect([
      ...new Int32Array(empty.bytes.buffer).slice(0,5),
      empty.bytes[0x14],empty.bytes[0x15]
    ]).toEqual([0,0,0,0,0,0,0]);
  });

  it('preserves item and actor utility rules',()=>{
    expect([0,3,4].map(nativeIndexedResourceBase)).toEqual([0x1abc0,0x1abc0,0xffffffff]);
    expect(nativeItemDefinitionPointer(0)).toBe(0x004a1140);
    expect(nativeItemDefinitionPointer(0x68)).toBe(0);
    expect(nativeItemDefinitionIdentity(1)).toBe(0x004a1159);
    const itemRecord={bytes:new Uint8Array(0x19)};
    expect([0x11,0x12,0x3e,0x3f].map(category=>{
      itemRecord.bytes[0x11]=category;
      return nativeItemCategoryClass(itemRecord);
    })).toEqual([8,9,9,10]);
    itemRecord.bytes[0x11]=3;
    expect(nativeItemDualFlag(itemRecord)).toBe(true);
    itemRecord.bytes[0x11]=4;
    expect(nativeItemDualFlag(itemRecord)).toBe(false);
    const record={bytes:new Uint8Array(16)};
    record.bytes[5]=3;expect(nativeActorBoundedByte05(record)).toBe(3);
    record.bytes[5]=4;expect(nativeActorBoundedByte05(record)).toBe(0);
    expect([0,1,2,3].map(nativeTwoBitCombination)).toEqual([0,2,1,3]);
  });

  it('preserves map and grid geometry',()=>{
    expect(nativeMapCellInBounds(19,31,20,32)).toBe(true);
    expect(nativeMapCellInBounds(20,31,20,32)).toBe(false);
    expect(nativeGridRowCoordinate(0)).toBe(8);
    expect(nativeGridRowCoordinate(7)).toBe(0x50);
    expect(nativeGridColumnCoordinate(8)).toBe(0x40);
    expect(nativeGridRowCoordinateAlt(14)).toBe(0x98);
    expect(nativeGridColumnCoordinateAlt(13)).toBe(0x158);
    expect(nativeRecordPointer3d10(0x1000)).toBe(0x4d10);
    const interpreter={bytes:new Uint8Array(0x120),base:0x1000};
    interpreter.bytes.set([0x00,0x11,0,0],0x0c);
    interpreter.bytes[0x103]=0xa7;
    expect(nativeInterpreterIndexedByte(interpreter,3)).toBe(0xa7);
  });

  it('resets native record offset 0x10 and returns the same record',()=>{
    const record={bytes:new Uint8Array(0x20).fill(0xaa)};
    expect(nativeResetRecord10(record)).toBe(record);
    expect(record.bytes[0x10]).toBe(0);
    expect(record.bytes[0x11]).toBe(0xaa);
  });

  it('preserves terrain, digit and effect family predicates',()=>{
    expect([0x2f,0x30,0x39,0x3a].map(nativeAsciiDigit))
      .toEqual([false,true,true,false]);
    expect([0,2,8,0x18,3].map(nativeTerrainGroupA))
      .toEqual([true,true,true,true,false]);
    expect([0,1,3,0xd,2].map(nativeTerrainGroupB))
      .toEqual([true,true,true,true,false]);
    expect([0,0x15,0x16,0x21,0x26,0x40,0x42].map(nativeEffectFamilyMask))
      .toEqual([true,true,false,true,true,true,false]);
  });

  it('preserves direct arithmetic, pointer, and indexed accessors',()=>{
    const record={bytes:new Uint8Array(0x200),base:0x1000};
    record.bytes.set([7,0,0,0],0x24);
    record.bytes.set([6,0,0,0],0x28);
    expect(nativeProduct2428(record)).toBe(42);
    record.bytes[0x11+3]=0x31;record.bytes[2+3]=0x32;record.bytes[9+3]=0x33;
    expect(nativeActorIndexedByte11(record,3)).toBe(0x31);
    expect(nativeActorIndexedByte02(record,3)).toBe(0x32);
    expect(nativeActorIndexedByte09(record,3)).toBe(0x33);
    record.bytes.set([1,0,0,0]);
    expect(nativePointerFirstDwordEqualsOne(record)).toBe(true);
    expect(nativeItemRecordIndex(0x004a1b68+3*0x48)).toBe(3);
    record.bytes[0x12]=5;expect(nativeActorPercentByte12(record)).toBe(500);

    record.bytes.set([0x00,0x11,0,0],0x20);
    record.bytes.set([0x20,0,0,0],0x30);
    record.bytes.set([3,0,0,0],4);
    record.bytes.set([0x78,0x56,0x34,0x12],0x12c);
    expect(nativeInterpreterArrayDword(record)).toBe(0x12345678);
    record.bytes.set([0x58,0,0,0],0x120);
    expect(nativeInterpreterArrayLength(record)).toBe(14);

    expect(nativeConfigRecordPointer2044(0x1000,2)).toBe(0x30c4);
    record.bytes[0x10]=0b1010;
    expect(nativeConfigBit10Clear(record,2)).toBe(true);
    expect(nativeConfigBit10Clear(record,3)).toBe(false);
    expect(nativeTerrainRecordPointer(0x10002)).toBe(0x0048b920+2*9);
    expect(nativeIndexEqualsZero(0)).toBe(true);
    expect(nativeIndexEqualsZero(1)).toBe(false);
    expect(nativeRosterRecordPointer(3)).toBe(0x0049cf68+3*0x40);
    expect(nativePackedWordShift3(0x1238)).toBe(0x247);
    record.bytes.set([0x34,0x12]);
    expect(nativePointerWord00(record)).toBe(0x1234);
    record.bytes.set([0x78,0x56,0x34,0x12],0x10);
    record.bytes.set([3,0,0,0],0x2a);
    record.bytes.set([2,0,0,0],0x2e);
    expect(nativeMapRecordOffset(record)).toBe(0x12345678+(2*0x14+3)*0xc00);
    record.bytes[0x1e+2]=0x41;record.bytes[2]=0x42;
    expect(nativeActorIndexedByte1e(record,2)).toBe(0x41);
    expect(nativeActorIndexedByte00(record,2)).toBe(0x42);
    expect(nativeSceneGlobalPointer()).toBe(0x004b0758);
  });

  it('preserves UI direct accessors and fixed class names',()=>{
    const record={bytes:new Uint8Array(0x200),base:0x1000};
    record.bytes.set([4,0,0,0],0x108);
    record.bytes.set([6,0,0,0],0x10c);
    expect(nativeBattleAtOrAboveTwoThirds(record)).toBe(true);
    record.bytes.set([3,0,0,0],0x108);
    expect(nativeBattleAtOrAboveTwoThirds(record)).toBe(false);
    expect(nativeGridCellOffset(14)).toBe(0x12d);

    record.bytes.set([0x00,0x11,0,0],0);
    record.bytes.set([0x11,0x22,0x33,0x44],0x100+2*4);
    expect(nativePointerArrayDword(record,2)).toBe(0x44332211);
    expect(nativeWindowPointer508(0x1000)).toBe(0x1508);
    expect(nativeWindowPointer50c(0x1000)).toBe(0x150c);
    expect(nativeSubclassWindowClassName()).toBe('SUBCLASS_WND');
    expect(nativeHeaderControlClassName()).toBe('HEADER_CTRL');
    record.bytes[8+3]=0x51;record.bytes[0x18+3]=0x52;record.bytes[0x16]=1;
    expect(nativeWindowIndexedByte08(record,0x103)).toBe(0x51);
    expect(nativeWindowIndexedByte18(record,0x103)).toBe(0x52);
    expect(nativeSignedNonNegative(0)).toBe(true);
    expect(nativeSignedNonNegative(-1)).toBe(false);
    expect(nativeActorByte16NonZero(record)).toBe(true);
    expect(nativeGdrvControlClassName()).toBe('GDRV_CTRL');
    expect(nativeToolbarClassName()).toBe('TOOLBAR');
  });

  it('preserves the remaining identity and word-pair wrappers',()=>{
    const value={marker:1};
    expect(nativeIdentityRecord425(value)).toBe(value);
    expect(nativeIdentityValue44f940(value)).toBe(value);
    expect(nativeIdentityRecord04(value)).toBe(value);
    expect(nativeIdentityRecord2cb(value)).toBe(value);
    expect(nativeMapDimensionIdentity()).toBeUndefined();
    const record={bytes:Uint8Array.from([1,2,3,4])};
    expect(nativeResetRecordWordPair(record)).toBe(record);
    expect([...record.bytes]).toEqual([0xff,0xff,3,4]);
    const left={bytes:Uint8Array.from([0x34,0x12])};
    const right={bytes:Uint8Array.from([0x78,0x56])};
    expect(nativeCompareRecordFirstWords(0,1,[left,right])).toBe(-0x4444);
    expect(nativeIdentityValue418aa0(value)).toBe(value);
  });
});
