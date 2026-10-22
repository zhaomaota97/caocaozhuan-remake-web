import '../styles.css';
import '../native/registerAll';
import {BrowserNativeSoundHost} from '../host/audio';
import {BattleCanvas} from '../host/battleCanvas';
import {DialogueHost} from '../host/dialogue';
import {nativeFunctions} from '../native/registry';
import {
  nativeFormatBattleTurnLabel,nativeRefreshBattleHud
} from '../native/functions/battleHud';
import battleMapNames from '../../data/rules/battle-map-names.json';
import battleTurnLimits from '../../data/rules/battle-turn-limits.json';
import classMovement from '../../data/rules/class-movement.json';
import classAttackRanges from '../../data/rules/class-attack-ranges.json';
import itemCategories from '../../data/rules/item-categories.json';
import equipmentAttributes from '../../data/rules/native-equipment-attributes.json';
import itemCatalog from '../../data/mappings/item-catalog.json';
import terrainNames from '../../data/mappings/terrain-names.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import treasureCatalog from '../../data/mappings/treasure-catalog.json';
import nativeClassNames from '../../data/mappings/native-class-names.json';
import nativeUnitInfoMessages from '../../data/mappings/native-unit-info-messages.json';
import {
  nativeReadBattleSave,readNativeBattleStatePartition,
  nativeWriteBattleSave,writeNativeBattleStatePartition
} from '../native/save/battleSave';
import {
  nativeReadScenarioObject,nativeWriteScenarioObject
} from '../native/save/scenarioObject';
import {nativeSaveListSelection} from '../native/save/dialog';
import nativeSaveHeaders from '../../data/mappings/native-save-headers.json';
import {
  nativeDecodeSaveHeader,nativeSaveSlotHeader,
  type NativeSaveHeaderManifest,type NativeSaveHeaderValues
} from '../native/save/header';
import {nativeSaveListDescription} from '../native/save/list';
import {nativePositionMenuPopup} from '../native/functions/menuDialog';
import {
  nativeStrategyCostAvailable,nativeStrategyEffectLabel,nativeStrategyEffectType
} from '../native/functions/effectTable';
import {loadS00State,type S00UnitView} from '../native/state/s00';
import {loadNativeScenarioState} from '../native/state/scenario';
import {S00Session} from './session';
import {nativeFormatUnitName} from '../native/functions/recordLeaves';
import {
  nativeUnitInfoBiography,nativeUnitInfoClassDescription,
  nativeUnitInfoClassTraits,nativeUnitInfoEquipmentPage,
  nativeUnitInfoMoveText,nativeUnitInfoSnapshot,nativeUnitInfoStatusText
} from '../native/functions/unitInfo';
import {nativePartyAvailable} from '../native/script/partySelectionCommand';
import {nativeUnitMovementArt} from '../native/functions/animation';
import {
  nativeDispatchActionMenuCommand,nativePositionActionMenu,
  nativeResetActionMenu,nativeUpdateActionMenuControls
} from '../native/functions/actionMenu';
import {
  nativeCommitEnvironmentSettings
} from '../native/functions/settingsDialog';
import {
  nativeDispatchBattleCommand,nativeEndTurnCommand,
  nativeNextUnexecutedUnitCommand,nativeOpenSmallMapCommand,
  nativeOpenVictoryConditions
} from '../native/functions/battleWindowProcedures';

const nativeUnitInfoMessageBlocks=new Map<number,Uint8Array>(
  nativeUnitInfoMessages.entries.map(entry=>[
    entry.index,
    Uint8Array.from(
      entry.gbkHex.match(/../g)?.map(value=>Number.parseInt(value,16))??[]
    )
  ])
);

const canvas=document.querySelector<HTMLCanvasElement>('#battle');
const inspector=document.querySelector<HTMLElement>('#inspector');
const status=document.querySelector<HTMLElement>('#status');
const details=document.querySelector<HTMLElement>('#details');
const scenarioSelect=document.querySelector<HTMLSelectElement>('#scenario-select');
const storySelect=document.querySelector<HTMLSelectElement>('#story-select');
const endTurn=document.querySelector<HTMLButtonElement>('#end-turn');
const saveBattle=document.querySelector<HTMLButtonElement>('#save-battle');
const loadBattle=document.querySelector<HTMLButtonElement>('#load-battle');
const settingsBattle=document.querySelector<HTMLButtonElement>('#settings-battle');
const phaseBanner=document.querySelector<HTMLElement>('#phase-banner');
const phaseLabel=document.querySelector<HTMLElement>('#phase-label');
const actionMenu=document.querySelector<HTMLElement>('#action-menu');
const itemMenu=document.querySelector<HTMLElement>('#item-menu');
const itemList=document.querySelector<HTMLElement>('#item-list');
const itemMenuCancel=document.querySelector<HTMLButtonElement>('#item-menu-cancel');
const strategyMenu=document.querySelector<HTMLElement>('#strategy-menu');
const strategyList=document.querySelector<HTMLElement>('#strategy-list');
const strategyMenuCancel=document.querySelector<HTMLButtonElement>('#strategy-menu-cancel');
const saveDialog=document.querySelector<HTMLElement>('#save-dialog');
const saveDialogTitle=document.querySelector<HTMLElement>('#save-dialog-title');
const saveDialogPrompt=document.querySelector<HTMLElement>('#save-dialog-prompt');
const saveSlotList=document.querySelector<HTMLElement>('#save-slot-list');
const saveDialogCancel=document.querySelector<HTMLButtonElement>('#save-dialog-cancel');
if(!canvas||!inspector||!status||!details||!scenarioSelect||!storySelect||!endTurn||!saveBattle||!loadBattle||!settingsBattle
  ||!phaseBanner||!phaseLabel||!actionMenu||!saveDialog||!saveDialogTitle
  ||!itemMenu||!itemList||!itemMenuCancel
  ||!strategyMenu||!strategyList||!strategyMenuCancel
  ||!saveDialogPrompt||!saveSlotList||!saveDialogCancel){
  throw new Error('Missing application shell');
}

const audio=new BrowserNativeSoundHost();
document.addEventListener('pointerdown',()=>audio.resume(),{once:true});

const query=new URLSearchParams(location.search);
const arenaRequested=query.get('arena')==='1';
const debugModeKey='native-port:debug:enabled';
const debugQuery=query.get('debug');
const debugMode=debugQuery==='1'
  ||(debugQuery!=='0'&&localStorage.getItem(debugModeKey)==='1');
const chromeRequested=query.get('chrome')==='1';
const chromeSuppressed=query.get('chrome')==='0';
const debugChrome=chromeRequested||(debugMode&&!chromeSuppressed);
inspector.hidden=!debugChrome;
document.body.classList.toggle('debug-chrome',debugChrome);
const debugSkipStoryKey='native-port:debug:skip-story';
const debugCoordinatesKey='native-port:debug:coordinates';
const debugSkipStory=query.get('skipStory')==='1'
  ||(debugMode&&localStorage.getItem(debugSkipStoryKey)!=='0');
const debugCoordinates=query.get('coords')==='1'
  ||(debugMode&&localStorage.getItem(debugCoordinatesKey)==='1');
const dialogue=new DialogueHost({
  skipPresentation:debugSkipStory,
  presentation:{
    show:(speaker,text)=>renderer.showNativeDialogueLine(speaker,text),
    choose:(options)=>renderer.showNativeDialogueChoices(options),
    hide:()=>renderer.hideNativeDialogue()
  }
});
const storyValue=arenaRequested?null:query.get('story');
const requestedStory=storyValue===null?undefined:Number(storyValue);
if(requestedStory!==undefined
  &&(!Number.isInteger(requestedStory)||requestedStory<0||requestedStory>58)){
  throw new Error(`Unsupported story ${requestedStory}`);
}
const requestedScenario=arenaRequested?0
  :requestedStory===undefined?Number(query.get('scenario')??0):0;
