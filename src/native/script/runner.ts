import {dialogueParameter,type NativeDialogueSegment} from './dialogue';
import {decodeEexText,type EexCommand} from './eex';
import {defineNativeFunction} from '../registry';
import {
  nativeEexActorEffectHandler,nativeEexAreaEffectHandler,nativeEexAreaEffectHandler83,
  nativeEexBattleCleanupHandler,nativeEexBattleStateTwoHandler,
  nativeEexBattleTextHandler,nativeEexControlEightHandler,nativeEexControlTwoHandler,
  nativeEexHealAllHandler,
  nativeEexDefeatStateHandler,nativeEexItemGrantHandler,
  nativeEexMapEffectHandler,nativeEexResetFieldHandler,nativeEexScenarioPresentationHandler,
  nativeEexTerminateScriptHandler,nativeEexTextMessageHandler,nativeEexVictoryRewardHandler,
  nativeSelectAreaEffectActors,
  type NativeEexActor,type NativeEexEffectAction,type NativeEexHealAllHost,
  type NativeUnitRetirementCommand,
  type NativeEexScenarioPresentation,type NativeEexScenarioPresentationArea
} from './handlers';
import {
  nativeEexTerrainCommand,type NativeTerrainCommand
} from './terrainCommands';
import {
  nativeEexCameraCommand,type NativeCameraRectangleCommand
} from './cameraCommands';
import {nativeEexTurnLimitCommand} from './turnLimitCommand';
import {nativeEexRenderModeCommand} from './renderModeCommand';
import {
  nativeDuelBegin,nativeDuelControl,nativeDuelEnd,nativeDuelFlush,nativeDuelLine,
  nativeDuelPose,nativeDuelSelect,nativeDuelStep,nativeDuelText,
  type NativeDuelCommand,type NativeDuelResult
} from './duelHandlers';
import {nativeEexActorMoveCommand} from './actorMoveCommand';
import {
  nativeEexAlternateTextHandler,nativeEexClearBattleFlagHandler,nativeEexCursorHandler,
  nativeEexFlushPresentationHandler,nativeEexModeNineHandler,
  nativeEexUnitVisibilityHandler,
  type NativeBattleActorIdentity
} from './additionalHandlers';
import {nativeEexLevelGrowthTarget} from './levelGrowthCommand';
import {
  nativeEexActorSelectionHandler,nativeEexFlagHandler,nativeEexMusicHandler,
  nativeEexScriptModeHandler,nativeEexSoundHandler,nativeEexTerrainHandler,
  nativeEexWaitHandler
} from './eexCommandHandlers';
import {
  nativeEexBattleTextAltHandler,nativeEexClearInterpreterTableHandler,
  nativeEexClearPresentationHandler,
  nativeEexConditionalTextHandler,nativeEexPositionedTextHandler,
  nativeEexSceneModeRefreshHandler,nativeEexSceneRefreshHandler,
  nativeEexScenarioTextHandler
} from './eexExtendedHandlers';
import {
  nativeEexActorClassHandler,nativeEexConfigByte04Handler,
  nativeEexConfigByte11Handler,nativeEexConfigTextHandler,
  nativeEexSceneModeHandler,
  nativeEexRuntimeOptionHandler,
  nativeEexActorActionHandler,nativeEexFlashActorHandler,nativeEexUiParameterHandler,
  nativeEexOrientationHandler,
  nativeEexMapObjectHandler,
  nativeEexActorTextHandler,nativeEexActorValueAltHandler,nativeEexActorValueHandler,
  nativeEexCharacterByteHandler,nativeEexCharacterFlagHandler,
  nativeEexCharacterValueAltHandler,nativeEexCharacterValueHandler,
  type NativeMapObjectCommand
} from './eexAdvancedHandlers';
import {
  nativeEexPreapply69Handler,nativeEexPreapply70Handler,
  nativeEexPreapply71Handler,nativeEexPreapply72Handler,
  nativeEexItemSlotHandler,nativeEexMapSceneHandler,nativeEexPartySetupHandler,
  nativeEexSceneSwitchHandler,
  type NativeActorSetupRecord,type NativePreapply69State,
  type NativePreapply70State,type NativeSceneSwitchCommand
} from './eexRemainingHandlers';

