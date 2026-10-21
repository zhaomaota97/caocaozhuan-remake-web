import {expect,it} from 'vitest';
import glyphs from '../../data/mappings/native-digit-glyphs.json';
import {
  NATIVE_DIGIT_HEIGHT,NATIVE_DIGIT_WIDTH,nativeDigitGlyph
} from '../../src/native/functions/font';

it('exposes the ten native 8x16 digit masks from 0x48B2A8',()=>{
  expect(NATIVE_DIGIT_WIDTH).toBe(8);
  expect(NATIVE_DIGIT_HEIGHT).toBe(16);
  expect(glyphs.nativeAddress).toBe('0x0048B2A8');
  expect(glyphs.masksHex).toHaveLength(10*16*2);
  for(let code=0x30;code<=0x39;code++){
    const glyph=nativeDigitGlyph(code);
    expect(glyph).toHaveLength(16);
    expect([...glyph!]).toEqual(
      [...Uint8Array.from(
        glyphs.masksHex.slice((code-0x30)*32,(code-0x30+1)*32)
          .match(/../g)!.map(value=>Number.parseInt(value,16))
      )]
    );
  }
  expect(nativeDigitGlyph(0x2f)).toBeUndefined();
  expect(nativeDigitGlyph(0x3a)).toBeUndefined();
});

it('preserves the first and last native digit row patterns',()=>{
  expect([...nativeDigitGlyph(0x30)!]).toEqual([
    0x00,0x3c,0x66,0x66,0x66,0x66,0x66,0x66,
    0x66,0x66,0x66,0x66,0x66,0x66,0x3c,0x00
  ]);
  expect([...nativeDigitGlyph(0x39)!].slice(-4)).toEqual([
    0x66,0x24,0x18,0x00
  ]);
});
