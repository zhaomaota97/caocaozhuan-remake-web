import {defineNativeFunction} from '../registry';
import {NATIVE_E_PARTITION_SIZE} from './battleSave';

export interface NativeScenarioObject {bytes:Uint8Array;}


const SCENARIO_RECORD_COUNT=0x73;
const SCENARIO_RECORD_STRIDE=0x40;
const SCENARIO_RECORD_BASE=0x2044;
const SCENARIO_OBJECT_SIZE=0x3e91;
export const NATIVE_SCENARIO_SCRIPT_FLAG_COUNT=0x800;

function requireRange(record:NativeScenarioObject,offset:number,length:number){
  if(offset<0||offset+length>record.bytes.length){
    throw new RangeError(`Native scenario-object range +0x${offset.toString(16)} is truncated`);
  }
}

function readU8(record:NativeScenarioObject,offset:number):number{
  requireRange(record,offset,1);
  return record.bytes[offset];
}

function writeU8(record:NativeScenarioObject,offset:number,value:number){
  requireRange(record,offset,1);
  record.bytes[offset]=value&0xff;
}

function readU16(record:NativeScenarioObject,offset:number):number{
  return readU8(record,offset)|(readU8(record,offset+1)<<8);
}

function writeU16(record:NativeScenarioObject,offset:number,value:number){
  writeU8(record,offset,value);
  writeU8(record,offset+1,value>>>8);
}

function readU32(record:NativeScenarioObject,offset:number):number{
  return (readU16(record,offset)|(readU16(record,offset+2)<<16))>>>0;
}

function writeU32(record:NativeScenarioObject,offset:number,value:number){
  writeU16(record,offset,value);
  writeU16(record,offset+2,value>>>16);
}

function dateValue(record:NativeScenarioObject,offset:number):number{
  const value=readU32(record,offset);
  return value|0;
}

function writeDateValue(record:NativeScenarioObject,offset:number,value:number){
  writeU32(record,offset,value>>>0);
}

function readBytes(record:NativeScenarioObject,offset:number,length:number):Uint8Array{
  requireRange(record,offset,length);
  return record.bytes.slice(offset,offset+length);
}

function writeBytes(record:NativeScenarioObject,offset:number,value:Uint8Array){
  requireRange(record,offset,value.length);
  record.bytes.set(value,offset);
}

/**
 * Browser-side projection of native script flags. EEX opcode 11 writes
 * `+0x38 + index*4` through 0x4184D1; opcode 5 reads the same table through
 * 0x4184B2, and opcode 10 clears its first 0x100 entries via 0x415AD7.
 */
export function readScenarioObjectScriptFlags(
  record:NativeScenarioObject
):number[]{
  return Array.from(
    {length:NATIVE_SCENARIO_SCRIPT_FLAG_COUNT},
    (_value,index)=>readU32(record,0x38+index*4)
  );
}

export function writeScenarioObjectScriptFlags(
  record:NativeScenarioObject,flags:ArrayLike<number>
):void{
  for(let index=0;index<NATIVE_SCENARIO_SCRIPT_FLAG_COUNT;index++){
    writeU32(record,0x38+index*4,flags[index]??0);
  }
}

/** Opcode 18 stores `selection + 1`; opcode 19 compares this dword. */
export function readScenarioObjectChoiceResult(
  record:NativeScenarioObject
):number{
  return readU32(record,0x2038);
}

export function writeScenarioObjectChoiceResult(
  record:NativeScenarioObject,value:number
):void{
  writeU32(record,0x2038,value>>>0);
}

/** Opcode 40 scenario runtime option stored at +0x203C. */
export function readScenarioObjectRuntimeOption(
  record:NativeScenarioObject
):number{
  return readU32(record,0x203c);
}

export function writeScenarioObjectRuntimeOption(
  record:NativeScenarioObject,value:number
):void{
  writeU32(record,0x203c,value>>>0);
}

/**
 * Native script-loader position. 0x410273 indexes the EEX entry table with
 * object +4, then adds object +8 to form the live cursor.
 */
export function readScenarioObjectScriptEntryIndex(
  record:NativeScenarioObject
):number{
  return dateValue(record,4);
}

export function readScenarioObjectScriptByteOffset(
  record:NativeScenarioObject
):number{
  return dateValue(record,8);
}

export function writeScenarioObjectScriptPosition(
  record:NativeScenarioObject,entryIndex:number,byteOffset:number
):void{
  writeDateValue(record,4,entryIndex);
  writeDateValue(record,8,byteOffset);
}


