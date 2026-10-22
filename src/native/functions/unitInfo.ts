import classNames from '../../../data/mappings/native-class-names.json';
import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';
import {nativeFormatUnitName} from './recordLeaves';
import {nativePortraitIndex} from './portraits';
import {
  nativeActorSlotForUnit,type NativeBattleActorIdentity
} from '../script/additionalHandlers';

const classLabels=new Map<number,string>(
  classNames.rows.map(row=>[
    row.classId,
    new TextDecoder('gbk').decode(Uint8Array.from(
      row.rawHex.match(/../g)?.map(value=>Number.parseInt(value,16))??[]
    ))
  ])
);

export const NATIVE_UNIT_INFO_TAB_LABELS=[
  '\u80fd\u529b',
  '\u88c5\u5907',
  '\u7b56\u7565',
  '\u6b66\u5c06\u5217\u4f20',
  '\u90e8\u961f\u7279\u6027'
] as const;

/** Child dialog resources installed by original 0x478F7B. */
export const NATIVE_UNIT_INFO_PAGE_RESOURCES=[178,179,200,205,284] as const;

/** Original 0x4790DA page selection; -1 maps to page zero. */
export const nativeUnitInfoPageResource=defineNativeFunction(
  {
    address:'0x004790DA',
    name:'FUN_004790da',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004790da.c'
  },
  (index:number):number=>{
    const page=index===-1?0:index;
    const resource=NATIVE_UNIT_INFO_PAGE_RESOURCES[page];
    if(resource===undefined){
      throw new RangeError(`Native unit-information page ${index} is out of range`);
    }
    return resource;
  }
);

export interface NativeUnitInfoMessageHost {
  messageBlock(index:number):Uint8Array|undefined;
}

/** Original 0x40BF56 fixed 200-byte message-block copy plus NUL tail. */
export const nativeCopyMessageBlock=defineNativeFunction(
  {
    address:'0x0040BF56',
    name:'FUN_0040bf56',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040bf56.c'
  },
  (
    output:Uint8Array,index:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if(output.length<201)throw new RangeError('Native message output needs 201 bytes');
    const block=host.messageBlock(index);
    if(!block)throw new RangeError(`Native message block ${index} is unavailable`);
    output.set(block.subarray(0,200),0);
    output[200]=0;
  }
);

/** Original 0x40BFE8 unit-info biography selection. */
export const nativeUnitInfoBiography=defineNativeFunction(
  {
    address:'0x0040BFE8',
    name:'FUN_0040bfe8',
    evidence:'docs/native-main/pseudocode/0040bfe8.c'
  },
  (
    output:Uint8Array,unitId:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((unitId&0xff)>=0xae)return;
    nativeCopyMessageBlock(output,(unitId&0xff)+0x1c2,host);
  }
);

/** Original 0x40BFC6 class-description selection. */
export const nativeUnitInfoClassDescription=defineNativeFunction(
  {
    address:'0x0040BFC6',
    name:'FUN_0040bfc6',
    evidence:'docs/native-main/pseudocode/0040bfc6.c'
  },
  (
    output:Uint8Array,classId:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((classId&0xff)>=0x35)return;
    nativeCopyMessageBlock(output,(classId&0xff)+0x15e,host);
  }
);

export function nativeUnitClassLabel(classId:number):string{
  return classLabels.get(classId&255)??'';
}

function read8(record:NativeRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError('Native unit-info record is truncated');
  return value;
}

function read16(record:NativeRecord,offset:number):number{
  return read8(record,offset)|(read8(record,offset+1)<<8);
}

export interface NativeUnitInfoSnapshot {
  unitId:number;
  name:string;
  className:string;
  level:number;
  experience:number;
  portraitIndex:number;
  actorSlot:number;
  affiliation:number;
}

export function nativeUnitInfoSnapshot(
  character:NativeRecord,common:NativeRecord,
  actors:readonly NativeBattleActorIdentity[],runtimeModeIsThree:boolean
):NativeUnitInfoSnapshot{
  const actorSlot=nativeActorSlotForUnit(
    read16(character,0)&0xfff,actors,runtimeModeIsThree
  );
  const affiliation=actorSlot===0xff?0
    :actors.find(actor=>actor.slot===actorSlot)?.affiliation??0;
  return {
    unitId:read16(character,0)&0xfff,
    name:new TextDecoder('gbk').decode(nativeFormatUnitName(character)),
    className:nativeUnitClassLabel(read8(character,0x2b)),
    level:read8(character,0x2c),
    experience:read8(character,0x2d),
    portraitIndex:nativePortraitIndex(character,common),
    actorSlot,
    affiliation
  };
}
