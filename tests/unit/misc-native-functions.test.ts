import {describe,expect,it} from 'vitest';
import {
  nativeConstantFive,nativeConstantFive410598,nativeConstantOne284bc,
  nativeAtomicExchangeLong,
  nativeConstantOne40e3d0,nativeConstantOne4108e9,nativeConstantOne4108fb,
  nativeConstantOne41947e,
  nativeConstantZero,nativeConstantZero42a4e7,nativeDwordBitTest,
  nativeEffectIdEquals22,nativeIdentity45f710,nativeIncrementByte07,
  nativeIndexedPointerStateSelected,
  nativePointerIsNull,nativePointerSecondDword,nativeSetDialogByte1b6f,
  nativeSetIndexedByte28,nativeSetStatusMask,nativeState28EqualsFive,
  nativeState28EqualsOne,nativeState28EqualsThree,nativeState30EqualsFour,
  nativeState30EqualsSix,nativeState30EqualsTwo,nativeTripleByte2e,
  nativeTripleByte2f,nativeTripleByte30,nativeCancelDialogOwner,
  nativeConfigDerivedByte07,nativeDialogInitByte6c,nativeActorFriendlyByte04,
  nativeIndexedDword38,nativeIndexedDword8c,nativeIndexedFlag38,
  nativeInitTwoWordsFfff,nativeListViewClassName,nativeRosterMaskF000,
  nativeSetBoundedByte24,nativeSetBoundedDword10,nativeSetIndexedDword8c,
  nativeTabControlClassName,nativeUiOpenByte78,nativeReadFirstByte,
  nativeReadFirstDword,nativeReadFirstDwordAlt,nativeReadFirstDwordActor,
  nativeRecordPointer06,nativeRecordPointer08,nativeRecordPointer04,
  nativeRecordPointer44,nativeRecordPointer46,nativeWordAt09,
  nativePixelRowOffset,nativeRecordPointerIndex,nativePointerPositiveValue,
  nativeSetBoundedEffectState,nativeItemGridAttribute,nativeItemTypeNotThree,
  nativeItemTypeLessTwo,nativeConstantZero4758a0,nativeConstantZero47f96c,
  nativeNoop47c29f,nativeNoop47c5a9,nativeNoop47f96b,
  nativeThunk195a0,nativeThunk2b0a0,nativeThunk2b2e9,nativeThunk2b4d0,
  nativeThunk2c450,nativeThunk327e0,nativeThunk449ac0,nativeThunk4fa10,
  nativeThunk55fd0,nativeThunk5f880,nativeThunk5f8bf,nativeThunk7c50e,
  nativeThunk7c638,nativeThunk2b07f,nativeThunk2b2c8,nativeThunk33340,
  nativeThunk35150,nativeThunk35169,nativeThunk449acf
} from '../../src/native/functions/miscNativeFunctions';

