import {defineNativeFunction} from '../registry';
import effectRuntime from '../../../data/mappings/effects-runtime.json';
import {
  nativeEffectRelation,nativeEffectShape,nativeRecordByte0c,nativeRecordByte0e
} from './accessors';
import {nativeActorClassByte5Empty,type NativeRangeOccupant} from './ai';
import {
  nativeActorRangeTargetSlots,nativeEffectAvailable,
  nativeEffectTargetTerrainEligible
} from './effects';
import {
  nativeEquipmentAttributeSlotScore,nativeEquipmentAttributeTotal,
  type NativeAttributeSlot,type NativeEquipmentClassRecord,type NativeItemAttribute
} from './attributes';
import {nativeCharacterMaxMp} from './growth';
import {nativeReadFirstDwordActor} from './miscNativeFunctions';
import {nativeFillMemory,type NativeLeafRecord} from './recordLeaves';
import {
  nativeClampActorHp,nativeSceneSetDword04,nativeWindowDword10,nativeWindowDword14
} from './recordFields';
import {nativeClearActorFlag0d} from './recordFields';
import {
  nativeEffectAmbushScore,nativeEffectPrimaryScore,
  nativeEffectSupportScore,nativeReverseEffectValue,nativeTargetChance
} from './strategyScoring';
import {nativeRandomBounded,NativeGameRng} from './rng';
import {
  nativeCommitEffectRequest,nativeSelectEffectClip
} from './strategyPresentation';
import {
  nativeApplyActorStatusMask,nativeApplyEffectStatus
} from './strategyStatus';

export const NATIVE_EFFECT_CONTROLLER_STATE_SIZE=0x4b4;
export const NATIVE_EFFECT_TARGET_CAPACITY=0x74;
export const NATIVE_BATTLE_RECORD_BASE=0x004b2c50;
export const NATIVE_BATTLE_RECORD_STRIDE=0x24;
export const NATIVE_CHARACTER_RECORD_BASE=0x004a1b68;
export const NATIVE_CHARACTER_RECORD_STRIDE=0x48;

