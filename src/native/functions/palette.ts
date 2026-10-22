import {defineNativeFunction} from '../registry';
import defaultDisplayPalette from '../../../data/mappings/native-default-display-palette.json';

const nativeDefaultDisplayPalette=Uint8Array.from(
  defaultDisplayPalette.entriesHex.match(/../g)
    ?.map(value=>Number.parseInt(value,16))??[]
);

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
  ():Uint8Array=>nativeDefaultDisplayPalette.slice()
);

export interface NativePaletteUploadState {
  currentSurface:number;
  drawModes:number[];
  shifts:number[];
  platformMode:number;
  colorDepth:number;
  dibPalette:Uint8Array;
  logicalPalette:Uint8Array;
}

export interface NativePaletteUploadHost {
  selectPalette(entries:Uint8Array):void;
  uploadPalette(entries:Uint8Array):void;
  animatePalette(start:number,count:number,entries:Uint8Array):void;
  redraw():void;
}

/**
 * Original 0x47E867 palette upload. Resource bytes are three-byte triples;
 * mode 7 starts at the requested index while other modes add four. Entries
 * outside 10..245 are masked out. The channel orders below match the original
 * 173-resource verification: DIB 0/2/1 and logical palette 1/2/0.
 */
export const nativeUploadDisplayPalette=defineNativeFunction(
  {
    address:'0x0047E867',name:'FUN_0047e867',
    evidence:'docs/native-main/pseudocode/0047e867.c'
  },
  (
    state:NativePaletteUploadState,requestedStart:number,
    requestedCount:number,source:Uint8Array,
    host:NativePaletteUploadHost
  ):void=>{
    const surface=state.currentSurface;
    let start=requestedStart|0;
    let count=requestedCount>>>0;
    if((state.drawModes[surface]??0)!==7)start+=4;
    let sourceOffset=0;
    if(start<10){
      sourceOffset=10-start;
      count=(count-10+start)>>>0;
      start=10;
    }
    if(start+count>0xf6)count=0xf6-start;
    const shift=state.shifts[surface]??0;
    const end=start+count;
    for(let index=start,cursor=sourceOffset;index<end;index++,cursor+=3){
      const first=(source[cursor]??0)<<shift;
      const second=(source[cursor+1]??0)<<shift;
      const third=(source[cursor+2]??0)<<shift;
      const offset=index*4;
      state.dibPalette[offset]=first&0xff;
      state.dibPalette[offset+1]=third&0xff;
      state.dibPalette[offset+2]=second&0xff;
      state.logicalPalette[offset]=second&0xff;
      state.logicalPalette[offset+1]=third&0xff;
      state.logicalPalette[offset+2]=first&0xff;
    }
    if(state.platformMode===0){
      host.selectPalette(state.logicalPalette);
    }else{
      host.uploadPalette(state.logicalPalette);
    }
    host.animatePalette(
      start,count,
      state.logicalPalette.subarray(start*4,end*4)
    );
    if(state.colorDepth>8)host.redraw();
  }
);

export interface NativePaletteResourceState {
  drawMode:number;
  paletteBytes:Uint8Array;
  lookupBytes:Uint8Array;
}

export interface NativePaletteResourceHost {
  setPixelMode(mode:number):void;
  openPalette(mode:number):boolean;
  readPalette(index:number):Uint8Array|undefined;
  closePalette():void;
}

/**
 * Original 0x41E050 palette container selection and conversion.
 *
 * Modes 0/1/2 select Pmpalet.e5, Spalet.e5 and Logo_p.e5. The loaded 768-byte
 * buffer is shifted right by four in place; a short resource preserves the
 * preceding tail. The 4096-entry lookup is then rebuilt from the result.
 */
export const nativeLoadPaletteResource=defineNativeFunction(
  {
    address:'0x0041E050',name:'FUN_0041e050',
    evidence:'docs/native-main/pseudocode/0041e050.c'
  },
  (
    state:NativePaletteResourceState,index:number,mode:number,
    host:NativePaletteResourceHost
  ):void=>{
    host.setPixelMode(7);
    state.drawMode=7;
    if(!host.openPalette(mode))return;
    const loaded=host.readPalette(index);
    host.closePalette();
    if(loaded){
      state.paletteBytes.set(
        loaded.subarray(0,Math.min(768,loaded.length)),0
      );
    }
    for(let index=0;index<0x300;index++){
      state.paletteBytes[index]=(state.paletteBytes[index]??0)>>4;
    }
    state.lookupBytes.set(nativeBuildPaletteLookup(state.paletteBytes),0);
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
