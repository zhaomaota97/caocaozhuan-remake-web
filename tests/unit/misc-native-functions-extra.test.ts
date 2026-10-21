import {describe,expect,it} from 'vitest';
import {
  nativeAsciiDigit,nativeActorBoundedByte05,nativeEffectFamilyMask,
  nativeGridColumnCoordinate,nativeGridColumnCoordinateAlt,
  nativeGridRowCoordinate,nativeGridRowCoordinateAlt,
  nativeIndexedResourceBase,nativeItemCategoryClass,nativeItemDefinitionIdentity,
  nativeItemDefinitionPointer,nativeItemDualFlag,nativeMapCellInBounds,
  nativeRecordPointer3d10,nativeTerrainGroupA,nativeTerrainGroupB,
  nativeTwoBitCombination
} from '../../src/native/functions/miscNativeFunctions';

describe('additional misc native functions',()=>{
  it('preserves item and actor utility rules',()=>{
    expect([0,3,4].map(nativeIndexedResourceBase)).toEqual([0x1abc0,0x1abc0,0xffffffff]);
    expect(nativeItemDefinitionPointer(0)).toBe(0x004a1140);
    expect(nativeItemDefinitionPointer(0x68)).toBe(0);
    expect(nativeItemDefinitionIdentity(1)).toBe(0x004a1159);
    expect([0x11,0x12,0x3e,0x3f].map(nativeItemCategoryClass)).toEqual([8,9,9,10]);
    expect(nativeItemDualFlag(1,3)).toBe(true);
    expect(nativeItemDualFlag(2,3)).toBe(false);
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
});