export interface EexEventHost {
  evaluate(condition:EexCommand):boolean;
  actorIdAtSlot(slot:number):number|undefined;
  actorStatusClassAtSlot?(slot:number):number|undefined;
  actorIdentities?():NativeBattleActorIdentity[];
  characterDefinition?(index:number):{bytes:Uint8Array};
  itemDefinition?(index:number):{bytes:Uint8Array};
  actorSetupRecords?():readonly NativeActorSetupRecord[];
  preapply69State?():NativePreapply69State;
  preapply70State?():NativePreapply70State;
  actorsForEex():NativeEexActor[];
  occupancyAt?(x:number,y:number):number|undefined;
  currentActorSlot():number;
  mapSize():{width:number;height:number};
  showActor(unitId:number):Promise<void>;
  showActorByIndex(
    actorIndex:number,modeOne?:NativeEexAppearanceModeOnePlacement
  ):Promise<void>;
  applyScenarioPresentation?(
    action:NativeEexScenarioPresentation|NativeEexScenarioPresentationArea
  ):boolean;
  showBattleText(anchorId:number,speakerId:number,text:string):Promise<void>;
  applyEffect(actorId:number,effectKind:number,value:number):void;
  actorEffect(actorId:number,operation:number,value:number):Promise<void>;
  retireUnit?(actorId:number,param1:number,param2:number):Promise<void>;
  retireArea?(command:NativeUnitRetirementCommand):Promise<void>;
  resetBattlefield():Promise<void>;
  prepareMcall(index:number):Promise<void>;
  playPreparedMcall(x:number,y:number,focus:boolean):Promise<void>;
  setMusic(track:number):Promise<void>;
  healAll():void;
  healAllNativeHost?():NativeEexHealAllHost;
  applyVictoryReward(reward:{amount:number;items:number[];allowDrops:boolean}):void;
  leaderLevel?():number;
  presentVictoryReward?(
    amount:number,itemIds:readonly number[],allowDrops:boolean
  ):void;
  finishBattle():Promise<void>;
  terminateScript?():number;
  setBattleState(state:number):void;
  grantItem(itemId:number,quantity:number,parameter:number,count?:number):void;
  runtimeModeIsThree?():boolean;
  resetSceneConfiguration?():void;
  useItem?(
    itemId:number,quantity:number,parameter:number,targetSelector:number
  ):void;
  markItemDiscovered?(index:number):void;
  dialogue(line:NativeDialogueSegment):Promise<void>;
  choose?(text:string,defaultChoice:number):Promise<number>;
  orient(
    actorId:number,targetId:number,direction:number,
    refreshTransition:boolean,showSetup:boolean,showCompletion:boolean
  ):Promise<void>;
  moveActor(actorId:number,x:number,y:number,direction:number):Promise<void>;
  placeActor?(actorId:number,x:number,y:number,direction:number):Promise<void>;
  traceMoveTarget?(
    offset:number,values:readonly number[],runtimeModeThree:boolean,
    followingOpcode:number,result:NativeEexMoveResult
  ):void;
  setTerrain(x:number,y:number,variant:number,modeA:number,modeB:number):Promise<void>;
  applyTerrainCommand?(command:NativeTerrainCommand):void;
  applyCameraCommand?(command:NativeCameraRectangleCommand):Promise<void>;
  applyTurnLimit?(mode:number,value:number):boolean;
  playScriptSound?(id:number,mode:number):void;
  applyRenderMode?(mode:number):void;
  applyScenarioConfigCommand?(
    mode:number,operation:number,value:number
  ):boolean|Promise<boolean>;
  applyPartySelectionCommand?(values:readonly number[]):boolean;
  setActorVisibilityByUnitId?(unitId:number,visible:boolean):void;
  flushPresentation?():void;
  clearPresentation?():void;
  traceCommand?(command:EexCommand):void;
  setMenuCursor?(x:number,y:number):void;
  cleanupDefeatedActors?():void;
  clearBattleFlag10?():void;
  setScriptMode?(value:number):void;
  applyScriptModeCommand?(value:number):{status:1|5;mode?:number};
  applyLevelGrowthCommand?(
    unitId:number,levels:number,runtimeModeThree:boolean
  ):boolean;
  selectActor?(unitId:number):void;
  dismissStoryActor?(unitId:number):Promise<boolean>;
  applyUiParameter?(value:number):Promise<void>|void;
  setActorClassByUnitId?(unitId:number,classId:number):void;
  applyPartySetupCommand?(command:NonNullable<ReturnType<typeof nativeEexPartySetupHandler>['command']>):boolean;
  clearInterpreterTable?():Uint32Array|undefined;
  applyMapSceneCommand?(
    command:NonNullable<ReturnType<typeof nativeEexMapSceneHandler>['command']>
  ):boolean;
  applyMapObjectCommand?(command:NativeMapObjectCommand):boolean;
  applySceneOptionCommand?(value:number):Promise<boolean>|boolean;
  spawnMapEffect?(
    identity:number,x:number,y:number,fourth:number,
    facing:number,subtype:number
  ):Promise<void>;
  applyNativeEffectTarget?(
    identity:number,x:number,y:number,direction:number
  ):Promise<void>;
  waitMapEffectTarget?(identity:number):Promise<void>;
  clearMapEffect?(identity:number):boolean|Promise<boolean>;
  createStoryActor?(
    unitId:number,x:number,y:number
  ):boolean|Promise<boolean>;
  moveStoryActor?(unitId:number,x:number,y:number):Promise<boolean>;
  drawStoryActorText?(
    text:Uint8Array,first:number,second:number,third:number
  ):Promise<boolean>;
  effectDispatchTable?(key:number,second:number):{
    table:Parameters<typeof nativeEexCharacterValueAltHandler>[2];
    resourceDefinitions:Uint8Array;
    commit:()=>void;
  }|undefined;
  setCharacterByteValue?(unitId:number,value:number):boolean;
  applyCharacterFlagCommand?(
    command:NonNullable<ReturnType<typeof nativeEexCharacterFlagHandler>['command']>
  ):boolean;
  applyItemSlotCommand?(
    command:NonNullable<ReturnType<typeof nativeEexItemSlotHandler>['command']>
  ):boolean;
  setConfigByte?(index:number,value:number):void;
  setConfigText?(index:number,text:string):void;
  duelCommand?(command:NativeDuelCommand):Promise<void>;
  actorAction(actorId:number,action:number,waitBefore:boolean,waitAfter:boolean):Promise<void>;
  flashActor(unitId:number):Promise<void>;
  showMessage(text:string):Promise<void>;
  setStoryHeaderText?(surface:'map'|'turn',text:string):void;
  beginBattleTransition():Promise<void>;
  acceptPreappliedScenarioSetup?(opcode:number,values:readonly number[]):boolean;
  applyScenarioCommand?(
    command:NativeSceneSwitchCommand
  ):Promise<boolean>|boolean;
  setScenarioText?(text:string):void;
  setRenderMode?(mode:number):void;
  fadeTransition?():Promise<void>;
  setScriptFlag(index:number,value:number):void;
  setEexChoice?(choice:number):void;
  setRuntimeOption?(value:number):void;
  wait(ticks:number):Promise<void>;
}

export interface EexRunResult {
  unsupported:number[];completed:boolean;status?:number;nextIndex?:number;
}
export interface EexRunOptions {continueAfterStatusTwo?:boolean;}

async function applyNativeEffect(action:NativeEexEffectAction,host:EexEventHost){
  if(action.kind==='single')host.applyEffect(action.actorId,action.effectKind,action.value);
  else if(action.kind==='effects'){
    for(const effect of action.effects)await applyNativeEffect(effect,host);
  }
  else if(action.kind==='area'){
    const size=host.mapSize();
    const occupancy=host.occupancyAt
      ?Array.from({length:size.width*size.height},(_,index)=>
        host.occupancyAt!(index%size.width,Math.floor(index/size.width))??0xff
      )
      :undefined;
    for(const actor of nativeSelectAreaEffectActors(
      host.actorsForEex(),action.request,size.width,size.height,occupancy
    )){
      host.applyEffect(actor.unitId,action.request.effectKind,action.request.value);
    }
  }
}

