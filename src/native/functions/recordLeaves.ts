import {defineNativeFunction} from '../registry';

export interface NativeLeafRecord {bytes:Uint8Array;}

function write8(record:NativeLeafRecord,offset:number,value:number):void{
  if(offset>=record.bytes.length)throw new RangeError('Native leaf record is truncated');
  record.bytes[offset]=value&255;
}

function read8(record:NativeLeafRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError('Native leaf record is truncated');
  return value;
}

function write16(record:NativeLeafRecord,offset:number,value:number):void{
  write8(record,offset,value);
  write8(record,offset+1,value>>>8);
}

function read16(record:NativeLeafRecord,offset:number):number{
  return read8(record,offset)|(read8(record,offset+1)<<8);
}

function write32(record:NativeLeafRecord,offset:number,value:number):void{
  for(let index=0;index<4;index++)write8(record,offset+index,value>>>(index*8));
}

/** Original 0x40B8C0 clear the first dword. */
export const nativeClearRecordDword00=defineNativeFunction(
  {address:'0x0040B8C0',name:'FUN_0040b8c0',evidence:'docs/native-main/pseudocode/0040b8c0.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    write32(record,0,0);
    return record;
  }
);

/** Original 0x40BE60 character-record pointer by unit id. */
export const nativeCharacterRecordPointer=defineNativeFunction(
  {address:'0x0040BE60',name:'FUN_0040be60',evidence:'docs/native-main/pseudocode/0040be60.c'},
  (unitId:number):number=>(unitId>>>0)<0x200?0x004a1b68+(unitId>>>0)*0x48:0
);

/** Original 0x40EDAB write dword value 0x9F at +0x10. */
export const nativeSetRecordDword10_9f=defineNativeFunction(
  {address:'0x0040EDAB',name:'FUN_0040edab',evidence:'docs/native-main/pseudocode/0040edab.c'},
  (record:NativeLeafRecord):void=>write32(record,0x10,0x9f)
);

/** Original 0x42A970 clear the first word and return the record. */
export const nativeClearRecordWord00=defineNativeFunction(
  {address:'0x0042A970',name:'FUN_0042a970',evidence:'docs/native-main/pseudocode/0042a970.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    write16(record,0,0);
    return record;
  }
);

/** Original 0x42AAB0 set the first word to FFFF and return the record. */
export const nativeSetRecordWord00Ffff=defineNativeFunction(
  {address:'0x0042AAB0',name:'FUN_0042aab0',evidence:'docs/native-main/pseudocode/0042aab0.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    write16(record,0,0xffff);
    return record;
  }
);

/** Original 0x42B4F0 clear the first byte and return the record. */
export const nativeClearRecordByte00=defineNativeFunction(
  {address:'0x0042B4F0',name:'FUN_0042b4f0',evidence:'docs/native-main/pseudocode/0042b4f0.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    write8(record,0,0);
    return record;
  }
);