/** Original 0x410506: decode the ten-byte auxiliary block into scenario fields. */
export const nativeReadScenarioAux=defineNativeFunction(
  {
    address:'0x00410506',
    name:'FUN_00410506',
    evidence:'docs/native-main/pseudocode/00410506.c'
  },
  (record:NativeScenarioObject,aux:Uint8Array|undefined):number=>{
    if(aux===undefined)return 0x400;
    if(aux.length<10)throw new RangeError('Native scenario auxiliary block must be 10 bytes');
    const view=new DataView(aux.buffer,aux.byteOffset,aux.byteLength);
    writeDateValue(record,4,view.getInt16(0,true));
    writeDateValue(record,8,view.getInt16(2,true));
    writeU16(record,0x10,view.getUint16(4,true));
    writeDateValue(record,0x14,view.getInt16(6,true));
    writeDateValue(record,0x24,view.getInt16(8,true));
    return 10;
  }
);

/** Original 0x410470: encode the five low words of the scenario auxiliary fields. */
export const nativeWriteScenarioAux=defineNativeFunction(
  {
    address:'0x00410470',
    name:'FUN_00410470',
    evidence:'docs/native-main/pseudocode/00410470.c'
  },
  (record:NativeScenarioObject,aux:Uint8Array|undefined):number=>{
    if(aux===undefined)return 0x400;
    if(aux.length<10)throw new RangeError('Native scenario auxiliary block must be 10 bytes');
    const view=new DataView(aux.buffer,aux.byteOffset,aux.byteLength);
    view.setUint16(0,readU16(record,4),true);
    view.setUint16(2,readU16(record,8),true);
    view.setUint16(4,readU16(record,0x10),true);
    view.setUint16(6,readU16(record,0x14),true);
    view.setUint16(8,readU16(record,0x24),true);
    return 10;
  }
);

/**
 * Original 0x417A54 payload decoder. Stream open/version handling belongs to
 * the file host; this port preserves the complete native field read order.
 */
export const nativeReadScenarioObject=defineNativeFunction(
  {
    address:'0x00417A54',
    name:'FUN_00417a54',
    evidence:'docs/native-main/pseudocode/00417a54.c'
  },
  (record:NativeScenarioObject,source:Uint8Array):number=>{
    requireRange(record,0,SCENARIO_OBJECT_SIZE);
    if(source.length<NATIVE_E_PARTITION_SIZE){
      throw new RangeError(`Native E partition must contain ${NATIVE_E_PARTITION_SIZE} bytes`);
    }
    let cursor=0;
    const take=(length:number):Uint8Array=>{
      const value=source.subarray(cursor,cursor+length);
      cursor+=length;
      return value;
    };
    const takeU8=()=>take(1)[0];
    const takeU16=()=>{
      const value=take(2);
      return value[0]|(value[1]<<8);
    };
    const takeU32=()=>{
      const value=take(4);
      return (value[0]|(value[1]<<8)|(value[2]<<16)|(value[3]<<24))>>>0;
    };
    for(let slot=0;slot<SCENARIO_RECORD_COUNT;slot++){
      const base=SCENARIO_RECORD_BASE+slot*SCENARIO_RECORD_STRIDE;
      writeU32(record,base,takeU32());
      writeU8(record,base+4,takeU8());
      writeU8(record,base+5,takeU8());
      writeU32(record,base+8,takeU32());
      writeU8(record,base+0x0c,takeU8());
      writeU16(record,base+0x0e,takeU16());
      writeU8(record,base+0x10,takeU8());
      writeU8(record,base+0x11,takeU8());
    }
    writeBytes(record,0x3d10,take(0x181));
    writeU8(record,0x3d0e,takeU8());
    writeU8(record,0x3d0f,takeU8());
    writeBytes(record,0x3d04,take(8));
    for(let index=0;index<0x800;index++){
      writeU32(record,0x38+index*4,takeU32());
    }
    writeU32(record,0x2038,takeU32());
    writeU32(record,0x203c,takeU32());
    return nativeReadScenarioAux(record,take(10));
  }
);

