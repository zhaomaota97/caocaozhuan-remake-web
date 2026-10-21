import {defineNativeFunction} from '../registry';

export const NATIVE_CHARACTER_SAVE_OFFSET=0x14dc;
export const NATIVE_CHARACTER_SAVE_COUNT=512;
export const NATIVE_CHARACTER_SAVE_SIZE=32;

export interface NativeCharacterRecord {
  bytes:Uint8Array;
}

function requireCharacterBytes(record:NativeCharacterRecord,offset:number,length:number){
  if(offset<0||offset+length>record.bytes.length){
    throw new RangeError(`Native character record +0x${offset.toString(16)} is truncated`);
  }
}

function readU8(record:NativeCharacterRecord,offset:number):number{
  requireCharacterBytes(record,offset,1);
  return record.bytes[offset];
}

function writeU8(record:NativeCharacterRecord,offset:number,value:number){
  requireCharacterBytes(record,offset,1);
  record.bytes[offset]=value&255;
}

function readU16(record:NativeCharacterRecord,offset:number):number{
  return readU8(record,offset)|(readU8(record,offset+1)<<8);
}

function writeU16(record:NativeCharacterRecord,offset:number,value:number){
  writeU8(record,offset,value);
  writeU8(record,offset+1,value>>>8);
}

function readU32(record:NativeCharacterRecord,offset:number):number{
  return (
    readU8(record,offset)
    |(readU8(record,offset+1)<<8)
    |(readU8(record,offset+2)<<16)
    |(readU8(record,offset+3)<<24)
  )>>>0;
}

function writeU32(record:NativeCharacterRecord,offset:number,value:number){
  for(let index=0;index<4;index++)writeU8(record,offset+index,value>>>(index*8));
}

/** Original 0x408F2E character-record serializer. */
export const nativeWriteCharacterRecord=defineNativeFunction(
  {
    address:'0x00408F2E',
    name:'FUN_00408f2e',
    evidence:'docs/native-main/pseudocode/00408f2e.c'
  },
  (record:NativeCharacterRecord,output:Uint8Array):number=>{
    requireCharacterBytes(record,0,0x37);
    if(output.length<NATIVE_CHARACTER_SAVE_SIZE){
      throw new RangeError('Native character save record is truncated');
    }
    output.fill(0,0,NATIVE_CHARACTER_SAVE_SIZE);
    writeU16({bytes:output},0,readU32(record,4));
    output[2]=readU8(record,2);
    output[3]=readU8(record,0x2a);
    for(let index=0;index<5;index++)output[4+index]=readU8(record,0x15+index);
    for(let index=0;index<5;index++)output[9+index]=readU8(record,0x21+index);
    writeU16({bytes:output},0x0e,readU32(record,0x1c));
    output[0x10]=readU8(record,0x20);
    output[0x11]=readU8(record,0x2b);
    output[0x12]=readU8(record,0x2c);
    output[0x13]=readU8(record,0x2d);
    for(let index=0;index<9;index++)output[0x14+index]=readU8(record,0x2e+index);
    for(let index=0;index<3;index++)output[0x1d+index]=readU8(record,0x27+index);
    return NATIVE_CHARACTER_SAVE_SIZE;
  }
);

/** Original 0x409188 character-record loader. */
export const nativeReadCharacterRecord=defineNativeFunction(
  {
    address:'0x00409188',
    name:'FUN_00409188',
    evidence:'docs/native-main/pseudocode/00409188.c'
  },
  (record:NativeCharacterRecord,input:Uint8Array):number=>{
    requireCharacterBytes(record,0,0x37);
    if(input.length<NATIVE_CHARACTER_SAVE_SIZE){
      throw new RangeError('Native character input record is truncated');
    }
    writeU32(record,4,readU16({bytes:input},0));
    writeU8(record,2,input[2]);
    writeU8(record,0x2a,input[3]);
    for(let index=0;index<5;index++)writeU8(record,0x15+index,input[4+index]);
    for(let index=0;index<5;index++)writeU8(record,0x21+index,input[9+index]);
    writeU32(record,0x1c,readU16({bytes:input},0x0e));
    writeU8(record,0x20,input[0x10]);
    writeU8(record,0x2b,input[0x11]);
    writeU8(record,0x2c,input[0x12]);
    writeU8(record,0x2d,input[0x13]);
    for(let index=0;index<9;index++)writeU8(record,0x2e+index,input[0x14+index]);
    for(let index=0;index<3;index++)writeU8(record,0x27+index,input[0x1d+index]);
    return NATIVE_CHARACTER_SAVE_SIZE;
  }
);