/** Original 0x455D93 write dword at +0. */
export const nativeSetRecordDword00_455d93=defineNativeFunction(
  {address:'0x00455D93',name:'FUN_00455d93',evidence:'docs/native-main/pseudocode/00455d93.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0,value)
);

/** Original 0x45F650 write dword at +0. */
export const nativeSetRecordDword00_45f650=defineNativeFunction(
  {address:'0x0045F650',name:'FUN_0045f650',evidence:'docs/native-main/pseudocode/0045f650.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0,value)
);

export const nativeSetRecordDword0c=defineNativeFunction(
  {address:'0x00472880',name:'FUN_00472880',evidence:'docs/native-main/pseudocode/00472880.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x0c,value)
);

export const nativeSetRecordDword10=defineNativeFunction(
  {address:'0x004728A0',name:'FUN_004728a0',evidence:'docs/native-main/pseudocode/004728a0.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x10,value)
);

export const nativeSetRecordDword50=defineNativeFunction(
  {address:'0x00472A30',name:'FUN_00472a30',evidence:'docs/native-main/pseudocode/00472a30.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x50,value)
);

export const nativeTripleRecordByte13=defineNativeFunction(
  {address:'0x00472BD0',name:'FUN_00472bd0',evidence:'docs/native-main/pseudocode/00472bd0.c'},
  (record:NativeLeafRecord,index:number):number=>read8(record,(index&255)*3+0x13)
);

export const nativeTripleRecordByte14=defineNativeFunction(
  {address:'0x00472BF0',name:'FUN_00472bf0',evidence:'docs/native-main/pseudocode/00472bf0.c'},
  (record:NativeLeafRecord,index:number):number=>read8(record,(index&255)*3+0x14)
);

export const nativeTripleRecordByte15=defineNativeFunction(
  {address:'0x00472C10',name:'FUN_00472c10',evidence:'docs/native-main/pseudocode/00472c10.c'},
  (record:NativeLeafRecord,index:number):number=>read8(record,(index&255)*3+0x15)
);

export const nativeSetRecordDword24=defineNativeFunction(
  {address:'0x00472FD0',name:'FUN_00472fd0',evidence:'docs/native-main/pseudocode/00472fd0.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x24,value)
);

export const nativeSetRecordDword08=defineNativeFunction(
  {address:'0x004730F0',name:'FUN_004730f0',evidence:'docs/native-main/pseudocode/004730f0.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,8,value)
);

export const nativeSetRecordDword18=defineNativeFunction(
  {address:'0x0047C567',name:'FUN_0047c567',evidence:'docs/native-main/pseudocode/0047c567.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x18,value)
);

export const nativeSetRecordDword1c=defineNativeFunction(
  {address:'0x0047C57D',name:'FUN_0047c57d',evidence:'docs/native-main/pseudocode/0047c57d.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x1c,value)
);

export const nativeSetRecordDword20=defineNativeFunction(
  {address:'0x0047C593',name:'FUN_0047c593',evidence:'docs/native-main/pseudocode/0047c593.c'},
  (record:NativeLeafRecord,value:number):void=>write32(record,0x20,value)
);

/** Original 0x47FA78 mirror one dword into the first two dwords. */
export const nativeMirrorRecordDwords=defineNativeFunction(
  {address:'0x0047FA78',name:'FUN_0047fa78',evidence:'docs/native-main/pseudocode/0047fa78.c'},
  (record:NativeLeafRecord,value:number):void=>{
    write32(record,0,value);
    write32(record,4,value);
  }
);

/** Original 0x47FA9E unsigned floor subtraction. */
export const nativeUnsignedFloorSubtract=defineNativeFunction(
  {address:'0x0047FA9E',name:'FUN_0047fa9e',evidence:'docs/native-main/pseudocode/0047fa9e.c'},
  (value:number,amount:number):number=>{
    const left=value>>>0,right=amount>>>0;
    return right<left?(left-right)|0:0;
  }
);

/** Original 0x47FC7D NUL-terminated byte copy. */
export const nativeCopyNullTerminated=defineNativeFunction(
  {address:'0x0047FC7D',name:'FUN_0047fc7d',evidence:'docs/native-main/pseudocode/0047fc7d.c'},
  (destination:Uint8Array,source:Uint8Array):Uint8Array=>{
    let cursor=0;
    while(cursor<source.length&&source[cursor]!==0){
      if(cursor>=destination.length)throw new RangeError('Native string destination is truncated');
      destination[cursor]=source[cursor];
      cursor++;
    }
    if(cursor>=destination.length)throw new RangeError('Native string destination is truncated');
    destination[cursor]=0;
    return destination;
  }
);

/** Original 0x47FC3C native multibyte lead-byte predicate. */
export const nativeTextByteNeedsSecond=defineNativeFunction(
  {address:'0x0047FC3C',name:'FUN_0047fc3c',evidence:'docs/native-main/pseudocode/0047fc3c.c'},
  (value:number):0|1=>(value>>>0)>=0x80&&(value>>>0)<=0xfe?1:0
);

/** Original 0x40B73E write two dwords and return the record. */
export const nativeSetRecordDwords00_04=defineNativeFunction(
  {address:'0x0040B73E',name:'FUN_0040b73e',evidence:'docs/native-main/pseudocode/0040b73e.c'},
  (record:NativeLeafRecord,first:number,second:number):NativeLeafRecord=>{
    write32(record,0,first);
    write32(record,4,second);
    return record;
  }
);

/** Original 0x40FC1A copy five input dwords into the record. */
export const nativeCopyFiveDwordsIn=defineNativeFunction(
  {address:'0x0040FC1A',name:'FUN_0040fc1a',evidence:'docs/native-main/pseudocode/0040fc1a.c'},
  (record:NativeLeafRecord,input:ArrayLike<number>):void=>{
    for(let index=0;index<5;index++)write32(record,index*4,input[index]??0);
  }
);

/** Original 0x40FC66 copy five record dwords to the output. */
export const nativeCopyFiveDwordsOut=defineNativeFunction(
  {address:'0x0040FC66',name:'FUN_0040fc66',evidence:'docs/native-main/pseudocode/0040fc66.c'},
  (record:NativeLeafRecord,output:Uint32Array):void=>{
    for(let index=0;index<5;index++){
      let value=0;
      for(let byteIndex=0;byteIndex<4;byteIndex++){
        value|=read8(record,index*4+byteIndex)<<(byteIndex*8);
      }
      output[index]=value>>>0;
    }
  }
);

/** Original 0x41F980 standard string-value initializer. */
export const nativeInitializeStringValue=defineNativeFunction(
  {address:'0x0041F980',name:'_String_val<>',evidence:'docs/native-main/pseudocode/0041f980.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    write32(record,0x10,0);
    write32(record,0x14,0);
    return record;
  }
);

/** Original 0x42AE90 read the two words at +0x1E and +0x20. */
export const nativeReadRecordWords1e20=defineNativeFunction(
  {address:'0x0042AE90',name:'FUN_0042ae90',evidence:'docs/native-main/pseudocode/0042ae90.c'},
  (record:NativeLeafRecord):[number,number]=>[read16(record,0x1e),read16(record,0x20)]
);

/** Original 0x42B040 copy +0x1E/+0x20 into +0x22/+0x24. */
export const nativeCopyRecordWords1e20=defineNativeFunction(
  {address:'0x0042B040',name:'FUN_0042b040',evidence:'docs/native-main/pseudocode/0042b040.c'},
  (record:NativeLeafRecord):void=>{
    write16(record,0x22,read16(record,0x1e));
    write16(record,0x24,read16(record,0x20));
  }
);

/** Original 0x43B420 coordinate-pair equality. */
export const nativePositionsEqual=defineNativeFunction(
  {address:'0x0043B420',name:'FUN_0043b420',evidence:'docs/native-main/pseudocode/0043b420.c'},
  (first:NativeLeafRecord,second:NativeLeafRecord):0|1=>
    read8(first,0)===read8(second,0)&&read8(first,1)===read8(second,1)?1:0
);

/** Original 0x449B27 direction-to-direction-bit mapping. */
export const nativeDirectionBit=defineNativeFunction(
  {address:'0x00449B27',name:'FUN_00449b27',evidence:'docs/native-main/pseudocode/00449b27.c'},
  (direction:number):number=>{
    switch(direction&255){
      case 0:return 0x20;
      case 1:return 0x08;
      case 2:return 0x40;
      case 3:return 0x10;
      default:return 0x40;
    }
  }
);

/** Original 0x45D2BD lookup of a byte in the fixed list at +0x0A. */
export const nativeFindIndexedByte=defineNativeFunction(
  {address:'0x0045D2BD',name:'FUN_0045d2bd',evidence:'docs/native-main/pseudocode/0045d2bd.c'},
  (record:NativeLeafRecord,value:number):number=>{
    const count=(
      read8(record,4)|(read8(record,5)<<8)
      |(read8(record,6)<<16)|(read8(record,7)<<24)
    )>>>0;
    for(let index=0;index<count;index++){
      if(read8(record,index+0x0a)===(value&255))return index;
    }
    return 0xff;
  }
);

/** Original 0x409620 write the second byte of an indexed triplet. */
export const nativeSetTripleByte2f=defineNativeFunction(
  {address:'0x00409620',name:'FUN_00409620',evidence:'docs/native-main/pseudocode/00409620.c'},
  (record:NativeLeafRecord,index:number,value:number):void=>
    write8(record,(index&255)*3+0x2f,value)
);

/** Original 0x409650 write the third byte of an indexed triplet. */
export const nativeSetTripleByte30=defineNativeFunction(
  {address:'0x00409650',name:'FUN_00409650',evidence:'docs/native-main/pseudocode/00409650.c'},
  (record:NativeLeafRecord,index:number,value:number):void=>
    write8(record,(index&255)*3+0x30,value)
);

/** Original 0x461448 write three dwords at +0/+4/+8. */
export const nativeSetRecordDwords00_04_08=defineNativeFunction(
  {address:'0x00461448',name:'FUN_00461448',evidence:'docs/native-main/pseudocode/00461448.c'},
  (record:NativeLeafRecord,first:number,second:number,third:number):void=>{
    write32(record,0,first);
    write32(record,4,second);
    write32(record,8,third);
  }
);

/** Original 0x4735FE decrement a nonzero byte at +0x78. */
export const nativeDecrementRecordByte78=defineNativeFunction(
  {address:'0x004735FE',name:'FUN_004735fe',evidence:'docs/native-main/pseudocode/004735fe.c'},
  (record:NativeLeafRecord):void=>{
    const value=read8(record,0x78);
    if(value!==0)write8(record,0x78,value-1);
  }
);

/** Original 0x407757 scenario-unit name formatter. */
export const nativeFormatUnitName=defineNativeFunction(
  {address:'0x00407757',name:'FUN_00407757',evidence:'docs/native-main/pseudocode/00407757.c'},
  (record:NativeLeafRecord):Uint8Array=>{
    let input=8,output=0x37;
    while(read8(record,input)!==0){
      const value=read8(record,input++);
      if(value<0x30||value>0x39)write8(record,output++,value);
      if(output-0x37>=15)break;
    }
    write8(record,output,0);
    return record.bytes.subarray(0x37,output);
  }
);
