import {defineNativeFunction} from '../registry';
import {
  nativeEquipmentAttributeTotal,
  type NativeAttributeSlot,
  type NativeItemAttribute
} from './attributes';

export interface NativeGrowthInput {unitId:number;level:number;experience:number;stats:number[];rankBases:number[];classGrowth:number[];}
export interface NativeGrowthOutput {level:number;experience:number;stats:number[];levelsGained:number;eligible:boolean;}

export interface NativeGrowthRecord {
  level:number;
  experience:number;
  stats:number[];
  rankBases:number[];
  classGrowth:number[];
}

interface NativeCharacterByteRecord {bytes:Uint8Array;}

export interface NativeResourceGrowthContext {
  items:readonly NativeItemAttribute[];
}

function requireCharacterByte(
  record:NativeCharacterByteRecord,offset:number
):number{
  const value=record.bytes[offset];
  if(value===undefined){
    throw new RangeError(`Native character byte +0x${offset.toString(16)} is missing`);
  }
  return value;
}

function writeCharacterByte(
  record:NativeCharacterByteRecord,offset:number,value:number
):void{
  if(offset>=record.bytes.length){
    throw new RangeError(`Native character byte +0x${offset.toString(16)} is missing`);
  }
  record.bytes[offset]=value&0xff;
}

function readCharacterDword(record:NativeCharacterByteRecord,offset:number):number{
  return (requireCharacterByte(record,offset)
    |(requireCharacterByte(record,offset+1)<<8)
    |(requireCharacterByte(record,offset+2)<<16)
    |(requireCharacterByte(record,offset+3)<<24))>>>0;
}

function writeCharacterDword(
  record:NativeCharacterByteRecord,offset:number,value:number
):void{
  for(let index=0;index<4;index++){
    writeCharacterByte(record,offset+index,value>>>(index*8));
  }
}

function characterEquipmentSlots(
  character:NativeCharacterByteRecord
):NativeAttributeSlot[]{
  return Array.from({length:3},(_,slot)=>({
    slot,
    itemId:requireCharacterByte(character,0x2e+slot*3),
    byte1:requireCharacterByte(character,0x2f+slot*3)
  }));
}

/**
 * Numerical sequence executed by promotion controller 0x41D4DB.
 * The complete controller additionally selects/refills a target, invokes
 * presentation resources and replaces the class through 0x40DFF0.
 */
export function nativePromotionNumericalState(
  state:{classId:number;maxHpBase:number;maxMpBase:number},
  oldClass:{hpGrowth:number;mpGrowth:number}
):{classId:number;maxHpBase:number;maxMpBase:number}{
  return {
    classId:(state.classId+1)&255,
    maxHpBase:Math.min(500,state.maxHpBase+((oldClass.hpGrowth*2)&255)),
    maxMpBase:Math.min(250,state.maxMpBase+((oldClass.mpGrowth*2)&255))
  };
}

/** Original 0x4072FC growth-rank selector for one attribute. */
export const nativeGrowthRank=defineNativeFunction(
  {address:'0x004072FC',name:'FUN_004072fc',evidence:'docs/native-main/pseudocode/004072fc.c'},
  (base:number):number=>base<25?1:base<35?2:base<45?3:4
);

/**
 * Original 0x406E17 single-stat increment with native field caps.
 *
 * The native function mutates the captured character record. The model form
 * remains available for callers that already decode that record into fields.
 */
export const nativeIncrementGrowthStat=defineNativeFunction(
  {address:'0x00406E17',name:'FUN_00406e17',evidence:'docs/native-main/pseudocode/00406e17.c'},
  (
    record:NativeGrowthRecord|NativeCharacterByteRecord,
    attribute:number,amount:number
  ):number=>{
    if(attribute<0||attribute>6)return 0;
    const limit=attribute<5?255:attribute===5?500:250;
    if('bytes' in record){
      const offset=attribute<5?0x15+attribute:attribute===5?0x1c:0x20;
      const current=attribute===5
        ?(requireCharacterByte(record,offset)
          |(requireCharacterByte(record,offset+1)<<8)
          |(requireCharacterByte(record,offset+2)<<16)
          |(requireCharacterByte(record,offset+3)<<24))>>>0
        :requireCharacterByte(record,offset);
      const value=Math.min(limit,(current>>>0)+(amount|0))>>>0;
      if(attribute===5){
        for(let index=0;index<4;index++){
          writeCharacterByte(record,offset+index,value>>>(index*8));
        }
      }else{
        writeCharacterByte(record,offset,value);
      }
      return value;
    }
    record.stats[attribute]=Math.min(limit,record.stats[attribute]+amount);
    return record.stats[attribute];
  }
);

/**
 * Original 0x4089CB class-growth statistic accumulator.
 *
 * Class rows keep their seven growth bytes at +2. Low classes consume
 * preceding rows in fifteen-level blocks; classes at or above 0x27 use one
 * row. Attributes 0..4 add the captured rank base before unsigned halving.
 */
