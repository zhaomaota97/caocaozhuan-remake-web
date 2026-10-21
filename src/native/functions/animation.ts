import {defineNativeFunction} from '../registry';
import {nativeBattlePresentationGroup} from './strategyScoring';
import {nativeAiTwoHandedWeaponGroup,nativeAiWeaponPathGroup} from './ai';

export const NATIVE_ANIMATION_CONFIG_BASE=0x004b3d08;
export const NATIVE_ATTACK_POSE_FRAMES=[7,8,6,8] as const;

const NATIVE_SPECIAL_CLASS_TABLE=[
  5,5,5,0,1,2,6,7,8,3,4,5,9,10,11,18,19,20,12,13,14,15,16,17,
  21,22,23,24,25,26,27,28,29,23,23,23,14,14,14,33,34,32,31,30,23,23,
  39,35,36,37,38,68,69
] as const;

/** Original 0x43FC48 UNIT_SPC resource-index selector. */
export const nativeUnitSpecialIndex=defineNativeFunction(
  {
    address:'0x0043FC48',name:'FUN_0043fc48',
    evidence:'docs/native-main/pseudocode/0043fc48.c; native-unit-spc-mapping-validation.json'
  },
  (classId:number,slot5:number):number=>{
    const base=NATIVE_SPECIAL_CLASS_TABLE[classId&255]??0x45;
    return base<0x22?base*3+Math.min(slot5&255,2):(base+68)&255;
  }
);

export interface NativeAttackBankSelection {
  resourceIndex:number;
  bank:number;
  mirrored:boolean;
}

/** Original 0x403B8F UNIT_ATK bank selection before 0x4044E9 presentation. */
export const nativeAttackBankSelection=defineNativeFunction(
  {
    address:'0x00403B8F',name:'FUN_00403b8f',status:'partial',
    evidence:'docs/native-main/pseudocode/00403b8f.c; native-attack-bank-validation.json'
  },
  (classId:number,slot5:number,direction:number):NativeAttackBankSelection=>({
    resourceIndex:nativeUnitSpecialIndex(classId,slot5),
    bank:[1,2,0,2][direction&3]??0,
    mirrored:(direction&3)===1
  })
);

export interface NativeActorAnimationRecord {
  bytes:Uint8Array;
}

