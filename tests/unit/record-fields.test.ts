import {describe,expect,it} from 'vitest';
import * as fields from '../../src/native/functions/recordFields';
import type {NativeRecord} from '../../src/native/functions/recordFields';
import {nativeFunction} from '../../src/native/registry';

type ByteGetter=(record:NativeRecord)=>number;
type WordGetter=(record:NativeRecord)=>number;
type DwordGetter=(record:NativeRecord)=>number;

it('pins the native +0x27 and +0x29 unit getter identities',()=>{
  const record={bytes:new Uint8Array(0x40)};
  record.bytes[0x27]=27;
  record.bytes[0x29]=29;
  expect(fields.nativeUnitByte27(record)).toBe(27);
  expect(fields.nativeUnitByte29(record)).toBe(29);
  expect(nativeFunction('0x004327A0')?.name).toBe('FUN_004327a0');
  expect(nativeFunction('0x004327C0')?.name).toBe('FUN_004327c0');
});

const byteGetters:[ByteGetter,number][]=[
  [fields.nativeActorByte2c,0x2c],[fields.nativeActorByte2d,0x2d],
  [fields.nativeCharacterByte14,0x14],[fields.nativeCharacterByte11,0x11],
  [fields.nativeCharacterByte06,0x06],[fields.nativeConfigByte26,0x26],
  [fields.nativeConfigByte12,0x12],[fields.nativeCharacterByte2a,0x2a],
  [fields.nativeCharacterByte07,0x07],[fields.nativeConfigByte04,0x04],
  [fields.nativeConfigByte05,0x05],[fields.nativeConfigByte08,0x08],
  [fields.nativeConfigByte10,0x10],[fields.nativeMenuByte15,0x15],
  [fields.nativeMenuByte16,0x16],[fields.nativeMenuByte17,0x17],
  [fields.nativeMenuByte18,0x18],[fields.nativeMenuByte19,0x19],
  [fields.nativeMenuByte1a,0x1a],[fields.nativeMenuByte1b,0x1b],
  [fields.nativeMenuByte1c,0x1c],[fields.nativeMenuByte1e,0x1e],
  [fields.nativeEffectByte1d,0x1d],[fields.nativeUiRecordByte02,2],
  [fields.nativeUnitByte27,0x27],[fields.nativeUnitByte29,0x29],
  [fields.nativeBattleByte0f,0x0f],[fields.nativeSceneByte01,1],
  [fields.nativeSceneByte28,0x28],[fields.nativeUiRecordByte09,9],
  [fields.nativeCharacterByte18,0x18],[fields.nativeSceneByte3d0e,0x3d0e],
  [fields.nativeDialogByte1b6f,0x1b6f],[fields.nativeWindowByte13,0x13]
];

const wordGetters:[WordGetter,number][]=[
  [fields.nativeCharacterWord28,0x28],[fields.nativeCharacterWord30,0x30],
  [fields.nativeUiWord00,0],[fields.nativeUiWord02,2],
  [fields.nativeUiWord04,4],[fields.nativeUiWord3a,0x3a],
  [fields.nativeUiWord0a,0x0a],[fields.nativeUiWord0c,0x0c],
  [fields.nativeUiWord26,0x26],[fields.nativeUiWord06,6],
  [fields.nativeUiWord08,8],[fields.nativeUiWord2e,0x2e],
  [fields.nativeUiWord3c,0x3c],[fields.nativeUiWord0e,0x0e],
  [fields.nativeUiWord2c,0x2c],[fields.nativeConfigWord02,0x02],
  [fields.nativeCharacterWord3d06,0x3d06]
];