function readByte(record:NativeLeafRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native record byte +0x${offset.toString(16)} is missing`);
  return value;
}

function assertState(state:Uint8Array):void{
  if(state.length<NATIVE_EFFECT_CONTROLLER_STATE_SIZE){
    throw new RangeError('Native effect-controller state is truncated');
  }
}

function readU32(state:Uint8Array,offset:number):number{
  if(offset<0||offset+4>state.length){
    throw new RangeError(`Native effect-controller dword +0x${offset.toString(16)} is missing`);
  }
  return (
    state[offset]|(state[offset+1]<<8)|(state[offset+2]<<16)|(state[offset+3]<<24)
  )>>>0;
}

function writeU32(state:Uint8Array,offset:number,value:number):void{
  if(offset<0||offset+4>state.length){
    throw new RangeError(`Native effect-controller dword +0x${offset.toString(16)} is missing`);
  }
  for(let index=0;index<4;index++)state[offset+index]=value>>>(index*8);
}

function writeU8(state:Uint8Array,offset:number,value:number):void{
  if(offset<0||offset>=state.length){
    throw new RangeError(`Native effect-controller byte +0x${offset.toString(16)} is missing`);
  }
  state[offset]=value&255;
}

export interface NativeEffectControllerInitialization {
  state:Uint8Array;
  effectId:number;
  targetSlot:number;
  battleRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  sceneState:NativeLeafRecord;
}

/**
 * Original 0x4251E1 effect-controller initializer. The three native pointer
 * slots retain their executable addresses while record objects are supplied
 * as the browser memory adapter.
 */
export const nativeInitializeEffectController=defineNativeFunction(
  {
    address:'0x004251E1',
    name:'FUN_004251e1',
    evidence:'docs/native-main/pseudocode/004251e1.c'
  },
  (input:NativeEffectControllerInitialization):void=>{
    const state=input.state,effectId=input.effectId&255,targetSlot=input.targetSlot&255;
    assertState(state);
    const battleRecord=input.battleRecords[targetSlot];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!battleRecord)throw new RangeError(`Missing native battle record ${targetSlot}`);
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);

    const actorIndex=nativeReadFirstDwordActor(battleRecord);
    const classByte5Empty=nativeActorClassByte5Empty(readByte(battleRecord,5));
    let usable=1;
    if(!classByte5Empty&&nativeRecordByte0e(battleRecord)!==7)usable=0;

    writeU32(state,0x4ac,0);
    writeU8(state,0,effectId);
    writeU8(state,1,targetSlot);
    writeU8(state,0x0c,0xff);
    writeU32(
      state,0x08,
      NATIVE_BATTLE_RECORD_BASE+targetSlot*NATIVE_BATTLE_RECORD_STRIDE
    );
    writeU32(
      state,0x04,
      NATIVE_CHARACTER_RECORD_BASE+actorIndex*NATIVE_CHARACTER_RECORD_STRIDE
    );
    writeU32(state,0x4a8,usable);
    writeU8(state,0x2c9,nativeRecordByte0c(effectDefinition));
    writeU8(state,0x2ca,nativeEffectShape(effectDefinition));
    writeU32(state,0x2d0,0);
    writeU32(state,0x2d4,0);
    nativeFillMemory(state.subarray(0x2d8,0x2d8+NATIVE_EFFECT_TARGET_CAPACITY),
      NATIVE_EFFECT_TARGET_CAPACITY,0);
    nativeFillMemory(state.subarray(0x0d,0x0d+NATIVE_EFFECT_TARGET_CAPACITY),
      NATIVE_EFFECT_TARGET_CAPACITY,0xff);
    nativeFillMemory(state.subarray(0x84,0x84+NATIVE_EFFECT_TARGET_CAPACITY),
      NATIVE_EFFECT_TARGET_CAPACITY,0);
    nativeFillMemory(state.subarray(0x255,0x255+NATIVE_EFFECT_TARGET_CAPACITY),
      NATIVE_EFFECT_TARGET_CAPACITY,0);
    nativeSceneSetDword04(input.sceneState,actorIndex);
  }
);

export interface NativeEffectTargetFilterInput {
  state:Uint8Array;
  effectId:number;
  filterMode:number;
  battleRecords:readonly NativeLeafRecord[];
  occupants:readonly NativeRangeOccupant[];
  width:number;
  height:number;
  terrain:ArrayLike<number>;
}

/**
 * Original 0x425349 target-list filter. It calls 0x43652E/0x435D06 directly,
 * then preserves native terrain filtering, compaction and sentinels.
 */
export const nativeFilterEffectTargets=defineNativeFunction(
  {
    address:'0x00425349',
    name:'FUN_00425349',
    evidence:'docs/native-main/pseudocode/00425349.c'
  },
  (input:NativeEffectTargetFilterInput):void=>{
    const state=input.state;
    assertState(state);
    const currentTarget=state[0x0c];
    if(currentTarget===undefined)throw new RangeError('Native current target is missing');
    state[0x0d]=currentTarget;
    const generated=nativeActorRangeTargetSlots({
      actorSlot:state[1]&255,targetSlot:currentTarget,
      shape:state[0x2ca],relation:input.filterMode&255,
      occupants:input.occupants,width:input.width,height:input.height
    });
    const maximum=NATIVE_EFFECT_TARGET_CAPACITY-2;
    let sourceCount=0;
    while(sourceCount<maximum&&sourceCount<generated.length
      &&(generated[sourceCount]&255)!==0xff){
      state[0x0e+sourceCount]=generated[sourceCount]&255;
      sourceCount++;
    }
    const generatedEnd=sourceCount+1;
    state[0x0e+sourceCount]=0xff;
    state.fill(0xff,0x0e+sourceCount+1,0x0d+NATIVE_EFFECT_TARGET_CAPACITY);

    let writeIndex=0;
    for(let readIndex=0;readIndex<generatedEnd;readIndex++){
      const target=state[0x0d+readIndex];
      if(nativeEffectTargetTerrainEligible({
        effectId:input.effectId,targetSlot:target,
        battleRecords:input.battleRecords,width:input.width,
        height:input.height,terrain:input.terrain
      })){
        state[0x0d+writeIndex]=target;
        writeIndex++;
      }
    }
    state.fill(0xff,0x0d+writeIndex,0x0d+generatedEnd);
  }
);

export interface NativeEffectControllerDependencies {
  controller2313e(state:Uint8Array):void;
  controller2335b(state:Uint8Array,argument:number):void;
  controller23549(state:Uint8Array,argument:number):void;
  controller2378d(state:Uint8Array):void;
  controller23960(state:Uint8Array):void;
  controller23b2f(state:Uint8Array):void;
  controller23cc0(state:Uint8Array):void;
  controller23d6c(state:Uint8Array):void;
  controller23edc(state:Uint8Array):void;
  controller2423a(state:Uint8Array):void;
  controller24513(state:Uint8Array):void;
  controller24810(state:Uint8Array):void;
  controller24e9e(state:Uint8Array):void;
  startEffectClip(filename:string):number;
  setRequestState(object:unknown,mode:number):void;
  resetRequest(object:unknown,preReset:number):void;
  applyEffectResourceWriteback(state:Uint8Array):void;
}

export interface NativeEffectControllerDispatchInput extends NativeEffectControllerInitialization {
  battleModeValue:number;
  actorHp:number;
  hasEffectSource:boolean;
  dependencies:NativeEffectControllerDependencies;
}

export interface NativeSingleTargetEffectControllerDependencies {
  clearTargetCursor():void;
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
  scoreEffectTarget(state:Uint8Array,targetIndex:number):number;
  scoreEffectAmbush(state:Uint8Array):number;
}

/**
 * Original 0x423CC0 single-target controller used by effect IDs 0x3D and
 * 0x3F. Direct native calls remain explicit dependency boundaries.
 */
export const nativeExecuteSingleTargetEffect=defineNativeFunction(
  {
    address:'0x00423CC0',
    name:'FUN_00423cc0',
    evidence:'docs/native-main/pseudocode/00423cc0.c'
  },
  (state:Uint8Array,deps:NativeSingleTargetEffectControllerDependencies):void=>{
    assertState(state);
    state[0x0d]=state[1];
    state[0x0c]=state[0x0d];
    deps.clearTargetCursor();
    const eligible=deps.targetEligible(
      state[0],state[1],state[0x0c],readU32(state,0x4a8)
    );
    if(eligible===0)return;
    state[0x255]=state[0x254];
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    writeU32(state,0x2d0,deps.scoreEffectTarget(state,0));
    writeU32(state,0x2d4,deps.scoreEffectAmbush(state));
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeChargingEffectControllerDependencies {
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export interface NativeChargingEffectControllerInput {
  state:Uint8Array;
  actorRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  classRecords:readonly NativeEquipmentClassRecord[];
  activeUnitId:number;
  attributeSlots:readonly NativeAttributeSlot[];
  attributeItems:readonly NativeItemAttribute[];
  dependencies:NativeChargingEffectControllerDependencies;
}

function readI32(state:Uint8Array,offset:number):number{
  return readU32(state,offset)|0;
}

/**
 * Original 0x423D6C charging/assault controller. It preserves the two native
 * coordinate layouts, both 0xFFFFFFFF lower clamps, and the presentation,
 * primary-score, ambush-score, execution order.
 */
export const nativeExecuteChargingEffect=defineNativeFunction(
  {
    address:'0x00423D6C',
    name:'FUN_00423d6c',
    evidence:'docs/native-main/pseudocode/00423d6c.c'
  },
  (input:NativeChargingEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255;
    state[0x0d]=targetSlot;
    state[0x0c]=state[0x0d];
    if(deps.targetEligible(state[0],targetSlot,state[0x0c],readU32(state,0x4a8))===0){
      return;
    }
    state[0x255]=state[0x254];
    const battleRecord=input.battleRecords[targetSlot];
    if(!battleRecord)throw new RangeError(`Missing native battle record ${targetSlot}`);
    const effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const maximum=nativeWindowDword10(battleRecord)>>>0;
    let charge:number;
    if(maximum<0x33){
      const extent=(maximum|0)-1;
      writeU32(state,0x88,extent);
      charge=-(Math.trunc(extent/2));
    }else{
      writeU32(state,0x88,0x32);
      charge=-0x19;
    }
    writeU32(state,0x84,charge);
    const targetUnitId=nativeReadFirstDwordActor(battleRecord);
    const characterRecord=input.characterRecords[targetUnitId];
    if(!characterRecord){
      throw new RangeError(`Missing native character record ${targetUnitId}`);
    }
    const displayValue=nativeCharacterMaxMp(
      readByte(characterRecord,0x20),
      nativeEquipmentAttributeTotal(
        input.attributeSlots,input.attributeItems,6
      )
    );
    const otherValue=nativeWindowDword14(battleRecord)>>>0;
    const coordinateLimit=-((displayValue|0)-(otherValue|0));
    if(readI32(state,0x84)<coordinateLimit)writeU32(state,0x84,coordinateLimit);

    deps.prepareEffectPresentation(state);
    writeU32(state,0x2d0,nativeEffectPrimaryScore({
      available:readU32(state,0x4a8),
      effectRelation:nativeEffectRelation(effectDefinition),
      effectId,
      actorLevel:readByte(input.actorRecord,0x2c),
      targetLevel:readByte(characterRecord,0x2c),
      targetHp:maximum,
      targetScore:readU32(state,0x84),
      targetUnitId,
      activeUnitId:input.activeUnitId,
      equipmentValue:nativeEquipmentAttributeSlotScore(
        input.attributeSlots,input.attributeItems
      )
    }));
    writeU32(state,0x2d4,nativeEffectAmbushScore({
      available:readU32(state,0x4a8),
      effectRelation:nativeEffectRelation(effectDefinition),
      slot0ItemId:input.attributeSlots[0]?.itemId??255,
      classRecords:input.classRecords,
      actorLevel:readByte(input.actorRecord,0x2c),
      targetLevel:readByte(characterRecord,0x2c),
      equipmentValue:nativeEquipmentAttributeSlotScore(
        input.attributeSlots,input.attributeItems
      )
    }));
    deps.executeEffectTargets(state);
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeMultiTargetEffectControllerDependencies {
  selectCurrentTarget(
    effectId:number,targetSlot:number,effectShape:number,selectionMode:number
  ):number;
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export interface NativeMultiTargetEffectControllerInput {
  state:Uint8Array;
  actorRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  classRecords:readonly NativeEquipmentClassRecord[];
  activeUnitId:number;
  attributeSlots:readonly NativeAttributeSlot[];
  attributeItems:readonly NativeItemAttribute[];
  targetEquipmentValue:(targetSlot:number)=>number;
  rng?:NativeGameRng;
  terrainWidth?:number;
  terrainHeight?:number;
  terrain?:ArrayLike<number>;
  leaderCharacterId?:number;
  occupants?:readonly NativeRangeOccupant[];
  targetAttributeSlots?:(targetSlot:number)=>readonly NativeAttributeSlot[];
  dependencies:NativeMultiTargetEffectControllerDependencies;
}

interface NativeReverseEffectMemory {
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  attributeItems:readonly NativeItemAttribute[];
  attributeSlots?:readonly NativeAttributeSlot[];
  rng?:NativeGameRng;
  targetAttributeSlots?:(targetSlot:number)=>readonly NativeAttributeSlot[];
}

function controllerReverseEffectValue(
  input:NativeReverseEffectMemory,
  effectDefinition:NativeLeafRecord,
  effectId:number,
  targetSlot:number,
  currentTarget:number
):number{
  const battleRecord=input.battleRecords[currentTarget];
  if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
  const targetUnitId=nativeReadFirstDwordActor(battleRecord);
  const characterRecord=input.characterRecords[targetUnitId];
  if(!characterRecord)throw new RangeError(`Missing native character record ${targetUnitId}`);
  const powerBattleRecord=input.battleRecords[targetSlot];
  if(!powerBattleRecord)throw new RangeError(
    `Missing native power actor ${targetSlot}`
  );
  const powerUnitId=nativeReadFirstDwordActor(powerBattleRecord);
  const powerCharacterRecord=input.characterRecords[powerUnitId];
  if(!powerCharacterRecord)throw new RangeError(
    `Missing native power character ${powerUnitId}`
  );
  if(!input.rng)throw new RangeError(
    'Native global RNG 0x48ECD4 is not connected'
  );
  return nativeReverseEffectValue({
    effectId,
    targetSlot,noRandom:0,
    targetHp:nativeWindowDword10(battleRecord),
    targetMp:nativeWindowDword14(battleRecord),
    battleRecord,characterRecord,powerBattleRecord,powerCharacterRecord,
    powerSlots:input.attributeSlots,
    slots:input.targetAttributeSlots?.(currentTarget)??[],
    items:input.attributeItems,
    effectRelation:nativeEffectRelation(effectDefinition),
    rng:input.rng
  });
}

interface NativeControllerEffectChanceMemory {
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  attributeItems:readonly NativeItemAttribute[];
  rng?:NativeGameRng;
  terrainWidth?:number;
  terrainHeight?:number;
  terrain?:ArrayLike<number>;
  leaderCharacterId?:number;
}

function controllerEffectChance(
  input:NativeControllerEffectChanceMemory,
  actorBattleRecord:NativeLeafRecord,
  targetBattleRecord:NativeLeafRecord,
  effectId:number
):boolean{
  if(!input.rng||input.terrainWidth===undefined
    ||input.terrainHeight===undefined||!input.terrain
    ||input.leaderCharacterId===undefined){
    throw new RangeError('Native 0x43B73F runtime memory context is incomplete');
  }
  return nativeTargetChance({
    mode:2,
    accuracy:{
      direction:0,
      actorBattleRecord,targetBattleRecord,
      battleRecords:input.battleRecords,
      characterRecords:input.characterRecords,
      effectId,effectDefinitions:input.effectDefinitions,
      items:input.attributeItems,
      width:input.terrainWidth,height:input.terrainHeight,
      terrain:input.terrain,leaderCharacterId:input.leaderCharacterId
    },
    rng:input.rng
  });
}

interface NativeControllerMapMemory {
  occupants?:readonly NativeRangeOccupant[];
  terrainWidth?:number;
  terrainHeight?:number;
  terrain?:ArrayLike<number>;
}

function controllerMapMemory(input:NativeControllerMapMemory):{
  occupants:readonly NativeRangeOccupant[];
  width:number;height:number;terrain:ArrayLike<number>;
}{
  if(!input.occupants||input.terrainWidth===undefined
    ||input.terrainHeight===undefined||!input.terrain){
    throw new RangeError('Native 0x43652E runtime map context is incomplete');
  }
  return {
    occupants:input.occupants,width:input.terrainWidth,
    height:input.terrainHeight,terrain:input.terrain
  };
}

/**
 * Original 0x42378D multi-target controller for effect IDs 0x27..0x2D.
 * Candidate generation and 0x43C548 value production are explicit boundaries;
 * target filtering, per-target scoring, masks and success flags are native.
 */
export const nativeExecuteMultiTargetEffect=defineNativeFunction(
  {
    address:'0x0042378D',
    name:'FUN_0042378d',
    evidence:'docs/native-main/pseudocode/0042378d.c'
  },
  (input:NativeMultiTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],3
    )&255;
    state[0x0c]=selected;
    if(selected===0xff||deps.targetEligible(
      effectId,targetSlot,selected,readU32(state,0x4a8)
    )===0)return;

    nativeFilterEffectTargets({
      state,effectId,filterMode:1,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      const reversed=controllerReverseEffectValue(
        input,effectDefinition,effectId,targetSlot,currentTarget
      )>>>0;
      writeU32(state,0x84+targetIndex*4,-reversed);
      state[0x255+targetIndex]=state[0x254];

      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const targetScore=readU32(state,0x84+targetIndex*4);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeChanceTargetEffectControllerDependencies {
  selectCurrentTarget(
    effectId:number,targetSlot:number,effectShape:number,selectionMode:number
  ):number;
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export type NativeChanceTargetEffectControllerInput=Omit<
  NativeMultiTargetEffectControllerInput,'dependencies'
>&{
  dependencies:NativeChanceTargetEffectControllerDependencies;
};

/**
 * Original 0x423960 chance-gated multi-target controller for effect ID 0x39.
 * The 0x43B4B0 chance result selects the native 0xB8/0 per-target mask.
 */
export const nativeExecuteChanceTargetEffect=defineNativeFunction(
  {
    address:'0x00423960',
    name:'FUN_00423960',
    evidence:'docs/native-main/pseudocode/00423960.c'
  },
  (input:NativeChanceTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],3
    )&255;
    state[0x0c]=selected;
    if(selected===0xff||deps.targetEligible(
      effectId,targetSlot,selected,readU32(state,0x4a8)
    )===0)return;

    nativeFilterEffectTargets({
      state,effectId,filterMode:1,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      state[0x255+targetIndex]=controllerEffectChance(
        input,input.battleRecords[targetSlot],input.battleRecords[currentTarget],
        effectId
      )?0xb8:0;

      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const targetScore=readU32(state,0x84+targetIndex*4);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeWeatherEffectControllerDependencies {
  lookupWeatherState(selector:number):number;
  prepareEffectPresentation(state:Uint8Array):void;
  showDefaultWeatherEffect(state:Uint8Array):void;
  applyWeatherEffect(state:Uint8Array,value:number):void;
}

export interface NativeWeatherEffectControllerInput {
  state:Uint8Array;
  actorRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  classRecords:readonly NativeEquipmentClassRecord[];
  activeUnitId:number;
  attributeSlots:readonly NativeAttributeSlot[];
  attributeItems:readonly NativeItemAttribute[];
  currentWeatherValue:number;
  dependencies:NativeWeatherEffectControllerDependencies;
}

/**
 * Original 0x423B2F weather controller for effect IDs 0x3A..0x3C. The global
 * weather-table lookup and either presentation/application branch are explicit
 * host boundaries; comparison, masks and scores remain native.
 */
export const nativeExecuteWeatherEffect=defineNativeFunction(
  {
    address:'0x00423B2F',
    name:'FUN_00423b2f',
    evidence:'docs/native-main/pseudocode/00423b2f.c'
  },
  (input:NativeWeatherEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const effectId=state[0],targetSlot=state[1]&255;
    state[0x255]=0;
    let selector:number|undefined;
    let mask=0;
    if(effectId===0x3a){selector=2;mask=0xc0;}
    else if(effectId===0x3b){selector=0;mask=0xc1;}
    else if(effectId===0x3c){selector=1;mask=0xc2;}
    if(selector!==undefined){
      writeU32(state,0x84,deps.lookupWeatherState(selector)&255);
      state[0x255]=mask;
    }
    deps.prepareEffectPresentation(state);
    const selected=readU32(state,0x84);
    if(state[0x255]===0||selected===(input.currentWeatherValue&255)){
      deps.showDefaultWeatherEffect(state);
    }else{
      deps.applyWeatherEffect(state,selected);
    }

    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const battleRecord=input.battleRecords[targetSlot];
    if(!battleRecord)throw new RangeError(`Missing native battle record ${targetSlot}`);
    const targetUnitId=nativeReadFirstDwordActor(battleRecord);
    const targetCharacter=input.characterRecords[targetUnitId];
    if(!targetCharacter)throw new RangeError(`Missing native character record ${targetUnitId}`);
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const targetLevel=readByte(targetCharacter,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    writeU32(state,0x2d0,nativeEffectPrimaryScore({
      available:readU32(state,0x4a8),effectRelation:relation,effectId,
      actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
      targetScore:selected,targetUnitId,activeUnitId:input.activeUnitId,
      equipmentValue:actorEquipmentValue
    }));
    writeU32(state,0x2d4,nativeEffectAmbushScore({
      available:readU32(state,0x4a8),effectRelation:relation,
      slot0ItemId:input.attributeSlots[0]?.itemId??255,
      classRecords:input.classRecords,actorLevel,targetLevel,
      equipmentValue:actorEquipmentValue
    }));
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeMagnitudeTargetEffectControllerDependencies {
  selectCurrentTarget(
    effectId:number,targetSlot:number,effectShape:number,selectionMode:number
  ):number;
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  effectMagnitude(
    targetSlot:number,currentTarget:number,effectId:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export type NativeMagnitudeTargetEffectControllerInput=Omit<
  NativeMultiTargetEffectControllerInput,'dependencies'
>&{
  dependencies:NativeMagnitudeTargetEffectControllerDependencies;
};

/**
 * Original 0x42313E magnitude-driven multi-target controller. Target selection
 * uses mode 2 and filtering mode 0; 0x43BFAA remains an explicit value boundary.
 */
export const nativeExecuteMagnitudeTargetEffect=defineNativeFunction(
  {
    address:'0x0042313E',
    name:'FUN_0042313e',
    evidence:'docs/native-main/pseudocode/0042313e.c'
  },
  (input:NativeMagnitudeTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],2
    )&255;
    state[0x0c]=selected;
    if(selected===0xff||deps.targetEligible(
      effectId,targetSlot,selected,readU32(state,0x4a8)
    )===0)return;

    nativeFilterEffectTargets({
      state,effectId,filterMode:0,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      const magnitude=deps.effectMagnitude(
        targetSlot,currentTarget,effectId
      )>>>0;
      writeU32(state,0x84+targetIndex*4,magnitude);
      state[0x255+targetIndex]=magnitude===0?0:state[0x254];

      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore:magnitude,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore:magnitude,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeStatusTargetEffectControllerDependencies {
  selectCurrentTarget(
    effectId:number,targetSlot:number,effectShape:number,selectionMode:number
  ):number;
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export type NativeStatusTargetEffectControllerInput=Omit<
  NativeMultiTargetEffectControllerInput,'dependencies'
>&{
  argument:number;
  dependencies:NativeStatusTargetEffectControllerDependencies;
};

/**
 * Original 0x42335B status controller. The argument selects native selection
 * mode 2/3 and filtering mode 0/1 before chance and score writes.
 */
export const nativeExecuteStatusTargetEffect=defineNativeFunction(
  {
    address:'0x0042335B',
    name:'FUN_0042335b',
    evidence:'docs/native-main/pseudocode/0042335b.c'
  },
  (input:NativeStatusTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const argument=input.argument&255,selectionMode=(argument!==0?1:0)+2;
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],selectionMode
    )&255;
    state[0x0c]=selected;
    if(selected===0xff||deps.targetEligible(
      effectId,targetSlot,selected,readU32(state,0x4a8)
    )===0)return;

    nativeFilterEffectTargets({
      state,effectId,filterMode:argument,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      state[0x255+targetIndex]=controllerEffectChance(
        input,input.battleRecords[targetSlot],input.battleRecords[currentTarget],
        effectId
      )?state[0x254]:0;
      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const targetScore=readU32(state,0x84+targetIndex*4);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    writeU32(state,0x4ac,1);
  }
);

export interface NativeMagnitudeStatusTargetEffectControllerDependencies
  extends NativeStatusTargetEffectControllerDependencies {
  effectMagnitude(
    targetSlot:number,currentTarget:number,effectId:number
  ):number;
}

export type NativeMagnitudeStatusTargetEffectControllerInput=Omit<
  NativeStatusTargetEffectControllerInput,'dependencies'
>&{
  dependencies:NativeMagnitudeStatusTargetEffectControllerDependencies;
};

/**
 * Original 0x423549. Adds the 0x43BFAA per-target magnitude between the chance
 * mask and score channels while preserving the same mode/filter argument.
 */
export const nativeExecuteMagnitudeStatusTargetEffect=defineNativeFunction(
  {
    address:'0x00423549',
    name:'FUN_00423549',
    evidence:'docs/native-main/pseudocode/00423549.c'
  },
  (input:NativeMagnitudeStatusTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const argument=input.argument&255,selectionMode=(argument!==0?1:0)+2;
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],selectionMode
    )&255;
    state[0x0c]=selected;
    if(selected===0xff||deps.targetEligible(
      effectId,targetSlot,selected,readU32(state,0x4a8)
    )===0)return;

    nativeFilterEffectTargets({
      state,effectId,filterMode:argument,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      state[0x255+targetIndex]=controllerEffectChance(
        input,input.battleRecords[targetSlot],input.battleRecords[currentTarget],
        effectId
      )?state[0x254]:0;
      const magnitude=deps.effectMagnitude(
        targetSlot,currentTarget,effectId
      )>>>0;
      writeU32(state,0x84+targetIndex*4,magnitude);
      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore:magnitude,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore:magnitude,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    writeU32(state,0x4ac,1);
  }
);

export interface NativeScannedTargetEffectControllerDependencies {
  targetEligible(effectId:number,targetSlot:number):boolean;
  effectMagnitude(
    targetSlot:number,currentTarget:number,effectId:number
  ):number;
  fallbackPresentation(state:Uint8Array):void;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export interface NativeScannedTargetEffectControllerInput {
  state:Uint8Array;
  actorRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  classRecords:readonly NativeEquipmentClassRecord[];
  activeUnitId:number;
  attributeSlots:readonly NativeAttributeSlot[];
  attributeItems:readonly NativeItemAttribute[];
  targetEquipmentValue:(targetSlot:number)=>number;
  dependencies:NativeScannedTargetEffectControllerDependencies;
}

/**
 * Original 0x42423A global battle-record scan controller. Neutral/different
 * side records with runtime byte +0x0C equal to 2 are collected; the native
 * no-target 0x4218D6 fallback remains explicit.
 */
export const nativeExecuteScannedTargetEffect=defineNativeFunction(
  {
    address:'0x0042423A',
    name:'FUN_0042423a',
    evidence:'docs/native-main/pseudocode/0042423a.c'
  },
  (input:NativeScannedTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const sourceBattle=input.battleRecords[targetSlot];
    if(!sourceBattle)throw new RangeError(`Missing native battle record ${targetSlot}`);
    const sourceSide=readByte(sourceBattle,4)<0x23;
    let targetCount=0;
    for(let slot=0;slot<0x73;slot++){
      const battleRecord=input.battleRecords[slot];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${slot}`);
      if(nativeRecordByte0c(battleRecord)!==2)continue;
      if((readByte(battleRecord,4)<0x23)===sourceSide)continue;
      if(!deps.targetEligible(effectId,slot))continue;
      state[0x0d+targetCount]=slot;
      targetCount++;
    }

    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    if(targetCount===0){
      state[0x0d]=targetSlot;
      state[0x0c]=targetSlot;
      writeU32(state,0x84,0);
      state[0x2c8]=0;
      const targetUnitId=nativeReadFirstDwordActor(sourceBattle);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter)throw new RangeError(`Missing native character record ${targetUnitId}`);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel:readByte(targetCharacter,0x2c),
        targetHp:nativeWindowDword10(sourceBattle),targetScore:0,
        targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      deps.fallbackPresentation(state);
    }else{
      let targetIndex=0;
      while(state[0x0d+targetIndex]!==0xff){
        const currentTarget=state[0x0d+targetIndex]&255;
        state[0x0c]=currentTarget;
        const magnitude=deps.effectMagnitude(
          targetSlot,currentTarget,effectId
        )>>>0;
        writeU32(state,0x84+targetIndex*4,magnitude);
        state[0x255+targetIndex]=magnitude===0?0:0x40;
        const battleRecord=input.battleRecords[currentTarget];
        if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
        const targetUnitId=nativeReadFirstDwordActor(battleRecord);
        const targetCharacter=input.characterRecords[targetUnitId];
        if(!targetCharacter){
          throw new RangeError(`Missing native character record ${targetUnitId}`);
        }
        const targetLevel=readByte(targetCharacter,0x2c);
        const primary=nativeEffectPrimaryScore({
          available:readU32(state,0x4a8),effectRelation:relation,effectId,
          actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
          targetScore:magnitude,targetUnitId,activeUnitId:input.activeUnitId,
          equipmentValue:actorEquipmentValue
        });
        writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
        const ambush=nativeEffectAmbushScore({
          available:readU32(state,0x4a8),effectRelation:relation,
          slot0ItemId:input.attributeSlots[0]?.itemId??255,
          classRecords:input.classRecords,actorLevel,targetLevel,
          equipmentValue:actorEquipmentValue
        });
        writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
        writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
          available:readU32(state,0x4a8),effectRelation:relation,
          actorLevel,targetLevel,targetScore:magnitude,
          targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
          targetEquipmentValue:input.targetEquipmentValue(currentTarget)
        }));
        targetIndex++;
        if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
          throw new RangeError('Native effect target list is not terminated');
        }
      }
      deps.prepareEffectPresentation(state);
    }
    deps.executeEffectTargets(state);
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeSameSideEffectControllerDependencies {
  targetEligible(effectId:number,currentTarget:number):boolean;
  maximumHp(targetSlot:number):number;
  applyEffectTargetState(effectId:number,targetSlot:number):void;
  prepareEffectPresentation(state:Uint8Array):void;
}

