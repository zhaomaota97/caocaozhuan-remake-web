import {defineNativeFunction} from '../registry';
import {nativeHasEquipmentCategory,type EquipmentSlot,type ItemCategory} from './equipment';
import {NativeGameRng} from './rng';
import {nativeAttackRange,nativeInAttackRange,type RangeActor,type RangeClass,type TargetShape} from './attackRange';

export interface CombatStats {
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

export function nativeCriticalChance(attacker:CombatStats,defender:CombatStats,items:ItemCategory[]):number{
  if(nativeHasEquipmentCategory(attacker.equipmentSlots,items,0x29))return 100;
  return followupChance(attacker.luck,defender.luck);
}

/** Original 0x43B50D attack-side mode 0. */
export function nativeOrdinaryAccuracy(attacker:CombatStats,defender:CombatStats,items:ItemCategory[]):number{
  const type=attacker.classId<39?Math.floor(attacker.classId/3):attacker.classId-26;
  if([2,4,5].includes(type)&&nativeHasEquipmentCategory(defender.equipmentSlots,items,56))return 0;
  if(defender.statusFlags&8)return 100;
  const a=attacker.agility,d=defender.agility;
  let chance:number;
  if(a>=d*2)chance=100;
  else if(a>=d)chance=90+Math.floor((a-d)*10/d);
  else if(a>=Math.floor(d/2))chance=60+Math.floor(Math.max(0,a-Math.floor(d/2))*30/Math.floor(d/2));
  else chance=30+Math.floor(Math.max(0,a-Math.floor(d/3))*30/Math.floor(d/3));
  chance=Math.min(100,chance+modifier(attacker,items,39));
  chance=Math.max(0,chance-modifier(defender,items,53));
  return Math.max(0,chance-modifier(defender,items,55));
}

export const nativeOrdinaryStrike=defineNativeFunction(
  {address:'0x0043BC4B',name:'FUN_0043BC4B mode 1',status:'partial',evidence:'tests/fixtures/native-ordinary-damage.json'},
  (attacker:CombatStats,defender:CombatStats,items:ItemCategory[],rng:NativeGameRng,counter=false):number=>{
    if(!rng.chance(nativeOrdinaryAccuracy(attacker,defender,items)))return 0;
    const value=baseDamage(attacker,defender,items,counter),draw=rng.bounded(7);
    const varied=draw<3?Math.max(1,value-draw):value-2+draw;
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
  initialize(attacker:number,defender:number):void;
  applyResult():void;
  applyGrowth():void;
  writeback():void;
  continueExchange():boolean;
  present():void;
  finish():void;
}

/**
 * Original 0x4064F1 ordinary-attack controller. The native loop bound is the
 * byte at +0x608 and remains strictly less than two.
 */
export const nativeOrdinaryAttackController=defineNativeFunction(
  {
    address:'0x004064F1',
    name:'FUN_004064f1',
    evidence:'docs/native-main/pseudocode/004064f1.c'
  },
  (
    attacker:number,
    defender:number,
    host:NativeOrdinaryAttackControllerHost
  ):void=>{
    host.initialize(attacker,defender);
    host.iteration=0;
    while((host.iteration&255)<2){
      host.applyResult();
      host.applyGrowth();
      host.writeback();
      if(!host.continueExchange())break;
      host.iteration=(host.iteration+1)&255;
    }
    host.present();
    host.finish();
  }
);

