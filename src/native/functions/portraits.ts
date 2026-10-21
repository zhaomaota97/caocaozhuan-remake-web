import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';

function byte(record:NativeRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native portrait field +0x${offset.toString(16)} is missing`);
  return value;
}

function word(record:NativeRecord,offset:number):number{
  return byte(record,offset)|(byte(record,offset+1)<<8);
}

function dword(record:NativeRecord,offset:number):number{
  return (
    byte(record,offset)|(byte(record,offset+1)<<8)
    |(byte(record,offset+2)<<16)|(byte(record,offset+3)<<24)
  )>>>0;
}

/** Original 0x4075A7 character portrait resource selector. */
export const nativePortraitIndex=defineNativeFunction(
  {
    address:'0x004075A7',
    name:'FUN_004075a7',
    evidence:'docs/native-main/pseudocode/004075a7.c'
  },
  (character:NativeRecord,common:NativeRecord):number=>{
    const unitId=word(character,0)&0xfff;
    const flags=byte(common,0x11);
    const stored=(dword(character,4)+7)>>>0;
    if(unitId===0){
      const phase=byte(common,6);
      const base=phase<2?0:4;
      const low=flags&0x0f;
      return base+(low===1?1:low===2?2:low===3?3:0);
    }
    if(unitId===1){
      if((flags&0x0f)===4)return 0xe0;
      if((flags&0x80)===0)return 0xdf;
      return stored;
    }
    if(unitId===0x23)return (flags&0x10)===0?stored:0xd6;
    if(unitId===8)return (flags&0x20)===0?stored:0xe2;
    if(unitId===4)return (flags&0x40)===0?stored:0xe3;
    return stored;
  }
);