export interface NativeSameSideEffectControllerInput {
  state:Uint8Array;
  actorRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  classRecords:readonly NativeEquipmentClassRecord[];
  activeUnitId:number;
  attributeSlots:readonly NativeAttributeSlot[];
  attributeItems:readonly NativeItemAttribute[];
  targetEquipmentValue:(targetSlot:number)=>number;
  rng?:NativeGameRng;
  terrainWidth?:number;
  terrainHeight?:number;
  terrain?:ArrayLike<number>;
  leaderCharacterId?:number;
  targetAttributeSlots?:(targetSlot:number)=>readonly NativeAttributeSlot[];
  dependencies:NativeSameSideEffectControllerDependencies;
}

/**
 * Original 0x424513 same-side scan controller. It preserves the reversed-value
 * score pass, chance mask, HP clamp by 0x43F6CD and the final 0x420E25 pass.
 */
export const nativeExecuteSameSideEffect=defineNativeFunction(
  {
    address:'0x00424513',
    name:'FUN_00424513',
    evidence:'docs/native-main/pseudocode/00424513.c'
  },
  (input:NativeSameSideEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const sourceBattle=input.battleRecords[targetSlot];
    if(!sourceBattle)throw new RangeError(`Missing native battle record ${targetSlot}`);
    const sourceSide=readByte(sourceBattle,4)<0x23;
    let targetCount=0;
    for(let slot=0;slot<0x73;slot++){
      const battleRecord=input.battleRecords[slot];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${slot}`);
      if(nativeRecordByte0c(battleRecord)!==2)continue;
      if((readByte(battleRecord,4)<0x23)!==sourceSide)continue;
      if(!deps.targetEligible(effectId,state[0x0c]))continue;
      state[0x0d+targetCount]=slot;
      targetCount++;
    }

    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      const reversed=controllerReverseEffectValue(
        input,effectDefinition,effectId,targetSlot,currentTarget
      )>>>0;
      writeU32(state,0x84+targetIndex*4,-reversed);
      state[0x255+targetIndex]=controllerEffectChance(
        input,input.battleRecords[targetSlot],input.battleRecords[currentTarget],
        effectId
      )?state[0x254]:0;
      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const targetScore=readU32(state,0x84+targetIndex*4);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    for(let index=0;state[0x0d+index]!==0xff;index++){
      if(state[0x255+index]===0)continue;
      const currentTarget=state[0x0d+index]&255;
      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const requestedHp=(
        (nativeWindowDword10(battleRecord)|0)-readI32(state,0x84+index*4)
      )|0;
      nativeClampActorHp(
        battleRecord,deps.maximumHp(currentTarget)>>>0,requestedHp>>>0
      );
      deps.applyEffectTargetState(effectId,currentTarget);
    }
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeRandomTargetEffectControllerDependencies {
  selectCurrentTarget(
    effectId:number,targetSlot:number,effectShape:number,selectionMode:number
  ):number;
  targetEligible(
    effectId:number,targetSlot:number,currentTarget:number,availability:number
  ):number;
  effectMagnitude(
    targetSlot:number,currentTarget:number,effectId:number
  ):number;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export type NativeRandomTargetEffectControllerInput=Omit<
  NativeMultiTargetEffectControllerInput,'dependencies'
>&{
  rng:NativeGameRng;
  dependencies:NativeRandomTargetEffectControllerDependencies;
};

/**
 * Original 0x423EDC random-mode controller. A 0x47FB13(8) draw chooses one of
 * eight fixed mask/magnitude/reverse branches per target.
 */
export const nativeExecuteRandomTargetEffect=defineNativeFunction(
  {
    address:'0x00423EDC',
    name:'FUN_00423edc',
    evidence:'docs/native-main/pseudocode/00423edc.c'
  },
  (input:NativeRandomTargetEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],2
    )&255;
    state[0x0c]=selected;
    if(selected===0xff||deps.targetEligible(
      effectId,targetSlot,selected,readU32(state,0x4a8)
    )===0)return;

    nativeFilterEffectTargets({
      state,effectId,filterMode:0,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      const mode=nativeRandomBounded(input.rng,8);
      if(mode===0){
        writeU32(state,0x84+targetIndex*4,deps.effectMagnitude(
          targetSlot,currentTarget,effectId
        ));
        state[0x255+targetIndex]=0x40;
      }else if(mode===1)state[0x255+targetIndex]=0x71;
      else if(mode===2)state[0x255+targetIndex]=0x72;
      else if(mode===3)state[0x255+targetIndex]=0x74;
      else if(mode===4){
        writeU32(state,0x84+targetIndex*4,deps.effectMagnitude(
          targetSlot,currentTarget,0x21
        ));
        state[0x255+targetIndex]=0x70;
      }else if(mode===5)state[0x255+targetIndex]=0x6f;
      else if(mode===6)state[0x255+targetIndex]=0xaf;
      else{
        writeU32(state,0x84+targetIndex*4,-controllerReverseEffectValue(
          input,effectDefinition,effectId,targetSlot,currentTarget
        ));
        state[0x255+targetIndex]=0x80;
      }

      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const targetScore=readU32(state,0x84+targetIndex*4);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.executeEffectTargets(state);
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeRandomSelectionEffectControllerDependencies {
  selectCurrentTarget(
    effectId:number,targetSlot:number,effectShape:number,selectionMode:number
  ):number;
  targetAlive(targetSlot:number):boolean;
  effectMagnitude(
    targetSlot:number,currentTarget:number,effectId:number
  ):number;
  fallbackPresentation(state:Uint8Array):void;
  prepareRandomSelection(state:Uint8Array):void;
  prepareEffectPresentation(state:Uint8Array):void;
  executeEffectTargets(state:Uint8Array):void;
}

export type NativeRandomSelectionEffectControllerInput=Omit<
  NativeMultiTargetEffectControllerInput,'dependencies'
>&{
  rng:NativeGameRng;
  dependencies:NativeRandomSelectionEffectControllerDependencies;
};

/**
 * Original 0x424E9E random repeated-target controller. It performs up to five
 * successful target executions; dead draws are removed from the candidate pool
 * without consuming an execution.
 */
export const nativeExecuteRandomSelectionEffect=defineNativeFunction(
  {
    address:'0x00424E9E',
    name:'FUN_00424e9e',
    evidence:'docs/native-main/pseudocode/00424e9e.c'
  },
  (input:NativeRandomSelectionEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const selected=deps.selectCurrentTarget(
      effectId,targetSlot,state[0x2c9],2
    )&255;
    if(selected===0xff)return;
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    state[0x0c]=targetSlot;
    nativeFilterEffectTargets({
      state,effectId,filterMode:0,
      battleRecords:input.battleRecords,...controllerMapMemory(input)
    });
    state[0x0d]=selected;
    const candidates:number[]=[];
    for(let index=0;state[0x0e+index]!==0xff;index++){
      candidates.push(state[0x0e+index]&255);
      if(index>=NATIVE_EFFECT_TARGET_CAPACITY-1){
        throw new RangeError('Native random target list is not terminated');
      }
    }
    state[0x0d]=targetSlot;
    deps.fallbackPresentation(state);
    for(let index=0;index<5;index++)state[0x0d+index]=0xff;
    deps.prepareRandomSelection(state);

    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let executionCount=0;
    while(executionCount<5&&candidates.length>0){
      const randomIndex=nativeRandomBounded(input.rng,candidates.length);
      const currentTarget=candidates[randomIndex];
      if(currentTarget===undefined){
        throw new RangeError('Native random target index is out of range');
      }
      state[0x0d]=currentTarget;
      state[0x0c]=currentTarget;
      if(!deps.targetAlive(currentTarget)){
        const last=candidates.pop();
        if(last===undefined)throw new RangeError('Native random target pool is empty');
        if(randomIndex<candidates.length)candidates[randomIndex]=last;
        continue;
      }
      executionCount++;
      const magnitude=deps.effectMagnitude(
        targetSlot,currentTarget,effectId
      )>>>0;
      writeU32(state,0x84,magnitude);
      state[0x255]=magnitude===0?0:0x40;
      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore:magnitude,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore:magnitude,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      deps.prepareEffectPresentation(state);
      deps.executeEffectTargets(state);
    }
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

export interface NativeFinalEffectControllerDependencies {
  targetEligible(effectId:number,currentTarget:number):boolean;
  maximumHp(targetSlot:number):number;
  refreshActor(actorIndex:number):void;
  showTargetEffect(targetSlot:number):void;
  effectVariantByte():number;
  advanceEffectVariant():void;
  prepareEffectPresentation(state:Uint8Array):void;
  prepareControllerPresentation(state:Uint8Array):void;
}

export interface NativeFinalEffectControllerInput {
  state:Uint8Array;
  actorRecord:NativeLeafRecord;
  battleRecords:readonly NativeLeafRecord[];
  characterRecords:readonly NativeLeafRecord[];
  effectDefinitions:readonly NativeLeafRecord[];
  classRecords:readonly NativeEquipmentClassRecord[];
  activeUnitId:number;
  classIds:readonly number[];
  attributeSlots:readonly NativeAttributeSlot[];
  attributeItems:readonly NativeItemAttribute[];
  targetEquipmentValue:(targetSlot:number)=>number;
  rng:NativeGameRng;
  dependencies:NativeFinalEffectControllerDependencies;
}

/**
 * Original 0x424810 final random-mask effect controller. It scans every
 * runtime byte +0x0C==2 target and chooses one of seven fixed masks per target.
 */
export const nativeExecuteFinalEffect=defineNativeFunction(
  {
    address:'0x00424810',
    name:'FUN_00424810',
    evidence:'docs/native-main/pseudocode/00424810.c'
  },
  (input:NativeFinalEffectControllerInput):void=>{
    const state=input.state,deps=input.dependencies;
    assertState(state);
    const targetSlot=state[1]&255,effectId=state[0];
    const effectDefinition=input.effectDefinitions[effectId];
    if(!effectDefinition)throw new RangeError(`Missing native effect definition ${effectId}`);
    let targetCount=0;
    for(let slot=0;slot<0x73;slot++){
      const battleRecord=input.battleRecords[slot];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${slot}`);
      if(nativeRecordByte0c(battleRecord)!==2)continue;
      if(!deps.targetEligible(effectId,state[0x0c]))continue;
      state[0x0d+targetCount]=slot;
      targetCount++;
    }

    const relation=nativeEffectRelation(effectDefinition);
    const actorLevel=readByte(input.actorRecord,0x2c);
    const actorEquipmentValue=nativeEquipmentAttributeSlotScore(
      input.attributeSlots,input.attributeItems
    );
    let targetIndex=0;
    while(state[0x0d+targetIndex]!==0xff){
      const currentTarget=state[0x0d+targetIndex]&255;
      state[0x0c]=currentTarget;
      const mode=nativeRandomBounded(input.rng,7);
      state[0x255+targetIndex]=mode===0?0x71:mode===1?0x72:mode===2?0x74
        :mode===3?0x70:mode===4?0x6f:mode===5?0xaf:0x80;
      if(mode===6){
        writeU32(state,0x84+targetIndex*4,-controllerReverseEffectValue(
          input,effectDefinition,effectId,targetSlot,currentTarget
        ));
      }
      const battleRecord=input.battleRecords[currentTarget];
      if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
      const targetUnitId=nativeReadFirstDwordActor(battleRecord);
      const targetCharacter=input.characterRecords[targetUnitId];
      if(!targetCharacter){
        throw new RangeError(`Missing native character record ${targetUnitId}`);
      }
      const targetLevel=readByte(targetCharacter,0x2c);
      const targetScore=readU32(state,0x84+targetIndex*4);
      const primary=nativeEffectPrimaryScore({
        available:readU32(state,0x4a8),effectRelation:relation,effectId,
        actorLevel,targetLevel,targetHp:nativeWindowDword10(battleRecord),
        targetScore,targetUnitId,activeUnitId:input.activeUnitId,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d0,Math.max(readU32(state,0x2d0),primary));
      const ambush=nativeEffectAmbushScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        slot0ItemId:input.attributeSlots[0]?.itemId??255,
        classRecords:input.classRecords,actorLevel,targetLevel,
        equipmentValue:actorEquipmentValue
      });
      writeU32(state,0x2d4,Math.max(readU32(state,0x2d4),ambush));
      writeU32(state,0x2d8+targetIndex*4,nativeEffectSupportScore({
        available:readU32(state,0x4a8),effectRelation:relation,
        actorLevel,targetLevel,targetScore,
        targetClassByte5Empty:nativeActorClassByte5Empty(readByte(battleRecord,5)),
        targetEquipmentValue:input.targetEquipmentValue(currentTarget)
      }));
      targetIndex++;
      if(targetIndex>=NATIVE_EFFECT_TARGET_CAPACITY){
        throw new RangeError('Native effect target list is not terminated');
      }
    }
    deps.prepareEffectPresentation(state);
    deps.prepareControllerPresentation(state);
    if((deps.effectVariantByte()&3)<2){
      deps.advanceEffectVariant();
      deps.advanceEffectVariant();
    }
    for(let index=0;state[0x0d+index]!==0xff;index++){
      const mask=state[0x255+index];
      const currentTarget=state[0x0d+index]&255;
      if(mask===0x80){
        const battleRecord=input.battleRecords[currentTarget];
        if(!battleRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
        const requestedHp=(
          (nativeWindowDword10(battleRecord)|0)-readI32(state,0x84+index*4)
        )|0;
        nativeClampActorHp(
          battleRecord,deps.maximumHp(currentTarget)>>>0,requestedHp>>>0
        );
      }else if(mask!==0){
        const status=(effectId:number)=>nativeApplyEffectStatus({
          effectId,targetSlot:currentTarget,battleRecords:input.battleRecords,
          classIds:input.classIds,
          dependencies:{refresh:deps.refreshActor}
        });
        if(mask===0x6f){status(0x17);status(0x19);status(0x1b);status(0x1d);}
        else if(mask===0x70)nativeApplyActorStatusMask(
          0x21,currentTarget,input.battleRecords,{refresh:deps.refreshActor}
        );
        else if(mask===0x71)nativeApplyActorStatusMask(
          0x1f,currentTarget,input.battleRecords,{refresh:deps.refreshActor}
        );
        else if(mask===0x72)nativeApplyActorStatusMask(
          0x23,currentTarget,input.battleRecords,{refresh:deps.refreshActor}
        );
        else if(mask===0x74)nativeApplyActorStatusMask(
          0x25,currentTarget,input.battleRecords,{refresh:deps.refreshActor}
        );
        else if(mask===0xaf){
          status(0x31);status(0x33);status(0x35);status(0x37);status(0x30);
        }else if(mask===0xb8){
          const strictRecord=input.battleRecords[currentTarget];
          if(!strictRecord)throw new RangeError(`Missing native battle record ${currentTarget}`);
          nativeClearActorFlag0d(strictRecord,6);
        }
      }
      if(mask!==0)deps.showTargetEffect(currentTarget);
    }
    state[0x4ac]=1;
    state[0x4ad]=0;
    state[0x4ae]=0;
    state[0x4af]=0;
  }
);

