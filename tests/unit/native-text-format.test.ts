import {expect,it} from 'vitest';
import {
  nativeFormatText,nativeFormatTextVarargs,nativeParseDecimal
} from '../../src/native/functions/textFormat';

const bytes=(value:string)=>Uint8Array.from(value,character=>character.charCodeAt(0));
const text=(value:Uint8Array)=>String.fromCharCode(...value);

it('parses native decimal width and precision prefixes',()=>{
  expect(nativeParseDecimal(bytes('039.5'),0)).toEqual({value:39,offset:3});
  expect(nativeParseDecimal(bytes('x12'),0)).toEqual({value:0,offset:0});
});

it('preserves native C/D/U/S padding and conversion semantics',()=>{
  expect(text(nativeFormatText(
    bytes('HP %d / %03u %s %% %-4c!'),
    [7,42,bytes('x'),0x41]
  ))).toBe('HP 7 / 042 x % A   !');
  expect(text(nativeFormatText(bytes('%d %u'),[-12,-1])))
    .toBe('-12 4294967295');
  expect(text(nativeFormatText(bytes('%.2s'),[bytes('ABCD')])))
    .toBe('AB');
});

it('keeps the 0x40FAA0 varargs entry on the same byte formatter',()=>{
  expect(nativeFormatTextVarargs(
    bytes('%04d'),[17]
  )).toEqual(bytes('0017'));
});
