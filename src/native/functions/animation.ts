import {defineNativeFunction} from '../registry';
import {nativeBattlePresentationGroup} from './strategyScoring';
import {nativeAiTwoHandedWeaponGroup,nativeAiWeaponPathGroup} from './ai';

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
    address:'0x004044E9',name:'FUN_004044e9',status:'partial',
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
    address:'0x00403D85',name:'FUN_00403d85',status:'partial',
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
    address:'0x004419B6',name:'FUN_004419b6',status:'partial',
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
    address:'0x00441744',name:'FUN_00441744',status:'partial',
    evidence:'docs/native-main/pseudocode/00441744.c'
  },
  (
    param1:number,param2:number,unitId:number
  ):NativeUnitRetirementPlan=>{
    const mode:NativeUnitVanishMode=(param1&255)!==0
      ?1:(param2===0&&unitId!==0)?0:2;
    return {
      mode,
      ...(mode===0?{sound:0x10}:{}),
      statusClass:3,statusFlags:0
    };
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
    address:'0x0043D108',name:'FUN_0043d108',status:'partial',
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
