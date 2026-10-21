import {describe,expect,it} from 'vitest';
import {
  nativeConstantFive,nativeConstantFive410598,nativeConstantOne284bc,
  nativeConstantOne40e3d0,nativeConstantOne4108e9,nativeConstantOne4108fb,
  nativeConstantZero,nativeConstantZero42a4e7,nativeDwordBitTest,
  nativeEffectIdEquals22,nativeIdentity45f710,nativeIncrementByte07,
  nativePointerIsNull,nativePointerSecondDword,nativeSetDialogByte1b6f,
  nativeSetIndexedByte28,nativeSetStatusMask,nativeState28EqualsFive,
  nativeState28EqualsOne,nativeState28EqualsThree,nativeState30EqualsFour,
  nativeState30EqualsSix,nativeState30EqualsTwo,nativeTripleByte2e,
  nativeTripleByte2f,nativeTripleByte30,nativeCancelDialogOwner,
  nativeConfigDerivedByte07,nativeDialogInitByte6c,nativeActorFriendlyByte04,
  nativeIndexedDword38,nativeIndexedDword8c,nativeIndexedFlag38,
  nativeInitTwoWordsFfff,nativeListViewClassName,nativeRosterMaskF000,
  nativeSetBoundedByte24,nativeSetBoundedDword10,nativeSetIndexedDword8c,
  nativeTabControlClassName,nativeUiOpenByte78
} from '../../src/native/functions/miscNativeFunctions';

describe('miscellaneous native functions',()=>{
  it('preserves fixed returns, identity and predicates',()=>{
    expect(nativeConstantFive()).toBe(5);
    expect(nativeConstantFive410598()).toBe(5);
    expect(nativeConstantOne284bc()).toBe(1);
    expect(nativeConstantOne40e3d0()).toBe(1);
    expect(nativeConstantOne4108e9()).toBe(1);
    expect(nativeConstantOne4108fb()).toBe(1);
    expect(nativeConstantZero()).toBe(0);
    expect(nativeConstantZero42a4e7()).toBe(0);
    expect(nativeIdentity45f710('native')).toBe('native');
    expect(nativePointerIsNull(0)).toBe(true);
    expect(nativePointerIsNull(1)).toBe(false);
    expect(nativeState28EqualsOne(1)).toBe(true);
    expect(nativeState28EqualsThree(3)).toBe(true);
    expect(nativeState30EqualsTwo(2)).toBe(true);
    expect(nativeState30EqualsFour(4)).toBe(true);
    expect(nativeState28EqualsFive(5)).toBe(true);
    expect(nativeState30EqualsSix(6)).toBe(true);
    expect(nativeEffectIdEquals22(0x116)).toBe(true);
    expect(nativeDwordBitTest(0x80,0x80)).toBe(true);
    expect(nativePointerSecondDword(0,123)).toBe(0);
    expect(nativePointerSecondDword(1,123)).toBe(123);
  });

  it('preserves indexed byte accessors and writers',()=>{
    const record={bytes:new Uint8Array(0x2000)};
    record.bytes[0x1e]=1;
    expect(nativeSetStatusMask(record,4)).toBe(5);
    record.bytes[7]=0xfe;
    expect(nativeIncrementByte07(record)).toBe(0xff);
    expect(nativeSetDialogByte1b6f(record,0xabcd)).toBe(0xcd);
    record.bytes[0x28+3]=0x44;
    expect(nativeSetIndexedByte28(record,3)).toBe(0x44);
    record.bytes[0x2e+3*3]=0x51;
    record.bytes[0x2f+3*3]=0x52;
    record.bytes[0x30+3*3]=0x53;
    expect(nativeTripleByte2e(record,3)).toBe(0x51);
    expect(nativeTripleByte2f(record,3)).toBe(0x52);
    expect(nativeTripleByte30(record,3)).toBe(0x53);
  });

  it('preserves native constants, predicates and bounded writes',()=>{
    expect(nativeListViewClassName()).toBe('LIST_VIEW');
    expect(nativeTabControlClassName()).toBe('TAB_CTRL');
    expect(nativeCancelDialogOwner()).toBe('RCANCEL_DLG_OWNER');
    const record={bytes:new Uint8Array(0x100)};
    record.bytes[7]=40;expect(nativeConfigDerivedByte07(record)).toBe(20);
    record.bytes[4]=34;expect(nativeActorFriendlyByte04(record)).toBe(true);
    record.bytes[4]=35;expect(nativeActorFriendlyByte04(record)).toBe(false);
    record.bytes[0x78]=1;expect(nativeUiOpenByte78(record)).toBe(true);
    expect(nativeRosterMaskF000(0xffff)).toBe(0xf000);
    expect(nativeIndexedDword38(record,2,0x12345678)).toBe(0x12345678);
    expect(nativeIndexedFlag38(record,2)).toBe(true);
    expect(nativeSetIndexedDword8c(record,1,0x89abcdef)).toBe(0x89abcdef);
    expect(nativeIndexedDword8c(record,1)).toBe(0x89abcdef);
    nativeInitTwoWordsFfff(record);
    expect([...record.bytes.slice(0,4)]).toEqual([0xff,0xff,0xff,0xff]);
    nativeSetBoundedByte24(record,0x3c8);
    expect(record.bytes[0x24]).toBe(0xc8);
    nativeSetBoundedByte24(record,0x3c9);
    expect(record.bytes[0x24]).toBe(0xc8);
    nativeSetBoundedDword10(record,0x7b);
    expect([...record.bytes.slice(0x10,0x14)]).toEqual([0x7b,0,0,0]);
    nativeSetBoundedDword10(record,0xa0);
    expect([...record.bytes.slice(0x10,0x14)]).toEqual([0x7b,0,0,0]);
    expect(nativeDialogInitByte6c(record,0xab)).toBe(0xab);
  });
});