async function applyDuelResult(
  result:NativeDuelResult,host:EexEventHost
):Promise<boolean>{
  if(result.status===5)return true;
  if(result.status===1&&result.command&&host.duelCommand)await host.duelCommand(result.command);
  return false;
}

export type NativeEexAppearanceModeOneCall =
  | {
      address:'442b03';actorSlot:number;x:number;y:number;
      presentationFlag:number;skipFlag:number;
    }
  | {address:'47467a';soundId:number;mode:1}
  | {address:'45503f';viewAddress:number;x:number;y:number}
  | {address:'43fcc9';actorSlot:number}
  | {address:'44a88a';mapAddress:number}
  | {address:'403340';timerAddress:number;ticks:number;waitTicks:number}
  | {address:'42c4e0'};

export interface NativeEexAppearanceModeOnePlacement {
  x:number;
  y:number;
  presentationFlag:number;
  calls:readonly NativeEexAppearanceModeOneCall[];
}

export type EexAppearanceAction={
  kind:'actor-id'|'actor-index'|'none';value:number;status?:5;
  modeOne?:NativeEexAppearanceModeOnePlacement;
};

export interface NativeEexAppearanceContext {
  statusClassAtSlot(slot:number):number|undefined;
  recordAtSlot(slot:number):{bytes:Uint8Array}|undefined;
}

export interface NativeEexChoiceOptions {
  status:1|5;
  options:string[];
  labels:string[];
  defaultChoice?:number;
}

/**
 * Original 0x411DB9 choice-list normalization.
 *
 * 0x4179A5 copies CP936 bytes until a NUL or the `\n&` speaker marker. The
 * handler adds ASCII `1.` through `3.` labels, consumes at most three lines,
 * calls 0x42DE12, and writes `selection + 1` through 0x4184EB at +0x2038.
 */
export const nativeEexChoiceOptions=defineNativeFunction(
  {
    address:'0x00411DB9',
    name:'FUN_00411db9',
    evidence:'docs/native-main/pseudocode/00411db9.c'
  },
  (text:number|Uint8Array|string,defaultChoice:number):NativeEexChoiceOptions=>{
    if(typeof text==='number')return{status:5,options:[],labels:[]};
    const source=typeof text==='string'?text:new TextDecoder('gbk').decode(text);
    const marker=source.indexOf('\n&');
    const visible=marker===-1?source:source.slice(0,marker);
    const options=visible.split(/\r?\n/).filter(Boolean).slice(0,3);
    return {
      status:1,
      options,
      labels:options.map((option,index)=>`${index+1}.${option}`),
      defaultChoice:(defaultChoice&0xffff)===0xffff
        ?undefined
        :defaultChoice&0xff
    };
  }
);

async function evaluateEexCondition(
  condition:EexCommand,
  host:EexEventHost
):Promise<boolean>{
  if(condition.opcode!==18||!host.choose)return host.evaluate(condition);
  const text=condition.parameters[0]?.value;
  if(typeof text==='number')return host.evaluate(condition);
  const choice=nativeEexChoiceOptions(
    text,
    Number(condition.parameters[1]?.value??0xffff)
  );
  if(choice.status===5)return host.evaluate(condition);
  const selected=await host.choose(
    // 0x411DB9 clears the low word when EEX tag 2 is 0xffff, then calls
    // 0x42DE12 with zero; 0xffff is not forwarded as the panel default.
    choice.options.join('\n'),choice.defaultChoice??0
  );
  host.setEexChoice?.(selected);
  return true;
}

/**
 * Original 0x414F42. Parameters are mode, tag-2 value, and tag-4 value.
 * Mode 0 uses the tag-2 actor id. Mode 1 ignores tag 2 and uses tag 4 as the
 * battle actor index.
 */
export const nativeEexAppearance=defineNativeFunction(
  {
    address:'0x00414F42',
    name:'FUN_00414f42',
    evidence:'docs/native-main/pseudocode/00414f42.c'
  },
  (
    modeValue:number,actorValue:number,actorIndexValue:number,
    predicate:boolean|(()=>boolean),context?:NativeEexAppearanceContext
  ):EexAppearanceAction=>{
    if((modeValue&0xffff)===0x8000||(actorValue&0xffff)===0x8000
      ||(actorIndexValue>>>0)===0x80000000){
      return {kind:'none',value:0,status:5};
    }
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    if(!(typeof predicate==='function'?predicate():predicate)){
      return {kind:'none',value:0};
    }
    if(mode===0)return {kind:'actor-id',value:actorValue&0xffff};
    if(mode===1&&(actorIndexValue>>>0)<15){
      const index=actorIndexValue>>>0;
      if(!context)return {kind:'actor-index',value:index};
      if(context.statusClassAtSlot(index)!==1){
        return {kind:'none',value:0};
      }
      const record=context.recordAtSlot(index);
      if(!record||record.bytes.length<12){
        throw new RangeError(`Native EEX appearance record ${index} is missing`);
      }
      return {
        kind:'actor-index',value:index,
        modeOne:{
          x:record.bytes[4]!,
          y:record.bytes[5]!,
          presentationFlag:(
            record.bytes[8]!|(record.bytes[9]!<<8)
            |(record.bytes[10]!<<16)|(record.bytes[11]!<<24)
          )&8,
          calls:[
            {address:'442b03',actorSlot:index,x:record.bytes[4]!,
              y:record.bytes[5]!,presentationFlag:(
                record.bytes[8]!|(record.bytes[9]!<<8)
                |(record.bytes[10]!<<16)|(record.bytes[11]!<<24)
              )&8,skipFlag:0},
            {address:'47467a',soundId:0x0f,mode:1},
            {address:'45503f',viewAddress:0x004b4250,
              x:record.bytes[4]!,y:record.bytes[5]!},
            {address:'43fcc9',actorSlot:index},
            {address:'44a88a',mapAddress:0x004b3d08},
            {address:'403340',timerAddress:0x004b1b18,ticks:4,waitTicks:4},
            {address:'42c4e0'}
          ]
        }
      };
    }
    // Native mode 1 values outside the primary actor table still return 1,
    // but intentionally perform no actor transition.
    return {kind:'none',value:0};
  }
);

