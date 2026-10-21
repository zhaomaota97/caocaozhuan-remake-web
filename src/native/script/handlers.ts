import {defineNativeFunction} from '../registry';

export interface NativeEexActor {
  slot:number;
  unitId:number;
  x:number;
  y:number;
  direction:number;
  statusFlags:number;
  nativeModifiers:number[];
}

export interface NativeEffectWrite {
  statusFlags:number;
  nativeModifiers:number[];
}

export interface NativeAreaEffectRequest {
  left:number;
  top:number;
  right:number;
  bottom:number;
  directionFilter:number;
  effectKind:number;
  value:number;
}

/** Original 0x45AA5C effect write. */
export const nativeActorEffectWrite=defineNativeFunction(
  {address:'0x0045AA5C',name:'FUN_0045aa5c',evidence:'docs/native-main/pseudocode/0045aa5c.c'},
  (actor:NativeEexActor,effectKind:number,value:number):NativeEffectWrite=>{
    const modifiers=actor.nativeModifiers.slice();
    let statusFlags=actor.statusFlags;
    const byte=value&255;
    if(effectKind>=0&&effectKind<=5)modifiers[effectKind]=byte;
    else if(effectKind===6){
      statusFlags=(value&0x80)!==0?statusFlags&~byte:statusFlags|byte;
      statusFlags&=255;
    }
    return {statusFlags,nativeModifiers:modifiers};
  }
);

/** Direction selector recovered from 0x45A80F and 0x459E79. */
export function nativeEffectDirectionMatches(filter:number,direction:number):boolean{
  const value=direction&255;
  switch(filter&255){
    case 0:
    case 1:
    case 2:
    case 3:return value===(filter&255);
    case 4:return value===0||value===1;
    case 5:return value===2||value===3;
    case 6:return true;
    default:return false;
  }
}

/** Original 0x45A80F ordered rectangle walk. */
export const nativeSelectAreaEffectActors=defineNativeFunction(
  {address:'0x0045A80F',name:'FUN_0045a80f',evidence:'docs/native-main/pseudocode/0045a80f.c'},
  (actors:readonly NativeEexActor[],request:NativeAreaEffectRequest,width:number,height:number):NativeEexActor[]=>{
    const right=Math.min(width-1,request.right&255);
    const bottom=Math.min(height-1,request.bottom&255);
    const selected:NativeEexActor[]=[];
    for(let y=request.top&255;y<=bottom;y++){
      for(let x=request.left&255;x<=right;x++){
        const actor=actors.find(candidate=>candidate.x===x&&candidate.y===y);
        if(actor&&nativeEffectDirectionMatches(request.directionFilter,actor.direction))selected.push(actor);
      }
    }
    return selected;
  }
);

export interface NativeEexSingleEffect {kind:'single';actorId:number;effectKind:number;value:number;}
export interface NativeEexAreaEffect {kind:'area';request:NativeAreaEffectRequest;}
export interface NativeEexNoopEffect {kind:'noop';}
export interface NativeEexNoEffect {kind:'none';}
export interface NativeEexEffectSequence {
  kind:'effects';
  effects:Array<NativeEexSingleEffect|NativeEexAreaEffect>;
}
export type NativeEexEffectAction=
  NativeEexSingleEffect|NativeEexAreaEffect|NativeEexEffectSequence
  |NativeEexNoopEffect|NativeEexNoEffect;

/** Original 0x4146D4 opcode 78 control flow. */
export const nativeEexSingleEffectHandler=defineNativeFunction(
  {address:'0x004146D4',name:'FUN_004146d4',evidence:'docs/native-main/pseudocode/004146d4.c'},
  (
    modeValue:number,actorValue:number,
    parameter2:number,parameter3:number,parameter4:number,parameter5:number,
    directionFilter:number,effectKind:number,value:number,_parameter9:number,_parameter10:number,
    predicate:boolean,actorIdsBySlot:readonly (number|undefined)[]
  ):NativeEexEffectAction=>{
    if(!predicate)return {kind:'noop'};
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    if(mode===0)return {kind:'single',actorId:actorValue&0xffff,effectKind:effectKind&255,value};
    return {
      kind:'area',
      request:{
        left:parameter2&255,top:parameter3&255,right:parameter4&255,bottom:parameter5&255,
        directionFilter:directionFilter&255,effectKind:effectKind&255,value
      }
    };
  }
);

