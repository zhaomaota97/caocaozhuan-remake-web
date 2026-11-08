import {defineNativeFunction} from '../registry';

/**
 * Original 0x4693CD signed decimal formatter. Zero writes an empty string,
 * negative and other non-positive values use `%d`, positive values use `+%d`.
 */
export const nativeFormatSignedDecimal=defineNativeFunction(
  {
    address:'0x004693CD',name:'FUN_004693cd',
    evidence:'docs/native-main/pseudocode/004693cd.c'
  },
  (value:number):string=>{
    const signed=value|0;
    if(signed===0)return '';
    return signed<1?String(signed):`+${signed}`;
  }
);

export interface NativeTextCursor {
  offset:number;
}

function peekTextByte(text:ArrayLike<number>,cursor:NativeTextCursor):number{
  return text[cursor.offset]??0;
}

/**
 * Original 0x47FD40 printf flag parser. It consumes space, #, +, -, zero and
 * equal signs, then clears zero for `=`/`-` and clears space for `+`.
 */
export const nativeParsePrintfFlags=defineNativeFunction(
  {
    address:'0x0047FD40',name:'FUN_0047fd40',
    evidence:'docs/native-main/pseudocode/0047fd40.c'
  },
  (text:ArrayLike<number>,cursor:NativeTextCursor):number=>{
    let flags=0;
    while(true){
      const value=peekTextByte(text,cursor);
      if(value===0x20)flags|=8;
      else if(value===0x23)flags|=0x10;
      else if(value===0x2b)flags|=2;
      else if(value===0x2d)flags|=1;
      else if(value===0x30)flags|=4;
      else if(value===0x3d)flags|=0x80;
      else break;
      cursor.offset++;
    }
    if((flags&0x81)!==0)flags&=~4;
    if((flags&2)!==0)flags&=~8;
    return flags;
  }
);

/** Original 0x47FDFF F/N/h/l length-modifier selector. */
export const nativeParseLengthModifier=defineNativeFunction(
  {
    address:'0x0047FDFF',name:'FUN_0047fdff',
    evidence:'docs/native-main/pseudocode/0047fdff.c'
  },
  (text:ArrayLike<number>,cursor:NativeTextCursor):number=>{
    const value=peekTextByte(text,cursor);
    if(value===0x46){cursor.offset++;return 2;}
    if(value===0x4e){cursor.offset++;return 3;}
    if(value===0x68)return 0;
    if(value===0x6c){cursor.offset++;return 1;}
    return 0;
  }
);

/** Original 0x47FDA3 numeric width parser, including the `*` sentinel. */
export const nativeParseFieldWidth=defineNativeFunction(
  {
    address:'0x0047FDA3',name:'FUN_0047fda3',
    evidence:'docs/native-main/pseudocode/0047fda3.c'
  },
  (text:ArrayLike<number>,cursor:NativeTextCursor):number=>{
    let value=0;
    if(peekTextByte(text,cursor)===0x2a){
      cursor.offset++;
      return -1;
    }
    while(true){
      const current=peekTextByte(text,cursor);
      if(current<0x30||current>0x39)return value;
      value=current-0x30+value*10;
      cursor.offset++;
    }
  }
);

/** Original 0x47FB4C signed base-8/10/16 integer parser. */
export const nativeParseCInteger=defineNativeFunction(
  {
    address:'0x0047FB4C',name:'FUN_0047fb4c',
    evidence:'docs/native-main/pseudocode/0047fb4c.c'
  },
  (text:ArrayLike<number>):number=>{
    let index=0;
    let base=10;
    let negative=false;
    const first=text[0]??0;
    if(first===0x2b)index=1;
    else if(first===0x2d){
      negative=true;
      index=1;
    }else if(first===0x30){
      base=8;
      index=1;
      const prefix=text[index]??0;
      if(prefix===0x78||prefix===0x58){
        base=16;
        index++;
      }
    }
    let value=0;
    while(true){
      const byte=text[index++]??0;
      if(byte===0)break;
      let digit=byte-0x30;
      if(digit>9){
        digit=byte-0x37;
        if(digit>0x0f)digit=byte-0x57;
      }
      value=(Math.imul(base,value)+digit)|0;
    }
    return negative?(-value)|0:value;
  }
);

/** Original 0x47FDE2 leading-dot fraction width parser. */
export const nativeParseLeadingFraction=defineNativeFunction(
  {
    address:'0x0047FDE2',name:'FUN_0047fde2',
    evidence:'docs/native-main/pseudocode/0047fde2.c'
  },
  (text:ArrayLike<number>,cursor:NativeTextCursor):number=>{
    if(peekTextByte(text,cursor)!==0x2e)return 0;
    cursor.offset++;
    return nativeParseFieldWidth(text,cursor);
  }
);

