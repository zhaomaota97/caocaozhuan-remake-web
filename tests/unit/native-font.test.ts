import {expect,it} from 'vitest';
import glyphs from '../../data/mappings/native-digit-glyphs.json';
import {
  NATIVE_DIGIT_HEIGHT,NATIVE_DIGIT_WIDTH,digitGlyphMask,
  expandGlyphShadowPattern,nativeDrawGlyph40f548,
  nativeExpandGlyphMask,nativeExpandShadowMask,
  nativeRasterizeDoubleByteGlyph,nativeRasterizeSingleByteGlyph,
  type NativeGlyphDrawHost,type NativeGlyphRasterHost
} from '../../src/native/functions/font';

it('exposes the ten native 8x16 digit masks from 0x48B2A8',()=>{
  expect(NATIVE_DIGIT_WIDTH).toBe(8);
  expect(NATIVE_DIGIT_HEIGHT).toBe(16);
  expect(glyphs.nativeAddress).toBe('0x0048B2A8');
  expect(glyphs.masksHex).toHaveLength(10*16*2);
  for(let code=0x30;code<=0x39;code++){
    const glyph=digitGlyphMask(code);
    expect(glyph).toHaveLength(16);
    expect([...glyph!]).toEqual(
      [...Uint8Array.from(
        glyphs.masksHex.slice((code-0x30)*32,(code-0x30+1)*32)
          .match(/../g)!.map(value=>Number.parseInt(value,16))
      )]
    );
  }
  expect(digitGlyphMask(0x2f)).toBeUndefined();
  expect(digitGlyphMask(0x3a)).toBeUndefined();
});

it('preserves the first and last native digit row patterns',()=>{
  expect([...digitGlyphMask(0x30)!]).toEqual([
    0x00,0x3c,0x66,0x66,0x66,0x66,0x66,0x66,
    0x66,0x66,0x66,0x66,0x66,0x66,0x3c,0x00
  ]);
  expect([...digitGlyphMask(0x39)!].slice(-4)).toEqual([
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

it('processes the preserved rows after the original 16-row glyph DIB',()=>{
  const single=new Uint8Array(18);single[17]=0x40;
  expect([...nativeExpandGlyphMask(single,false)]).toEqual([...single]);
  expect(nativeExpandShadowMask(single,false)[17]).toBe(0xe0);

  const double=new Uint8Array(36);
  double[34]=0x40;double[35]=0x01;
  expect([...nativeExpandGlyphMask(double,true).slice(34)]).toEqual([0xc0,0x03]);
  expect([...nativeExpandShadowMask(double,true).slice(34)]).toEqual([
    0xe0,0x03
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

it('preserves the complete 0x40F548 shadow and drawing order',()=>{
  const calls:string[]=[];
  const host:NativeGlyphDrawHost={
    rasterizeSingleByteGlyph:code=>{
      calls.push(`single:${code}`);
      return new Uint8Array(16);
    },
    rasterizeDoubleByteGlyph:code=>{
      calls.push(`double:${code}`);
      return new Uint8Array(32);
    },
    setDrawParameters:(value,primary,secondary)=>
      calls.push(`set:${value}:${primary}:${secondary}`),
    blit:(x,y,width,height,mask)=>
      calls.push(`blit:${x}:${y}:${width}:${height}:${mask.length}`)
  };
  const state={bytes:new Uint8Array(0x38)};
  state.bytes[0]=0x0a;
  state.bytes[1]=0x0b;
  new DataView(state.bytes.buffer).setUint32(0x20,0x12345678,true);
  new DataView(state.bytes.buffer).setUint32(0x34,1,true);

  expect(nativeDrawGlyph40f548({
    state,cellX:2,cellY:3,code:0x30,shadow:true,host
  })).toBe(0);
  expect(calls).toEqual([
    'set:4:305419896:0',
    'blit:16:3:8:16:16',
    'set:10:11:0',
    'blit:16:3:32:32:128',
    'set:10:11:0',
    'blit:16:3:8:16:16',
    'set:10:11:0'
  ]);

  calls.length=0;
  state.bytes[2]=3;
  new DataView(state.bytes.buffer).setUint32(0x34,0,true);
  nativeDrawGlyph40f548({
    state,cellX:1,cellY:4,code:0x41,shadow:false,host
  });
  expect(calls).toEqual([
    'single:65','set:0:11:3','blit:8:4:8:16:16','set:10:11:3'
  ]);
});

it('preserves 0x40F548 packed 32x32 shadow expansion',()=>{
  const source=new Uint8Array(16);
  source[0]=0x80;
  const expanded=expandGlyphShadowPattern(source);
  expect(expanded).toHaveLength(0x80);
  expect(expanded[0]).toBe(0xc0);
  expect(expanded[1]).toBe(0);
  expect(expanded[4]).toBe(0xc0);
});
