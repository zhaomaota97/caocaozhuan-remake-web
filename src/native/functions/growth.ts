import {defineNativeFunction} from '../registry';

export interface NativeGrowthInput {unitId:number;level:number;experience:number;stats:number[];rankBases:number[];classGrowth:number[];}
export interface NativeGrowthOutput {level:number;experience:number;stats:number[];levelsGained:number;eligible:boolean;}

function rankBonus(base:number):number{return base<25?1:base<35?2:base<45?3:4;}

/** Original 0x408950 / 0x4073B8 / 0x406E17. */
export const nativeUnitGrowth=defineNativeFunction(
  {address:'0x00408950',name:'FUN_00408950',evidence:'native-unit-level-growth.json'},
  (input:NativeGrowthInput,totalExperience:number):NativeGrowthOutput=>{
    const stats=input.stats.slice();
    if(input.unitId>=26||input.level>=50)return {level:input.level,experience:input.experience,stats,levelsGained:0,eligible:false};
    const target=Math.max(0,totalExperience|0),levels=Math.min(Math.floor(target/100),50-input.level);
    const increments=input.classGrowth.map((growth,index)=>index<5?Math.floor((growth+rankBonus(input.rankBases[index]??0))/2):growth);
    const limits=[255,255,255,255,255,500,250];
    for(let index=0;index<Math.min(7,stats.length);index++)stats[index]=Math.min(limits[index],stats[index]+levels*increments[index]);
    return {level:input.level+levels,experience:input.level+levels>=50?255:target%100,stats,levelsGained:levels,eligible:true};
  }
);

export interface EquipmentExperienceInput {slot:number;itemId:number;categoryByte:number;level:number;experience:number;gain:number;}
export interface EquipmentExperienceOutput {level:number;experience:number;levelsGained:number;updated:boolean;}

/** Original 0x4082D6. */
export const nativeEquipmentExperience=defineNativeFunction(
  {address:'0x004082D6',name:'FUN_004082D6',evidence:'native-equipment-experience.json'},
  (input:EquipmentExperienceInput):EquipmentExperienceOutput=>{
    if(input.slot>1||input.itemId===255)return {level:input.level,experience:input.experience,levelsGained:0,updated:false};
    const cap=input.categoryByte<18&&(input.categoryByte&1)!==0?9:3;
    let level=input.level,total=Math.max(0,input.experience+input.gain),levels=0;
    while(total>=100&&level<cap){level++;total-=100;levels++;}
    return {level,experience:level>=cap?255:total,levelsGained:levels,updated:true};
  }
);

export interface NativeEquipmentSlot {slot:number;itemId:number;categoryByte:number;level:number;experience:number;[key:string]:unknown;}
export function updateNativeEquipmentSlots(slots:NativeEquipmentSlot[],slot:number,gain:number):NativeEquipmentSlot[]{
  return slots.map(entry=>{
    if(entry.slot!==slot)return {...entry};
    const result=nativeEquipmentExperience({...entry,gain});
    return {...entry,level:result.level,experience:result.experience};
  });
}