function readByte(record:NativeActorAnimationRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native animation byte +0x${offset.toString(16)} is missing`);
  return value;
}

function readDword(record:NativeActorAnimationRecord,offset:number):number{
  if(offset+4>record.bytes.length)throw new RangeError(`Native animation dword +0x${offset.toString(16)} is missing`);
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)|
    (record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

/**
 * Original 0x44015A injured-pose gate. Equipment-derived maximum HP is
 * supplied by the already ported 0x40721B calculation.
 */
export const nativeActorInjured=defineNativeFunction(
  {
    address:'0x0044015A',
    name:'FUN_0044015a',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0044015a.c'
  },
  (record:NativeActorAnimationRecord,maximumHp:number):boolean=>{
    const threshold=Math.trunc((maximumHp>>>0)/5);
    return threshold>(readDword(record,0x10)>>>0)
      ||(readByte(record,0x0d)&0x20)!==0;
  }
);

/**
 * Original 0x43E572 idle/special movement-sheet tile selector.
 * `phase` is config byte 0x004B3D0D.
 */
export const nativeActorIdleFrame=defineNativeFunction(
  {
    address:'0x0043E572',
    name:'FUN_0043e572',
    evidence:'docs/native-main/pseudocode/0043e572.c; data/rules/idle-frame-selection.json'
  },
  (
    record:NativeActorAnimationRecord,
    phase:number,
    maximumHp:number
  ):number=>{
    const flags=readByte(record,0x0d);
    const special=(flags&6)!==0;
    if(nativeActorInjured(record,maximumHp))return 9;
    const group=nativeBattlePresentationGroup(record);
    if(special)return group+6;
    let tile=group*2;
    if((readByte(record,0x1e)&2)===0){
      if((phase&1)!==0)tile++;
    }else if(((phase&255)>>2)!==0){
      tile++;
    }
    return tile;
  }
);

export interface NativeActorRenderOverlay {
  darkened:boolean;
  statusColor:boolean;
  icon?:{offset:number;x:number;y:number;width:number;height:number};
}

/**
 * Rendering gates from original 0x43EB1F. Status-color pixel composition and
 * final blits remain host boundaries; the native actor-flag, HP, status-mask
 * and phase branches are preserved here.
 */
export const nativeActorRenderOverlay=defineNativeFunction(
  {
    address:'0x0043EB1F',
    name:'FUN_0043eb1f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043eb1f.c'
  },
  (
    record:NativeActorAnimationRecord,
    phase:number,
    currentHp=readDword(record,0x10)
  ):NativeActorRenderOverlay=>{
    const flags=readByte(record,0x0d);
    const status=readByte(record,0x1e);
    const darkened=(flags&6)===6&&currentHp!==0;
    const statusColor=(status&16)!==0&&(phase&3)>1;
    const mask=status&14,odd=(phase&1)!==0;
    if(mask===0)return {darkened,statusColor};
    const single=({2:0x1a4c0,4:0x1a3c0,8:0x1a2c0} as Record<number,number>)[mask];
    if(single!==undefined){
      return {darkened,statusColor,icon:{offset:single,x:odd?28:4,y:0,width:16,height:16}};
    }
    const pair=({6:[0x1a3c0,0x1a4c0],10:[0x1a4c0,0x1a2c0],
      12:[0x1a3c0,0x1a2c0],14:[0x1a4c0,0x1a2c0]} as Record<number,number[]>)[mask];
    return {darkened,statusColor,icon:{
      offset:pair[Number(odd)],x:odd?4:28,y:0,width:16,height:16
    }};
  }
);

/** Native idle controller 0x455CB2 waits eight 50ms ticks between phases. */
export const NATIVE_IDLE_WAIT_TICKS=8;
export const NATIVE_IDLE_WAIT_MS=NATIVE_IDLE_WAIT_TICKS*50;

export interface NativeAttackSoundInput {
  step:number;
  attackerClassId:number;
  targetHp:number;
  hpDamage:number;
  mpDamage:number;
  resultFlag:number;
}

/**
 * Sound branches from original 0x4044E9. Rendering, buffer composition and
 * timer waits are host sinks; step numbers and selector order are native.
 */
export const nativeAttackSoundEvent=defineNativeFunction(
  {
    address:'0x004044E9',name:'FUN_004044e9',status:'partial',
    evidence:'docs/native-main/pseudocode/004044e9.c'
  },
  (input:NativeAttackSoundInput):number|undefined=>{
    if(input.step===2){
      if(nativeAiWeaponPathGroup(input.attackerClassId))return 0x22;
      return nativeAiTwoHandedWeaponGroup(input.attackerClassId)?0x25:0x20;
    }
    if(input.step===8)return input.resultFlag!==0?0x21:undefined;
    if(input.step!==13)return undefined;
    if(input.targetHp===0)return 7;
    if(input.hpDamage===0&&input.mpDamage===0){
      return 0x1e+(input.resultFlag!==0?1:0);
    }
    return 0x23+(input.resultFlag!==0?1:0);
  }
);

export interface NativeDamageDisplayFrame {hp:number;mp:number;}

/** Value sequence from original 0x450984 HP/MP rolling display. */
export const nativeDamageDisplayFrames=defineNativeFunction(
  {
    address:'0x00450984',name:'FUN_00450984',status:'partial',
    evidence:'docs/native-main/pseudocode/00450984.c'
  },
  (
    currentHp:number,currentMp:number,hpDamage:number,mpDamage:number
  ):NativeDamageDisplayFrame[]=>{
    const hpQuarter=Math.trunc((hpDamage|0)/4);
    const mpQuarter=Math.trunc((mpDamage|0)/4);
    return Array.from({length:5},(_,index)=>{
      const frame=4-index;
      return {
        hp:((currentHp|0)-(hpDamage|0)+hpQuarter*frame)|0,
        mp:((currentMp|0)-(mpDamage|0)+mpQuarter*frame)|0
      };
    });
  }
);
