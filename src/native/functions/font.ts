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

/** Original 0x40F941 horizontal mask expansion for one/two-byte glyphs. */
export const nativeExpandGlyphMask=defineNativeFunction(
  {
    address:'0x0040F941',name:'FUN_0040f941',status:'ported',
    evidence:'docs/native-main/pseudocode/0040f941.c'
  },
  (mask:Uint8Array,doubleByte:boolean):Uint8Array=>{
    const output=Uint8Array.from(mask);
    if(!doubleByte)return output;
    for(let index=0;index<doubleByteRows(doubleByte);index++){
      let value=(output[index]!|(output[index]!<<1))&0xff;
      if((index&1)===0&&index+1<output.length){
        value|=((output[index+1]!&0x80)!==0)?1:0;
      }
      output[index]=value;
    }
    return output;
  }
);

function doubleByteRows(doubleByte:boolean):number{
  return doubleByte?32:16;
}

/**
 * Original 0x40F279 shadow-outline expansion.
 * One-byte glyphs use 16 rows of one byte; two-byte glyphs use 16 rows of
 * one little-endian word.
 */
export const nativeExpandShadowMask=defineNativeFunction(
  {
    address:'0x0040F279',name:'FUN_0040f279',status:'ported',
    evidence:'docs/native-main/pseudocode/0040f279.c'
  },
  (mask:Uint8Array,doubleByte:boolean):Uint8Array=>{
    const bytes=doubleByte?0x20:0x10;
    const output=new Uint8Array(bytes);
    output.set(mask.subarray(0,bytes));
    if(!doubleByte){
      for(let index=0;index<0x10;index++){
        output[index]=(output[index]!|(output[index]!<<1))&0xff;
      }
      for(let index=0;index<0x10;index++){
        output[index]!|=(output[index]!>>>1);
      }
      for(let index=0;index<0x0f;index++){
        output[index]!|=output[index+1]!;
      }
      for(let index=0x0f;index>0;index--){
        output[index]!|=output[index-1]!;
      }
      return output;
    }
    const values=new Uint16Array(0x10);
    for(let index=0;index<values.length;index++){
      values[index]=output[index*2]!|(output[index*2+1]!<<8);
    }
    for(let index=0;index<values.length;index++){
      values[index]=(values[index]!|(values[index]!<<1))&0xffff;
    }
    for(let index=0;index<values.length;index++){
      values[index]=(values[index]!|((values[index]!>>>1)&0xfffe)
        |((values[index]!<<15)&0xffff))&0xffff;
    }
    for(let index=0;index<0x0f;index++){
      values[index]!|=values[index+1]!;
    }
    for(let index=0x0f;index>0;index--){
      values[index]!|=values[index-1]!;
    }
    for(let index=0;index<values.length;index++){
      output[index*2]=values[index]!&0xff;
      output[index*2+1]=(values[index]!>>>8)&0xff;
    }
    return output;
  }
);
