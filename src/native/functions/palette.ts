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
    address:'0x0047CD4F',name:'FUN_0047cd4f',
    evidence:'docs/native-main/pseudocode/0047cd4f.c'
  },
  ():Uint8Array=>nativeDefaultDisplayPalette.slice()
);

export interface NativeSystemPaletteHost {
  acquireScreenDC():unknown;
  deviceCaps(dc:unknown,index:number):number;
  getSystemPaletteEntries(
    dc:unknown,start:number,count:number,destination:Uint8Array
  ):void;
  releaseScreenDC(dc:unknown):void;
  createPalette(entries:Uint8Array):unknown;
}

/**
 * Original 0x47F445 system-palette merge. Windows-reserved entries outside
 * the requested range are cleared; the selected source range is converted
 * from RGBQUAD channel order to PALETTEENTRY red/green/blue order and flagged
 * PC_RESERVED (1).
 */
export const nativeCreateSystemPalette47f445=defineNativeFunction(
  {
    address:'0x0047F445',name:'FUN_0047f445',
    evidence:'docs/native-main/pseudocode/0047f445.c'
  },
  (
    requestedStart:number,requestedEnd:number,source:Uint8Array,
    host:NativeSystemPaletteHost
  ):unknown=>{
    if(source.length<0x400){
      throw new RangeError('Native palette source table is truncated');
    }
    const entries=new Uint8Array(0x400);
    const dc=host.acquireScreenDC();
    let start=requestedStart|0;
    let end=(requestedEnd+start-1)|0;
    const reserved=Math.trunc(host.deviceCaps(dc,0x18)/2);
    host.getSystemPaletteEntries(dc,0,0x100,entries);
    if(start<reserved)start=reserved;
    if(0xff-reserved<end)end=0xff-reserved;

    let cursor=0;
    if(start>0){
      for(let index=0;index<start;index++)entries[index*4+3]=0;
      cursor=start;
    }
    if(cursor<=end){
      const count=(end-cursor+1)|0;
      for(let index=0;index<count;index++){
        const entry=(cursor+index)*4;
        entries[entry]=source[entry+2]??0;
        entries[entry+1]=source[entry+1]??0;
        entries[entry+2]=source[entry]??0;
        entries[entry+3]=1;
      }
      cursor=(cursor+count)|0;
    }
    for(let index=cursor;index<0x100;index++)entries[index*4+3]=0;
    host.releaseScreenDC(dc);
    return host.createPalette(entries);
  }
);

export interface NativePaletteRefreshState {
  paletteHandle:unknown;
  paletteBytes:Uint8Array;
  paletteEntries:Uint8Array;
  currentWindow:unknown;
  surfaceContexts:ArrayLike<unknown>;
  windowsPaletteEnabled:boolean;
  start:number;
  end:number;
}