if(!Number.isInteger(requestedScenario)||requestedScenario<0||requestedScenario>57){
  throw new Error(`Unsupported scenario ${requestedScenario}`);
}
scenarioSelect.replaceChildren(...Array.from({length:58},(_,scenario)=>{
  const option=document.createElement('option');
  option.value=String(scenario);
  option.textContent=`S_${String(scenario).padStart(2,'0')}`;
  option.selected=scenario===requestedScenario;
  return option;
}));
scenarioSelect.addEventListener('change',()=>{
  const url=new URL(location.href);
  url.searchParams.delete('story');
  url.searchParams.set('scenario',scenarioSelect.value);
  location.href=url.toString();
});
storySelect.replaceChildren(
  Object.assign(document.createElement('option'),{value:'',textContent:'剧情模式'}),
  ...Array.from({length:59},(_,story)=>{
    const option=document.createElement('option');
    option.value=String(story);
    option.textContent=`R_${String(story).padStart(2,'0')}`;
    option.selected=story===requestedStory;
    return option;
  })
);
storySelect.addEventListener('change',()=>{
  const url=new URL(location.href);
  if(storySelect.value==='')url.searchParams.delete('story');
  else url.searchParams.set('story',storySelect.value);
  url.searchParams.delete('scenario');
  location.href=url.toString();
});
const state=requestedScenario===0?loadS00State():await loadNativeScenarioState(requestedScenario);
const scenarioSuffix=String(requestedScenario).padStart(2,'0');
document.querySelector<HTMLElement>('#inspector h1')!.textContent=
  arenaRequested?'TEST ARENA'
    :requestedStory===undefined?`S_${scenarioSuffix}`:`R_${String(requestedStory).padStart(2,'0')}`;
let session:S00Session|undefined;
let phaseTimer:number|undefined;
let shownPhase:'ally'|'enemy'|'player'|undefined;
let shownNativePhase:'ally'|'enemy'|'player'|undefined;
let saveDialogMode:'save'|'load'='save';
let pendingSaveSlot=0;
const saveListDialog={bytes:new Uint8Array(0x20)};
const saveListRows=Uint32Array.from({length:10},(_,slot)=>slot);
const nativeSavePartitions=new Map<number,{s:Uint8Array;d:Uint8Array;e:Uint8Array}>();
const nativeActionFrame={bytes:new Uint8Array(0x60)};
const nativeActionView={bytes:new Uint8Array(0x60)};

const writeNativeActionDword=(offset:number,value:number)=>{
  new DataView(
    nativeActionFrame.bytes.buffer,nativeActionFrame.bytes.byteOffset
  ).setUint32(offset,value,true);
};

const writeNativeActionViewDword=(offset:number,value:number)=>{
  new DataView(
    nativeActionView.bytes.buffer,nativeActionView.bytes.byteOffset
  ).setUint32(offset,value,true);
};

const nativeActionEnabled:Record<number,boolean>={2:true};
const setActionControlEnabled=(controlId:number,enabled:boolean)=>{
  nativeActionEnabled[controlId]=enabled;
  const button=actionMenu.querySelector<HTMLButtonElement>(`[data-command="${controlId}"]`);
  if(button)button.disabled=!enabled;
};

const dispatchActionChoice=(command:number):number=>{
  writeNativeActionDword(0x24,0);
  nativeActionFrame.bytes[0x28]=0;
  nativeDispatchActionMenuCommand(nativeActionFrame,0x111,command,0,{
    endDialog:()=>{},
    invokeBase:()=>{}
  });
  return nativeActionFrame.bytes[0x28]??0;
};

const partySetupPanel=document.createElement('section');
partySetupPanel.id='party-setup';
partySetupPanel.className='party-setup';
partySetupPanel.hidden=true;
partySetupPanel.setAttribute('role','dialog');
partySetupPanel.setAttribute('aria-label','队伍编成');
const partySetupTitle=document.createElement('h2');
const partySetupSlots=document.createElement('div');
partySetupSlots.className='party-setup-slots';
partySetupTitle.textContent='队伍编成';
partySetupPanel.append(partySetupTitle,partySetupSlots);
document.body.append(partySetupPanel);

const unitInfoButton=document.createElement('button');
unitInfoButton.id='unit-info';
unitInfoButton.type='button';
unitInfoButton.textContent='武将情报';
unitInfoButton.disabled=true;
endTurn.parentElement?.insertBefore(unitInfoButton,endTurn);

const unitInfoDialog=document.createElement('section');
unitInfoDialog.id='unit-info-dialog';
unitInfoDialog.className='native-unit-info';
unitInfoDialog.hidden=true;
unitInfoDialog.setAttribute('role','dialog');
unitInfoDialog.setAttribute('aria-modal','true');
unitInfoDialog.setAttribute('aria-label','武将情报');
const unitInfoHeading=document.createElement('h2');
const unitInfoBody=document.createElement('div');
unitInfoBody.className='native-unit-info-body';
const unitInfoPortrait=document.createElement('img');
unitInfoPortrait.alt='武将头像';
const unitInfoFields=document.createElement('dl');
unitInfoBody.append(unitInfoPortrait,unitInfoFields);
const unitInfoClose=document.createElement('button');
unitInfoClose.type='button';
unitInfoClose.textContent='关闭';
unitInfoDialog.append(unitInfoHeading,unitInfoBody,unitInfoClose);
document.body.append(unitInfoDialog);

const nativePartyRoster=(candidates:readonly number[])=>{
  const commonOffset=0x004b0770-state.memory.base;
  const common={bytes:state.memory.bytes.subarray(commonOffset,commonOffset+0x2a8)};
  const actors=Array.from({length:0x73},(_,slot)=>{
    const address=0x004b2c50+slot*0x24;
    const affiliation=state.memory.readU8(address+5);
    return {
      slot,unitId:state.memory.readU16(address),
      statusClass:state.memory.readU8(address+0x0c),
      affiliation:affiliation<4?affiliation:0
    };
  });
  return candidates.map(identity=>{
    const address=0x004a1b68+identity*0x48;
    const offset=address-state.memory.base;
    const character={bytes:state.memory.bytes.subarray(offset,offset+0x48)};
    const unit=state.units.find(candidate=>candidate.unitId===identity);
    const snapshot=nativeUnitInfoSnapshot(
      character,common,actors,state.memory.readU8(0x004ac63c)===3
    );
    const classId=state.memory.readU8(address+0x2b);
    return {
      unitId:identity,
      name:snapshot.name||unit?.name||`unit ${identity}`,
      className:snapshot.className,
      level:state.memory.readU8(address+0x2c),
      experience:state.memory.readU8(address+0x2d),
      portraitIndex:snapshot.portraitIndex,
      movementArt:nativeUnitMovementArt(character),
      hp:unit?.hp??state.memory.readU32(address+0x1c),
      maxHp:unit?.maxHp??state.memory.readU32(address+0x1c),
      mp:unit?.mp??state.memory.readU8(address+0x20),
      maxMp:unit?.maxMp??state.memory.readU8(address+0x20),
      attack:unit?.attack??state.memory.readU8(address+0x15),
      spirit:unit?.spirit??state.memory.readU8(address+0x16),
      defense:unit?.defense??state.memory.readU8(address+0x17),
      agility:unit?.agility??state.memory.readU8(address+0x18),
      luck:unit?.luck??state.memory.readU8(address+0x19),
      move:classMovement.find(row=>row.id===classId)?.baseMove??0
    };
  });
};