/** Original 0x4150E7 opcode 77 control flow for the recovered effect modes. */
export const nativeEexAreaEffectHandler=defineNativeFunction(
  {
    address:'0x004150E7',
    name:'FUN_004150e7',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004150e7.c'
  },
  (
    modeValue:number,actorValue:number,
    parameter2:number,x0:number,y0:number,x1:number,y1:number,directionFilter:number,
    optionalEffect:number,_optionalKind:number,mainValue:number,effect7:number,effect8:number,
    predicate:boolean,actorIdsBySlot:readonly (number|undefined)[],currentSlot:number,
    statusClassAtSlot:(slot:number)=>number|undefined=()=>undefined
  ):NativeEexEffectAction=>{
    if(!predicate)return {kind:'noop'};
    let mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    let actorId=actorValue&0xffff;
    if(mode===0&&actorId>0x3ff&&actorId<0x403){
      actorId=actorIdsBySlot[currentSlot]??actorId;
    }else if(mode===1){
      mode=0;
      const slot=parameter2&0xffff;
      if(statusClassAtSlot(slot)!==2)return {kind:'noop'};
      actorId=actorIdsBySlot[slot]??0xffff;
      if(actorId===0xffff)return {kind:'noop'};
    }
    if(mode!==0&&mode!==2)return {kind:'none'};
    const effects:Array<NativeEexSingleEffect|NativeEexAreaEffect>=[];
    const append=(effectKind:number,value:number)=>{
      if(mode===0){
        effects.push({kind:'single',actorId,effectKind,value:value&255});
      }else{
        effects.push({
          kind:'area',
          request:{
            left:x0&255,top:y0&255,right:x1&255,bottom:y1&255,
            directionFilter:(directionFilter&0xffff)===0xffff?6:directionFilter&255,
            effectKind,value:value&255
          }
        });
      }
    };
    if((optionalEffect&0xffff)!==0xffff){
      const optionalKind=_optionalKind&0xffff;
      append(optionalKind===0?0:optionalKind===1?3:optionalKind===2?6:3,optionalEffect);
    }
    if((mainValue&0xffff)!==0xffff)append(6,mainValue);
    if((effect7>>>0)!==0)append(7,effect7);
    if((effect8>>>0)!==0)append(8,effect8);
    if(effects.length===0)return {kind:'noop'};
    if(effects.length===1)return effects[0];
    return {kind:'effects',effects};
  }
);

export interface NativeEexTextMessage {status:0|1|5;text?:Uint8Array;}

/** Original 0x413A05 opcode 105 text presentation. */
export const nativeEexTextMessageHandler=defineNativeFunction(
  {address:'0x00413A05',name:'FUN_00413a05',evidence:'docs/native-main/pseudocode/00413a05.c'},
  (text:number|Uint8Array):NativeEexTextMessage=>
    typeof text==='number'?{status:5}:{status:1,text}
);

export interface NativeBattleTextAction {anchorId:number;speakerId:number;text:string;}

/** Original 0x413911 opcode 21 parameter and target-priority branch. */
export const nativeEexBattleTextHandler=defineNativeFunction(
  {address:'0x00413911',name:'FUN_00413911',evidence:'docs/native-main/pseudocode/00413911.c'},
  (anchorId:number,speakerId:number,text:string,predicate:boolean,activeSpeakerIds:readonly number[]):NativeBattleTextAction|undefined=>{
    if(!predicate||(speakerId&0xffff)===0xffff)return undefined;
    const id=(speakerId&0xffff);
    return {
      anchorId:(anchorId&0xffff),
      speakerId:activeSpeakerIds.includes(id)?id:(anchorId&0xffff),
      text
    };
  }
);

export interface NativeUnitRetirementAction {
  kind:'single';
  actorId:number;
  param1:number;
  param2:number;
}

