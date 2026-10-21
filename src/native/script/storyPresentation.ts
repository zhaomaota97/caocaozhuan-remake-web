import {defineNativeFunction} from '../registry';
import type {NativeMemory} from '../memory';
import type {NativeRecord} from '../functions/recordFields';

export const NATIVE_STORY_ACTOR_BASE=0x004b2b98;
export const NATIVE_STORY_ACTOR_COUNT=8;
export const NATIVE_STORY_ACTOR_SIZE=0x0c;

function readDword(record:NativeRecord,offset:number):number{
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

function writeDword(record:NativeRecord,offset:number,value:number):void{
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

export function nativeStoryActorRecords(memory:NativeMemory):NativeRecord[]{
  const base=NATIVE_STORY_ACTOR_BASE-memory.base;
  return Array.from({length:NATIVE_STORY_ACTOR_COUNT},(_,index)=>({
    bytes:memory.bytes.subarray(
      base+index*NATIVE_STORY_ACTOR_SIZE,
      base+(index+1)*NATIVE_STORY_ACTOR_SIZE
    )
  }));
}

export function initializeNativeStoryActorTable(memory:NativeMemory):void{
  for(const record of nativeStoryActorRecords(memory))writeDword(record,0,0xffff);
}

/** Original 0x432AA1: find a story actor by native unit id. */
export const nativeFindStoryActorSlot=defineNativeFunction(
  {
    address:'0x00432AA1',
    name:'FUN_00432aa1',
    evidence:'docs/native-main/pseudocode/00432aa1.c'
  },
  (records:NativeRecord[],unitId:number):number=>{
    for(let index=0;index<NATIVE_STORY_ACTOR_COUNT;index++){
      if(readDword(records[index],0)===(unitId>>>0))return index;
    }
    return 0xff;
  }
);

/** Original 0x4331BE: allocate and write a story actor record. */
export const nativeCreateStoryActor=defineNativeFunction(
  {
    address:'0x004331BE',
    name:'FUN_004331be',
    evidence:'docs/native-main/pseudocode/004331be.c'
  },
  (records:NativeRecord[],unitId:number,x:number,y:number):number=>{
    const slot=nativeFindStoryActorSlot(records,0xffff);
    if(slot===0xff)return slot;
    const record=records[slot];
    writeDword(record,0,unitId&0xffff);
    writeDword(record,4,x&0xffff);
    writeDword(record,8,(y&0xffff)+0x28);
    return slot;
  }
);

export interface NativeStoryActorStep {slot:number;x:number;y:number;}

/** Original 0x432AF4: derive the native per-tick story actor movement. */
export const nativeMoveStoryActor=defineNativeFunction(
  {
    address:'0x00432AF4',
    name:'FUN_00432af4',
    evidence:'docs/native-main/pseudocode/00432af4.c'
  },
  (records:NativeRecord[],unitId:number,targetX:number,targetY:number):NativeStoryActorStep[]=>{
    const slot=nativeFindStoryActorSlot(records,unitId);
    if(slot===0xff)return [];
    const record=records[slot];
    let x=readDword(record,4)|0;
    let y=readDword(record,8)|0;
    const destinationY=(targetY|0)+0x28;
    const absX=Math.abs(Math.trunc((destinationX(targetX)-x)/4));
    const absY=Math.abs(Math.trunc((destinationY-y)/4));
    const divisor=Math.min(absX,absY);
    let stepX=divisor===0?0:Math.trunc((destinationX(targetX)-x)/divisor);
    let stepY=divisor===0?0:Math.trunc((destinationY-y)/divisor);
    if(stepX===0)stepX=x<=destinationX(targetX)?1:-1;
    if(stepY===0)stepY=y<=destinationY?1:-1;
    const steps:NativeStoryActorStep[]=[];
    for(let guard=0;guard<0x10000;guard++){
      if(Math.abs(destinationX(targetX)-x)<Math.abs(stepX)){
        stepX=destinationX(targetX)-x;
      }
      if(Math.abs(destinationY-y)<Math.abs(stepY))stepY=destinationY-y;
      x=(x+stepX)|0;
      y=(y+stepY)|0;
      writeDword(record,4,x);
      writeDword(record,8,y);
      steps.push({slot,x,y});
      if(x===destinationX(targetX)&&y===destinationY)return steps;
    }
    throw new RangeError('Native story actor movement did not converge');
  }
);

function destinationX(targetX:number):number{return targetX|0;}

