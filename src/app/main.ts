import '../styles.css';
import '../native/registerAll';
import {BrowserNativeSoundHost} from '../host/audio';
import {
  BattleCanvas,type NativePartySetupView
} from '../host/battleCanvas';
import {DialogueHost} from '../host/dialogue';
import {NativeShopDialogBridge} from '../host/nativeShopDialogBridge';
import {
  NativeItemDetailDialogBridge
} from '../host/nativeItemDetailDialogBridge';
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
import treasureCatalog from '../../data/mappings/treasure-catalog.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import nativeClassNames from '../../data/mappings/native-class-names.json';
import nativeUnitInfoMessages from '../../data/mappings/native-unit-info-messages.json';
import {
  nativeReadBattleSave,readNativeBattleStatePartition,
  nativeWriteBattleSave,writeNativeBattleStatePartition
} from '../native/save/battleSave';
import {
  nativeReadScenarioObject,nativeWriteScenarioObject
} from '../native/save/scenarioObject';
import {nativeSaveLoadRoute} from '../native/save/loadRoute';
import {
  nativeActivateSaveLoadRow,nativeSaveListSelection
} from '../native/save/dialog';
import {nativeShowResourceNotice} from '../native/functions/nativeMessages';
import nativeSaveHeaders from '../../data/mappings/native-save-headers.json';
import {
  nativeDecodeSaveHeader,nativeSaveSlotHeader,
  type NativeSaveHeaderManifest,type NativeSaveHeaderValues
} from '../native/save/header';
import {nativeSaveListDescription} from '../native/save/list';
import {nativePositionMenuPopup}
  from '../native/functions/menuDialog';
import {
  nativeAllStrategies,nativeStrategyCostAvailable,
  nativeStrategyEffectLabel,nativeStrategyEffectType
} from '../native/functions/effectTable';
import {
  nativeBuildItemDescription,nativeOpenSelectorDialog
} from '../native/functions/modalDialog';
import {
  nativeInitializeItemDetail
} from '../native/functions/itemDetail';
import {
  nativeItemListEffectLabel
} from '../native/functions/itemOverview';
import {nativeEncodeGbkText} from '../native/functions/glyphAssets';
import {loadS00State,type S00UnitView} from '../native/state/s00';
import {loadNativeScenarioState} from '../native/state/scenario';
import {NATIVE_RUNTIME_MODE_BASE} from '../native/state/tables';
import {
  S00Session,type NativeShopRosterEntry,type NativeStrategyMenuState
} from './session';
import {nativeFormatUnitName} from '../native/functions/recordLeaves';
import {nativeWindowByte13} from '../native/functions/recordFields';
import {
  nativeItemIconAssetIndex
} from '../native/functions/itemOverview';
import {
  nativeUnitInfoBiography,nativeUnitInfoClassDescription,
  nativeUnitInfoClassTraits,nativeUnitInfoEquipmentPage,
  nativeUnitInfoBaseMove,nativeUnitInfoMoveText,nativeUnitInfoSnapshot,
  nativeUnitInfoStatusText
} from '../native/functions/unitInfo';
import {
  nativeEquipmentAttribute0Value,nativeEquipmentAttribute1Value,
  nativeEquipmentAttribute2Value,nativeEquipmentAttribute3Value,
  nativeEquipmentAttribute4Value,nativeEquipmentAttributeTotal
} from '../native/functions/attributes';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp
} from '../native/functions/growth';
import {
  nativeCombatAttackValue,nativeCombatDefenseValue,
  nativeTargetPower,nativeTargetStrength,nativeTargetProcThreshold
} from '../native/functions/strategyScoring';
import type {
  NativePartySetupRosterRow
} from '../native/functions/partySetup';
import {nativePartyAvailable} from '../native/script/partySelectionCommand';
import {nativeConfigMoney} from '../native/script/scenarioConfigCommand';
import {nativeUnitMovementArt} from '../native/functions/animation';
import {
  nativeOpenE5Container,type NativeE5Container
} from '../native/functions/e5Container';
import {
  nativeParseItemDescriptor
} from '../native/functions/itemRecordLifecycle';
import {
  nativeCancelActionMenu,nativeDispatchActionMenuCommand,nativePositionActionMenu,
  nativeRefreshActionMenuControls,nativeResetActionMenu,
  nativeRunActionMenuDialog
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
const nativeItemRecords=new Map(itemCatalog.entries.map(entry=>[
  entry.id,
  {
    bytes:Uint8Array.from(
      entry.runtimeHex.match(/[0-9a-f]{2}/gi)?.map(
        value=>Number.parseInt(value,16)
      )??[]
    )
  }
]));
const nativeItemIconUrl=(itemId:number,large=false):string|undefined=>{
  const record=nativeItemRecords.get(itemId);
  if(!record)return undefined;
  return `/assets/ui/dll/itemicon/${
    String(nativeItemIconAssetIndex(record)+(large?1:0)).padStart(4,'0')
  }.png`;
};
let nativeShopFaceE5:NativeE5Container|undefined;
let nativeShopDescriptors:Promise<void>|undefined;
const nativeShopFaceE5Container=async()=>{
  if(nativeShopFaceE5)return nativeShopFaceE5;
  const response=await fetch(
    '/assets/native-extracted/runtime-game/Face.e5'
  );
  if(!response.ok)throw new Error('Failed to load Face.e5');
  const bytes=new Uint8Array(await response.arrayBuffer());
  const container={bytes:new Uint8Array(),dictionary:new Uint8Array()};
  nativeOpenE5Container(container,'Face.e5',{load:()=>bytes});
  nativeShopFaceE5=container;
  return container;
};
const ensureNativeShopDescriptors=()=>{
  if(nativeShopDescriptors)return nativeShopDescriptors;
  nativeShopDescriptors=(async()=>{
    const response=await fetch(
      '/assets/native-extracted/Data/resource_0002.bin'
    );
    if(!response.ok)throw new Error('Failed to load DATA.E5 resource 2');
    const source=new Uint8Array(await response.arrayBuffer());
    if(source.length!==0x3a*0x24){
      throw new RangeError('Native item-descriptor input is truncated');
    }
    for(let index=0;index<0x3a;index++){
      const address=0x004aeb68+index*0x28;
      const offset=address-state.memory.base;
      nativeParseItemDescriptor(
        {bytes:state.memory.bytes.subarray(offset,offset+0x28)},
        source,index*0x24
      );
    }
  })().catch(error=>{
    nativeShopDescriptors=undefined;
    throw error;
  });
  return nativeShopDescriptors;
};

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
const actionMenu=document.querySelector<HTMLElement>('#action-menu');
const itemMenu=document.querySelector<HTMLElement>('#item-menu');
const itemList=document.querySelector<HTMLElement>('#item-list');
const itemMenuCancel=document.querySelector<HTMLButtonElement>('#item-menu-cancel');
const strategyMenu=document.querySelector<HTMLElement>('#strategy-menu');
const strategyList=document.querySelector<HTMLElement>('#strategy-list');
const strategyListRows=document.querySelector<HTMLElement>('#strategy-list-rows');
const strategyMenuCancel=document.querySelector<HTMLButtonElement>('#strategy-menu-cancel');
const saveDialog=document.querySelector<HTMLElement>('#save-dialog');
const saveDialogTitle=document.querySelector<HTMLElement>('#save-dialog-title');
const saveDialogPrompt=document.querySelector<HTMLElement>('#save-dialog-prompt');
const saveSlotList=document.querySelector<HTMLElement>('#save-slot-list');
const saveDialogCancel=document.querySelector<HTMLButtonElement>('#save-dialog-cancel');
if(!canvas||!inspector||!status||!details||!scenarioSelect||!storySelect||!endTurn||!saveBattle||!loadBattle||!settingsBattle
  ||!actionMenu||!saveDialog||!saveDialogTitle
  ||!itemMenu||!itemList||!itemMenuCancel
  ||!strategyMenu||!strategyList||!strategyListRows||!strategyMenuCancel
  ||!saveDialogPrompt||!saveSlotList||!saveDialogCancel){
  throw new Error('Missing application shell');
}

const syncStrategyRowViewport=(scaleX:number,scaleY:number):void=>{
  // Resource-282 rows begin below the fixed 18px SysHeader32 area. The
  // scrollable row viewport must be scaled with the Canvas, while the header
  // itself remains painted by the Canvas and never scrolls.
  strategyListRows.style.left=`${scaleX}px`;
  strategyListRows.style.right=`${scaleX}px`;
  strategyListRows.style.top=`${18*scaleY}px`;
  strategyListRows.style.bottom=`${2*scaleY}px`;
};

const hardMuted=new URLSearchParams(location.search).get('mute')==='1';
const audio=new BrowserNativeSoundHost(hardMuted);
// Browser autoplay policy requires a user gesture. Unlock in the capture phase
// so native Canvas handlers that stop propagation cannot suppress music/effect
// resume before their own input branch runs.
window.addEventListener('pointerdown',()=>audio.resume(),{capture:true});
window.addEventListener('keydown',()=>audio.resume(),{capture:true});

const query=new URLSearchParams(location.search);
const arenaRequested=query.get('arena')==='1';
const shopValue=Number(query.get('shop')??NaN);
const requestedShop:327|328|329|undefined=
  shopValue===327||shopValue===328||shopValue===329
    ?shopValue:undefined;
const strategyDetailValue=Number(query.get('strategyDetail')??NaN);
const requestedStrategyDetail=
  Number.isInteger(strategyDetailValue)
  &&strategyDetailValue>=0&&strategyDetailValue<0x44
    ?strategyDetailValue:undefined;
const rngSeedValue=Number(query.get('rngSeed')??NaN);
const requestedRngSeed=Number.isInteger(rngSeedValue)
  &&rngSeedValue>=0&&rngSeedValue<=0xffffffff
  ?rngSeedValue>>>0:undefined;
const debugModeKey='native-port:debug:enabled';
const debugQuery=query.get('debug');
// A parameterless URL is the production/native presentation. Debug chrome is
// enabled only by an explicit query flag, never inherited from a previous
// debugging session in localStorage.
const debugMode=debugQuery==='1';
const chromeRequested=query.get('chrome')==='1';
const chromeSuppressed=query.get('chrome')==='0';
const debugChrome=chromeRequested||(debugMode&&!chromeSuppressed);
inspector.hidden=!debugChrome;
document.body.classList.toggle('debug-chrome',debugChrome);
const debugSkipStoryKey='native-port:debug:skip-story';
const debugCoordinatesKey='native-port:debug:coordinates';
const debugSkipStory=query.get('skipStory')==='1'
  ||(debugMode&&localStorage.getItem(debugSkipStoryKey)!=='0');
const automatedSkipStory=navigator.webdriver&&debugSkipStory
  &&query.get('automation')!=='0';
const skipNativeMedia=query.get('skipMedia')==='1';
const debugCoordinates=query.get('coords')==='1'
  ||(debugMode&&localStorage.getItem(debugCoordinatesKey)==='1');
const debugChoice=debugMode&&debugSkipStory
  ?Number(query.get('choice')):undefined;
const debugChoiceSequenceValues=debugMode&&debugSkipStory
  ?query.get('choices')?.split(',').map(Number):undefined;
const debugChoiceSequence=debugChoiceSequenceValues?.length
  &&debugChoiceSequenceValues.every(choice=>
    Number.isInteger(choice)&&choice>=1&&choice<=3)
  ?debugChoiceSequenceValues:undefined;
const dialogue=new DialogueHost({
  skipPresentation:debugSkipStory,
  skippedChoiceOverride:debugChoice!==undefined&&Number.isInteger(debugChoice)
    ?debugChoice:undefined,
  skippedChoiceSequence:debugChoiceSequence,
  presentation:{
    show:(speaker,text,speakerId)=>
      renderer.showNativeDialogueLine(speaker,text,speakerId),
    choose:(options,defaultChoice)=>{
      renderer.showNativeDialogueChoices(options,defaultChoice);
      return renderer.nativeDialogueChoiceLayout(options);
    },
    hoverChoice:index=>renderer.setNativeDialogueChoiceHover(index),
    selectChoice:index=>renderer.showNativeDialogueChoicePressed(index),
    hide:()=>renderer.hideNativeDialogue()
  }
});
canvas.addEventListener('pointerdown',event=>{
  if(!dialogue.advancePresentation())return;
  event.preventDefault();
  event.stopImmediatePropagation();
},true);
const storyValue=arenaRequested?null:query.get('story');
const requestedStory=storyValue===null?undefined:Number(storyValue);
if(requestedStory!==undefined
  &&(!Number.isInteger(requestedStory)||requestedStory<0||requestedStory>58)){
  throw new Error(`Unsupported story ${requestedStory}`);
}
const newGameRequested=query.get('newGame')==='1';
if(newGameRequested&&requestedStory!==undefined){
  throw new Error('newGame and story are mutually exclusive');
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
const nativeActorAddress=(unit:S00UnitView)=>
  0x004b2c50+unit.slot*0x24;
const nativeActorStatusClass=(unit:S00UnitView)=>
  state.memory.readU8(nativeActorAddress(unit)+0x0c);
const nativeActorPresent=(unit:S00UnitView)=>
  nativeActorStatusClass(unit)===2
  &&state.memory.readU32(nativeActorAddress(unit)+0x10)>0;
const nativeActorVisible=(unit:S00UnitView)=>nativeActorPresent(unit)
  &&(state.memory.readU8(nativeActorAddress(unit)+0x0d)&0x80)===0
  &&(state.memory.readU8(nativeActorAddress(unit)+0x20)??1)!==0;
const nativeActorFriendly=(unit:S00UnitView)=>
  state.memory.readU8(nativeActorAddress(unit)+4)<0x23;
const nativeUnitByLiveId=(unitId:number)=>state.units.find(unit=>
  state.memory.readU16(nativeActorAddress(unit))===(unitId&0xffff)
);
const nativeCharacterNameById=(unitId:number):string=>{
  if(!Number.isInteger(unitId)||unitId<0||unitId>=0x200)return '';
  const address=0x004a1b68+unitId*0x48;
  const offset=address-state.memory.base;
  if(offset<0||offset+0x48>state.memory.bytes.length)return '';
  return new TextDecoder('gbk').decode(nativeFormatUnitName({
    bytes:state.memory.bytes.subarray(offset,offset+0x48)
  }));
};
const nativeLiveUnitName=(unit:S00UnitView):string=>{
  const unitId=state.memory.readU16(nativeActorAddress(unit));
  return unitId>=0x200?'':nativeCharacterNameById(unitId);
};
const nativeLiveUnitValues=(unit:S00UnitView)=>{
  const actorAddress=nativeActorAddress(unit);
  const unitId=state.memory.readU16(actorAddress);
  if(unitId>=0x200)throw new RangeError(
    `Native actor slot ${unit.slot} has invalid unit id ${unitId}`
  );
  const characterAddress=0x004a1b68+unitId*0x48;
  const characterOffset=characterAddress-state.memory.base;
  const character={
    bytes:state.memory.bytes.subarray(characterOffset,characterOffset+0x48)
  };
  const slots=Array.from({length:3},(_,slot)=>({
    slot,
    itemId:character.bytes[0x2e+slot*3]??0xff,
    byte1:character.bytes[0x2f+slot*3]??0,
    byte2:character.bytes[0x30+slot*3]??0
  }));
  const actor={
    bytes:state.memory.bytes.subarray(
      actorAddress-state.memory.base,
      actorAddress-state.memory.base+0x24
    )
  };
  const combatInput={
    battleRecord:actor,characterRecord:character,
    slots,items:equipmentAttributes
  };
  const view=new DataView(
    character.bytes.buffer,character.bytes.byteOffset,character.bytes.byteLength
  );
  return {
    unitId,character,slots,classId:character.bytes[0x2b]??0,
    level:character.bytes[0x2c]??0,experience:character.bytes[0x2d]??0,
    x:state.memory.readU8(actorAddress+6),y:state.memory.readU8(actorAddress+7),
    hp:state.memory.readU32(actorAddress+0x10),
    mp:state.memory.readU32(actorAddress+0x14),
    maxHp:nativeCharacterMaxHp(
      view.getUint32(0x1c,true),
      nativeEquipmentAttributeTotal(slots,equipmentAttributes,5)
    ),
    maxMp:nativeCharacterMaxMp(
      character.bytes[0x20]??0,
      nativeEquipmentAttributeTotal(slots,equipmentAttributes,6)
    ),
    attack:nativeCombatAttackValue(combatInput),
    spirit:nativeTargetPower(combatInput),
    defense:nativeCombatDefenseValue(combatInput),
    agility:nativeTargetStrength(combatInput),
    luck:nativeTargetProcThreshold(combatInput)
  };
};
const scenarioSuffix=String(requestedScenario).padStart(2,'0');
document.querySelector<HTMLElement>('#inspector h1')!.textContent=
  arenaRequested?'TEST ARENA'
    :newGameRequested?'R_00'
    :requestedStory===undefined?`S_${scenarioSuffix}`:`R_${String(requestedStory).padStart(2,'0')}`;
let session:S00Session|undefined;
let saveDialogMode:'save'|'load'='save';
let pendingSaveSlot=0;
const saveListDialog={bytes:new Uint8Array(0x270)};
const saveListRows=Uint32Array.from({length:10},(_,slot)=>slot);
const nativeSavePartitions=new Map<number,{s:Uint8Array;d:Uint8Array;e:Uint8Array}>();
let activeNativeSaveHeader:NativeSaveHeaderValues|undefined;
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

const nativePartyRoster=(
  candidates:readonly number[]
):NativePartySetupRosterRow[]=>{
  const commonOffset=0x004b0770-state.memory.base;
  const common={
    bytes:state.memory.bytes.subarray(commonOffset,commonOffset+0x2a8)
  };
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
    const unit=nativeUnitByLiveId(identity);
    const snapshot=nativeUnitInfoSnapshot(
      character,common,actors,state.memory.readU8(0x004ac63c)===3
    );
    const classId=state.memory.readU8(address+0x2b);
    return {
      unitId:identity,
      // Party candidates may not be present in the live battlefield actor
      // table. Their authoritative name is the character record read by
      // 0x441488; only consult a live actor when the companion is deployed.
      name:snapshot.name
        ||(unit?nativeLiveUnitName(unit):'')
        ||`unit ${identity}`,
      className:snapshot.className,
      level:state.memory.readU8(address+0x2c),
      experience:state.memory.readU8(address+0x2d),
      portraitIndex:snapshot.portraitIndex,
      movementArt:nativeUnitMovementArt(character),
      character,
      items:equipmentAttributes,
      classMove:classMovement.find(row=>row.id===classId)?.baseMove??0
    };
  });
};