export interface NativePaletteRefreshHost extends NativeSystemPaletteHost {
  deleteObject(object:unknown):void;
  getPaletteEntries(
    palette:unknown,start:number,count:number,destination:Uint8Array
  ):void;
  setDibColorTable47f402(
    dc:unknown,start:number,count:number,entries:Uint8Array
  ):void;
  getDC(window:unknown):unknown;
  selectPalette(dc:unknown,palette:unknown):void;
  realizePalette(dc:unknown):number;
  invalidateRect(window:unknown,rect:unknown,erase:number):void;
  updateWindow(window:unknown):void;
  releaseDC(window:unknown,dc:unknown):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x47C754 palette refresh. The old palette is released, the native
 * black palette pass runs, 0x47F445 rebuilds the selected range, entries are
 * copied back in red/green/blue order, every DIB palette is updated, and the
 * current window palette is selected/realized before invalidation.
 */
export const nativeRefreshSystemPalette47c754=defineNativeFunction(
  {
    address:'0x0047C754',name:'FUN_0047c754',
    evidence:
      'docs/native-main/pseudocode/0047c754.c; ' +
      'Win32 palette and window operations remain host calls'
  },
  (
    state:NativePaletteRefreshState,start:number,end:number,
    host:NativePaletteRefreshHost
  ):void=>{
    if(!state.paletteHandle)return;
    if(state.paletteBytes.length<0x400||state.paletteEntries.length<0x400){
      throw new RangeError('Native palette refresh state is truncated');
    }
    host.deleteObject(state.paletteHandle);
    host.call('47f56c');
    state.paletteHandle=nativeCreateSystemPalette47f445(
      start,end,state.paletteBytes,host
    );
    host.getPaletteEntries(
      state.paletteHandle,0,0x100,state.paletteEntries
    );
    for(let offset=0;offset<0x400;offset+=4){
      state.paletteBytes[offset]=state.paletteEntries[offset+2]??0;
      state.paletteBytes[offset+1]=state.paletteEntries[offset]??0;
      state.paletteBytes[offset+2]=state.paletteEntries[offset+1]??0;
    }
    if(
      state.windowsPaletteEnabled&&state.surfaceContexts.length>0
    ){
      for(let index=0;index<state.surfaceContexts.length;index++){
        host.setDibColorTable47f402(
          state.surfaceContexts[index],0,0x100,state.paletteBytes
        );
      }
    }
    const dc=host.getDC(state.currentWindow);
    host.selectPalette(dc,state.paletteHandle);
    const realized=host.realizePalette(dc);
    if(realized!==0){
      host.invalidateRect(state.currentWindow,undefined,1);
      host.updateWindow(state.currentWindow);
    }
    host.releaseDC(state.currentWindow,dc);
    state.start=start|0;
    state.end=end|0;
  }
);

/**
 * Original 0x4300C8 masked indexed blend. Transparent source or an empty
 * mask destination keeps the destination index. Full mask opacity uses the
 * source palette directly; other values blend source/destination palette
 * channels and quantize through the native 0x1000-entry lookup.
 */
export const nativeBlendMaskedIndexed4300c8=defineNativeFunction(
  {
    address:'0x004300C8',name:'FUN_004300c8',
    evidence:'docs/native-main/pseudocode/004300c8.c'
  },
  (
    width:number,height:number,
    source:Uint8Array,mask:Uint8Array,destination:Uint8Array,
    output:Uint8Array,sourcePalette:ArrayLike<number>,
    fallbackPalette:ArrayLike<number>,lookup:ArrayLike<number>,
    opacity:number
  ):Uint8Array=>{
    const count=(width|0)*(height|0);
    if(
      count<0||source.length<count||mask.length<count
      ||destination.length<count||output.length<count
    ){
      throw new RangeError('Native masked blend buffer is truncated');
    }
    const alphaOpacity=opacity&0xff;
    for(let pixel=0;pixel<count;pixel++){
      const sourceIndex=source[pixel]!&0xff;
      const maskValue=mask[pixel]!&0xff;
      const destinationIndex=destination[pixel]!&0xff;
      if(sourceIndex===0||(maskValue===0&&alphaOpacity===0)){
        output[pixel]=destinationIndex;
        continue;
      }
      const sourceOffset=sourceIndex*3;
      const sourceRed=sourcePalette[sourceOffset]??0;
      const sourceGreen=sourcePalette[sourceOffset+1]??0;
      const sourceBlue=sourcePalette[sourceOffset+2]??0;
      const intensity=Math.trunc(
        (sourceRed+sourceGreen+sourceBlue)/3
      );
      const weight=(
        (0x100-maskValue)
        *(0x100-((intensity*alphaOpacity)>>>8))
      )>>>0;
      if(maskValue===0xff){
        output[pixel]=lookup[
          sourceBlue+sourceGreen*0x10+sourceRed*0x100
        ]??0;
        continue;
      }
      const fallbackOffset=destinationIndex*3;
      const channels=Uint8Array.of(0,0,0);
      for(let channel=0;channel<3;channel++){
        const fallback=fallbackPalette[fallbackOffset+channel]??0;
        const sourceChannel=sourcePalette[sourceOffset+channel]??0;
        const sourceWeight=(
          0x100-((weight*(0x10-alphaOpacity))>>>4)
        )>>>0;
        const blended=(
          (fallback*weight+sourceChannel*sourceWeight)>>>8
        )&0xff;
        channels[channel]=blended>0x0f?0x0f:blended;
      }
      output[pixel]=lookup[
        channels[2]!+channels[1]!*0x10+channels[0]!*0x100
      ]??0;
    }
    return output;
  }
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

/**
 * Original 0x4306AA relative palette tint over an indexed rectangle.
 *
 * The requested color is normalized by either the requested channel sum or
 * the reference palette entry sum multiplied by 16. When param8 is nonzero,
 * pixels equal to param7 become transparent zero.
 */
export const nativeTintIndexedRectangle=defineNativeFunction(
  {
    address:'0x004306AA',
    name:'FUN_004306aa',
    evidence:'docs/native-main/pseudocode/004306aa.c'
  },
  (
    pixels:Uint8Array,width:number,height:number,
    red:number,green:number,blue:number,
    referencePixel:number,excludeReference:number,
    palette:ArrayLike<number>,lookup:ArrayLike<number>
  ):void=>{
    const length=(width|0)*(height|0);
    if(length<0||length>pixels.length){
      throw new RangeError('Native tint rectangle is truncated');
    }
    const ref=referencePixel&0xff;
    const target=[blue&0xff,red&0xff,green&0xff] as const;
    const referenceSum=
      (palette[ref*3]??0)+(palette[ref*3+1]??0)+(palette[ref*3+2]??0);
    let denominator=ref===0
      ?(target[0]+target[1]+target[2])
      :referenceSum*0x10;
    if(denominator===0)denominator=1;
    for(let offset=0;offset<length;offset++){
      const index=pixels[offset]!;
      if(index===0)continue;
      if(excludeReference!==0&&index===ref){
        pixels[offset]=0;
        continue;
      }
      const sourceSum=
        (palette[index*3]??0)+(palette[index*3+1]??0)+(palette[index*3+2]??0);
      const channels:[number,number,number]=[0,0,0];
      for(let channel=0;channel<3;channel++){
        // 0x4306AA uses Win32 MulDiv, which rounds to the nearest integer.
        // Truncation changed common roster tints from index 170 to 171.
        channels[channel]=Math.min(
          15,Math.round(sourceSum*target[channel]!/denominator)
        );
      }
      pixels[offset]=lookup[
        channels[0]*256+channels[1]*16+channels[2]
      ]!&0xff;
    }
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
  destinationPalette?:ArrayLike<number>;
  lookup:ArrayLike<number>;
  sampleOpacity?:number;
}

/**
 * Original 0x42FD5A indexed source/destination blend.
 *
 * Transparent source pixels preserve the destination. Opacity 0 restores the
 * source palette color, opacity 16 without sample attenuation copies the
 * destination, and all other values use the original channel blend formula.
 * `palette` is native `param_8`; destination channels use the separate global
 * palette supplied as `destinationPalette`.
 */
export const nativeBlendIndexedPixels=defineNativeFunction(
  {
    address:'0x0042FD5A',name:'FUN_0042fd5a',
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
    const destinationPalette=input.destinationPalette??input.palette;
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
          (destinationPalette[destination*3+channel]??0)*weight+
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
    address:'0x0043030E',name:'FUN_0043030e',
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
