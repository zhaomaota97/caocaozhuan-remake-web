import digitGlyphs from '../../../data/mappings/native-digit-glyphs.json';
import {defineNativeFunction} from '../registry';

const masks=Uint8Array.from(
  digitGlyphs.masksHex.match(/../g)?.map(value=>Number.parseInt(value,16))??[]
);

/** Direct 0x48B2A8 digit-mask lookup used by the 0x40F548 digit branch. */
export function digitGlyphMask(code:number):Uint8Array|undefined{
  const value=code&0xffff;
  if(value<0x30||value>0x39)return undefined;
  const offset=(value-0x30)*digitGlyphs.bytesPerGlyph;
  return masks.subarray(offset,offset+digitGlyphs.bytesPerGlyph);
}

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
    for(let index=0;index<mask.length;index++){
      let value=(output[index]!|(output[index]!<<1))&0xff;
      if((index&1)===0&&index+1<output.length){
        value|=((output[index+1]!&0x80)!==0)?1:0;
      }
      output[index]=value;
    }
    return output;
  }
);

/**
 * Original 0x40F279 shadow-outline expansion.
 * One-byte glyphs use 16 rows of one byte; two-byte glyphs use 16 rows of
 * one little-endian word. The preserved 18-row dialog/title capture extends
 * the same per-row operation to the two rows beyond the original DIB.
 */
export const nativeExpandShadowMask=defineNativeFunction(
  {
    address:'0x0040F279',name:'FUN_0040f279',status:'ported',
    evidence:'docs/native-main/pseudocode/0040f279.c'
  },
  (mask:Uint8Array,doubleByte:boolean):Uint8Array=>{
    const bytes=mask.length;
    const output=new Uint8Array(bytes);
    output.set(mask);
    if(!doubleByte){
      for(let index=0;index<bytes;index++){
        output[index]=(output[index]!|(output[index]!<<1))&0xff;
      }
      for(let index=0;index<bytes;index++){
        output[index]!|=(output[index]!>>>1);
      }
      for(let index=0;index<bytes-1;index++){
        output[index]!|=output[index+1]!;
      }
      for(let index=bytes-1;index>0;index--){
        output[index]!|=output[index-1]!;
      }
      return output;
    }
    const values=new Uint16Array(Math.trunc(bytes/2));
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
    for(let index=0;index<values.length-1;index++){
      values[index]!|=values[index+1]!;
    }
    for(let index=values.length-1;index>0;index--){
      values[index]!|=values[index-1]!;
    }
    for(let index=0;index<values.length;index++){
      output[index*2]=values[index]!&0xff;
      output[index*2+1]=(values[index]!>>>8)&0xff;
    }
    return output;
  }
);

export interface NativeGlyphRasterHost {
  rasterizeSingleByteGlyph(code:number):Uint8Array;
  rasterizeDoubleByteGlyph(code:number):Uint8Array;
}

function rasterMask(
  mask:Uint8Array,size:number,label:string
):Uint8Array{
  if(mask.length<size)throw new RangeError(`${label} mask is truncated`);
  return mask.slice(0,size);
}

/** Original 0x47E79B single-byte GDI glyph raster boundary. */
export const nativeRasterizeSingleByteGlyph=defineNativeFunction(
  {
    address:'0x0047E79B',name:'FUN_0047e79b',status:'ported',
    evidence:'docs/native-main/pseudocode/0047e79b.c'
  },
  (code:number,host:NativeGlyphRasterHost):Uint8Array=>{
    if((code&0xff)===0x20)return new Uint8Array(0x10);
    return rasterMask(
      host.rasterizeSingleByteGlyph(code&0xff),0x10,'Single-byte glyph'
    );
  }
);

/** Original 0x47E6B9 double-byte GDI glyph raster boundary. */
export const nativeRasterizeTwoByteGlyph=defineNativeFunction(
  {
    address:'0x0047E6B9',name:'FUN_0047e6b9',status:'ported',
    evidence:'docs/native-main/pseudocode/0047e6b9.c'
  },
  (code:number,host:NativeGlyphRasterHost):Uint8Array=>{
    if((code&0xffff)===0xa1a1)return new Uint8Array(0x20);
    return rasterMask(
      host.rasterizeDoubleByteGlyph(code&0xffff),0x20,'Double-byte glyph'
    );
  }
);

/** Original 0x47E698 double-byte code normalization and dispatch. */
export const nativeRasterizeDoubleByteGlyph=defineNativeFunction(
  {
    address:'0x0047E698',name:'FUN_0047e698',status:'ported',
    evidence:'docs/native-main/pseudocode/0047e698.c'
  },
  (code:number,host:NativeGlyphRasterHost):Uint8Array=>{
    const normalized=((((code>>>8)&0xff)*0x100)+(code&0xff))&0xffff;
    return nativeRasterizeTwoByteGlyph(normalized,host);
  }
);

