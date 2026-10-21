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
