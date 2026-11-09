import {defineNativeFunction} from '../registry';
import {nativeBattlePresentationGroup} from './strategyScoring';
import {nativeAiTwoHandedWeaponGroup,nativeAiWeaponPathGroup} from './ai';
import {
  nativeFindLivingActorByUnitId,
  type NativeBattleActorRecord
} from './battleActorUtility';
import {
  nativeBattleByte0f,nativeCharacterByte11,nativeClearActorFlag0d
} from './recordFields';
import {nativeRecordByte0e,nativeUnitFlagMask} from './accessors';
import {nativeSetRecordByte0dBits,nativeStringLength} from './recordLeaves';
import {
  nativeBattleCellToClient,nativeClientCellToBattleCell
} from './camera';
import {
  nativeEffectFamilyMask,nativeEffectIdEquals22
} from './miscNativeFunctions';
import {
  nativeTextMoveToXY,nativeTextSetGreen,type NativeTextState
} from './textState';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';

export const NATIVE_ANIMATION_CONFIG_BASE=0x004b3d08;
export const NATIVE_ATTACK_POSE_FRAMES=[7,8,6,8] as const;
export const NATIVE_ATTACK_FRAME_BYTES=0x1000;

/**
 * UNIT_ATK stores four frames for each direction bank, bank-major:
 * bank * 4 + frame. The 192x256 PNG export is a separate host projection.
 */
export function nativeAttackAtlasFrameOffset(bank:number,frame:number):number{
  return ((bank&3)*4+(frame&3))*NATIVE_ATTACK_FRAME_BYTES;
}

/** Original 0x43FC48 UNIT_SPC resource-index selector. */
export const nativeUnitSpecialIndex=defineNativeFunction(
  {
    address:'0x0043FC48',name:'FUN_0043fc48',
    evidence:'docs/native-main/pseudocode/0043fc48.c; native-unit-spc-mapping-validation.json'
  },
  (baseSprite:number,slot5:number):number=>{
    const base=baseSprite&255;
    return base<0x22?base*3+Math.min(slot5&255,2):(base+68)&255;
  }
);

const NATIVE_MOVEMENT_BANK_BY_CLASS=[
  5,5,5,0,1,2,6,7,8,3,4,5,9,10,11,0x12,0x13,0x14,
  0x0c,0x0d,0x0e,0x0f,0x10,0x11,0x15,0x16,0x17,0x18,
  0x19,0x1a,0x1b,0x1c,0x1d,0x17,0x17,0x17,0x0e,0x0e,
  0x0e,0x21,0x22,0x20,0x1f,0x1e,0x17,0x17,0x27,0x23,
  0x24,0x25,0x26,0x44,0x45
] as const;

/** Original 0x406A75 character-specific UNIT_MOV bank override. */
export const nativeUnitMovementSelector=defineNativeFunction(
  {
    address:'0x00406A75',name:'FUN_00406a75',status:'ported',
    evidence:'docs/native-main/pseudocode/00406a75.c'
  },
  (unitId:number,classId:number):number=>{
    const id=unitId&0xfff;
    const classIndex=classId&255;
    const variant=classIndex%3;
    switch(id){
      case 0:return 0x28+variant;
      case 1:return 0x2b+variant;
      case 2:return 0x2e+variant;
      case 3:return variant===0?0x39:0x4d;
      case 0x0f:return 0x49+variant;
      case 0x10:return 0x46+variant;
      case 0x11:return 0x31+variant;
      case 0x13:return 0x34+variant;
      case 0x20:return variant===0?0x4c:0x37;
      case 0x21:return variant===0?0x3a:0x25;
      case 0x22:return 0x3b;
      case 0x23:
      case 0xaa:
      case 0xab:
      case 0xac:
      case 0xad:return 0x38;
      case 0x48:return 0x4f;
      case 0x4c:return 0x3c;
      case 0x4d:return 0x3f;
      case 0x51:return 0x41;
      case 99:
      case 100:return 0x3c;
      case 0x65:return 0x43;
      case 0x77:return 0x42;
      case 0x95:return 0x44;
      case 0xa2:
      case 0xa9:return 0x52;
      case 0xa3:return 0x50;
      case 0xa4:return 0x51;
      case 0xa5:return 0x40;
      case 0xa6:
      case 0xa7:
      case 0xa8:return 0x3d;
      default:return 0xff;
    }
  }
);

