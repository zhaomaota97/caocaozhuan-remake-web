import {dialogueParameter,type NativeDialogueSegment} from './dialogue';
import {decodeEexText,type EexCommand} from './eex';
import {defineNativeFunction} from '../registry';
import {
  nativeEexActorEffectHandler,nativeEexAreaEffectHandler,nativeEexAreaEffectHandler83,
  nativeEexBattleCleanupHandler,nativeEexBattleStateTwoHandler,
  nativeEexBattleTextHandler,nativeEexControlEightHandler,nativeEexControlTwoHandler,
  nativeEexHealAllHandler,
  nativeEexDefeatStateHandler,nativeEexItemGrantHandler,
  nativeEexMapEffectHandler,nativeEexResetFieldHandler,nativeEexSingleEffectHandler,
  nativeEexTerminateScriptHandler,nativeEexTextMessageHandler,nativeEexVictoryRewardHandler,
  nativeSelectAreaEffectActors,
  type NativeEexActor,type NativeEexEffectAction,type NativeUnitRetirementCommand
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
  nativeEexFlushPresentationHandler,nativeEexModeNineHandler,nativeEexUnitVisibilityHandler,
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
  nativeEexActorStatusHandler,nativeEexConfigByte04Handler,
  nativeEexConfigByte11Handler,nativeEexConfigTextHandler,
  nativeEexActorActionHandler,nativeEexFlashActorHandler,nativeEexUiParameterHandler,
  nativeEexActorTextHandler,nativeEexActorValueAltHandler,nativeEexActorValueHandler,
  nativeEexCharacterByteHandler,nativeEexCharacterFlagHandler,
  nativeEexCharacterValueAltHandler,nativeEexCharacterValueHandler
} from './eexAdvancedHandlers';
import {
  nativeEexPreapply69Handler,nativeEexPreapply70Handler,
  nativeEexPreapply71Handler,nativeEexPreapply72Handler,
  nativeEexItemSlotHandler,nativeEexMapSceneHandler,nativeEexPartySetupHandler
} from './eexRemainingHandlers';

export interface EexEventHost {
  evaluate(condition:EexCommand):boolean;
  actorIdAtSlot(slot:number):number|undefined;
  actorStatusClassAtSlot?(slot:number):number|undefined;
  actorIdentities?():NativeBattleActorIdentity[];
  actorsForEex():NativeEexActor[];
  currentActorSlot():number;
  mapSize():{width:number;height:number};
  showActor(unitId:number):Promise<void>;
  showActorByIndex(actorIndex:number):Promise<void>;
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
  applyVictoryReward(reward:{amount:number;items:number[];allowDrops:boolean}):void;
  finishBattle():Promise<void>;
  setBattleState(state:number):void;
  grantItem(itemId:number,quantity:number,parameter:number):void;
  dialogue(line:NativeDialogueSegment):Promise<void>;
  choose?(text:string,defaultChoice:number):Promise<number>;
  orient(actorId:number,targetId:number,direction:number):Promise<void>;
  moveActor(actorId:number,x:number,y:number,direction:number):Promise<void>;
  setTerrain(x:number,y:number,variant:number,modeA:number,modeB:number):Promise<void>;
  applyTerrainCommand?(command:NativeTerrainCommand):void;
  applyCameraCommand?(command:NativeCameraRectangleCommand):Promise<void>;
  applyTurnLimit?(mode:number,value:number):boolean;
  playScriptSound?(id:number,mode:number):boolean;
  applyRenderMode?(mode:number):void;
  applyScenarioConfigCommand?(mode:number,operation:number,value:number):boolean;
  applyPartySelectionCommand?(values:readonly number[]):boolean;
  setActorVisibilityByUnitId?(unitId:number,visible:boolean):void;
  flushPresentation?():void;
  setMenuCursor?(x:number,y:number):void;
  cleanupDefeatedActors?():void;
  clearBattleFlag10?():void;
  setScriptMode?(value:number):void;
  applyLevelGrowthCommand?(unitId:number,levels:number):boolean;
  selectActor?(unitId:number):void;
  applyUiParameter?(value:number):void;
  setActorStatusByUnitId?(unitId:number,status:number):void;
  applyPartySetupCommand?(command:NonNullable<ReturnType<typeof nativeEexPartySetupHandler>['command']>):boolean;
  clearInterpreterTable?():Uint32Array|undefined;
  applyMapSceneCommand?(
    command:NonNullable<ReturnType<typeof nativeEexMapSceneHandler>['command']>
  ):boolean;
  createStoryActor?(unitId:number,x:number,y:number):boolean;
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
  beginBattleTransition():Promise<void>;
  acceptPreappliedScenarioSetup?(opcode:number,values:readonly number[]):boolean;
  applyScenarioCommand?(values:readonly number[]):boolean;
  setScenarioText?(text:string):void;
  setRenderMode?(mode:number):void;
  fadeTransition?():Promise<void>;
  setScriptFlag(index:number,value:number):void;
  setEexChoice?(choice:number):void;
  wait(ticks:number):Promise<void>;
}