/**
 * Original 0x47FE3C left-padding and byte writer. It emits the requested
 * number of ASCII zeroes, then the complete source string, returning the
 * original width plus the bytes consumed from the source.
 */
export const nativeWritePaddedText=defineNativeFunction(
  {
    address:'0x0047FE3C',name:'FUN_0047fe3c',
    evidence:'docs/native-main/pseudocode/0047fe3c.c'
  },
  (
    write:(value:number)=>void,text:ArrayLike<number>,width:number
  ):number=>{
    let consumed=width|0;
    for(let remaining=width|0;remaining>0;remaining--)write(0x30);
    let offset=0;
    while((text[offset]??0)!==0){
      write(text[offset]!);
      offset++;consumed++;
    }
    return consumed;
  }
);

/** Original 0x47FE77 optional character and space-flag padding writer. */
export const nativeWriteOptionalCharacter=defineNativeFunction(
  {
    address:'0x0047FE77',name:'FUN_0047fe77',
    evidence:'docs/native-main/pseudocode/0047fe77.c'
  },
  (
    write:(value:number)=>void,value:number,flags:number,offset:number
  ):number=>{
    let count=value!==0?1:0;
    if(count!==0)write(value&255);
    if((flags&0x20)!==0){
      write((offset+0x58)&255);
      count++;
    }
    return count;
  }
);
import {
  nativeAppendNullTerminated,nativeStringLength
} from './recordLeaves';
import type {NativeTextState} from './textState';

export type NativeFormatArgument=number|Uint8Array|null;

function appendUnsigned(
  output:number[],value:number
):number{
  let remaining=value>>>0;
  if(remaining<10){
    output.push(0x30+remaining);
    return 1;
  }
  const count=appendUnsigned(output,Math.trunc(remaining/10));
  output.push(0x30+(remaining%10));
  return count+1;
}

function appendSigned(output:number[],value:number):number{
  const signed=value|0;
  if(signed<10){
    output.push((signed+0x30)&0xff);
    return 1;
  }
  const count=appendSigned(output,Math.trunc(signed/10));
  appendSigned(output,signed%10);
  return count+1;
}

export const nativeSignedDecimalDigits=defineNativeFunction(
  {
    address:'0x0040E499',name:'FUN_0040e499',
    evidence:'docs/native-main/pseudocode/0040e499.c'
  },
  (output:number[],value:number):number=>appendSigned(output,value)
);

export const nativeUnsignedDecimalDigits=defineNativeFunction(
  {
    address:'0x0040E501',name:'FUN_0040e501',
    evidence:'docs/native-main/pseudocode/0040e501.c'
  },
  (output:number[],value:number):number=>appendUnsigned(output,value)
);

/** Original 0x40EA71 decimal-width/precision parser. */
export const nativeParseDecimal=defineNativeFunction(
  {
    address:'0x0040EA71',name:'FUN_0040ea71',status:'ported',
    evidence:'docs/native-main/pseudocode/0040ea71.c'
  },
  (bytes:Uint8Array,offset=0):{value:number;offset:number}=>{
    let value=0,cursor=offset;
    while(cursor<bytes.length&&(bytes[cursor]!-0x30)>>>0<10){
      value=value*10+(bytes[cursor]!-0x30);
      cursor++;
    }
    return {value,offset:cursor};
  }
);

function upperLatin(value:number):number{
  return value>=0x61&&value<=0x7a?value-0x20:value;
}

function stringBytes(argument:NativeFormatArgument):Uint8Array{
  return argument instanceof Uint8Array?argument:new Uint8Array();
}

export interface NativeFormatOutputHost {
  write(value:number):number;
  begin?():void;
  end?():void;
}

/**
 * Original 0x40E56B formatting engine.
 *
 * Format and string arguments are opaque code-page bytes, as in the native
 * routine. When an output host is supplied it receives each byte and its
 * first nonzero result terminates formatting; without one, this adapter
 * returns the native output-buffer bytes.
 */
