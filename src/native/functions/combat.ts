import {defineNativeFunction} from '../registry';
import {nativeHasEquipmentCategory,type EquipmentSlot,type ItemCategory} from './equipment';
import {nativeEquipmentAttributeTotal} from './attributes';
import {NativeGameRng} from './rng';
import {nativeAttackRange,nativeInAttackRange,type RangeActor,type RangeClass,type TargetShape} from './attackRange';
import {
  nativeAttackChance,nativeTargetChance,type NativeAttackChanceInput
} from './strategyScoring';
import {
  nativeSetRecordByte0dBits,type NativeLeafRecord
} from './recordLeaves';
import type {NativeItemAttribute} from './attributes';
import {
  nativeDialogSetByte61,type NativeRecord
} from './recordFields';

export interface CombatStats {
  slot?:number;
  unitId?:number;
  attack:number;
  defense:number;
  adaptation:number;
  nativeLevel:number;
  hp:number;
  mp:number;
  agility:number;
  luck:number;
  classId:number;
  statusFlags:number;
  actorFlags:number;
  equipmentSlots:EquipmentSlot[];
}

export interface ExchangeActor extends CombatStats,RangeActor {
  id:string;
}

export interface NativePostActionEffectHost {
  nativeDispatchEffectController425627(
    effectId:number,actorMode:number
  ):number;
}

/**
 * Original 0x43DC99 post-action effect dispatch. A nonzero controller result
 * ORs actor byte +0x0D with mask 6 and clears battlefield-view byte +0x61.
 * The controller receives actor +0x04, matching 0x0043DC99; target selection
 * remains inside the dispatched controller rather than replacing that input.
 */
export const nativeApplyPostActionEffect=defineNativeFunction(
  {
    address:'0x0043DC99',
    name:'FUN_0043dc99',
    evidence:'docs/native-main/pseudocode/0043dc99.c'
  },
  (
    actor:NativeRecord,effectId:number,view:NativeRecord,
    host:NativePostActionEffectHost
  ):void=>{
    if(host.nativeDispatchEffectController425627(
      effectId&255,actor.bytes[4]??0
    )===0)return;
    nativeSetRecordByte0dBits(actor,6);
    nativeDialogSetByte61(view,0);
  }
);

export interface CombatResult {hpDamage:number;mpDamage:number;critical:boolean;}
export interface CombatWriteback {hp:number;mp:number;statusFlags:number;actorFlags:number;}
export interface ExchangeStrike extends CombatResult {
  attacker:string;defender:string;depth:number;round:number;after:CombatWriteback;
}

function modifier(actor:CombatStats,items:ItemCategory[],category:number):number{
  let value=0;
  for(const [slot,equipment] of actor.equipmentSlots.entries()){
    const item=items.find(row=>row.id===equipment.itemId);
    if(!item)continue;
    if(slot<2&&item.categoryByte<18&&(item.categoryByte&1)!==0&&item.equipmentEffectCategory===category)value=item.secondaryValue;
    if(slot===2&&item.categoryByte===category)value=item.baseValue;
  }
  return value;
}

/** Original 0x43BC4B mode 0. */
function baseDamage(attacker:CombatStats,defender:CombatStats,items:ItemCategory[],counter=false):number{
  const attack=Math.floor(attacker.attack*attacker.adaptation/10);
  const defense=Math.floor(defender.defense*defender.adaptation/10);
  let value=attack<defense?Math.max(1,attacker.nativeLevel+25-Math.floor((defense-attack)/2)):
    attacker.nativeLevel+25+Math.floor((attack-defense)/2);
  const kind=(actor:CombatStats)=>actor.classId<39?Math.floor(actor.classId/3):actor.classId-26;
  const attackType=kind(attacker),defenseType=kind(defender);
  if(attackType===1){
    if(defenseType===3)value=Math.max(1,Math.floor(value*3/5));
    else if([2,5].includes(defenseType))value=Math.floor(value*3/2);
  }else if([2,4,5].includes(attackType)){
    if([3,17,16].includes(defenseType))value=Math.floor(value*3/2);
    value-=Math.floor(modifier(defender,items,61)*value/100);
  }
  if(defenseType===3)value+=Math.floor(modifier(attacker,items,45)*value/100);
  if(counter)value=Math.max(1,Math.floor(value*3/4));
  return value;
}