describe('miscellaneous native functions',()=>{
  it('preserves fixed returns, identity and predicates',()=>{
    expect(nativeConstantFive()).toBe(5);
    expect(nativeConstantFive410598()).toBe(5);
    expect(nativeConstantOne284bc()).toBe(1);
    expect(nativeConstantOne40e3d0()).toBe(1);
    expect(nativeConstantOne4108e9()).toBe(1);
    expect(nativeConstantOne4108fb()).toBe(1);
    expect(nativeConstantOne41947e()).toBe(1);
    expect(nativeConstantZero()).toBe(0);
    expect(nativeConstantZero42a4e7()).toBe(0);
    expect(nativeConstantZero4758a0()).toBe(0);
    expect(nativeConstantZero47f96c()).toBe(0);
    expect(nativeIdentity45f710('native')).toBe('native');

    const atomic={value:-1};
    expect(nativeAtomicExchangeLong(atomic,0x12345678)).toBe(-1);
    expect(atomic.value).toBe(0x12345678);
    expect(nativeAtomicExchangeLong(atomic,-2)).toBe(0x12345678);
    expect(atomic.value).toBe(-2);

    const records=Array.from({length:3},()=>({bytes:new Uint8Array(0x11)}));
    records[0]!.bytes[0x10]=2;
    records[1]!.bytes[0x10]=3;
    records[2]!.bytes[0x10]=3;
    const selectionState={bytes:Uint8Array.of(3)};
    expect(nativeIndexedPointerStateSelected(
      selectionState,0,{record:index=>records[index]!}
    )).toBe(0);
    expect(nativeIndexedPointerStateSelected(
      selectionState,1,{record:index=>records[index]!}
    )).toBe(1);
    expect(nativeIndexedPointerStateSelected(
      selectionState,2,{record:index=>records[index]!}
    )).toBe(1);
    expect(nativeIndexedPointerStateSelected(
      selectionState,3,{record:index=>records[index]!}
    )).toBe(0);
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

  it('preserves proven no-op thunks',()=>{
    expect(nativeNoop47c29f()).toBeUndefined();
    expect(nativeNoop47c5a9()).toBeUndefined();
    expect(nativeNoop47f96b()).toBeUndefined();
    const thunks=[
      nativeThunk195a0,nativeThunk2b0a0,nativeThunk2b2e9,nativeThunk2b4d0,
      nativeThunk2c450,nativeThunk327e0,nativeThunk449ac0,nativeThunk4fa10,
      nativeThunk55fd0,nativeThunk5f880,nativeThunk5f8bf,nativeThunk7c50e,
      nativeThunk7c638,nativeThunk2b07f,nativeThunk2b2c8,nativeThunk33340,
      nativeThunk35150,nativeThunk35169,nativeThunk449acf
    ];
    for(const thunk of thunks)expect(thunk()).toBeUndefined();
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
    const record={bytes:new Uint8Array(0x2000)};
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
    expect(record.bytes[0x6f]).toBe(0xab);
    expect(record.bytes[0x70]).toBe(0);
  });

  it('preserves pointer, row and item utility functions',()=>{
    const record={bytes:new Uint8Array(64)};
    record.bytes.set([0x78,0x56,0x34,0x12]);
    expect(nativeReadFirstByte(record)).toBe(0x78);
    expect(nativeReadFirstDword(record)).toBe(0x12345678);
    expect(nativeReadFirstDwordAlt(record)).toBe(0x12345678);
    expect(nativeReadFirstDwordActor(record)).toBe(0x12345678);
    expect(nativeRecordPointer06(0x100)).toBe(0x106);
    expect(nativeRecordPointer08(0x100)).toBe(0x108);
    expect(nativeRecordPointer04(0x100)).toBe(0x104);
    expect(nativeRecordPointer44(0x100)).toBe(0x144);
    expect(nativeRecordPointer46(0x100)).toBe(0x146);
    record.bytes[9]=0x34;record.bytes[10]=0x12;
    expect(nativeWordAt09(record)).toBe(0x1234);
    expect(nativePixelRowOffset(16)).toBe(0x81);
    expect(nativeRecordPointerIndex(0x0049cf68+128)).toBe(2);
    expect(nativePointerPositiveValue(0,10)).toBe(false);
    expect(nativePointerPositiveValue(1,10)).toBe(true);
    nativeSetBoundedEffectState(record,7);
    expect(record.bytes[0x0e]).toBe(7);
    nativeSetBoundedEffectState(record,8);
    expect(record.bytes[0x0e]).toBe(7);
    record.bytes[4]=2;record.bytes[0x11]=1;
    const table=Uint8Array.from({length:16},(_,index)=>index+10);
    expect(nativeItemGridAttribute(record,table)).toBe(18);
    expect(nativeItemTypeNotThree(record)).toBe(true);
    expect(nativeItemTypeLessTwo(record)).toBe(true);
    record.bytes[0x11]=0x12;
    expect(nativeItemTypeNotThree(record)).toBe(true);
    expect(nativeItemTypeLessTwo(record)).toBe(false);
    record.bytes[0x11]=0x3f;
    expect(nativeItemTypeNotThree(record)).toBe(false);
  });
});