const updatePartySetup=()=>{
  const setup=session?.partySetup;
  const setupState=session?.partySetupState;
  const visible=Boolean(session?.nativePartySetupVisible&&setup&&setupState);
  partySetupPanel.hidden=!visible;
  if(!visible||!setup||!setupState){
    renderer.hideNativePartySetup();
    return;
  }
  partySetupSlots.replaceChildren(...Array.from({length:4},(_,slot)=>{
    const row=document.createElement('div');
    const id=setup.forced[slot];
    const unit=state.units.find(candidate=>candidate.unitId===id);
    row.textContent=id===undefined||id===0xffff||id===0
      ?`${slot+1}. 空位`
      :`${slot+1}. ${unit?.name??`武将 ${id}`}`;
    return row;
  }));
  const meta=document.createElement('p');
  const excluded=setup.excluded.filter(id=>id!==0&&id!==0xffff);
  meta.textContent=`上限 ${setup.limit}${excluded.length?` · 排除 ${excluded.join(', ')}`:''}`;
  partySetupSlots.append(meta);
  const roster=Array.from({length:512},(_,identity)=>{
    const address=0x004a1b68+identity*0x48;
    if(state.memory.readU8(address+0x2a)!==0)return undefined;
    const offset=address-state.memory.base;
    const character={bytes:state.memory.bytes.subarray(offset,offset+0x48)};
    const resolved=identity;
    const classId=state.memory.readU8(address+0x2b);
    const unit=state.units.find(candidate=>candidate.unitId===resolved);
    return {
      unitId:resolved,
      name:new TextDecoder('gbk').decode(nativeFormatUnitName(character))
        ||unit?.name||`武将 ${resolved}`,
      className:nativeClassNames.rows.find(
        row=>row.classId===classId
      )?.name??String(classId),
      level:state.memory.readU8(address+0x2c),
      hp:unit?.hp??0,mp:unit?.mp??0
    };
  }).filter((row):row is NonNullable<typeof row>=>Boolean(row));
  renderer.showNativePartySetup({
    state:setupState,
    limit:new DataView(setupState.bytes.buffer).getInt32(0x10c,true),
    forced:[...setup.forced],
    excluded:[...setup.excluded],
    roster:nativePartyRoster(setupState.candidates),
    onCandidate:(x,y)=>session?.clickPartySetupCandidateAt(x,y),
    onSelected:(x,y)=>session?.clickPartySetupSelectedAt(x,y),
    onConfirm:()=>session?.confirmPartySetup(),
    onCancel:()=>session?.cancelPartySetup()
  });
  positionCanvasModal(partySetupPanel,615,494);
};

const nativeHudPhaseNames={
  ally:'\u53cb\u519b\u56de\u5408',
  enemy:'\u654c\u519b\u56de\u5408',
  player:'\u6211\u65b9\u56de\u5408'
} as const;

const updateNativeHud=()=>{
  const mapName=requestedStory===undefined
    ?(battleMapNames[requestedScenario]??`S_${scenarioSuffix}`)
    :`R_${String(requestedStory).padStart(2,'0')}`;
  const phase=session?.battleStarted&&session.currentSide
    ?nativeHudPhaseNames[session.currentSide]:'\u5267\u60c5\u9636\u6bb5';
  const turn=session?.currentTurn??0;
  const turnLimit=session?.turnLimit||battleTurnLimits[requestedScenario]||0;
  const turnName=nativeFormatBattleTurnLabel(turn+1,turnLimit||0);
  renderer.setNativeHud(
    mapName,turnName,
    Boolean(session?.openingComplete),
    turn+1,turnLimit
  );
  let hudUpdated=false;
  nativeRefreshBattleHud({
    target:'main',mainWindow:'main',mapName:'map-name',
    turnName:'turn-name',smallMap:'small-map',
    dependencies:{
      invalidate:()=>{},
      update:()=>{hudUpdated=true;}
    }
  });
  if(hudUpdated)renderer.refresh();
  if(session?.battleStarted&&shownNativePhase!==session.currentSide){
    shownNativePhase=session.currentSide;
    renderer.showNativeTurnNotice(nativeHudPhaseNames[session.currentSide]);
  }
};

const updateStatus=()=>{
  const shown=state.units.filter(unit=>!unit.hidden).length;
  renderer.setNativeApplicationMenuMode(
    session?.openingComplete&&!session.inTransition?1:0,
    state.memory.readU8(0x004ac63c)===3
  );
  updateNativeHud();
  const phase=session?.battleStarted
    ?{ally:'我军回合',enemy:'敌军回合',player:'我方回合'}[session.currentSide]
    :'剧情阶段';
  status.textContent=`原生单位 ${shown} / ${state.units.length}，第 ${(session?.currentTurn??0)+1} 回合 · ${phase}，已注册函数 ${nativeFunctions().length}`;
  endTurn.disabled=!session?.openingComplete||Boolean(session?.inTransition)
    ||session?.currentSide!=='player'||Boolean(session?.battleEnded);
  saveBattle.disabled=!session?.openingComplete||Boolean(session?.inTransition);
  loadBattle.disabled=!session?.openingComplete||Boolean(session?.inTransition);
  settingsBattle.disabled=!session?.openingComplete;
  unitInfoButton.disabled=!session?.selected||Boolean(session?.inTransition);
  updatePartySetup();
  if(session?.inTransition&&session.openingComplete&&shownPhase!==session.currentSide){
    shownPhase=session.currentSide;
    phaseLabel.textContent={ally:'我军回合',enemy:'敌军回合',player:'我方回合'}[session.currentSide];
    phaseBanner.dataset.phase=session.currentSide;
    phaseBanner.hidden=false;
    window.clearTimeout(phaseTimer);
    phaseTimer=window.setTimeout(()=>{phaseBanner.hidden=true;},900);
    phaseBanner.hidden=true;
  }
};

const showUnit=(unit:S00UnitView)=>{
  const address=(0x004b2c50+unit.slot*0x24).toString(16).toUpperCase().padStart(8,'0');
  const characterAddress=0x004a1b68+unit.unitId*0x48;
  const characterOffset=characterAddress-state.memory.base;
  const character={bytes:state.memory.bytes.subarray(characterOffset,characterOffset+0x48)};
  const nativeName=new TextDecoder('gbk').decode(nativeFormatUnitName(character));
  details.textContent=[
    `${nativeName||unit.name}  slot ${unit.slot}`,
    `actor 0x${address}`,
    `unitId ${unit.unitId}`,
    `坐标 ${unit.x},${unit.y}`,
    `兵种 ${unit.classId}`,
    `HP ${unit.hp}/${unit.maxHp}`,
    `MP ${unit.mp}`,
    `阵营 ${unit.side}`
  ].join('\n');
};

const nativeCommandState=()=>({
  bytes:state.memory.bytes.subarray(
    0x004b3d08-state.memory.base,
    0x004b3d08-state.memory.base+0x20
  )
});
const nativeBattleView=()=>({
  bytes:state.memory.bytes.subarray(
    0x004b4250-state.memory.base,
    0x004b4250-state.memory.base+0x54
  )
});

