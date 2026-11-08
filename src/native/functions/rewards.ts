import {defineNativeFunction} from '../registry';
import {nativeUnitGrowth,updateNativeEquipmentSlots,type NativeEquipmentSlot,type NativeGrowthInput} from './growth';
import type {NativeRecord} from './recordFields';
import {nativeReadFirstDwordActor} from './miscNativeFunctions';

export interface ExperienceAwardInput {enabled:boolean;attackerLevel:number;defenderLevel:number;hpDamage:number;defenderHp:number;multiplier:number;leaderMatch?:boolean;}

/** Original 0x40379B unit award branch. */
export const nativeUnitExperienceAward=defineNativeFunction(
  {address:'0x0040379B',name:'FUN_0040379B',evidence:'native-attack-experience-awards.json'},
  (input:ExperienceAwardInput):number=>{
    if(!input.enabled)return 0;
    const delta=input.defenderLevel-input.attackerLevel,lethal=input.hpDamage>=input.defenderHp;
    let base:number;
    if(lethal)base=delta>0?Math.min(200,32+8*delta):Math.max(10,32+4*delta);
    else base=delta>0?Math.min(100,8+2*delta):Math.max(1,8+delta);
    if(lethal&&input.leaderMatch)base*=2;
    return Math.floor(base*input.multiplier/10);
  }
);

export function nativeWeaponExperienceAward(enabled:boolean,attackerLevel:number,defenderLevel:number,hpDamage:number,mpDamage:number,multiplier:number,weaponType:number):number{
  if(!enabled||weaponType!==0)return 0;
  const base=hpDamage===0&&mpDamage===0?1:attackerLevel>defenderLevel?2:3;
  return Math.floor(base*multiplier/10);
}

/** Original 0x403A85. */
export function nativeArmorExperienceAward(attackerLevel:number,defenderLevel:number,hpDamage:number,mpDamage:number,multiplier:number,defenderByte5:number):number{
  if(defenderByte5!==0)return 0;
  const base=hpDamage===0&&mpDamage===0?1:attackerLevel<defenderLevel?3:4;
  return Math.floor(base*multiplier/10);
}

export interface NativeEquipmentExperienceHost {
  context:NativeRecord;
  actorTable:readonly NativeRecord[];
  equipmentRecord:NativeRecord;
  characterRecord(unitId:number):NativeRecord;
  call(address:string,...args:unknown[]):number;
}

function rewardDword(record:NativeRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError(`Native reward dword +0x${offset.toString(16)} is missing`);
  }
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

function rewardByte(record:NativeRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native reward byte +0x${offset.toString(16)} is missing`);
  return value;
}

/**
 * Original 0x40397D weapon experience award. The context +0x600 gate runs
 * before the weapon-type check; damage at indexed +0x84/+0x254 selects the
 * x1/x2/x3 multiplier before the 0x4072BD base is divided by ten.
 */
export const nativeWeaponExperienceAwardControl=defineNativeFunction(
  {
    address:'0x0040397D',
    name:'FUN_0040397d',
    evidence:
      'docs/native-main/pseudocode/0040397d.c; ' +
      'native-attack-experience-awards.json'
  },
  (indexValue:number,host:NativeEquipmentExperienceHost):number=>{
    const equipmentLevel=rewardByte(host.equipmentRecord,0x2c);
    const actorSlot=rewardByte(host.context,1);
    const actor=host.actorTable[actorSlot];
    if(!actor)throw new RangeError(`Native reward actor slot ${actorSlot} is missing`);
    const character=host.characterRecord(nativeReadFirstDwordActor(actor));
    const characterLevel=rewardByte(character,0x2c);
    if(rewardDword(host.context,0x600)===0)return 0;

    const weaponKind=host.call('4065f0',host.equipmentRecord,0)&0xff;
    if((host.call('40681a',weaponKind)&0xff)!==0)return 0;
    const index=indexValue&0xff;
    const hp=rewardDword(host.context,0x84+index*4);
    const mp=rewardDword(host.context,0x254+index*4);
    const multiplier=hp===0&&mp===0?1:characterLevel<equipmentLevel?2:3;
    const base=host.call('4072bd',host.equipmentRecord,host.context)&0xff;
    return Math.trunc(base*multiplier/10);
  }
);

/**
 * Original 0x403A85 armor experience award. The 0x43FF54 class gate precedes
 * the target damage split; x3/x4 is selected from equipment byte +0x2C versus
 * the defender character byte +0x2C before the same divide-by-ten tail.
 */
export const nativeArmorExperienceAwardControl=defineNativeFunction(
  {
    address:'0x00403A85',
    name:'FUN_00403a85',
    evidence:
      'docs/native-main/pseudocode/00403a85.c; ' +
      'native-attack-experience-awards.json'
  },
  (indexValue:number,host:NativeEquipmentExperienceHost):number=>{
    const equipmentLevel=rewardByte(host.equipmentRecord,0x2c);
    const actorSlot=rewardByte(host.context,1);
    const actor=host.actorTable[actorSlot];
    if(!actor)throw new RangeError(`Native reward actor slot ${actorSlot} is missing`);
    const character=host.characterRecord(nativeReadFirstDwordActor(actor));
    const characterLevel=rewardByte(character,0x2c);
    if(host.call('43ff54',actor)===0)return 0;
    const index=indexValue&0xff;
    const hp=rewardDword(host.context,0x84+index*4);
    const mp=rewardDword(host.context,0x254+index*4);
    const multiplier=hp===0&&mp===0?1:equipmentLevel<characterLevel?3:4;
    const base=host.call('4072bd',character,0)&0xff;
    return Math.trunc(base*multiplier/10);
  }
);

export interface ExperienceTotals {unit:number;weapon:number;armorByTarget:Record<string,number>;}
export function aggregateNativeExperience(totals:ExperienceTotals,targetId:string,unit:number,weapon:number,armor:number):ExperienceTotals{
  return {unit:Math.max(totals.unit,unit),weapon:Math.max(totals.weapon,weapon),armorByTarget:{...totals.armorByTarget,[targetId]:armor}};
}

/** Host-level growth projection used by the full 0x405C6C controller. */
export function nativeAttackerRewards(
  unit:NativeGrowthInput,
  equipment:NativeEquipmentSlot[],
  awards:{unit:number;weapon:number}
){
  return {
    growth:nativeUnitGrowth(unit,unit.experience+awards.unit),
    equipment:updateNativeEquipmentSlots(equipment,0,awards.weapon)
  };
}

