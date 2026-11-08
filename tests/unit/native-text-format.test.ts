import {expect,it} from 'vitest';
import {
  nativeAppendLegacyDecimal,nativeAppendLegacyWideDecimal,
  nativeFormatLegacyMessage,nativeFormatLegacyMessageEntry,
  nativeFormatSignedDecimal,nativeSignedDecimalDigits,
  nativeUnsignedDecimalDigits,
  nativeParseCInteger,nativeParseFieldWidth,nativeParseLeadingFraction,
  nativeParseLengthModifier,
  nativeParsePrintfFlags,nativeWriteOptionalCharacter,
  nativeWritePaddedText,
  nativeFormatText,nativeFormatTextVarargs,
  nativeParseDecimal
} from '../../src/native/functions/textFormat';
import {createNativeTextState} from '../../src/native/functions/textState';

const bytes=(value:string)=>Uint8Array.from(value,character=>character.charCodeAt(0));
const text=(value:Uint8Array)=>String.fromCharCode(...value);

it('preserves signed and unsigned 0x40E499/0x40E501 digit recursion',()=>{
  const signed:number[]=[];
  expect(nativeSignedDecimalDigits(signed,123)).toBe(3);
  expect(text(Uint8Array.from(signed))).toBe('123');
  const negative:number[]=[];
  expect(nativeSignedDecimalDigits(negative,-1)).toBe(1);
  expect(negative).toEqual([0x2f]);
  const unsigned:number[]=[];
  expect(nativeUnsignedDecimalDigits(unsigned,-1)).toBe(10);
  expect(text(Uint8Array.from(unsigned))).toBe('4294967295');
});

it('formats 0x4693CD signed decimal text',()=>{
  expect(nativeFormatSignedDecimal(0)).toBe('');
  expect(nativeFormatSignedDecimal(-7)).toBe('-7');
  expect(nativeFormatSignedDecimal(7)).toBe('+7');
});

it('parses C integer bases and leading decimal fractions',()=>{
  expect(nativeParseCInteger(bytes('123'))).toBe(123);
  expect(nativeParseCInteger(bytes('-42'))).toBe(-42);
  expect(nativeParseCInteger(bytes('+7'))).toBe(7);
  expect(nativeParseCInteger(bytes('010'))).toBe(8);
  expect(nativeParseCInteger(bytes('0x1f'))).toBe(31);
  const cursor={offset:0};
  expect(nativeParseLeadingFraction(bytes('.123x'),cursor)).toBe(123);
  expect(cursor.offset).toBe(4);
  const unchanged={offset:1};
  expect(nativeParseLeadingFraction(bytes('x123'),unchanged)).toBe(0);
  expect(unchanged.offset).toBe(1);
});

it('preserves the 0x47FD40/DFF/DA3 printf parser order',()=>{
  const cursor={offset:0};
  expect(nativeParsePrintfFlags(bytes('#+x'),cursor)).toBe(0x12);
  expect(cursor.offset).toBe(2);
  expect(nativeParsePrintfFlags(bytes('0-'),{offset:0})).toBe(1);
  const length={offset:0};
  expect(nativeParseLengthModifier(bytes('N'),length)).toBe(3);
  expect(length.offset).toBe(1);
  expect(nativeParseLengthModifier(bytes('h'),{offset:0})).toBe(0);
  expect(nativeParseFieldWidth(bytes('*7'),{offset:0})).toBe(-1);
  expect(nativeParseFieldWidth(bytes('123x'),{offset:0})).toBe(123);
});

it('preserves 0x47FE3C/FE77 text writer callbacks',()=>{
  const output:number[]=[];
  expect(nativeWritePaddedText(
    value=>output.push(value),bytes('ab'),3
  )).toBe(5);
  expect(output).toEqual([0x30,0x30,0x30,0x61,0x62]);
  output.length=0;
  expect(nativeWriteOptionalCharacter(value=>output.push(value),0,0,0))
    .toBe(0);
  expect(nativeWriteOptionalCharacter(value=>output.push(value),65,0x20,7))
    .toBe(2);
  expect(output).toEqual([65,0x5f]);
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
  expect(text(nativeFormatText(
    bytes('%5.2s|%.0s|%5q'),[bytes('ABCD'),bytes('AB'),0]
  ))).toBe(' AB||q');
  expect(text(nativeFormatText(
    bytes('%s'),[Uint8Array.of(0x41,0x42,0,0x43,0x44)]
  ))).toBe('AB');
  expect(text(nativeFormatText(
    bytes('%s'),[bytes('ABCDEFGH')]
  ))).toBe('ABCDEF');
  expect(text(nativeFormatText(bytes('%ld %lu'),[-12,-1])))
    .toBe('-12 /');
});

it('keeps the 0x40FAA0 varargs entry on the same byte formatter',()=>{
  expect(nativeFormatTextVarargs(
    bytes('%04d'),[17]
  )).toEqual(bytes('0017'));
});

it('preserves 0x40E56B output failure and 0x40FAA0 frame order',()=>{
  const calls:string[]=[];
  let written=0;
  const output=nativeFormatTextVarargs(
    bytes('AB%dCD'),[7],{
      begin:()=>calls.push('begin'),
      write:value=>{
        calls.push(`write:${value}`);
        written++;
        return written===4?1:0;
      },
      end:()=>calls.push('end')
    }
  );
  expect(text(output)).toBe('AB7');
  expect(calls).toEqual([
    'begin','write:65','write:66','write:55','write:67','end'
  ]);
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

it('forwards the 0x42F422 legacy formatter entry',()=>{
  const state=createNativeTextState(0x400);
  expect(text(nativeFormatLegacyMessageEntry(
    state,bytes('A%2s:%3u'),[bytes('BC'),7]
  ).slice(0,7))).toBe('ABC:  7');
});