/** Original 0x406947 UNIT_MOV resource-bank selector. */
export const nativeUnitMovementArt=defineNativeFunction(
  {
    address:'0x00406947',name:'FUN_00406947',status:'ported',
    evidence:'docs/native-main/pseudocode/00406947.c'
  },
  (character:NativeActorAnimationRecord):number=>{
    const id=(readByte(character,0)|
      (readByte(character,1)<<8))&0xfff;
    const classId=readByte(character,0x2b);
    const special=nativeUnitMovementSelector(id,classId);
    if(special!==0xff)return special;
    return classId<0x35?NATIVE_MOVEMENT_BANK_BY_CLASS[classId]!:0x45;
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
    address:'0x00403B8F',name:'FUN_00403b8f',
    evidence:'docs/native-main/pseudocode/00403b8f.c; native-attack-bank-validation.json'
  },
  (resourceIndex:number,direction:number):NativeAttackBankSelection=>({
    resourceIndex:resourceIndex&255,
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

const NATIVE_LOSS_TEXT=Uint8Array.of(0xcb,0xf0,0xc9,0xcb);
const NATIVE_HIT_TEXT=Uint8Array.of(0xc3,0xfc,0xd6,0xd0);
const NATIVE_EFFECT_TEXT=Uint8Array.of(0xd0,0xa7,0xb9,0xfb);
const NATIVE_UNSIGNED_DECIMAL_FORMAT=Uint8Array.of(0x25,0x33,0x75);
const NATIVE_PERCENT_FORMAT=Uint8Array.of(0x25,0x33,0x75,0x25,0x25);
const NATIVE_EFFECT_NAME_TYPES=new Set([
  0x0b,0x0c,0x0d,0x0e,0x13,0x14,0x15,0x16,0x1b
]);

export interface NativeBattleEffectTextHost {
  effectRecord(effectId:number):NativeActorAnimationRecord;
  weatherRecord(weatherId:number):NativeActorAnimationRecord;
  effectName(effectType:number):Uint8Array;
  weatherName(weatherType:number):Uint8Array;
  drawText(
    value:Uint8Array,args:readonly NativeFormatArgument[],state:NativeTextState
  ):void;
}

function drawNativeBattleText(
  text:NativeTextState,x:number,y:number,green:number,
  format:Uint8Array,args:readonly NativeFormatArgument[],
  host:NativeBattleEffectTextHost
):void{
  nativeTextMoveToXY(text,x,y);
  nativeTextSetGreen(text,green);
  host.drawText(nativeFormatTextVarargs(format,args),args,text);
}

/**
 * Original 0x440E89 battle-detail text painter.
 *
 * Modes 1/2 are damage and hit-rate rows. Mode 3 selects an effect-type name
 * from the native strategy table, with extra amount text for types 0x13/0x14.
 * Mode 4 selects a weather/effect name; type 0x4B displays param3/100.
 */
export const nativePaintBattleDetailText=defineNativeFunction(
  {
    address:'0x00440E89',
    name:'FUN_00440e89',
    evidence:'docs/native-main/pseudocode/00440e89.c'
  },
  (
    x:number,y:number,firstValue:number,secondValue:number,
    mode:number,recordIndex:number,
    text:NativeTextState,host:NativeBattleEffectTextHost
  ):void=>{
    const kind=mode&0xff;
    if(kind===1){
      drawNativeBattleText(
        text,x+1,y,0x24,NATIVE_LOSS_TEXT,[],host
      );
      drawNativeBattleText(
        text,x+6,y,0x12,NATIVE_UNSIGNED_DECIMAL_FORMAT,
        [firstValue>>>0],host
      );
      drawNativeBattleText(
        text,x+0x0c,y,0x43,NATIVE_HIT_TEXT,[],host
      );
      drawNativeBattleText(
        text,x+0x11,y,0x12,NATIVE_PERCENT_FORMAT,
        [secondValue>>>0],host
      );
      return;
    }

    if(kind===2){
      nativeTextMoveToXY(text,x+1,y);
      nativeTextSetGreen(text,0x24);
      const effectId=recordIndex&0xff;
      if(
        nativeEffectFamilyMask(effectId)
        ||nativeEffectIdEquals22(effectId)
      ){
        host.drawText(
          nativeFormatTextVarargs(NATIVE_LOSS_TEXT,[]),[],text
        );
      }else{
        const type=nativeBattleByte0f(host.effectRecord(effectId));
        host.drawText(
          nativeFormatTextVarargs(host.effectName(type),[]),[],text
        );
      }
      // 0x440E89 advances to x+6 and emits the amount only in the loss-label
      // branch. The concrete effect-name branch continues directly from x+1 to
      // the x+0xc hit label.
      if(
        nativeEffectFamilyMask(effectId)
        ||nativeEffectIdEquals22(effectId)
      ){
        drawNativeBattleText(
          text,x+6,y,0x12,NATIVE_UNSIGNED_DECIMAL_FORMAT,
          [firstValue>>>0],host
        );
      }
      drawNativeBattleText(
        text,x+0x0c,y,0x43,NATIVE_HIT_TEXT,[],host
      );
      drawNativeBattleText(
        text,x+0x11,y,0x12,NATIVE_PERCENT_FORMAT,
        [secondValue>>>0],host
      );
      return;
    }

    if(kind===3){
      const effectId=recordIndex&0xff;
      const type=nativeBattleByte0f(host.effectRecord(effectId));
      const name=host.effectName(type);
      if(NATIVE_EFFECT_NAME_TYPES.has(type)){
        drawNativeBattleText(
          text,x+1,y,0x35,name,[],host
        );
      }
      if(type===0x13||type===0x14){
        drawNativeBattleText(
          text,x+2+nativeStringLength(name),y,0x12,
          NATIVE_UNSIGNED_DECIMAL_FORMAT,[firstValue>>>0],host
        );
      }
      drawNativeBattleText(
        text,x+0x0c,y,0x43,NATIVE_EFFECT_TEXT,[],host
      );
      drawNativeBattleText(
        text,x+0x11,y,0x12,NATIVE_PERCENT_FORMAT,
        [secondValue>>>0],host
      );
      return;
    }

    if(kind===4){
      const weatherId=recordIndex&0xff;
      const type=nativeCharacterByte11(host.weatherRecord(weatherId));
      if(type<0x3f||type>0x4c)return;
      const name=host.weatherName(type);
      drawNativeBattleText(
        text,x+1,y,0x35,name,[],host
      );
      const value=type===0x4b?Math.trunc((firstValue>>>0)/100):firstValue>>>0;
      drawNativeBattleText(
        text,x+2+nativeStringLength(name),y,0x12,
        NATIVE_UNSIGNED_DECIMAL_FORMAT,[value],host
      );
    }
  }
);

/**
 * Original 0x44015A injured-pose gate. Equipment-derived maximum HP is
 * supplied by the already ported 0x40721B calculation.
 */
export const nativeActorInjured=defineNativeFunction(
  {
    address:'0x0044015A',
    name:'FUN_0044015a',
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
    if(mask===8){
      return {darkened,statusColor,icon:{
        offset:0x1a2c0,x:odd?28:4,y:0,width:16,height:16
      }};
    }
    const single=({2:0x1a4c0,4:0x1a3c0} as Record<number,number>)[mask];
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
export function nativeAttackSoundEvent(input:NativeAttackSoundInput):number|undefined{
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

export interface NativeAttackTimelineInput extends Omit<NativeAttackSoundInput,'step'> {
  attackerDirection:number;
  defenderDirection:number;
  maximumHp:number;
  additionalTargets?:readonly NativeAdditionalAttackTarget[];
}

export interface NativeAdditionalAttackTarget {
  slot:number;
  hp:number;
  maximumHp:number;
  hpDamage:number;
  mpDamage:number;
  direction:number;
}

export type NativeAttackVisual =
  |{kind:'movement';frame:number}
  |{kind:'attack';frame:number;flashStages:readonly number[]}
  |{kind:'normal';frame?:number}
  |{kind:'hit';frame:number;flashStages:readonly number[];criticalColor:boolean};

export interface NativeAdditionalAttackVisual {
  slot:number;
  direction:number;
  visual:NativeAttackVisual;
}

export interface NativeAttackTimelineFrame {
  step:number;
  phaseIncrement:0|1;
  attacker?:NativeAttackVisual;
  defender?:NativeAttackVisual;
  additional?:readonly NativeAdditionalAttackVisual[];
  holdTicks:number;
  sound?:number;
  additionalSounds?:readonly number[];
  markTargetInjured:boolean;
  injuredSlots?:readonly number[];
}

/**
 * Original 0x4044E9 presentation switch.
 *
 * The native function writes directly into the battle surface, so background
 * capture/restore and the final indexed blits are host boundaries. The 27-step
 * loop, draw-state changes, nested critical waits, audio order and the 0x19
 * injured-flag side effect are preserved here as an executable timeline.
 */
export const nativeAttackPresentationTimeline=defineNativeFunction(
  {
    address:'0x004044E9',name:'FUN_004044e9',
    evidence:'docs/native-main/pseudocode/004044e9.c'
  },
  (input:NativeAttackTimelineInput):NativeAttackTimelineFrame[]=>{
    const frames:NativeAttackTimelineFrame[]=[];
    const direction=input.attackerDirection&3;
    const twoHanded=nativeAiTwoHandedWeaponGroup(input.attackerClassId);
    let attacker:NativeAttackVisual|undefined;
    let defender:NativeAttackVisual|undefined;
    let additional:NativeAdditionalAttackVisual[]|undefined;
    for(let step=0;step<0x1b;step++){
      let phaseIncrement:0|1=0;
      let holdTicks=1;
      let sound:number|undefined;
      let additionalSounds:number[]|undefined;
      let markTargetInjured=false;
      let injuredSlots:number[]|undefined;
      switch(step){
        case 0:
          phaseIncrement=1;
          defender={kind:'normal'};
          attacker={kind:'movement',frame:[7,8,6,8][direction]??6};
          break;
        case 2:
          defender={kind:'normal'};
          attacker={kind:'attack',frame:0,flashStages:[]};
          sound=nativeAttackSoundEvent({...input,step});
          break;
        case 8:{
          phaseIncrement=1;
          defender={kind:'normal'};
          const frame=twoHanded?1:0;
          if(input.resultFlag!==0){
            const stages=[1,1,2,2,3,3] as const;
            attacker={kind:'attack',frame,flashStages:[]};
            frames.push({
              step,phaseIncrement,attacker,defender,holdTicks:1,
              sound:nativeAttackSoundEvent({...input,step}),markTargetInjured
            });
            const applied:number[]=[];
            for(let index=0;index<stages.length;index++){
              const increment=stages[index];
              applied.push(increment);
              const final=index===stages.length-1;
              frames.push({
                step,phaseIncrement:0,
                attacker:{kind:'attack',frame,flashStages:[...applied]},
                defender,holdTicks:final&&twoHanded?8:1,
                markTargetInjured
              });
            }
            if(twoHanded){
              frames.push({
                step,phaseIncrement:0,
                attacker:{kind:'attack',frame,flashStages:[...applied]},
                defender,holdTicks:1,markTargetInjured
              });
            }
            continue;
          }
          attacker={kind:'attack',frame,flashStages:[]};
          if(twoHanded)holdTicks=9;
          break;
        }
        case 0x0c:
          defender={kind:'normal'};
          attacker={kind:'attack',frame:1,flashStages:[]};
          break;
        case 0x0d: {
          const damaged=input.hpDamage!==0||input.mpDamage!==0;
          defender=input.targetHp===0
            ?{kind:'normal'}
            :{
              kind:'hit',frame:damaged?3:([1,2,0,2][input.defenderDirection&3]??2),
              flashStages:damaged?[12]:[],criticalColor:false
            };
          attacker={kind:'attack',frame:2,flashStages:[]};
          sound=nativeAttackSoundEvent({...input,step});
          break;
        }
        case 0x0e: {
          const damaged=input.hpDamage!==0||input.mpDamage!==0;
          defender=input.targetHp===0
            ?{kind:'normal'}
            :{
              kind:'hit',frame:damaged?3:([1,2,0,2][input.defenderDirection&3]??2),
              flashStages:damaged?[12]:[],criticalColor:damaged&&input.resultFlag!==0
            };
          attacker={kind:'attack',frame:3,flashStages:[]};
          break;
        }
        case 0x0f:
          defender=input.targetHp===0
            ?{kind:'normal'}
            :{
              kind:'hit',
              frame:input.hpDamage!==0||input.mpDamage!==0
                ?3:([1,2,0,2][input.defenderDirection&3]??2),
              flashStages:[],criticalColor:false
            };
          attacker={kind:'attack',frame:3,flashStages:[]};
          break;
        case 0x11:
          additional=input.additionalTargets?.map(target=>{
            const damaged=target.hpDamage!==0||target.mpDamage!==0;
            if(target.hp===0){
              return {
                slot:target.slot,direction:target.direction&3,
                visual:{kind:'normal'} as NativeAttackVisual
              };
            }
            return {
              slot:target.slot,direction:target.direction&3,
              visual:{
                kind:'hit',
                frame:damaged?3:([1,2,0,2][target.direction&3]??2),
                flashStages:[],criticalColor:false
              } as NativeAttackVisual
            };
          });
          additionalSounds=input.additionalTargets?.flatMap(target=>{
            if(target.hp===0)return [];
            if(target.hpDamage===0&&target.mpDamage===0){
              return [0x1e+(input.resultFlag!==0?1:0)];
            }
            return [0x23+(input.resultFlag!==0?1:0)];
          });
          holdTicks+=2*(input.additionalTargets?.length??0);
          break;
        case 0x19: {
          const remaining=Math.max(0,(input.targetHp>>>0)-(input.hpDamage>>>0));
          markTargetInjured=remaining<Math.trunc((input.maximumHp>>>0)/5);
          injuredSlots=input.additionalTargets?.filter(target=>
            Math.max(0,(target.hp>>>0)-(target.hpDamage>>>0))
              <Math.trunc((target.maximumHp>>>0)/5)
          ).map(target=>target.slot);
          additional=input.additionalTargets?.map(target=>({
            slot:target.slot,direction:target.direction&3,
            visual:{kind:'normal'} as NativeAttackVisual
          }));
          defender={kind:'normal'};
          attacker={kind:'normal'};
          break;
        }
      }
      frames.push({
        step,phaseIncrement,attacker,defender,additional,holdTicks,sound,
        additionalSounds,markTargetInjured,injuredSlots
      });
    }
    return frames;
  }
);

export interface NativeSpecialLayerState {
  bytes:Uint8Array;
}

export interface NativeSpecialLayerHost {
  actorRecord(unitId:number):NativeActorAnimationRecord;
  unitRecord(unitId:number):NativeActorAnimationRecord;
  maximumHp(character:NativeActorAnimationRecord):number;
  cameraX():number;
  cameraY():number;
  call(address:string,...args:unknown[]):unknown;
}

function requireSpecialLayerByte(
  state:NativeSpecialLayerState,offset:number
):number{
  const value=state.bytes[offset];
  if(value===undefined){
    throw new RangeError(`Missing native special-layer byte +0x${offset.toString(16)}`);
  }
  return value;
}

function readSpecialLayerDword(
  state:NativeSpecialLayerState,offset:number
):number{
  if(offset+4>state.bytes.length){
    throw new RangeError(`Missing native special-layer dword +0x${offset.toString(16)}`);
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset+offset,4
  ).getUint32(0,true);
}

/**
 * Original 0x404186 active-unit special-layer pass.
 *
 * The byte list at +0x11/+0x12/... terminates at 0xFF. Each selected unit is
 * projected from actor cell bytes +6/+7 against the active camera, then action
 * 0x11 or 0x19 performs its native tile, overlay, damage-bar and sound branch.
 * The function finally restores byte +1 from the list base at +0x10.
 */
export const nativePaintSpecialBattleLayer404186=defineNativeFunction(
  {
    address:'0x00404186',name:'FUN_00404186',
    evidence:
      'docs/native-main/pseudocode/00404186.c; message pumping, indexed ' +
      'surfaces, tile/overlay/timer sinks are host sinks'
  },
  (
    state:NativeSpecialLayerState,actionValue:number,
    host:NativeSpecialLayerHost
  ):void=>{
    const action=actionValue>>>0;
    if((state.bytes[1]??0)!==0)return;
    for(let index=1;requireSpecialLayerByte(
      state,index+0x10
    )!==0xff;index++){
      const unitId=requireSpecialLayerByte(state,index+0x10);
      state.bytes[1]=unitId;
      host.call('403d85',state,index);
      const actor=host.actorRecord(unitId);
      const cellX=actor.bytes[6];
      const cellY=actor.bytes[7];
      if(cellX===undefined||cellY===undefined){
        throw new RangeError('Native special-layer actor cell is missing');
      }
      state.bytes[0x425]=cellX;
      state.bytes[0x426]=cellY;
      const cellOffsetX=cellX-Math.trunc(host.cameraX()/0x30);
      const cellOffsetY=cellY-Math.trunc(host.cameraY()/0x30);
      const x=cellOffsetX*0x30;
      const y=cellOffsetY*0x30+0x38;

      if(action===0x11){
        host.call('403340','4b1b18',4);
        host.call('42c4e0');
        host.call('41e5db');
        host.call('4036f9',cellOffsetX,cellOffsetY);
        const hp=Number(host.call('472c90',actor))>>>0;
        if(hp===0){
          host.call('43eb1f',x,y,unitId);
        }else{
          const buffer=host.call('47fa40','4ae4c8',0x4000,0,4);
          host.call('45137c',x,y,0x30,0x30,unitId,buffer);
          host.call('41e5f6');
          host.call('403340','4b1b18',2);
          host.call('42c4e0');
          host.call('41e5db');
          const primary=readSpecialLayerDword(
            state,index*4+0x84
          );
          const secondary=readSpecialLayerDword(
            state,index*4+0x254
          );
          if(primary!==0){
            host.call('44faf1',unitId,primary,0x12,0x18);
            host.call(
              '47467a','4b69b0',
              (readSpecialLayerDword(state,0x604)!==0?1:0)+0x23,1
            );
          }else if(secondary!==0){
            host.call('44faf1',unitId,secondary,0x45,0x18);
            host.call(
              '47467a','4b69b0',
              (readSpecialLayerDword(state,0x604)!==0?1:0)+0x23,1
            );
          }else{
            host.call(
              '47467a','4b69b0',
              (readSpecialLayerDword(state,0x604)!==0?1:0)+0x1e,1
            );
          }
        }
        host.call('41e5f6');
      }else if(action===0x19){
        const amount=readSpecialLayerDword(state,index*4+0x84);
        const hp=Number(host.call('472c90',actor))>>>0;
        const difference=amount<hp?(hp-amount)>>>0:0;
        const characterId=Number(host.call('45f670',actor))>>>0;
        const character=host.unitRecord(characterId);
        const maximumHp=host.maximumHp(character)>>>0;
        if(difference<Math.trunc(maximumHp/5)){
          host.call('442718',actor,0x20);
        }
        host.call('403340','4b1b18',4);
        host.call('42c4e0');
        host.call('41e5db');
        host.call('4036f9',cellOffsetX,cellOffsetY);
        host.call('43eb1f',x,y,unitId);
        host.call('41e5f6');
      }
    }
    state.bytes[1]=requireSpecialLayerByte(state,0x10);
  }
);

export interface NativeSpecialUnitLayerState {
  bytes:Uint8Array;
  destination:Uint8Array;
  view:{bytes:Uint8Array};
}

export interface NativeSpecialUnitLayerHost {
  actorRecord(unitId:number):NativeActorAnimationRecord;
  unitRecord(unitId:number):NativeActorAnimationRecord;
  beginResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):unknown;
  closeResource():void;
  endResource():void;
  call(address:string,...args:unknown[]):unknown;
}

function readSpecialUnitDword(
  state:NativeSpecialUnitLayerState,offset:number
):number{
  if(offset+4>state.bytes.length){
    throw new RangeError(`Missing native special-unit dword +0x${offset.toString(16)}`);
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

/**
 * Original 0x421F04 UnitSpecial draw pass for action type 1.
 *
 * Up to 0x74 selected units are resolved from state bytes +0x0D, converted
 * through 0x43FC48 into UNIT_SPC entry offsets, darkened for inactive actors,
 * and projected through 0x44FA7E/0x44FA1F. Status bytes +0x255 select offsets
 * 0x1B00, 0x2400 or the idle type table 0/0x900/0x1200, followed by the signed
 * damage-number branch and the original E5 cleanup.
 */
export const nativePaintSpecialUnitLayer421f04=defineNativeFunction(
  {
    address:'0x00421F04',name:'FUN_00421f04',
    evidence:
      'docs/native-main/pseudocode/00421f04.c; E5 storage, indexed surfaces, ' +
      'overlay drawing and damage text remain host sinks'
  },
  (
    state:NativeSpecialUnitLayerState,actionValue:number,
    host:NativeSpecialUnitLayerHost
  ):void=>{
    if((actionValue&0xff)!==1)return;
    host.beginResource();
    host.openResource('UNIT_SPC.E5');
    let index=0;
    while(
      index<0x74
      && state.bytes[0x0d+index]!==0xff
    ){
      const unitId=state.bytes[0x0d+index];
      if(unitId===undefined){
        throw new RangeError('Missing native special-unit selection byte');
      }
      const actor=host.actorRecord(unitId);
      const characterId=Number(host.call('45f670',actor))>>>0;
      const character=host.unitRecord(characterId);
      const resourceIndex=nativeUnitSpecialIndex(
        nativeUnitMovementArt(character),actor.bytes[5]??0
      );
      let offset=Number(host.readResource(
        resourceIndex&0xff,state.destination
      ))>>>0;
      const status=state.bytes[0x255+index]??0;
      const baseStatus=state.bytes[0x254]??0;

      const drawLayer=():void=>{
        if(
          nativeUnitFlagMask(actor,2)
          &&nativeUnitFlagMask(actor,4)
        ){
          host.call(
            '430480',state.destination.subarray(offset),0x30,0x30,4
          );
        }
        const cellX=actor.bytes[6]??0;
        const cellY=actor.bytes[7]??0;
        const packed=cellX|(cellY<<8);
        const projected=nativeBattleCellToClient(state.view,packed);
        const relative=nativeClientCellToBattleCell(state.view,packed);
        host.call('41e5db');
        host.call('4036f9',relative.x,relative.y);
        host.call(
          '45137c',projected.x,projected.y,0x30,0x30,unitId,
          state.destination.subarray(offset)
        );
        const damage=readSpecialUnitDword(state,index*4+0x84);
        if(damage<1){
          if(damage<0){
            const amount=(-damage)>>>0;
            host.call(
              '44faf1',unitId,amount,
              status===0x90?0x45:0x12,0x18
            );
          }
        }else{
          host.call(
            '44faf1',unitId,damage,status===0x50?0x45:0x12,0x18
          );
        }
        host.call('41e5f6');
      };

      if((status&0xc0)===0x40&&status===baseStatus){
        offset=0x1b00;
        drawLayer();
      }else if((status&0xc0)===0x80&&status===baseStatus){
        offset=0x2400;
        drawLayer();
      }else if(status===0){
        const kind=nativeBattleByte0f(actor);
        if(kind===0)offset=0x900;
        else if(kind===1){
          offset=0x1200;
          host.call(
            '41ee53',0x30,0x30,
            state.destination.subarray(0x1200),
            state.destination.subarray(0x1b00)
          );
          offset=(offset+0x900)>>>0;
        }else if(kind===2)offset=0;
        else if(kind===3)offset=0x1200;
        else{
          index++;
          continue;
        }
        drawLayer();
      }
      index++;
    }
    host.closeResource();
    host.endResource();
  }
);

export interface NativeAttackHitVisual {
  frame:number;
  offsetX:number;
  offsetY:number;
  flashStrength:number;
  criticalColor:boolean;
}

/** 0x403D85 mirrors every east-facing UNIT_SPC hit/block tile. */
export function nativeHitSpriteMirrored(direction:number):boolean{
  return (direction&3)===1;
}

/**
 * Original 0x403D85 target hit-tile selection.
 *
 * The target is temporarily rotated toward the attacker by 0x435829 before
 * this function runs. Damage uses UNIT_SPC frame 3 and a four-pixel critical
 * dependent displacement; a miss uses the temporary-facing pose and an
 * eight-pixel displacement.
 */
export const nativeAttackHitVisual=defineNativeFunction(
  {
    address:'0x00403D85',name:'FUN_00403d85',
    evidence:'docs/native-main/pseudocode/00403d85.c'
  },
  (
    direction:number,hpDamage:number,mpDamage:number,critical:boolean
  ):NativeAttackHitVisual=>{
    const facing=direction&3;
    const damaged=hpDamage!==0||mpDamage!==0;
    const displacement=damaged?(critical?8:4):8;
    const [offsetX,offsetY]=[
      [0,displacement],[-displacement,0],[0,-displacement],[displacement,0]
    ][facing]??[0,displacement];
    return {
      frame:damaged?3:([1,2,0,2][facing]??2),
      offsetX,offsetY,
      flashStrength:damaged?12:0,
      criticalColor:damaged&&critical
    };
  }
);

export type NativeUnitVanishMode=0|1|2;

export interface NativeUnitVanishFrame {
  kind:'hidden'|'normal'|'movement'|'spc'|'bright'|'fade';
  frame:number;
  height:number;
  flashStages:readonly number[];
  opacity:number;
  holdTicks:number;
  sound?:number;
  soundBeforeDraw?:boolean;
}

/**
 * Original 0x4419B6 unit vanish presentation.
 *
 * Mode 0 performs two hidden/visible occupancy cycles. Mode 1 shows movement
 * pose 6, then shrinks UNIT_SPC frame 0 by four pixels for each of twelve
 * ticks. Mode 2 performs the 4/6-cycle occupancy flicker, sixteen cumulative
 * brightening frames and sixteen background-blend frames.
 */
export const nativeUnitVanishTimeline=defineNativeFunction(
  {
    address:'0x004419B6',name:'FUN_004419b6',
    evidence:'docs/native-main/pseudocode/004419b6.c'
  },
  (mode:NativeUnitVanishMode):NativeUnitVanishFrame[]=>{
    const frames:NativeUnitVanishFrame[]=[];
    if(mode===0){
      for(let cycle=0;cycle<2;cycle++){
        frames.push({
          kind:'hidden',frame:0,height:48,flashStages:[],opacity:0,
          holdTicks:3
        });
        frames.push({
          kind:'normal',frame:0,height:48,flashStages:[],opacity:0,
          holdTicks:3
        });
      }
      return frames;
    }
    if(mode===1){
      frames.push({
        kind:'movement',frame:6,height:48,flashStages:[],opacity:0,
        holdTicks:4,sound:6,soundBeforeDraw:true
      });
      for(let index=0;index<12;index++){
        frames.push({
          kind:'spc',frame:0,height:48-index*4,flashStages:[],opacity:0,
          holdTicks:1,sound:index===0?0x11:undefined,
          soundBeforeDraw:index===0
        });
      }
      return frames;
    }
    for(let cycle=0;cycle<4;cycle++){
      frames.push({
        kind:'hidden',frame:0,height:48,flashStages:[],opacity:0,holdTicks:3
      });
      frames.push({
        kind:'normal',frame:0,height:48,flashStages:[],opacity:0,holdTicks:3
      });
    }
    for(let cycle=0;cycle<6;cycle++){
      frames.push({
        kind:'hidden',frame:0,height:48,flashStages:[],opacity:0,holdTicks:1
      });
      frames.push({
        kind:'normal',frame:0,height:48,flashStages:[],opacity:0,holdTicks:1
      });
    }
    const brightness:number[]=[];
    for(let index=0;index<16;index++){
      brightness.push((index>>1)+1);
      frames.push({
        kind:'bright',frame:0,height:48,flashStages:[...brightness],opacity:0,
        holdTicks:1,sound:index===0?0x16:undefined,
        soundBeforeDraw:index===0
      });
    }
    for(let opacity=0;opacity<16;opacity++){
      frames.push({
        kind:'fade',frame:0,height:48,flashStages:[...brightness],
        opacity,holdTicks:1
      });
    }
    return frames;
  }
);

export interface NativeUnitRetirementPlan {
  mode:NativeUnitVanishMode;
  sound?:number;
  statusClass:3;
  statusFlags:0;
  actorByte08ModeResets?:Array<{
    actor:NativeBattleActorRecord;byte08:0xff;byte0e:1;
  }>;
}

/**
 * Original 0x441744 presentation mode selection and terminal status fields.
 * Party/object relocation calls are host state adapters. Param1 non-zero is
 * active retreat (mode 1). With param1=0, a non-zero unit id and param2=0 use
 * ordinary removal (mode 0); the remaining zero-HP/story-retreat branch uses
 * mode 2.
 */
export const nativeUnitRetirementPlan=defineNativeFunction(
  {
    address:'0x00441744',name:'FUN_00441744',
    evidence:'docs/native-main/pseudocode/00441744.c'
  },
  (
    param1:number,param2:number,unitId:number,
    battleRecords:readonly NativeBattleActorRecord[]=[],
    retiringActorByte04?:number
  ):NativeUnitRetirementPlan=>{
    const mode:NativeUnitVanishMode=(param1&255)!==0
      ?1:(param2===0&&unitId!==0)?0:2;
    const actorByte08ModeResets:Array<{
      actor:NativeBattleActorRecord;byte08:0xff;byte0e:1;
    }>=[];
    if(retiringActorByte04!==undefined){
      for(const actor of battleRecords){
        if(actor.bytes[0x08]!==(retiringActorByte04&0xff))continue;
        const actorMode=nativeRecordByte0e(actor);
        if(actorMode===0||actorMode===4){
          actorByte08ModeResets.push({actor,byte08:0xff,byte0e:1});
        }
      }
    }
    return {
      mode,
      ...(mode===0?{sound:0x10}:{}),
      statusClass:3,statusFlags:0,
      ...(actorByte08ModeResets.length?{actorByte08ModeResets}:{})
    };
  }
);

export interface NativeUnitRetirementExecutionHost {
  retire(actor:NativeBattleActorRecord,param1:number,param2:number):void;
}

/**
 * Original 0x45A7B7 unit-retirement wrapper. The living actor lookup failure
 * returns 0xFFFFFFFF without writes; otherwise bit 0x80 is set, 0x441744 is
 * invoked with both parameters, bit 0x80 is cleared and success returns one.
 * The 0x441744 presentation controller remains a partial dependency.
 */
export const nativeExecuteUnitRetirement=defineNativeFunction(
  {
    address:'0x0045A7B7',
    name:'FUN_0045a7b7',
    evidence:'docs/native-main/pseudocode/0045a7b7.c'
  },
  (
    unitId:number,param1:number,param2:number,
    battleRecords:readonly NativeBattleActorRecord[],
    host:NativeUnitRetirementExecutionHost
  ):1|-1=>{
    const actor=nativeFindLivingActorByUnitId(unitId,battleRecords);
    if(!actor)return -1;
    nativeSetRecordByte0dBits(actor,0x80);
    host.retire(actor,param1,param2);
    nativeClearActorFlag0d(actor,0x80);
    return 1;
  }
);

export const NATIVE_AUXILIARY_NEIGHBOR_OFFSETS=[
  [0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]
] as const;

export interface NativeAuxiliaryActor {
  slot:number;
  x:number;
  y:number;
  sideLeft:boolean;
  statusClass:number;
  movementType:number;
  art:number;
}

export interface NativeAuxiliaryPresentation {
  slot:number;
  art:number;
  frames:readonly {frame:number;mirrored:boolean}[];
  holdTicks:2;
}

/**
 * Original 0x43D108 auxiliary presentation selector.
 *
 * It scans the eight native neighbor offsets, resolves the occupying slot,
 * and selects same-side, live actors whose class movement type is 0x0C.
 * UNIT_SPC frames are played as 0, 2, 1, mirrored 2, 0.
 */
export const nativeAuxiliaryPresentation=defineNativeFunction(
  {
    address:'0x0043D108',name:'FUN_0043d108',
    evidence:'docs/native-main/pseudocode/0043d108.c'
  },
  (input:{
    x:number;
    y:number;
    sideLeft:boolean;
    actors:readonly NativeAuxiliaryActor[];
    occupancy:ArrayLike<number>;
    width:number;
    height:number;
  }):NativeAuxiliaryPresentation[]=>{
    const presentations:NativeAuxiliaryPresentation[]=[];
    for(const [dx,dy] of NATIVE_AUXILIARY_NEIGHBOR_OFFSETS){
      const x=input.x+dx,y=input.y+dy;
      if(x<0||y<0||x>=input.width||y>=input.height)continue;
      const slot=input.occupancy[y*input.width+x];
      if(slot===undefined||slot===0xff)continue;
      const actor=input.actors.find(candidate=>candidate.slot===slot);
      if(
        !actor||actor.movementType!==0x0c||actor.sideLeft!==input.sideLeft
        ||actor.statusClass!==2
      )continue;
      presentations.push({
        slot:actor.slot,art:actor.art,
        frames:[
          {frame:0,mirrored:false},
          {frame:2,mirrored:false},
          {frame:1,mirrored:false},
          {frame:2,mirrored:true},
          {frame:0,mirrored:false}
        ],
        holdTicks:2
      });
    }
    return presentations;
  }
);

export interface NativeDamageDisplayFrame {hp:number;mp:number;}

/**
 * Five-frame HP/MP sequence shared by 0x450984's inline compact branch.
 *
 * 0x450984 is registered by battleTargetResourcePanel.ts with its complete
 * branch control flow. This helper remains exported for focused frame tests.
 */
export const nativeDamageDisplayFrames=(
  currentHp:number,currentMp:number,hpDamage:number,mpDamage:number
):NativeDamageDisplayFrame[]=>{
  return nativeBattleUnitDetailDisplayFrames450036(
    currentHp,currentMp,0,hpDamage,mpDamage,0
  ).map(({hp,mp})=>({hp:hp|0,mp:mp|0}));
};

export interface NativeTargetResourceDisplayFrame {
  hp:number;
  mp:number;
  status:number;
}

/**
 * Complete three-value sequence from original 0x450036's five-frame loop.
 *
 * The HP/MP expression and the status expression are evaluated separately by
 * the native routine. Each division truncates toward zero, and the status
 * value retains the caller's pre-animation value plus the clamped growth
 * argument supplied by 0x450036.
 */
export function nativeBattleUnitDetailDisplayFrames450036(
  currentHp:number,currentMp:number,currentStatus:number,
  hpChange:number,mpChange:number,statusChange:number
):NativeTargetResourceDisplayFrame[]{
    const hpStep=Math.trunc((hpChange|0)/4);
    const mpStep=Math.trunc((mpChange|0)/4);
    const statusStep=Math.trunc((statusChange|0)/4);
    return Array.from({length:5},(_,index)=>{
      const frame=4-index;
      return {
        hp:(((currentHp|0)-(hpChange|0))+hpStep*frame)>>>0,
        mp:(((currentMp|0)-(mpChange|0))+mpStep*frame)>>>0,
        status:(
          (currentStatus|0)+(statusChange|0)-statusStep*frame
        )&0xff
      };
    });
}
