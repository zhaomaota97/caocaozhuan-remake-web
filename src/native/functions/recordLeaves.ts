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

/** Original 0x42AA80 roster element initialization and 0x3000 tag. */
export const nativeInitializeRosterElement=defineNativeFunction(
  {
    address:'0x0042AA80',
    name:'FUN_0042aa80',
    evidence:'docs/native-main/pseudocode/0042aa80.c'
  },
  (record:NativeLeafRecord):NativeLeafRecord=>{
    nativeSetRecordWord00Ffff(record);
    if(record.bytes.length<5)throw new RangeError('Native roster element is truncated');
    record.bytes[4]=0;
    record.bytes[0]=0;
    record.bytes[1]=0x30;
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

/** Original 0x47FCA0 append a NUL-terminated byte string. */
export const nativeAppendNullTerminated=defineNativeFunction(
  {
    address:'0x0047FCA0',name:'FUN_0047fca0',
    evidence:'docs/native-main/pseudocode/0047fca0.c'
  },
  (destination:Uint8Array,source:Uint8Array):Uint8Array=>{
    const offset=nativeStringLength(destination);
    nativeCopyNullTerminated(destination.subarray(offset),source);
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

/** Original 0x40DC60 copy two bytes to the target and advance the source cursor. */
export const nativeCopyTwoBytes=defineNativeFunction(
  {address:'0x0040DC60',name:'FUN_0040dc60',evidence:'docs/native-main/pseudocode/0040dc60.c'},
  (target:NativeLeafRecord,source:NativeLeafRecord,sourceOffset=0):number=>{
    write8(target,0,read8(source,sourceOffset));
    write8(target,1,read8(source,sourceOffset+1));
    return sourceOffset+2;
  }
);

/** Original 0x40DC97 write two bytes to the target and advance its cursor. */
export const nativeWriteTwoBytes=defineNativeFunction(
  {address:'0x0040DC97',name:'FUN_0040dc97',evidence:'docs/native-main/pseudocode/0040dc97.c'},
  (source:NativeLeafRecord,target:NativeLeafRecord,targetOffset=0):number=>{
    write8(target,targetOffset,read8(source,0));
    write8(target,targetOffset+1,read8(source,1));
    return targetOffset+2;
  }
);

/** Original 0x40E030 copy one three-byte equipment triplet. */
export const nativeReadTriplet=defineNativeFunction(
  {address:'0x0040E030',name:'FUN_0040e030',evidence:'docs/native-main/pseudocode/0040e030.c'},
  (record:NativeLeafRecord,output:NativeLeafRecord,index:number):NativeLeafRecord=>{
    const offset=(index&255)*3+0x2e;
    write8(output,0,read8(record,offset));
    write8(output,1,read8(record,offset+1));
    write8(output,2,read8(record,offset+2));
    return output;
  }
);

/** Original 0x40FB00 lowercase ASCII to uppercase. */
export const nativeUppercaseAscii=defineNativeFunction(
  {address:'0x0040FB00',name:'FUN_0040fb00',evidence:'docs/native-main/pseudocode/0040fb00.c'},
  (value:number):number=>{
    const byte=value&255;
    return byte>0x60&&byte<0x7b?byte-0x20:byte;
  }
);

/** Original 0x41A130 clear four dwords and byte +0x10. */
export const nativeClearRecord10=defineNativeFunction(
  {address:'0x0041A130',name:'FUN_0041a130',evidence:'docs/native-main/pseudocode/0041a130.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    for(let index=0;index<4;index++)write32(record,index*4,0);
    write8(record,0x10,0);
    return record;
  }
);

/** Original 0x4269F6 round a word down to a divisor multiple. */
export const nativeFloorToMultiple=defineNativeFunction(
  {address:'0x004269F6',name:'FUN_004269f6',evidence:'docs/native-main/pseudocode/004269f6.c'},
  (divisor:number,value:number):number=>{
    const left=divisor&0xffff,right=value&0xffff;
    const remainder=left===0?NaN:right%left;
    return Number.isNaN(remainder)?right:(right-remainder)&0xffff;
  }
);

/** Original 0x426A3C fill byte destination. */
export const nativeFillBytes=defineNativeFunction(
  {address:'0x00426A3C',name:'FUN_00426a3c',evidence:'docs/native-main/pseudocode/00426a3c.c'},
  (destination:Uint8Array,count:number,value:number):void=>{
    destination.fill(value&255,0,Math.min(destination.length,count>>>0));
  }
);

/** Original 0x426A71 fill word destination. */
export const nativeFillWords=defineNativeFunction(
  {address:'0x00426A71',name:'FUN_00426a71',evidence:'docs/native-main/pseudocode/00426a71.c'},
  (destination:Uint16Array,count:number,value:number):void=>{
    destination.fill(value&0xffff,0,Math.min(destination.length,count>>>0));
  }
);

/** Original 0x427837 low-word divide-by-eight ceiling. */
export const nativeWordDiv8Ceil=defineNativeFunction(
  {address:'0x00427837',name:'FUN_00427837',evidence:'docs/native-main/pseudocode/00427837.c'},
  (value:number):number=>{
    const word=value&0xffff;
    const base=word>>3;
    return word&7?base+1:base;
  }
);

/** Original 0x42A9B0 masked word write at +0. */
export const nativeSetMaskedWord00=defineNativeFunction(
  {address:'0x0042A9B0',name:'FUN_0042a9b0',evidence:'docs/native-main/pseudocode/0042a9b0.c'},
  (record:NativeLeafRecord,value:number,mask:number):void=>{
    const current=read16(record,0),bits=mask&0xffff;
    write16(record,0,(current&~bits)|(value&bits));
  }
);

/** Original 0x42AE10 masked word write at +0x28. */
export const nativeSetMaskedWord28=defineNativeFunction(
  {address:'0x0042AE10',name:'FUN_0042ae10',evidence:'docs/native-main/pseudocode/0042ae10.c'},
  (record:NativeLeafRecord,value:number,mask:number):void=>{
    const current=read16(record,0x28),bits=mask&0xffff;
    write16(record,0x28,(current&~bits)|(value&bits));
  }
);

/** Original 0x435182 effect target-relation class predicate. */
export const nativeEffectRelationClass=defineNativeFunction(
  {address:'0x00435182',name:'FUN_00435182',evidence:'docs/native-main/pseudocode/00435182.c'},
  (value:number):0|1=>{
    const byte=value&255;
    return byte>=0x12&&byte<=0x16?1:0;
  }
);

/** Original 0x43D0B1 effect category radius mapping. */
export const nativeEffectRadius=defineNativeFunction(
  {address:'0x0043D0B1',name:'FUN_0043d0b1',evidence:'docs/native-main/pseudocode/0043d0b1.c'},
  (value:number):number=>{
    switch(value&255){
      case 0x12:return 0x19;
      case 0x13:
      case 0x14:
      case 0x16:return 0x14;
      case 0x15:return 0x0f;
      default:return 0;
    }
  }
);

/** Original 0x442718 set the supplied bits at +0x0D. */
export const nativeSetRecordByte0dBits=defineNativeFunction(
  {address:'0x00442718',name:'FUN_00442718',evidence:'docs/native-main/pseudocode/00442718.c'},
  (record:NativeLeafRecord,value:number):void=>{
    const byte=value&255;
    write8(record,0x0d,(read8(record,0x0d)&~byte)|byte);
  }
);

/** Original 0x449AE8 flag byte to direction selector. */
export const nativeFlagsToDirection=defineNativeFunction(
  {address:'0x00449AE8',name:'FUN_00449ae8',evidence:'docs/native-main/pseudocode/00449ae8.c'},
  (flags:number):number=>{
    const value=flags>>>0;
    if((value&8)!==0)return 1;
    if((value&0x10)!==0)return 3;
    if((value&0x20)!==0)return 0;
    return 2;
  }
);

/** Original 0x455C3A effect category single-target predicate. */
export const nativeEffectSingleTarget=defineNativeFunction(
  {address:'0x00455C3A',name:'FUN_00455c3a',evidence:'docs/native-main/pseudocode/00455c3a.c'},
  (value:number):0|1=>[5,6,0x0b,0x0c,0x0e,0x0f,0x11,0x19,0x1a,0x1b,0x1c,0x1d]
    .includes(value&255)?1:0
);

/** Original 0x45C052 derived cursor byte at +9 from +8 and +0x110. */
export const nativeDeriveRecordByte09=defineNativeFunction(
  {address:'0x0045C052',name:'FUN_0045c052',evidence:'docs/native-main/pseudocode/0045c052.c'},
  (record:NativeLeafRecord):void=>{
    const value=read8(record,8);
    const limit=(
      read8(record,0x110)|(read8(record,0x111)<<8)
      |(read8(record,0x112)<<16)|(read8(record,0x113)<<24)
    )>>>0;
    write8(record,9,value<limit?0xff:value);
  }
);

/** Original 0x45D305 lookup in the byte list at +0x28. */
export const nativeFindLongIndexedByte=defineNativeFunction(
  {address:'0x0045D305',name:'FUN_0045d305',evidence:'docs/native-main/pseudocode/0045d305.c'},
  (record:NativeLeafRecord,value:number):number=>{
    const count=(
      read8(record,0x108)|(read8(record,0x109)<<8)
      |(read8(record,0x10a)<<16)|(read8(record,0x10b)<<24)
    )>>>0;
    for(let index=0;index<count;index++){
      if(read8(record,index+0x28)===(value&255))return index;
    }
    return 0xff;
  }
);

/** Original 0x461C40 three-dword state constructor. */
export const nativeInitializeThreeDwords=defineNativeFunction(
  {address:'0x00461C40',name:'FUN_00461c40',evidence:'docs/native-main/pseudocode/00461c40.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    write32(record,8,1);
    write32(record,0,0);
    write32(record,4,0);
    return record;
  }
);

/** Original 0x427F54 split a dword into 10000-radix quotient/remainder fields. */
export const nativeSplitBy10000=defineNativeFunction(
  {address:'0x00427F54',name:'FUN_00427f54',evidence:'docs/native-main/pseudocode/00427f54.c'},
  (value:number,remainderMode:number):number=>{
    const input=value>>>0,quotient=Math.floor(input/10000);
    return remainderMode===0?quotient>>>0:
      (((quotient>>>16)<<16)|(input%10000))>>>0;
  }
);

/** Original 0x47C260 clear five dwords and return the record. */
export const nativeClearFiveDwords=defineNativeFunction(
  {address:'0x0047C260',name:'FUN_0047c260',evidence:'docs/native-main/pseudocode/0047c260.c'},
  (record:NativeLeafRecord):NativeLeafRecord=>{
    for(let index=0;index<5;index++)write32(record,index*4,0);
    return record;
  }
);

/** Original 0x47C4DA vector value constructor. */
export const nativeInitializeVectorValue=defineNativeFunction(
  {
    address:'0x0047C4DA',
    name:'_Vector_val<>',
    evidence:'docs/native-main/pseudocode/0047c4da.c'
  },
  (record:NativeLeafRecord):NativeLeafRecord=>{
    nativeClearFiveDwords(record);
    for(const offset of [0x18,0x1c,0x20])write32(record,offset,0);
    return record;
  }
);

/** Original 0x47C617 global vector initialization entry. */
export const nativeInitializeGlobalVectorValue=defineNativeFunction(
  {
    address:'0x0047C617',
    name:'FUN_0047c617',
    evidence:'docs/native-main/pseudocode/0047c617.c'
  },
  (record:NativeLeafRecord):NativeLeafRecord=>
    nativeInitializeVectorValue(record)
);

/** Original 0x47FC5A NUL-terminated string length. */
export const nativeStringLength=defineNativeFunction(
  {address:'0x0047FC5A',name:'FUN_0047fc5a',evidence:'docs/native-main/pseudocode/0047fc5a.c'},
  (value:Uint8Array):number=>{
    const end=value.indexOf(0);
    return end<0?value.length:end;
  }
);

/** Original 0x47FCC3 native unsigned string comparison. */
export const nativeStringCompare=defineNativeFunction(
  {address:'0x0047FCC3',name:'FUN_0047fcc3',evidence:'docs/native-main/pseudocode/0047fcc3.c'},
  (left:Uint8Array,right:Uint8Array):-1|0|1=>{
    let index=0;
    while((left[index]??0)!==0){
      const first=left[index]??0,second=right[index]??0;
      if(first<second)return 1;
      if(first>second)return -1;
      index++;
    }
    return (right[index]??0)!==0?1:0;
  }
);

/** Original 0x47FD13 byte fill by dword blocks and tail. */
export const nativeFillMemory=defineNativeFunction(
  {address:'0x0047FD13',name:'FUN_0047fd13',evidence:'docs/native-main/pseudocode/0047fd13.c'},
  (destination:Uint8Array,length:number,value:number):void=>{
    destination.fill(value&255,0,Math.min(destination.length,length>>>0));
  }
);

function blendRows(
  width:number,rows:number,destinationEnd:number,sourceEnd:number,
  source:Uint8Array,destination:Uint8Array,operation:'and'|'or'|'xor',
  xorMode=0
):void{
  if(width<=0||rows<=0)return;
  let sourceIndex=0,destinationIndex=0;
  const destinationSkip=destinationEnd-width;
  const sourceSkip=sourceEnd-width;
  for(let row=0;row<rows;row++){
    for(let column=0;column<width;column++){
      if(sourceIndex>=source.length||destinationIndex>=destination.length)return;
      if(operation==='and')destination[destinationIndex]&=source[sourceIndex];
      else if(operation==='or')destination[destinationIndex]|=source[sourceIndex];
      else{
        if(xorMode!==7)destination[destinationIndex]&=0x0f;
        destination[destinationIndex]^=source[sourceIndex];
      }
      sourceIndex++;destinationIndex++;
    }
    sourceIndex+=sourceSkip;destinationIndex+=destinationSkip;
  }
}

/** Original 0x47F677 rectangle AND blend. */
export const nativeBlendRowsAnd=defineNativeFunction(
  {address:'0x0047F677',name:'FUN_0047f677',evidence:'docs/native-main/pseudocode/0047f677.c'},
  (width:number,rows:number,destinationEnd:number,sourceEnd:number,
    source:Uint8Array,destination:Uint8Array):void=>
    blendRows(width,rows,destinationEnd,sourceEnd,source,destination,'and')
);

/** Original 0x47F6B7 rectangle OR blend. */
export const nativeBlendRowsOr=defineNativeFunction(
  {address:'0x0047F6B7',name:'FUN_0047f6b7',evidence:'docs/native-main/pseudocode/0047f6b7.c'},
  (width:number,rows:number,destinationEnd:number,sourceEnd:number,
    source:Uint8Array,destination:Uint8Array):void=>
    blendRows(width,rows,destinationEnd,sourceEnd,source,destination,'or')
);

/** Original 0x47F6F7 rectangle XOR blend. */
export const nativeBlendRowsXor=defineNativeFunction(
  {address:'0x0047F6F7',name:'FUN_0047f6f7',evidence:'docs/native-main/pseudocode/0047f6f7.c'},
  (width:number,rows:number,destinationEnd:number,sourceEnd:number,
    source:Uint8Array,destination:Uint8Array,xorMode:number):void=>
    blendRows(width,rows,destinationEnd,sourceEnd,source,destination,'xor',xorMode)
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
