import itemCategories from '../../data/rules/item-categories.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import classMovement from '../../data/rules/class-movement.json';
import {nativeMovementCosts,type CostActor} from '../native/functions/costs';
import {nativeMovementPath} from '../native/functions/path';
import {
  nativeMovementSound,nativeScriptSoundCommand,nativeSelectMusicTrack,
  nativeRefreshSoundUi,nativeStopMusic,NativeMusicState,NativeSoundState
} from '../native/functions/sound';
import {NATIVE_DIRECTIONS,nativeMovementType} from '../native/functions/movement';
import {nativeFacingBetween} from '../native/functions/facing';
import {nativeDeadline} from '../native/functions/clock';
import {
  nativeAuxiliaryPresentation,nativeUnitRetirementPlan
} from '../native/functions/animation';
import {nativeAttackRange,nativeInAttackRange} from '../native/functions/attackRange';
import {
  nativeAttackFollowupChance,nativeAttackRepeatChance,nativeAttackTargetShape,
  nativeDecideAttackRepeat,nativeGenerateAttackResults,nativeInitializeAttackContext,
  nativeOrdinaryDamage,nativeOrdinaryStrike,
  nativeRunAttackTail,nativeWritebackAttackResults,type ExchangeActor
} from '../native/functions/combat';
import {
  nativeClearEquipmentSlot,nativeHasEquipmentCategory,
  nativeWriteBattleActorEquipment,nativeWriteCharacterEquipment,
  type NativeEquipmentTables
} from '../native/functions/equipment';
import {
  NATIVE_BATTLEFIELD_RANGE_CELLS,nativePrepareStrategyCursor
} from '../native/functions/battlefieldRange';
import {nativeRuntimeModeIsThree} from '../native/functions/accessors';
import {
  nativeActorRangeTargetSlots,nativeEffectMagnitude,nativeEffectTargetEligible,
  nativeStrategyResourceWriteback
} from '../native/functions/effects';
import {
  nativeArmorExperienceAward,nativeUnitExperienceAward,nativeWeaponExperienceAward
} from '../native/functions/rewards';
import {
  nativeBattleAttributes,nativeEquipmentAttributeSlotScore,nativeEquipmentAttributeTotal
} from '../native/functions/attributes';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp,nativeIncrementUnitLevels,nativeUnitGrowth,
  type NativeGrowthRecord
} from '../native/functions/growth';
import {
  nativeAggregateAiCellScore,nativeAiActionOrder,nativeAiCandidates,
  nativeAiOrdinaryAttackScore,nativeAiPhaseOrder,nativeAiTerrainScore,
  nativeConsumeAiActionResult,selectNativeAiCandidate,nativeRangeCells
} from '../native/functions/ai';
import {NativeGameRng} from '../native/functions/rng';
import classRanges from '../../data/rules/class-attack-ranges.json';
import targetShapes from '../../data/rules/target-shapes.json';
import equipmentAttributes from '../../data/rules/native-equipment-attributes.json';
import effectsRuntime from '../../data/mappings/effects-runtime.json';
import {
  decodeEexText,parseEexBranchProgram,parseEexBranches
} from '../native/script/eex';
import {readNativeScenarioConfig} from '../native/script/scenarioConfig';
import {runEexProgram,type EexEventHost} from '../native/script/runner';
import {
  nativeActorEffectWrite,nativeEexCondition3,type NativeEexActor,
  type NativeUnitRetirementCommand
} from '../native/script/handlers';
import {nativeEexTurnPredicate,nativeEexUnitValuePredicate} from '../native/script/predicates';
import type {NativeTerrainCommand} from '../native/script/terrainCommands';
import type {NativeCameraRectangleCommand} from '../native/script/cameraCommands';
import {nativeEexTurnLimitCommand} from '../native/script/turnLimitCommand';
import {nativeEexRenderModeCommand} from '../native/script/renderModeCommand';
import type {NativeDuelCommand} from '../native/script/duelHandlers';
import {
  nativeEexScenarioConfigCommand,type NativeConfigState
} from '../native/script/scenarioConfigCommand';
import {
  nativeEexPartySelectionCommand,nativePartyAvailable,nativePartyIdentity,
  nativeSelectParty,nativeWritePartyIdentityTable,
  type NativePartyRecord,type NativePartySelection
} from '../native/script/partySelectionCommand';
import {
  nativeClearPartySetupClickedCandidate,nativeCreatePartySetupState,
  nativeHoverPartySetupCandidate,
  nativeInitializePartySetup,nativePartySetupCandidateAt,
  nativePartySetupCandidateIdentity,nativePartySetupClickedCandidate,
  nativePartySetupConfirmationEnabled,nativePartySetupSelectedAt,
  nativePartySetupSelectedCandidate,nativeResetPartySetupSelection,
  nativeTogglePartySetupCandidate,type NativePartySetupHoverHost,
  type NativePartySetupMutationHost,type NativePartySetupState
} from '../native/functions/partySetup';
import type {NativePartySetupCommand} from '../native/script/eexRemainingHandlers';
import {
  nativeSelectBattleCleanupActors,type NativeBattleActorIdentity
} from '../native/script/additionalHandlers';
import {nativeClassGrowth} from '../native/script/levelGrowthCommand';
import {
  nativeEexDefeatRegisterEquals,nativeEexDefeatSignal,nativeEexUnitCountPredicate,
  nativeEexUnitRelation,nativeEexVictoryRegisterEquals,nativeEexVictorySignal,
  nativeUnitInRectangle,
  type NativeScenarioSignalActor
} from '../native/script/scenarioPredicates';
import type {NativeDialogueSegment} from '../native/script/dialogue';
import type {BrowserNativeSoundHost} from '../host/audio';
import type {BattleCanvas} from '../host/battleCanvas';
import type {DialogueHost} from '../host/dialogue';
import {
  NATIVE_ACTOR_SIZE,NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE,S00_ACTOR_BASE,
  s00CostActors,type S00State,type S00UnitView
} from '../native/state/s00';
import {
  nativeActorSetMirror08,nativeClampActorHp,nativeClampActorMp,
  nativeClearActorFlag0d,nativeConfigSetByte10b,nativeUnitSetFirstWord,
  type NativeRecord
} from '../native/functions/recordFields';
import {nativeSetRecordByte0dBits} from '../native/functions/recordLeaves';
import {
  createNativeEffectTable,loadNativeEffectTableFromSave,
  NATIVE_EFFECT_RESOURCE_DEFINITIONS,writeNativeEffectTableToSave
} from '../native/functions/effectDispatch';
import {
  nativeAllStrategies,nativeEffectDefinition,nativeLearnedStrategies,
  type NativeLearnedStrategy
} from '../native/functions/effectTable';
import {
  NATIVE_EFFECT_CONTROLLER_STATE_SIZE,nativeDispatchEffectController,
  nativeExecuteChanceTargetEffect,nativeExecuteMagnitudeTargetEffect,
  nativeExecuteMagnitudeStatusTargetEffect,nativeExecuteMultiTargetEffect,
  nativeExecuteFinalEffect,nativeExecuteRandomSelectionEffect,
  nativeExecuteRandomTargetEffect,nativeExecuteSameSideEffect,
  nativeExecuteScannedTargetEffect,nativeExecuteStatusTargetEffect,
  nativeExecuteChargingEffect,nativeExecuteSingleTargetEffect,
  nativeExecuteWeatherEffect
} from '../native/functions/strategyController';
import {
  NATIVE_WEATHER_CONFIG_BASE,nativeApplyWeatherSelection,
  nativeWeatherSelectorIndex
} from '../native/functions/weather';
import {nativeSelectStrategyTarget} from '../native/functions/strategySelection';
import {
  nativeExecuteEffectTargets,nativePrepareEffectPresentation
} from '../native/functions/strategyPresentation';
import {nativeApplyEffectStatus} from '../native/functions/strategyStatus';
import {
  nativeEffectAmbushScore,nativeEffectPrimaryScore
} from '../native/functions/strategyScoring';
import {nativeEexConfigCompareHandler} from '../native/script/eexAdvancedHandlers';
import {nativeEexCharacterStateCommand} from '../native/script/characterCommands';
import {nativeClampAdd,nativeClampDifference} from '../native/script/scenarioConfigCommand';
import {nativePortraitIndex} from '../native/functions/portraits';
import {
  nativeCreateStoryActor,nativeMoveStoryActor,nativeStoryActorRecords
} from '../native/script/storyPresentation';
import {
  NATIVE_COMMON_RECORD_BASE,
  nativeConsumableByteIndex,nativeConsumableStockCount,
  nativeItemRestoreAmount,
  nativeManualItemDispatch,
  nativeManualItemEligible,
  nativeReadCommonRecord,nativeSaturatingByteAdd,nativeSetConsumableStock,
  nativeWriteCommonRecord,nativeWriteEquipmentTriplet,
  type NativeCommonRecord
} from '../native/functions/items';
import {
  nativeBuildBattleOccupancy,nativeReadBattleSave,nativeWriteBattleSave,
  type NativeBattleSaveActor,type NativeBattleSavePatch
} from '../native/save/battleSave';
import {
  readNativeScenarioLookup,type NativeScenarioLookup
} from '../native/save/scenarioObject';
import {
  NATIVE_CHARACTER_SAVE_COUNT,NATIVE_CHARACTER_SAVE_OFFSET,
  NATIVE_CHARACTER_SAVE_SIZE,nativeReadCharacterRecord,
  nativeWriteCharacterRecord
} from '../native/save/characterTable';
import type {NativeItemSlotCommand} from '../native/script/eexRemainingHandlers';
import {
  NATIVE_CLASS_GROWTH_BASE,NATIVE_CLASS_GROWTH_RECORD_SIZE,
  NATIVE_ITEM_RECORD_SIZE,NATIVE_ITEM_TABLE_BASE,
  NATIVE_RUNTIME_MODE_BASE
} from '../native/state/tables';

const NATIVE_DIALOGUE_PATTERN_BASE=0x00492e20;

export class S00Session {
  selected?:S00UnitView;
  private reach?:number[];
  private busy=false;
  private readonly sound:NativeSoundState;
  private readonly music:NativeMusicState;
  readonly scriptFlags:number[]=[];
  readonly rng=new NativeGameRng(0);
  actionMode?:'attack'|'item'|'strategy';
  private pendingItemId?:number;
  private pendingStrategyEffectId?:number;
  currentTurn=0;
  turnLimit=0;
  currentSide:'ally'|'enemy'|'player'='ally';
  openingComplete=false;
  battleStarted=false;
  battleEnded=false;
  battleState=0;
  battleResult?:'victory'|'defeat';
  money=0;
  private nativeConfigByte6=0;
  private nativeConfigByte12=0;
  private nativePartyLimit=1;
  partySetup?:NativePartySetupCommand;
  partySetupState?:NativePartySetupState;
  nativePartySetupVisible=false;
  partySelection?:NativePartySelection;
  menuCursor?:{x:number;y:number};
  nativeBattleFlag10=false;
  scriptMode=0;
  nativeUiParameter=0;
  readonly configBytes=new Map<number,number>();
  readonly configTexts=new Map<number,string>();
  scenarioText='';
  renderMode=0;
  readonly preexecutedSetupCommands:number[]=[];
  readonly scenarioEventUnsupported:number[]=[];
  readonly interpreterTable=new Uint32Array(256);
  readonly mapSceneCommands:Array<{
    mode:number;x:number;y:number;first:number;second:number;
  }>=[];
  private scenarioLookup:NativeScenarioLookup={};
  private readonly executedScenarioBranches=new Set<number>();
  private lastEexChoice=0;
  private duelPair:[number,number]=[0xffff,0xffff];
  readonly inventory=new Map<number,number>();
  lastUnsupported:number[]=[];
  private battleScript?:Uint8Array;
  private preparedMcallIndex?:number;
  private nativeAttackTailCounter=0;
  private nativeCommonRecord?:NativeCommonRecord;
  private readonly nativeEffectTable=createNativeEffectTable();
  private readonly nativeItemDiscovery=new Uint8Array(0x6c);
  private testArena=false;

  constructor(
    private readonly state:S00State,
    private readonly audio:BrowserNativeSoundHost,
    private readonly renderer:BattleCanvas,
    private readonly dialogue:DialogueHost,
    private readonly onChange:()=>void,
    private readonly scenarioId=0,
    private readonly storyMode=false
  ){
    const audioSettings={
      bytes:state.memory.bytes.subarray(
        NATIVE_COMMON_RECORD_BASE-state.memory.base,
        NATIVE_COMMON_RECORD_BASE-state.memory.base+0x2a8
      )
    };
    this.sound=new NativeSoundState(audio,audioSettings);
    this.music=new NativeMusicState(audio,audioSettings);
  }

  get inTransition(){return this.busy;}

  private nativePartySetupHost():NativePartySetupMutationHost&NativePartySetupHoverHost{
    return {
      playSelectionSound:()=>{},
      redrawSelectedSlot:()=>{},
      redrawCandidate:()=>{},
      updateDerivedView:()=>this.onChange(),
      updateDetails:()=>this.onChange(),
      showTooltip:()=>{},
      restoreTooltip:()=>{}
    };
  }

  private nativePartySetupRecords():Array<NativePartyRecord|undefined>{
    const records=new Array<NativePartyRecord|undefined>(512);
    for(let index=0;index<512;index++){
      const address=NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE;
      const identity=nativePartyIdentity(this.state.memory.readU16(address));
      records[identity]={
        identity,
        available:nativePartyAvailable({
          byte2a:this.state.memory.readU8(address+0x2a)
        })
      };
    }
    return records;
  }

  private writeNativePartyIdentityTable(identities:readonly number[]):void{
    nativeWritePartyIdentityTable(identities,(offset,value)=>{
      this.state.memory.writeU32(0x0048b350+offset,value);
    });
  }

  clickPartySetupCandidateAt(x:number,y:number):boolean{
    const state=this.partySetupState;
    if(!state)return false;
    const candidate=nativePartySetupCandidateAt(state,x,y);
    const host=this.nativePartySetupHost();
    nativeHoverPartySetupCandidate(state,candidate,host);
    nativeClearPartySetupClickedCandidate(state);
    const clicked=nativePartySetupClickedCandidate(state);
    if(clicked===0xff)return false;
    const changed=nativeTogglePartySetupCandidate(state,clicked,host);
    this.onChange();
    return changed;
  }

  clickPartySetupSelectedAt(x:number,y:number):boolean{
    const state=this.partySetupState;
    if(!state)return false;
    const candidate=nativePartySetupSelectedAt(state,x,y);
    if(candidate===0xff)return false;
    const changed=nativeTogglePartySetupCandidate(
      state,candidate,this.nativePartySetupHost()
    );
    this.onChange();
    return changed;
  }

  partySetupCanConfirm():boolean{
    return Boolean(
      this.partySetupState
      &&this.partySetupState.bytes[0x108]!==0
      &&nativePartySetupConfirmationEnabled(this.partySetupState)
    );
  }

  confirmPartySetup():readonly number[]{
    const state=this.partySetupState;
    if(!state||!this.partySetupCanConfirm())return [];
    const selected:number[]=[];
    for(let slot=0;slot<15;slot++){
      const candidate=nativePartySetupSelectedCandidate(state,slot);
      if(candidate===0xff)continue;
      selected.push(nativePartySetupCandidateIdentity(state,candidate));
    }
    this.partySelection={
      status:selected.length!==0,
      limit:new DataView(state.bytes.buffer).getInt32(0x10c,true),
      required:new DataView(state.bytes.buffer).getUint32(0x110,true),
      candidates:[...state.candidates],
      selected,
      requiredChoice:true
    };
    this.writeNativePartyIdentityTable(selected);
    this.nativePartySetupVisible=false;
    this.partySetupState=undefined;
    this.onChange();
    return selected;
  }

  cancelPartySetup():void{
    if(!this.partySetupState)return;
    nativeResetPartySetupSelection(this.partySetupState);
    this.writeNativePartyIdentityTable([]);
    this.nativePartySetupVisible=false;
    this.partySetupState=undefined;
    this.onChange();
  }

  async clickTile(x:number,y:number){
    if(this.busy)return;
    const unit=this.state.units.find(candidate=>!candidate.hidden&&candidate.hp>0&&candidate.x===x&&candidate.y===y);
    if(this.actionMode==='item'){
      if(this.selected&&unit&&unit.side===this.selected.side
        &&this.pendingItemId!==undefined){
        this.useManualItem(this.pendingItemId,unit.slot);
      }
      return;
    }
    if(this.actionMode==='strategy'){
      if(this.selected&&unit&&this.pendingStrategyEffectId!==undefined){
        const strategy=this.availableStrategies()
          .find(row=>row.effectId===this.pendingStrategyEffectId);
        const validTarget=Boolean(strategy)&&this.strategyTargetInRange(
          this.selected,strategy!.effectShape,strategy!.relation===1,x,y
        )&&(strategy!.relation===1
          ?this.nativeSameSide(this.selected,unit)
          :!this.nativeSameSide(this.selected,unit));
        if(validTarget){
          await this.executeNativeStrategy(this.pendingStrategyEffectId,unit.slot);
        }
      }
      return;
    }
    if(this.actionMode==='attack'){
      if(this.selected&&unit&&this.areHostile(unit)
        &&this.attackTargetsFor(this.selected)
          .some(target=>target.slot===unit.slot)){
        await this.executeAttack(unit);
      }
      return;
    }
    if(unit){
      this.selected=unit;
      this.showUnitSelection(unit);
      this.onChange();
      return;
    }
    if(!this.selected||this.selected.side!=='player'||!this.reach||this.reach[y*this.state.width+x]===255)return;
    const directions=nativeMovementPath(
      this.state.width,this.state.height,this.reach,s00CostActors(this.state),
      this.costActor(this.selected),x,y,itemCategories
    );
    if(!directions.length)return;
    this.busy=true;
    try{
      await this.renderer.animatePath(this.selected,directions,(nextX,nextY,direction)=>{
        this.writeActorPosition(this.selected!,nextX,nextY,direction);
        const terrain=this.state.terrain[nextY*this.state.width+nextX];
        const soundId=nativeMovementSound(nativeMovementType(this.selected!.classId),terrain);
        if(soundId!==undefined)this.sound.playWrapper(soundId);
      });
      this.showUnitSelection(this.selected);
      this.onChange();
    }finally{
      this.busy=false;
    }
  }

