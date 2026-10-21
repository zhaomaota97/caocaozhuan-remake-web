import digitGlyphs from '../../../data/mappings/native-digit-glyphs.json';
import {defineNativeFunction} from '../registry';

const masks=Uint8Array.from(
  digitGlyphs.masksHex.match(/../g)?.map(value=>Number.parseInt(value,16))??[]
);

/**
 * Digit branch of original 0x40F548.
 *
 * The full routine also performs GDI glyph generation and blitting. For codes
 * 0x30..0x39 it directly copies one 16-byte mask from 0x48B2A8. That mask is
 * returned here for the host rasterizer.
 */
export const nativeDigitGlyph=defineNativeFunction(
  {
    address:'0x0040F548',name:'FUN_0040f548',status:'partial',
    evidence:'docs/native-main/pseudocode/0040f548.c; data/mappings/native-digit-glyphs.json'
  },
  (code:number):Uint8Array|undefined=>{
    const value=code&0xffff;
    if(value<0x30||value>0x39)return undefined;
    const offset=(value-0x30)*digitGlyphs.bytesPerGlyph;
    return masks.subarray(offset,offset+digitGlyphs.bytesPerGlyph);
  }
);

export const NATIVE_DIGIT_WIDTH=digitGlyphs.width;
export const NATIVE_DIGIT_HEIGHT=digitGlyphs.height;
