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
import {nativeAiWeaponGroup} from './ai';
import {NativeGameRng,nativeRandomBounded,nativeRandomChance} from './rng';
import type {NativeLeafRecord} from './recordLeaves';
import {nativeCharacterMaxHp,nativeCharacterMaxMp} from './growth';
import {
  nativeEffectAccuracy,type NativeEffectAccuracyInput
} from './effects';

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
    status:'partial',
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
    status:'partial',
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
    status:'partial',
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043c548.c'
  },
  (input:NativeReverseEffectValueInput):number=>{
    const effect=input.effectId&255;
    const powerInput={
      battleRecord:input.battleRecord,characterRecord:input.characterRecord,
      slots:input.slots,items:input.items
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
      const procThreshold=nativeTargetProcThreshold(powerInput);
      value=Math.floor(power/10)+0x28;
      if((input.noRandom|0)===0&&nativeRandomBounded(input.rng,200)<procThreshold){
        value=Math.floor(power/10)+0x2d+nativeRandomBounded(input.rng,6);
      }
    }else if(effect===0x28||effect===0x2a||effect===0x2b||effect===0x43){
      const power=nativeTargetPower(powerInput)>>>0;
      const procThreshold=nativeTargetProcThreshold(powerInput);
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

export interface NativeAttackChanceInput {
  direction:number;
  actorCharacter:NativeLeafRecord;
  targetBattleRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  items:readonly NativeItemAttribute[];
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
    throw new RangeError('Native 0x43B50D division by zero');
  }
  return Math.floor((numerator>>>0)/(denominator>>>0));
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
    const actorIndex=input.actorCharacter.bytes[4];
    const targetIndex=readByte(input.targetBattleRecord,4);
    if(actorIndex===undefined){
      throw new RangeError('Native 0x43B50D actor character byte +0x04 is missing');
    }
    const firstIndex=(input.direction&0xffffffff)===0?actorIndex:targetIndex;
    const secondIndex=(input.direction&0xffffffff)===0?targetIndex:actorIndex;
    const firstBattle=input.battleRecords[firstIndex];
    const secondBattle=input.battleRecords[secondIndex];
    if(!firstBattle||!secondBattle){
      throw new RangeError('Native 0x43B50D battle-record pair is missing');
    }
    const firstCharacterId=nativeReadFirstDwordActor(firstBattle);
    const secondCharacterId=nativeReadFirstDwordActor(secondBattle);
    const firstCharacter=input.characterRecords[firstCharacterId];
    const secondCharacter=input.characterRecords[secondCharacterId];
    if(!firstCharacter||!secondCharacter){
      throw new RangeError('Native 0x43B50D character-record pair is missing');
    }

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
    let chance:number;
    if(firstStrength<secondStrength*2){
      if(firstStrength<secondStrength){
        if(firstStrength<(secondStrength>>1)){
          const divisor=nativeDivide(secondStrength,3);
          const difference=nativeUnsignedFloorSubtract(firstStrength,divisor);
          chance=nativeDivide(difference*0x1e,divisor)+0x1e;
        }else{
          const divisor=secondStrength>>1;
          const difference=nativeUnsignedFloorSubtract(firstStrength,divisor);
          chance=nativeDivide(difference*0x1e,divisor)+0x3c;
        }
      }else{
        const difference=nativeUnsignedFloorSubtract(firstStrength,secondStrength);
        chance=nativeDivide(difference*10,secondStrength)+0x5a;
      }
    }else{
      chance=100;
    }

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

/** Original 0x43B4B0 target chance wrapper for attack mode 1 and effect modes. */
export const nativeTargetChance=defineNativeFunction(
  {
    address:'0x0043B4B0',
    name:'FUN_0043b4b0',
    status:'partial',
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
