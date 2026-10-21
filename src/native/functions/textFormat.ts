import {defineNativeFunction} from '../registry';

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

const nativeSignedDecimalDigits=defineNativeFunction(
  {
    address:'0x0040E499',name:'FUN_0040e499',status:'partial',
    evidence:'docs/native-main/pseudocode/0040e499.c'
  },
  (output:number[],value:number):number=>appendUnsigned(output,value)
);

const nativeUnsignedDecimalDigits=defineNativeFunction(
  {
    address:'0x0040E501',name:'FUN_0040e501',status:'partial',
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

/**
 * Original 0x40E56B formatting engine.
 *
 * Format and string arguments are opaque code-page bytes, as in the native
 * routine. The host is responsible for later glyph lookup and drawing.
 */
export const nativeFormatText=defineNativeFunction(
  {
    address:'0x0040E56B',name:'FUN_0040e56b',status:'partial',
    evidence:'docs/native-main/pseudocode/0040e56b.c'
  },
  (
    format:Uint8Array,args:readonly NativeFormatArgument[]=[]
  ):Uint8Array=>{
    const output:number[]=[];
    let cursor=0,argument=0;
    while(cursor<format.length&&format[cursor]!==0){
      const code=format[cursor++]!;
      if(code!==0x25){
        output.push(code);
        continue;
      }
      if(cursor>=format.length)return Uint8Array.from(output);
      const left=format[cursor]===0x2d;
      if(left)cursor++;
      const fill=format[cursor]===0x30?0x30:0x20;
      const widthResult=nativeParseDecimal(format,cursor);
      let width=widthResult.value;
      cursor=widthResult.offset;
      let precision=0;
      let usePrecision=false;
      if(format[cursor]===0x2e){
        cursor++;
        const parsed=nativeParseDecimal(format,cursor);
        precision=parsed.value;
        cursor=parsed.offset;
        usePrecision=true;
      }
      let long=false;
      if(format[cursor]===0x6c){
        long=true;
        cursor++;
      }
      if(cursor>=format.length)return Uint8Array.from(output);
      const conversion=upperLatin(format[cursor++]!);
      if(
        conversion!==0x43&&conversion!==0x44&&conversion!==0x55
        &&conversion!==0x53
      ){
        output.push(conversion);
        continue;
      }
      const value=args[argument++];
      let text:number[]=[];
      if(conversion===0x43){
        text=[typeof value==='number'?value&0xff:0];
      }else if(conversion===0x44||conversion===0x55){
        const raw=typeof value==='number'?value|0:0;
        if(conversion===0x44&&raw<0){
          text.push(0x2d);
          nativeSignedDecimalDigits(text,(-raw)>>>0);
        }else{
          nativeUnsignedDecimalDigits(text,raw>>>0);
        }
      }else if(conversion===0x53){
        const bytes=stringBytes(value);
        const length=usePrecision?Math.min(precision,bytes.length):bytes.length;
        text=Array.from(bytes.subarray(0,length));
      }
      width=Math.max(0,width-text.length);
      if(!left){
        while(width-->0)output.push(fill);
      }
      output.push(...text);
      if(left){
        while(width-->0)output.push(0x20);
      }
      void long;
    }
    return Uint8Array.from(output);
  }
);

/** Original 0x40FAA0 varargs entry around the 0x40E56B formatter. */
export const nativeFormatTextVarargs=defineNativeFunction(
  {
    address:'0x0040FAA0',name:'FUN_0040faa0',status:'partial',
    evidence:'docs/native-main/pseudocode/0040faa0.c'
  },
  (
    format:Uint8Array,args:readonly NativeFormatArgument[]=[]
  ):Uint8Array=>nativeFormatText(format,args)
);
