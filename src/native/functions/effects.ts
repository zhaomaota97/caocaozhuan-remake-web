import {defineNativeFunction} from '../registry';
import {nativeRangeTargetSlots,type NativeRangeOccupant} from './ai';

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

export interface NativeEffectTargetSlotInput {
  actorSlot:number;
  origin:{x:number;y:number};
  shape:number;
  targetKind:number;
  occupants:readonly NativeRangeOccupant[];
  width:number;
  height:number;
}

/**
 * Original 0x435B3E target-list setup. Target kind 0 uses the origin
 * occupancy sentinel; kinds 1 and 2 generate opposing and same-side range
 * lists respectively, without adding the origin.
 */
export const nativeEffectTargetSlots=defineNativeFunction(
  {
    address:'0x00435B3E',
    name:'FUN_00435b3e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00435b3e.c'
  },
  (input:NativeEffectTargetSlotInput):number[]=>{
    const kind=input.targetKind&255;
    if(kind===0){
      const occupant=input.occupants.find(row=>row.x===input.origin.x&&row.y===input.origin.y
        &&row.hp>0&&!row.nativeHidden);
      return occupant?[]:[input.actorSlot&255];
    }
    return nativeRangeTargetSlots(
      input.actorSlot,input.origin,input.shape,kind===1?0:1,false,
      input.occupants,input.width,input.height
    );
  }
);

export interface NativeActorRangeTargetSlotInput {
  actorSlot:number;
  targetSlot:number;
  shape:number;
  relation:number;
  occupants:readonly NativeRangeOccupant[];
  width:number;
  height:number;
}

/** Original 0x43652E actor-slot origin adapter for 0x435D06. */
export const nativeActorRangeTargetSlots=defineNativeFunction(
  {
    address:'0x0043652E',
    name:'FUN_0043652e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043652e.c'
  },
  (input:NativeActorRangeTargetSlotInput):number[]=>{
    const actor=input.occupants.find(row=>row.slot===(input.targetSlot&255));
    if(!actor)return [];
    return nativeRangeTargetSlots(
      input.actorSlot,{x:actor.x,y:actor.y},input.shape,input.relation,false,
      input.occupants,input.width,input.height
    );
  }
);

export interface NativeEffectRangeTargetSlotInput {
  actorSlot:number;
  targetSlot:number;
  shape:number;
  targetKind:number;
  occupants:readonly NativeRangeOccupant[];
  width:number;
  height:number;
}

/**
 * Original 0x435AAD effect-list setup. Kind 0 writes the supplied target
 * slot directly; kind 1 uses opposing 0x435D06 targets and kind 2 uses the
 * same-side relation branch.
 */
export const nativeEffectRangeTargetSlots=defineNativeFunction(
  {
    address:'0x00435AAD',
    name:'FUN_00435aad',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00435aad.c'
  },
  (input:NativeEffectRangeTargetSlotInput):number[]=>{
    const kind=input.targetKind&255;
    if(kind===0)return [input.targetSlot&255];
    return nativeActorRangeTargetSlots({
      actorSlot:input.actorSlot,targetSlot:input.targetSlot,shape:input.shape,
      relation:kind===1?0:1,occupants:input.occupants,
      width:input.width,height:input.height
    });
  }
);

export interface NativeAiEffectCandidate {
  effectId:number;
  targetShape:number;
  effectShape:number;
}

export interface NativeAiEffectEvaluationInput {
  actorSlot:number;
  actorTargetSlot:number;
  origin:{x:number;y:number};
  effects:readonly NativeAiEffectCandidate[];
  occupants:readonly NativeRangeOccupant[];
  width:number;
  height:number;
  scoreTarget:(effect:NativeAiEffectCandidate,targetSlot:number)=>number;
}

export interface NativeAiEffectEvaluation {
  score:number;
  target:number;
  effectKind:number;
}