export const nativeClassGrowthStat=defineNativeFunction(
  {
    address:'0x004089CB',
    name:'FUN_004089cb',
    evidence:'docs/native-main/pseudocode/004089cb.c'
  },
  (
    character:NativeCharacterByteRecord,attributeValue:number,
    classGrowthTable:Uint8Array
  ):number=>{
    const attribute=attributeValue>>>0;
    if(attribute>6)throw new RangeError('Native growth attribute is outside 0..6');
    const level=requireCharacterByte(character,0x2c);
    const classId=requireCharacterByte(character,0x2b);
    if(classGrowthTable.length<classId*0x1b+0x1b){
      throw new RangeError('Native class-growth table is truncated');
    }
    const growth=(rowClass:number):number=>{
      const value=classGrowthTable[rowClass*0x1b+2+attribute];
      if(value===undefined)throw new RangeError('Native class-growth byte is missing');
      if(attribute<5){
        const rank=requireCharacterByte(character,0x21+attribute);
        return (value+nativeGrowthRank(rank))>>>1;
      }
      return value;
    };
    let remaining=Math.max(0,level-1);
    let total=0;
    if(classId<0x27){
      const series=classId%3;
      if(series===2&&level>0x1d){
        total+=growth(classId-1)*0xf;
        remaining=remaining>0xf?remaining-0xf:0;
      }
      if(series!==0&&remaining+1>0xe){
        total+=growth(classId-1)*0xf;
        remaining=remaining>0xf?remaining-0xf:0;
      }
      total+=remaining*growth(classId);
    }else{
      total=remaining*growth(classId);
    }
    return total|0;
  }
);

/**
 * Original 0x4073B8 level increment.
 *
 * The display-enabled presentation branch is intentionally not part of this
 * state translation; the caller passes its native display flag separately.
 */
export const nativeIncrementUnitLevels=defineNativeFunction(
  {address:'0x004073B8',name:'FUN_004073b8',evidence:'docs/native-main/pseudocode/004073b8.c'},
  (record:NativeGrowthRecord,requestedLevels:number):NativeGrowthRecord=>{
    let levels=requestedLevels&255;
    if(((50-levels)>>>0)<record.level)levels=(50-record.level)&255;
    for(let attribute=0;attribute<7;attribute++){
      let growth=record.classGrowth[attribute]??0;
      if(attribute<5){
        growth=(growth+nativeGrowthRank(record.rankBases[attribute]??0))>>1;
      }
      if(growth===0)continue;
      for(let count=0;count<levels;count++){
        nativeIncrementGrowthStat(record,attribute,growth);
      }
    }
    record.level=(record.level+levels)&255;
    if(record.level>0x31)record.experience=0xff;
    return record;
  }
);

/**
 * Original 0x40721B maximum-HP calculation with equipment and cap 500.
 *
 * `0x40721B` returns the result of `FUN_0047FA89`; despite Ghidra presenting
 * the caller as void, the calculation does not write character `+0x1C`.
 */
export const nativeCharacterMaxHp=defineNativeFunction(
  {address:'0x0040721B',name:'FUN_0040721b',evidence:'docs/native-main/pseudocode/0040721b.c'},
  (
    characterOrBase:NativeCharacterByteRecord|number,
    bonusOrContext:number|NativeResourceGrowthContext
  ):number=>{
    const explicitBonus=typeof bonusOrContext==='number';
    if(typeof characterOrBase==='number'){
      const bonus=explicitBonus?bonusOrContext:0;
      return Math.min(500,(characterOrBase|0)+(bonus&255));
    }
    const bonus=explicitBonus
      ?bonusOrContext
      :nativeEquipmentAttributeTotal(
        characterEquipmentSlots(characterOrBase),
        bonusOrContext.items,
        5
      );
    return Math.min(
      500,readCharacterDword(characterOrBase,0x1c)+(bonus&255)
    );
  }
);

/** Original 0x40724A maximum-MP calculation with equipment and cap 250. */
export const nativeCharacterMaxMp=defineNativeFunction(
  {address:'0x0040724A',name:'FUN_0040724a',evidence:'docs/native-main/pseudocode/0040724a.c'},
  (
    characterOrBase:NativeCharacterByteRecord|number,
    bonusOrContext:number|NativeResourceGrowthContext
  ):number=>{
    const explicitBonus=typeof bonusOrContext==='number';
    if(typeof characterOrBase==='number'){
      const bonus=explicitBonus?bonusOrContext:0;
      return Math.min(250,(characterOrBase&255)+(bonus&255));
    }
    const bonus=explicitBonus
      ?bonusOrContext
      :nativeEquipmentAttributeTotal(
        characterEquipmentSlots(characterOrBase),
        bonusOrContext.items,
        6
      );
    return Math.min(
      250,requireCharacterByte(characterOrBase,0x20)+(bonus&255)
    );
  }
);

/** Original 0x408950 / 0x4073B8 / 0x406E17. */
export const nativeUnitGrowth=defineNativeFunction(
  {address:'0x00408950',name:'FUN_00408950',evidence:'native-unit-level-growth.json'},
  (input:NativeGrowthInput,totalExperience:number):NativeGrowthOutput=>{
    const stats=input.stats.slice();
    if(input.unitId>=26||input.level>=50)return {level:input.level,experience:input.experience,stats,levelsGained:0,eligible:false};
    const target=Math.max(0,totalExperience|0),levels=Math.min(Math.floor(target/100),50-input.level);
    const increments=input.classGrowth.map((growth,index)=>index<5?
      Math.floor((growth+nativeGrowthRank(input.rankBases[index]??0))/2):growth);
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