  beginAttackSelection(){
    if(!this.selected||this.selected.side!=='player'||this.selected.hp<=0)return false;
    const reachable=this.attackTargetsFor(this.selected);
    if(!reachable.length){
      this.actionMode=undefined;
      this.onChange();
      return false;
    }
    this.actionMode='attack';
    this.showUnitSelection(this.selected);
    this.onChange();
    return true;
  }

  canShowActionMenu(){
    return Boolean(this.openingComplete&&!this.busy&&this.currentSide==='player'
      &&!this.battleEnded
      &&this.selected&&!this.selected.hidden&&this.selected.hp>0&&this.selected.side==='player'
      &&!this.selected.acted&&!this.actionMode);
  }

  canAttackSelected(){
    return Boolean(this.selected&&this.attackTargetsFor(this.selected).length);
  }

  availableManualItems():Array<{
    itemId:number;name:string;category:number;value:number;stock:number;
  }>{
    if(!this.nativeCommonRecord)return [];
    return itemCategories.flatMap(item=>{
      if(item.id<87||item.id>103
        ||item.categoryByte<63||item.categoryByte>76)return [];
      const stock=this.consumableStockCount(item.id);
      return stock===0?[]:[{
        itemId:item.id,name:item.name,category:item.categoryByte,
        value:item.baseValue,stock
      }];
    });
  }

  availableStrategies():NativeLearnedStrategy[]{
    const selected=this.selected;
    if(!selected)return [];
    if(this.testArena){
      return nativeAllStrategies().filter(strategy=>strategy.effectId<=67);
    }
    return nativeLearnedStrategies(selected.classId,selected.nativeLevel);
  }

  strategyEffectSupported(effectId:number):boolean{
    const id=effectId&255;
    return id<=13||(id>=15&&id<=22)||id===14||id===38
      ||(id>=57&&id<=60)||id===62
      ||(id>=23&&id<=37)||(id>=39&&id<=45)||(id>=46&&id<=56)
      ||id===61||id===63||id===64||id===65||id===66||id===67;
  }

  beginItemSelection(itemId:number):boolean{
    if(!this.canShowActionMenu()||!this.selected)return false;
    const item=this.availableManualItems().find(row=>row.itemId===(itemId&255));
    if(!item)return false;
    this.pendingItemId=item.itemId;
    this.actionMode='item';
    this.renderer.setSelection(this.selected,undefined);
    this.onChange();
    return true;
  }

  beginStrategySelection(effectId:number):boolean{
    if(!this.canShowActionMenu()||!this.selected)return false;
    const strategy=this.availableStrategies()
      .find(row=>row.effectId===(effectId&255));
    if(!strategy||!this.strategyEffectSupported(strategy.effectId))return false;
    this.pendingStrategyEffectId=strategy.effectId;
    this.actionMode='strategy';
    this.renderer.setSelection(
      this.selected,this.strategyRangeOverlay(
        this.selected,strategy.effectShape,strategy.relation===1
      ),'strategy'
    );
    this.onChange();
    return true;
  }

  setNativeCommonData(input:Uint8Array):void{
    const commonInput=input.subarray(0x32,0x32+654);
    if(commonInput.length!==654)throw new RangeError('Native common partition is truncated');
    const offset=NATIVE_COMMON_RECORD_BASE-this.state.memory.base;
    const record:NativeCommonRecord={
      bytes:this.state.memory.bytes.subarray(offset,offset+0x2a8)
    };
    nativeReadCommonRecord(record,commonInput);
    this.nativeCommonRecord=record;
    this.state.memory.writeU8(NATIVE_RUNTIME_MODE_BASE,input[0x2da]);
    this.state.memory.writeU8(NATIVE_RUNTIME_MODE_BASE+1,input[0x2db]);
    loadNativeEffectTableFromSave(input.subarray(0x2da),this.nativeEffectTable);
  }

  writeNativeCommonData(output:Uint8Array):void{
    if(!this.nativeCommonRecord)throw new Error('Native common record is not loaded');
    nativeWriteCommonRecord(this.nativeCommonRecord,output.subarray(0x32,0x32+654));
  }