export interface NativeUnitRetirementAreaAction {
  kind:'area';
  left:number;top:number;right:number;bottom:number;
  directionFilter:number;
  param1:number;
  param2:number;
}
export type NativeUnitRetirementCommand=
  NativeUnitRetirementAction|NativeUnitRetirementAreaAction|{kind:'none'};

/** Original 0x41311C opcode 49: 0x45A7B7 wraps 0x41744 with actor flag 0x80. */
export const nativeEexActorEffectHandler=defineNativeFunction(
  {address:'0x0041311C',name:'FUN_0041311c',evidence:'docs/native-main/pseudocode/0041311c.c'},
  (
    modeValue:number,actorValue:number,x0:number,y0:number,
    x1:number,y1:number,directionFilter:number,predicate:boolean,
    actorIdsBySlot:readonly (number|undefined)[],currentSlot:number
  ):NativeUnitRetirementCommand|undefined=>{
    if(!predicate)return undefined;
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    if(mode===0){
      let actorId=actorValue&0xffff;
      if(actorId>0x3ff&&actorId<0x403){
        actorId=actorIdsBySlot[currentSlot]??actorId;
      }
      return {kind:'single',actorId,param1:1,param2:0};
    }
    return {
      kind:'area',left:x0&255,top:y0&255,right:x1&255,bottom:y1&255,
      directionFilter:(directionFilter===0xffff?6:directionFilter)&255,
      param1:1,param2:0
    };
  }
);

/** Original 0x416C97 opcode 90 wrapper around 0x44BAC2. */
export const nativeEexResetFieldHandler=defineNativeFunction(
  {address:'0x00416C97',name:'FUN_00416c97',evidence:'docs/native-main/pseudocode/00416c97.c'},
  ():boolean=>true
);

export interface NativeMcallPrepare {kind:'prepare-mcall';index:number;}
export interface NativeMcallPlay {kind:'play-mcall';x:number;y:number;focus:boolean;}
export interface NativeMapEffectNone {kind:'none';}
export type NativeMapEffectAction=NativeMcallPrepare|NativeMcallPlay|NativeMapEffectNone;

/**
 * Original 0x41405B opcode 107. Dispatch codes >=100 address MCALL clips.
 * Code 109 (0x6d) is the native replay branch: it does not reload MCALL09.
 */
export const nativeEexMapEffectHandler=defineNativeFunction(
  {address:'0x0041405B',name:'FUN_0041405b',evidence:'docs/native-main/pseudocode/0041405b.c'},
  (x:number,y:number,dispatchCode:number,focus:number):NativeMapEffectAction=>{
    const code=dispatchCode&0xffff;
    if(code===0xffff)return {kind:'none'};
    if(code===0x6d)return {kind:'play-mcall',x:x&255,y:y&255,focus:focus!==0};
    if(code>=100)return {kind:'prepare-mcall',index:code%100};
    return {kind:'none'};
  }
);

/** Original 0x41557B opcode 83 single/area unit retirement dispatch. */
export const nativeEexAreaEffectHandler83=defineNativeFunction(
  {address:'0x0041557B',name:'FUN_0041557b',evidence:'docs/native-main/pseudocode/0041557b.c'},
  (
    modeValue:number,actorValue:number,x0:number,y0:number,x1:number,y1:number,
    directionFilter:number,value:number,predicate:boolean,
    actorIdsBySlot:readonly (number|undefined)[],currentSlot:number
  ):NativeUnitRetirementCommand=>{
    if(!predicate)return {kind:'none'};
    const mode=modeValue&0xffff;
    if(mode===0){
      let actorId=actorValue&0xffff;
      if(actorId>0x3ff&&actorId<0x403)actorId=actorIdsBySlot[currentSlot]??actorId;
      return {kind:'single',actorId,param1:0,param2:value&255};
    }
    return {
      kind:'area',left:x0&255,top:y0&255,right:x1&255,bottom:y1&255,
      directionFilter:(directionFilter===0xffff?6:directionFilter)&255,
      param1:value&255,param2:0
    };
  }
);

