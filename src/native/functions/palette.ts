import {defineNativeFunction} from '../registry';

/**
 * Original 0x47CD4F fallback palette construction before 0x47F445 merges the
 * Windows-reserved entries. Each PALETTEENTRY is stored as red, green, blue,
 * flags; the native routine starts from zero-filled globals.
 */
export const nativeBuildDefaultPalette=defineNativeFunction(
  {
    address:'0x0047CD4F',name:'FUN_0047cd4f',status:'partial',
    evidence:'docs/native-main/pseudocode/0047cd4f.c'
  },
  ():Uint8Array=>{
    const entries=new Uint8Array(0x100*4);
    const set=(index:number,red:number,green:number,blue:number)=>{
      const offset=index*4;
      entries[offset]=red;
      entries[offset+1]=green;
      entries[offset+2]=blue;
    };
    for(let block=0;block<0x20;block++){
      const base=block*8;
      const value=block*8;
      const bright=value+7;
      set(base,value,value,value);
      set(base+1,bright,0,0);
      set(base+2,0,0,bright);
      set(base+3,bright,0,0);
      set(base+4,0,bright,0);
      set(base+5,bright,0,0);
      set(base+6,0,0,bright);
      set(base+7,0,bright,0);
    }
    set(16,0x00,0x00,0x00);
    set(17,0xa0,0x00,0x00);
    set(18,0x00,0x00,0xa0);
    set(19,0xa0,0x00,0x00);
    set(20,0x00,0x00,0xa0);
    set(21,0xa0,0x00,0x00);
    set(22,0x00,0x00,0xa0);
    set(23,0xa0,0x00,0xa0);
    set(24,0x80,0x80,0x80);
    set(25,0xff,0x00,0x00);
    set(26,0x00,0xff,0x00);
    set(27,0xff,0xff,0x00);
    set(28,0x00,0x00,0xff);
    set(29,0xff,0x00,0xff);
    set(30,0x00,0xff,0xff);
    set(31,0xff,0xff,0xff);
    return entries;
  }
);

export const nativePaletteColorIndex=defineNativeFunction(
  {address:'0x0042FB10',name:'FUN_0042fb10',evidence:'docs/reverse-engineering/actor-status-color.md'},
  (color:ArrayLike<number>,palette:ArrayLike<number>):number=>{
    let dominant=0,maximum=0;
    for(let channel=0;channel<3;channel++)if(color[channel]!>maximum){maximum=color[channel]!;dominant=channel;}
    let result=0,bestMaximum=65535,bestTotal=65535;
    for(let index=10;index<246;index++){
      let differenceMaximum=0,total=0,candidateDominant=0,candidateMaximum=0;
      for(let channel=0;channel<3;channel++){
        const value=palette[index*3+channel],difference=Math.abs(color[channel]!-value);
        differenceMaximum=Math.max(differenceMaximum,difference);total+=difference;
        if(value>candidateMaximum){candidateMaximum=value;candidateDominant=channel;}
      }
      if(differenceMaximum<=bestMaximum&&total<=bestTotal&&dominant===candidateDominant){result=index;bestMaximum=differenceMaximum;bestTotal=total;}
    }
    return result;
  }
);

export const nativeBuildPaletteLookup=defineNativeFunction(
  {address:'0x0042FCC6',name:'FUN_0042fcc6',evidence:'docs/reverse-engineering/actor-status-color.md'},
  (palette:ArrayLike<number>):Uint8Array=>{
    if(palette.length!==768)throw new RangeError('Native palette must contain 768 bytes');
    const lookup=new Uint8Array(4096);
    for(let a=0;a<16;a++)for(let b=0;b<16;b++)for(let c=0;c<16;c++)lookup[a*256+b*16+c]=nativePaletteColorIndex([a,b,c],palette);
    return lookup;
  }
);

export const nativeStatusColorPixel=defineNativeFunction(
  {address:'0x0043053E',name:'FUN_0043053e',evidence:'docs/reverse-engineering/actor-status-color.md'},
  (
    index:number,palette:ArrayLike<number>,lookup:ArrayLike<number>,
    param4=8,param5=4,param6=4
  ):number=>{
    if(index===0)return 0;
    const adjust=(value:number,parameter:number)=>{
      const amount=parameter&255;
      return amount<8?Math.max(0,value-(7-amount)*2)
        :Math.min(15,value+(amount*2-14));
    };
    const a=adjust(palette[index*3]??0,param6);
    const b=adjust(palette[index*3+1]??0,param4);
    const c=adjust(palette[index*3+2]??0,param5);
    return lookup[a*256+b*16+c]!;
  }
);