export function nativeOrdinaryDamage(attacker:CombatStats,defender:CombatStats,items:ItemCategory[],counter=false):number{
  return Math.min(baseDamage(attacker,defender,items,counter),defender.hp);
}

function followupChance(attack:number,defense:number):number{
  if(attack>=defense*3)return 100;
  if(attack>=defense*2)return 20+Math.floor((attack-defense*2)*80/defense);
  if(attack>=defense)return 2+Math.floor((attack-defense)*18/defense);
  return 1;
}

export function nativeDoubleAttackChance(attacker:CombatStats,defender:CombatStats):number{
  return followupChance(attacker.agility,defender.agility);
}

function nativeFollowupChanceValues(attackerValue:number,defenderValue:number):number{
  const attack=attackerValue>>>0,defense=defenderValue>>>0;
  if(attack<defense*3){
    if(attack<defense*2){
      if(attack<defense)return 1;
      return Math.floor((attack-defense)*0x12/defense)+2;
    }
    return Math.floor((attack-defense*2)*0x50/defense)+0x14;
  }
  return 100;
}

/** Original 0x405D69 follow-up probability with the ')' equipment override. */
export const nativeAttackFollowupChance=defineNativeFunction(
  {
    address:'0x00405D69',
    name:'FUN_00405d69',
    evidence:'docs/native-main/pseudocode/00405d69.c'
  },
  (attackerValue:number,defenderValue:number,hasOverride:boolean):number=>{
    if(hasOverride)return 100;
    return nativeFollowupChanceValues(attackerValue,defenderValue);
  }
);

/** Original 0x405CE6 repeat-attack probability without the 0x405D69 override. */
export const nativeAttackRepeatChance=defineNativeFunction(
  {
    address:'0x00405CE6',
    name:'FUN_00405ce6',
    evidence:'docs/native-main/pseudocode/00405ce6.c'
  },
  (attackerValue:number,defenderValue:number):number=>
    nativeFollowupChanceValues(attackerValue,defenderValue)
);

/** Original 0x407818 attack target-shape selector. */
export const nativeAttackTargetShape=defineNativeFunction(
  {
    address:'0x00407818',
    name:'FUN_00407818',
    evidence:'docs/native-main/pseudocode/00407818.c'
  },
  (statusByte:number,hasPlusEquipment:boolean,plusValue:number):number=>{
    const value=statusByte&255;
    if(value>0x0f&&value<0x12)return 1;
    if(value===0x2b)return 4;
    return hasPlusEquipment?plusValue&255:0;
  }
);

export function nativeCriticalChance(attacker:CombatStats,defender:CombatStats,items:ItemCategory[]):number{
  if(nativeHasEquipmentCategory(attacker.equipmentSlots,items,0x29))return 100;
  return followupChance(attacker.luck,defender.luck);
}