const updatePartySetup=()=>{
  const setup=session?.partySetup;
  const setupState=session?.partySetupState;
  const visible=Boolean(session?.nativePartySetupVisible&&setup&&setupState);
  if(!visible||!setup||!setupState){
    partySetupPanel.hidden=true;
    renderer.hideNativePartySetup();
    return;
  }
  partySetupSlots.replaceChildren(...Array.from({length:4},(_,slot)=>{
    const row=document.createElement('div');
    const id=setup.forced[slot];
    const unit=id===undefined?undefined:nativeUnitByLiveId(id);
    const nativeName=id===undefined||id===0xffff||id===0
      ?'' :nativeCharacterNameById(id);
    row.textContent=id===undefined||id===0xffff||id===0
      ?`${slot+1}. 空位`
      :`${slot+1}. ${nativeName
        ||(unit?nativeLiveUnitName(unit):'')
        ||`武将 ${id}`}`;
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
    const unit=nativeUnitByLiveId(resolved);
    return {
      unitId:resolved,
      name:new TextDecoder('gbk').decode(nativeFormatUnitName(character))
        ||nativeCharacterNameById(resolved)||`武将 ${resolved}`,
      className:nativeClassNames.rows.find(
        row=>row.classId===classId
      )?.name??String(classId),
      level:state.memory.readU8(address+0x2c),
      hp:unit?state.memory.readU32(nativeActorAddress(unit)+0x10):0,
      mp:unit?state.memory.readU32(nativeActorAddress(unit)+0x14):0
    };
  }).filter((row):row is NonNullable<typeof row>=>Boolean(row));
  const view:NativePartySetupView={
    state:setupState,
    limit:new DataView(setupState.bytes.buffer).getInt32(0x10c,true),
    forced:[...setup.forced],
    excluded:[...setup.excluded],
    roster:nativePartyRoster(setupState.candidates),
    onHover:(x,y)=>session?.hoverPartySetupCandidateAt(x,y),
    onLeave:()=>session?.leavePartySetupCandidate(),
    onSortDown:(x,y)=>session?.pressPartySetupSortAt(x,y),
    onSortMove:(x,y)=>session?.hoverPartySetupSortAt(x,y),
    onSortUp:(x,y)=>session?.releasePartySetupSortAt(x,y),
    onCandidate:(x,y)=>session?.clickPartySetupCandidateAt(x,y),
    onSelected:(x,y)=>session?.clickPartySetupSelectedAt(x,y),
    onConfirm:()=>session?.confirmPartySetup(),
    onCancel:()=>session?.cancelPartySetup()
  };
  void renderer.showNativePartySetup(view).then(shown=>{
    if(!shown||!session?.nativePartySetupVisible)return;
    positionCanvasModal(partySetupPanel,615,494);
    partySetupPanel.hidden=false;
  }).catch(error=>{
    partySetupPanel.hidden=true;
    renderer.hideNativePartySetup();
    details.textContent=`编队界面资源加载失败：${String(error)}`;
  });
};

const nativeHudPhaseNames={
  ally:'\u53cb\u519b\u56de\u5408',
  enemy:'\u654c\u519b\u56de\u5408',
  player:'\u6211\u65b9\u56de\u5408'
} as const;

const activeBattleScenario=():number=>{
  const battleScript=[...(session?.scriptTransitionTrace??[])].reverse().find(
    row=>/^S_\d{2}\.EEX$/i.test(row.fileName)
  );
  if(!battleScript)return requestedScenario;
  const scenario=Number.parseInt(battleScript.fileName.slice(2,4),10);
  return Number.isInteger(scenario)&&scenario>=0?scenario:requestedScenario;
};

const activeCampaignScenario=():number|undefined=>{
  const campaignScript=[...(session?.scriptTransitionTrace??[])].reverse()
    .find(row=>/^R_\d{2}\.EEX$/i.test(row.fileName));
  if(!campaignScript)return requestedStory;
  const scenario=Number.parseInt(campaignScript.fileName.slice(2,4),10);
  return Number.isInteger(scenario)&&scenario>=0?scenario:requestedStory;
};

const updateNativeHud=()=>{
  // 0x417ED2 can register S_NN.EEX while R_01 is still presenting campaign
  // story and party selection. A later S_00 opcode 39 establishes the
  // battlefield, but the native map/turn header remains blank through actor
  // appearances and the initial side passes. Compact labels appear only when
  // the native command boundary returns control to the player.
  const battleActive=Boolean(session?.battleStarted);
  const battleSceneEntry=session?.nativeBattleSceneEntryState();
  const battleEntryPending=Boolean(
    battleSceneEntry?.entered&&!battleActive
  );
  const battleScenario=activeBattleScenario();
  const campaignScenario=activeCampaignScenario();
  const battleScriptTransitioned=[...(session?.scriptTransitionTrace??[])]
    .some(row=>/^S_\d{2}\.EEX$/i.test(row.fileName));
  // The IMSG name and turn-limit tables use the S-file number directly:
  // S_00 is 颍川 and S_01 is the next battle, 汜水关.
  const battleMapName=battleMapNames[battleScenario]
    ??`S_${String(battleScenario).padStart(2,'0')}`;
  const campaignMapName=campaignScenario===undefined
    ?'剧情阶段':`R_${String(campaignScenario).padStart(2,'0')}`;
  const phase=session?.battleStarted&&session.currentSide
    ?nativeHudPhaseNames[session.currentSide]:'\u5267\u60c5\u9636\u6bb5';
  const turn=session?.nativeHudTurn()??1;
  // The live native byte is authoritative even when it is zero. Falling back
  // with `||` hid the terminal zero-limit state behind a scenario default.
  const turnLimit=session?.turnLimit??battleTurnLimits[battleScenario]??0;
  const defaultTurnName=nativeFormatBattleTurnLabel(turn,turnLimit);
  const storyHeader=session?.nativeStoryHeaderState();
  const savedCampaignHeader=Boolean(activeNativeSaveHeader?.title?.trim());
  const compactToolbar=Boolean(
    battleSceneEntry?.entered
    ||(!battleEntryPending&&session?.openingComplete
      &&session.currentSide!=='ally'
      &&(battleActive||!storyHeader?.active))
  );
  const storyLabels=!battleEntryPending&&!compactToolbar&&Boolean(
    savedCampaignHeader||storyHeader?.active
  );
  // Direct S_NN checkpoints can expose the compact toolbar before the
  // campaign-only battleStarted flag is set. R_01 keeps an active story header
  // and therefore remains on the full presentation branch.
  const defaultMapName=compactToolbar?battleMapName:campaignMapName;
  const mapName=compactToolbar
    ?(battleScriptTransitioned
      ?defaultMapName
      :activeNativeSaveHeader?.battleName||defaultMapName)
    :storyHeader?.title
      ||(savedCampaignHeader?activeNativeSaveHeader!.title:undefined)
      ||(battleActive?activeNativeSaveHeader?.battleName:undefined)
      ||defaultMapName;
  const turnName=compactToolbar
    ?defaultTurnName
    :storyHeader?.location
      ||(savedCampaignHeader?activeNativeSaveHeader!.battleName:undefined)
      ||(!battleActive?campaignMapName:undefined)
      ||defaultTurnName;
  renderer.setNativeHud(
    mapName,turnName,
    Boolean(session?.nativeHudShouldShow()),
    turn,turnLimit,
    storyLabels,compactToolbar,battleActive,battleEntryPending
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
};

const updateStatus=()=>{
  const shown=state.units.filter(nativeActorVisible).length;
  renderer.setNativeApplicationMenuMode(
    session?.openingComplete&&!session.inTransition&&!session.selected
      ?1:0,
    state.memory.readU8(0x004ac63c)===3
  );
  updateNativeHud();
  const phase=session?.battleStarted
    ?{ally:'我军回合',enemy:'敌军回合',player:'我方回合'}[session.currentSide]
    :'剧情阶段';
  status.textContent=`原生单位 ${shown} / ${state.units.length}，第 ${session?.nativeHudTurn()??1} 回合 · ${phase}，已注册函数 ${nativeFunctions().length}`;
  endTurn.disabled=!session?.openingComplete||Boolean(session?.inTransition)
    ||session?.currentSide!=='player'||Boolean(session?.battleEnded)
    // 0x44EEC5's ordinary turn loop is gated by state +0x01 == 0.
    ||state.memory.readU8(0x004b3d08+1)!==0;
  saveBattle.disabled=!session?.openingComplete||Boolean(session?.inTransition);
  loadBattle.disabled=!session?.openingComplete||Boolean(session?.inTransition);
  settingsBattle.disabled=!session?.openingComplete;
  unitInfoButton.disabled=!session?.selected||Boolean(session?.inTransition);
  updatePartySetup();
};

const showUnit=(unit:S00UnitView)=>{
  const live=nativeLiveUnitValues(unit);
  const address=(0x004b2c50+unit.slot*0x24).toString(16).toUpperCase().padStart(8,'0');
  const nativeName=nativeLiveUnitName(unit);
  details.textContent=[
    `${nativeName}  slot ${unit.slot}`,
    `actor 0x${address}`,
    `unitId ${live.unitId}`,
    `坐标 ${live.x},${live.y}`,
    `兵种 ${live.classId}`,
    `HP ${live.hp}/${live.maxHp}`,
    `MP ${live.mp}`,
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
const advanceNativePlayerTurn=async()=>{
  hideActionMenuOverlay();
  endTurn.disabled=true;
  status.textContent='正在执行友军与敌军阶段...';
  try{
    if(!session)return;
    await session.endTurn();
    details.textContent=`第 ${session.nativeHudTurn()} 回合我方阶段。点击部队选择操作。`;
  }catch(error){details.textContent=String(error);}
  updateStatus();
  refreshActionMenu();
};
const dispatchNativeEndTurn=()=>nativeEndTurnCommand(
  nativeCommandState(),nativeBattleView(),{
    beginDrawing:()=>{},
    clearBattlefield:()=>{},
    drawBattlefield:()=>{},
    endDrawing:()=>{}
  },{
    runtimeModeThree:()=>state.memory.readU8(0x004ac63c)===3,
    advanceTurn:()=>{void advanceNativePlayerTurn();}
  }
);

const renderer=new BattleCanvas(canvas,state,(x,y,unitSlot)=>
  void session!.runNativeBattleSelectionPrimaryFrame(x,y,unitSlot).then(()=>{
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
  endTurn:dispatchNativeEndTurn,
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
    session?.cancelActionMode();
    session?.playUiCancelSound();
    refreshActionMenu();
    return;
  }
  if(!strategyMenu.hidden){
    hideStrategyMenuOverlay();
    session?.cancelActionMode();
    session?.playUiCancelSound();
    refreshActionMenu();
    return;
  }
  if(session?.actionMode){
    session.cancelActionMode();
    session.playUiCancelSound();
    refreshActionMenu();
    return;
  }
  const secondary=session?.runNativeBattleSelectionSecondaryFrame((slot)=>{
    const unit=state.units.find(candidate=>candidate.slot===slot);
    if(unit)void showUnitInfo(unit);
  });
  if(secondary?.activated){
    return;
  }
  session?.cancelSelection();
  session?.playUiCancelSound();
},id=>session?.playNativeSoundUpdate(id),index=>{
  if(index===0)void openNativeShopPreview(329);
  else if(index===1)void openNativeShopPreview(327);
  else if(index===2)void openNativeShopPreview(328);
  else if(index===3){
    session?.beginNativePartySelection();
    updatePartySetup();
  }
},(effectIndex,identity)=>void session!.selectNativeCampaignObject(
  effectIndex,identity
).then(selected=>{
  if(!selected)return;
  if(session?.selected)showUnit(session.selected);
  if(session?.actionMode!=='item')hideItemMenuOverlay();
  if(session?.actionMode!=='strategy')hideStrategyMenuOverlay();
  refreshActionMenu();
}),()=>session?.runNativeBattleSelectionPointerFrame(),
event=>session?.nativeWindowMediaEvent(event));
renderer.setNativeMediaAudioHardMuted(hardMuted);
let nativeShellRevealed=false;
const revealNativeShell=()=>{
  if(nativeShellRevealed)return;
  nativeShellRevealed=true;
  document.documentElement.classList.remove('native-booting');
};
renderer.onNativeStartupPresentationReady=revealNativeShell;
// Browser automation uses skipStory as a non-blocking fixture path. A normal
// player session still waits for the native combat-text advance.
renderer.autoAdvanceNativeBattleText=automatedSkipStory;
renderer.nativePreviewPacingEnabled=!automatedSkipStory;
renderer.setDebugCoordinates(debugCoordinates);
const hideActionMenuOverlay=()=>{
  actionMenu.hidden=true;
  renderer.hideNativeActionMenu();
};
const cancelActionMenuAndSelection=()=>{
  nativeCancelActionMenu(nativeActionFrame,{endDialog:()=>{}});
  hideActionMenuOverlay();
  session?.cancelSelection();
  session?.playUiCancelSound();
};
let nativeStrategyDialogMode=0;
let strategyMenuState:NativeStrategyMenuState|undefined;
const hideStrategyMenuOverlay=()=>{
  strategyMenu.hidden=true;
  renderer.hideNativeStrategyMenu();
  nativeStrategyDialogMode=0;
  strategyMenuState=undefined;
};
const hideItemMenuOverlay=()=>{
  itemMenu.hidden=true;
  renderer.hideNativeItemMenu();
};
const positionCanvasModal=(
  element:HTMLElement,width:number,height:number
)=>{
  const rect=canvas.getBoundingClientRect();
  const metrics=renderer.nativeViewMetrics();
  // Canvas painters center native child windows with integer client
  // coordinates (for example drawNativeUnitInfo uses Math.trunc). Position the
  // corresponding HTML hit layer from that same logical origin before applying
  // the host CSS scale; centering directly in CSS introduced a half-pixel
  // mismatch whenever the client/modal width difference was odd.
  const nativeX=Math.trunc((metrics.width-width)/2);
  const nativeY=Math.trunc((metrics.height-height)/2);
  element.style.left=`${rect.left+nativeX*rect.width/metrics.width}px`;
  element.style.top=`${rect.top+nativeY*rect.height/metrics.height}px`;
  element.style.transform='none';
};
const openNativeToolbarDialog=(
  dialog:Parameters<BattleCanvas['showNativeToolbarDialog']>[0]
):void=>{
  void renderer.showNativeToolbarDialog(dialog).catch(error=>{
    renderer.hideNativeToolbarDialog();
    details.textContent=`信息界面资源加载失败：${String(error)}`;
  });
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
const focusNextUnexecutedUnit=()=>{
  const slot=session!.runNativeBattleSelectionCommandFrame();
  if(slot!==undefined&&session!.selected?.slot===slot){
    const selected=session!.selected!;
    const position=session!.nativeSelectedActorPosition()??selected;
    void renderer.focusCell(position.x,position.y).then(()=>{
      details.textContent=nativeLiveUnitName(selected);
      updateStatus();
    });
    return;
  }
  details.textContent='没有未行动的部队。';
};
const openNativeRosterOverview=()=>{
  // Opening a dialog is a presentation action. Never reorder the shared
  // battle-state array while sorting the roster view.
  const rosterRows=[...state.units]
    .sort((first,second)=>first.slot-second.slot)
    .map(unit=>{
      const live=nativeLiveUnitValues(unit);
      return{
      battleSlot:unit.slot,
      unitId:live.unitId,
      statusClass:nativeActorStatusClass(unit),
      classId:live.classId,
      name:nativeLiveUnitName(unit),
      className:nativeClassNames.rows.find(
        row=>row.classId===live.classId
      )?.name??String(live.classId),
      level:live.level,experience:live.experience,
      hp:live.hp,maxHp:live.maxHp,mp:live.mp,maxMp:live.maxMp,
      attack:live.attack,spirit:live.spirit,defense:live.defense,
      agility:live.agility,luck:live.luck,
      actorFlags1e:state.memory.readU8(
        0x004b2c50+unit.slot*0x24+0x1e
      ),
      attackTier:state.memory.readU8(0x004b2c50+unit.slot*0x24+0x18),
      defenseTier:state.memory.readU8(0x004b2c50+unit.slot*0x24+0x19),
      spiritTier:state.memory.readU8(0x004b2c50+unit.slot*0x24+0x1a),
      agilityTier:state.memory.readU8(0x004b2c50+unit.slot*0x24+0x1b),
      luckTier:state.memory.readU8(0x004b2c50+unit.slot*0x24+0x1c)
    }});
  openNativeToolbarDialog({
    templateId:186,title:'部队情报一览',
    headers:['武将','兵种','Lv','Exp','HP','MP','攻击','精神','防御','爆发','士气'],
    rows:[],rosterRows,
    onRosterUnit:(unitId)=>{
      const unit=nativeUnitByLiveId(unitId);
      if(!unit)return;
      renderer.hideNativeToolbarDialog();
      showUnitInfo(unit);
    }
  });
};
const openNativeVictoryConditions=()=>{
  nativeOpenVictoryConditions({
    runtimeModeThree:()=>state.memory.readU8(0x004ac63c)===3,
    // 0x449CEC compares the byte at DAT_004B3D08 with 0x3A.
    scenarioIndex:()=>state.memory.readU8(0x004b3d08),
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
  openNativeToolbarDialog({
    templateId:348,title:'\u7248\u672c\u60c5\u62a5',headers:[],rows:[]
  });
};
const nativeItemOverviewRow=(entry:typeof itemCatalog.entries[number])=>{
  const record=nativeItemRecords.get(entry.id);
  if(!record)throw new RangeError(`Missing native item ${entry.id}`);
  return {
    name:entry.name,level:null,maxLevel:null,
    attribute:entry.categoryLabel,
    effectLabel:entry.categoryByte>=63
      ?nativeItemListEffectLabel(record):'--',
    effect:String(entry.effectByte),iconIndex:nativeWindowByte13(record)&255,
    price:entry.valueAtLevel0,
    priceDisabled:(session?.money??0)<entry.valueAtLevel0,
    total:session?.consumableStockCount(entry.id)??0,
    equipped:false,salePrice:null,
    special:null,stock:session?.consumableStockCount(entry.id)??0,
    owner:null
  };
};
const nativeShopCharacter=(
  selected:NativeShopRosterEntry
)=>{
  const character=selected.character;
  const runtimeThree=state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3;
  const activeUnit=runtimeThree?state.units.find(unit=>{
    const address=nativeActorAddress(unit);
    return state.memory.readU8(address+0x0c)!==0
      &&(state.memory.readU16(address)&0xfff)===selected.unitId;
  }):undefined;
  const live=activeUnit?nativeLiveUnitValues(activeUnit):undefined;
  const commonOffset=0x004b0770-state.memory.base;
  const common={
    bytes:state.memory.bytes.subarray(commonOffset,commonOffset+0x2a8)
  };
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
    character,common,actors,state.memory.readU8(0x004ac63c)===3
  );
  const slots=Array.from({length:3},(_,slot)=>({
    slot,itemId:character.bytes[0x2e+slot*3]??0xff,
    byte1:character.bytes[0x2f+slot*3]??0
  }));
  const equipped=(slot:number)=>{
    const itemId=slots[slot]?.itemId;
    if(itemId===undefined||itemId===0xff)return undefined;
    return itemCatalog.entries.find(entry=>entry.id===itemId);
  };
  const equipmentView=(
    slot:number
  )=>{
    const entry=equipped(slot);
    return entry?{
    name:entry.name,level:slots[slot]!.byte1,
    experience:character.bytes[0x30+slot*3]??0,
    effect:entry.categoryLabel,
    additionalEffect:String(entry.effectByte),
    iconUrl:nativeItemIconUrl(entry.id)
  }:undefined;
  };
  const weapon=equipmentView(0);
  const armor=equipmentView(1);
  const subItem=equipmentView(2);
  const classId=character.bytes[0x2b]??0;
  const classMove=classMovement.find(row=>row.id===classId)?.baseMove??0;
  const characterBytes=new DataView(
    character.bytes.buffer,character.bytes.byteOffset,character.bytes.byteLength
  );
  const maxHp=nativeCharacterMaxHp(
    characterBytes.getUint32(0x1c,true),
    nativeEquipmentAttributeTotal(slots,equipmentAttributes,5)
  );
  const maxMp=nativeCharacterMaxMp(
    character.bytes[0x20]??0,
    nativeEquipmentAttributeTotal(slots,equipmentAttributes,6)
  );
  const portrait=renderer.portraitDataUrl(snapshot.portraitIndex);
  return {
    unitId:selected.unitId,
    name:snapshot.name,
    classId,
    className:snapshot.className,
    level:snapshot.level,
    experience:snapshot.experience,
    levelCap:50,
    hp:live?.hp??maxHp,maxHp:live?.maxHp??maxHp,
    mp:live?.mp??maxMp,maxMp:live?.maxMp??maxMp,
    attack:live?.attack??nativeEquipmentAttribute0Value(
      character,slots,equipmentAttributes
    ),
    spirit:live?.spirit??nativeEquipmentAttribute2Value(
      character,slots,equipmentAttributes
    ),
    defense:live?.defense??nativeEquipmentAttribute1Value(
      character,slots,equipmentAttributes
    ),
    agility:live?.agility??nativeEquipmentAttribute3Value(
      character,slots,equipmentAttributes
    ),
    luck:live?.luck??nativeEquipmentAttribute4Value(
      character,slots,equipmentAttributes
    ),
    move:nativeUnitInfoBaseMove(character,equipmentAttributes,classMove),
    portraitUrl:portrait,
    weapon,
    armor,
    subItem:subItem?{
      name:subItem.name,effect:subItem.effect,
      iconUrl:nativeItemIconUrl(equipped(2)!.id)
    }:undefined
  };
};
const openNativeShopPreview=async(resourceId:327|328|329)=>{
  const [faceE5]=await Promise.all([
    nativeShopFaceE5Container(),ensureNativeShopDescriptors()
  ]);
  const nativeDialog=new NativeShopDialogBridge(resourceId,{
    itemRecordBytes:itemId=>{
      const address=0x004a1140+(itemId&255)*0x19;
      const offset=address-state.memory.base;
      return state.memory.bytes.slice(offset,offset+0x19);
    },
    partyRecord:index=>{
      const address=0x004a1b68+(index&0x1ff)*0x48;
      const offset=address-state.memory.base;
      return {bytes:state.memory.bytes.subarray(offset,offset+0x48)};
    },
    characterRecord:index=>{
      const address=0x004a1b68+(index&0x1ff)*0x48;
      const offset=address-state.memory.base;
      return {bytes:state.memory.bytes.subarray(offset,offset+0x48)};
    },
    commonRecord:()=>{
      const offset=0x004b0770-state.memory.base;
      return {bytes:state.memory.bytes.subarray(offset,offset+0x2a8)};
    },
    equipmentItems:equipmentAttributes,
    equipmentClasses:Array.from({length:0x3a},(_,index)=>{
      const address=0x004aeb68+index*0x28;
      const offset=address-state.memory.base;
      return {bytes:state.memory.bytes.subarray(offset,offset+0x28)};
    }),
    equipmentClassMove:index=>{
      const classId=state.memory.readU8(
        0x004a1b68+(index&0x1ff)*0x48+0x2b
      );
      return classMovement.find(row=>row.id===classId)?.baseMove??0;
    },
    faceE5Bytes:faceE5.bytes
  });
  nativeDialog.open();
  let selectedRow=0;
  const shopChoices=(session?.nativeShopRoster()??[]).map(entry=>({
    entry,character:nativeShopCharacter(entry)
  }));
  let selectedCharacterIndex=0;
  const renderShop=()=>{
    selectedCharacterIndex=Math.max(
      0,Math.min(shopChoices.length-1,selectedCharacterIndex)
    );
    const selectedChoice=shopChoices[selectedCharacterIndex];
    const shopCharacters=shopChoices.map(choice=>choice.character);
    const character=selectedChoice?.character;
    const equippedOwners=new Map<number,string>();
    for(const choice of shopChoices){
      for(let slot=0;slot<3;slot++){
        const itemId=choice.entry.character.bytes[0x2e+slot*3];
        if(itemId===undefined||itemId===0xff)continue;
        if(!equippedOwners.has(itemId)){
          equippedOwners.set(itemId,choice.character.name);
        }
      }
    }
    const entries:Array<
      typeof itemCatalog.entries[number]&{
        tripleIndex?:number;inventoryLevel?:number;inventoryExperience?:number;
      }
    >=resourceId===328
      ?(session?.nativeOwnedEquipmentRows()??[]).flatMap(inventory=>{
        const entry=itemCatalog.entries.find(
          candidate=>candidate.id===inventory.itemId
        );
        return entry?[{
          ...entry,
          tripleIndex:inventory.tripleIndex,
          inventoryLevel:inventory.level,
          inventoryExperience:inventory.experience
        }]:[];
      })
      :resourceId===329
        ?itemCatalog.entries.filter(
          entry=>(session?.consumableStockCount(entry.id)??0)>0
        )
        :itemCatalog.entries;
    selectedRow=Math.max(0,Math.min(entries.length-1,selectedRow));
    nativeDialog.setRows(
      entries.map(entry=>entry.id),session?.money??0
    );
    void renderer.showNativeShop({
      resourceId,
      rows:entries.map((entry,index)=>{
        const row=nativeItemOverviewRow(entry);
        const purchasePrice=session?.nativeShopPurchasePrice(entry.id)
          ??row.price;
        const owned=entry.tripleIndex!==undefined;
        const owner=equippedOwners.get(entry.id);
        return {
          ...row,
          level:owned?entry.inventoryLevel??0:row.level,
          total:owned?1:row.total,
          stock:owned?1:row.stock,
          price:resourceId===329?row.price:purchasePrice,
          priceDisabled:resourceId===329
            ?row.priceDisabled
            :!nativeDialog.nativeRowAffordable(index),
          equipped:owner!==undefined,
          salePrice:entry.valueAtLevel0,
          owner:owner??null
        };
      }),
      selectedRow,
      money:session?.money??0,
      character,
      characters:shopCharacters,
      selectedCharacterIndex,
      comboEnabled:nativeDialog.isWindowEnabled(1098),
      canPrevious:selectedCharacterIndex>0,
      canNext:selectedCharacterIndex<shopChoices.length-1,
      nativeDialogState:()=>nativeDialog.snapshot(),
      onListSelection:(controlId,index)=>nativeDialog.notifyListSelection(
        controlId,index
      ),
      onRow:(row,index)=>{
        selectedRow=index;
        nativeDialog.notifyListSelection(1457,index);
        details.textContent=`\u539f\u7248\u5546\u5e97 ${
          resourceId
        }\uff1a${row.name}`;
        if(!session)return;
        const entry=entries[index];
        if(!entry)return;
        void (async()=>{
          if(resourceId===327&&entry.categoryByte>=63){
            const quote=session.nativeShopPurchaseQuote(entry.id);
            if(quote.available<1)return;
            const amount=await renderer.showNativeNumericDialog({
              value:1,min:1,max:quote.available,mode:1,itemId:entry.id
            });
            if(!amount.accepted)return;
            const result=session.buyNativeShopConsumable(
              entry.id,amount.value
            );
            if(result.success){
              details.textContent=`\u539f\u7248\u4e70\u8fdb\uff1a${
                row.name
              } x${result.purchased}\uff0c\u73b0\u91d1 ${result.money}`;
              renderShop();
            }
            return;
          }
          if(resourceId===327&&entry.categoryByte<63){
            const result=session.buyNativeShopEquipment(
              entry.id,selectedChoice?.entry.characterIndex
            );
            details.textContent=result.success
              ?`\u539f\u7248\u4e70\u8fdb\u88c5\u5907\uff1a${
                row.name
              }\uff0c\u73b0\u91d1 ${result.money}`
              :`\u539f\u7248\u4e70\u8fdb\u5931\u8d25\uff1a${row.name}`;
            if(result.success)renderShop();
            return;
          }
          if(resourceId===328&&entry.tripleIndex!==undefined){
            const result=session.equipNativeOwnedItem(
              entry.tripleIndex,selectedChoice?.entry.characterIndex
            );
            if(result.success){
              details.textContent=`\u539f\u7248\u88c5\u5907\uff1a${
                row.name
              }\uff0c\u69fd\u4f4d ${result.slot}`;
              renderShop();
            }else{
              details.textContent=`\u539f\u7248\u88c5\u5907\u5931\u8d25\uff1a${
                row.name
              }`;
            }
            return;
          }
          if(resourceId===329){
            const stock=session.consumableStockCount(entry.id);
            if(stock<1)return;
            const amount=await renderer.showNativeNumericDialog({
              value:1,min:1,max:stock,mode:0,itemId:entry.id
            });
            if(!amount.accepted)return;
            const result=session.sellNativeShopConsumable(
              entry.id,amount.value
            );
            if(result.success){
              details.textContent=`\u539f\u7248\u5356\u51fa\uff1a${
                row.name
              } x${result.sold}\uff0c\u73b0\u91d1 ${result.money}`;
              renderShop();
            }
          }
        })();
      },
      onPrevious:()=>{
        if(selectedCharacterIndex<1)return;
        selectedCharacterIndex--;
        nativeDialog.notifyEquipmentCharacter(
          shopChoices[selectedCharacterIndex]?.entry.characterIndex??0
        );
        renderShop();
      },
      onNext:()=>{
        if(selectedCharacterIndex>=shopChoices.length-1)return;
        selectedCharacterIndex++;
        nativeDialog.notifyEquipmentCharacter(
          shopChoices[selectedCharacterIndex]?.entry.characterIndex??0
        );
        renderShop();
      },
      onCharacterSelect:(index)=>{
        selectedCharacterIndex=Math.max(
          0,Math.min(shopCharacters.length-1,index)
        );
        nativeDialog.notifyEquipmentCharacter(
          shopChoices[selectedCharacterIndex]?.entry.characterIndex??0
        );
        renderShop();
      },
      onClose:()=>{
        nativeDialog.close();
        renderer.hideNativeShop();
      }
    }).catch(error=>{
      nativeDialog.close();
      renderer.hideNativeShop();
      details.textContent=`商店资源加载失败：${String(error)}`;
    });
  };
  renderShop();
};
let nativeAreaRawResources:{
  hitarea:Uint8Array;effarea:Uint8Array;
}|undefined;
const loadNativeAreaRawResources=async()=>{
  if(nativeAreaRawResources)return nativeAreaRawResources;
  const load=async(name:string)=>{
    const response=await fetch(
      `/assets/native-extracted/raw/${name}.e5`
    );
    if(!response.ok)throw new Error(`Failed to load ${name}.e5`);
    return new Uint8Array(await response.arrayBuffer());
  };
  nativeAreaRawResources={
    hitarea:await load('Hitarea'),
    effarea:await load('Effarea')
  };
  return nativeAreaRawResources;
};
const openNativeStrategyDetail=async(
  effectId:number,onClose?:()=>void,
  cursor?:{x:number;y:number}
)=>{
  const rawAreas=await loadNativeAreaRawResources();
  let opened=false;
  const metrics=renderer.nativeViewMetrics();
  const bridge=new NativeItemDetailDialogBridge({
    cursor:cursor??{
      x:Math.trunc(metrics.width/2),
      y:Math.trunc(metrics.height/2)
    },
    screenWidth:metrics.width,
    screenHeight:metrics.height,
    windowWidth:269,
    windowHeight:222,
    onDraw:()=>renderer.draw(),
    onClosed:()=>{
      if(!opened)return;
      renderer.hideNativeStrategyDetail();
      onClose?.();
    }
  });
  const controller=bridge.controller;
  nativeOpenSelectorDialog(controller,null,effectId,{
    dialogBox:(resource)=>{
      if(resource!==0x11d)return 0;
      const selector=controller.bytes[0x2024]??0xff;
      const strategy=nativeAllStrategies().find(
        row=>row.effectId===selector
      );
      if(!strategy)return 0;
      new DataView(
        controller.bytes.buffer
      ).setUint32(4,1,true);
      const dialogText=new Map<number,string>();
      const dialogNumbers=new Map<number,number>();
      const surface={
        count:12,current:0,handles:Array(12).fill(0),
        width:Array(12).fill(640),height:Array(12).fill(480),
        flip:Array(12).fill(0),bases:Array(12).fill(0),baseAddress:0
      };
      const drawing={
        currentSurface:0,deferred:false,
        surfaceWidth:Array(12).fill(640),
        surfaceHeight:Array(12).fill(480),
        dirty:{
          x:Array(12).fill(0),y:Array(12).fill(0),
          width:Array(12).fill(0),height:Array(12).fill(0)
        },
        drawModes:Array(12).fill(0),drawMasks:Array(12).fill(0),
        drawValues:Array(12).fill(0),
        drawParametersA:Array(12).fill(0),
        drawParametersB:Array(12).fill(0)
      };
      const decodeText=(bytes:Uint8Array)=>{
        const end=bytes.indexOf(0);
        return new TextDecoder('gbk').decode(
          bytes.subarray(0,end<0?bytes.length:end)
        );
      };
      const detailHost:Parameters<
        typeof nativeInitializeItemDetail
      >[2]={
        itemRecord:()=>strategy.definition.bytes,
        itemImageList:()=>0,
        effectLabel:kind=>nativeEncodeGbkText(
          nativeStrategyEffectLabel(kind)
        ),
        setDlgItemText:(_window,control,text)=>{
          dialogText.set(control,decodeText(text));
        },
        setDlgItemInt:(_window,control,value)=>{
          dialogNumbers.set(control,value);
        },
        messageBlock:index=>nativeUnitInfoMessageBlocks.get(index),
        resource:name=>name==='HITAREA.E5'
          ?rawAreas.hitarea
          :name==='EFFAREA.E5'?rawAreas.effarea:undefined,
        areaDestination:(record,kind)=>record.bytes.subarray(
          kind==='hit'?0x24:0x1024,
          (kind==='hit'?0x24:0x1024)+0x1000
        ),
        areaWindow:kind=>kind==='hit'?0x61:0x62,
        areaSize:()=>({width:64,height:64}),
        showWindow:()=>{},
        surfaceState:()=>surface,
        drawState:()=>drawing,
        lockSurface:()=>0,
        blitArea:()=>{},
        setParent:()=>{},
        moveWindow:()=>{},
        setWindowPosition:()=>{},
        iconSize:()=>({width:16,height:18,success:true}),
        isWindowVisible:()=>false,
        invalidateRect:()=>{},
        updateWindow:()=>{},
        allocateRegistry:()=>({head:undefined}),
        initializeRegistry:()=>{},
        setWindowProc:()=>0x00465053,
        allocateNode:(window,controller)=>({window,controller}),
        parent:()=>0,
        clientToScreen:()=>true,
        screenToClient:()=>true,
        clientRect:()=>({
          left:0,top:0,right:64,bottom:64
        }),
        dialogItem:(_window:unknown,control:number)=>control
      };
      if(!bridge.initialize(detailHost))return 0;
      opened=true;
      const lifecycle=bridge.snapshot();
      void renderer.showNativeStrategyDetail({
        effectId:strategy.effectId,
        name:dialogText.get(0x522)||strategy.name,
        effectLabel:dialogText.get(0x3ff)
          ||nativeStrategyEffectLabel(
            nativeStrategyEffectType(strategy.definition)
          ),
        cost:dialogNumbers.get(0x3f2)??strategy.cost,
        targetShape:strategy.targetShape,
        effectShape:strategy.effectShape,
        iconIndex:strategy.definition.bytes[0x10]??255,
        description:dialogText.get(0x525)??'',
        hitareaBytes:controller.bytes.slice(0x24,0x1024),
        effareaBytes:controller.bytes.slice(0x1024,0x2024),
        originX:lifecycle.origin.x,
        originY:lifecycle.origin.y,
        nativeLifecycleState:()=>bridge.snapshot(),
        onClose:()=>{bridge.close();}
      }).catch(error=>{
        bridge.close();
        renderer.hideNativeStrategyDetail();
        details.textContent=`策略详情资源加载失败：${String(error)}`;
      });
      return 0;
    }
  });
  if(!opened)bridge.close();
  return opened;
};
const openNativeItemOverview=()=>{
  openNativeToolbarDialog({
    templateId:325,title:'道具一览',headers:[],rows:[],
    itemViews:{
      weapons:itemCatalog.entries
        .filter(entry=>entry.categoryByte<63).map(nativeItemOverviewRow),
      items:itemCatalog.entries
        .filter(entry=>entry.categoryByte>=63).map(nativeItemOverviewRow)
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
  openNativeToolbarDialog({
    templateId:335,title:'地形情报一览',headers:[],rows:[],terrainRows
  });
};
const openNativeTreasureCatalog=()=>{
  openNativeToolbarDialog({
    templateId:333,title:'宝物图鉴',headers:[],rows:[],
    treasureEntries:treasureCatalog.entries.map(entry=>({
      number:entry.number,itemId:entry.itemId,name:entry.name,
      categoryLabel:entry.categoryLabel,price:entry.price,
      discovered:entry.discovered,iconIndex:entry.iconIndex,
      iconUrl:entry.iconUrl,
      description:entry.description,
      effectText:entry.effectText,
      additionalEffectText:entry.additionalEffectText,
      equipGroups:entry.equipGroups
    }))
  });
};
const exitNativeApplication=()=>{
  // 0x42B6B2 owns the native process-exit frame before the Win32 top-level
  // window is destroyed. Browsers may reject window.close() for tabs they did
  // not open, so retain the exit frame and terminal input boundary when that
  // platform operation is denied.
  void renderer.showNativeBattleExitSurface().then(()=>window.close());
};
const requestNativeEndGame=()=>{
  renderer.showNativeConfirm(
    '三国志曹操传','是否结束游戏？',
    ()=>{
      exitNativeApplication();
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

const showUnitInfo=async(
  unit:S00UnitView,preserveTab=false
):Promise<void>=>{
  const liveUnit=nativeLiveUnitValues(unit);
  const character=liveUnit.character;
  const commonOffset=0x004b0770-state.memory.base;
  const common={
    bytes:state.memory.bytes.subarray(commonOffset,commonOffset+0x2a8)
  };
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
    common,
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
    ?`出阵数 ${String(character.bytes[0x27]??0).padStart(2,' ')}  `
      +`撤退数 ${String(character.bytes[0x29]??0).padStart(2,' ')}`
    :'';
  unitInfoHeading.textContent=snapshot.name||nativeLiveUnitName(unit);
  const portrait=renderer.portraitDataUrl(snapshot.portraitIndex);
  unitInfoPortrait.hidden=!portrait;
  if(portrait)unitInfoPortrait.src=portrait;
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
  const liveSlots=liveUnit.slots;
  const liveHp=liveUnit.hp;
  const liveMp=liveUnit.mp;
  const liveX=liveUnit.x;
  const liveY=liveUnit.y;
  const liveMaxHp=liveUnit.maxHp;
  const liveMaxMp=liveUnit.maxMp;
  const liveAttack=liveUnit.attack;
  const liveSpirit=liveUnit.spirit;
  const liveDefense=liveUnit.defense;
  const liveAgility=liveUnit.agility;
  const liveLuck=liveUnit.luck;
  const rows:[string,string][]=[
    ['职业',snapshot.className],
    ['等级',String(snapshot.level)],
    ['经验',String(snapshot.experience)],
    ['HP',`${liveHp} / ${liveMaxHp}`],
    ['MP',`${liveMp} / ${liveMaxMp}`],
    ['攻击',String(liveAttack)],
    ['防御',String(liveDefense)],
    ['敏捷',String(liveAgility)],
    ['幸运',String(liveLuck)],
    ['精神',String(liveSpirit)],
    ['战场槽',snapshot.actorSlot===0xff?'未出场':String(snapshot.actorSlot)],
    ['阵营代码',String(snapshot.affiliation)],
    ['单位 ID',String(snapshot.unitId)],
    ['坐标',`${liveX}, ${liveY}`],
    ['装备',liveSlots.map(slot=>
      `${slot.slot}:${slot.itemId}(${slot.byte1},${slot.byte2})`
    ).join('  ')]
  ];
  const unitInfoUnits=state.units
    .filter(candidate=>nativeActorFriendly(candidate)
      &&nativeActorPresent(candidate))
    .sort((first,second)=>first.slot-second.slot);
  const unitInfoIndex=unitInfoUnits.findIndex(candidate=>candidate.slot===unit.slot);
  const previous=unitInfoIndex>0?unitInfoUnits[unitInfoIndex-1]:undefined;
  const next=unitInfoIndex>=0?unitInfoUnits[unitInfoIndex+1]:undefined;
  const equipmentPage=nativeUnitInfoEquipmentPage(
    character,equipmentAttributes,
    itemId=>itemCategories.find(item=>item.id===itemId)?.name??''
  );
  const gaugeMaximums:[number,number,number,number,number]=[
    nativeEquipmentAttribute0Value(
      character,liveSlots,equipmentAttributes
    ),
    nativeEquipmentAttribute2Value(
      character,liveSlots,equipmentAttributes
    ),
    nativeEquipmentAttribute1Value(
      character,liveSlots,equipmentAttributes
    ),
    nativeEquipmentAttribute3Value(
      character,liveSlots,equipmentAttributes
    ),
    nativeEquipmentAttribute4Value(
      character,liveSlots,equipmentAttributes
    )
  ];
  const gaugeTypes:[number,number,number,number,number]=actorRecord
    ?[
      actorRecord.bytes[0x18]??3,actorRecord.bytes[0x1a]??3,
      actorRecord.bytes[0x19]??3,actorRecord.bytes[0x1b]??3,
      actorRecord.bytes[0x1c]??3
    ]
    :[3,3,3,3,3];
  const classId=character.bytes[0x2b]??0;
  const classRecordAddress=0x004abfa0+classId*0x1b;
  const classTraits=nativeUnitInfoClassTraits(classId,{
    bytes:state.memory.bytes.subarray(
      classRecordAddress-state.memory.base,
      classRecordAddress-state.memory.base+0x1b
    )
  });
  const abilityMoveText=nativeUnitInfoMoveText(
    character,actorRecord,equipmentAttributes,classTraits.move,{
      dialog:renderer,
      activePage:renderer.nativeUnitInfoPageIndex(),
      dialogItem:()=>renderer,
      redrawWindow:()=>renderer.redrawNativeUnitInfoValues()
    }
  );
  let shown=false;
  try{
    shown=await renderer.showNativeUnitInfo({
    name:snapshot.name||nativeLiveUnitName(unit),className:snapshot.className,
    level:snapshot.level,experience:snapshot.experience,
    portraitIndex:snapshot.portraitIndex,baseStats:snapshot.baseStats,
    hp:liveHp,maxHp:liveMaxHp,
    mp:liveMp,maxMp:liveMaxMp,attack:liveAttack,defense:liveDefense,
    agility:liveAgility,luck:liveLuck,spirit:liveSpirit,
    gaugeMaximums,gaugeTypes,
    move:classMovement.find(row=>row.id===classId)?.baseMove??0,
    moveText:abilityMoveText,
    // 0x478688 reads 0x40E1D0(0x4B0770) directly for control 0x432.
    // session.money is a host mirror and may lag non-shop config writes.
    money:nativeConfigMoney({
      money:state.memory.readU32(0x004b0770+0x0c),
      byte6:state.memory.readU8(0x004b0770+6),
      byte12:state.memory.readU8(0x004b0770+0x12)
    }),
    actorSlot:snapshot.actorSlot,affiliation:snapshot.affiliation,
    statusText:nativeUnitInfoStatusText(actorRecord),
    moneyVisible:snapshot.unitId===0,
    unitId:snapshot.unitId,x:liveX,y:liveY,
    equipment:equipmentPage.map(entry=>({
      itemId:entry.itemId,
      name:entry.title,
      level:entry.level??0,
      experience:entry.experience??0,
      effectText:entry.effectText,
      iconUrl:entry.itemId===0xff
        ?undefined
        :nativeItemIconUrl(entry.itemId,true)
    })),
    biography,battleSummary,
    classTraits,
    movementArt:nativeUnitMovementArt(character),
    attackRange:classAttackRanges.find(
      row=>row.id===classId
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
      if(previous)void showUnitInfo(previous,true);
    },
    onNext:()=>{
      if(next)void showUnitInfo(next,true);
    },
    onClose:()=>{
      unitInfoDialog.hidden=true;
      renderer.hideNativeUnitInfo();
      }
    },preserveTab);
  }catch(error){
    console.error('Native unit information failed',error);
    unitInfoDialog.hidden=true;
    renderer.hideNativeUnitInfo();
    details.textContent=`武将情报资源加载失败：${String(error)}`;
    return;
  }
  if(!shown)return;
  unitInfoFields.replaceChildren(...rows.flatMap(([label,value])=>{
    const term=document.createElement('dt');
    const description=document.createElement('dd');
    term.textContent=label;
    description.textContent=value;
    return [term,description];
  }));
  positionCanvasModal(unitInfoDialog,285,340);
  unitInfoDialog.hidden=false;
};

unitInfoButton.addEventListener('click',()=>{
  if(session?.selected)void showUnitInfo(session.selected);
});
unitInfoClose.addEventListener('click',()=>{
  unitInfoDialog.hidden=true;
  renderer.hideNativeUnitInfo();
});
document.addEventListener('keydown',event=>{
  if(unitInfoDialog.hidden)return;
  if(event.key==='Escape'){
    unitInfoDialog.hidden=true;
    renderer.hideNativeUnitInfo();
    return;
  }
  const current=renderer.nativeUnitInfoPageIndex();
  if(current<0)return;
  let next=current;
  if(event.key==='ArrowLeft')next=Math.max(0,current-1);
  else if(event.key==='ArrowRight')next=Math.min(4,current+1);
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=4;
  else return;
  event.preventDefault();
  renderer.selectNativeUnitInfoTab(next);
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
  const actionPosition=current.nativeSelectedActorPosition()??current.selected;
  nativeResetActionMenu(
    nativeActionFrame,actionPosition.x,actionPosition.y,nativeActionView
  );
  writeNativeActionDword(0x34,current.canAttackSelected()?1:0);
  writeNativeActionDword(
    0x38,current.availableStrategies().some(row=>current.strategyEffectSupported(row.effectId))?1:0
  );
  writeNativeActionDword(0x3c,current.availableManualItems().length?1:0);
  let nativeMenuX=0,nativeMenuY=0;
  nativeRefreshActionMenuControls(nativeActionFrame,{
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
  nativeRunActionMenuDialog(nativeActionFrame,0x004b6a68,{
    openDialog:()=>{
      actionMenu.hidden=false;
      renderer.showNativeActionMenu(
        nativeMenuX,nativeMenuY,nativeActionEnabled
      );
      return 1;
    },
    configRecord:()=>({bytes:state.memory.bytes.subarray(
      0x004b0770-state.memory.base,
      0x004b0770-state.memory.base+0x20
    )})
  });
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
  const rows=items.map(item=>{
    const record=nativeItemRecords.get(item.itemId);
    if(!record)throw new RangeError(`Missing native item ${item.itemId}`);
    return {
      itemId:item.itemId,name:item.name,
      effect:nativeItemListEffectLabel(record),
      stock:item.stock,
      iconUrl:`/assets/ui/dll/itemicon/${
        String(nativeItemIconAssetIndex(record)).padStart(4,'0')
      }.png`
    };
  });
  itemList.replaceChildren(...items.map((item,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.itemId=String(item.itemId);
    button.dataset.menuRow=String(index);
    button.textContent=`${item.name}  x${item.stock}`;
    return button;
  }));
  if(items.length===0){
    hideItemMenuOverlay();
    return;
  }
  itemMenu.hidden=true;
  void renderer.showNativeItemMenu(rows).then(shown=>{
    if(!shown)return;
    positionNativeBattlePopup(itemMenu,261,278);
    itemMenu.hidden=false;
    itemList.scrollTop=0;
    const metrics=renderer.nativeViewMetrics();
    applyNativeMenuControlLayout(
      itemMenu,renderer.nativeItemMenuControlLayout(),
      metrics.rect.width/metrics.width,metrics.rect.height/metrics.height
    );
  }).catch(error=>{
    hideItemMenuOverlay();
    session?.cancelActionMode();
    session?.playUiCancelSound();
    refreshActionMenu();
    details.textContent=String(error);
  });
};

const selectItemMenuRow=(row:number,focus=false):void=>{
  const buttons=Array.from(
    itemList.querySelectorAll<HTMLButtonElement>('button[data-menu-row]')
  );
  if(buttons.length===0)return;
  const selected=Math.max(0,Math.min(buttons.length-1,Math.trunc(row)));
  renderer.setNativeItemMenuSelection(selected);
  for(const [index,button] of buttons.entries()){
    button.setAttribute('aria-selected',String(index===selected));
    button.tabIndex=index===selected?0:-1;
  }
  const button=buttons[selected]!;
  const rowStride=17;
  const visibleRows=Math.max(
    1,Math.floor(itemList.clientHeight/rowStride)
  );
  let scrollRow=renderer.nativeItemMenuBounds()?.scroll??0;
  if(selected<scrollRow)scrollRow=selected;
  else if(selected>=scrollRow+visibleRows){
    scrollRow=selected-visibleRows+1;
  }
  scrollRow=Math.max(0,Math.min(buttons.length-visibleRows,scrollRow));
  itemList.scrollTop=scrollRow*rowStride;
  renderer.setNativeItemMenuScroll(scrollRow);
  if(focus)button.focus({preventScroll:true});
};

const selectStrategyMenuRow=(row:number,focus=false):void=>{
  const buttons=Array.from(
    strategyListRows.querySelectorAll<HTMLButtonElement>(
      'button[data-effect-id]'
    )
  );
  if(buttons.length===0)return;
  const selected=Math.max(0,Math.min(buttons.length-1,Math.trunc(row)));
  renderer.setNativeStrategyMenuSelection(selected);
  for(const [index,button] of buttons.entries()){
    button.setAttribute('aria-selected',String(index===selected));
    button.tabIndex=index===selected?0:-1;
  }
  const button=buttons[selected]!;
  const rowStride=17;
  const visibleRows=Math.max(
    1,Math.floor(strategyListRows.clientHeight/rowStride)
  );
  let scrollRow=renderer.nativeStrategyMenuBounds()?.scroll??0;
  if(selected<scrollRow)scrollRow=selected;
  else if(selected>=scrollRow+visibleRows){
    scrollRow=selected-visibleRows+1;
  }
  scrollRow=Math.max(0,Math.min(buttons.length-visibleRows,scrollRow));
  strategyListRows.scrollTop=scrollRow*rowStride;
  renderer.setNativeStrategyMenuScroll(scrollRow);
  if(focus)button.focus({preventScroll:true});
};

const activateStrategyMenuRow=(row:number):void=>{
  const state=strategyMenuState;
  const strategy=state?.rows[row];
  if(!state||!strategy||!session)return;
  selectStrategyMenuRow(row);
  if(
    !strategy.supported
    ||!nativeStrategyCostAvailable(row,strategy.cost,state.mp)
  )return;
  session.playUiSelectionSound();
  if(session.beginStrategySelection(strategy.effectId)){
    hideStrategyMenuOverlay();
    hideActionMenuOverlay();
    details.textContent='\u9009\u62e9\u7b56\u7565\u76ee\u6807\u3002';
  }
};

const refreshStrategyMenu=()=>{
  const current=session;
  if(!current?.selected)return;
  const position=current.nativeSelectedActorPosition()??current.selected;
  const geometry=renderer.nativeStrategyPopupGeometry(
    position.x,position.y
  );
  if(!geometry){
    hideStrategyMenuOverlay();
    return;
  }
  const state=current.nativeStrategyMenu(nativeStrategyDialogMode,geometry);
  nativeStrategyDialogMode=1;
  if(!state?.layout){
    hideStrategyMenuOverlay();
    return;
  }
  const rows=state.rows;
  strategyMenuState=state;
  strategyListRows.replaceChildren(...rows.map((row,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.effectId=String(row.effectId);
    button.setAttribute(
      'aria-disabled',
      String(
        !row.supported
        ||!nativeStrategyCostAvailable(index,row.cost,state.mp)
      )
    );
    button.textContent=`${row.name}  ${row.cost}`;
    return button;
  }));
  if(rows.length===0){
    hideStrategyMenuOverlay();
    return;
  }
  const metrics=renderer.nativeViewMetrics();
  const layout=state.layout;
  const scaleX=metrics.rect.width/metrics.width;
  const scaleY=metrics.rect.height/metrics.height;
  strategyMenu.style.width=`${layout.window.width*scaleX}px`;
  strategyMenu.style.height=`${layout.window.height*scaleY}px`;
  strategyMenu.style.left=`${metrics.rect.left+layout.window.x*scaleX}px`;
  strategyMenu.style.top=`${metrics.rect.top+layout.window.y*scaleY}px`;
  strategyMenu.hidden=false;
  strategyListRows.scrollTop=0;
  renderer.showNativeStrategyMenu(
    rows,state.mp,state.name,layout,state.maximumMp
  );
  [...strategyList.querySelectorAll<HTMLButtonElement>(
    'button[data-effect-id]'
  )].forEach((button,index)=>{
    button.setAttribute('aria-selected','false');
    button.tabIndex=index===0?0:-1;
  });
  applyNativeMenuControlLayout(
    strategyMenu,renderer.nativeStrategyMenuControlLayout(),
    scaleX,scaleY
  );
  syncStrategyRowViewport(scaleX,scaleY);
};

const repositionNativeHtmlLayers=()=>{
  if(!unitInfoDialog.hidden)positionCanvasModal(unitInfoDialog,285,340);
  if(!partySetupPanel.hidden)positionCanvasModal(partySetupPanel,615,494);
  if(!saveDialog.hidden){
    positionCanvasModal(saveDialog,362,229);
    const metrics=renderer.nativeViewMetrics();
    applyNativeMenuControlLayout(
      saveDialog,renderer.nativeSaveDialogControlLayout(),
      metrics.rect.width/metrics.width,metrics.rect.height/metrics.height
    );
  }
  if(!actionMenu.hidden){
    const bounds=renderer.nativeActionMenuBounds();
    if(bounds){
      const metrics=renderer.nativeViewMetrics();
      const scaleX=metrics.rect.width/metrics.width;
      const scaleY=metrics.rect.height/metrics.height;
      actionMenu.style.left=`${metrics.rect.left+bounds.x*scaleX}px`;
      actionMenu.style.top=`${metrics.rect.top+bounds.y*scaleY}px`;
      actionMenu.style.width=`${bounds.width*scaleX}px`;
      actionMenu.style.height=`${bounds.height*scaleY}px`;
      const controls=renderer.nativeActionMenuControlLayout();
      applyNativeMenuControlLayout(
        actionMenu,controls,scaleX,scaleY,
        controls.map(control=>control.controlId)
      );
    }
  }
  if(!itemMenu.hidden){
    positionNativeBattlePopup(itemMenu,261,278);
    const metrics=renderer.nativeViewMetrics();
    applyNativeMenuControlLayout(
      itemMenu,renderer.nativeItemMenuControlLayout(),
      metrics.rect.width/metrics.width,metrics.rect.height/metrics.height
    );
  }
  if(!strategyMenu.hidden&&strategyMenuState?.layout){
    const metrics=renderer.nativeViewMetrics();
    const layout=strategyMenuState.layout;
    const scaleX=metrics.rect.width/metrics.width;
    const scaleY=metrics.rect.height/metrics.height;
    strategyMenu.style.width=`${layout.window.width*scaleX}px`;
    strategyMenu.style.height=`${layout.window.height*scaleY}px`;
    strategyMenu.style.left=`${metrics.rect.left+layout.window.x*scaleX}px`;
    strategyMenu.style.top=`${metrics.rect.top+layout.window.y*scaleY}px`;
    const controls=renderer.nativeStrategyMenuControlLayout();
    applyNativeMenuControlLayout(
      strategyMenu,controls,scaleX,scaleY,
      controls.map(control=>control.controlId)
    );
    syncStrategyRowViewport(scaleX,scaleY);
  }
};
window.addEventListener('resize',()=>{
  requestAnimationFrame(repositionNativeHtmlLayers);
});

session=new S00Session(
  state,audio,renderer,dialogue,updateStatus,requestedScenario,
  requestedStory!==undefined
);
if(requestedRngSeed!==undefined)session.rng.state=requestedRngSeed;
else if(!navigator.webdriver){
  // 0x42C223 seeds 0x48ECD4 from GetTickCount() % 0x7FFFFFFF when battle
  // starts. performance.now() is the browser host equivalent clock.
  session.rng.state=Math.trunc(performance.now())%0x7fffffff;
}
session.automationMode=automatedSkipStory;
session.setNativeUnitInfoHost({
  visible:()=>!unitInfoDialog.hidden,
  showByUnitId:(unitId)=>{
    const unit=nativeUnitByLiveId(unitId);
    if(!unit)return false;
    void showUnitInfo(unit,true);
    return true;
  }
});
renderer.onNativeMenuLoopExit=()=>session?.stepNativeWeatherFromMenuExit();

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
const numericDialogButton=document.createElement('button');
numericDialogButton.type='button';
numericDialogButton.textContent='\u539f\u751f\u6570\u503c\u7a97\u53e3';
numericDialogButton.addEventListener('click',async()=>{
  const result=await renderer.showNativeNumericDialog({
    value:1,min:1,max:99,mode:1
  });
  details.textContent=result.accepted
    ?`\u6570\u503c\u7a97\u53e3\u63d0\u4ea4\uff1a${result.value}`
    :'\u6570\u503c\u7a97\u53e3\u5df2\u53d6\u6d88';
});
const mainMenuButton=document.createElement('button');
mainMenuButton.type='button';
mainMenuButton.textContent='\u539f\u7248\u4e3b\u83dc\u5355';
mainMenuButton.addEventListener('click',()=>{
  renderer.showNativeMainMenu(command=>{
    renderer.hideNativeMainMenu();
    if(command===1027){
      scenarioSelect.value='0';
      scenarioSelect.dispatchEvent(new Event('change'));
    }else if(command===1028){
      openSaveDialog('load');
    }else if(command===1058){
      settingsBattle.click();
    }else{
      details.textContent='\u4e3b\u83dc\u5355\uff1a\u7ed3\u675f\u6e38\u620f';
    }
  });
});
const shopButtons=(['327','328','329'] as const).map(value=>{
  const button=document.createElement('button');
  button.type='button';
  button.dataset.shopResource=value;
  button.textContent=`\u539f\u7248\u5546\u5e97 ${value}`;
  button.addEventListener('click',()=>{
    void openNativeShopPreview(Number(value) as 327|328|329).catch(
      error=>{details.textContent=`\u5546\u5e97\u6253\u5f00\u5931\u8d25\uff1a${
        String(error)
      }`;}
    );
  });
  return button;
});
const strategyDetailButton=document.createElement('button');
strategyDetailButton.type='button';
strategyDetailButton.textContent='\u539f\u7248\u7b56\u7565\u8be6\u60c5';
strategyDetailButton.addEventListener('click',()=>{
  openNativeStrategyDetail(10);
});
const shopStockButton=document.createElement('button');
shopStockButton.type='button';
shopStockButton.textContent='\u5356\u51fa\u6d4b\u8bd5\u5e93\u5b58 +3';
shopStockButton.addEventListener('click',()=>{
  if(!session)return;
  const next=Math.min(99,session.consumableStockCount(87)+3);
  session.debugSetConsumableStock(87,next);
  details.textContent=`\u9053\u5177 87 \u5e93\u5b58\uff1a${next}`;
});
const shortcutNote=document.createElement('small');
shortcutNote.textContent='选关面板与调试控制台：Ctrl+Alt+D';
skipInput.addEventListener('change',()=>{
  dialogue.setSkipPresentation(skipInput.checked);
  renderer.autoAdvanceNativeBattleText=skipInput.checked;
  if(session)session.automationMode=skipInput.checked;
  if(skipInput.checked)renderer.clearStoryPresentation();
  localStorage.setItem(debugSkipStoryKey,skipInput.checked?'1':'0');
});
coordinateInput.addEventListener('change',()=>{
  renderer.setDebugCoordinates(coordinateInput.checked);
  localStorage.setItem(debugCoordinatesKey,coordinateInput.checked?'1':'0');
});
debugPanel.append(
  debugHeading,arenaLink,numericDialogButton,mainMenuButton,skipLabel,
  ...shopButtons,strategyDetailButton,shopStockButton,
  coordinateLabel,note,shortcutNote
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
  const saved=session!.patchNativeBattleSave(base.s);
  const savedD=new Uint8Array(base.d);
  session!.writeNativeCommonData(savedD);
  session!.writeNativeEffectData(savedD);
  session!.writeNativeCharacterData(savedD);
  const savedE=session!.writeNativeScenarioObject(base.e);
  localStorage.setItem(saveSlotKey(slot),JSON.stringify({
    s:bytesToBase64(saved),
    d:bytesToBase64(savedD),
    e:bytesToBase64(savedE)
  }));
  details.textContent=`保存完成。演员字段已写入原生 Sv${String(slot).padStart(2,'0')} S/E 分区。`;
};

const applyNativeSaveBundle=async(
  source:{s:Uint8Array;d:Uint8Array;e:Uint8Array},
  saveSlot?:number
)=>{
  const route=nativeSaveLoadRoute(source.d);
  renderer.nativeStartupPresentationEnabled=false;
  renderer.hideNativeStartupPresentation();
  renderer.restoreNativeBattleGeometry();
  activeNativeSaveHeader=nativeDecodeSaveHeader(
    source.d,source.s,saveHeaderManifest.textRanges
  );
  if(route.battle){
    session!.setNativeCommonData(source.d,true);
    session!.readNativeCharacterData(source.d,false);
    await session!.loadNativeBattleSave(
      source.s,()=>{},route.eventScriptName
    );
    session!.loadNativeScenarioObject(source.e);
    session!.openingComplete=true;
    session!.battleStarted=true;
    session!.battleEnded=false;
    session!.currentSide='player';
    endTurn.disabled=false;
  }else{
    const response=await fetch(
      `/assets/native-extracted/runtime-game/${route.eventScriptName.replace(/\.EEX$/i,'.eex')}`
    );
    if(!response.ok)throw new Error(`Failed to load ${route.eventScriptName}`);
    const script=new Uint8Array(await response.arrayBuffer());
    await session!.loadNativeCampaignSave(
      source.d,source.e,script,saveSlot
    );
    void session!.resumeNativeCampaignSave().catch(error=>{
      details.textContent=String(error);
    });
    endTurn.disabled=true;
  }
  return route;
};

const loadFromSlotLegacy=async(slot:number)=>{
  const stored=localStorage.getItem(saveSlotKey(slot));
  if(!stored)throw new Error(`Sv${String(slot).padStart(2,'0')} 没有已保存的原生快照`);
  const bundle=JSON.parse(stored) as {s:string;d:string;e:string};
  await applyNativeSaveBundle({
    s:base64ToBytes(bundle.s),d:base64ToBytes(bundle.d),
    e:base64ToBytes(bundle.e)
  },slot);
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
  const route=await applyNativeSaveBundle(source,slot);
  details.textContent=`\u8bfb\u53d6\u5b8c\u6210\u3002Sv${String(slot).padStart(2,'0')}`
    +(route.battle?'':` \u00b7 ${route.eventScriptName}`);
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
const cancelSaveDialogs=()=>{
  new DataView(saveListDialog.bytes.buffer)
    .setUint32(0x1c,0xffffffff,true);
  closeSaveDialogs();
};

const openSaveDialog=(mode:'save'|'load')=>{
  saveDialogMode=mode;
  const recordView=new DataView(saveListDialog.bytes.buffer);
  recordView.setUint32(0x1c,0xffffffff,true);
  recordView.setUint32(0x26c,mode==='save'?1:0,true);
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
  positionCanvasModal(saveDialog,362,229);
  saveDialog.hidden=false;
  renderer.showNativeSaveDialog(mode,nativeSaveRows());
  const metrics=renderer.nativeViewMetrics();
  applyNativeMenuControlLayout(
    saveDialog,renderer.nativeSaveDialogControlLayout(),
    metrics.rect.width/metrics.width,metrics.rect.height/metrics.height,
    [1487,2]
  );
};

const showNativeSaveNotice=()=>new Promise<void>(resolve=>{
  nativeShowResourceNotice(
    null,0x0048b5f4,'\u4fdd\u5b58\u5b8c\u6bd5\u3002',1,{
      prepare:()=>({}),
      showConfirm:(_state,_parent,_param2,text,_resource)=>{
        renderer.showNativeConfirm(
          '\u786e\u8ba4',String(text),resolve,resolve,339
        );
        return 6;
      }
    }
  );
});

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
          if(!session)return;
          await nativeActivateSaveLoadRow(
            saveListDialog,slot,session.sound,{
              invokeVirtual:()=>1,
              load:async targetSlot=>{
                await loadFromSlot(targetSlot);
                return true;
              },
              save:async targetSlot=>{
                await saveToSlot(targetSlot);
                // 0x41B16A calls 0x474B78 with DAT_0048B5F4 after the
                // partition writes and before 0x41AC86 closes the list.
                // Resource 0x153 is the single-button notice, not the
                // resource 0x154 yes/no confirmation.
                await showNativeSaveNotice();
                return true;
              },
              endDialog:()=>closeSaveDialogs()
            }
          );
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
const openNativeSettingsDialog=(returnToStartupMenu=false)=>{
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
      if(returnToStartupMenu)openStartupMainMenu();
    },
    onCancel:()=>{
      if(returnToStartupMenu)openStartupMainMenu();
    }
  });
};
settingsBattle.addEventListener('click',()=>openNativeSettingsDialog(false));

let nativeNewGameStarting=false;
const startNativeNewGameFromMenu=async()=>{
  if(nativeNewGameStarting||!session)return;
  nativeNewGameStarting=true;
  try{
    // Command 1027 ends the startup menu transaction. The chapter-LOGO
    // surface belongs to the preceding startup state and must not remain as a
    // backdrop for the R_00 opening scene.
    renderer.nativeStartupPresentationEnabled=false;
    renderer.hideNativeStartupPresentation();
    renderer.setNativeWindowMaximizedState(false);
    // Resource 193 command 1027 resumes the same native application process.
    // It must not reload the document: the live session, Canvas, audio and
    // startup transaction are all part of the original process state.
    session.initializeNativeCharacterSources();
    const nativePartitions=await loadNativeSavePartitions(0);
    session.setNativeCheckpointRuntimeMode(nativePartitions.d);
    const [storyResponse,scenarioResponse]=await Promise.all([
      fetch('/assets/native-extracted/runtime-game/R_00.eex'),
      fetch('/assets/native-extracted/runtime-game/S_00.eex')
    ]);
    if(!storyResponse.ok)throw new Error('Failed to load R_00.eex');
    if(!scenarioResponse.ok)throw new Error('Failed to load S_00.eex');
    const [storyScript,scenarioScript]=await Promise.all([
      storyResponse.arrayBuffer().then(bytes=>new Uint8Array(bytes)),
      scenarioResponse.arrayBuffer().then(bytes=>new Uint8Array(bytes))
    ]);
    const result=await session.runNativeNewGameOpening(
      storyScript,scenarioScript,nativePartitions.d
    );
    session.automationMode=false;
    updateStatus();
    status.textContent=`native units ${
      state.units.filter(nativeActorVisible).length
    } / ${state.units.length}, script ${result.completed?'complete':'suspended'}`;
  }catch(error){
    details.textContent=String(error);
    status.textContent='New game failed';
    throw error;
  }finally{
    nativeNewGameStarting=false;
  }
};

const openStartupMainMenu=()=>{
  if(renderer.nativeBattleExitState().visible)return;
  renderer.showNativeMainMenu(command=>{
    renderer.hideNativeMainMenu();
    // 0x465392 updates the shared sound state with UI sound id zero. Native
    // dialog buttons complete through this common selection path.
    session?.playUiSelectionSound();
    if(command===1027){
      void startNativeNewGameFromMenu();
    }else if(command===1028){
      openSaveDialog('load');
    }else if(command===1058){
      openNativeSettingsDialog(true);
    }else{
      renderer.showNativeConfirm(
        '\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20',
        '\u662f\u5426\u7ed3\u675f\u6e38\u620f\uff1f',
        exitNativeApplication,
        ()=>openStartupMainMenu(),
        340
      );
    }
  });
};
session?.setNativeBattleTerminalHandler(()=>{
  void renderer.showNativeBattleGameOverPrompt(
    async()=>{
      // Accepted retry continues through 0x42C858(1) -> 0x42BD60 and returns
      // to the native application menu in the same document.
      await renderer.showNativeBattleChapterLogos();
      session?.startNativeStartupMusic();
      openStartupMainMenu();
    },
    exitNativeApplication
  );
});
const showStartupMenu=
  !debugMode&&!arenaRequested
  &&!newGameRequested
  &&query.get('skipStory')!=='1'
  &&requestedShop===undefined
  &&requestedStrategyDetail===undefined
  &&!query.has('scenario')&&requestedStory===undefined;
saveDialogCancel.addEventListener('click',()=>{
  cancelSaveDialogs();
  session?.playUiCancelSound();
});
saveDialogCancel.addEventListener('pointerdown',()=>{
  renderer.setNativeSaveDialogButtonPressed(2);
});
saveDialogCancel.addEventListener('pointerup',()=>{
  renderer.setNativeSaveDialogButtonPressed();
});
saveDialogCancel.addEventListener('pointerleave',()=>{
  renderer.setNativeSaveDialogButtonPressed();
});
const saveSlotAt=(event:PointerEvent):number|undefined=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-save-slot]'
  );
  return button?Number(button.dataset.saveSlot):undefined;
};
saveSlotList.addEventListener('pointerover',event=>{
  const slot=saveSlotAt(event);
  if(slot!==undefined)renderer.setNativeSaveDialogPointer(slot);
});
saveSlotList.addEventListener('pointerleave',()=>{
  renderer.setNativeSaveDialogPointer();
});
saveSlotList.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-save-slot]');
  if(!button)return;
  const slot=Number(button.dataset.saveSlot);
  session?.playUiSelectionSound();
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

document.addEventListener('keydown',event=>{
  if(saveDialog.hidden||!saveDialogMode)return;
  const buttons=Array.from(
    saveSlotList.querySelectorAll<HTMLButtonElement>('button[data-save-slot]')
  );
  if(buttons.length===0)return;
  const pointer=renderer.nativeSaveDialogPointerState();
  const current=pointer.selected!==0xffffffff
    ?pointer.selected:pointer.hover??-1;
  const select=(index:number)=>{
    const next=Math.max(0,Math.min(buttons.length-1,index));
    renderer.showNativeSaveDialog(saveDialogMode,nativeSaveRows(),next);
    buttons[next]!.focus({preventScroll:true});
  };
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    const delta=event.key==='ArrowDown'?1:-1;
    select(current<0?(delta>0?0:buttons.length-1):current+delta);
  }else if(event.key==='Home'||event.key==='End'){
    event.preventDefault();
    select(event.key==='Home'?0:buttons.length-1);
  }else if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    (current<0?buttons[0]:buttons[current])!.click();
  }else if(event.key==='Escape'){
    event.preventDefault();
    cancelSaveDialogs();
    session?.playUiCancelSound();
  }
});

const actionMenuControl=(
  event:Event
):HTMLButtonElement|undefined=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-command]'
  );
  return button&&!button.disabled?button:undefined;
};
const syncNativeActionMenuFocus=()=>{
  const active=document.activeElement;
  const button=active instanceof HTMLElement
    ?active.closest<HTMLButtonElement>('#action-menu button[data-command]')
    :undefined;
  renderer.setNativeActionMenuFocus(
    button?Number(button.dataset.command):undefined
  );
};
actionMenu.addEventListener('focusin',syncNativeActionMenuFocus);
actionMenu.addEventListener('focusout',()=>setTimeout(syncNativeActionMenuFocus,0));
actionMenu.addEventListener('pointerover',event=>{
  const button=actionMenuControl(event);
  if(button)renderer.setNativeActionMenuPointer(Number(button.dataset.command));
});
actionMenu.addEventListener('pointerout',event=>{
  const button=actionMenuControl(event);
  if(button)renderer.setNativeActionMenuPointer();
});
let suppressBattlefieldRightSequence=false;
let suppressBattlefieldRightTimer=0;
const suppressBattlefieldRightEvent=(event:PointerEvent|MouseEvent)=>{
  if(!suppressBattlefieldRightSequence||event.button!==2)return;
  event.preventDefault();
  event.stopImmediatePropagation();
};
document.addEventListener('pointerup',suppressBattlefieldRightEvent,true);
document.addEventListener('contextmenu',suppressBattlefieldRightEvent,true);
actionMenu.addEventListener('pointerdown',event=>{
  if(event.button===2){
    event.preventDefault();
    event.stopPropagation();
    suppressBattlefieldRightSequence=true;
    window.clearTimeout(suppressBattlefieldRightTimer);
    suppressBattlefieldRightTimer=window.setTimeout(()=>{
      suppressBattlefieldRightSequence=false;
    },0);
    cancelActionMenuAndSelection();
    return;
  }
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
  if(actionMenu.hidden)return;
  cancelActionMenuAndSelection();
});
for(const overlay of [itemMenu,strategyMenu]){
  overlay.addEventListener('contextmenu',event=>{
    event.preventDefault();
    event.stopPropagation();
    if(overlay===strategyMenu){
      const button=(event.target as HTMLElement).closest<HTMLButtonElement>(
        'button[data-effect-id]'
      );
      if(button){
        const effectId=Number(button.dataset.effectId);
        strategyMenu.hidden=true;
        renderer.hideNativeStrategyMenu();
        session?.playUiSelectionSound();
        const metrics=renderer.nativeViewMetrics();
        openNativeStrategyDetail(
          effectId,()=>refreshStrategyMenu(),{
            x:(event.clientX-metrics.rect.left)
              *metrics.width/metrics.rect.width,
            y:(event.clientY-metrics.rect.top)
              *metrics.height/metrics.rect.height
          }
        );
        return;
      }
    }
    if(overlay===itemMenu)hideItemMenuOverlay();
    else hideStrategyMenuOverlay();
    session?.cancelActionMode();
    session?.playUiCancelSound();
    refreshActionMenu();
  });
}
saveDialog.addEventListener('contextmenu',event=>{
  event.preventDefault();
  cancelSaveDialogs();
  session?.playUiCancelSound();
});
actionMenu.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-command]');
  if(!button||!session||button.disabled)return;
  const command=Number(button.dataset.command);
  const choice=dispatchActionChoice(command);
  if(choice===1&&session.beginNativeAttackSelection()){
    details.textContent='选择攻击目标。';
  }else if(choice===2&&session.beginNativeStrategyAction()){
    hideActionMenuOverlay();
    refreshStrategyMenu();
  }else if(choice===3&&session.beginNativeItemAction()){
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
    session.playUiSelectionSound();
    hideItemMenuOverlay();
    hideActionMenuOverlay();
    details.textContent='选择道具目标。';
  }
});
itemList.addEventListener('pointermove',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-menu-row]'
  );
  renderer.setNativeItemMenuHover(
    button?Number(button.dataset.menuRow):undefined
  );
});
itemList.addEventListener('focusin',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-menu-row]'
  );
  renderer.setNativeItemMenuSelection(
    button?Number(button.dataset.menuRow):undefined
  );
});
itemList.addEventListener('focusout',event=>{
  if(itemList.contains(event.relatedTarget as Node|null))return;
  renderer.setNativeItemMenuSelection();
});
itemList.addEventListener('pointerleave',()=>{
  renderer.setNativeItemMenuHover();
});
itemMenu.addEventListener('pointerleave',()=>{
  renderer.setNativeItemMenuHover();
});
itemList.addEventListener('scroll',()=>{
  const row=Math.round(itemList.scrollTop/17);
  itemList.scrollTop=row*17;
  renderer.setNativeItemMenuScroll(row);
});
document.addEventListener('keydown',event=>{
  if(itemMenu.hidden)return;
  const buttons=Array.from(
    itemList.querySelectorAll<HTMLButtonElement>('button[data-menu-row]')
  );
  if(buttons.length===0)return;
  const pointer=renderer.nativeItemMenuSelectionState();
  const current=pointer.selected??-1;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    const delta=event.key==='ArrowDown'?1:-1;
    selectItemMenuRow(
      current<0?(delta>0?0:buttons.length-1):current+delta,true
    );
  }else if(event.key==='Home'||event.key==='End'){
    event.preventDefault();
    selectItemMenuRow(event.key==='Home'?0:buttons.length-1,true);
  }else if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    (current<0?buttons[0]:buttons[current])!.click();
  }else if(event.key==='Escape'){
    event.preventDefault();
    hideItemMenuOverlay();
    session?.cancelActionMode();
    session?.playUiCancelSound();
    refreshActionMenu();
  }
});
itemMenuCancel.addEventListener('click',()=>{
  hideItemMenuOverlay();
  session?.cancelActionMode();
  session?.playUiCancelSound();
  refreshActionMenu();
});
strategyList.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-effect-id]');
  if(!button||!session)return;
  const row=Array.from(
    strategyList.querySelectorAll<HTMLButtonElement>(
      'button[data-effect-id]'
    )
  ).indexOf(button);
  if(row>=0){
    activateStrategyMenuRow(row);
    return;
  }
});
strategyListRows.addEventListener('scroll',()=>{
  const row=Math.round(strategyListRows.scrollTop/17);
  strategyListRows.scrollTop=row*17;
  renderer.setNativeStrategyMenuScroll(row);
});
strategyMenuCancel.addEventListener('click',()=>{
  hideStrategyMenuOverlay();
  session?.cancelActionMode();
  session?.playUiCancelSound();
  refreshActionMenu();
});
document.addEventListener('keydown',event=>{
  if(strategyMenu.hidden||!strategyMenuState)return;
  const count=strategyMenuState.rows.length;
  const selected=renderer.nativeStrategyMenuBounds()?.selectedRow??0;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    selectStrategyMenuRow(
      selected+(event.key==='ArrowDown'?1:-1),true
    );
  }else if(event.key==='Home'||event.key==='End'){
    event.preventDefault();
    selectStrategyMenuRow(event.key==='Home'?0:count-1,true);
  }else if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    activateStrategyMenuRow(selected);
  }else if(event.key==='Escape'){
    event.preventDefault();
    hideStrategyMenuOverlay();
    session?.cancelActionMode();
    session?.playUiCancelSound();
    refreshActionMenu();
  }
});