export const nativeFormatText=defineNativeFunction(
  {
    address:'0x0040E56B',name:'FUN_0040e56b',
    evidence:'docs/native-main/pseudocode/0040e56b.c'
  },
  (
    format:Uint8Array,args:readonly NativeFormatArgument[]=[],
    host?:NativeFormatOutputHost
  ):Uint8Array=>{
    const output:number[]=[];
    let cursor=0,argument=0;
    const emit=(value:number):boolean=>{
      const byte=value&0xff;
      if(host&&host.write(byte)!==0)return false;
      output.push(byte);
      return true;
    };
    while(cursor<format.length&&format[cursor]!==0){
      const code=format[cursor++]!;
      if(code!==0x25){
        if(!emit(code))break;
        continue;
      }
      if(cursor>=format.length)return Uint8Array.from(output);
      const left=format[cursor]===0x2d;
      if(left)cursor++;
      const fill=format[cursor]===0x30?0x30:0x20;
      const widthResult=nativeParseDecimal(format,cursor);
      let width=widthResult.value;
      cursor=widthResult.offset;
      let precision=6;
      if(format[cursor]===0x2e){
        cursor++;
        const parsed=nativeParseDecimal(format,cursor);
        precision=parsed.value;
        cursor=parsed.offset;
      }
      if(cursor>=format.length)return Uint8Array.from(output);
      let long=false;
      if(format[cursor]===0x6c){
        long=true;
        cursor++;
      }
      if(cursor>=format.length)return Uint8Array.from(output);
      const rawConversion=format[cursor++]!;
      const conversion=upperLatin(rawConversion);
      if(
        conversion!==0x43&&conversion!==0x44&&conversion!==0x55
        &&conversion!==0x53
      ){
        if(!emit(rawConversion))break;
        continue;
      }
      const value=args[argument++];
      const text:number[]=[];
      if(conversion===0x43){
        text.push(typeof value==='number'?value&0xff:0);
        width=Math.max(0,width-1);
      }else if(conversion===0x44||conversion===0x55){
        let raw=typeof value==='number'?value|0:0;
        if(conversion===0x44&&raw<0){
          text.push(0x2d);
          raw=(-raw)|0;
          width=Math.max(0,width-1);
        }
        if(conversion===0x55&&long){
          const count=nativeSignedDecimalDigits(text,raw);
          width=Math.max(0,width-count);
        }else if(long){
          const count=nativeSignedDecimalDigits(text,raw);
          width=Math.max(0,width-count);
        }else{
          const count=nativeUnsignedDecimalDigits(text,raw>>>0);
          width=Math.max(0,width-count);
        }
      }else if(conversion===0x53){
        const bytes=stringBytes(value);
        const length=nativeStringLength(bytes);
        for(let index=0;index<length;index++)text.push(bytes[index]!);
      }
      if(conversion===0x53)width=Math.max(0,width-text.length);
      if(!left){
        while(width-->0){
          if(!emit(fill))return Uint8Array.from(output);
        }
      }
      const emitted=conversion===0x53
        ?text.slice(0,Math.min(precision,text.length))
        :text;
      for(const byte of emitted){
        if(!emit(byte))return Uint8Array.from(output);
      }
      if(left){
        while(width-->0){
          if(!emit(0x20))return Uint8Array.from(output);
        }
      }
    }
    return Uint8Array.from(output);
  }
);

/** Original 0x40FAA0 varargs entry around the 0x40E56B formatter. */
export const nativeFormatTextVarargs=defineNativeFunction(
  {
    address:'0x0040FAA0',name:'FUN_0040faa0',
    evidence:'docs/native-main/pseudocode/0040faa0.c'
  },
  (
    format:Uint8Array,args:readonly NativeFormatArgument[]=[],
    host?:NativeFormatOutputHost
  ):Uint8Array=>{
    host?.begin?.();
    const output=nativeFormatText(format,args,host);
    host?.end?.();
    return output;
  }
);

function ensureLegacyOutput(state:NativeTextState,offset:number,count=1):void{
  if(offset+count>state.bytes.length){
    throw new RangeError('Native legacy message output is truncated');
  }
}

function appendLegacyByte(state:NativeTextState,offset:number,value:number):number{
  ensureLegacyOutput(state,offset);
  state.bytes[offset]=value&255;
  return offset+1;
}

function getArgumentBytes(value:NativeFormatArgument|undefined):Uint8Array{
  return value instanceof Uint8Array?value:new Uint8Array([0]);
}

function appendLegacyDecimal(
  destination:Uint8Array,value:number
):number{
  const digits=String(value>>>0).split('').map(character=>character.charCodeAt(0));
  const offset=nativeStringLength(destination);
  if(offset+digits.length+1>destination.length){
    throw new RangeError('Native legacy decimal output is truncated');
  }
  destination.set(digits,offset);
  destination[offset+digits.length]=0;
  return offset+digits.length;
}

