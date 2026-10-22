import {expect,it} from 'vitest';
import {
  nativeAppendLegacyDecimal,nativeAppendLegacyWideDecimal,
  nativeFormatLegacyMessage,nativeFormatSignedDecimal,
  nativeFormatText,nativeFormatTextVarargs,
  nativeParseDecimal
} from '../../src/native/functions/textFormat';
import {createNativeTextState} from '../../src/native/functions/textState';

const bytes=(value:string)=>Uint8Array.from(value,character=>character.charCodeAt(0));
const text=(value:Uint8Array)=>String.fromCharCode(...value);

it('formats 0x4693CD signed decimal text',()=>{
  expect(nativeFormatSignedDecimal(0)).toBe('');
  expect(nativeFormatSignedDecimal(-7)).toBe('-7');
  expect(nativeFormatSignedDecimal(7)).toBe('+7');
});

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

it('preserves 0x42F090/42F114 appended decimal forms',()=>{
  const ascii=new Uint8Array(12);
  nativeAppendLegacyDecimal(ascii,4294967295);
  expect(text(ascii)).toBe('4294967295\0\0');
  const wide=new Uint8Array(24);
  nativeAppendLegacyWideDecimal(wide,120);
  expect([...wide.slice(0,7)]).toEqual([
    0xa2,0xb0,0xa2,0xb1,0xa2,0xaf,0
  ]);
});

it('preserves the legacy %s/%u/%w formatter and unknown percent branch',()=>{
  const state=createNativeTextState(0x400);
  const output=nativeFormatLegacyMessage(
    state,bytes('A%2s:%3u:%2w:%%:%x'),
    [bytes('BC'),7,12]
  );
  expect([...output.slice(0,15)]).toEqual([
    0x41,0x42,0x43,0x3a,0x20,0x20,0x37,0x3a,
    0xa2,0xb0,0xa2,0xb1,0x3a,0x3a,0
  ]);
});