const EFFECT_DISPATCH_CODES=new Map<number,number>(
  effectRuntime.map(row=>[row.effectId,row.dispatchCode&255])
);

function nativeEffectDispatchCode(effectId:number):number{
  const code=EFFECT_DISPATCH_CODES.get(effectId&255);
  if(code===undefined)throw new RangeError(`Missing native effect dispatch code ${effectId&255}`);
  return code;
}

/**
 * Original 0x425627 effect-controller dispatch. The switch masks and controller
 * call order are native; the 13 effect-entry controllers, clip selector,
 * clip-request commit and resource writeback remain explicit dependencies.
 */
export const nativeDispatchEffectController=defineNativeFunction(
  {
    address:'0x00425627',
    name:'FUN_00425627',
    evidence:'docs/native-main/pseudocode/00425627.c'
  },
  (input:NativeEffectControllerDispatchInput):number=>{
    const state=input.state,deps=input.dependencies;
    const effectId=input.effectId&255;
    nativeInitializeEffectController(input);
    const battleRecord=input.battleRecords[input.targetSlot&255];
    if(!battleRecord)throw new RangeError(`Missing native battle record ${input.targetSlot&255}`);
    const available=nativeEffectAvailable({
      effectId,battleModeValue:input.battleModeValue,actorHp:input.actorHp,
      hasEffectSource:input.hasEffectSource
    });
    if(!available)return readU32(state,0x4ac);

    const dispatchCode=nativeEffectDispatchCode(effectId);
    if(dispatchCode<100||dispatchCode===0xff)writeU32(state,0x4b0,0);
    else writeU32(state,0x4b0,nativeSelectEffectClip(dispatchCode,{
      startEffectClip:deps.startEffectClip
    }));

    const call=(address:'42313e'|'42335b'|'423549'|'42378d'|'423960'
      |'423b2f'|'423cc0'|'423d6c'|'423edc'|'42423a'|'424513'|'424810'
      |'424e9e',
    mask:number,argument?:number):void=>{
      writeU8(state,0x254,mask);
      if(address==='42313e')deps.controller2313e(state);
      else if(address==='42335b')deps.controller2335b(state,argument??0);
      else if(address==='423549')deps.controller23549(state,argument??0);
      else if(address==='42378d')deps.controller2378d(state);
      else if(address==='423960')deps.controller23960(state);
      else if(address==='423b2f')deps.controller23b2f(state);
      else if(address==='423cc0')deps.controller23cc0(state);
      else if(address==='423d6c')deps.controller23d6c(state);
      else if(address==='423edc')deps.controller23edc(state);
      else if(address==='42423a')deps.controller2423a(state);
      else if(address==='424513')deps.controller24513(state);
      else if(address==='424810')deps.controller24810(state);
      else deps.controller24e9e(state);
    };

    if((effectId<=0x0d)||(effectId>=0x0f&&effectId<=0x15)||effectId===0x41){
      call('42313e',0x40);
    }else if(effectId===0x0e)call('42423a',0x40);
    else if(effectId===0x16)call('42313e',0x50);
    else if(effectId===0x17||effectId===0x18)call('42335b',0x62,0);
    else if(effectId===0x19||effectId===0x1a)call('42335b',0x64,0);
    else if(effectId===0x1b||effectId===0x1c)call('42335b',0x60,0);
    else if(effectId===0x1d||effectId===0x1e)call('42335b',0x61,0);
    else if(effectId===0x1f||effectId===0x20)call('423549',0x71,0);
    else if(effectId===0x21||effectId===0x22)call('423549',0x70,0);
    else if(effectId===0x23||effectId===0x24)call('423549',0x72,0);
    else if(effectId===0x25)call('423549',0x74,0);
    else if(effectId===0x26)call('423edc',0xff);
    else if(effectId>=0x27&&effectId<=0x2b)call('42378d',0x80);
    else if(effectId===0x2c||effectId===0x2d)call('42378d',0x90);
    else if(effectId===0x2e||effectId===0x2f)call('423549',0xbf,1);
    else if(effectId===0x30)call('42335b',0xa8,1);
    else if(effectId===0x31||effectId===0x32)call('42335b',0xa2,1);
    else if(effectId===0x33||effectId===0x34)call('42335b',0xa4,1);
    else if(effectId===0x35||effectId===0x36)call('42335b',0xa0,1);
    else if(effectId===0x37||effectId===0x38)call('42335b',0xa1,1);
    else if(effectId===0x39)call('423960',0xb8);
    else if(effectId>=0x3a&&effectId<=0x3c)call('423b2f',0xc0);
    else if(effectId===0x3d)call('423cc0',0xa0);
    else if(effectId===0x3e)call('423d6c',0x90);
    else if(effectId===0x3f)call('423cc0',0xaf);
    else if(effectId===0x40)call('424e9e',0x40);
    else if(effectId===0x42)call('424810',0xff);
    else if(effectId===0x43)call('424513',0xbf);
    else writeU8(state,0x254,0);

    if(readU32(state,0x4b0)!==0)nativeCommitEffectRequest(state,{
      setState:deps.setRequestState,reset:deps.resetRequest
    });
    deps.applyEffectResourceWriteback(state);
    return readU32(state,0x4ac);
  }
);
