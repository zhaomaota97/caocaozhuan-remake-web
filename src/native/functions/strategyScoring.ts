import {defineNativeFunction} from '../registry';
import {nativeEffectFamilyMask} from './miscNativeFunctions';
import {nativeUnsignedFloorSubtract} from './recordLeaves';
import {
  nativeEquipmentClassAttribute,type NativeEquipmentClassRecord
} from './attributes';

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
