import {expect,it} from 'vitest';
import glyphs from '../../data/mappings/native-digit-glyphs.json';
import {
  NATIVE_DIGIT_HEIGHT,NATIVE_DIGIT_WIDTH,nativeDigitGlyph,
  nativeExpandGlyphMask,nativeExpandShadowMask,
  nativeRasterizeDoubleByteGlyph,nativeRasterizeSingleByteGlyph,
  type NativeGlyphRasterHost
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

it('preserves native 0x40F941 two-byte horizontal mask expansion',()=>{
  const single=Uint8Array.from({length:16},(_,index)=>index);
  expect(nativeExpandGlyphMask(single,false)).toEqual(single);
  const double=new Uint8Array(32);
  double[0]=0x10;double[1]=0x01;
  const expanded=nativeExpandGlyphMask(double,true);
  expect([...expanded.slice(0,2)]).toEqual([0x30,0x03]);
});

it('expands native 0x40F279 shadow outlines in both glyph widths',()=>{
  const single=new Uint8Array(16);single[5]=0x10;
  const singleShadow=nativeExpandShadowMask(single,false);
  expect([...singleShadow.slice(4,7)]).toEqual([0x38,0x38,0x38]);
  expect(singleShadow[3]).toBe(0);
  const double=new Uint8Array(32);double[8]=0x10;
  const doubleShadow=nativeExpandShadowMask(double,true);
  expect([...doubleShadow.slice(6,12)]).toEqual([
    0x38,0,0x38,0,0x38,0
  ]);
});

it('preserves 0x47E79B/0x47E698 glyph raster host boundaries',()=>{
  const calls:string[]=[];
  const host:NativeGlyphRasterHost={
    rasterizeSingleByteGlyph:code=>{
      calls.push(`single:${code}`);
      return Uint8Array.from({length:16},(_,index)=>index);
    },
    rasterizeDoubleByteGlyph:code=>{
      calls.push(`double:${code.toString(16)}`);
      return Uint8Array.from({length:32},(_,index)=>index);
    }
  };
  expect([...nativeRasterizeSingleByteGlyph(0x20,host)])
    .toEqual(new Array(16).fill(0));
  expect([...nativeRasterizeSingleByteGlyph(0x41,host)])
    .toEqual(Array.from({length:16},(_,index)=>index));
  expect([...nativeRasterizeDoubleByteGlyph(0xa1a1,host)])
    .toEqual(new Array(32).fill(0));
  expect(nativeRasterizeDoubleByteGlyph(0x8140,host)).toHaveLength(32);
  expect(calls).toEqual(['single:65','double:8140']);
});