const renderer=new BattleCanvas(canvas,state,(x,y)=>void session!.clickTile(x,y).then(()=>{
  if(session?.selected)showUnit(session.selected);
  if(session?.actionMode!=='item')hideItemMenuOverlay();
  if(session?.actionMode!=='strategy')hideStrategyMenuOverlay();
  refreshActionMenu();
}),command=>nativeDispatchBattleCommand(command,{
  save:()=>saveBattle.click(),
  load:()=>loadBattle.click(),
  versionInfo:()=>openNativeVersionInfo(),
  close:()=>requestNativeEndGame(),
  roster:()=>openNativeRosterOverview(),
  victory:()=>openNativeVictoryConditions(),
  settings:()=>settingsBattle.click(),
  smallMap:()=>nativeOpenSmallMapCommand({
    runtimeModeThree:()=>state.memory.readU8(0x004ac63c)===3,
    isVisible:()=>renderer.nativeSmallMapState().visible,
    loadSmallMap:()=>{},
    showSmallMap:()=>renderer.setNativeSmallMapVisible(true),
    bringSmallMapToTop:()=>renderer.refresh()
  }),
  endTurn:()=>nativeEndTurnCommand(
    nativeCommandState(),nativeBattleView(),{
      beginDrawing:()=>{},
      clearBattlefield:()=>{},
      drawBattlefield:()=>{},
      endDrawing:()=>{}
    },{
      runtimeModeThree:()=>state.memory.readU8(0x004ac63c)===3,
      advanceTurn:()=>endTurn.click()
    }
  ),
  nextUnexecutedUnit:()=>nativeNextUnexecutedUnitCommand(
    nativeCommandState(),{
      runtimeModeThree:()=>state.memory.readU8(0x004ac63c)===3,
      focusNextUnit:()=>focusNextUnexecutedUnit()
    }
  ),
  itemOverview:()=>openNativeItemOverview(),
  terrainOverview:()=>openNativeTerrainOverview(),
  treasureCatalog:()=>openNativeTreasureCatalog()
}),(x,y)=>{
  if(!saveDialog.hidden){
    closeSaveDialogs();
    session?.playUiCancelSound();
    return;
  }
  if(!itemMenu.hidden){
    hideItemMenuOverlay();
    session?.cancelSelection();
    session?.playUiCancelSound();
    return;
  }
  if(!strategyMenu.hidden){
    hideStrategyMenuOverlay();
    session?.cancelSelection();
    session?.playUiCancelSound();
    return;
  }
  if(session?.actionMode){
    session.cancelSelection();
    session.playUiCancelSound();
    return;
  }
  const unit=x>=0&&y>=0
    ?state.units.find(candidate=>
      !candidate.hidden&&candidate.hp>0
      &&candidate.x===x&&candidate.y===y
    )
    :undefined;
  if(unit){
    showUnitInfo(unit);
    return;
  }
  session?.cancelSelection();
  session?.playUiCancelSound();
});
renderer.setDebugCoordinates(debugCoordinates);
const hideActionMenuOverlay=()=>{
  actionMenu.hidden=true;
  renderer.hideNativeActionMenu();
};
const hideStrategyMenuOverlay=()=>{
  strategyMenu.hidden=true;
  renderer.hideNativeStrategyMenu();
};
const hideItemMenuOverlay=()=>{
  itemMenu.hidden=true;
  renderer.hideNativeItemMenu();
};
const positionCanvasModal=(
  element:HTMLElement,width:number,height:number
)=>{
  const rect=canvas.getBoundingClientRect();
  element.style.left=`${rect.left+(rect.width-width)/2}px`;
  element.style.top=`${rect.top+(rect.height-height)/2}px`;
  element.style.transform='none';
};
const positionNativeBattlePopup=(
  element:HTMLElement,width:number,height:number
)=>{
  const metrics=renderer.nativeViewMetrics();
  nativePositionMenuPopup(width,height,{
    clientToScreen:(x,y)=>({
      x:metrics.rect.left+x*metrics.rect.width/metrics.width,
      y:metrics.rect.top+y*metrics.rect.height/metrics.height
    }),
    setWindowPosition:(x,y,nativeWidth,nativeHeight)=>{
      element.style.left=`${x}px`;
      element.style.top=`${y}px`;
      element.style.width=`${nativeWidth*metrics.rect.width/metrics.width}px`;
      element.style.height=`${nativeHeight*metrics.rect.height/metrics.height}px`;
      element.style.transform='none';
    }
  });
};
const applyNativeMenuControlLayout=(
  menu:HTMLElement,
  controls:Array<{
    controlId:number;left:number;top:number;width:number;height:number;
  }>,
  scaleX:number,scaleY:number,
  controlIds:readonly number[]=[1313,2]
)=>{
  for(const control of controls){
    if(!controlIds.includes(control.controlId))continue;
    const element=menu.querySelector<HTMLElement>(
      `[data-native-control="${control.controlId}"]`
    );
    if(!element)continue;
    element.style.left=`${control.left*scaleX}px`;
    element.style.top=`${control.top*scaleY}px`;
    element.style.width=`${control.width*scaleX}px`;
    element.style.height=`${control.height*scaleY}px`;
  }
};
let unexecutedCursor=-1;
const focusNextUnexecutedUnit=()=>{
  const candidates=state.units
    .filter(unit=>unit.side==='player'&&!unit.hidden&&unit.hp>0&&!unit.acted)
    .sort((first,second)=>first.slot-second.slot);
  if(!candidates.length){
    details.textContent='没有未行动的部队。';
    return;
  }
  const index=candidates.findIndex(unit=>unit.slot>unexecutedCursor);
  const unit=candidates[index<0?0:index];
  unexecutedCursor=unit.slot;
  void session?.clickTile(unit.x,unit.y).then(async()=>{
    await renderer.focusCell(unit.x,unit.y);
    details.textContent=`未行动部队：${unit.name}`;
    updateStatus();
  });
};
const openNativeRosterOverview=()=>{
  const rosterRows=state.units
    .filter(unit=>!unit.hidden)
    .sort((first,second)=>first.slot-second.slot)
    .map(unit=>({
      battleSlot:unit.slot,
      unitId:unit.unitId,
      statusClass:2,
      classId:unit.classId,
      name:unit.name,
      className:nativeClassNames.rows.find(
        row=>row.classId===unit.classId
      )?.name??String(unit.classId),
      level:unit.nativeLevel,
      experience:state.memory.readU8(
        0x004a1b68+unit.unitId*0x48+0x2d
      ),
      hp:unit.hp,maxHp:unit.maxHp,mp:unit.mp,maxMp:unit.maxMp,
      attack:unit.attack,spirit:unit.spirit,defense:unit.defense,
      agility:unit.agility,luck:unit.luck
    }));
  renderer.showNativeToolbarDialog({
    templateId:186,title:'部队情报一览',
    headers:['武将','兵种','Lv','Exp','HP','MP','攻击','精神','防御','爆发','士气'],
    rows:[],rosterRows,
    onRosterUnit:(unitId)=>{
      const unit=state.units.find(candidate=>candidate.unitId===unitId);
      if(!unit)return;
      renderer.hideNativeToolbarDialog();
      showUnitInfo(unit);
    }
  });
};
const openNativeVictoryConditions=()=>{
  nativeOpenVictoryConditions({
    runtimeModeThree:()=>state.memory.readU8(0x004ac63c)===3,
    scenarioIndex:()=>state.memory.readU32(0x004b3d08),
    beginPresentationSuspension:()=>{},
    scenarioText:()=>(session?.scenarioText??'').trim(),
    textBytes:text=>Array.from(text).reduce(
      (count,character)=>count+(character.charCodeAt(0)<0x100?1:2),0
    ),
    fallbackText:()=>'\u73b0\u5728\u65e0\u6cd5\u663e\u793a',
    title:()=>'\u80dc\u5229\u6761\u4ef6',
    showTextDialog:(title,text)=>{
      renderer.showNativeConfirm(title,text,()=>{},undefined,339);
    },
    waitForPresentationDepth:()=>{},
    centerScenarioCamera:()=>{},
    endPresentationSuspension:()=>{}
  });
};
const openNativeVersionInfo=()=>{
  renderer.showNativeToolbarDialog({
    templateId:348,title:'\u7248\u672c\u60c5\u62a5',headers:[],rows:[]
  });
};
const openNativeItemOverview=()=>{
  const row=(entry:typeof itemCatalog.entries[number])=>({
    name:entry.name,level:null,maxLevel:null,
    attribute:entry.categoryLabel,upgrade:'--',
    effect:String(entry.effectByte),price:entry.valueAtLevel0,
    total:session?.consumableStockCount(entry.id)??0,
    equipped:false,salePrice:null,special:null,
    stock:session?.consumableStockCount(entry.id)??0,owner:null
  });
  renderer.showNativeToolbarDialog({
    templateId:325,title:'道具一览',headers:[],rows:[],
    itemViews:{
      weapons:itemCatalog.entries
        .filter(entry=>entry.categoryByte<63).map(row),
      items:itemCatalog.entries
        .filter(entry=>entry.categoryByte>=63).map(row)
    }
  });
};
const openNativeTerrainOverview=()=>{
  const terrainRows=terrainNames.slice(0,28).map((name,terrainId)=>({
    terrainId,name,
    costs:Array.from({length:13},(_,column)=>
      terrainMovement[column]?.costs[terrainId]??0xff
    )
  }));
  renderer.showNativeToolbarDialog({
    templateId:335,title:'地形情报一览',headers:[],rows:[],terrainRows
  });
};
const openNativeTreasureCatalog=()=>{
  renderer.showNativeToolbarDialog({
    templateId:333,title:'宝物图鉴',headers:[],rows:[],
    treasureEntries:treasureCatalog.entries.map(entry=>({
      number:entry.number,itemId:entry.itemId,name:entry.name,
      categoryLabel:entry.categoryLabel,price:entry.price,
      discovered:entry.discovered,iconUrl:entry.iconUrl,
      description:entry.description,
      effectText:entry.effectText,
      additionalEffectText:entry.additionalEffectText,
      equipGroups:entry.equipGroups
    }))
  });
};
const requestNativeEndGame=()=>{
  renderer.showNativeConfirm(
    '三国志曹操传','是否结束游戏？',
    ()=>{
      window.close();
      details.textContent='游戏已结束。';
    }
  );
};
renderer.setNativeHud(
  arenaRequested?'TEST ARENA'
    :requestedStory===undefined?`S_${scenarioSuffix}`:`R_${String(requestedStory).padStart(2,'0')}`,
  requestedStory===undefined?'原生场景 + 函数级运行时':'原生剧情画面 + 函数级运行时'
);