export const nativeDarkenedColorPixel=defineNativeFunction(
  {address:'0x00430480',name:'FUN_00430480',evidence:'docs/reverse-engineering/acted-darkening.md'},
  (index:number,amount:number,palette:ArrayLike<number>,lookup:ArrayLike<number>):number=>{
    if(index===0)return 0;
    return lookup[Math.max(0,palette[index*3]!-amount)*256+Math.max(0,palette[index*3+1]!-amount)*16+Math.max(0,palette[index*3+2]!-amount)]!;
  }
);

/** Original 0x4303C0 indexed palette flash; transparency is preserved. */
export const nativeFlashColorPixel=defineNativeFunction(
  {
    address:'0x004303C0',name:'FUN_004303c0',
    evidence:'docs/native-main/pseudocode/004303c0.c'
  },
  (index:number,strength:number,palette:ArrayLike<number>,lookup:ArrayLike<number>):number=>{
    if(index===0)return 0;
    const amount=strength&255;
    const a=Math.min(15,(palette[index*3]??0)+amount);
    const b=Math.min(15,(palette[index*3+1]??0)+amount);
    const c=Math.min(15,(palette[index*3+2]??0)+amount);
    return lookup[a*256+b*16+c]!;
  }
);

export interface NativeBlendIndexedInput {
  width:number;
  height:number;
  source:Uint8Array;
  destination:Uint8Array;
  output:Uint8Array;
  opacity:number;
  invert:boolean;
  palette:ArrayLike<number>;
  lookup:ArrayLike<number>;
  sampleOpacity?:number;
}

/**
 * Original 0x42FD5A indexed source/destination blend.
 *
 * Transparent source pixels preserve the destination. Opacity 0 restores the
 * source palette color, opacity 16 without sample attenuation copies the
 * destination, and all other values use the original channel blend formula.
 */
export const nativeBlendIndexedPixels=defineNativeFunction(
  {
    address:'0x0042FD5A',name:'FUN_0042fd5a',status:'partial',
    evidence:'docs/native-main/pseudocode/0042fd5a.c'
  },
  (input:NativeBlendIndexedInput):Uint8Array=>{
    const length=input.width*input.height;
    if(
      input.source.length<length||input.destination.length<length
      ||input.output.length<length
    ){
      throw new RangeError('Native indexed blend buffer is truncated');
    }
    const opacity=input.opacity&255;
    const sample=input.sampleOpacity??0;
    const indexed=(index:number):number=>{
      const a=input.palette[index*3]??0;
      const b=input.palette[index*3+1]??0;
      const c=input.palette[index*3+2]??0;
      return input.lookup[a*256+b*16+c]??0;
    };
    if(opacity===0){
      for(let pixel=0;pixel<length;pixel++){
        const source=input.source[pixel];
        input.output[pixel]=source===0?input.destination[pixel]:indexed(source);
      }
      return input.output;
    }
    if(sample===0&&opacity===16){
      input.output.set(input.destination.subarray(0,length));
      return input.output;
    }
    for(let pixel=0;pixel<length;pixel++){
      const source=input.source[pixel];
      if(source===0){
        input.output[pixel]=input.destination[pixel];
        continue;
      }
      const sourceA=input.palette[source*3]??0;
      const sourceB=input.palette[source*3+1]??0;
      const sourceC=input.palette[source*3+2]??0;
      const intensity=input.invert
        ?Math.trunc((0x2d-(sourceA+sourceB+sourceC))/3)+1
        :Math.trunc((sourceA+sourceB+sourceC)/3);
      const weight=(opacity*Math.max(0,0x100-intensity*sample))>>>4;
      if(weight===0){
        input.output[pixel]=indexed(source);
        continue;
      }
      const destination=input.destination[pixel];
      const sourceWeight=0x100-((weight*(0x10-sample))>>>4);
      const blend=(channel:number)=>Math.min(
        15,
        Math.trunc((
          (input.palette[destination*3+channel]??0)*weight+
          (input.palette[source*3+channel]??0)*sourceWeight
        )/0x100)
      );
      input.output[pixel]=input.lookup[
        blend(0)*0x100+blend(1)*0x10+blend(2)
      ]??0;
    }
    return input.output;
  }
);

/** Original 0x43030E: indexed blend followed by the native blit sink. */
export const nativeBlendIndexedAndDraw=defineNativeFunction(
  {
    address:'0x0043030E',name:'FUN_0043030e',status:'partial',
    evidence:'docs/native-main/pseudocode/0043030e.c'
  },
  (
    input:NativeBlendIndexedInput,
    draw:(output:Uint8Array)=>void
  ):Uint8Array=>{
    const output=nativeBlendIndexedPixels(input);
    draw(output);
    return output;
  }
);