export interface NativeGlyphDrawState {
  bytes:Uint8Array;
}

export interface NativeGlyphDrawHost extends NativeGlyphRasterHost {
  setDrawParameters(value:number,primary:number,secondary:number):void;
  blit(
    x:number,y:number,width:number,height:number,mask:Uint8Array
  ):void;
}

export interface NativeGlyphDrawInput {
  state:NativeGlyphDrawState;
  cellX:number;
  cellY:number;
  code:number;
  shadow:boolean;
  host:NativeGlyphDrawHost;
  uninitializedMask?:Uint8Array;
}

function stateDword(state:NativeGlyphDrawState,offset:number):number{
  if(offset+4>state.bytes.length){
    throw new RangeError(`Native glyph state dword +0x${offset.toString(16)} is missing`);
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset+offset,4
  ).getUint32(0,true);
}

/**
 * Native 0x40F548 32x32 packed shadow expansion for the background-zero
 * branch. Each source row is consumed twice and each four source bits become
 * one packed output byte of two-pixel runs.
 */
export function expandGlyphShadowPattern(mask:Uint8Array):Uint8Array{
  const output=new Uint8Array(0x80);
  for(let row=0;row<0x20;row++){
    const sourceRow=Math.trunc(row/2)*2;
    for(let column=0;column<2;column++){
      let packed=0;
      for(let bit=7;bit>=0;bit--){
        const lane=bit&3;
        if(lane===3)packed=0;
        if((((mask[column+sourceRow]??0)>>>bit)&1)!==0){
          packed|=3<<(lane*2);
        }
        if(lane===0){
          const target=row*4+column*2+(Math.trunc(bit/4)!==1?1:0);
          output[target]=packed&0xff;
        }
      }
    }
  }
  return output;
}

/**
 * Original 0x40F548 glyph selection, rasterization, shadow expansion and
 * ordered drawing calls. GDI glyph rasterization and indexed-surface drawing
 * remain host sinks; all native state reads and presentation branches stay
 * in this function.
 */
export const nativeDrawGlyph40f548=defineNativeFunction(
  {
    address:'0x0040F548',name:'FUN_0040f548',
    evidence:
      'docs/native-main/pseudocode/0040f548.c; ' +
      'data/mappings/native-digit-glyphs.json'
  },
  (input:NativeGlyphDrawInput):0=>{
    const state=input.state;
    if(state.bytes.length<0x38){
      throw new RangeError('Native glyph draw state is truncated');
    }
    const code=input.code&0xffff;
    let expand=true;
    let doubleByte:boolean;
    let mask:Uint8Array;
    if(code>=0x30&&code<=0x39){
      const digit=digitGlyphMask(code);
      if(!digit)throw new RangeError('Native digit glyph is missing');
      mask=Uint8Array.from(digit);
      expand=false;
      doubleByte=false;
    }else if((state.bytes[0]!&0x20)===0){
      if(code<0x200){
        doubleByte=false;
        mask=nativeRasterizeSingleByteGlyph(code,input.host);
      }else{
        doubleByte=true;
        mask=nativeRasterizeDoubleByteGlyph(code,input.host);
      }
    }else{
      doubleByte=true;
      if(!input.uninitializedMask||input.uninitializedMask.length<0x20){
        throw new RangeError(
          'Native glyph state +0 bit 0x20 requires a captured 0x20-byte mask'
        );
      }
      mask=input.uninitializedMask.slice(0,0x20);
    }
    if(expand)mask=nativeExpandGlyphMask(mask,doubleByte);

    const width=(doubleByte?2:1)<<3;
    if(stateDword(state,0x34)!==0){
      const outline=nativeExpandShadowMask(mask,doubleByte);
      input.host.setDrawParameters(4,stateDword(state,0x20),0);
      input.host.blit(
        input.cellX<<3,input.cellY,width,0x10,outline
      );
    }
    const primary=state.bytes[0]!;
    const secondary=state.bytes[1]!;
    const background=state.bytes[2]!;
    if(background===0){
      input.host.setDrawParameters(primary,secondary,0);
      if(input.shadow){
        input.host.blit(
          input.cellX<<3,input.cellY,0x20,0x20,
          expandGlyphShadowPattern(mask)
        );
        input.host.setDrawParameters(primary,secondary,0);
      }
      input.host.blit(
        input.cellX<<3,input.cellY,width,0x10,mask
      );
    }else{
      input.host.setDrawParameters(0,secondary,background);
      input.host.blit(
        input.cellX<<3,input.cellY,width,0x10,mask
      );
    }
    input.host.setDrawParameters(primary,secondary,background);
    return 0;
  }
);