/** Original 0x42F090 append unsigned ASCII decimal digits. */
export const nativeAppendLegacyDecimal=defineNativeFunction(
  {
    address:'0x0042F090',name:'FUN_0042f090',
    evidence:'docs/native-main/pseudocode/0042f090.c'
  },
  (destination:Uint8Array,value:number):void=>{
    appendLegacyDecimal(destination,value);
  }
);

/** Original 0x42F114 append unsigned full-width GBK decimal digits. */
export const nativeAppendLegacyWideDecimal=defineNativeFunction(
  {
    address:'0x0042F114',name:'FUN_0042f114',
    evidence:'docs/native-main/pseudocode/0042f114.c'
  },
  (destination:Uint8Array,value:number):void=>{
    const decimal=Uint8Array.from(
      Array.from(String(value>>>0),character=>character.charCodeAt(0))
    );
    const offset=nativeStringLength(destination);
    const bytes=new Uint8Array(decimal.length*2);
    for(let index=0;index<decimal.length;index++){
      bytes[index*2]=0xa2;
      bytes[index*2+1]=(decimal[index]!+0x7f)&255;
    }
    if(offset+bytes.length+1>destination.length){
      throw new RangeError('Native legacy wide decimal output is truncated');
    }
    destination.set(bytes,offset);
    destination[offset+bytes.length]=0;
  }
);

/**
 * Original 0x42F190 legacy message formatter.
 *
 * It supports one-digit widths `%1..%8s`, `%1..%8u`, and the native
 * full-width decimal `%w`. Unsupported conversion bytes are discarded.
 */
export const nativeFormatLegacyMessage=defineNativeFunction(
  {
    address:'0x0042F190',name:'FUN_0042f190',
    evidence:'docs/native-main/pseudocode/0042f190.c'
  },
  (
    state:NativeTextState,format:Uint8Array,
    args:readonly NativeFormatArgument[]=[]
  ):Uint8Array=>{
    let source=0,argument=0,output=0;
    while(source<format.length&&format[source]!==0){
      const code=format[source]!;
      if(code<0x80){
        if(code!==0x25){
          output=appendLegacyByte(state,output,code);
          source++;
          continue;
        }
        const widthCode=format[source+1]??0;
        let width=0;
        if(widthCode>=0x31&&widthCode<=0x38){
          width=widthCode-0x30;
          source+=2;
        }else{
          source++;
        }
        if(source>=format.length||format[source]===0)break;
        const conversion=format[source]!;
        source++;
        if(conversion===0x73){
          const text=getArgumentBytes(args[argument++]);
          nativeAppendNullTerminated(state.bytes.subarray(output),text);
          const length=nativeStringLength(text)&0xff;
          output+=length;
          for(let index=length;index<width;index++){
            output=appendLegacyByte(state,output,0x20);
          }
        }else if(conversion===0x75){
          const value=args[argument++];
          const raw=typeof value==='number'?value|0:0;
          const scratch=new Uint8Array(12);
          nativeAppendLegacyDecimal(scratch,raw);
          const length=nativeStringLength(scratch)&0xff;
          for(let index=length;index<width;index++){
            output=appendLegacyByte(state,output,0x20);
          }
          for(let index=0;index<length;index++){
            output=appendLegacyByte(state,output,scratch[index]!);
          }
        }else if(conversion===0x77){
          const value=args[argument++];
          const raw=typeof value==='number'?value|0:0;
          const scratch=new Uint8Array(24);
          nativeAppendLegacyWideDecimal(scratch,raw);
          const length=nativeStringLength(scratch)&0xff;
          const byteWidth=width<<1;
          for(let index=length;index<byteWidth;index++){
            output=appendLegacyByte(state,output,0x20);
          }
          for(let index=0;index<length;index++){
            output=appendLegacyByte(state,output,scratch[index]!);
          }
        }
      }else{
        output=appendLegacyByte(state,output,code);
        output=appendLegacyByte(state,output,format[source+1]??0);
        source+=2;
      }
    }
    ensureLegacyOutput(state,output);
    state.bytes[output]=0;
    return state.bytes;
  }
);

/** Original 0x42F422 varargs entry around 0x42F190. */
export const nativeFormatLegacyMessageEntry=defineNativeFunction(
  {
    address:'0x0042F422',
    name:'FUN_0042f422',
    evidence:'docs/native-main/pseudocode/0042f422.c'
  },
  (
    state:NativeTextState,format:Uint8Array,
    args:readonly NativeFormatArgument[]=[]
  ):Uint8Array=>nativeFormatLegacyMessage(state,format,args)
);