const dwordGetters:[DwordGetter,number][]=[
  [fields.nativeConfigDword0c,0x0c],[fields.nativeInterpreterDword28,0x28],
  [fields.nativeInterpreterDword2c,0x2c],[fields.nativeInterpreterDword24,0x24],
  [fields.nativeCharacterDword04,4],[fields.nativeEffectDword18,0x18],
  [fields.nativeEffectDword1c,0x1c],[fields.nativeEffectDword0c,0x0c],
  [fields.nativeSceneDword08,8],[fields.nativeDialogDword3c,0x3c],
  [fields.nativeDialogDword40,0x40],[fields.nativeDialogDword50,0x50],
  [fields.nativeDialogDword04,4],[fields.nativeDialogDword08,8],
  [fields.nativeDialogDword0c,0x0c],[fields.nativeDialogDword10,0x10],
  [fields.nativeDialogDword14,0x14],[fields.nativeDialogDword18,0x18],
  [fields.nativeDialogDword1c,0x1c],[fields.nativeDialogDword20,0x20],
  [fields.nativeDialogDword24,0x24],[fields.nativeDialogDword28,0x28],
  [fields.nativeDialogDword2c,0x2c],[fields.nativeDialogDword30,0x30],
  [fields.nativeDialogDword34,0x34],[fields.nativeDialogDword38,0x38],
  [fields.nativeConfigDword10c,0x10c],[fields.nativeRuntimeDword0x2038,0x2038],
  [fields.nativeRuntimeDword0x203c,0x203c],[fields.nativeSceneDword520,0x520],
  [fields.nativeDialogDword04b,0x04],[fields.nativeDialogDword08b,0x08],
  [fields.nativeDialogDword64,0x64],[fields.nativeDialogDword04c,0x04],
  [fields.nativeWindowDword14,0x14],[fields.nativeWindowDword10,0x10],
  [fields.nativeWindowDword20,0x20],[fields.nativeWindowDword18,0x18],
  [fields.nativeStreamDword18,0x18],[fields.nativeStreamDword1c,0x1c],
  [fields.nativeStreamDword20,0x20]
];

type ByteSetter=(record:NativeRecord,value:number)=>number;
type WordSetter=(record:NativeRecord,value:number)=>number;
type DwordSetter=(record:NativeRecord,value:number)=>number;

const byteSetters:[ByteSetter,number][]=[
  [fields.nativeConfigSetByte02,0x02],[fields.nativeConfigSetByte04,0x04],
  [fields.nativeConfigSetByte11,0x11],[fields.nativeConfigSetByte07,0x07],
  [fields.nativeConfigSetByte10b,0x10],[fields.nativeMenuSetByte15,0x15],
  [fields.nativeMenuSetByte16,0x16],[fields.nativeMenuSetByte17,0x17],
  [fields.nativeMenuSetByte21,0x21],[fields.nativeMenuSetByte22,0x22],
  [fields.nativeMenuSetByte23,0x23],[fields.nativeMenuSetByte25,0x25],
  [fields.nativeMenuSetByte24,0x24],[fields.nativeConfigSetByte05b,0x05],
  [fields.nativeActorSetByte29,0x29],[fields.nativeActorSetClass0c,0x0c],
  [fields.nativeActorSetMirror08,0x08],[fields.nativeActorSetByte27,0x27],
  [fields.nativeActorSetByte28,0x28],[fields.nativeDialogSetByte61,0x61],
  [fields.nativeDialogSetByte18,0x18],[fields.nativeDialogSetByte19,0x19],
  [fields.nativeDialogSetByte1a,0x1a],[fields.nativeDialogSetByte1b,0x1b],
  [fields.nativeDialogSetByte1c,0x1c],[fields.nativeDialogSetByte1d,0x1d],
  [fields.nativeDialogSetByte04,0x04]
];

const wordSetters:[WordSetter,number][]=[
  [fields.nativeConfigSetWord02,0x02],[fields.nativeUiSetWord08,0x08],
  [fields.nativeUiSetWord0c,0x0c],[fields.nativeUiSetWord16,0x16],
  [fields.nativeUiSetWord18,0x18],[fields.nativeUiSetWord02,0x02],
  [fields.nativeUiSetWord3a,0x3a],[fields.nativeUiSetWord1a,0x1a],
  [fields.nativeUiSetWord0a,0x0a],[fields.nativeUiSetWord0e,0x0e],
  [fields.nativeUiSetWord26,0x26],[fields.nativeUiSetWord04,0x04],
  [fields.nativeUiSetWord06,0x06],
  [fields.nativeUiSetWord3c,0x3c],
  [fields.nativeUiSetWord3e,0x3e],[fields.nativeUiSetWord2c,0x2c],
  [fields.nativeUiSetWord2e,0x2e],[fields.nativeUiSetWord30,0x30]
];

