import {expect,it} from 'vitest';
import {nativeCompareEffectRecordField} from '../../src/native/functions/effects';

it('compares 0x4653A9 effect records by index, +0x0F and +0x0E',()=>{
  const records=[
    {bytes:Uint8Array.from({length:0x46},()=>0)},
    {bytes:Uint8Array.from({length:0x46},()=>0)}
  ];
  records[0]!.bytes[0x0f]=9;
  records[1]!.bytes[0x0f]=4;
  records[0]!.bytes[0x0e]=2;
  records[1]!.bytes[0x0e]=7;
  expect(nativeCompareEffectRecordField(records,7,3,0)).toBe(4);
  expect(nativeCompareEffectRecordField(records,0,1,1)).toBe(5);
  expect(nativeCompareEffectRecordField(records,0,1,2)).toBe(-5);
  expect(nativeCompareEffectRecordField(records,0,1,3)).toBe(0);
});
