import {defineNativeFunction} from '../registry';
import {
  nativeEffectFamilyMask,nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {
  nativeClampAdd
} from '../script/scenarioConfigCommand';
import {
  nativeUnsignedFloorSubtract
} from './recordLeaves';
import {
  nativeActorStatModifier,nativeEquipmentAttribute2Value,
  nativeEquipmentAttribute0Value,nativeEquipmentAttribute1Value,
  nativeEquipmentAttribute3Value,
  nativeEquipmentAttribute4Value,nativeEquipmentAttributeTotal,
  nativeEquipmentClassAttribute,
  type NativeAttributeSlot,type NativeEquipmentClassRecord,type NativeItemAttribute
} from './attributes';
import {
  nativeHasEquipmentCategory,nativeEquipmentEffectValue,
  type NativeEquipmentTables
} from './equipment';
import {
  nativeActorClassFiltered,nativeAiWeaponGroup
} from './ai';
import {nativeMovementType} from './movement';
import {NativeGameRng,nativeRandomBounded,nativeRandomChance} from './rng';
import type {NativeLeafRecord} from './recordLeaves';
import {nativeCharacterMaxHp,nativeCharacterMaxMp} from './growth';
import {
  nativeEffectTargetEligible,type NativeEffectTargetInput
} from './effects';
import {
  nativeBattleByte0f,nativeWindowDword10,nativeWindowDword14
} from './recordFields';
import {nativeRecordByte0e} from './accessors';
import {nativeMapTerrainAt} from './movement';

function readByte(record:NativeLeafRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native scoring byte +0x${offset.toString(16)} is missing`);
  return value;
}

function readDword(record:NativeLeafRecord,offset:number):number{
  return (
    readByte(record,offset)|(readByte(record,offset+1)<<8)
    |(readByte(record,offset+2)<<16)|(readByte(record,offset+3)<<24)
  )>>>0;
}

export interface NativeEffectPrimaryScoreInput {
  available:number;
  effectRelation:number;
  effectId:number;
  actorLevel:number;
  targetLevel:number;
  targetHp:number;
  targetScore:number;
  targetUnitId:number;
  activeUnitId:number;
  equipmentValue:number;
}

function nativeLevelScore(actorLevel:number,targetLevel:number):number{
  if(actorLevel<targetLevel){
    const score=(targetLevel-actorLevel)*4+10;
    return score<0x65?score:100;
  }
  return Math.max(5,nativeUnsignedFloorSubtract(10,(actorLevel-targetLevel)>>1));
}

/**
 * Original 0x420EFB primary strategy score. Relationship, target HP, the
 * case-selected result slot and the 0x4072BD equipment value are explicit
 * memory inputs; every native threshold and branch remains in this function.
 */
export const nativeEffectPrimaryScore=defineNativeFunction(
  {
    address:'0x00420EFB',
    name:'FUN_00420efb',
    evidence:'docs/native-main/pseudocode/00420efb.c'
  },
  (input:NativeEffectPrimaryScoreInput):number=>{
    if((input.available>>>0)===0)return 0;
    const relation=input.effectRelation&255;
    const actorLevel=input.actorLevel&255,targetLevel=input.targetLevel&255;
    let score=0;
    if(relation===0){
      if(!nativeEffectFamilyMask(input.effectId)||(input.effectId&255)===0x16){
        score=nativeLevelScore(actorLevel,targetLevel);
      }else if((input.targetScore>>>0)<(input.targetHp>>>0)){
        score=nativeLevelScore(actorLevel,targetLevel);
      }else{
        if(actorLevel<targetLevel){
          const value=(targetLevel-actorLevel)*8+0x20;
          score=value<0xc9?value:200;
        }else{
          score=Math.max(10,nativeUnsignedFloorSubtract(
            0x20,(actorLevel-targetLevel)*4
          ));
        }
        if((input.targetUnitId>>>0)===(input.activeUnitId&0xffff))score<<=1;
      }
    }else if(relation===1){
      score=nativeLevelScore(actorLevel,targetLevel);
    }else if(relation===2){
      score=0x14;
    }
    return Math.floor(((input.equipmentValue&255)*score)/10)>>>0;
  }
);

export interface NativeEffectAmbushScoreInput {
  available:number;
  effectRelation:number;
  slot0ItemId:number;
  classRecords:readonly NativeEquipmentClassRecord[];
  actorLevel:number;
  targetLevel:number;
  equipmentValue:number;
}

/**
 * Original 0x42128B ambush/equipment score. Slot 0 is read through the native
 * equipment classification table and requires class value 2.
 */
export const nativeEffectAmbushScore=defineNativeFunction(
  {
    address:'0x0042128B',
    name:'FUN_0042128b',
    evidence:'docs/native-main/pseudocode/0042128b.c'
  },
  (input:NativeEffectAmbushScoreInput):number=>{
    if((input.available>>>0)===0)return 0;
    if(nativeEquipmentClassAttribute(input.classRecords,input.slot0ItemId)!==2)return 0;
    const actorLevel=input.actorLevel&255,targetLevel=input.targetLevel&255;
    let score=0;
    if((input.effectRelation&255)<2){
      score=3;
      if(targetLevel<=actorLevel&&targetLevel<actorLevel)score=2;
    }else if((input.effectRelation&255)===2){
      score=3;
    }
    return Math.floor(((input.equipmentValue&255)*score)/10)>>>0;
  }
);

export interface NativeEffectSupportScoreInput {
  available:number;
  effectRelation:number;
  actorLevel:number;
  targetLevel:number;
  targetScore:number;
  targetClassByte5Empty:boolean;
  targetEquipmentValue:number;
}

/**
 * Original 0x4213A3 tertiary effect score. The selected result and the target
 * class-side predicate gate the level comparison and equipment multiplier.
 */
export const nativeEffectSupportScore=defineNativeFunction(
  {
    address:'0x004213A3',
    name:'FUN_004213a3',
    evidence:'docs/native-main/pseudocode/004213a3.c'
  },
  (input:NativeEffectSupportScoreInput):number=>{
    if((input.available>>>0)===0||!input.targetClassByte5Empty)return 0;
    let multiplier=0;
    if((input.effectRelation&255)===0&&(input.targetScore|0)!==0){
      multiplier=4;
      const actorLevel=input.actorLevel&255,targetLevel=input.targetLevel&255;
      if(actorLevel<=targetLevel&&actorLevel<targetLevel)multiplier=3;
    }
    return Math.floor(((input.targetEquipmentValue&255)*multiplier)/10)>>>0;
  }
);

export interface NativeReverseEffectValueInput {
  effectId:number;
  targetSlot:number;
  noRandom:number;
  targetHp:number;
  targetMp:number;
  battleRecord:NativeLeafRecord;
  characterRecord:NativeLeafRecord;
  slots:readonly NativeAttributeSlot[];
  /**
   * 0x43C548 receives `this` as the current target record, but its
   * `FUN_0043F5E3` power lookup reads the actor at `param_2`, the selected
   * source slot. These fields keep that split explicit; omitting them falls
   * back to the target record for callers which already supply the same slot.
   */
  powerBattleRecord?:NativeLeafRecord;
  powerCharacterRecord?:NativeLeafRecord;
  powerSlots?:readonly NativeAttributeSlot[];
  items:readonly NativeItemAttribute[];
  effectRelation:number;
  rng:NativeGameRng;
}

/**
 * Original 0x43C548 reverse resource/value selector used by strategy target
 * controllers. Character maxima, target strength and proc threshold are
 * explicit record adapters; formulas and RNG draw order are native.
 */
export const nativeReverseEffectValue=defineNativeFunction(
  {
    address:'0x0043C548',
    name:'FUN_0043c548',
    evidence:
      'docs/native-main/pseudocode/0043c548.c; record fields and RNG state ' +
      'are explicit native-state inputs'
  },
  (input:NativeReverseEffectValueInput):number=>{
    const effect=input.effectId&255;
    const powerInput={
      battleRecord:input.powerBattleRecord??input.battleRecord,
      characterRecord:input.powerCharacterRecord??input.characterRecord,
      slots:input.powerSlots??input.slots,items:input.items
    };
    const maximumHp=()=>nativeCharacterMaxHp(
      readDword(input.characterRecord,0x1c),
      nativeEquipmentAttributeTotal(input.slots,input.items,5)
    );
    const maximumMp=()=>nativeCharacterMaxMp(
      readByte(input.characterRecord,0x20),
      nativeEquipmentAttributeTotal(input.slots,input.items,6)
    );
    let value=0;
    if(effect===0x26||effect===0x42){
      value=maximumHp()-(input.targetHp|0);
    }else if(effect===0x27||effect===0x29){
      const power=nativeTargetPower(powerInput)>>>0;
      const procThreshold=nativeTargetProcThreshold({
        battleRecord:input.battleRecord,
        characterRecord:input.characterRecord,
        slots:input.slots,items:input.items
      });
      value=Math.floor(power/10)+0x28;
      if((input.noRandom|0)===0&&nativeRandomBounded(input.rng,200)<procThreshold){
        value=Math.floor(power/10)+0x2d+nativeRandomBounded(input.rng,6);
      }
    }else if(effect===0x28||effect===0x2a||effect===0x2b||effect===0x43){
      const power=nativeTargetPower(powerInput)>>>0;
      const procThreshold=nativeTargetProcThreshold({
        battleRecord:input.battleRecord,
        characterRecord:input.characterRecord,
        slots:input.slots,items:input.items
      });
      value=(power>>1)+0x46;
      if((input.noRandom|0)===0&&nativeRandomBounded(input.rng,200)<procThreshold){
        value=(power>>1)+0x4b+nativeRandomBounded(input.rng,6);
      }
    }else if(effect===0x2c||effect===0x2d){
      value=input.effectRelation&255;
    }
    if(effect===0x2c||effect===0x2d){
      const maximum=maximumMp()>>>0;
      if(maximum<(input.targetMp>>>0)+(value>>>0)){
        value=maximum-(input.targetMp>>>0);
      }
    }else{
      const maximum=maximumHp()>>>0;
      if(maximum<(input.targetHp>>>0)+(value>>>0)){
        value=maximum-(input.targetHp>>>0);
      }
    }
    return value>>>0;
  }
);

export interface NativeTargetPowerInput {
  battleRecord:NativeLeafRecord;
  characterRecord:NativeLeafRecord;
  slots:readonly NativeAttributeSlot[];
  items:readonly NativeItemAttribute[];
}

/** Original 0x43F5E3 target strength before reverse-value selection. */
export const nativeTargetPower=defineNativeFunction(
  {
    address:'0x0043F5E3',
    name:'FUN_0043f5e3',
    evidence:'docs/native-main/pseudocode/0043f5e3.c'
  },
  (input:NativeTargetPowerInput):number=>Math.min(
    400,
    nativeActorStatModifier(
      nativeEquipmentAttribute2Value(
        input.characterRecord,input.slots,input.items
      ),
      readByte(input.battleRecord,0x1a)
    )
  )
);

export interface NativeTargetStrengthInput {
  battleRecord:NativeLeafRecord;
  characterRecord:NativeLeafRecord;
  slots:readonly NativeAttributeSlot[];
  items:readonly NativeItemAttribute[];
}

export interface NativeCombatAttributeInput extends NativeTargetStrengthInput {}

/** Original 0x43F4FE attack value from character +0x15 and battle +0x18. */
export const nativeCombatAttackValue=defineNativeFunction(
  {
    address:'0x0043F4FE',
    name:'FUN_0043f4fe',
    evidence:'docs/native-main/pseudocode/0043f4fe.c'
  },
  (input:NativeCombatAttributeInput):number=>Math.min(
    400,
    nativeActorStatModifier(
      nativeEquipmentAttribute0Value(
        input.characterRecord,input.slots,input.items
      ),
      readByte(input.battleRecord,0x18)
    )
  )
);

/** Original 0x43F595 defense value from character +0x16 and battle +0x19. */
export const nativeCombatDefenseValue=defineNativeFunction(
  {
    address:'0x0043F595',
    name:'FUN_0043f595',
    evidence:'docs/native-main/pseudocode/0043f595.c'
  },
  (input:NativeCombatAttributeInput):number=>Math.min(
    400,
    nativeActorStatModifier(
      nativeEquipmentAttribute1Value(
        input.characterRecord,input.slots,input.items
      ),
      readByte(input.battleRecord,0x19)
    )
  )
);

/** Original 0x43F631 target strength after the native state modifier. */
export const nativeTargetStrength=defineNativeFunction(
  {
    address:'0x0043F631',
    name:'FUN_0043f631',
    evidence:'docs/native-main/pseudocode/0043f631.c'
  },
  (input:NativeTargetStrengthInput):number=>Math.min(
    400,
    nativeActorStatModifier(
      nativeEquipmentAttribute3Value(
        input.characterRecord,input.slots,input.items
      ),
      readByte(input.battleRecord,0x1b)
    )
  )
);

/** Original 0x43F67F target proc threshold. */
export const nativeTargetProcThreshold=defineNativeFunction(
  {
    address:'0x0043F67F',
    name:'FUN_0043f67f',
    evidence:'docs/native-main/pseudocode/0043f67f.c'
  },
  (input:NativeTargetPowerInput):number=>Math.min(
    400,
    nativeActorStatModifier(
      nativeEquipmentAttribute4Value(
        input.characterRecord,input.slots,input.items
      ),
      readByte(input.battleRecord,0x1c)
    )
  )
);

export interface NativeTargetChanceInput {
  mode:number;
  accuracy?:NativeEffectAccuracyInput;
  attackChance?:NativeAttackChanceInput;
  rng:NativeGameRng;
}

export interface NativeBattlePairInput {
  direction:number;
  actorBattleRecord:NativeLeafRecord;
  targetBattleRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
}

export interface NativeAttackChanceInput extends NativeBattlePairInput {
  items:readonly NativeItemAttribute[];
}

export interface NativeEffectAccuracyInput extends NativeBattlePairInput {
  effectId:number;
  effectDefinitions:readonly NativeLeafRecord[];
  items:readonly NativeItemAttribute[];
  width:number;
  height:number;
  terrain:ArrayLike<number>;
  leaderCharacterId:number;
}

function nativeCharacterEquipmentSlots(
  character:NativeLeafRecord
):NativeAttributeSlot[]{
  return Array.from({length:3},(_,slot)=>({
    slot,
    itemId:readByte(character,0x2e+slot*3),
    byte1:readByte(character,0x2f+slot*3),
    byte2:readByte(character,0x30+slot*3)
  }));
}

function nativeItemAttributeTables(
  items:readonly NativeItemAttribute[]
):NativeEquipmentTables{
  const unavailable=():never=>{
    throw new RangeError('Native 0x43B50D item adapter has no class-growth table');
  };
  return {
    itemRecord(index:number){
      const item=items.find(row=>row.id===(index&255));
      if(!item)throw new RangeError(`Missing native item ${index&255}`);
      return {
        bytes:Uint8Array.from([
          0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
          item.categoryByte&255,
          0,0,
          item.equipmentEffectCategory&255,
          item.baseValue&255,
          item.secondaryValue&255
        ])
      };
    },
    characterRecord:unavailable,
    classGrowth:unavailable
  };
}

function nativeEquipmentCategoryOf(
  character:NativeLeafRecord,
  items:readonly NativeItemAttribute[],
  category:number
):boolean{
  return nativeHasEquipmentCategory(
    nativeCharacterEquipmentSlots(character),items,category
  );
}

function nativeEquipmentEffectOf(
  character:NativeLeafRecord,
  items:readonly NativeItemAttribute[],
  category:number
):number{
  return nativeEquipmentEffectValue(
    character,category,nativeItemAttributeTables(items)
  );
}

function nativeDivide(numerator:number,denominator:number):number{
  if(denominator===0){
    throw new RangeError('Native hit-chance division by zero');
  }
  return Math.floor((numerator>>>0)/(denominator>>>0));
}

function nativeStrengthBandChance(
  firstStrength:number,secondStrength:number
):number{
  if(firstStrength>=secondStrength*2)return 100;
  if(firstStrength<secondStrength){
    if(firstStrength<(secondStrength>>1)){
      const divisor=nativeDivide(secondStrength,3);
      const difference=nativeUnsignedFloorSubtract(firstStrength,divisor);
      return nativeDivide(difference*0x1e,divisor)+0x1e;
    }
    const divisor=secondStrength>>1;
    const difference=nativeUnsignedFloorSubtract(firstStrength,divisor);
    return nativeDivide(difference*0x1e,divisor)+0x3c;
  }
  const difference=nativeUnsignedFloorSubtract(firstStrength,secondStrength);
  return nativeDivide(difference*10,secondStrength)+0x5a;
}

interface NativeBattlePair {
  firstBattle:NativeLeafRecord;
  secondBattle:NativeLeafRecord;
  firstCharacter:NativeLeafRecord;
  secondCharacter:NativeLeafRecord;
}

function nativeBattlePair(input:NativeBattlePairInput):NativeBattlePair{
  const actorIndex=readByte(input.actorBattleRecord,4);
  const targetIndex=readByte(input.targetBattleRecord,4);
  const firstIndex=(input.direction&0xffffffff)===0?actorIndex:targetIndex;
  const secondIndex=(input.direction&0xffffffff)===0?targetIndex:actorIndex;
  const firstBattle=input.battleRecords[firstIndex];
  const secondBattle=input.battleRecords[secondIndex];
  if(!firstBattle||!secondBattle){
    throw new RangeError('Native battle-record pair is missing');
  }
  const firstCharacterId=nativeReadFirstDwordActor(firstBattle);
  const secondCharacterId=nativeReadFirstDwordActor(secondBattle);
  const firstCharacter=input.characterRecords[firstCharacterId];
  const secondCharacter=input.characterRecords[secondCharacterId];
  if(!firstCharacter||!secondCharacter){
    throw new RangeError('Native character-record pair is missing');
  }
  return {firstBattle,secondBattle,firstCharacter,secondCharacter};
}

/**
 * Original 0x43B50D ordinary attack-side hit chance. The direction argument
 * preserves the native caller-relative swap between the two battle records.
 */
export const nativeAttackChance=defineNativeFunction(
  {
    address:'0x0043B50D',
    name:'FUN_0043b50d',
    evidence:'docs/native-main/pseudocode/0043b50d.c'
  },
  (input:NativeAttackChanceInput):number=>{
    const {firstBattle,secondBattle,firstCharacter,secondCharacter}=
      nativeBattlePair(input);

    const firstClassId=readByte(firstCharacter,0x2b);
    if(nativeAiWeaponGroup(firstClassId)
      &&nativeEquipmentCategoryOf(firstCharacter,input.items,0x38)){
      return 0;
    }
    if((readByte(secondBattle,0x1e)&8)!==0)return 100;

    const firstStrength=nativeTargetStrength({
      battleRecord:firstBattle,
      characterRecord:firstCharacter,
      slots:nativeCharacterEquipmentSlots(firstCharacter),
      items:input.items
    });
    const secondStrength=nativeTargetStrength({
      battleRecord:secondBattle,
      characterRecord:secondCharacter,
      slots:nativeCharacterEquipmentSlots(secondCharacter),
      items:input.items
    });
    let chance=nativeStrengthBandChance(firstStrength,secondStrength);

    if(nativeEquipmentCategoryOf(firstCharacter,input.items,0x27)){
      chance=nativeClampAdd(
        chance,nativeEquipmentEffectOf(firstCharacter,input.items,0x27),100
      );
    }
    if(nativeEquipmentCategoryOf(secondCharacter,input.items,0x35)){
      chance=nativeUnsignedFloorSubtract(
        chance,nativeEquipmentEffectOf(secondCharacter,input.items,0x35)
      );
    }
    if(nativeEquipmentCategoryOf(secondCharacter,input.items,0x37)){
      chance=nativeUnsignedFloorSubtract(
        chance,nativeEquipmentEffectOf(secondCharacter,input.items,0x37)
      );
    }
    return chance;
  }
);

function nativeCharacterMaximumHp(
  character:NativeLeafRecord,items:readonly NativeItemAttribute[]
):number{
  const slots=nativeCharacterEquipmentSlots(character);
  return nativeCharacterMaxHp(
    readDword(character,0x1c),
    nativeEquipmentAttributeTotal(slots,items,5)
  );
}

function nativeCharacterMaximumMp(
  character:NativeLeafRecord,items:readonly NativeItemAttribute[]
):number{
  const slots=nativeCharacterEquipmentSlots(character);
  return nativeCharacterMaxMp(
    readByte(character,0x20),
    nativeEquipmentAttributeTotal(slots,items,6)
  );
}

/**
 * Original 0x43B73F effect-side hit chance. The direction argument preserves
 * the native pair swap; terrain and the global leader character remain
 * explicit memory inputs.
 */
export const nativeEffectAccuracy=defineNativeFunction(
  {
    address:'0x0043B73F',
    name:'FUN_0043b73f',
    evidence:'data/mappings/native-skill-accuracy-validation.json'
  },
  (input:NativeEffectAccuracyInput):number=>{
    const effect=input.effectId&255;
    const definition=input.effectDefinitions[effect];
    if(!definition){
      throw new RangeError(`Missing native effect definition ${effect}`);
    }
    const {firstBattle,secondBattle,firstCharacter,secondCharacter}=
      nativeBattlePair(input);
    nativeBattleByte0f(definition);

    const firstSlots=nativeCharacterEquipmentSlots(firstCharacter);
    const secondSlots=nativeCharacterEquipmentSlots(secondCharacter);
    const targetTerrain=nativeMapTerrainAt(
      readByte(secondBattle,6),readByte(secondBattle,7),
      input.width,input.height,input.terrain
    );
    const targetEligibility:NativeEffectTargetInput={
      effectId:effect,
      actorActionMode:nativeRecordByte0e(firstBattle),
      actorHp:nativeWindowDword10(firstBattle),
      actorMaxHp:nativeCharacterMaximumHp(firstCharacter,input.items),
      actorMp:nativeWindowDword14(firstBattle),
      actorMaxMp:nativeCharacterMaximumMp(firstCharacter,input.items),
      actorSlot:readByte(firstBattle,4),
      targetSlot:readByte(secondBattle,4),
      targetTerrainMarker:targetTerrain,
      targetFlags:readByte(secondBattle,0x1e),
      targetHp:nativeWindowDword10(secondBattle),
      targetMaxHp:nativeCharacterMaximumHp(secondCharacter,input.items),
      targetMp:nativeWindowDword14(secondBattle),
      targetMaxMp:nativeCharacterMaximumMp(secondCharacter,input.items),
      targetStateBytes:{
        byte18:readByte(secondBattle,0x18),
        byte19:readByte(secondBattle,0x19),
        byte1a:readByte(secondBattle,0x1a),
        byte1b:readByte(secondBattle,0x1b),
        byte1c:readByte(secondBattle,0x1c),
        byte1d:readByte(secondBattle,0x1d)
      },
      targetClassFiltered:nativeActorClassFiltered(
        readByte(secondCharacter,0x2b)
      ),
      targetClassByte5:readByte(secondBattle,5),
      targetNativeState:readByte(secondBattle,0x0d),
      targetMenuByte1e:readByte(secondBattle,0x1e)
    };
    if(!nativeEffectTargetEligible(targetEligibility)){
      return 0;
    }
    if((readByte(secondBattle,0x1e)&8)!==0
      &&effect!==9&&effect!==0x15)return 100;

    const firstStrength=nativeTargetPower({
      battleRecord:firstBattle,
      characterRecord:firstCharacter,
      slots:firstSlots,
      items:input.items
    });
    const secondStrength=nativeTargetPower({
      battleRecord:secondBattle,
      characterRecord:secondCharacter,
      slots:secondSlots,
      items:input.items
    });
    const firstThreshold=nativeTargetProcThreshold({
      battleRecord:firstBattle,
      characterRecord:firstCharacter,
      slots:firstSlots,
      items:input.items
    });
    const secondThreshold=nativeTargetProcThreshold({
      battleRecord:secondBattle,
      characterRecord:secondCharacter,
      slots:secondSlots,
      items:input.items
    });
    let chance=nativeStrengthBandChance(
      firstStrength+firstThreshold,
      secondStrength+secondThreshold
    );

    if(nativeEquipmentCategoryOf(firstCharacter,input.items,0x34)){
      chance=nativeClampAdd(
        chance,nativeEquipmentEffectOf(firstCharacter,input.items,0x34),100
      );
    }
    if(nativeEquipmentCategoryOf(secondCharacter,input.items,0x36)){
      chance=nativeUnsignedFloorSubtract(
        chance,nativeEquipmentEffectOf(secondCharacter,input.items,0x36)
      );
    }
    if(nativeEquipmentCategoryOf(secondCharacter,input.items,0x37)){
      chance=nativeUnsignedFloorSubtract(
        chance,nativeEquipmentEffectOf(secondCharacter,input.items,0x37)
      );
    }

    if([1,2,6,7,0x0b,0x0d,0x0e,0x10,0x16,0x17,0x19,0x21,0x32,0x34]
      .includes(effect)){
      chance=Math.floor(chance*9/10);
    }else if([3,8,0x12,0x18,0x1a,0x1b,0x1d,0x1f,0x22,0x23,0x25,0x36,0x38]
      .includes(effect)){
      chance=Math.floor(chance*4/5);
    }else if([4,0x14,0x1c,0x1e,0x24].includes(effect)){
      chance=Math.floor(chance*3/5);
    }else if(effect===9||effect===0x15){
      if(readByte(secondBattle,4)!==0
        &&nativeReadFirstDwordActor(secondBattle)
          !==(input.leaderCharacterId&0xffff)){
        chance=effect===9?Math.floor(chance/3):(chance>>1);
      }else{
        chance=0;
      }
    }else if(effect===0x20){
      chance>>=1;
    }else if([0x26,0x27,0x28,0x29,0x2a,0x2b,0x2c,0x2d,0x30,0x35,0x37,0x39,0x43]
      .includes(effect)){
      chance=100;
    }else if(effect===0x2e){
      chance=input.direction===0||readByte(secondBattle,0x1e)!==0?100:0;
    }else if(effect===0x2f){
      chance=input.direction===0||readByte(secondBattle,0x1e)!==0
        ?Math.floor(chance*9/10):0;
    }

    if(effect===0x14
      &&nativeMovementType(firstCharacter)===0x0c){
      chance=(chance*3)>>1;
    }
    return Math.min(100,chance);
  }
);

/** Original 0x43B4B0 target chance wrapper for attack mode 1 and effect modes. */
export const nativeTargetChance=defineNativeFunction(
  {
    address:'0x0043B4B0',
    name:'FUN_0043b4b0',
    evidence:'docs/native-main/pseudocode/0043b4b0.c'
  },
  (input:NativeTargetChanceInput):boolean=>{
    let chance:number;
    if((input.mode&255)===1){
      if(!input.attackChance){
        throw new RangeError('Native target chance mode 1 requires 0x43B50D inputs');
      }
      chance=nativeAttackChance({...input.attackChance,direction:0});
    }else{
      if(!input.accuracy){
        throw new RangeError(
          `Native target chance mode ${input.mode&255} requires 0x43B73F inputs`
        );
      }
      chance=nativeEffectAccuracy(input.accuracy);
    }
    return nativeRandomChance(
      input.rng,chance
    );
  }
);

/** Original 0x43E3F0 target battle record to character level. */
export const nativeTargetLevel=defineNativeFunction(
  {
    address:'0x0043E3F0',
    name:'FUN_0043e3f0',
    evidence:'docs/native-main/pseudocode/0043e3f0.c'
  },
  (
    battleRecord:NativeLeafRecord,
    characterRecords:readonly NativeLeafRecord[]
  ):number=>{
    const unitId=readDword(battleRecord,0);
    const character=characterRecords[unitId];
    if(!character)throw new RangeError(`Missing native character record ${unitId}`);
    return readByte(character,0x2c);
  }
);

/** Original 0x43E4D6 search for a character id in the 0x73 battle records. */
export const nativeFindBattleSlotByCharacter=defineNativeFunction(
  {
    address:'0x0043E4D6',
    name:'FUN_0043e4d6',
    evidence:'docs/native-main/pseudocode/0043e4d6.c'
  },
  (
    characterId:number,battleRecords:readonly NativeLeafRecord[]
  ):number=>{
    for(let slot=0;slot<0x73;slot++){
      const record=battleRecords[slot];
      if(!record)throw new RangeError(`Missing native battle record ${slot}`);
      if(nativeReadFirstDwordActor(record)===characterId)return slot;
    }
    return 0xff;
  }
);

/** Original 0x43E515 battle actor presentation-group mapping. */
export const nativeBattlePresentationGroup=defineNativeFunction(
  {
    address:'0x0043E515',
    name:'FUN_0043e515',
    evidence:'docs/native-main/pseudocode/0043e515.c'
  },
  (battleRecord:NativeLeafRecord):number=>{
    const value=nativeBattleByte0f(battleRecord)&255;
    if(value===0)return 1;
    if(value===1||value===3)return 2;
    return 0;
  }
);
