import {defineNativeFunction} from '../registry';
import {
  nativeBattleByte0f
} from './recordFields';
import {nativeRecordByte0e} from './accessors';

/**
 * Original 0x4653A9 effect-record field comparison. Mode zero compares raw
 * indexes; modes one and two compare bytes +0x0F and +0x0E respectively.
 */
export const nativeCompareEffectRecordField=defineNativeFunction(
  {
    address:'0x004653A9',name:'FUN_004653a9',
    evidence:'docs/native-main/pseudocode/004653a9.c'
  },
  (
    records:readonly {bytes:Uint8Array}[],first:number,second:number,
    mode:number
  ):number=>{
    if(mode===0)return ((first|0)-(second|0))|0;
    const a=records[first];
    const b=records[second];
    if(!a||!b)throw new RangeError('Native effect record index is missing');
    if(mode===1){
      return (nativeBattleByte0f(a)-nativeBattleByte0f(b))|0;
    }
    if(mode===2){
      return (nativeRecordByte0e(a)-nativeRecordByte0e(b))|0;
    }
    return 0;
  }
);
import {
  nativeActorLowHealth,nativeRangeTargetSlots,nativeShapeTargetSlots,
  type NativeRangeOccupant
} from './ai';
import {NativeGameRng} from './rng';
import {nativeMapOccupancyAt,nativeMapTerrainAt} from './movement';
import type {NativeLeafRecord} from './recordLeaves';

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
  occupancy?:ArrayLike<number>;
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
    evidence:'docs/native-main/pseudocode/00435b3e.c'
  },
  (input:NativeEffectTargetSlotInput):number[]=>{
    const kind=input.targetKind&255;
    if(kind===0){
      if(input.occupancy){
        const slot=nativeMapOccupancyAt(
          input.origin.x,input.origin.y,
          input.width,input.height,input.occupancy
        );
        return slot===0xff?[input.actorSlot&255]:[];
      }
      const occupant=input.occupants.find(row=>row.x===input.origin.x&&row.y===input.origin.y
        &&row.hp>0&&!row.nativeHidden);
      return occupant?[]:[input.actorSlot&255];
    }
    return nativeRangeTargetSlots({
      actorSlot:input.actorSlot,origin:input.origin,mode:input.shape,
      relation:kind===1?0:1,occupants:input.occupants,
      occupancy:input.occupancy,width:input.width,height:input.height
    });
  }
);

export interface NativeActorRangeTargetSlotInput {
  actorSlot:number;
  targetSlot:number;
  shape:number;
  relation:number;
  occupants:readonly NativeRangeOccupant[];
  occupancy?:ArrayLike<number>;
  width:number;
  height:number;
}

/** Original 0x43652E actor-slot origin adapter for 0x435D06. */
export const nativeActorRangeTargetSlots=defineNativeFunction(
  {
    address:'0x0043652E',
    name:'FUN_0043652e',
    evidence:'docs/native-main/pseudocode/0043652e.c'
  },
  (input:NativeActorRangeTargetSlotInput):number[]=>{
    const actor=input.occupants.find(row=>row.slot===(input.targetSlot&255));
    if(!actor)return [];
    return nativeRangeTargetSlots({
      actorSlot:input.actorSlot,origin:{x:actor.x,y:actor.y},
      mode:input.shape,relation:input.relation,occupants:input.occupants,
      occupancy:input.occupancy,width:input.width,height:input.height
    });
  }
);