if(arenaRequested){
  renderer.setNativeHud(
    'TEST ARENA','曹操 vs 单一敌人 · 无限HP · 全策略/道具'
  );
}

const showUnitInfo=(unit:S00UnitView,preserveTab=false)=>{
  const characterAddress=0x004a1b68+unit.unitId*0x48;
  const characterOffset=characterAddress-state.memory.base;
  const character={
    bytes:state.memory.bytes.subarray(characterOffset,characterOffset+0x48)
  };
  const commonOffset=0x004b0770-state.memory.base;
  const actors=Array.from({length:0x73},(_,slot)=>{
    const address=0x004b2c50+slot*0x24;
    const affiliation=state.memory.readU8(address+5);
    return {
      slot,unitId:state.memory.readU16(address),
      statusClass:state.memory.readU8(address+0x0c),
      affiliation:affiliation<4?affiliation:0
    };
  });
  const snapshot=nativeUnitInfoSnapshot(
    character,
    {bytes:state.memory.bytes.subarray(commonOffset,commonOffset+0x2a8)},
    actors,state.memory.readU8(0x004ac63c)===3
  );
  const biographyBytes=new Uint8Array(201);
  nativeUnitInfoBiography(biographyBytes,snapshot.unitId,{
    messageBlock:index=>nativeUnitInfoMessageBlocks.get(index)
  });
  const biographyEnd=biographyBytes.indexOf(0);
  const biography=new TextDecoder('gbk').decode(
    biographyBytes.subarray(0,biographyEnd<0?200:biographyEnd)
  );
  const classDescriptionBytes=new Uint8Array(201);
  nativeUnitInfoClassDescription(
    classDescriptionBytes,character.bytes[0x2b]??0,{
      messageBlock:index=>nativeUnitInfoMessageBlocks.get(index)
    }
  );
  const classDescriptionEnd=classDescriptionBytes.indexOf(0);
  const classDescription=new TextDecoder('gbk').decode(
    classDescriptionBytes.subarray(
      0,classDescriptionEnd<0?200:classDescriptionEnd
    )
  );
  const battleSummary=nativePartyAvailable({
    byte2a:character.bytes[0x2a]??0
  })
    ?`出击数 ${String(character.bytes[0x27]??0).padStart(2,' ')}  `
      +`撤退数 ${String(character.bytes[0x29]??0).padStart(2,' ')}`
    :'';
  unitInfoHeading.textContent=snapshot.name||unit.name;
  const portrait=renderer.portraitDataUrl(snapshot.portraitIndex);
  unitInfoPortrait.hidden=!portrait;
  if(portrait)unitInfoPortrait.src=portrait;
  const rows:[string,string][]=[
    ['职业',snapshot.className],
    ['等级',String(snapshot.level)],
    ['经验',String(snapshot.experience)],
    ['HP',`${unit.hp} / ${unit.maxHp}`],
    ['MP',`${unit.mp} / ${unit.maxMp}`],
    ['攻击',String(unit.attack)],
    ['防御',String(unit.defense)],
    ['敏捷',String(unit.agility)],
    ['幸运',String(unit.luck)],
    ['精神',String(unit.spirit)],
    ['战场槽',snapshot.actorSlot===0xff?'未出场':String(snapshot.actorSlot)],
    ['阵营代码',String(snapshot.affiliation)],
    ['单位 ID',String(snapshot.unitId)],
    ['坐标',`${unit.x}, ${unit.y}`],
    ['装备',unit.equipmentSlots.map(slot=>
      `${slot.slot}:${slot.itemId}(${slot.byte1},${slot.byte2})`
    ).join('  ')]
  ];
  const unitInfoUnits=state.units
    .filter(candidate=>candidate.side!=='enemy'&&!candidate.hidden)
    .sort((first,second)=>first.slot-second.slot);
  const unitInfoIndex=unitInfoUnits.findIndex(candidate=>candidate.slot===unit.slot);
  const previous=unitInfoIndex>0?unitInfoUnits[unitInfoIndex-1]:undefined;
  const next=unitInfoIndex>=0?unitInfoUnits[unitInfoIndex+1]:undefined;
  const actorAddress=snapshot.actorSlot===0xff
    ?undefined
    :0x004b2c50+snapshot.actorSlot*0x24;
  const actorRecord=actorAddress===undefined
    ?undefined
    :{
      bytes:state.memory.bytes.subarray(
        actorAddress-state.memory.base,actorAddress-state.memory.base+0x24
      )
    };
  const equipmentPage=nativeUnitInfoEquipmentPage(
    character,equipmentAttributes,
    itemId=>itemCategories.find(item=>item.id===itemId)?.name??''
  );
  const classId=character.bytes[0x2b]??0;
  const classRecordAddress=0x004abfa0+classId*0x1b;
  const classTraits=nativeUnitInfoClassTraits(classId,{
    bytes:state.memory.bytes.subarray(
      classRecordAddress-state.memory.base,
      classRecordAddress-state.memory.base+0x1b
    )
  });
  const abilityMoveText=nativeUnitInfoMoveText(
    character,actorRecord,equipmentAttributes,classTraits.move
  );
  renderer.showNativeUnitInfo({
    name:snapshot.name||unit.name,className:snapshot.className,
    level:snapshot.level,experience:snapshot.experience,
    portraitIndex:snapshot.portraitIndex,hp:unit.hp,maxHp:unit.maxHp,
    mp:unit.mp,maxMp:unit.maxMp,attack:unit.attack,defense:unit.defense,
    agility:unit.agility,luck:unit.luck,spirit:unit.spirit,
    move:classMovement.find(row=>row.id===unit.classId)?.baseMove??0,
    moveText:abilityMoveText,
    money:session?.money??0,
    actorSlot:snapshot.actorSlot,affiliation:snapshot.affiliation,
    statusText:nativeUnitInfoStatusText(actorRecord),
    moneyVisible:snapshot.unitId===0,
    unitId:snapshot.unitId,x:unit.x,y:unit.y,
    equipment:equipmentPage.map(entry=>({
      itemId:entry.itemId,
      name:entry.title,
      level:entry.level??0,
      experience:entry.experience??0,
      effectText:entry.effectText,
      iconUrl:entry.itemId===0xff
        ?undefined
        :`/assets/ui/dll/itemicon/${
          String(entry.iconIndex).padStart(4,'0')
        }.png`
    })),
    biography,battleSummary,
    classTraits,
    movementArt:nativeUnitMovementArt(character),
    attackRange:classAttackRanges.find(
      row=>row.id===unit.classId
    )?.range??0,
    classDescription,
    strategies:(session?.availableStrategies()??[]).map(strategy=>({
      name:strategy.name,
      effectText:nativeStrategyEffectLabel(
        nativeStrategyEffectType(strategy.definition)
      ),
      cost:strategy.cost,
      supported:Boolean(session?.strategyEffectSupported(strategy.effectId)),
      iconIndex:strategy.definition.bytes[0x10]??255
    })),
    canPrevious:Boolean(previous),
    canNext:Boolean(next),
    onPrevious:()=>{
      if(previous)showUnitInfo(previous,true);
    },
    onNext:()=>{
      if(next)showUnitInfo(next,true);
    },
    onClose:()=>{
      unitInfoDialog.hidden=true;
      renderer.hideNativeUnitInfo();
    }
  },preserveTab);
  unitInfoFields.replaceChildren(...rows.flatMap(([label,value])=>{
    const term=document.createElement('dt');
    const description=document.createElement('dd');
    term.textContent=label;
    description.textContent=value;
    return [term,description];
  }));
  positionCanvasModal(unitInfoDialog,295,350);
  unitInfoDialog.hidden=false;
};

unitInfoButton.addEventListener('click',()=>{
  if(session?.selected)showUnitInfo(session.selected);
});
unitInfoClose.addEventListener('click',()=>{
  unitInfoDialog.hidden=true;
  renderer.hideNativeUnitInfo();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    unitInfoDialog.hidden=true;
    renderer.hideNativeUnitInfo();
  }
});