document.addEventListener('keydown',event=>{
  if(!itemMenu.hidden)return;
  const menu=strategyMenu.hidden
    ?(!actionMenu.hidden?actionMenu:undefined)
    :undefined;
  if(!menu)return;
  const buttons=Array.from(
    menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
  );
  if(buttons.length===0)return;
  const current=buttons.indexOf(document.activeElement as HTMLButtonElement);
  const focusAt=(index:number)=>{
    const target=buttons[(index+buttons.length)%buttons.length]!;
    target.focus();
  };
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    const direction=event.key==='ArrowDown'?1:-1;
    focusAt(current<0?(direction<0?buttons.length-1:0):current+direction);
  }else if(event.key==='Home'||event.key==='End'){
    event.preventDefault();
    focusAt(event.key==='Home'?0:buttons.length-1);
  }else if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    (current<0?buttons[0]:buttons[current])!.click();
  }else if(event.key==='Escape'){
    event.preventDefault();
    if(menu===itemMenu){
      hideItemMenuOverlay();
      session?.cancelActionMode();
      session?.playUiCancelSound();
      refreshActionMenu();
    }else{
      cancelActionMenuAndSelection();
    }
  }
});

endTurn.addEventListener('click',dispatchNativeEndTurn);

Object.assign(window,{nativePort:{
  state,stateSource:requestedScenario===0?'S_00-native-state':'scenario-loader',
  session,renderer,audio,dialogue,nativeFunctions,
  debug:{
    get enabled(){return !debugPanel.hidden;},
    setEnabled:setDebugMode,
    actionMenuFrame:nativeActionFrame,
    saveListDialog
  },
  saveTools:{
    nativeReadBattleSave,nativeWriteBattleSave,
    readNativeBattleStatePartition,writeNativeBattleStatePartition,
    nativeReadScenarioObject,nativeWriteScenarioObject
  }
}});

