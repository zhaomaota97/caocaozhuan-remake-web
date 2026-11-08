import {defineNativeFunction} from '../registry';
import {nativeAsciiDigit} from './miscNativeFunctions';
import {
  nativePresentationSetDword20,nativePresentationSetDword34
} from './recordFields';
import {nativeStringLength,nativeUppercaseAscii} from './recordLeaves';

export interface NativeTextState {
  bytes:Uint8Array;
}

export interface NativeTextStateHost {
  /**
   * Host adaptation of the registered 0x42C540 animation wait. The native
   * byte parser calls this with one frame-count unit, which expands to 0x1E
   * message-pumped frames through 0x42C646.
   */
  nativePaceAnimatedFrameCount(count:number):void;
  drawGlyph(input:{
    code:number;x:number;y:number;
    foreground:number;green:number;blue:number;
    shadow:number;shadowMode:number;state:NativeTextState;
  }):number;
}

export function createNativeTextState(size=0x40):NativeTextState{
  if(size<0x40)throw new RangeError('Native text state is truncated');
  return {bytes:new Uint8Array(size)};
}

function view(state:NativeTextState):DataView{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

function readI32(state:NativeTextState,offset:number):number{
  return view(state).getInt32(offset,true);
}

function writeI32(state:NativeTextState,offset:number,value:number):void{
  view(state).setInt32(offset,value|0,true);
}

function readU32(state:NativeTextState,offset:number):number{
  return view(state).getUint32(offset,true);
}

function writeU32(state:NativeTextState,offset:number,value:number):void{
  view(state).setUint32(offset,value>>>0,true);
}

/** Original 0x40EB54 wrap a horizontal position into the native text box. */
export const nativeTextSetX=defineNativeFunction(
  {
    address:'0x0040EB54',name:'FUN_0040eb54',status:'ported',
    evidence:'docs/native-main/pseudocode/0040eb54.c'
  },
  (state:NativeTextState,value:number):void=>{
    const span=(readI32(state,0x10)-readI32(state,0xc)+1)>>>0;
    if(span===0)throw new RangeError('Native text horizontal span is zero');
    let position=value>>>0;
    while(span<=position)position=(position-span)>>>0;
    writeU32(state,4,(position+readI32(state,0xc))>>>0);
  }
);

/** Original 0x40EB97 vertical position with bottom clamp. */
export const nativeTextSetY=defineNativeFunction(
  {
    address:'0x0040EB97',name:'FUN_0040eb97',status:'ported',
    evidence:'docs/native-main/pseudocode/0040eb97.c'
  },
  (state:NativeTextState,value:number):void=>{
    const candidate=(value+readI32(state,0x14))|0;
    writeI32(
      state,8,
      (candidate>>>0)<readU32(state,0x18)?candidate:readI32(state,0x18)
    );
  }
);

/** Original 0x40EBD7 CRect::MoveToXY wrapper. */
export const nativeTextMoveToXY=defineNativeFunction(
  {
    address:'0x0040EBD7',name:'MoveToXY',status:'ported',
    evidence:'docs/native-main/pseudocode/0040ebd7.c'
  },
  (state:NativeTextState,x:number,y:number):void=>{
    nativeTextSetX(state,x);
    nativeTextSetY(state,y);
  }
);

/** Original 0x40EBFC wrap the carriage-return horizontal origin. */
export const nativeTextSetLineX=defineNativeFunction(
  {
    address:'0x0040EBFC',name:'FUN_0040ebfc',status:'ported',
    evidence:'docs/native-main/pseudocode/0040ebfc.c'
  },
  (state:NativeTextState,value:number):void=>{
    const span=(readI32(state,0x10)-readI32(state,0xc)+1)>>>0;
    if(span===0)throw new RangeError('Native text horizontal span is zero');
    let position=value>>>0;
    while(span<=position)position=(position-span)>>>0;
    writeU32(state,0x1c,(position+readI32(state,0xc))>>>0);
  }
);

/** Original 0x40EC3F native newline. */
export const nativeTextNewLine=defineNativeFunction(
  {
    address:'0x0040EC3F',name:'FUN_0040ec3f',status:'ported',
    evidence:'docs/native-main/pseudocode/0040ec3f.c'
  },
  (state:NativeTextState):void=>{
    writeI32(state,4,readI32(state,0x1c));
    const nextY=(readI32(state,8)+(state.bytes[0x24]??0))|0;
    if((nextY>>>0)<=readU32(state,0x18))writeI32(state,8,nextY);
  }
);

/** Original 0x40EC84 set native text green/color component 1. */
export const nativeTextSetGreen=defineNativeFunction(
  {
    address:'0x0040EC84',name:'FUN_0040ec84',
    evidence:'docs/native-main/pseudocode/0040ec84.c'
  },
  (state:NativeTextState,value:number):void=>{
    state.bytes[1]=value&0xff;
  }
);

/** Original 0x40ECBC set native text blue/color component 2. */
export const nativeTextSetBlue=defineNativeFunction(
  {
    address:'0x0040ECBC',name:'FUN_0040ecbc',
    evidence:'docs/native-main/pseudocode/0040ecbc.c'
  },
  (state:NativeTextState,value:number):void=>{
    state.bytes[2]=value&0xff;
  }
);

/** Original 0x40ED36 set native text red/color component 0. */
export const nativeTextSetRed=defineNativeFunction(
  {
    address:'0x0040ED36',name:'FUN_0040ed36',
    evidence:'docs/native-main/pseudocode/0040ed36.c'
  },
  (state:NativeTextState,value:number):void=>{
    state.bytes[0]=value&0xff;
  }
);

function parseColorByte(value:number):number{
  return nativeAsciiDigit(value)
    ?value-0x30
    :(nativeUppercaseAscii(value)-0x37)&0xff;
}

/**
 * Original 0x40EDC0 text-control byte parser.
 *
 * Glyph rasterization is a host dependency. The `0x57` control invokes the
 * registered `0x42C540(1)` animation wait through the host clock/message-pump
 * adapter. All state transitions, DBCS accumulation, wrap checks and cursor
 * advances remain in this function.
 */
export const nativeProcessTextByte=defineNativeFunction(
  {
    address:'0x0040EDC0',name:'FUN_0040edc0',
    evidence:'docs/native-main/pseudocode/0040edc0.c'
  },
  (
    state:NativeTextState,rawValue:number,host:NativeTextStateHost
  ):number=>{
    const value=rawValue&0xff;
    const mode=readI32(state,0x3c);
    if(mode===1){
      switch(value){
        case 0x3d:writeI32(state,0x3c,2);break;
        case 0x42:writeI32(state,0x3c,8);break;
        case 0x43:writeI32(state,0x3c,4);break;
        case 0x46:writeI32(state,0x3c,9);break;
        case 0x47:writeI32(state,0x3c,10);break;
        case 0x4d:writeI32(state,0x3c,6);break;
        case 0x52:writeI32(state,0x3c,5);break;
        case 0x57:
          host.nativePaceAnimatedFrameCount(1);
          writeI32(state,0x3c,0);
          break;
      }
      return 0;
    }
    if(mode===2){
      nativeTextSetY(state,value*8-0x100);
      writeI32(state,0x3c,3);
      return 0;
    }
    if(mode===3){
      nativeTextSetX(state,value-0x20);
      writeI32(state,0x3c,0);
      return 0;
    }
    if(mode===4){
      nativeTextSetGreen(state,parseColorByte(value));
      writeI32(state,0x3c,0);
      return 0;
    }
    if(mode===5){
      nativeTextSetLineX(state,value-0x20);
      writeI32(state,0x3c,0);
      return 0;
    }
    if(mode===6){
      nativeTextSetRed(state,value-0x30);
      writeI32(state,0x3c,0);
      return 0;
    }
    if(mode===8){
      nativeTextSetBlue(state,parseColorByte(value));
      writeI32(state,0x3c,0);
      return 0;
    }
    if(mode===9){
      nativePresentationSetDword20(state,parseColorByte(value));
      writeI32(state,0x3c,0);
      return 0;
    }
    if(mode===10){
      nativePresentationSetDword34(state,(value-0x30)&0xff);
      writeI32(state,0x3c,0);
      return 0;
    }

    const layoutMode=readI32(state,0x38);
    let code=value;
    if((state.bytes[0x25]??0)!==0){
      code=(state.bytes[0x25]!*0x100+value)>>>0;
      state.bytes[0x25]=0;
    }else{
      if(layoutMode!==2&&value>=0x80&&value!==0xff){
        state.bytes[0x25]=value;
        return 0;
      }
      if(value===0x1b){
        writeI32(state,0x3c,1);
        return 0;
      }
      if(value<0x20){
        if(value===10){
          nativeTextNewLine(state);
          return 0;
        }
        if(value!==13)return 0;
        writeI32(state,4,readI32(state,0x1c));
        return 0;
      }
    }

    const limit=code<0x200?readU32(state,0x10):(readU32(state,0x10)-1)>>>0;
    if(
      limit<readU32(state,4)
      &&(
        readI32(state,0x10)===0x9f
        ||code<0x2122||code>0x2125
      )
    )nativeTextNewLine(state);

    const result=host.drawGlyph({
      code,x:readI32(state,4),y:readI32(state,8),
      foreground:state.bytes[0]??0,
      green:state.bytes[1]??0,blue:state.bytes[2]??0,
      shadow:readU32(state,0x20),shadowMode:readU32(state,0x34),
      state
    });
    const flags=state.bytes[0]??0;
    if((flags&0x20)!==0){
      const nextY=(
        readI32(state,8)+(state.bytes[0x24]??0)
        +((flags&0xc0)!==0?0x10:0)
      )|0;
      writeI32(state,8,nextY);
      if((nextY>>>0)<=readU32(state,0x18))return result;
      writeI32(state,8,0);
      return result;
    }
    const advance=layoutMode===1
      ?4:(code<0x200?1:2)*((flags&0x40)!==0?2:1);
    writeI32(state,4,readI32(state,4)+advance);
    return result;
  }
);

export interface NativeTextNestingHost {
  begin():void;
  end():void;
}

/** Original 0x40F9CF process a NUL-terminated text byte string. */
export const nativeProcessTextString=defineNativeFunction(
  {
    address:'0x0040F9CF',name:'FUN_0040f9cf',
    evidence:'docs/native-main/pseudocode/0040f9cf.c'
  },
  (
    state:NativeTextState,bytes:Uint8Array,host:NativeTextStateHost
  ):number=>{
    let result=0;
    for(const value of bytes){
      if(value===0)return result;
      result=nativeProcessTextByte(state,value,host);
      if(result!==0)return result;
    }
    return result;
  }
);

/** Original 0x40FA1A nested text-string entry. */
export const nativeProcessTextStringNested=defineNativeFunction(
  {
    address:'0x0040FA1A',name:'FUN_0040fa1a',
    evidence:'docs/native-main/pseudocode/0040fa1a.c'
  },
  (
    state:NativeTextState,bytes:Uint8Array,host:NativeTextStateHost,
    nesting:NativeTextNestingHost
  ):number=>{
    nesting.begin();
    try{
      return nativeProcessTextString(state,bytes,host);
    }finally{
      nesting.end();
    }
  }
);

/** Original 0x40FA39 center a byte string in a native text box. */
export const nativeProcessCenteredTextString=defineNativeFunction(
  {
    address:'0x0040FA39',name:'FUN_0040fa39',
    evidence:'docs/native-main/pseudocode/0040fa39.c'
  },
  (
    state:NativeTextState,width:number,bytes:Uint8Array,host:NativeTextStateHost
  ):number=>{
    const length=nativeStringLength(bytes);
    const offset=(length>>>0)<(width>>>0)?(width-length)>>1:0;
    nativeTextSetX(state,readI32(state,4)+offset);
    return nativeProcessTextString(state,bytes,host);
  }
);