const refreshActionMenu=()=>{
  const current=session;
  if(!strategyMenu.hidden||!itemMenu.hidden){
    hideActionMenuOverlay();
    return;
  }
  if(!current?.canShowActionMenu()||!current.selected){
    hideActionMenuOverlay();
    if(current?.actionMode!=='item')hideItemMenuOverlay();
    return;
  }
  const view=renderer.nativeViewMetrics();
  writeNativeActionViewDword(0x04,view.cameraX);
  writeNativeActionViewDword(0x08,view.cameraY);
  writeNativeActionViewDword(0x14,view.battlefieldWidth);
  writeNativeActionViewDword(0x18,view.battlefieldHeight);
  writeNativeActionViewDword(0x3c,0);
  writeNativeActionViewDword(0x40,0);
  nativeResetActionMenu(
    nativeActionFrame,current.selected.x,current.selected.y,nativeActionView
  );
  writeNativeActionDword(0x34,current.canAttackSelected()?1:0);
  writeNativeActionDword(
    0x38,current.availableStrategies().some(row=>current.strategyEffectSupported(row.effectId))?1:0
  );
  writeNativeActionDword(0x3c,current.availableManualItems().length?1:0);
  let nativeMenuX=0,nativeMenuY=0;
  nativeUpdateActionMenuControls(nativeActionFrame,0,{
    initializeDialog:()=>{},
    positionDialog:()=>nativePositionActionMenu(
      {bytes:nativeActionFrame.bytes.subarray(0x24)},nativeActionView,{
        windowRect:()=>({left:0,top:0,right:89,bottom:122}),
        parentClientToScreen:(x,y)=>({
          x:view.rect.left+x*view.rect.width/view.width,
          y:view.rect.top+y*view.rect.height/view.height
        }),
        setWindowPosition:(x,y)=>{
          nativeMenuX=x;
          nativeMenuY=y;
          actionMenu.style.left=`${x}px`;
          actionMenu.style.top=`${y}px`;
        }
      }
    ),
    setControlEnabled:setActionControlEnabled,
    endDialog:()=>{}
  });
  actionMenu.hidden=false;
  renderer.showNativeActionMenu(nativeMenuX,nativeMenuY,nativeActionEnabled);
  const scaleX=view.rect.width/view.width,scaleY=view.rect.height/view.height;
  for(const control of renderer.nativeActionMenuControlLayout()){
    const button=actionMenu.querySelector<HTMLButtonElement>(
      `button[data-command="${control.controlId}"]`
    );
    if(!button)continue;
    button.style.left=`${control.left*scaleX}px`;
    button.style.top=`${control.top*scaleY}px`;
    button.style.width=`${control.width*scaleX}px`;
    button.style.height=`${control.height*scaleY}px`;
  }
};

const refreshItemMenu=()=>{
  if(!session)return;
  const items=session.availableManualItems();
  const rows=items.map(item=>({name:item.name,stock:item.stock}));
  itemList.replaceChildren(...items.map(item=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.itemId=String(item.itemId);
    button.textContent=`${item.name}  x${item.stock}`;
    return button;
  }));
  if(items.length===0){
    hideItemMenuOverlay();
    return;
  }
  positionNativeBattlePopup(itemMenu,261,278);
  itemMenu.hidden=false;
  itemList.scrollTop=0;
  renderer.showNativeItemMenu(rows);
  const metrics=renderer.nativeViewMetrics();
  applyNativeMenuControlLayout(
    itemMenu,renderer.nativeItemMenuControlLayout(),
    metrics.rect.width/metrics.width,metrics.rect.height/metrics.height
  );
};

const refreshStrategyMenu=()=>{
  if(!session)return;
  const strategies=session.availableStrategies();
  const rows=strategies.map(strategy=>({
    name:strategy.name,
    effectText:nativeStrategyEffectLabel(
      nativeStrategyEffectType(strategy.definition)
    ),
    cost:strategy.cost,
    supported:session!.strategyEffectSupported(strategy.effectId),
    iconIndex:strategy.definition.bytes[0x10]??255
  }));
  strategyList.replaceChildren(...strategies.map((strategy,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.effectId=String(strategy.effectId);
    button.disabled=!rows[index].supported
      ||!nativeStrategyCostAvailable(
        index,rows[index].cost,session!.selected?.mp??0
      );
    button.textContent=`${strategy.name}  ${strategy.cost}`;
    return button;
  }));
  if(strategies.length===0){
    hideStrategyMenuOverlay();
    return;
  }
  const metrics=renderer.nativeViewMetrics();
  const layout=renderer.nativeStrategyMenuLayout(
    strategies.length,session.selected?.x??0,session.selected?.y??0
  );
  if(!layout){
    hideStrategyMenuOverlay();
    return;
  }
  const scaleX=metrics.rect.width/metrics.width;
  const scaleY=metrics.rect.height/metrics.height;
  strategyMenu.style.width=`${layout.window.width*scaleX}px`;
  strategyMenu.style.height=`${layout.window.height*scaleY}px`;
  strategyMenu.style.left=`${metrics.rect.left+layout.window.x*scaleX}px`;
  strategyMenu.style.top=`${metrics.rect.top+layout.window.y*scaleY}px`;
  strategyMenu.hidden=false;
  strategyList.scrollTop=0;
  renderer.showNativeStrategyMenu(
    rows,session.selected?.mp??0,session.selected?.name??'',layout
  );
  applyNativeMenuControlLayout(
    strategyMenu,renderer.nativeStrategyMenuControlLayout(),
    scaleX,scaleY
  );
};

session=new S00Session(
  state,audio,renderer,dialogue,updateStatus,requestedScenario,
  requestedStory!==undefined
);

const debugPanel=document.createElement('section');
debugPanel.id='debug-tools';
debugPanel.hidden=!debugMode;
debugPanel.setAttribute('aria-label','开发调试');
const debugHeading=document.createElement('strong');
debugHeading.textContent='开发调试';
const skipLabel=document.createElement('label');
const skipInput=document.createElement('input');
skipInput.type='checkbox';
skipInput.checked=debugSkipStory;
skipLabel.append(skipInput,document.createTextNode(' 跳过剧情画面与对话'));
const note=document.createElement('small');
note.textContent='剧情命令和选择结果仍会执行；无默认选项时选择第 1 项。';
const coordinateLabel=document.createElement('label');
const coordinateInput=document.createElement('input');
coordinateInput.type='checkbox';
coordinateInput.checked=debugCoordinates;
coordinateLabel.append(
  coordinateInput,document.createTextNode(' 显示槽位、动画索引和坐标')
);
const arenaLink=document.createElement('a');
arenaLink.href=`${location.pathname}?arena=1&debug=1&skipStory=1`;
arenaLink.textContent='测试关卡：曹操 vs 单一敌人';
const shortcutNote=document.createElement('small');
shortcutNote.textContent='选关面板与调试控制台：Ctrl+Alt+D';
skipInput.addEventListener('change',()=>{
  dialogue.setSkipPresentation(skipInput.checked);
  if(skipInput.checked)renderer.clearStoryPresentation();
  localStorage.setItem(debugSkipStoryKey,skipInput.checked?'1':'0');
});
coordinateInput.addEventListener('change',()=>{
  renderer.setDebugCoordinates(coordinateInput.checked);
  localStorage.setItem(debugCoordinatesKey,coordinateInput.checked?'1':'0');
});
debugPanel.append(
  debugHeading,arenaLink,skipLabel,coordinateLabel,note,shortcutNote
);
document.body.append(debugPanel);
const setDebugMode=(enabled:boolean)=>{
  localStorage.setItem(debugModeKey,enabled?'1':'0');
  debugPanel.hidden=!enabled;
  const showInspector=enabled||chromeRequested;
  inspector.hidden=!showInspector;
  document.body.classList.toggle('debug-chrome',showInspector);
  const url=new URL(location.href);
  url.searchParams.set('debug',enabled?'1':'0');
  if(enabled){
    if(!chromeSuppressed)url.searchParams.set('chrome','1');
  }else if(!chromeRequested){
    url.searchParams.set('chrome','0');
  }
  history.replaceState(null,'',url);
};
document.addEventListener('keydown',event=>{
  if(event.ctrlKey&&event.altKey&&event.code==='KeyD'){
    event.preventDefault();
    setDebugMode(debugPanel.hidden);
  }
});

