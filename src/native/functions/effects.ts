import {defineNativeFunction} from '../registry';

/** Original 0x439576 effect class grouping used by AI score dispatch. */
export const nativeEffectClassGroup=defineNativeFunction(
  {
    address:'0x00439576',
    name:'FUN_00439576',
    evidence:'docs/native-main/pseudocode/00439576.c'
  },
  (effectId:number):0|1=>{
    const id=effectId&255;
    if(id<0x27)return 0;
    if(id<0x40||id>0x43)return 1;
    return 0;
  }
);

/**
 * Original 0x439522 target geometry selector. The category byte is
 * effect-table +0x0D read by 0x425B50.
 */
export const nativeEffectTargetKind=defineNativeFunction(
  {
    address:'0x00439522',
    name:'FUN_00439522',
    evidence:'docs/native-main/pseudocode/00439522.c'
  },
  (effectId:number,effectCategory:number):0|1|2=>{
    if((effectCategory&255)===0)return 0;
    const id=effectId&255;
    return id<0x27||id>0x39?1:2;
  }
);

export interface NativeEffectTargetInput {
  effectId:number;
  actorActionMode:number;
  actorHp:number;
  actorMaxHp:number;
  actorMp:number;
  actorMaxMp:number;
  actorSlot:number;
  targetSlot:number;
  targetTerrainMarker:number;
  targetFlags:number;
  targetHp:number;
  targetMaxHp:number;
  targetMp:number;
  targetMaxMp:number;
  targetAreaRelation:number;
  targetClassByte5:number;
  targetNativeState:number;
}

function effectTerrainGroup0(marker:number):boolean{
  return [0,1,2,8,0x10,0x12,0x13,0x14,0x15,0x16,0x17,0x18].includes(marker&255);
}

function effectTerrainGroup1(marker:number):boolean{
  const value=marker&255;
  return value>=7&&(value<=10||value===13);
}

function effectTerrainGroup2(marker:number):boolean{
  return [0,1,3,4,7,8,9,10,13].includes(marker&255);
}

function effectTerrainGroup3(marker:number):boolean{
  const value=marker&255;
  return value>=3&&value<=4;
}

/** Original 0x420422 effect target eligibility switch. */
export const nativeEffectTargetEligible=defineNativeFunction(
  {
    address:'0x00420422',
    name:'FUN_00420422',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00420422.c'
  },
  (input:NativeEffectTargetInput):boolean=>{
    const effect=input.effectId&255;
    const actionMode=input.actorActionMode&255;
    const targetFlags=input.targetFlags&255;
    const relation=input.targetAreaRelation&255;
    const actorActive=actionMode!==7;
    if(effect>=0&&effect<=4)return effectTerrainGroup0(input.targetTerrainMarker);
    if(effect>=5&&effect<=9)return effectTerrainGroup1(input.targetTerrainMarker);
    if(effect>=10&&effect<=14)return effectTerrainGroup2(input.targetTerrainMarker);
    if(effect>=15&&effect<=19)return effectTerrainGroup3(input.targetTerrainMarker);
    if(effect===20)return !(actorActive&&input.actorHp===input.actorMaxHp);
    if(effect===22)return !(actorActive&&input.actorMp===input.actorMaxMp);
    if(effect>=23&&effect<=30)return !(actorActive&&relation===2);
    if(effect===31||effect===32)return !(actorActive&&(targetFlags&8)!==0);
    if(effect===33||effect===34)return !(actorActive&&(targetFlags&16)!==0);
    if(effect===35||effect===36)return !(actorActive&&(targetFlags&2)!==0);
    if(effect===37)return !(actorActive&&(targetFlags&4)!==0);
    if(effect===39){
      if(input.actorSlot===input.targetSlot)return false;
      if(actorActive&&(targetFlags&4)===0&&(targetFlags&2)===0)return false;
      if(actorActive&&(input.targetClassByte5&255)===0)return false;
      return true;
    }
    if(effect>=46&&effect<=47)return !(input.targetHp===input.targetMaxHp);
    if(effect>=44&&effect<=45)return !(input.targetMp===input.targetMaxMp);
    if(effect>=49&&effect<=56)return !(actorActive&&relation>3);
    if(effect===57)return true;
    if(effect===61)return !(actorActive&&relation>3);
    return true;
  }
);

export interface NativeEffectAvailabilityInput {
  effectId:number;
  battleModeValue:number;
  actorHp:number;
  hasEffectSource:boolean;
}

/** Original 0x41FEC9 effect availability global checks. */
export const nativeEffectAvailable=defineNativeFunction(
  {
    address:'0x0041FEC9',
    name:'FUN_0041fec9',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041fec9.c'
  },
  (input:NativeEffectAvailabilityInput):boolean=>{
    const effect=input.effectId&255;
    if(effect>=0x44)return true;
    if(effect<=4)return input.battleModeValue<=1;
    if(effect===0x3e)return input.actorHp>=3;
    if(effect===0x40)return input.hasEffectSource&&input.battleModeValue<2;
    if(effect===0x41)return input.hasEffectSource&&input.battleModeValue===0;
    if(effect===0x42)return input.hasEffectSource&&input.battleModeValue===1;
    if(effect===0x43)return input.hasEffectSource;
    return true;
  }
);

export interface NativeEffectEligibilityInput extends NativeEffectAvailabilityInput {
  actorSlot:number;
  targetSlot:number;
  effectFactionGroup:number;
  available:boolean;
  targetEligible:boolean;
}

/** Original 0x4390EF availability + target + faction predicate chain. */
export const nativeEffectEligible=defineNativeFunction(
  {
    address:'0x004390EF',
    name:'FUN_004390ef',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004390ef.c'
  },
  (input:NativeEffectEligibilityInput):boolean=>{
    if(!input.available||!input.targetEligible)return false;
    const group=input.effectFactionGroup&255;
    const actorSide=input.actorSlot<35,targetSide=input.targetSlot<35;
    if(group===0)return actorSide!==targetSide;
    if(group===1)return actorSide===targetSide;
    return true;
  }
);