/** Original 0x41626A opcode 81: heal every active actor and clear turn flags. */
export const nativeEexHealAllHandler=defineNativeFunction(
  {address:'0x0041626A',name:'FUN_0041626a',evidence:'docs/native-main/pseudocode/0041626a.c'},
  ():boolean=>true
);

export interface NativeVictoryReward {amount:number;items:number[];allowDrops:boolean;}

/** Original 0x41688B opcode 89 for the complete-parameter victory path. */
export const nativeEexVictoryRewardHandler=defineNativeFunction(
  {
    address:'0x0041688B',
    name:'FUN_0041688b',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041688b.c'
  },
  (base:number,item1:number,item2:number,item3:number,_count2:number,
    _count3:number,_count4:number,dropFlag:number,level:number):NativeVictoryReward=>({
    amount:level*100+700+(base&0xffff),
    items:[item1,item2,item3].map(value=>value&0xffff).filter(value=>value!==0xffff),
    allowDrops:(dropFlag&0xffff)!==0
  })
);

export interface NativeConditionalStatus {
  status:1;
  state?:number;
  cleanup?:boolean;
}

/** Original 0x4143A4 opcode 12: native interpreter status 8. */
export const nativeEexControlEightHandler=defineNativeFunction(
  {address:'0x004143A4',name:'FUN_004143a4',evidence:'docs/native-main/pseudocode/004143a4.c'},
  ():number=>8
);

/** Original 0x413EF1 opcode 30: native interpreter status 2. */
export const nativeEexControlTwoHandler=defineNativeFunction(
  {address:'0x00413EF1',name:'FUN_00413ef1',evidence:'docs/native-main/pseudocode/00413ef1.c'},
  ():number=>2
);

/** Original 0x415771 opcode 84: remove defeated battle actors. */
export const nativeEexBattleCleanupHandler=defineNativeFunction(
  {address:'0x00415771',name:'FUN_00415771',evidence:'docs/native-main/pseudocode/00415771.c'},
  (predicate:boolean):NativeConditionalStatus=>
    ({status:1,cleanup:predicate})
);

/** Original 0x415795 opcode 73: request native battle state 2. */
export const nativeEexBattleStateTwoHandler=defineNativeFunction(
  {address:'0x00415795',name:'FUN_00415795',evidence:'docs/native-main/pseudocode/00415795.c'},
  (predicate:boolean):NativeConditionalStatus=>
    predicate?{status:1,state:2}:{status:1}
);

/** Original 0x4143AE opcode 13: native interpreter status 7. */
export const nativeEexTerminateScriptHandler=defineNativeFunction(
  {address:'0x004143AE',name:'FUN_004143ae',evidence:'docs/native-main/pseudocode/004143ae.c'},
  ():number=>7
);

/** Original 0x4112DF condition handler. Native returns status 6. */
export const nativeEexCondition3=defineNativeFunction(
  {address:'0x004112DF',name:'FUN_004112df',evidence:'docs/native-main/pseudocode/004112df.c'},
  ():number=>6
);

/** Original 0x415890 opcode 14: conditionally write defeat battle state 3. */
export const nativeEexDefeatStateHandler=defineNativeFunction(
  {address:'0x00415890',name:'FUN_00415890',evidence:'docs/native-main/pseudocode/00415890.c'},
  (predicate:boolean):NativeConditionalStatus=>
    predicate?{status:1,state:3}:{status:1}
);

export interface NativeItemGrant {itemId:number;quantity:number;parameter:number;}

/** Original 0x4143C2 opcode 61 recovered successful item branch. */
export const nativeEexItemGrantHandler=defineNativeFunction(
  {
    address:'0x004143C2',
    name:'FUN_004143c2',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004143c2.c'
  },
  (itemId:number,_quantityValue:number,_count:number,parameter:number,predicate:boolean):NativeItemGrant|undefined=>{
    if(!predicate||(itemId&0xffff)===0xffff||(itemId&0xffff)>0x67)return undefined;
    return {
      itemId:itemId&0xffff,
      quantity:1,
      parameter:parameter&0xffff
    };
  }
);