const saveSlotKey=(slot:number)=>`native-port:Sv${String(slot).padStart(2,'0')}`;
const saveHeaderManifest=nativeSaveHeaders as NativeSaveHeaderManifest;
const loadNativeSavePartitions=async(slot:number)=>{
  const cached=nativeSavePartitions.get(slot);
  if(cached)return cached;
  const prefix=`Sv${String(slot).padStart(2,'0')}`;
  const buffers=await Promise.all((['s','d','e'] as const).map(async kind=>{
    const response=await fetch(`/assets/native-extracted/runtime-game/${prefix}${kind}.e5s`);
    if(!response.ok)throw new Error(`Failed to load ${prefix}${kind}.e5s`);
    return new Uint8Array(await response.arrayBuffer());
  }));
  const partitions={s:buffers[0],d:buffers[1],e:buffers[2]};
  nativeSavePartitions.set(slot,partitions);
  return partitions;
};

const bytesToBase64=(bytes:Uint8Array)=>{
  let binary='';
  for(let offset=0;offset<bytes.length;offset+=0x8000){
    binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
  }
  return btoa(binary);
};

const base64ToBytes=(text:string)=>{
  const binary=atob(text);
  const bytes=new Uint8Array(binary.length);
  for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
  return bytes;
};

const nativeStoredSaveHeader=(
  slot:number
):NativeSaveHeaderValues|undefined=>{
  const stored=localStorage.getItem(saveSlotKey(slot));
  if(!stored)return undefined;
  try{
    const bundle=JSON.parse(stored) as {s:string;d:string};
    return nativeDecodeSaveHeader(
      base64ToBytes(bundle.d),
      base64ToBytes(bundle.s),
      saveHeaderManifest.textRanges
    );
  }catch{
    return undefined;
  }
};

const nativeSaveHeaderForSlot=(
  slot:number
):NativeSaveHeaderValues|undefined=>
  nativeStoredSaveHeader(slot)??nativeSaveSlotHeader(slot,saveHeaderManifest);

const nativeSaveSlotLabel=(slot:number):string=>{
  const header=nativeSaveHeaderForSlot(slot);
  return header?nativeSaveListDescription(header):'';
};

const saveToSlot=async(slot:number)=>{
  const base=await loadNativeSavePartitions(slot);
  const saved=writeNativeBattleStatePartition(
    base.s,session!.battleSavePatches(),session!.nativeSaveOccupancy()
  );
  const savedD=new Uint8Array(base.d);
  session!.writeNativeCommonData(savedD);
  session!.writeNativeEffectData(savedD);
  session!.writeNativeCharacterData(savedD);
  const scenarioObject={bytes:new Uint8Array(0x3e91)};
  nativeReadScenarioObject(scenarioObject,base.e);
  const savedE=new Uint8Array(base.e.length);
  nativeWriteScenarioObject(
    scenarioObject,savedE
  );
  localStorage.setItem(saveSlotKey(slot),JSON.stringify({
    s:bytesToBase64(saved),
    d:bytesToBase64(savedD),
    e:bytesToBase64(savedE)
  }));
  details.textContent=`保存完成。演员字段已写入原生 Sv${String(slot).padStart(2,'0')} S/E 分区。`;
};

const loadFromSlotLegacy=async(slot:number)=>{
  const stored=localStorage.getItem(saveSlotKey(slot));
  if(!stored)throw new Error(`Sv${String(slot).padStart(2,'0')} 没有已保存的原生快照`);
  const bundle=JSON.parse(stored) as {s:string;d:string;e:string};
  session!.loadNativeBattleSave(base64ToBytes(bundle.s));
  session!.setNativeCommonData(base64ToBytes(bundle.d));
  session!.readNativeCharacterData(base64ToBytes(bundle.d));
  session!.setNativeOccupancy(
    readNativeBattleStatePartition(base64ToBytes(bundle.s)).occupancy
  );
  details.textContent=`读取完成。已恢复 Sv${String(slot).padStart(2,'0')} 的原生演员快照。`;
  updateStatus();
};

const loadFromSlot=async(slot:number)=>{
  const stored=localStorage.getItem(saveSlotKey(slot));
  let source:{s:Uint8Array;d:Uint8Array;e:Uint8Array};
  if(stored){
    const bundle=JSON.parse(stored) as {s:string;d:string;e:string};
    source={
      s:base64ToBytes(bundle.s),
      d:base64ToBytes(bundle.d),
      e:base64ToBytes(bundle.e)
    };
  }else{
    source=await loadNativeSavePartitions(slot);
  }
  session!.loadNativeBattleSave(source.s);
  session!.setNativeCommonData(source.d);
  session!.readNativeCharacterData(source.d);
  session!.setNativeOccupancy(readNativeBattleStatePartition(source.s).occupancy);
  details.textContent=`\u8bfb\u53d6\u5b8c\u6210\u3002Sv${String(slot).padStart(2,'0')}`;
  updateStatus();
};

const nativeSaveRows=()=>Array.from({length:10},(_,index)=>{
  const header=nativeSaveHeaderForSlot(index);
  return {
    label:nativeSaveSlotLabel(index),
    present:Boolean(header&&header.version!==0),
    header:header??{
      version:0,level:0,mode:0,mapId:0,title:'',battleName:'',turn:0,rawHex:''
    }
  };
});

const closeSaveDialogs=()=>{
  saveDialog.hidden=true;
  renderer.hideNativeConfirm();
  renderer.hideNativeSaveDialog();
};

const openSaveDialog=(mode:'save'|'load')=>{
  saveDialogMode=mode;
  new DataView(saveListDialog.bytes.buffer).setUint32(0x1c,0xffffffff,true);
  saveDialogTitle.textContent=mode==='save'?'保存进度':'读取进度';
  saveDialogPrompt.textContent=mode==='save'?'请选择保存哪个进度。':'请选择读取哪个进度。';
  saveSlotList.replaceChildren(...Array.from({length:10},(_,slot)=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.saveSlot=String(slot);
    button.textContent=`进度 ${slot+1}${localStorage.getItem(saveSlotKey(slot))?'  ●':''}`;
    return button;
  }));
  renderer.hideNativeConfirm();
  positionCanvasModal(saveDialog,372,248);
  saveDialog.hidden=false;
  renderer.showNativeSaveDialog(mode,nativeSaveRows());
  const metrics=renderer.nativeViewMetrics();
  applyNativeMenuControlLayout(
    saveDialog,renderer.nativeSaveDialogControlLayout(),
    metrics.rect.width/metrics.width,metrics.rect.height/metrics.height,
    [1487,2]
  );
};

const showSaveConfirmation=(slot:number)=>{
  pendingSaveSlot=slot;
  const action=saveDialogMode==='save'?'\u4fdd\u5b58':'\u8bfb\u53d6';
  const message=
    `\u8fdb\u5ea6No.${String(slot+1).padStart(2,' ')}: `
    +`${nativeSaveSlotLabel(slot)}\uff0c\n\u53ef\u4ee5${action}\u5417\uff1f`;
  renderer.showNativeConfirm(
    action,
    message,
    ()=>{
      void (async()=>{
        try{
          if(saveDialogMode==='save')await saveToSlot(slot);
          else await loadFromSlot(slot);
          closeSaveDialogs();
        }catch(error){
          details.textContent=String(error);
          saveDialog.hidden=false;
        }
      })();
    },
    ()=>{saveDialog.hidden=false;},
    340
  );
  saveDialog.hidden=true;
};