export type EexMoveAction =
  | {kind:'actor';actorId:number;x:number;y:number;direction:number;slot?:number}
  | {
      kind:'map-effect';identity:number;x:number;y:number;
      direction:number;resetScene:boolean;
    }
  | {kind:'none'};

export interface NativeEexMoveResult {
  status:0|1|2|5;
  action:EexMoveAction;
}

/**
 * Original 0x4132D4 target selection. The movement itself is performed by
 * 0x459487; this function preserves the handler's target-resolution branch.
 */
export const nativeEexMoveTarget=defineNativeFunction(
  {
    address:'0x004132D4',
    name:'FUN_004132d4',
    evidence:'docs/reverse-engineering/eex-opcode48-50-semantics.md'
  },
  (
    modeValue:number,actorValue:number,actorIndexValue:number,
    xValue:number,yValue:number,directionValue:number,
    runtimeModeThree:boolean,followingOpcode:number,
    actorIdsBySlot:readonly (number|undefined)[],
    statusClassAtSlot:(slot:number)=>number|undefined=()=>undefined
  ):NativeEexMoveResult=>{
    const values=[modeValue,actorValue,actorIndexValue,xValue,yValue,directionValue];
    for(let index=0;index<values.length;index++){
      if([2,3,4].includes(index)){
        if((values[index]!>>>0)===0x80000000){
          return{status:5,action:{kind:'none'}};
        }
      }else if((values[index]!&0xffff)===0x8000){
        return{status:5,action:{kind:'none'}};
      }
    }
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    const actorId=actorValue&0xffff;
    const x=xValue&0xff,y=yValue&0xff,direction=directionValue>>>0;
    if(!runtimeModeThree){
      return{
        status:followingOpcode===0x32?1:2,
        action:{
          kind:'map-effect',identity:(actorId|0x1000)>>>0,x,y,direction,
          resetScene:followingOpcode===0x32
        }
      };
    }
    let target=0xffff,slot:number|undefined;
    if(mode===0){
      target=actorId;
    }else if(mode===1){
      slot=actorIndexValue&0xffff;
      if(slot<15&&statusClassAtSlot(slot)===2){
        target=actorIdsBySlot[slot]??0xffff;
      }
    }
    if(target===0xffff)return{status:0,action:{kind:'none'}};
    return{
      status:1,
      action:{kind:'actor',actorId:target,x,y,direction,...(slot===undefined?{}:{slot})}
    };
  }
);

