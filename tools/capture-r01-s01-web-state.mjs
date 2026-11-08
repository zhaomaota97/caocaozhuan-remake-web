import {chromium} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';

const args=process.argv.slice(2);
const values=new Map();
for(let index=0;index<args.length;index++){
  const key=args[index];
  if(!key?.startsWith('--'))continue;
  if(key==='--stop-at-party'){
    values.set('stop-at-party','1');
    continue;
  }
  if(key==='--fill-party-before-stop'){
    values.set('fill-party-before-stop','1');
    continue;
  }
  if(key==='--hover-selected'){
    values.set('hover-selected','1');
    continue;
  }
  if(key==='--native-select-click'){
    values.set('native-select-click','1');
    continue;
  }
  if(key==='--clear-selected-hover'){
    values.set('clear-selected-hover','1');
    continue;
  }
  if(key==='--end-turn-after-player'){
    values.set('end-turn-after-player','1');
    continue;
  }
  values.set(key.slice(2),args[++index]??'');
}
const base=values.get('base')??'http://127.0.0.1:5175';
const output=resolve(values.get('out')??'analysis/r01-s01-web-state.json');
const commonSource=values.has('common')
  ?resolve(values.get('common')):undefined;
const commonBase64=commonSource
  ?readFileSync(commonSource).toString('base64'):undefined;
const commonRecordSource=values.has('common-record')
  ?resolve(values.get('common-record')):undefined;
const commonRecordBase64=commonRecordSource
  ?readFileSync(commonRecordSource).toString('base64'):undefined;
const characterTableSource=values.has('characters')
  ?resolve(values.get('characters')):undefined;
const characterTableBase64=characterTableSource
  ?readFileSync(characterTableSource).toString('base64'):undefined;
const stopAfterOpcode=values.has('stop-after-opcode')
  ?Number(values.get('stop-after-opcode')):undefined;
const selectSlot=values.has('select-slot')
  ?Number(values.get('select-slot')):undefined;
const camera=values.has('camera')
  ?(()=>{
    const [x,y]=values.get('camera').split(',').map(Number);
    return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:undefined;
  })():undefined;
const seedRng=values.has('seed-rng')
  ?Number(values.get('seed-rng'))>>>0:undefined;
const refreshRegion=values.has('refresh-region')
  ?values.get('refresh-region').split(',').map(Number):undefined;
const selectedOutput=values.has('selected-out')
  ?resolve(values.get('selected-out')):undefined;
const viewport=values.has('viewport')
  ?(()=>{
    const [width,height]=values.get('viewport').split('x').map(Number);
    return{width,height};
  })():undefined;
const canvasOutput=values.has('canvas-out')
  ?resolve(values.get('canvas-out')):undefined;
const animationPhase=values.has('animation-phase')
  ?Number(values.get('animation-phase'))&0xff:undefined;
const weatherFrame=values.has('weather-frame')
  ?Number(values.get('weather-frame'))&3:undefined;
const hoverSelected=values.has('hover-selected');
const nativeSelectClick=values.has('native-select-click');
const clearSelectedHover=values.has('clear-selected-hover');
const stopAtParty=values.has('stop-at-party');
const endTurnAfterPlayer=values.has('end-turn-after-player');
const additionalTurns=values.has('additional-turns')
  ?Math.max(0,Number(values.get('additional-turns'))):0;
const fillPartyBeforeStop=values.has('fill-party-before-stop');
const partySelectedCount=values.has('party-selected')
  ?Number(values.get('party-selected')):undefined;
const partyHoverCandidate=values.has('party-hover-candidate')
  ?Number(values.get('party-hover-candidate')):undefined;
const partySortHoverRow=values.has('party-sort-hover-row')
  ?Number(values.get('party-sort-hover-row')):undefined;
const partySettleMs=values.has('party-settle-ms')
  ?Number(values.get('party-settle-ms')):250;