saveBattle.addEventListener('click',()=>openSaveDialog('save'));
loadBattle.addEventListener('click',()=>openSaveDialog('load'));
settingsBattle.addEventListener('click',()=>{
  if(!session)return;
  const settings=session.nativeEnvironmentSettings();
  renderer.showNativeSettings({
    ...settings,
    onConfirm:next=>{
      nativeCommitEnvironmentSettings(next,{
        isChecked:controlId=>{
          if(controlId===1036)return next.music;
          if(controlId===1037)return next.sound;
          if(controlId===1038)return next.autoMaximize;
          if(controlId===1005)return next.autoMinimap;
          if(controlId===1006)return next.keepDialogueOpen;
          if(controlId===1035)return next.messageSpeed===0;
          if(controlId===1043)return next.messageSpeed===1;
          if(controlId===1033)return next.messageSpeed===2;
          if(controlId===1034)return next.movementSpeed===0;
          if(controlId===1044)return next.movementSpeed===1;
          if(controlId===1040)return next.movementSpeed===2;
          return false;
        },
        apply:committed=>session.applyNativeSettings(committed)
      });
      details.textContent='原生环境设置已写入公共记录。';
    },
    onCancel:()=>{}
  });
});
saveDialogCancel.addEventListener('click',closeSaveDialogs);
saveSlotList.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-save-slot]');
  if(!button)return;
  const slot=Number(button.dataset.saveSlot);
  nativeSaveListSelection(saveListDialog,slot,saveListRows,(_handle,_message,notification)=>{
    if(notification.deselect){
      renderer.showNativeSaveDialog(
        saveDialogMode,nativeSaveRows(),0xffffffff
      );
      return;
    }
    renderer.showNativeSaveDialog(
      saveDialogMode,nativeSaveRows(),slot
    );
    showSaveConfirmation(slot);
  });
});

const actionMenuControl=(
  event:Event
):HTMLButtonElement|undefined=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-command]'
  );
  return button&&!button.disabled?button:undefined;
};
actionMenu.addEventListener('pointerover',event=>{
  const button=actionMenuControl(event);
  if(button)renderer.setNativeActionMenuPointer(Number(button.dataset.command));
});
actionMenu.addEventListener('pointerout',event=>{
  const button=actionMenuControl(event);
  if(button)renderer.setNativeActionMenuPointer();
});
actionMenu.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  const button=actionMenuControl(event);
  if(!button)return;
  renderer.setNativeActionMenuPointer(Number(button.dataset.command),true);
  session?.playUiSelectionSound();
});
actionMenu.addEventListener('pointerup',event=>{
  if(event.button!==0)return;
  const button=actionMenuControl(event);
  renderer.setNativeActionMenuPointer(
    button?Number(button.dataset.command):undefined
  );
});
document.addEventListener('pointerup',event=>{
  if(!actionMenuControl(event))renderer.setNativeActionMenuPointer();
});
actionMenu.addEventListener('contextmenu',event=>{
  event.preventDefault();
  event.stopPropagation();
  hideActionMenuOverlay();
  session?.cancelSelection();
  session?.playUiCancelSound();
});
for(const overlay of [itemMenu,strategyMenu]){
  overlay.addEventListener('contextmenu',event=>{
    event.preventDefault();
    event.stopPropagation();
    if(overlay===itemMenu)hideItemMenuOverlay();
    else hideStrategyMenuOverlay();
    session?.cancelSelection();
    session?.playUiCancelSound();
  });
}
saveDialog.addEventListener('contextmenu',event=>{
  event.preventDefault();
  closeSaveDialogs();
  session?.playUiCancelSound();
});
actionMenu.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-command]');
  if(!button||!session||button.disabled)return;
  const command=Number(button.dataset.command);
  const choice=dispatchActionChoice(command);
  if(choice===1&&session.beginAttackSelection()){
    details.textContent='选择攻击目标。';
  }else if(choice===2){
    hideActionMenuOverlay();
    refreshStrategyMenu();
  }else if(choice===3){
    hideActionMenuOverlay();
    refreshItemMenu();
  }else if(choice===4&&session.waitSelected()){
    details.textContent='该部队进入待命。';
  }else if(command===2){
    session.cancelSelection();
    details.textContent='已取消选择。';
  }else if(choice===1){
    details.textContent='攻击范围内没有敌方部队。';
  }
  renderer.refresh();
  updateStatus();
  refreshActionMenu();
});

itemList.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-item-id]');
  if(!button||!session)return;
  if(session.beginItemSelection(Number(button.dataset.itemId))){
    hideItemMenuOverlay();
    hideActionMenuOverlay();
    details.textContent='选择道具目标。';
  }
});
itemList.addEventListener('scroll',()=>{
  renderer.setNativeItemMenuScroll(Math.floor(itemList.scrollTop/16));
});
itemMenuCancel.addEventListener('click',()=>{
  hideItemMenuOverlay();
  session?.cancelSelection();
});
strategyList.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-effect-id]');
  if(!button||!session||button.disabled)return;
  if(session.beginStrategySelection(Number(button.dataset.effectId))){
    hideStrategyMenuOverlay();
    hideActionMenuOverlay();
    details.textContent='选择策略目标。';
  }
});
strategyList.addEventListener('scroll',()=>{
  renderer.setNativeStrategyMenuScroll(Math.floor(strategyList.scrollTop/16));
});
strategyMenuCancel.addEventListener('click',()=>{
  hideStrategyMenuOverlay();
  session?.cancelSelection();
});

endTurn.addEventListener('click',async()=>{
  hideActionMenuOverlay();
  endTurn.disabled=true;
  status.textContent='正在执行友军与敌军阶段...';
  try{
    if(!session)return;
    await session.endTurn();
    details.textContent=`第 ${session.currentTurn+1} 回合我方阶段。点击部队选择操作。`;
  }catch(error){details.textContent=String(error);}
  updateStatus();
  refreshActionMenu();
});

Object.assign(window,{nativePort:{
  state,session,renderer,audio,dialogue,nativeFunctions,
  debug:{
    get enabled(){return !debugPanel.hidden;},
    setEnabled:setDebugMode
  },
  saveTools:{
    nativeReadBattleSave,nativeWriteBattleSave,
    readNativeBattleStatePartition,writeNativeBattleStatePartition
  }
}});

updateStatus();
details.textContent='点击单位查看当前 actor 记录。\n滚轮滚动战场。';
void renderer.load().then(async()=>{
  // Combat dispatch is synchronous. Preload attack, block, critical and unit
  // removal sounds so their first occurrence cannot be consumed by an
  // asynchronous resource load.
  await audio.prepare([
    0,1,2,6,7,16,17,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37
  ]);
  if(requestedScenario===0){
    const nativePartitions=await loadNativeSavePartitions(0);
    session!.setNativeCommonData(nativePartitions.d);
    session!.readNativeCharacterData(nativePartitions.d);
    session!.setNativeOccupancy(readNativeBattleStatePartition(nativePartitions.s).occupancy);
  }else if(requestedScenario<=9){
    const nativePartitions=await loadNativeSavePartitions(requestedScenario);
    session!.setNativeCommonData(nativePartitions.d);
    session!.readNativeCharacterData(nativePartitions.d);
    session!.setNativeOccupancy(readNativeBattleStatePartition(nativePartitions.s).occupancy);
    session!.setNativeScenarioLookup(nativePartitions.e);
  }
  // 0x44F053 renders and shows the separate small-map window when common
  // configuration bit 0x8000 is set.
  if(session!.nativeEnvironmentSettings().autoMinimap){
    renderer.setNativeSmallMapVisible(true);
  }
  if(arenaRequested){
    const arena=session!.startNativeTestArena();
    details.textContent=
      `测试关卡：${arena.player.name} vs ${arena.enemy.name}；`
      +'双方 HP 在每次伤害结算后恢复，回合结束按钮触发敌方行动。';
    updateStatus();
    status.textContent=`测试关卡 · ${arena.player.name} / ${arena.enemy.name} · 无限HP`;
    await renderer.focusCell(arena.player.x,arena.player.y);
    return;
  }
  const scriptName=requestedStory===undefined?`S_${scenarioSuffix}`:`R_${String(requestedStory).padStart(2,'0')}`;
  const response=await fetch(`/assets/native-extracted/runtime-game/${scriptName}.eex`);
  if(!response.ok)throw new Error(`Failed to load ${scriptName}.eex`);
  const script=new Uint8Array(await response.arrayBuffer());
  const result=requestedStory!==undefined
    ?await session!.runOpeningEvent(script,0,0)
    :requestedScenario===0
    ?await session!.runS00OpeningEvent(script)
    :await session!.runOpeningEvent(script,0,0);
  updateStatus();
  status.textContent=`原生单位 ${state.units.filter(unit=>!unit.hidden).length} / ${state.units.length}，脚本 ${result.completed?'完成':'中止'}`;
}).catch(error=>{
  status.textContent='资源加载失败';
  details.textContent=String(error);
});