updateStatus();
details.textContent='点击单位查看当前 actor 记录。\n滚轮滚动战场。';
renderer.nativeStartupPresentationEnabled=showStartupMenu;
renderer.setNativeStartupSurfaceOwned(showStartupMenu);
renderer.nativeMediaPresentationEnabled=!automatedSkipStory&&!skipNativeMedia;
// 0x42B95E runs during application startup and its 0x40BE00 call initializes
// the runtime mode to zero. Direct S_01-S_09 entry installs the captured
// post-opcode-39 checkpoint after that startup transaction, so retain the
// checkpoint bytes from the loaded native state before renderer.load mutates
// the shared runtime record.
const scenarioCheckpointRuntimeMode=state.memory.readU8(
  NATIVE_RUNTIME_MODE_BASE
);
const scenarioCheckpointRuntimeValue=state.memory.readU8(
  NATIVE_RUNTIME_MODE_BASE+1
);
void renderer.load().then(async()=>{
  // Combat dispatch is synchronous. Preload attack, block, critical and unit
  // removal sounds so their first occurrence cannot be consumed by an
  // asynchronous resource load.
  await audio.prepare([
    0,1,2,4,6,7,16,17,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37
  ]);
  if(showStartupMenu){
    // 0x40C28C runs before the application menu. Campaign loads from this
    // menu must already have the complete DATA character-source table for the
    // subsequent 0x41AD06 D-partition overlay.
    session!.initializeNativeCharacterSources();
    session!.startNativeStartupMusic();
    // The resource-193 menu belongs to the completed startup surface. Opening
    // it before renderer.load() leaves mainMenuView active while the native
    // PRESS/LOGO presentation is still running.
    openStartupMainMenu();
    return;
  }
  let newGameCharacterData:Uint8Array|undefined;
  if(requestedScenario===0){
    const nativePartitions=await loadNativeSavePartitions(0);
    if(newGameRequested){
      session!.setNativeCheckpointRuntimeMode(nativePartitions.d);
      newGameCharacterData=nativePartitions.d;
    }else{
      session!.setNativeCommonData(nativePartitions.d);
      session!.readNativeCharacterData(nativePartitions.d);
    }
  }else if(requestedScenario<=9){
    const nativePartitions=await loadNativeSavePartitions(requestedScenario);
    session!.setNativeCommonData(nativePartitions.d);
    // S_01-S_09 direct entry starts from the captured post-opcode-39 state.
    // The legacy Sv0Nd partition is used only to restore character/scenario
    // payloads; it must not overwrite +0x2DA/+0x2DB of that checkpoint.
    state.memory.writeU8(
      NATIVE_RUNTIME_MODE_BASE,scenarioCheckpointRuntimeMode
    );
    state.memory.writeU8(
      NATIVE_RUNTIME_MODE_BASE+1,scenarioCheckpointRuntimeValue
    );
    session!.readNativeCharacterData(nativePartitions.d);
    const setupOffset=0x00492f90+0x2044-state.memory.base;
    const setupLength=0x73*0x40;
    const setupCheckpoint=state.memory.bytes.slice(
      setupOffset,setupOffset+setupLength
    );
    session!.loadNativeScenarioObject(nativePartitions.e);
    // The direct-entry checkpoint is already past opcode 39. The legacy E
    // partition is used for scenario/character payloads, but its setup table
    // belongs to an older battle transition and must not replace 0x492F90.
    state.memory.bytes.set(setupCheckpoint,setupOffset);
  }else if(requestedScenario<=57){
    // S_10-S_57 have no legacy SvNN save partition in the direct-entry
    // fixture. The expanded scenario checkpoint is still authoritative, and
    // must be reinstalled after the startup transaction initialized mode 0.
    state.memory.writeU8(
      NATIVE_RUNTIME_MODE_BASE,scenarioCheckpointRuntimeMode
    );
    state.memory.writeU8(
      NATIVE_RUNTIME_MODE_BASE+1,scenarioCheckpointRuntimeValue
    );
  }
  // 0x44F053 renders and shows the separate small-map window when common
  // configuration bit 0x8000 is set.
  if(session!.nativeEnvironmentSettings().autoMinimap){
    renderer.setNativeSmallMapVisible(true);
  }
  if(arenaRequested){
    const arena=session!.startNativeTestArena();
    session!.automationMode=false;
    details.textContent=
      `测试关卡：${arena.player.name} vs ${arena.enemy.name}；`
      +'双方 HP 在每次伤害结算后恢复，回合结束按钮触发敌方行动。';
    updateStatus();
    status.textContent=`测试关卡 · ${arena.player.name} / ${arena.enemy.name} · 无限HP`;
    await renderer.focusCell(arena.player.x,arena.player.y);
    return;
  }
  let result;
  if(newGameRequested){
    renderer.setNativeWindowMaximizedState(false);
    const [storyResponse,scenarioResponse]=await Promise.all([
      fetch('/assets/native-extracted/runtime-game/R_00.eex'),
      fetch('/assets/native-extracted/runtime-game/S_00.eex')
    ]);
    if(!storyResponse.ok)throw new Error('Failed to load R_00.eex');
    if(!scenarioResponse.ok)throw new Error('Failed to load S_00.eex');
    const [storyScript,scenarioScript]=await Promise.all([
      storyResponse.arrayBuffer().then(bytes=>new Uint8Array(bytes)),
      scenarioResponse.arrayBuffer().then(bytes=>new Uint8Array(bytes))
    ]);
    result=await session!.runNativeNewGameOpening(
      storyScript,scenarioScript,newGameCharacterData
    );
  }else{
    const scriptName=requestedStory===undefined?`S_${scenarioSuffix}`:`R_${String(requestedStory).padStart(2,'0')}`;
    const response=await fetch(`/assets/native-extracted/runtime-game/${scriptName}.eex`);
    if(!response.ok)throw new Error(`Failed to load ${scriptName}.eex`);
    const script=new Uint8Array(await response.arrayBuffer());
    if(requestedStory===undefined&&requestedScenario===0){
      session!.preapplyS00PartySelection(script);
      await session!.preapplyS00PostCheckpoint(script);
    }
    result=requestedStory!==undefined
      ?await session!.runOpeningEvent(script,0,0)
      :requestedScenario===0
      ?await session!.runS00OpeningEvent(script)
      :await session!.runScenarioMapEvent(script);
  }
  session!.automationMode=false;
  if(requestedShop)await openNativeShopPreview(requestedShop);
  if(requestedStrategyDetail!==undefined){
    openNativeStrategyDetail(requestedStrategyDetail);
  }
  updateStatus();
  status.textContent=`原生单位 ${state.units.filter(nativeActorVisible).length} / ${state.units.length}，脚本 ${result.completed?'完成':'中止'}`;
}).catch(error=>{
  revealNativeShell();
  status.textContent='资源加载失败';
  details.textContent=String(error);
});