function writeChanceDword(record:{bytes:Uint8Array},offset:number,value:number):void{
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

function chanceCharacterRecord(
  actor:CombatStats,slot:number,items:NativeItemAttribute[]
):NativeLeafRecord{
  const bytes=new Uint8Array(0x48);
  const equipmentStrength=nativeEquipmentAttributeTotal(
    actor.equipmentSlots.map((row,index)=>({
      slot:row.slot??index,itemId:row.itemId,
      byte1:row.byte1??0
    })),
    items,3
  );
  bytes[4]=slot&255;
  bytes[0x18]=Math.max(0,Math.min(255,(actor.agility&255)-equipmentStrength));
  bytes[0x1b]=3;
  bytes[0x2b]=actor.classId&255;
  for(let equipmentSlot=0;equipmentSlot<3;equipmentSlot++){
    const equipment=actor.equipmentSlots[equipmentSlot];
    const offset=0x2e+equipmentSlot*3;
    bytes[offset]=equipment?.itemId??0xff;
    bytes[offset+1]=equipment?.byte1??0xff;
    bytes[offset+2]=equipment?.byte2??0xff;
  }
  return {bytes};
}

function chanceBattleRecord(
  slot:number,characterIndex:number,statusFlags:number
):NativeLeafRecord{
  const record={bytes:new Uint8Array(0x24)};
  writeChanceDword(record,0,characterIndex&0xffff);
  record.bytes[4]=slot&255;
  record.bytes[0x1b]=3;
  record.bytes[0x1e]=statusFlags&255;
  return record;
}

export function nativeOrdinaryAttackChanceInput(
  attacker:CombatStats,defender:CombatStats,items:ItemCategory[]
):NativeAttackChanceInput{
  const itemAttributes:NativeItemAttribute[]=items.map(item=>({
    ...item,growthValue:0
  }));
  const attackerSlot=attacker.slot??0;
  const defenderSlot=defender.slot??(attackerSlot===0?1:0);
  const attackerUnitId=attacker.unitId??attackerSlot;
  const defenderUnitId=defender.unitId??defenderSlot;
  const battleRecordCount=Math.max(attackerSlot,defenderSlot)+1;
  const characterRecordCount=Math.max(attackerUnitId,defenderUnitId)+1;
  const actorCharacter=chanceCharacterRecord(
    attacker,attackerUnitId,itemAttributes
  );
  const targetCharacter=chanceCharacterRecord(
    defender,defenderUnitId,itemAttributes
  );
  const characterRecords:NativeLeafRecord[]=Array.from(
    {length:characterRecordCount},()=>({
      bytes:new Uint8Array(0x48)
    })
  );
  const battleRecords:NativeLeafRecord[]=Array.from(
    {length:battleRecordCount},(_,slot)=>chanceBattleRecord(slot,slot,0)
  );
  characterRecords[attackerUnitId]=actorCharacter;
  characterRecords[defenderUnitId]=targetCharacter;
  battleRecords[attackerSlot]=chanceBattleRecord(
    attackerSlot,attackerUnitId,attacker.statusFlags
  );
  battleRecords[defenderSlot]=chanceBattleRecord(
    defenderSlot,defenderUnitId,defender.statusFlags
  );
  return {
    direction:0,
    actorBattleRecord:battleRecords[attackerSlot],
    targetBattleRecord:battleRecords[defenderSlot],
    battleRecords,
    characterRecords,
    items:itemAttributes
  };
}

/**
 * Compatibility entry for the ordinary-combat view. The hit rule itself is
 * the native 0x43B50D function reached by 0x43B4B0 mode 1.
 */
export function nativeOrdinaryAccuracy(attacker:CombatStats,defender:CombatStats,items:ItemCategory[]):number{
  return nativeAttackChance(
    nativeOrdinaryAttackChanceInput(attacker,defender,items)
  );
}

export const nativeOrdinaryStrike=defineNativeFunction(
  {
    address:'0x0043BC4B',name:'FUN_0043bc4b',
    evidence:
      'docs/native-main/pseudocode/0043bc4b.c; ' +
      'tests/fixtures/native-ordinary-damage.json'
  },
  (
    attacker:CombatStats,defender:CombatStats,items:ItemCategory[],
    rng:NativeGameRng,counter=false,mode=1
  ):number=>{
    // Native param_2 zero bypasses 0x43B4B0 entirely. The same random stream
    // is then used only for the seven-value damage variation.
    if(mode!==0&&!nativeTargetChance({
      mode:1,
      attackChance:nativeOrdinaryAttackChanceInput(attacker,defender,items),
      rng
    }))return 0;
    const value=baseDamage(attacker,defender,items,counter);
    // 0x43BC4B only enters the seven-value variation block when param_2 is
    // nonzero. The preview caller 0x4404BD supplies zero, so that path must
    // not consume the global RNG at all.
    const varied=mode===0
      ?value
      :(()=>{
        const draw=rng.bounded(7);
        return draw<3?Math.max(1,value-draw):value-2+draw;
      })();
    return Math.min(varied,defender.hp);
  }
);

export function nativeRepeatsAttack(attacker:CombatStats,defender:CombatStats,rng:NativeGameRng,reactionDepth:number,round:number):boolean{
  return reactionDepth===0&&round===0&&rng.chance(nativeDoubleAttackChance(attacker,defender));
}

/** Original 0x405E03. */
export function nativeOrdinaryResult(attacker:CombatStats,defender:CombatStats,items:ItemCategory[],rng:NativeGameRng,counter=false,round=0):CombatResult{
  let damage=nativeOrdinaryStrike(attacker,defender,items,rng,counter);
  const critical=defender.hp>0&&rng.chance(nativeCriticalChance(attacker,defender,items));
  if(critical)damage=nativeHasEquipmentCategory(defender.equipmentSlots,items,57)?0:Math.floor(damage*3/2);
  if(round!==0&&nativeHasEquipmentCategory(defender.equipmentSlots,items,58))damage=0;
  const mpShield=defender.mp>0&&nativeHasEquipmentCategory(defender.equipmentSlots,items,60);
  return {hpDamage:mpShield?0:Math.min(damage,defender.hp),mpDamage:mpShield?Math.min(damage,defender.mp):0,critical};
}

/** Original 0x405889. */
export function nativeOrdinaryWriteback(attacker:CombatStats,defender:CombatStats,result:CombatResult,items:ItemCategory[],rng:NativeGameRng):CombatWriteback{
  let status=defender.statusFlags;
  if(result.hpDamage!==0||result.mpDamage!==0){
    for(const [category,mask,specialClass] of [[35,8,50],[36,16,49],[37,2,42],[38,4,-1]] as const){
      if(nativeHasEquipmentCategory(attacker.equipmentSlots,items,category))status|=mask;
      if(attacker.classId===specialClass&&rng.chance(60))status|=mask;
    }
  }
  return {hp:defender.hp-result.hpDamage,mp:defender.mp-result.mpDamage,statusFlags:status,actorFlags:defender.actorFlags&~32};
}

export interface ExchangeRules {items:ItemCategory[];classes:RangeClass[];shapes:TargetShape[];}

/** Verified primary-target orchestration. Unsupported multi-target paths remain rejected. */
export function nativeOrdinaryExchange(attacker:ExchangeActor,defender:ExchangeActor,rng:NativeGameRng,rules:ExchangeRules){
  const {items,classes,shapes}=rules;
  const actors=new Map([attacker,defender].map(actor=>[actor.id,{...actor}]));
  const strikes:ExchangeStrike[]=[];
  for(const actor of actors.values()){
    if([16,17,43].includes(actor.classId)||nativeHasEquipmentCategory(actor.equipmentSlots,items,43)||nativeHasEquipmentCategory(actor.equipmentSlots,items,62)){
      return {supported:false as const,strikes,reason:'Unsupported native multi-target or automatic-item flow'};
    }
  }
  const reachable=(a:ExchangeActor,d:ExchangeActor)=>nativeInAttackRange(a,d,nativeAttackRange(a,items,classes),shapes);
  if(attacker.hp<=0||defender.hp<=0||!reachable(attacker,defender))return {supported:false as const,strikes,reason:'Target is outside attack range'};
  let a=actors.get(attacker.id)!,d=actors.get(defender.id)!;
  for(let depth=0;depth<3;depth++){
    for(let round=0;round<2;round++){
      const result=nativeOrdinaryResult(a,d,items,rng,depth!==0,round);
      if(result.critical)rng.chance(25);
      const after=nativeOrdinaryWriteback(a,d,result,items,rng);
      Object.assign(d,after);
      strikes.push({attacker:a.id,defender:d.id,depth,round,...result,after});
      if(!nativeRepeatsAttack(a,d,rng,depth,round))break;
    }
    if(depth>=2||(depth!==0&&!nativeHasEquipmentCategory(d.equipmentSlots,items,40))||d.hp<=0||(d.statusFlags&8)||nativeHasEquipmentCategory(a.equipmentSlots,items,44)||!reachable(d,a))break;
    [a,d]=[d,a];
  }
  return {supported:true as const,strikes};
}

export interface NativeOrdinaryAttackControllerHost {
  iteration:number;
  initialize(attacker:number,defender:number):void|Promise<void>;
  applyResult():void|Promise<void>;
  presentStrike():void|Promise<void>;
  writeback():void|Promise<void>;
  continueExchange():boolean|Promise<boolean>;
  presentResults():void|Promise<void>;
  finish():void|Promise<void>;
}

/**
 * Original 0x4064F1 ordinary-attack controller. The loop order is exactly
 * 0x405E03 result generation, 0x405744 strike presentation, 0x405889
 * writeback and 0x406181 repeat decision. The byte at +0x608 remains strictly
 * less than two.
 */
export const nativeOrdinaryAttackController=defineNativeFunction(
  {
    address:'0x004064F1',
    name:'FUN_004064f1',
    evidence:'docs/native-main/pseudocode/004064f1.c'
  },
  async (
    attacker:number,
    defender:number,
    host:NativeOrdinaryAttackControllerHost
  ):Promise<void>=>{
    await host.initialize(attacker,defender);
    host.iteration=0;
    while((host.iteration&255)<2){
      await host.applyResult();
      await host.presentStrike();
      await host.writeback();
      if(!await host.continueExchange())break;
      host.iteration=(host.iteration+1)&255;
    }
    await host.presentResults();
    await host.finish();
  }
);

export interface NativeAttackContext {bytes:Uint8Array;}

function requireAttackBytes(context:NativeAttackContext,offset:number,length:number){
  if(offset<0||offset+length>context.bytes.length){
    throw new RangeError(`Native attack-context range +0x${offset.toString(16)} is truncated`);
  }
}

function writeAttackU8(context:NativeAttackContext,offset:number,value:number){
  requireAttackBytes(context,offset,1);
  context.bytes[offset]=value&0xff;
}

function writeAttackU32(context:NativeAttackContext,offset:number,value:number){
  requireAttackBytes(context,offset,4);
  for(let index=0;index<4;index++)context.bytes[offset+index]=value>>>(index*8);
}

function readAttackU32(context:NativeAttackContext,offset:number):number{
  requireAttackBytes(context,offset,4);
  return (
    context.bytes[offset]|
    (context.bytes[offset+1]<<8)|
    (context.bytes[offset+2]<<16)|
    (context.bytes[offset+3]<<24)
  )>>>0;
}

export interface NativeAttackInitializeHost {
  unitIdForSlot(slot:number):number;
  classByteForUnit(unitId:number):number;
  defenderPosition(slot:number):{x:number;y:number};
  fillTargetList(attackerSlot:number,defenderSlot:number,classByte:number,output:Uint8Array):void;
  /** 0x43FF54(attacker): actor +0x05 == 0, used for reward enablement. */
  attackRewardEnabled(attackerSlot:number):boolean;
  /** 0x406710(attacker): friendly affiliation used by current-unit selection. */
  isFriendly(attackerSlot:number):boolean;
  selectCurrentUnit(unitId:number):void;
}

/** Original 0x4061FC attack-context initializer. */
export const nativeInitializeAttackContext=defineNativeFunction(
  {
    address:'0x004061FC',
    name:'FUN_004061fc',
    evidence:'docs/native-main/pseudocode/004061fc.c'
  },
  (
    context:NativeAttackContext,
    attackerSlot:number,
    defenderSlot:number,
    host:NativeAttackInitializeHost
  ):void=>{
    requireAttackBytes(context,0,0x614);
    writeAttackU8(context,0,attackerSlot);
    writeAttackU8(context,1,defenderSlot);
    const attackerAddress=(0x004b2c50+attackerSlot*0x24)>>>0;
    writeAttackU32(context,0x0c,attackerAddress);
    const unitId=host.unitIdForSlot(attackerSlot)&0xffff;
    writeAttackU32(context,4,unitId);
    writeAttackU32(context,8,(0x004a1b68+unitId*0x48)>>>0);
    const position=host.defenderPosition(defenderSlot);
    writeAttackU8(context,0x425,position.x);
    writeAttackU8(context,0x426,position.y);
    const classByte=host.classByteForUnit(unitId)&0xff;
    writeAttackU8(context,0x424,classByte);
    context.bytes.fill(0xff,0x10,0x10+0x74);
    context.bytes.fill(0,0x84,0x84+0x74);
    context.bytes.fill(0,0x254,0x254+0x74);
    writeAttackU8(context,0x10,defenderSlot);
    const targets=new Uint8Array(0x74).fill(0xff);
    if(targets.length>1)targets[0]=defenderSlot;
    host.fillTargetList(attackerSlot,defenderSlot,classByte,targets);
    context.bytes.set(targets.subarray(1),0x11);
    writeAttackU32(context,0x428,0);
    writeAttackU32(context,0x42c,0);
    context.bytes.fill(0,0x430,0x430+0x74);
    writeAttackU32(context,0x600,host.attackRewardEnabled(attackerSlot)?1:0);
    writeAttackU32(context,0x604,0);
    writeAttackU32(context,0x60c,0);
    writeAttackU32(context,0x610,0);
    if(host.isFriendly(attackerSlot))host.selectCurrentUnit(unitId);
  }
);

export interface NativeAttackPresentationHost {
  call(address:string,...args:number[]):number;
}

/** Original 0x405744 facing, damage presentation and optional dialogue path. */
export const nativePresentOrdinaryStrike=defineNativeFunction(
  {
    address:'0x00405744',
    name:'FUN_00405744',
    evidence:'docs/native-main/pseudocode/00405744.c'
  },
  (
    context:NativeAttackContext,
    host:NativeAttackPresentationHost&{chance(percent:number):boolean}
  ):void=>{
    requireAttackBytes(context,0,0x605);
    writeAttackU8(context,1,context.bytes[0x10]);
    host.call('403b8f',context.bytes[0]);
    const targetSlot=context.bytes[1];
    const previousMode=host.call('43e320',targetSlot)&0xff;
    host.call('435829',targetSlot,context.bytes[0]);
    host.call('403d85',context.bytes[0],0);
    host.call('406670',targetSlot,previousMode);
    host.call('435829',targetSlot,0xff);
    host.call('455123',0x004b4250,context.bytes[0x425],context.bytes[0x426],targetSlot);
    const resultFlag=context.bytes[0x604]|(context.bytes[0x605]<<8)
      |(context.bytes[0x606]<<16)|(context.bytes[0x607]<<24);
    if(resultFlag!==0&&host.chance(0x19)){
      const attackerUnit=context.bytes[4]|(context.bytes[5]<<8)
        |(context.bytes[6]<<16)|(context.bytes[7]<<24);
      host.call('40c02f',0,attackerUnit);
      host.call('43fcc9',context.bytes[0]);
      host.call('45965d',0,attackerUnit);
    }
    host.call('4044e9');
  }
);

export interface NativeAttackTailHost {
  runtimeCounter:number;
  actorPosition(slot:number):{x:number;y:number};
  attackRange(slot:number):number;
  storeTargetSlot(slot:number):void;
  call(address:string,...args:number[]):number;
  nativeRunAttack4064f1(
    context:NativeAttackContext,defenderSlot:number,attackerSlot:number
  ):void|Promise<void>;
}

/** Original 0x40639A attack-tail recursion/termination gate. */
export const nativeRunAttackTail=defineNativeFunction(
  {
    address:'0x0040639A',
    name:'FUN_0040639a',
    evidence:'docs/native-main/pseudocode/0040639a.c'
  },
  async (context:NativeAttackContext,host:NativeAttackTailHost):Promise<void>=>{
    requireAttackBytes(context,0,0x614);
    const defenderSlot=context.bytes[0x10];
    writeAttackU8(context,1,defenderSlot);
    if((host.runtimeCounter|0)>=2){
      host.runtimeCounter=0;
      return;
    }
    const unitId=host.call('45f670',defenderSlot)&0xffff;
    if((host.runtimeCounter|0)!==0&&host.call('407a09',unitId,0,0x28)===0){
      host.runtimeCounter=0;
      return;
    }
    let eligible=true;
    const position=host.actorPosition(defenderSlot);
    writeAttackU8(context,0x425,position.x);
    writeAttackU8(context,0x426,position.y);
    host.storeTargetSlot(context.bytes[0]);
    const range=host.attackRange(defenderSlot)&0xff;
    if(host.call('472c90',defenderSlot)===0)eligible=false;
    else if(host.call('4066e0',defenderSlot,8)!==0)eligible=false;
    // 0x40639A reads the character record at attack-context +0x08 for this
    // category check. 0x4061FC derives it from the attacking unit id at
    // +0x04; it is not the defending actor queried through 0x45F670 above.
    else if(host.call('407a09',readAttackU32(context,4),0,0x2c)!==0)eligible=false;
    else{
      const packed=position.x&0xff|((position.y&0xff)<<8);
      if((host.call('436586',defenderSlot,packed,range,0,0)&0xff)!==(context.bytes[0]&0xff)){
        eligible=false;
      }
    }
    if(!eligible){
      host.runtimeCounter=0;
      return;
    }
    host.runtimeCounter=((host.runtimeCounter|0)+1)&0xff;
    host.call('435829',defenderSlot,context.bytes[0]);
    await host.nativeRunAttack4064f1(
      context,defenderSlot,context.bytes[0]
    );
  }
);

export interface NativeAttackResultHost {
  runtimeCounter:number;
  chance(percent:number):boolean;
  call(address:string,...args:number[]):number;
}

export interface NativeAttackGenerationHost extends NativeAttackResultHost {
  followupChance():number;
  unitExperienceAward(index:number):number;
  weaponExperienceAward(index:number):number;
  armorExperienceAward(index:number):number;
}

/** Original 0x405E03 per-target damage and experience generation. */
export const nativeGenerateAttackResults=defineNativeFunction(
  {
    address:'0x00405E03',
    name:'FUN_00405e03',
    evidence:'docs/native-main/pseudocode/00405e03.c'
  },
  (context:NativeAttackContext,host:NativeAttackGenerationHost):void=>{
    requireAttackBytes(context,0,0x60d);
    context.bytes.fill(0,0x84,0x84+0x74);
    context.bytes.fill(0,0x254,0x254+0x74);
    for(let index=0;index<0x74;index++){
      const slot=context.bytes[0x10+index];
      if(slot===0xff)return;
      writeAttackU8(context,1,slot);
      const unitId=host.call('45f670',slot)&0xffff;
      let damage=host.call(
        '43bc4b',slot,unitId,1,(host.runtimeCounter|0)!==0?1:0
      )>>>0;
      if(index===0&&host.call('472c90',slot)!==0){
        if(host.chance(host.followupChance()&0xff)){
          if(host.call('407a09',unitId,0,0x39)===0)damage=Math.floor(damage*3/2)>>>0;
          else damage=0;
          writeAttackU32(context,0x84,damage);
          writeAttackU32(context,0x604,1);
        }
      }
      let markerState=0;
      if(context.bytes[0x608]!==0){
        markerState=context.bytes[0x608];
        if(host.call('407a09',unitId,markerState,0x3a)!==0)damage=0;
      }
      if(host.call('407a09',unitId,markerState,0x3c)===0){
        const currentHp=host.call('472c90',slot)>>>0;
        if(currentHp<damage)damage=currentHp;
        writeAttackU32(context,0x84+index*4,damage);
      }else{
        const currentMp=host.call('472840',slot)>>>0;
        if(currentMp===0){
          const currentHp=host.call('472c90',slot)>>>0;
          if(currentHp<damage)damage=currentHp;
          writeAttackU32(context,0x84+index*4,damage);
        }else{
          const mpDamage=Math.min(currentMp,damage);
          writeAttackU32(context,0x254+index*4,mpDamage);
          writeAttackU32(context,0x84+index*4,0);
        }
      }
      const unitAward=host.unitExperienceAward(index)>>>0;
      writeAttackU32(context,0x428,Math.max(readAttackU32(context,0x428),unitAward));
      const weaponAward=host.weaponExperienceAward(index)>>>0;
      writeAttackU32(context,0x42c,Math.max(readAttackU32(context,0x42c),weaponAward));
      writeAttackU32(context,0x430+index*4,host.armorExperienceAward(index)>>>0);
    }
  }
);

/** Original 0x405889 damage, status and experience writeback. */
export const nativeWritebackAttackResults=defineNativeFunction(
  {
    address:'0x00405889',
    name:'FUN_00405889',
    evidence:'docs/native-main/pseudocode/00405889.c'
  },
  (context:NativeAttackContext,host:NativeAttackResultHost):void=>{
    requireAttackBytes(context,0,0x614);
    const friendlyMode=context.bytes[0x424];
    const attackerUnitId=readAttackU32(context,4);
    for(let index=0;index<0x74;index++){
      const slot=context.bytes[0x10+index];
      if(slot===0xff)return;
      writeAttackU8(context,1,slot);
      const hpDamage=readAttackU32(context,0x84+index*4);
      const mpDamage=readAttackU32(context,0x254+index*4);
      if(hpDamage!==0||mpDamage!==0){
        if(host.call('407a09',attackerUnitId,0,0x23)!==0)host.call('4066c0',slot,8);
        if((host.call('406610',attackerUnitId)&0xff)===0x32&&host.chance(0x3c)){
          host.call('4066c0',slot,8);
        }
        if(host.call('407a09',attackerUnitId,0,0x24)!==0)host.call('4066c0',slot,0x10);
        if((host.call('406610',attackerUnitId)&0xff)===0x31&&host.chance(0x3c)){
          host.call('4066c0',slot,0x10);
        }
        if(host.call('407a09',attackerUnitId,0,0x25)!==0)host.call('4066c0',slot,2);
        if((host.call('406610',attackerUnitId)&0xff)===0x2a&&host.chance(0x3c)){
          host.call('4066c0',slot,2);
        }
        if(host.call('407a09',attackerUnitId,0,0x26)!==0)host.call('4066c0',slot,4);
      }
      const extraAward=readAttackU32(context,0x430+index*4);
      host.call(
        '450984',slot,context.bytes[0],hpDamage,mpDamage,0,0,extraAward,
        (friendlyMode?1:0)
      );
      const currentHp=host.call('472c90',slot)>>>0;
      host.call('43f6cd',slot,context.bytes[0],(currentHp-hpDamage)>>>0);
      const currentMp=host.call('472840',slot)>>>0;
      host.call('43f70e',slot,context.bytes[0],(currentMp-mpDamage)>>>0);
      host.call('4082d6',slot,1,extraAward);
      const targetUnitId=host.call('45f670',slot)>>>0;
      if(hpDamage>0&&host.call('472c90',slot)!==0
        &&host.call('407a09',targetUnitId,0,0x3e)!==0){
        if(host.call('43ff54',slot)===0){
          host.call('41dc43',0x00497750,0x57,slot,0,1);
        }else if(host.call('40db3e',0x4b0770,0x57)!==0){
          host.call('41dc43',0x00497750,0x57,slot,0,0);
        }
      }
      host.call('406690',slot,0x20);
    }
  }
);

/** Original 0x405C6C final attack presentation. */
export const nativePresentAttackResults=defineNativeFunction(
  {
    address:'0x00405C6C',
    name:'FUN_00405c6c',
    evidence:'docs/native-main/pseudocode/00405c6c.c'
  },
  (context:NativeAttackContext,host:NativeAttackPresentationHost):void=>{
    requireAttackBytes(context,0,0x430);
    const attacker=context.bytes[0],defender=context.bytes[1];
    const hp=context.bytes[0x428]|(context.bytes[0x429]<<8)
      |(context.bytes[0x42a]<<16)|(context.bytes[0x42b]<<24);
    const mp=context.bytes[0x42c]|(context.bytes[0x42d]<<8)
      |(context.bytes[0x42e]<<16)|(context.bytes[0x42f]<<24);
    host.call('450984',attacker,defender,0,0,hp>>>0,mp>>>0,0,1);
    const unitByte=host.call('406650',context.bytes[8]
      |(context.bytes[9]<<8)|(context.bytes[10]<<16)|(context.bytes[11]<<24))&0xff;
    host.call('408950',context.bytes[8]
      |(context.bytes[9]<<8)|(context.bytes[10]<<16)|(context.bytes[11]<<24),unitByte+hp,1);
    host.call('4082d6',context.bytes[8]
      |(context.bytes[9]<<8)|(context.bytes[10]<<16)|(context.bytes[11]<<24),0,mp);
  }
);

export interface NativeAttackRepeatHost {
  runtimeMode:number;
  repeatPercent():number;
  chance(percent:number):boolean;
}

/** Original 0x406181 repeat/continue decision. */
export const nativeDecideAttackRepeat=defineNativeFunction(
  {
    address:'0x00406181',
    name:'FUN_00406181',
    evidence:'docs/native-main/pseudocode/00406181.c'
  },
  (context:NativeAttackContext,host:NativeAttackRepeatHost):boolean=>{
    requireAttackBytes(context,0,0x609);
    writeAttackU8(context,1,context.bytes[0x10]);
    let result=true;
    if((host.runtimeMode|0)===0){
      if(context.bytes[0x608]===0){
        result=host.chance(host.repeatPercent()&0xff);
      }else result=false;
    }else result=false;
    writeAttackU32(context,0x604,0);
    return result;
  }
);