/** Original 0x417C84 payload encoder, including the ten-byte auxiliary tail. */
export const nativeWriteScenarioObject=defineNativeFunction(
  {
    address:'0x00417C84',
    name:'FUN_00417c84',
    evidence:'docs/native-main/pseudocode/00417c84.c'
  },
  (record:NativeScenarioObject,output=new Uint8Array(NATIVE_E_PARTITION_SIZE)):number=>{
    requireRange(record,0,SCENARIO_OBJECT_SIZE);
    if(output.length<NATIVE_E_PARTITION_SIZE){
      throw new RangeError(`Native E partition must contain ${NATIVE_E_PARTITION_SIZE} bytes`);
    }
    let cursor=0;
    const putU8=(value:number)=>{
      output[cursor++]=value&0xff;
    };
    const putU16=(value:number)=>{
      putU8(value);putU8(value>>>8);
    };
    const putU32=(value:number)=>{
      putU16(value);putU16(value>>>16);
    };
    for(let slot=0;slot<SCENARIO_RECORD_COUNT;slot++){
      const base=SCENARIO_RECORD_BASE+slot*SCENARIO_RECORD_STRIDE;
      putU32(readU32(record,base));
      putU8(readU8(record,base+4));
      putU8(readU8(record,base+5));
      putU32(readU32(record,base+8));
      putU8(readU8(record,base+0x0c));
      putU16(readU16(record,base+0x0e));
      putU8(readU8(record,base+0x10));
      putU8(readU8(record,base+0x11));
    }
    output.set(readBytes(record,0x3d10,0x181),cursor);cursor+=0x181;
    putU8(readU8(record,0x3d0e));
    putU8(readU8(record,0x3d0f));
    output.set(readBytes(record,0x3d04,8),cursor);cursor+=8;
    for(let index=0;index<0x800;index++){
      putU32(readU32(record,0x38+index*4));
    }
    putU32(readU32(record,0x2038));
    putU32(readU32(record,0x203c));
    const aux=new Uint8Array(10);
    nativeWriteScenarioAux(record,aux);
    output.set(aux,cursor);cursor+=10;
    return cursor;
  }
);

/**
 * Serialized scenario-object offset for the pair at object +0x3D04/+0x3D08.
 * 115*15 record bytes + 0x181 block + bytes +0x3D0E/+0x3D0F.
 */
export const NATIVE_SCENARIO_LOOKUP_OFFSET=1725+0x181+2;

export interface NativeScenarioLookup {
  victoryUnitId?:number;
  defeatUnitId?:number;
}

/** Original 0x44F7F0 active-flag and unit-id comparison. */
export const nativeScenarioLookupMatches=defineNativeFunction(
  {
    address:'0x0044F7F0',
    name:'FUN_0044f7f0',
    evidence:'docs/native-main/pseudocode/0044f7f0.c'
  },
  (block:Uint8Array,unitId:number):boolean=>{
    if(block.length<4)throw new RangeError('Native scenario lookup block is truncated');
    const view=new DataView(block.buffer,block.byteOffset,block.byteLength);
    return (view.getUint16(0,true)&1)!==0&&view.getUint16(2,true)===(unitId&0xffff);
  }
);

/** Original 0x44F7D0: query the victory target block at object +0x3D04. */
export const nativeScenarioVictoryLookup=defineNativeFunction(
  {
    address:'0x0044F7D0',
    name:'FUN_0044f7d0',
    evidence:'docs/native-main/pseudocode/0044f7d0.c'
  },
  (block:Uint8Array,unitId:number):boolean=>
    nativeScenarioLookupMatches(block,unitId)
);

/** Original 0x44F860: query the defeat target block at object +0x3D08. */
export const nativeScenarioDefeatLookup=defineNativeFunction(
  {
    address:'0x0044F860',
    name:'FUN_0044f860',
    evidence:'docs/native-main/pseudocode/0044f860.c'
  },
  (block:Uint8Array,unitId:number):boolean=>
    nativeScenarioLookupMatches(block,unitId)
);

export function readNativeScenarioLookup(source:Uint8Array):NativeScenarioLookup{
  if(source.length!==NATIVE_E_PARTITION_SIZE){
    throw new RangeError(`Native E partition must be ${NATIVE_E_PARTITION_SIZE} bytes`);
  }
  const block=source.subarray(NATIVE_SCENARIO_LOOKUP_OFFSET,NATIVE_SCENARIO_LOOKUP_OFFSET+8);
  const view=new DataView(block.buffer,block.byteOffset,block.byteLength);
  return {
    victoryUnitId:(view.getUint16(0,true)&1)!==0?view.getUint16(2,true):undefined,
    defeatUnitId:(view.getUint16(4,true)&1)!==0?view.getUint16(6,true):undefined
  };
}