const partyOutput=values.has('party-out')
  ?resolve(values.get('party-out')):resolve('analysis/r01-s01-web-party.png');
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
await page.goto(`${base}/?skipStory=1&mute=1`,{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>Boolean(
  window.nativePort?.session?.openingComplete
),null,{timeout:120_000});
const state=await page.evaluate(async(input)=>{
  const {
    stopAfterOpcode,stopAtParty,endTurnAfterPlayer,additionalTurns,
    fillPartyBeforeStop,
    partySelectedCount,
    partyHoverCandidate,partySortHoverRow,commonBase64,
    commonRecordBase64,characterTableBase64,seedRng
  }=input;
  const port=window.nativePort;
  port.dialogue.setSkipPresentation(true);
  if(commonBase64){
    port.session.setNativeCommonData(Uint8Array.from(
      atob(commonBase64),character=>character.charCodeAt(0)
    ),true);
  }
  const read=async(path)=>new Uint8Array(await(await fetch(path)).arrayBuffer());
  const [d,e,script]=await Promise.all([
    read('/assets/native-extracted/runtime-game/Sv06d.e5s'),
    read('/assets/native-extracted/runtime-game/Sv06e.e5s'),
    read('/assets/native-extracted/runtime-game/R_01.eex')
  ]);
  await port.session.loadNativeCampaignSave(d,e,script);
  const decodeBase64=value=>Uint8Array.from(
    atob(value),character=>character.charCodeAt(0)
  );
  if(commonRecordBase64){
    port.state.memory.bytes.set(
      decodeBase64(commonRecordBase64),0x004b0770-port.state.memory.base
    );
  }
  if(characterTableBase64){
    port.state.memory.bytes.set(
      decodeBase64(characterTableBase64),0x004a1b68-port.state.memory.base
    );
  }
  const commandTraceStart=port.session.eexCommandTrace.length;
  let stoppedAtOpcode;
  const actorMutationTrace=[];
  const actorBytes=()=>port.state.memory.bytes.subarray(
    0x004b2c50-port.state.memory.base,
    0x004b2c50-port.state.memory.base+0x73*0x24
  );
  const actorChanges=(before,after)=>{
    const changes=[];
    for(let slot=0;slot<0x73;slot++){
      const offset=slot*0x24;
      const fields={};
      for(const [name,at] of [
        ['unitId',0],['status',0x0c],['flags',0x0d],['mode',0x0e],
        ['direction',0x0f],['x',6],['y',7]
      ]){
        if(before[offset+at]!==after[offset+at])fields[name]=[
          before[offset+at],after[offset+at]
        ];
      }
      if(Object.keys(fields).length)changes.push({slot,...fields});
    }
    return changes;
  };
  const originalEventHost=port.session.eexEventHost.bind(port.session);
  port.session.eexEventHost=()=>{
    const host=originalEventHost();
    for(const method of [
      'orient','showActor','showActorByIndex','moveActor','actorAction',
      'applyEffect','applyScenarioPresentation','retireUnit','retireArea',
      'resetBattlefield'
    ]){
      const original=host[method];
      if(typeof original!=='function')continue;
      host[method]=(...parameters)=>{
        const before=actorBytes().slice();
        const finish=(result)=>{
          const last=port.session.lastEexCommand;
          if(
            stopAfterOpcode!==undefined
            &&last?.opcode===stopAfterOpcode
            &&port.session.scriptTransitionTrace.some(row=>row.fileName==='S_01.EEX')
          ){
            stoppedAtOpcode=stopAfterOpcode;
            throw new Error(`Native parity stop at opcode ${stopAfterOpcode}`);
          }
          if(actorMutationTrace.length<4096){
            const changes=actorChanges(before,actorBytes());
            if(changes.length)actorMutationTrace.push({
              method,parameters,changes,
              command:port.session.lastEexCommand
            });
          }
          return result;
        };
        const result=original.apply(host,parameters);
        return result&&typeof result.then==='function'
          ?result.then(finish):finish(result);
      };
    }
    return host;
  };
  const setupTrace=[];
  const captureSetup=(stage)=>{
    const memory=port.state.memory;
    const records=port.state.nativeScenarioConfigRecords
      ??port.state.nativeScenarioRecords??[];
    setupTrace.push({
      stage,
      scenarioRecords:records.map(record=>Array.from(record.bytes)),
      characters:Array.from(memory.bytes.subarray(
        0x004a1b68-memory.base,
        0x004a1b68-memory.base+0x200*0x48
      )),
      actors:Array.from(memory.bytes.subarray(
        0x004b2c50-memory.base,
        0x004b2c50-memory.base+0x73*0x24
      ))
    });
  };
  for(const method of ['resetNativeScenarioActorTable','expandCampaignBattleUnits']){
    const original=port.session[method].bind(port.session);
    port.session[method]=async(...parameters)=>{
      captureSetup(`${method}:before`);
      const result=await original(...parameters);
      captureSetup(`${method}:after`);
      return result;
    };
  }
  const initialCharacters=Array.from(port.state.memory.bytes.subarray(
    0x004a1b68-port.state.memory.base,
    0x004a1b68-port.state.memory.base+0x200*0x48
  ));
  const initialActors=Array.from(port.state.memory.bytes.subarray(
    0x004b2c50-port.state.memory.base,
    0x004b2c50-port.state.memory.base+0x73*0x24
  ));
  const delay=milliseconds=>new Promise(resolve=>setTimeout(
    resolve,milliseconds
  ));
  const completeVisibleParty=async(confirm=true)=>{
    for(let step=0;step<20000&&!port.session.nativePartySetupVisible
      &&port.session.busy;step++){
      await delay(10);
    }
    if(!port.session.nativePartySetupVisible)return false;
    const party=port.session.partySetupState;
    if(!party)throw new Error('Native party setup state is missing');
    const view=new DataView(
      party.bytes.buffer,party.bytes.byteOffset,party.bytes.byteLength
    );
    const targetCount=partySelectedCount===undefined
      ?Math.min(view.getInt32(0x10c,true),party.candidates.length)
      :Math.min(partySelectedCount,view.getInt32(0x10c,true));
    for(let position=0;position<30;position++){
      const selectedCount=view.getUint32(0x108,true);
      if(selectedCount>=targetCount)break;
      const candidate=party.bytes[0x0a+position];
      if(candidate===undefined||candidate>=30)continue;
      if(view.getUint32(0x8c+candidate*4,true)!==0)continue;
      port.session.clickPartySetupCandidateAt(
        (position%7)*0x38+36,(Math.floor(position/7))*0x48+40
      );
    }
    if(partyHoverCandidate!==undefined){
      port.session.hoverPartySetupCandidateAt(
        (partyHoverCandidate%7)*0x38+36,
        Math.floor(partyHoverCandidate/7)*0x48+40
      );
    }
    if(partySortHoverRow!==undefined){
      port.session.hoverPartySetupSortAt(
        310,partySortHoverRow===0?258:278
      );
    }
    if(confirm&&!port.session.partySetupCanConfirm()){
      throw new Error('Native party setup could not reach its required count');
    }
    if(confirm)port.session.confirmPartySetup();
    return true;
  };
  const beforeSortieRequest=port.session.resumeNativeCampaignSave();
  const beforeSortie=await beforeSortieRequest;
  const branchBefore=port.session.nativeCampaignBranchState();
  const partyLimitBefore=port.session.nativePartyLimit;
  const beforeCharacters=Array.from(port.state.memory.bytes.subarray(
    0x004a1b68-port.state.memory.base,
    0x004a1b68-port.state.memory.base+0x200*0x48
  ));
  if(!port.session.beginNativePartySelection()){
    throw new Error('Native sortie command did not open party selection');
  }
  if(stopAtParty){
    if(fillPartyBeforeStop)await completeVisibleParty(false);
    for(let step=0;step<20000&&!port.session.nativePartySetupVisible
      &&port.session.busy;step++){
      await delay(10);
    }
    if(!port.session.nativePartySetupVisible){
      throw new Error('Native party setup did not become visible');
    }
  }else{
    await completeVisibleParty();
  }
  for(let step=0;!stopAtParty&&step<30000
    &&!(port.session.battleStarted&&!port.session.busy)
    &&!stoppedAtOpcode;step++){
    await delay(10);
  }
  const afterSortie=port.session.battleStarted;
  const memory=port.state.memory;
  const bytes=(address,size)=>Array.from(memory.bytes.subarray(
    address-memory.base,address-memory.base+size
  ));
  let postTurn;
  if(endTurnAfterPlayer){
    const beforeTurn={
      stateTurnByte:memory.readU8(0x004b3d0a),
      rngState:port.session.rng.state>>>0,
      common:bytes(0x004b0770,0x2a8),
      actors:bytes(0x004b2c50,0x73*0x24),
      characters:bytes(0x004a1b68,0x200*0x48),
      state:bytes(0x004b3d08,1266),
      mapView:bytes(0x004b4250,84)
    };
    const aiDecisions=[];
    const effectExecutions=[];
    const rngCalls=[];
    const rng=port.session.rng;
    const originalDraw=rng.draw.bind(rng);
    const originalBounded=rng.bounded.bind(rng);
    const originalChance=rng.chance.bind(rng);
    rng.draw=()=>{
      const before=rng.state>>>0,value=originalDraw();
      if(rngCalls.length<8192)rngCalls.push({
        kind:'draw',before,after:rng.state>>>0,value,
        stack:new Error().stack?.split('\n').slice(1,7)
      });
      return value;
    };
    rng.bounded=(bound)=>{
      const before=rng.state>>>0,value=originalBounded(bound);
      if(rngCalls.length<8192)rngCalls.push({
        kind:'bounded',before,after:rng.state>>>0,bound,boundValue:bound,
        value,stack:new Error().stack?.split('\n').slice(1,7)
      });
      return value;
    };
    rng.chance=(percent)=>{
      const before=rng.state>>>0,value=originalChance(percent);
      if(rngCalls.length<8192)rngCalls.push({
        kind:'chance',before,after:rng.state>>>0,percent,value,
        stack:new Error().stack?.split('\n').slice(1,7)
      });
      return value;
    };
    const originalChooseAiAction=port.session.chooseAiAction.bind(
      port.session
    );
    port.session.chooseAiAction=async(actor,candidates)=>{
      const rngBefore=port.session.rng.state>>>0;
      const plan=await originalChooseAiAction(actor,candidates);
      aiDecisions.push({
        slot:actor?.slot,unitId:actor?.unitId,candidates:candidates.length,
        rngBefore,rngAfter:port.session.rng.state>>>0,
        plan:plan?{kind:plan.kind,x:plan.x,y:plan.y,
          targetSlot:plan.target?.slot,effectId:plan.effectId,
          pathLength:plan.path?.length??0}:null
      });
      return plan;
    };
    const originalExecuteNativeStrategy=
      port.session.executeNativeStrategy.bind(port.session);
    port.session.executeNativeStrategy=async(...parameters)=>{
      const rngBefore=port.session.rng.state>>>0;
      const result=await originalExecuteNativeStrategy(...parameters);
      effectExecutions.push({
        effectId:parameters[0],targetSlot:parameters[1],rngBefore,
        rngAfter:port.session.rng.state>>>0,result
      });
      return result;
    };
    port.session.currentSide='player';
    port.session.battleStarted=true;
    port.session.openingComplete=true;
    if(seedRng!==undefined)port.session.rng.state=seedRng>>>0;
    const endTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    postTurn={
      beforeTurn,
      endTurnResult,
      currentSide:port.session.currentSide,
      inTransition:port.session.inTransition,
      busy:port.session.busy,
      scenarioId:port.session.nativeBattleScenarioId,
      currentTurn:port.session.currentTurn,
      turnLimit:port.session.turnLimit,
      runtimeMode:memory.readU8(0x004ac63c),
      stateTurnByte:memory.readU8(0x004b3d0a),
      rngState:port.session.rng.state>>>0,
      mapId:port.state.mapId,width:port.state.width,height:port.state.height,
      battleStarted:port.session.battleStarted,
      battleEnded:port.session.battleEnded,
      common:bytes(0x004b0770,0x2a8),
      actors:bytes(0x004b2c50,0x73*0x24),
      characters:bytes(0x004a1b68,0x200*0x48),
      state:bytes(0x004b3d08,1266),
      mapView:bytes(0x004b4250,84),
      unsupported:[...port.session.lastUnsupported],
      ai:{
        unsupported:[...port.session.nativeAiUnsupportedLeaves],
        deferred:[...port.session.nativeAiDeferredLeaves],
        presentation:[...port.session.nativeAiPresentationBoundaries],
        mouseGate:[...port.session.nativeAiMouseGateTrace],
        inlineAttack:[...port.session.nativeAiInlineAttackTrace],
        inlineEffect:[...port.session.nativeAiInlineEffectTrace],
        strategyResources:[...port.session.nativeStrategyResourceTrace],
        lastEffectExecution:port.session.lastAiEffectExecutionDiagnostic,
        mcall:[...port.session.nativeStrategyMcallTrace],
        targetScoreCount:port.session.nativeAiTargetScoreTrace.length,
        combatTrace:port.session.nativeCombatTrace,
        lastActionGate:port.session.lastAiActionGate,
        decisions:aiDecisions,effectExecutions,rngCalls
      }
    };
    if(additionalTurns>0){
      postTurn.followupTurns=[];
      for(let index=0;index<additionalTurns;index++){
        const beforeFollowup={
          stateTurnByte:memory.readU8(0x004b3d0a),
          rngState:port.session.rng.state>>>0,
          common:bytes(0x004b0770,0x2a8),
          actors:bytes(0x004b2c50,0x73*0x24),
          characters:bytes(0x004a1b68,0x200*0x48),
          state:bytes(0x004b3d08,1266),
          mapView:bytes(0x004b4250,84)
        };
        const traceStart={
          decisions:aiDecisions.length,effects:effectExecutions.length,
          rngCalls:rngCalls.length,combat:port.session.nativeCombatTrace.length,
          attackTail:port.session.nativeAttackTailDiagnostics?.length??0,
          inlineAttack:port.session.nativeAiInlineAttackTrace.length,
          inlineEffect:port.session.nativeAiInlineEffectTrace.length,
          mcall:port.session.nativeStrategyMcallTrace.length,
          strategyResources:port.session.nativeStrategyResourceTrace.length
        };
        const endTurnResultValue=await port.session.endTurn();
        for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
        postTurn.followupTurns.push({
          index,endTurnResult:endTurnResultValue,beforeTurn:beforeFollowup,
          currentSide:port.session.currentSide,
          busy:port.session.busy,
          currentTurn:port.session.currentTurn,
          stateTurnByte:memory.readU8(0x004b3d0a),
          rngState:port.session.rng.state>>>0,
          battleStarted:port.session.battleStarted,
          battleEnded:port.session.battleEnded,
          common:bytes(0x004b0770,0x2a8),
          actors:bytes(0x004b2c50,0x73*0x24),
          characters:bytes(0x004a1b68,0x200*0x48),
          state:bytes(0x004b3d08,1266),
          mapView:bytes(0x004b4250,84),
          unsupported:[...port.session.lastUnsupported],
          ai:{
            unsupported:[...port.session.nativeAiUnsupportedLeaves],
            deferred:[...port.session.nativeAiDeferredLeaves],
            presentation:[...port.session.nativeAiPresentationBoundaries],
            decisions:aiDecisions.slice(traceStart.decisions),
            effectExecutions:effectExecutions.slice(traceStart.effects),
            rngCalls:rngCalls.slice(traceStart.rngCalls),
            combatTrace:port.session.nativeCombatTrace.slice(traceStart.combat),
            attackTail:port.session.nativeAttackTailDiagnostics?.slice(
              traceStart.attackTail
            )??[],
            inlineAttack:port.session.nativeAiInlineAttackTrace.slice(
              traceStart.inlineAttack
            ),
            inlineEffect:port.session.nativeAiInlineEffectTrace.slice(
              traceStart.inlineEffect
            ),
            mcall:port.session.nativeStrategyMcallTrace.slice(traceStart.mcall),
            strategyResources:port.session.nativeStrategyResourceTrace.slice(
              traceStart.strategyResources
            ),
            lastEffectExecution:port.session.lastAiEffectExecutionDiagnostic,
            lastActionGate:port.session.lastAiActionGate
          }
        });
      }
    }
  }
  return{
    beforeSortie,afterSortie,branchBefore,partyLimitBefore,
    initialCharacters,initialActors,beforeCharacters,
    setupTrace,actorMutationTrace,stoppedAtOpcode,
    partySetupVisible:port.session.nativePartySetupVisible,
    runtimeMode:memory.readU8(0x004ac63c),
    stateTurnByte:memory.readU8(0x004b3d0a),
    mapId:port.state.mapId,width:port.state.width,height:port.state.height,
    battleStarted:port.session.battleStarted,
    battleEnded:port.session.battleEnded,
    battleEntryActors:port.session.nativeCampaignEntryActorTable(),
    partySelection:port.session.partySelection,
    dialogueTrace:port.session.dialogueTrace,
    speakerTokens:[...port.session.nativeDialogueSpeakerTokens],
    cachedCharacterNames:[...port.session.nativeCharacterNameCached],
    storySpeakerNameCache:[...port.session.nativeStorySpeakerNameCache.entries()]
      .map(([index,bytes])=>({index,bytes:Array.from(bytes)})),
    common:bytes(0x004b0770,0x2a8),
    actors:bytes(0x004b2c50,0x73*0x24),
    characters:bytes(0x004a1b68,0x200*0x48),
    terrain:[...port.state.terrain],
    occupancy:[...port.state.occupancy],
    scenarioRecords:(port.state.nativeScenarioConfigRecords??[])
      .map(record=>Array.from(record.bytes)),
    branch:port.session.nativeCampaignBranchState(),
    commandTraceStart,commandTrace:port.session.eexCommandTrace,
    actorCommandTrace:port.session.actorCommandTrace,
    scriptFlags:port.session.scriptFlags,
    transitions:port.session.scriptTransitionTrace,
    unsupported:[...port.session.lastUnsupported],
    postTurn
  };
  },{
  stopAfterOpcode,stopAtParty,endTurnAfterPlayer,additionalTurns,
    fillPartyBeforeStop,
    partySelectedCount,
    partyHoverCandidate,partySortHoverRow,commonBase64,
    commonRecordBase64,characterTableBase64,seedRng
});
if(stopAtParty){
  await page.waitForFunction(()=>{
    const renderer=window.nativePort?.renderer;
    return Boolean(renderer)&&!renderer.partySetupLoadPending;
  },null,{timeout:30_000});
  await page.waitForTimeout(partySettleMs);
  const partyState=await page.evaluate(()=>{
    const port=window.nativePort;
    const state=port.session.partySetupState;
    const renderer=port.renderer;
    const drawCalls=[];
    const originalDrawNativeDialogText=renderer.drawNativeDialogText;
    renderer.drawNativeDialogText=function(text,...args){
      if(text==='82'||text==='80'||text==='92'||text==='84'||text==='98'){
        drawCalls.push({text,args:args.map(value=>
          value&&typeof value==='object'
            ?{...value,controls:undefined,candidates:undefined}
            :value
        )});
      }
      return originalDrawNativeDialogText.call(this,text,...args);
    };
    renderer.draw();
    renderer.drawNativeDialogText=originalDrawNativeDialogText;
    return{
      visible:port.session.nativePartySetupVisible,
      bytes:state?Array.from(state.bytes):[],
      candidates:state?[...state.candidates]:[],
      selected:state
        ?new DataView(state.bytes.buffer).getUint32(0x108,true):undefined,
      required:state
        ?new DataView(state.bytes.buffer).getUint32(0x110,true):undefined,
      limit:state
        ?new DataView(state.bytes.buffer).getInt32(0x10c,true):undefined,
      rosterArts:port.renderer.partySetupView?.roster.map(row=>({
        unitId:row.unitId,movementArt:row.movementArt
      })),
      candidateCards:[0,1,2,3,4,5,6].map(position=>{
        const bytes=port.renderer.partySetupCandidateCards.get(position);
        return{
          position,length:bytes?.length,
          unique:bytes?new Set(bytes).size:undefined,
          head:bytes?Array.from(bytes.slice(0,16)):undefined
        };
      }),
      bounds:port.renderer.nativePartySetupBounds(),
      nameWindow:port.renderer.nativePartySetupNameWindowState(),
      palette:Array.from(port.renderer.scenePalette??[]),
      drawCalls
    };
  });
  await mkdir(dirname(partyOutput),{recursive:true});
  await page.locator('#battle').screenshot({path:partyOutput});
  await writeFile(
    partyOutput.replace(/\.png$/,'.json'),
    JSON.stringify(partyState,null,2)+'\n'
  );
  console.log(partyOutput);
}
await mkdir(dirname(output),{recursive:true});
await writeFile(output,JSON.stringify({...state,errors},null,2)+'\n');
if(selectSlot!==undefined){
  const baseScreenshot=selectedOutput
    ?selectedOutput.replace(/\.png$/,'-base.png')
    :resolve('analysis/r01-s01-web-battle-base.png');
  await mkdir(dirname(baseScreenshot),{recursive:true});
  await page.locator('#battle').screenshot({path:baseScreenshot});
  console.log(baseScreenshot);
  const selectedState=await page.evaluate(async input=>{
    const {
      slot,camera,animationPhase,weatherFrame,hoverSelected,refreshRegion,
      nativeSelectClick,clearSelectedHover
    }=input;
    const port=window.nativePort;
    for(let step=0;step<3000&&!(
      port.renderer.map?.complete&&port.renderer.scenePalette
      &&port.renderer.nativeScenePalette
    );step++){
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    if(!(port.renderer.map?.complete&&port.renderer.scenePalette
      &&port.renderer.nativeScenePalette)){
      throw new Error('Native renderer palettes did not become ready');
    }
    port.session.currentSide='player';
    port.session.battleStarted=true;
    port.session.openingComplete=true;
    const unit=port.state.units.find(candidate=>candidate.slot===slot);
    if(!unit)throw new Error(`Missing selected actor slot ${slot}`);
    const actorAddress=0x004b2c50+slot*0x24;
    port.state.memory.writeU8(actorAddress+0x0c,2);
    port.state.memory.writeU8(actorAddress+0x0e,1);
    unit.hidden=false;
    unit.hp=Math.max(1,unit.hp);
    unit.acted=false;
    unit.attackMode=1;
    if(animationPhase!==undefined){
      port.state.memory.writeU8(0x004b3d08+5,animationPhase);
    }
    if(weatherFrame!==undefined){
      port.state.memory.writeU8(0x004b3d08+0x18,weatherFrame);
    }
    if(camera){
      port.state.memory.writeU32(0x004b4254,camera.x);
      port.state.memory.writeU32(0x004b4258,camera.y);
      port.renderer.syncNativeViewCamera();
    }
    if(nativeSelectClick){
      const canvas=port.renderer.canvas;
      const point=port.renderer.tileClientPoint(unit.x,unit.y);
      const eventOptions={
        bubbles:true,clientX:point.x,clientY:point.y,button:0,buttons:1
      };
      canvas.dispatchEvent(new PointerEvent('pointerdown',eventOptions));
      canvas.dispatchEvent(new PointerEvent('pointerup',{
        ...eventOptions,buttons:0
      }));
      for(let step=0;step<200;step++){
        if(port.session.selected===unit&&port.session.reach)break;
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      if(port.session.selected!==unit||!port.session.reach){
        throw new Error(`Native click selection rejected slot ${slot}`);
      }
    }else if(!port.session.debugSelectSlot(slot)){
      throw new Error(`Native debug selection rejected slot ${slot}`);
    }
    if(hoverSelected){
      const rect=port.renderer.canvas.getBoundingClientRect();
      const point=port.renderer.tileClientPoint(unit.x,unit.y);
      const metrics=port.renderer.nativeViewMetrics();
      port.renderer.updateNativeBattlefieldHoverCell(
        (point.x-rect.left)*metrics.width/rect.width,
        (point.y-rect.top)*metrics.height/rect.height
      );
    }
    if(clearSelectedHover){
      port.renderer.clearPointerHover();
      port.renderer.clearNativeBattleUnitInformationOverlay();
      port.renderer.draw();
    }
    if(refreshRegion?.length===4){
      const targetCamera={x:port.renderer.cameraX,y:port.renderer.cameraY};
      port.renderer.nativeSurfaceInitialized=false;
      port.renderer.cameraX=0;
      port.renderer.cameraY=0;
      port.renderer.syncNativeBattlefieldCameraFields();
      port.renderer.draw();
      port.renderer.refreshNativeBattlefieldCells(
        refreshRegion[0],refreshRegion[1],refreshRegion[2],refreshRegion[3]
      );
      port.renderer.cameraX=targetCamera.x;
      port.renderer.cameraY=targetCamera.y;
      port.renderer.syncNativeBattlefieldCameraFields();
    }
    // Replays the post-refresh actor/HUD presentation without clearing the
    // preserved dirty side surface.
    port.renderer.draw();
    return{
      slot,selected:Boolean(port.session.selected),
      actionMenuReady:port.session.actionMenuReady,
      reachCells:port.session.reach?.filter(value=>value!==255).length??0,
      rendererReachCells:port.renderer.reach?.filter(value=>value!==255).length??0,
      rendererInfluenceCells:port.renderer.influence?.filter(
        value=>value!==255
      ).length??0,
      rendererRangeVisible:port.renderer.nativeRangeOverlayVisible(),
      rendererAnimating:Boolean(port.renderer.animating),
      camera:{x:port.renderer.cameraX,y:port.renderer.cameraY},
      animationPhase:port.renderer.animationPhase(),
      weatherFrame:port.state.memory.readU8(0x004b3d08+0x18),
      context0x64:port.renderer.influenceContext0x64,
      manual0x68:port.renderer.influenceManual0x68,
      canvas:{width:port.renderer.canvas.width,height:port.renderer.canvas.height},
      canvasCss:{
        width:port.renderer.canvas.getBoundingClientRect().width,
        height:port.renderer.canvas.getBoundingClientRect().height
      },
      canvasPng:port.renderer.canvas.toDataURL('image/png')
    };
  },{slot:selectSlot,camera,animationPhase,weatherFrame,hoverSelected,
    nativeSelectClick,clearSelectedHover,
    refreshRegion});
  await page.waitForTimeout(300);
  const screenshotPath=selectedOutput??resolve(
    `analysis/r01-s01-web-selected-slot-${selectSlot}.png`
  );
  await mkdir(dirname(screenshotPath),{recursive:true});
  await page.locator('#battle').screenshot({path:screenshotPath});
  if(canvasOutput){
    await mkdir(dirname(canvasOutput),{recursive:true});
    await writeFile(
      canvasOutput,
      Buffer.from(selectedState.canvasPng.split(',')[1],'base64')
    );
    delete selectedState.canvasPng;
    console.log(canvasOutput);
  }
  await writeFile(
    screenshotPath.replace(/\.png$/,'.json'),
    JSON.stringify(selectedState,null,2)+'\n'
  );
  console.log(screenshotPath);
}
console.log(output);
await browser.close();