export interface EexRunResult {unsupported:number[];completed:boolean;status?:number;}

async function applyNativeEffect(action:NativeEexEffectAction,host:EexEventHost){
  if(action.kind==='single')host.applyEffect(action.actorId,action.effectKind,action.value);
  else if(action.kind==='effects'){
    for(const effect of action.effects)await applyNativeEffect(effect,host);
  }
  else if(action.kind==='area'){
    const size=host.mapSize();
    for(const actor of nativeSelectAreaEffectActors(host.actorsForEex(),action.request,size.width,size.height)){
      host.applyEffect(actor.unitId,action.request.effectKind,action.request.value);
    }
  }
}

async function applyDuelResult(
  result:NativeDuelResult,host:EexEventHost
):Promise<void>{
  if(result.status===1&&result.command&&host.duelCommand)await host.duelCommand(result.command);
}

type EexAppearanceAction={kind:'actor-id'|'actor-index'|'none';value:number};

/** Original 0x411DB9 choice-list normalization before native UI selection. */
export const nativeEexChoiceOptions=defineNativeFunction(
  {
    address:'0x00411DB9',
    name:'FUN_00411db9',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00411db9.c'
  },
  (text:string,defaultChoice:number)=>{
    const options=text.split(/\r?\n/).filter(Boolean);
    return {
      options,
      defaultChoice:(defaultChoice&0xffff)===0xffff?undefined:defaultChoice&0xff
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
    new TextDecoder('gbk').decode(text),
    Number(condition.parameters[1]?.value??0xffff)
  );
  const selected=await host.choose(choice.options.join('\n'),choice.defaultChoice??0xffff);
  host.setEexChoice?.(selected);
  return true;
}

/**
 * Original 0x414F42. Parameters are mode, actor ID (mode 0) or battle actor
 * index (mode 1), and an unused tag-4 argument.
 */
export const nativeEexAppearance=defineNativeFunction(
  {
    address:'0x00414F42',
    name:'FUN_00414f42',
    evidence:'docs/native-main/pseudocode/00414f42.c'
  },
  (modeValue:number,actorValue:number,predicate:boolean):EexAppearanceAction=>{
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    if(!predicate)return {kind:'none',value:0};
    if(mode===0)return {kind:'actor-id',value:actorValue&0xffff};
    if(mode===1&&(actorValue&0xffff)<15)return {kind:'actor-index',value:actorValue&0xffff};
    // Native mode 1 values outside the primary actor table still return 1,
    // but intentionally perform no actor transition.
    return {kind:'none',value:0};
  }
);

type EexMoveAction={kind:'actor-id'|'none';actorId:number;slot?:number};

/**
 * Original 0x4132D4 target selection. The movement itself is performed by
 * 0x459487; this function preserves the handler's target-resolution branch.
 */
export const nativeEexMoveTarget=defineNativeFunction(
  {
    address:'0x004132D4',
    name:'FUN_004132d4',
    status:'partial',
    evidence:'docs/reverse-engineering/eex-opcode48-50-semantics.md'
  },
  (modeValue:number,actorValue:number,actorIndexValue:number,predicate:boolean,
    actorIdsBySlot:readonly (number|undefined)[]):EexMoveAction=>{
    if(!predicate)return {kind:'none',actorId:0};
    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    if(mode===0)return {kind:'actor-id',actorId:actorValue&0xffff};
    if(mode===1){
      const actorIndex=actorIndexValue&0xffff;
      if(actorIndex>=15||actorIdsBySlot[actorIndex]===undefined)return {kind:'none',actorId:0};
      return {kind:'actor-id',actorId:actorIdsBySlot[actorIndex],slot:actorIndex};
    }
    return {kind:'none',actorId:0};
  }
);

/** Control flow of 0x4109EF for the command subset recovered for S00. */
export async function runEexProgram(commands:EexCommand[],host:EexEventHost):Promise<EexRunResult>{
  const unsupported:number[]=[];
  for(const command of commands){
    switch(command.opcode){
      case 0:return {unsupported,completed:true};
      case 1:{
        if(!command.condition||!command.body)throw new Error('Malformed EEX conditional node');
        if(await evaluateEexCondition(command.condition,host)){
          const nested=await runEexProgram(command.body,host);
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
        if(result.status===1&&result.command
          &&!host.applyPartySetupCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 8:{
        const result=nativeEexScriptModeHandler(Number(command.parameters[0]?.value??0));
        if(result.mode!==undefined)host.setScriptMode?.(result.mode);
        break;
      }
      case 11:{
        const result=nativeEexFlagHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        );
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
        nativeEexTerminateScriptHandler();
        await host.finishBattle();
        return {unsupported,completed:true,status:7};
      case 14:{
        const result=nativeEexDefeatStateHandler(
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
        );
        if(result.state!==undefined)host.setBattleState(result.state);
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
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),active
        );
        if(action)await host.showBattleText(action.anchorId,action.speakerId,action.text);
        break;
      }
      case 22:{
        const result=nativeEexPositionedTextHandler(command.parameters[0]?.value??0);
        if(result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 23:{
        const result=nativeEexAlternateTextHandler(command.parameters[0]?.value??0);
        if(result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 24:{
        const result=nativeEexBattleTextAltHandler(command.parameters[0]?.value??0);
        if(result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 9:{
        const result=nativeEexWaitHandler(Number(command.parameters[0]?.value??0));
        if(result.ticks!==undefined)await host.wait(result.ticks);
        break;
      }
      case 16:
        nativeEexSceneRefreshHandler();
        await host.beginBattleTransition();
        break;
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
            new TextDecoder('gbk').decode(text),
            Number(command.parameters[1]?.value??0xffff)
          );
          const selected=await host.choose(
            choice.options.join('\n'),choice.defaultChoice??0xffff
          );
          host.setEexChoice?.(selected);
        }
        break;
      }
      case 26:{
        const result=nativeEexConditionalTextHandler(
          command.parameters.find(parameter=>parameter.tag===5)?.value??0,
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
        );
        if(result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 27:{
        const result=nativeEexUnitVisibilityHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
          host.actorIdentities?.()??[]
        );
        if(result.command)host.setActorVisibilityByUnitId?.(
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
        if(result.command)host.setMenuCursor?.(result.command.x,result.command.y);
        break;
      }
      case 25:{
        const result=nativeEexScenarioTextHandler(command.parameters[0]?.value??0);
        if(result.text&&host.setScenarioText)host.setScenarioText(decodeEexText(result.text));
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
        host.flushPresentation?.();
        break;
      case 30:return {unsupported,completed:true,status:nativeEexControlTwoHandler()};
      case 32:{
        const value=Number(command.parameters[0]?.value??0);
        host.applyRenderMode?.(value);
        if(!host.applyRenderMode)unsupported.push(command.opcode);
        break;
      }
      case 39:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!host.applyScenarioCommand?.(values))unsupported.push(command.opcode);
        break;
      }
      case 33:{
        const result=nativeEexTerrainHandler(
          command.parameters.map(parameter=>Number(parameter.value))
        );
        if(result.command)await host.setTerrain(
          result.command.x,result.command.y,result.command.variant,
          result.command.modeA,result.command.modeB
        );
        break;
      }
      case 34:{
        const result=nativeEexUiParameterHandler(Number(command.parameters[0]?.value??0));
        if(result.value!==undefined)host.applyUiParameter?.(result.value);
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
        if(result.track!==undefined)await host.setMusic(result.track);
        break;
      }
      case 43:{
        const result=nativeEexActorSelectionHandler(Number(command.parameters[0]?.value??0));
        if(result.unitId!==undefined)host.selectActor?.(result.unitId);
        break;
      }
      case 41:
      case 42:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=command.opcode===41
          ?nativeEexActorValueHandler(values[0],values[1],values[2])
          :nativeEexActorValueAltHandler(values[0],values[1],values[2]);
        if(result.status===1&&result.command){
          if(command.opcode===41){
            if(!host.createStoryActor?.(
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
        if(result.status===1&&result.command){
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
        if(result.status===1&&result.command
          &&!host.applyMapSceneCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 49:{
        const action=nativeEexActorEffectHandler(
          Number(command.parameters[0]?.value),Number(command.parameters[1]?.value),
          Number(command.parameters[2]?.value),Number(command.parameters[3]?.value),
          Number(command.parameters[4]?.value),Number(command.parameters[5]?.value),
          Number(command.parameters[6]?.value),
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
          Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot)),host.currentActorSlot()
        );
        if(action?.kind==='single')await host.retireUnit?.(
          action.actorId,action.param1,action.param2
        );
        else if(action?.kind==='area')await host.retireArea?.(action);
        break;
      }
      case 50:{
        const mode=Number(command.parameters[0]?.value);
        const actorId=Number(command.parameters[1]?.value);
        const actorIndex=Number(command.parameters[2]?.value);
        const x=Number(command.parameters[3]?.value);
        const y=Number(command.parameters[4]?.value);
        const direction=Number(command.parameters[5]?.value);
        const actorIds=Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot));
        const target=nativeEexMoveTarget(
          mode,actorId,actorIndex,
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),actorIds
        );
        if(target.kind!=='none')await host.moveActor(target.actorId,x,y,direction);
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
        if(result.status===1&&result.unitId!==undefined&&result.value!==undefined
          &&!host.setCharacterByteValue?.(result.unitId,result.value)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 58:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!host.applyScenarioConfigCommand?.(values[0],values[1],values[2])){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 57:{
        const target=nativeEexLevelGrowthTarget(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
          host.actorIdAtSlot(host.currentActorSlot())??0xffff
        );
        if(target.unitId!==undefined&&target.levels!==undefined
          &&!host.applyLevelGrowthCommand?.(target.unitId,target.levels)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 59:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=nativeEexCharacterFlagHandler(values[0],values[1],values[2]);
        if(result.status===1&&result.command
          &&!host.applyCharacterFlagCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 61:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const grant=nativeEexItemGrantHandler(
          values[0],values[1],values[2],values[3],
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
        );
        if(grant)host.grantItem(grant.itemId,grant.quantity,grant.parameter);
        else unsupported.push(command.opcode);
        break;
      }
      case 62:{
        const result=nativeEexItemSlotHandler(
          command.parameters.map(parameter=>Number(parameter.value))
        );
        if(result.status===1&&result.command
          &&!host.applyItemSlotCommand?.(result.command)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 68:
      case 75:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        if(!host.acceptPreappliedScenarioSetup?.(command.opcode,values))unsupported.push(command.opcode);
        break;
      }
      case 69:
      case 70:
      case 71:
      case 72:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const result=command.opcode===69?nativeEexPreapply69Handler(values)
          :command.opcode===70?nativeEexPreapply70Handler(values)
          :command.opcode===71?nativeEexPreapply71Handler(values)
          :nativeEexPreapply72Handler(values);
        if(result.status===5
          ||!host.acceptPreappliedScenarioSetup?.(command.opcode,values)){
          unsupported.push(command.opcode);
        }
        break;
      }
      case 73:{
        const result=nativeEexBattleStateTwoHandler(
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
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
        const mode=Number(command.parameters[0]?.value);
        const actorId=Number(command.parameters[1]?.value);
        const action=nativeEexAppearance(mode,actorId,host.evaluate({offset:command.offset,opcode:2,parameters:[]}));
        if(action.kind==='actor-id')await host.showActor(action.value);
        else if(action.kind==='actor-index')await host.showActorByIndex(action.value);
        break;
      }
      case 81:
        nativeEexHealAllHandler();
        host.healAll();
        break;
      case 82:{
        const result=nativeEexActorStatusHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        );
        if(result.command)host.setActorStatusByUnitId?.(
          result.command.unitId,result.command.status
        );
        break;
      }
      case 84:{
        const result=nativeEexBattleCleanupHandler(
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
        );
        if(result.cleanup)host.cleanupDefeatedActors?.();
        break;
      }
      case 83:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const action=nativeEexAreaEffectHandler83(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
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
            battleStateIsThree:host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
            actorIdAtSlot:slot=>host.actorIdAtSlot(slot),
            statusClassAtSlot:slot=>host.actorStatusClassAtSlot?.(slot)
          }
        );
        if(move.command){
          await host.moveActor(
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
        if(host.duelCommand)await applyDuelResult(nativeDuelEnd(),host);
        else unsupported.push(command.opcode);
        break;
      case 96:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else await applyDuelResult(nativeDuelLine(
          Number(command.parameters[0]?.value??0),command.parameters[1]?.value??0,
          Number(command.parameters[2]?.value??0)
        ),host);
        break;
      case 97:
        if(host.duelCommand)await applyDuelResult(nativeDuelFlush(),host);
        else unsupported.push(command.opcode);
        break;
      case 98:
        if(host.duelCommand)await applyDuelResult(nativeDuelSelect(
          Number(command.parameters[0]?.value??0)
        ),host);
        else unsupported.push(command.opcode);
        break;
      case 99:
        if(!host.duelCommand)unsupported.push(command.opcode);
        else await applyDuelResult(nativeDuelText(
          Number(command.parameters[0]?.value??0),command.parameters[1]?.value??0,
          Number(command.parameters[2]?.value??0)
        ),host);
        break;
      case 100:
        if(host.duelCommand)await applyDuelResult(nativeDuelStep(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
        ),host);
        else unsupported.push(command.opcode);
        break;
      case 101:
        if(host.duelCommand)await applyDuelResult(nativeDuelPose(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0)
        ),host);
        else unsupported.push(command.opcode);
        break;
      case 102:
        if(host.duelCommand)await applyDuelResult(nativeDuelControl(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0)
        ),host);
        else unsupported.push(command.opcode);
        break;
      case 104:
        if(host.duelCommand){
          const duel=nativeDuelBegin(
            Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0)
          );
          await applyDuelResult(duel,host);
        }else unsupported.push(command.opcode);
        break;
      case 105:{
        const result=nativeEexTextMessageHandler(command.parameters[0]?.value??0);
        if(result.status===1&&result.text)await host.showMessage(decodeEexText(result.text));
        break;
      }
      case 106:{
        const result=nativeEexClearBattleFlagHandler(
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
        );
        if(result.clear)host.clearBattleFlag10?.();
        break;
      }
      case 77:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const action=nativeEexAreaEffectHandler(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],values[8],
          values[9],values[10],values[11],values[12],
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
          Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot)),host.currentActorSlot(),
          slot=>host.actorStatusClassAtSlot?.(slot)
        );
        if(action.kind==='none')unsupported.push(command.opcode);
        else if(action.kind!=='noop'){
          await applyNativeEffect(action,host);
        }
        break;
      }
      case 78:{
        const values=command.parameters.map(parameter=>Number(parameter.value));
        const action=nativeEexSingleEffectHandler(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],values[8],
          values[9],values[10],
          host.evaluate({offset:command.offset,opcode:2,parameters:[]}),
          Array.from({length:15},(_,slot)=>host.actorIdAtSlot(slot))
        );
        if(action.kind==='none')unsupported.push(command.opcode);
        else{
          await applyNativeEffect(action,host);
        }
        break;
      }
      case 79:{
        const actorId=Number(command.parameters[0]?.value);
        const targetId=Number(command.parameters[1]?.value);
        const direction=Number(command.parameters[2]?.value);
        await host.orient(actorId,targetId,direction);
        break;
      }
      case 80:{
        const result=nativeEexActorActionHandler(
          Number(command.parameters[0]?.value??0),Number(command.parameters[1]?.value??0),
          Number(command.parameters[2]?.value??0),Number(command.parameters[3]?.value??0)
        );
        if(result.command)await host.actorAction(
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
        const reward=nativeEexVictoryRewardHandler(
          values[0],values[1],values[2],values[3],values[4],values[5],values[6],values[7],1
        );
        host.applyVictoryReward(reward);
        break;
      }
      case 86:{
        const result=nativeEexConfigByte11Handler(Number(command.parameters[0]?.value??0));
        if(result.value!==undefined)host.setConfigByte?.(0x11,result.value);
        break;
      }
      case 87:{
        const result=nativeEexConfigByte04Handler(Number(command.parameters[0]?.value??0));
        if(result.value!==undefined)host.setConfigByte?.(0x04,result.value);
        break;
      }
      case 92:{
        const result=nativeEexFlashActorHandler(
          Number(command.parameters[0]?.value??0),
          host.evaluate({offset:command.offset,opcode:2,parameters:[]})
        );
        if(result.unitId!==undefined)await host.flashActor(result.unitId);
        break;
      }
      case 103:{
        const result=nativeEexConfigTextHandler(
          Number(command.parameters[0]?.value??0),command.parameters[1]?.value??0
        );
        if(result.command)host.setConfigText?.(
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
  }
  return {unsupported,completed:false};
}