/** Control flow of 0x4109EF for the command subset recovered for S00. */
export async function runEexProgram(
  commands:EexCommand[],host:EexEventHost,options:EexRunOptions={}
):Promise<EexRunResult>{
  const unsupported:number[]=[];
  let previousConditionalMatched:boolean|undefined;
  for(let index=0;index<commands.length;index++){
    const command=commands[index]!;
    host.traceCommand?.(command);
    switch(command.opcode){
      case 0:return {unsupported,completed:true};
      case 1:{
        if(!command.condition||!command.body)throw new Error('Malformed EEX conditional node');
        const isElse=command.condition.opcode===3
          &&previousConditionalMatched!==undefined;
        const matched=isElse
          ?!previousConditionalMatched
          :await evaluateEexCondition(command.condition,host);
        previousConditionalMatched=isElse?undefined:matched;
        if(matched){
          const nested=await runEexProgram(command.body,host,options);
          unsupported.push(...nested.unsupported);
          if(nested.status!==undefined)return {unsupported,completed:true,status:nested.status};
        }
        break;
      }
      case 2:break;
      case 6:{
        const result=nativeEexPartySetupHandler(
          command.parameters.map(parameter=>Number(parameter.value))
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.command
          &&!host.applyPartySetupCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 8:{
        const value=Number(command.parameters[0]?.value??0);
        const result=host.applyScriptModeCommand?.(value)
          ?? ((value&0xffff)===0x8000
            ?{status:5 as const}
            :{status:1 as const,mode:value&0xffff});
        if(result.status===5){
          unsupported.push(command.opcode);
          break;
        }
        if(result.mode!==undefined)host.setScriptMode?.(result.mode);
        break;
      }
      case 11:{
        const result=nativeEexFlagHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        );
        if(result.status===5)unsupported.push(command.opcode);
        if(result.index!==undefined&&result.value!==undefined){
          host.setScriptFlag(result.index,result.value);
        }
        break;
      }
      case 10:{
        const table=host.clearInterpreterTable?.();
        if(!table)unsupported.push(command.opcode);
        else nativeEexClearInterpreterTableHandler(table);
        break;
      }
      case 12:return {unsupported,completed:true,status:nativeEexControlEightHandler()};
      case 13:
        {
          const status=host.terminateScript?.()??7;
          await host.finishBattle();
          return {unsupported,completed:true,status};
        }
      case 14:{
        const result=nativeEexDefeatStateHandler(
          host.runtimeModeIsThree?.()??false
        );
        if(result.state!==undefined)host.setBattleState(result.state);
        break;
      }
      case 15:{
        const result=nativeEexSceneModeHandler(
          Number(command.parameters[0]?.value)
        );
        if(result.status===5||(result.status===1
          &&!await host.applySceneOptionCommand?.(result.mode!))){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 20:
        for(const line of dialogueParameter(command.parameters))await host.dialogue(line);
        break;
      case 21:{
        const text=decodeEexText(command.parameters[2]?.value??new Uint8Array());
        const active=host.actorsForEex().map(actor=>actor.unitId);
        const action=nativeEexBattleTextHandler(
          Number(command.parameters[0]?.value),Number(command.parameters[1]?.value),text,
          host.runtimeModeIsThree?.()??false,active
        );
        if(action)await host.showBattleText(action.anchorId,action.speakerId,action.text);
        break;
      }
      case 22:{
        const result=nativeEexPositionedTextHandler(command.parameters[0]?.value??0);
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 23:{
        const result=nativeEexAlternateTextHandler(command.parameters[0]?.value??0);
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.text){
          // 0x413AB4 -> 0x40BB78 copies DAT_004B0758, redraws surface 0x13
          // through 0x476612, then reaches the presentation pump.
          host.setStoryHeaderText?.('turn',decodeEexText(result.text));
          host.flushPresentation?.();
        }
        break;
      }
      case 24:{
        const result=nativeEexBattleTextAltHandler(command.parameters[0]?.value??0);
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.text){
          // 0x413B07 -> 0x40BB48 copies DAT_004A1128, redraws surface 0x12
          // through 0x47650F, then reaches the presentation pump.
          host.setStoryHeaderText?.('map',decodeEexText(result.text));
          host.flushPresentation?.();
        }
        break;
      }
      case 9:{
        const result=nativeEexWaitHandler(Number(command.parameters[0]?.value??0));
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.ticks!==undefined)await host.wait(result.ticks);
        break;
      }
      case 16:
        nativeEexSceneRefreshHandler();
        await host.beginBattleTransition();
        // 0x41590D returns 1 to the scene dispatcher. The captured S00 trace
        // starts 0x44D427 from here and does not execute the remaining commands
        // in the completed battle branch.
        return {unsupported,completed:true,status:16};
      case 17:{
        const result=nativeEexModeNineHandler(Number(command.parameters[0]?.value??0));
        if(result.status===9){
          host.setScriptMode?.(result.configByte4);
          return {unsupported,completed:true,status:9};
        }
        break;
      }
      case 18:{
        const text=command.parameters[0]?.value;
        if(typeof text==='number'||!host.choose)unsupported.push(command.opcode);
        else{
          const choice=nativeEexChoiceOptions(
            text,
            Number(command.parameters[1]?.value??0xffff)
          );
          if(choice.status===5)unsupported.push(command.opcode);
          else{
            const selected=await host.choose(
              choice.options.join('\n'),choice.defaultChoice??0
            );
            host.setEexChoice?.(selected);
          }
        }
        break;
      }
      case 26:{
        const result=nativeEexConditionalTextHandler(
          command.parameters.find(parameter=>parameter.tag===5)?.value??0,
          host.runtimeModeIsThree?.()??false
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 27:{
        const result=nativeEexUnitVisibilityHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          host.runtimeModeIsThree?.()??false,
          host.actorIdentities?.()??[]
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.command)host.setActorVisibilityByUnitId?.(
          result.command.unitId,result.command.visible
        );
        break;
      }
      case 29:
        nativeEexFlushPresentationHandler();
        host.flushPresentation?.();
        break;
      case 31:{
        const result=nativeEexCursorHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.command)host.setMenuCursor?.(result.command.x,result.command.y);
        break;
      }
      case 25:{
        const result=nativeEexScenarioTextHandler(command.parameters[0]?.value??0);
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.text&&host.setScenarioText)host.setScenarioText(decodeEexText(result.text));
        else if(!host.setScenarioText)unsupported.push(command.opcode);
        break;
      }
      case 28:
        nativeEexSceneModeRefreshHandler();
        if(host.fadeTransition)await host.fadeTransition();
        else unsupported.push(command.opcode);
        break;
      case 47:
        nativeEexClearPresentationHandler();
        host.clearPresentation?.();
        host.flushPresentation?.();
        break;
      case 30:
        if(options.continueAfterStatusTwo)break;
        return {
          unsupported,completed:true,status:nativeEexControlTwoHandler(),
          nextIndex:index+1
        };
      case 32:{
        const value=Number(command.parameters[0]?.value??0);
        host.applyRenderMode?.(value);
        if(!host.applyRenderMode)unsupported.push(command.opcode);
        break;
      }
      case 39:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexSceneSwitchHandler(values);
        let applied=false;
        if(result.status===2&&result.command){
          applied=Boolean(await host.applyScenarioCommand?.(result.command));
        }
        if(result.status!==2||!result.command
          ||!applied){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 40:{
        const result=nativeEexRuntimeOptionHandler(
          Number(command.parameters[0]?.value??0)
        );
        if(result.status===5||!host.setRuntimeOption){
          unsupported.push(command.opcode);
        }else if(result.value!==undefined){
          host.setRuntimeOption(result.value);
        }
        break;
      }
      case 33:{
        const result=nativeEexTerrainHandler(
          command.parameters.map(parameter=>Number(parameter.value)),
          host.runtimeModeIsThree?.()??false
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.command)await host.setTerrain(
          result.command.x,result.command.y,result.command.variant,
          result.command.modeA,result.command.modeB
        );
        break;
      }
      case 34:{
        const result=nativeEexUiParameterHandler(Number(command.parameters[0]?.value??0));
        if(result.status===5||!host.applyUiParameter)unsupported.push(command.opcode);
        else if(result.value!==undefined)await host.applyUiParameter(result.value);
        break;
      }
      case 35:{
        const result=nativeEexSoundHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        );
        if(result.id===undefined||result.mode===undefined)unsupported.push(command.opcode);
        else host.playScriptSound?.(result.id,result.mode);
        break;
      }
      case 36:{
        const result=nativeEexMusicHandler(Number(command.parameters[0]?.value??0));
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.track!==undefined)await host.setMusic(result.track);
        break;
      }
      case 43:{
        const result=nativeEexActorSelectionHandler(Number(command.parameters[0]?.value??0));
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.dismissUnitId!==undefined
          &&!await host.dismissStoryActor?.(result.dismissUnitId)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 41:
      case 42:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=command.opcode===41
          ?nativeEexActorValueHandler(values[0],values[1],values[2])
          :nativeEexActorValueAltHandler(values[0],values[1],values[2]);
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.command){
          if(command.opcode===41){
            if(!await host.createStoryActor?.(
              result.command.unitId,result.command.first,result.command.second
            ))unsupported.push(command.opcode);
          }else if(!await host.moveStoryActor?.(
            result.command.unitId,result.command.first,result.command.second
          )){
            unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 44:{
        const values=command.parameters;
        const result=nativeEexActorTextHandler(
          values[0]?.value??0,Number(values[1]?.value??0),
          Number(values[2]?.value??0),Number(values[3]?.value??0)
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.command){
          if(!await host.drawStoryActorText?.(
            result.command.text,result.command.first,result.command.second,
            result.command.third
          ))unsupported.push(command.opcode);
        }
        break;
      }
      case 48:{
        const result=nativeEexMapSceneHandler(
          command.parameters.map(parameter=>Number(parameter.value))
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.command){
          if(host.runtimeModeIsThree?.()??false){
            if(!host.applyMapSceneCommand?.(result.command)){
              unsupported.push(command.opcode);
            }
          }else if(host.spawnMapEffect){
            await host.spawnMapEffect(
              result.command.mode,result.command.x,result.command.y,0,
              result.command.first,result.command.second
            );
          }else{
            unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 49:{
        const action=nativeEexActorEffectHandler(
          Number(command.parameters[0]?.value),Number(command.parameters[1]?.value),
          Number(command.parameters[2]?.value),Number(command.parameters[3]?.value),
          Number(command.parameters[4]?.value),Number(command.parameters[5]?.value),
          Number(command.parameters[6]?.value),
          host.runtimeModeIsThree?.()??false,
          Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot)),host.currentActorSlot()
        );
        if(action?.kind==='single')await host.retireUnit?.(
          action.actorId,action.param1,action.param2
        );
        else if(action?.kind==='area')await host.retireArea?.(action);
        else if(action?.kind==='clearEffect'&&!await host.clearMapEffect?.(
          action.identity
        ))unsupported.push(command.opcode);
        break;
      }
      case 50:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const actorIds=Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot));
        const runtimeModeThree=host.runtimeModeIsThree?.()??false;
        // 0x4132D4 reads the interpreter word through 0x418C00 after
        // 0x4183F7 consumes this instruction's parameters. The parser has
        // already split those bytes, so the following instruction is that
        // exact cursor word.
        const followingOpcode=commands[index+1]?.opcode??0;
        const result=nativeEexMoveTarget(
          values[0],values[1],values[2],values[3],values[4],values[5],
          runtimeModeThree,followingOpcode,actorIds,
          slot=>host.actorStatusClassAtSlot?.(slot)
        );
        host.traceMoveTarget?.(
          command.offset,values,runtimeModeThree,followingOpcode,result
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.action.kind==='actor'){
          await host.moveActor(
            result.action.actorId,result.action.x,result.action.y,
            result.action.direction
          );
        }else if(result.action.kind==='map-effect'){
          if(host.applyNativeEffectTarget){
            await host.applyNativeEffectTarget(
              result.action.identity,result.action.x,
              result.action.y,result.action.direction
            );
            if(result.status===2&&host.waitMapEffectTarget){
              await host.waitMapEffectTarget(result.action.identity);
            }
          }else unsupported.push(command.opcode);
          if(result.action.resetScene){
            if(host.resetSceneConfiguration)host.resetSceneConfiguration();
            else unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 51:{
        const unit=Number(command.parameters[0]?.value??0);
        const field=Number(command.parameters[1]?.value??0);
        const value=Number(command.parameters[2]?.value??0);
        const context=host.effectDispatchTable?.(unit,field);
        if(!context){unsupported.push(command.opcode);break;}
        nativeEexCharacterValueHandler(
          unit,field,value,
          context.table,context.resourceDefinitions,context.commit
        );
        break;
      }
      case 52:{
        const key=Number(command.parameters[0]?.value??0);
        const second=Number(command.parameters[1]?.value??0);
        const context=host.effectDispatchTable?.(key,second);
        if(!context){unsupported.push(command.opcode);break;}
        const result=nativeEexCharacterValueAltHandler(
          key,second,
          context.table,context.resourceDefinitions,context.commit
        );
        if(result.status===5)unsupported.push(command.opcode);
        break;
      }
      case 53:{
        const result=nativeEexCharacterByteHandler(
          Number(command.parameters[0]?.value??0),
          Number(command.parameters[1]?.value??0)
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.unitId!==undefined&&result.value!==undefined
          &&!host.setCharacterByteValue?.(result.unitId,result.value)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 58:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!await host.applyScenarioConfigCommand?.(
          values[0],values[1],values[2]
        )){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 57:{
        const runtimeModeThree=host.runtimeModeIsThree?.()??false;
        const target=nativeEexLevelGrowthTarget(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          runtimeModeThree,
          host.actorIdAtSlot(host.currentActorSlot())??0xffff
        );
        if(target.status===5)unsupported.push(command.opcode);
        else if(target.unitId!==undefined&&target.levels!==undefined
          &&!host.applyLevelGrowthCommand?.(
            target.unitId,target.levels,runtimeModeThree
          )){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 59:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexCharacterFlagHandler(
          values[0],values[1],values[2],
          host.runtimeModeIsThree?.()??false
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.command
          &&!host.applyCharacterFlagCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 61:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexItemGrantHandler(
          values[0],values[1],values[2],values[3],
          host.runtimeModeIsThree?.()??false,
          {
            characterDefinition:index=>
              host.characterDefinition?.(index)??{bytes:new Uint8Array(0x48)},
            itemDefinition:index=>
              host.itemDefinition?.(index)??{bytes:new Uint8Array(0x19)}
          }
        );
        if(result.status===1&&result.grant&&result.branch){
          if(result.branch==='inventory'){
            host.grantItem(
              result.grant.itemId,result.grant.quantity,result.grant.parameter
            );
          }else if(host.useItem){
            host.useItem(
              result.grant.itemId,result.grant.quantity,
              result.grant.parameter,result.grant.targetSelector
            );
          }else unsupported.push(command.opcode);
          if(result.discoveredIndex!==undefined){
            if(host.markItemDiscovered)host.markItemDiscovered(result.discoveredIndex);
            else unsupported.push(command.opcode);
          }
        }
        else if(result.status===5)unsupported.push(command.opcode);
        break;
      }
      case 62:{
        const result=nativeEexItemSlotHandler(
          command.parameters.map(parameter=>Number(parameter.value))
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.command
          &&!host.applyItemSlotCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 68:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!host.acceptPreappliedScenarioSetup?.(command.opcode,values))unsupported.push(command.opcode);
        break;
      }
      case 75:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexMapObjectHandler(values);
        if(result.status!==1||!result.command
          ||!host.acceptPreappliedScenarioSetup?.(command.opcode,values)
          ||!host.applyMapObjectCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 71:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const state=host.preapply70State?.();
        if(!state)unsupported.push(command.opcode);
        else{
          const result=nativeEexPreapply71Handler(values,state);
          if(result.status===5
            ||!host.acceptPreappliedScenarioSetup?.(command.opcode,values)){
            unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 70:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const state=host.preapply70State?.();
        if(!state)unsupported.push(command.opcode);
        else{
          const result=nativeEexPreapply70Handler(values,state);
          if(result.status===5
            ||!host.acceptPreappliedScenarioSetup?.(command.opcode,values)){
            unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 69:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const state=host.preapply69State?.();
        if(!state)unsupported.push(command.opcode);
        else{
          const result=nativeEexPreapply69Handler(values,state);
          if(result.status===5
            ||!host.acceptPreappliedScenarioSetup?.(command.opcode,values)){
            unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 72:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const records=host.actorSetupRecords?.();
        if(!records)unsupported.push(command.opcode);
        else{
          const result=nativeEexPreapply72Handler(values,records);
          if(result.status===5)unsupported.push(command.opcode);
          else if(result.status===1
            &&!host.acceptPreappliedScenarioSetup?.(command.opcode,values)){
            unsupported.push(command.opcode);
          }
        }
        break;
      }
      case 73:{
        const result=nativeEexBattleStateTwoHandler(
          host.runtimeModeIsThree?.()??false
        );
        if(result.state!==undefined)host.setBattleState(result.state);
        break;
      }
      case 74:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!host.applyPartySelectionCommand?.(values))unsupported.push(command.opcode);
        break;
      }
      case 76:{
        const parameter=(tag:number,missing:number):number=>{
          const value=command.parameters.find(
            parameter=>parameter.tag===tag
          )?.value;
          return typeof value==='number'?value:missing;
        };
        // 0x414F42 reads tags 0x40, 2 and 4 through 0x4183F7; parameter
        // order in the EEX stream is not part of the control contract.
        const mode=parameter(0x40,0x8000);
        const actorId=parameter(2,0x8000);
        const actorIndex=parameter(4,0x80000000);
        const records=host.actorSetupRecords?.();
        const action=nativeEexAppearance(
          mode,actorId,actorIndex,
          ()=>host.runtimeModeIsThree?.()??false,
          host.actorStatusClassAtSlot&&records?{
            statusClassAtSlot:host.actorStatusClassAtSlot,
            recordAtSlot:slot=>records[slot]
          }:undefined
        );
        if(action.status===5)unsupported.push(command.opcode);
        else if(action.kind==='actor-id')await host.showActor(action.value);
        else if(action.kind==='actor-index'){
          if(!action.modeOne)unsupported.push(command.opcode);
          else await host.showActorByIndex(action.value,action.modeOne);
        }
        break;
      }
      case 81:
        if(host.healAllNativeHost){
          nativeEexHealAllHandler(host.healAllNativeHost());
        }else{
          host.healAll();
        }
        break;
      case 82:{
        const result=nativeEexActorClassHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        );
        if(result.status===5||!host.setActorClassByUnitId)unsupported.push(command.opcode);
        else if(result.command)host.setActorClassByUnitId(
          result.command.unitId,result.command.classId
        );
        break;
      }
      case 84:{
        const result=nativeEexBattleCleanupHandler(
          host.runtimeModeIsThree?.()??false
        );
        if(result.cleanup)host.cleanupDefeatedActors?.();
        break;
      }
      case 83:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const action=nativeEexAreaEffectHandler83(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],
          host.runtimeModeIsThree?.()??false,
          Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot)),host.currentActorSlot()
        );
        if(action.kind==='single')await host.retireUnit?.(
          action.actorId,action.param1,action.param2
        );
        else if(action.kind==='area')await host.retireArea?.(action);
        break;
      }
      case 85:{
        const move=nativeEexActorMoveCommand(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0),Number(command.parameters[3]?.value??0),
          Number(command.parameters[4]?.value??0),Number(command.parameters[5]?.value??0),
          {
            battleStateIsThree:host.runtimeModeIsThree?.()??false,
            actorIdAtSlot:slot=>host.actorIdAtSlot(slot),
            statusClassAtSlot:slot=>host.actorStatusClassAtSlot?.(slot)
          }
        );
        if(move.status===5)unsupported.push(command.opcode);
        else if(move.command){
          if(!host.placeActor)unsupported.push(command.opcode);
          else await host.placeActor(
            move.command.unitId,move.command.x,move.command.y,move.command.direction
          );
        }
        break;
      }
      case 88:{
        if(!host.applyTerrainCommand)unsupported.push(command.opcode);
        else host.applyTerrainCommand(
          nativeEexTerrainCommand(command.parameters.map(parameter=>Number(parameter.value)))
        );
        break;
      }
      case 91:{
        const size=host.mapSize();
        const camera=nativeEexCameraCommand(
          command.parameters.map(parameter=>Number(parameter.value)),size.width,size.height
        );
        if(!camera||!host.applyCameraCommand)unsupported.push(command.opcode);
        else await host.applyCameraCommand(camera);
        break;
      }
      case 93:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!host.applyTurnLimit?.(values[0],values[1]))unsupported.push(command.opcode);
        break;
      }
      case 95:
        if(host.duelCommand){
          if(await applyDuelResult(nativeDuelEnd(),host))unsupported.push(command.opcode);
        }
        else unsupported.push(command.opcode);
        break;
      case 96:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else if(await applyDuelResult(nativeDuelLine(
          Number(command.parameters[0]?.value??0),command.parameters[1]?.value??0,
          Number(command.parameters[2]?.value??0)
        ),host))unsupported.push(command.opcode);
        break;
      case 97:
        if(host.duelCommand){
          if(await applyDuelResult(nativeDuelFlush(),host))unsupported.push(command.opcode);
        }
        else unsupported.push(command.opcode);
        break;
      case 98:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else if(await applyDuelResult(nativeDuelSelect(
          Number(command.parameters[0]?.value??0)
        ),host))unsupported.push(command.opcode);
        break;
      case 99:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else if(await applyDuelResult(nativeDuelText(
          Number(command.parameters[0]?.value??0),command.parameters[1]?.value??0,
          Number(command.parameters[2]?.value??0)
        ),host))unsupported.push(command.opcode);
        break;
      case 100:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else if(await applyDuelResult(nativeDuelStep(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        ),host))unsupported.push(command.opcode);
        break;
      case 101:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else if(await applyDuelResult(nativeDuelPose(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0)
        ),host))unsupported.push(command.opcode);
        break;
      case 102:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else if(await applyDuelResult(nativeDuelControl(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0)
        ),host))unsupported.push(command.opcode);
        break;
      case 104:
        if(host.duelCommand){
          const duel=nativeDuelBegin(
            Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
          );
          if(await applyDuelResult(duel,host))unsupported.push(command.opcode);
        }else unsupported.push(command.opcode);
        break;
      case 105:{
        const result=nativeEexTextMessageHandler(command.parameters[0]?.value??0);
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.status===1&&result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 106:{
        const result=nativeEexClearBattleFlagHandler(
          host.runtimeModeIsThree?.()??false
        );
        if(result.clear)host.clearBattleFlag10?.();
        break;
      }
      case 77:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexAreaEffectHandler(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],values[8],
          values[9],values[10],values[11],values[12],
          host.runtimeModeIsThree?.()??false,
          Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot)),host.currentActorSlot(),
          slot=>host.actorStatusClassAtSlot?.(slot)
        );
        if(result.status===5||result.action.kind==='none'){
          unsupported.push(command.opcode);
        }else if(result.action.kind!=='noop'){
          await applyNativeEffect(result.action,host);
        }
        break;
      }
      case 78:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexScenarioPresentationHandler(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],values[8],
          values[9],values[10],
          host.runtimeModeIsThree?.()??false
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.action.kind!=='noop'
          &&!host.applyScenarioPresentation?.(result.action)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 79:{
        const result=nativeEexOrientationHandler(
          command.parameters.map(parameter=>Number(parameter.value))
        );
        if(result.status===5||!result.command)unsupported.push(command.opcode);
        else await host.orient(
          result.command.dialogId,result.command.actorId,
          result.command.mode,Boolean(result.command.flags[0]),
          Boolean(result.command.flags[1]),Boolean(result.command.flags[2])
        );
        break;
      }
      case 80:{
        const result=nativeEexActorActionHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0),Number(command.parameters[3]?.value??0)
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.command)await host.actorAction(
          result.command.unitId,result.command.action!,
          result.command.waitBefore,result.command.waitAfter
        );
        break;
      }
      case 90:
        nativeEexResetFieldHandler();
        await host.resetBattlefield();
        break;
      case 89:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        let sideEffectUnsupported=false;
        const result=nativeEexVictoryRewardHandler(values,{
          leaderLevel:()=>host.leaderLevel?.()??1,
          itemDefinition:index=>
            host.itemDefinition?.(index)??{bytes:new Uint8Array(0x19)},
          presentReward:(amount,itemIds,allowDrops)=>
            host.presentVictoryReward?.(amount,itemIds,allowDrops),
          addMoney:amount=>host.applyVictoryReward({
            amount,items:[],allowDrops:false
          }),
          useItem:(itemId,quantity)=>{
            if(host.useItem)host.useItem(itemId,quantity,0,0xffff);
            else sideEffectUnsupported=true;
          },
          markItemDiscovered:index=>{
            if(host.markItemDiscovered)host.markItemDiscovered(index);
            else sideEffectUnsupported=true;
          }
        });
        if(result.status===5||sideEffectUnsupported){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 86:{
        const result=nativeEexConfigByte11Handler(Number(command.parameters[0]?.value??0));
        if(result.status===5||!host.setConfigByte)unsupported.push(command.opcode);
        else if(result.value!==undefined)host.setConfigByte(0x11,result.value);
        break;
      }
      case 87:{
        const result=nativeEexConfigByte04Handler(Number(command.parameters[0]?.value??0));
        if(result.status===5||!host.setConfigByte)unsupported.push(command.opcode);
        else if(result.value!==undefined)host.setConfigByte(0x04,result.value);
        break;
      }
      case 92:{
        const result=nativeEexFlashActorHandler(
          Number(command.parameters[0]?.value??0),
          host.runtimeModeIsThree?.()??false
        );
        if(result.status===5)unsupported.push(command.opcode);
        else if(result.unitId!==undefined)await host.flashActor(result.unitId);
        break;
      }
      case 103:{
        const result=nativeEexConfigTextHandler(
          Number(command.parameters[0]?.value??0),command.parameters[1]?.value??0
        );
        if(result.status===5||!host.setConfigText)unsupported.push(command.opcode);
        else if(result.command)host.setConfigText(
          result.command.index,decodeEexText(result.command.text)
        );
        break;
      }
      case 107:{
        const action=nativeEexMapEffectHandler(
          Number(command.parameters[0]?.value),Number(command.parameters[1]?.value),
          Number(command.parameters[2]?.value),Number(command.parameters[3]?.value)
        );
        if(action.kind==='prepare-mcall')await host.prepareMcall(action.index);
        else if(action.kind==='play-mcall')await host.playPreparedMcall(action.x,action.y,action.focus);
        else unsupported.push(command.opcode);
        break;
      }
      default:unsupported.push(command.opcode);
    }
    if(command.opcode!==1)previousConditionalMatched=undefined;
  }
  return {unsupported,completed:false};
}