/**
 * Original 0x4391DC outer effect traversal. Normal effect records accumulate
 * an unmasked running total and mask only when storing the global maximum.
 * Dynamic records clamp each leaf score to 255 and do not publish a target.
 */
export const nativeEvaluateAiEffects=defineNativeFunction(
  {
    address:'0x004391DC',
    name:'FUN_004391dc',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004391dc.c'
  },
  (input:NativeAiEffectEvaluationInput):NativeAiEffectEvaluation=>{
    let maximum=0,target=255,effectKind=255;
    for(const effect of input.effects){
      const classGroup=nativeEffectClassGroup(effect.effectId);
      if((classGroup&255)===2)continue;
      let total=0;
      if((effect.targetShape&255)===0xff){
        const targetKind=nativeEffectTargetKind(effect.effectId,effect.effectShape);
        const slots=nativeEffectTargetSlots({
          actorSlot:input.actorSlot,origin:input.origin,shape:effect.effectShape,
          targetKind,occupants:input.occupants,width:input.width,height:input.height
        });
        for(const slot of slots){
          let score=Math.min(255,input.scoreTarget(effect,slot));
          if(score!==0&&slot===(input.actorTargetSlot&255))score+=10;
          if(maximum<score){
            maximum=score&255;
            target=255;
            effectKind=effect.effectId&255;
          }
        }
      }else{
        const slots=nativeRangeTargetSlots(
          input.actorSlot,input.origin,effect.targetShape,0,false,
          input.occupants,input.width,input.height
        );
        for(const slot of slots){
          total+=input.scoreTarget(effect,slot);
          if(total!==0&&slot===(input.actorTargetSlot&255))total+=10;
          if(maximum<total){
            maximum=total&255;
            target=slot&255;
            effectKind=effect.effectId&255;
          }
        }
      }
    }
    return {score:maximum,target,effectKind};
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

function targetLowHealth(unitId:number,hp:number,maxHp:number):boolean{
  if(hp===0)return false;
  return unitId<0xae?hp<=Math.floor(maxHp*2/5):hp<=Math.floor(maxHp/5);
}

export interface NativeEffectScoreInput {
  effectId:number;
  eligible:boolean;
  targetUnitId:number;
  targetHp:number;
  targetMaxHp:number;
  targetMp:number;
  targetMaxMp:number;
  targetMovementType:number;
  targetNativeState:number;
  targetClassFiltered:boolean;
  actorHp:number;
  actorMaxHp:number;
  actorMp:number;
  actorMaxMp:number;
  predictedDamage:number;
  effectAttackValue:number;
  targetRelation:boolean;
  multiTargetBonus:number;
  random4:number;
  random5:number;
}

/**
 * Original 0x4395AE effect score switch. Leaf combat/range/random values are
 * explicit inputs; all score constants and case boundaries remain native.
 */
export const nativeEffectScore=defineNativeFunction(
  {
    address:'0x004395AE',
    name:'FUN_004395ae',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004395ae.c'
  },
  (input:NativeEffectScoreInput):number=>{
    if(!input.eligible)return 0;
    const effect=input.effectId&255;
    const hpPercent=input.targetMaxHp===0?0:Math.floor(input.targetHp*100/input.targetMaxHp);
    const multi=input.multiTargetBonus&255;
    if((effect>=0&&effect<=8)||(effect>=10&&effect<=20)||(effect>=33&&effect<=36)){
      let score=0;
      if(input.predictedDamage<input.targetHp){
        const damageRatio=input.targetMaxHp===0?0:Math.floor(input.predictedDamage*10/input.targetMaxHp);
        if(damageRatio<3)score=damageRatio===0?1:10;
        else score=30;
        if(effect===20){
          if(input.actorHp<input.actorMaxHp)score+=5;
          if(targetLowHealth(input.targetUnitId,input.targetHp,input.targetMaxHp))score+=10;
        }
        if((effect===33||effect===34)&&hpPercent>39)score+=8;
        if((effect===35||effect===36)&&!input.targetRelation)score+=10;
      }else score=0x4c;
      return (score+multi)&255;
    }
    switch(effect){
      case 0x16:
        return input.actorMp<=Math.floor(input.actorMaxMp/5)&&input.targetMp>29?20:0;
      case 0x1f:
      case 0x20:{
        if(input.effectAttackValue<=34)return 0;
        const score=hpPercent>79?30:15;
        return (score+multi)&255;
      }
      case 0x25:
        if(![8,9,10,11,18,19,20].includes(input.targetMovementType))return 0;
        if(input.effectAttackValue<=59)return 0;
        return hpPercent>79?22:15;
      case 0x27:
      case 0x28:
      case 0x2b:
        if(!targetLowHealth(input.targetUnitId,input.targetHp,input.targetMaxHp))return 0;
        return effect===0x27?0x32:effect===0x28?0x37:0x3c;
      case 0x29:
      case 0x2a:{
        let score=targetLowHealth(input.targetUnitId,input.targetHp,input.targetMaxHp)?0x32:0;
        return (score+multi)&255;
      }
      case 0x2c:
      case 0x2d:{
        if(input.targetMp>Math.floor(input.targetMaxMp/5))return 0;
        if(input.actorMp<input.targetMovementType+6)return 0;
        if(input.targetMovementType===9)return 1;
        if(input.targetClassFiltered||input.targetRelation)return 0xc;
        return input.targetMovementType===0?6:0;
      }
      case 0x2e:
      case 0x2f:{
        let score=5;
        if(input.targetNativeState===2){
          if(input.targetMovementType!==3&&input.targetMovementType!==2)score+=25;
        }else if(input.targetNativeState===4&&input.targetClassFiltered)score+=30;
        else if(input.targetNativeState===8)score+=35;
        return (score+multi)&255;
      }
      case 0x39:
        if(input.targetMovementType===3||input.targetMovementType===2)return 0;
        if(input.targetMovementType===9)return 0;
        if(input.targetMovementType===0||input.targetMovementType===19)return 15;
        if(input.targetMovementType===5)return ((input.random4&255)+10)&255;
        if(input.targetMovementType===8)return 10;
        return input.random5&255;
      default:return 0;
    }
  }
);

export interface NativeMultiTargetScoreInput {
  targets:readonly number[];
  baseScore:number;
  category:number;
  effectId:number;
  predictedDamage:number;
  targetCurrentHp:number;
  targetMaxHp:number;
  targetState:number;
  targetFlags:number;
  eligibleMask:number;
  actorIdentity:number;
}

/** Original 0x438D96 multi-target score aggregation. */
export const nativeMultiTargetScore=defineNativeFunction(
  {
    address:'0x00438D96',
    name:'FUN_00438d96',
    status:'partial',
    evidence:'native-ai-multi-target-score-validation.json'
  },
  (input:NativeMultiTargetScoreInput):number=>{
    if(input.targets.length===0)return Math.max(0,input.baseScore<5?0:input.baseScore-4);
    let total=input.baseScore;
    const category=input.category&255;
    const maxHp=Math.max(1,input.targetMaxHp);
    for(const targetValue of input.targets){
      if(targetValue===0xff)break;
      const eligible=(input.eligibleMask&(1<<(targetValue-1)))!==0;
      if(category===0){
        if((input.effectId&255)===0xff){
          if(input.predictedDamage>=input.targetCurrentHp)total+=10;
          else if(Math.floor(input.predictedDamage*10/maxHp)!==0)total+=4;
        }else if(eligible){
          total+=targetValue===input.actorIdentity?6:3;
        }
      }else if(category===1&&eligible&&Math.floor(input.targetCurrentHp*100/maxHp)<60)total+=5;
      else if(category>=2&&category<=4&&eligible&&input.targetState<4)total+=3;
      else if(category===5&&eligible&&input.targetFlags!==0)total+=3;
    }
    return Math.max(0,total);
  }
);