const dwordSetters:[DwordSetter,number][]=[
  [fields.nativePresentationSetDword20,0x20],
  [fields.nativePresentationSetDword34,0x34],
  [fields.nativePresentationSetDword38,0x38],
  [fields.nativeRuntimeSetDword2038,0x2038],
  [fields.nativeRuntimeSetDword203c,0x203c],
  [fields.nativePresentationSetDword38b,0x38],
  [fields.nativeOuterSetDword68,0x68],
  [fields.nativeOuterSetDword38,0x38],
  [fields.nativeOuterSetDword40,0x40],
  [fields.nativeBattleSetDword34,0x34],
  [fields.nativeBattleSetDword3c,0x3c],
  [fields.nativeSceneSetDword04,0x04],
  [fields.nativeDialogSetDword64,0x64],
  [fields.nativeDialogSetDword50,0x50],
  [fields.nativeDialogSetDword1b78,0x1b78],
  [fields.nativeDialogSetDword04b,0x04],
  [fields.nativeDialogSetDword08b,0x08],
  [fields.nativeDialogSetDword0c,0x0c],
  [fields.nativeDialogSetDword10,0x10],
  [fields.nativeDialogSetDword14,0x14],
  [fields.nativeDialogSetDword18,0x18],
  [fields.nativeDialogSetDword1c,0x1c],
  [fields.nativeDialogSetDword20,0x20],
  [fields.nativeDialogSetDword24,0x24],
  [fields.nativeDialogSetDword28,0x28],
  [fields.nativeDialogSetDword2c,0x2c],
  [fields.nativeDialogSetDword30,0x30],
  [fields.nativeDialogSetDword34,0x34],
  [fields.nativeDialogSetDword38,0x38],
  [fields.nativePresentationSetDword0c,0x0c]
];

function record():NativeRecord{
  return {bytes:new Uint8Array(0x4000)};
}