export interface NativeEffectRangeTargetSlotInput {
  actorSlot:number;
  targetSlot:number;
  shape:number;
  targetKind:number;
  occupants:readonly NativeRangeOccupant[];
  occupancy?:ArrayLike<number>;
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
    evidence:'docs/native-main/pseudocode/00435aad.c'
  },
  (input:NativeEffectRangeTargetSlotInput):number[]=>{
    const kind=input.targetKind&255;
    if(kind===0)return [input.targetSlot&255];
    return nativeActorRangeTargetSlots({
      actorSlot:input.actorSlot,targetSlot:input.targetSlot,shape:input.shape,
      relation:kind===1?0:1,occupants:input.occupants,
      occupancy:input.occupancy,width:input.width,height:input.height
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
  occupancy?:ArrayLike<number>;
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
 * Original 0x4391DC outer effect traversal. The controlled native probe
 * proves the normal 0x436586 branch publishes the maximum leaf (two 10-point
 * leaves return 10); the dynamic 0x435B3E branch's per-cell loop applies the
 * same maximum rule and leaves the target sentinel unchanged.
 */
export const nativeEvaluateAiEffects=defineNativeFunction(
  {
    address:'0x004391DC',
    name:'FUN_004391dc',
    evidence:'docs/native-main/pseudocode/004391dc.c'
  },
  (input:NativeAiEffectEvaluationInput):NativeAiEffectEvaluation=>{
    let maximum=0,target=255,effectKind=255;
    for(const effect of input.effects){
      const classGroup=nativeEffectClassGroup(effect.effectId);
      if((classGroup&255)===2)continue;
      let total=0;
      if((effect.targetShape&255)===0xff){
        const targetKind=nativeEffectTargetKind(
          effect.effectId,effect.effectShape
        );
        const slots=nativeEffectTargetSlots({
          actorSlot:input.actorSlot,origin:input.origin,shape:effect.effectShape,
          targetKind,occupants:input.occupants,occupancy:input.occupancy,
          width:input.width,height:input.height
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
        // 0x4391DC supplies both bytes with bit 7 set. 0x436586 uses
        // shape & 0x7F and relation bit 0; the high bit controls its terrain
        // bookkeeping and has no role in target-list selection.
        const slots=nativeShapeTargetSlots(
          input.actorSlot,input.origin,effect.targetShape|0x80,
          nativeEffectClassGroup(effect.effectId),
          nativeEffectClassGroup(effect.effectId)===1,
          input.occupants,input.width,input.height,input.occupancy
        );
        for(const slot of slots){
          total=input.scoreTarget(effect,slot);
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

export interface NativeStrategyResourceInput {
  success:boolean;
  effectId:number;
  currentHp:number;
  maxHp:number;
  currentMp:number;
  maxMp:number;
  cost:number;
  divisor?:number;
  magnitude:number;
}

/**
 * Original 0x422F0D resource portion. The success dword gates every write.
 * MP pays the effect cost after the optional integer divisor; effects 20 and
 * 22 additionally restore HP and MP before the native maxima are applied.
 */
export const nativeStrategyResourceWriteback=defineNativeFunction(
  {
    address:'0x00422F0D',
    name:'FUN_00422f0d',
    evidence:'docs/reverse-engineering/native-strategy-resource-matrix.json'
  },
  (input:NativeStrategyResourceInput):{hp:number;mp:number}=>{
    if(!input.success)return {hp:input.currentHp,mp:input.currentMp};
    const divisor=input.divisor;
    if(divisor!==undefined&&divisor===0)throw new RangeError('Zero native strategy cost divisor');
    const effectiveCost=divisor===undefined?input.cost&255:Math.floor((input.cost&255)/divisor);
    const paidMp=Math.max(0,input.currentMp-effectiveCost);
    let hp=input.currentHp,mp=paidMp;
    if((input.effectId&255)===20){
      hp+=(input.magnitude>>>0);
      hp=Math.min(input.maxHp,hp);
    }else if((input.effectId&255)===22){
      mp+=(input.magnitude>>>0);
      mp=Math.min(input.maxMp,mp);
    }
    return {hp:Math.min(input.maxHp,hp),mp:Math.min(input.maxMp,mp)};
  }
);

export interface NativeEffectAccuracyValuesInput {
  attack:number;
  defend:number;
  effectId:number;
  targetStatus:number;
  terrain:number;
  bonus:number;
  reduction:number;
}

/** Native 0x43B73F strength-band and effect-multiplier arithmetic. */
export function nativeEffectAccuracyValues(
  input:NativeEffectAccuracyValuesInput
):number{
  const effect=input.effectId&255;
  // 0x43B73F cases 0x26..0x2D, 0x30, 0x35, 0x37, 0x39 and 0x43
  // return a fixed 100 before the strength-band ratio switch.
  if(
    (effect>=0x26&&effect<=0x2d)||effect===0x30||effect===0x35
    ||effect===0x37||effect===0x39||effect===0x43
  )return 100;
  if((input.terrain&255)===0xff)return 0;
  if((input.targetStatus&8)!==0)return 100;
  const attack=(input.attack&255)*2,defend=(input.defend&255)*2;
  let chance:number;
  if(attack>=defend*2)chance=100;
  else if(attack>=defend)chance=90+Math.floor((attack-defend)*10/defend);
  else if(attack>=Math.floor(defend/2)){
    chance=60+Math.floor(Math.max(attack-Math.floor(defend/2),0)*30/Math.floor(defend/2));
  }else{
    chance=30+Math.floor(Math.max(attack-Math.floor(defend/3),0)*30/Math.floor(defend/3));
  }
  chance=Math.max(Math.min(chance+(input.bonus&255),100)-(input.reduction&255),0);
  const [numerator,denominator]=({0:[1,1],1:[9,10],3:[4,5],4:[3,5]} as const)[
    effect as 0|1|3|4
  ]??[1,1];
  return Math.min(100,Math.floor(chance*numerator/denominator));
}

export interface NativeEffectMagnitudeInput {
  effectId:number;
  attack:number;
  defend:number;
  level:number;
  attackTier:number;
  defendTier:number;
  targetHp:number;
  targetMp:number;
  targetClassId:number;
  terrain:number;
  targetStatus?:number;
  accuracyBonus?:number;
  accuracyReduction?:number;
  /** Full 0x43B73F result when callers have the live battle/character pair. */
  accuracy?:number;
}

const EFFECT_COEFFICIENTS:Readonly<Record<number,number>>={
  0:7,3:7,5:7,8:7,11:7,15:7,17:7,20:7,33:7,64:7,
  1:9,4:9,6:9,16:9,18:9,
  2:5,7:5,10:5,13:5,22:5,35:5,
  12:4,34:4,
  14:2,36:2,
  19:12,38:12,
  65:10,9:0,21:0,66:0
};
const MAGNITUDE_EFFECTS=new Set([...Array.from({length:22},(_,index)=>index),
  22,33,34,35,36,38,64,65]);
const EFFECT_TERRAIN_GROUPS:ReadonlyArray<ReadonlySet<number>>=[
  new Set([0,1,2,8,16,18,19,20,21,22,23,24]),
  new Set([7,8,9,10,13]),
  new Set([0,1,3,4,7,8,9,10,13]),
  new Set([3,4])
];

function nativeEffectPower(value:number,tier:number):number{
  let result=Math.min(value&255,400);
  if(tier<3)result=Math.floor(result*7/10);
  else if(tier>=4)result=Math.floor(result*12/10);
  return Math.min(result,400);
}

/**
 * Original 0x43BFAA deterministic magnitude. Passing an RNG executes the
 * live accuracy/jitter tail; omitting it preserves the qualification-only
 * value used by the native probe.
 */
export const nativeEffectMagnitude=defineNativeFunction(
  {
    address:'0x0043BFAA',
    name:'FUN_0043bfaa',
    evidence:'data/rules/native-combat-magnitude-validation.json'
  },
  (input:NativeEffectMagnitudeInput,rng?:NativeGameRng):number=>{
    const effect=input.effectId&255;
    const maximum=effect===22?input.targetMp:input.targetHp;
    let result=0;
    if(MAGNITUDE_EFFECTS.has(effect)&&
      !(effect<20&&!EFFECT_TERRAIN_GROUPS[Math.floor(effect/5)].has(input.terrain&255))){
      if(effect===9||effect===21)result=input.targetHp;
      else{
        const attack=nativeEffectPower(input.attack,input.attackTier);
        const defend=nativeEffectPower(input.defend,input.defendTier);
        let value=(input.level&255)+25;
        value=attack<defend?Math.max(0,value-Math.floor((defend-attack)/3)):
          value+Math.floor((attack-defend)/3);
        value=Math.floor(value*(EFFECT_COEFFICIENTS[effect]??0)/10);
        if([39,42,43].includes(input.targetClassId))value=Math.floor(value*11/10);
        else if([49,50].includes(input.targetClassId))value=Math.floor(value*13/10);
        result=Math.min(Math.max(value,1),maximum);
      }
    }
    if(!rng)return result;
    const accuracy=input.accuracy??nativeEffectAccuracyValues({
      attack:input.attack,defend:input.defend,effectId:effect,
      targetStatus:input.targetStatus??0,
      terrain:effect<20?input.terrain:0,
      bonus:input.accuracyBonus??0,reduction:input.accuracyReduction??0
    });
    if(!rng.chance(accuracy))return 0;
    const jitter=rng.bounded(7);
    return Math.min(Math.max(result+(jitter<3?-jitter:jitter-2),1),maximum);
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
  targetStateBytes:NativeEffectStatusBytes;
  targetClassFiltered:boolean;
  targetClassByte5:number;
  targetNativeState:number;
  targetMenuByte1e:number;
}

export interface NativeEffectStatusBytes {
  byte18:number;
  byte19:number;
  byte1a:number;
  byte1b:number;
  byte1c:number;
  byte1d:number;
}

/** Original 0x420BBD effect-dependent target status group. */
export const nativeEffectStatusGroup=defineNativeFunction(
  {
    address:'0x00420BBD',
    name:'FUN_00420bbd',
    evidence:'docs/native-main/pseudocode/00420bbd.c'
  },
  (input:{effectId:number;targetStateBytes:NativeEffectStatusBytes;targetClassFiltered:boolean}):number=>{
    switch(input.effectId&255){
      case 0x17:
      case 0x18:
      case 0x31:
      case 0x32:return input.targetStateBytes.byte1b&255;
      case 0x19:
      case 0x1a:
      case 0x33:
      case 0x34:return input.targetStateBytes.byte1c&255;
      case 0x1b:
      case 0x1c:
      case 0x35:
      case 0x36:
        return input.targetClassFiltered?input.targetStateBytes.byte1a&255:
          input.targetStateBytes.byte18&255;
      case 0x1d:
      case 0x1e:
      case 0x37:
      case 0x38:return input.targetStateBytes.byte19&255;
      case 0x30:return input.targetStateBytes.byte1d&255;
      default:return 3;
    }
  }
);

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

function nativeEffectTerrainMarkerEligible(
  effectId:number,targetTerrainMarker:number
):boolean{
  const effect=effectId&255;
  if(effect<=4)return effectTerrainGroup0(targetTerrainMarker);
  if(effect<=9)return effectTerrainGroup1(targetTerrainMarker);
  if(effect<=14)return effectTerrainGroup2(targetTerrainMarker);
  if(effect<=19)return effectTerrainGroup3(targetTerrainMarker);
  return true;
}

export interface NativeEffectTargetTerrainInput {
  effectId:number;
  targetSlot:number;
  battleRecords:readonly NativeLeafRecord[];
  width:number;
  height:number;
  terrain:ArrayLike<number>;
}

/** Original 0x42097A target-slot terrain filter. */
export const nativeEffectTargetTerrainEligible=defineNativeFunction(
  {
    address:'0x0042097A',
    name:'FUN_0042097a',
    evidence:'docs/native-main/pseudocode/0042097a.c'
  },
  (input:NativeEffectTargetTerrainInput):boolean=>{
    const effect=input.effectId&255;
    // 0x42097A only resolves 0x403360(target slot) inside cases 0..0x13.
    // The default branch returns true without touching the target record.
    if(effect>0x13)return true;
    const target=input.battleRecords[input.targetSlot&255];
    if(!target){
      throw new RangeError(`Missing native battle record ${input.targetSlot&255}`);
    }
    const marker=nativeMapTerrainAt(
      target.bytes[6]??0xff,target.bytes[7]??0xff,
      input.width,input.height,input.terrain
    );
    return nativeEffectTerrainMarkerEligible(effect,marker);
  }
);

/** Original 0x420422 effect target eligibility switch. */
export const nativeEffectTargetEligible=defineNativeFunction(
  {
    address:'0x00420422',
    name:'FUN_00420422',
    evidence:'docs/native-main/pseudocode/00420422.c'
  },
  (input:NativeEffectTargetInput):boolean=>{
    const effect=input.effectId&255;
    const actionMode=input.actorActionMode&255;
    const targetFlags=input.targetFlags&255;
    const actorActive=actionMode!==7;
    if(effect<=19){
      return nativeEffectTerrainMarkerEligible(effect,input.targetTerrainMarker);
    }
    if(effect===20)return !(actorActive&&input.actorHp===input.actorMaxHp);
    if(effect===22)return !(actorActive&&input.actorMp===input.actorMaxMp);
    if(effect>=23&&effect<=30){
      return !(actorActive&&nativeEffectStatusGroup({
        effectId:effect,targetStateBytes:input.targetStateBytes,
        targetClassFiltered:input.targetClassFiltered
      })===2);
    }
    if(effect===31||effect===32)return !(actorActive&&(targetFlags&8)!==0);
    if(effect===33||effect===34)return !(actorActive&&(targetFlags&16)!==0);
    if(effect===35||effect===36)return !(actorActive&&(targetFlags&2)!==0);
    if(effect===37)return !(actorActive&&(targetFlags&4)!==0);
    if(effect===0x39){
      if(input.actorSlot===input.targetSlot)return false;
      if(actorActive&&(targetFlags&4)===0&&(targetFlags&2)===0)return false;
      if(actorActive&&(input.targetClassByte5&255)===0)return false;
      return true;
    }
    if(effect>=40&&effect<=43)return !(actorActive&&input.targetHp===input.targetMaxHp);
    if(effect>=44&&effect<=45)return !(input.targetMp===input.targetMaxMp);
    if(effect===46||effect===47){
      return !(actorActive&&(input.targetMenuByte1e&255)===0);
    }
    if(effect>=49&&effect<=56){
      return !(actorActive&&nativeEffectStatusGroup({
        effectId:effect,targetStateBytes:input.targetStateBytes,
        targetClassFiltered:input.targetClassFiltered
      })>3);
    }
    if(effect===57)return true;
    if(effect===61){
      return !(actorActive&&nativeEffectStatusGroup({
        effectId:0x35,targetStateBytes:input.targetStateBytes,
        targetClassFiltered:input.targetClassFiltered
      })>3);
    }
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

export interface NativeEffectScoreInput {
  effectId:number;
  eligible:boolean;
  targetUnitId:number;
  targetHp:number;
  targetMaxHp:number;
  targetMp:number;
  targetMaxMp:number;
  targetMovementType:number;
  targetClassByte2b:number;
  targetNativeState:number;
  targetClassFiltered:boolean;
  actorHp:number;
  actorMaxHp:number;
  actorMp:number;
  actorMaxMp:number;
  predictedDamage:number|(()=>number);
  effectAttackValue:number;
  targetRelation:boolean;
  multiTargetBonus:number;
  random4:number|(()=>number);
  random5:number|(()=>number);
}

export interface NativeAiEffectTargetContext {
  effectId:number;
  effectRelation:number;
  battleModeValue:number;
  hasEffectSource:boolean;
  actor:NativeEffectScoreActor;
  target:NativeEffectScoreActor;
  targetTerrain:number;
  targetStatusFlags:number;
  targetRelation:boolean;
  predictedDamage:number|(()=>number);
  effectAttackValue:number;
  multiTargetBonus:number;
  random4:number|(()=>number);
  random5:number|(()=>number);
}

export interface NativeEffectScoreActor {
  slot:number;
  unitId:number;
  hp:number;
  maxHp:number;
  mp:number;
  maxMp:number;
  actionMode:number;
  movementType:number;
  classByte2b:number;
  classByte5:number;
  menuByte1e:number;
  classFiltered:boolean;
  nativeState:number;
  stateBytes:NativeEffectStatusBytes;
}

/**
 * Composes the native effect gates in their original order:
 * 0x41FEC9 availability, 0x420422 target switch, 0x4390EF faction gate,
 * then 0x4395AE scoring.
 */
export function nativeAiEffectTargetScore(context:NativeAiEffectTargetContext):number{
  const available=nativeEffectAvailable({
    effectId:context.effectId,battleModeValue:context.battleModeValue,
    actorHp:context.actor.hp,hasEffectSource:context.hasEffectSource
  });
  const targetTerrainEligible=nativeEffectTerrainMarkerEligible(
    context.effectId,context.targetTerrain
  );
  const targetEligible=nativeEffectTargetEligible({
    effectId:context.effectId,actorActionMode:context.actor.actionMode,
    actorHp:context.actor.hp,actorMaxHp:context.actor.maxHp,
    actorMp:context.actor.mp,actorMaxMp:context.actor.maxMp,
    actorSlot:context.actor.slot,targetSlot:context.target.slot,
    targetTerrainMarker:context.targetTerrain,targetFlags:context.targetStatusFlags,
    targetHp:context.target.hp,targetMaxHp:context.target.maxHp,
    targetMp:context.target.mp,targetMaxMp:context.target.maxMp,
    targetStateBytes:context.target.stateBytes,
    targetClassFiltered:context.target.classFiltered,
    targetClassByte5:context.target.classByte5,
    targetNativeState:context.target.nativeState,
    targetMenuByte1e:context.target.menuByte1e
  });
  const eligible=nativeEffectEligible({
    effectId:context.effectId,battleModeValue:context.battleModeValue,
    actorHp:context.actor.hp,hasEffectSource:context.hasEffectSource,
    actorSlot:context.actor.slot,targetSlot:context.target.slot,
    effectFactionGroup:context.effectRelation,available,targetEligible:
      targetEligible&&targetTerrainEligible
  });
  return nativeEffectScore({
    effectId:context.effectId,eligible,targetUnitId:context.target.unitId,
    targetHp:context.target.hp,targetMaxHp:context.target.maxHp,
    targetMp:context.target.mp,targetMaxMp:context.target.maxMp,
    targetMovementType:context.target.movementType,
    targetClassByte2b:context.target.classByte2b,
    targetNativeState:context.target.nativeState,
    targetClassFiltered:context.target.classFiltered,
    actorHp:context.actor.hp,actorMaxHp:context.actor.maxHp,
    actorMp:context.actor.mp,actorMaxMp:context.actor.maxMp,
    predictedDamage:context.predictedDamage,
    effectAttackValue:context.effectAttackValue,
    targetRelation:context.targetRelation,
    multiTargetBonus:context.multiTargetBonus,
    random4:context.random4,random5:context.random5
  });
}

/**
 * Original 0x4395AE effect score switch. Leaf combat/range/random values are
 * explicit inputs; all score constants and case boundaries remain native.
 */
export const nativeEffectScore=defineNativeFunction(
  {
    address:'0x004395AE',
    name:'FUN_004395ae',
    evidence:'docs/native-main/pseudocode/004395ae.c'
  },
  (input:NativeEffectScoreInput):number=>{
    if(!input.eligible)return 0;
    const effect=input.effectId&255;
    const draw=(source:number|(()=>number)):number=>
      (typeof source==='function'?source():source)&255;
    const hpPercent=input.targetMaxHp===0?0:Math.floor(input.targetHp*100/input.targetMaxHp);
    const multi=input.multiTargetBonus&255;
    let predictedDamageValue:number|undefined;
    const predictedDamage=():number=>predictedDamageValue??=
      typeof input.predictedDamage==='function'
        ?input.predictedDamage()
        :input.predictedDamage;
    const targetLowHealth=()=>nativeActorLowHealth({
      unitId:input.targetUnitId,hp:input.targetHp,maxHp:input.targetMaxHp,
      classByte2b:input.targetClassByte2b,movementType:input.targetMovementType
    });
    if((effect>=0&&effect<=8)||(effect>=10&&effect<=20)||(effect>=33&&effect<=36)){
      let score=0;
      const damage=predictedDamage();
      if(damage<input.targetHp){
        const damageRatio=input.targetMaxHp===0?0:Math.floor(damage*10/input.targetMaxHp);
        if(damageRatio<3)score=damageRatio===0?1:10;
        else score=30;
        if(effect===20){
          if(input.actorHp<input.actorMaxHp)score+=5;
          if(targetLowHealth())score+=10;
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
        if(!targetLowHealth())return 0;
        return effect===0x27?0x32:effect===0x28?0x37:0x3c;
      case 0x29:
      case 0x2a:{
        let score=targetLowHealth()?0x32:0;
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
        if(input.targetMovementType===5)return (draw(input.random4)+10)&255;
        if(input.targetMovementType===8)return 10;
        return draw(input.random5);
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
  statsForSlot?:(slot:number)=>NativeMultiTargetStats;
  eligibleForSlot?:(slot:number)=>boolean;
  predictedDamageForSlot?:(slot:number)=>number;
}

export interface NativeMultiTargetStats {
  currentHp:number;
  maxHp:number;
  state18:number;
  state19:number;
  flags1e:number;
}

/** Original 0x438D96 multi-target score aggregation. */
export const nativeMultiTargetScore=defineNativeFunction(
  {
    address:'0x00438D96',
    name:'FUN_00438d96',
    evidence:'native-ai-multi-target-score-validation.json'
  },
  (input:NativeMultiTargetScoreInput):number=>{
    if(input.targets.length===0)return Math.max(0,input.baseScore<5?0:input.baseScore-4);
    let total=input.baseScore;
    const category=input.category&255;
    for(const targetValue of input.targets){
      if(targetValue===0xff)break;
      const stats=input.statsForSlot?.(targetValue)??{
        currentHp:input.targetCurrentHp,maxHp:input.targetMaxHp,
        state18:input.targetState,state19:input.targetState,flags1e:input.targetFlags
      };
      const maxHp=Math.max(1,stats.maxHp);
      const eligible=input.eligibleForSlot?.(targetValue)??(input.eligibleMask&(1<<(targetValue-1)))!==0;
      const predictedDamage=input.predictedDamageForSlot?.(targetValue)??input.predictedDamage;
      if(category===0){
        if((input.effectId&255)===0xff){
          if(predictedDamage>=stats.currentHp)total+=10;
          else if(Math.floor(predictedDamage*10/maxHp)!==0)total+=4;
        }else if(eligible){
          total+=targetValue===input.actorIdentity?6:3;
        }
      }else if(category===1&&eligible&&Math.floor(stats.currentHp*100/maxHp)<60)total+=5;
      else if(category===2&&eligible&&stats.state18<4)total+=3;
      else if((category===3||category===4)&&eligible&&stats.state19<4)total+=3;
      else if(category===5&&eligible&&stats.flags1e!==0)total+=3;
    }
    return Math.max(0,total);
  }
);

export interface NativeEffectResetHost {
  modeFlag?:number;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x42B7C6 effect-layer reset wrapper. */
export const nativeResetEffectPresentation42b7c6=defineNativeFunction(
  {
    address:'0x0042B7C6',
    name:'FUN_0042b7c6',
    evidence:
      'docs/native-main/pseudocode/0042b7c6.c; ' +
      'sound/resource teardown helpers remain host calls'
  },
  (mode:number,host:NativeEffectResetHost):void=>{
    host.call('476870');
    host.call('476882');
    host.call('474652',0x004b69b0);
    host.call('474619',0x004b69b8);
    host.call('42c600');
    host.call('41e68f');
    host.call('41f862',2,0,0,0,0);
    host.call('431290',mode&0xff);
    host.call('42b5f0',0);
  }
);

/** Original 0x42F754 active-effect teardown. */
export const nativeTeardownEffectPresentation42f754=defineNativeFunction(
  {
    address:'0x0042F754',
    name:'FUN_0042f754',
    evidence:
      'docs/native-main/pseudocode/0042f754.c; ' +
      'sound/resource teardown helpers remain host calls'
  },
  (modeValue:number,host:NativeEffectResetHost):void=>{
    if((host.modeFlag??0)===0)return;
    const mode=modeValue&0xffff;
    host.call('42c600');
    host.call('4759bc',0);
    host.call('474619',0x004b69b8);
    host.call('474652',0x004b69b0);
    host.call('42c557');
    host.call('40ed36',0x00492f38,4);
    host.call('40ec84',0x00492f38,0x12);
    host.call('41e68f');
    if(mode===1)host.call('41f862',1,0,0,0,0);
    else if(mode<4)host.call('41f862',mode,0,1,0,0);
    host.call('41e222');
  }
);

export interface NativeEffectSystemTeardownHost {
  mainWindow:unknown;
  runtimeModeIsThree():boolean;
  call(address:string,...args:unknown[]):number;
}

export interface NativeEffectSystemCleanupState {
  logoFlag:number;
  localRecord:unknown;
}

/**
 * Original 0x42B6B2 final logo-backed effect-system cleanup. The native
 * resource record is loaded from LOGO.E5 entry 6, drawn at 0x280x400, held
 * until the global flag clears, then handed to the native cleanup tail.
 */
export const nativeCleanupEffectSystem42b6b2=defineNativeFunction(
  {
    address:'0x0042B6B2',
    name:'FUN_0042b6b2',
    evidence:
      'docs/native-main/pseudocode/0042b6b2.c; ' +
      'resource and graphics calls remain explicit host boundaries'
  },
  (
    state:NativeEffectSystemCleanupState,
    host:NativeEffectResetHost
  ):void=>{
    host.call('47b4f7');
    host.call('474619',0x004b69b8);
    host.call('42c600');
    host.call('4032b0',state.localRecord);
    host.call('41e050',1,2);
    host.call('41fb35',state.localRecord,0x0048baf0);
    const buffer=host.call('47fa40',0x004aab68,0,0,4);
    host.call('41fc89',state.localRecord,6,buffer);
    host.call('4192c5',state.localRecord);
    host.call('41e5db');
    host.call('47cae3',0);
    host.call('41e68f');
    const logo=host.call('47fa40',0x004aab68,0,0,4);
    host.call('47e09b',0,0x28,0x280,400,logo);
    while(state.logoFlag!==0)host.call('41e5f6');
    host.call('41e405');
    host.call('42c540',3);
    host.call('4032d0',state.localRecord);
  }
);

export interface NativeEffectIconCollectionState {
  bytes:Uint8Array;
}

export interface NativeEffectIconCollectionHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x421CE5 actor effect-icon collection. Eight native actor effect
 * categories are loaded from MEFF.E5 in order, matching actor slots are
 * validated through the resource dictionary, and one collection append runs
 * per category when at least one slot matches.
 */
export const nativeCollectEffectIcons421ce5=defineNativeFunction(
  {
    address:'0x00421CE5',
    name:'FUN_00421ce5',
    evidence:
      'docs/native-main/pseudocode/00421ce5.c; ' +
      'resource dictionary and frame operations remain host calls'
  },
  (
    state:NativeEffectIconCollectionState,
    host:NativeEffectIconCollectionHost
  ):void=>{
    if(state.bytes.length<0x255+0x74){
      throw new RangeError('Native effect-icon actor state is truncated');
    }
    const effects=Uint8Array.of(
      0x40,0x71,0x72,0x74,0x70,0x6f,0xaf,0x80
    );
    const resources=[8,0x19,0x1a,0x1b,0x17,0x21,0x11,10];
    for(let category=0;category<8;category++){
      const effect=effects[category]!;
      state.bytes[0x254]=effect;
      const frame=host.call('47fa40',0x004ae4c8,0,0,4);
      host.call(
        '4014f8',0x004917b0,0x0048bbf8,resources[category]!,
        frame,0x44c00
      );
      let matches=0;
      for(let slot=0;slot<0x74;slot++){
        if((state.bytes[0x0d+slot]??0xff)===0xff)break;
        if(state.bytes[0x255+slot]===effect){
          if(host.call('401e3c',0x004917b0)!==0)matches++;
        }
      }
      if(matches!==0)host.call('401e5c',0x004917b0,state);
      host.call('4016ab',0x004917b0);
    }
  }
);

/**
 * Original 0x42B5F0 effect-system teardown. Runtime mode three inserts the
 * 0x4764B8 presentation teardown; a nonzero flag inserts 0x42B6B2 before the
 * final timer/window destruction sequence.
 */
export const nativeTeardownEffectSystem42b5f0=defineNativeFunction(
  {
    address:'0x0042B5F0',
    name:'FUN_0042b5f0',
    evidence:
      'docs/native-main/pseudocode/0042b5f0.c; ' +
      'window/audio/CRT teardown helpers remain host calls'
  },
  (flag:number,host:NativeEffectSystemTeardownHost):void=>{
    host.call('475e67',0x004b6a98,0);
    host.call('476176',0x004b6bc0,0);
    host.call('4759bc',0);
    host.call('41a0c0',0x00496f38);
    host.call('41e5c2');
    if(host.runtimeModeIsThree())host.call('4764b8');
    host.call('419fe2',0x00496f38);
    host.call('47b4f7');
    host.call('4607ff');
    host.call('474619',0x004b69b8);
    host.call('47443f',0x004b69b8);
    host.call('474652',0x004b69b0);
    host.call('41f80d',host.mainWindow);
    if(flag!==0)host.call('42b6b2');
    host.call('42b57d');
    host.call('KillTimer',host.mainWindow,999);
    host.call('47d107');
    host.call('DestroyWindow',host.mainWindow);
    host.call('481630',0);
  }
);
