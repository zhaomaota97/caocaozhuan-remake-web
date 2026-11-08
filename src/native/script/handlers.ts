import {defineNativeFunction} from '../registry';
import {
  nativeItemDualFlag,nativeItemTypeLessTwo,
  type NativeIndexedRecord
} from '../functions/miscNativeFunctions';
import {
  nativeItemThresholdAverage40c14f
} from '../functions/itemDescription';
import {
  nativeClampActorHp,nativeClearActorFlag0d,nativeClearStatusMask1e,
  nativeSetRuntimeWord02,type NativeRecord
} from '../functions/recordFields';
import {nativeMapOccupancyAt} from '../functions/movement';

export interface NativeEexActor {
  slot:number;
  unitId:number;
  x:number;
  y:number;
  direction:number;
  /** Actor +0x05 after 0x43FC1A's >=4 normalization. */
  selectionClass?:number;
  hp:number;
  mp:number;
  statusFlags:number;
  nativeModifiers:number[];
}

export interface NativeEffectWrite {
  hp?:number;
  mp?:number;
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
    let hp:number|undefined;
    let mp:number|undefined;
    const byte=value&255;
    if(effectKind>=0&&effectKind<=5)modifiers[effectKind]=byte;
    else if(effectKind===6){
      statusFlags=(value&0x80)!==0?statusFlags&~byte:statusFlags|byte;
      statusFlags&=255;
    }
    else if(effectKind===7){
      const remaining=(actor.hp>>>0)-Math.min(actor.hp>>>0,byte);
      hp=remaining<2?1:remaining;
    }
    else if(effectKind===8){
      const remaining=(actor.mp>>>0)-Math.min(actor.mp>>>0,byte);
      mp=remaining<2?1:remaining;
    }
    return {hp,mp,statusFlags,nativeModifiers:modifiers};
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
  (
    actors:readonly NativeEexActor[],request:NativeAreaEffectRequest,
    width:number,height:number,
    occupancy?:ArrayLike<number>
  ):NativeEexActor[]=>{
    const right=Math.min(width-1,request.right&255);
    const bottom=Math.min(height-1,request.bottom&255);
    const selected:NativeEexActor[]=[];
    for(let y=request.top&255;y<=bottom;y++){
      for(let x=request.left&255;x<=right;x++){
        let actor:NativeEexActor|undefined;
        if(occupancy){
          const occupancySlot=nativeMapOccupancyAt(
            x,y,width,height,occupancy
          );
          actor=occupancySlot===0xff?undefined:
            actors.find(candidate=>candidate.slot===occupancySlot);
        }else{
          actor=actors.find(candidate=>candidate.x===x&&candidate.y===y);
        }
        if(
          actor&&nativeEffectDirectionMatches(
            request.directionFilter,
            actor.selectionClass??actor.direction
          )
        )selected.push(actor);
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

export interface NativeEexScenarioPresentation {
  kind:'single';
  unitId:number;
  mode:number;
  parameter3:number;
  parameter4:number;
  parameter5:number;
}

export interface NativeEexScenarioPresentationArea {
  kind:'area';
  left:number;
  top:number;
  right:number;
  bottom:number;
  relation:number;
  mode:number;
  parameter7:number;
  parameter8:number;
  parameter9:number;
}

export type NativeEexScenarioPresentationResult=
  |{status:1;action:NativeEexScenarioPresentation}
  |{status:1;action:NativeEexScenarioPresentationArea}
  |{status:1;action:{kind:'noop'}}
  |{status:5;action:{kind:'none'}};

/** Original 0x4146D4 opcode 78 scenario-presentation control flow. */
export const nativeEexScenarioPresentationHandler=defineNativeFunction(
  {address:'0x004146D4',name:'FUN_004146d4',evidence:'docs/native-main/pseudocode/004146d4.c'},
  (
    modeValue:number,actorValue:number,
    parameter2:number,parameter3:number,parameter4:number,parameter5:number,
    directionFilter:number,effectKind:number,value:number,_parameter9:number,_parameter10:number,
    predicate:boolean
  ):NativeEexScenarioPresentationResult=>{
    const values=[
      modeValue,actorValue,parameter2,parameter3,parameter4,parameter5,
      directionFilter,effectKind,value,_parameter9,_parameter10
    ];
    for(const index of [2,3,4,5,9,10]){
      if((values[index]!>>>0)===0x80000000){
        return {status:5,action:{kind:'none'}};
      }
    }
    for(const index of [0,1,6,7,8]){
      if((values[index]!&0xffff)===0x8000){
        return {status:5,action:{kind:'none'}};
      }
    }
    if(!predicate)return {status:1,action:{kind:'noop'}};
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    if(mode===0){
      return {status:1,action:{
        kind:'single',unitId:actorValue&0xffff,
        mode:effectKind&255,parameter3:value&0xffff,
        parameter4:_parameter9&255,parameter5:_parameter10&255
      }};
    }
    return {status:1,action:{
      kind:'area',
      left:parameter2&255,top:parameter3&255,
      right:parameter4&255,bottom:parameter5&255,
      relation:directionFilter&255,mode:effectKind&255,
      parameter7:value&0xffff,parameter8:_parameter9&255,
      parameter9:_parameter10&255
    }};
  }
);

export interface NativeEexAreaEffectResult {
  status:1|5;
  action:NativeEexEffectAction;
}

/** Original 0x4150E7 opcode 77 control flow. */
export const nativeEexAreaEffectHandler=defineNativeFunction(
  {
    address:'0x004150E7',
    name:'FUN_004150e7',
    evidence:'docs/native-main/pseudocode/004150e7.c'
  },
  (
    modeValue:number,actorValue:number,
    parameter2:number,x0:number,y0:number,x1:number,y1:number,directionFilter:number,
    optionalEffect:number,_optionalKind:number,mainValue:number,effect7:number,effect8:number,
    predicate:boolean,actorIdsBySlot:readonly (number|undefined)[],currentSlot:number,
    statusClassAtSlot:(slot:number)=>number|undefined=()=>undefined
  ):NativeEexAreaEffectResult=>{
    const values=[
      modeValue,actorValue,parameter2,x0,y0,x1,y1,directionFilter,
      optionalEffect,_optionalKind,mainValue,effect7,effect8
    ];
    for(let index=0;index<values.length;index++){
      const value=values[index]!;
      if([2,3,4,5,6,11,12].includes(index)){
        if((value>>>0)===0x80000000)return{status:5,action:{kind:'none'}};
      }else if((value&0xffff)===0x8000){
        return{status:5,action:{kind:'none'}};
      }
    }
    if(!predicate)return{status:1,action:{kind:'noop'}};
    let mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    let actorId=actorValue&0xffff;
    if(mode===0&&actorId>0x3ff&&actorId<0x403){
      actorId=actorIdsBySlot[currentSlot]??actorId;
    }else if(mode===1){
      mode=0;
      const slot=parameter2&0xffff;
      if(statusClassAtSlot(slot)!==2){
        return{status:1,action:{kind:'noop'}};
      }
      actorId=actorIdsBySlot[slot]??0xffff;
      if(actorId===0xffff)return{status:1,action:{kind:'noop'}};
    }
    if(mode!==0&&mode!==2)return{status:1,action:{kind:'none'}};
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
      append(
        optionalEffect&255,
        optionalKind===0?0:optionalKind===1?3:optionalKind===2?6:3
      );
    }
    if((mainValue&0xffff)!==0xffff)append(6,mainValue);
    if((effect7>>>0)!==0)append(7,effect7);
    if((effect8>>>0)!==0)append(8,effect8);
    if(effects.length===0)return{status:1,action:{kind:'noop'}};
    if(effects.length===1)return{status:1,action:effects[0]!};
    return{status:1,action:{kind:'effects',effects}};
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
export interface NativeMapEffectClearAction {
  kind:'clearEffect';
  identity:number;
}
export type NativeUnitRetirementCommand=
  NativeUnitRetirementAction|NativeUnitRetirementAreaAction|
  NativeMapEffectClearAction|{kind:'none'};

/** Original 0x41311C opcode 49: 0x45A7B7 wraps 0x41744 with actor flag 0x80. */
export const nativeEexActorEffectHandler=defineNativeFunction(
  {address:'0x0041311C',name:'FUN_0041311c',evidence:'docs/native-main/pseudocode/0041311c.c'},
  (
    modeValue:number,actorValue:number,x0:number,y0:number,
    x1:number,y1:number,directionFilter:number,predicate:boolean,
    actorIdsBySlot:readonly (number|undefined)[],currentSlot:number
  ):NativeUnitRetirementCommand|undefined=>{
    if(!predicate){
      return {
        kind:'clearEffect',
        identity:(actorValue&0xffff)|0x1000
      };
    }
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

export interface NativeEexHealAllHost {
  actor(slot:number):NativeRecord;
  maximumHp(slot:number,actor:NativeRecord):number;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x41626A opcode 81: heal every active actor and clear turn flags. */
export const nativeEexHealAllHandler=defineNativeFunction(
  {address:'0x0041626A',name:'FUN_0041626a',evidence:'docs/native-main/pseudocode/0041626a.c'},
  (host:NativeEexHealAllHost):boolean=>{
    for(let slot=0;slot<0x73;slot++){
      const actor=host.actor(slot);
      if(actor.bytes[0x0c]!==2)continue;
      nativeClearActorFlag0d(actor,6);
      nativeClearStatusMask1e(actor,0x1e);
      const maximumHp=host.maximumHp(slot,actor)>>>0;
      nativeClampActorHp(actor,maximumHp,maximumHp);
    }
    host.call('453b13',0x004b4250);
    host.call('44a88a',0x004b3d08);
    return true;
  }
);

export interface NativeVictoryReward {
  amount:number;
  items:Array<{itemId:number;quantity:number}>;
  itemIds:number[];
  allowDrops:boolean;
}

export interface NativeVictoryRewardHost {
  leaderLevel():number;
  itemDefinition(index:number):NativeIndexedRecord;
  presentReward?(
    amount:number,itemIds:readonly number[],allowDrops:boolean
  ):void;
  addMoney(amount:number):void;
  useItem(itemId:number,quantity:number):void;
  markItemDiscovered(index:number):void;
}

export interface NativeVictoryRewardResult {
  status:1|5;
  reward?:NativeVictoryReward;
}

/**
 * Original 0x41688B opcode 89 victory reward.
 *
 * Eight parameter readers supply base money, three item ids, three item
 * quantities and the drop flag. The party leader level contributes
 * `level * 100 + 700`; reward quantities default from the post-presentation
 * level before each item enters through 0x45991B.
 */
export const nativeEexVictoryRewardHandler=defineNativeFunction(
  {
    address:'0x0041688B',
    name:'FUN_0041688b',
    evidence:
      'docs/native-main/pseudocode/0041688b.c; ' +
      'docs/native-main/pseudocode/0045991b.c'
  },
  (
    values:readonly number[],
    host:NativeVictoryRewardHost
  ):NativeVictoryRewardResult=>{
    if(values.length<8)return{status:5};
    for(let index=0;index<8;index++){
      const value=values[index]!;
      if(index===0){
        if((value>>>0)===0x80000000)return{status:5};
      }else if((value&0xffff)===0x8000){
        return{status:5};
      }
    }
    const base=values[0]>>>0;
    const itemIds=[
      (values[1]!&0xffff)===0xffff?0xff:values[1]!&0xff,
      (values[3]!&0xffff)===0xffff?0xff:values[3]!&0xff,
      (values[5]!&0xffff)===0xffff?0xff:values[5]!&0xff
    ];
    const quantities=[
      (values[2]!&0xffff)===0xffff?0:values[2]!&0xff,
      (values[4]!&0xffff)===0xffff?0:values[4]!&0xff,
      (values[6]!&0xffff)===0xffff?0:values[6]!&0xff
    ];
    const allowDrops=(values[7]!&0xffff)!==0;
    const amount=(host.leaderLevel()&0xff)*100+700+base;
    host.presentReward?.(amount,itemIds,allowDrops);
    host.addMoney(amount);

    const level=host.leaderLevel()&0xff;
    const items:Array<{itemId:number;quantity:number}>=[];
    for(let index=0;index<3;index++){
      const itemId=itemIds[index]!;
      if(itemId===0xff)continue;
      const item=host.itemDefinition(itemId);
      let quantity=quantities[index]!;
      if(nativeItemTypeLessTwo(item)&&quantity===0){
        quantity=nativeItemDualFlag(item)
          ?Math.min(9,(level>>2)+1)
          :level<0x24?(level%0x0c>>2)+1:3;
      }
      host.useItem(itemId,quantity&0xff);
      if((item.bytes[0x18]??0)!==0){
        host.markItemDiscovered((itemId+3)&0xff);
      }
      items.push({itemId,quantity:quantity&0xff});
    }
    return{
      status:1,
      reward:{amount,items,itemIds,allowDrops}
    };
  }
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

/**
 * Original 0x4143AE opcode 13. The handler writes common word +2 through
 * 0x42C858, refreshes the mode-2 presentation leaf, and returns status 7.
 */
export const nativeEexTerminateScriptHandler=defineNativeFunction(
  {address:'0x004143AE',name:'FUN_004143ae',evidence:'docs/native-main/pseudocode/004143ae.c'},
  (
    common:NativeRecord,runtimeMode:NativeRecord,
    refreshModeTwo:()=>void
  ):number=>{
    nativeSetRuntimeWord02(common,0,runtimeMode,refreshModeTwo);
    return 7;
  }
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

export interface NativeItemGrant {
  itemId:number;
  quantity:number;
  parameter:number;
  targetSelector:number;
}

export interface NativeItemGrantHost {
  characterDefinition(index:number):NativeIndexedRecord;
  itemDefinition(index:number):NativeIndexedRecord;
}

export interface NativeItemGrantResult {
  status:0|1|5;
  grant?:NativeItemGrant;
  branch?:'inventory'|'battle-runtime';
  discoveredIndex?:number;
}

/**
 * Original 0x4143C2 opcode 61 item branch.
 *
 * The four parameter readers are tags 0x17, 0x49, 0x26 and 2. The last value
 * is forwarded unchanged to the battle item-use controller; it is not a
 * predicate. Inventory insertion and runtime use are separate native branches
 * selected by 0x40B922.
 */
export const nativeEexItemGrantHandler=defineNativeFunction(
  {
    address:'0x004143C2',
    name:'FUN_004143c2',
    evidence:
      'docs/native-main/pseudocode/004143c2.c; ' +
      'docs/native-main/pseudocode/0045991b.c'
  },
  (
    itemIdValue:number,
    quantityValue:number,
    parameterValue:number,
    targetSelectorValue:number,
    runtimeModeThree:boolean,
    host:NativeItemGrantHost
  ):NativeItemGrantResult=>{
    if(
      (itemIdValue&0xffff)===0x8000
      ||(quantityValue&0xffff)===0x8000
      ||(parameterValue&0xffff)===0x8000
      ||(targetSelectorValue&0xffff)===0x8000
    )return{status:5};
    const itemId=itemIdValue&0xffff;
    if(itemId===0xffff||itemId>0x67)return{status:0};
    const item=host.itemDefinition(itemId);
    let quantity=(quantityValue&0xffff)===0xffff
      ?0:quantityValue&255;
    if(nativeItemTypeLessTwo(item)&&quantity===0){
      const average=nativeItemThresholdAverage40c14f({
        itemDefinition:index=>host.characterDefinition(index)
      });
      quantity=nativeItemDualFlag(item)
        ?Math.min(9,(average>>2)+1)
        :average<0x24?(average%0x0c>>2)+1:3;
    }
    const parameter=(parameterValue&0xffff)===0xffff
      ?0:parameterValue&0xffff;
    return{
      status:1,
      grant:{itemId,quantity,parameter,targetSelector:targetSelectorValue&0xffff},
      branch:runtimeModeThree?'battle-runtime':'inventory',
      ...(item.bytes[0x18]===0?{}:{
        discoveredIndex:(itemId+3)&0xff
      })
    };
  }
);
