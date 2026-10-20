import {defineNativeFunction} from '../registry';
import {nativeUnitGrowth,updateNativeEquipmentSlots,type NativeEquipmentSlot,type NativeGrowthInput} from './growth';

export interface ExperienceAwardInput {enabled:boolean;attackerLevel:number;defenderLevel:number;hpDamage:number;defenderHp:number;multiplier:number;leaderMatch?:boolean;}

/** Original 0x40379B unit award branch. */
export const nativeUnitExperienceAward=defineNativeFunction(
  {address:'0x0040379B',name:'FUN_0040379B',status:'partial',evidence:'native-experience-award-validation.json'},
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

export interface ExperienceTotals {unit:number;weapon:number;armorByTarget:Record<string,number>;}
export function aggregateNativeExperience(totals:ExperienceTotals,targetId:string,unit:number,weapon:number,armor:number):ExperienceTotals{
  return {unit:Math.max(totals.unit,unit),weapon:Math.max(totals.weapon,weapon),armorByTarget:{...totals.armorByTarget,[targetId]:armor}};
}

/** Original 0x405C6C writeback after the attack callback. */
export const nativeAttackerRewards=defineNativeFunction(
  {address:'0x00405C6C',name:'FUN_00405C6C',evidence:'native-attack-reward-controller.json'},
  (unit:NativeGrowthInput,equipment:NativeEquipmentSlot[],awards:{unit:number;weapon:number})=>({
    growth:nativeUnitGrowth(unit,unit.experience+awards.unit),
    equipment:updateNativeEquipmentSlots(equipment,0,awards.weapon)
  })
);