  writeNativeEffectData(output:Uint8Array):void{
    output[0x2da]=this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE);
    output[0x2db]=this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE+1);
    writeNativeEffectTableToSave(output.subarray(0x2da),this.nativeEffectTable);
  }

  private equipmentTables():NativeEquipmentTables{
    const memory=this.state.memory;
    const recordAt=(address:number,size:number)=>{
      const offset=address-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+size)};
    };
    return {
      itemRecord:(index)=>recordAt(
        NATIVE_ITEM_TABLE_BASE+index*NATIVE_ITEM_RECORD_SIZE,NATIVE_ITEM_RECORD_SIZE
      ),
      characterRecord:(index)=>recordAt(
        NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE,NATIVE_CHARACTER_SIZE
      ),
      classGrowth:(classId,category)=>memory.readU8(
        NATIVE_CLASS_GROWTH_BASE+classId*NATIVE_CLASS_GROWTH_RECORD_SIZE+9+category
      )
    };
  }

  private syncEquippedSlots(unit:S00UnitView):void{
    const characterAddress=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
    unit.equipmentSlots=Array.from({length:3},(_,slot)=>{
      const offset=characterAddress+0x2e+slot*3;
      return {
        slot,itemId:this.state.memory.readU8(offset),
        byte1:this.state.memory.readU8(offset+1),
        byte2:this.state.memory.readU8(offset+2)
      };
    });
    this.refreshNativeUnitAttributes(unit);
  }

  private applyNativeItemSlotCommand(command:NativeItemSlotCommand):boolean{
    const mode={bytes:this.state.memory.bytes.subarray(
      NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
      NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+2
    )};
    const tables=this.equipmentTables();
    const markItemDiscovered=(index:number)=>{
      this.nativeItemDiscovery[index&255]=1;
    };
    if(nativeRuntimeModeIsThree(mode)){
      let actorIndex=0;
      while(actorIndex<0x73){
        const address=S00_ACTOR_BASE+actorIndex*NATIVE_ACTOR_SIZE;
        if(this.state.memory.readU8(address+0x0c)!==0
          &&this.state.memory.readU16(address)===command.unitId)break;
        if(actorIndex===0x72)return true;
        actorIndex++;
      }
      const actorAddress=S00_ACTOR_BASE+actorIndex*NATIVE_ACTOR_SIZE;
      const actor={bytes:this.state.memory.bytes.subarray(
        actorAddress-this.state.memory.base,
        actorAddress-this.state.memory.base+NATIVE_ACTOR_SIZE
      )};
      for(const slot of command.slots){
        if(slot.itemId===0)continue;
        nativeWriteBattleActorEquipment(
          actor,slot.slot,slot.itemId,slot.parameter,tables,markItemDiscovered,
          unitId=>{
            const unit=this.unitByUnitId(unitId);
            if(unit)this.syncEquippedSlots(unit);
          }
        );
      }
    }else{
      const characterAddress=NATIVE_CHARACTER_BASE
        +command.unitId*NATIVE_CHARACTER_SIZE;
      const character={bytes:this.state.memory.bytes.subarray(
        characterAddress-this.state.memory.base,
        characterAddress-this.state.memory.base+NATIVE_CHARACTER_SIZE
      )};
      const primaryItem=command.slots[0]?.itemId??0;
      for(const slot of command.slots){
        if(slot.itemId===0)continue;
        if(primaryItem===1)nativeClearEquipmentSlot(character,slot.slot);
        else nativeWriteCharacterEquipment(
          character,slot.slot,slot.itemId,slot.parameter,
          tables,markItemDiscovered
        );
      }
      const unit=this.unitByUnitId(command.unitId);
      if(unit)this.syncEquippedSlots(unit);
    }
    this.renderer.refresh();
    this.onChange();
    return true;
  }

  writeNativeCharacterData(output:Uint8Array):void{
    const base=NATIVE_CHARACTER_BASE-this.state.memory.base;
    for(let index=0;index<NATIVE_CHARACTER_SAVE_COUNT;index++){
      const address=base+index*NATIVE_CHARACTER_SIZE;
      const record={bytes:this.state.memory.bytes.subarray(address,address+NATIVE_CHARACTER_SIZE)};
      const offset=NATIVE_CHARACTER_SAVE_OFFSET+index*NATIVE_CHARACTER_SAVE_SIZE;
      nativeWriteCharacterRecord(record,output.subarray(offset,offset+NATIVE_CHARACTER_SAVE_SIZE));
    }
  }

  readNativeCharacterData(input:Uint8Array):void{
    const base=NATIVE_CHARACTER_BASE-this.state.memory.base;
    for(let index=0;index<NATIVE_CHARACTER_SAVE_COUNT;index++){
      const address=base+index*NATIVE_CHARACTER_SIZE;
      const record={bytes:this.state.memory.bytes.subarray(address,address+NATIVE_CHARACTER_SIZE)};
      const offset=NATIVE_CHARACTER_SAVE_OFFSET+index*NATIVE_CHARACTER_SAVE_SIZE;
      nativeReadCharacterRecord(record,input.subarray(offset,offset+NATIVE_CHARACTER_SAVE_SIZE));
    }
    for(const unit of this.state.units){
      const address=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
      unit.nativeLevel=this.state.memory.readU8(address+0x2c);
      unit.maxHp=nativeCharacterMaxHp(
        this.state.memory.readU32(address+0x1c),
        nativeEquipmentAttributeTotal(unit.equipmentSlots,equipmentAttributes,5)
      );
      unit.maxMp=nativeCharacterMaxMp(
        this.state.memory.readU8(address+0x20),
        nativeEquipmentAttributeTotal(unit.equipmentSlots,equipmentAttributes,6)
      );
      this.refreshNativeUnitAttributes(unit);
    }
    this.renderer.refresh();
    this.onChange();
  }

  consumableStockCount(itemId:number):number{
    if(!this.nativeCommonRecord)return 0;
    const index=nativeConsumableByteIndex(itemId);
    if(index===255)return 0;
    return nativeConsumableStockCount(this.nativeCommonRecord.bytes.subarray(0x26b),itemId);
  }

  nativeSettings():{
    sound:boolean;music:boolean;movementSpeed:number;messageSpeed:number;
  }{
    const word=this.state.memory.readU16(NATIVE_COMMON_RECORD_BASE);
    return {
      sound:(word&0x1000)!==0,
      music:(word&0x2000)!==0,
      movementSpeed:this.state.memory.readU8(NATIVE_COMMON_RECORD_BASE+8),
      messageSpeed:this.state.memory.readU8(NATIVE_COMMON_RECORD_BASE+0x10)
    };
  }

  nativeEnvironmentSettings():{
    sound:boolean;music:boolean;movementSpeed:number;messageSpeed:number;
    autoMaximize:boolean;autoMinimap:boolean;keepDialogueOpen:boolean;
    dialoguePattern:number;
  }{
    const settings=this.nativeSettings();
    const word=this.state.memory.readU16(NATIVE_COMMON_RECORD_BASE);
    return {
      ...settings,
      autoMaximize:(word&0x4000)!==0,
      autoMinimap:(word&0x8000)!==0,
      keepDialogueOpen:(word&0x0800)!==0,
      dialoguePattern:this.state.memory.readU8(NATIVE_DIALOGUE_PATTERN_BASE)
    };
  }

  applyNativeSettings(settings:{
    sound:boolean;music:boolean;movementSpeed:number;messageSpeed:number;
    autoMaximize?:boolean;autoMinimap?:boolean;keepDialogueOpen?:boolean;
    dialoguePattern?:number;
  }):void{
    const offset=NATIVE_COMMON_RECORD_BASE-this.state.memory.base;
    const common:NativeCommonRecord={
      bytes:this.state.memory.bytes.subarray(offset,offset+0x2a8)
    };
    let nextWord=this.state.memory.readU16(NATIVE_COMMON_RECORD_BASE);
    const setBit=(mask:number,enabled:boolean|undefined)=>{
      if(enabled===undefined)return;
      nextWord=enabled?nextWord|mask:nextWord&~mask;
    };
    setBit(0x1000,settings.sound);
    setBit(0x2000,settings.music);
    setBit(0x4000,settings.autoMaximize);
    setBit(0x8000,settings.autoMinimap);
    setBit(0x0800,settings.keepDialogueOpen);
    nativeUnitSetFirstWord(common,nextWord);
    nativeActorSetMirror08(common,settings.movementSpeed);
    nativeConfigSetByte10b(common,settings.messageSpeed);
    if(settings.dialoguePattern!==undefined){
      this.state.memory.writeU8(
        NATIVE_DIALOGUE_PATTERN_BASE,settings.dialoguePattern&0xff
      );
    }
    this.audio.setEffectsEnabled(settings.sound);
    this.audio.setMusicEnabled(settings.music);
    this.renderer.refresh();
    this.onChange();
  }

  debugSetConsumableStock(itemId:number,count:number):void{
    if(!this.nativeCommonRecord)throw new Error('Native common record is not loaded');
    const index=nativeConsumableByteIndex(itemId);
    if(index===255)throw new RangeError(`Not a native consumable ID: ${itemId}`);
    nativeSetConsumableStock(this.nativeCommonRecord,itemId,count);
    this.onChange();
  }

  startNativeTestArena():{player:S00UnitView;enemy:S00UnitView}{
    const player=this.state.units.find(unit=>unit.unitId===0&&unit.side==='player');
    const enemy=this.state.units.find(unit=>unit.side==='enemy');
    if(!player||!enemy)throw new Error('Native test arena requires player and enemy units');
    this.testArena=true;
    this.battleEnded=false;
    this.battleResult=undefined;
    this.currentTurn=1;
    this.currentSide='player';
    this.selected=undefined;
    this.actionMode=undefined;
    this.reach=undefined;
    this.state.occupancy.fill(255);
    for(const unit of this.state.units){
      const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      const active=unit===player||unit===enemy;
      unit.hidden=!active;
      unit.acted=!active;
      if(active){
        unit.hp=unit.maxHp;
        unit.actorFlags&=0xf9;
      }else{
        unit.hp=0;
        unit.actorFlags|=6;
        this.state.memory.writeU8(address+0x0c,0);
      }
      this.state.memory.writeU32(address+0x10,unit.hp);
      this.state.memory.writeU8(address+0x0d,unit.actorFlags);
    }
    player.x=7;player.y=7;
    enemy.x=8;enemy.y=7;
    for(const unit of [player,enemy]){
      const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      this.state.memory.writeU8(address+6,unit.x);
      this.state.memory.writeU8(address+7,unit.y);
      this.state.memory.writeU32(address+0x10,unit.hp);
      this.state.occupancy[unit.y*this.state.width+unit.x]=unit.slot;
    }
    if(this.nativeCommonRecord){
      for(const item of itemCategories){
        if(item.id>=87&&item.id<=103){
          nativeSetConsumableStock(this.nativeCommonRecord,item.id,255);
        }
      }
    }
    this.openingComplete=true;
    this.battleStarted=true;
    this.renderer.refresh();
    this.onChange();
    return {player,enemy};
  }

  private restoreTestArenaHp(unit:S00UnitView):void{
    if(!this.testArena)return;
    unit.hp=unit.maxHp;
    this.state.memory.writeU32(
      S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x10,unit.hp
    );
  }

  useManualItem(
    itemId:number,
    targetSlot:number
  ):{completed:boolean;hp:number;mp:number;stock:number}{
    if(!this.nativeCommonRecord)throw new Error('Native common record is not loaded');
    if(!this.openingComplete||this.battleEnded||this.currentSide!=='player'){
      return {completed:false,hp:0,mp:0,stock:0};
    }
    const owner=this.selected;
    const target=this.state.units.find(unit=>unit.slot===(targetSlot&255));
    const item=itemCategories.find(row=>row.id===(itemId&255));
    if(!owner||!target||!item||target.hidden||target.hp<=0
      ||target.side!==owner.side||owner.hp<=0||owner.acted){
      return {completed:false,hp:target?.hp??0,mp:target?.mp??0,stock:0};
    }
    if(item.categoryByte<63||item.categoryByte>76){
      throw new RangeError(`Native manual item controller does not handle category ${item.categoryByte}`);
    }
    if(this.consumableStockCount(item.id)===0){
      return {completed:false,hp:target.hp,mp:target.mp,stock:0};
    }
    const action={bytes:new Uint8Array(0x40)};
    const restoreHost={call:(address:string,...args:number[]):number=>{
      const slot=args[0]??target.slot;
      const unit=this.state.units.find(row=>row.slot===slot)??target;
      const characterAddress=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
      if(address==='45533d')return target.slot;
      if(address==='45f670')return unit.unitId;
      if(address==='41c4e9'){
        const eligibleTarget=this.state.units.find(row=>
          row.slot===(args[1]??target.slot)
        )??target;
        const character=NATIVE_CHARACTER_BASE
          +eligibleTarget.unitId*NATIVE_CHARACTER_SIZE;
        return nativeManualItemEligible(item.categoryByte,{
          statusFlags:eligibleTarget.statusFlags,
          classId:this.state.memory.readU8(character+0x2b),
          nativeLevel:this.state.memory.readU8(character+0x2c)
        },(args[2]??0)!==0)?1:0;
      }
      if(address==='43c42e'){
        const category=item.categoryByte;
        return nativeItemRestoreAmount(
          category,item.baseValue,category===63?unit.hp:unit.mp,category===63?unit.maxHp:unit.maxMp
        );
      }
      if(address==='403360')return unit.x|(unit.y<<8);
      if(address==='472c90')return unit.hp;
      if(address==='472840')return unit.mp;
      if(address==='43f6cd'){
        unit.hp=nativeClampActorHp(this.actorRecord(unit),unit.maxHp,args[2]??0);
        return unit.hp;
      }
      if(address==='43f70e'){
        unit.mp=nativeClampActorMp(this.actorRecord(unit),unit.maxMp,args[2]??0);
        return unit.mp;
      }
      if(address==='406650')return this.state.memory.readU8(characterAddress+0x2d);
      if(address==='408950'){
        this.applyNativeUnitGrowth(unit,args[1]??0);
        return 0;
      }
      if(address==='40721b'){
        const bonus=nativeEquipmentAttributeTotal(unit.equipmentSlots,equipmentAttributes,5);
        unit.maxHp=nativeCharacterMaxHp(this.state.memory.readU32(characterAddress+0x1c),bonus);
        return unit.maxHp;
      }
      if(address==='40724a'){
        const bonus=nativeEquipmentAttributeTotal(unit.equipmentSlots,equipmentAttributes,6);
        unit.maxMp=nativeCharacterMaxMp(this.state.memory.readU8(characterAddress+0x20),bonus);
        return unit.maxMp;
      }
      if(address==='406610')return this.state.memory.readU8(characterAddress+0x2b);
      if(address==='4095a0'){
        return nativeClassGrowth(this.state.memory.readU8(characterAddress+0x2b))[
          args[1]??0
        ]??0;
      }
      if(address==='406e17'){
        const attribute=args[1]??0,amount=args[2]??0;
        if(attribute===5){
          const next=Math.min(500,this.state.memory.readU32(characterAddress+0x1c)+amount);
          this.state.memory.writeU32(characterAddress+0x1c,next);
          return next;
        }
        if(attribute===6){
          const next=Math.min(250,this.state.memory.readU8(characterAddress+0x20)+amount);
          this.state.memory.writeU8(characterAddress+0x20,next);
          return next;
        }
        return 0;
      }
      if(address==='409500'){
        return this.state.memory.readU16(characterAddress)&0x0fff;
      }
      if(address==='41df70')return this.state.memory.readU8(characterAddress+0x2b);
      if(address==='4065d0')return this.state.memory.readU8(characterAddress+0x2c);
      if(address==='409580'){
        return nativeEffectDefinition(args[0]??0)?.bytes[0x11+(args[1]??0)]??0;
      }
      if(address==='40dff0'){
        this.state.memory.writeU8(characterAddress+0x2b,args[1]??0);
        unit.classId=args[1]??0;
        return 0;
      }
      if(address==='418da0'){
        unit.statusFlags=(unit.statusFlags&~(args[1]??0))&255;
        this.state.memory.writeU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x1e,unit.statusFlags);
        return unit.statusFlags;
      }
      if(address==='41dd70'){
        return args[0]===item.id?item.baseValue:this.state.memory.readU8(characterAddress+0x15);
      }
      if(address==='41ddf0')return this.state.memory.readU8(characterAddress+0x17);
      if(address==='41ddb0')return this.state.memory.readU8(characterAddress+0x16);
      if(address==='41df90')return this.state.memory.readU8(characterAddress+0x18);
      if(address==='41dfb0')return this.state.memory.readU8(characterAddress+0x19);
      const rankOffsets:Record<string,number>={
        '41de30':0x21,'41deb0':0x23,'41de70':0x22,'41df30':0x24,'41def0':0x25
      };
      if(address in rankOffsets)return this.state.memory.readU8(characterAddress+rankOffsets[address]);
      const statOffsets:Record<string,number>={
        '41dd90':0x15,'41de10':0x17,'41ddd0':0x16,'45b850':0x18,'45b870':0x19
      };
      if(address in statOffsets){
        this.state.memory.writeU8(characterAddress+statOffsets[address],args[1]??0);
        return args[1]??0;
      }
      const rankSetters:Record<string,number>={
        '41de50':0x21,'41ded0':0x23,'41de90':0x22,'41df50':0x24,'41df10':0x25
      };
      if(address in rankSetters){
        this.state.memory.writeU8(characterAddress+rankSetters[address],args[1]??0);
        return args[1]??0;
      }
      if(address==='43f98e'){
        const stateOffset=0x18+(args[1]??0);
        const current=this.state.memory.readU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+stateOffset);
        const positiveMode=(args[2]??0)!==0;
        const next=current<4?(current===3?(positiveMode?6:0):(positiveMode?3:0))
          :(positiveMode?6:3);
        this.state.memory.writeU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+stateOffset,next);
        return next;
      }
      if(address==='47fab5'){
        return nativeSaturatingByteAdd(args[0]??0,args[1]??0,args[2]??0xff);
      }
      return 0;
    },categoryForItem:(id:number)=>
      itemCategories.find(row=>row.id===(id&255))?.categoryByte??255,
    unitIdAtSlot:(slot:number)=>
      this.state.units.find(unit=>unit.slot===slot)?.unitId??0xffff};
    const success=nativeManualItemDispatch(
      action,item.id,target.slot,target.slot===owner.slot?0:1,0,
      restoreHost,this.nativeCommonRecord
    );
    const completed=success!==0;
    if(completed){
      if((item.categoryByte>=70&&item.categoryByte<=74)||item.categoryByte===76){
        this.refreshNativeUnitAttributes(target);
        target.classId=this.state.memory.readU8(
          NATIVE_CHARACTER_BASE+target.unitId*NATIVE_CHARACTER_SIZE+0x2b
        );
      }
      owner.acted=true;
      owner.actorFlags=(owner.actorFlags|6)&255;
      this.state.memory.writeU8(S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+13,owner.actorFlags);
      this.clearNativeSelection();
      this.renderer.refresh();
      this.onChange();
    }
    return {
      completed,hp:target.hp,mp:target.mp,
      stock:this.consumableStockCount(item.id)
    };
  }

  private refreshNativeUnitAttributes(unit:S00UnitView){
    const characterAddress=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
    const stats=Array.from({length:5},(_,index)=>
      this.state.memory.readU8(characterAddress+0x15+index)
    );
    const states=Array.from({length:5},(_,index)=>
      this.state.memory.readU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x18+index)
    );
    unit.nativeStateBytes={
      byte18:states[0],byte19:states[1],byte1a:states[2],
      byte1b:states[3],byte1c:states[4],
      byte1d:this.state.memory.readU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x1d)
    };
    const attributes=nativeBattleAttributes(
      stats,states,unit.equipmentSlots,equipmentAttributes
    );
    unit.attack=attributes.attack;
    unit.defense=attributes.defense;
    unit.agility=attributes.agility;
    unit.luck=attributes.luck;
    unit.spirit=attributes.spirit;
  }

  private applyNativeUnitGrowth(unit:S00UnitView,totalExperience:number){
    const characterAddress=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
    const record:NativeGrowthRecord={
      level:this.state.memory.readU8(characterAddress+0x2c),
      experience:this.state.memory.readU8(characterAddress+0x2d),
      stats:[
        ...Array.from({length:5},(_,index)=>
          this.state.memory.readU8(characterAddress+0x15+index)
        ),
        this.state.memory.readU32(characterAddress+0x1c),
        this.state.memory.readU8(characterAddress+0x20)
      ],
      rankBases:Array.from({length:5},(_,index)=>
        this.state.memory.readU8(characterAddress+0x21+index)
      ),
      classGrowth:nativeClassGrowth(this.state.memory.readU8(characterAddress+0x2b))
    };
    const result=nativeUnitGrowth({
      unitId:unit.unitId,level:record.level,experience:record.experience,
      stats:record.stats,rankBases:record.rankBases,classGrowth:record.classGrowth
    },totalExperience);
    for(let index=0;index<5;index++){
      this.state.memory.writeU8(characterAddress+0x15+index,result.stats[index]);
    }
    this.state.memory.writeU32(characterAddress+0x1c,result.stats[5]);
    this.state.memory.writeU8(characterAddress+0x20,result.stats[6]);
    this.state.memory.writeU8(characterAddress+0x2c,result.level);
    this.state.memory.writeU8(characterAddress+0x2d,result.experience);
    unit.nativeLevel=result.level;
    this.refreshNativeUnitAttributes(unit);
  }

  private incrementNativeUnitLevels(unitId:number,levels:number){
    const characterAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
    const record:NativeGrowthRecord={
      level:this.state.memory.readU8(characterAddress+0x2c),
      experience:this.state.memory.readU8(characterAddress+0x2d),
      stats:[
        ...Array.from({length:5},(_,index)=>
          this.state.memory.readU8(characterAddress+0x15+index)
        ),
        this.state.memory.readU32(characterAddress+0x1c),
        this.state.memory.readU8(characterAddress+0x20)
      ],
      rankBases:Array.from({length:5},(_,index)=>
        this.state.memory.readU8(characterAddress+0x21+index)
      ),
      classGrowth:nativeClassGrowth(this.state.memory.readU8(characterAddress+0x2b))
    };
    const result=nativeIncrementUnitLevels(record,levels);
    for(let index=0;index<5;index++){
      this.state.memory.writeU8(characterAddress+0x15+index,result.stats[index]);
    }
    this.state.memory.writeU32(characterAddress+0x1c,result.stats[5]);
    this.state.memory.writeU8(characterAddress+0x20,result.stats[6]);
    this.state.memory.writeU8(characterAddress+0x2c,result.level);
    this.state.memory.writeU8(characterAddress+0x2d,result.experience);
    const unit=this.unitByUnitId(unitId);
    if(unit)unit.nativeLevel=result.level;
  }

  waitSelected(){
    if(!this.canShowActionMenu()||!this.selected)return false;
    const unit=this.selected;
    unit.acted=true;
    unit.actorFlags=(unit.actorFlags|6)&255;
    this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+13,unit.actorFlags);
    this.reach=undefined;
    this.renderer.setSelection(unit);
    this.onChange();
    return true;
  }

  cancelSelection(){
    this.clearNativeSelection();
    this.onChange();
  }

  playUiSelectionSound():void{
    nativeRefreshSoundUi(this.sound);
  }

  playUiCancelSound():void{
    this.sound.playWrapper(1);
  }

  battleSavePatches():NativeBattleSavePatch[]{
    return this.state.units.map(unit=>({
      slot:unit.slot,hp:unit.hp,mp:unit.mp,x:unit.x,y:unit.y,
      ...(unit.nativeSaveStateByte===undefined?{}:{stateByte:unit.nativeSaveStateByte})
    }));
  }

  patchNativeBattleSave(source:Uint8Array){
    return nativeWriteBattleSave(source,this.battleSavePatches());
  }

  loadNativeBattleSave(source:Uint8Array,onChange=()=>{}){
    const records=nativeReadBattleSave(source);
    const bySlot=new Map(records.map(record=>[record.slot,record]));
    for(const unit of this.state.units){
      const record=bySlot.get(unit.slot);
      if(!record||record.unitId!==unit.unitId)continue;
      applyNativeBattleSaveActor(unit,record);
      this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+6,unit.x);
      this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+7,unit.y);
    }
    this.clearNativeSelection();
    this.renderer.refresh();
    onChange();
    this.onChange();
  }

  setNativeOccupancy(source:Uint8Array){
    if(source.length<this.state.width*this.state.height){
      throw new RangeError('Native battle occupancy is truncated');
    }
    this.state.occupancy=Array.from(source.subarray(0,this.state.width*this.state.height));
  }

  setNativeScenarioLookup(source:Uint8Array){
    this.scenarioLookup=readNativeScenarioLookup(source);
  }

  nativeSaveOccupancy(){
    return nativeBuildBattleOccupancy(this.state.units,this.state.width,this.state.height);
  }

  async executeAttack(target:S00UnitView){
    if(!this.selected||this.actionMode!=='attack'||this.selected.acted){
      return {supported:false as const,strikes:[],reason:'No attack selection'};
    }
    const attacker=this.selected;
    await this.runNativeAttackRounds(attacker,target);
    attacker.actorFlags=(attacker.actorFlags??0)|6;
    this.state.memory.writeU8(
      S00_ACTOR_BASE+attacker.slot*NATIVE_ACTOR_SIZE+0x0d,attacker.actorFlags
    );
    attacker.acted=true;
    this.actionMode=undefined;this.reach=undefined;
    this.pendingStrategyEffectId=undefined;
    this.renderer.setSelection(attacker);
    this.onChange();
    if(this.scenarioId===0&&!this.testArena){
      await this.runS00DeathEvents();
      if(this.s00VictoryReady()&&!this.battleEnded)await this.runS00Victory();
    }
    return {supported:true as const,strikes:[],reason:undefined};
  }

  /**
   * Effect 10 is the first end-to-end strategy path. It preserves the native
   * dispatch, magnitude, presentation and target-application calls; cursor
   * grid movement is supplied by the browser target click.
   */
  async executeNativeStrategy(effectId:number,targetSlot:number){
    const owner=this.selected;
    if(!owner||owner.acted)return {supported:false as const,reason:'No strategy owner'};
    const target=this.state.units.find(unit=>unit.slot===(targetSlot&255));
    if(!target||target.hidden||target.hp<=0){
      return {supported:false as const,reason:'Invalid strategy target'};
    }
    const strategy=nativeLearnedStrategies(owner.classId,owner.nativeLevel)
      .find(row=>row.effectId===(effectId&255));
    if(!strategy)return {supported:false as const,reason:'Strategy is not learned'};
    if(!this.strategyEffectSupported(effectId)){
      return {supported:false as const,reason:'Native strategy controller boundary'};
    }
    if((strategy.relation===1)!==this.nativeSameSide(owner,target)){
      return {supported:false as const,reason:'Invalid strategy target side'};
    }
    const targetHpBefore=target.hp,targetMpBefore=target.mp;
    let preparedEffectCode=0xff;
    let effectPlaybackStarted=false;
    let effectPlaybackTask:Promise<boolean>|undefined;
    const targetEffectRequests:Array<{code:number;slot:number}>= [];
    const effectRuntime=effectsRuntime.find(row=>row.effectId===strategy.effectId);
    const effectSoundMatch=effectRuntime?.sound?.match(/Se_m_(\d+)\.wav/i);
    const effectSoundIndex=effectSoundMatch?Number(effectSoundMatch[1]):undefined;
    const configureEffectResource=(code:number)=>{
      preparedEffectCode=code;
      if(code!==0xff&&!effectPlaybackStarted)presentStrategyEffect(target.slot);
      return code;
    };
    const presentStrategyEffect=(targetSlot:number)=>{
      if(effectPlaybackStarted)return;
      effectPlaybackStarted=true;
      const effectTarget=this.state.units.find(unit=>unit.slot===(targetSlot&255))??target;
      if(effectSoundIndex!==undefined)void this.audio.playMcallSound(effectSoundIndex);
      if(preparedEffectCode!==0xff){
        effectPlaybackTask=this.renderer.playMeffClip(
          preparedEffectCode,effectTarget.x,effectTarget.y,true
        );
      }
    };
    const presentTargetEffect=(code:number,targetSlot:number)=>{
      if(code!==0xff)targetEffectRequests.push({code:code&255,slot:targetSlot&255});
    };

    const actorRecord=(unit:S00UnitView)=>{
      const offset=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_CHARACTER_SIZE)};
    };
    // Native effect preparation uses its 0xFF target sentinel as the slot byte
    // for 0x00403360, so keep the full byte-addressed 0x004B2C50 table valid.
    const battleRecords=Array.from({length:0x100},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const characterRecords=Array.from({length:0x400},(_,unitId)=>{
      const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_CHARACTER_SIZE)};
    });
    const classRecords=Array.from({length:0x35},(_,classId)=>{
      const offset=NATIVE_CLASS_GROWTH_BASE+classId*NATIVE_CLASS_GROWTH_RECORD_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_CLASS_GROWTH_RECORD_SIZE
      )};
    });
    const effectDefinitions=Array.from({length:73},(_,id)=>{
      const definition=nativeEffectDefinition(id);
      if(!definition)throw new RangeError(`Missing native effect definition ${id}`);
      return definition;
    });
    const attributeSlots=owner.equipmentSlots;
    const targetEquipmentValue=(slot:number)=>{
      const unit=this.state.units.find(row=>row.slot===(slot&255));
      if(!unit)return 0;
      return nativeEquipmentAttributeSlotScore(unit.equipmentSlots,equipmentAttributes);
    };
    const occupants=this.state.units.filter(unit=>!unit.hidden&&unit.hp>0)
      .map(unit=>({slot:unit.slot,x:unit.x,y:unit.y,hp:unit.hp,nativeHidden:unit.hidden}));
    const state=new Uint8Array(NATIVE_EFFECT_CONTROLLER_STATE_SIZE);
    const uiState=new Uint8Array(0x1b90);
    let selectionFailure=false;
    let selectionResult=0xff;
    let eligibilityResult=0;
    let eligibilityAvailability=0;
    let eligibilityEffectId=-1;
    // Browser input supplies the clicked target; 0x45533D still validates the
    // modal branch, target relation and selection cleanup.
    const selectedTarget=(mode:number)=>{
      selectionResult=nativeSelectStrategyTarget({
        uiState,actorSlot:owner.slot,currentTarget:target.slot,mode,effectId,
        battleRecords,globalSelectionFlag:true,
        dependencies:{
          createTargetGrid:()=>target.slot,
          drawSelection:()=>{},
          setGlobalTargetSlot:()=>{},
          syncCursor:()=>{},
          cursorMode:()=>owner.attackMode,
          effectShape:()=>state[0x2ca]??0,
          pollSelection:()=>0,
          lookupGridTarget:()=>target.slot,
          showTargetRejected:()=>{selectionFailure=true;},
          showSelectionFailure:()=>{selectionFailure=true;},
          applyCursorMove:()=>{},
          flushCursor:()=>{},
          resetEffectCursor:()=>{}
        }
      });
      return selectionResult;
    };
    const targetTerrain=target.y*this.state.width+target.x;
    const resources=()=>nativeStrategyResourceWriteback({
      success:(state[0x4ac]??0)!==0,effectId:strategy.effectId,
      currentHp:owner.hp,maxHp:owner.maxHp,currentMp:owner.mp,maxMp:owner.maxMp,
      cost:strategy.cost,magnitude:(
        state[0x84]|(state[0x85]<<8)|(state[0x86]<<16)|(state[0x87]<<24)
      )>>>0
    });
    const targetEligible=(
      id:number,actorSlot:number,currentTarget:number,available:number
    )=>{
      eligibilityAvailability=available;
      const current=this.state.units.find(unit=>unit.slot===currentTarget);
      if(!current)return 0;
      const marker=this.state.terrain[current.y*this.state.width+current.x]??0xff;
      eligibilityResult=nativeEffectTargetEligible({
        effectId:id,actorActionMode:owner.attackMode,actorHp:owner.hp,
        actorMaxHp:owner.maxHp,actorMp:owner.mp,actorMaxMp:owner.maxMp,
        actorSlot,targetSlot:currentTarget,targetTerrainMarker:marker,
        targetFlags:this.state.memory.readU8(
          S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
        ),
        targetHp:current.hp,targetMaxHp:current.maxHp,
        targetMp:current.mp,targetMaxMp:current.maxMp,
        targetStateBytes:current.nativeStateBytes,
        targetClassFiltered:current.classByte5>=0x23,
        targetClassByte5:current.classByte5,
        targetNativeState:this.state.memory.readU8(
          S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x0c
        ),
        targetMenuByte1e:this.state.memory.readU8(
          S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
        )
      })?available&255:0;
      return eligibilityResult;
    };
    const effectMagnitude=(
      _actorSlot:number,currentTarget:number,id:number
    )=>{
      const current=this.state.units.find(unit=>unit.slot===currentTarget)??target;
      const terrain=this.state.terrain[current.y*this.state.width+current.x]??0xff;
      return nativeEffectMagnitude({
        effectId:id,attack:owner.attack,defend:current.defense,
        level:owner.nativeLevel,attackTier:3,defendTier:3,
        targetHp:current.hp,targetMp:current.mp,targetClassId:current.classId,
        terrain,targetStatus:this.state.memory.readU8(
          S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
        )
      },this.rng);
    };
    const prepareEffectPresentation=(presentationState:Uint8Array)=>{
      nativePrepareEffectPresentation({
        state:presentationState,battleRecords,
        dependencies:{
          fallbackPresentation:()=>{},screenDimensions:()=>({
            width:this.state.width,height:this.state.height
          }),
          prepareTargetOrigin:()=>{},
          targetScreenPosition:(_state,position)=>this.renderer.tileClientPoint(
            position&255,(position>>>8)&255
          ),
          setScreenPosition:()=>{},wait:()=>{},present:()=>{},
          handleSpecialEffect:()=>{},loadEffectResource:configureEffectResource,
          highlightEffectTargets:()=>true,applyEffectTargets:()=>{},
          finishEffectRequest:()=>{},beginEffectFrame:()=>{},
          updateTargetPresentation:()=>{}
        }
      });
    };
    const prepareEffectPresentationForTargets=(presentationState:Uint8Array)=>{
      if(presentationState[0x0d]!==0xff)prepareEffectPresentation(presentationState);
    };
    const executeEffectTargets=(executionState:Uint8Array)=>{
      nativeExecuteEffectTargets({
        state:executionState,battleRecords,
        classIds:this.state.units.map(unit=>unit.classId),
        dependencies:{
          rotateFacing:()=>{
            owner.direction=nativeFacingBetween(owner,target,false);
            this.state.memory.writeU8(
              S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x0f,owner.direction
            );
          },
          focusTarget:()=>{},
          presentTargetEffect,
          wait:()=>{},present:()=>{},
          maximumHp:(slot)=>{
            const unit=this.state.units.find(row=>row.slot===slot);
            return unit?.maxHp??0;
          },
          maximumMp:(slot)=>{
            const unit=this.state.units.find(row=>row.slot===slot);
            return unit?.maxMp??0;
          },
          applyTargetResource:()=>{},
          shouldTriggerCounter:()=>false,triggerCounter:()=>{},
          counterAllowed:()=>false,updateCharacterPresentation:()=>{},
          refreshActor:(unitId)=>{
            const unit=this.unitByUnitId(unitId);
            if(unit)this.refreshNativeUnitAttributes(unit);
          }
        }
      });
    };
    const controllerInput={
      actorRecord:actorRecord(owner),battleRecords,characterRecords,
      effectDefinitions,classRecords,activeUnitId:owner.unitId,
      attributeSlots,attributeItems:equipmentAttributes,targetEquipmentValue,
      rng:this.rng,terrainWidth:this.state.width,terrainHeight:this.state.height,
      terrain:this.state.terrain,occupants,leaderCharacterId:owner.unitId,
      classIds:this.state.units.map(unit=>unit.classId)
    };
    const ownerBattleByte5=battleRecords[owner.slot]?.bytes[5]??0xff;
    const ownerBattleByte0e=battleRecords[owner.slot]?.bytes[0x0e]??0xff;
    const computedUsable=(ownerBattleByte5&255)===0||ownerBattleByte0e===7?1:0;
    const weatherConfig={
      bytes:this.state.memory.bytes.subarray(
        NATIVE_WEATHER_CONFIG_BASE-this.state.memory.base,
        NATIVE_WEATHER_CONFIG_BASE-this.state.memory.base+0x20
      )
    };

    const result=nativeDispatchEffectController({
      state,effectId:strategy.effectId,targetSlot:owner.slot,battleRecords,
      effectDefinitions,sceneState:{bytes:new Uint8Array(0x20)},
      battleModeValue:0,actorHp:owner.hp,hasEffectSource:true,
      dependencies:{
        controller2313e:(controllerState)=>nativeExecuteMagnitudeTargetEffect({
          state:controllerState,actorRecord:actorRecord(owner),
          battleRecords,characterRecords,effectDefinitions,classRecords,
          activeUnitId:owner.unitId,attributeSlots,attributeItems:equipmentAttributes,
          targetEquipmentValue,occupants,terrainWidth:this.state.width,
          terrainHeight:this.state.height,terrain:this.state.terrain,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(2),
            targetEligible:(id,actorSlot,currentTarget,available)=>{
              const current=this.state.units.find(unit=>unit.slot===currentTarget);
              if(!current)return 0;
              const marker=this.state.terrain[current.y*this.state.width+current.x]??0xff;
              return nativeEffectTargetEligible({
                effectId:id,actorActionMode:owner.attackMode,actorHp:owner.hp,
                actorMaxHp:owner.maxHp,actorMp:owner.mp,actorMaxMp:owner.maxMp,
                actorSlot, targetSlot:currentTarget,targetTerrainMarker:marker,
                targetFlags:this.state.memory.readU8(
                  S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
                ),
                targetHp:current.hp,targetMaxHp:current.maxHp,
                targetMp:current.mp,targetMaxMp:current.maxMp,
                targetStateBytes:current.nativeStateBytes,
                targetClassFiltered:current.classByte5>=0x23,
                targetClassByte5:current.classByte5,
                targetNativeState:this.state.memory.readU8(
                  S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x0c
                ),
                targetMenuByte1e:this.state.memory.readU8(
                  S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
                )
              })?available&255:0;
            },
            effectMagnitude:(actorSlot,currentTarget,id)=>nativeEffectMagnitude({
              effectId:id,attack:owner.attack,defend:target.defense,
              level:owner.nativeLevel,attackTier:3,defendTier:3,
              targetHp:target.hp,targetMp:target.mp,targetClassId:target.classId,
              terrain:this.state.terrain[targetTerrain]??0xff,
              targetStatus:this.state.memory.readU8(
                S00_ACTOR_BASE+target.slot*NATIVE_ACTOR_SIZE+0x1e
              )
            },this.rng),
            prepareEffectPresentation:(presentationState)=>{
              nativePrepareEffectPresentation({
                state:presentationState,battleRecords,
                dependencies:{
                  fallbackPresentation:()=>{},screenDimensions:()=>({
                    width:this.state.width,height:this.state.height
                  }),
                  prepareTargetOrigin:()=>{},
                  targetScreenPosition:(_state,position)=>this.renderer.tileClientPoint(
                    position&255,(position>>>8)&255
                  ),
                  setScreenPosition:()=>{},wait:()=>{},present:()=>{},
                  handleSpecialEffect:()=>{},loadEffectResource:configureEffectResource,
                  highlightEffectTargets:()=>true,applyEffectTargets:()=>{},
                  finishEffectRequest:()=>{},beginEffectFrame:()=>{},
                  updateTargetPresentation:()=>{}
                }
              });
            },
            executeEffectTargets:(executionState)=>{
              nativeExecuteEffectTargets({
                state:executionState,battleRecords,
                classIds:this.state.units.map(unit=>unit.classId),
                dependencies:{
                  rotateFacing:()=>{
                    owner.direction=nativeFacingBetween(owner,target,false);
                    this.state.memory.writeU8(
                      S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x0f,owner.direction
                    );
                  },
                  focusTarget:()=>{},
                  presentTargetEffect,
                  wait:()=>{},present:()=>{},
                  maximumHp:(slot)=>{
                    const unit=this.state.units.find(row=>row.slot===slot);
                    return unit?.maxHp??0;
                  },
                  maximumMp:(slot)=>{
                    const unit=this.state.units.find(row=>row.slot===slot);
                    return unit?.maxMp??0;
                  },
                  applyTargetResource:()=>{},
                  shouldTriggerCounter:()=>false,triggerCounter:()=>{},
                  counterAllowed:()=>false,updateCharacterPresentation:()=>{},
                  refreshActor:(unitId)=>{
                    const unit=this.unitByUnitId(unitId);
                    if(unit)this.refreshNativeUnitAttributes(unit);
                  }
                }
              });
            }
          }
        }),
        controller2335b:(controllerState,argument)=>nativeExecuteStatusTargetEffect({
          ...controllerInput,state:controllerState,argument,
          dependencies:{
            selectCurrentTarget:(_effect,_slot,_shape,mode)=>selectedTarget(mode),
            targetEligible,prepareEffectPresentation,executeEffectTargets
          }
        }),
        controller23549:(controllerState,argument)=>nativeExecuteMagnitudeStatusTargetEffect({
          ...controllerInput,state:controllerState,argument,
          dependencies:{
            selectCurrentTarget:(_effect,_slot,_shape,mode)=>selectedTarget(mode),
            targetEligible,effectMagnitude,
            prepareEffectPresentation,executeEffectTargets
          }
        }),
        controller2378d:(controllerState)=>nativeExecuteMultiTargetEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(3),
            targetEligible,
            prepareEffectPresentation,
            executeEffectTargets
          }
        }),
        controller23960:(controllerState)=>nativeExecuteChanceTargetEffect({
          state:controllerState,actorRecord:actorRecord(owner),
          battleRecords,characterRecords,effectDefinitions,classRecords,
          activeUnitId:owner.unitId,attributeSlots,attributeItems:equipmentAttributes,
          targetEquipmentValue,rng:this.rng,
          terrainWidth:this.state.width,terrainHeight:this.state.height,
          terrain:this.state.terrain,occupants,leaderCharacterId:owner.unitId,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(3),
            targetEligible:(id,actorSlot,currentTarget,available)=>{
              eligibilityAvailability=available;
              eligibilityEffectId=id;
              const current=this.state.units.find(unit=>unit.slot===currentTarget);
              if(!current)return 0;
              const marker=this.state.terrain[current.y*this.state.width+current.x]??0xff;
              eligibilityResult=nativeEffectTargetEligible({
                effectId:id,actorActionMode:owner.attackMode,actorHp:owner.hp,
                actorMaxHp:owner.maxHp,actorMp:owner.mp,actorMaxMp:owner.maxMp,
                actorSlot,targetSlot:currentTarget,targetTerrainMarker:marker,
                targetFlags:this.state.memory.readU8(
                  S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
                ),
                targetHp:current.hp,targetMaxHp:current.maxHp,
                targetMp:current.mp,targetMaxMp:current.maxMp,
                targetStateBytes:current.nativeStateBytes,
                targetClassFiltered:current.classByte5>=0x23,
                targetClassByte5:current.classByte5,
                targetNativeState:this.state.memory.readU8(
                  S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x0c
                ),
                targetMenuByte1e:this.state.memory.readU8(
                  S00_ACTOR_BASE+current.slot*NATIVE_ACTOR_SIZE+0x1e
                )
              })?available&255:0;
              return eligibilityResult;
            },
            prepareEffectPresentation:(presentationState)=>{
              nativePrepareEffectPresentation({
                state:presentationState,battleRecords,
                dependencies:{
                  fallbackPresentation:()=>{},screenDimensions:()=>({
                    width:this.state.width,height:this.state.height
                  }),
                  prepareTargetOrigin:()=>{},
                  targetScreenPosition:(_state,position)=>this.renderer.tileClientPoint(
                    position&255,(position>>>8)&255
                  ),
                  setScreenPosition:()=>{},wait:()=>{},present:()=>{},
                  handleSpecialEffect:()=>{},loadEffectResource:configureEffectResource,
                  highlightEffectTargets:()=>true,applyEffectTargets:()=>{},
                  finishEffectRequest:()=>{},beginEffectFrame:()=>{},
                  updateTargetPresentation:()=>{}
                }
              });
            },
            executeEffectTargets:(executionState)=>{
              nativeExecuteEffectTargets({
                state:executionState,battleRecords,
                classIds:this.state.units.map(unit=>unit.classId),
                dependencies:{
                  rotateFacing:()=>{
                    owner.direction=nativeFacingBetween(owner,target,false);
                    this.state.memory.writeU8(
                      S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x0f,owner.direction
                    );
                  },
                  focusTarget:()=>{},
                  presentTargetEffect,
                  wait:()=>{},present:()=>{},
                  maximumHp:(slot)=>{
                    const unit=this.state.units.find(row=>row.slot===slot);
                    return unit?.maxHp??0;
                  },
                  maximumMp:(slot)=>{
                    const unit=this.state.units.find(row=>row.slot===slot);
                    return unit?.maxMp??0;
                  },
                  applyTargetResource:()=>{},
                  shouldTriggerCounter:()=>false,triggerCounter:()=>{},
                  counterAllowed:()=>false,updateCharacterPresentation:()=>{},
                  refreshActor:(unitId)=>{
                    const unit=this.unitByUnitId(unitId);
                    if(unit)this.refreshNativeUnitAttributes(unit);
                  }
                }
              });
            }
          }
        }),
        controller23b2f:(controllerState)=>nativeExecuteWeatherEffect({
          state:controllerState,actorRecord:actorRecord(owner),
          battleRecords,characterRecords,effectDefinitions,classRecords,
          activeUnitId:owner.unitId,attributeSlots,
          attributeItems:equipmentAttributes,
          currentWeatherValue:weatherConfig.bytes[4]??0,
          dependencies:{
            lookupWeatherState:(selector)=>nativeWeatherSelectorIndex(
              weatherConfig,selector
            ),
            prepareEffectPresentation,
            showDefaultWeatherEffect:()=>{},
            applyWeatherEffect:(_weatherState,value)=>{
              nativeApplyWeatherSelection(weatherConfig,value,this.rng,{
                stopTimer:()=>{},
                presentTransition:()=>{},
                loadWeather:()=>{},
                startTimer:()=>{}
              });
            }
          }
        }),
        controller23cc0:(controllerState)=>{
          const readStateDword=(offset:number)=>(
            controllerState[offset]|(controllerState[offset+1]<<8)
            |(controllerState[offset+2]<<16)|(controllerState[offset+3]<<24)
          )>>>0;
          const scoreInput=()=>{
            const targetCharacter=actorRecord(owner);
            const equipmentValue=nativeEquipmentAttributeSlotScore(
              attributeSlots,equipmentAttributes
            );
            return {
              available:readStateDword(0x4a8),
              effectRelation:strategy.relation,
              effectId:strategy.effectId,
              actorLevel:owner.nativeLevel,
              targetLevel:targetCharacter.bytes[0x2c]??0,
              targetHp:this.state.memory.readU32(
                S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x10
              ),
              targetScore:readStateDword(0x84),
              targetUnitId:owner.unitId,activeUnitId:owner.unitId,
              equipmentValue,classRecords,slot0ItemId:attributeSlots[0]?.itemId??255
            };
          };
          nativeExecuteSingleTargetEffect(controllerState,{
            clearTargetCursor:()=>{},
            targetEligible,prepareEffectPresentation,executeEffectTargets,
            scoreEffectTarget:()=>{
              const score=scoreInput();
              return nativeEffectPrimaryScore({
                available:score.available,effectRelation:score.effectRelation,
                effectId:score.effectId,actorLevel:score.actorLevel,
                targetLevel:score.targetLevel,targetHp:score.targetHp,
                targetScore:score.targetScore,targetUnitId:score.targetUnitId,
                activeUnitId:score.activeUnitId,equipmentValue:score.equipmentValue
              });
            },
            scoreEffectAmbush:()=>{
              const score=scoreInput();
              return nativeEffectAmbushScore({
                available:score.available,effectRelation:score.effectRelation,
                slot0ItemId:score.slot0ItemId,classRecords:score.classRecords,
                actorLevel:score.actorLevel,targetLevel:score.targetLevel,
                equipmentValue:score.equipmentValue
              });
            }
          });
        },
        controller23d6c:(controllerState)=>nativeExecuteChargingEffect({
          ...controllerInput,state:controllerState,
          dependencies:{targetEligible,prepareEffectPresentation,executeEffectTargets}
        }),
        controller23edc:(controllerState)=>nativeExecuteRandomTargetEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            selectCurrentTarget:(_effect,_slot,_shape,mode)=>selectedTarget(mode),
            targetEligible,effectMagnitude,
            prepareEffectPresentation,executeEffectTargets
          }
        }),
        controller2423a:(controllerState)=>nativeExecuteScannedTargetEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            targetEligible:(id,slot)=>targetEligible(
              id,owner.slot,slot,state[0x4a8]??0
            )!==0,
            effectMagnitude,fallbackPresentation:()=>{},
            prepareEffectPresentation:prepareEffectPresentationForTargets,
            executeEffectTargets
          }
        }),
        controller24513:(controllerState)=>nativeExecuteSameSideEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            targetEligible:(id,current)=>targetEligible(
              id,owner.slot,current,state[0x4a8]??0
            )!==0,
            maximumHp:(slot)=>this.state.units.find(unit=>unit.slot===slot)?.maxHp??0,
            applyEffectTargetState:(id,slot)=>nativeApplyEffectStatus({
              effectId:id,targetSlot:slot,battleRecords,classIds:controllerInput.classIds,
              dependencies:{refresh:(unitId)=>{
                const unit=this.unitByUnitId(unitId);
                if(unit)this.refreshNativeUnitAttributes(unit);
              }}
            }),
            prepareEffectPresentation:prepareEffectPresentationForTargets
          }
        }),
        controller24810:(controllerState)=>nativeExecuteFinalEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            targetEligible:(id,current)=>targetEligible(
              id,owner.slot,current,state[0x4a8]??0
            )!==0,
            maximumHp:(slot)=>this.state.units.find(unit=>unit.slot===slot)?.maxHp??0,
            refreshActor:(unitId)=>{
              const unit=this.unitByUnitId(unitId);
              if(unit)this.refreshNativeUnitAttributes(unit);
            },
            showTargetEffect:()=>{},
            prepareEffectPresentation:prepareEffectPresentationForTargets,
            prepareControllerPresentation:prepareEffectPresentationForTargets
          }
        }),
        controller24e9e:(controllerState)=>nativeExecuteRandomSelectionEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(2),
            targetAlive:(slot)=>Boolean(
              this.state.units.find(unit=>unit.slot===slot&&!unit.hidden&&unit.hp>0)
            ),
            effectMagnitude,fallbackPresentation:()=>{},
            prepareRandomSelection:()=>{},
            prepareEffectPresentation,executeEffectTargets
          }
        }),
        selectResource:()=>1,setRequestState:()=>{},advanceRequest:()=>{},
        applyEffectResourceWriteback:()=>{
          const resource=resources();
          this.state.memory.writeU32(S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x10,resource.hp);
          this.state.memory.writeU32(S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x14,resource.mp);
          owner.hp=resource.hp;owner.mp=resource.mp;
        }
      }
    });
    if(result===0||selectionFailure){
      return {
        supported:false as const,reason:'Native strategy target rejected',
        selectionFailure,result,selectionResult,eligibilityResult,
        eligibilityAvailability,eligibilityEffectId,
        ownerBattleByte5,ownerBattleByte0e,
        computedUsable,stateUsable:state[0x4a8]??0,
        targetList:[...state.slice(0x0d,0x15)],
        masks:[...state.slice(0x255,0x25a)]
      };
    }
    if(effectPlaybackTask)await effectPlaybackTask;
    for(const request of targetEffectRequests){
      const effectTarget=this.state.units.find(
        unit=>unit.slot===request.slot
      )??target;
      await this.renderer.playMeffClip(
        request.code,effectTarget.x,effectTarget.y,false
      );
    }
    target.hp=this.state.memory.readU32(S00_ACTOR_BASE+target.slot*NATIVE_ACTOR_SIZE+0x10);
    target.mp=this.state.memory.readU32(S00_ACTOR_BASE+target.slot*NATIVE_ACTOR_SIZE+0x14);
    await this.renderer.showDamageText(
      target,targetHpBefore-target.hp,targetMpBefore-target.mp,
      targetHpBefore,targetMpBefore
    );
    if(this.testArena)this.restoreTestArenaHp(target);
    else if(target.hp===0)await this.presentNativeUnitRetirement(target);
    owner.acted=true;
    owner.actorFlags=(owner.actorFlags|6)&255;
    this.state.memory.writeU8(S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x0d,owner.actorFlags);
    this.actionMode=undefined;this.reach=undefined;
    this.pendingStrategyEffectId=undefined;
    this.renderer.setSelection(owner);
    this.renderer.refresh();
    this.onChange();
    if(this.scenarioId===0&&!this.testArena){
      await this.runS00DeathEvents();
      if(this.s00VictoryReady()&&!this.battleEnded)await this.runS00Victory();
    }
    return {supported:true as const,effectId:strategy.effectId,targetSlot:target.slot,hp:target.hp,mp:owner.mp};
  }

  debugSelectSlot(slot:number){
    const unit=this.state.units.find(candidate=>candidate.slot===slot);
    if(!unit)return false;
    this.selected=unit;
    this.reach=this.costsFor(unit);
    this.showUnitSelection(unit);
    this.onChange();
    return true;
  }

  async executeNativeAuxiliaryPresentation(slot:number){
    const origin=this.state.units.find(unit=>unit.slot===slot);
    if(!origin)return {supported:false as const,count:0};
    const originAddress=S00_ACTOR_BASE+origin.slot*NATIVE_ACTOR_SIZE;
    if(this.state.memory.readU8(originAddress+0x1e)===0){
      return {supported:false as const,count:0};
    }
    const presentations=nativeAuxiliaryPresentation({
      x:origin.x,y:origin.y,
      sideLeft:this.state.memory.readU8(originAddress+4)<0x23,
      actors:this.state.units.map(unit=>{
        const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
        return {
          slot:unit.slot,x:unit.x,y:unit.y,
          sideLeft:this.state.memory.readU8(address+4)<0x23,
          statusClass:this.state.memory.readU8(address+0x0c),
          movementType:nativeMovementType(unit.classId),
          art:unit.art
        };
      }),
      occupancy:this.state.occupancy,
      width:this.state.width,height:this.state.height
    });
    if(!presentations.length)return {supported:false as const,count:0};
    await this.renderer.playAuxiliaryPresentations(presentations);
    return {supported:true as const,count:presentations.length,presentations};
  }

  debugReachableCells(){
    if(!this.reach)return [];
    return this.reach.flatMap((cost,index)=>cost===255?[]:[{x:index%this.state.width,y:Math.floor(index/this.state.width),cost}]);
  }

  async runOpeningEvent(script:Uint8Array,segment=0,branchNumber=0){
    const branch=parseEexBranches(script).find(row=>
      row.segment===segment&&row.branch===branchNumber
    );
    if(!branch)throw new Error(`Opening event S${segment}/${branchNumber} is missing`);
    const commands=parseEexBranchProgram(script,branch).body;
    this.busy=true;
    try{
      const result=await runEexProgram(commands,this.eexEventHost());
      this.battleScript=script;
      this.openingComplete=result.completed;
      this.lastUnsupported=result.unsupported;
      this.currentSide='player';
      this.renderer.refresh();
      this.onChange();
      return result;
    }finally{this.busy=false;}
  }

  runS00OpeningEvent(script:Uint8Array){
    return this.runOpeningEvent(script,1,1);
  }

  async endTurn(){
    if(this.busy||!this.openingComplete||this.currentSide!=='player')return false;
    this.busy=true;
    try{
      if(this.testArena){
        await this.runAiSide('enemy');
        this.currentTurn++;
        for(const unit of this.state.units){
          if(unit.hidden)continue;
          this.restoreTestArenaHp(unit);
          unit.acted=false;
          unit.actorFlags&=0xf9;
          this.state.memory.writeU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d,unit.actorFlags
          );
        }
        this.currentSide='player';
        this.renderer.refresh();
        this.onChange();
        return true;
      }
      if(this.scenarioId===0&&this.s00DefeatReady()){
        await this.runS00Defeat();
        return true;
      }
      await this.runAiSide('ally');
      if(this.battleEnded)return true;
      await this.runAiSide('enemy');
      if(this.battleEnded)return true;
      if(this.scenarioId!==0&&await this.runScenarioTurnEvents())return true;
      if(this.scenarioId!==0&&await this.runScenarioEndSignals())return true;
      this.currentTurn++;
      if(this.scenarioId===0&&this.currentTurn===1&&this.scriptFlags[12]!==1){
        const branch=parseEexBranches(this.battleScript!).find(row=>row.segment===1&&row.branch===2);
        if(!branch)throw new Error('S00 turn-two branch is missing');
        const result=await runEexProgram(parseEexBranchProgram(this.battleScript!,branch).body,this.eexEventHost());
        this.lastUnsupported=result.unsupported;
      }
      for(const unit of this.state.units){
        if(unit.hp<=0)continue;
        unit.acted=false;
        unit.actorFlags&=0xf9;
        this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+13,unit.actorFlags);
      }
      this.currentSide='player';this.battleStarted=true;
      this.renderer.refresh();this.onChange();
      return true;
    }finally{this.busy=false;}
  }

  private eexEventHost():EexEventHost{
    return {
      evaluate:(condition)=>{
        if(condition.opcode===2)return true;
        if(condition.opcode===3)return nativeEexCondition3()===1;
        const number=(index:number)=>{
          const value=condition.parameters[index]?.value;
          if(typeof value!=='number')throw new Error(
            `EEX opcode ${condition.opcode} parameter ${index} is not numeric`
          );
          return value;
        };
        if(condition.opcode===63){
          return nativeEexTurnPredicate(this.currentTurn,number(0),number(1))===1;
        }
        if(condition.opcode===54){
          const unit=this.state.units.find(row=>row.unitId===(number(0)&0xffff));
          if(!unit)return false;
          const channel=number(1)&0xffff;
          if(channel!==7)throw new Error(
            `Unsupported native EEX unit attribute channel ${channel}`
          );
          return nativeEexUnitValuePredicate(unit.hp,number(2),number(3))===1;
        }
        if(condition.opcode===65){
          const actors=this.state.units.map(unit=>{
            const address=0x004b2c50+unit.slot*0x24;
            const rawFaction=this.state.memory.readU8(address+5);
            return {
              slot:unit.slot,faction:rawFaction<4?rawFaction:0,
              statusClass:this.state.memory.readU8(address+0x0c),
              x:unit.x,y:unit.y
            };
          });
          return nativeEexUnitCountPredicate({
            group:number(0),threshold:number(1),operator:number(2),
            region:number(3)!==0,left:number(4)&255,top:number(5)&255,
            right:number(6)&255,bottom:number(7)&255,actors
          })===1;
        }
        if(condition.opcode===38){
          const actors=this.scenarioSignalActors().map(unit=>{
            const row=this.state.units.find(item=>item.slot===unit.slot)!;
            return {...unit,hp:row.hp,friendly:unit.slot<35};
          });
          return nativeUnitInRectangle(
            number(0),number(1)&255,number(2)&255,number(3)&255,number(4)&255,actors
          );
        }
        if(condition.opcode===46){
          const actors=this.state.units.map(unit=>({
            ...this.costActor(unit),unitId:unit.unitId,hp:unit.hp,
            statusClass:this.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c)
          }));
          return nativeEexUnitRelation(
            number(0),number(1),number(2),actors,itemCategories,
            classRanges,targetShapes.shapes
          );
        }
        if(condition.opcode===66){
          return nativeEexVictoryRegisterEquals(
            this.nativeEexSignal('victory')?1:0
          );
        }
        if(condition.opcode===67){
          return nativeEexDefeatRegisterEquals(
            this.nativeEexSignal('defeat')?1:0
          );
        }
        if(condition.opcode===19)return this.lastEexChoice===(number(0)&0xff);
        if(condition.opcode===55){
          const field=number(0)&0xffff,target=number(1)>>>0,operator=number(2)&0xffff;
          const actual=field===0?this.money>>>0:field===2?this.nativeConfigByte12&255:0;
          return nativeEexConfigCompareHandler(field,target,operator,actual)===1;
        }
        if(condition.opcode===5){
          return (condition.required??[]).every(flag=>this.scriptFlags[flag]===1)
            &&(condition.forbidden??[]).every(flag=>this.scriptFlags[flag]!==1);
        }
        throw new Error(`Unsupported EEX condition opcode ${condition.opcode} at 0x${condition.offset.toString(16)}`);
      },
      actorIdAtSlot:(slot:number)=>this.state.units.find(unit=>unit.slot===slot)?.unitId,
      actorStatusClassAtSlot:(slot:number)=>{
        if(slot<0||slot>=15)return undefined;
        return this.state.memory.readU8(0x004b2c50+slot*0x24+0x0c);
      },
      actorIdentities:():NativeBattleActorIdentity[]=>this.state.units.map(unit=>({
        slot:unit.slot,unitId:unit.unitId,
        statusClass:this.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c),
        affiliation:(()=>{
          const value=this.state.memory.readU8(0x004b2c50+unit.slot*0x24+5);
          return value<4?value:0;
        })()
      })),
      actorsForEex:()=>this.state.units.filter(unit=>!unit.hidden&&unit.hp>0).map(unit=>this.eexActor(unit)),
      currentActorSlot:()=>this.selected?.slot??0,
      mapSize:()=>({width:this.state.width,height:this.state.height}),
      showActor:async(unitId:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        this.activateActor(unit);
        this.renderer.refresh();
        await this.storyWait(4);
      },
      showActorByIndex:async(actorIndex:number)=>{
        const unit=this.state.units.find(candidate=>candidate.slot===actorIndex);
        if(!unit||unit.hp<=0)return;
        this.activateActor(unit);
        this.renderer.refresh();
        await this.storyWait(4);
      },
      showBattleText:async(anchorId:number,speakerId:number,text:string)=>{
        if(this.dialogue.skipsPresentation())return;
        const unit=this.unitByUnitId(speakerId)??this.unitByUnitId(anchorId);
        if(unit)await this.renderer.showBattleText(unit,text);
      },
      applyEffect:(actorId:number,effectKind:number,value:number)=>{
        const unit=this.unitByUnitId(actorId);
        if(!unit||unit.hidden||unit.hp<=0)return;
        const write=nativeActorEffectWrite(this.eexActor(unit),effectKind,value);
        unit.statusFlags=write.statusFlags;
        unit.nativeModifiers=write.nativeModifiers;
        this.renderer.refresh();
      },
      actorEffect:async(_actorId:number,_operation:number,_value:number)=>{
        this.sound.playWrapper(16);
        await this.storyWait(12);
      },
      retireUnit:async(unitId:number,param1:number,param2:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(unit)await this.presentNativeUnitRetirement(unit,param1,param2);
      },
      retireArea:async(command:NativeUnitRetirementCommand)=>{
        if(command.kind!=='area')return;
        const candidates=this.state.units.filter(unit=>{
          const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
          return this.state.memory.readU8(address+0x0c)===2
            &&unit.x>=command.left&&unit.x<=command.right
            &&unit.y>=command.top&&unit.y<=command.bottom
            &&(command.directionFilter===6||unit.direction===command.directionFilter);
        });
        for(const unit of candidates){
          await this.presentNativeUnitRetirement(unit,command.param1,command.param2);
        }
      },
      resetBattlefield:async()=>{
        this.clearNativeSelection();
        await this.renderer.resetBattlefield();
      },
      prepareMcall:async(index:number)=>{
        await this.renderer.prepareMcall(index);
        this.preparedMcallIndex=index;
      },
      playPreparedMcall:async(x:number,y:number,focus:boolean)=>{
        if(this.preparedMcallIndex!==undefined)void this.audio.playMcallSound(this.preparedMcallIndex);
        await this.renderer.playPreparedMcall(x,y,focus);
      },
      setMusic:async(track:number)=>{
        if(track===0){
          this.state.memory.writeU8(NATIVE_COMMON_RECORD_BASE+4,0xff);
          nativeStopMusic(this.music);
        }else{
          nativeSelectMusicTrack(this.music,track);
        }
      },
      healAll:()=>{
        for(const unit of this.state.units){
          if(unit.hp<=0||unit.hidden)continue;
          unit.hp=unit.maxHp;
          unit.statusFlags&=~0x1e;
          unit.actorFlags&=~6;
          this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+13,unit.actorFlags);
        }
        this.renderer.refresh();
      },
      applyVictoryReward:(reward)=>{
        this.money+=reward.amount;
      },
      finishBattle:async()=>{
        this.battleEnded=true;
        this.clearNativeSelection();
        this.renderer.refresh();
        this.onChange();
      },
      setBattleState:(state:number)=>{this.battleState=state;},
      grantItem:(itemId:number,quantity:number)=>{
        this.inventory.set(itemId,(this.inventory.get(itemId)??0)+quantity);
      },
      dialogue:async(line:NativeDialogueSegment)=>this.dialogue.show(line),
      choose:async(text,defaultChoice)=>{
        this.lastEexChoice=await this.dialogue.choose(text,defaultChoice);
        return this.lastEexChoice;
      },
      orient:async(actorId:number,targetId:number,direction:number)=>{
        const actor=this.unitByUnitId(actorId),target=this.unitByUnitId(targetId);
        if(!actor)return;
        const selected=direction===0xffff&&target
          ?nativeFacingBetween(actor,target,false)
          :direction&3;
        actor.direction=selected;
        this.state.memory.writeU8(0x004b2c50+actor.slot*0x24+15,selected);
        this.renderer.refresh();
        await this.waitTicks(8);
      },
      moveActor:async(unitId:number,x:number,y:number,direction:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        // 0x459487 removes the deferred type-1 state before beginning the
        // native coordinate transition, so a scripted mover becomes visible.
        this.activateActor(unit);
        this.selected=unit;
        const costs=this.costsFor(unit);
        const directions=nativeMovementPath(this.state.width,this.state.height,costs,s00CostActors(this.state),
          this.costActor(unit),x,y,itemCategories);
        if(!directions.length)return;
        if(this.dialogue.skipsPresentation()){
          for(const stepDirection of directions){
            const [dx,dy]=NATIVE_DIRECTIONS[stepDirection];
            this.writeActorPosition(unit,unit.x+dx,unit.y+dy,stepDirection);
          }
          if(direction!==0xffff)this.writeActorPosition(unit,unit.x,unit.y,direction);
          this.renderer.refresh();
          return;
        }
        await this.renderer.animatePath(unit,directions,(nextX,nextY,nextDirection)=>{
          this.writeActorPosition(unit,nextX,nextY,nextDirection);
          const terrain=this.state.terrain[nextY*this.state.width+nextX];
          const soundId=nativeMovementSound(nativeMovementType(unit.classId),terrain);
          if(soundId!==undefined)this.sound.playWrapper(soundId);
        });
        if(direction!==0xffff){
          unit.direction=direction&3;
          this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+15,unit.direction);
        }
        this.renderer.refresh();
      },
      setTerrain:async(x:number,y:number,variant:number,modeA:number,_modeB:number)=>{
        const index=y*this.state.width+x;
        if(variant===0){
          if(!this.state.terrainOverlay.has(index))this.state.terrainOverlay.set(index,{original:this.state.terrain[index],replacement:26});
          this.state.terrain[index]=this.state.terrainOverlay.get(index)!.replacement;
        }else if(variant===1&&modeA===0){
          const overlay=this.state.terrainOverlay.get(index);
          if(overlay)this.state.terrain[index]=overlay.original;
        }
        this.renderer.refresh();
      },
      applyTerrainCommand:(command:NativeTerrainCommand)=>{
        const index=command.y*this.state.width+command.x;
        if(command.kind==='set'){
          const current=this.state.terrainOverlay.get(index);
          this.state.terrainOverlay.set(index,{
            original:current?.original??this.state.terrain[index],
            replacement:command.replacement,token:command.token
          });
          this.state.terrain[index]=command.replacement;
        }else{
          const current=this.state.terrainOverlay.get(index);
          if(!current||current.token!==command.token)return;
          this.state.terrain[index]=current.original;
          this.state.terrainOverlay.delete(index);
        }
        this.renderer.refresh();
      },
      applyCameraCommand:async(command:NativeCameraRectangleCommand)=>{
        await this.renderer.focusCell(command.centerX,command.centerY);
        await this.storyWait(60);
      },
      applyTurnLimit:(mode,value)=>{
        const result=nativeEexTurnLimitCommand(mode,value,this.currentTurn,this.turnLimit);
        if(result.supported)this.turnLimit=result.limit;
        return result.supported;
      },
      playScriptSound:(id,mode)=>nativeScriptSoundCommand(this.sound,id,mode),
      actorAction:async(_unitId:number,_action:number,waitBefore:boolean,waitAfter:boolean)=>{
        if(waitBefore)await this.storyWait(8);
        if(waitAfter)await this.storyWait(8);
      },
      flashActor:async(unitId:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        // 0x416E17 toggles the battlefield overlay three times with two
        // 10-tick waits per pass. It does not write actor HP or type.
        await this.storyWait(60);
        this.renderer.refresh();
      },
      showMessage:async(text:string)=>this.dialogue.show({text}),
      beginBattleTransition:async()=>this.onChange(),
      acceptPreappliedScenarioSetup:(opcode)=>{
        if(this.scenarioId===0&&!this.storyMode)return false;
        this.preexecutedSetupCommands.push(opcode);
        return true;
      },
      applyScenarioCommand:()=>this.scenarioId!==0||this.storyMode,
      clearInterpreterTable:()=>this.interpreterTable,
      applyMapSceneCommand:(command)=>{
        this.mapSceneCommands.push(command);
        return true;
      },
      createStoryActor:(unitId,x,y)=>{
        const records=nativeStoryActorRecords(this.state.memory);
        const slot=nativeCreateStoryActor(records,unitId,x,y);
        if(slot===0xff)return true;
        const characterAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
        const character={bytes:this.state.memory.bytes.subarray(
          characterAddress-this.state.memory.base,
          characterAddress-this.state.memory.base+NATIVE_CHARACTER_SIZE
        )};
        const common=this.nativeCommonRecord;
        if(!common)return false;
        if(this.dialogue.skipsPresentation())return true;
        const portraitIndex=nativePortraitIndex(character,common);
        return this.renderer.setStoryActor(
          slot,unitId,portraitIndex,x,y+0x28
        );
      },
      moveStoryActor:async(unitId,x,y)=>{
        if(this.dialogue.skipsPresentation())return true;
        const steps=nativeMoveStoryActor(
          nativeStoryActorRecords(this.state.memory),unitId,x,y
        );
        if(!steps.length)return true;
        return this.renderer.animateStoryActor(steps);
      },
      drawStoryActorText:async(text,first,second,third)=>{
        if(this.dialogue.skipsPresentation())return true;
        this.renderer.showStoryText(decodeEexText(text),first,second);
        if(third!==0){
          const speed=this.nativeSettings().messageSpeed;
          await this.storyWait(speed===0?5:speed===1?10:20);
        }
        return true;
      },
      effectDispatchTable:()=>({
        table:this.nativeEffectTable,
        resourceDefinitions:NATIVE_EFFECT_RESOURCE_DEFINITIONS,
        commit:()=>{
          this.renderer.refresh();
          this.onChange();
        }
      }),
      applyItemSlotCommand:(command)=>this.applyNativeItemSlotCommand(command),
      applyCharacterFlagCommand:(command)=>{
        nativeEexCharacterStateCommand(command.unitId,command.field,command.value,{
          call:(address,...args)=>{
            const id=args[0]??command.unitId;
            const characterAddress=NATIVE_CHARACTER_BASE+id*NATIVE_CHARACTER_SIZE;
            if(address==='41a190'){
              return this.state.memory.readU8(characterAddress+0x2a)===0?1:0;
            }
            if(address==='40e030'){
              const offset=characterAddress+0x2e+(args[1]??0)*3;
              return this.state.memory.readU8(offset)
                |(this.state.memory.readU8(offset+1)<<8)
                |(this.state.memory.readU8(offset+2)<<16);
            }
            if(address==='407dc4'){
              const offset=characterAddress+0x2e+(args[1]??0)*3;
              this.state.memory.writeBytes(offset,Uint8Array.of(0xff,0xff,0xff));
              return 0;
            }
            if(address==='40d910'){
              const packed=args[1]??0;
              const common=this.nativeCommonRecord;
              if(common){
                for(let index=0;index<200;index++){
                  if(common.bytes[0x13+index*3]!==0xff)continue;
                  nativeWriteEquipmentTriplet(
                    common,index,packed&255,(packed>>>8)&255,(packed>>>16)&255
                  );
                  break;
                }
              }
              return 0;
            }
            if(address==='40dfb0'){
              this.state.memory.writeU8(characterAddress+0x2a,args[1]??0);
              return 0;
            }
            if(address==='40c14f'){
              const levels:number[]=[];
              for(let candidate=0;candidate<0x1a;candidate++){
                const address=NATIVE_CHARACTER_BASE+candidate*NATIVE_CHARACTER_SIZE;
                if(this.state.memory.readU8(address+0x2a)!==0)continue;
                levels.push(this.state.memory.readU8(address+0x2c));
              }
              levels.sort((a,b)=>b-a);
              const selected=levels.slice(0,15);
              return selected.length===0?1:Math.max(
                1,Math.floor(selected.reduce((sum,value)=>sum+value,0)/selected.length)
              );
            }
            if(address==='47fa89'){
              return nativeClampAdd(args[0]??0,args[1]??0,args[2]??0)&255;
            }
            if(address==='47fa9e'){
              return nativeClampDifference(args[0]??0,args[1]??0)&255;
            }
            if(address==='406610'){
              return this.state.memory.readU8(characterAddress+0x2b);
            }
            if(address==='40e010'){
              this.state.memory.writeU8(characterAddress+0x2c,args[1]??0);
              return 0;
            }
            if(address==='4073b8'){
              this.incrementNativeUnitLevels(id,args[1]??0);
              return 0;
            }
            if(address==='40dff0'){
              this.state.memory.writeU8(characterAddress+0x2b,args[1]??0);
              const unit=this.unitByUnitId(id);
              if(unit)unit.classId=args[1]??0;
              return 0;
            }
            return 0;
          }
        });
        const unit=this.unitByUnitId(command.unitId);
        if(unit)this.refreshNativeUnitAttributes(unit);
        this.renderer.refresh();
        return true;
      },
      setCharacterByteValue:(unitId,value)=>{
        if(unitId>=0x200)return false;
        this.state.memory.writeU8(
          NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+2,value
        );
        return true;
      },
      setScenarioText:(text)=>{this.scenarioText=text;},
      setRenderMode:(mode)=>{this.renderMode=mode&0xffff;},
      applyRenderMode:(mode)=>{this.renderMode=nativeEexRenderModeCommand(mode,this.renderMode);},
      applyScenarioConfigCommand:(mode,operation,value)=>{
        const initial:NativeConfigState={
          money:this.money,byte6:this.nativeConfigByte6,byte12:this.nativeConfigByte12
        };
        const result=nativeEexScenarioConfigCommand(mode,operation,value,initial);
        this.money=result.state.money;
        this.nativeConfigByte6=result.state.byte6;
        this.nativeConfigByte12=result.state.byte12;
        this.onChange();
        return true;
      },
      applyPartySelectionCommand:(values)=>{
        const records=this.state.units
          .filter(unit=>unit.slot<35)
          .map(unit=>({identity:unit.unitId,available:true}));
        const byIdentity=new Array<NativePartyRecord|undefined>(512);
        for(const record of records)byIdentity[record.identity]=record;
        const result=nativeEexPartySelectionCommand(
          values,this.nativePartyLimit,byIdentity,
          (candidates,_required,limit)=>candidates.slice(0,limit)
        );
        if(result.status===5)return true;
        this.partySelection=result.selection;
        if(result.selection)this.nativePartyLimit=result.selection.limit;
        this.onChange();
        return true;
      },
      applyPartySetupCommand:(command)=>{
        this.partySetup={...command,forced:[...command.forced],excluded:[...command.excluded]};
        this.nativePartyLimit=command.limit;
        const selection=nativeSelectParty(
          command.forced,command.excluded,command.limit,
          this.nativePartySetupRecords(),()=>[]
        );
        this.partySelection=selection;
        this.partySetupState=selection.requiredChoice
          ?nativeInitializePartySetup(
            nativeCreatePartySetupState(),
            selection.candidates,selection.required,selection.limit
          )
          :undefined;
        if(!selection.requiredChoice)this.writeNativePartyIdentityTable(
          selection.selected
        );
        this.nativePartySetupVisible=command.mode!==0&&selection.requiredChoice;
        this.onChange();
        return true;
      },
      applyLevelGrowthCommand:(unitId,levels)=>{
        if(unitId>=0x200)return false;
        const characterAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
        const classId=this.state.memory.readU8(characterAddress+0x2b);
        const record:NativeGrowthRecord={
          level:this.state.memory.readU8(characterAddress+0x2c),
          experience:this.state.memory.readU8(characterAddress+0x2d),
          stats:[
            ...Array.from({length:5},(_,index)=>
              this.state.memory.readU8(characterAddress+0x15+index)
            ),
            this.state.memory.readU32(characterAddress+0x1c),
            this.state.memory.readU8(characterAddress+0x20)
          ],
          rankBases:Array.from({length:5},(_,index)=>
            this.state.memory.readU8(characterAddress+0x21+index)
          ),
          classGrowth:nativeClassGrowth(classId)
        };
        const unit=this.unitByUnitId(unitId);
        const slots=unit?.equipmentSlots??[];
        const oldMaxHp=nativeCharacterMaxHp(
          record.stats[5],nativeEquipmentAttributeTotal(slots,equipmentAttributes,5)
        );
        const oldMaxMp=nativeCharacterMaxMp(
          record.stats[6],nativeEquipmentAttributeTotal(slots,equipmentAttributes,6)
        );
        nativeIncrementUnitLevels(record,levels);
        for(let index=0;index<5;index++){
          this.state.memory.writeU8(characterAddress+0x15+index,record.stats[index]);
        }
        this.state.memory.writeU32(characterAddress+0x1c,record.stats[5]);
        this.state.memory.writeU8(characterAddress+0x20,record.stats[6]);
        this.state.memory.writeU8(characterAddress+0x2c,record.level);
        this.state.memory.writeU8(characterAddress+0x2d,record.experience);
        if(unit){
          const actorAddress=0x004b2c50+unit.slot*0x24;
          const newMaxHp=nativeCharacterMaxHp(
            record.stats[5],nativeEquipmentAttributeTotal(slots,equipmentAttributes,5)
          );
          const newMaxMp=nativeCharacterMaxMp(
            record.stats[6],nativeEquipmentAttributeTotal(slots,equipmentAttributes,6)
          );
          if(this.state.memory.readU32(actorAddress+0x10)===oldMaxHp){
            this.state.memory.writeU32(actorAddress+0x10,newMaxHp);
            unit.maxHp=newMaxHp;
          }
          if(this.state.memory.readU32(actorAddress+0x14)===oldMaxMp){
            this.state.memory.writeU32(actorAddress+0x14,newMaxMp);
            unit.maxMp=newMaxMp;
          }
          const attributes=nativeBattleAttributes(
            record.stats.slice(0,5),
            [
              unit.nativeStateBytes.byte18,unit.nativeStateBytes.byte19,
              unit.nativeStateBytes.byte1a,unit.nativeStateBytes.byte1b,
              unit.nativeStateBytes.byte1c
            ],
            slots,equipmentAttributes
          );
          unit.attack=attributes.attack;
          unit.defense=attributes.defense;
          unit.agility=attributes.agility;
          unit.luck=attributes.luck;
          unit.spirit=attributes.spirit;
          unit.nativeLevel=record.level;
          this.renderer.refresh();
          this.onChange();
        }
        return true;
      },
      setActorVisibilityByUnitId:(unitId,visible)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        unit.hidden=!visible;
        this.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x20,visible?1:0);
        this.renderer.refresh();
        this.onChange();
      },
      selectActor:(unitId)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        this.selected=unit;
        this.showUnitSelection(unit);
        this.onChange();
      },
      applyUiParameter:(value)=>{this.nativeUiParameter=value;this.onChange();},
      setActorStatusByUnitId:(unitId,status)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,status);
        this.renderer.refresh();
        this.onChange();
      },
      setConfigByte:(index,value)=>{this.configBytes.set(index,value);this.onChange();},
      setConfigText:(index,text)=>{this.configTexts.set(index,text);this.onChange();},
      flushPresentation:()=>this.renderer.refresh(),
      setMenuCursor:(x,y)=>{this.menuCursor={x,y};this.onChange();},
      cleanupDefeatedActors:()=>{
        const slots=nativeSelectBattleCleanupActors(this.state.units.map(unit=>({
          slot:unit.slot,
          statusClass:this.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c),
          state10:this.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x10)
        })));
        for(const slot of slots){
          const unit=this.state.units.find(row=>row.slot===slot);
          if(!unit)continue;
          unit.hp=0;unit.hidden=true;
          const address=0x004b2c50+slot*0x24;
          this.state.memory.writeU8(address+0x0c,3);
          this.state.memory.writeU8(address+0x1e,0);
          this.state.memory.writeU32(address+0x20,0);
        }
        this.renderer.refresh();
        this.onChange();
      },
      clearBattleFlag10:()=>{this.nativeBattleFlag10=false;},
      setScriptMode:(value)=>{this.scriptMode=value;},
      duelCommand:async(command:NativeDuelCommand)=>{
        if(command.kind==='begin'){this.duelPair=[command.first,command.second];return;}
        if(command.kind==='end'){this.duelPair=[0xffff,0xffff];return;}
        if(command.kind==='select'||command.kind==='step'
          ||command.kind==='pose'||command.kind==='control'){
          await this.storyWait(4);
          return;
        }
        if(command.kind!=='line')return;
        const unitId=command.pane===0?this.duelPair[0]:this.duelPair[1];
        const unit=this.unitByUnitId(unitId);
        const terminator=command.text.indexOf(0);
        await this.dialogue.show({
          speakerToken:unit?.name,
          text:new TextDecoder('gbk').decode(
            terminator<0?command.text:command.text.subarray(0,terminator)
          )
        });
      },
      fadeTransition:async()=>this.storyWait(10),
      setScriptFlag:(index:number,value:number)=>{this.scriptFlags[index]=value;},
      setEexChoice:(choice:number)=>{this.lastEexChoice=choice&0xff;},
      wait:async(ticks:number)=>this.waitTicks(ticks)
    };
  }

  private async runAiSide(side:'ally'|'enemy'){
    this.currentSide=side;
    this.onChange();
    const turnActors=this.state.units.map(unit=>({
      slot:unit.slot,unitId:unit.unitId,hp:unit.hp,maxHp:unit.maxHp,classId:unit.classId,
      attackMode:unit.attackMode,actorFlags:unit.actorFlags,nativeHidden:unit.hidden,
      nativeUnitByte2b:unit.nativeUnitByte2b,
      statusClass:this.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c),
      occupancyMarker:this.state.occupancy[unit.y*this.state.width+unit.x]??255
    }));
    const order=nativeAiActionOrder(turnActors);
    const slotOrder=nativeAiPhaseOrder(turnActors,side==='enemy'?1:0,order);
    const actors=slotOrder.map(slot=>this.state.units.find(unit=>unit.slot===slot))
      .filter((unit):unit is S00UnitView=>Boolean(unit&&unit.side===side));
    for(const actor of actors){
      this.selected=actor;
      this.showUnitSelection(actor,'ai');
      this.onChange();
      await this.waitTicks(4);
      const candidates=nativeAiCandidates(
        {id:this.unitId(actor),side:actor.side,hp:actor.hp,x:actor.x,y:actor.y,nativeHidden:actor.hidden},
        this.state.units.filter(unit=>!unit.hidden&&unit.hp>0).map(unit=>({
          id:this.unitId(unit),side:unit.side,hp:unit.hp,x:unit.x,y:unit.y,nativeHidden:unit.hidden
        })),
        this.state.width,this.state.height
      );
      if(!candidates.length)continue;
      const views=new Map(candidates.map(candidate=>[candidate.id,this.state.units.find(unit=>this.unitId(unit)===candidate.id)!]));
      const plan=this.chooseAiAction(actor,candidates.map(candidate=>views.get(candidate.id)!));
      if(!plan)continue;
      if(plan.path.length)await this.animateNativeMove(actor,plan.path);
      this.showUnitSelection(actor,'ai');
      await this.waitTicks(2);
      const attackTarget=plan.target;
      const range=nativeAttackRange(this.costActor(actor),itemCategories,classRanges);
      if(!nativeInAttackRange(this.costActor(actor),attackTarget,range,targetShapes.shapes))continue;
      await this.runNativeAttackRounds(actor,attackTarget);
      actor.acted=true;actor.actorFlags=(actor.actorFlags|6)&255;
      this.state.memory.writeU8(
        S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0d,actor.actorFlags
      );
      this.renderer.refresh();this.onChange();
      if(this.scenarioId===0&&!this.testArena){
        await this.runS00DeathEvents();
        if(this.s00VictoryReady()&&!this.battleEnded){
          await this.runS00Victory();
          return;
        }
        if(this.s00DefeatReady()){
          await this.runS00Defeat();
          return;
        }
      }
    }
    this.selected=undefined;
    this.reach=undefined;
    this.renderer.setSelection(undefined);
    this.onChange();
  }

  private async animateNativeMove(unit:S00UnitView,path:number[]){
    await this.renderer.animatePath(unit,path,(nextX,nextY)=>{
      this.writeActorPosition(unit,nextX,nextY,unit.direction);
      const terrain=this.state.terrain[nextY*this.state.width+nextX];
      const soundId=nativeMovementSound(nativeMovementType(unit.classId),terrain);
      if(soundId!==undefined)this.sound.playWrapper(soundId);
    });
  }

  private chooseAiAction(actor:S00UnitView,candidates:S00UnitView[]){
    const costs=this.costsFor(actor),actors=s00CostActors(this.state),baseActor=this.costActor(actor);
    const occupied=new Set(this.state.units.filter(unit=>unit!==actor&&unit.hp>0&&!unit.hidden)
      .map(unit=>`${unit.x},${unit.y}`));
    let maximum=0,target=255,kind=255,position:[number,number]=[255,255];
    let choice:{target:S00UnitView;x:number;y:number;path:number[]}|undefined;
    for(let index=0;index<costs.length;index++){
      if(costs[index]===255)continue;
      const x=index%this.state.width,y=Math.floor(index/this.state.width);
      if(occupied.has(`${x},${y}`))continue;
      const candidateActor={...baseActor,x,y};
      const range=nativeAttackRange(candidateActor,itemCategories,classRanges);
      const scoreBySlot=new Map<number,number>();
      const candidateSlots:number[]=[];
      for(const candidate of candidates){
        if(candidate.hp<=0||!nativeInAttackRange(
          candidateActor,{...this.costActor(candidate)},range,targetShapes.shapes
        ))continue;
        candidateSlots.push(candidate.slot);
        scoreBySlot.set(candidate.slot,nativeAiOrdinaryAttackScore({
          currentHp:candidate.hp,maxHp:candidate.maxHp,
          predictedDamage:nativeOrdinaryDamage(this.combatActor(actor),this.combatActor(candidate),itemCategories),
          attackerMode:actor.attackMode,targetFlags:candidate.statusFlags,
          targetIdentity:candidate.unitId,targetSlot:candidate.slot,
          leaderMatch:false,covered:false,sameSide:false,candidateRisk:false
        }));
      }
      const selected=selectNativeAiCandidate(candidateSlots,slot=>scoreBySlot.get(slot)??0);
      const attackScore=selected.score;
      const bestTarget=candidates.find(candidate=>candidate.slot===selected.target);
      if(!bestTarget)continue;
      const occupancyMarker=this.state.occupancy[index]??255;
      const terrainScore=nativeAiTerrainScore(occupancyMarker,this.aiAdaptationAt(actor,x,y));
      const aggregate=nativeAggregateAiCellScore({
        baseScore:0,attackScore,effectScore:0,terrainScore,
        sameCell:actor.x===x&&actor.y===y,disabled:(actor.actorFlags&0x80)!==0,
        actionMode:actor.attackMode,effectBlocked:true,occupied:occupancyMarker,
        excluded:false,currentMaximum:maximum,attackTarget:bestTarget.slot,effectTarget:255,
        effectKind:255,currentTarget:target,currentKind:kind,currentPosition:position
      },[x,y]);
      maximum=aggregate.maximum;target=aggregate.target;kind=aggregate.kind;position=aggregate.position;
      if(!aggregate.updated)continue;
      const path=nativeMovementPath(
        this.state.width,this.state.height,costs,actors,baseActor,x,y,itemCategories
      );
      if(path.length||(x===actor.x&&y===actor.y))choice={target:bestTarget,x,y,path};
    }
    if(!choice)return undefined;
    const consumed=nativeConsumeAiActionResult({
      active:true,actorFlag0x80:(actor.actorFlags&0x80)!==0,
      actorFlag0x04:(actor.actorFlags&4)!==0,actorFlag0x08:(actor.actorFlags&8)!==0,
      actorFlag0x02:(actor.actorFlags&2)!==0,
      actionMode:actor.attackMode,resultKind:0xff,resultTarget:choice.target.slot
    });
    return consumed.processTargets&&consumed.action==='attack'?choice:undefined;
  }

  private aiAdaptationAt(actor:S00UnitView,x:number,y:number){
    const movementKind=nativeMovementType(actor.classId);
    const terrain=this.state.terrain[y*this.state.width+x];
    const raw=terrainMovement.find(row=>row.movementType===movementKind)?.adaptation?.[terrain]??0;
    return raw===255?0:raw;
  }

  private unitByUnitId(unitId:number){
    return this.state.units.find(unit=>unit.unitId===unitId);
  }

  private scenarioSignalActors():NativeScenarioSignalActor[]{
    return this.state.units.map(unit=>{
      const address=0x004b2c50+unit.slot*0x24;
      const rawFaction=this.state.memory.readU8(address+5);
      return {
        slot:unit.slot,unitId:unit.unitId,
        statusClass:this.state.memory.readU8(address+0x0c),
        faction:rawFaction<4?rawFaction:0,x:unit.x,y:unit.y
      };
    });
  }

  private nativeEexSignal(kind:'victory'|'defeat'){
    const actors=this.scenarioSignalActors();
    const unitId=kind==='victory'?this.scenarioLookup.victoryUnitId:
      this.scenarioLookup.defeatUnitId;
    const scenarioMatch=unitId===undefined?()=>false:(id:number)=>id===unitId;
    return kind==='victory'?nativeEexVictorySignal(actors,0,scenarioMatch):
      nativeEexDefeatSignal(actors,0,scenarioMatch);
  }

  private async runScenarioEndSignals(){
    const config=readNativeScenarioConfig(this.battleScript!);
    const branches=parseEexBranches(this.battleScript!);
    const candidates:[number[],'victory'|'defeat'][]=[
      [config.victorySignalBranches,'victory'],
      [config.defeatSignalBranches,'defeat']
    ];
    const host=this.eexEventHost();
    for(const [branchNumbers,result] of candidates){
      for(const branchNumber of branchNumbers){
        const branch=branches.find(row=>row.segment===1&&row.branch===branchNumber);
        if(!branch)continue;
        const program=parseEexBranchProgram(this.battleScript!,branch);
        if(!program.predicates.every(predicate=>predicate.opcode===0||host.evaluate(predicate)))continue;
        this.battleResult=result;
        const execution=await runEexProgram(program.body,host);
        this.lastUnsupported=execution.unsupported;
        if(!this.battleEnded)this.battleEnded=true;
        this.renderer.refresh();
        this.onChange();
        return true;
      }
    }
    return false;
  }

  private async runScenarioTurnEvents(){
    const config=readNativeScenarioConfig(this.battleScript!);
    const signalBranches=new Set([
      ...config.victorySignalBranches,...config.defeatSignalBranches
    ]);
    const branches=parseEexBranches(this.battleScript!)
      .filter(row=>row.segment===1&&!signalBranches.has(row.branch));
    const host=this.eexEventHost();
    for(const branch of branches){
      if(this.executedScenarioBranches.has(branch.branch))continue;
      const program=parseEexBranchProgram(this.battleScript!,branch);
      let supported=true,matched=true;
      for(const predicate of program.predicates){
        if(predicate.opcode===0)continue;
        try{
          if(!host.evaluate(predicate)){matched=false;break;}
        }catch{
          this.scenarioEventUnsupported.push(predicate.opcode);
          supported=false;
          break;
        }
      }
      if(!supported||!matched)continue;
      this.executedScenarioBranches.add(branch.branch);
      const execution=await runEexProgram(program.body,host);
      this.lastUnsupported.push(...execution.unsupported);
      if(this.battleEnded)return true;
    }
    return false;
  }

  private s00VictoryReady(){
    const bosses=this.state.units.filter(unit=>unit.unitId===146||unit.unitId===147);
    return bosses.length===2&&bosses.every(unit=>unit.hp<=0);
  }

  private s00DefeatReady(){
    const leader=this.state.units.find(unit=>unit.unitId===0);
    return !leader||leader.hp<=0;
  }

  private async runS00Victory(){
    const wasBusy=this.busy;
    this.busy=true;
    this.clearNativeSelection();
    try{
      const branch=parseEexBranches(this.battleScript!).find(row=>row.segment===1&&row.branch===9);
      if(!branch)throw new Error('S00 victory branch is missing');
      const result=await runEexProgram(parseEexBranchProgram(this.battleScript!,branch).body,this.eexEventHost());
      this.lastUnsupported=result.unsupported;
      this.battleEnded=true;
      this.battleResult='victory';
    }finally{
      this.busy=wasBusy;
      this.renderer.refresh();
      this.onChange();
    }
  }

  private async runS00Defeat(){
    const wasBusy=this.busy;
    this.busy=true;
    this.clearNativeSelection();
    try{
      const branch=parseEexBranches(this.battleScript!).find(row=>row.segment===1&&row.branch===17);
      if(!branch)throw new Error('S00 defeat branch is missing');
      const result=await runEexProgram(parseEexBranchProgram(this.battleScript!,branch).body,this.eexEventHost());
      this.lastUnsupported=result.unsupported;
      this.battleEnded=true;
      this.battleResult='defeat';
    }finally{
      this.busy=wasBusy;
      this.renderer.refresh();
      this.onChange();
    }
  }

  private async runS00DeathEvents(){
    const events=readNativeScenarioConfig(this.battleScript!).deathBranches;
    const flags=new Map([[146,50],[147,51],[32,52],[3,53],[33,54],[234,55]]);
    for(const {unitId,branch:branchNumber} of events){
      const flag=flags.get(unitId);
      if(flag===undefined)throw new Error(`Missing S00 death flag for unit ${unitId}`);
      if(this.battleEnded||this.scriptFlags[flag]===1)continue;
      const unit=this.unitByUnitId(unitId);
      if(!unit||unit.hp>0)continue;
      const wasBusy=this.busy;
      this.busy=true;
      try{
        const branch=parseEexBranches(this.battleScript!).find(row=>row.segment===1&&row.branch===branchNumber);
        if(!branch)throw new Error(`S00 death branch ${branchNumber} is missing`);
        const result=await runEexProgram(parseEexBranchProgram(this.battleScript!,branch).body,this.eexEventHost());
        this.lastUnsupported=result.unsupported;
      }finally{
        this.busy=wasBusy;
        this.renderer.refresh();
        this.onChange();
      }
    }
  }

  private eexActor(unit:S00UnitView):NativeEexActor{
    return {
      slot:unit.slot,unitId:unit.unitId,x:unit.x,y:unit.y,direction:unit.direction,
      statusFlags:unit.statusFlags,nativeModifiers:unit.nativeModifiers
    };
  }

  private waitTicks(ticks:number){
    return new Promise<void>(resolve=>setTimeout(resolve,Math.max(0,nativeDeadline(performance.now(),ticks)-performance.now())));
  }

  private storyWait(ticks:number){
    return this.dialogue.skipsPresentation()?Promise.resolve():this.waitTicks(ticks);
  }

  private costsFor(unit:S00UnitView){
    const actors=s00CostActors(this.state);
    const actor=this.costActor(unit);
    return nativeMovementCosts({
      width:this.state.width,height:this.state.height,terrain:this.state.terrain,
      actors,actor,items:itemCategories,terrainTable:terrainMovement,classTable:classMovement
    });
  }

  private costActor(unit:S00UnitView):CostActor{
    return {
      slot:unit.slot,x:unit.x,y:unit.y,classId:unit.classId,statusFlags:unit.statusFlags,
      movementTier:unit.movementTier,equipmentSlots:unit.equipmentSlots
    };
  }

  private combatActor(unit:S00UnitView):ExchangeActor{
    const movementKind=nativeMovementType(unit.classId);
    const terrain=this.state.terrain[unit.y*this.state.width+unit.x];
    const rawAdaptation=terrainMovement.find(row=>row.movementType===movementKind)?.adaptation?.[terrain]??0;
    return {
      id:this.unitId(unit),slot:unit.slot,x:unit.x,y:unit.y,
      hp:unit.hp,mp:unit.mp,actorFlags:unit.actorFlags,
      statusFlags:unit.statusFlags,attack:unit.attack,defense:unit.defense,agility:unit.agility,
      luck:unit.luck,adaptation:rawAdaptation===255?0:rawAdaptation,nativeLevel:unit.nativeLevel,
      classId:unit.classId,equipmentSlots:unit.equipmentSlots
    };
  }

  private actorRecord(unit:S00UnitView):NativeRecord{
    const offset=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE-this.state.memory.base;
    return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
  }

  private createNativeAttackContext(attacker:S00UnitView,defender:S00UnitView){
    const context={bytes:new Uint8Array(0x614)};
    let plusValue=0,hasPlus=false;
    for(const [slot,equipment] of attacker.equipmentSlots.entries()){
      const item=itemCategories.find(row=>row.id===equipment.itemId);
      if(!item)continue;
      if(slot<2&&item.categoryByte<0x12&&(item.categoryByte&1)===1
        &&item.equipmentEffectCategory===0x2b){
        plusValue=item.secondaryValue;hasPlus=true;
      }else if(slot===2&&item.categoryByte===0x2b){
        plusValue=item.baseValue;hasPlus=true;
      }
    }
    const targetShape=nativeAttackTargetShape(attacker.nativeUnitByte2b,hasPlus,plusValue);
    nativeInitializeAttackContext(context,attacker.slot,defender.slot,{
      unitIdForSlot:slot=>this.state.units.find(unit=>unit.slot===slot)?.unitId??0xffff,
      classByteForUnit:()=>targetShape,
      defenderPosition:slot=>{
        const unit=this.state.units.find(row=>row.slot===slot);
        return {x:unit?.x??0xff,y:unit?.y??0xff};
      },
      fillTargetList:(attackerSlot,targetSlot,shape,output)=>{
        output[0]=targetSlot;
        if(output.length>1)output[1]=0xff;
        const slots=nativeActorRangeTargetSlots({
          actorSlot:attackerSlot,targetSlot,shape,relation:0,
          occupants:this.state.units.filter(unit=>!unit.hidden&&unit.hp>0).map(unit=>({
            slot:unit.slot,x:unit.x,y:unit.y,hp:unit.hp,nativeHidden:unit.hidden
          })),
          width:this.state.width,height:this.state.height
        });
        let cursor=1;
        for(const slot of slots){
          if(slot===targetSlot||cursor>=output.length-1)continue;
          output[cursor++]=slot;
        }
        output[cursor]=0xff;
      },
      isFriendly:slot=>slot<35,
      selectCurrentUnit:()=>{}
    });
    this.generateNativeAttackResults(context,attacker,defender);
    return context;
  }

  private generateNativeAttackResults(
    context:{bytes:Uint8Array},
    attacker:S00UnitView,
    defender:S00UnitView,
    runtimeCounter=this.nativeAttackTailCounter
  ){
    nativeGenerateAttackResults(context,{
      runtimeCounter,
      chance:percent=>this.rng.chance(percent),
      call:(address,...args)=>{
        const slot=args[0]??defender.slot;
        const unit=this.state.units.find(row=>row.slot===slot)??defender;
        if(address==='45f670')return unit.unitId;
        if(address==='43bc4b'){
          return nativeOrdinaryStrike(
            this.combatActor(attacker),this.combatActor(unit),itemCategories,this.rng,
            (args[3]??0)!==0
          );
        }
        if(address==='472c90')return unit.hp;
        if(address==='472840')return unit.mp;
        if(address==='405d69')return nativeAttackFollowupChance(
          attacker.agility,unit.agility,
          nativeHasEquipmentCategory(attacker.equipmentSlots,itemCategories,0x29)
        );
        if(address==='407a09'){
          return nativeHasEquipmentCategory(unit.equipmentSlots,itemCategories,args[2]&255)?1:0;
        }
        if(address==='40379b'){
          return nativeUnitExperienceAward({
            enabled:true,attackerLevel:attacker.nativeLevel,defenderLevel:unit.nativeLevel,
            hpDamage:Math.min(unit.hp,context.bytes[0x84]),defenderHp:unit.hp,multiplier:10
          });
        }
        if(address==='40397d'){
          return nativeWeaponExperienceAward(
            true,attacker.nativeLevel,unit.nativeLevel,context.bytes[0x84],0,10,0
          );
        }
        if(address==='403a85'){
          return nativeArmorExperienceAward(
            attacker.nativeLevel,unit.nativeLevel,context.bytes[0x84],0,10,unit.classByte5
          );
        }
        return 0;
      }
    });
  }

  private writebackNativeAttack(
    context:{bytes:Uint8Array},
    attacker:S00UnitView,
    defender:S00UnitView
  ){
    nativeWritebackAttackResults(context,{
      runtimeCounter:0,
      chance:percent=>this.rng.chance(percent),
      call:(address,...args)=>{
        const slot=args[0]??defender.slot;
        const unit=this.state.units.find(row=>row.slot===slot)??defender;
        if(address==='472c90')return unit.hp;
        if(address==='472840')return unit.mp;
        if(address==='407a09'){
          return nativeHasEquipmentCategory(unit.equipmentSlots,itemCategories,args[2]&255)?1:0;
        }
        if(address==='406610')return unit.nativeUnitByte2b;
        if(address==='4066c0'){
          unit.statusFlags=(unit.statusFlags|(args[1]??0))&255;
          this.state.memory.writeU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x1e,unit.statusFlags);
          return unit.statusFlags;
        }
        if(address==='406690'){
          unit.statusFlags=(unit.statusFlags&~(args[1]??0))&255;
          this.state.memory.writeU8(S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x1e,unit.statusFlags);
          return unit.statusFlags;
        }
        if(address==='43f6cd'){
          unit.hp=nativeClampActorHp(this.actorRecord(unit),unit.maxHp,args[2]??0);
          return unit.hp;
        }
        if(address==='43f70e'){
          unit.mp=nativeClampActorMp(this.actorRecord(unit),unit.maxMp,args[2]??0);
          return unit.mp;
        }
        if(address==='43ff54')return unit.classByte5===0?1:0;
        return 0;
      }
    });
    void attacker;
  }

  private async runNativeAttackRounds(attacker:S00UnitView,defender:S00UnitView){
    const context=this.createNativeAttackContext(attacker,defender);
    for(;;){
      const direction=nativeFacingBetween(attacker,defender,false);
      this.writeActorDirection(attacker,direction);
      await this.renderer.followActor(
        attacker.x,attacker.y,defender.x,defender.y
      );
      const hpDamage=(
        context.bytes[0x84]|(context.bytes[0x85]<<8)|
        (context.bytes[0x86]<<16)|(context.bytes[0x87]<<24)
      )>>>0;
      const mpDamage=(
        context.bytes[0x254]|(context.bytes[0x255]<<8)|
        (context.bytes[0x256]<<16)|(context.bytes[0x257]<<24)
      )>>>0;
      const resultFlag=(
        context.bytes[0x604]|(context.bytes[0x605]<<8)|
        (context.bytes[0x606]<<16)|(context.bytes[0x607]<<24)
      )>>>0;
      const additionalTargets:Array<{
        unit:S00UnitView;hpDamage:number;mpDamage:number;direction:number;
      }>=[];
      for(let index=1;context.bytes[0x10+index]!==0xff&&index<0x74;index++){
        const slot=context.bytes[0x10+index];
        const unit=this.state.units.find(candidate=>candidate.slot===slot);
        if(!unit)continue;
        const hpOffset=0x84+index*4,mpOffset=0x254+index*4;
        additionalTargets.push({
          unit,
          hpDamage:(
            context.bytes[hpOffset]|(context.bytes[hpOffset+1]<<8)|
            (context.bytes[hpOffset+2]<<16)|(context.bytes[hpOffset+3]<<24)
          )>>>0,
          mpDamage:(
            context.bytes[mpOffset]|(context.bytes[mpOffset+1]<<8)|
            (context.bytes[mpOffset+2]<<16)|(context.bytes[mpOffset+3]<<24)
          )>>>0,
          direction:nativeFacingBetween(unit,attacker,false)
        });
      }
      await this.renderer.playAttack(
        attacker,direction,defender,hpDamage,mpDamage,resultFlag,
        id=>this.sound.playWrapper(id),additionalTargets
      );
      await this.renderer.showDamageText(
        defender,hpDamage,mpDamage,defender.hp,defender.mp
      );
      this.writebackNativeAttack(context,attacker,defender);
      this.restoreTestArenaHp(defender);
      await this.presentDefeatedAttackTargets(context);
      if(defender.hp<=0)break;
      const repeat=nativeDecideAttackRepeat(context,{
        runtimeMode:0,
        repeatPercent:()=>nativeAttackRepeatChance(attacker.agility,defender.agility),
        chance:percent=>this.rng.chance(percent)
      });
      if(!repeat||context.bytes[0x608]>=1)break;
      context.bytes[0x608]=(context.bytes[0x608]+1)&0xff;
      this.generateNativeAttackResults(context,attacker,defender);
    }
    await this.runNativeAttackTail(context,attacker,defender);
  }

  private async runNativeAttackTail(
    context:{bytes:Uint8Array},attacker:S00UnitView,defender:S00UnitView
  ){
    const session=this;
    await nativeRunAttackTail(context,{
      get runtimeCounter(){return session.nativeAttackTailCounter;},
      set runtimeCounter(value:number){session.nativeAttackTailCounter=value;},
      actorPosition:(slot)=>{
        const unit=this.state.units.find(candidate=>candidate.slot===slot);
        return {x:unit?.x??0xff,y:unit?.y??0xff};
      },
      storeTargetSlot:(_slot)=>{},
      call:(address,...args)=>{
        if(address==='45f670'){
          return this.state.units.find(unit=>unit.slot===(args[0]&255))?.unitId??0xffff;
        }
        if(address==='407a09'){
          const unit=this.unitByUnitId(args[0]&0xffff);
          return unit?nativeHasEquipmentCategory(
            unit.equipmentSlots,itemCategories,args[2]&255
          )?1:0:0;
        }
        if(address==='43f8be'){
          const unit=this.state.units.find(candidate=>candidate.slot===(args[0]&255));
          return unit?nativeAttackRange(this.costActor(unit),itemCategories,classRanges):0xff;
        }
        if(address==='472c90'){
          return this.state.units.find(unit=>unit.slot===(args[0]&255))?.hp??0;
        }
        if(address==='4066e0'){
          const unit=this.state.units.find(candidate=>candidate.slot===(args[0]&255));
          return (unit?.statusFlags??0)&(args[1]??0);
        }
        if(address==='436586'){
          const counterUnit=this.state.units.find(
            candidate=>candidate.slot===(args[0]&255)
          );
          if(!counterUnit)return 0xff;
          return nativeInAttackRange(
            this.costActor(counterUnit),this.costActor(attacker),
            args[2]&255,targetShapes.shapes
          )?attacker.slot:0xff;
        }
        if(address==='435829'){
          const source=this.state.units.find(
            candidate=>candidate.slot===(args[0]&255)
          );
          const target=this.state.units.find(
            candidate=>candidate.slot===(args[1]&255)
          );
          if(source&&target&&args[1]!==0xff){
            this.writeActorDirection(
              source,nativeFacingBetween(source,target,false)
            );
          }
          return 0;
        }
        return 0;
      },
      runAttack:async(_context,defenderSlot,attackerSlot)=>{
        const counterAttacker=this.state.units.find(
          unit=>unit.slot===(defenderSlot&255)
        );
        const counterTarget=this.state.units.find(
          unit=>unit.slot===(attackerSlot&255)
        );
        if(counterAttacker&&counterTarget){
          await this.runNativeAttackRounds(counterAttacker,counterTarget);
        }
      }
    });
  }

  private async presentDefeatedAttackTargets(context:{bytes:Uint8Array}){
    for(let index=0;context.bytes[0x10+index]!==0xff&&index<0x74;index++){
      const slot=context.bytes[0x10+index];
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      if(!unit||unit.hp!==0)continue;
      await this.presentNativeUnitRetirement(unit);
    }
  }

  private async presentNativeUnitRetirement(
    unit:S00UnitView,param1=0,param2=0
  ){
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    if(this.state.memory.readU8(address+0x0c)===3)return false;
    const plan=nativeUnitRetirementPlan(param1,param2,unit.unitId);
    if(plan.sound!==undefined)this.sound.playWrapper(plan.sound);
    await this.renderer.playUnitRemoval(
      unit,plan.mode,id=>this.sound.playWrapper(id)
    );
    this.state.memory.writeU8(address+0x0c,plan.statusClass);
    this.state.memory.writeU8(address+0x1e,plan.statusFlags);
    this.state.memory.writeU32(address+0x20,0);
    unit.statusFlags=0;
    const occupancyIndex=unit.y*this.state.width+unit.x;
    if(this.state.occupancy[occupancyIndex]===unit.slot){
      this.state.occupancy[occupancyIndex]=0xff;
    }
    return true;
  }

  private unitId(unit:S00UnitView){return `slot-${unit.slot}`;}
  private nativeSameSide(first:S00UnitView,second:S00UnitView){
    return (
      this.state.memory.readU8(S00_ACTOR_BASE+first.slot*NATIVE_ACTOR_SIZE+4)<0x23
    )===(
      this.state.memory.readU8(S00_ACTOR_BASE+second.slot*NATIVE_ACTOR_SIZE+4)<0x23
    );
  }
  private areHostile(unit:S00UnitView){return this.selected!==undefined&&unit.side!==this.selected.side&&unit.side==='enemy';}

  private attackTargetsFor(unit:S00UnitView){
    const range=nativeAttackRange(this.costActor(unit),itemCategories,classRanges);
    return this.state.units.filter(target=>!target.hidden&&target.hp>0&&target.side==='enemy'
      &&nativeInAttackRange(this.costActor(unit),target,range,targetShapes.shapes));
  }

  private attackRangeOverlay(unit:S00UnitView){
    const range=nativeAttackRange(this.costActor(unit),itemCategories,classRanges);
    if(range===255)return new Array(this.state.width*this.state.height).fill(255);
    return this.rangeOverlay(unit,range,false);
  }

  private showUnitSelection(
    unit:S00UnitView,controller:'manual'|'ai'='manual'
  ):void{
    if(controller==='ai'&&!unit.hidden&&unit.hp>0){
      this.reach=this.costsFor(unit);
      this.renderer.setSelection(
        unit,this.attackRangeOverlay(unit),'attack',this.reach,1,0
      );
      return;
    }
    if(unit.side==='player'){
      this.reach=this.costsFor(unit);
      const actorRecord=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      const attackMode=this.state.memory.readU8(
        actorRecord+0x0e
      );
      // 0x43D538 sets +0x68 for the normal manual branch and +0x64 for
      // class-7/status-byte-5 selections. 0x45218F consumes those fields.
      const manual=this.state.memory.readU8(actorRecord+5)===0
        &&attackMode!==7;
      this.renderer.setSelection(
        unit,this.attackRangeOverlay(unit),'attack',this.reach,
        manual?0:1,manual?1:0
      );
      return;
    }
    this.reach=undefined;
    this.renderer.setSelection(unit);
  }

  private strategyRangeOverlay(
    unit:S00UnitView,shape:number,includeOrigin:boolean
  ){
    const cursor=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
    nativePrepareStrategyCursor({
      bytes:cursor,width:this.state.width,height:this.state.height,
      mode:shape,origin:unit.x|(unit.y<<8),includeOrigin
    });
    const overlay=new Array<number>(this.state.width*this.state.height).fill(255);
    const cellCount=this.state.width*this.state.height;
    for(let index=0;index<cellCount;index++)overlay[index]=cursor[index]?1:255;
    return overlay;
  }

  private strategyTargetInRange(
    unit:S00UnitView,shape:number,includeOrigin:boolean,x:number,y:number
  ):boolean{
    if(x<0||y<0||x>=this.state.width||y>=this.state.height)return false;
    const cursor=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
    nativePrepareStrategyCursor({
      bytes:cursor,width:this.state.width,height:this.state.height,
      mode:shape,origin:unit.x|(unit.y<<8),includeOrigin
    });
    return cursor[y*this.state.width+x]!==0;
  }

  private rangeOverlay(unit:S00UnitView,shape:number,includeOrigin:boolean){
    const overlay=new Array<number>(this.state.width*this.state.height).fill(255);
    for(const cell of nativeRangeCells(
      {x:unit.x,y:unit.y},shape,includeOrigin,
      this.state.width,this.state.height
    )){
      overlay[cell]=1;
    }
    return overlay;
  }

  private activateActor(unit:S00UnitView){
    unit.hidden=false;
    const index=unit.y*this.state.width+unit.x;
    if(index>=0&&index<this.state.occupancy.length)this.state.occupancy[index]=unit.slot;
    this.renderer.refresh();
  }

  private clearNativeSelection(){
    this.selected=undefined;
    this.reach=undefined;
    this.actionMode=undefined;
    this.pendingItemId=undefined;
    this.pendingStrategyEffectId=undefined;
    this.renderer.setSelection(undefined);
  }

  private writeActorPosition(unit:S00UnitView,x:number,y:number,direction:number){
    const address=0x004b2c50+unit.slot*0x24;
    const oldIndex=unit.y*this.state.width+unit.x;
    if(this.state.occupancy[oldIndex]===unit.slot)this.state.occupancy[oldIndex]=255;
    unit.x=x;unit.y=y;
    const newIndex=y*this.state.width+x;
    if(newIndex>=0&&newIndex<this.state.occupancy.length)this.state.occupancy[newIndex]=unit.slot;
    this.state.memory.writeU8(address+6,x);
    this.state.memory.writeU8(address+7,y);
    unit.actorFlags=this.state.memory.readU8(address+13)|4;
    this.state.memory.writeU8(address+13,unit.actorFlags);
  }

  private writeActorDirection(unit:S00UnitView,direction:number){
    unit.direction=direction&3;
    this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+15,unit.direction);
    const record=this.actorRecord(unit);
    if(unit.direction===1)nativeSetRecordByte0dBits(record,8);
    else if(unit.direction===3)nativeClearActorFlag0d(record,8);
    unit.actorFlags=this.state.memory.readU8(0x004b2c50+unit.slot*0x24+13);
    this.renderer.refresh();
  }
}

function applyNativeBattleSaveActor(unit:S00UnitView,record:NativeBattleSaveActor){
  unit.hp=record.hp;
  unit.mp=record.mp;
  unit.x=record.x;
  unit.y=record.y;
  unit.nativeSaveStateByte=record.stateByte;
}