describe('direct native record field ports',()=>{
  it('sets and clears native configuration bits 0 through 3',()=>{
    const value=record();
    value.bytes[0x10]=0xf0;
    fields.nativeSetConfigBits0Through3(value);
    expect(value.bytes[0x10]).toBe(0xff);
    fields.nativeClearConfigBits0Through3(value);
    expect(value.bytes[0x10]).toBe(0xf0);
  });

  it('copies and writes native words at explicit record offsets',()=>{
    const source={bytes:Uint8Array.from([0x10,0x20,0x30,0x40])};
    const destination={bytes:new Uint8Array(4)};
    fields.nativeWriteRecordWord(destination,1,source.bytes[2],source.bytes[3]);
    expect([...destination.bytes]).toEqual([0,0x30,0x40,0]);
    fields.nativeCopyRecordWord(destination,0,source,0);
    fields.nativeClearRecordDword(destination,0);
    expect([...destination.bytes]).toEqual([0,0,0,0]);
  });

  it('reads every registered byte, word, and dword offset',()=>{
    const value=record();
    for(const [read,offset] of byteGetters){
      value.bytes[offset]=(offset+0x31)&255;
      expect(read(value),`byte +0x${offset.toString(16)}`).toBe((offset+0x31)&255);
    }
    for(const [read,offset] of wordGetters){
      value.bytes[offset]=0x34;value.bytes[offset+1]=0x12;
      expect(read(value),`word +0x${offset.toString(16)}`).toBe(0x1234);
    }
    for(const [read,offset] of dwordGetters){
      value.bytes.set([0x78,0x56,0x34,0x12],offset);
      expect(read(value),`dword +0x${offset.toString(16)}`).toBe(0x12345678);
    }
  });

  it('writes the native fixed-offset fields',()=>{
    const value=record();
    expect(fields.nativeClampActorHp(value,50,70)).toBe(50);
    expect(new DataView(value.bytes.buffer).getUint32(0x10,true)).toBe(50);
    expect(fields.nativeClampActorHp(value,50,30)).toBe(30);
    expect(fields.nativeClampActorMp(value,20,35)).toBe(20);
    expect(fields.nativeClampActorMp(value,20,7)).toBe(7);
    expect(new DataView(value.bytes.buffer).getUint32(0x14,true)).toBe(7);
    expect(fields.nativeUnitSetFirstWord(value,0x12345)).toBe(0x2345);
    expect(fields.nativeUnitSetByte0f(value,0x123)).toBe(0x23);
    expect(fields.nativeConfigSetByte00(value,0x45)).toBe(0x45);
    expect(fields.nativeConfigSetByte01(value,0x67)).toBe(0x67);
    expect(fields.nativeConfigSetByte2a(value,0x89)).toBe(0x89);
    expect(fields.nativeConfigSetByte2b(value,0xab)).toBe(0xab);
    expect(fields.nativeConfigSetByte2c(value,0xcd)).toBe(0xcd);
    expect(Array.from(value.bytes.slice(0,2))).toEqual([0x45,0x67]);
    expect(Array.from(value.bytes.slice(0x0f,0x10))).toEqual([0x23]);
    expect(Array.from(value.bytes.slice(0x2a,0x2d))).toEqual([0x89,0xab,0xcd]);
    for(const [write,offset] of byteSetters){
      const expected=(offset+0x47)&255;
      expect(write(value,expected),`byte +0x${offset.toString(16)}`).toBe(expected);
      expect(value.bytes[offset],`byte +0x${offset.toString(16)}`).toBe(expected);
    }
    for(const [write,offset] of wordSetters){
      expect(write(value,0x1357),`word +0x${offset.toString(16)}`).toBe(0x1357);
      expect([...value.bytes.slice(offset,offset+2)]).toEqual([0x57,0x13]);
    }
    fields.nativeUiSetWord1e(value,0x1357,0x2468);
    fields.nativeUiSetWord22(value,0x3579,0x468a);
    expect([...value.bytes.slice(0x1e,0x26)]).toEqual([
      0x57,0x13,0x68,0x24,0x79,0x35,0x8a,0x46
    ]);
    for(const [write,offset] of dwordSetters){
      expect(write(value,0x89abcdef),`dword +0x${offset.toString(16)}`).toBe(0x89abcdef);
      expect([...value.bytes.slice(offset,offset+4)]).toEqual([0xef,0xcd,0xab,0x89]);
    }
  });

  it('preserves masks, predicates, and fixed arithmetic',()=>{
    expect(fields.nativeUnitClearSelectorBits(0xffffffff)).toBe(0xffff0fff);
    expect(fields.nativeRosterIdentityMask(0xffff)).toBe(0x0fff);
    expect(fields.nativeRosterHighSelectorMask(0xffff)).toBe(0xf000);
    expect([2,3,4,5].map(fields.nativeCategory3To4)).toEqual([false,true,true,false]);
    expect([6,7,10,11,13,14].map(fields.nativeActionKey7To10Or13))
      .toEqual([false,true,true,false,true,false]);
    expect([0x26,0x27,0x2b,0x2c].map(fields.nativeCategory27To2b))
      .toEqual([false,true,true,false]);
    expect([0x2b,0x2c,0x2d,0x2e].map(fields.nativeCategory2cTo2d))
      .toEqual([false,true,true,false]);
    expect([0x26,0x27,0x39,0x3a].map(fields.nativeBattleCategory))
      .toEqual([2,3,3,2]);
    expect(fields.nativeRoundUpMultiple(4,9)).toBe(12);
    expect(fields.nativeRoundUpMultiple(4,12)).toBe(12);
  });

  it('preserves native bit, timer, cursor, and copy side effects',()=>{
    const value=record();
    value.bytes[5]=7;
    expect(fields.nativeIncrementActorByte05(value)).toBe(0);
    value.bytes[0x0d]=0xff;fields.nativeClearActorFlag0d(value,0x81);
    expect(value.bytes[0x0d]).toBe(0x7e);
    value.bytes[0x1e]=0xff;fields.nativeClearStatusMask1e(value,0x12);
    expect(value.bytes[0x1e]).toBe(0xed);
    fields.nativeSetConfigBit10(value,3);
    expect(value.bytes[0x10]).toBe(8);
    fields.nativeClearConfigBit10(value,3);
    expect(value.bytes[0x10]).toBe(0);
    value.bytes[0x78]=5;fields.nativeClearUiByte78(value);
    value.bytes[0x6c]=0;value.bytes[0x6d]=0;
    fields.nativeInitDialogByte6c(value);fields.nativeInitDialogByte6d(value);
    expect([value.bytes[0x78],value.bytes[0x6c],value.bytes[0x6d]]).toEqual([0,0xff,0xff]);
    value.bytes.set([0x78,0x56,0x34,0x12],0x14);fields.nativeClearDword14(value);
    expect([...value.bytes.slice(0x14,0x18)]).toEqual([0,0,0,0]);
    value.bytes.set([1,0,0,0],4);value.bytes.set([2,0,0,0],8);
    fields.nativeCopyDialogPosition(value);
    expect([...value.bytes.slice(0x48,0x4c)]).toEqual([1,0,0,0]);
    expect([...value.bytes.slice(0x4c,0x50)]).toEqual([2,0,0,0]);
    value.bytes.set([3,0,0,0],0x2c);
    expect(fields.nativeDecrementTimer2c(value)).toBe(2);
    expect(fields.nativeDecrementTimer2c(value)).toBe(1);
    value.bytes.set([1,0,0,0],8);value.bytes.set([2,0,0,0],0x0c);
    fields.nativeAddCursorDelta(value,-1);
    expect(fields.nativeSceneDword08(value)).toBe(0);
    expect(fields.nativeConfigDword0c(value)).toBe(1);
  });

  it('initializes and resets native actor/window records',()=>{
    const value=record();
    fields.nativeRuntimeSetByte3d0e(value,0xab);
    expect(value.bytes[0x3d0e]).toBe(0xab);
    expect(fields.nativeResetActorRecord(value,7)).toBe(1);
    expect([...value.bytes.slice(0,9)]).toEqual([0xff,0xff,0,0,7,0,0xff,0xff,0xff]);
    expect(value.bytes[0x0c]).toBe(0);
    expect(value.bytes[0x0d]).toBe(0);
    expect(value.bytes[0x0e]).toBe(0);
    expect([...value.bytes.slice(0x20,0x24)]).toEqual([1,0,0,0]);
    fields.nativeInitDwordPairRecord(value,0x12345678,0x9abcdef0);
    expect([...value.bytes.slice(0,12)]).toEqual([
      0,0,0,0,0x78,0x56,0x34,0x12,0xf0,0xde,0xbc,0x9a
    ]);
    fields.nativePresentationSetDword0c(value,0x11223344);
    expect([...value.bytes.slice(0x0c,0x10)]).toEqual([0x44,0x33,0x22,0x11]);
    const terrain=Uint8Array.from({length:18},(_,index)=>index);
    fields.nativeSetUiTerrainPointer(value,1,terrain);
    expect([...value.bytes.slice(0x34,0x38)]).toEqual([0x29,0xb9,0x48,0x00]);
    expect([...value.bytes.slice(0x2a,0x2c)]).toEqual([10,0]);
    const runtimeMode={bytes:new Uint8Array([2])};
    let refreshed=0;
    expect(fields.nativeSetRuntimeWord02(
      value,0x1357,runtimeMode,()=>{refreshed++;}
    )).toBe(0);
    expect([...value.bytes.slice(2,4)]).toEqual([0x57,0x13]);
    expect(refreshed).toBe(1);
    runtimeMode.bytes[0]=1;
    fields.nativeSetRuntimeWord02(value,0x2468,runtimeMode,()=>{refreshed++;});
    expect([...value.bytes.slice(2,4)]).toEqual([0x68,0x24]);
    expect(refreshed).toBe(1);
  });
});
