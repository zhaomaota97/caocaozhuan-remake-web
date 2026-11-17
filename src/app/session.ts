import itemCategories from '../../data/rules/item-categories.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import battleTurnLimits from '../../data/rules/battle-turn-limits.json';
import battleMapNames from '../../data/rules/battle-map-names.json';
import nativeTerrainIndex from '../../data/scenarios/native-terrain-index.json';
import nativeCampaignQueueSlot2 from
  '../../data/scenarios/native-campaign-queue-slot2.json';
import nativeCampaignQueueSlot3 from
  '../../data/scenarios/native-campaign-queue-slot3.json';
import nativeCampaignQueueSlot6 from
  '../../data/scenarios/native-campaign-queue-slot6.json';
import classMovement from '../../data/rules/class-movement.json';
import nativeClassNames from '../../data/mappings/native-class-names.json';
import {
  nativeDirectionBit,nativeFormatUnitName,nativeSetRecordDword00_45f650
} from '../native/functions/recordLeaves';
import {nativeCapturedCharacterName} from '../native/state/characterNames';
import {
  nativeMovementCosts,nativeMovementSearch438308,type CostActor
} from '../native/functions/costs';
import {nativeMovementBudget} from '../native/functions/budget';
import {nativeTerrainCost} from '../native/functions/terrain';
import {
  nativeExpandMovementBudget,nativeMovementPath
} from '../native/functions/path';
import {
  nativeMovementSound,nativeScriptSoundCommand,nativeSelectMusicTrack,
  nativeRefreshSoundUi,nativeSoundUpdateWrapper,nativeStopMusic,
  nativeStopSound,nativePlaySoundAndSetBusy,
  nativeReplayPendingSound,
  NativeMusicState,NativeSoundState
} from '../native/functions/sound';
import {
  NATIVE_DIRECTIONS,nativeAdvanceMapPosition,nativeClassMovementType,
  nativeMapOccupancyAt,nativeTerrainRelationClass
} from '../native/functions/movement';
import {nativeFacingBetween} from '../native/functions/facing';
import {nativeDeadline} from '../native/functions/clock';
import {
  nativePlaybackNowMs,playbackIntervalMs,subscribeNativePlaybackRate,
  waitForPlaybackDeadline
} from '../host/playbackClock';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame
} from '../native/functions/frameResource';
import {
  nativeBattleCellToClient,nativeCameraFocusActor,nativeCenterCameraOnTile
} from '../native/functions/camera';
import {
  nativeDrawBattlefieldCells,nativeProjectBattleViewportCoordinate,
  nativeRefreshPendingBattleView
} from '../native/functions/battleView';
import {
  nativeResetResourceLayer,nativeResetResourceLayerRecord,
  nativeStartAsyncResourceLoad,nativeVisibleResourceLayerSlots
} from '../native/functions/resourceLayer';
import {
  nativeAuxiliaryPresentation,nativeUnitMovementArt,nativeUnitRetirementPlan,
  nativeUnitSpecialIndex
} from '../native/functions/animation';
import {nativeAttackRange,nativeInAttackRange} from '../native/functions/attackRange';
import {
  nativeCharacterAttackTargetShape,nativeCopyStrategyMessageBlock
} from '../native/functions/wrapperFunctions';
import {
  nativeApplyPostActionEffect,
  nativeAttackFollowupChance,nativeAttackRepeatChance,nativeAttackTargetShape,
  nativeDecideAttackRepeat,nativeGenerateAttackResults,nativeInitializeAttackContext,
  nativeOrdinaryAttackChanceInput,nativeOrdinaryAttackController,
  nativeOrdinaryDamage,nativeOrdinaryStrike,
  nativePresentAttackResults,nativeRunAttackTail,nativeWritebackAttackResults,
  type ExchangeActor
} from '../native/functions/combat';
import {
  nativeAutoEquipCharacterSlot,nativeClearEquipmentSlot,
  nativeEquipmentEffectValue,
  nativeEquipmentSlotEligibility,
  nativeHasEquipmentCategory,nativeWriteBattleActorEquipment,
  nativeWriteCharacterEquipment,nativeWriteEquipmentSlotTriplet,
  type NativeEquipmentTables
} from '../native/functions/equipment';
import {
  NATIVE_BATTLEFIELD_RANGE_CELLS,nativePrepareStrategyCursor,
  nativeResetBattlefieldRangeSelection,nativeUpdateBattlefieldCursorCell
} from '../native/functions/battlefieldRange';
import {nativeInitDialogByte6d} from '../native/functions/recordFields';
import {
  nativeEffectRelation,nativeEffectShape,nativeRecordByte0c,
  nativeRuntimeModeIsThree
} from '../native/functions/accessors';
import {
  nativeActorRangeTargetSlots,nativeEffectMagnitude,nativeEffectTargetEligible,
  nativeEffectTargetTerrainEligible,
  nativeCollectEffectIcons421ce5,
  nativeEffectRangeTargetSlots,nativeEffectTargetKind,
  nativeAiEffectTargetScore,nativeEvaluateAiEffects,
  nativeMultiTargetScore,
  nativeStrategyResourceWriteback,type NativeEffectScoreActor,
  type NativeEffectStatusBytes
} from '../native/functions/effects';
import {
  nativeArmorExperienceAwardControl,nativeUnitExperienceAward,
  nativeWeaponExperienceAwardControl
} from '../native/functions/rewards';
import {
  nativeBattleAttributes,nativeEquipmentAttributeSlotScore,
  nativeEquipmentAttributeTotal,nativeEquipmentClassAttribute,
  type NativeItemAttribute
} from '../native/functions/attributes';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp,nativeEquipmentExperience,
  nativeIncrementUnitLevels,nativeUnitGrowth,
  type NativeGrowthRecord
} from '../native/functions/growth';
import {
  nativeAggregateAiCellScore,nativeAiActionOrder,nativeAiCandidates,
  nativeAiAttackTargetScore,nativeAiPhaseOrder,nativeAiTerrainScore,
  nativePreferredShapeTarget,selectNativeAiCandidate,nativeRangeCells,
  nativeDispatchAiStatusMessage,nativeUpdateAiActionCounters43c975,
  nativeResolveAiBehaviorValue,nativeInitializeAiRangeMaps,
  nativeExecuteAiPath,nativeExecuteAiTargetAction,
  nativeProbeAdjacentActorOccupancy,nativeRunAiActorTurn43ad1c,
  nativeSelectAiPathTarget,nativeSettleAiTargetPosition,
  nativeActorClassByte5Empty,nativeShapeTargetSlots,
  type NativeAiRangeMapHost,type NativeAiStatusMessageHost,
  type NativeAiTargetActionHost,type NativeTurnActor
} from '../native/functions/ai';
import {
  nativeRotateAvailableUnit44e706,type NativeBattleTurnState
} from '../native/functions/battleTurnLifecycle';
import {nativeFindBattleCoordinates44c38b}
  from '../native/functions/battleTurn';
import {
  nativeStepBattleSelectionController44e1d3,
  type NativeBattleSelectionControllerState
} from '../native/functions/battleSelectionController';
import {
  NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT,NATIVE_ALREADY_ACTED_FORMAT,
  NATIVE_NOT_MOVEMENT_RANGE_FORMAT,NATIVE_END_ALL_COMMANDS_FORMAT,
  NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT,
  nativeShowFormattedNativeMessage,type NativeFormattedMessageTail
} from '../native/functions/nativeMessages';
import {createNativeTextState} from '../native/functions/textState';
import {
  nativeRunBattleActionState43d538,nativeRunUnitActionController43dde3
} from '../native/functions/battleActionState';
import {
  nativeCommitShopDialog43dda8,nativeDispatchActorMenu43dc21,
  nativeDispatchShopDialog43dcdc
} from '../native/functions/battleActionControllers';
import {nativeShowSelectedActorTriplet}
  from '../native/functions/battleActorUtility';
import {nativeRefreshUnitCell}
  from '../native/functions/battleView';
import {nativeApplyTurnDamage44df61}
  from '../native/functions/turnDamage';
import {nativeSettleBattleStats43cddd}
  from '../native/functions/battleStatSettlement';
import {NativeGameRng} from '../native/functions/rng';
import classRanges from '../../data/rules/class-attack-ranges.json';
import targetShapes from '../../data/rules/target-shapes.json';
import equipmentAttributes from '../../data/rules/native-equipment-attributes.json';
import {
  decodeEexText,parseEexBranchProgram,parseEexBranches
} from '../native/script/eex';
import {readNativeScenarioConfig} from '../native/script/scenarioConfig';
import {
  runEexProgram,type EexEventHost,
  type NativeEexAppearanceModeOnePlacement
} from '../native/script/runner';
import {
  nativeActorEffectWrite,nativeEffectDirectionMatches,nativeEexCondition3,
  nativeEexHealAllHandler,type NativeEexActor,type NativeEexHealAllHost,
  nativeEexTerminateScriptHandler,type NativeEexScenarioPresentationArea,
  type NativeUnitRetirementCommand
} from '../native/script/handlers';
import {
  nativeEexScriptModeHandler
} from '../native/script/eexCommandHandlers';
import {
  nativeEexTurnPredicate,nativeEexUnitValuePredicate
} from '../native/script/predicates';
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
  nativeHoverPartySetupSortRow,nativePressPartySetupSortRow,
  nativeReleasePartySetupSortRow,
  nativePartySetupSelectedCandidate,nativeResetPartySetupSelection,
  nativeRestorePartySetupHover,
  nativeTogglePartySetupCandidate,type NativePartySetupHoverHost,
  type NativePartySetupMutationHost,type NativePartySetupState
} from '../native/functions/partySetup';
import type {NativePartySetupCommand} from '../native/script/eexRemainingHandlers';
import {
  nativeSelectBattleCleanupActors,type NativeBattleActorIdentity
} from '../native/script/additionalHandlers';
import {nativeClassGrowth} from '../native/script/levelGrowthCommand';
import {
  nativeSortCharacterIndexes,nativeSortCharacterIndexesDefault
} from '../native/functions/indexSort';
import {
  nativeEexDefeatRegisterEquals,nativeEexDefeatSignal,nativeEexUnitCountPredicate,
  nativeEexUnitRelation,nativeEexVictoryRegisterEquals,nativeEexVictorySignal,
  nativeUnitInRectangle,
  type NativeScenarioSignalActor,type NativeScenarioSignalHost
} from '../native/script/scenarioPredicates';
import type {NativeDialogueSegment} from '../native/script/dialogue';
import type {BrowserNativeSoundHost} from '../host/audio';
import {loadBinaryResource} from '../host/binaryResource';
import type {BattleCanvas} from '../host/battleCanvas';
import type {DialogueHost} from '../host/dialogue';
import {
  NATIVE_ACTOR_SIZE,NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE,S00_ACTOR_BASE,
  initializeNativeCommonState,loadS00State,nativeS00PrincipalUnit,s00CostActors,type S00State,
  type S00UnitView
} from '../native/state/s00';
import {
  loadNativeCharacterRecordSource,nativeCapturedSourceNameCache,
  resetNativeCharacterTable,restoreNativeCharacterSourceNames
} from '../native/state/scenarioExpansion';
import {loadNativeScenarioState} from '../native/state/scenario';
import {
  nativeProjectScenarioPartyIdentities
} from '../native/state/partyControl';
import {
  nativePresentBattlePhaseTransition44ac28,
  type NativeBattleWindowMediaEvent
} from '../native/functions/battleHud';
import {
  nativeActorSetMirror08,nativeBattleCategory,nativeClampActorHp,nativeClampActorMp,
  nativeClearActorFlag0d,nativeClearStatusMask1e,
  nativeConfigByte10,nativeConfigSetByte01,nativeConfigSetByte05b,
  nativeConfigSetByte07,
  nativeCopyDialogPosition,
  nativeConfigSetByte10b,
  nativeConfigSetWord02,nativeIncrementActorByte05,nativeOuterSetDword68,
  nativeActorSetByte27,nativeResetActorRecord,nativeRosterIdentityMask,
  nativeSetRuntimeWord02,nativeUnitByte27,
  nativeWindowDword10,nativeWindowDword14,
  nativeUnitSetFirstWord,
  type NativeRecord
} from '../native/functions/recordFields';
import {
  nativeActorTerrainAdaptation,nativeUpdateActorMoveCoordinates
} from '../native/functions/battleActorUtility';
import {nativeSetGdiState} from '../native/functions/gdiWrappers';
import {
  nativeApplyBattleActorPosition,nativeApplyMapActorRectangle459e79,
  nativeClearBattleActorOccupancy,nativeExpandScenarioBattleUnits,
  nativeInitializeBattleActor,nativeLinkScenarioUnitPresentation,
  nativeRefreshActorFacingPresentation,
  nativeRefreshBattleActorClassPresentation,
  nativeRestoreBattleActorOccupancy,nativeRestoreBattleActorPresentation,
  type NativeBattleExpansionHost
} from '../native/functions/battleSetup';
import {nativeSetRecordByte0dBits} from '../native/functions/recordLeaves';
import {nativeWriteBattleOccupancy} from '../native/functions/battleSetup';
import {
  createNativeEffectTable,loadNativeEffectTableFromSave,
  NATIVE_EFFECT_RESOURCE_DEFINITIONS,writeNativeEffectTableToSave
} from '../native/functions/effectDispatch';
import {
  NATIVE_EFFECT_MAP_ORIGIN_X,NATIVE_EFFECT_MAP_ORIGIN_Y
} from '../native/functions/effectSelection';
import {
  nativeAllStrategies,nativeEffectDefinition,nativeLearnedStrategies,
  nativeLayoutStrategyPopup,nativeStrategyCostAvailable,
  nativeStrategyEffectLabel,nativeStrategyEffectType,
  type NativeLearnedStrategy,type NativeStrategyPopupGeometryInput,
  type NativeStrategyPopupLayout
} from '../native/functions/effectTable';
import {
  nativeRefreshStrategyCommands,nativeResetActionMenu,
  type NativeStrategyCommandHost
} from '../native/functions/actionMenu';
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
  nativeDrawWeatherFrame44a2fc,nativeWeatherDisplayIndex,
  nativeWeatherSelectorIndex
} from '../native/functions/weather';
import {
  createNativeStrategyTargetSelection,nativeSelectStrategyTarget,
  type NativeStrategyTargetSelectionContinuation
} from '../native/functions/strategySelection';
import {
  createNativeUnitSelection4541a9,
  type NativeUnitSelectorContinuation,type NativeUnitSelectorState
} from '../native/functions/unitSelection';
import type {
  NativeBattleUnitPanelDependencies
} from '../native/functions/battleUnitHud';
import {
  nativeClearStrategyCursor,nativeCommitScreenPosition,
  nativeExecuteEffectTargets,nativePrepareEffectPresentation
} from '../native/functions/strategyPresentation';
import {
  nativeActorThresholdAverage41885a
} from '../native/functions/resourcePresentation';
import {
  nativePlaceLivingActor,nativePreviewActionTargets,nativeRefreshUnitActionText,
  nativeRefreshUnitActionTextById,
  nativePresentAttackEffect,nativePresentUnitActionAnimation,
  nativeRunItemUseController,
  nativeUpdateBattleActorPresentation,
  type NativeItemUseControllerHost
} from '../native/functions/battleActionPresentation';
import {
  nativeMessageTemplate40c02f
} from '../native/functions/itemDescription';
import {nativeWriteSvcmnByte} from '../native/functions/dataInitialization';
import {
  nativeResetEffectPresentation42b7c6,
  nativeTeardownEffectPresentation42f754
} from '../native/functions/effects';
import {
  nativeApplyActorStatusMask,nativeApplyEffectStatus
} from '../native/functions/strategyStatus';
import {
  nativeEffectAccuracy,nativeEffectAmbushScore,nativeEffectPrimaryScore,
  nativeReverseEffectValue
} from '../native/functions/strategyScoring';
import {
  nativeEexActorCoordinateHandler,nativeEexConfigCompareHandler,
  nativeEexConfigByteEqualsHandler,nativeEexConfigModePredicateHandler,
  nativeEexResetActorTableHandler
} from '../native/script/eexAdvancedHandlers';
import {
  nativeEexConsumeEventFlagHandler
} from '../native/script/eexExtendedHandlers';
import {nativeEexCharacterStateCommand} from '../native/script/characterCommands';
import {
  nativeClampAdd,nativeClampDifference,nativeConfigAddMoney,
  nativeConfigSubtractMoney
} from '../native/script/scenarioConfigCommand';
import {nativePortraitIndex} from '../native/functions/portraits';
import {
  initializeNativeStoryActorTable,nativeCreateStoryActor,nativeMoveStoryActor,
  nativeStoryActorRecords
} from '../native/script/storyPresentation';
import {
  nativeActorTransitionEligibility4573c1,nativePresentScriptedActorMove
} from '../native/script/actorMoveCommand';
import {
  nativePlaceBattleUnit4591a1,type NativeActorPlacementHost
} from '../native/functions/unitPlacement';
import {
  NATIVE_COMMON_RECORD_BASE,
  nativeConsumableByteIndex,nativeConsumableStockCount,
  grantNativeConsumable,nativeItemRestoreAmount,
  nativeDecrementConsumableInventory,nativeInitializeManualItemAction,
  nativeManualHpController,
  nativeManualItemDispatch,
  nativeManualItemEligible,
  nativeReadCommonRecord,nativeSaturatingByteAdd,nativeSelectItemPoolSlot,
  nativeCountOccupiedItemSlots,nativeResetEquipmentTriplet,
  nativeSetConsumableStock,
  nativeWriteCommonRecord,nativeWriteEquipmentTriplet,
  type NativeCommonRecord
} from '../native/functions/items';
import {
  nativeActorPercentByte12,
  nativeActorFriendlyByte04,
  nativeIncrementByte07,nativeItemDualFlag,nativeItemSlotClass,
  nativeSetBoundedEffectState,nativeTripleByte2e,nativeWordAt09
} from '../native/functions/miscNativeFunctions';
import {nativeCurrentEexFileName} from '../native/functions/scriptQueueAdvance';
import {
  nativeScenePmapArchiveIndex48b8d0
} from '../native/functions/scenePmapSelection';
import {
  nativePurchaseShopItem46b479,nativeRemoveShopItem46bc8d
} from '../native/functions/shopWindowProcs';
import {
  nativeConsumeOwnedItem468d7e,
  nativeAdjustItemQuantity4684cc,
  nativeItemPurchaseQuote4688eb,nativePromptItemQuantity4688eb,
  type NativeItemPurchaseQuote
} from '../native/functions/uiWindowControllers';
import {
  NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE,
  nativeBuildBattleOccupancy,nativeReadBattleSave,
  nativeReadBattleStateStream,nativeWriteBattleSave,
  type NativeBattleSaveActor,type NativeBattleSavePatch
} from '../native/save/battleSave';
import {
  readNativeScenarioLookup,type NativeScenarioLookup,
  type NativeScenarioObject
} from '../native/save/scenarioObject';
import {
  nativeReadScenarioObject,nativeWriteScenarioObject,
  readScenarioObjectChoiceResult,readScenarioObjectScriptFlags,
  readScenarioObjectRuntimeOption,writeScenarioObjectChoiceResult,
  writeScenarioObjectRuntimeOption,writeScenarioObjectScriptFlags
} from '../native/save/scenarioObject';
import {
  nativeSaveLoadRoute,nativeSavedStoryBranch
} from '../native/save/loadRoute';
import {
  NATIVE_CHARACTER_SAVE_COUNT,NATIVE_CHARACTER_SAVE_OFFSET,
  NATIVE_CHARACTER_SAVE_SIZE,nativeReadCharacterRecord,
  nativeWriteCharacterRecord
} from '../native/save/characterTable';
import {
  nativeEexPreapply70Handler,nativeEexPreapply71Handler,
  type NativeItemSlotCommand,type NativePreapply69State,
  type NativePreapply70State,type NativeSceneSwitchCommand
} from '../native/script/eexRemainingHandlers';
import {
  NATIVE_CLASS_GROWTH_BASE,NATIVE_CLASS_GROWTH_RECORD_SIZE,
  NATIVE_ITEM_RECORD_SIZE,NATIVE_ITEM_TABLE_BASE,
  NATIVE_RUNTIME_MODE_BASE,NATIVE_TERRAIN_MOVEMENT
} from '../native/state/tables';

const NATIVE_DIALOGUE_PATTERN_BASE=0x00492e20;
export interface NativeStrategyMenuRow {
  effectId:number;
  name:string;
  effectText:string;
  cost:number;
  supported:boolean;
  iconIndex:number;
}

export interface NativeStrategyMenuState {
  available:boolean[];
  commands:number[];
  toolbarCommands:number[];
  rows:NativeStrategyMenuRow[];
  name:string;
  mp:number;
  maximumMp:number;
  layout?:NativeStrategyPopupLayout;
}

export interface NativeAiActionPlan {
  kind:'move'|'attack'|'effect';
  target?:S00UnitView;
  x:number;
  y:number;
  path:number[];
  /** Directions already consumed by the inline 0x43A956 presentation. */
  presentedPath?:number[];
  effectId?:number;
  attackAlreadyExecuted?:boolean;
  effectAlreadyExecuted?:boolean;
  effectExecutionSupported?:boolean;
  effectExecutionReason?:string;
}

export interface NativeAiActionTrace {
  actorSlot:number;
  kind:'move'|'attack'|'effect';
  targetSlot:number;
  effectId:number;
  x:number;
  y:number;
}

export interface NativeAiTargetScoreTrace {
  actorSlot:number;
  scores:ReadonlyArray<{slot:number;score:number}>;
}

export interface NativeAiMovementScoreTrace {
  x:number;
  y:number;
  cost:number;
  occupancyMarker:number;
  attackTarget:number;
  attackScore:number;
  effectTarget:number;
  effectScore:number;
  aggregateScore:number;
  maximum:number;
  targetSlot:number;
  targetPosition:[number,number];
}

export interface NativeShopRosterEntry {
  characterIndex:number;
  unitId:number;
  character:{bytes:Uint8Array};
}

export class S00Session {
  selected?:S00UnitView;
  private actionMenuReady=false;
  private nativeActionStateTrace?:{
    result:0|1;calls:readonly string[];actionBudget:number;
  };
  private nativeActionMenuTrace?:{
    result:0|1;stopped:boolean;dispatchStopped:boolean;action?:number;
    calls:readonly string[];
  };
  private nativeUnitInfoHost?:{
    visible():boolean;
    showByUnitId(unitId:number):boolean;
  };
  private nativeUnitInfoRefreshUnitId?:number;
  private nativeTargetSelectionTrace?:{
    kind:'attack'|'strategy'|'item';
    actorSlot:number;currentTarget:number;validTarget:boolean;
    selected:number;mode:number;effectId:number;targetShape:number;
    includeOrigin:boolean;origin:readonly [number,number];
    nativeTargets:readonly number[];calls:readonly string[];
    invalidSounds:number;
  };
  private nativeTargetSession?:{
    kind:'attack'|'strategy'|'item';
    ownerSlot:number;mode:number;effectId:number;targetShape:number;
    includeOrigin:boolean;
    continuation:NativeStrategyTargetSelectionContinuation;
    runtime:{currentTarget:number;validTarget:boolean};
    nativeTargets:readonly number[];
    calls:string[];invalidSounds:{value:number};
    unitSelector:{
      state:NativeUnitSelectorState;
      continuation:NativeUnitSelectorContinuation;
      restart():NativeUnitSelectorContinuation;
      pair:Uint8Array;
      hoveredSlot:number;action:number;
    };
  };
  private nativeSceneOptionTrace?:{
    value:number;mediaModes:readonly number[];rendererMedia?:{
      mode:number;started:boolean;audioMuted:boolean;
    };
  };
  private nativeUiParameterTrace?:{
    value:number;mediaModes:readonly number[];rendererMedia?:{
      mode:number;started:boolean;audioMuted:boolean;
    };
  };
  private nativeBattleSaveLoadTrace?:{
    phase:number;mapId:number;currentTurn:number;turnLimit:number;
  };
  private actionOrigin?:{
    slot:number;x:number;y:number;direction:number;
  };
  private reach?:number[];
  private busy=false;
  readonly sound:NativeSoundState;
  private readonly music:NativeMusicState;
  readonly scriptFlags:number[]=[];
  readonly rng=new NativeGameRng(0);
  actionMode?:'attack'|'item'|'strategy';
  private pendingItemId?:number;
  private pendingStrategyEffectId?:number;
  currentTurn=0;
  private nativeDisplayTurn=1;
  private nativeBattleTurnIndex=0;
  turnLimit=0;
  currentSide:'ally'|'enemy'|'player'='ally';
  openingComplete=false;
  battleStarted=false;
  battleEnded=false;
  private nativeBattleTerminalHandler?:()=>void;
  battleState=0;
  battleResult?:'victory'|'defeat';
  money=0;
  private nativeConfigByte6=0;
  private nativeConfigByte12=0;
  private nativePartyLimit=1;
  private nativeSortieAfterPartySetup=false;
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
  private nativeBattleSessionTransitioned=false;
  private nativeBattleSceneEntered=false;
  private nativeCampaignBattlePrepared=false;
  private nativeCampaignBattleEntryActors?:Uint8Array;
  private lastEexChoice=0;
  private scenarioRuntimeOption203c=0;
  private duelPair:[number,number]=[0xffff,0xffff];
  readonly inventory=new Map<number,number>();
  lastUnsupported:number[]=[];
  lastEexCommand?:{offset:number;opcode:number};
  readonly eexCommandTrace:Array<{
    offset:number;opcode:number;runtimeMode?:number;
    parameters?:Array<number|number[]>;
  }>= [];
  readonly dialogueTrace:NativeDialogueSegment[]=[];
  readonly nativeTextRendererCallTrace:Array<{
    unitId:number|null;text:string;
    source:'dialogue'|'battle-text'|'unit-action-text'|'story-text';
  }>= [];
  private readonly nativeStorySpeakerNameCache=new Map<number,Uint8Array>();
  readonly choiceTrace:Array<{
    options:string[];defaultChoice:number;selected:number;
  }>=[];
  readonly terrainCommandTrace:Array<{
    path:'opcode33'|'opcode88';kind:'set'|'restore';
    x:number;y:number;before:number;after:number;
    token?:number;replacement?:number;
  }>= [];
  readonly actorCommandTrace:Array<{
    kind:'show'|'show-index'|'move';unitId:number;
    beforeStatus?:number;afterStatus?:number;requested?:[number,number,number];
    position?:[number,number];occupancy?:number;
    actorFound?:boolean;nativeResult?:number;
  }>= [];
  readonly actorPlacementTrace:Array<{
    unitId:number;x:number;y:number;direction:number;
    frame?:number;
    beforeStatus?:number;afterStatus?:number;result:number;
    calls:string[];slices:Array<{
      slice:number;frame:number;inputHash:number;hash:number;nonzero:number;
      rgbaHash:number;rgbaNonzero:number;
      backgroundHash:number;composedHash:number;expectedComposedHash:number;
    }>;
  }>= [];
  readonly eexMoveTargetTrace:Array<{
    offset:number;values:number[];runtimeModeThree:boolean;
    followingOpcode:number;
    status:number;action:unknown;
  }>= [];
  readonly nativeAiUnsupportedLeaves=new Set<string>();
  readonly nativeAiDeferredLeaves=new Set<string>();
  readonly nativeAiPresentationBoundaries=new Set<string>();
  readonly nativeAiMouseGateTrace:number[]=[];
  readonly nativeAiInlineAttackTrace:Array<[actorSlot:number,targetSlot:number]>= [];
  readonly nativeAiInlineEffectTrace:Array<[effectId:number,targetSlot:number]>= [];
  readonly nativeAiTargetScoreTrace:NativeAiTargetScoreTrace[]=[];
  readonly nativeAiPlanningTrace:Array<{
    actorSlot:number;
    actor:{id:string;side:string;hp:number;x:number;y:number;nativeHidden:boolean};
    candidates:Array<{
      id:string;side:string;hp:number;x:number;y:number;nativeHidden:boolean;
    }>;
    movementScores:NativeAiMovementScoreTrace[];
    plan?:{kind:string;targetSlot:number;effectId:number;x:number;y:number;
      path:number[]};
  }>=[];
  readonly nativeCombatTrace:Array<{
    phase:'start'|'result'|'writeback'|'finish'|'facing';
    attackerSlot:number;defenderSlot:number;
    targetSlots?:number[];damage?:number[];
    resultFlag?:number;rng?:number;
    attackerHp?:number;defenderHp?:number;
    attackerDirection?:number;defenderDirection?:number;
    attackerFlags?:number;defenderFlags?:number;
    runtimeCounter?:number;
  }>= [];
  readonly nativeAttackTailDiagnostics:Array<{
    address:string;args:number[];result:number;
  }>= [];
  readonly nativeAiEffectStateWrites:Array<{
    slot:number;before:number;value:number;pending:number;
  }>= [];
  readonly nativeScenarioPresentationTrace:Array<{
    cells:Array<{x:number;y:number;slot:number}>;
    actorPositions:Array<{slot:number;x:number;y:number}>;
    action:string;results:Array<{
      unitId:number;status:number;result:number;before:number;after:number;
    }>;
  }>= [];
  private readonly deferredModeOneAreas:NativeEexScenarioPresentationArea[]=[]
  private flushingDeferredModeOneAreas=false;
  private deferredModeOneAreaPollGeneration=0;
  readonly nativeModeOneAreaPollTrace:Array<{
    generation:number;at:number;actions:number;signature:string;
  }>=[];
  readonly nativeAiDefaultUnitInformationTrace:number[]=[];
  readonly nativeAiActionUnitInformationTrace:Array<
    [mode:number,targetSlot:number,effectId:number]
  >= [];
  readonly nativeStrategyMcallTrace:Array<{
    event:'start'|'request-play'|'played'|'reset';
    filename?:string;index?:number;x?:number;y?:number;prepared?:boolean;
  }>=[];
  readonly nativeStrategyResourceTrace:Array<{
    effectId:number;success:number;cost:number;currentHp:number;
    currentMp:number;resultHp:number;resultMp:number;
  }>=[];
  readonly nativeStrategyClickTrace:Array<{
    x:number;y:number;ownerSlot:number;effectId:number;
    occupancySlot:number|undefined;unitSlot:number|undefined;
    selectionMode:number;selectedSlot?:number;executed?:boolean;
    ownerFriendlyByte?:number;targetFriendlyByte?:number;
    targetHp?:number;targetStatus?:number;targetClassByte5?:number;
  }>=[];
  lastAiEffectExecutionDiagnostic?:unknown;
  lastNativeStrategyTargetShape?:number;
  lastAiAction?:NativeAiActionTrace;
  readonly nativeBattleSelectionObject=new Map<number,Uint8Array>();
  lastAiTargetScores?:NativeAiTargetScoreTrace;
  lastAiMovementScores:NativeAiMovementScoreTrace[]=[];
  lastAiActionGate?:{
    kind:string;
    actorSlot:number;
    targetSlot:number;
    range:number;
    inRange:boolean;
    actorPosition:[number,number];
    targetPosition:[number,number];
  };
  private battleScript?:Uint8Array;
  private nativeAttackTailCounter=0;
  private nativeAllyPreludePrimed=false;
  private nativeWeatherTimer?:number;
  private nativeWeatherBaseIntervalMs=500;
  private nativeCommonRecord?:NativeCommonRecord;
  private nativeScenarioObject?:NativeScenarioObject;
  private pendingCampaignScript?:Uint8Array;
  private pendingCampaignProgram?:ReturnType<typeof parseEexBranchProgram>;
  private pendingCampaignSegment?:number;
  private pendingCampaignBranchKey?:string;
  private pendingCampaignUnsupportedPredicates:number[]=[];
  private readonly executedCampaignBranches=new Set<string>();
  private campaignRestartAtNextResume=false;
  private pendingCampaignSelectionCommon?:number;
  private readonly campaignQueueRows=Array.from(
    {length:8},()=>new Uint8Array(0x20)
  );
  private campaignQueueCursor?:{
    offset:number;opcode:number;bytes:Uint8Array;
    address?:number;delta?:number;
  };
  private campaignQueueCursorSnapshot=false;
  private campaignQueueBaseAddress?:number;
  private campaignQueueTableAddress?:number;
  private lastCampaignObjectIndex?:number;
  nativeCampaignContinuationError?:string;
  private nativeEffectTable:NativeRecord[]=[];
  private readonly nativeItemDiscovery=new Uint8Array(0x6c);
  private nativeMessageData?:Uint8Array;
  private nativeMessageDataLoad?:Promise<Uint8Array>;
  private nativeStoryHeaderTitle='';
  private nativeStoryHeaderLocation='';
  private readonly nativeCharacterNameCached=new Set<number>();
  nativeCharacterSourcesInitialized=false;
  private nativeBattleScenarioId=0;
  private readonly nativeDialogueSpeakerTokens=new Set<string>();
  private nativeSvcmn?:Uint8Array;
  private nativeSvcmnLoad?:Promise<Uint8Array>;
  private testArena=false;
  private replayingS00Checkpoint=false;
  private newGameStoryPhase=false;
  automationMode=false;
  readonly initialActors:number[][];
  readonly scriptTransitionTrace:Array<{
    selector:number;fileName:string;completed:boolean;unsupported:number[];
    moneyAtLoad?:number;
  }>=[];
  readonly scenarioEventPredicateTrace:Array<{
    branch:number;opcode:number;result?:boolean;unsupported:boolean;
  }>=[];

  constructor(
    private readonly state:S00State,
    private readonly audio:BrowserNativeSoundHost,
    private readonly renderer:BattleCanvas,
    private readonly dialogue:DialogueHost,
    private readonly onChange:()=>void,
    private readonly scenarioId=0,
    private readonly storyMode=false
  ){
    this.nativeBattleScenarioId=scenarioId;
    const initialEffects=createNativeEffectTable();
    const effectOffset=0x0049cf68-this.state.memory.base;
    for(let index=0;index<0x80;index++){
      this.state.memory.bytes.set(
        initialEffects[index]!.bytes,effectOffset+index*0x40
      );
    }
    this.nativeEffectTable=Array.from({length:0x80},(_,index)=>({
      bytes:this.state.memory.bytes.subarray(
        effectOffset+index*0x40,effectOffset+(index+1)*0x40
      )
    }));
    const defaultLimit=battleTurnLimits[scenarioId];
    if(typeof defaultLimit==='number'){
      this.turnLimit=defaultLimit;
      this.state.memory.writeU8(0x004b3d08+3,defaultLimit&0xff);
    }
    this.resetNativeCampaignQueueRows();
    this.initialActors=Array.from({length:0x73},(_,slot)=>
      Array.from(state.memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-state.memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-state.memory.base
      ))
    );
    const audioSettings={
      bytes:state.memory.bytes.subarray(
        NATIVE_COMMON_RECORD_BASE-state.memory.base,
        NATIVE_COMMON_RECORD_BASE-state.memory.base+0x2a8
      )
    };
    this.sound=new NativeSoundState(audio,audioSettings);
    this.music=new NativeMusicState(audio,audioSettings);
    const nativeConfigBytes=new Uint8Array(0x40);
    for(const [offset,value] of this.configBytes){
      if(offset>=0&&offset<nativeConfigBytes.length){
        nativeConfigBytes[offset]=value&255;
      }
    }
    nativeConfigBytes[6]=this.nativeConfigByte6&255;
    nativeConfigBytes[12]=this.nativeConfigByte12&255;
    this.renderer.initializeNativeEffectObjectPresentation(
      this.nativeEffectTable,{bytes:nativeConfigBytes}
    );
    this.renderer.setNativeGameRng(this.rng);
    this.restartNativeWeatherTimer(500);
    subscribeNativePlaybackRate(()=>{
      if(this.nativeWeatherTimer!==undefined){
        this.restartNativeWeatherTimer(this.nativeWeatherBaseIntervalMs);
      }
    });
  }

  get inTransition(){return this.busy;}

  nativeHudTurn():number{
    return Math.max(this.currentTurn+1,this.nativeDisplayTurn)&0xff;
  }

  setNativeBattleTerminalHandler(handler:()=>void):void{
    this.nativeBattleTerminalHandler=handler;
  }

  private get pendingCampaignRow1Value():number{
    return this.pendingCampaignRowValue(1);
  }

  private set pendingCampaignRow1Value(value:number){
    this.writePendingCampaignRow(1,value);
  }

  private pendingCampaignRowValue(rowIndex:number):number{
    const row=this.campaignQueueRows[rowIndex];
    if(!row)throw new RangeError(`Native interpreter row ${rowIndex} is missing`);
    return new DataView(row.buffer,row.byteOffset,row.byteLength)
      .getUint32(0,true);
  }

  private writePendingCampaignRow(rowIndex:number,value:number):void{
    const row=this.campaignQueueRows[rowIndex];
    if(!row)throw new RangeError(`Native interpreter row ${rowIndex} is missing`);
    new DataView(row.buffer,row.byteOffset,row.byteLength)
      .setUint32(0,value>>>0,true);
  }

  private resetNativeCampaignQueueRows():void{
    for(const row of this.campaignQueueRows)row.fill(0);
    // 0x417966 -> 0x417980 initializes the declared row lengths from the
    // 0x4865F0 table with 0xFF. Later native scans can rely on rows 0-6
    // retaining that sentinel when no producer has written them yet.
    const lengths=[4,4,8,12,4,4,4,0];
    for(const [index,length] of lengths.entries()){
      this.campaignQueueRows[index]!.fill(0xff,0,length);
    }
    this.pendingCampaignRow1Value=0xffffffff;
    this.campaignRestartAtNextResume=false;
    this.campaignQueueCursor=undefined;
    this.campaignQueueCursorSnapshot=false;
    this.campaignQueueBaseAddress=undefined;
    this.campaignQueueTableAddress=undefined;
  }

  playNativeSoundUpdate(id:number):void{
    nativeSoundUpdateWrapper(this.sound,id);
  }

  startNativeStartupMusic():void{
    // 0x41BF67 selects track 0x12 before entering the 0x41C069 menu loop.
    nativeSelectMusicTrack(this.music,0x12);
  }

  private nativePartySetupHost():NativePartySetupMutationHost&NativePartySetupHoverHost{
    return {
      playSelectionSound:(sound)=>this.sound.playWrapper(sound),
      redrawSelectedSlot:()=>this.onChange(),
      redrawCandidate:()=>{
        this.renderer.clearNativePartySetupTooltip();
        this.onChange();
      },
      updateDerivedView:()=>this.onChange(),
      updateDetails:()=>this.onChange(),
      showTooltip:(candidate)=>this.renderer.showNativePartySetupTooltip(candidate),
      restoreTooltip:()=>this.renderer.restoreNativePartySetupTooltip()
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

  private applyPartySelectionValues(values:readonly number[]):boolean{
    const result=nativeEexPartySelectionCommand(
      values,this.nativePartyLimit,this.nativePartySetupRecords(),
      ()=>undefined,
      (offset,value)=>this.state.memory.writeU32(0x0048b350+offset,value),
      (offset,value)=>this.state.memory.writeU32(0x004b09f0+offset,value),
      (offset,value)=>this.state.memory.writeU32(0x004b0a04+offset,value)
    );
    if(result.status===5)return false;
    this.partySelection=result.selection;
    if(result.selection){
      this.nativePartyLimit=result.selection.limit;
      if(result.selection.pending){
        this.partySetup={
          mode:0,limit:result.selection.limit,
          forced:Array.from({length:5},(_,index)=>
            Number(values[index+1]??0xffff)
          ),
          excluded:Array.from({length:5},(_,index)=>
            Number(values[index+6]??0xffff)
          )
        };
        this.partySetupState=nativeInitializePartySetup(
          nativeCreatePartySetupState(),result.selection.candidates,
          result.selection.required,result.selection.limit
        );
        const setupBytes=this.partySetupState.bytes;
        const setupView=new DataView(setupBytes.buffer,setupBytes.byteOffset);
        const initialSort={
          indexes:setupBytes.subarray(0x0a,0x0a+30),
          count:setupView.getUint32(0x04,true),
          records:result.selection.candidates.map(identity=>{
            const offset=NATIVE_CHARACTER_BASE+identity*NATIVE_CHARACTER_SIZE
              -this.state.memory.base;
            return{bytes:this.state.memory.bytes.subarray(
              offset,offset+NATIVE_CHARACTER_SIZE
            )};
          }),
          items:equipmentAttributes
        };
        // 0x45C119 first applies DAT_0048E3B4 (selector 2, level). If the
        // stored selector differs from the default it then applies
        // DAT_0048E3A8 (selector 1, weapon/class order). Both passes matter:
        // equal-class candidates retain the level-sorted order.
        nativeSortCharacterIndexes({...initialSort,selector:2});
        nativeSortCharacterIndexesDefault(initialSort);
        this.nativePartySetupVisible=true;
      }else if(result.selection.selected.length){
        nativeProjectScenarioPartyIdentities(
          this.state.units,result.selection.selected,
          unit=>this.nativeActorUnitIdForSlot(unit.slot),
          unit=>this.state.memory.readU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+4
          )>=0x23
        );
      }
    }
    this.onChange();
    return true;
  }

  /**
   * S00's native setup checkpoint is captured after opcodes 68..72. Opcode 74
   * precedes that checkpoint, but 0x48B350 is runtime-only and is absent from
   * the S/D/E fixtures. Replay only 0x415D92 from original branch 0/0 so its
   * automatic Cao Cao identity and FFFF terminator are restored without
   * re-running the already captured battlefield setup.
   */
  preapplyS00PartySelection(script:Uint8Array):number|undefined{
    const branch=parseEexBranches(script).find(
      row=>row.segment===0&&row.branch===0
    );
    if(!branch)return undefined;
    const command=parseEexBranchProgram(script,branch).body.find(
      row=>row.opcode===74
    );
    if(!command||!this.applyPartySelectionValues(
      command.parameters.map(parameter=>Number(parameter.value))
    ))return undefined;
    this.preexecutedSetupCommands.push(74);
    return 74;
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

  hoverPartySetupCandidateAt(x:number,y:number):number{
    const state=this.partySetupState;
    if(!state)return 0xff;
    const candidate=nativePartySetupCandidateAt(state,x,y);
    nativeHoverPartySetupCandidate(
      state,candidate,this.nativePartySetupHost()
    );
    return candidate;
  }

  leavePartySetupCandidate():void{
    const state=this.partySetupState;
    if(!state)return;
    nativeRestorePartySetupHover(state,this.nativePartySetupHost());
  }

  pressPartySetupSortAt(x:number,y:number):boolean{
    const state=this.partySetupState;
    if(!state)return false;
    return nativePressPartySetupSortRow(
      state,{x,y},{render:()=>this.onChange()}
    )<2;
  }

  hoverPartySetupSortAt(x:number,y:number):number{
    const state=this.partySetupState;
    if(!state)return 0xff;
    return nativeHoverPartySetupSortRow(
      state,{x,y},{render:()=>this.onChange()}
    );
  }

  releasePartySetupSortAt(x:number,y:number):boolean{
    const state=this.partySetupState;
    if(!state)return false;
    const characters=state.candidates.map(identity=>{
      const offset=NATIVE_CHARACTER_BASE+identity*NATIVE_CHARACTER_SIZE
        -this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_CHARACTER_SIZE
      )};
    });
    return nativeReleasePartySetupSortRow(
      state,{x,y},characters,equipmentAttributes,
      {render:()=>this.onChange()}
    )<2;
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

  beginNativePartySelection():boolean{
    const forced=Array.from({length:5},(_,index)=>
      this.state.memory.readU32(0x004b09f0+index*4)
    );
    const excluded=Array.from({length:5},(_,index)=>
      this.state.memory.readU32(0x004b0a04+index*4)
    );
    this.nativeSortieAfterPartySetup=true;
    const applied=this.applyPartySelectionValues([0,...forced,...excluded]);
    const accepted=applied&&Boolean(this.partySelection?.status);
    if(!accepted)this.nativeSortieAfterPartySetup=false;
    else if(
      !this.nativePartySetupVisible
      &&(this.automationMode||this.dialogue.skipsPresentation())
    )this.finishNativeSortie();
    return accepted;
  }

  private finishNativeSortie():void{
    if(!this.nativeSortieAfterPartySetup)return;
    this.nativeSortieAfterPartySetup=false;
    nativeSetRuntimeWord02(
      this.nativeCommonRecord??{
        bytes:this.state.memory.bytes.subarray(
          NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
          NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
        )
      },
      0,
      {bytes:this.state.memory.bytes.subarray(
        NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
        NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+2
      )},
      ()=>this.renderer.refresh()
    );
    this.state.memory.writeU8(0x004ae4c0,1);
    // 0x41973C case 3 hides DAT_004B7508 (the NamePut tooltip window),
    // not the four resource-297 campaign command windows.
    this.renderer.hideNativeNameTooltip();
    this.renderer.refresh();
    this.onChange();
    if(this.pendingCampaignScript){
      void this.resumeNativeCampaignSave(true).catch(error=>{
        this.nativeCampaignContinuationError=String(error);
        this.renderer.refresh();
        this.onChange();
      });
    }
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
      requiredChoice:true,pending:false
    };
    this.writeNativePartyIdentityTable(selected);
    nativeProjectScenarioPartyIdentities(
      this.state.units,selected,unit=>this.nativeActorUnitIdForSlot(unit.slot),
      unit=>this.state.memory.readU8(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+4
      )>=0x23
    );
    this.nativePartySetupVisible=false;
    this.partySetupState=undefined;
    this.finishNativeSortie();
    this.onChange();
    return selected;
  }

  cancelPartySetup():void{
    if(!this.partySetupState)return;
    this.nativeSortieAfterPartySetup=false;
    nativeResetPartySetupSelection(this.partySetupState);
    this.writeNativePartyIdentityTable([]);
    if(this.partySelection)this.partySelection={
      ...this.partySelection,status:false,selected:[],pending:false
    };
    this.nativePartySetupVisible=false;
    this.partySetupState=undefined;
    this.onChange();
  }

  async clickTile(x:number,y:number,_preferredUnitSlot?:number){
    if(this.busy)return;
    const unitAtCell=(candidate:S00UnitView)=>{
      if(!this.isNativeActorPresent(candidate))return false;
      const position=this.nativeActorPositionForSlot(candidate.slot);
      return position.x===x&&position.y===y;
    };
    const occupancySlot=nativeMapOccupancyAt(
      x,y,this.state.width,this.state.height,this.state.occupancy
    );
    const occupancyUnit=occupancySlot===undefined||occupancySlot===0xff
      ?undefined:this.state.units.find(candidate=>
        candidate.slot===occupancySlot&&unitAtCell(candidate)
      );
    // 0x454003 resolves the clicked cell through 0x435884. Hover/NamePut and
    // canvas projection order cannot substitute an actor when that native
    // occupancy lookup is empty.
    const unit=occupancyUnit;
    if(this.actionMode==='item'){
      const owner=this.selected;
      const itemId=this.pendingItemId;
      if(!owner||itemId===undefined){this.playUiInvalidSound();return;}
      const selectedSlot=this.selectNativeTargetController({
        kind:'item',owner,target:unit,x,y,mode:4,effectId:itemId,
        targetShape:1,includeOrigin:true
      });
      if(selectedSlot!==0xff&&unit?.slot===selectedSlot){
        const result=await this.useManualItemWithPresentation(
          itemId,selectedSlot,true
        );
        if(result.completed)return;
        this.playUiInvalidSound();
      }
      return;
    }
    if(this.actionMode==='strategy'){
      const owner=this.selected;
      const effectId=this.pendingStrategyEffectId;
      if(!owner||effectId===undefined){this.playUiInvalidSound();return;}
      const strategy=this.availableStrategies()
        .find(row=>row.effectId===effectId);
      if(!strategy){this.playUiInvalidSound();return;}
      const clickTrace={
        x,y,ownerSlot:owner.slot,effectId,
        occupancySlot,unitSlot:unit?.slot,
        selectionMode:strategy.relation===1?3:2,
        ownerFriendlyByte:this.actorRecord(owner).bytes[4]??0xff,
        targetFriendlyByte:unit?this.actorRecord(unit).bytes[4]??0xff:0xff,
        targetHp:unit?this.nativeActorHpForSlot(unit.slot):0,
        targetStatus:unit?this.actorRecord(unit).bytes[0x0c]??0xff:0xff,
        targetClassByte5:unit?this.actorRecord(unit).bytes[5]??0xff:0xff,
        selectedSlot:undefined as number|undefined,executed:false
      };
      this.nativeStrategyClickTrace.push(clickTrace);
      const selectedSlot=this.selectNativeTargetController({
        kind:'strategy',owner,target:unit,x,y,
        mode:clickTrace.selectionMode,effectId,
        targetShape:strategy.effectShape,includeOrigin:strategy.relation===1
      });
      clickTrace.selectedSlot=selectedSlot;
      if(selectedSlot!==0xff&&unit?.slot===selectedSlot){
        clickTrace.executed=true;
        await this.executeNativeStrategy(effectId,selectedSlot,false,true);
      }
      return;
    }
    if(this.actionMode==='attack'){
      if(!this.selected)return;
      const selectedSlot=this.selectNativeAttackTarget(unit,x,y);
      const target=this.state.units.find(
        candidate=>candidate.slot===selectedSlot
      );
      if(selectedSlot!==0xff&&target)await this.executeAttack(target);
      return;
    }
    if(unit){
      // 0x43D538 is still waiting for a movement cell after unit selection.
      // Clicking any other occupied cell, including a friendly actor, falls
      // through to its invalid-target sound branch and keeps that loop active.
      if(
        this.selected&&this.selected!==unit
        &&this.actionMode===undefined&&!this.actionMenuReady
        &&this.reach&&this.nativeManualControllable(this.selected)
      ){
        this.runNativeActionStateSelection(this.selected,x,y);
        return;
      }
      if(this.nativeManualControllable(unit)&&this.nativeActorActed(unit)){
        this.playUiInvalidSound();
        this.presentNativeCenteredMessage(NATIVE_ALREADY_ACTED_FORMAT);
        return;
      }
      if(this.selected&&this.selected!==unit&&this.actionOrigin){
        this.restoreNativeActionOrigin();
      }
      if(
        this.selected===unit
        &&this.nativeManualControllable(unit)
        &&this.currentSide==='player'
        &&!this.nativeActorActed(unit)
        &&this.actionMode===undefined
      ){
        if(this.runNativeActionStateSelection(unit,x,y)!==1){
          this.playUiInvalidSound();
          return;
        }
        if(this.runNativeActionMenuPreparation(unit)!==1){
          this.playUiInvalidSound();
          return;
        }
        this.actionMenuReady=true;
        this.reach=undefined;
        this.renderer.setSelection(unit);
        this.onChange();
        return;
      }
      this.selected=unit;
      this.captureNativeActionOrigin(unit);
      this.actionMenuReady=false;
      this.showUnitSelection(unit);
      this.onChange();
      return;
    }
    if(!this.selected||!this.nativeManualControllable(this.selected)||!this.reach){
      this.playUiInvalidSound();
      return;
    }
    if(this.reach[y*this.state.width+x]===255){
      this.runNativeActionStateSelection(this.selected,x,y);
      return;
    }
    const directions=nativeMovementPath(
      this.state.width,this.state.height,this.reach,s00CostActors(this.state),
      this.costActor(this.selected),x,y,itemCategories,{
        occupancyAt:(cellX,cellY)=>
          this.state.occupancy[cellY*this.state.width+cellX]
      }
    );
    if(!directions.length){
      this.runNativeActionStateSelection(this.selected,x,y);
      return;
    }
    const movementOrigin=this.nativeActorPositionForSlot(this.selected.slot);
    this.selected.x=movementOrigin.x;
    this.selected.y=movementOrigin.y;
    this.selected.direction=this.nativeActorFacingForSlot(
      this.selected.slot
    ).direction;
    this.busy=true;
    this.actionMenuReady=false;
    // Movement presentation begins after 0x43D538 has consumed the target
    // cell. The live movement/attack overlays belong to the preceding
    // selection transaction and must not survive into 0x43A956's path walk.
    // Keep the selected-unit cursor, but clear the native range inputs before
    // the first animation frame. A failed/aborted walk restores the range
    // through showUnitSelection below.
    this.reach=undefined;
    this.renderer.setSelection(this.selected);
    let movementCompleted=false;
    this.beginNativeMovement(this.selected);
    try{
      movementCompleted=await this.renderer.animatePath(
        this.selected,directions,(nextX,nextY,direction)=>{
        this.writeActorPosition(this.selected!,nextX,nextY,direction);
        const terrain=this.state.terrain[nextY*this.state.width+nextX];
        const soundId=nativeMovementSound(nativeClassMovementType(
          this.nativeCharacterClassForSlot(this.selected!.slot)??0xff
        ),terrain);
        if(soundId!==undefined)this.sound.playWrapper(soundId);
      });
      if(!movementCompleted){
        this.restoreNativeActionOrigin();
        this.showUnitSelection(this.selected);
        return;
      }
      this.reach=undefined;
      this.renderer.setSelection(this.selected);
    }finally{
      this.finishNativeMovement(this.selected);
      this.busy=false;
      this.actionMenuReady=movementCompleted;
      this.onChange();
    }
  }

  private runNativeActionStateSelection(
    unit:S00UnitView,x:number,y:number
  ):0|1{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const actor={bytes:this.state.memory.bytes.subarray(
      address-this.state.memory.base,
      address-this.state.memory.base+NATIVE_ACTOR_SIZE
    )};
    const calls:string[]=[];
    let actionBudget=0;
    let pairReads=0;
    const directionValues=this.reach&&this.selected?nativeMovementPath(
      this.state.width,this.state.height,this.reach,s00CostActors(this.state),
      this.costActor(this.selected),x,y,itemCategories,{
        occupancyAt:(cellX,cellY)=>
          this.state.occupancy[cellY*this.state.width+cellX]??0xff
      }
    ):[];
    const directions=Uint8Array.from(directionValues);
    const result=nativeRunBattleActionState43d538(actor,{
      view:this.renderer,
      globalFlags:()=>this.state.memory.readU32(0x004b4230),
      selectUnitPair:()=>pairReads++===0?{x,y}:{x:0xff,y:0xff},
      cellAt:pair=>nativeMapOccupancyAt(
        pair.x,pair.y,this.state.width,this.state.height,
        this.state.occupancy
      )??0xff,
      path:()=>directions,
      neighbor:(_actor,direction)=>nativeAdvanceMapPosition(
        {initialized:true,x:0,y:0},
        {x:actor.bytes[6]??0,y:actor.bytes[7]??0},direction,
        this.state.width,this.state.height,{initialize:()=>{}}
      ),
      unitId:record=>(record.bytes[0]??0)|((record.bytes[1]??0)<<8),
      characterRecord:unitId=>({bytes:this.state.memory.bytes.subarray(
        NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
          -this.state.memory.base,
        NATIVE_CHARACTER_BASE+(unitId+1)*NATIVE_CHARACTER_SIZE
          -this.state.memory.base
      )}),
      actor:slot=>{
        const target=this.state.units.find(candidate=>candidate.slot===slot);
        if(!target)return undefined;
        const targetAddress=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
        return {bytes:this.state.memory.bytes.subarray(
          targetAddress-this.state.memory.base,
          targetAddress-this.state.memory.base+NATIVE_ACTOR_SIZE
        )};
      },
      buffer:()=>new Uint8Array(NATIVE_ACTOR_SIZE),
      isWindowVisible:window=>this.nativeUnitInfoWindowVisible(window),
      attackRange:()=>nativeAttackRange(
        this.costActor(unit),itemCategories,classRanges
      ),
      call:(callAddress,...args)=>{
        calls.push(callAddress);
        if(callAddress==='47467a'){
          const sound=Number(args[1]??0)&0xff;
          if(sound===1)this.playUiCancelSound();
          else if(sound===2)this.playUiInvalidSound();
          return 0;
        }
        if(callAddress==='42f699'){
          const format=args.find(
            (arg):arg is Uint8Array=>arg instanceof Uint8Array
          );
          if(format)this.presentNativeCenteredMessage(format);
          return 1;
        }
        if(callAddress==='406710')return (actor.bytes[4]??0)<0x23?1:0;
        if(callAddress==='425af0'){
          const mask=Number(args[1]??0)&0xff;
          return ((actor.bytes[0x0d]??0)&mask)===mask?1:0;
        }
        if(callAddress==='425ad0')return actor.bytes[0x0e]??0;
        if(callAddress==='4066e0'){
          const mask=Number(args[1]??0)&0xff;
          return (actor.bytes[0x1e]??0)&mask;
        }
        if(callAddress==='43f74f'){
          actionBudget=nativeMovementBudget(
            this.costActor(unit),itemCategories,classMovement
          );
          return actionBudget;
        }
        if(callAddress==='43ff54')return (actor.bytes[5]??0)===0?1:0;
        if(callAddress==='4401a8'){
          const pair=args[1] as {x:number;y:number};
          if(pair.x===x&&pair.y===y)return 0;
          return this.reach?.[pair.y*this.state.width+pair.x]===255?0:1;
        }
        if(callAddress==='435884'){
          const pair=args[0] as {x:number;y:number};
          return nativeMapOccupancyAt(
            pair.x,pair.y,this.state.width,this.state.height,
            this.state.occupancy
          )??0xff;
        }
        if(callAddress==='479795'){
          this.refreshNativeUnitInfo(Number(args[0]??0xffff)&0xffff);
          return 0;
        }
        return 0;
      }
    });
    this.nativeActionStateTrace={result,calls,actionBudget};
    return result;
  }

  private runNativeActionMenuPreparation(
    unit:S00UnitView,action?:number,stopAfterDispatch=false
  ):0|1{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const actor={bytes:this.state.memory.bytes.subarray(
      address-this.state.memory.base,
      address-this.state.memory.base+NATIVE_ACTOR_SIZE
    )};
    const calls:string[]=[];
    let stopped=false;
    let dispatchStopped=false;
    const result=nativeRunUnitActionController43dde3(actor,{
      view:this.renderer,
      globalFlags:()=>this.state.memory.readU32(0x004b4230),
      selectUnitPair:()=>({x:actor.bytes[6]??0,y:actor.bytes[7]??0}),
      cellAt:pair=>nativeMapOccupancyAt(
        pair.x,pair.y,this.state.width,this.state.height,
        this.state.occupancy
      )??0xff,
      path:()=>new Uint8Array(),
      neighbor:(_actor,direction)=>nativeAdvanceMapPosition(
        {initialized:true,x:0,y:0},
        {x:actor.bytes[6]??0,y:actor.bytes[7]??0},direction,
        this.state.width,this.state.height,{initialize:()=>{}}
      ),
      unitId:record=>(record.bytes[0]??0)|((record.bytes[1]??0)<<8),
      characterRecord:unitId=>({bytes:this.state.memory.bytes.subarray(
        NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
          -this.state.memory.base,
        NATIVE_CHARACTER_BASE+(unitId+1)*NATIVE_CHARACTER_SIZE
          -this.state.memory.base
      )}),
      actor:slot=>{
        const targetAddress=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
        return this.state.units.some(candidate=>candidate.slot===slot)
          ?{bytes:this.state.memory.bytes.subarray(
            targetAddress-this.state.memory.base,
            targetAddress-this.state.memory.base+NATIVE_ACTOR_SIZE
          )}:undefined;
      },
      buffer:()=>new Uint8Array(NATIVE_ACTOR_SIZE),
      isWindowVisible:window=>this.nativeUnitInfoWindowVisible(window),
      attackRange:()=>nativeAttackRange(
        this.costActor(unit),itemCategories,classRanges
      ),
      stopBeforeActionInput:()=>{
        if(action===undefined)stopped=true;
        return action===undefined;
      },
      stopAfterActionDispatch:()=>{
        if(stopAfterDispatch)dispatchStopped=true;
        return stopAfterDispatch;
      },
      call:(callAddress,...args)=>{
        calls.push(callAddress);
        if(callAddress==='43d538')return 1;
        if(callAddress==='41df70'){
          const record=args[0] as NativeRecord|undefined;
          if(record?.bytes){
            const targetId=record.bytes[0]!|(record.bytes[1]!<<8);
            const target=this.unitByUnitId(targetId);
            if(target)return this.nativeCharacterClassForSlot(target.slot)??0xff;
            return this.nativeCharacterForActor(record).bytes[0x2b]??0xff;
          }
          return this.nativeCharacterClassForSlot(unit.slot)??0xff;
        }
        if(callAddress==='45f670'){
          const record=args[0] as NativeRecord|undefined;
          if(record?.bytes)return record.bytes[0]!|(record.bytes[1]!<<8);
          return this.nativeActorUnitIdForSlot(unit.slot);
        }
        if(callAddress==='45f650'){
          const address=Number(args[0])>>>0;
          nativeSetRecordDword00_45f650({bytes:this.state.memory.bytes.subarray(
            address-this.state.memory.base,
            address-this.state.memory.base+4
          )},Number(args[1]??0)>>>0);
          return 0;
        }
        if(callAddress==='425af0'){
          const mask=Number(args[1]??0)&0xff;
          return ((actor.bytes[0x0d]??0)&mask)===mask?1:0;
        }
        if(callAddress==='4065d0'){
          const character=args[0] as NativeRecord|undefined;
          return character?.bytes[0x2c]??0;
        }
        if(callAddress==='409580'){
          const effectAddress=Number(args[0]??0)>>>0;
          const classId=Number(args[1]??0)&0xff;
          return this.state.memory.readU8(effectAddress+0x11+classId);
        }
        if(callAddress==='407a09'){
          const character=args[0] as NativeRecord|undefined;
          if(!character?.bytes)return 0;
          return nativeHasEquipmentCategory(
            Array.from({length:3},(_,slot)=>({
              itemId:character.bytes[0x2e+slot*3]??0xff
            })),
            equipmentAttributes,Number(args[2]??0)&0xff
          )?1:0;
        }
        if(callAddress==='43e273'){
          const targetActorSlot=Number(args[0]??0)&0xff;
          const targetActorUnit=this.state.units.find(
            candidate=>candidate.slot===targetActorSlot
          );
          if(!targetActorUnit)return 0;
          const targetActor=this.actorRecord(targetActorUnit);
          const currentTarget=this.state.memory.readU8(0x004b2c28)&0xff;
          if(
            (targetActor.bytes[0x0e]??0)!==7
            &&(this.state.memory.readU32(0x004b4230)&4)===0
          )return currentTarget!==0xff?1:0;
          const origin={
            x:targetActor.bytes[6]??0,y:targetActor.bytes[7]??0
          };
          const occupants=this.state.units.filter(candidate=>
            this.isNativeActorPresent(candidate)
          ).map(candidate=>{
            const address=S00_ACTOR_BASE+candidate.slot*NATIVE_ACTOR_SIZE;
            const record=this.actorRecord(candidate);
            return {
              slot:candidate.slot,
              x:record.bytes[6]??0,y:record.bytes[7]??0,
              hp:this.state.memory.readU32(address+0x10),
              nativeHidden:(this.state.memory.readU8(address+0x0d)&0x80)!==0,
              affiliationByte04:this.state.memory.readU8(address+4)
            };
          });
          const targets=nativeShapeTargetSlots(
            targetActorSlot,origin,Number(args[1]??0)&0xff,0,false,
            occupants,this.state.width,this.state.height,this.state.occupancy
          );
          const selected=nativePreferredShapeTarget(targets,currentTarget);
          return selected!==0xff?1:0;
        }
        if(callAddress==='40d9ee'){
          const base=Number(args[0]??0)>>>0;
          for(let offset=0;offset<=0x10;offset++){
            if(this.state.memory.readU8(base+0x26b+offset)!==0)return 1;
          }
          return 0;
        }
        if(callAddress==='45bba0'){
          const frameAddress=0x004b5e98;
          const frame={bytes:this.state.memory.bytes.subarray(
            frameAddress-this.state.memory.base,
            frameAddress-this.state.memory.base+0x44
          )};
          const view={bytes:this.state.memory.bytes.subarray(
            0x004b4250-this.state.memory.base,
            0x004b4250-this.state.memory.base+0x1b90
          )};
          nativeResetActionMenu(
            frame,Number(args[1]??0)&0xff,Number(args[2]??0)&0xff,view
          );
          return 0;
        }
        if(callAddress==='435110'||callAddress==='435130'){
          const offset=callAddress==='435110'?0x38:0x40;
          this.state.memory.writeU32(
            (Number(args[0])>>>0)+offset,Number(args[1]??0)>>>0
          );
          return 0;
        }
        if(callAddress==='43e440'){
          this.state.memory.writeU32(
            (Number(args[0])>>>0)+0x34,Number(args[1]??0)>>>0
          );
          return 0;
        }
        if(callAddress==='43e460'){
          this.state.memory.writeU32(
            (Number(args[0])>>>0)+0x3c,Number(args[1]??0)>>>0
          );
          return 0;
        }
        if(callAddress==='44a88a'){
          this.renderer.refresh();
          return 0;
        }
        if(callAddress==='479795'){
          this.refreshNativeUnitInfo(Number(args[0]??0xffff)&0xffff);
          return 0;
        }
        if(callAddress==='453e32'){
          const viewBytes=this.nativeBattleViewBytes();
          const view={
            bytes:viewBytes,x:0,y:0,
            width:this.state.width,height:this.state.height,
            cellWidth:this.state.memory.readU32(0x004b4250+0x14),
            cellHeight:this.state.memory.readU32(0x004b4250+0x18)
          };
          nativeRefreshPendingBattleView(view,{
            beginDrawing:()=>{},clearBattlefield:()=>{},
            drawBattlefield:()=>this.renderer.refresh(),endDrawing:()=>{}
          });
          return 0;
        }
        if(callAddress==='406690'){
          nativeClearActorFlag0d(actor,Number(args[1]??0)&0xff);
          return 0;
        }
        if(callAddress==='43fcc9'){
          this.renderer.refreshNativeUnitCell(actor);
          return 0;
        }
        if(callAddress==='43dc21'){
          nativeDispatchActorMenu43dc21({actor},{call:(inner,...innerArgs)=>{
            calls.push(inner);
            if(inner==='4066e0'){
              const mask=Number(innerArgs[1]??0)&0xff;
              return (actor.bytes[0x1e]??0)&mask;
            }
            if(inner==='425af0'){
              const mask=Number(innerArgs[1]??0)&0xff;
              return ((actor.bytes[0x0d]??0)&mask)===mask?1:0;
            }
            if(inner==='4664cb'||inner==='43dc99')return 0xff;
            return 0;
          }});
          return 0;
        }
        if(callAddress==='43dcdc'){
          nativeDispatchShopDialog43dcdc({actor},{call:(inner,..._innerArgs)=>{
            calls.push(inner);
            if(inner==='425af0'){
              const mask=Number(_innerArgs[1]??0)&0xff;
              return ((actor.bytes[0x0d]??0)&mask)===mask?1:0;
            }
            if(inner==='43dd2b')return 0xff;
            return 0;
          }});
          return 0;
        }
        if(callAddress==='45e69a')return action??0xff;
        if(callAddress==='442718'){
          const bits=Number(args[1]??0)&0xff;
          nativeSetRecordByte0dBits(actor,bits);
          return 0;
        }
        return 0;
      }
    });
    this.nativeActionMenuTrace={
      result,stopped,dispatchStopped,action,calls
    };
    return result;
  }

  nativeActionState(){return this.nativeActionStateTrace
    ?{...this.nativeActionStateTrace,calls:[...this.nativeActionStateTrace.calls]}
    :undefined;}

  nativeActionMenuPreparationState(){
    const menuBase=0x004b5e98;
    const menu={
      attack:this.state.memory.readU32(menuBase+0x34),
      strategy:this.state.memory.readU32(menuBase+0x38),
      item:this.state.memory.readU32(menuBase+0x3c),
      wait:this.state.memory.readU32(menuBase+0x40)
    };
    return this.nativeActionMenuTrace?{
      ...this.nativeActionMenuTrace,
      calls:[...this.nativeActionMenuTrace.calls],menu
    }:undefined;
  }

  /** Browser presentation bridge for native window DAT_004B7508. */
  setNativeUnitInfoHost(host:{
    visible():boolean;
    showByUnitId(unitId:number):boolean;
  }){
    this.nativeUnitInfoHost=host;
  }

  private nativeUnitInfoWindowVisible(window:unknown):boolean{
    return window===0x004b7508&&(this.nativeUnitInfoHost?.visible()??false);
  }

  nativeUnitInfoHostState(){
    return {
      visible:this.nativeUnitInfoHost?.visible()??false,
      refreshUnitId:this.nativeUnitInfoRefreshUnitId
    };
  }

  private refreshNativeUnitInfo(unitId:number):void{
    if(this.nativeUnitInfoHost?.showByUnitId(unitId)){
      this.nativeUnitInfoRefreshUnitId=unitId&0xffff;
    }
  }

  nativeAttackTargetState(){
    const trace=this.nativeTargetSelectionTrace;
    return trace?.kind==='attack'?{
      ...trace,calls:[...trace.calls],
      active:Boolean(this.nativeTargetSession)
    }:undefined;
  }

  nativeTargetSelectionState(){
    const trace=this.nativeTargetSelectionTrace;
    return trace?{
      ...trace,calls:[...trace.calls],
      active:Boolean(this.nativeTargetSession)
    }:undefined;
  }

  beginNativeAttackSelection():boolean{
    if(!this.selected)return false;
    if(this.runNativeActionMenuPreparation(
      this.selected,1,true
    )!==1)return false;
    return this.beginAttackSelection();
  }

  beginNativeStrategyAction():boolean{
    if(!this.selected)return false;
    return this.runNativeActionMenuPreparation(
      this.selected,2,true
    )===1;
  }

  beginNativeItemAction():boolean{
    if(!this.selected)return false;
    return this.runNativeActionMenuPreparation(
      this.selected,3,true
    )===1;
  }

  beginAttackSelection(){
    if(!this.selected||!this.nativeManualControllable(this.selected)
      ||!this.isNativeActorPresent(this.selected))return false;
    const reachable=this.attackTargetsFor(this.selected);
    if(!reachable.length){
      this.actionMode=undefined;
      this.onChange();
      return false;
    }
    this.actionMode='attack';
    this.reach=this.attackRangeOverlay(this.selected);
    // 0x45533D(mode 1) leaves control +0x64/+0x68 clear. 0x45218F therefore
    // draws the 0x28 cursor hatch from local_1c instead of the +0x3C movement
    // hatch. The indexed native capture pins both control dwords to zero.
    this.renderer.setSelection(
      this.selected,this.reach,'attack',undefined,0,0
    );
    const position=this.nativeActorPositionForSlot(this.selected.slot);
    this.startNativeTargetController({
      kind:'attack',owner:this.selected,
      x:position.x,y:position.y,mode:1,effectId:0,
      targetShape:this.nativeTargetShapeForActor(
        this.actorRecord(this.selected)
      ),includeOrigin:false
    });
    this.onChange();
    return true;
  }

  /**
   * Host marshalling for the 0x4404BD calls issued by 0x4541A9. The panel's
   * mode/owner/effect arguments stay native; only live records and map state
   * are supplied by the browser.
   */
  private paintNativeTargetUnitInformation(
    targetRecord:NativeRecord,mode:number,targetSlot:number,effectId:number,
    preSurface?:Uint8Array
  ):void{
    const normalizedMode=mode&0xff;
    const ownerSlot=targetSlot&0xff;
    const normalizedEffect=effectId&0xff;
    const defenderId=this.nativeActorUnitId(targetRecord);
    const defender=this.unitByUnitId(defenderId);
    if(!defender)throw new RangeError(
      `Native target row unit ${defenderId} is missing`
    );
    const dependencies:NativeBattleUnitPanelDependencies={
      map:{
        x:targetRecord.bytes[6]??0,y:targetRecord.bytes[7]??0,
        width:this.state.width,height:this.state.height,
        terrain:this.state.terrain
      }
    };
    if(normalizedMode===1){
      const attacker=this.state.units.find(
        unit=>unit.slot===ownerSlot
      );
      if(!attacker)throw new RangeError(
        `Native target row owner slot ${ownerSlot} is missing`
      );
      dependencies.ordinary={
        attacker:this.combatActor(attacker),defender:this.combatActor(defender),
        items:itemCategories,rng:this.rng,
        accuracy:this.nativeOrdinaryAttackChanceForUnits(attacker,defender)
      };
    }else if(normalizedMode===2||normalizedMode===3){
      const attacker=this.state.units.find(
        unit=>unit.slot===ownerSlot
      );
      const effectDefinition=nativeEffectDefinition(normalizedEffect);
      if(!attacker)throw new RangeError(
        `Native target row owner slot ${ownerSlot} is missing`
      );
      if(!effectDefinition)throw new RangeError(
        `Native target row effect ${normalizedEffect} is missing`
      );
      const battleRecords=Array.from({length:0x73},(_,slot)=>({
        bytes:this.state.memory.bytes.subarray(
          S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
          S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
        )
      }));
      const characterRecords=Array.from({length:0x400},(_,unitId)=>({
        bytes:this.state.memory.bytes.subarray(
          NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
            -this.state.memory.base,
          NATIVE_CHARACTER_BASE+(unitId+1)*NATIVE_CHARACTER_SIZE
            -this.state.memory.base
        )
      }));
      const defenderPosition=this.nativeActorPositionForSlot(defender.slot);
      const targetTerrain=defenderPosition.y*this.state.width
        +defenderPosition.x;
      const accuracy={
        direction:0,
        actorBattleRecord:battleRecords[ownerSlot],
        targetBattleRecord:battleRecords[defender.slot],
        battleRecords,characterRecords,effectId:normalizedEffect,
        effectDefinitions:Array.from({length:73},(_,id)=>{
          const definition=nativeEffectDefinition(id);
          if(!definition)throw new RangeError(
            `Missing native effect definition ${id}`
          );
          return definition;
        }),
        items:equipmentAttributes,
        width:this.state.width,height:this.state.height,
        terrain:this.state.terrain,
        leaderCharacterId:this.nativeActorUnitIdForSlot(attacker.slot)
      };
      if(normalizedMode===2){
        dependencies.effect={
          magnitude:{
            effectId:normalizedEffect,
            attack:this.nativeSpiritForUnit(attacker),
            defend:this.nativeSpiritForUnit(defender),
            level:this.nativeCharacterLevelForSlot(attacker.slot),
            attackTier:this.nativeEffectStatusBytesForSlot(
              attacker.slot
            ).byte1a,
            defendTier:this.nativeEffectStatusBytesForSlot(
              defender.slot
            ).byte1a,
            targetHp:this.nativeActorHpForSlot(defender.slot),
            targetMp:this.nativeActorMpForSlot(defender.slot),
            targetClassId:this.nativeCharacterClassForSlot(defender.slot)
              ??0xff,
            terrain:this.state.terrain[targetTerrain]??0xff,
            targetStatus:targetRecord.bytes[0x1e]??0
          },
          accuracy,rng:this.rng
        };
      }else{
        dependencies.reverse={
          value:{
            effectId:normalizedEffect,targetSlot:defender.slot,noRandom:1,
            targetHp:this.nativeActorHpForSlot(defender.slot),
            targetMp:this.nativeActorMpForSlot(defender.slot),
            battleRecord:targetRecord,
            characterRecord:this.nativeCharacterForActor(
              this.actorRecord(defender)
            ),
            slots:this.nativeEquipmentSlotsForSlot(defender.slot),
            items:equipmentAttributes,
            effectRelation:nativeEffectRelation(effectDefinition),
            rng:this.rng
          },
          accuracy
        };
      }
    }else if(normalizedMode===4){
      const item=itemCategories.find(
        candidate=>candidate.id===normalizedEffect
      );
      if(!item)throw new RangeError(
        `Native target row item ${normalizedEffect} is missing`
      );
      dependencies.item={
        restoreValue:item.baseValue,
        maximumHp:this.nativeMaximumHpForUnit(defender),
        maximumMp:this.nativeMaximumMpForUnit(defender),
        eligibilityTarget:{
          statusFlags:this.nativeActorStatusFlagsForSlot(defender.slot),
          classId:this.nativeCharacterClassForSlot(defender.slot)??0xff,
          nativeLevel:this.nativeCharacterLevelForSlot(defender.slot)
        }
      };
    }else{
      return;
    }
    this.renderer.paintNativeBattleUnitInformation(
      targetRecord,normalizedMode,ownerSlot,normalizedEffect,dependencies,
      preSurface
    );
  }

  private startNativeTargetController(input:{
    kind:'attack'|'strategy'|'item';
    owner:S00UnitView;
    target?:S00UnitView;
    x:number;y:number;
    mode:number;effectId:number;targetShape:number;includeOrigin:boolean;
  }):number|undefined{
    const {owner,target}=input;
    const actor={bytes:this.state.memory.bytes.subarray(
      S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
      S00_ACTOR_BASE+(owner.slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
    )};
    const battleRecords=Array.from({length:0x100},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_ACTOR_SIZE
      )};
    });
    const uiState=new Uint8Array(0x1b90);
    const calls:string[]=[];
    const invalidSounds={value:0};
    const currentTarget=target?.slot??0xff;
    const origin={x:actor.bytes[6]??0,y:actor.bytes[7]??0};
    const sameSide=input.mode===3||input.mode===4;
    const originIndex=origin.y*this.state.width+origin.x;
    const occupancy=this.state.occupancy[originIndex]===undefined
      ?undefined:this.state.occupancy;
    const occupants=this.state.units.filter(candidate=>
      this.isNativeActorPresent(candidate)
    ).map(candidate=>{
      const position=this.nativeActorPositionForSlot(candidate.slot);
      return{
        slot:candidate.slot,x:position.x,y:position.y,
        hp:this.nativeActorHpForSlot(candidate.slot),
        nativeHidden:(this.state.memory.readU8(
          S00_ACTOR_BASE+candidate.slot*NATIVE_ACTOR_SIZE+0x0d
        )&0x80)!==0,
        affiliationByte04:this.state.memory.readU8(
          S00_ACTOR_BASE+candidate.slot*NATIVE_ACTOR_SIZE+4
        )
      };
    });
    const nativeTargets=nativeShapeTargetSlots(
      owner.slot,origin,input.targetShape,sameSide?1:0,
      input.includeOrigin,occupants,
      this.state.width,this.state.height,occupancy
    );
    const runtime={currentTarget,validTarget:false};
    const initialTarget=nativePreferredShapeTarget(
      nativeTargets,currentTarget
    );
    const continuation=createNativeStrategyTargetSelection({
      uiState,actorSlot:owner.slot,currentTarget,mode:input.mode,
      effectId:input.effectId,battleRecords,
      globalSelectionFlag:true,globalFallback:0xff,
      dependencies:{
        call:(address,...args)=>{
          calls.push(address);
          if(address==='425ad0'){
            const record=args[0] as {bytes:Uint8Array};
            return record.bytes[0x0e]??0;
          }
          if(address==='43f917'||address==='425b50'){
            return input.targetShape;
          }
          if(address==='435884')return runtime.currentTarget;
          if(address==='406710'){
            return nativeActorFriendlyByte04(args[0] as NativeRecord)?1:0;
          }
          if(address==='42f699'){
            const format=args.find(
              (arg):arg is Uint8Array=>arg instanceof Uint8Array
            );
            if(format)this.presentNativeCenteredMessage(format);
            invalidSounds.value++;
            this.playUiInvalidSound();
            return 1;
          }
          return 0;
        },
        clearTargetGrid:()=>{},
        nativeCreateTargetGrid436586:()=>initialTarget,
        prepareCursor:()=>{},
        targetGridCell:()=>runtime.validTarget?0:0xff,
        setGlobalTargetSlot:slot=>{
          this.state.memory.writeU8(0x004b5dd8,slot&0xff);
        },
        nativePollTargetSelection4541a9:()=>0xff
      }
    });
    const selectorPair=Uint8Array.of(0xff,0xff);
    const unitSelectorState:NativeUnitSelectorState={
      initialized:false,selection:selectorPair,selectionActive:false,
      currentActorSlot:owner.slot
    };
    const startUnitSelector=()=>createNativeUnitSelection4541a9(
      unitSelectorState,input.mode,input.effectId,{
        mainWindow:'main',mapWidth:this.state.width,
        actors:battleRecords,
        currentSelection:()=>selectorPair,
        buffer:(_handle,offset,size)=>{
          const index=offset-0x12c0;
          return Uint8Array.from(
            {length:size},
            (_value,offsetInCell)=>this.state.occupancy[index+offsetInCell]??0xff
          );
        },
        call:(address, ...args)=>{
          calls.push(address);
          if(address==='435884')return runtime.currentTarget;
          if(address==='418c90'){
            return (args[0] as NativeRecord).bytes[0x0c]??0;
          }
          if(address==='406710'){
            return nativeActorFriendlyByte04(args[0] as NativeRecord)?1:0;
          }
          if(address==='45f670'){
            return this.nativeActorUnitId(args[0] as NativeRecord);
          }
          if(address==='44049e'){
            this.renderer.paintDefaultNativeBattleUnitInformation(
              args[0] as NativeRecord
            );
            return 0;
          }
          if(address==='4404bd'){
            this.paintNativeTargetUnitInformation(
              args[0] as NativeRecord,Number(args[1])&0xff,
              Number(args[2])&0xff,Number(args[3])&0xff
            );
            return 0;
          }
          if(address==='453e32'){
            this.renderer.clearNativeBattleUnitInformationOverlay();
            return 0;
          }
          if(address==='42c56b'){
            return this.nativeTargetSession?.unitSelector.action??0;
          }
          return 0;
        }
      }
    );
    const session={
      kind:input.kind,ownerSlot:owner.slot,mode:input.mode,
      effectId:input.effectId,targetShape:input.targetShape,
      includeOrigin:input.includeOrigin,continuation,runtime,
      nativeTargets,calls,invalidSounds,
      unitSelector:{
        state:unitSelectorState,continuation:startUnitSelector(),
        restart:startUnitSelector,
        pair:selectorPair,hoveredSlot:0xff,action:0
      }
    };
    this.nativeTargetSession=session;
    const frame=continuation.next();
    this.nativeTargetSelectionTrace={
      kind:input.kind,actorSlot:owner.slot,currentTarget,
      validTarget:false,selected:frame.selected??0xff,mode:input.mode,
      effectId:input.effectId,
      targetShape:input.targetShape,includeOrigin:input.includeOrigin,
      origin:[origin.x,origin.y],nativeTargets:[...nativeTargets],
      calls,invalidSounds:invalidSounds.value
    };
    this.updateNativeTargetHoverFromCell();
    if(frame.status==='complete'){
      this.nativeTargetSession=undefined;
      return frame.selected??0xff;
    }
    return undefined;
  }

  /** Advances the 0x4541A9 hover transaction for the last pointer cell. */
  private advanceNativeTargetUnitSelector(
    x:number,y:number,slot:number,action:number
  ):void{
    const session=this.nativeTargetSession;
    if(!session)return;
    session.unitSelector.pair[0]=x;
    session.unitSelector.pair[1]=y;
    session.unitSelector.hoveredSlot=slot;
    session.unitSelector.action=action&0xff;
    session.runtime.currentTarget=slot;
    session.unitSelector.state.selectionActive=
      this.state.memory.readU8(0x004b4234)!==0;
    const frame=session.unitSelector.continuation.next();
    if(frame.status==='complete'){
      // 0x45533D calls 0x4541A9 again after an invalid/repeated result. The
      // globals remain initialized, but the inner message loop gets a new
      // transaction so the next pointer hover still reaches 0x4404BD.
      session.unitSelector.continuation=session.unitSelector.restart();
    }
    const trace=this.nativeTargetSelectionTrace;
    if(trace){
      trace.currentTarget=slot;
      trace.calls=[...session.calls];
    }
  }

  /** Advances the 0x4541A9 hover transaction for the last pointer cell. */
  private updateNativeTargetHoverFromCell():void{
    const session=this.nativeTargetSession;
    if(!session)return;
    const x=this.state.memory.readU8(0x004b4248);
    const y=this.state.memory.readU8(0x004b4249);
    const slot=nativeMapOccupancyAt(
      x,y,this.state.width,this.state.height,this.state.occupancy
    )??0xff;
    this.advanceNativeTargetUnitSelector(x,y,slot,0);
  }

  private resumeNativeTargetController(
    target:S00UnitView|undefined,x:number,y:number
  ):number|undefined{
    const session=this.nativeTargetSession;
    if(!session)return undefined;
    session.runtime.currentTarget=target?.slot??0xff;
    session.runtime.validTarget=Boolean(
      target&&session.nativeTargets.includes(target.slot)
    );
    this.advanceNativeTargetUnitSelector(
      x,y,target?.slot??0xff,2
    );
    // 0x45533D distinguishes a real map cell with no actor from the
    // 0xFF/0xFF cancel sentinel. Blank-cell clicks must stay in the polling
    // loop and reach the native invalid-target sound instead of exiting.
    const packed=(x&0xff)===0xff||(y&0xff)===0xff
      ?0xff:((y&0xff)<<8)|(x&0xff);
    const frame=session.continuation.next(packed);
    const trace=this.nativeTargetSelectionTrace;
    if(trace){
      trace.currentTarget=session.runtime.currentTarget;
      trace.validTarget=session.runtime.validTarget;
      trace.selected=frame.status==='complete'
        ?frame.selected??0xff:0xff;
      trace.calls=[...session.calls];
      trace.invalidSounds=session.invalidSounds.value;
    }
    if(frame.status==='complete'){
      this.nativeTargetSession=undefined;
      return frame.selected??0xff;
    }
    return undefined;
  }

  /**
   * One-shot adapter retained for direct callers and tests. Browser game
   * input uses the persistent continuation started with the action mode.
   */
  private selectNativeTargetController(input:{
    kind:'attack'|'strategy'|'item';
    owner:S00UnitView;
    target?:S00UnitView;
    x:number;y:number;
    mode:number;effectId:number;targetShape:number;includeOrigin:boolean;
  }):number{
    const existing=this.nativeTargetSession;
    if(
      existing?.kind!==input.kind||existing?.ownerSlot!==input.owner.slot
    ){
      const started=this.startNativeTargetController(input);
      if(started!==undefined)return started;
    }else{
      this.nativeTargetSession=existing;
    }
    return this.resumeNativeTargetController(
      input.target,input.x,input.y
    )??0xff;
  }

  private selectNativeAttackTarget(
    unit:S00UnitView|undefined,x:number,y:number
  ):number{
    const owner=this.selected;
    if(!owner)return 0xff;
    const actor={bytes:this.state.memory.bytes.subarray(
      S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
      S00_ACTOR_BASE+(owner.slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
    )};
    return this.selectNativeTargetController({
      kind:'attack',owner,target:unit,x,y,mode:1,effectId:0,
      targetShape:this.nativeTargetShapeForActor(actor),includeOrigin:false
    });
  }

  canShowActionMenu(){
    return Boolean(this.openingComplete&&!this.busy&&this.currentSide==='player'
      &&!this.battleEnded
      &&this.selected&&this.isNativeActorPresent(this.selected)
      &&this.nativeManualControllable(this.selected)
      &&!this.nativeActorActed(this.selected)
      &&!this.actionMode&&this.actionMenuReady);
  }

  manualControllable(unit:S00UnitView):boolean{
    return this.nativeManualControllable(unit);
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
    return nativeLearnedStrategies(
      this.nativeCharacterClassForSlot(selected.slot)??0xff,
      this.nativeCharacterLevelForSlot(selected.slot)
    );
  }

  nativeStrategyMenu(
    dialogMode:number,popup:NativeStrategyPopupGeometryInput
  ):NativeStrategyMenuState|undefined{
    const selected=this.selected;
    if(!selected)return undefined;
    const selectedUnitId=this.nativeActorUnitIdForSlot(selected.slot);
    const characterRecord=(unitId:number):NativeRecord=>{
      const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
        -this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_CHARACTER_SIZE
      )};
    };
    const battleRecords:NativeRecord[]=Array.from({length:0x100},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_ACTOR_SIZE
      )};
    });
    const toolbarCommands:number[]=[];
    const details:number[]=[];
    let name=new TextDecoder('gbk').decode(
      nativeFormatUnitName(characterRecord(selectedUnitId))
    );
    let layout:NativeStrategyPopupLayout|undefined;
    const host:NativeStrategyCommandHost={
      actor:this.actorRecord(selected),
      character:characterRecord(selectedUnitId),
      battleRecords,
      occupancy:this.state.occupancy,
      width:this.state.width,
      height:this.state.height,
      items:equipmentAttributes,
      characterRecord,
      nativeInstallStrategyListColumns4654e1:()=>{},
      resetCommands:()=>{},
      selectFirstCommand:()=>{},
      setName:value=>{name=value;},
      updateDetails:values=>{details.push(...values);},
      layoutPopup:input=>nativeLayoutStrategyPopup(input),
      positionControls:value=>{layout=value;}
    };
    const result=nativeRefreshStrategyCommands({
      dialogMode,
      detailRecord:{bytes:new Uint8Array(12)},
      selection:{selected:0},
      toolbar:{send:(_message,_wParam,state)=>{
        const index=state[1]!;
        if(index>=0&&index<0x100)toolbarCommands[index]=state[7]!>>>0;
        return 0;
      }},
      columnTypes:[0,1,2],
      popup
    },host);
    // The arena is an explicit debug fixture whose contract grants Cao Cao all
    // 68 native command IDs regardless of his ordinary class-level table.
    const commands=this.testArena
      ?Array.from({length:0x44},(_,command)=>command)
      :result.commands;
    const available=this.testArena
      ?Array.from({length:0x44},()=>true)
      :result.available;
    const strategies=new Map(
      nativeAllStrategies().map(strategy=>[strategy.effectId,strategy])
    );
    const rows=commands.map(command=>{
      const strategy=strategies.get(command);
      if(!strategy){
        throw new RangeError(
          `Native strategy command ${command} has no effect definition`
        );
      }
      return {
        effectId:command,
        name:strategy.name,
        effectText:nativeStrategyEffectLabel(
          nativeStrategyEffectType(strategy.definition)
        ),
        cost:strategy.cost,
        supported:this.strategyEffectSupported(command),
        iconIndex:strategy.definition.bytes[0x10]??255
      };
    });
    return {
      available,commands,toolbarCommands,rows,name,
      mp:details[0]??this.nativeActorMpForSlot(selected.slot),
      maximumMp:details[2]??this.nativeMaximumMpForUnit(selected),
      layout
    };
  }

  strategyEffectSupported(effectId:number):boolean{
    const id=effectId&255;
    return id<=13||(id>=15&&id<=22)||id===14||id===38
      ||(id>=57&&id<=60)||id===62
      ||(id>=23&&id<=37)||(id>=39&&id<=45)||(id>=46&&id<=56)
      ||id===61||id===63||id===64||id===65||id===66||id===67;
  }

  /**
   * Native 0x41FEC9 scans the fixed 0x68-entry item table for a category-2
   * record whose +0x15 byte equals the requested effect id. The result is only
   * consumed by effects 0x40..0x43, but retaining the complete scan keeps later
   * item-table mutations native-compatible.
   */
  private nativeEffectSourceAvailable(effectId:number):boolean{
    const expected=effectId&255;
    for(let index=0;index<0x68;index++){
      const address=0x004a1140+index*0x19;
      if(
        this.state.memory.readU8(address+0x11)===2
        &&this.state.memory.readU8(address+0x15)===expected
      )return true;
    }
    return false;
  }

  beginItemSelection(itemId:number):boolean{
    if(!this.canShowActionMenu()||!this.selected)return false;
    const item=this.availableManualItems().find(row=>row.itemId===(itemId&255));
    if(!item)return false;
    this.pendingItemId=item.itemId;
    this.actionMode='item';
    const position=this.nativeActorPositionForSlot(this.selected.slot);
    this.renderer.setSelection(
      this.selected,
      this.strategyRangeOverlay(this.selected,1,true),
      'strategy'
    );
    this.startNativeTargetController({
      kind:'item',owner:this.selected,
      x:position.x,y:position.y,mode:4,effectId:item.itemId,
      targetShape:1,includeOrigin:true
    });
    this.onChange();
    return true;
  }

  beginStrategySelection(effectId:number):boolean{
    if(!this.canShowActionMenu()||!this.selected)return false;
    const strategies=this.availableStrategies();
    const index=strategies.findIndex(row=>row.effectId===(effectId&255));
    const strategy=strategies[index];
    if(!strategy||!this.strategyEffectSupported(strategy.effectId))return false;
    if(!nativeStrategyCostAvailable(
      index,strategy.cost,this.nativeActorMpForSlot(this.selected.slot)
    ))return false;
    this.pendingStrategyEffectId=strategy.effectId;
    this.actionMode='strategy';
    this.renderer.setSelection(
      this.selected,this.strategyRangeOverlay(
        this.selected,strategy.effectShape,strategy.relation===1
      ),'strategy'
    );
    const position=this.nativeActorPositionForSlot(this.selected.slot);
    this.startNativeTargetController({
      kind:'strategy',owner:this.selected,
      x:position.x,y:position.y,
      mode:strategy.relation===1?3:2,effectId:strategy.effectId,
      targetShape:strategy.effectShape,includeOrigin:strategy.relation===1
    });
    this.onChange();
    return true;
  }

  setNativeCommonData(input:Uint8Array,rebindEffectTable=false):void{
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
    if(rebindEffectTable){
      this.renderer.reloadNativeEffectTable(this.nativeEffectTable);
    }
  }

  /** Original 0x40C28C DATA character-source initialization. */
  initializeNativeCharacterSources():void{
    resetNativeCharacterTable(this.state.memory);
    this.nativeCharacterSourcesInitialized=true;
  }

  /** Install only the native mode checkpoint; a new game keeps a fresh queue. */
  setNativeCheckpointRuntimeMode(input:Uint8Array):void{
    this.state.memory.writeU8(NATIVE_RUNTIME_MODE_BASE,input[0x2da]);
    this.state.memory.writeU8(NATIVE_RUNTIME_MODE_BASE+1,input[0x2db]);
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
    const characterAddress=NATIVE_CHARACTER_BASE
      +this.nativeActorUnitId(this.actorRecord(unit))*NATIVE_CHARACTER_SIZE;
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

  private preapply69State():NativePreapply69State{
    const memory=this.state.memory;
    const record=(address:number,length:number)=>({
      bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+length
      )
    });
    return{
      globals:record(0x00496c90,0x1a0),
      preBattle:record(0x00494fd0,2),
      scenarioConfig:record(0x00492f90,0x3d0f)
    };
  }

  /**
   * Original 0x412230 invoked by EEX opcode 68. It clears all script flags and
   * the 0x73 scenario actor records, then copies the selected party table from
   * 0x48B350 into the primary records. This must run before opcodes 70/71 write
   * the auxiliary and enemy records consumed by 0x44CC85.
   */
  private resetNativeScenarioActorTable():boolean{
    const records=this.nativeScenarioSetupRecords();
    if(!records?.length)return false;
    const actorIds=new Int32Array(0x73);
    const actorFlags=new Uint16Array(0x73);
    const scriptFlags=Uint8Array.from(
      {length:0x100},(_,index)=>this.scriptFlags[index]??0
    );
    const rosterIds=Array.from({length:16},(_,index)=>
      this.state.memory.readU32(0x0048b350+index*4)
    );
    nativeEexResetActorTableHandler(
      scriptFlags,actorIds,actorFlags,rosterIds
    );
    for(let index=0;index<0x100;index++){
      this.scriptFlags[index]=scriptFlags[index]??0;
    }
    for(let index=0;index<0x73;index++){
      const record=records[index];
      if(!record||record.bytes.length<0x0c)return false;
      const view=new DataView(
        record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
      );
      view.setUint32(0,actorIds[index]>>>0,true);
      view.setUint32(8,actorFlags[index]??0,true);
    }
    return true;
  }

  private preapply70State():NativePreapply70State{
    const memory=this.state.memory;
    const partyIndices:number[]=[];
    for(let index=0;index<0x10;index++){
      const value=memory.readU32(0x0048b350+index*4);
      if(value===0xffff)break;
      partyIndices.push(value);
    }
    return{
      records:this.nativeScenarioSetupRecords(),
      average:nativeActorThresholdAverage41885a({
        itemIndices:()=>partyIndices,
        itemDefinition:index=>({
          bytes:memory.bytes.subarray(
            NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE
              -memory.base,
            NATIVE_CHARACTER_BASE+(index+1)*NATIVE_CHARACTER_SIZE
              -memory.base
          )
        })
      }),
      levelByte:memory.readU8(0x00496e23)
    };
  }

  /**
   * Runtime half of EEX opcode 61. The native 0x4143C2 handler selects this
   * branch through 0x40B922 and forwards its tag-2 target selector directly to
   * 0x45991B. Resource loading and surface drawing remain host sinks; item
   * inventory and actor-state writes stay in the native controller.
   */
  private useScriptItemController(
    itemId:number,quantity:number,parameter:number,targetSelector:number
  ):void{
    const memory=this.state.memory;
    const viewAddress=0x004b4250;
    const view={bytes:memory.bytes.subarray(
      viewAddress-memory.base,viewAddress-memory.base+0x60
    )};
    const actorTable:NativeRecord[]=Array.from({length:0x73},(_,slot)=>{
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      return {bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+NATIVE_ACTOR_SIZE
      )};
    });
    const itemRecord={bytes:memory.bytes.subarray(
      NATIVE_ITEM_TABLE_BASE+(itemId&0xff)*NATIVE_ITEM_RECORD_SIZE
        -memory.base,
      NATIVE_ITEM_TABLE_BASE+(itemId&0xff)*NATIVE_ITEM_RECORD_SIZE
        -memory.base+NATIVE_ITEM_RECORD_SIZE
    )};
    const common=this.nativeCommonRecord;
    const itemPoolHost={
      createDetail:()=>({bytes:new Uint8Array(0)}),
      initializeDetail:()=>{},
      destroyDetail:()=>{},
      suspendPresentation:()=>this.renderer.refresh(),
      openItemDetail:()=>this.renderer.refresh()
    };
    const host:NativeItemUseControllerHost={
      owner:this,
      actorTable,
      view,
      scratchRecord:()=>({bytes:new Uint8Array(0x20)}),
      actorSlot:(unitId:number)=>
        this.state.units.find(unit=>
          this.nativeActorUnitIdForSlot(unit.slot)===(unitId&0xffff)
        )?.slot??0xff,
      messageText:pointer=>this.nativeByteStringAtAddress(pointer),
      call:(address:string,...args:unknown[]):number=>{
        if(address==='4560f0'||address==='45602b'){
          return this.selected
            ?this.nativeActorUnitIdForSlot(this.selected.slot):0xffff;
        }
        if(address==='47fa40')return 0x1000;
        if(address==='47e251'){
          const destination=args[4];
          if(destination instanceof Uint8Array)destination.fill(0);
          return 0;
        }
        if(address==='47467a'){
          const soundId=Number(args[1]??0)&0xff;
          this.sound.playWrapper(soundId);
          return 0;
        }
        if(address==='43fcc9'){
          this.renderer.refresh();
          return 0;
        }
        if(address==='40c6ea')return nativeItemSlotClass(itemRecord);
        if(address==='40c76e')return nativeItemDualFlag(itemRecord)?1:0;
        if(address==='40beb8'){
          const index=Number(args[0]??0)>>>0;
          return index<0x68?NATIVE_ITEM_TABLE_BASE+index*NATIVE_ITEM_RECORD_SIZE:0;
        }
        if(address==='42f699'){
          return this.presentNativeFormattedBattleMessage(args);
        }
        if(address==='40da45'){
          if(!common)throw new Error('Native common record is not loaded');
          const id=Number(args[1]??0)&0xff;
          const stock=Array.from({length:17},(_,index)=>
            this.consumableStockCount(87+index)
          );
          const item=itemCategories.find(row=>row.id===id);
          const result=grantNativeConsumable(
            stock,id,this.money,item?.baseValue??0
          );
          this.money=result.money;
          nativeSetConsumableStock(common,id,result.returned);
          return result.returned;
        }
        if(address==='40d79c'){
          if(!common)throw new Error('Native common record is not loaded');
          return nativeSelectItemPoolSlot(
            common,Number(args[1]??0)&0xff,
            Number(args[2]??0)&0xff,Number(args[3]??0)&0xff,
            itemPoolHost
          );
        }
        return 0;
      }
    };
    nativeRunItemUseController(
      itemId&0xff,quantity&0xff,parameter&0xff,
      targetSelector&0xffff,1,host
    );
    this.renderer.refresh();
    this.onChange();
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

  readNativeCharacterData(input:Uint8Array,refreshUnits=true):void{
    const base=NATIVE_CHARACTER_BASE-this.state.memory.base;
    for(let index=0;index<NATIVE_CHARACTER_SAVE_COUNT;index++){
      const address=base+index*NATIVE_CHARACTER_SIZE;
      // 0x428EB0/0x40BE60 resolve class-0x1000 character objects by this
      // runtime identity word. It is initialized, not serialized by 0x409188.
      this.state.memory.writeU16(
        NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE,
        0x1000|(index&0x0fff)
      );
      const record={bytes:this.state.memory.bytes.subarray(address,address+NATIVE_CHARACTER_SIZE)};
      const offset=NATIVE_CHARACTER_SAVE_OFFSET+index*NATIVE_CHARACTER_SAVE_SIZE;
      nativeReadCharacterRecord(record,input.subarray(offset,offset+NATIVE_CHARACTER_SAVE_SIZE));
    }
    if(!refreshUnits)return;
    for(const unit of this.state.units){
      const unitId=this.state.memory.readU16(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE
      );
      const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
      unit.name=new TextDecoder('gbk').decode(nativeFormatUnitName({
        bytes:this.state.memory.bytes.subarray(
          address-this.state.memory.base,
          address-this.state.memory.base+NATIVE_CHARACTER_SIZE
        )
      }))||nativeCapturedCharacterName(unitId);
      unit.classId=this.state.memory.readU8(address+0x2b);
      unit.nativeUnitByte2b=unit.classId;
      unit.classByte5=this.state.memory.readU8(address+5);
      const actorAddress=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      unit.nativeStateByte1e=this.state.memory.readU8(actorAddress+0x1e);
      unit.nativeStateBytes={
        byte18:this.state.memory.readU8(actorAddress+0x18),
        byte19:this.state.memory.readU8(actorAddress+0x19),
        byte1a:this.state.memory.readU8(actorAddress+0x1a),
        byte1b:this.state.memory.readU8(actorAddress+0x1b),
        byte1c:this.state.memory.readU8(actorAddress+0x1c),
        byte1d:this.state.memory.readU8(actorAddress+0x1d)
      };
      unit.equipmentSlots=Array.from({length:3},(_,slot)=>({
        slot,
        itemId:this.state.memory.readU8(address+0x2e+slot*3),
        byte1:this.state.memory.readU8(address+0x2f+slot*3),
        byte2:this.state.memory.readU8(address+0x30+slot*3)
      }));
      unit.nativeLevel=this.state.memory.readU8(address+0x2c);
      unit.art=nativeUnitSpecialIndex(
        nativeUnitMovementArt({
          bytes:this.state.memory.bytes.subarray(
            address-this.state.memory.base,address-this.state.memory.base+0x48
          )
        }),
        this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+5
        )
      );
      unit.movementTier=unit.nativeStateBytes.byte1d;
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

  nativeOwnedEquipmentRows():Array<{
    tripleIndex:number;itemId:number;level:number;experience:number;
  }>{
    const common=this.nativeCommonRecord;
    if(!common)return [];
    const result:Array<{
      tripleIndex:number;itemId:number;level:number;experience:number;
    }>=[];
    for(let index=0;index<200;index++){
      const offset=0x13+index*3;
      const itemId=common.bytes[offset];
      if(itemId===undefined||itemId===0xff)continue;
      const itemAddress=NATIVE_ITEM_TABLE_BASE
        +itemId*NATIVE_ITEM_RECORD_SIZE;
      const category=this.state.memory.readU8(itemAddress+0x11);
      if(category>=0x3f)continue;
      result.push({
        tripleIndex:index,itemId,
        level:common.bytes[offset+1]??0,
        experience:common.bytes[offset+2]??0
      });
    }
    return result;
  }

  /**
   * Native 0x469C60 enumerates records 0..0xAD through 0x41A190. The shop is
   * not limited to actors currently loaded on the battlefield, so keep the
   * record index as the selection identity throughout the equipment flow.
   */
  nativeShopRoster():NativeShopRosterEntry[]{
    const result:NativeShopRosterEntry[]=[];
    const base=NATIVE_CHARACTER_BASE-this.state.memory.base;
    for(let characterIndex=0;characterIndex<0xae;characterIndex++){
      const offset=base+characterIndex*NATIVE_CHARACTER_SIZE;
      const character={
        bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )
      };
      if(!nativePartyAvailable({byte2a:character.bytes[0x2a]??0xff}))continue;
      result.push({
        characterIndex,
        unitId:this.state.memory.readU16(
          NATIVE_CHARACTER_BASE+characterIndex*NATIVE_CHARACTER_SIZE
        )&0xfff,
        character
      });
    }
    return result;
  }

  equipNativeOwnedItem(
    tripleIndex:number,characterIndex?:number
  ):{
    success:boolean;itemId:number;slot:number;
    characterIndex?:number;unitId?:number;
  }{
    const common=this.nativeCommonRecord;
    const roster=this.nativeShopRoster();
    const selected=characterIndex===undefined
      ?roster[0]
      :roster.find(candidate=>candidate.characterIndex===characterIndex);
    if(!common||!selected){
      return {
        success:false,itemId:0xff,slot:0xff,
        characterIndex:selected?.characterIndex,unitId:selected?.unitId
      };
    }
    const poolOffset=0x13+(tripleIndex&255)*3;
    const itemId=common.bytes[poolOffset]??0xff;
    if(itemId===0xff||tripleIndex<0||tripleIndex>=200){
      return {
        success:false,itemId,slot:0xff,
        characterIndex:selected.characterIndex,unitId:selected.unitId
      };
    }
    const level=common.bytes[poolOffset+1]??0;
    const experience=common.bytes[poolOffset+2]??0;
    const itemAddress=NATIVE_ITEM_TABLE_BASE
      +itemId*NATIVE_ITEM_RECORD_SIZE;
    const item={
      bytes:this.state.memory.bytes.subarray(
        itemAddress-this.state.memory.base,
        itemAddress-this.state.memory.base+NATIVE_ITEM_RECORD_SIZE
      )
    };
    const slot=nativeItemSlotClass(item)&255;
    if(slot>2)return {
      success:false,itemId,slot:0xff,
      characterIndex:selected.characterIndex,unitId:selected.unitId
    };
    const character=selected.character;
    const tables=this.equipmentTables();
    const eligibility=nativeEquipmentSlotEligibility(
      character,itemId,item,tables
    );
    const row=Uint8Array.of(
      itemId,tripleIndex&255,level,experience,0,0,0,0
    );
    const rowCount=this.nativeOwnedEquipmentRows().length;
    let result=false;
    const consume=(record:Uint8Array):0|1=>{
      const consumed=nativeConsumeOwnedItem468d7e(
        {dialogWindow:1,detailViewModel:{},ownerState:character},
        0,
        {
          itemRecordBytes:()=>record,
          endDialog:()=>{},
          call:(address:string,...args:unknown[])=>{
            if(address==='407907')return eligibility;
            if(address==='40c6ea')return nativeItemSlotClass(item)&255;
            if(address==='468cdc'){
              const equipmentOffset=0x2e+slot*3;
              const oldId=character.bytes[equipmentOffset]??0xff;
              if(oldId===0xff)return 1;
              const oldLevel=character.bytes[equipmentOffset+1]??0;
              const oldExperience=character.bytes[equipmentOffset+2]??0;
              const inserted=nativeSelectItemPoolSlot(
                common,oldId,oldLevel,oldExperience,{
                  createDetail:()=>({bytes:new Uint8Array(0)}),
                  initializeDetail:()=>{},
                  destroyDetail:()=>{},
                  suspendPresentation:()=>{},
                  openItemDetail:()=>{}
                }
              );
              if(inserted>199)return 0;
              nativeWriteEquipmentSlotTriplet(character,slot,0xff,0,0);
              return 1;
            }
            if(address==='407d78'){
              nativeWriteEquipmentSlotTriplet(
                character,slot,itemId,level,experience
              );
              return 0;
            }
            if(address==='409500')return selected.unitId;
            return 0;
          }
        }
      );
      if(consumed===1)result=true;
      return consumed;
    };
    nativeRemoveShopItem46bc8d(
      {
        listWindow:1457,inventoryState:common,ownerView:character,
        selectedIndex:tripleIndex
      },
      tripleIndex,
      {
        itemRecordBytes:()=>row,
        controllerCallback:()=>0,
        sendMessage:(_window,message)=>message===0x1028?rowCount:0,
        call:(address,...args)=>{
          if(address==='463f9c')return tripleIndex;
          if(address==='472f30')return 1;
          if(address==='407907')return eligibility;
          if(address==='40d4f3'){
            nativeResetEquipmentTriplet(common,Number(args[1]??0)&255);
            return 0;
          }
          if(address==='468d7e')return consume(args[1] as Uint8Array);
          if(address==='41c3c0')return rowCount;
          return 0;
        }
      }
    );
    if(result){
      const unit=this.state.units.find(candidate=>
        candidate.unitId===selected.unitId
      );
      if(unit)this.syncEquippedSlots(unit);
      this.renderer.refresh();
      this.onChange();
    }
    return {
      success:result,itemId,slot,
      characterIndex:selected.characterIndex,unitId:selected.unitId
    };
  }

  nativeShopPurchasePrice(itemId:number):number{
    const id=itemId&255;
    const address=NATIVE_ITEM_TABLE_BASE+id*NATIVE_ITEM_RECORD_SIZE;
    const offset=address-this.state.memory.base;
    return nativeActorPercentByte12({
      bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_ITEM_RECORD_SIZE
      )
    });
  }

  nativeShopPurchaseQuote(itemId:number):NativeItemPurchaseQuote{
    const common=this.nativeCommonRecord;
    if(!common)throw new Error('Native common record is not loaded');
    const id=itemId&255;
    return nativeItemPurchaseQuote4688eb(
      {
        dialogWindow:1,listWindow:1,
        inventoryState:common,ownerView:{}
      },
      0,
      this.nativeShopPurchaseHost(id,0)
    );
  }

  buyNativeShopConsumable(
    itemId:number,quantity:number
  ):{
    success:boolean;itemId:number;purchased:number;stock:number;
    money:number;
  }{
    const common=this.nativeCommonRecord;
    if(!common)throw new Error('Native common record is not loaded');
    const id=itemId&255;
    const stock=this.consumableStockCount(id);
    const requested=Math.trunc(quantity);
    const quote=this.nativeShopPurchaseQuote(id);
    if(
      nativeConsumableByteIndex(id)===255
      ||requested<1||requested>quote.available
    ){
      return {
        success:false,itemId:id,purchased:0,stock,money:this.money
      };
    }
    const accepted=nativePromptItemQuantity4688eb(
      {
        dialogWindow:1,listWindow:1,
        inventoryState:common,ownerView:{}
      },
      0,
      this.nativeShopPurchaseHost(id,requested)
    );
    const nextStock=this.consumableStockCount(id);
    this.renderer.refresh();
    this.onChange();
    return {
      success:accepted===1&&nextStock===stock+requested,
      itemId:id,purchased:nextStock-stock,
      stock:nextStock,money:this.money
    };
  }

  buyNativeShopEquipment(
    itemId:number,characterIndex?:number
  ):{
    success:boolean;itemId:number;stock:number;money:number;
  }{
    const common=this.nativeCommonRecord;
    if(!common)throw new Error('Native common record is not loaded');
    const roster=this.nativeShopRoster();
    const selected=characterIndex===undefined
      ?roster[0]
      :roster.find(candidate=>candidate.characterIndex===characterIndex);
    if(!selected){
      return {success:false,itemId:itemId&255,stock:0,money:this.money};
    }
    const id=itemId&255;
    const price=this.nativeShopPurchasePrice(id);
    if(
      this.money<price
      ||nativeCountOccupiedItemSlots(common)>=200
    ){
      return {success:false,itemId:id,stock:0,money:this.money};
    }
    const itemAddress=NATIVE_ITEM_TABLE_BASE
      +id*NATIVE_ITEM_RECORD_SIZE;
    const item={
      bytes:this.state.memory.bytes.subarray(
        itemAddress-this.state.memory.base,
        itemAddress-this.state.memory.base+NATIVE_ITEM_RECORD_SIZE
      )
    };
    if(nativeItemSlotClass(item)>2){
      return {success:false,itemId:id,stock:0,money:this.money};
    }
    const record=Uint8Array.of(id,0,1,0,1,0,0,0);
    const accepted=nativeAdjustItemQuantity4684cc(
      {
        dialogWindow:1,listWindow:1,
        inventoryState:common,ownerView:selected.characterIndex
      },
      0,
      {
        itemRecordBytes:()=>record,
        sendMessage:()=>0,
        setDlgItemInt:()=>{},
        call:(address:string,...args:unknown[])=>{
          if(address==='40e070')return price;
          if(address==='40e1d0')return this.money;
          if(address==='40c6ea')return nativeItemSlotClass(item)&255;
          if(address==='472f30')return selected.characterIndex;
          if(address==='4065f0'){
            const slot=Number(args[1]??0)&255;
            return slot<3
              ?selected.character.bytes[0x2e+slot*3]??0xff:0xff;
          }
          if(address==='40d6e0'){
            return nativeCountOccupiedItemSlots(common);
          }
          if(address==='40d28f')return 0;
          if(address==='45f670')return 0;
          if(address==='46d9a4')return 1;
          if(address==='40dc23'){
            const state=nativeConfigSubtractMoney(
              {
                money:this.money,
                byte6:this.nativeConfigByte6,
                byte12:this.nativeConfigByte12
              },
              Number(args[1]??0)
            );
            this.money=state.money;
            return 0;
          }
          if(address==='41c3c0')return 0;
          return 0;
        }
      }
    )===1;
    if(!accepted){
      return {success:false,itemId:id,stock:0,money:this.money};
    }
    const inserted=nativeSelectItemPoolSlot(
      common,id,1,0,{
        createDetail:()=>({bytes:new Uint8Array(0)}),
        initializeDetail:()=>{},
        destroyDetail:()=>{},
        suspendPresentation:()=>{},
        openItemDetail:()=>{}
      }
    );
    const stock=inserted<200?1:0;
    this.renderer.refresh();
    this.onChange();
    return {success:stock===1,itemId:id,stock,money:this.money};
  }

  private nativeShopPurchaseHost(
    itemId:number,requested:number
  ){
    const common=this.nativeCommonRecord;
    if(!common)throw new Error('Native common record is not loaded');
    const itemAddress=NATIVE_ITEM_TABLE_BASE
      +itemId*NATIVE_ITEM_RECORD_SIZE;
    const item={bytes:this.state.memory.bytes.subarray(
      itemAddress-this.state.memory.base,
      itemAddress-this.state.memory.base+NATIVE_ITEM_RECORD_SIZE
    )};
    return {
      itemRecordBytes:()=>Uint8Array.of(itemId,0,0,0,1,0,0,0),
      sendMessage:()=>0,
      setDlgItemInt:()=>{},
      call:(address:string,...args:unknown[])=>{
        if(address==='40e070')return nativeActorPercentByte12(item);
        if(address==='40e1d0')return this.money;
        if(address==='40db3e')return this.consumableStockCount(itemId);
        if(address==='46dd57')return requested;
        if(address==='40dafb'){
          nativeSetConsumableStock(
            common,itemId,Number(args[2]??0)
          );
          return 0;
        }
        if(address==='40dc23'){
          const state=nativeConfigSubtractMoney(
            {
              money:this.money,
              byte6:this.nativeConfigByte6,
              byte12:this.nativeConfigByte12
            },
            Number(args[1]??0)
          );
          this.money=state.money;
          return 0;
        }
        return 0;
      }
    };
  }

  sellNativeShopConsumable(
    itemId:number,quantity:number
  ):{
    success:boolean;itemId:number;sold:number;stock:number;money:number;
  }{
    const common=this.nativeCommonRecord;
    if(!common)throw new Error('Native common record is not loaded');
    const id=itemId&255;
    const item=itemCategories.find(row=>row.id===id);
    const stock=this.consumableStockCount(id);
    const amount=Math.trunc(quantity);
    if(!item||amount<1||amount>stock){
      return {success:false,itemId:id,sold:0,stock,money:this.money};
    }
    let money=this.money;
    const record=Uint8Array.of(
      id,0,0,0,0,0,0,0
    );
    nativePurchaseShopItem46b479(
      {
        dialogWindow:1,
        inventoryState:common,
        listController:{}
      },
      0,
      {
        itemRecordBytes:()=>record,
        setDlgItemInt:()=>{},
        call:(address,...args)=>{
          if(address==='40c7a9')return item.baseValue;
          if(address==='40e1d0')return money;
          if(address==='40db3e')return this.consumableStockCount(id);
          if(address==='46dd57')return amount;
          if(address==='40dafb'){
            nativeSetConsumableStock(common,id,Number(args[2]??0));
            return 0;
          }
          if(address==='40dbed'){
            const state=nativeConfigAddMoney(
              {
                money,
                byte6:this.nativeConfigByte6,
                byte12:this.nativeConfigByte12
              },
              Number(args[1]??0)
            );
            money=state.money;
            this.money=state.money;
            return money;
          }
          return 0;
        }
      }
    );
    const nextStock=this.consumableStockCount(id);
    this.renderer.refresh();
    this.onChange();
    return {
      success:nextStock===stock-amount,
      itemId:id,sold:stock-nextStock,stock:nextStock,money:this.money
    };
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

  nativeWindowMediaEvent(event:NativeBattleWindowMediaEvent):void{
    if(event==='cd-pause')this.audio.pauseMusic();
    else if(event==='cd-resume')this.audio.resumeMusic();
    else if(event==='sound-silence')this.sound.silenceIfBusy();
    else if(event==='sound-replay')nativeReplayPendingSound(this.sound);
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
    this.nativeDisplayTurn=2;
    this.nativeBattleTurnIndex=this.state.memory.readU8(0x004b3d08+2);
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
        this.state.memory.writeU8(address+0x0c,2);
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

  async useManualItem(
    itemId:number,
    targetSlot:number,
    nativeTargetPrevalidated=false
  ):Promise<{completed:boolean;hp:number;mp:number;stock:number}>{
    if(!this.nativeCommonRecord)throw new Error('Native common record is not loaded');
    if(!this.openingComplete||this.battleEnded||this.currentSide!=='player'){
      return {completed:false,hp:0,mp:0,stock:0};
    }
    const owner=this.selected;
    const target=this.state.units.find(unit=>unit.slot===(targetSlot&255));
    const item=itemCategories.find(row=>row.id===(itemId&255));
    if(!owner||!target||!item||!this.isNativeActorPresent(target)
      ||!this.nativeSameSide(target,owner)||!this.isNativeActorPresent(owner)
      ||this.nativeActorActed(owner)){
      return {
        completed:false,
        hp:target?this.nativeActorHpForSlot(target.slot):0,
        mp:target?this.nativeActorMpForSlot(target.slot):0,
        stock:0
      };
    }
    const targetPosition=this.nativeActorPositionForSlot(target.slot);
    if(!this.itemTargetInRange(owner,targetPosition.x,targetPosition.y)){
      return {
        completed:false,
        hp:this.nativeActorHpForSlot(target.slot),
        mp:this.nativeActorMpForSlot(target.slot),stock:0
      };
    }
    if(item.categoryByte<63||item.categoryByte>76){
      throw new RangeError(`Native manual item controller does not handle category ${item.categoryByte}`);
    }
    if(this.consumableStockCount(item.id)===0){
      return {
        completed:false,
        hp:this.nativeActorHpForSlot(target.slot),
        mp:this.nativeActorMpForSlot(target.slot),stock:0
      };
    }
    const action={bytes:new Uint8Array(0x40)};
    const present=!this.automationMode&&!this.dialogue.skipsPresentation();
    let intendedHp=this.nativeActorHpForSlot(target.slot);
    let intendedMp=this.nativeActorMpForSlot(target.slot);
    let itemAnimation:(()=>Promise<boolean>)|undefined;
    let camera:(()=>Promise<void>)|undefined;
    let resource:(()=>Promise<void>)|undefined;
    const restoreHost={call:(address:string,...args:number[]):number=>{
      const slot=args[0]??target.slot;
      const unit=this.state.units.find(row=>row.slot===slot)??target;
      const characterAddress=this.nativeCharacterAddressForUnit(unit);
      if(address==='45533d'){
        if(nativeTargetPrevalidated)return target.slot;
        const effectId=Number(args[4]??item.id)&0xff;
        const effectOffset=0x004af4c0+effectId*0x46-this.state.memory.base;
        const effectShape=nativeEffectShape({bytes:this.state.memory.bytes.subarray(
          effectOffset,effectOffset+0x46
        )});
        return this.selectNativeTargetController({
          kind:'item',owner,target,x:targetPosition.x,y:targetPosition.y,
          mode:Number(args[3]??4)&0xff,effectId,targetShape:effectShape,
          includeOrigin:true
        });
      }
      if(address==='45f670')return this.nativeActorUnitIdForSlot(unit.slot);
      if(address==='41c4e9'){
        const eligibleTarget=this.state.units.find(row=>
          row.slot===(args[1]??target.slot)
        )??target;
        const character=this.nativeCharacterAddressForUnit(eligibleTarget);
        return nativeManualItemEligible(item.categoryByte,{
          statusFlags:this.nativeActorStatusFlagsForSlot(eligibleTarget.slot),
          classId:this.state.memory.readU8(character+0x2b),
          nativeLevel:this.state.memory.readU8(character+0x2c)
        },(args[2]??0)!==0)?1:0;
      }
      if(address==='43c42e'){
        const category=item.categoryByte;
        return this.nativeItemRestoreAmountForSlot(
          category,item.baseValue,unit.slot
        );
      }
      if(address==='403360'){
        return this.nativeActorPackedPositionForSlot(unit.slot);
      }
      if(address==='472c90')return this.nativeActorHpForSlot(unit.slot);
      if(address==='472840')return this.nativeActorMpForSlot(unit.slot);
      if(address==='43f6cd'){
        intendedHp=args[2]??0;
        return intendedHp;
      }
      if(address==='43f70e'){
        intendedMp=args[2]??0;
        return intendedMp;
      }
      if(address==='41c762'){
        if(present)itemAnimation=()=>this.renderer.playNativeItemAction(
          owner,target,item.id,id=>this.sound.playWrapper(id)
        );
        return 0;
      }
      if(address==='455123'){
        if(present)camera=()=>this.followNativeActor(
          Number(args[1])&255,Number(args[2])&255,Number(args[3])&255
        );
        return 0;
      }
      if(address==='450984'){
        if(present)resource=async()=>{
          const actor=this.actorRecord(target);
          const currentHp=nativeWindowDword10(actor);
          const currentMp=nativeWindowDword14(actor);
          const metrics=this.renderer.nativeViewMetrics();
          const projection=new Uint8Array(0x20);
          const data=new DataView(projection.buffer);
          data.setUint32(4,metrics.cameraX,true);
          data.setUint32(8,metrics.cameraY,true);
          data.setUint32(14,metrics.battlefieldWidth,true);
          data.setUint32(18,metrics.battlefieldHeight,true);
          const battleRecords=Array.from({length:0x73},(_,slot)=>({
            bytes:this.state.memory.bytes.subarray(
              S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
              S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
            )
          }));
          const targetPosition=this.nativeActorPositionForSlot(target.slot);
          const frame=nativeProjectBattleViewportCoordinate(
            targetPosition.x|(targetPosition.y<<8),4,3,target.slot,
            {bytes:projection},{objectRecord:id=>battleRecords[id]}
          );
          await this.renderer.showNativeTargetResource(target,{
            branch:nativeActorClassByte5Empty(actor)?'detail':'compact',
            hpChange:Number(args[2]??0)|0,mpChange:Number(args[3]??0)|0,
            statusChange:Number(args[4]??0)>>>0,
            itemGrowth0:Number(args[5]??0)>>>0,
            itemGrowth1:Number(args[6]??0)>>>0,
            finalFlag:Number(args[7]??0)>>>0,zeroMode:0,
            currentHp,currentMp,
            currentStatus:this.state.memory.readU8(
              this.nativeCharacterAddressForUnit(target)+0x2d
            ),
            frameCellX:frame&0xff,frameCellY:(frame>>>8)&0xff,
            objectSelector:Number(args[1]??0xff)&0xff
          });
        };
        return 0;
      }
      if(address==='406650')return this.state.memory.readU8(characterAddress+0x2d);
      if(address==='408950'){
        this.applyNativeUnitGrowth(unit,args[1]??0);
        return 0;
      }
      if(address==='4082d6'){
        this.applyNativeEquipmentExperience(unit,args[1]??0,args[2]??0);
        return 0;
      }
      if(address==='40721b'){
        const bonus=this.nativeEquipmentAttributeForSlot(unit.slot,5);
        unit.maxHp=nativeCharacterMaxHp(this.state.memory.readU32(characterAddress+0x1c),bonus);
        return unit.maxHp;
      }
      if(address==='40724a'){
        const bonus=this.nativeEquipmentAttributeForSlot(unit.slot,6);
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
        const actorAddress=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
        unit.statusFlags=(
          this.state.memory.readU8(actorAddress+0x1e)&~(args[1]??0)
        )&255;
        this.state.memory.writeU8(actorAddress+0x1e,unit.statusFlags);
        return unit.statusFlags;
      }
      if(address==='41dd70'){
        const itemRecord=0x004a1140+item.id*0x19;
        return args[0]===itemRecord
          ?item.baseValue
          :this.state.memory.readU8(characterAddress+0x15);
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
    },
    beginResource:()=>{},
    endResource:()=>{},
    maximumHp:(slot:number)=>this.nativeMaximumHpForUnit(
      this.state.units.find(candidate=>candidate.slot===slot)??target
    ),
    maximumMp:(slot:number)=>this.nativeMaximumMpForUnit(
      this.state.units.find(candidate=>candidate.slot===slot)??target
    ),
    unitName:(slot:number)=>this.nativeUnitNameBytesForSlot(slot),
    className:(classId:number)=>this.nativeClassNameBytes(classId),
    effectName:(effectId:number,classId:number)=>
      this.nativeEffectNameBytes(effectId,classId),
    presentFormattedMessage:(format:Uint8Array,_mode:number,args:readonly Uint8Array[])=>
      this.presentNativeCenteredMessage(format,args),
    battleView:()=>({
      bytes:this.state.memory.bytes.subarray(
        0x004b4250-this.state.memory.base,
        0x004b4250-this.state.memory.base+0x54
      )
    }),
    categoryForItem:(id:number)=>
      itemCategories.find(row=>row.id===(id&255))?.categoryByte??255,
    unitIdAtSlot:(slot:number)=>
      this.nativeActorUnitIdForSlot(slot)};
    const success=nativeManualItemDispatch(
      action,item.id,target.slot,target.slot===owner.slot?0:1,0,
      restoreHost,this.nativeCommonRecord
    );
    const completed=success!==0;
    if(completed){
      if(itemAnimation)await itemAnimation();
      if(camera)await camera();
      if(resource)await resource();
      target.hp=nativeClampActorHp(
        this.actorRecord(target),this.nativeMaximumHpForUnit(target),intendedHp
      );
      target.mp=nativeClampActorMp(
        this.actorRecord(target),this.nativeMaximumMpForUnit(target),intendedMp
      );
      this.commitNativeActionOrigin();
      if((item.categoryByte>=70&&item.categoryByte<=74)||item.categoryByte===76){
        this.refreshNativeUnitAttributes(target);
        target.classId=this.state.memory.readU8(
          this.nativeCharacterAddressForUnit(target)+0x2b
        );
      }
      nativeCommitShopDialog43dda8(
        {actor:this.actorRecord(owner)},item.id,
        {call:(address,..._args)=>{
          if(address==='41dc43')return 1;
          if(address==='442718'){
            nativeSetRecordByte0dBits(this.actorRecord(owner),6);
          }
          return 0;
        }}
      );
      owner.actorFlags=this.state.memory.readU8(
        S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x0d
      );
      owner.acted=(owner.actorFlags&2)!==0;
      this.clearNativeSelection();
      this.renderer.refresh();
      this.onChange();
    }
    return {
      completed,
      hp:this.nativeActorHpForSlot(target.slot),
      mp:this.nativeActorMpForSlot(target.slot),
      stock:this.consumableStockCount(item.id)
    };
  }

  private async useManualItemWithPresentation(
    itemId:number,targetSlot:number,nativeTargetPrevalidated=false
  ):Promise<{completed:boolean;hp:number;mp:number;stock:number}>{
    return this.useManualItem(
      itemId,targetSlot,nativeTargetPrevalidated
    );
  }

  private refreshNativeUnitAttributes(unit:S00UnitView){
    const characterAddress=NATIVE_CHARACTER_BASE
      +this.nativeActorUnitId(this.actorRecord(unit))*NATIVE_CHARACTER_SIZE;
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
    unit.movementTier=unit.nativeStateBytes.byte1d;
    const liveEquipment=this.nativeEquipmentSlotsForSlot(unit.slot);
    unit.equipmentSlots=liveEquipment;
    const attributes=nativeBattleAttributes(
      stats,states,liveEquipment,equipmentAttributes
    );
    unit.attack=attributes.attack;
    unit.defense=attributes.defense;
    unit.agility=attributes.agility;
    unit.luck=attributes.luck;
    unit.spirit=attributes.spirit;
  }

  private ensureNativeCharacterNameCache(unitId:number|undefined):void{
    if(unitId===undefined||unitId<0||unitId>=0x200)return;
    const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+0x37;
    this.nativeCharacterNameCached.add(unitId);
    if(this.state.memory.readU8(address)!==0)return;
    const recordAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
    nativeFormatUnitName({bytes:this.state.memory.bytes.subarray(
      recordAddress-this.state.memory.base,
      recordAddress+NATIVE_CHARACTER_SIZE-this.state.memory.base
    )});
  }

  /**
   * 0x42D5F1 resolves a rendered speaker name to its character record and
   * calls 0x407757 before painting the header. EEX dialogue tokens carry the
   * source display name rather than a numeric character id, so locate that
   * record from the GBK source bytes at character +0x08.
   */
  private ensureNativeCharacterNameCacheForSpeaker(
    speakerToken:string|undefined
  ):number|undefined{
    if(!speakerToken)return undefined;
    this.nativeDialogueSpeakerTokens.add(speakerToken);
    const memory=this.state.memory;
    for(let unitId=0;unitId<0x200;unitId++){
      const source=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+8;
      const offset=source-memory.base;
      let length=0;
      while(length<0x2f&&memory.bytes[offset+length]!==0)length++;
      if(length===0)continue;
      const name=new TextDecoder('gbk').decode(
        memory.bytes.subarray(offset,offset+length)
      );
      if(name!==speakerToken
        &&nativeCapturedCharacterName(unitId)!==speakerToken)continue;
      const cache=nativeCapturedSourceNameCache(unitId);
      memory.bytes.set(
        cache,
        NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+0x37-memory.base
      );
      this.nativeCharacterNameCached.add(unitId);
      this.nativeStorySpeakerNameCache.set(
        unitId,cache
      );
      return unitId;
    }
    return undefined;
  }

  private applyNativeImplicitCaoMaxResources():void{
    const memory=this.state.memory;
    if(memory.readU16(S00_ACTOR_BASE)!==0||memory.readU8(S00_ACTOR_BASE+0x0c)===0){
      return;
    }
    const maxHp=memory.readU32(NATIVE_CHARACTER_BASE+0x1c);
    const maxMp=memory.readU8(NATIVE_CHARACTER_BASE+0x20);
    memory.writeU32(S00_ACTOR_BASE+0x10,maxHp);
    memory.writeU32(S00_ACTOR_BASE+0x14,maxMp);
    const unit=this.state.units.find(candidate=>candidate.slot===0);
    if(unit){
      unit.maxHp=maxHp;unit.maxMp=maxMp;unit.hp=maxHp;unit.mp=maxMp;
    }
  }

  private applyNativeUnitGrowth(unit:S00UnitView,totalExperience:number){
    const characterAddress=this.nativeCharacterAddressForUnit(unit);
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
      unitId:this.nativeActorUnitId(this.actorRecord(unit)),
      level:record.level,experience:record.experience,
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

  /** Shared 0x4082D6 equipment-experience writeback. */
  private applyNativeEquipmentExperience(
    unit:S00UnitView,equipmentSlot:number,gain:number
  ):void{
    const memory=this.state.memory;
    const itemOffset=this.nativeCharacterAddressForUnit(unit)
      +0x2e+(equipmentSlot&0xff)*3;
    const itemId=memory.readU8(itemOffset);
    if(itemId===0xff)return;
    const itemAddress=NATIVE_ITEM_TABLE_BASE+itemId*NATIVE_ITEM_RECORD_SIZE;
    const item={bytes:memory.bytes.subarray(
      itemAddress-memory.base,itemAddress-memory.base+NATIVE_ITEM_RECORD_SIZE
    )};
    const previousLevel=memory.readU8(itemOffset+1);
    const result=nativeEquipmentExperience({
      slot:equipmentSlot&0xff,itemId,
      categoryByte:nativeItemDualFlag(item)?1:0,
      level:memory.readU8(itemOffset+1),
      experience:memory.readU8(itemOffset+2),gain
    });
    memory.writeU8(itemOffset+1,result.level);
    memory.writeU8(itemOffset+2,result.experience);
    this.syncEquippedSlots(unit);
    if(result.level>previousLevel){
      void this.renderer.showNativeEquipmentGrowth(unit.unitId,equipmentSlot);
    }
  }

  /** Original 0x40721B character maximum-HP calculation. */
  private nativeMaximumHpForUnit(unit:S00UnitView):number{
    const character=this.nativeCharacterAddressForUnit(unit);
    const bonus=this.nativeEquipmentAttributeForSlot(unit.slot,5);
    unit.maxHp=nativeCharacterMaxHp(this.state.memory.readU32(character+0x1c),bonus);
    return unit.maxHp;
  }

  /** Original 0x40724A character maximum-MP calculation. */
  private nativeMaximumMpForUnit(unit:S00UnitView):number{
    const character=this.nativeCharacterAddressForUnit(unit);
    const bonus=this.nativeEquipmentAttributeForSlot(unit.slot,6);
    unit.maxMp=nativeCharacterMaxMp(this.state.memory.readU8(character+0x20),bonus);
    return unit.maxMp;
  }

  nativeMaximumHpForSlot(slot:number):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit)throw new RangeError(`Native actor slot ${slot & 0xff} is missing`);
    return this.nativeMaximumHpForUnit(unit);
  }

  nativeMaximumMpForSlot(slot:number):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit)throw new RangeError(`Native actor slot ${slot & 0xff} is missing`);
    return this.nativeMaximumMpForUnit(unit);
  }

  nativeClampHpForSlot(slot:number,requestedHp:number):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit)throw new RangeError(`Native actor slot ${slot & 0xff} is missing`);
    unit.hp=nativeClampActorHp(
      this.actorRecord(unit),this.nativeMaximumHpForUnit(unit),requestedHp
    );
    return unit.hp;
  }

  nativeClampMpForSlot(slot:number,requestedMp:number):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit)throw new RangeError(`Native actor slot ${slot & 0xff} is missing`);
    unit.mp=nativeClampActorMp(
      this.actorRecord(unit),this.nativeMaximumMpForUnit(unit),requestedMp
    );
    return unit.mp;
  }

  /** Ordinary-writeback 0x41DC43 counter-item invocation for item 0x57. */
  private async applyNativeCounterItemWriteback(
    itemId:number,targetSlot:number,targetMode:number,freeUse:number
  ):Promise<boolean>{
    const common=this.nativeCommonRecord;
    const target=this.state.units.find(unit=>unit.slot===(targetSlot&0xff));
    const item=itemCategories.find(row=>row.id===(itemId&0xff));
    if(!common||!target||!item)return false;
    const action={bytes:new Uint8Array(0x40)};
    const presentations:Array<()=>Promise<void>>=[];
    const present=!this.automationMode&&!this.dialogue.skipsPresentation();
    const host={
      beginResource:()=>{},
      endResource:()=>{},
      maximumHp:(slot:number)=>this.nativeMaximumHpForUnit(
        this.state.units.find(candidate=>candidate.slot===slot)??target
      ),
      maximumMp:(slot:number)=>this.nativeMaximumMpForUnit(
        this.state.units.find(candidate=>candidate.slot===slot)??target
      ),
      call:(address:string,...args:number[]):number=>{
        const slot=args[0]??target.slot;
        const unit=this.state.units.find(row=>row.slot===slot)??target;
        const characterAddress=this.nativeCharacterAddressForUnit(unit);
        if(address==='45f670')return this.nativeActorUnitIdForSlot(unit.slot);
        if(address==='41c4e9'){
          const eligibleSlot=args[1]??target.slot;
          const eligible=this.state.units.find(row=>row.slot===eligibleSlot)??unit;
          const character=this.nativeCharacterAddressForUnit(eligible);
          return nativeManualItemEligible(item.categoryByte,{
            statusFlags:this.nativeActorStatusFlagsForSlot(eligible.slot),
            classId:this.state.memory.readU8(character+0x2b),
            nativeLevel:this.state.memory.readU8(character+0x2c)
          },(args[2]??0)!==0)?1:0;
        }
        if(address==='43c42e'){
          return this.nativeItemRestoreAmountForSlot(
            item.categoryByte,item.baseValue,unit.slot
          );
        }
        if(address==='403360'){
          return this.nativeActorPackedPositionForSlot(unit.slot);
        }
        if(address==='4065a0')return 0;
        if(address==='472c90')return this.nativeActorHpForSlot(unit.slot);
        if(address==='472840')return this.nativeActorMpForSlot(unit.slot);
        if(address==='43f6cd'){
          return this.nativeClampHpForSlot(unit.slot,args[2]??0);
        }
        if(address==='43f70e'){
          return this.nativeClampMpForSlot(unit.slot,args[2]??0);
        }
        if(address==='40db3e')return this.consumableStockCount(itemId);
        if(address==='43ff54')return nativeActorClassByte5Empty(
          this.actorRecord(unit)
        )?1:0;
        if(address==='41c762'){
          if(present)presentations.push(()=>this.renderer.playNativeItemAction(
            target,target,itemId,id=>this.sound.playWrapper(id)
          ).then(()=>undefined));
          return 0;
        }
        if(address==='455123'){
          if(present)presentations.push(()=>this.followNativeActor(
            Number(args[1])&255,Number(args[2])&255,Number(args[3])&255
          ));
          return 0;
        }
        if(address==='450984'){
          const currentHp=nativeWindowDword10(this.actorRecord(unit));
          const currentMp=nativeWindowDword14(this.actorRecord(unit));
          if(present)presentations.push(async()=>{
            const metrics=this.renderer.nativeViewMetrics();
            const projection=new Uint8Array(0x20);
            const data=new DataView(projection.buffer);
            data.setUint32(4,metrics.cameraX,true);
            data.setUint32(8,metrics.cameraY,true);
            data.setUint32(14,metrics.battlefieldWidth,true);
            data.setUint32(18,metrics.battlefieldHeight,true);
            const targetPosition=this.nativeActorPositionForSlot(unit.slot);
            const frame=nativeProjectBattleViewportCoordinate(
              targetPosition.x|(targetPosition.y<<8),4,3,unit.slot,
              {bytes:projection},{
                objectRecord:id=>({bytes:this.state.memory.bytes.subarray(
                  S00_ACTOR_BASE+id*NATIVE_ACTOR_SIZE-this.state.memory.base,
                  S00_ACTOR_BASE+(id+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
                )})
              }
            );
            await this.renderer.showNativeTargetResource(unit,{
              branch:nativeActorClassByte5Empty(this.actorRecord(unit))
                ?'detail':'compact',
              hpChange:Number(args[2]??0)|0,mpChange:Number(args[3]??0)|0,
              statusChange:Number(args[4]??0)>>>0,
              itemGrowth0:Number(args[5]??0)>>>0,
              itemGrowth1:Number(args[6]??0)>>>0,
              finalFlag:Number(args[8]??0)>>>0,
              zeroMode:Number(args[7]??0)>>>0,
              currentHp,currentMp,
              currentStatus:this.state.memory.readU8(characterAddress+0x2d),
              frameCellX:frame&0xff,frameCellY:(frame>>>8)&0xff,
              objectSelector:Number(args[1]??0xff)&0xff
            });
          });
          return 0;
        }
        if(address==='479a01'){
          if(present)presentations.push(async()=>{this.renderer.refresh();});
          return 0;
        }
        return 0;
      },
      unitName:(slot:number)=>this.nativeUnitNameBytesForSlot(slot),
      className:(classId:number)=>this.nativeClassNameBytes(classId),
      effectName:(effectId:number,classId:number)=>
        this.nativeEffectNameBytes(effectId,classId),
      presentFormattedMessage:(format:Uint8Array,_mode:number,args:readonly Uint8Array[])=>
        this.presentNativeCenteredMessage(format,args),
      battleView:()=>({bytes:this.nativeBattleViewBytes()}),
      categoryForItem:(id:number)=>
        itemCategories.find(row=>row.id===(id&0xff))?.categoryByte??255,
      unitIdAtSlot:(slot:number)=>this.nativeActorUnitIdForSlot(slot)
    };
    const success=nativeManualItemDispatch(
      action,itemId,target.slot,targetMode,freeUse,host,common
    );
    for(const present of presentations)await present();
    return success!==0;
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
    if(this.runNativeActionMenuPreparation(unit,4)!==1)return false;
    this.commitNativeActionOrigin();
    this.actionMenuReady=false;
    unit.actorFlags=(this.state.memory.readU8(
      S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
    ))&255;
    unit.acted=(unit.actorFlags&2)!==0;
    this.reach=undefined;
    this.renderer.setSelection(unit);
    this.onChange();
    return true;
  }

  cancelSelection(){
    this.restoreNativeActionOrigin();
    this.clearNativeSelection();
    this.onChange();
  }

  cancelActionMode(){
    if(!this.selected||!this.actionMode)return false;
    if(this.nativeTargetSession){
      this.resumeNativeTargetController(undefined,0xff,0xff);
      this.nativeTargetSession=undefined;
    }
    this.actionMode=undefined;
    this.pendingItemId=undefined;
    this.pendingStrategyEffectId=undefined;
    this.actionMenuReady=true;
    this.reach=undefined;
    this.renderer.setSelection(this.selected);
    this.onChange();
    return true;
  }

  playUiSelectionSound():void{
    nativeRefreshSoundUi(this.sound);
  }

  playUiInvalidSound():void{
    this.sound.playWrapper(2);
  }

  playUiCancelSound():void{
    this.sound.playWrapper(1);
  }

  battleSavePatches():NativeBattleSavePatch[]{
    return this.state.units.map(unit=>({
      slot:unit.slot,
      hp:this.nativeActorHpForSlot(unit.slot),
      mp:this.nativeActorMpForSlot(unit.slot),
      x:this.nativeActorPositionForSlot(unit.slot).x,
      y:this.nativeActorPositionForSlot(unit.slot).y,
      stateByte:this.state.memory.readU8(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
      )
    }));
  }

  patchNativeBattleSave(source:Uint8Array){
    const memory=this.state.memory;
    const record=(address:number,length:number)=>({
      bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+length
      )
    });
    return nativeWriteBattleSave(
      source,this.battleSavePatches(),{
        state:record(0x004b3d08,0x508),
        actors:Array.from({length:0x73},(_,slot)=>
          record(S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,NATIVE_ACTOR_SIZE)
        ),
        occupancy:this.nativeSaveOccupancy(),
        headerByte1:memory.readU8(NATIVE_CHARACTER_BASE+0x2c),
        headerString:memory.bytes.subarray(
          0x00492f90+0x3d10-memory.base,
          0x00492f90+0x3d10+0x181-memory.base
        )
      }
    );
  }

  private nativeUnitFromActorRecord(slot:number):S00UnitView|undefined{
    const memory=this.state.memory;
    const actorAddress=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
    const status=memory.readU8(actorAddress+0x0c);
    if(status<1||status>4)return undefined;
    const unitId=memory.readU16(actorAddress);
    if(unitId>=512)return undefined;
    const characterAddress=NATIVE_CHARACTER_BASE
      +unitId*NATIVE_CHARACTER_SIZE;
    const character={bytes:memory.bytes.subarray(
      characterAddress-memory.base,
      characterAddress-memory.base+NATIVE_CHARACTER_SIZE
    )};
    const equipmentSlots=Array.from({length:3},(_,equipmentSlot)=>({
      slot:equipmentSlot,
      itemId:memory.readU8(characterAddress+0x2e+equipmentSlot*3),
      byte1:memory.readU8(characterAddress+0x2f+equipmentSlot*3),
      byte2:memory.readU8(characterAddress+0x30+equipmentSlot*3)
    }));
    const classId=memory.readU8(characterAddress+0x2b);
    const actorFlags=memory.readU8(actorAddress+0x0d);
    const unit:S00UnitView={
      slot,unitId,
      name:new TextDecoder('gbk').decode(nativeFormatUnitName(character))
        ||nativeCapturedCharacterName(unitId),
      x:memory.readU8(actorAddress+6),
      y:memory.readU8(actorAddress+7),
      classId,hp:memory.readU32(actorAddress+0x10),
      maxHp:nativeCharacterMaxHp(
        memory.readU32(characterAddress+0x1c),
        nativeEquipmentAttributeTotal(equipmentSlots,equipmentAttributes,5)
      ),
      mp:memory.readU32(actorAddress+0x14),
      maxMp:nativeCharacterMaxMp(
        memory.readU8(characterAddress+0x20),
        nativeEquipmentAttributeTotal(equipmentSlots,equipmentAttributes,6)
      ),
      attack:0,defense:0,agility:0,luck:0,spirit:0,
      nativeLevel:memory.readU8(characterAddress+0x2c),
      attackMode:memory.readU8(actorAddress+0x0e),
      nativeUnitByte2b:classId,
      classByte5:memory.readU8(characterAddress+5),
      nativeStateByte1e:memory.readU8(actorAddress+0x1e),
      nativeStateBytes:{
        byte18:memory.readU8(actorAddress+0x18),
        byte19:memory.readU8(actorAddress+0x19),
        byte1a:memory.readU8(actorAddress+0x1a),
        byte1b:memory.readU8(actorAddress+0x1b),
        byte1c:memory.readU8(actorAddress+0x1c),
        byte1d:memory.readU8(actorAddress+0x1d)
      },
      art:nativeUnitSpecialIndex(nativeUnitMovementArt(character),
        memory.readU8(actorAddress+5)),
      direction:memory.readU8(actorAddress+0x0f)&3,
      equipmentSlots,
      movementTier:memory.readU8(actorAddress+0x1d),
      actorFlags,statusFlags:memory.readU8(actorAddress+0x1e),
      nativeModifiers:Array.from({length:6},()=>0),
      nativeSaveStateByte:status,
      acted:(actorFlags&2)!==0,
      // Actor +0x04 is the runtime expansion/cache index, not faction.
      // Slots 0..0x22 contain both manually controlled principals and allied
      // AI actors; 0x44E851 must still scan the latter during the ally pass.
      side:nativeS00PrincipalUnit(unitId)
        ?'player':nativeActorFriendlyByte04({
          bytes:memory.bytes.subarray(
            actorAddress-memory.base,actorAddress-memory.base+5
          )
        })?'ally':'enemy',
      hidden:status!==2
    };
    this.refreshNativeUnitAttributes(unit);
    return unit;
  }

  private setNativeScenarioScriptName(fileName:string):void{
    const match=/^S_(\d{1,2})\.EEX$/i.exec(fileName);
    if(!match)return;
    const scenarioId=Number(match[1]);
    if(Number.isInteger(scenarioId)&&scenarioId>=0&&scenarioId<=57){
      this.nativeBattleScenarioId=scenarioId;
      const defaultLimit=battleTurnLimits[scenarioId];
      if(typeof defaultLimit==='number'){
        this.turnLimit=defaultLimit;
        this.state.memory.writeU8(0x004b3d08+3,defaultLimit&0xff);
      }
    }
  }

  nativeScenarioId():number{return this.nativeBattleScenarioId;}

  nativeBattleSceneEntryState(){
    return {
      entered:this.nativeBattleSceneEntered,
      mapId:this.nativeBattleSceneEntered?this.state.mapId:undefined,
      runtimeMode:this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)
    };
  }

  async loadNativeBattleSave(
    source:Uint8Array,onChange=()=>{},eventScriptName?:string
  ):Promise<void>{
    if(eventScriptName)this.setNativeScenarioScriptName(eventScriptName);
    const records=nativeReadBattleSave(source);
    this.nativeStoryHeaderTitle='';
    this.nativeStoryHeaderLocation='';
    this.nativeSortieAfterPartySetup=false;
    this.renderer.hideNativeFloatingCommands();
    const bySlot=new Map(records.map(record=>[record.slot,record]));
    const memory=this.state.memory;
    const stateOffset=0x004b3d08-memory.base;
    const state={bytes:memory.bytes.subarray(stateOffset,stateOffset+0x508)};
    const actorRecords=Array.from({length:0x73},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const occupancy=new Uint8Array(NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE);
    nativeReadBattleStateStream(state,actorRecords,occupancy,source);
    // The serialized header stores state[+0x02] + 1. After 0x44F6E6 has
    // decoded the authoritative runtime page, the zero-based turn and display
    // turn must both come from state itself; reusing source[2] displays one
    // turn too high on every loaded battle.
    this.currentTurn=memory.readU8(0x004b3d08+2);
    this.nativeDisplayTurn=(this.currentTurn+1)&0xff;
    this.nativeBattleTurnIndex=this.currentTurn;
    // 0x47631D formats both the current turn and DAT_004B3D08+0x03. The
    // serialized state carries the battle's own limit, which may differ from
    // the scenario default (Sv08 slots use 25 while S_31 defaults to 20).
    this.turnLimit=memory.readU8(0x004b3d08+3);
    this.state.mapId=memory.readU8(0x004b3d08);
    // 0x44F6E6 restores the serialized runtime page. Only mode 3 is already a
    // live battlefield; mode 2 restores a campaign story scene.
    this.nativeBattleSceneEntered=
      memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3;
    this.nativeBattleSaveLoadTrace={
      phase:memory.readU8(0x004b3d08+5),
      mapId:this.state.mapId,
      currentTurn:this.currentTurn,turnLimit:this.turnLimit
    };
    const nativeMap=(nativeTerrainIndex as Record<string,{
      width:number;height:number;terrain:{value:number[]};
    }>)[String(this.state.mapId)];
    if(!nativeMap)throw new RangeError(
      `Missing native map ${this.state.mapId}`
    );
    this.state.width=nativeMap.width;
    this.state.height=nativeMap.height;
    this.state.terrain=nativeMap.terrain.value.slice();
    this.state.terrainOverlay.clear();
    this.state.markers=[];
    // 0x44C188 clears the native marker layer, then 0x456DE6 consumes the
    // 250 five-byte records restored at DAT_004B3D08+0x19. Types below four
    // populate the 0x640-byte marker layer; larger types compose Gate.E5
    // artwork into the 3x3 neighbourhood. Every active record writes the
    // terrain byte to the native map layer at +0x640.
    for(let entry=0;entry<0xfa;entry++){
      const offset=0x19+entry*5;
      const x=state.bytes[offset]??0xff;
      const y=state.bytes[offset+1]??0xff;
      const terrain=state.bytes[offset+2]??0;
      const appearance=state.bytes[offset+4]??0xff;
      if(appearance===0xff)continue;
      if(x>=this.state.width||y>=this.state.height){
        throw new RangeError(`Native battle object ${entry} is outside the map`);
      }
      const index=y*this.state.width+x;
      if(appearance<4){
        this.state.markers.push({x,y,kind:appearance});
      }else{
        this.state.terrainOverlay.set(index,{
          original:this.state.terrain[index]??0,
          replacement:terrain,
          token:state.bytes[offset+3]??0,
          appearance
        });
      }
      this.state.terrain[index]=terrain;
    }
    const loadedUnits=actorRecords.map((_record,slot)=>
      this.nativeUnitFromActorRecord(slot)
    ).filter((unit):unit is S00UnitView=>unit!==undefined);
    this.state.units=loadedUnits;
    for(const unit of this.state.units){
      const record=bySlot.get(unit.slot);
      if(!record||record.unitId!==unit.unitId)continue;
      applyNativeBattleSaveActor(unit,record,actorRecords[unit.slot]!.bytes);
    }
    this.state.occupancy=Array.from(
      occupancy.subarray(0,this.state.width*this.state.height)
    );
    this.clearNativeSelection(false);
    await this.renderer.reloadNativeMap();
    onChange();
    this.onChange();
  }

  /**
   * 0x44D427 turns the scenario records into a fresh native battle session.
   * The checked-in state snapshots are the captured result of 0x44CC85 and
   * 0x442613. Copy only battle-owned regions and scenario character records so
   * campaign/common data already held by the running session is preserved.
   */
  private async presentNativeBattleEntryTransition():Promise<void>{
    const scenario=this.nativeBattleScenarioId&0xff;
    const name=(battleMapNames as readonly string[])[scenario]
      ??`S_${String(scenario).padStart(2,'0')}`;
    // 0x44D427 starts with 0x474619 -> 0x4744D4 (stop CD audio),
    // 0x474652 (stop the shared sound channel), then 0x4746CA(id 4).
    // The title holds SE04.WAV as a looping sound until the entry
    // transaction reaches its closing 0x474652.
    nativeStopMusic(this.music);
    nativeStopSound(this.sound);
    nativePlaySoundAndSetBusy(this.sound,4);
    // 0x413D13 case 3 leaves the toolbar window alive immediately, while the
    // dynamic map/turn labels remain pending until the opening side passes
    // return player command. Commit that owner before the first map draw.
    this.renderer.setNativeHud(
      name,'',false,1,this.turnLimit,false,true,false,true,true
    );
    // 0x44D427 presents the 640x400 LOGO surface in the startup client before
    // the battle window is maximized. Direct scenario URLs have not passed
    // through the startup load path, so restoring the native client here is
    // part of the transition rather than an assumption about the host size.
    this.renderer.setNativeWindowMaximizedState(false,false);
    await this.renderer.presentNativeBattleEntryTitle(name);
    // 0x44D427 remains in the title transaction while 0x403340(...,0x1E)
    // and 0x42C4E0 hold for thirty native ticks. The closing 0x474652 only
    // runs after that wait, so stopping with the renderer's 10+3 tick fade
    // alone made SE04.WAV less than one quarter of its native duration.
    await waitForPlaybackDeadline(
      nativeDeadline(nativePlaybackNowMs(),30)
    );
    nativeStopSound(this.sound);
    // Size the host before the map frame is ready, but do not expose the
    // enlarged startup canvas with only part of the 640x440 title image.
    this.renderer.setNativeWindowMaximizedState(true,false);
  }

  private async resetNativeBattleSession44d427():Promise<void>{
    // 0x42C223 reseeds through 0x47FB05(GetTickCount()%0x7FFFFFFF) before
    // every 0x44F053 battle-session entry. The browser monotonic clock is the
    // host sink for GetTickCount.
    const rngSeed={value:this.rng.state};
    nativeSetGdiState(
      rngSeed,Math.trunc(performance.now())%0x7fffffff
    );
    this.rng.state=rngSeed.value>>>0;
    const fresh=this.scenarioId===0
      ?loadS00State()
      :await loadNativeScenarioState(this.scenarioId);
    // Campaign queue scripts can switch from the initially requested scenario
    // to a different battle. Actor expansion still follows the captured
    // campaign prefix, but the 0x44D427 battle record belongs to the loaded
    // S_NN script rather than the query's original scenario.
    const battleStateSource=this.nativeBattleScenarioId===this.scenarioId
      ?fresh
      :await loadNativeScenarioState(this.nativeBattleScenarioId);
    const memory=this.state.memory;
    // 0x44D427 begins with 0x42C410(&DAT_004B0770, *battleState), copying the
    // selected scenario id into common byte +5 before actors are expanded.
    if(this.nativeCommonRecord){
      nativeConfigSetByte05b(this.nativeCommonRecord,battleStateSource.mapId);
    }
    const copyFrom=(source:S00State,address:number,length:number)=>{
      const offset=address-memory.base;
      memory.bytes.set(
        source.memory.bytes.subarray(offset,offset+length),offset
      );
    };
    const priorFriendlyOrders=Array.from({length:0x23},(_,slot)=>
      memory.readU8(S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE+0x0b)
    );
    const priorPrincipalStats=Array.from({length:0x23},(_,slot)=>{
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      return nativeS00PrincipalUnit(memory.readU32(address))
        ?{slot,hp:memory.readU32(address+0x10),mp:memory.readU32(address+0x14)}
        :undefined;
    }).filter((row):row is {slot:number;hp:number;mp:number}=>row!==undefined);
    copyFrom(battleStateSource,0x004b3d08,0x508);
    copyFrom(fresh,S00_ACTOR_BASE,0x73*NATIVE_ACTOR_SIZE);
    const setupRecordOffset=0x00492f90+0x2044-memory.base;
    for(let slot=0;slot<0x73;slot++){
      const targetOffset=setupRecordOffset+slot*0x40;
      const record=fresh.nativeScenarioRecords?.[slot];
      if(record)memory.bytes.set(record.bytes,targetOffset);
      else memory.bytes.fill(0,targetOffset,targetOffset+0x40);
    }
    const freshSlots=new Set(fresh.units.map(unit=>unit.slot));
    for(const row of priorPrincipalStats){
      const address=S00_ACTOR_BASE+row.slot*NATIVE_ACTOR_SIZE;
      memory.writeU32(address+0x10,row.hp);
      memory.writeU32(address+0x14,row.mp);
    }
    for(let slot=0;slot<0x73;slot++){
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      const actor={bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+NATIVE_ACTOR_SIZE
      )};
      if(!freshSlots.has(slot)){
        nativeResetActorRecord(actor,slot);
        continue;
      }
      if(memory.readU32(address)===0xffff)continue;
      nativeClearActorFlag0d(actor,0x80);
      nativeClearStatusMask1e(actor,0x1e);
      if(memory.readU8(address+0x0c)!==2){
        memory.writeU8(address+0x0c,1);
        memory.writeU8(address+6,0xff);
        memory.writeU8(address+7,0xff);
      }
      if(
        slot<0x23&&memory.readU8(address+0x0c)!==0
        &&nativeActorClassByte5Empty(actor)
      )nativeSetBoundedEffectState(actor,7);
    }
    // 0x44D427 clears the runtime command/side/weather fields and the 250
    // five-byte save markers before expanding the selected scenario records.
    for(const offset of [1,2,5,8,9,10,0x0b,0x0c,0x0d,0x0e,0x0f,0x10]){
      memory.writeU8(0x004b3d08+offset,0);
    }
    this.nativeBattleTurnIndex=0;
    memory.writeU8(0x004b3d08+4,0);
    memory.writeU8(0x004b3d08+0x11,0);
    memory.writeU32(0x004b3d08+0x14,1);
    memory.bytes.fill(
      0xff,0x004b3d08+0x19-memory.base,
      0x004b3d08+0x19+0xfa*5-memory.base
    );
    // 0x442613/0x44274C do not write +0x0B. Friendly order bytes therefore
    // survive the actor-table reset; 0x44DA7A later rewrites only enemy slots.
    for(let slot=0;slot<priorFriendlyOrders.length;slot++){
      memory.writeU8(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE+0x0b,
        priorFriendlyOrders[slot]!
      );
    }
    for(const unit of fresh.units){
      if(unit.slot<0x0f||nativeS00PrincipalUnit(unit.unitId))continue;
      copyFrom(
        fresh,
        NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE,
        NATIVE_CHARACTER_SIZE
      );
    }
    this.state.mapId=fresh.mapId;
    this.state.width=fresh.width;
    this.state.height=fresh.height;
    this.state.terrain=fresh.terrain.slice();
    this.state.occupancy=fresh.occupancy.slice();
    this.state.markers=[];
    this.state.terrainOverlay=new Map();
    this.state.units=fresh.units.map(unit=>{
      if(unit.hidden){unit.x=0xff;unit.y=0xff;}
      const principal=priorPrincipalStats.find(row=>row.slot===unit.slot);
      if(principal){unit.hp=principal.hp;unit.mp=principal.mp;}
      return unit;
    });
    const scenarioRecords=this.nativeScenarioSetupRecords();
    this.state.nativeScenarioRecords=scenarioRecords;
    this.state.nativeScenarioConfigRecords=scenarioRecords;
    this.currentTurn=0;
    this.currentSide='player';
    this.battleStarted=true;
    this.battleEnded=false;
    this.selected=undefined;
    this.reach=undefined;
    this.actionMode=undefined;
    this.writeNativeAiActionOrder('enemy');
    this.clearNativeTurnCommandState();
    this.nativeCampaignBattlePrepared=false;
    this.finalizeNativeBattleCharacterPresentation();
    await this.presentNativeBattleEntryTransition();
    await this.renderer.reloadNativeMap();
    this.renderer.refresh();
    this.onChange();
  }

  private finalizeNativeBattleCharacterPresentation():void{
    const memory=this.state.memory;
    restoreNativeCharacterSourceNames(memory);
    // 0x407757 writes the formatted name into the live character record. A
    // fresh campaign load starts with only the leader cached; 0x45CE6D then
    // formats every character accepted by 0x41A190 while drawing the party
    // candidate bank. The battle status path additionally formats active
    // actors (0x4430E0). Scenario expansion can replace roster records, so
    // clear the transient cache and restore only this chapter's observed
    // 0x42D5F1 speaker writes before the native availability/status passes.
    for(let index=0;index<0x200;index++){
      const recordOffset=NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE
        -memory.base;
      memory.bytes.fill(
        0,recordOffset+0x37,recordOffset+NATIVE_CHARACTER_SIZE
      );
    }
    for(const [index,cache] of this.nativeStorySpeakerNameCache){
      memory.bytes.set(
        cache,
        NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE+0x37-memory.base
      );
    }
    for(let index=0;index<0x200;index++){
      const available=nativePartyAvailable({
        byte2a:memory.readU8(
          NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE+0x2a
        )
      });
      if(available)this.ensureNativeCharacterNameCache(index);
    }
    for(let slot=0;slot<0x73;slot++){
      const actorAddress=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      const unitId=memory.readU16(actorAddress);
      const status=memory.readU8(actorAddress+0x0c);
      if(unitId>=0x200||status===0||unitId>=0xae)continue;
      this.ensureNativeCharacterNameCache(unitId);
    }
    for(const token of this.nativeDialogueSpeakerTokens){
      this.ensureNativeCharacterNameCacheForSpeaker(token);
    }
  }

  private async centerNativeBattlefieldAtActiveActor(
    resetView:boolean
  ):Promise<void>{
    const memory=this.state.memory;
    const battleRecords=Array.from({length:0x73},(_,slot)=>({
      bytes:memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-memory.base
      )
    }));
    const coordinates=new Uint8Array(2);
    nativeFindBattleCoordinates44c38b(coordinates,0,{
      actor:slot=>battleRecords[slot],readWord:address=>memory.readU16(address),
      call:(address,...args)=>{
        if(address==='418c90')return (args[0] as NativeRecord).bytes[0x0c]??0;
        if(address==='403360'){
          const slot=battleRecords.indexOf(args[0] as NativeRecord);
          if(slot<0)throw new RangeError('Camera actor is not in the battle table');
          return S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE+6;
        }
        return 0;
      }
    });
    const view=this.renderer.nativeBattlefieldRangeViewBytes().slice();
    const data=new DataView(view.buffer,view.byteOffset,view.byteLength);
    if(resetView){
      data.setUint32(0x04,0,true);
      data.setUint32(0x08,0,true);
      data.setUint32(0x48,0,true);
      data.setUint32(0x4c,0,true);
    }
    if(resetView){
      data.setUint32(0x14,this.renderer.nativeInitialBattleCameraWidth(),true);
      data.setUint32(
        0x18,this.renderer.nativeViewMetrics().battlefieldHeight,true
      );
    }
    const steps=nativeCenterCameraOnTile({
      record:{bytes:view},x:coordinates[0]!,y:coordinates[1]!,
      mapWidth:this.state.width,mapHeight:this.state.height
    });
    for(const step of steps){
      await this.renderer.showNativeCameraStep(step.x,step.y);
    }
    if(resetView)this.renderer.finalizeNativeBattleRangeView();
    nativeCopyDialogPosition({
      bytes:this.renderer.nativeBattlefieldRangeViewBytes()
    });
    this.nativeBattleViewBytes();
    if(this.nativeEnvironmentSettings().autoMinimap){
      this.renderer.syncNativeSmallMapViewportState();
    }
  }

  /** Expand the current EEX-generated scenario records through 0x44CC85. */
  private async expandCampaignBattleUnits():Promise<boolean>{
    const records=this.nativeScenarioSetupRecords();
    if(!records?.length)return false;
    const memory=this.state.memory;
    // Campaign battles reach 0x44CC85 after EEX has selected the battlefield.
    // The sibling 0x44D427 prologue stores that selected map in common +5.
    if(this.nativeCommonRecord){
      nativeConfigSetByte05b(this.nativeCommonRecord,this.state.mapId);
    }
    const record=(address:number,length:number)=>({bytes:memory.bytes.subarray(
      address-memory.base,address-memory.base+length
    )});
    const battleRecords=Array.from({length:0x73},(_,slot)=>
      record(S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,NATIVE_ACTOR_SIZE)
    );
    for(let slot=0;slot<battleRecords.length;slot++){
      nativeResetActorRecord(battleRecords[slot]!,slot);
    }
    this.state.occupancy.fill(0xff);
    const classGrowthTable=record(
      NATIVE_CLASS_GROWTH_BASE,0x35*NATIVE_CLASS_GROWTH_RECORD_SIZE
    ).bytes;
    const viewMetrics=this.renderer.nativeViewMetrics();
    const view={bytes:this.nativeBattleViewBytes().slice(),x:0,y:0,
      width:this.state.width,height:this.state.height,
      cellWidth:viewMetrics.battlefieldWidth,
      cellHeight:viewMetrics.battlefieldHeight};
    const host:NativeBattleExpansionHost={
      width:this.state.width,height:this.state.height,
      occupancy:this.state.occupancy,terrain:this.state.terrain,
      movementTable:NATIVE_TERRAIN_MOVEMENT,battleRecords,
      characterRecord:index=>record(
        NATIVE_CHARACTER_BASE+(index&0x1ff)*NATIVE_CHARACTER_SIZE,
        NATIVE_CHARACTER_SIZE
      ),
      // 0x409560, called by 0x442890, reads the presentation mode at common
      // +6. Passing the separate 0x4AC63C runtime-save record selected the
      // wrong class-upgrade branch for generated enemy unit IDs.
      runtimeConfig:()=>record(NATIVE_COMMON_RECORD_BASE,16),
      classGrowthTable:()=>classGrowthTable,
      equipmentItems:()=>equipmentAttributes as NativeItemAttribute[],
      nativeLoadDataResource41b51e:()=>{},
      nativeLoadCharacterSlot41b606:unitId=>loadNativeCharacterRecordSource(
        unitId&0x1ff,memory
      ),
      battleActorRecord:slot=>battleRecords[slot]!,
      equipmentTables:()=>this.equipmentTables(),
      markEquipmentDiscovered:index=>{this.nativeItemDiscovery[index&255]=1;},
      refreshUnit:()=>{},
      battleView:()=>view,
      renderClassLayer:()=>{},drawCells:()=>{},
      showInvalidActorClass:()=>{},validateMove:()=>true,
      battlefieldWidth:()=>this.state.width,
      battlefieldHeight:()=>this.state.height
    };
    nativeExpandScenarioBattleUnits(records,host);
    this.finalizeNativeBattleCharacterPresentation();
    for(let slot=0;slot<battleRecords.length;slot++){
      const actor=battleRecords[slot]!;
      nativeClearActorFlag0d(actor,0x80);
      nativeClearStatusMask1e(actor,0x1e);
      if(actor.bytes[0x0c]===undefined||actor.bytes[0x0c]===0)continue;
      if(
        slot<0x23&&actor.bytes[5]===0
      )nativeSetBoundedEffectState(actor,7);
      nativeRestoreBattleActorPresentation(actor,{
        characterRecord:index=>record(
          NATIVE_CHARACTER_BASE+(index&0x1ff)*NATIVE_CHARACTER_SIZE,
          NATIVE_CHARACTER_SIZE
        ),
        loadUnitMovementResource:()=>{},copyUnitMovementBank:()=>{},
        renderClassLayer:()=>{}
      });
    }
    const units:S00UnitView[]=[];
    for(let slot=0;slot<battleRecords.length;slot++){
      const actor=battleRecords[slot]!;
      const unitId=memory.readU32(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE
      )&0xffff;
      if(unitId===0xffff)continue;
      const actorAddress=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      const characterAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
      const x=memory.readU8(actorAddress+6),y=memory.readU8(actorAddress+7);
      const actorFlags=memory.readU8(actorAddress+0x0d);
      const direction=memory.readU8(actorAddress+0x0f);
      const classId=memory.readU8(characterAddress+0x2b);
      const equipmentSlots=Array.from({length:3},(_,equipmentSlot)=>({
        slot:equipmentSlot,
        itemId:memory.readU8(characterAddress+0x2e+equipmentSlot*3),
        byte1:memory.readU8(characterAddress+0x2f+equipmentSlot*3),
        byte2:memory.readU8(characterAddress+0x30+equipmentSlot*3)
      }));
      const combat=nativeBattleAttributes(
        Array.from({length:5},(_,index)=>
          memory.readU8(characterAddress+0x15+index)
        ),
        Array.from({length:5},(_,index)=>
          memory.readU8(actorAddress+0x18+index)
        ),
        equipmentSlots,equipmentAttributes
      );
      const character=record(characterAddress,NATIVE_CHARACTER_SIZE);
      const art=nativeUnitSpecialIndex(
        nativeUnitMovementArt(character),memory.readU8(actorAddress+5)
      );
      units.push({
        slot,unitId,name:`unit-${unitId}`,x,y,classId,
        hp:memory.readU32(actorAddress+0x10),maxHp:memory.readU32(characterAddress+0x1c),
        mp:memory.readU32(actorAddress+0x14),maxMp:memory.readU8(characterAddress+0x20),
        attack:combat.attack,defense:combat.defense,agility:combat.agility,
        luck:combat.luck,spirit:combat.spirit,
        nativeLevel:memory.readU8(characterAddress+0x2c),
        attackMode:memory.readU8(actorAddress+0x0e),
        nativeUnitByte2b:classId,classByte5:memory.readU8(characterAddress+5),
        nativeStateByte1e:memory.readU8(actorAddress+0x1e),
        nativeStateBytes:{
          byte18:memory.readU8(actorAddress+0x18),
          byte19:memory.readU8(actorAddress+0x19),
          byte1a:memory.readU8(actorAddress+0x1a),
          byte1b:memory.readU8(actorAddress+0x1b),
          byte1c:memory.readU8(actorAddress+0x1c),
          byte1d:memory.readU8(actorAddress+0x1d)
        },
        art,direction,equipmentSlots,movementTier:memory.readU8(actorAddress+0x1d),
        actorFlags,statusFlags:memory.readU8(actorAddress+0x1e),
        nativeModifiers:Array.from({length:6},(_,index)=>
          memory.readU8(actorAddress+0x18+index)
        ),
        acted:(actorFlags&2)!==0,
        side:nativeActorFriendlyByte04({
          bytes:memory.bytes.subarray(
            actorAddress-memory.base,actorAddress-memory.base+5
          )
        })?unitId===0?'player':'ally':'enemy',
        hidden:(actorFlags&4)!==0||x===0xff||y===0xff
      });
    }
    this.state.nativeScenarioConfigRecords=records.map(row=>({
      bytes:row.bytes.slice()
    }));
    this.state.units=units;
    this.nativeCampaignBattlePrepared=true;
    await this.renderer.reloadNativeMap();
    // 0x44D427 initializes and centers the pre-settlement range view.
    await this.centerNativeBattlefieldAtActiveActor(true);
    // The first 0x44ED93 pass runs the friendly status/damage and
    // 0x43CDDD equipment-settlement loops before 0x44E0D9 yields control to
    // the player. Campaign setup previously skipped this pass, so the first
    // idle-turn equipment experience write was missing.
    await this.applyNativeSideTurnDamage(0);
    await this.applyNativeBattleSettlement(0,0x23);
    // 0x44E1AE performs the final 0x45503F center after the friendly status
    // pass. The settlement camera moves must not be the state visible when
    // control first returns to the player.
    await this.centerNativeBattlefieldAtActiveActor(false);
    this.renderer.refresh();
    this.onChange();
    // Layout reconciliation can reinitialize the renderer range record. Apply
    // the final native center/copy once more after those host-owned resizes.
    await this.centerNativeBattlefieldAtActiveActor(false);
    return true;
  }

  private selectPendingCampaignProgram(){
    const script=this.pendingCampaignScript;
    if(!script)return undefined;
    const host=this.eexEventHost();
    this.pendingCampaignUnsupportedPredicates=[];
    for(const branch of parseEexBranches(script)){
      if(this.pendingCampaignSegment!==undefined
        &&branch.segment!==this.pendingCampaignSegment)continue;
      const key=`${branch.segment}:${branch.branch}`;
      if(this.executedCampaignBranches.has(key))continue;
      const program=parseEexBranchProgram(script,branch);
      let matched=true;
      for(const predicate of program.predicates){
        this.traceEexCommand(predicate);
        if(predicate.opcode===0)continue;
        if(!matched)continue;
        try{
          if(!host.evaluate(predicate))matched=false;
        }catch{
          this.pendingCampaignUnsupportedPredicates.push(predicate.opcode);
          matched=false;
          break;
        }
      }
      if(!matched)continue;
      this.pendingCampaignBranchKey=key;
      const first=program.predicates[0];
      if(first)this.campaignQueueCursor={
        offset:first.offset,opcode:first.opcode,
        bytes:script.slice(first.offset,first.offset+32)
      };
      return program;
    }
    this.pendingCampaignBranchKey=undefined;
    return undefined;
  }

  private materializeCampaignQueueCursor(
    script:Uint8Array,
    branch:ReturnType<typeof parseEexBranches>[number]
  ):void{
    if(this.campaignQueueCursorSnapshot)return;
    const program=parseEexBranchProgram(script,branch);
    const first=program.predicates[0];
    this.campaignQueueCursor=first?{
      offset:first.offset,opcode:first.opcode,
      bytes:script.slice(first.offset,first.offset+32)
    }:undefined;
  }

  private restoreNativeCampaignQueueSnapshot(snapshot:{
    base:number;table:number;
    cursor:number;cursorDelta:number;cursorBytes:number[];
    rows:number[][];
  }):void{
    this.campaignQueueBaseAddress=snapshot.base;
    this.campaignQueueTableAddress=snapshot.table;
    for(let index=0;index<this.campaignQueueRows.length;index++){
      const row=this.campaignQueueRows[index]!;
      row.fill(0);
      row.set(snapshot.rows[index]??[]);
    }
    const bytes=Uint8Array.from(snapshot.cursorBytes);
    this.campaignQueueCursor={
      offset:snapshot.cursorDelta,
      // The captured cursor stream exposes the opcode probe as big-endian.
      opcode:((bytes[0]??0)<<8)|(bytes[1]??0),
      bytes,
      address:snapshot.cursor,
      delta:snapshot.cursorDelta
    };
    this.campaignQueueCursorSnapshot=true;
  }

  /** Advance 0x4105A8 to the next EEX segment after a segment is exhausted. */
  private advanceCampaignSegmentIfExhausted():void{
    const script=this.pendingCampaignScript;
    const current=this.pendingCampaignSegment;
    if(!script||current===undefined)return;
    const branches=parseEexBranches(script);
    const currentBranches=branches.filter(row=>row.segment===current);
    if(currentBranches.some(row=>
      !this.executedCampaignBranches.has(`${row.segment}:${row.branch}`)
    ))return;
    const segments=[...new Set(branches.map(row=>row.segment))]
      .sort((first,second)=>first-second);
    const index=segments.indexOf(current);
    this.pendingCampaignSegment=index<0
      ?undefined:segments[index+1];
  }

  /** Continue the 0x418E30 -> 0x417ED2 script-queue load after status 7. */
  private async loadNextNativeCampaignScript():Promise<boolean>{
    this.finishPendingCampaignSelectionCommon();
    const common=this.nativeCommonRecord??{
      bytes:this.state.memory.bytes.subarray(
        NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
        NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
      )
    };
    nativeIncrementByte07(common);
    const selector=common.bytes[7]!;
    const fileName=nativeCurrentEexFileName(common.bytes);
    this.setNativeScenarioScriptName(fileName);
    const script=await loadBinaryResource(
      `/assets/native-extracted/runtime-game/${fileName.slice(0,-4)}.eex`
    );
    if(!script)throw new Error(`Native script ${fileName} failed to load`);
    // 0x410273 installs the newly selected queue entry as the active EEX.
    // runScenarioTurnEvents/runScenarioEndSignals read this live script; leaving
    // battleScript on the previous queue entry evaluates predicate groups from
    // the wrong scenario even though the new state has already been loaded.
    this.battleScript=script;
    const saved=nativeSavedStoryBranch({bytes:new Uint8Array(0x40)},script);
    if(!saved)throw new Error(`Native script ${fileName} has no entry branch`);
    this.scriptTransitionTrace.push({
      selector,fileName,completed:false,unsupported:[],
      moneyAtLoad:this.money
    });
    this.pendingCampaignScript=script;
    this.pendingCampaignSegment=saved.branch.segment;
    this.executedCampaignBranches.clear();
    this.resetNativeCampaignQueueRows();
    this.materializeCampaignQueueCursor(script,saved.branch);
    this.lastCampaignObjectIndex=undefined;
    this.pendingCampaignBranchKey=undefined;
    this.pendingCampaignProgram=this.selectPendingCampaignProgram();
    this.onChange();
    return this.pendingCampaignProgram!==undefined;
  }

  private recordNativeScriptTransitionResult(result:{
    completed:boolean;unsupported:number[];
  }){
    const trace=[...this.scriptTransitionTrace].reverse().find(
      row=>!row.completed
    );
    if(!trace)return;
    trace.completed=result.completed;
    trace.unsupported=[...result.unsupported];
  }

  /**
   * Original 0x41AD06 non-battle branch. The saved D/E partitions and the
   * current EEX selected by 0x417ED2 are restored; the S battle stream is not
   * read unless 0x40B922 reports runtime mode 3.
   */
  async loadNativeCampaignSave(
    commonSource:Uint8Array,eventSource:Uint8Array,script:Uint8Array,
    saveSlot?:number
  ){
    this.pendingCampaignSelectionCommon=undefined;
    this.nativeStorySpeakerNameCache.clear();
    this.nativeDialogueSpeakerTokens.clear();
    const route=nativeSaveLoadRoute(commonSource);
    if(route.battle)throw new Error('Native campaign loader received a battle save');
    this.setNativeScenarioScriptName(route.eventScriptName);
    this.nativeStoryHeaderTitle='';
    this.nativeStoryHeaderLocation='';
    // 0x41AD06's non-battle branch does not read the S stream. Native's fresh
    // process has +0x11 clear at this boundary, while Web eagerly materializes
    // the complete S00 battle page and would inherit season 1 from it.
    // analysis/live-startup-20261105-143252 records zero in
    // load-slot3-snapshot-battle-globals.bin at this byte.
    this.state.memory.writeU8(0x004b3d08+0x11,0);
    this.setNativeCommonData(commonSource,true);
    // 0x41AD06 reads the two runtime-mode bytes at D+0x2DA, then reloads all
    // 128 sparse effect records from D+0x2DC before restoring the character
    // and scenario tables. Campaign loads previously retained effect-table
    // state from the opening story, which could spawn stale identities.
    loadNativeEffectTableFromSave(
      commonSource.subarray(0x2da),this.nativeEffectTable
    );
    // 0x41AD06 overlays character fields without formatting the previous
    // scene's live-unit view cache.
    this.readNativeCharacterData(commonSource,false);
    this.loadNativeScenarioObject(eventSource);
    this.state.mapId=route.mapId;
    if(route.mode===2){
      const nativeMap=(nativeTerrainIndex as Record<string,{
        width:number;height:number;terrain:{value:number[]};
      }>)[String(route.mapId)];
      if(!nativeMap)throw new RangeError(
        `Missing native campaign map ${route.mapId}`
      );
      this.state.width=nativeMap.width;
      this.state.height=nativeMap.height;
      this.state.terrain=nativeMap.terrain.value.slice();
    }else{
      // Mode 4 resumes before a battlefield exists. The native runtime
      // snapshot has zero battle width/height; branch execution selects the
      // story background through 0x413D13/0x40BC37.
      this.state.width=0;
      this.state.height=0;
      this.state.terrain=[];
    }
    this.state.terrainOverlay.clear();
    this.state.markers=[];
    // The native campaign-load boundary leaves the battle actor table as 115
    // empty records (`unitId=0xFFFF`, all remaining bytes zero) and clears the
    // eight story-actor records. `state.units=[]` alone left stale actors from
    // a prior S00 battle in live memory, where later EEX faction/actor scans
    // read them directly.
    const actorOffset=S00_ACTOR_BASE-this.state.memory.base;
    this.state.memory.bytes.fill(
      0,actorOffset,actorOffset+0x73*NATIVE_ACTOR_SIZE
    );
    for(let slot=0;slot<0x73;slot++){
      this.state.memory.writeU16(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,0xffff
      );
    }
    // 0x41AD06 restores D/E and the scenario object but does not pre-mark the
    // story-actor table. The native slot-2 load snapshot is 8x0x0C zero bytes
    // at 0x4B2B98. Marking empty slots 0xFFFF here moved the 0x4331BE free-slot
    // scan one phase too early and contradicted the load-boundary state.
    const storyActorOffset=0x004b2b98-this.state.memory.base;
    this.state.memory.bytes.fill(
      0,storyActorOffset,storyActorOffset+8*0x0c
    );
    this.state.units=[];
    this.state.occupancy=Array.from(
      {length:this.state.width*this.state.height},()=>0xff
    );
    this.currentSide='ally';
    this.currentTurn=commonSource[2]??0;
    this.nativeDisplayTurn=(this.currentTurn+1)&0xff;
    this.nativeBattleTurnIndex=0;
    this.openingComplete=false;
    this.battleStarted=false;
    this.nativeBattleSceneEntered=false;
    this.battleEnded=false;
    // 0x415C46 consumes this transient branch-selection flag; a fresh
    // campaign load begins before any sortie-confirm event.
    this.state.memory.writeU8(0x004ae4c0,0);
    this.selected=undefined;
    this.reach=undefined;
    this.actionMode=undefined;
    this.pendingItemId=undefined;
    this.pendingStrategyEffectId=undefined;
    this.battleScript=script;
    this.partySetup=undefined;
    this.partySetupState=undefined;
    this.partySelection=undefined;
    this.nativeSortieAfterPartySetup=false;
    this.nativePartySetupVisible=false;
    this.renderer.hideNativePartySetup();
    this.renderer.hideNativeDialogue();
    this.renderer.clearStoryPresentation();
    this.renderer.refresh();
    if(route.mode===2){
      await this.renderer.loadNativeCampaignMap(
        route.mapId+0x28,route.mapId+0x28
      );
      await this.renderer.loadNativeCampaignObjects(
        this.nativeEffectTable,
        nativeScenePmapArchiveIndex48b8d0(
          this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE+1)
        ),
        NATIVE_EFFECT_MAP_ORIGIN_X,NATIVE_EFFECT_MAP_ORIGIN_Y
      );
    }else{
      this.renderer.clearNativeCampaignSurface();
    }
    if(!this.nativeScenarioObject)throw new Error(
      'Native campaign scenario object is unavailable'
    );
    const saved=nativeSavedStoryBranch(this.nativeScenarioObject,script);
    if(!saved)throw new Error(
      'Native saved story branch is unavailable: '
      +`${route.eventScriptName} bytes=${script.length} `
      +`state=${Array.from(this.nativeScenarioObject.bytes.subarray(4,12)).join(',')} `
      +`header=${Array.from(script.subarray(0,12)).join(',')}`
    );
    this.pendingCampaignScript=script;
    this.pendingCampaignSegment=saved.branch.segment;
    this.executedCampaignBranches.clear();
    // The slot-2 0x41AD06 queue probe records row-table index 1 beginning
    // with 0xFFFFFFFF. This runtime scratch row is not serialized in D/E.
    this.resetNativeCampaignQueueRows();
    const queueSnapshot=saveSlot===3?nativeCampaignQueueSlot3:
      saveSlot===6?nativeCampaignQueueSlot6:
      route.eventScriptName.startsWith('R_36.')?nativeCampaignQueueSlot2:
      undefined;
    if(queueSnapshot){
      this.restoreNativeCampaignQueueSnapshot({
        base:Number.parseInt(queueSnapshot.base,16),
        table:Number.parseInt(queueSnapshot.table,16),
        cursor:Number.parseInt(queueSnapshot.cursor,16),
        cursorDelta:queueSnapshot.cursorDelta,
        cursorBytes:queueSnapshot.cursorBytes,
        rows:queueSnapshot.rows
      });
    }else{
      this.materializeCampaignQueueCursor(script,saved.branch);
    }
    this.lastCampaignObjectIndex=undefined;
    this.nativeCampaignContinuationError=undefined;
    this.pendingCampaignProgram=this.selectPendingCampaignProgram();
    // Native restores the floating command windows only after the save state
    // and selected script branch are installed. Keep that final ownership so
    // an async background load cannot leave a mode-2 save hidden.
    if(route.mode===2)this.renderer.showNativeFloatingCommands();
    else this.renderer.hideNativeFloatingCommands();
    this.onChange();
    return {...route,cursor:saved.cursor,branch:saved.branch};
  }

  async resumeNativeCampaignSave(continueSelectionBody=false){
    const script=this.pendingCampaignScript;
    if(!script)return false;
    this.busy=true;
    try{
      let restartScanOnly=false;
      if(!this.pendingCampaignProgram&&this.campaignRestartAtNextResume){
        const segment=this.pendingCampaignSegment;
        if(segment!==undefined){
          for(const branch of parseEexBranches(script)){
            if(branch.segment===segment){
              this.executedCampaignBranches.delete(
                `${branch.segment}:${branch.branch}`
              );
            }
          }
        }
        this.campaignRestartAtNextResume=false;
        // A later standalone resume input scans predicates and yields after
        // selection. A resume entered from the same native object-selection
        // transaction may continue into the selected body immediately.
        restartScanOnly=!continueSelectionBody;
      }
      // The zeroed load image becomes creatable only when the saved EEX branch
      // starts presentation. 0x4331BE calls 0x432AA1(0xFFFF) to find a free
      // record, so install the native empty-slot sentinel at this boundary.
      const storyActorBytes=this.state.memory.bytes.subarray(
        0x004b2b98-this.state.memory.base,
        0x004b2b98-this.state.memory.base+8*0x0c
      );
      if(storyActorBytes.every(value=>value===0)){
        initializeNativeStoryActorTable(this.state.memory);
      }
      this.nativeCampaignContinuationError=undefined;
      while(true){
        const program=this.pendingCampaignProgram
          ??this.selectPendingCampaignProgram();
        if(!program){
          this.openingComplete=false;
          this.renderer.refresh();
          this.onChange();
          return false;
        }
        // The native post-body restart input scans branch predicates and
        // yields once a branch is selected. Its body starts on the following
        // input; running it in this same pass consumes a dialogue that native
        // has not entered yet.
        if(restartScanOnly){
          this.pendingCampaignProgram=program;
          this.openingComplete=false;
          this.renderer.refresh();
          this.onChange();
          return true;
        }
        const host=this.eexEventHost();
        const result=await runEexProgram(
          program.body,host,{continueAfterStatusTwo:true}
        );
        this.recordNativeScriptTransitionResult(result);
        this.openingComplete=result.completed;
        this.lastUnsupported=[...new Set([
          ...this.lastUnsupported,...result.unsupported
        ])];
        const completedBranchKey=this.pendingCampaignBranchKey;
        if(completedBranchKey)this.executedCampaignBranches.add(
          completedBranchKey
        );
        this.pendingCampaignBranchKey=undefined;
        this.pendingCampaignProgram=undefined;
        this.advanceCampaignSegmentIfExhausted();
        if(!this.battleStarted&&result.status!==7
          &&this.nativeCampaignBattlePrepared
          &&this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3){
          this.finalizeNativeBattleCharacterPresentation();
          this.currentTurn=0;
          this.nativeDisplayTurn=1;
          this.nativeBattleTurnIndex=0;
          this.currentSide='player';
          this.battleStarted=true;
          this.finishPendingCampaignSelectionCommon();
          this.nativeCampaignBattleEntryActors=this.state.memory.bytes.slice(
            S00_ACTOR_BASE-this.state.memory.base,
            S00_ACTOR_BASE-this.state.memory.base+0x73*NATIVE_ACTOR_SIZE
          );
          this.battleEnded=false;
          this.openingComplete=true;
          this.selected=undefined;
          this.reach=undefined;
          this.actionMode=undefined;
          this.clearNativeTurnCommandState();
          this.state.memory.writeU8(0x004b3d0a,0);
        }
        await this.renderer.refreshNativeCampaignObjects();
        this.renderer.refresh();
        this.onChange();
        if(this.battleStarted){
          await this.centerNativeBattlefieldAtActiveActor(false);
        }
        if(result.status===7){
          if(!await this.loadNextNativeCampaignScript())return false;
          continue;
        }
        const completedSegment=completedBranchKey
          ?Number.parseInt(completedBranchKey.split(':')[0]!,10):undefined;
        const multiBranchControlRestart=completedSegment!==undefined
          &&parseEexBranches(script).filter(row=>
            row.segment===completedSegment
          ).length>1;
        if(multiBranchControlRestart&&!this.battleStarted){
          this.campaignRestartAtNextResume=true;
          this.openingComplete=false;
          return true;
        }
        const next=this.selectPendingCampaignProgram();
        if(!next){
          this.openingComplete=this.battleStarted;
          return true;
        }
        this.pendingCampaignProgram=next;
      }
    }finally{
      this.busy=false;
    }
  }

  /**
   * Campaign scene-object selection equivalent of
   * 0x4299BD -> 0x429733(1,identity) -> 0x4181DD. The native wrapper sets
   * common bit 0x20, writes the four-byte object identity to interpreter row
   * 1, advances the script queue, and restores the common word. This host
   * keeps the same gate/write/select/restore order while the Canvas supplies
   * the object identity resolved by 0x429D71.
   */
  async selectNativeCampaignObject(
    effectIndex:number,identity:number
  ):Promise<boolean>{
    if(
      this.busy||!this.pendingCampaignScript||this.battleStarted
    )return false;
    this.lastCampaignObjectIndex=effectIndex&0xffff;
    const commonAddress=NATIVE_COMMON_RECORD_BASE;
    const savedCommon=this.pendingCampaignSelectionCommon
      ??this.state.memory.readU16(commonAddress);
    let selected=false;
    let retainSelectionFlag=false;
    try{
      // The synthetic branch-1/3 oracle has no live 0x49CF68 record to
      // submit. Keep that evidence-only entry on the explicit 0x4181DD queue
      // boundary; real pointer selections run registered 0x4299BD.
      if(effectIndex===0xffff){
        selected=this.beginNativeCampaignSceneSelection(identity&0xffff);
      }else{
        const committed=this.renderer.commitNativeCampaignObject(
          effectIndex,nativeIdentity=>{
            selected=this.beginNativeCampaignSceneSelection(
              nativeIdentity&0xffff
            );
          }
        );
        if(!committed)selected=false;
      }
      if(!selected)return false;
      const resumed=await this.resumeNativeCampaignSave(true);
      retainSelectionFlag=this.campaignRestartAtNextResume;
      if(retainSelectionFlag)this.pendingCampaignSelectionCommon=savedCommon;
      return resumed;
    }finally{
      this.state.memory.writeU16(
        commonAddress,retainSelectionFlag?savedCommon|0x20:savedCommon
      );
      if(!retainSelectionFlag)this.pendingCampaignSelectionCommon=undefined;
      this.onChange();
    }
  }

  private finishPendingCampaignSelectionCommon():void{
    if(this.pendingCampaignSelectionCommon===undefined)return;
    this.state.memory.writeU16(
      NATIVE_COMMON_RECORD_BASE,this.pendingCampaignSelectionCommon
    );
    this.pendingCampaignSelectionCommon=undefined;
  }

  /**
   * Host boundary for 0x4181DD reached from 0x429733. The live native queue
   * object is not yet materialized in the browser session, so the queue
   * advance selects the already-decoded pending EEX program while preserving
   * the native common-word write/restore and row-one identity mask.
   */
  private beginNativeCampaignSceneSelection(identity:number):boolean{
    const commonAddress=NATIVE_COMMON_RECORD_BASE;
    const savedCommon=this.state.memory.readU16(commonAddress);
    this.pendingCampaignRow1Value=nativeRosterIdentityMask(identity);
    this.campaignQueueCursorSnapshot=false;
    this.state.memory.writeU16(commonAddress,savedCommon|0x20);
    this.pendingCampaignProgram=this.selectPendingCampaignProgram();
    return this.pendingCampaignProgram!==undefined;
  }

  nativeHudShouldShow():boolean{
    return this.nativeBattleSceneEntered||this.battleStarted||this.openingComplete
      ||this.newGameStoryPhase
      ||this.pendingCampaignScript!==undefined
      ||this.pendingCampaignProgram!==undefined;
  }

  /** Original 0x44E706 next actionable unit rotation. */
  nativeNextActionableUnitSlot():number|undefined{
    const memory=this.state.memory;
    const actors=Array.from({length:0x23},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(
        offset,offset+NATIVE_ACTOR_SIZE
      )};
    });
    const state:NativeBattleTurnState={
      bytes:new Uint8Array(4),actors,view:{},rotation:memory.readU8(0x004b4238)
    };
    let selected:number|undefined;
    const result=nativeRotateAvailableUnit44e706(state,{
      unitId:(actor)=>new DataView(
        actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
      ).getUint16(0,true),
      actorClass:(actor)=>actor.bytes[0x0c]??0,
      actorMode:(actor)=>actor.bytes[0x0e]??0,
      hasFlag:(actor,mask)=>((actor.bytes[0x0d]??0)&mask)===mask,
      updateWindow:()=>{},showWindow:()=>{},
      commonWord:()=>memory.readU16(NATIVE_COMMON_RECORD_BASE),
      previousBattleSession:()=>false,clearPreviousBattleSession:()=>{},
      setGlobalFlags:()=>{},
      characterRecord:(unitId)=>{
        const offset=NATIVE_CHARACTER_BASE
          +unitId*NATIVE_CHARACTER_SIZE-memory.base;
        return {bytes:memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      },
      call:(address,...args)=>{
        if(address==='43ff54'){
          const actor=args[0] as {bytes:Uint8Array};
          return nativeActorClassByte5Empty(actor)?1:0;
        }
        if(address==='455298'){
          selected=Number(args[1])&0xff;
        }
        if(address==='42f699'){
          return this.presentNativeFormattedBattleMessage(args);
        }
        return 0;
      }
    });
    if(result!==0)return undefined;
    memory.writeU8(0x004b4238,state.rotation&0xff);
    return selected;
  }

  private readonly nativeBattleSelectionCursor={
    mode:0,hoverSlot:0xff,actionResult:0,terminal:0,iteration:0
  };
  private nativeBattleSelectionConfirmationOpen=false;

  private stepNativeBattleSelectionFrame(
    inputPoll:number,
    secondaryHost?:{activateUnitInfo(slot:number,unitId:number):void}
  ):{
    rotatedSlot:number|undefined;
    primaryActorSlot:number|undefined;
    primaryCell:{x:number;y:number}|undefined;
  }{
    const memory=this.state.memory;
    const stateOffset=0x004b3d08-memory.base;
    const stateBytes=memory.bytes.subarray(stateOffset,stateOffset+0x524);
    const actors:NativeRecord[]=Array.from({length:0x73},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(
        offset,offset+NATIVE_ACTOR_SIZE
      )};
    });
    const viewBytes=this.nativeBattleViewBytes();
    const state:NativeBattleSelectionControllerState={
      bytes:stateBytes,actors,view:{bytes:viewBytes},
      selectionCursor:this.nativeBattleSelectionCursor
    };
    const selectedCell=()=>({
      x:memory.readU8(0x004b4248),y:memory.readU8(0x004b4249)
    });
    const selectedSlot=()=>nativeMapOccupancyAt(
      selectedCell().x,selectedCell().y,
      this.state.width,this.state.height,this.state.occupancy
    )??0xff;
    let rotatedSlot:number|undefined;
    let primaryActorSlot:number|undefined;
    let primaryCell:{x:number;y:number}|undefined;
    nativeStepBattleSelectionController44e1d3(state,{
      pumpMessages:()=>{},
      selectedCell,
      selectedSlot,
      activeInputWindow:()=>(
        typeof document==='undefined'||document.hasFocus()
      ),
      inputGate:()=>memory.readU8(0x004b4234),
      inputPoll:()=>inputPoll&0xff,
      isWindowVisible:window=>this.nativeUnitInfoWindowVisible(window),
      setActiveWindow:window=>{
        if(window!==0x004b7508||!secondaryHost)return;
        const slot=selectedSlot();
        const actor=slot===0xff?undefined:actors[slot];
        if(actor)secondaryHost.activateUnitInfo(slot,this.nativeActorUnitId(actor));
      },
      sendMouseRelease:()=>{},
      runUnitAction:actor=>{
        primaryActorSlot=actors.indexOf(actor);
        return 0;
      },
      actor:slot=>actors[slot],
      unitId:actor=>new DataView(
        actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
      ).getUint16(0,true),
      relation:actor=>actor.bytes[0x0c]??0,
      call:(address,...args)=>{
        if(address==='44f9a0'){
          const target=args[0];
          return target===state?stateBytes[1]??0:
            typeof target==='number'?memory.readU8(target+1):0;
        }
        if(address==='40be20'){
          const target=args[0],value=Number(args[1])&0xff;
          if(target===state)stateBytes[1]=value;
          else if(typeof target==='number')memory.writeU8(target+1,value);
          else if(target&&typeof target==='object'){
            const bytes=(target as {bytes?:Uint8Array}).bytes;
            if(bytes)bytes[1]=value;
          }
          return 0;
        }
        if(address==='44e706'){
          rotatedSlot=this.nativeNextActionableUnitSlot();
          if(rotatedSlot!==undefined){
            this.selectNativeUnitSlot(rotatedSlot);
          }
          return rotatedSlot===undefined?1:0;
        }
        if(address==='45f670'){
          return this.nativeActorUnitId(args[0] as NativeRecord);
        }
        if(address==='479795'){
          this.refreshNativeUnitInfo(Number(args[0]??0xffff)&0xffff);
          return 0;
        }
        if(address==='45576d'){
          const cell=args[1] as {x?:number;y?:number}|undefined;
          if(cell)primaryCell={x:cell.x??0xff,y:cell.y??0xff};
          return 0;
        }
        if(address==='453e97'){
          return new DataView(
            viewBytes.buffer,viewBytes.byteOffset,viewBytes.byteLength
          ).getUint32(0x50,true);
        }
        if(address==='453e32'){
          this.renderer.clearNativeBattleUnitInformationOverlay();
          return 0;
        }
        if(address==='44049e'){
          this.renderer.paintDefaultNativeBattleUnitInformation(
            args[0] as NativeRecord
          );
          return 0;
        }
        if(address==='42f699'){
          return this.handleNativeBattleSelectionTerminalCall(args);
        }
        return 0;
      }
    });
    return {rotatedSlot,primaryActorSlot,primaryCell};
  }

  /**
   * Browser continuation for the blocking 0x42F699 cdecl call. The 0x44E1D3
   * stack pair carries format pointer 0x48E120 and effective mode 1. The bytes
   * at 0x48E120 decode from GBK as 结束所有部队的命令吗？. A Canvas modal
   * cannot return synchronously, so the registered showConfirm sink opens the
   * dialog and its callbacks commit the native 0/1 result after user input.
   */
  private nativeUnitNameBytesForSlot(slot:number):Uint8Array{
    const unitId=this.nativeActorUnitIdForSlot(slot&0xff);
    const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
    return nativeFormatUnitName({bytes:this.state.memory.bytes.subarray(
      address-this.state.memory.base,
      address+NATIVE_CHARACTER_SIZE-this.state.memory.base
    )});
  }

  private nativeClassNameBytes(classId:number):Uint8Array{
    const row=nativeClassNames.rows.find(
      candidate=>candidate.classId===(classId&0xff)
    );
    return Uint8Array.from(
      row?.rawHex.match(/../g)??[],value=>Number.parseInt(value,16)
    );
  }

  private nativeEffectNameBytes(effectId:number,classId:number):Uint8Array{
    void classId;
    const address=0x004af4c0+(effectId&0xff)*0x46;
    const bytes=this.state.memory.bytes.subarray(
      address-this.state.memory.base,
      address+0x46-this.state.memory.base
    );
    const end=bytes.indexOf(0);
    return end<0?bytes:bytes.subarray(0,end);
  }

  private nativeByteStringAtAddress(pointer:number,maxLength=0x100):Uint8Array{
    const memory=this.state.memory;
    const address=(pointer>>>0)-memory.base;
    if(address<0||address>=memory.bytes.length)return new Uint8Array();
    const available=Math.min(maxLength,memory.bytes.length-address);
    const bytes=memory.bytes.subarray(address,address+available);
    const terminator=bytes.indexOf(0);
    return terminator<0?bytes:bytes.subarray(0,terminator);
  }

  private nativeFormattedMessageFromArguments(
    args:readonly unknown[]
  ):{mode:number;tail:NativeFormattedMessageTail}|undefined{
    const mode=Number(args[args.length-1]??0)&0xffff;
    for(const argument of args){
      if(
        argument&&typeof argument==='object'
        &&'format' in argument&&'args' in argument
      ){
        const tail=argument as Partial<NativeFormattedMessageTail>;
        if(tail.format instanceof Uint8Array&&Array.isArray(tail.args)){
          return {mode,tail:tail as NativeFormattedMessageTail};
        }
      }
      if(argument instanceof Uint8Array)return {
        mode,tail:{format:argument,args:[]}
      };
    }
    return undefined;
  }

  private presentNativeFormattedBattleTail(
    mode:number,tail:NativeFormattedMessageTail
  ):number{
    const textState=createNativeTextState(0x100);
    nativeShowFormattedNativeMessage(
      mode,textState,tail.format,tail.args,{
        drainMessages:()=>{},flushMessages:()=>{},
        showNotice:text=>{
          const terminator=text.indexOf(0);
          const message=new TextDecoder('gbk').decode(
            terminator<0?text:text.subarray(0,terminator)
          );
          this.renderer.showNativeConfirm(
            '',message,()=>{},undefined,339
          );
        },
        showConfirm:text=>{
          const terminator=text.indexOf(0);
          const message=new TextDecoder('gbk').decode(
            terminator<0?text:text.subarray(0,terminator)
          );
          this.renderer.showNativeConfirm(
            '确认',message,()=>{},undefined,340
          );
          return false;
        },
        showCentered:text=>this.renderer.showNativeBattleHint(text),
        sendLeftButtonUp:()=>this.renderer.sendNativeAiLeftButtonUp()
      }
    );
    return mode===1?0:1;
  }

  private presentNativeFormattedBattleMessage(
    args:readonly unknown[]
  ):number{
    const parsed=this.nativeFormattedMessageFromArguments(args);
    return parsed
      ?this.presentNativeFormattedBattleTail(parsed.mode,parsed.tail)
      :1;
  }

  private presentNativeCenteredMessage(
    format:Uint8Array,args:readonly Uint8Array[]=[]
  ):void{
    this.presentNativeFormattedBattleTail(2,{format,args});
  }

  private handleNativeBattleSelectionTerminalCall(
    args:readonly unknown[]
  ):number{
    const mode=Number(args[args.length-1]??0)&0xffff;
    if(mode!==1)return 1;
    if(this.nativeBattleSelectionConfirmationOpen)return 0;
    this.actionMenuReady=false;
    this.renderer.hideNativeActionMenu();
    this.nativeBattleSelectionConfirmationOpen=true;
    const textState=createNativeTextState(0x100);
    nativeShowFormattedNativeMessage(
      mode,textState,NATIVE_END_ALL_COMMANDS_FORMAT,[],{
        drainMessages:()=>{},flushMessages:()=>{},
        showNotice:()=>{},showCentered:()=>{},
        showConfirm:text=>{
          const terminator=text.indexOf(0);
          const message=new TextDecoder('gbk').decode(
            terminator<0?text:text.subarray(0,terminator)
          );
          this.renderer.showNativeConfirm(
            '确认',message,
            ()=>{
              this.nativeBattleSelectionConfirmationOpen=false;
              this.resumeNativeBattleSelectionAfterConfirmation(true);
            },
            ()=>{
              this.nativeBattleSelectionConfirmationOpen=false;
              this.resumeNativeBattleSelectionAfterConfirmation(false);
            },
            340
          );
          return false;
        },
        sendLeftButtonUp:()=>this.renderer.sendNativeAiLeftButtonUp()
      }
    );
    return 0;
  }

  private resumeNativeBattleSelectionAfterConfirmation(accepted:boolean):void{
    if(accepted){
      this.nativeBattleSelectionCursor.terminal=1;
      this.stepNativeBattleSelectionFrame(0);
    }
    this.renderer.refresh();
    this.onChange();
  }

  /**
   * Browser frame host for the 0x44E1D3 AutoDLL continuation. The toolbar
   * writes state seven; this next-frame transaction clears it, runs 0x44E706
   * and stores the native +0x500 selection flag in the live state block.
   */
  runNativeBattleSelectionCommandFrame():number|undefined{
    return this.stepNativeBattleSelectionFrame(0).rotatedSlot;
  }

  /** One no-click 0x44E1D3 frame after the host has refreshed the cursor cell. */
  runNativeBattleSelectionPointerFrame():void{
    if(this.nativeTargetSession){
      this.updateNativeTargetHoverFromCell();
      return;
    }
    if(
      !this.battleStarted||!this.openingComplete||this.busy||this.battleEnded
      ||this.currentSide!=='player'
    )return;
    this.stepNativeBattleSelectionFrame(0);
  }

  /** Primary-button frame of 0x44E1D3; downstream action coordination remains async. */
  async runNativeBattleSelectionPrimaryFrame(
    x:number,y:number,preferredUnitSlot?:number
  ):Promise<void>{
    if(
      !this.battleStarted||!this.openingComplete||this.busy||this.battleEnded
      ||this.currentSide!=='player'
    ){
      await this.clickTile(x,y,preferredUnitSlot);
      return;
    }
    const frame=this.stepNativeBattleSelectionFrame(1);
    if(frame.primaryActorSlot!==undefined){
      const unit=this.state.units.find(
        candidate=>candidate.slot===frame.primaryActorSlot
      );
      if(unit){
        const position=this.nativeActorPositionForSlot(unit.slot);
        await this.clickTile(position.x,position.y,unit.slot);
        return;
      }
    }
    if(frame.primaryCell){
      await this.clickTile(
        frame.primaryCell.x,frame.primaryCell.y,preferredUnitSlot
      );
      return;
    }
    await this.clickTile(x,y,preferredUnitSlot);
  }

  /**
   * One secondary-button frame of 0x44E1D3. The native controller decides
   * whether the cell targets a living unit or enters cancel command state 6;
   * the callback is the SetActiveWindow(0x4B7508) presentation sink.
   */
  runNativeBattleSelectionSecondaryFrame(
    activateUnitInfo:(slot:number,unitId:number)=>void
  ):{activated:boolean;slot?:number;unitId?:number}{
    if(
      !this.battleStarted||!this.openingComplete||this.busy||this.battleEnded
      ||this.currentSide!=='player'
    )return {activated:false};
    let activated:{slot:number;unitId:number}|undefined;
    this.stepNativeBattleSelectionFrame(2,{
      activateUnitInfo:(slot,unitId)=>{
        activated={slot,unitId};
        activateUnitInfo(slot,unitId);
      }
    });
    return activated
      ?{activated:true,slot:activated.slot,unitId:activated.unitId}
      :{activated:false};
  }

  nativeBattleSelectionHostState(){
    return {...this.nativeBattleSelectionCursor};
  }

  private nativeActorUnitId(actor:NativeRecord):number{
    return new DataView(
      actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
    ).getUint16(0,true);
  }

  /** Original 0x43FC48 evaluated from the live character and actor +0x05. */
  private nativeUnitArtForActor(actor:NativeRecord):number{
    const character=this.nativeCharacterForActor(actor);
    return nativeUnitSpecialIndex(
      nativeUnitMovementArt(character),actor.bytes[5]??0xff
    );
  }

  private nativeCharacterForActor(actor:NativeRecord):NativeRecord{
    const unitId=this.nativeActorUnitId(actor);
    const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
      -this.state.memory.base;
    if(offset<0||offset+NATIVE_CHARACTER_SIZE>this.state.memory.bytes.length){
      throw new RangeError(`Native character record ${unitId} is missing`);
    }
    return {bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_CHARACTER_SIZE
    )};
  }

  private nativeCharacterAddressForUnit(unit:S00UnitView):number{
    return NATIVE_CHARACTER_BASE
      +this.nativeActorUnitId(this.actorRecord(unit))*NATIVE_CHARACTER_SIZE;
  }

  /** Live view of FUN_00418DD0 over the scenario object at 0x00492F90. */
  private nativeScenarioSetupRecords():Array<{bytes:Uint8Array}>{
    const base=0x00492f90+0x2044-this.state.memory.base;
    const end=base+0x73*0x40;
    if(base<0||end>this.state.memory.bytes.length){
      throw new RangeError('Native scenario actor records are outside memory');
    }
    return Array.from({length:0x73},(_,slot)=>({
      bytes:this.state.memory.bytes.subarray(
        base+slot*0x40,base+(slot+1)*0x40
      )
    }));
  }

  /** Original 0x43F917 result for a live battle actor. */
  private nativeTargetShapeForActor(actor:NativeRecord):number{
    const tables=this.equipmentTables();
    return nativeCharacterAttackTargetShape(actor,{
      characterRecord:unitId=>{
        const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
          -this.state.memory.base;
        return {bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      },
      hasPlusEquipment:character=>nativeHasEquipmentCategory(
        Array.from({length:3},(_,slot)=>({
          itemId:character.bytes[0x2e+slot*3]??0xff
        })),equipmentAttributes,0x2b
      ),
      plusValue:character=>nativeEquipmentEffectValue(
        character,0x2b,tables
      )
    });
  }

  nativeStrategyTargetShapeForSlot(slot:number):number|undefined{
    const offset=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE
      -this.state.memory.base;
    if(offset<0||offset+NATIVE_ACTOR_SIZE>this.state.memory.bytes.length){
      return undefined;
    }
    return this.nativeTargetShapeForActor({bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_ACTOR_SIZE
    )});
  }

  nativeClassByte5EmptyForSlot(slot:number):number|undefined{
    const offset=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE
      -this.state.memory.base;
    if(offset<0||offset+NATIVE_ACTOR_SIZE>this.state.memory.bytes.length){
      return undefined;
    }
    return nativeActorClassByte5Empty({bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_ACTOR_SIZE
    )})?1:0;
  }

  nativeCharacterClassForSlot(slot:number):number|undefined{
    const offset=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE
      -this.state.memory.base;
    if(offset<0||offset+NATIVE_ACTOR_SIZE>this.state.memory.bytes.length){
      return undefined;
    }
    return this.nativeCharacterForActor({bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_ACTOR_SIZE
    )}).bytes[0x2b]??0xff;
  }

  nativeHasEquipmentCategoryForSlot(
    slot:number,category:number
  ):number|undefined{
    const offset=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE
      -this.state.memory.base;
    if(offset<0||offset+NATIVE_ACTOR_SIZE>this.state.memory.bytes.length){
      return undefined;
    }
    const character=this.nativeCharacterForActor({
      bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)
    });
    return nativeHasEquipmentCategory(
      Array.from({length:3},(_,equipmentSlot)=>({
        itemId:character.bytes[0x2e+equipmentSlot*3]??0xff
      })),equipmentAttributes,category&0xff
    )?1:0;
  }

  nativeActorHpForSlot(slot:number):number{
    return this.state.memory.readU32(
      S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE+0x10
    );
  }

  nativeActorMpForSlot(slot:number):number{
    return this.state.memory.readU32(
      S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE+0x14
    );
  }

  nativeSelectedActorPosition():{x:number;y:number}|undefined{
    return this.selected
      ?this.nativeActorPositionForSlot(this.selected.slot)
      :undefined;
  }

  nativeActorPackedPositionForSlot(slot:number):number{
    const position=this.nativeActorPositionForSlot(slot);
    return position.x|(position.y<<8);
  }

  private nativeActorPositionForSlot(
    slot:number
  ):{x:number;y:number}{
    const address=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE;
    return{
      x:this.state.memory.readU8(address+6),
      y:this.state.memory.readU8(address+7)
    };
  }

  private nativeActorFacingForSlot(slot:number):{
    slot:number;x:number;y:number;direction:number;
  }{
    const address=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE;
    return{
      slot:slot&0xff,
      x:this.state.memory.readU8(address+6),
      y:this.state.memory.readU8(address+7),
      direction:this.state.memory.readU8(address+0x0f)&3
    };
  }

  private async followNativeActor(
    sourceX:number,sourceY:number,targetSlot:number
  ):Promise<void>{
    const target=this.nativeActorPositionForSlot(targetSlot);
    await this.renderer.followActor(
      sourceX&255,sourceY&255,target.x,target.y
    );
  }

  nativeActorStatusMaskForSlot(slot:number,mask:number):number{
    return this.state.memory.readU8(
      S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE+0x1e
    )&(mask&0xff);
  }

  nativeActorUnitIdForSlot(slot:number):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    return unit?this.nativeActorUnitId(this.actorRecord(unit)):0xffff;
  }

  nativeActorStatusFlagsForSlot(slot:number):number{
    return this.state.memory.readU8(
      S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE+0x1e
    );
  }

  nativeEffectStatusBytesForSlot(slot:number):NativeEffectStatusBytes{
    const actor=this.state.memory.bytes.subarray(
      S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE-this.state.memory.base,
      S00_ACTOR_BASE+((slot&0xff)+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
    );
    return {
      byte18:actor[0x18]??0,byte19:actor[0x19]??0,
      byte1a:actor[0x1a]??0,byte1b:actor[0x1b]??0,
      byte1c:actor[0x1c]??0,byte1d:actor[0x1d]??0
    };
  }

  nativeCharacterLevelForSlot(slot:number):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit)return 0xff;
    return this.state.memory.readU8(
      this.nativeCharacterAddressForUnit(unit)+0x2c
    );
  }

  nativeItemRestoreAmountForSlot(
    category:number,value:number,slot:number
  ):number{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit)return 0;
    const restoreHp=(category&0xff)===63;
    return nativeItemRestoreAmount(
      category&0xff,value,
      restoreHp?this.nativeActorHpForSlot(unit.slot):
        this.nativeActorMpForSlot(unit.slot),
      restoreHp?this.nativeMaximumHpForUnit(unit):
        this.nativeMaximumMpForUnit(unit)
    );
  }

  private nativeEquipmentAttributeForSlot(
    slot:number,attribute:number
  ):number{
    const slots=this.nativeEquipmentSlotsForSlot(slot);
    return nativeEquipmentAttributeTotal(
      slots,equipmentAttributes,attribute&0xff
    );
  }

  private nativeEquipmentSlotsForSlot(slot:number){
    const actorOffset=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE
      -this.state.memory.base;
    const character=this.nativeCharacterForActor({
      bytes:this.state.memory.bytes.subarray(
        actorOffset,actorOffset+NATIVE_ACTOR_SIZE
      )
    });
    return Array.from({length:3},(_,equipmentSlot)=>({
      slot:equipmentSlot,
      itemId:character.bytes[0x2e+equipmentSlot*3]??0xff,
      byte1:character.bytes[0x2f+equipmentSlot*3]??0xff,
      byte2:character.bytes[0x30+equipmentSlot*3]??0xff
    }));
  }

  nativeCampaignBranchState(){
    return {
      pendingScript:this.pendingCampaignScript!==undefined,
      pendingProgram:this.pendingCampaignProgram!==undefined,
      segment:this.pendingCampaignSegment,
      unsupportedPredicates:[...this.pendingCampaignUnsupportedPredicates],
      executedBranches:[...this.executedCampaignBranches],
      row1Value:this.pendingCampaignRow1Value,
      row5Value:this.pendingCampaignRowValue(5),
      row6Value:this.pendingCampaignRowValue(6),
      commonFlags:this.state.memory.readU16(NATIVE_COMMON_RECORD_BASE),
      lastObjectIndex:this.lastCampaignObjectIndex,
      error:this.nativeCampaignContinuationError
    };
  }

  nativeCampaignQueueState(){
    return {
      rowCount:this.campaignQueueRows.length,
      rowBytes:this.campaignQueueRows.map(row=>row.length),
      rows:this.campaignQueueRows.map(row=>Array.from(row)),
      row1Low16:this.pendingCampaignRow1Value&0xffff,
      row1Dword:this.pendingCampaignRow1Value>>>0,
      row5Dword:this.pendingCampaignRowValue(5)>>>0,
      row6Dword:this.pendingCampaignRowValue(6)>>>0,
      baseAddress:this.campaignQueueBaseAddress,
      tableAddress:this.campaignQueueTableAddress,
      cursor:this.campaignQueueCursor?{
        ...this.campaignQueueCursor,
        bytes:[...this.campaignQueueCursor.bytes]
      }:undefined
    };
  }

  nativeCampaignEntryActorTable(){
    return this.nativeCampaignBattleEntryActors?.slice();
  }

  nativeStoryHeaderState(){
    return {
      title:this.nativeStoryHeaderTitle,
      location:this.nativeStoryHeaderLocation,
      active:Boolean(
        this.nativeStoryHeaderTitle||this.nativeStoryHeaderLocation
      )
    };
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

  loadNativeScenarioObject(source:Uint8Array){
    const offset=0x00492f90-this.state.memory.base;
    this.state.memory.bytes.fill(0,offset,offset+0x3e91);
    // The EEX interpreter operates on the object at DAT_00492F90. Keep the
    // session-owned object as an alias of that native region so decoded
    // fields and later script writes are visible at the original address.
    const object={bytes:this.state.memory.bytes.subarray(
      offset,offset+0x3e91
    )};
    nativeReadScenarioObject(object,source);
    this.nativeScenarioObject=object;
    this.scriptFlags.splice(
      0,this.scriptFlags.length,...readScenarioObjectScriptFlags(object)
    );
    this.lastEexChoice=readScenarioObjectChoiceResult(object);
    this.scenarioRuntimeOption203c=readScenarioObjectRuntimeOption(object);
    const setupRecords=this.nativeScenarioSetupRecords();
    this.state.nativeScenarioRecords=setupRecords;
    this.state.nativeScenarioConfigRecords=setupRecords;
    this.scenarioLookup=readNativeScenarioLookup(source);
    this.onChange();
  }

  writeNativeScenarioObject(source:Uint8Array):Uint8Array{
    const object={bytes:new Uint8Array(0x3e91)};
    nativeReadScenarioObject(object,source);
    const records=this.nativeScenarioSetupRecords();
    for(let slot=0;slot<Math.min(0x73,records.length);slot++){
      object.bytes.set(records[slot]!.bytes,0x2044+slot*0x40);
    }
    writeScenarioObjectScriptFlags(object,this.scriptFlags);
    writeScenarioObjectChoiceResult(object,this.lastEexChoice);
    writeScenarioObjectRuntimeOption(object,this.scenarioRuntimeOption203c);
    const output=new Uint8Array(source.length);
    nativeWriteScenarioObject(object,output);
    return output;
  }

  nativeSaveOccupancy(){
    const actors=this.state.units.map(unit=>{
      const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      const position=this.nativeActorPositionForSlot(unit.slot);
      const statusClass=this.state.memory.readU8(address+0x0c);
      const flags=this.state.memory.readU8(address+0x0d);
      return {
        slot:unit.slot,hp:this.nativeActorHpForSlot(unit.slot),
        hidden:statusClass!==2||(flags&0x80)!==0
          ||(this.state.memory.readU8(address+0x20)??1)===0,
        x:position.x,y:position.y
      };
    });
    return nativeBuildBattleOccupancy(
      actors,this.state.width,this.state.height
    );
  }

  async executeAttack(target:S00UnitView){
    if(!this.selected||this.actionMode!=='attack'
      ||this.nativeActorActed(this.selected)){
      return {supported:false as const,strikes:[],reason:'No attack selection'};
    }
    const attacker=this.selected;
    this.commitNativeActionOrigin();
    await this.runNativeAttackRounds(attacker,target);
    nativeSetRecordByte0dBits(this.actorRecord(attacker),6);
    attacker.actorFlags=this.state.memory.readU8(
      S00_ACTOR_BASE+attacker.slot*NATIVE_ACTOR_SIZE+0x0d
    );
    attacker.acted=(attacker.actorFlags&2)!==0;
    this.actionMode=undefined;this.reach=undefined;
    this.pendingStrategyEffectId=undefined;
    this.renderer.setSelection(attacker);
    this.onChange();
    if(this.nativeBattleScenarioId===0&&!this.testArena){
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
  async executeNativeStrategy(
    effectId:number,targetSlot:number,deferPostEvents=false,
    nativeTargetPrevalidated=false
  ){
    const owner=this.selected;
    if(!owner||this.nativeActorActed(owner)){
      return {supported:false as const,reason:'No strategy owner'};
    }
    const target=this.state.units.find(unit=>unit.slot===(targetSlot&255));
    if(!target||!this.isNativeActorPresent(target)){
      return {supported:false as const,reason:'Invalid strategy target'};
    }
    const strategies=this.testArena
      ?this.availableStrategies()
      :nativeLearnedStrategies(
        this.nativeCharacterClassForSlot(owner.slot)??0xff,
        this.nativeCharacterLevelForSlot(owner.slot)
      );
    const strategy=strategies.find(row=>row.effectId===(effectId&255));
    if(!strategy)return {supported:false as const,reason:'Strategy is not learned'};
    if(!this.strategyEffectSupported(effectId)){
      return {supported:false as const,reason:'Native strategy controller boundary'};
    }
    if((strategy.relation===1)!==this.nativeSameSide(owner,target)){
      return {supported:false as const,reason:'Invalid strategy target side'};
    }
    this.commitNativeActionOrigin();
    let preparedEffectCode=0xff;
    let effectPlaybackStarted=false;
    let effectPlaybackTask:Promise<boolean>|undefined;
    let fallbackEffectTask:Promise<boolean>|undefined;
    let mcallEffectPrepareTask:Promise<boolean>|undefined;
    let mcallEffectCommitTask:Promise<void>|undefined;
    const prePresentationTasks:Array<()=>Promise<void>>=[];
    const effectLayerState={bytes:new Uint8Array(0x1000)};
    const effectLayerView=new DataView(
      effectLayerState.bytes.buffer,effectLayerState.bytes.byteOffset,
      effectLayerState.bytes.byteLength
    );
    const effectFrameState={depth:0};
    let visibleEffectTargetSlots:number[]=[];
    let effectLayerTargets:Array<{x:number;y:number}>=[];
    let effectScreenPosition:{x:number;y:number}|undefined;
    let effectResourceWritebackRequested=false;
    const targetPresentationTasks:Array<()=>Promise<void>>=[];
    const queueTargetEffect=(code:number,targetSlot:number)=>{
      const effectTarget=this.state.units.find(
        unit=>unit.slot===(targetSlot&255)
      )??target;
      targetPresentationTasks.push(async()=>{
        await this.renderer.playMeffClip(
          code&255,effectTarget.x,effectTarget.y,false,
          soundIndex=>{void this.audio.playMcallSound(soundIndex);}
        );
      });
    };
    const handleSpecialEffect=(specialState:Uint8Array)=>{
      let resourceCode=0xff;
      nativeCollectEffectIcons421ce5({bytes:specialState},{
        call:(address,...args)=>{
          if(address==='4014f8'){
            resourceCode=Number(args[2])&255;
          }else if(address==='401e3c'){
            return 1;
          }else if(address==='401e5c'){
            const targetSlot=Array.from(
              specialState.slice(0x0d,0x0d+0x74)
            ).find(slot=>slot!==0xff);
            if(resourceCode!==0xff){
              queueTargetEffect(resourceCode,targetSlot??target.slot);
            }
          }
          return 0;
        }
      });
    };
    const configureEffectResource=(code:number)=>{
      preparedEffectCode=code;
      if(code!==0xff){
        prePresentationTasks.push(async()=>{
          presentStrategyEffect(target.slot);
          if(effectPlaybackTask)await effectPlaybackTask;
        });
      }
      return code;
    };
    const presentStrategyEffect=(targetSlot:number)=>{
      if(effectPlaybackStarted)return;
      effectPlaybackStarted=true;
      const effectTarget=this.state.units.find(unit=>unit.slot===(targetSlot&255))??target;
      const playSound=(soundIndex:number)=>{
        void this.audio.playMcallSound(soundIndex);
      };
      if(preparedEffectCode!==0xff){
        effectPlaybackTask=effectScreenPosition
          ?this.renderer.playMeffClipAtClientCenter(
              preparedEffectCode,
              effectScreenPosition.x,effectScreenPosition.y,playSound
            )
          :effectLayerTargets.length>1
            ?this.renderer.playMeffClipAtTargets(
              preparedEffectCode,effectLayerTargets,playSound
            )
            :this.renderer.playMeffClip(
              preparedEffectCode,
              this.nativeActorPositionForSlot(effectTarget.slot).x,
              this.nativeActorPositionForSlot(effectTarget.slot).y,
              true,playSound
            );
      }
    };
    const presentTargetEffect=(code:number,targetSlot:number)=>{
      if(code!==0xff)queueTargetEffect(code,targetSlot);
    };

    const actorRecord=(unit:S00UnitView)=>{
      const offset=this.nativeCharacterAddressForUnit(unit)-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_CHARACTER_SIZE)};
    };
    // Native effect preparation uses its 0xFF target sentinel as the slot byte
    // for 0x00403360, so keep the full byte-addressed 0x004B2C50 table valid.
    const battleRecords=Array.from({length:0x100},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base;
      return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const nativeScreenDimensions=()=>{
      const metrics=this.renderer.nativeViewMetrics();
      return {
        width:metrics.battlefieldWidth,
        height:metrics.battlefieldHeight
      };
    };
    const nativeTargetScreenPosition=(_state:Uint8Array,position:number)=>{
      const metrics=this.renderer.nativeViewMetrics();
      const bytes=new Uint8Array(0x20);
      const view=new DataView(bytes.buffer);
      view.setUint32(4,metrics.cameraX,true);
      view.setUint32(8,metrics.cameraY,true);
      return nativeBattleCellToClient({bytes},position);
    };
    const prepareNativeEffectTargetOrigin=(presentationState:Uint8Array)=>{
      this.renderer.centerCameraOnCell(
        presentationState[0x2cb]??0xff,
        presentationState[0x2cc]??0xff
      );
    };
    const updateNativeEffectTargetPresentation=(targetSlot:number)=>{
      const unit=this.state.units.find(
        candidate=>candidate.slot===(targetSlot&255)
      );
      if(unit)this.refreshNativeUnitAttributes(unit);
    };
    const focusNativeEffectTarget=(targetSlot:number)=>{
      const unit=this.state.units.find(
        candidate=>candidate.slot===(targetSlot&255)
      );
      if(unit){
        const position=this.nativeActorPositionForSlot(unit.slot);
        this.renderer.centerCameraOnCell(position.x,position.y);
      }
    };
    const presentNativeAttackEffectFallback=(presentationState:Uint8Array)=>{
      if(fallbackEffectTask)return;
      const effectActor=this.state.units.find(
        unit=>unit.slot===(presentationState[1]!&255)
      )??owner;
      const viewBytes=new Uint8Array(0x20);
      const view=new DataView(viewBytes.buffer);
      const metrics=this.renderer.nativeViewMetrics();
      view.setInt32(4,metrics.cameraX,true);
      view.setInt32(8,metrics.cameraY,true);
      let surfaceOffset=0;
      nativePresentAttackEffect(
        {bytes:presentationState},
        {
          actorTable:battleRecords,
          view:{bytes:viewBytes},
          messageText:pointer=>this.nativeByteStringAtAddress(pointer),
          call:(address,...args)=>{
            if(address==='43fc48'){
              const record=battleRecords[effectActor.slot];
              if(!record)throw new RangeError(
                `Native effect actor slot ${effectActor.slot} is missing`
              );
              return this.nativeUnitArtForActor(record);
            }
            if(address==='47fa40')return Number(args[1])||0;
            if(address==='45503f'){
              this.renderer.centerCameraOnCell(
                Number(args[1]??0)&0xff,Number(args[2]??0)&0xff
              );
              const current=this.renderer.nativeViewMetrics();
              view.setInt32(4,current.cameraX,true);
              view.setInt32(8,current.cameraY,true);
              return 1;
            }
            if(address==='45137c'){
              surfaceOffset=Number(args[5])>>>0;
            }
            if(address==='47eb97')return performance.now();
            if(address==='42f699'){
              return this.presentNativeFormattedBattleMessage(args);
            }
            return 0;
          }
        }
      );
      if(surfaceOffset!==0){
        fallbackEffectTask=this.renderer.playNativeAttackEffectFrame(
          effectActor,surfaceOffset
        );
      }
    };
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
    const attributeSlots=this.nativeEquipmentSlotsForSlot(owner.slot);
    const targetEquipmentValue=(slot:number)=>{
      const unit=this.state.units.find(row=>row.slot===(slot&255));
      if(!unit)return 0;
      return nativeEquipmentAttributeSlotScore(
        this.nativeEquipmentSlotsForSlot(unit.slot),equipmentAttributes
      );
    };
    const occupants=this.state.units.filter(
      unit=>this.isNativeActorPresent(unit)
    )
      .map(unit=>({
        slot:unit.slot,
        x:this.nativeActorPositionForSlot(unit.slot).x,
        y:this.nativeActorPositionForSlot(unit.slot).y,
        hp:this.nativeActorHpForSlot(unit.slot),
        nativeHidden:(this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
        )&0x80)!==0,
        affiliationByte04:this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+4
        )
      }));
    const state=new Uint8Array(NATIVE_EFFECT_CONTROLLER_STATE_SIZE);
    const uiState=new Uint8Array(0x1b90);
    let selectionFailure=false;
    let selectionResult=0xff;
    let prevalidatedTargetSlot=nativeTargetPrevalidated
      ?target.slot:undefined;
    let eligibilityResult=0;
    let eligibilityAvailability=0;
    let eligibilityEffectId=-1;
    // Browser input supplies the clicked target; 0x45533D still validates the
    // modal branch, target relation and selection cleanup.
    const selectedTarget=(mode:number)=>{
      if(prevalidatedTargetSlot!==undefined){
        selectionResult=prevalidatedTargetSlot;
        prevalidatedTargetSlot=undefined;
        return selectionResult;
      }
      selectionResult=nativeSelectStrategyTarget({
        uiState,actorSlot:owner.slot,currentTarget:target.slot,mode,effectId,
        battleRecords,globalSelectionFlag:true,globalFallback:0xff,
        dependencies:{
          call:(address,...args)=>{
            if(address==='425ad0'){
              const record=args[0] as {bytes:Uint8Array};
              return record.bytes[0x0e]??0;
            }
            if(address==='43f917'){
              const shape=this.nativeTargetShapeForActor(
                args[0] as NativeRecord
              );
              this.lastNativeStrategyTargetShape=shape;
              return shape;
            }
            if(address==='425b50')return state[0x2ca]??0;
            if(address==='435884')return target.slot;
            if(address==='406710'){
              const record=args[0] as {bytes:Uint8Array};
              return (record.bytes[4]??0xff)<0x23?1:0;
            }
            if(address==='42f699'){
              const format=args.find(
                (arg):arg is Uint8Array=>arg instanceof Uint8Array
              );
              if(format)this.presentNativeCenteredMessage(format);
              selectionFailure=true;
              this.playUiInvalidSound();
              return 1;
            }
            return 0;
          },
          clearTargetGrid:()=>{},
          nativeCreateTargetGrid436586:()=>target.slot,
          prepareCursor:()=>{},
          targetGridCell:()=>0,
          setGlobalTargetSlot:()=>{},
          nativePollTargetSelection4541a9:()=>0
        }
      });
      return selectionResult;
    };
    const targetPosition=this.nativeActorPositionForSlot(target.slot);
    const targetTerrain=targetPosition.y*this.state.width+targetPosition.x;
    const ownerBattle=this.actorRecord(owner).bytes;
    const ownerUnitId=this.nativeActorUnitIdForSlot(owner.slot);
    const resources=()=>nativeStrategyResourceWriteback({
      success:(state[0x4ac]??0)!==0,effectId:strategy.effectId,
      currentHp:this.nativeActorHpForSlot(owner.slot),
      maxHp:this.nativeMaximumHpForUnit(owner),
      currentMp:this.nativeActorMpForSlot(owner.slot),
      maxMp:this.nativeMaximumMpForUnit(owner),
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
      const currentPosition=this.nativeActorPositionForSlot(current.slot);
      const currentBattle=this.actorRecord(current).bytes;
      const marker=this.state.terrain[
        currentPosition.y*this.state.width+currentPosition.x
      ]??0xff;
      eligibilityResult=nativeEffectTargetEligible({
        effectId:id,actorActionMode:ownerBattle[0x0e]??0,
        actorHp:this.nativeActorHpForSlot(owner.slot),
        actorMaxHp:this.nativeMaximumHpForUnit(owner),
        actorMp:this.nativeActorMpForSlot(owner.slot),
        actorMaxMp:this.nativeMaximumMpForUnit(owner),
        actorSlot,targetSlot:currentTarget,targetTerrainMarker:marker,
        targetFlags:currentBattle[0x1e]??0,
        targetHp:this.nativeActorHpForSlot(current.slot),
        targetMaxHp:this.nativeMaximumHpForUnit(current),
        targetMp:this.nativeActorMpForSlot(current.slot),
        targetMaxMp:this.nativeMaximumMpForUnit(current),
        targetStateBytes:this.nativeEffectStatusBytesForSlot(current.slot),
        targetClassFiltered:(currentBattle[5]??0)>=0x23,
        targetClassByte5:currentBattle[5]??0,
        targetNativeState:currentBattle[0x0c]??0,
        targetMenuByte1e:currentBattle[0x1e]??0
      })?1:0;
      return eligibilityResult;
    };
    const effectMagnitude=(
      _actorSlot:number,currentTarget:number,id:number
    )=>{
      const current=this.state.units.find(unit=>unit.slot===currentTarget)??target;
      const currentPosition=this.nativeActorPositionForSlot(current.slot);
      const currentBattle=this.actorRecord(current).bytes;
      const terrain=this.state.terrain[
        currentPosition.y*this.state.width+currentPosition.x
      ]??0xff;
      const accuracy=nativeEffectAccuracy({
        direction:0,
        actorBattleRecord:battleRecords[owner.slot]!,
        targetBattleRecord:battleRecords[current.slot]!,
        battleRecords,characterRecords,effectId:id,effectDefinitions,
        items:equipmentAttributes,width:this.state.width,height:this.state.height,
        terrain:this.state.terrain,leaderCharacterId:ownerUnitId
      });
      return nativeEffectMagnitude({
        // 0x43BFAA compares the 0x407C0E attribute-2 (spirit) powers from
        // 0x43F5E3, scaled by each unit's +0x1A state byte.
        effectId:id,attack:this.nativeSpiritForUnit(owner),
        defend:this.nativeSpiritForUnit(current),
        level:this.nativeCharacterLevelForSlot(owner.slot),
        attackTier:ownerBattle[0x1a]??0,
        defendTier:currentBattle[0x1a]??0,
        targetHp:this.nativeActorHpForSlot(current.slot),
        targetMp:this.nativeActorMpForSlot(current.slot),
        targetClassId:this.nativeCharacterClassForSlot(current.slot)??0xff,
        terrain,targetStatus:currentBattle[0x1e]??0,accuracy
      },this.rng);
    };
    const prepareEffectPresentation=(presentationState:Uint8Array)=>{
      nativePrepareEffectPresentation({
        state:presentationState,battleRecords,
        dependencies:{
          fallbackPresentation:presentNativeAttackEffectFallback,
          screenDimensions:nativeScreenDimensions,
          prepareTargetOrigin:prepareNativeEffectTargetOrigin,
          targetScreenPosition:nativeTargetScreenPosition,
          playClip:(x,y)=>{
            this.nativeStrategyMcallTrace.push({event:'request-play',x,y});
            if(!mcallEffectPrepareTask)return;
            mcallEffectCommitTask=mcallEffectPrepareTask.then(async prepared=>{
              if(prepared){
                await this.renderer.playPreparedMcallAtClientCenter(
                  x,y,soundIndex=>{void this.audio.playMcallSound(soundIndex);}
                );
              }
              this.nativeStrategyMcallTrace.push({
                event:'played',x,y,prepared
              });
            });
          },
          setScreenPosition:(x,y)=>{effectScreenPosition={x,y};},
          wait:(frames)=>{
            if(mcallEffectCommitTask){
              mcallEffectCommitTask=mcallEffectCommitTask.then(
                ()=>this.waitTicks(frames)
              );
            }else{
              prePresentationTasks.push(async()=>this.waitTicks(frames));
            }
          },
          present:()=>{
            if(mcallEffectCommitTask){
              mcallEffectCommitTask=mcallEffectCommitTask.then(
                async()=>{this.renderer.refresh();}
              );
            }else{
              prePresentationTasks.push(async()=>this.renderer.refresh());
            }
          },
          handleSpecialEffect,
          loadEffectResource:configureEffectResource,
          highlightEffectTargets:(presentationState)=>{
            visibleEffectTargetSlots=nativeVisibleResourceLayerSlots(
              effectLayerState,0x74,
              presentationState.subarray(0x0d,0x0d+0x74),{
                view:{
                  bytes:this.state.memory.bytes.subarray(
                    0x004b4250-this.state.memory.base,
                    0x004b4250-this.state.memory.base+0x54
                  )
                },
                battleRecords
              }
            );
            return visibleEffectTargetSlots.length!==0;
          },
          applyEffectTargets:()=>{
            effectLayerTargets=visibleEffectTargetSlots.flatMap(slot=>{
              const unit=this.state.units.find(row=>row.slot===slot);
              return unit?[this.nativeActorPositionForSlot(unit.slot)]:[];
            });
          },
          finishEffectRequest:()=>{
            prePresentationTasks.push(async()=>{
              nativeResetResourceLayer(effectLayerState,{free:()=>{}});
            });
          },
          beginEffectFrame:()=>{
            prePresentationTasks.push(async()=>{
              nativeBeginPresentationFrame(effectFrameState,{
                beginLayer:()=>this.renderer.refresh(),
                endLayer:()=>this.renderer.refresh()
              });
            });
          },
          endEffectFrame:()=>{
            prePresentationTasks.push(async()=>{
              nativeEndPresentationFrame(effectFrameState,{
                beginLayer:()=>this.renderer.refresh(),
                endLayer:()=>this.renderer.refresh()
              });
            });
          },
          updateTargetPresentation:updateNativeEffectTargetPresentation
        }
      });
    };
    const prepareEffectPresentationForTargets=(presentationState:Uint8Array)=>{
      if(presentationState[0x0d]!==0xff)prepareEffectPresentation(presentationState);
    };
    const targetEffectDependencies=(
      executionRecords:readonly {bytes:Uint8Array}[]
    )=>{
      const commitSlot=(slot:number)=>{
        const actual=battleRecords[slot],pending=executionRecords[slot];
        if(!actual||!pending)return;
        let changed=false;
        for(let index=0;index<pending.bytes.length;index++){
          if(actual.bytes[index]===pending.bytes[index])continue;
          actual.bytes[index]=pending.bytes[index]!;
          changed=true;
        }
        if(!changed)return;
        const unit=this.state.units.find(row=>row.slot===slot);
        if(unit){
          const view=new DataView(
            pending.bytes.buffer,pending.bytes.byteOffset,pending.bytes.byteLength
          );
          unit.hp=view.getUint32(0x10,true);
          unit.mp=view.getUint32(0x14,true);
          unit.actorFlags=pending.bytes[0x0d]??unit.actorFlags;
          unit.statusFlags=pending.bytes[0x1e]??unit.statusFlags;
          this.refreshNativeUnitAttributes(unit);
        }
      };
      return {
          clearTargetCursor:()=>this.clearNativeStrategyCursor(),
          effectVariantByte:()=>this.state.memory.readU8(0x004b3d0d),
          advanceEffectVariant:()=>{
            const value=(this.state.memory.readU8(0x004b3d0d)+1)&7;
            this.state.memory.writeU8(0x004b3d0d,value);
          },
          focusTarget:focusNativeEffectTarget,
          presentTargetEffect,
          wait:(frames:number)=>{
            targetPresentationTasks.push(async()=>this.waitTicks(frames));
          },
          present:()=>{
            targetPresentationTasks.push(async()=>this.renderer.refresh());
          },
          maximumHp:(slot:number)=>this.nativeMaximumHpForSlot(slot),
          maximumMp:(slot:number)=>this.nativeMaximumMpForSlot(slot),
          applyTargetResource:(
            targetSlot:number,objectId:number,
            hpChange:number,mpChange:number,
            itemGrowth0:number,itemGrowth1:number,
            presentationValue:number,zeroMode:number
          )=>{
            const unit=this.state.units.find(
              row=>row.slot===(targetSlot&255)
            );
            const record=executionRecords[targetSlot&255];
            if(!unit||!record)return;
            const branch=nativeActorClassByte5Empty(record)
              ?'detail' as const:'compact' as const;
            const currentHp=nativeWindowDword10(record);
            const currentMp=nativeWindowDword14(record);
            const currentStatus=this.state.memory.readU8(
              this.nativeCharacterAddressForUnit(unit)+0x2d
            );
            const metrics=this.renderer.nativeViewMetrics();
            const viewBytes=new Uint8Array(0x20);
            const viewData=new DataView(viewBytes.buffer);
            viewData.setUint32(4,metrics.cameraX,true);
            viewData.setUint32(8,metrics.cameraY,true);
            viewData.setUint32(14,metrics.battlefieldWidth,true);
            viewData.setUint32(18,metrics.battlefieldHeight,true);
            const targetPosition=this.nativeActorPositionForSlot(unit.slot);
            const frameCoordinate=nativeProjectBattleViewportCoordinate(
              targetPosition.x|(targetPosition.y<<8),4,3,objectId,{bytes:viewBytes},{
                objectRecord:id=>executionRecords[id]
              }
            );
            targetPresentationTasks.push(async()=>{
              await this.renderer.showNativeTargetResource(unit,{
                branch,hpChange,mpChange,statusChange:0,
                itemGrowth0,itemGrowth1,
                finalFlag:zeroMode,zeroMode:presentationValue,
                currentHp,currentMp,currentStatus,
                frameCellX:frameCoordinate&0xff,
                frameCellY:(frameCoordinate>>>8)&0xff,
                objectSelector:objectId&0xff
              });
              commitSlot(targetSlot&255);
            });
          },
          counterEquipmentMatch:(targetSlot:number)=>{
            return (this.nativeHasEquipmentCategoryForSlot(
              targetSlot,0x3e
            )??0)!==0;
          },
          counterRequiresConfig:(targetSlot:number)=>{
            const record=executionRecords[targetSlot&255];
            return Boolean(record&&nativeActorClassByte5Empty(record));
          },
          counterConfigEnabled:()=>this.consumableStockCount(0x57)!==0,
          triggerCounter:(targetSlot:number,interactive:boolean)=>{
            targetPresentationTasks.push(async()=>{
              commitSlot(targetSlot&255);
              const slot=targetSlot&255;
              const unit=this.state.units.find(row=>row.slot===slot);
              const record=battleRecords[slot];
              const common=this.nativeCommonRecord;
              const item=itemCategories.find(row=>row.id===0x57);
              if(!unit||!record||!common||!item)return;
              const action={bytes:new Uint8Array(0x40)};
              let intendedHp=this.nativeActorHpForSlot(unit.slot);
              let itemAnimation:(()=>Promise<boolean>)|undefined;
              let camera:(()=>Promise<void>)|undefined;
              let resource:(()=>Promise<void>)|undefined;
              nativeInitializeManualItemAction(
                action,0x57,slot,{categoryByte:item.categoryByte},
                target=>this.nativeActorUnitIdForSlot(target)
              );
              nativeManualHpController(action,true,{
                beginResource:()=>{},
                endResource:()=>{},
                maximumHp:(targetSlot:number)=>this.nativeMaximumHpForUnit(
                  this.state.units.find(candidate=>candidate.slot===targetSlot)??unit
                ),
                maximumMp:(targetSlot:number)=>this.nativeMaximumMpForUnit(
                  this.state.units.find(candidate=>candidate.slot===targetSlot)??unit
                ),
                call:(address:string,...args:number[]):number=>{
                  if(address==='45f670')return this.nativeActorUnitIdForSlot(unit.slot);
                  if(address==='41c4e9')return nativeManualItemEligible(
                    item.categoryByte,{
                      statusFlags:this.nativeActorStatusFlagsForSlot(unit.slot),
                      classId:this.nativeCharacterClassForSlot(unit.slot)??0xff,
                      nativeLevel:this.nativeCharacterLevelForSlot(unit.slot)
                    },false
                  )?1:0;
                  if(address==='43c42e'){
                    return this.nativeItemRestoreAmountForSlot(
                      item.categoryByte,item.baseValue,unit.slot
                    );
                  }
                  if(address==='403360'){
                    return this.nativeActorPackedPositionForSlot(unit.slot);
                  }
                  if(address==='472c90'){
                    return this.nativeActorHpForSlot(unit.slot);
                  }
                  if(address==='43f6cd'){
                    intendedHp=args[2]??0;
                    return intendedHp;
                  }
                  if(address==='41c762'){
                    itemAnimation=()=>this.renderer.playNativeItemAction(
                      unit,unit,item.id,id=>this.sound.playWrapper(id)
                    );
                    return 0;
                  }
                  if(address==='455123'){
                    camera=()=>this.followNativeActor(
                      Number(args[1])&255,Number(args[2])&255,Number(args[3])&255
                    );
                    return 0;
                  }
                  if(address==='450984'){
                    const hpChange=(args[2]??0)|0;
                    const mpChange=(args[3]??0)|0;
                    const currentHp=nativeWindowDword10(record);
                    const currentMp=nativeWindowDword14(record);
                    const currentStatus=this.state.memory.readU8(
                      this.nativeCharacterAddressForUnit(unit)+0x2d
                    );
                    const metrics=this.renderer.nativeViewMetrics();
                    const viewBytes=new Uint8Array(0x20);
                    const viewData=new DataView(viewBytes.buffer);
                    viewData.setUint32(4,metrics.cameraX,true);
                    viewData.setUint32(8,metrics.cameraY,true);
                    viewData.setUint32(14,metrics.battlefieldWidth,true);
                    viewData.setUint32(18,metrics.battlefieldHeight,true);
                    const targetPosition=this.nativeActorPositionForSlot(unit.slot);
                    const frameCoordinate=nativeProjectBattleViewportCoordinate(
                      targetPosition.x|(targetPosition.y<<8),4,3,slot,{bytes:viewBytes},{
                        objectRecord:id=>battleRecords[id]
                      }
                    );
                    resource=async()=>{
                      await this.renderer.showNativeTargetResource(unit,{
                        branch:nativeActorClassByte5Empty(record)
                          ?'detail':'compact',
                        hpChange,mpChange,statusChange:0,
                        itemGrowth0:args[4]??0,itemGrowth1:args[5]??0,
                        finalFlag:args[7]??0,zeroMode:args[6]??0,
                        currentHp,currentMp,currentStatus,
                        frameCellX:frameCoordinate&0xff,
                        frameCellY:(frameCoordinate>>>8)&0xff,
                        objectSelector:Number(args[1]??0xff)&0xff
                      });
                    };
                    return 0;
                  }
                  return 0;
                },
                battleView:()=>({bytes:this.state.memory.bytes.subarray(
                  0x004b4250-this.state.memory.base,
                  0x004b4250-this.state.memory.base+0x54
                )})
              });
              if(action.bytes[0x1c]===0)return;
              if(itemAnimation)await itemAnimation();
              if(camera)await camera();
              if(resource)await resource();
              const finalHp=nativeClampActorHp(
                record,this.nativeMaximumHpForUnit(unit),intendedHp
              );
              unit.hp=finalHp;
              const pending=executionRecords[slot];
              if(pending){
                new DataView(
                  pending.bytes.buffer,pending.bytes.byteOffset,pending.bytes.byteLength
                ).setUint32(0x10,finalHp,true);
              }
              if(!interactive)nativeDecrementConsumableInventory(common,0x57);
              this.refreshNativeUnitAttributes(unit);
              this.onChange();
            });
          },
          updateCharacterPresentation:(actorIndex:number,value:number)=>{
            targetPresentationTasks.push(async()=>{
              const unit=this.unitByUnitId(actorIndex);
              if(!unit)return;
              const offset=this.nativeCharacterAddressForUnit(unit);
              const itemOffset=offset+0x2e+3;
              const itemId=this.state.memory.readU8(itemOffset);
              if(itemId===0xff)return;
              const itemAddress=NATIVE_ITEM_TABLE_BASE+itemId*NATIVE_ITEM_RECORD_SIZE;
              const item={bytes:this.state.memory.bytes.subarray(
                itemAddress-this.state.memory.base,
                itemAddress-this.state.memory.base+NATIVE_ITEM_RECORD_SIZE
              )};
              const result=nativeEquipmentExperience({
                slot:1,itemId,categoryByte:nativeItemDualFlag(item)?1:0,
                level:this.state.memory.readU8(itemOffset+1),
                experience:this.state.memory.readU8(itemOffset+2),
                gain:value
              });
              this.state.memory.writeU8(itemOffset+1,result.level);
              this.state.memory.writeU8(itemOffset+2,result.experience);
              this.syncEquippedSlots(unit);
            });
          },
          refreshActor:(unitId:number)=>{
            const unit=this.unitByUnitId(unitId);
            if(unit){
              targetPresentationTasks.push(async()=>{
                commitSlot(unit.slot);
                this.refreshNativeUnitAttributes(unit);
              });
            }
          }
        };
    };
    const liveClassIds=this.state.units.map(unit=>
      this.nativeCharacterClassForSlot(unit.slot)??0xff
    );
    const executeEffectTargets=(executionState:Uint8Array)=>{
      const deferredBattleRecords=battleRecords.map(record=>({
        bytes:record.bytes.slice()
      }));
      nativeExecuteEffectTargets({
        state:executionState,battleRecords:deferredBattleRecords,
        classIds:liveClassIds,
        dependencies:targetEffectDependencies(deferredBattleRecords)
      });
      return deferredBattleRecords;
    };
    const controllerInput={
      actorRecord:actorRecord(owner),battleRecords,characterRecords,
      effectDefinitions,classRecords,
      activeUnitId:this.nativeActorUnitIdForSlot(owner.slot),
      attributeSlots,attributeItems:equipmentAttributes,targetEquipmentValue,
      rng:this.rng,terrainWidth:this.state.width,terrainHeight:this.state.height,
      terrain:this.state.terrain,occupants,
      leaderCharacterId:this.nativeActorUnitIdForSlot(owner.slot),
      classIds:liveClassIds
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

    // 0x43DC99 passes actor +0x04 to 0x425627. 0x4251E1 stores that source
    // slot at controller +0x01; 0x45533D resolves the target independently.
    const result=nativeDispatchEffectController({
      state,effectId:strategy.effectId,targetSlot:owner.slot,battleRecords,
      effectDefinitions,sceneState:{bytes:new Uint8Array(0x20)},
      battleModeValue:nativeWeatherDisplayIndex(weatherConfig),
      actorHp:this.nativeActorHpForSlot(owner.slot),
      hasEffectSource:this.nativeEffectSourceAvailable(strategy.effectId),
      dependencies:{
        controller2313e:(controllerState)=>nativeExecuteMagnitudeTargetEffect({
          state:controllerState,actorRecord:actorRecord(owner),
          battleRecords,characterRecords,effectDefinitions,classRecords,
          activeUnitId:ownerUnitId,attributeSlots,
          attributeItems:equipmentAttributes,
          targetEquipmentValue,occupants,terrainWidth:this.state.width,
          terrainHeight:this.state.height,terrain:this.state.terrain,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(2),
            targetEligible:(id,actorSlot,currentTarget,available)=>{
              const current=this.state.units.find(unit=>unit.slot===currentTarget);
              if(!current)return 0;
              const currentPosition=this.nativeActorPositionForSlot(current.slot);
              const currentBattle=this.actorRecord(current).bytes;
              const marker=this.state.terrain[
                currentPosition.y*this.state.width+currentPosition.x
              ]??0xff;
              return nativeEffectTargetEligible({
                effectId:id,actorActionMode:ownerBattle[0x0e]??0,
                actorHp:this.nativeActorHpForSlot(owner.slot),
                actorMaxHp:this.nativeMaximumHpForUnit(owner),
                actorMp:this.nativeActorMpForSlot(owner.slot),
                actorMaxMp:this.nativeMaximumMpForUnit(owner),
                actorSlot, targetSlot:currentTarget,targetTerrainMarker:marker,
                targetFlags:currentBattle[0x1e]??0,
                targetHp:this.nativeActorHpForSlot(current.slot),
                targetMaxHp:this.nativeMaximumHpForUnit(current),
                targetMp:this.nativeActorMpForSlot(current.slot),
                targetMaxMp:this.nativeMaximumMpForUnit(current),
                targetStateBytes:this.nativeEffectStatusBytesForSlot(current.slot),
                targetClassFiltered:(currentBattle[5]??0)>=0x23,
                targetClassByte5:currentBattle[5]??0,
                targetNativeState:currentBattle[0x0c]??0,
                targetMenuByte1e:currentBattle[0x1e]??0
              })?1:0;
            },
            effectMagnitude:(actorSlot,currentTarget,id)=>{
              const current=this.state.units.find(
                unit=>unit.slot===currentTarget
              )??target;
              const currentPosition=this.nativeActorPositionForSlot(current.slot);
              const currentBattle=this.actorRecord(current).bytes;
              const accuracy=nativeEffectAccuracy({
                direction:0,
                actorBattleRecord:battleRecords[owner.slot]!,
                targetBattleRecord:battleRecords[current.slot]!,
                battleRecords,characterRecords,effectId:id,effectDefinitions,
                items:equipmentAttributes,width:this.state.width,
                height:this.state.height,terrain:this.state.terrain,
                leaderCharacterId:ownerUnitId
              });
              return nativeEffectMagnitude({
                effectId:id,attack:this.nativeSpiritForUnit(owner),
                defend:this.nativeSpiritForUnit(current),
                level:this.nativeCharacterLevelForSlot(owner.slot),
                attackTier:ownerBattle[0x1a]??0,
                defendTier:currentBattle[0x1a]??0,
                targetHp:this.nativeActorHpForSlot(current.slot),
                targetMp:this.nativeActorMpForSlot(current.slot),
                targetClassId:this.nativeCharacterClassForSlot(current.slot)??0xff,
                terrain:this.state.terrain[
                  currentPosition.y*this.state.width+currentPosition.x
                ]??0xff,
                targetStatus:currentBattle[0x1e]??0,accuracy
              },this.rng);
            },
            prepareEffectPresentation,
            executeEffectTargets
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
          activeUnitId:ownerUnitId,attributeSlots,
          attributeItems:equipmentAttributes,
          targetEquipmentValue,rng:this.rng,
          terrainWidth:this.state.width,terrainHeight:this.state.height,
          terrain:this.state.terrain,occupants,leaderCharacterId:ownerUnitId,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(3),
            targetEligible:(id,actorSlot,currentTarget,available)=>{
              eligibilityAvailability=available;
              eligibilityEffectId=id;
              const current=this.state.units.find(unit=>unit.slot===currentTarget);
              if(!current)return 0;
              const currentPosition=this.nativeActorPositionForSlot(current.slot);
              const currentBattle=this.actorRecord(current).bytes;
              const marker=this.state.terrain[
                currentPosition.y*this.state.width+currentPosition.x
              ]??0xff;
              eligibilityResult=nativeEffectTargetEligible({
                effectId:id,actorActionMode:ownerBattle[0x0e]??0,
                actorHp:this.nativeActorHpForSlot(owner.slot),
                actorMaxHp:this.nativeMaximumHpForUnit(owner),
                actorMp:this.nativeActorMpForSlot(owner.slot),
                actorMaxMp:this.nativeMaximumMpForUnit(owner),
                actorSlot,targetSlot:currentTarget,targetTerrainMarker:marker,
                targetFlags:currentBattle[0x1e]??0,
                targetHp:this.nativeActorHpForSlot(current.slot),
                targetMaxHp:this.nativeMaximumHpForUnit(current),
                targetMp:this.nativeActorMpForSlot(current.slot),
                targetMaxMp:this.nativeMaximumMpForUnit(current),
                targetStateBytes:this.nativeEffectStatusBytesForSlot(current.slot),
                targetClassFiltered:(currentBattle[5]??0)>=0x23,
                targetClassByte5:currentBattle[5]??0,
                targetNativeState:currentBattle[0x0c]??0,
                targetMenuByte1e:currentBattle[0x1e]??0
              })?1:0;
              return eligibilityResult;
            },
            prepareEffectPresentation,
            executeEffectTargets
          }
        }),
        controller23b2f:(controllerState)=>nativeExecuteWeatherEffect({
          state:controllerState,actorRecord:actorRecord(owner),
          battleRecords,characterRecords,effectDefinitions,classRecords,
          activeUnitId:ownerUnitId,attributeSlots,
          attributeItems:equipmentAttributes,
          currentWeatherValue:weatherConfig.bytes[4]??0,
          dependencies:{
            lookupWeatherState:(selector)=>nativeWeatherSelectorIndex(
              weatherConfig,selector
            ),
            prepareEffectPresentation,
            showDefaultWeatherEffect:()=>{
              prePresentationTasks.push(async()=>{
                await this.renderer.playMeffClipAtViewportCenter(0x2d);
              });
            },
            applyWeatherEffect:(_weatherState,value)=>{
              nativeApplyWeatherSelection(weatherConfig,value,this.rng,{
                call:()=>0,
                stopTimer:()=>this.stopNativeWeatherTimer(),
                presentTransition:entry=>{
                  prePresentationTasks.push(async()=>{
                    await this.renderer.playMeffClipAtViewportCenter(entry);
                  });
                },
                loadWeather:()=>{
                  prePresentationTasks.push(async()=>{this.renderer.refresh();});
                },
                startTimer:milliseconds=>{
                  prePresentationTasks.push(async()=>{
                    this.restartNativeWeatherTimer(milliseconds);
                  });
                }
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
              actorLevel:this.nativeCharacterLevelForSlot(owner.slot),
              targetLevel:targetCharacter.bytes[0x2c]??0,
              targetHp:this.state.memory.readU32(
                S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x10
              ),
              targetScore:readStateDword(0x84),
              targetUnitId:ownerUnitId,activeUnitId:ownerUnitId,
              equipmentValue,classRecords,slot0ItemId:attributeSlots[0]?.itemId??255
            };
          };
          nativeExecuteSingleTargetEffect(controllerState,{
            clearTargetCursor:()=>this.clearNativeStrategyCursor(),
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
            targetEligible:(id,slot)=>nativeEffectTargetTerrainEligible({
              effectId:id,targetSlot:slot,battleRecords,
              width:this.state.width,height:this.state.height,
              terrain:this.state.terrain
            }),
            effectMagnitude,
            fallbackPresentation:presentNativeAttackEffectFallback,
            prepareEffectPresentation:prepareEffectPresentationForTargets,
            executeEffectTargets
          }
        }),
        controller24513:(controllerState)=>nativeExecuteSameSideEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            targetEligible:(id,current)=>nativeEffectTargetTerrainEligible({
              effectId:id,targetSlot:current,battleRecords,
              width:this.state.width,height:this.state.height,
              terrain:this.state.terrain
            }),
            maximumHp:(slot)=>this.nativeMaximumHpForSlot(slot),
            applyEffectTargetState:(id,slot)=>nativeApplyActorStatusMask(
              id,slot,battleRecords,{refresh:(unitId)=>{
                const unit=this.unitByUnitId(unitId);
                if(unit)this.refreshNativeUnitAttributes(unit);
              }}
            ),
            prepareEffectPresentation:prepareEffectPresentationForTargets
          }
        }),
        controller24810:(controllerState)=>nativeExecuteFinalEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            targetEligible:(id,current)=>nativeEffectTargetTerrainEligible({
              effectId:id,targetSlot:current,battleRecords,
              width:this.state.width,height:this.state.height,
              terrain:this.state.terrain
            }),
            maximumHp:(slot)=>this.nativeMaximumHpForSlot(slot),
            refreshActor:(unitId)=>{
              const unit=this.unitByUnitId(unitId);
              if(unit)this.refreshNativeUnitAttributes(unit);
            },
            showTargetEffect:(targetSlot)=>{
              targetPresentationTasks.push(()=>
                this.presentNativeStrategyTargetEffect(targetSlot)
              );
            },
            effectVariantByte:()=>this.state.memory.readU8(0x004b3d0d),
            advanceEffectVariant:()=>{
              const value=(this.state.memory.readU8(0x004b3d0d)+1)&7;
              this.state.memory.writeU8(0x004b3d0d,value);
            },
            prepareEffectPresentation:prepareEffectPresentationForTargets,
            prepareControllerPresentation:prepareEffectPresentationForTargets
          }
        }),
        controller24e9e:(controllerState)=>nativeExecuteRandomSelectionEffect({
          ...controllerInput,state:controllerState,
          dependencies:{
            selectCurrentTarget:()=>selectedTarget(2),
            targetAlive:(slot)=>Boolean(
              this.state.units.find(unit=>
                unit.slot===slot&&this.isNativeActorPresent(unit)
              )
            ),
            effectMagnitude,
            fallbackPresentation:presentNativeAttackEffectFallback,
            prepareRandomSelection:(presentationState)=>{
              const actor=battleRecords[presentationState[1]!&255];
              if(!actor)throw new RangeError('Native random-selection actor is missing');
              const position=(actor.bytes[6]!|(actor.bytes[7]!<<8))&0xffff;
              const {x,y}=nativeTargetScreenPosition(presentationState,position);
              nativeCommitScreenPosition(x+0x18,y+0x18,{
                setScreenPosition:(screenX,screenY)=>{
                  effectScreenPosition={x:screenX,y:screenY};
                },
                wait:(frames)=>{
                  prePresentationTasks.push(async()=>this.waitTicks(frames));
                },
                present:()=>{
                  prePresentationTasks.push(async()=>this.renderer.refresh());
                }
              });
            },
            prepareEffectPresentation,executeEffectTargets
          }
        }),
        startEffectClip:(filename)=>{
          const match=/^MCALL(\d{2})\.E5$/i.exec(filename);
          const index=match?Number(match[1]):-1;
          if(index<0||index>8)return 0;
          this.nativeStrategyMcallTrace.push({
            event:'start',filename,index
          });
          mcallEffectPrepareTask=this.renderer.prepareMcall(index);
          return nativeStartAsyncResourceLoad(
            effectLayerState,filename,0,0x44c00,{
              stateAddress:0,pointerAtC:0,
              call:(address,...args)=>{
                if(address==='418f5c')return mcallEffectPrepareTask?1:0;
                if(address==='4036a0'){
                  effectLayerView.setInt32(0,Number(args[1])|0,true);
                }
                return 0;
              },
              createThread:()=>({}),setThreadPriority:()=>{}
            }
          );
        },
        setRequestState:(_object,mode)=>{
          effectLayerView.setInt32(0,mode|0,true);
        },
        resetRequest:(_object,preReset)=>{
          this.nativeStrategyMcallTrace.push({event:'reset'});
          const reset=()=>nativeResetResourceLayerRecord(
            effectLayerState,preReset,{
              stateAddress:0,pointerAtC:0,
              call:(address,...args)=>{
                if(address==='4036a0'){
                  effectLayerView.setInt32(0,Number(args[1])|0,true);
                }
                return 0;
              }
            }
          );
          mcallEffectCommitTask=(mcallEffectCommitTask??Promise.resolve()).then(reset);
        },
        applyEffectResourceWriteback:()=>{
          // 0x4224A8 runs inside the controller, before 0x425627 reaches
          // 0x422F0D. Its target commits must therefore be visible when the
          // resource function reads the actor's current HP/MP.
          effectResourceWritebackRequested=true;
        }
      }
    });
    if(mcallEffectCommitTask)await mcallEffectCommitTask;
    if(fallbackEffectTask)await fallbackEffectTask;
    for(const presentEffect of prePresentationTasks)await presentEffect();
    for(const presentTargetResult of targetPresentationTasks){
      await presentTargetResult();
    }
    if(effectResourceWritebackRequested){
      const resource=resources();
      this.nativeStrategyResourceTrace.push({
        effectId:strategy.effectId,success:state[0x4ac]??0,
        cost:strategy.cost,currentHp:this.nativeActorHpForSlot(owner.slot),
        currentMp:this.nativeActorMpForSlot(owner.slot),
        resultHp:resource.hp,resultMp:resource.mp
      });
      this.state.memory.writeU32(
        S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x10,
        resource.hp
      );
      this.state.memory.writeU32(
        S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x14,
        resource.mp
      );
      owner.hp=resource.hp;
      owner.mp=resource.mp;
    }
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
    target.hp=this.state.memory.readU32(S00_ACTOR_BASE+target.slot*NATIVE_ACTOR_SIZE+0x10);
    target.mp=this.state.memory.readU32(S00_ACTOR_BASE+target.slot*NATIVE_ACTOR_SIZE+0x14);
    if(this.testArena)this.restoreTestArenaHp(target);
    else if(target.hp===0)await this.presentNativeUnitRetirement(target);
    const viewOffset=0x004b4250-this.state.memory.base;
    nativeApplyPostActionEffect(
      this.actorRecord(owner),strategy.effectId,
      {bytes:this.state.memory.bytes.subarray(
        viewOffset,viewOffset+0x100
      )},
      {nativeDispatchEffectController425627:()=>1}
    );
    owner.actorFlags=this.state.memory.readU8(
      S00_ACTOR_BASE+owner.slot*NATIVE_ACTOR_SIZE+0x0d
    );
    owner.acted=(owner.actorFlags&2)!==0;
    this.actionMode=undefined;this.reach=undefined;
    this.pendingStrategyEffectId=undefined;
    this.renderer.setSelection(owner);
    this.renderer.refresh();
    this.onChange();
    if(!deferPostEvents&&this.nativeBattleScenarioId===0&&!this.testArena){
      await this.runS00DeathEvents();
      if(this.s00VictoryReady()&&!this.battleEnded)await this.runS00Victory();
    }
    return {
      supported:true as const,effectId:strategy.effectId,
      targetSlot:target.slot,hp:target.hp,
      mp:this.nativeActorMpForSlot(owner.slot)
    };
  }

  /** 0x424810 per-target sound, two-tick wait, camera and cursor refresh. */
  private async presentNativeStrategyTargetEffect(targetSlot:number):Promise<void>{
    const unit=this.state.units.find(row=>row.slot===(targetSlot&0xff));
    if(!unit)return;
    this.sound.playWrapper(0x7c);
    await this.waitTicks(2);
    const viewBytes=this.nativeBattleViewBytes().slice();
    const position=this.nativeActorPositionForSlot(unit.slot);
    const steps=nativeCenterCameraOnTile({
      record:{bytes:viewBytes},x:position.x,y:position.y,
      mapWidth:this.state.width,mapHeight:this.state.height
    });
    for(const step of steps){
      await this.renderer.showNativeCameraStep(step.x,step.y);
    }
    nativeUpdateBattlefieldCursorCell(
      {bytes:this.renderer.nativeBattlefieldRangeViewBytes()},
      position,{drawRegion:()=>this.renderer.refresh()}
    );
    this.renderer.refresh();
  }

  debugSelectSlot(slot:number){
    const unit=this.state.units.find(candidate=>candidate.slot===slot);
    if(!unit)return false;
    const status=this.state.memory.readU8(
      S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
    );
    if(status===0||status===1){
      this.state.memory.writeU8(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c,2
      );
    }
    if(this.selected&&this.selected!==unit&&this.actionOrigin){
      this.restoreNativeActionOrigin();
    }
    this.selected=unit;
    this.captureNativeActionOrigin(unit);
    // Debug selection intentionally starts at the post-movement menu state.
    this.actionMenuReady=true;
    this.reach=this.costsFor(unit);
    this.showUnitSelection(unit);
    this.onChange();
    return true;
  }

  /** 0x449CD2 selects the slot returned by 0x44E706 without a map re-hit. */
  selectNativeUnitSlot(slot:number):boolean{
    const unit=this.state.units.find(candidate=>
      candidate.slot===(slot&0xff)
    );
    if(!unit||!this.isNativeActorPresent(unit))return false;
    if(this.selected&&this.selected!==unit&&this.actionOrigin){
      this.restoreNativeActionOrigin();
    }
    this.selected=unit;
    this.captureNativeActionOrigin(unit);
    this.actionMenuReady=false;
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
    const presentations=nativeAuxiliaryPresentation(
      this.nativeAuxiliaryContext(origin)
    );
    if(!presentations.length)return {supported:false as const,count:0};
    await this.renderer.playAuxiliaryPresentations(presentations);
    return {supported:true as const,count:presentations.length,presentations};
  }

  private nativeAuxiliaryContext(origin:S00UnitView){
    const originAddress=S00_ACTOR_BASE+origin.slot*NATIVE_ACTOR_SIZE;
    return {
      x:this.state.memory.readU8(originAddress+6),
      y:this.state.memory.readU8(originAddress+7),
      sideLeft:this.state.memory.readU8(originAddress+4)<0x23,
      actors:this.state.units.map(unit=>{
        const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
        const offset=address-this.state.memory.base;
        const actor={bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_ACTOR_SIZE
        )};
        const statusClass=this.state.memory.readU8(address+0x0c);
        // 0x43D108 reads 0x43B470 from the character record for every
        // status-class-2 actor. Actor +0x0D bit 7 suppresses ordinary unit
        // drawing, but is not an input to this auxiliary selector.
        const character=statusClass===2
          ?this.nativeCharacterForActor(actor):undefined;
        return {
          slot:unit.slot,
          x:this.state.memory.readU8(address+6),
          y:this.state.memory.readU8(address+7),
          sideLeft:this.state.memory.readU8(address+4)<0x23,
          statusClass,
          movementType:character
            ?nativeClassMovementType(character.bytes[0x2b]??0xff)
            :0xff,
          art:character?this.nativeUnitArtForActor(actor):0xff
        };
      }),
      occupancy:this.state.occupancy,
      width:this.state.width,height:this.state.height
    };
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
      const result=await runEexProgram(
        commands,this.eexEventHost()
      );
      this.battleScript=script;
      this.openingComplete=result.completed;
      this.lastUnsupported=[...new Set([
        ...this.lastUnsupported,...result.unsupported
      ])];
      this.currentSide='player';
      this.renderer.refresh();
      this.onChange();
      return result;
    }finally{this.busy=false;}
  }

  /**
   * Native new-game script queue: complete R_00, run 0x418E30 to increment
   * common +7, then load the filename selected by 0x417ED2. The live choice
   * capture opens S_00.EEX at this boundary before the battlefield exists.
   */
  async runNativeNewGameOpening(
    storyScript:Uint8Array,scenarioScript:Uint8Array,
    newGameCharacterData?:Uint8Array
  ){
    // A fresh campaign starts its player-facing turn at one. Later S00
    // follow-up sessions reset the native +0x02 page index but must not reset
    // this monotonic campaign label.
    this.currentTurn=0;
    this.nativeDisplayTurn=1;
    this.nativeBattleTurnIndex=0;
    const memory=this.state.memory;
    const characterOffset=NATIVE_CHARACTER_BASE-memory.base;
    const checkpointCharacters=memory.bytes.slice(
      characterOffset,characterOffset+0x200*NATIVE_CHARACTER_SIZE
    );
    const sanitizeNewGamePrincipalCharacter=()=>{
      const checkpoint=memory.bytes.slice(
        characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
      );
      checkpoint[0x27]=0;
      checkpoint[0x2d]=0;
      for(let slot=0;slot<3;slot++){
        if(checkpoint[0x2e+slot*3]===0xff)continue;
        checkpoint[0x30+slot*3]=0;
      }
      memory.bytes.set(checkpoint,characterOffset);
      nativeFormatUnitName({bytes:memory.bytes.subarray(
        characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
      )});
      memory.writeU8(NATIVE_CHARACTER_BASE+0x27,0);
    };
    const restoreNewGamePrincipalCharacter=()=>{
      memory.bytes.set(
        checkpointCharacters.subarray(0,NATIVE_CHARACTER_SIZE),characterOffset
      );
      sanitizeNewGamePrincipalCharacter();
    };
    const seedNewGameCharacterData=()=>{
      if(!newGameCharacterData)return false;
      const required=NATIVE_CHARACTER_SAVE_OFFSET
        +NATIVE_CHARACTER_SAVE_COUNT*NATIVE_CHARACTER_SAVE_SIZE;
      if(newGameCharacterData.length<required){
        throw new RangeError('Native new-game character partition is truncated');
      }
      for(let index=0;index<NATIVE_CHARACTER_SAVE_COUNT;index++){
        const address=characterOffset+index*NATIVE_CHARACTER_SIZE;
        const offset=NATIVE_CHARACTER_SAVE_OFFSET
          +index*NATIVE_CHARACTER_SAVE_SIZE;
        nativeReadCharacterRecord(
          {bytes:memory.bytes.subarray(address,address+NATIVE_CHARACTER_SIZE)},
          newGameCharacterData.subarray(offset,offset+NATIVE_CHARACTER_SAVE_SIZE)
        );
      }
      return true;
    };
    const common={bytes:this.state.memory.bytes.subarray(
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
    )};
    const checkpointCommon=common.bytes.slice();
    // R_00 runs before the S00 setup checkpoint. Preserve that checkpoint,
    // rebuild the live common queue and clean character sources, then seed the
    // D-partition character records exactly as native startup does. The S00
    // checkpoint is reinstalled before the battle prefix resumes.
    this.initializeNativeCharacterSources();
    initializeNativeCommonState(memory);
    // Native startup restores the D-partition character records before R_00.
    // The live choice capture analysis/live-startup-20261029-201028 records
    // character 0 at level 3, 117 HP and 33 MP at this boundary.
    if(seedNewGameCharacterData()){
      sanitizeNewGamePrincipalCharacter();
    }else{
      restoreNewGamePrincipalCharacter();
    }
    const checkpointRuntimeMode=this.state.memory.readU8(
      NATIVE_RUNTIME_MODE_BASE
    );
    const checkpointRuntimeValue=this.state.memory.readU8(
      NATIVE_RUNTIME_MODE_BASE+1
    );
    // R_00 owns a fresh story-surface object table. The preloaded S_00
    // checkpoint remains available for the later battlefield transition, but
    // its PMAP objects and battle actor records must not be visible or
    // selectable while the opening story runs.
    // Startup control 1027 leaves the native runtime in mode 0. The injected
    // S_00 checkpoint supplies mode 3, so restore the pre-story mode before
    // clearing the object table; R_00's own 0x58 command switches to mode 2.
    memory.writeU8(NATIVE_RUNTIME_MODE_BASE,0);
    memory.writeU8(NATIVE_RUNTIME_MODE_BASE+1,0);
    this.newGameStoryPhase=true;
    this.nativeBattleSceneEntered=false;
    this.renderer.clearNativeCampaignSurface(false);
    this.renderer.clearNativeEffectObjects();
    this.state.memory.writeU8(NATIVE_COMMON_RECORD_BASE+7,0);
    let storyResult;
    try{
      storyResult=await this.runOpeningEvent(storyScript,0,0);
    }finally{
      this.newGameStoryPhase=false;
    }
    this.scriptTransitionTrace.push({
      selector:0,fileName:'R_00.EEX',completed:storyResult.completed,
      unsupported:[...storyResult.unsupported]
    });
    if(!storyResult.completed)return storyResult;
    // R_00 opcode 58 mode 2 owns the scenario config gauge. The S00 checkpoint
    // predates R_00, so restoring it wholesale below would erase the native
    // gauge value reached by the story branch.
    const storyConfigGauge=memory.readU8(NATIVE_COMMON_RECORD_BASE+0x12);

    nativeIncrementByte07(common);
    const nextSelector=common.bytes[7]!;
    const nextFileName=nativeCurrentEexFileName(common.bytes);
    if(nextFileName!=='S_00.EEX'){
      throw new Error(
        `Native new-game queue selected ${nextFileName} instead of S_00.EEX`
      );
    }
    // S00 populates the display-name cache for characters that participate in
    // the opening. Merge those deployed records from the S00 checkpoint, then
    // restore only the name cache because the fixture does not carry all 512
    // clean source records.
    const liveUnitIds=new Set(this.state.units.map(unit=>
      this.nativeActorUnitIdForSlot(unit.slot)
    ));
    for(const unitId of liveUnitIds){
      if(unitId===0){
        // R_00's captured first-choice state keeps Cao Cao's already-grown S00
        // character record, but battle experience and equipped-item growth are
        // transient. The native fixture has level 3 and grown stats with
        // +0x2D/+0x30 cleared.
        // The D-partition seed is already the native pre-S00 record. Keep it
        // in place so S00 can apply its own rank/name-cache transitions.
        if(!newGameCharacterData)restoreNewGamePrincipalCharacter();
      }else{
        if(this.nativeCharacterNameCached.has(unitId)){
          const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
          nativeFormatUnitName({bytes:memory.bytes.subarray(
            address-memory.base,address+NATIVE_CHARACTER_SIZE-memory.base
          )});
        }
        const offset=unitId*NATIVE_CHARACTER_SIZE;
        memory.bytes.set(
          checkpointCharacters.subarray(offset,offset+NATIVE_CHARACTER_SIZE),
          characterOffset+offset
        );
      }
    }
    for(const token of this.nativeDialogueSpeakerTokens){
      this.ensureNativeCharacterNameCacheForSpeaker(token);
    }
    // The 0x44274C actor-construction side effect for the leader advances
    // character +0x27 once after R_00. The native S00 terminal capture has
    // +0x27 == 1 only for character 0; the R_00 choice capture still has it
    // cleared, so this must happen after the choice boundary.
    this.ensureNativeCharacterNameCache(0);
    const principalCharacter={bytes:memory.bytes.subarray(
      characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
    )};
    if(nativePartyAvailable({
      byte2a:principalCharacter.bytes[0x2a]??0xff
    })){
      nativeActorSetByte27(
        principalCharacter,
        nativeSaturatingByteAdd(
          nativeUnitByte27(principalCharacter),1,0xff
        )
      );
    }else{
      nativeActorSetByte27(principalCharacter,0);
    }
    common.bytes.set(checkpointCommon);
    common.bytes[0x12]=storyConfigGauge;
    common.bytes[7]=nextSelector;
    this.applyNativeImplicitCaoMaxResources();
    // R_00's story scene switches leave runtime mode 2. The S_00 checkpoint
    // was captured after the native mode-3 scene switch, so reinstall those
    // two state bytes before replaying the saved battlefield prefix.
    this.state.memory.writeU8(NATIVE_RUNTIME_MODE_BASE,checkpointRuntimeMode);
    this.state.memory.writeU8(
      NATIVE_RUNTIME_MODE_BASE+1,checkpointRuntimeValue
    );

    // Keep command input blocked across the EEX load and S00 checkpoint replay.
    this.busy=true;
    this.openingComplete=false;
    try{
      if(this.preapplyS00PartySelection(scenarioScript)===undefined){
        throw new Error('S00 new-game party-selection prefix is missing');
      }
      const checkpoint=await this.preapplyS00PostCheckpoint(scenarioScript);
      if(!checkpoint)throw new Error('S00 new-game checkpoint is missing');
      this.renderer.clearStoryPresentation();
      const scenarioResult=await this.runS00OpeningEvent(scenarioScript);
      this.scriptTransitionTrace.push({
        selector:1,fileName:nextFileName,completed:scenarioResult.completed,
        unsupported:[...scenarioResult.unsupported]
      });
      return scenarioResult;
    }finally{
      this.busy=false;
    }
  }

  /**
   * S_01-S_57 are loaded from the captured state after the original pre-map
   * prefix. The root branch therefore resumes after opcode 39; executing the
   * whole branch again would repeat 0x44CC85 setup and all pre-map nodes.
   */
  async runScenarioMapEvent(script:Uint8Array){
    const branch=parseEexBranches(script).find(row=>
      row.segment===0&&row.branch===0
    );
    if(!branch)throw new Error('Scenario root event is missing');
    const program=parseEexBranchProgram(script,branch);
    const sceneIndex=program.body.findIndex(command=>command.opcode===39);
    if(sceneIndex<0)throw new Error('Scenario map command is missing');
    // S_01-S_57 enter from the captured state after the original pre-map
    // prefix has completed. That prefix already executed opcodes 68-75 in the
    // native interpreter. Replaying them here would apply their reset/setup
    // side effects twice; S_38 slot 0 is one observed consequence, where 68
    // clears the post-prefix +8 flag before opcode 76 reads it.
    const host=this.eexEventHost();
    for(const command of program.body.slice(0,sceneIndex)){
      if(![68,69,70,71,72,74,75].includes(command.opcode))continue;
      const values=command.parameters.map(parameter=>Number(parameter.value));
      // Opcodes 70/71 rebuild the live 0x492F90 records consumed by later
      // opcode-76 events. Opcode 68 is deliberately not rerun: the captured
      // input state is already its post-execution result.
      if(command.opcode===70){
        const state=host.preapply70State?.();
        if(!state||nativeEexPreapply70Handler(values,state).status!==1){
          throw new RangeError(`Native opcode 70 preapply failed at 0x${command.offset.toString(16)}`);
        }
      }else if(command.opcode===71){
        const state=host.preapply70State?.();
        if(!state||nativeEexPreapply71Handler(values,state).status!==1){
          throw new RangeError(`Native opcode 71 preapply failed at 0x${command.offset.toString(16)}`);
        }
      }
      if(host.acceptPreappliedScenarioSetup?.(
        command.opcode,values
      )===false){
        throw new RangeError(`Native preapplied setup ${command.opcode} was rejected`);
      }
    }
    // Direct S_NN URLs start from the captured post-prefix checkpoint, but the
    // native battle entry still presents 0x44D427 before the scene script
    // becomes visible.
    await this.presentNativeBattleEntryTransition();
    this.busy=true;
    try{
      const result=await runEexProgram(
        program.body.slice(sceneIndex+1),host
      );
      this.battleScript=script;
      this.openingComplete=result.completed;
      this.lastUnsupported=[...new Set([
        ...this.lastUnsupported,...result.unsupported
      ])];
      this.currentSide='player';
      this.renderer.refresh();
      this.onChange();
      return result;
    }finally{this.busy=false;}
  }

  async runS00OpeningEvent(script:Uint8Array){
    this.battleScript=script;
    // The live native sequence runs segment 1 branch 0 before the opening ally
    // pass. Its dialogue and slot-210 action must precede the NPC side loop;
    // the earlier Web order made the loyalist line appear after the units had
    // already moved and shifted branch 1/1 after both side transactions.
    const branchZero=parseEexBranches(script).find(
      row=>row.segment===1&&row.branch===0
    );
    if(branchZero){
      const program=parseEexBranchProgram(script,branchZero);
      const host=this.eexEventHost();
      if(program.predicates.every(predicate=>
        predicate.opcode===0||host.evaluate(predicate)
      )){
        this.busy=true;
        try{
          const branchResult=await runEexProgram(program.body,host);
          this.lastUnsupported=[...new Set([
            ...this.lastUnsupported,...branchResult.unsupported
          ])];
          if(!branchResult.completed||this.battleEnded)return branchResult;
        }finally{
          this.busy=false;
        }
      }
    }
    // 0x44ED93 opens the friendly pass after branch 1/0 and before branch 1/1
    // materializes the principal party. Slots 20/18/19 act at this point;
    // lightly deployed heroes remain outside the eligible status-2 set.
    this.busy=true;
    try{
      await this.runAiSide('ally');
      if(this.battleEnded)return {unsupported:this.lastUnsupported,completed:true};
    }finally{
      this.busy=false;
    }
    const result=await this.runOpeningEvent(script,1,1);
    if(!result.completed||this.battleEnded)return result;

    // The hostile pass follows the branch appearances. Keep modal resources
    // and command input blocked until the complete initial side transaction
    // returns command state zero to the player.
    this.openingComplete=false;
    this.busy=true;
    try{
      await this.runAiSide('enemy');
      if(this.battleEnded)return result;
      this.currentSide='player';
      await this.presentNativeBattleSideReset();
      this.battleStarted=true;
      this.syncNativeBattleTurnIndex();
      this.clearNativeTurnCommandState();
      this.renderer.refresh();
      this.onChange();
      return result;
    }finally{
      this.busy=false;
      this.openingComplete=result.completed;
      this.automationMode=false;
    }
  }

  /** Run both initial side passes without the branch-1/1 interleave. */
  async runS00InitialNpcPhase(){
    if(this.testArena)return false;
    this.busy=true;
    try{
      await this.runAiSide('ally');
      if(this.battleEnded)return true;
      await this.runAiSide('enemy');
      if(this.battleEnded)return true;
      this.currentSide='player';
      await this.presentNativeBattleSideReset();
      this.battleStarted=true;
      this.syncNativeBattleTurnIndex();
      this.clearNativeTurnCommandState();
      this.renderer.refresh();
      this.onChange();
      return true;
    }finally{
      this.busy=false;
      this.automationMode=false;
    }
  }

  /**
   * The extracted S00 battlefield is a post-opcode-72 checkpoint. Replay the
   * remaining branch-0/0 commands so setup effects and retirements that occur
   * before branch 1/1 are not lost.
   */
  async preapplyS00PostCheckpoint(script:Uint8Array){
    const branch=parseEexBranches(script).find(
      row=>row.segment===0&&row.branch===0
    );
    if(!branch)return undefined;
    this.replayingS00Checkpoint=true;
    try{
      const result=await runEexProgram(
        parseEexBranchProgram(script,branch).body,
        this.eexEventHost()
      );
      this.lastUnsupported.push(...result.unsupported);
      return result;
    }finally{
      this.replayingS00Checkpoint=false;
    }
  }

  async endTurn(){
    if(this.busy||!this.openingComplete||this.currentSide!=='player')return false;
    // 0x44EEC5 accepts the live command path at zero and the end-turn command
    // at six; 0x449CAE publishes six specifically for this asynchronous side
    // loop, which later clears it through 0x40BE20. A completed/terminal
    // battle writes three and must remain rejected.
    const commandState=this.state.memory.readU8(0x004b3d08+1);
    if(commandState!==0&&commandState!==6)return false;
    // 0x449CAE flushes the pending battle-view transaction before entering
    // 0x42C223/0x44F053. Do not let the hovered unit's transient information
    // row remain above the incoming phase banner while the side loop runs.
    this.renderer.clearNativeBattleUnitInformationOverlay();
    // The 0x44EEC5 while-condition is evaluated before 0x44ED93. If the
    // current zero-based index is already at the limit (including zero), the
    // terminal tail runs without starting another ally or enemy AI pass.
    if(this.nativeBattleTurnIndex>=this.turnLimit){
      this.busy=true;
      try{
        await this.applyNativeTurnLimitBoundary();
        return true;
      }finally{
        this.busy=false;
      }
    }
    // The native battle session may reset its internal +0x02 index when EEX
    // creates a follow-up session. The campaign-facing turn label is monotonic
    // and is not reset with that internal session index.
    this.nativeDisplayTurn=(this.nativeDisplayTurn+1)&0xff;
    this.busy=true;
    try{
      if(this.testArena){
        await this.runAiSide('enemy');
        this.currentTurn++;
        this.syncNativeBattleTurnIndex();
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
        this.clearNativeTurnCommandState();
        this.renderer.refresh();
        this.onChange();
        return true;
      }
      if(this.nativeBattleScenarioId===0&&this.s00DefeatReady()){
        await this.runS00Defeat();
        return true;
      }
      if(this.nativeBattleScenarioId===0){
        await this.runAiSide('ally',1);
        if(this.battleEnded)return true;
        this.currentTurn++;
        this.syncNativeBattleTurnIndex();
        if(await this.applyNativeTurnLimitBoundary())return true;
        if(this.scriptFlags[12]!==1){
          const branch=parseEexBranches(this.battleScript!).find(
            row=>row.segment===1&&row.branch===2
          );
          if(!branch)throw new Error('S00 turn-two branch is missing');
          this.nativeBattleSessionTransitioned=false;
    this.nativeCampaignBattlePrepared=false;
          const result=await runEexProgram(
            parseEexBranchProgram(this.battleScript!,branch).body,
            this.eexEventHost()
          );
          this.lastUnsupported=result.unsupported;
          if(this.nativeBattleSessionTransitioned)return true;
        }
        await this.applyNativeTurnWeather();
        await this.runAiSide('enemy');
        if(this.battleEnded)return true;
        await this.runNativeAllyStatusPrelude();
        this.nativeAllyPreludePrimed=true;
        this.currentSide='player';
        await this.presentNativeBattleSideReset();
        this.battleStarted=true;
        this.clearNativeTurnCommandState();
        this.renderer.refresh();
        this.onChange();
        return true;
      }
      await this.runAiSide('ally',1);
      if(this.battleEnded){
        this.completeNativeBattleTerminalBoundary();
        return true;
      }
      await this.runAiSide('enemy');
      if(this.battleEnded){
        this.completeNativeBattleTerminalBoundary();
        return true;
      }
      this.currentTurn++;
      this.syncNativeBattleTurnIndex();
      if(await this.applyNativeTurnLimitBoundary())return true;
      await this.applyNativeTurnWeather();
      // 0x44ED93 processes the next turn's 0x44C601 story queue only after
      // 0x44EEC5 has advanced the zero-based turn index and applied 0x449F91.
      if(await this.runScenarioTurnEvents())return true;
      if(await this.runScenarioEndSignals())return true;
      // 0x44ED93 primes the next ally pass (0x43C7D6/0x43C975) before the
      // player command boundary. Consume it once at the start of the next
      // end-turn so the RNG stream and status counters keep native order.
      await this.runNativeAllyStatusPrelude();
      this.applyNativeEndOfTurnUnitZeroCleanup();
      this.nativeAllyPreludePrimed=true;
      this.currentSide='player';
      await this.presentNativeBattleSideReset();
      // 0x44E1AE centers the restored player view on the current controlled
      // actor after the side loop. Without this the camera remains on the last
      // AI actor and the range-view width/pending fields stay on the previous
      // presentation transaction.
      await this.centerNativeBattlefieldAtActiveActor(false);
      await this.waitTicks(1);
      this.battleStarted=true;
      this.clearNativeTurnCommandState();
      this.renderer.refresh();this.onChange();
      await new Promise<void>(resolve=>window.setTimeout(resolve,0));
      return true;
    }finally{this.busy=false;}
  }

  private clearNativeTurnCommandState():void{
    // 0x42C223 clears command-state byte +1 after 0x44F053 returns player
    // control (result 1). Keep it at 6 for the whole asynchronous side loop.
    nativeConfigSetByte01({bytes:this.state.memory.bytes.subarray(
      0x004b3d08-this.state.memory.base,
      0x004b3d08-this.state.memory.base+0x20
    )},0);
    // Returning from 0x44E851 restores the native player-command boundary:
    // command byte +1 is zero and no side selector or pending region remains.
    // Byte +5 is the 0x406730 animation phase; advancing it is owned by the
    // action/presentation transactions and must not be overwritten here.
    // +0x10 is the side-pass selector. +0x11 is retained scenario state; no
    // native write in the 0x44ED93/0x44E851 return path clears it (S00's
    // captured endpoint requires season 1). Clear only the pending-region
    // bytes the host materialized provisionally.
    for(const offset of [0x10,0x16,0x17]){
      this.state.memory.writeU8(0x004b3d08+offset,0);
    }
  }

  /**
   * Tail of 0x44EEC5 for unit-id zero. It calls 0x441744 on the matching
   * live actor; the persisted actor-record effect is the unconditional
   * actor[+0x1E] = 0 write before the zero-based turn advances.
   */
  private applyNativeEndOfTurnUnitZeroCleanup():void{
    const memory=this.state.memory;
    for(let slot=0;slot<0x23;slot++){
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      if(memory.readU32(address)!==0)continue;
      if(memory.readU8(address+0x0c)!==2)continue;
      memory.writeU8(address+0x1e,0);
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      if(unit){
        unit.statusFlags=0;
        unit.nativeStateByte1e=0;
      }
    }
  }

  /**
   * Complete friendly status prelude of 0x44ED93: 0x43C7D6/0x43C975
   * messages, 0x44DF61 turn damage and 0x43CDDD settlement before player
   * control. The corresponding ally side pass must not settle these slots
   * again.
   */
  private async runNativeAllyStatusPrelude():Promise<void>{
    this.state.memory.writeU8(0x004b3d08+0x10,1);
    this.dispatchNativeAiStatusMessages(0,0x23);
    await this.applyNativeSideTurnDamage(0);
    await this.applyNativeBattleSettlement(0,0x23);
  }

  private syncNativeBattleTurnIndex():void{
    // 0x44EEC5 stores the zero-based side-loop turn at state +0x02; the UI
    // displays that byte plus one through 0x44AC28.
    this.nativeBattleTurnIndex=(this.nativeBattleTurnIndex+1)&0xff;
    this.state.memory.writeU8(0x004b3d08+2,this.nativeBattleTurnIndex);
  }

  /**
   * Tail of 0x44EEC5 after a side pass sets battle state through EEX.
   * The loop still increments state +0x02, but the next 0x449F91
   * RNG/weather call is skipped because +0x01 is already terminal. 0x42C0A2
   * then stops the weather timer and clears common +7/+5 before entering its
   * LOGO/confirmation path.
   */
  private completeNativeBattleTerminalBoundary():void{
    this.currentTurn++;
    this.syncNativeBattleTurnIndex();
    this.finishNativeBattleTerminalBoundary();
  }

  private finishNativeBattleTerminalBoundary():void{
    this.stopNativeWeatherTimer();
    const common=this.nativeCommonRecord??{
      bytes:this.state.memory.bytes.subarray(
        NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
        NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
      )
    };
    nativeConfigSetByte07(common,0);
    nativeConfigSetByte05b(common,0);
    this.renderer.refresh();
    this.onChange();
    this.nativeBattleTerminalHandler?.();
  }

  /**
   * Tail of 0x44EEC5 reached when state +0x02 exhausts state +0x03. Native
   * presents the retreat message, retires every unit-id-zero actor, writes
   * battle state 3 and only then enters 0x44EBFD. No 0x449F91 weather draw is
   * performed at this boundary.
   */
  private async applyNativeTurnLimitBoundary():Promise<boolean>{
    // 0x44EEC5 compares state +0x03 directly with state +0x02. A zero limit
    // is terminal immediately; it is not an "unlimited" host sentinel.
    if(this.nativeBattleTurnIndex<this.turnLimit)return false;
    this.presentNativeCenteredMessage(NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT);
    let retired=false;
    for(let slot=0;slot<0x23;slot++){
      if(this.nativeActorUnitIdForSlot(slot)!==0)continue;
      // 0x44EEC5 sets its local bVar1 immediately after the 0x441744 call.
      // Whether that record was already terminal does not change the fallback
      // gate on the first class-2 actor.
      retired=true;
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      if(unit){
        await this.presentNativeUnitRetirement(unit,0,0);
      }else{
        // 0x44EEC5 scans the complete 0x23-slot actor table. A record without
        // a cached S00UnitView still executes 0x441744 and must not be skipped.
        this.applyNativeActorRetirementState(slot,0,0);
      }
    }
    if(!retired&&this.state.memory.readU8(
      S00_ACTOR_BASE+0x0c
    )===2){
      const first=this.state.units.find(unit=>unit.slot===0);
      if(first)await this.presentNativeUnitRetirement(first,0,0);
      else this.applyNativeActorRetirementState(0,0,0);
    }
    this.state.memory.writeU8(0x004b3d08+1,3);
    // Native 0x44EBFD calls 0x44A421 on this battle state, whose complete
    // effect is the dword-zero write at +0x14. The terminal view is also the
    // zero-origin 0x4B4250 camera state observed after the turn-limit return.
    this.state.memory.writeU32(0x004b3d08+0x14,0);
    await this.renderer.showNativeCameraStep(0,0);
    this.finishNativeBattleTerminalBoundary();
    return true;
  }

  private async applyNativeTurnWeather():Promise<void>{
    // 0x44EEC5 calls 0x449F91 after incrementing state +0x02 and before
    // entering the next 0x44ED93 side controller. 0xFF selects the native
    // bounded weather branch and consumes exactly one RNG draw. Display-group
    // changes play the centred MEFF clip; timer delivery stays in the host.
    const record={bytes:this.state.memory.bytes.subarray(
      NATIVE_WEATHER_CONFIG_BASE-this.state.memory.base,
      NATIVE_WEATHER_CONFIG_BASE-this.state.memory.base+0x20
    )};
    let transition:Promise<boolean>|undefined;
    let loadWeather=false;
    let timerMilliseconds:number|undefined;
    nativeApplyWeatherSelection(record,0xff,this.rng,{
      call:()=>0,
      stopTimer:()=>this.stopNativeWeatherTimer(),
      presentTransition:(entry)=>{
        transition=this.renderer.playMeffClipAtViewportCenter(entry);
      },
      loadWeather:()=>{loadWeather=true;},
      startTimer:(milliseconds)=>{timerMilliseconds=milliseconds;}
    });
    if(transition)await transition;
    if(loadWeather)this.renderer.refresh();
    if(timerMilliseconds!==undefined){
      this.restartNativeWeatherTimer(timerMilliseconds);
    }
    this.renderer.refresh();
  }

  stopNativeWeatherTimer():void{
    this.state.memory.writeU32(0x004b3d08+0x14,0);
    if(this.nativeWeatherTimer!==undefined){
      window.clearInterval(this.nativeWeatherTimer);
      this.nativeWeatherTimer=undefined;
    }
  }

  restartNativeWeatherTimer(milliseconds=500):void{
    this.stopNativeWeatherTimer();
    this.nativeWeatherBaseIntervalMs=milliseconds;
    this.state.memory.writeU32(0x004b3d08+0x14,1);
    this.nativeWeatherTimer=window.setInterval(
      ()=>this.tickNativeWeatherFrame(),playbackIntervalMs(milliseconds)
    );
  }

  private tickNativeWeatherFrame():void{
    const memory=this.state.memory;
    const frame={active:memory.readU32(0x004b3d08+0x14),
      frame:memory.readU8(0x004b3d08+0x18)};
    nativeDrawWeatherFrame44a2fc(frame,{
      frameWidth:()=>216,frameHeight:()=>50,call:()=>0
    });
    memory.writeU8(0x004b3d08+0x18,frame.frame&3);
    this.renderer.refresh();
  }

  /** WM_EXITMENULOOP -> 0x449C9F -> 0x44A2FC advances one weather frame. */
  stepNativeWeatherFromMenuExit():void{
    this.tickNativeWeatherFrame();
  }

  private traceEexCommand(command:{
    offset:number;opcode:number;
    parameters:Array<{value:number|Uint8Array}>;
  }):void{
    this.lastEexCommand={offset:command.offset,opcode:command.opcode};
    if(this.eexCommandTrace.length>=8192)return;
    this.eexCommandTrace.push({
      offset:command.offset,opcode:command.opcode,
      runtimeMode:this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE),
      parameters:[39,50,51].includes(command.opcode)
        ?command.parameters.map(parameter=>
          typeof parameter.value==='number'
            ?parameter.value>>>0:Array.from(parameter.value))
        :undefined
    });
  }

  private eexEventHost():EexEventHost{
    return {
      evaluate:(condition)=>{
        if(condition.opcode===7){
          const flag=this.state.memory.readU8(0x004ae4c0);
          const result=nativeEexConsumeEventFlagHandler(flag);
          if(result.consumed)this.state.memory.writeU8(0x004ae4c0,0);
          return result.consumed;
        }
        if(condition.opcode===2)return true;
        if(condition.opcode===3)return nativeEexCondition3()===6;
        const number=(index:number)=>{
          const value=condition.parameters[index]?.value;
          if(typeof value!=='number')throw new Error(
            `EEX opcode ${condition.opcode} parameter ${index} is not numeric`
          );
          return value;
        };
        if(condition.opcode===63){
          return nativeEexTurnPredicate(
            this.state.memory.readU8(0x004b3d0a),number(0),number(1)
          )===1;
        }
        if(condition.opcode===45){
          const commonFlags=this.state.memory.readU16(
            NATIVE_COMMON_RECORD_BASE
          );
          return nativeEexConfigModePredicateHandler(
            number(0),
            (commonFlags&0x20)!==0,
            this.pendingCampaignRow1Value
          )===1;
        }
        if(condition.opcode===64){
          const config={bytes:this.state.memory.bytes.subarray(
            0x004b3d08-this.state.memory.base,
            0x004b3d08-this.state.memory.base+0x20
          )};
          return nativeEexConfigByteEqualsHandler(
            number(0),this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
            nativeConfigByte10(config)
          )===1;
        }
        if(condition.opcode===54){
          const unitId=number(0)&0xffff;
          const unit=this.state.units.find(row=>
            this.state.memory.readU16(
              S00_ACTOR_BASE+row.slot*NATIVE_ACTOR_SIZE
            )===unitId
          );
          if(!unit)return false;
          const channel=number(1)&0xffff;
          if(channel!==7)throw new Error(
            `Unsupported native EEX unit attribute channel ${channel}`
          );
          return nativeEexUnitValuePredicate(
            this.nativeActorHpForSlot(unit.slot),number(2),number(3)
          )===1;
        }
        if(condition.opcode===65){
          const actors=this.state.units.map(unit=>{
            const address=0x004b2c50+unit.slot*0x24;
            const rawFaction=this.state.memory.readU8(address+5);
            return {
              slot:unit.slot,
              unitId:this.state.memory.readU16(address),
              faction:rawFaction<4?rawFaction:0,
              statusClass:this.state.memory.readU8(address+0x0c),
              x:this.state.memory.readU8(address+6),
              y:this.state.memory.readU8(address+7)
            };
          });
          return nativeEexUnitCountPredicate({
            group:number(0),threshold:number(1),operator:number(2),
            region:number(3)!==0,left:number(4)&255,top:number(5)&255,
            right:number(6)&255,bottom:number(7)&255,actors
          })===1;
        }
        if(condition.opcode===38){
          const left=number(1)&255,top=number(2)&255;
          const right=number(3)&255,bottom=number(4)&255;
          const actors=[];
          for(let y=top;y<=bottom&&y<this.state.height;y++){
            for(let x=left;x<=right&&x<this.state.width;x++){
              const slot=nativeMapOccupancyAt(
                x,y,this.state.width,this.state.height,this.state.occupancy
              );
              if(slot===0xff)continue;
              const unit=this.state.units.find(row=>row.slot===slot);
              if(!unit)continue;
              const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
              actors.push({
                ...unit,
                unitId:this.state.memory.readU32(address)&0xffff,
                statusClass:this.state.memory.readU8(address+0x0c),
                faction:this.state.memory.readU8(address+5),
                x:this.state.memory.readU8(address+6),
                y:this.state.memory.readU8(address+7),
                hp:this.state.memory.readU32(address+0x10),
                friendly:this.state.memory.readU8(address+4)<0x23
              });
            }
          }
          return nativeUnitInRectangle(
            number(0),left,top,right,bottom,actors,
            this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3
          );
        }
        if(condition.opcode===37){
          const memory=this.state.memory;
          const result=nativeEexActorCoordinateHandler(
            number(0),number(1),number(2),
            memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,{
              runtimeModeThree:()=>
                memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
              battlefieldWidth:()=>this.state.width,
              battlefieldHeight:()=>this.state.height,
              nativeActorAt435884:(x,y)=>{
                const slot=nativeMapOccupancyAt(
                  x,y,this.state.width,this.state.height,this.state.occupancy
                );
                if(slot===0xff)return undefined;
                const unit=this.state.units.find(candidate=>candidate.slot===slot);
                return unit?this.actorRecord(unit):undefined;
              }
            }
          );
          return result.status===1;
        }
        if(condition.opcode===46){
          const memory=this.state.memory;
          const characterRecords:NativeRecord[]=Array.from(
            {length:0x200},(_,index)=>{
              const offset=NATIVE_CHARACTER_BASE
                +index*NATIVE_CHARACTER_SIZE-memory.base;
              return{bytes:memory.bytes.subarray(
                offset,offset+NATIVE_CHARACTER_SIZE
              )};
            }
          );
          const battleRecords=Array.from({length:0x73},(_,slot)=>{
            const offset=S00_ACTOR_BASE
              +slot*NATIVE_ACTOR_SIZE-memory.base;
            return{bytes:memory.bytes.subarray(
              offset,offset+NATIVE_ACTOR_SIZE
            )};
          });
          const actionTable=Array.from({length:0x80},(_,index)=>
            memory.readU8(0x004ac748+index)
          );
          return nativeEexUnitRelation(
            number(0),number(1),number(2),{
              runtimeModeIsThree:
                memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
              width:this.state.width,height:this.state.height,
              characterRecords,battleRecords,
              occupancy:this.state.occupancy,
              items:itemCategories,classes:classRanges,actionTable,
              applyRangeCells:(actorSlot,_origin,_shape,cells)=>{
                const base=0x004aab68-memory.base;
                for(const cell of cells){
                  memory.bytes[base+cell]=actorSlot&0xff;
                }
              }
            }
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
      actorIdAtSlot:(slot:number)=>this.state.memory.readU16(
        S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE
      ),
      actorStatusClassAtSlot:(slot:number)=>{
        if(slot<0||slot>=15)return undefined;
        return this.state.memory.readU8(0x004b2c50+slot*0x24+0x0c);
      },
      actorSetupRecords:()=>this.nativeScenarioSetupRecords(),
      preapply69State:()=>this.preapply69State(),
      preapply70State:()=>this.preapply70State(),
      actorIdentities:():NativeBattleActorIdentity[]=>this.state.units.map(unit=>({
        slot:unit.slot,
        unitId:this.state.memory.readU16(0x004b2c50+unit.slot*0x24),
        statusClass:this.state.memory.readU8(
          0x004b2c50+unit.slot*0x24+0x0c
        ),
        affiliation:(()=>{
          const value=this.state.memory.readU8(0x004b2c50+unit.slot*0x24+5);
          return value<4?value:0;
        })()
      })),
      actorsForEex:()=>this.state.units.filter(unit=>{
        const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
        return this.state.memory.readU8(address+0x0c)===2
          &&this.state.memory.readU32(address+0x10)>0;
      }).map(unit=>this.eexActor(unit)),
      occupancyAt:(x,y)=>this.state.occupancy[
        y*this.state.width+x
      ],
      currentActorSlot:()=>this.selected?.slot??0,
      mapSize:()=>({width:this.state.width,height:this.state.height}),
      showActor:async(unitId:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        const trace:typeof this.actorCommandTrace[number]={kind:'show',unitId,beforeStatus:this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
        )};
        if(this.actorCommandTrace.length<8192)this.actorCommandTrace.push(trace);
        await this.presentNativeScriptedActorMove(unit);
        trace.afterStatus=this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
        );
        this.renderer.refresh();
      },
      showActorByIndex:async(
        actorIndex:number,modeOne?:NativeEexAppearanceModeOnePlacement
      )=>{
        if(!modeOne)return;
        const actorAddress=S00_ACTOR_BASE+actorIndex*NATIVE_ACTOR_SIZE;
        const trace:typeof this.actorCommandTrace[number]={kind:'show-index',unitId:this.state.memory.readU32(actorAddress),beforeStatus:this.state.memory.readU8(
          actorAddress+0x0c
        )};
        if(this.actorCommandTrace.length<8192)this.actorCommandTrace.push(trace);
        await this.presentNativeEexAppearanceModeOne(actorIndex,modeOne);
        trace.afterStatus=this.state.memory.readU8(actorAddress+0x0c);
      },
      applyScenarioPresentation:(action)=>{
        const memory=this.state.memory;
        const traceRow={
          cells:[] as Array<{x:number;y:number;slot:number}>,
          actorPositions:[] as Array<{slot:number;x:number;y:number}>,
          action:JSON.stringify(action),
          results:[] as Array<{
            unitId:number;status:number;result:number;before:number;after:number;
          }>
        };
        if(this.nativeScenarioPresentationTrace.length<64){
          this.nativeScenarioPresentationTrace.push(traceRow);
        }
        const battleRecords=Array.from({length:0x73},(_,slot)=>{
          const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
          return {bytes:memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
        });
        const characterRecord=(unitId:number):NativeRecord=>{
          const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
            -memory.base;
          return {bytes:memory.bytes.subarray(
            offset,offset+NATIVE_CHARACTER_SIZE
          )};
        };
        if(action.kind==='area'){
          if(action.mode===1&&!this.flushingDeferredModeOneAreas){
            const serialized=JSON.stringify(action);
            if(!this.deferredModeOneAreas.some(existing=>
              JSON.stringify(existing)===serialized
            )){
              this.deferredModeOneAreas.push({...action});
            }
            // 0x4146D4 re-enters this same mode-1 region on each story-loop
            // pass. A later story advance must start a new poll generation even
            // when the rectangle parameters are identical to an earlier pass.
            this.scheduleDeferredModeOneAreaPolling();
          }
          traceRow.actorPositions=Array.from({length:0x73},(_,slot)=>{
            const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
            return {
              slot,x:memory.readU8(offset+6),y:memory.readU8(offset+7)
            };
          }).filter(row=>row.x!==0xff&&row.y!==0xff);
          for(let y=action.top;y<=action.bottom;y++){
            for(let x=action.left;x<=action.right;x++){
              traceRow.cells.push({
                x,y,slot:nativeMapOccupancyAt(
                  x,y,this.state.width,this.state.height,this.state.occupancy
                )&0xff
              });
            }
          }
          nativeApplyMapActorRectangle459e79(
            {
              mapWidth:this.state.width,mapHeight:this.state.height,
              occupancy:this.state.occupancy
            },action.left,action.top,action.right,action.bottom,
            action.relation,action.mode,action.parameter7,
            action.parameter8,action.parameter9,{
              call:(address,...args):number=>{
                if(address==='418c90'){
                  return memory.readU8(Number(args[0])+0x0c);
                }
                if(address==='43fc1a'){
                  const category=memory.readU8(Number(args[0])+5);
                  return category<4?category:0;
                }
                if(address==='45f670')return memory.readU16(Number(args[0]));
                if(address==='459d8b'){
                  const unitId=Number(args[0]);
                  const unit=this.unitByUnitId(unitId);
                  const actorAddress=unit
                    ?S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE:-1;
                  const before=actorAddress<0
                    ?0xff:memory.readU8(actorAddress+0x0e);
                  const status=actorAddress<0
                    ?0xff:memory.readU8(actorAddress+0x0c);
                  const result=nativeLinkScenarioUnitPresentation(
                    unitId,Number(args[1]),Number(args[2]),
                    Number(args[3]),Number(args[4]),battleRecords,{
                      characterRecord,validateMove:()=>true,
                      battlefieldWidth:()=>this.state.width,
                      battlefieldHeight:()=>this.state.height
                    }
                  );
                  traceRow.results.push({
                    unitId,status,result,before,
                    after:actorAddress<0
                      ?0xff:memory.readU8(actorAddress+0x0e)
                  });
                  return result;
                }
                return 0;
              }
            }
          );
          return true;
        }
        const unitBefore=action.unitId<0x200
          ?memory.readU8(S00_ACTOR_BASE+action.unitId*NATIVE_ACTOR_SIZE+0x0e)
          :0xff;
        const statusBefore=action.unitId<0x200
          ?memory.readU8(S00_ACTOR_BASE+action.unitId*NATIVE_ACTOR_SIZE+0x0c)
          :0xff;
        const result=nativeLinkScenarioUnitPresentation(
          action.unitId,action.mode,action.parameter3,
          action.parameter4,action.parameter5,battleRecords,{
            characterRecord,validateMove:()=>true,
            battlefieldWidth:()=>this.state.width,
            battlefieldHeight:()=>this.state.height
          }
        );
        traceRow.results.push({
          unitId:action.unitId,status:statusBefore,result,before:unitBefore,
          after:action.unitId<0x200
            ?memory.readU8(S00_ACTOR_BASE+action.unitId*NATIVE_ACTOR_SIZE+0x0e)
            :0xff
        });
        return true;
      },
      showBattleText:async(anchorId:number,speakerId:number,text:string)=>{
        this.nativeTextRendererCallTrace.push({
          unitId:speakerId,text,source:'battle-text'
        });
        this.ensureNativeCharacterNameCache(speakerId);
        this.ensureNativeCharacterNameCache(anchorId);
        if(this.dialogue.skipsPresentation())return;
        const unit=this.unitByUnitId(speakerId)??this.unitByUnitId(anchorId);
        if(unit)await this.renderer.showBattleText(unit,text);
      },
      applyEffect:(actorId:number,effectKind:number,value:number)=>{
        const unit=this.unitByUnitId(actorId);
        if(!unit||!this.isNativeActorPresent(unit))return;
        const write=nativeActorEffectWrite(this.eexActor(unit),effectKind,value);
        if(write.hp!==undefined){
          unit.hp=this.nativeClampHpForSlot(unit.slot,write.hp);
        }
        if(write.mp!==undefined){
          unit.mp=this.nativeClampMpForSlot(unit.slot,write.mp);
        }
        unit.statusFlags=write.statusFlags;
        unit.nativeModifiers=write.nativeModifiers;
        const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
        for(let index=0;index<6;index++){
          this.state.memory.writeU8(
            address+0x18+index,write.nativeModifiers[index]??0
          );
        }
        this.state.memory.writeU8(address+0x1e,write.statusFlags&255);
        this.renderer.refresh();
      },
      actorEffect:async(_actorId:number,_operation:number,_value:number)=>{
        this.sound.playWrapper(16);
        await this.storyWait(12);
      },
      retireUnit:async(unitId:number,param1:number,param2:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        // The S00 checkpoint replays setup commands over an already captured
        // state page, but opcode 83 is still a presentation instruction.
        // Collapsing it to the status write cuts out 0x4419B6 entirely and
        // makes the two scripted opening withdrawals disappear.
        await this.presentNativeUnitRetirement(unit,param1,param2);
      },
      retireArea:async(command:NativeUnitRetirementCommand)=>{
        if(command.kind!=='area')return;
        const candidates=this.state.units.filter(unit=>{
          const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
          const x=this.state.memory.readU8(address+6);
          const y=this.state.memory.readU8(address+7);
          const rawClass=this.state.memory.readU8(address+5);
          const selectionClass=rawClass<4?rawClass:0;
          return this.state.memory.readU8(address+0x0c)===2
            &&x>=command.left&&x<=command.right
            &&y>=command.top&&y<=command.bottom
            &&nativeEffectDirectionMatches(
              command.directionFilter,selectionClass
            );
        });
        for(const unit of candidates){
          await this.presentNativeUnitRetirement(
            unit,command.param1,command.param2
          );
        }
      },
      resetBattlefield:async()=>{
        this.clearNativeSelection();
        await this.renderer.resetBattlefield();
      },
      prepareMcall:async(index:number)=>{
        await this.renderer.prepareMcall(index);
      },
      playPreparedMcall:async(x:number,y:number,focus:boolean)=>{
        await this.renderer.playPreparedMcall(
          x,y,focus,soundIndex=>{void this.audio.playMcallSound(soundIndex);}
        );
      },
      setMusic:async(track:number)=>{
        if(track===0){
          this.state.memory.writeU8(NATIVE_COMMON_RECORD_BASE+4,0xff);
          nativeStopMusic(this.music);
        }else{
          nativeSelectMusicTrack(this.music,track);
        }
      },
      healAllNativeHost:()=>this.nativeEexHealAllHost(),
      healAll:()=>{nativeEexHealAllHandler(this.nativeEexHealAllHost());},
      applyVictoryReward:(reward)=>{
        this.money+=reward.amount;
      },
      leaderLevel:()=>this.state.memory.readU8(
        NATIVE_CHARACTER_BASE+0x2c
      ),
      presentVictoryReward:()=>{
        this.renderer.refresh();
        this.onChange();
      },
      finishBattle:async()=>{
        if(this.battleStarted)this.battleEnded=true;
        this.clearNativeSelection();
        this.renderer.refresh();
        this.onChange();
      },
      terminateScript:()=>nativeEexTerminateScriptHandler(
        this.nativeCommonRecord??{
          bytes:this.state.memory.bytes.subarray(
            NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
            NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
          )
        },
        {bytes:this.state.memory.bytes.subarray(
          NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
          NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+2
        )},
        ()=>this.renderer.refresh()
      ),
      setBattleState:(state:number)=>{
        const value=state&0xff;
        this.battleState=value;
        // 0x415890/0x415795 call 0x455FFD, whose successful path writes
        // 0x40BE20(&0x004B3D08, value): byte +0x01 of the live battle-state
        // page. Keep the port-level mirror, but do not omit this native write.
        nativeConfigSetByte01({bytes:this.state.memory.bytes.subarray(
          0x004b3d08-this.state.memory.base,
          0x004b3d08-this.state.memory.base+0x20
        )},value);
      },
      characterDefinition:(index:number)=>{
        const offset=NATIVE_CHARACTER_BASE
          +index*NATIVE_CHARACTER_SIZE-this.state.memory.base;
        return{bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      },
      itemDefinition:(index:number)=>{
        const offset=NATIVE_ITEM_TABLE_BASE
          +index*NATIVE_ITEM_RECORD_SIZE-this.state.memory.base;
        return{bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_ITEM_RECORD_SIZE
        )};
      },
      grantItem:(itemId:number,quantity:number)=>{
        this.inventory.set(itemId,(this.inventory.get(itemId)??0)+quantity);
      },
      runtimeModeIsThree:()=>
        this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
      traceMoveTarget:(
        offset,values,runtimeModeThree,followingOpcode,result
      )=>{
        if(this.eexMoveTargetTrace.length<8192){
          this.eexMoveTargetTrace.push({
            offset,values:[...values],runtimeModeThree,followingOpcode,
            status:result.status,action:result.action
          });
        }
      },
      resetSceneConfiguration:()=>{
        nativeSetRuntimeWord02(
          this.nativeCommonRecord??{
            bytes:this.state.memory.bytes.subarray(
              NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
              NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
            )
          },
          0,
          {bytes:this.state.memory.bytes.subarray(
            NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
            NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+2
          )},
          ()=>this.renderer.refresh()
        );
      },
      useItem:(
        itemId:number,quantity:number,parameter:number,targetSelector:number
      )=>this.useScriptItemController(
        itemId,quantity,parameter,targetSelector
      ),
      markItemDiscovered:(index:number)=>{
        this.nativeItemDiscovery[index&0xff]=1;
      },
      dialogue:async(line:NativeDialogueSegment)=>{
        this.dialogueTrace.push({...line});
        this.ensureNativeCharacterNameCache(line.speakerId);
        if(line.speakerId!==undefined&&line.speakerId<0x200){
          this.nativeStorySpeakerNameCache.set(
            line.speakerId,
            this.state.memory.readBytes(
              NATIVE_CHARACTER_BASE+line.speakerId*NATIVE_CHARACTER_SIZE+0x37,
              0x11
            )
          );
        }
        const tokenUnitId=this.ensureNativeCharacterNameCacheForSpeaker(
          line.speakerToken
        );
        this.nativeTextRendererCallTrace.push({
          unitId:line.speakerId??tokenUnitId??null,
          text:line.text,source:'dialogue'
        });
        return this.dialogue.show({
          ...line,
          speakerId:line.speakerId??tokenUnitId
        });
      },
      choose:async(text,defaultChoice)=>{
        const selected=await this.dialogue.choose(text,defaultChoice);
        this.lastEexChoice=selected;
        this.choiceTrace.push({
          options:text.split(/\r?\n/).filter(Boolean),
          defaultChoice,selected
        });
        return this.lastEexChoice;
      },
      orient:async(
        actorId:number,targetId:number,direction:number,
        refreshTransition:boolean,showSetup:boolean,showCompletion:boolean
      )=>{
        await nativeUpdateBattleActorPresentation(
          actorId,targetId,direction,
          Number(refreshTransition),Number(showSetup),Number(showCompletion),
          {
            ...this.nativeBattleActorPlacementHost(),
            waitTicks:(ticks:number)=>this.waitTicks(ticks)
          }
        );
        const actor=this.unitByUnitId(actorId);
        if(actor){
          actor.direction=this.state.memory.readU8(
            S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0f
          )&3;
        }
        this.renderer.refresh();
      },
      moveActor:async(unitId:number,x:number,y:number,direction:number)=>{
        const unit=this.unitByUnitId(unitId);
        const livePosition=unit
          ?this.nativeActorPositionForSlot(unit.slot):undefined;
        const trace:typeof this.actorCommandTrace[number]={kind:'move',unitId,
          actorFound:Boolean(unit),requested:[x,y,direction],
          ...(unit?{
            beforeStatus:this.state.memory.readU8(
              S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
            ),
            position:[livePosition!.x,livePosition!.y] as [number,number],
            occupancy:unit.slot
          }:{}),
        };
        if(this.actorCommandTrace.length<8192)this.actorCommandTrace.push(trace);
        const placementHost=this.nativeBattleActorPlacementHost();
        if(!unit){
          // 0x459487 is still entered for a stale unit id. Its 0x456079
          // lookup returns 0xFFFFFFFF; persist that call boundary instead of
          // dropping the script command at the host lookup.
          trace.nativeResult=nativePlaceLivingActor(
            unitId,x,y,direction,placementHost
          );
          return;
        }
        // 0x459487 removes the deferred type-1 state before beginning the
        // native coordinate transition, so a scripted mover becomes visible.
        this.activateActor(unit);
        this.selected=unit;
        const usesDeploymentStart=livePosition!.x===0xff
          &&livePosition!.y===0xff;
        // 0x459487 resolves occupancy and commits the action/mode flags before
        // presentation. Its target pair at +9/+10 is authoritative even when
        // the requested destination must be displaced to a nearby free cell.
        trace.nativeResult=nativePlaceLivingActor(
          this.nativeActorUnitIdForSlot(unit.slot),x,y,direction,placementHost
        );
        // 0x459487 saves actor +9/+10 before rewriting the move target and
        // restores that pair through 0x45B6D0. For a still-hidden deployment
        // record +6/+7 is 0xFF/0xFF while +9/+10 already holds the entrance
        // coordinate; 0x43AD1C searches from that restored pair.
        const restoredX=this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+9
        );
        const restoredY=this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+10
        );
        if(usesDeploymentStart&&restoredX!==0xff&&restoredY!==0xff){
          this.writeActorPosition(
            unit,restoredX,restoredY,
            this.nativeActorFacingForSlot(unit.slot).direction
          );
        }
        const target=placementHost.scriptedTarget??{x,y};
        const targetX=target.x;
        const targetY=target.y;
        const costs=this.scriptedMovementCosts(unit,targetX,targetY);
        const directions=nativeMovementPath(
          this.state.width,this.state.height,costs,s00CostActors(this.state),
          this.costActor(unit),targetX,targetY,itemCategories,{
            occupancyAt:(cellX,cellY)=>
              this.state.occupancy[cellY*this.state.width+cellX]
          }
        );
        if(!directions.length)return;
        // 0x459487 and 0x45B6D0 have already committed the native movement
        // origin. Presentation and writeback must start from those actor bytes;
        // a stale view mirror would otherwise animate a second origin.
        const movementOrigin=this.nativeActorPositionForSlot(unit.slot);
        unit.x=movementOrigin.x;
        unit.y=movementOrigin.y;
        unit.direction=this.nativeActorFacingForSlot(unit.slot).direction;
        this.beginNativeMovement(unit);
        if(this.dialogue.skipsPresentation()){
          try{
            for(const stepDirection of directions){
              const [dx,dy]=NATIVE_DIRECTIONS[stepDirection];
              this.writeActorPosition(
                unit,unit.x+dx,unit.y+dy,stepDirection
              );
              this.flushDeferredModeOneAreas(false);
            }
          }finally{
            this.writeNativeActorOccupancy(unit,unit.slot);
            this.flushDeferredModeOneAreas(false);
          }
          if(direction!==0xffff)this.writeActorPosition(unit,unit.x,unit.y,direction);
          unit.actorFlags=this.state.memory.readU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
          );
          trace.afterStatus=this.state.memory.readU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
          );
          trace.position=[unit.x,unit.y];
          this.renderer.refresh();
          return;
        }
        try{
          await this.renderer.animatePath(unit,directions,(nextX,nextY,nextDirection)=>{
            this.writeActorPosition(unit,nextX,nextY,nextDirection);
            this.flushDeferredModeOneAreas(false);
            const terrain=this.state.terrain[nextY*this.state.width+nextX];
            const soundId=nativeMovementSound(
              nativeClassMovementType(
                this.nativeCharacterClassForSlot(unit.slot)??0xff
              ),terrain
            );
            if(soundId!==undefined)this.sound.playWrapper(soundId);
          });
        }finally{
          this.writeNativeActorOccupancy(unit,unit.slot);
          this.flushDeferredModeOneAreas(false);
        }
        if(direction!==0xffff){
          unit.direction=direction&3;
          this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+15,unit.direction);
        }
        unit.actorFlags=this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
        );
        trace.afterStatus=this.state.memory.readU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0c
        );
        trace.position=[unit.x,unit.y];
        this.renderer.refresh();
      },
      placeActor:async(
        unitId:number,x:number,y:number,direction:number
      )=>this.placeNativeActor(unitId,x,y,direction),
      setTerrain:async(x:number,y:number,variant:number,modeA:number,_modeB:number)=>{
        const index=y*this.state.width+x;
        const before=this.state.terrain[index];
        if(variant===0){
          if(!this.state.terrainOverlay.has(index))this.state.terrainOverlay.set(index,{original:this.state.terrain[index],replacement:26});
          this.state.terrain[index]=this.state.terrainOverlay.get(index)!.replacement;
        }else if(variant===1){
          // 0x413EFB always calls 0x4567C1 for action 1. Its fourth argument
          // is the camera-center flag, not a condition for restoring terrain.
          const overlay=this.state.terrainOverlay.get(index);
          if(overlay){
            this.state.terrain[index]=overlay.original;
            this.state.terrainOverlay.delete(index);
          }
        }
        if(this.terrainCommandTrace.length<8192){
          this.terrainCommandTrace.push({
            path:'opcode33',kind:variant===0?'set':'restore',x,y,before,
            after:this.state.terrain[index]??0xff,
            token:0,replacement:variant===0?26:undefined
          });
        }
        this.renderer.refresh();
      },
      applyTerrainCommand:(command:NativeTerrainCommand)=>{
        const memory=this.state.memory;
        const index=command.y*this.state.width+command.x;
        const before=this.state.terrain[index];
        const recordsOffset=0x004b3d21-memory.base;
        const recordsLength=0xfa*5;
        const record=(entry:number)=>recordsOffset+entry*5;
        const findRecord=(token:number|undefined)=>{
          for(let entry=0;entry<0xfa;entry++){
            const offset=record(entry);
            if(
              memory.bytes[offset]===command.x
              &&memory.bytes[offset+1]===command.y
              &&(token===undefined||memory.bytes[offset+4]===token)
            )return entry;
            if(memory.bytes[offset+4]===0xff&&token===undefined)return entry;
          }
          return 0xff;
        };
        if(command.kind==='set'){
          const entry=findRecord(undefined);
          if(entry===0xff||entry*5>=recordsLength)return;
          const offset=record(entry);
          memory.bytes[offset]=command.x;
          memory.bytes[offset+1]=command.y;
          memory.bytes[offset+2]=command.replacement;
          memory.bytes[offset+3]=before??0xff;
          memory.bytes[offset+4]=command.token;
          const current=this.state.terrainOverlay.get(index);
          this.state.terrainOverlay.set(index,{
            original:current?.original??this.state.terrain[index],
            replacement:command.replacement,token:command.token
          });
          this.state.terrain[index]=command.replacement;
          this.state.markers=this.state.markers.filter(marker=>
            marker.x!==command.x||marker.y!==command.y
          );
          if(command.token<4){
            this.state.markers.push({
              x:command.x,y:command.y,kind:command.token
            });
          }
        }else{
          const entry=findRecord(command.token);
          if(entry===0xff||entry*5>=recordsLength)return;
          const offset=record(entry);
          const current=this.state.terrainOverlay.get(index);
          if(!current||current.token!==command.token)return;
          this.state.terrain[index]=memory.bytes[offset+3]??current.original;
          this.state.terrainOverlay.delete(index);
          memory.bytes.fill(0xff,offset,offset+5);
          this.state.markers=this.state.markers.filter(marker=>
            marker.x!==command.x||marker.y!==command.y
          );
        }
        if(this.terrainCommandTrace.length<8192){
          this.terrainCommandTrace.push({
            path:'opcode88',kind:command.kind,x:command.x,y:command.y,
            before,after:this.state.terrain[index]??0xff,token:command.token,
            replacement:command.kind==='set'?command.replacement:undefined
          });
        }
        this.renderer.refresh();
      },
      applyCameraCommand:async(command:NativeCameraRectangleCommand)=>{
        await this.renderer.focusCell(command.centerX,command.centerY);
        await this.storyWait(60);
      },
      applyTurnLimit:(mode,value)=>{
        const result=nativeEexTurnLimitCommand(mode,value,this.currentTurn,this.turnLimit);
        if(result.supported){
          this.turnLimit=result.limit;
          this.state.memory.writeU8(0x004b3d08+3,result.limit&0xff);
        }
        return result.supported;
      },
      playScriptSound:(id,mode)=>nativeScriptSoundCommand(this.sound,id,mode),
      actorAction:async(unitId:number,action:number,waitBefore:boolean,waitAfter:boolean)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        const memory=this.state.memory;
        const actorTable=Array.from({length:0x73},(_,slot)=>({
          bytes:memory.bytes.subarray(
            S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base,
            S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-memory.base
          )
        }));
        const actionActor=actorTable[unit.slot];
        if(!actionActor)throw new RangeError(
          `Native action actor slot ${unit.slot} is missing`
        );
        unit.art=this.nativeUnitArtForActor(actionActor);
        const initialMetrics=this.renderer.nativeViewMetrics();
        let cameraX=initialMetrics.cameraX;
        let cameraY=initialMetrics.cameraY;
        const operations:Array<{address:string;args:unknown[]}>=[] ;
        const presentationSurfaces=new Map<number,ImageData|undefined>();
        const host={
          actorTable,
          scratchRecord:()=>({bytes:new Uint8Array(0x20)}),
          call:(address:string,...args:unknown[])=>{
            if(address==='451a93')return cameraX;
            if(address==='451aa4')return cameraY;
            if(address==='45503f'){
              const cellX=Number(args[1]??0)&0xff;
              const cellY=Number(args[2]??0)&0xff;
              this.renderer.centerCameraOnCell(cellX,cellY);
              const current=this.renderer.nativeViewMetrics();
              cameraX=current.cameraX;
              cameraY=current.cameraY;
              operations.push({address,args});
              return 1;
            }
            if(address==='43fc48'){
              const source=args[0] as NativeRecord|undefined;
              return this.nativeUnitArtForActor(
                source??this.actorRecord(unit)
              );
            }
            if(address==='47fa9e'){
              return Math.max(0,
                Math.trunc(Number(args[0]??0))-Math.trunc(Number(args[1]??0))
              );
            }
            if(address==='47fa40')return Number(args[1]??0)>>>0;
            if([
              '403340','4036f9','42c4e0','4519e6','451913',
              '45137c','45218f',
              '43eb1f','43fcc9','47467a'
            ].includes(address)){
              operations.push({address,args});
            }
            return 0;
          }
        };
        await this.renderer.prepareNativeUnitActionArt(unit,action);
        this.renderer.setNativePresentationDrawSuspended(true);
        this.renderer.beginNativeActionPresentationClock();
        let finalRegion:number[]|undefined;
        let finalActorDraw:number[]|undefined;
        try{
          nativePresentUnitActionAnimation(
            unitId,action,waitBefore?1:0,waitAfter?1:0,host
          );
          let deadline=nativePlaybackNowMs();
          let actionFrameCallIndex=0;
          const pump=()=>this.automationMode
            ?Promise.resolve()
            :new Promise<void>(resolve=>{
              requestAnimationFrame(()=>resolve());
            });
          for(const operation of operations){
            if(operation.address==='403340'){
              deadline=nativeDeadline(deadline,Number(operation.args[1]??0));
            }else if(operation.address==='42c4e0'){
              while(nativePlaybackNowMs()<deadline)await pump();
            }else if(operation.address==='45503f'){
              this.renderer.centerCameraOnCell(
                Number(operation.args[1]??0)&0xff,
                Number(operation.args[2]??0)&0xff
              );
            }else if(operation.address==='4519e6'){
              presentationSurfaces.set(
                Number(operation.args[4]??0)>>>0,
                this.renderer.captureNativePresentationSurface(
                  Number(operation.args[0]??0),
                  Number(operation.args[1]??0),
                  Number(operation.args[2]??0)&0xffff,
                  Number(operation.args[3]??0)&0xffff
                )
              );
            }else if(operation.address==='451913'){
              this.renderer.restoreNativePresentationSurface(
                presentationSurfaces.get(Number(operation.args[4]??0)>>>0),
                Number(operation.args[0]??0),
                Number(operation.args[1]??0)
              );
            }else if(operation.address==='45137c'){
              this.renderer.drawNativeUnitActionFrame(
                unit,action,Number(operation.args[5]??0)>>>0,
                Number(operation.args[0]??0),
                Number(operation.args[1]??0),
                Number(operation.args[2]??0)&0xff,
                Number(operation.args[3]??0)&0xff,
                actionFrameCallIndex++
              );
            }else if(operation.address==='4036f9'){
              this.renderer.refreshNativeBattlefieldCells(
                Number(operation.args[0]??0)&0xff,
                Number(operation.args[1]??0)&0xff,1,1
              );
            }else if(operation.address==='45218f'){
              finalRegion=[
                Number(operation.args[1]??0)&0xff,
                Number(operation.args[2]??0)&0xff,
                Number(operation.args[3]??0)&0xff,
                Number(operation.args[4]??0)&0xff
              ];
              this.renderer.refreshNativeBattlefieldCells(
                finalRegion[0]!,finalRegion[1]!,
                finalRegion[2]!,finalRegion[3]!
              );
            }else if(
              operation.address==='43eb1f'
            ){
              finalActorDraw=[
                Number(operation.args[0]??0),
                Number(operation.args[1]??0)
              ];
              this.renderer.drawNativeUnitCell(
                unit,finalActorDraw[0]!,finalActorDraw[1]!
              );
            }else if(operation.address==='43fcc9'){
              this.renderer.drawNativeUnitCell(unit);
            }else if(operation.address==='47467a'){
              this.sound.playWrapper(Number(operation.args[1]??0)&0xff);
            }
          }
          if(finalRegion){
            await pump();
            this.renderer.refreshNativeBattlefieldCells(
              finalRegion[0]!,finalRegion[1]!,
              finalRegion[2]!,finalRegion[3]!
            );
            if(finalActorDraw){
              this.renderer.drawNativeUnitCell(
                unit,finalActorDraw[0]!,finalActorDraw[1]!
              );
            }else{
              this.renderer.drawNativeUnitCell(unit);
            }
          }
        }finally{
          this.renderer.endNativeActionPresentationClock();
          this.renderer.setNativePresentationDrawSuspended(false);
        }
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
      setStoryHeaderText:(surface,text)=>{
        // 0x47650F owns surface 0x12 (DAT_004A1128) and 0x476612 owns
        // surface 0x13 (DAT_004B0758).
        if(surface==='map')this.nativeStoryHeaderTitle=text;
        else this.nativeStoryHeaderLocation=text;
        this.renderer.refresh();
        this.onChange();
      },
      beginBattleTransition:async()=>{
        await this.resetNativeBattleSession44d427();
        this.nativeBattleSessionTransitioned=true;
      },
      acceptPreappliedScenarioSetup:(opcode)=>{
        if(this.replayingS00Checkpoint
          &&[68,69,70,71,72,75].includes(opcode)){
          this.preexecutedSetupCommands.push(opcode);
          return true;
        }
        if(opcode===68&&this.pendingCampaignScript
          &&!this.resetNativeScenarioActorTable())return false;
        if(this.nativeBattleScenarioId===0&&!this.storyMode&&!this.newGameStoryPhase
          &&!this.pendingCampaignScript){
          return false;
        }
        // 0x412230 is already part of the captured pre-map prefix. The input
        // state is post-reset, so replaying 68 would clear post-prefix setup
        // flags (S_38 slot 0 +8) before later opcode-76 consumers read them.
        this.preexecutedSetupCommands.push(opcode);
        return true;
      },
      applyScenarioCommand:async (command:NativeSceneSwitchCommand)=>{
        if(this.replayingS00Checkpoint&&this.scenarioId===0
          &&command.mode===3&&command.value===0){
          // The imported S00 state is already the battlefield reached by this
          // branch-0/0 scene switch. Consume the native command without
          // replacing the checkpoint, as 0x413D13 does in the original flow.
          // The checkpoint restores actor/map state, not the renderer's
          // transient story surface. Run the mode-3 renderer half so an R_00
          // background cannot remain visible over the S00 battlefield.
          // 0x40BBD0 commits mode 3 at the S_00 battlefield boundary. The
          // campaign command host (resource 297) belongs to mode 2 and must
          // not remain visible over the battle surface.
          this.renderer.hideNativeFloatingCommands();
          await this.presentNativeBattleEntryTransition();
          await this.renderer.reloadNativeMap();
          // 0x413D13 case 3 has now committed mode 3/map 0. This is the
          // S_00 @ 0x1800 battlefield-entry boundary, before actor appearances
          // and the initial side passes return player command.
          this.nativeBattleSceneEntered=true;
          this.renderer.refresh();
          return true;
        }
        if(this.nativeBattleScenarioId===0&&!this.storyMode&&!this.newGameStoryPhase
          &&!this.pendingCampaignScript)return false;
        if(command.value===undefined)return false;
        const memory=this.state.memory;
        if(command.mode===3){
          // 0x413D13 -> 0x40BBD0(3, map) replaces the campaign surface with
          // the battle window. Resource-297 commands are owned by mode 2.
          this.renderer.hideNativeFloatingCommands();
          this.renderer.setNativeWindowMaximizedState(true,false);
        }
        memory.writeU8(NATIVE_RUNTIME_MODE_BASE,command.mode&0xff);
        memory.writeU8(
          NATIVE_RUNTIME_MODE_BASE+1,
          memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3
            ?0xff:command.value&0xff
        );
        this.nativeBattleSceneEntered=command.mode===3;
        const storyScene=this.storyMode||this.newGameStoryPhase;
        if(command.mode===2||command.mode===3){
          const mapId=command.value&0xff;
          if(this.pendingCampaignScript){
            const map=(nativeTerrainIndex as Record<string,{
              width:number;height:number;terrain:{value:number[]};
            }>)[String(mapId)];
            if(map){
              this.state.mapId=mapId;
              this.state.width=map.width;
              this.state.height=map.height;
              this.state.terrain=map.terrain.value.slice();
              this.state.occupancy=Array.from(
                {length:map.width*map.height},()=>0xff
              );
            }
            if(command.mode===2){
              await this.renderer.loadNativeSceneBackground(
                command.mode,mapId
              );
              await this.renderer.loadNativeCampaignObjects(
                this.nativeEffectTable,mapId,
                NATIVE_EFFECT_MAP_ORIGIN_X,NATIVE_EFFECT_MAP_ORIGIN_Y
              );
              this.renderer.refresh();
              this.onChange();
            }else{
              await this.renderer.reloadNativeMap();
              await this.expandCampaignBattleUnits();
            }
          }else if(storyScene){
            if(command.mode===2){
              await this.renderer.loadNativeSceneBackground(2,mapId);
              await this.renderer.loadNativeCampaignObjects(
                this.nativeEffectTable,mapId,
                NATIVE_EFFECT_MAP_ORIGIN_X,NATIVE_EFFECT_MAP_ORIGIN_Y
              );
              this.renderer.refresh();
              this.onChange();
            }else{
              this.state.mapId=mapId;
            }
          }
          if(command.mode===3)memory.writeU8(0x004b3d08,mapId);
        }else if(this.pendingCampaignScript||storyScene){
          await this.renderer.loadNativeSceneBackground(
            command.mode,command.value&0xff
          );
          this.renderer.refresh();
          this.onChange();
        }
        memory.writeU8(
          0x004abf9c,memory.readU8(0x004abf9c)|2
        );
        return true;
      },
      clearInterpreterTable:()=>this.interpreterTable,
      applyMapSceneCommand:(command)=>{
        this.mapSceneCommands.push(command);
        return true;
      },
      applyMapObjectCommand:(command)=>{
        if(this.replayingS00Checkpoint||this.scenarioId!==0)return true;
        const records=this.nativeScenarioSetupRecords();
        const record=records?.[command.index];
        if(!record||record.bytes.length<0x10)return false;
        const view=new DataView(
          record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
        );
        if(
          view.getUint32(0,true)===0xffff
          ||(view.getUint32(8,true)&3)!==0
        )return true;
        record.bytes[4]=command.x&255;
        record.bytes[5]=command.y&255;
        view.setUint32(
          8,
          (command.flag!==0?4:0)|nativeDirectionBit(command.mode),
          true
        );
        return true;
      },
      applySceneOptionCommand:(value)=>this.applyNativeSceneOption(value),
      spawnMapEffect:async(identity,x,y,fourth,facing,subtype)=>{
        await this.renderer.spawnNativeEffectObject(
          identity,x,y,fourth,facing,subtype,true
        );
        this.renderer.refresh();
        this.onChange();
      },
      clearMapEffect:async(identity)=>{
        const cleared=await this.renderer.clearNativeMapEffect(identity);
        this.renderer.refresh();
        this.onChange();
        return cleared;
      },
      applyNativeEffectTarget:async(identity,x,y,trailing)=>{
        await this.renderer.executeNativeEffectObjectTarget(
          identity,x,y,trailing
        );
        this.renderer.refresh();
        this.onChange();
      },
      waitMapEffectTarget:(identity)=>this.renderer.waitNativeEffectTarget(
        identity
      ),
      dismissStoryActor:async(unitId)=>{
        return this.renderer.dismissStoryActor(unitId);
      },
      createStoryActor:async(unitId,x,y)=>{
        this.ensureNativeCharacterNameCache(unitId);
        const records=nativeStoryActorRecords(this.state.memory);
        const characterAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
        const character={bytes:this.state.memory.bytes.subarray(
          characterAddress-this.state.memory.base,
          characterAddress-this.state.memory.base+NATIVE_CHARACTER_SIZE
        )};
        const common=this.nativeCommonRecord;
        if(!common)return false;
        const portraitIndex=nativePortraitIndex(character,common);
        let presented=false;
        const slot=await nativeCreateStoryActor(
          records,unitId,x,y,
          this.dialogue.skipsPresentation()?undefined:{
            palette:this.renderer.storyActorPalette(),
            presentStoryPortrait:async(
              slot,_readBack,animate
            )=>{
              presented=await this.renderer.setStoryActor(
                slot,unitId,portraitIndex,x,y+0x28,animate!==0
              );
            }
          }
        );
        return slot===0xff
          ?true
          :this.dialogue.skipsPresentation()||presented;
      },
      moveStoryActor:async(unitId,x,y)=>{
        let presented=true;
        const steps=await nativeMoveStoryActor(
          nativeStoryActorRecords(this.state.memory),unitId,x,y,
          this.dialogue.skipsPresentation()?undefined:{
            presentStep:async step=>{
              presented=await this.renderer.animateStoryActor([step]);
            }
          }
        );
        if(!steps.length)return true;
        return presented;
      },
      drawStoryActorText:async(text,first,second,third)=>{
        // 0x413661 parses the leading `&speaker\n` marker and resolves it to
        // a character id before 0x42D5F1 reaches 0x407757. Opcode 44 feeds
        // this renderer directly, so the generic dialogue path never sees the
        // speaker token and would otherwise leave the native +0x37 cache empty.
        const storyText=decodeEexText(text);
        const speaker=/^&([^\r\n]+)/.exec(storyText)?.[1];
        const unitId=this.ensureNativeCharacterNameCacheForSpeaker(speaker);
        if(unitId!==undefined){
          const renderedText=speaker
            ?storyText.replace(/^&[^\r\n]*(?:\r?\n)?/,'')
            :storyText;
          this.nativeTextRendererCallTrace.push({
            unitId,text:renderedText,source:'story-text'
          });
        }
        if(this.dialogue.skipsPresentation())return true;
        await this.renderer.showStoryText(storyText,first,second);
        if(third!==0){
          if((this.state.memory.readU16(NATIVE_COMMON_RECORD_BASE)&0x800)!==0){
            await this.renderer.paceLowPixelStoryText();
          }else{
            const speed=this.nativeSettings().messageSpeed;
            await this.renderer.paceStoryText(
              speed===0?5:speed===1?10:20
            );
          }
        }
        return true;
      },
      effectDispatchTable:()=>({
        table:this.renderer.nativeRuntimeEffectTable()??this.nativeEffectTable,
        resourceDefinitions:NATIVE_EFFECT_RESOURCE_DEFINITIONS,
        commit:()=>{
          // 0x428B05 -> 0x4281B3 rebuilds the scene surface from the live
          // 0x49CF68 records. It does not reinitialize or re-spawn them.
          void this.renderer.refreshNativeCampaignObjects().then(()=>{
            this.renderer.refresh();
            this.onChange();
          }).catch(error=>{
            this.nativeCampaignContinuationError=String(error);
            this.onChange();
          });
        }
      }),
      applyItemSlotCommand:(command)=>this.applyNativeItemSlotCommand(command),
      applyCharacterFlagCommand:(command)=>{
        nativeEexCharacterStateCommand(command.unitId,command.field,command.value,{
          characterRecord:(unitId)=>{
            const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
            return {bytes:this.state.memory.bytes.subarray(
              address-this.state.memory.base,
              address-this.state.memory.base+NATIVE_CHARACTER_SIZE
            )};
          },
          call:(address,...args)=>{
            const id=args[0]??command.unitId;
            const characterAddress=NATIVE_CHARACTER_BASE+id*NATIVE_CHARACTER_SIZE;
            if(address==='41a190'){
              return this.state.memory.readU8(characterAddress+0x2a)===0?1:0;
            }
            if(address==='41b606'){
              loadNativeCharacterRecordSource(
                Number(args[1]??0)&0x1ff,this.state.memory
              );
              return 0;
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
            if(address==='407fe7'){
              nativeAutoEquipCharacterSlot(
                {bytes:this.state.memory.bytes.subarray(
                  characterAddress-this.state.memory.base,
                  characterAddress-this.state.memory.base
                    +NATIVE_CHARACTER_SIZE
                )},
                Number(args[1]??0)&0xff,
                Number(args[2]??0)|0,
                this.equipmentTables()
              );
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
      applyScenarioConfigCommand:async(mode,operation,value)=>{
        const common=this.nativeCommonRecord??{
          bytes:this.state.memory.bytes.subarray(
            NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
            NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
          )
        };
        this.nativeCommonRecord=common;
        const initial:NativeConfigState={
          money:this.state.memory.readU32(NATIVE_COMMON_RECORD_BASE+0x0c),
          byte6:this.state.memory.readU8(NATIVE_COMMON_RECORD_BASE+6),
          byte12:this.state.memory.readU8(NATIVE_COMMON_RECORD_BASE+0x12)
        };
        const result=nativeEexScenarioConfigCommand(mode,operation,value,initial);
        this.state.memory.writeU32(
          NATIVE_COMMON_RECORD_BASE+0x0c,result.state.money
        );
        this.state.memory.writeU8(
          NATIVE_COMMON_RECORD_BASE+6,result.state.byte6
        );
        if(result.gauge){
          await this.renderer.presentNativeProgressGauge(
            result.gauge.steps,result.gauge.final
          );
          this.state.memory.writeU8(
            NATIVE_COMMON_RECORD_BASE+0x12,result.state.byte12
          );
        }else{
          this.state.memory.writeU8(
            NATIVE_COMMON_RECORD_BASE+0x12,result.state.byte12
          );
        }
        this.money=result.state.money;
        this.nativeConfigByte6=result.state.byte6;
        this.nativeConfigByte12=result.state.byte12;
        this.onChange();
        return true;
      },
      applyPartySelectionCommand:(values)=>{
        if(this.replayingS00Checkpoint
          &&this.preexecutedSetupCommands.includes(74))return true;
        // Status 5 means the native parameter read failed. The caller marks
        // that as unsupported rather than reporting a consumed command.
        return this.applyPartySelectionValues(values);
      },
      applyPartySetupCommand:(command)=>{
        this.partySetup={...command,forced:[...command.forced],excluded:[...command.excluded]};
        this.nativePartyLimit=command.limit;
        for(let index=0;index<5;index++){
          this.state.memory.writeU32(
            0x004b09f0+index*4,command.forced[index]??0xffff
          );
          this.state.memory.writeU32(
            0x004b0a04+index*4,command.excluded[index]??0xffff
          );
        }
        this.state.memory.writeU8(
          0x004b09ec,command.limit&0xff
        );
        // 0x415B45 closes the four resource-297 dialogs through 0x419FE2 in
        // mode zero, or creates/shows them through 0x419D22 otherwise.
        if(command.mode===0)this.renderer.hideNativeFloatingCommands();
        else this.renderer.showNativeFloatingCommands();
        // 0x415B45 only stores the forced/excluded lists, normalizes the
        // limit and toggles the four floating command windows. The blocking
        // 0x41856A party chooser belongs to the later resource-297 index-3
        // sortie callback (0x41973C case 3), not to EEX opcode 6.
        this.nativePartySetupVisible=false;
        this.onChange();
        return true;
      },
      applyLevelGrowthCommand:(unitId,levels,runtimeModeThree)=>{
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
        const slots=unit?this.nativeEquipmentSlotsForSlot(unit.slot):[];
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
        if(runtimeModeThree&&unit){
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
          const liveState=this.nativeEffectStatusBytesForSlot(unit.slot);
          const attributes=nativeBattleAttributes(
            record.stats.slice(0,5),
            [
              liveState.byte18,liveState.byte19,liveState.byte1a,
              liveState.byte1b,liveState.byte1c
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
      applyUiParameter:(value)=>this.applyNativeUiParameter(value),
      setActorClassByUnitId:(unitId,classId)=>{
        const mode={bytes:this.state.memory.bytes.subarray(
          NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
          NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+1
        )};
        const runtimeModeThree=nativeRuntimeModeIsThree(mode);
        const resolvedId=runtimeModeThree&&unitId>=0x400&&unitId<=0x402
          ?this.selected
            ?this.nativeActorUnitId(this.actorRecord(this.selected)):0xffff
          :unitId;
        const unit=this.unitByUnitId(resolvedId);
        if(!unit)return;
        const characterAddress=this.nativeCharacterAddressForUnit(unit);
        const character={bytes:this.state.memory.bytes.subarray(
          characterAddress-this.state.memory.base,
          characterAddress-this.state.memory.base+NATIVE_CHARACTER_SIZE
        )};
        character.bytes[0x2b]=classId&0xff;
        unit.classId=classId&0xff;
        const tables=this.equipmentTables();
        for(let slot=0;slot<3;slot++){
          const itemId=character.bytes[0x2e+slot*3]??0xff;
          if(
            nativeEquipmentSlotEligibility(
              character,itemId,tables.itemRecord(itemId),tables
            )===0
          )nativeClearEquipmentSlot(character,slot);
        }
        this.syncEquippedSlots(unit);
        unit.nativeLevel=this.state.memory.readU8(characterAddress+0x2c);
        this.renderer.refresh();
        this.onChange();
      },
      setConfigByte:(index,value)=>{this.configBytes.set(index,value);this.onChange();},
      setConfigText:(index,text)=>{this.configTexts.set(index,text);this.onChange();},
      flushPresentation:()=>this.renderer.refresh(),
      clearPresentation:()=>this.renderer.clearNativeEffectObjects(),
      traceCommand:(command)=>this.traceEexCommand(command),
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
          // 0x44CC03 does not write status directly. Each selected dead actor
          // enters 0x441744(actor,0,0), whose persistent-state tail includes
          // 0x443120(actor,3), the character counter and 0x43FD34(actor,0).
          this.applyNativeUnitRetirementState(unit,0,0);
        }
        this.renderer.refresh();
        this.onChange();
      },
      clearBattleFlag10:()=>{this.nativeBattleFlag10=false;},
      setScriptMode:(value)=>{this.scriptMode=value;},
      applyScriptModeCommand:(value)=>nativeEexScriptModeHandler(
        value,
        this.nativeCommonRecord??{
          bytes:this.state.memory.bytes.subarray(
            NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
            NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
          )
        },
        {bytes:this.state.memory.bytes.subarray(
          NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
          NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+2
        )},
        ()=>this.renderer.refresh()
      ),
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
      setRuntimeOption:(value:number)=>{this.scenarioRuntimeOption203c=value&0xffff;},
      wait:async(ticks:number)=>this.waitTicks(ticks)
    };
  }

  private nativeTurnActors():NativeTurnActor[]{
    const unitsBySlot=new Map(this.state.units.map(unit=>[unit.slot,unit]));
    return Array.from({length:0x73},(_,slot)=>{
      const unit=unitsBySlot.get(slot);
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      const unitId=this.state.memory.readU16(address);
      const classId=unitId<0x200
        ?this.state.memory.readU8(
          NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+0x2b
        )
        :unit?.classId??0;
      const characterOffset=NATIVE_CHARACTER_BASE
        +unitId*NATIVE_CHARACTER_SIZE-this.state.memory.base;
      const character=unitId<0x200&&characterOffset>=0
        &&characterOffset+NATIVE_CHARACTER_SIZE
          <=this.state.memory.bytes.length
        ?{bytes:this.state.memory.bytes.subarray(
          characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
        )}
        :undefined;
      const equipmentSlots=character
        ?Array.from({length:3},(_,equipmentSlot)=>({
          slot:equipmentSlot,
          itemId:character.bytes[0x2e+equipmentSlot*3]??0xff,
          byte1:character.bytes[0x2f+equipmentSlot*3]??0xff,
          byte2:character.bytes[0x30+equipmentSlot*3]??0xff
        }))
        :[];
      const statusClass=this.state.memory.readU8(address+0x0c);
      const actorFlags=this.state.memory.readU8(address+0x0d);
      const x=this.state.memory.readU8(address+6);
      const y=this.state.memory.readU8(address+7);
      return {
        slot,unitId,x,y,
        hp:this.state.memory.readU32(address+0x10),
        mp:this.state.memory.readU32(address+0x14),
        maxHp:character?nativeCharacterMaxHp(
          this.state.memory.readU32(
            NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+0x1c
          ),
          nativeEquipmentAttributeTotal(
            equipmentSlots,equipmentAttributes,5
          )
        ):unit?.maxHp??0,
        maxMp:character?nativeCharacterMaxMp(
          character.bytes[0x20]??0,
          nativeEquipmentAttributeTotal(
            equipmentSlots,equipmentAttributes,6
          )
        ):unit?.maxMp??0,
        direction:this.state.memory.readU8(address+0x0f)&3,
        classId,
        attackMode:this.state.memory.readU8(address+0x0e),
        actorFlags,nativeHidden:(actorFlags&0x80)!==0,
        nativeUnitByte2b:classId,
        statusClass,
        occupancyMarker:nativeMapOccupancyAt(
          x,y,
          this.state.width,this.state.height,this.state.occupancy
        ),
        terrainRelationClass:x<this.state.width&&y<this.state.height
          &&nativeTerrainRelationClass({
            x,y,width:this.state.width,height:this.state.height,
            terrain:this.state.terrain
          })!==0,
        aiOrderByte:this.state.memory.readU8(address+0x0b)
      };
    });
  }

  private nativeAiCandidateInputs(slot:number):{
    actor:{id:string;side:string;hp:number;x:number;y:number;nativeHidden:boolean};
    candidates:Array<{
      id:string;side:string;hp:number;x:number;y:number;nativeHidden:boolean;
    }>;
  }|undefined{
    const actors=this.nativeTurnActors();
    const actor=actors[slot&0xff];
    if(!actor)return undefined;
    const toCandidate=(row:NativeTurnActor)=>({
      id:`slot-${row.slot}`,
      side:this.state.memory.readU8(
        S00_ACTOR_BASE+row.slot*NATIVE_ACTOR_SIZE+4
      )<0x23?'ally':'enemy',
      hp:row.hp,x:row.x??0,y:row.y??0,nativeHidden:row.nativeHidden
    });
    return{
      actor:toCandidate(actor),
      candidates:actors.filter(row=>
        row.unitId!==0xffff&&row.statusClass===2&&row.hp>0
      ).map(toCandidate)
    };
  }

  private syncNativeUnitViewFromLiveActor(
    unit:S00UnitView,actor:NativeTurnActor
  ):void{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const character=this.nativeCharacterForActor(this.actorRecord(unit));
    unit.unitId=actor.unitId;
    unit.hp=actor.hp;unit.mp=actor.mp??this.nativeActorMpForSlot(unit.slot);
    unit.x=actor.x??unit.x;unit.y=actor.y??unit.y;
    unit.direction=actor.direction??(this.state.memory.readU8(address+0x0f)&3);
    unit.maxHp=actor.maxHp;
    unit.maxMp=actor.maxMp??this.nativeMaximumMpForUnit(unit);
    unit.classId=actor.classId;
    unit.nativeUnitByte2b=actor.classId;
    unit.attackMode=actor.attackMode;unit.actorFlags=actor.actorFlags;
    unit.statusFlags=this.state.memory.readU8(address+0x1e);
    unit.nativeStateByte1e=unit.statusFlags;
    unit.movementTier=this.state.memory.readU8(address+0x1d);
    unit.classByte5=this.state.memory.readU8(address+5);
    unit.nativeLevel=character.bytes[0x2c]??unit.nativeLevel;
    unit.equipmentSlots=this.nativeEquipmentSlotsForSlot(unit.slot);
    unit.art=this.nativeUnitArtForActor(this.actorRecord(unit));
    unit.acted=(actor.actorFlags&2)!==0;
    unit.hidden=actor.statusClass!==2||actor.nativeHidden;
    this.refreshNativeUnitAttributes(unit);
  }

  private writeNativeAiActionOrder(side:'ally'|'enemy'):void{
    // 0x44DA7A receives a side selector and scans only slots 0..0x22 or
    // 0x23..0x72. Its +0x0B writes are persistent actor-table state.
    const initialTurnActors=this.nativeTurnActors();
    const order=nativeAiActionOrder(initialTurnActors,side==='enemy');
    const bySlot=new Map(initialTurnActors.map(actor=>[actor.slot,actor]));
    const firstSlot=side==='enemy'?0x23:0;
    const slotLimit=side==='enemy'?0x73:0x23;
    for(let slot=firstSlot;slot<slotLimit;slot++){
      this.state.memory.writeU8(
        0x004b2c50+slot*0x24+0x0b,
        bySlot.get(slot)?.aiOrderByte??0xff
      );
    }
  }

  /**
   * Materialize the renderer's native 0x453E32 view record back into the live
   * 0x4B4250 dwords. The renderer owns viewport sizing; callers that need the
   * native camera/record contract must consume this same buffer rather than
   * substituting map dimensions or per-call placeholder objects.
   */
  private nativeBattleViewBytes():Uint8Array{
    const memory=this.state.memory;
    memory.writeU8(0x004b422c,this.state.width&0xff);
    memory.writeU8(0x004b422d,this.state.height&0xff);
    const source=this.renderer.nativeBattlefieldRangeViewBytes();
    const offset=0x004b4250-memory.base;
    // The first 0x70 bytes are the live 0x451AB5 control record, not only
    // the 0x54-byte viewport header. The tail retains the target-slot
    // sentinels, cursor mode and current hatch-palette byte maintained by
    // 0x4544D3/0x451DBD.
    memory.bytes.set(source.subarray(0,0x70),offset);
    return memory.bytes.subarray(offset,offset+0x70);
  }

  private clearNativeStrategyCursor():void{
    const record=this.renderer.nativeBattlefieldRangeViewBytes();
    nativeClearStrategyCursor({
      record,
      applyMove:()=>this.renderer.refresh(),
      flushCursor:()=>this.renderer.refresh()
    });
    const memory=this.state.memory;
    const offset=0x004b4250-memory.base;
    memory.bytes.set(record.subarray(0,0x70),offset);
  }

  private async applyNativeSideTurnDamage(side:0|1):Promise<void>{
    const memory=this.state.memory;
    const battleRecords=Array.from({length:0x73},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const viewBytes=this.nativeBattleViewBytes();
    const view={
      bytes:viewBytes,
      x:0,y:0,width:this.state.width,height:this.state.height,
      cellWidth:memory.readU32(0x004b4250+0x14),
      cellHeight:memory.readU32(0x004b4250+0x18)
    };
    await nativeApplyTurnDamage44df61(side,{
      battleRecords,
      characterRecord:unitId=>{
        const offset=NATIVE_CHARACTER_BASE
          +unitId*NATIVE_CHARACTER_SIZE-memory.base;
        return {bytes:memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      },
      characterMaxHp:character=>nativeCharacterMaxHp(
        character,{items:equipmentAttributes as NativeItemAttribute[]}
      ),
      view,mapWidth:this.state.width,mapHeight:this.state.height,
      showCameraStep:async step=>this.renderer.showNativeCameraStep(
        step.x,step.y
      ),
      showDamage:async(slot,hpDamage,remainingHp)=>{
        const unit=this.state.units.find(candidate=>candidate.slot===slot);
        if(
          unit&&!this.automationMode
          &&!this.dialogue.skipsPresentation()
        ){
          this.renderer.syncNativeViewCamera();
          await this.presentNativeDamageResource(
            unit,hpDamage,0,8,0,0xff
          );
        }
      },
      // The native roster window is hidden during the battle AI pass, so
      // 0x479A01 exits without a visible-list mutation.
      removeFromRoster:()=>{}
    });
    for(const unit of this.state.units){
      unit.hp=memory.readU32(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x10
      )>>>0;
    }
    this.nativeBattleViewBytes();
    this.renderer.refresh();
    this.onChange();
  }

  private async applyNativeBattleSettlement(
    firstSlot:number,slotLimit:number
  ):Promise<void>{
    const memory=this.state.memory;
    const battleRecords=Array.from({length:0x73},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const viewBytes=this.nativeBattleViewBytes();
    const view={
      bytes:viewBytes,
      x:0,y:0,width:this.state.width,height:this.state.height,
      cellWidth:memory.readU32(0x004b4250+0x14),
      cellHeight:memory.readU32(0x004b4250+0x18)
    };
    const equipmentTables=this.equipmentTables();
    for(let slot=firstSlot;slot<slotLimit;slot++){
      const actor=battleRecords[slot]!;
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      const characterAddress=NATIVE_CHARACTER_BASE+memory.readU32(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE
      )*NATIVE_CHARACTER_SIZE;
      const character={bytes:memory.bytes.subarray(
        characterAddress-memory.base,
        characterAddress-memory.base+NATIVE_CHARACTER_SIZE
      )};
      await nativeSettleBattleStats43cddd(actor,{
        characterRecord:()=>character,
        characterMaxHp:record=>nativeCharacterMaxHp(
          record,{items:equipmentAttributes as NativeItemAttribute[]}
        ),
        characterMaxMp:record=>nativeCharacterMaxMp(
          record,{items:equipmentAttributes as NativeItemAttribute[]}
        ),
        hasEquipmentCategory:(_record,category)=>Boolean(unit
          &&nativeHasEquipmentCategory(
            this.nativeEquipmentSlotsForSlot(unit.slot),
            itemCategories,category
          )),
        equipmentEffectValue:(record,category)=>
          nativeEquipmentEffectValue(record,category,equipmentTables),
        equipmentAttribute8:()=>unit
          ?nativeEquipmentAttributeSlotScore(
            this.nativeEquipmentSlotsForSlot(unit.slot),
            equipmentAttributes as NativeItemAttribute[]
          )
          :10,
        view,mapWidth:this.state.width,mapHeight:this.state.height,
        terrain:this.state.terrain,
        showCameraStep:async step=>this.renderer.showNativeCameraStep(
          step.x,step.y
        ),
        showSettlement:async(
          actorRecord,hpDelta,mpDelta,unitExperience,
          equipment0Experience,equipment1Experience
        )=>{
          if(
            !unit||this.automationMode
            ||this.dialogue.skipsPresentation()
          )return;
          this.renderer.syncNativeViewCamera();
          const actorOffset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
          const currentHp=memory.readU32(actorOffset+0x10);
          const currentMp=memory.readU32(actorOffset+0x14);
          const currentStatus=memory.readU8(characterAddress+0x2d);
          const metrics=this.renderer.nativeViewMetrics();
          const projectionView=new Uint8Array(0x20);
          const projectionData=new DataView(projectionView.buffer);
          projectionData.setUint32(4,metrics.cameraX,true);
          projectionData.setUint32(8,metrics.cameraY,true);
          projectionData.setUint32(14,metrics.battlefieldWidth,true);
          projectionData.setUint32(18,metrics.battlefieldHeight,true);
          const frameCoordinate=nativeProjectBattleViewportCoordinate(
            actor.bytes[6]!|(actor.bytes[7]!<<8),4,3,slot,
            {bytes:projectionView},
            {objectRecord:id=>battleRecords[id]}
          );
          await this.renderer.showNativeTargetResource(unit,{
            branch:nativeActorClassByte5Empty(actorRecord)
              ?'detail':'compact',
            hpChange:hpDelta,mpChange:mpDelta,
            statusChange:unitExperience,
            itemGrowth0:equipment0Experience,
            itemGrowth1:equipment1Experience,
            finalFlag:1,zeroMode:0,
            currentHp,currentMp,currentStatus,
            frameCellX:frameCoordinate&0xff,
            frameCellY:(frameCoordinate>>>8)&0xff,
            objectSelector:0xff
          });
          this.renderer.syncNativeViewCamera();
        },
        gainUnitExperience:(_record,total)=>{
          if(unit)this.applyNativeUnitGrowth(unit,total);
        },
        gainEquipmentExperience:(_record,equipmentSlot,gain)=>{
          if(unit)this.applyNativeEquipmentExperience(
            unit,equipmentSlot,gain
          );
        }
      });
      if(unit){
        unit.maxHp=this.nativeMaximumHpForUnit(unit);
        unit.maxMp=this.nativeMaximumMpForUnit(unit);
        unit.nativeLevel=memory.readU8(characterAddress+0x2c);
      }
    }
    for(const unit of this.state.units){
      unit.hp=memory.readU32(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x10
      )>>>0;
      unit.mp=memory.readU32(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x14
      )>>>0;
    }
    this.nativeBattleViewBytes();
    this.renderer.refresh();
    this.onChange();
  }

  private async runAiSide(side:'ally'|'enemy',resetActorsValue=0){
    this.currentSide=side;
    if(!this.testArena)await this.presentNativeBattleSideReset(
      resetActorsValue,0
    );
    // 0x44E851 pass one performs its own 0x44AC28 call after the outer
    // 0x44ED93 mode-zero transition and before the enemy status/damage pass.
    if(!this.testArena&&side==='enemy')await this.presentNativeBattleSideReset(
      0,1
    );
    // 0x44E851 writes the active pass mode before its status/refresh prelude:
    // pass zero uses 1 (ally slots), pass one uses 2 (enemy slots).
    const allyPreludePrimed=side==='ally'&&this.nativeAllyPreludePrimed;
    if(allyPreludePrimed){
      this.nativeAllyPreludePrimed=false;
    }else{
      this.state.memory.writeU8(0x004b3d08+0x10,side==='ally'?1:2);
      this.dispatchNativeAiStatusMessages(
        side==='ally'?0:0x23,side==='ally'?0x23:0x73
      );
    }
    // 0x44ED93's complete friend prelude (0x44DF61(0) followed by 0x43CDDD
    // over slots 0..0x22) is consumed by runNativeAllyStatusPrelude at the
    // preceding player boundary. This ally pass therefore owns no friend
    // settlement. 0x44E851's second pass still performs the corresponding
    // enemy damage and settlement over slots 0x23..0x72.
    if(!allyPreludePrimed){
      await this.applyNativeSideTurnDamage(side==='enemy'?1:0);
    }
    if(side==='enemy'){
      await this.applyNativeBattleSettlement(0x23,0x73);
    }
    this.onChange();
    const turnActors=():NativeTurnActor[]=>this.nativeTurnActors();
    const order=nativeAiActionOrder(turnActors(),side==='enemy');
    this.writeNativeAiActionOrder(side);
    // 0x44E851 rereads actor state for every relation/slot visit. Do not keep
    // a start-of-phase actor snapshot after an earlier action mutates HP,
    // status or action flags.
    const attempted=new Set<number>();
    for(;;){
      const slotOrder=nativeAiPhaseOrder(
        turnActors(),side==='enemy'?1:0,order
      );
      const slot=slotOrder.find(candidate=>!attempted.has(candidate));
      if(slot===undefined)break;
      attempted.add(slot);
      const actor=this.state.units.find(unit=>unit.slot===slot);
      if(!actor)continue;
      // 0x44E851 owns eligibility through the actor table's status, flags and
      // order byte. It does not exclude a low slot or principal unit ID here;
      // the loaded slot-0 native command-109 trace moves slots 15/16/17,
      // 21 and 22 through the same allied scan.
      this.selected=actor;
      this.showUnitSelection(actor,'ai');
      this.onChange();
      // 0x44E851 starts each actor transaction with 0x42B81B(0); it does not
      // wait four native ticks before 0x43AD1C.
      this.renderer.prepareNativeAiCursor();
      const candidateInput=this.nativeAiCandidateInputs(slot);
      if(!candidateInput)continue;
      const liveActors=this.nativeTurnActors();
      const liveActor=liveActors[slot]!;
      this.syncNativeUnitViewFromLiveActor(actor,liveActor);
      const candidates=nativeAiCandidates(
        // 0x437A04 compares both actors through live slots/byte +4, not cached
        // view rows or the battle-table slot range.
        candidateInput.actor,candidateInput.candidates,
        this.state.width,this.state.height
      );
      const views=new Map(candidates.map(candidate=>[candidate.id,this.state.units.find(unit=>this.unitId(unit)===candidate.id)!]));
      for(const candidate of candidates){
        const view=views.get(candidate.id);
        const live=liveActors[Number(candidate.id.slice(5))];
        if(view&&live)this.syncNativeUnitViewFromLiveActor(view,live);
      }
      const plan=await this.chooseAiAction(
        actor,candidates.map(candidate=>views.get(candidate.id)!)
      );
      if(this.nativeAiPlanningTrace.length<2048){
        this.nativeAiPlanningTrace.push({
          actorSlot:slot,
          actor:{...candidateInput.actor},
          candidates:candidateInput.candidates.map(candidate=>({...candidate})),
          movementScores:this.lastAiMovementScores.map(row=>({
            ...row,targetPosition:[...row.targetPosition]
          })),
          plan:plan?{
            kind:plan.kind,targetSlot:plan.target?.slot??0xff,
            effectId:plan.effectId??0xff,x:plan.x,y:plan.y,path:[...plan.path]
          }:undefined
        });
      }
      // 0x44E851 always posts WM_LBUTTONUP after 0x43AD1C, including the
      // no-action branch. The Web action executor consumes the same gate.
      this.renderer.sendNativeAiLeftButtonUp();
      if(!plan){
        this.completeNativeAiActorSequence(actor);
        continue;
      }
      // 0x43AD1C has already selected an active command. The status/detail
      // draw path reached by attack, strategy and movement commands invokes
      // 0x4430E0 -> 0x407757 for the acting record.
      this.ensureNativeCharacterNameCache(
        this.nativeActorUnitIdForSlot(actor.slot)
      );
      if(plan.kind==='attack'&&plan.target){
        const range=nativeAttackRange(
          this.costActor(actor),itemCategories,classRanges
        );
        if(nativeInAttackRange(
          this.costActor(actor),plan.target,range,targetShapes.shapes
        )){
          // 0x43AD1C keeps the current cell when the chosen ordinary target
          // is already reachable. path.length is presentation state, not a
          // reason to reposition an in-range attacker.
          plan.path=[];
          const position=this.nativeActorPositionForSlot(actor.slot);
          plan.x=position.x;plan.y=position.y;
        }
      }
      if(plan.path.length)await this.animateNativeMove(actor,plan.path);
      if(plan.kind==='move'){
        const record=this.actorRecord(actor);
        const direction=this.nativeActorFacingForSlot(actor.slot).direction;
        if(direction===1)nativeSetRecordByte0dBits(record,8);
        else if(direction===3)nativeClearActorFlag0d(record,8);
        // 0x43AAFB commits the selected AI target action after a movement
        // plan as well. In particular, slot 0's native command-109 boundary
        // expects actor +0x0D = 6 for a moving ally (acted + hidden-source
        // bit), not the direction-only value 4.
        this.commitNativeAiTargetAction(actor);
        actor.actorFlags=this.state.memory.readU8(
          S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0d
        );
      }
      this.showUnitSelection(actor,'ai');
      this.lastAiAction={
        actorSlot:actor.slot,kind:plan.kind,targetSlot:plan.target?.slot??0xff,
        effectId:plan.effectId??0xff,x:plan.x,y:plan.y
      };
      if(plan.kind==='effect'){
        if(!plan.effectAlreadyExecuted){
          const result=await this.executeNativeStrategy(
            plan.effectId!,plan.target!.slot
          );
          if(!result.supported)continue;
        }else if(plan.effectExecutionSupported===false){
          continue;
        }
      }else if(plan.kind==='attack'){
        const attackTarget=plan.target!;
        const range=nativeAttackRange(
          this.costActor(actor),itemCategories,classRanges
        );
        const inRange=nativeInAttackRange(
          this.costActor(actor),attackTarget,range,targetShapes.shapes
        );
        this.lastAiActionGate={
          kind:plan.kind,actorSlot:actor.slot,targetSlot:attackTarget.slot,
          range,inRange,
          actorPosition:[actor.x,actor.y],
          targetPosition:[attackTarget.x,attackTarget.y]
        };
        if(!inRange)continue;
        if(!plan.attackAlreadyExecuted){
          await this.runNativeAttackRounds(actor,attackTarget);
        }
        this.commitNativeAiTargetAction(actor);
      }
      actor.actorFlags=this.state.memory.readU8(
        S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0d
      );
      actor.acted=(actor.actorFlags&2)!==0;
      this.completeNativeAiActorSequence(actor);
      this.onChange();
      // 0x441744 pulls the EEX queue after actor retirement. If that queue
      // selects a victory/defeat branch, 0x455FFD writes battle state and the
      // remaining actors in this side pass never execute.
      if(this.nativeBattleScenarioId!==0
        &&await this.runScenarioEndSignals())return;
      if(this.nativeBattleScenarioId===0&&!this.testArena){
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
    this.enforceNativeRetiredActorFlagState();
    this.clearNativeSelection();
    this.onChange();
  }

  /**
   * Tail of the native 0x44E851 actor transaction after the action gate:
   * selected-actor triplet 0x45B5FE, dead-actor sweep 0x44CC03 and the
   * conditional 0x43FCC9 cell refresh. Script-queue pumping remains handled by
   * the action/presentation calls that consumed the click.
   */
  private completeNativeAiActorSequence(actor:S00UnitView):void{
    const memory=this.state.memory;
    const records=Array.from({length:0x73},(_,slot)=>({
      bytes:memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-memory.base
      )
    }));
    const record=records[actor.slot]!;
    const acted=(record.bytes[0x0d]!&2)!==0;
    if(acted){
      nativeShowSelectedActorTriplet(record,{
        runtimePaused:()=>memory.readU8(0x004b3d08+1)!==0,
        selectedActorObject:()=>this.nativeBattleSelectionObject,
        copyObjectSlot:(object,index,bytes)=>{
          (object as Map<number,Uint8Array>).set(index,bytes.slice());
        },
        refreshOverlay:()=>this.renderer.refresh()
      });
    }
    const cleanupSlots=nativeSelectBattleCleanupActors(records.map(
      (row,slot)=>({
        slot,statusClass:row.bytes[0x0c]??0,
        state10:new DataView(
          row.bytes.buffer,row.bytes.byteOffset,row.bytes.byteLength
        ).getUint32(0x10,true)
      })
    ));
    for(const slot of cleanupSlots){
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      if(unit)this.applyNativeUnitRetirementState(unit,0,0);
    }
    this.renderer.refresh();
    if(acted)this.renderer.refreshNativeUnitCell(record);
  }

  /**
   * 0x44ED93 reaches 0x44AC28 before each side scan. The registered phase
   * controller clears actor flag bits 2/4 across the full 0x73-slot table
   * before 0x44E851 re-reads state. Frame sweeps and windows are host sinks;
   * the actor-table side effect remains native.
   */
  private async presentNativeBattleSideReset(
    resetActorsValue=0,enemyPhaseValue=0
  ):Promise<void>{
    const memory=this.state.memory;
    const records=Array.from({length:0x73},(_,slot)=>({
      bytes:memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-memory.base
      )
    }));
    const viewBytes=this.nativeBattleViewBytes();
    const view=new DataView(
      viewBytes.buffer,viewBytes.byteOffset,viewBytes.byteLength
    );
    const columns=Math.trunc(view.getUint32(0x14,true)/0x30)&0xff;
    const rows=Math.trunc(view.getUint32(0x18,true)/0x30)&0xff;
    const metrics=this.renderer.nativeViewMetrics();
    let waitDeadlineMs=0;
    // 0x44AC28/0x45218F call the non-blocking 0x47EAC4 message pump between
    // columns. The capture shows a fast sweep, not a 50ms hold per column;
    // one browser display frame preserves that native visual cadence.
    const pump=()=>new Promise<void>(resolve=>{
      requestAnimationFrame(()=>{
        this.renderer.refresh();
        resolve();
      });
    });
    await nativePresentBattlePhaseTransition44ac28({
      bytes:memory.bytes.subarray(
        0x004b3d08-memory.base,0x004b3d08-memory.base+0x524
      ),
      view:{bytes:viewBytes}
    },(memory.readU8(0x004b3d08+2)+1)&0xff,enemyPhaseValue,resetActorsValue,{
      actorRecord:slot=>records[slot&0xff]??{bytes:new Uint8Array(0x24)},
      clientRect:()=>({
        left:0,top:0,right:metrics.width,bottom:metrics.height
      }),
      pumpOne:pump,
      call:async(address,...args)=>{
        if(address==='406690'){
          const actor=args[0] as NativeRecord;
          nativeClearActorFlag0d(actor,Number(args[1]??0)&0xff);
          return actor.bytes[0x0d]??0;
        }
        if(address==='451cea'){
          this.renderer.beginNativeBattlePhaseTransition(
            Number(args[1]??0)&0xff,columns,rows
          );
        }else if(address==='453b48'){
          this.renderer.setNativeBattlePhaseColumn(Number(args[1]??0));
          this.renderer.refresh();
        }else if(address==='41ecf8'){
          const label=new TextDecoder('gbk').decode(
            args[7] as Uint8Array
          );
          this.renderer.addNativeBattlePhaseText(
            label,{
              left:Number(args[0]??0),top:Number(args[1]??0),
              right:Number(args[2]??0),bottom:Number(args[3]??0)
            },Number(args[4]??0),Number(args[6]??0),Number(args[5]??0)
          );
        }else if(address==='41e9b4'){
          const label=new TextDecoder('gbk').decode(
            args[3] as Uint8Array
          );
          this.renderer.addNativeBattlePhaseText(
            label,args[0] as {
              left:number;top:number;right:number;bottom:number
            },Number(args[2]??0),0x12,0
          );
        }else if(address==='403340'){
          waitDeadlineMs=nativeDeadline(
            nativePlaybackNowMs(),Number(args[1]??0)
          );
        }else if(address==='42c4e0'){
          while(nativePlaybackNowMs()<waitDeadlineMs)await pump();
        }else if(address==='451dab'){
          nativeInitDialogByte6d(
            {bytes:this.renderer.nativeBattlefieldRangeViewBytes()}
          );
          this.renderer.beginNativeBattlePhaseClear();
        }else if(address==='44a88a'){
          this.renderer.refresh();
        }
        return 0;
      }
    });
    this.renderer.endNativeBattlePhaseTransition();
    for(const unit of this.state.units){
      unit.actorFlags=memory.readU8(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
      );
      unit.acted=(unit.actorFlags&2)!==0;
    }
  }

  private dispatchNativeAiStatusMessages(start=0x23,end=0x73):void{
    const memory=this.state.memory;
    const actorTable=Array.from({length:0x73},(_,slot)=>({
      bytes:memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-memory.base
      )
    }));
    const characterRecord=(unitId:number)=>({
      bytes:memory.bytes.subarray(
        NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE-memory.base,
        NATIVE_CHARACTER_BASE+(unitId+1)*NATIVE_CHARACTER_SIZE-memory.base
      )
    });
    const host:NativeAiStatusMessageHost={
      auxiliaryContext:actor=>{
        const offset=actor.bytes.byteOffset
          -(S00_ACTOR_BASE-memory.base);
        const slot=Math.trunc(offset/NATIVE_ACTOR_SIZE);
        const unit=this.state.units.find(row=>row.slot===slot);
        return unit?this.nativeAuxiliaryContext(unit):undefined;
      },
      characterRecord,
      equipmentSlots:(unitId)=>{
        const unit=this.unitByUnitId(unitId);
        return unit?this.nativeEquipmentSlotsForSlot(unit.slot):[];
      },
      items:itemCategories,
      rng:this.rng,
      call:(address,...args)=>{
        if(address!=='45aa5c')return 0;
        const unitId=Number(args[0]??0)&0xffff;
        const effectKind=Number(args[1]??0)&0xff;
        const value=Number(args[2]??0)>>>0;
        const unit=this.unitByUnitId(unitId);
        if(!unit)return 0;
        const write=nativeActorEffectWrite(
          this.eexActor(unit),effectKind,value
        );
        if(write.hp!==undefined){
          unit.hp=this.nativeClampHpForSlot(unit.slot,write.hp);
        }
        if(write.mp!==undefined){
          unit.mp=this.nativeClampMpForSlot(unit.slot,write.mp);
        }
        unit.statusFlags=write.statusFlags;
        memory.writeU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x1e,
          unit.statusFlags
        );
        for(let index=0;index<write.nativeModifiers.length;index++){
          memory.writeU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x18+index,
            write.nativeModifiers[index]??0
          );
        }
        return write.statusFlags;
      }
    };
    const counterHost={
      call:(address:string,...args:unknown[])=>{
        if(address==='418c90'){
          const actor=args[0] as {bytes:Uint8Array};
          return actor.bytes[0x0c]??0;
        }
        if(address==='43c738'){
          return nativeResolveAiBehaviorValue(
            args[0] as {bytes:Uint8Array},Number(args[1])|0,host
          );
        }
        if(address==='47fb32'){
          return this.rng.chance(Number(args[0])&255)?1:0;
        }
        if(address==='45aa5c')return host.call(address,...args);
        return 0;
      }
    };
    for(let slot=start;slot<end;slot++){
      nativeDispatchAiStatusMessage(actorTable[slot]!,host);
      nativeUpdateAiActionCounters43c975(actorTable[slot]!,counterHost);
    }
    this.renderer.refresh();
  }

  private async animateNativeMove(unit:S00UnitView,path:number[]){
    const origin=this.nativeActorPositionForSlot(unit.slot);
    unit.x=origin.x;
    unit.y=origin.y;
    unit.direction=this.nativeActorFacingForSlot(unit.slot).direction;
    // AI/script callers reach here after their own 0x43D538-style selection
    // preview. 0x43A956's path walk owns movement presentation, not the range
    // layer that preceded it. Callers restore the appropriate selection after
    // the walk when native control flow reaches that state.
    this.reach=undefined;
    this.renderer.setSelection(unit);
    this.beginNativeMovement(unit);
    try{
      if(this.automationMode){
        let current=this.nativeActorPositionForSlot(unit.slot);
        for(const direction of path){
          const next=nativeAdvanceMapPosition(
            {initialized:true,x:0,y:0},current,direction,
            this.state.width,this.state.height,{initialize:()=>{}}
          );
          if(next.x===0xff)continue;
          this.writeActorPosition(unit,next.x,next.y,direction);
          current={x:next.x,y:next.y};
        }
        return;
      }
      await this.renderer.animatePath(unit,path,(nextX,nextY,direction)=>{
        this.writeActorPosition(unit,nextX,nextY,direction);
        this.flushDeferredModeOneAreas(false);
        const terrain=this.state.terrain[nextY*this.state.width+nextX];
        const soundId=nativeMovementSound(nativeClassMovementType(
          this.nativeCharacterClassForSlot(unit.slot)??0xff
        ),terrain);
        if(soundId!==undefined)this.sound.playWrapper(soundId);
      });
    }finally{
      this.finishNativeAiMovement(unit);
      this.flushDeferredModeOneAreas(false);
    }
  }

  private async chooseAiAction(
    actor:S00UnitView,candidates:S00UnitView[]
  ):Promise<NativeAiActionPlan|undefined>{
    this.lastAiMovementScores=[];
    const actors=s00CostActors(this.state),baseActor=this.costActor(actor);
    const cellCount=this.state.width*this.state.height;
    const mapCapacity=Math.max(0x640,cellCount);
    const mainMap=new Uint8Array(0x12c0+mapCapacity).fill(0xff);
    mainMap.set(Uint8Array.from(this.state.terrain),0x640);
    for(let index=0;index<cellCount;index++){
      mainMap[0xc80+index]=this.state.occupancy[index]??0xff;
    }
    const scoreMap=new Uint8Array(0x640+mapCapacity);
    const memory=this.state.memory;
    const recordAt=(address:number,size:number)=>({
      bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+size
      )
    });
    const nativeActorTable=Array.from({length:0x73},(_,slot)=>
      recordAt(S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,NATIVE_ACTOR_SIZE)
    );
    const rangeState={
      temporaryFlag:0,
      state4c:0,
      state28:0xff,
      state20:0xff,
      state44:0xff
    };
    let nativeAiLeafCall:
      (address:string,...args:unknown[])=>number=()=>0;
    const scoreHost:NativeAiRangeMapHost&NativeAiTargetActionHost={
      width:this.state.width,height:this.state.height,
      actorTable:nativeActorTable,
      occupancy:this.state.occupancy,
      actorMap:mainMap,
      rangeMap:scoreMap.subarray(0,cellCount),
      candidates:[],
      dangerMap:scoreMap.subarray(0x640),
      get temporaryFlag(){return rangeState.temporaryFlag;},
      setTemporaryFlag:value=>{rangeState.temporaryFlag=value;},
      get state4c(){return rangeState.state4c;},
      set state4c(value){rangeState.state4c=value;},
      get state28(){return rangeState.state28;},
      set state28(value){rangeState.state28=value;},
      get state20(){return rangeState.state20;},
      set state20(value){rangeState.state20=value;},
      get state44(){return rangeState.state44;},
      set state44(value){rangeState.state44=value;},
      characterRecord:unitId=>
        recordAt(NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE,NATIVE_CHARACTER_SIZE),
      items:equipmentAttributes,
      classes:classRanges,
      terrain:Uint8Array.from(this.state.terrain),
      actorTableRecord:movementType=>recordAt(
        0x004AE4E0+movementType*0x3c,0x3c
      ),
      leaderIdentity:memory.readU16(0x00492f90+0x3d06),
      equipmentTables:this.equipmentTables(),
      // 0x43AAFB reaches 0x4064F1 and then commits flags 2/4 in the same
      // native target-action call. Keep that write at the recorded call site;
      // the outer executor repeats it idempotently after plan presentation.
      commitTargetAction:()=>{
        const record=this.actorRecord(actor);
        nativeSetRecordByte0dBits(record,2);
        nativeSetRecordByte0dBits(record,4);
        actor.actorFlags=this.state.memory.readU8(
          S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0d
        );
      },
      traceTargetScores:scores=>{
        const trace={actorSlot:actor.slot,scores:[...scores]};
        this.lastAiTargetScores=trace;
        if(this.nativeAiTargetScoreTrace.length<2048){
          this.nativeAiTargetScoreTrace.push(trace);
        }
      },
      call:(address,...args)=>dispatch(address,...args)
    };
    nativeInitializeAiRangeMaps(
      nativeActorTable[actor.slot]!,0,scoreHost
    );
    const actorCharacter=this.nativeCharacterForActor(this.actorRecord(actor));
    const actorClass=actorCharacter.bytes[0x2b]??0xff;
    const actorLevel=actorCharacter.bytes[0x2c]??0xff;
    const actorMp=this.nativeActorMpForSlot(actor.slot);
    const effectStrategies=nativeLearnedStrategies(
      actorClass,actorLevel
    ).filter(strategy=>
      strategy.effectId<=0x43
      &&strategy.cost<=actorMp
      &&strategy.targetShape!==0xff
      &&this.strategyEffectSupported(strategy.effectId)
    ).sort((first,second)=>first.effectId-second.effectId);
    const strategyByEffect=new Map(
      effectStrategies.map(strategy=>[strategy.effectId,strategy])
    );
    const effectCandidates=effectStrategies.map(strategy=>({
      effectId:strategy.effectId,
      targetShape:strategy.targetShape,
      effectShape:strategy.effectShape
    }));
    const characterRecords=Array.from({length:0x400},(_,unitId)=>
      recordAt(
        NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE,
        NATIVE_CHARACTER_SIZE
      )
    );
    const characterRecord=(unit:S00UnitView)=>
      characterRecords[this.nativeActorUnitIdForSlot(unit.slot)]!;
    const battleBytes=(unit:S00UnitView)=>
      nativeActorTable[unit.slot]!.bytes;
    const effectDefinitions=Array.from({length:73},(_,effectId)=>{
      const definition=nativeEffectDefinition(effectId);
      if(!definition){
        throw new RangeError(`Missing native effect definition ${effectId}`);
      }
      return definition;
    });
    const weatherConfig={
      bytes:memory.bytes.subarray(
        NATIVE_WEATHER_CONFIG_BASE-memory.base,
        NATIVE_WEATHER_CONFIG_BASE-memory.base+0x20
      )
    };
    const battleModeValue=nativeWeatherDisplayIndex(weatherConfig);
    const scoreActor=(
      unit:S00UnitView,x:number,y:number
    ):NativeEffectScoreActor=>{
      const battle=battleBytes(unit);
      const character=characterRecord(unit);
      return {
        slot:unit.slot,unitId:this.nativeActorUnitIdForSlot(unit.slot),
        hp:this.nativeActorHpForSlot(unit.slot),
        maxHp:this.nativeMaximumHpForUnit(unit),
        mp:this.nativeActorMpForSlot(unit.slot),
        maxMp:this.nativeMaximumMpForUnit(unit),
        actionMode:battle[0x0e]??0,
        movementType:nativeClassMovementType(character.bytes[0x2b]??0xff),
        classByte2b:character.bytes[0x2b]??0,
        classByte5:battle[5]??0,
        menuByte1e:battle[0x1e]??0,
        classFiltered:(battle[5]??0)>=0x23,
        nativeState:battle[0x0c]??0,
        stateBytes:{
          byte18:battle[0x18]??0,byte19:battle[0x19]??0,
          byte1a:battle[0x1a]??0,byte1b:battle[0x1b]??0,
          byte1c:battle[0x1c]??0,byte1d:battle[0x1d]??0
        }
      };
    };
    let maximum=0,target=255,kind=255,position:[number,number]=[255,255];
    let choice:NativeAiActionPlan|undefined;
    const actorBattle=battleBytes(actor);
    const actorPosition=this.nativeActorPositionForSlot(actor.slot);
    const actorSpirit=this.nativeSpiritForUnit(actor);
    const scoreMovementCell=(x:number,y:number,cost:number)=>{
      const index=y*this.state.width+x;
      const occupancyMarker=nativeMapOccupancyAt(
        x,y,this.state.width,this.state.height,this.state.occupancy
      );
      const sameCell=actorBattle[6]===x&&actorBattle[7]===y;
      const actionsAllowed=(occupancyMarker===0xff||sameCell)
        &&((actorBattle[0x0d]??0)&0x80)===0
        &&actorBattle[0x0e]!==4;
      const effectsAllowed=actionsAllowed&&((actorBattle[0x1e]??0)&4)===0;
      const candidateActor={...baseActor,x,y};
      const range=nativeAttackRange(candidateActor,itemCategories,classRanges);
      const scoreBySlot=new Map<number,number>();
      const candidateSlots:number[]=[];
      for(const candidate of candidates){
        if(this.nativeActorHpForSlot(candidate.slot)<=0||!nativeInAttackRange(
          candidateActor,{...this.costActor(candidate)},range,targetShapes.shapes
        ))continue;
        candidateSlots.push(candidate.slot);
        const candidateRecord={
          bytes:nativeActorTable[actor.slot]!.bytes.slice()
        };
        candidateRecord.bytes[6]=x;
        candidateRecord.bytes[7]=y;
        scoreBySlot.set(
          candidate.slot,
          nativeAiAttackTargetScore(
            candidateRecord,candidate.slot,scoreHost
          )
        );
      }
      const selected=selectNativeAiCandidate(candidateSlots,slot=>scoreBySlot.get(slot)??0);
      const attackScore=actionsAllowed?selected.score:0;
      const bestTarget=actionsAllowed
        ?candidates.find(candidate=>candidate.slot===selected.target)
        :undefined;
      const movedOccupants=this.nativeTurnActors()
        .filter(unit=>unit.statusClass===2&&unit.hp>0)
        .map(unit=>({
          slot:unit.slot,x:unit.x??0xff,y:unit.y??0xff,
          hp:unit.hp,nativeHidden:unit.nativeHidden,
          affiliationByte04:this.state.memory.readU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+4
          )
        }));
      const effectResult=!effectsAllowed||effectCandidates.length===0
        ?{score:0,target:255,effectKind:255}
        :nativeEvaluateAiEffects({
          actorSlot:actor.slot,
          // 0x4391DC reads this+8, the native pending action target. It is
          // not the winning target from the preceding 0x438965 attack scan.
          actorTargetSlot:nativeActorTable[actor.slot]!.bytes[8]??255,
          origin:{x,y},
          effects:effectCandidates,
          occupants:movedOccupants,
          occupancy:this.state.occupancy,
          width:this.state.width,height:this.state.height,
          scoreTarget:(effect,targetSlot)=>{
            const effectTarget=this.state.units.find(
              unit=>unit.slot===(targetSlot&255)
            );
            const strategy=strategyByEffect.get(effect.effectId);
            if(!effectTarget||!strategy)return 0;
            const targetBattle=battleBytes(effectTarget);
            const targetPosition=this.nativeActorPositionForSlot(effectTarget.slot);
            const targetTerrain=targetPosition.y*this.state.width+targetPosition.x;
            const targetClass=this.nativeCharacterClassForSlot(
              effectTarget.slot
            )??0xff;
            const targetLevel=this.nativeCharacterLevelForSlot(effectTarget.slot);
            const targetHp=this.nativeActorHpForSlot(effectTarget.slot);
            const targetMp=this.nativeActorMpForSlot(effectTarget.slot);
            const random4=effect.effectId===57
              ?()=>this.rng.bounded(4):0;
            const random5=effect.effectId===57
              ?()=>this.rng.bounded(5):0;
            const accuracy=nativeEffectAccuracy({
              direction:0,
              actorBattleRecord:nativeActorTable[actor.slot]!,
              targetBattleRecord:nativeActorTable[effectTarget.slot]!,
              battleRecords:nativeActorTable,characterRecords,
              effectId:effect.effectId,effectDefinitions,
              items:equipmentAttributes,width:this.state.width,
              height:this.state.height,terrain:this.state.terrain,
              leaderCharacterId:this.nativeActorUnitIdForSlot(actor.slot)
            });
            let predictedDamageValue:number|undefined;
            const predictedDamage=()=>predictedDamageValue??=nativeEffectMagnitude({
              effectId:effect.effectId,
              attack:actorSpirit,defend:this.nativeSpiritForUnit(effectTarget),
              level:actorLevel,
              attackTier:actorBattle[0x1a]??0,
              defendTier:targetBattle[0x1a]??0,
              targetHp,targetMp,
              targetClassId:targetClass,
              terrain:this.state.terrain[targetTerrain]??0xff,
              targetStatus:targetBattle[0x1e]??0,accuracy
            },this.rng);
            const effectAttackValue=[31,32,37].includes(effect.effectId)
              ?nativeEffectAccuracy({
                direction:0,
                actorBattleRecord:nativeActorTable[actor.slot]!,
                targetBattleRecord:nativeActorTable[effectTarget.slot]!,
                battleRecords:nativeActorTable,
                characterRecords,
                effectId:effect.effectId,
                effectDefinitions,items:equipmentAttributes,
                width:this.state.width,height:this.state.height,
                terrain:this.state.terrain,
                leaderCharacterId:this.nativeActorUnitIdForSlot(actor.slot)
              }):0;
            const baseScore=nativeAiEffectTargetScore({
              effectId:effect.effectId,
              effectRelation:strategy.relation,
              battleModeValue,
              hasEffectSource:this.nativeEffectSourceAvailable(effect.effectId),
              actor:scoreActor(actor,x,y),
              target:scoreActor(effectTarget,targetPosition.x,targetPosition.y),
              targetTerrain:this.state.terrain[targetTerrain]??0xff,
              targetStatusFlags:targetBattle[0x1e]??0,
              targetRelation:this.nativeSameSide(actor,effectTarget),
              predictedDamage,effectAttackValue,
              multiTargetBonus:0,random4,random5
            });
            if(strategy.effectShape===0)return baseScore;
            const effectId=effect.effectId&255;
            const multiCategory=(
              effectId<=8
              ||(effectId>=10&&effectId<=20)
              ||(effectId>=31&&effectId<=36)
            )?0:effectId===46||effectId===47?5:undefined;
            if(multiCategory===undefined)return baseScore;
            const targetKind=nativeEffectTargetKind(
              effect.effectId,strategy.effectShape
            );
            const targets=nativeEffectRangeTargetSlots({
              actorSlot:actor.slot,
              targetSlot:actor.slot,
              shape:strategy.effectShape,
              targetKind,
              occupants:movedOccupants,
              width:this.state.width,height:this.state.height
            });
            return nativeMultiTargetScore({
              targets,baseScore,category:multiCategory,
              effectId:effect.effectId,
              predictedDamage:predictedDamageValue??0,
              targetCurrentHp:targetHp,
              targetMaxHp:this.nativeMaximumHpForUnit(effectTarget),
              targetState:targetBattle[0x18]??0,
              targetFlags:targetBattle[0x1e]??0,
              eligibleMask:0,
              actorIdentity:actor.slot,
              statsForSlot:slot=>{
                const unit=this.state.units.find(row=>row.slot===slot);
                const battle=unit?battleBytes(unit):undefined;
                return {
                  currentHp:unit?this.nativeActorHpForSlot(unit.slot):0,
                  maxHp:unit?this.nativeMaximumHpForUnit(unit):1,
                  state18:battle?.[0x18]??0,
                  state19:battle?.[0x19]??0,
                  flags1e:battle?.[0x1e]??0
                };
              },
              eligibleForSlot:()=>true,
              predictedDamageForSlot:()=>predictedDamageValue??0
            })&255;
          }
        });
      // 0x43A4BF reads the cell through 0x435991, whose +0x640 layer is the
      // terrain image. Occupancy is the separate +0xC80 layer in 0x438308.
      const terrainScore=nativeAiTerrainScore(
        this.state.terrain[index]??255,
        this.aiAdaptationAt(actor,actorPosition.x,actorPosition.y)
      );
      const aggregate=nativeAggregateAiCellScore({
        baseScore:scoreMap[0x640+index]??0,
        attackScore,effectScore:effectResult.score,terrainScore,
        sameCell:actorBattle[6]===x&&actorBattle[7]===y,
        disabled:((actorBattle[0x0d]??0)&0x80)!==0,
        actionMode:actorBattle[0x0e]??0,
        effectBlocked:((actorBattle[0x1e]??0)&4)!==0,occupied:occupancyMarker,
        excluded:false,currentMaximum:maximum,
        attackTarget:bestTarget?.slot??255,
        effectTarget:effectResult.target,effectKind:effectResult.effectKind,
        currentTarget:target,currentKind:kind,currentPosition:position
      },[x,y]);
      // 0x43A529 stores the accumulated attack/effect/terrain score in the
      // live decoupled map. Later passes re-read this byte as baseScore.
      scoreMap[0x640+index]=aggregate.score&0xff;
      this.lastAiMovementScores.push({
        x,y,cost,occupancyMarker,attackTarget:bestTarget?.slot??255,attackScore,
        effectTarget:effectResult.target,effectScore:effectResult.score,
        aggregateScore:aggregate.score,maximum:aggregate.maximum,
        targetSlot:aggregate.target,targetPosition:[...aggregate.position]
      });
      maximum=aggregate.maximum;target=aggregate.target;kind=aggregate.kind;position=aggregate.position;
      turnState.targetKind=aggregate.kind;
      turnState.targetSlot=aggregate.target;
      turnState.targetPosition[0]=aggregate.position[0];
      turnState.targetPosition[1]=aggregate.position[1];
    };
    const workActor={
      bytes:nativeActorTable[actor.slot]!.bytes.slice()
    };
    nativeActorTable[actor.slot]=workActor;
    let latestCosts=Array.from(this.costsFor(actor));
    const simulatedPath:number[]=[];
    let nativeAttackTarget=255;
    let movementPresented=false;
    let inlineAttackExecuted=false;
    let inlineEffectExecuted=false;
    let inlineEffectSupported=false;
    let inlineEffectReason:string|undefined;
    const syncWorkActorFromMemory=()=>{
      const start=S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE
        -this.state.memory.base;
      workActor.bytes.set(this.state.memory.bytes.subarray(
        start,start+NATIVE_ACTOR_SIZE
      ));
    };
    const turnState={
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,
      targetKind:0xff,
      pendingActorTarget:0xff,
      state1c:0,
      temporaryFlag:rangeState.temporaryFlag,
      specialEnd:false
    };
    const actorCostAt=(x:number,y:number):CostActor=>({
      ...baseActor,x,y
    });
    const packedCoordinates=(value:unknown):[number,number]=>
      typeof value==='number'
        ? [value&0xff,(value>>>8)&0xff]
        : [
          (value as ArrayLike<number>)?.[0]??0xff,
          (value as ArrayLike<number>)?.[1]??0xff
        ];
    const expandScoreBudget=(
      point:{x:number;y:number},amount:number,actorSlot:number
    ):void=>{
      const actor=nativeActorTable[actorSlot&0xff];
      try{
        nativeExpandMovementBudget(point,amount,actorSlot,{
          width:this.state.width,height:this.state.height,
          terrain:mainMap.subarray(0x640,0x640+cellCount),
          occupancy:mainMap.subarray(0xc80,0xc80+cellCount),
          movementTable:NATIVE_TERRAIN_MOVEMENT,
          budgetMap:scoreMap.subarray(0x640,0x640+cellCount),
          battleRecords:nativeActorTable,
          characterRecord:unitId=>recordAt(
            NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE,
            NATIVE_CHARACTER_SIZE
          ),
          actorTableRecord:movementType=>recordAt(
            0x004AE4E0+movementType*0x3c,0x3c
          )
        });
      }catch(error){
        throw new RangeError(
          `${error instanceof Error?error.message:String(error)}; budget start=`
          +`${point.x},${point.y} actor=${actorSlot} id=${actor?.bytes[0]??0}`
          +` coord=${actor?.bytes[6]??255},${actor?.bytes[7]??255}`
        );
      }
    };
    const aiViewBytes=this.nativeBattleViewBytes();
    const aiViewData=new DataView(
      aiViewBytes.buffer,aiViewBytes.byteOffset,aiViewBytes.byteLength
    );
    const aiView={
      bytes:aiViewBytes,x:0,y:0,
      width:this.state.width,height:this.state.height,
      cellWidth:aiViewData.getUint32(0x14,true),
      cellHeight:aiViewData.getUint32(0x18,true)
    };
    const aiRangeView=this.renderer.nativeBattlefieldRangeViewBytes();
    const aiPreviewCursor=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
    const aiOccupancyHost={
      battleRecords:nativeActorTable,occupancy:this.state.occupancy,
      width:this.state.width,battleView:()=>aiView,
      drawCells:()=>this.renderer.refresh()
    };
    const dispatch=(address:string,...args:unknown[]):number|Promise<number>=>{
      switch(address){
        case '406710':
          return nativeActorFriendlyByte04(
            args[0] as {bytes:Uint8Array}
          )?1:0;
        case '45f650':
          nativeSetRecordDword00_45f650(
            recordAt(Number(args[0])>>>0,4),Number(args[1])>>>0
          );
          return 0;
        case '442ae4':
          nativeClearBattleActorOccupancy(
            args[0] as NativeRecord,aiOccupancyHost
          );
          return 0;
        case '442abb':
          nativeRestoreBattleActorOccupancy(
            args[0] as NativeRecord,aiOccupancyHost
          );
          return 0;
        case '44a88a':
          this.renderer.refresh();
          return 0;
        case '4064f1':
          {
            const attackerSlot=Number(args[1])&0xff;
            const attackSlot=Number(args[2])&0xff;
            const attacker=this.state.units.find(
              unit=>unit.slot===attackerSlot
            );
            const target=this.state.units.find(unit=>unit.slot===attackSlot);
            if(!attacker||!target)return 0;
            inlineAttackExecuted=true;
            this.nativeAiInlineAttackTrace.push([attackerSlot,attackSlot]);
            return this.runNativeAttackRounds(attacker,target).then(()=>0);
          }
        case '43f74f':
          return nativeMovementBudget(
            actorCostAt(workActor.bytes[6]!,workActor.bytes[7]!),
            itemCategories,classMovement
          );
        case '43a28a':
          nativeInitializeAiRangeMaps(
            workActor,Number(args[1])||0,scoreHost
          );
          turnState.temporaryFlag=rangeState.temporaryFlag;
          return 0;
        case '438308':{
          const origin=packedCoordinates(args[1]);
          const movement=nativeMovementSearch438308({
            width:this.state.width,height:this.state.height,
            terrain:this.state.terrain,actors,
            actor:actorCostAt(
              workActor.bytes[6]!,workActor.bytes[7]!
            ),
            items:itemCategories,terrainTable:terrainMovement,
            classTable:classMovement,
            budget:Number(args[2])&0xff,
            flags:Number(args[3])&0xff,
            origin:{x:origin[0],y:origin[1]},
            target:{
              x:Number(args[4])&0xff,y:Number(args[5])&0xff
            },
            restrictionMode:Number(args[6])|0,
            actorFlags:workActor.bytes[0x0d]??0,
            mainMap,scoreMap,
            scoreCell:scoreMovementCell,
            actorStatus:slot=>this.state.memory.readU8(
              S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE+0x0c
            )
          });
          latestCosts=Array.from(movement.costs);
          return movement.result;
        }
        case '43a7c9':{
          const pathHost={
            actorTable:nativeActorTable,
            fallbackPosition:turnState.targetPosition,
            get state1c(){return turnState.state1c;},
            set state1c(value:number){turnState.state1c=value;},
            call:dispatch
          };
          nativeSelectAiPathTarget(
            workActor,Number(args[1])&0xff,
            pathHost as unknown as Parameters<
              typeof nativeSelectAiPathTarget
            >[2]
          );
          return 0;
        }
        case '437e2e':{
          const target=packedCoordinates(args[1]);
          nativeMovementPath(
            this.state.width,this.state.height,latestCosts,actors,
            actorCostAt(
              workActor.bytes[6]!,workActor.bytes[7]!
            ),workActor.bytes[6]!,workActor.bytes[7]!,itemCategories,{
              goal:{x:target[0],y:target[1]},
              budget:Number(args[3])&0xff,
              hidden:((workActor.bytes[0x0d]??0)&0x80)!==0,
              stepCost:(x,y)=>nativeTerrainCost(
                baseActor.classId,baseActor.equipmentSlots,
                mainMap[0x640+y*this.state.width+x]??0xff,
                itemCategories,terrainMovement
              ),
              fallback:Boolean(Number(args[4])),
              occupancyAt:(x,y)=>mainMap[0xc80+y*this.state.width+x]??0xff,
              expandBudget:expandScoreBudget
            }
          );
          return 0;
        }
        case '43a956':{
          return nativeExecuteAiPath(workActor,{
            targetPosition:turnState.targetPosition,
            width:this.state.width,height:this.state.height,
            pathContext:()=>({
              width:this.state.width,height:this.state.height,
              costs:latestCosts,actors,
              actorCost:actorCostAt(
                workActor.bytes[6]!,workActor.bytes[7]!
              ),
              items:itemCategories,
              occupancyAt:(x,y)=>
                this.state.occupancy[y*this.state.width+x]??0xff
            }),
            call:(leaf,...leafArgs)=>{
              if(leaf==='44201b'){
                simulatedPath.push(Number(leafArgs[1])&3);
                return 0;
              }
              // 0x43A956 operates on workActor while the browser is still
              // planning its presentation. Its occupancy and surface calls
              // are the live path transaction, not planner side effects.
              // Defer them to animateNativeMove so the destination is not
              // occupied before the visible unit reaches it.
              if(
                leaf==='442ae4'||leaf==='442abb'||leaf==='44a88a'
              ){
                return 0;
              }
              return dispatch(leaf,...leafArgs);
            }
          }).then(async()=>{
            if(simulatedPath.length){
              await this.animateNativeMove(actor,simulatedPath);
              movementPresented=true;
            }
            return 0;
          });
        }
        case '440252':
          nativeSettleAiTargetPosition(workActor,{call:nativeAiLeafCall});
          return 0;
        case '4402fc':
          return nativeProbeAdjacentActorOccupancy(
            Number(args[0])&0xff,Number(args[1])&0xff,{
              width:this.state.width,height:this.state.height,
              occupancy:Uint8Array.from(this.state.occupancy),
              actorTable:nativeActorTable
            }
          );
        case '43aafb':
          return nativeExecuteAiTargetAction(workActor,scoreHost).then(()=>0);
        case '441488':{
          const previewActor=args[0] as NativeRecord;
          return nativePreviewActionTargets(
            previewActor,Number(args[1])&0xff,Number(args[2])&0xff,
            Number(args[3])&0xff,{
              actorTable:nativeActorTable,
              attackRange:(previewActor)=>{
                const previewSlot=previewActor.bytes[4]??0xff;
                const unit=this.state.units.find(
                  candidate=>candidate.slot===previewSlot
                );
                return unit
                  ?nativeAttackRange(
                    this.costActor(unit),itemCategories,classRanges
                  )
                  :0xff;
              },
              call:(leaf,...leafArgs)=>{
                switch(leaf){
                  case '45503f':{
                    const viewBytes=this.nativeBattleViewBytes();
                    const viewData=new DataView(viewBytes.buffer,viewBytes.byteOffset);
                    const steps=nativeCenterCameraOnTile({
                      record:{bytes:viewBytes},
                      x:Number(leafArgs[1])&0xff,
                      y:Number(leafArgs[2])&0xff,
                      mapWidth:this.state.width,mapHeight:this.state.height
                    });
                    for(const step of steps){
                      viewData.setInt32(4,(step.x&0xff)*0x30,true);
                      viewData.setInt32(8,(step.y&0xff)*0x30,true);
                      this.renderer.syncNativeViewCamera();
                    }
                    return 1;
                  }
                  case '4544d3':
                    nativeUpdateBattlefieldCursorCell(
                      {bytes:aiRangeView},
                      {x:Number(leafArgs[1])&0xff,y:Number(leafArgs[2])&0xff},
                      {drawRegion:()=>this.renderer.refresh()}
                    );
                    return 1;
                  case '44049e':
                    this.nativeAiDefaultUnitInformationTrace.push(
                      (leafArgs[0] as NativeRecord).bytes[4]??0
                    );
                    this.renderer.paintDefaultNativeBattleUnitInformation(
                      leafArgs[0] as NativeRecord
                    );
                    return 0;
                  case '4350f0':
                    nativeOuterSetDword68(
                      {bytes:aiRangeView},Number(leafArgs[1])|0
                    );
                    return 0;
                  case '4539dc':{
                    const rangeMode=Number(leafArgs[2])&0xff;
                    nativePrepareStrategyCursor({
                      bytes:aiPreviewCursor,
                      width:this.state.width,height:this.state.height,
                      viewBytes:aiRangeView,mode:rangeMode,
                      origin:Number(leafArgs[1])&0xffff,
                      includeOrigin:false
                    });
                    this.renderer.setNativePreviewRange(
                      aiPreviewCursor,
                      new DataView(aiRangeView.buffer,aiRangeView.byteOffset)
                        .getUint32(0x64,true),
                      new DataView(aiRangeView.buffer,aiRangeView.byteOffset)
                        .getUint32(0x68,true)
                    );
                    return 0;
                  }
                  case '453e32':
                    nativeRefreshPendingBattleView(aiView,{
                      beginDrawing:()=>{},
                      clearBattlefield:()=>{},
                      drawBattlefield:()=>this.renderer.refresh(),
                      endDrawing:()=>{}
                    });
                    return 0;
                  case '454f10':{
                    const targetRecord=nativeActorTable[
                      Number(leafArgs[1])&0xff
                    ];
                    if(!targetRecord)return 0;
                    const viewBytes=this.nativeBattleViewBytes();
                    const viewData=new DataView(viewBytes.buffer,viewBytes.byteOffset);
                    const camera={
                      x:viewData.getInt32(4,true),y:viewData.getInt32(8,true),
                      width:viewData.getInt32(0x14,true),
                      height:viewData.getInt32(0x18,true)
                    };
                    const steps=nativeCameraFocusActor(
                      camera,targetRecord.bytes[6]!,targetRecord.bytes[7]!,
                      Number(leafArgs[2])|0,this.state.width,this.state.height
                    );
                    for(const step of steps){
                      viewData.setInt32(4,(step.x&0xff)*0x30,true);
                      viewData.setInt32(8,(step.y&0xff)*0x30,true);
                      this.renderer.syncNativeViewCamera();
                    }
                    return steps.length;
                  }
                  case '453a40':
                    nativeResetBattlefieldRangeSelection({
                      view:{bytes:aiRangeView},cursor:aiPreviewCursor,
                      actor:nativeActorTable[Number(leafArgs[0])&0xff]
                        ?{
                          x:nativeActorTable[Number(leafArgs[0])&0xff]!.bytes[6]!,
                          y:nativeActorTable[Number(leafArgs[0])&0xff]!.bytes[7]!
                        }:undefined,
                      mapWidth:this.state.width,mapHeight:this.state.height
                    },Number(leafArgs[0])&0xff);
                    this.renderer.setNativePreviewRange();
                    return 0;
                  case '4404bd':
                    {
                      const rowMode=Number(leafArgs[1])&0xff;
                      const targetSlot=Number(leafArgs[2])&0xff;
                      const effectId=Number(leafArgs[3])&0xff;
                      this.nativeAiActionUnitInformationTrace.push([
                        rowMode,targetSlot,effectId
                      ]);
                      const targetRecord=leafArgs[0] as NativeRecord;
                      const attacker=this.state.units.find(
                        unit=>unit.slot===targetSlot
                      )??actor;
                      const targetId=new DataView(
                        targetRecord.bytes.buffer,
                        targetRecord.bytes.byteOffset,
                        targetRecord.bytes.byteLength
                      ).getUint32(0,true);
                      const defender=this.unitByUnitId(targetId);
                      const effectDefinition=effectDefinitions[effectId];
                      const defenderPosition=defender
                        ?this.nativeActorPositionForSlot(defender.slot)
                        :undefined;
                      const targetTerrain=defenderPosition
                        ?defenderPosition.y*this.state.width+defenderPosition.x
                        :0;
                      const accuracy=defender&&effectDefinition?{
                        direction:0,
                        actorBattleRecord:nativeActorTable[targetSlot],
                        targetBattleRecord:nativeActorTable[defender.slot],
                        battleRecords:nativeActorTable,characterRecords,
                        effectId,effectDefinitions,
                        items:equipmentAttributes,
                        width:this.state.width,height:this.state.height,
                        terrain:this.state.terrain,
                        leaderCharacterId:this.nativeActorUnitIdForSlot(
                          attacker.slot
                        )
                      }:undefined;
                      if(rowMode===1&&defender){
                        const attackerCost=this.combatActor(attacker);
                        const defenderCost=this.combatActor(defender);
                        this.renderer.paintNativeBattleUnitInformation(
                          targetRecord,rowMode,targetSlot,effectId,{
                            map:{
                              x:targetRecord.bytes[6]!,
                              y:targetRecord.bytes[7]!,
                              width:this.state.width,height:this.state.height,
                              terrain:this.state.terrain
                            },
                            ordinary:{
                              attacker:attackerCost,defender:defenderCost,
                              items:itemCategories,rng:this.rng,
                              accuracy:this.nativeOrdinaryAttackChanceForUnits(
                                attacker,defender
                              )
                            }
                          }
                        );
                      }else if(
                        rowMode===2&&defender&&effectDefinition&&accuracy
                      ){
                        this.renderer.paintNativeBattleUnitInformation(
                          targetRecord,rowMode,targetSlot,effectId,{
                            map:{
                              x:targetRecord.bytes[6]!,
                              y:targetRecord.bytes[7]!,
                              width:this.state.width,height:this.state.height,
                              terrain:this.state.terrain
                            },
                            effect:{
                              magnitude:{
                                effectId,attack:this.nativeSpiritForUnit(attacker),
                                defend:this.nativeSpiritForUnit(defender),
                                level:this.nativeCharacterLevelForSlot(attacker.slot),
                                attackTier:this.nativeEffectStatusBytesForSlot(
                                  attacker.slot
                                ).byte1a,
                                defendTier:this.nativeEffectStatusBytesForSlot(
                                  defender.slot
                                ).byte1a,
                                targetHp:this.nativeActorHpForSlot(defender.slot),
                                targetMp:this.nativeActorMpForSlot(defender.slot),
                                targetClassId:this.nativeCharacterClassForSlot(
                                  defender.slot
                                )??0xff,
                                terrain:this.state.terrain[targetTerrain]??0xff,
                                targetStatus:targetRecord.bytes[0x1e]??0
                              },
                              accuracy,rng:this.rng
                            }
                          }
                        );
                      }else if(
                        rowMode===3&&defender&&effectDefinition&&accuracy
                      ){
                        this.renderer.paintNativeBattleUnitInformation(
                          targetRecord,rowMode,targetSlot,effectId,{
                            map:{
                              x:targetRecord.bytes[6]!,
                              y:targetRecord.bytes[7]!,
                              width:this.state.width,height:this.state.height,
                              terrain:this.state.terrain
                            },
                            reverse:{
                              value:{
                                effectId,targetSlot:defender.slot,noRandom:1,
                                targetHp:this.nativeActorHpForSlot(defender.slot),
                                targetMp:this.nativeActorMpForSlot(defender.slot),
                                battleRecord:targetRecord,
                                characterRecord:characterRecord(defender),
                                slots:this.nativeEquipmentSlotsForSlot(defender.slot),
                                powerBattleRecord:nativeActorTable[attacker.slot],
                                powerCharacterRecord:characterRecord(attacker),
                                powerSlots:this.nativeEquipmentSlotsForSlot(
                                  attacker.slot
                                ),
                                items:equipmentAttributes,
                                effectRelation:nativeEffectRelation(effectDefinition),
                                rng:this.rng
                              },
                              accuracy
                            }
                          }
                        );
                      }else if(rowMode===4&&defender){
                        const item=itemCategories.find(
                          candidate=>candidate.id===effectId
                        );
                        if(item){
                          this.renderer.paintNativeBattleUnitInformation(
                            targetRecord,rowMode,targetSlot,effectId,{
                              map:{
                                x:targetRecord.bytes[6]!,
                                y:targetRecord.bytes[7]!,
                                width:this.state.width,
                                height:this.state.height,
                                terrain:this.state.terrain
                              },
                              item:{
                                restoreValue:item.baseValue,
                                maximumHp:this.nativeMaximumHpForUnit(defender),
                                maximumMp:this.nativeMaximumMpForUnit(defender),
                                eligibilityTarget:{
                                  statusFlags:this.nativeActorStatusFlagsForSlot(
                                    defender.slot
                                  ),
                                  classId:this.nativeCharacterClassForSlot(
                                    defender.slot
                                  )??0xff,
                                  nativeLevel:this.nativeCharacterLevelForSlot(
                                    defender.slot
                                  )
                                }
                              }
                            }
                          );
                        }else{
                          this.nativeAiPresentationBoundaries.add(leaf);
                          this.renderer.refresh();
                        }
                      }else{
                        this.nativeAiPresentationBoundaries.add(leaf);
                        this.renderer.refresh();
                      }
                    }
                    return 0;
                  case '406730':
                    nativeIncrementActorByte05(recordAt(0x004b3d08,0x20));
                    return 1;
                  case '42c56b':
                    {
                      const action=this.renderer.nativePreviewMouseAction();
                      this.nativeAiMouseGateTrace.push(action);
                      return action;
                    }
                  case '42c646':
                    return this.renderer.paceNativePreviewFrames(
                      Number(leafArgs[0])&0xffffffff
                    ).then(()=>0);
                  case '453b13':
                    nativeDrawBattlefieldCells(aiView,{
                      drawBattlefield:()=>this.renderer.refresh()
                    });
                    return 0;
                  case '45461c':
                    nativeClearStrategyCursor({
                      record:aiRangeView,applyMove:()=>{},
                      flushCursor:()=>this.renderer.refresh()
                    });
                    return 0;
                  case '44171e':
                    return nativeBattleCategory(Number(leafArgs[0])&0xff);
                  case '418c90':
                    return nativeRecordByte0c(
                      recordAt(Number(leafArgs[0])>>>0,0x46)
                    );
                  default:
                    this.nativeAiPresentationBoundaries.add(leaf);
                    return 0;
                }
              }
            }
          ).then(()=>{
            const sourceSlot=previewActor.bytes[4]??0xff;
            const targetSlot=Number(args[2])&0xff;
            // 0x441488 establishes the actor's facing toward the selected
            // target before the action-specific controller runs. This is
            // observable for effect-only actions because they never enter the
            // ordinary-strike facing path at 0x405744.
            if(sourceSlot!==0xff&&targetSlot!==0xff){
              this.refreshNativeActorFacingPresentation(sourceSlot,targetSlot);
            }
            return 0;
          });
        }
        case '435829':
          this.refreshNativeActorFacingPresentation(
            Number(args[0])&0xff,Number(args[1])&0xff
          );
          nativeAttackTarget=Number(args[1])&0xff;
          return 0;
        case '43dc99':
          return (async()=>{
            // 0x43AD1C invokes 0x43DC99 inline after 0x441488. 0x43DC99 calls
            // 0x425627 with actor +0x04 and the selected effect id; only a
            // nonzero controller result reaches 0x442718(6) and 0x455D54
            // clearing battlefield-view +0x61.
            const effectId=Number(args[1])&0xff;
            const effectTargetSlot=turnState.targetSlot&0xff;
            inlineEffectExecuted=true;
            const effectTarget=this.state.units.find(
              unit=>unit.slot===effectTargetSlot
            );
            const effectResult=effectTarget
              ?await this.executeNativeStrategy(effectId,effectTargetSlot,true)
              :{supported:false as const};
            this.lastAiEffectExecutionDiagnostic=effectResult;
            inlineEffectSupported=effectResult.supported;
            inlineEffectReason=effectResult.supported
              ?undefined
              :'reason'in effectResult?effectResult.reason:'Invalid strategy target';
            this.nativeAiInlineEffectTrace.push([effectId,effectTargetSlot]);
            if(effectResult.supported)syncWorkActorFromMemory();
            const rangeView={bytes:this.renderer.nativeBattlefieldRangeViewBytes()};
            nativeApplyPostActionEffect(
              workActor,effectId,rangeView,{
                nativeDispatchEffectController425627:()=>
                  effectResult.supported?1:0
              }
            );
            return 0;
          })();
        case '43b490':{
          const output=args[1] as Uint8Array;
          const packed=nativeWordAt09(
            args[0] as {bytes:Uint8Array}
          );
          output[0]=packed&0xff;
          output[1]=(packed>>>8)&0xff;
          return 0;
        }
        case '442718':{
          const target=args[0] as {bytes:Uint8Array};
          target.bytes[0x0d]=((target.bytes[0x0d]??0)|(Number(args[1])&0xff))&0xff;
          return 0;
        }
        case '442669':
          {
            const target=args[0] as NativeRecord;
            if(this.nativeAiEffectStateWrites.length<512){
              this.nativeAiEffectStateWrites.push({
                slot:target.bytes[4]??0xff,before:target.bytes[0x0e]??0xff,
                value:Number(args[1])&0xff,pending:target.bytes[8]??0xff
              });
            }
          }
          nativeSetBoundedEffectState(
            args[0] as NativeRecord,Number(args[1])&0xff
          );
          return 1;
        case '44201b':{
          const target=args[0] as {bytes:Uint8Array};
          const direction=Number(args[1])&3;
          target.bytes[0x0f]=direction;
          if(direction===1||direction===3){
            nativeRefreshBattleActorClassPresentation(
              target,direction===1?1:0,{renderClassLayer:()=>{}}
            );
          }
          return 0;
        }
        case '438178':{
          const start=args[0] as ArrayLike<number>;
          expandScoreBudget(
            {x:start[0]??0xff,y:start[1]??0xff},
            Number(args[1])&0xff,Number(args[2])&0xff
          );
          return 0;
        }
        default:
          this.nativeAiUnsupportedLeaves.add(address);
          return 0;
      }
    };
    nativeAiLeafCall=(address,...args)=>{
      const result=dispatch(address,...args);
      if(typeof result!=='number'){
        throw new RangeError(`Async AI leaf ${address} used as synchronous call`);
      }
      return result;
    };
    await nativeRunAiActorTurn43ad1c(workActor,1,{
      state:turnState,
      actorRecord:value=>value<0x73
        ?nativeActorTable[value]??{bytes:new Uint8Array(0x24)}
        :recordAt(value,0x24),
      call:dispatch
    });
    if(movementPresented||inlineAttackExecuted||inlineEffectExecuted){
      workActor.bytes[0x0d]=this.state.memory.readU8(
        S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0d
      );
    }
    actor.actorFlags=workActor.bytes[0x0d]??actor.actorFlags;
    actor.acted=(actor.actorFlags&2)!==0;
    this.state.memory.writeU8(
      S00_ACTOR_BASE+actor.slot*NATIVE_ACTOR_SIZE+0x0d,actor.actorFlags
    );
    const actionFlags=workActor.bytes[0x0d]??0;
    const finalX=workActor.bytes[6]??actor.x;
    const finalY=workActor.bytes[7]??actor.y;
    if((turnState.targetKind&0xff)!==0xff){
      const effectTarget=this.state.units.find(
        unit=>unit.slot===(turnState.targetSlot&0xff)
      );
      if(effectTarget){
        choice={
          kind:'effect',target:effectTarget,
          x:finalX,y:finalY,path:movementPresented?[]:simulatedPath,
          presentedPath:movementPresented?simulatedPath:undefined,
          effectId:turnState.targetKind&0xff,
          effectAlreadyExecuted:inlineEffectExecuted,
          effectExecutionSupported:inlineEffectSupported,
          effectExecutionReason:inlineEffectReason
        };
      }
    }else if(nativeAttackTarget!==0xff){
      const attackTarget=this.state.units.find(
        unit=>unit.slot===nativeAttackTarget
      );
      if(attackTarget){
        choice={
          kind:'attack',target:attackTarget,
          x:finalX,y:finalY,path:movementPresented?[]:simulatedPath,
          presentedPath:movementPresented?simulatedPath:undefined,
          attackAlreadyExecuted:inlineAttackExecuted
        };
      }
    }
    // A native move-only actor result has a path but no target/effect/attack.
    if(!choice&&simulatedPath.length){
      choice={
        kind:'move',x:finalX,y:finalY,
        path:movementPresented?[]:simulatedPath,
        presentedPath:movementPresented?simulatedPath:undefined
      };
    }
    if(!choice)return undefined;
    return choice;
  }

  private aiAdaptationAt(actor:S00UnitView,x:number,y:number){
    return this.nativeTerrainAdaptationAt(actor,x,y);
  }

  private unitByUnitId(unitId:number){
    const id=unitId&0xffff;
    return this.state.units.find(unit=>this.state.memory.readU16(
      S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE
    )===id);
  }

  private scenarioSignalActors():NativeScenarioSignalActor[]{
    return this.state.units.map(unit=>{
      const address=0x004b2c50+unit.slot*0x24;
      const rawFaction=this.state.memory.readU8(address+5);
      return {
        slot:unit.slot,
        unitId:this.state.memory.readU16(address),
        statusClass:this.state.memory.readU8(address+0x0c),
        faction:rawFaction<4?rawFaction:0,
        x:this.state.memory.readU8(address+6),
        y:this.state.memory.readU8(address+7)
      };
    });
  }

  private nativeEexSignal(kind:'victory'|'defeat'){
    const actors=this.scenarioSignalActors();
    const unitId=kind==='victory'?this.scenarioLookup.victoryUnitId:
      this.scenarioLookup.defeatUnitId;
    const scenarioMatch=unitId===undefined?()=>false:(id:number)=>id===unitId;
    const signalHost:NativeScenarioSignalHost={
      writeRegister:(row,value)=>this.writePendingCampaignRow(row,value)
    };
    const mode=this.state.memory.readU8(0x004b3d08+1);
    if(kind==='victory'){
      nativeEexVictorySignal(actors,mode,scenarioMatch,signalHost);
      return nativeEexVictoryRegisterEquals(
        this.pendingCampaignRowValue(5)
      );
    }
    nativeEexDefeatSignal(actors,mode,scenarioMatch,signalHost);
    return nativeEexDefeatRegisterEquals(
      this.pendingCampaignRowValue(6)
    );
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
    this.scenarioEventPredicateTrace.length=0;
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
          const result=host.evaluate(predicate);
          this.scenarioEventPredicateTrace.push({
            branch:branch.branch,opcode:predicate.opcode,result,unsupported:false
          });
          if(!result){matched=false;break;}
        }catch{
          this.scenarioEventPredicateTrace.push({
            branch:branch.branch,opcode:predicate.opcode,unsupported:true
          });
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

  private flushDeferredModeOneAreas(consume=true){
    if(!this.flushingDeferredModeOneAreas&&this.deferredModeOneAreas.length){
      const pending=consume
        ?this.deferredModeOneAreas.splice(0)
        :this.deferredModeOneAreas.slice();
      if(consume)this.deferredModeOneAreaPollGeneration++;
      this.flushingDeferredModeOneAreas=true;
      try{
        // 0x4146D4 is polled while the grouped units continue entering the
        // rectangle. Mode 1 through 0x459D8B only clears bit 0x80 and applies
        // 0x48E380[1], so its eventual state is idempotent. Replay after the
        // containing EEX program has committed all movements, matching the
        // final native poll instead of dropping later occupants.
        const host=this.eexEventHost();
        for(const action of pending){
          host.applyScenarioPresentation?.(action);
        }
      }finally{
        this.flushingDeferredModeOneAreas=false;
      }
    }
  }

  private scheduleDeferredModeOneAreaPolling(){
    const generation=++this.deferredModeOneAreaPollGeneration;
    // 0x4146D4 applies the area once at the EEX call site. A later story-loop
    // pass can re-enter it only through a real movement step; replaying it on a
    // browser timer after the script has advanced invents a call that is absent
    // from the native link sequence. S_44 exposes that error: the single-target
    // mode-0 links run after the area pass and must remain mode 3.
    if(this.nativeModeOneAreaPollTrace.length<8192){
      this.nativeModeOneAreaPollTrace.push({
        generation,at:performance.now(),
        actions:this.deferredModeOneAreas.length,
        signature:this.deferredModeOneAreaStateSignature()
      });
    }
  }

  private deferredModeOneAreaStateSignature():string{
    let hash=2166136261>>>0;
    const mix=(value:number)=>{
      hash=Math.imul(hash^(value>>>0),0x01000193)>>>0;
    };
    for(const action of this.deferredModeOneAreas){
      for(let y=action.top;y<=action.bottom;y++){
        for(let x=action.left;x<=action.right;x++){
          mix(this.state.occupancy[y*this.state.width+x]??0xff);
        }
      }
    }
    // Rectangle matching resolves actors through the live 0x4B2C50 table.
    // Position, presentation status, flags and action mode are all inputs or
    // outputs of 0x459D8B, so include them in the stability test.
    const memory=this.state.memory;
    for(let slot=0;slot<0x73;slot++){
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      for(const offset of [6,7,0x0c,0x0d,0x0e]){
        mix(memory.readU8(address+offset));
      }
    }
    return hash.toString(16).padStart(8,'0');
  }

  private s00VictoryReady(){
    const bosses=this.state.units.filter(unit=>{
      const id=this.nativeActorUnitIdForSlot(unit.slot);
      return id===146||id===147;
    });
    return bosses.length===2&&bosses.every(unit=>
      this.nativeActorHpForSlot(unit.slot)===0
    );
  }

  private s00DefeatReady(){
    const leader=this.state.units.find(unit=>
      this.nativeActorUnitIdForSlot(unit.slot)===0
    );
    return !leader||this.nativeActorHpForSlot(leader.slot)===0;
  }

  private async runS00Victory(){
    const wasBusy=this.busy;
    this.busy=true;
    this.clearNativeSelection();
    let continueScriptQueue=false;
    try{
      const branch=parseEexBranches(this.battleScript!).find(row=>row.segment===1&&row.branch===9);
      if(!branch)throw new Error('S00 victory branch is missing');
      const result=await runEexProgram(parseEexBranchProgram(this.battleScript!,branch).body,this.eexEventHost());
      this.lastUnsupported=result.unsupported;
      this.battleEnded=true;
      this.battleResult='victory';
      // 0x4143AE returns status 7. 0x418C00 then increments common +7 and
      // 0x417ED2 opens the next queue entry; after S_00 this is R_01.EEX.
      if(result.status===7){
        continueScriptQueue=await this.loadNextNativeCampaignScript();
      }
    }finally{
      this.busy=wasBusy;
      this.renderer.refresh();
      this.onChange();
    }
    if(continueScriptQueue){
      void this.resumeNativeCampaignSave(true).catch(error=>{
        this.nativeCampaignContinuationError=String(error);
        this.renderer.refresh();
        this.onChange();
      });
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
      if(!unit||this.nativeActorHpForSlot(unit.slot)>0)continue;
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
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const memory=this.state.memory;
    return {
      slot:unit.slot,unitId:memory.readU16(address),
      x:memory.readU8(address+6),y:memory.readU8(address+7),
      direction:memory.readU8(address+0x0f),
      selectionClass:(()=>{
        const value=memory.readU8(address+5);
        return value<4?value:0;
      })(),
      hp:memory.readU32(address+0x10),mp:memory.readU32(address+0x14),
      statusFlags:memory.readU8(address+0x1e),
      nativeModifiers:Array.from(
        {length:6},(_,index)=>memory.readU8(address+0x18+index)
      )
    };
  }

  private waitTicks(ticks:number){
    if(this.automationMode||this.dialogue.skipsPresentation()){
      return Promise.resolve();
    }
    return waitForPlaybackDeadline(
      nativeDeadline(nativePlaybackNowMs(),ticks)
    );
  }

  private storyWait(ticks:number){
    return this.dialogue.skipsPresentation()?Promise.resolve():this.waitTicks(ticks);
  }

  private costsFor(unit:S00UnitView){
    const actors=s00CostActors(this.state);
    const actor=this.costActor(unit);
    return nativeMovementCosts({
      width:this.state.width,height:this.state.height,terrain:this.state.terrain,
      actors,actor,items:itemCategories,terrainTable:terrainMovement,
      classTable:classMovement,occupancy:this.state.occupancy
    });
  }

  /**
   * 0x459487 is a scripted placement transaction, not a player-budget move.
   * It runs the 0x438308 target search with the native full-byte budget before
   * 0x43A956 walks the resulting cost layer. Reusing the player budget here
   * leaves longer scripted entrances at their setup coordinates.
   */
  private scriptedMovementCosts(
    unit:S00UnitView,targetX:number,targetY:number
  ):number[]{
    const width=this.state.width,height=this.state.height;
    const cellCount=width*height;
    const mainMap=new Uint8Array(0x12c0+cellCount);
    const scoreMap=new Uint8Array(0x640+cellCount);
    mainMap.set(Uint8Array.from(this.state.terrain.slice(0,cellCount)),0x640);
    mainMap.set(Uint8Array.from(this.state.occupancy.slice(0,cellCount)),0xc80);
    const origin=this.nativeActorPositionForSlot(unit.slot);
    const actorAddress=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const result=nativeMovementSearch438308({
      width,height,terrain:this.state.terrain,
      actors:s00CostActors(this.state),actor:this.costActor(unit),
      items:itemCategories,terrainTable:terrainMovement,
      classTable:classMovement,budget:0xff,flags:2,
      origin,target:{x:targetX,y:targetY},
      restrictionMode:1,actorFlags:this.state.memory.readU8(actorAddress+0x0d),
      mainMap,scoreMap
    });
    return Array.from(result.costs);
  }

  private costActor(unit:S00UnitView):CostActor{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const equipmentSlots=this.nativeEquipmentSlotsForSlot(unit.slot);
    return {
      slot:unit.slot,
      x:this.state.memory.readU8(address+6),
      y:this.state.memory.readU8(address+7),
      classId:this.nativeCharacterClassForSlot(unit.slot)??0xff,
      statusFlags:this.state.memory.readU8(address+0x1e),
      movementTier:this.state.memory.readU8(address+0x1d),
      equipmentSlots,
      affiliationByte04:this.state.memory.readU8(
        address+4
      )
    };
  }

  private combatActor(unit:S00UnitView):ExchangeActor{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const character=this.nativeCharacterForActor(this.actorRecord(unit));
    const equipmentSlots=this.nativeEquipmentSlotsForSlot(unit.slot);
    const attributes=nativeBattleAttributes(
      Array.from({length:5},(_,index)=>
        character.bytes[0x15+index]??0
      ),
      Array.from({length:5},(_,index)=>
        this.state.memory.readU8(address+0x18+index)
      ),
      equipmentSlots,equipmentAttributes
    );
    const x=this.state.memory.readU8(address+6);
    const y=this.state.memory.readU8(address+7);
    return {
      id:this.unitId(unit),slot:unit.slot,
      unitId:this.nativeActorUnitIdForSlot(unit.slot),x,y,
      hp:this.state.memory.readU32(address+0x10),
      mp:this.state.memory.readU32(address+0x14),
      actorFlags:this.state.memory.readU8(address+0x0d),
      statusFlags:this.state.memory.readU8(address+0x1e),
      attack:attributes.attack,defense:attributes.defense,
      agility:attributes.agility,luck:attributes.luck,
      adaptation:this.nativeTerrainAdaptationAt(unit,x,y),
      nativeLevel:character.bytes[0x2c]??0xff,
      classId:character.bytes[0x2b]??0xff,
      equipmentSlots
    };
  }

  /** Native 0x43B50D inputs marshalled from the same live records as the panel. */
  nativeOrdinaryAttackChanceForUnits(
    attacker:S00UnitView,defender:S00UnitView
  ){
    return nativeOrdinaryAttackChanceInput(
      this.combatActor(attacker),this.combatActor(defender),itemCategories
    );
  }

  private nativeSpiritForUnit(unit:S00UnitView):number{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const character=this.nativeCharacterForActor(this.actorRecord(unit));
    return nativeBattleAttributes(
      Array.from({length:5},(_,index)=>
        character.bytes[0x15+index]??0
      ),
      Array.from({length:5},(_,index)=>
        this.state.memory.readU8(address+0x18+index)
      ),
      this.nativeEquipmentSlotsForSlot(unit.slot),equipmentAttributes
    ).spirit;
  }

  private nativeTerrainAdaptationAt(
    unit:S00UnitView,x:number,y:number
  ):number{
    const memory=this.state.memory;
    const characterRecord=(unitId:number):NativeRecord=>{
      const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
        -memory.base;
      return {bytes:memory.bytes.subarray(
        offset,offset+NATIVE_CHARACTER_SIZE
      )};
    };
    const actorTableRecord=(movementType:number):NativeRecord=>{
      const offset=0x004AE4E0+movementType*0x3c-memory.base;
      return {bytes:memory.bytes.subarray(offset)};
    };
    return nativeActorTerrainAdaptation(
      this.actorRecord(unit),
      {
        x,y,width:this.state.width,height:this.state.height,
        terrain:this.state.terrain
      },
      {characterRecord,actorTableRecord}
    );
  }

  private actorRecord(unit:S00UnitView):NativeRecord{
    const offset=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE-this.state.memory.base;
    return {bytes:this.state.memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
  }

  private nativeEexHealAllHost():NativeEexHealAllHost{
    return {
      actor:slot=>{
        const address=S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE;
        const offset=address-this.state.memory.base;
        if(offset<0||offset+NATIVE_ACTOR_SIZE>this.state.memory.bytes.length){
          throw new RangeError(`Native heal-all actor ${slot} is outside memory`);
        }
        return {bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_ACTOR_SIZE
        )};
      },
      maximumHp:(_slot,actor)=>{
        const character=this.nativeCharacterForActor(actor);
        const slots=Array.from({length:3},(_,slot)=>({
          slot,itemId:character.bytes[0x2e+slot*3]??0xff,
          byte1:character.bytes[0x2f+slot*3]??0xff,
          byte2:character.bytes[0x30+slot*3]??0xff
        }));
        return nativeCharacterMaxHp(
          this.state.memory.readU32(
            NATIVE_CHARACTER_BASE
              +this.nativeActorUnitId(actor)*NATIVE_CHARACTER_SIZE+0x1c
          ),
          nativeEquipmentAttributeTotal(slots,equipmentAttributes,5)
        );
      },
      call:address=>{
        if(address==='453b13'||address==='44a88a'){
          for(const unit of this.state.units){
            const actorAddress=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
            unit.hp=this.state.memory.readU32(actorAddress+0x10);
            unit.actorFlags=this.state.memory.readU8(actorAddress+0x0d);
            unit.statusFlags=this.state.memory.readU8(actorAddress+0x1e);
          }
          this.renderer.refresh();
        }
        return 0;
      }
    };
  }

  private isNativeActorPresent(unit:S00UnitView):boolean{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    return this.state.memory.readU8(address+0x0c)===2
      &&this.state.memory.readU32(address+0x10)>0;
  }

  private createNativeAttackContext(
    attacker:S00UnitView,defender:S00UnitView,generateResults=true
  ){
    const context={bytes:new Uint8Array(0x614)};
    let plusValue=0,hasPlus=false;
    for(const [slot,equipment] of this.nativeEquipmentSlotsForSlot(
      attacker.slot
    ).entries()){
      const item=itemCategories.find(row=>row.id===equipment.itemId);
      if(!item)continue;
      if(slot<2&&item.categoryByte<0x12&&(item.categoryByte&1)===1
        &&item.equipmentEffectCategory===0x2b){
        plusValue=item.secondaryValue;hasPlus=true;
      }else if(slot===2&&item.categoryByte===0x2b){
        plusValue=item.baseValue;hasPlus=true;
      }
    }
    const targetShape=nativeAttackTargetShape(
      this.nativeCharacterClassForSlot(attacker.slot)??0xff,
      hasPlus,plusValue
    );
    nativeInitializeAttackContext(context,attacker.slot,defender.slot,{
      unitIdForSlot:slot=>this.nativeActorUnitIdForSlot(slot),
      classByteForUnit:()=>targetShape,
      defenderPosition:slot=>this.nativeActorPositionForSlot(slot),
      fillTargetList:(attackerSlot,targetSlot,shape,output)=>{
        output[0]=targetSlot;
        if(output.length>1)output[1]=0xff;
        const slots=nativeActorRangeTargetSlots({
          actorSlot:attackerSlot,targetSlot,shape,relation:0,
          occupants:this.state.units.filter(
            unit=>this.isNativeActorPresent(unit)
          ).map(unit=>({
            slot:unit.slot,
            x:this.nativeActorPositionForSlot(unit.slot).x,
            y:this.nativeActorPositionForSlot(unit.slot).y,
            hp:this.nativeActorHpForSlot(unit.slot),
            nativeHidden:(this.state.memory.readU8(
              S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
            )&0x80)!==0,
            affiliationByte04:this.state.memory.readU8(
              S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+4
            )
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
      attackRewardEnabled:slot=>nativeActorClassByte5Empty(
        this.actorRecord(
          this.state.units.find(unit=>unit.slot===slot)??attacker
        )
      ),
      isFriendly:slot=>nativeActorFriendlyByte04({
        bytes:this.state.memory.bytes.subarray(
          S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
          S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
        )
      }),
      selectCurrentUnit:()=>{}
    });
    if(generateResults)this.generateNativeAttackResults(context,attacker,defender);
    return context;
  }

  private generateNativeAttackResults(
    context:{bytes:Uint8Array},
    attacker:S00UnitView,
    defender:S00UnitView,
    runtimeCounter=this.nativeAttackTailCounter
  ){
    const rewardFor=(index:number)=>{
      const rewardSlot=context.bytes[0x10+(index&0xff)];
      const rewardUnit=this.state.units.find(row=>row.slot===rewardSlot)??defender;
      const rewardDamage=(
        context.bytes[0x84+(index&0xff)*4]
        |(context.bytes[0x85+(index&0xff)*4]<<8)
        |(context.bytes[0x86+(index&0xff)*4]<<16)
        |(context.bytes[0x87+(index&0xff)*4]<<24)
      )>>>0;
      return {
        rewardUnit,rewardDamage,
        rewardHp:this.nativeActorHpForSlot(rewardUnit.slot),
        rewardUnitId:this.nativeActorUnitIdForSlot(rewardUnit.slot)
      };
    };
    const memory=this.state.memory;
    const recordAt=(address:number,size:number)=>({bytes:memory.bytes.subarray(
      address-memory.base,address-memory.base+size
    )});
    const characterRecord=(unitId:number)=>recordAt(
      NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE,
      NATIVE_CHARACTER_SIZE
    );
    const actorTable=Array.from({length:0x73},(_,slot)=>recordAt(
      S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,NATIVE_ACTOR_SIZE
    ));
    const itemRecords=Array.from({length:104},(_,index)=>
      this.equipmentTables().itemRecord(index)
    );
    const slotsFor=(record:{bytes:Uint8Array})=>Array.from(
      {length:3},(_,slot)=>({
        slot,itemId:record.bytes[0x2e+slot*3]??0xff,
        byte1:record.bytes[0x2f+slot*3]??0xff,
        byte2:record.bytes[0x30+slot*3]??0xff
      })
    );
    const equipmentRecord=characterRecord(
      this.nativeActorUnitIdForSlot(attacker.slot)
    );
    const rewardCall=(address:string,...args:unknown[]):number=>{
      const slot=Number(args[0]??defender.slot);
      const unit=this.state.units.find(row=>row.slot===slot)??defender;
      if(address==='45f670')return this.nativeActorUnitIdForSlot(unit.slot);
      if(address==='43bc4b'){
        return nativeOrdinaryStrike(
          this.combatActor(attacker),this.combatActor(unit),itemCategories,this.rng,
          (args[3]??0)!==0
        );
      }
      if(address==='472c90')return this.nativeActorHpForSlot(unit.slot);
      if(address==='472840')return this.nativeActorMpForSlot(unit.slot);
      if(address==='407a09'){
        // 0x405E03 passes FUN_45F670(slot), so this leaf receives a unit id
        // while the surrounding generation host calls use actor slots.
        const unitId=Number(args[0]??0)&0xffff;
        const target=this.unitByUnitId(unitId)??unit;
        return this.nativeHasEquipmentCategoryForSlot(
          target.slot,Number(args[2])&255
        )??0;
      }
      if(address==='4065f0'){
        return nativeTripleByte2e(args[0] as {bytes:Uint8Array},Number(args[1]??0));
      }
      if(address==='40681a'){
        return nativeEquipmentClassAttribute(itemRecords,Number(args[0])&255);
      }
      if(address==='4072bd'){
        return nativeEquipmentAttributeSlotScore(
          slotsFor(args[0] as {bytes:Uint8Array}),
          equipmentAttributes as NativeItemAttribute[]
        );
      }
      if(address==='43ff54')return nativeActorClassByte5Empty(args[0] as {bytes:Uint8Array})?1:0;
      return 0;
    };
    const rewardHost={context,actorTable,equipmentRecord,characterRecord,call:rewardCall};
    nativeGenerateAttackResults(context,{
      runtimeCounter,
      chance:percent=>this.rng.chance(percent),
      followupChance:()=>nativeAttackFollowupChance(
        this.combatActor(attacker).luck,this.combatActor(defender).luck,
        nativeHasEquipmentCategory(
          this.nativeEquipmentSlotsForSlot(attacker.slot),
          itemCategories,0x29
        )
      ),
      unitExperienceAward:index=>{
        const {rewardUnit,rewardDamage,rewardHp,rewardUnitId}=rewardFor(index);
        return nativeUnitExperienceAward({
          enabled:(context.bytes[0x600]??0)!==0,
          attackerLevel:this.nativeCharacterLevelForSlot(attacker.slot),
          defenderLevel:this.nativeCharacterLevelForSlot(rewardUnit.slot),
          hpDamage:Math.min(rewardHp,rewardDamage),
          defenderHp:rewardHp,multiplier:10,
          leaderMatch:rewardUnitId===memory.readU16(0x00492f90+0x3d06)
        });
      },
      weaponExperienceAward:index=>nativeWeaponExperienceAwardControl(index,rewardHost),
      armorExperienceAward:index=>nativeArmorExperienceAwardControl(index,rewardHost),
      call:rewardCall
    });
  }

  private async writebackNativeAttack(
    context:{bytes:Uint8Array},
    attacker:S00UnitView,
    defender:S00UnitView
  ){
    const counterPresentations:Array<Promise<boolean>>=[];
    nativeWritebackAttackResults(context,{
      runtimeCounter:0,
      chance:percent=>this.rng.chance(percent),
      call:(address,...args)=>{
        const identity=Number(args[0]??defender.slot)>>>0;
        const unit=(address==='406610'||address==='407a09')
          ?this.unitByUnitId(identity)??defender
          :this.state.units.find(row=>row.slot===identity)??defender;
        if(address==='45f670'){
          return this.nativeActorUnitIdForSlot(identity&0xff);
        }
        if(address==='472c90')return this.nativeActorHpForSlot(unit.slot);
        if(address==='472840')return this.nativeActorMpForSlot(unit.slot);
        if(address==='407a09'){
          return this.nativeHasEquipmentCategoryForSlot(
            unit.slot,Number(args[2])&255
          )??0;
        }
        if(address==='406610'){
          return this.nativeCharacterClassForSlot(unit.slot)??0xff;
        }
        if(address==='4066c0'){
          const actorAddress=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
          unit.statusFlags=(
            this.state.memory.readU8(actorAddress+0x1e)|(args[1]??0)
          )&255;
          this.state.memory.writeU8(actorAddress+0x1e,unit.statusFlags);
          return unit.statusFlags;
        }
        if(address==='406690'){
          const actor=this.actorRecord(unit);
          nativeClearActorFlag0d(actor,Number(args[1]??0)&0xff);
          unit.actorFlags=actor.bytes[0x0d]??unit.actorFlags;
          return unit.actorFlags;
        }
        if(address==='43f6cd'){
          return this.nativeClampHpForSlot(unit.slot,args[2]??0);
        }
        if(address==='43f70e'){
          return this.nativeClampMpForSlot(unit.slot,args[2]??0);
        }
        if(address==='4082d6'){
          this.applyNativeEquipmentExperience(
            unit,args[1]??0,args[2]??0
          );
          return 0;
        }
        if(address==='40db3e')return this.consumableStockCount(args[1]&0xff);
        if(address==='41dc43'){
          counterPresentations.push(this.applyNativeCounterItemWriteback(
            args[1]&0xff,args[2]&0xff,args[3]&0xff,args[4]&0xff
          ));
          return 1;
        }
        if(address==='43ff54'){
          return this.nativeClassByte5EmptyForSlot(unit.slot)??0;
        }
        return 0;
      }
    });
    void attacker;
    await Promise.all(counterPresentations);
  }

  private async runNativeAttackRounds(attacker:S00UnitView,defender:S00UnitView){
    // The attack status path reaches 0x4430E0 before combat text selection,
    // which in turn calls 0x407757 with the attacker's character record.
    this.ensureNativeCharacterNameCache(
      this.nativeActorUnitIdForSlot(attacker.slot)
    );
    let context=this.createNativeAttackContext(attacker,defender,false);
    let iteration=0;
    const combatTrace=(phase:'start'|'result'|'writeback'|'finish')=>{
      if(this.nativeCombatTrace.length>=2048)return;
      const targetSlots:number[]=[];
      const damage:number[]=[];
      for(let index=0;index<0x74;index++){
        const slot=context.bytes[0x10+index];
        if(slot===0xff)break;
        targetSlots.push(slot);
        damage.push(
          context.bytes[0x84+index*4]
          |(context.bytes[0x85+index*4]<<8)
          |(context.bytes[0x86+index*4]<<16)
          |(context.bytes[0x87+index*4]<<24)
        );
      }
      const resultFlag=(
        context.bytes[0x604]|(context.bytes[0x605]<<8)
        |(context.bytes[0x606]<<16)|(context.bytes[0x607]<<24)
      )>>>0;
      this.nativeCombatTrace.push({
        phase,attackerSlot:attacker.slot,defenderSlot:defender.slot,
        targetSlots,damage,resultFlag,rng:this.rng.state,
        attackerHp:this.nativeActorHpForSlot(attacker.slot),
        defenderHp:this.nativeActorHpForSlot(defender.slot),
        attackerDirection:this.nativeActorFacingForSlot(
          attacker.slot
        ).direction,
        defenderDirection:this.nativeActorFacingForSlot(
          defender.slot
        ).direction,
        attackerFlags:this.state.memory.readU8(
          S00_ACTOR_BASE+attacker.slot*NATIVE_ACTOR_SIZE+0x0d
        ),
        defenderFlags:this.state.memory.readU8(
          S00_ACTOR_BASE+defender.slot*NATIVE_ACTOR_SIZE+0x0d
        ),
        runtimeCounter:this.nativeAttackTailCounter
      });
    };
    combatTrace('start');
    await nativeOrdinaryAttackController(attacker.slot,defender.slot,{
      get iteration(){return iteration;},
      set iteration(value:number){
        iteration=value&0xff;
        context.bytes[0x608]=iteration;
      },
      initialize:(_attacker,_defender)=>{
        context=this.createNativeAttackContext(attacker,defender,false);
        context.bytes[0x608]=0;
        iteration=0;
      },
      applyResult:()=>{
        this.generateNativeAttackResults(context,attacker,defender);
        combatTrace('result');
      },
      presentStrike:async()=>{
        const attackerFacing=this.nativeActorFacingForSlot(attacker.slot);
        const defenderFacing=this.nativeActorFacingForSlot(defender.slot);
        const direction=nativeFacingBetween(
          attackerFacing,defenderFacing,false
        );
        this.writeActorDirection(attacker,direction);
        const temporaryDirections=new Map<S00UnitView,number>();
        const attackDirections=new Map<S00UnitView,number>();
        temporaryDirections.set(defender,defenderFacing.direction);
        attackDirections.set(
          defender,nativeFacingBetween(defenderFacing,attackerFacing,false)
        );
        if(!this.automationMode){
          const attackerPosition=this.nativeActorPositionForSlot(attacker.slot);
          const defenderPosition=this.nativeActorPositionForSlot(defender.slot);
          await this.renderer.followActor(
            attackerPosition.x,attackerPosition.y,
            defenderPosition.x,defenderPosition.y
          );
        }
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
        // 0x4044E9 cases 0x0D/0x0E call 0x435829(defender, attacker) for a
        // living target that took neither HP nor MP damage. Unlike the strike
        // prefix at 0x405744, this write is not restored. Keep its final stored
        // direction and class-presentation flag instead of putting the old
        // direction back in the presentation cleanup path.
        const preserveDefenderFacing=
          this.nativeActorHpForSlot(defender.slot)>0
          &&hpDamage===0&&mpDamage===0;
        if(preserveDefenderFacing)temporaryDirections.delete(defender);
        const additionalTargets:Array<{
          unit:S00UnitView;hpDamage:number;mpDamage:number;direction:number;
        }>=[];
        for(let index=1;context.bytes[0x10+index]!==0xff&&index<0x74;index++){
          const slot=context.bytes[0x10+index];
          const unit=this.state.units.find(candidate=>candidate.slot===slot);
          if(!unit)continue;
          const hpOffset=0x84+index*4,mpOffset=0x254+index*4;
          const targetFacing=this.nativeActorFacingForSlot(unit.slot);
          const targetDirection=nativeFacingBetween(
            targetFacing,attackerFacing,false
          );
          if(!temporaryDirections.has(unit))temporaryDirections.set(
            unit,targetFacing.direction
          );
          attackDirections.set(unit,targetDirection);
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
            direction:targetDirection
          });
        }
        try{
          await this.presentNativeAttackText(context,attacker);
          // 0x43AAFB keeps the defender's stored facing unchanged while the
          // battle text is active. Apply the temporary attack-facing writes
          // only when the presentation starts, then restore them below.
          for(const [unit,targetDirection] of attackDirections){
            this.writeActorDirection(unit,targetDirection);
          }
          if(!this.automationMode){
            await this.renderer.playAttack(
              attacker,direction,defender,hpDamage,mpDamage,resultFlag,
              id=>this.sound.playWrapper(id),additionalTargets
            );
            await this.presentNativeAttackDamagePanels(
              context,defender,hpDamage,mpDamage,additionalTargets
            );
          }
          if(preserveDefenderFacing){
            this.refreshNativeActorFacingPresentation(
              defender.slot,attacker.slot
            );
            this.refreshNativeActorFacingPresentation(
              defender.slot,attacker.slot
            );
          }
        }finally{
          for(const [unit,targetDirection] of temporaryDirections){
            this.writeActorDirection(unit,targetDirection);
          }
        }
      },
      writeback:async()=>{
        await this.writebackNativeAttack(context,attacker,defender);
        this.restoreTestArenaHp(defender);
        await this.presentDefeatedAttackTargets(context);
        combatTrace('writeback');
      },
      continueExchange:()=>{
        // 0x406181 reads reaction depth DAT_00492E04. Counterattacks enter
        // 0x4064F1 with depth 1 and must not consume another repeat roll.
        const repeat=nativeDecideAttackRepeat(context,{
          runtimeMode:this.nativeAttackTailCounter,
          repeatPercent:()=>nativeAttackRepeatChance(
            this.combatActor(attacker).agility,
            this.combatActor(defender).agility
          ),
          chance:percent=>this.rng.chance(percent)
        });
        return Boolean(repeat&&context.bytes[0x608]<1);
      },
      presentResults:()=>this.presentNativeAttackResults(context,attacker),
      finish:async()=>{
        await this.runNativeAttackTail(context,attacker,defender);
        combatTrace('finish');
      }
    });
  }

  private async presentNativeAttackResults(
    context:{bytes:Uint8Array},attacker:S00UnitView
  ):Promise<void>{
    let resource:(()=>Promise<void>)|undefined;
    nativePresentAttackResults(context,{
      call:(address,...args)=>{
        if(address==='450984'){
          const unit=this.state.units.find(candidate=>
            candidate.slot===(args[0]&0xff)
          )??attacker;
          const actor=this.actorRecord(unit);
          const characterAddress=this.nativeCharacterAddressForUnit(unit);
          const currentHp=nativeWindowDword10(actor);
          const currentMp=nativeWindowDword14(actor);
          const metrics=this.renderer.nativeViewMetrics();
          const projection=new Uint8Array(0x20);
          const data=new DataView(projection.buffer);
          data.setUint32(4,metrics.cameraX,true);
          data.setUint32(8,metrics.cameraY,true);
          data.setUint32(14,metrics.battlefieldWidth,true);
          data.setUint32(18,metrics.battlefieldHeight,true);
          const battleRecords=Array.from({length:0x73},(_,slot)=>({
            bytes:this.state.memory.bytes.subarray(
              S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
              S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
            )
          }));
          const frame=nativeProjectBattleViewportCoordinate(
            actor.bytes[6]!|(actor.bytes[7]!<<8),4,3,unit.slot,
            {bytes:projection},{objectRecord:id=>battleRecords[id]}
          );
          if(!this.automationMode&&!this.dialogue.skipsPresentation()){
            resource=()=>this.renderer.showNativeTargetResource(unit,{
              branch:nativeActorClassByte5Empty(actor)?'detail':'compact',
              hpChange:Number(args[2]??0)|0,mpChange:Number(args[3]??0)|0,
              statusChange:Number(args[4]??0)>>>0,
              itemGrowth0:Number(args[5]??0)>>>0,itemGrowth1:0,
              finalFlag:Number(args[7]??0)>>>0,
              zeroMode:Number(args[6]??0)>>>0,
              currentHp,currentMp,
              currentStatus:this.state.memory.readU8(characterAddress+0x2d),
              frameCellX:frame&0xff,frameCellY:(frame>>>8)&0xff,
              objectSelector:Number(args[1]??0xff)&0xff
            }).then(()=>undefined);
          }
          return 0;
        }
        if(address==='406650')return this.state.memory.readU8(
          (args[0]>>>0)+0x2d
        );
        if(address==='408950'){
          this.applyNativeUnitGrowth(attacker,Number(args[1]??0)>>>0);
          return 0;
        }
        if(address==='4082d6'){
          this.applyNativeEquipmentExperience(
            attacker,Number(args[1]??0)&0xff,Number(args[2]??0)>>>0
          );
          return 0;
        }
        return 0;
      }
    });
    if(resource)await resource();
  }

  private async nativeMessageBytes():Promise<Uint8Array>{
    if(this.nativeMessageData)return this.nativeMessageData;
    this.nativeMessageDataLoad??=loadBinaryResource(
      '/assets/native-extracted/runtime-game/Imsg.e5'
    ).then(bytes=>{
      if(!bytes)throw new Error('Native IMSG load failed');
      return bytes;
    });
    return this.nativeMessageData=await this.nativeMessageDataLoad;
  }

  private async nativeSvcmnData():Promise<Uint8Array>{
    if(this.nativeSvcmn)return this.nativeSvcmn;
    this.nativeSvcmnLoad??=(async()=>{
      try{
        const stored=localStorage.getItem('caocaozhuan.native-svcmn');
        if(stored){
          const bytes=Uint8Array.from(
            atob(stored),character=>character.charCodeAt(0)
          );
          if(bytes.length===0x6c)return bytes;
        }
      }catch{}
      const bytes=await loadBinaryResource(
        '/assets/native-extracted/runtime-game/Svcmn.e5s'
      );
      if(!bytes)throw new Error('SVCMN.E5S load failed');
      return bytes.slice(0,0x6c);
    })();
    this.nativeSvcmn=await this.nativeSvcmnLoad;
    return this.nativeSvcmn;
  }

  private async applyNativeSceneOption(value:number):Promise<boolean>{
    const bytes=await this.nativeSvcmnData();
    if((value&255)<3){
      nativeWriteSvcmnByte(value&255,1,{
        loadSvcmn:()=>bytes,
        writeSvcmn:(offset,written)=>{
          bytes.set(written,offset);
          try{
            localStorage.setItem('caocaozhuan.native-svcmn',btoa(
              Array.from(bytes,byte=>String.fromCharCode(byte)).join('')
            ));
          }catch{}
        }
      });
    }
    const mediaCalls:Array<{mode:number;arguments:number[]}>= [];
    nativeResetEffectPresentation42b7c6(value&255,{
      call:(address,...args)=>{
        if(address==='41f862')mediaCalls.push({
          mode:Number(args[0])&0xff,
          arguments:args.map(argument=>Number(argument)|0)
        });
        return 0;
      }
    });
    for(const media of mediaCalls){
      await this.renderer.playNativeMedia(media.mode,media.arguments);
    }
    const mediaModes=mediaCalls.map(media=>media.mode);
    this.nativeSceneOptionTrace={
      value:value&0xffff,mediaModes,
      rendererMedia:this.renderer.nativeMediaState()
    };
    this.renderer.refresh();
    this.onChange();
    return true;
  }

  nativeSceneOptionState(){
    const trace=this.nativeSceneOptionTrace;
    return trace?{
      ...trace,mediaModes:[...trace.mediaModes],
      rendererMedia:trace.rendererMedia?{...trace.rendererMedia}:undefined
    }:undefined;
  }

  private async applyNativeUiParameter(value:number):Promise<void>{
    this.nativeUiParameter=value&0xffff;
    const mediaCalls:Array<{mode:number;arguments:number[]}>= [];
    nativeTeardownEffectPresentation42f754(value,{
      modeFlag:1,
      call:(address,...args)=>{
        if(address==='41f862')mediaCalls.push({
          mode:Number(args[0])&0xff,
          arguments:args.map(argument=>Number(argument)|0)
        });
        return 0;
      }
    });
    for(const media of mediaCalls){
      await this.renderer.playNativeMedia(media.mode,media.arguments);
    }
    const mediaModes=mediaCalls.map(media=>media.mode);
    this.nativeUiParameterTrace={
      value:value&0xffff,mediaModes,
      rendererMedia:this.renderer.nativeMediaState()
    };
    this.renderer.refresh();
    this.onChange();
  }

  nativeUiParameterState(){
    const trace=this.nativeUiParameterTrace;
    return trace?{
      ...trace,mediaModes:[...trace.mediaModes],
      rendererMedia:trace.rendererMedia?{...trace.rendererMedia}:undefined
    }:undefined;
  }

  nativeBattleSaveLoadState(){
    const trace=this.nativeBattleSaveLoadTrace;
    return trace?{...trace}:undefined;
  }

  /** Present one 0x450984 target-resource result with the live actor branch. */
  private async presentNativeDamageResource(
    unit:S00UnitView,hpDamage:number,mpDamage:number,holdTicks:number,
    itemGrowth1=0,objectSelector=unit.slot
  ):Promise<boolean>{
    // 0x405889 calls 0x450984 even when only its seventh argument (equipment
    // growth) is nonzero. The native outer guard only skips when every change
    // argument is zero.
    if(hpDamage===0&&mpDamage===0&&(itemGrowth1>>>0)===0)return false;
    const actor=this.actorRecord(unit);
    const position=this.nativeActorPositionForSlot(unit.slot);
    return this.renderer.showNativeTargetResource(unit,{
      branch:nativeActorClassByte5Empty(actor)?'detail':'compact',
      hpChange:hpDamage,mpChange:mpDamage,statusChange:0,
      itemGrowth0:0,itemGrowth1:itemGrowth1>>>0,
      finalFlag:holdTicks>=8?1:0,zeroMode:0,
      currentHp:this.nativeActorHpForSlot(unit.slot),
      currentMp:this.nativeActorMpForSlot(unit.slot),
      currentStatus:this.state.memory.readU8(
        this.nativeCharacterAddressForUnit(unit)+0x2d
      ),
      frameCellX:position.x,frameCellY:position.y,
      objectSelector:objectSelector&0xff
    });
  }

  /**
   * 0x405889 iterates the complete native target list and calls 0x450984 for
   * every damaged slot. Target index zero is the primary defender; the rest
   * remain in target-list order. The final 0x450984 argument selects the
   * native four/eight-tick hold.
   */
  private async presentNativeAttackDamagePanels(
    context:{bytes:Uint8Array},defender:S00UnitView,
    hpDamage:number,mpDamage:number,
    additionalTargets:ReadonlyArray<{
      unit:S00UnitView;hpDamage:number;mpDamage:number;direction:number;
    }>
  ):Promise<void>{
    const holdTicks=(context.bytes[0x424]??0)===0?8:4;
    const objectSelector=context.bytes[0]??0xff;
    const growthAt=(index:number)=>{
      const offset=0x430+index*4;
      return (
        context.bytes[offset]|(context.bytes[offset+1]<<8)|
        (context.bytes[offset+2]<<16)|(context.bytes[offset+3]<<24)
      )>>>0;
    };
    await this.presentNativeDamageResource(
      defender,hpDamage,mpDamage,holdTicks,growthAt(0),objectSelector
    );
    for(let index=0;index<additionalTargets.length;index++){
      const target=additionalTargets[index]!;
      await this.presentNativeDamageResource(
        target.unit,target.hpDamage,target.mpDamage,holdTicks,
        growthAt(index+1),objectSelector
      );
    }
  }

  /**
   * 0x405744 conditional combat phrase. A critical result consumes the native
   * 25% gate first; only a hit then builds the fixed IMSG phrase through
   * 0x40C02F and presents it through 0x45965D before 0x4044E9 runs.
   */
  private async presentNativeRetirementActionText(
    unit:S00UnitView
  ):Promise<void>{
    const unitId=this.nativeActorUnitIdForSlot(unit.slot);
    if(unitId>=0x1a)return;
    const messages=await this.nativeMessageBytes();
    const output=new Uint8Array(204);
    const battleRecords=Array.from({length:0x73},(_,slot)=>({
      bytes:this.state.memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
      )
    }));
    await nativeRefreshUnitActionTextById(unitId,{
      actionTextBuffer:output,battleRecords,
      call:async(address,...args)=>{
        if(address==='40c00d'){
          nativeCopyStrategyMessageBlock(output,unitId,{
            messageBlock:index=>{
              const offset=index*200;
              return messages.subarray(offset,offset+200);
            }
          });
          return 0;
        }
        if(address==='45503f'){
          const position=this.nativeActorPositionForSlot(unit.slot);
          await this.renderer.followActor(
            position.x,position.y,
            Number(args[1]??position.x),Number(args[2]??position.y)
          );
          return 0;
        }
        if(address==='42d5f1'){
          const text=args[0] instanceof Uint8Array?args[0]:output;
          const renderedText=decodeEexText(text);
          this.nativeTextRendererCallTrace.push({
            unitId,text:renderedText,source:'unit-action-text'
          });
          await this.renderer.showNativeBattleText(unit,renderedText);
          return 1;
        }
        if(address==='43fcc9'){
          this.renderer.refresh();
          return 1;
        }
        return 0;
      }
    });
  }

  private async presentNativeAttackText(
    context:{bytes:Uint8Array},attacker:S00UnitView
  ):Promise<void>{
    const resultFlag=(
      context.bytes[0x604]|(context.bytes[0x605]<<8)|
      (context.bytes[0x606]<<16)|(context.bytes[0x607]<<24)
    )>>>0;
    if(resultFlag===0||!this.rng.chance(0x19))return;
    const messages=await this.nativeMessageBytes();
    const output=new Uint8Array(204);
    const attackerUnitId=this.nativeActorUnitIdForSlot(attacker.slot);
    const characterOffset=NATIVE_CHARACTER_BASE
      +attackerUnitId*NATIVE_CHARACTER_SIZE-this.state.memory.base;
    nativeMessageTemplate40c02f(
      output,attackerUnitId,this.rng,{
        messageBlock:index=>{
          const offset=index*200;
          return messages.subarray(offset,offset+200);
        },
        itemDefinition:()=>({
          bytes:this.state.memory.bytes.subarray(
            characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
          )
        })
      }
    );
    const battleRecords=Array.from({length:0x73},(_,slot)=>({
      bytes:this.state.memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-this.state.memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-this.state.memory.base
      )
    }));
    await nativeRefreshUnitActionText(output,attackerUnitId,{
      battleRecords,
      call:async(address,...args)=>{
        if(address==='45503f'){
          const attackerPosition=this.nativeActorPositionForSlot(attacker.slot);
          await this.renderer.followActor(
            attackerPosition.x,attackerPosition.y,
            Number(args[1]??attackerPosition.x),
            Number(args[2]??attackerPosition.y)
          );
          return 0;
        }
        if(address==='42d5f1'){
          const text=args[0] instanceof Uint8Array?args[0]:output;
          const renderedText=decodeEexText(text);
          this.nativeTextRendererCallTrace.push({
            unitId:attackerUnitId,text:renderedText,source:'unit-action-text'
          });
          await this.renderer.showNativeBattleText(
            attacker,renderedText
          );
          return 1;
        }
        if(address==='43fcc9'){
          this.renderer.refresh();
          return 1;
        }
        return 0;
      }
    });
  }

  private async runNativeAttackTail(
    context:{bytes:Uint8Array},attacker:S00UnitView,defender:S00UnitView
  ){
    const session=this;
    await nativeRunAttackTail(context,{
      get runtimeCounter(){return session.nativeAttackTailCounter;},
      set runtimeCounter(value:number){session.nativeAttackTailCounter=value;},
      actorPosition:(slot)=>{
        return this.nativeActorPositionForSlot(slot);
      },
      attackRange:(slot)=>{
        const unit=this.state.units.find(candidate=>candidate.slot===slot);
        return unit
          ?nativeAttackRange(this.costActor(unit),itemCategories,classRanges)
          :0xff;
      },
      storeTargetSlot:(slot)=>{
        this.state.memory.writeU8(0x004b2c28,slot&0xff);
      },
      call:(address,...args)=>{
        if(address==='45f670'){
          return this.nativeActorUnitIdForSlot(Number(args[0])&255);
        }
        if(address==='407a09'){
          const unit=this.unitByUnitId(args[0]&0xffff);
          const result=unit?this.nativeHasEquipmentCategoryForSlot(
            unit.slot,Number(args[2])&255
          )??0:0;
          if(this.nativeAttackTailDiagnostics.length<512){
            this.nativeAttackTailDiagnostics.push({address,args,result});
          }
          return result;
        }
        if(address==='472c90'){
          const result=this.nativeActorHpForSlot(Number(args[0])&0xff);
          if(this.nativeAttackTailDiagnostics.length<512){
            this.nativeAttackTailDiagnostics.push({address,args,result});
          }
          return result;
        }
        if(address==='4066e0'){
          const result=this.nativeActorStatusMaskForSlot(
            Number(args[0])&0xff,Number(args[1])&0xff
          );
          if(this.nativeAttackTailDiagnostics.length<512){
            this.nativeAttackTailDiagnostics.push({address,args,result});
          }
          return result;
        }
        if(address==='436586'){
          const counterUnit=this.state.units.find(
            candidate=>candidate.slot===(args[0]&255)
          );
          if(!counterUnit)return 0xff;
          const packed=args[1]&0xffff;
          const occupants=this.state.units.filter(candidate=>
            this.isNativeActorPresent(candidate)
          ).map(candidate=>{
            const record=this.actorRecord(candidate);
            return {
              slot:candidate.slot,
              x:record.bytes[6]??0,y:record.bytes[7]??0,
              hp:this.nativeActorHpForSlot(candidate.slot),
              nativeHidden:((record.bytes[0x0d]??0)&0x80)!==0,
              affiliationByte04:record.bytes[4]??0
            };
          });
          const candidates=nativeShapeTargetSlots(
            args[0]&255,{x:packed&0xff,y:(packed>>>8)&0xff},
            args[2]&255,args[3]&255,Boolean(args[4]&255),
            occupants,this.state.width,this.state.height,
            this.state.occupancy
          );
          const result=nativePreferredShapeTarget(
            candidates,context.bytes[0]
          );
          if(this.nativeAttackTailDiagnostics.length<512){
            this.nativeAttackTailDiagnostics.push({address,args,result});
          }
          return result;
        }
        if(address==='435829'){
          this.refreshNativeActorFacingPresentation(
            args[0]&255,args[1]&255,true
          );
          return 0;
        }
        return 0;
      },
      nativeRunAttack4064f1:async(_context,defenderSlot,attackerSlot)=>{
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
      if(!unit||this.nativeActorHpForSlot(unit.slot)!==0)continue;
      await this.presentNativeUnitRetirement(unit);
    }
  }

  private async presentNativeUnitRetirement(
    unit:S00UnitView,param1=0,param2=0
  ){
    const plan=nativeUnitRetirementPlan(
      param1,param2,this.nativeActorUnitIdForSlot(unit.slot)
    );
    const actorAddress=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const unitId=this.nativeActorUnitIdForSlot(unit.slot);
    if(
      param1===0
      &&this.state.memory.readU32(actorAddress+0x20)!==0
      &&unitId!==0
      &&this.state.memory.readU8(actorAddress+5)===0
    ){
      await this.presentNativeRetirementActionText(unit);
    }
    const position=this.nativeActorPositionForSlot(unit.slot);
    if(plan.mode===2){
      this.renderer.centerCameraOnCell(position.x,position.y);
    }else{
      const metrics=this.renderer.nativeViewMetrics();
      const camera={
        x:metrics.cameraX,y:metrics.cameraY,
        width:metrics.battlefieldWidth,height:metrics.battlefieldHeight
      };
      const steps=nativeCameraFocusActor(
        camera,position.x,position.y,0,this.state.width,this.state.height
      );
      for(const step of steps){
        await this.renderer.showNativeCameraStep(step.x,step.y);
      }
    }
    if(plan.sound!==undefined)this.sound.playWrapper(plan.sound);
    await this.renderer.playUnitRemoval(
      unit,plan.mode,id=>this.sound.playWrapper(id)
    );
    const retired=this.applyNativeUnitRetirementState(unit,param1,param2);
    if(retired){
      // The vanish animation finishes before the terminal status write. Redraw
      // the battlefield once after that write so the actor layer cannot remain
      // visible until an unrelated later refresh.
      this.renderer.refresh();
      this.renderer.refreshNativeSmallMap();
      this.renderer.refreshNativeRosterAfterRetirement(unitId);
    }
    return retired;
  }

  private applyNativeUnitRetirementState(
    unit:S00UnitView,param1=0,param2=0
  ):boolean{
    return this.applyNativeActorRetirementState(
      unit.slot,param1,param2,unit
    );
  }

  private applyNativeActorRetirementState(
    slot:number,param1=0,param2=0,unit?:S00UnitView
  ):boolean{
    const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
    // 0x441744 executes only when 0x418C90(actor) is exactly 2.
    if(this.state.memory.readU8(address+0x0c)!==2)return false;
    const offset=address-this.state.memory.base;
    const tableOffset=S00_ACTOR_BASE-this.state.memory.base;
    const battleRecords=Array.from({length:0x73},(_,actorSlot)=>({
      bytes:this.state.memory.bytes.subarray(
        tableOffset+actorSlot*NATIVE_ACTOR_SIZE,
        tableOffset+(actorSlot+1)*NATIVE_ACTOR_SIZE
      )
    }));
    const plan=nativeUnitRetirementPlan(
      param1,param2,this.nativeActorUnitIdForSlot(slot),battleRecords,
      this.state.memory.readU8(address+0x04)
    );
    this.state.memory.writeU8(address+0x0c,plan.statusClass);
    this.state.memory.writeU8(address+0x1e,plan.statusFlags);
    // 0x441744's terminal roster check calls 0x41A190(unitId); when the
    // character byte +0x2A is zero, 0x4327C0/+0x47FAB5/+0x443100 increments
    // its +0x29 counter by one with a 0xFF cap.
    const unitId=this.nativeActorUnitIdForSlot(slot);
    const characterAddress=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
    if(this.state.memory.readU8(characterAddress+0x2a)===0){
      const counter=this.state.memory.readU8(characterAddress+0x29);
      this.state.memory.writeU8(
        characterAddress+0x29,Math.min(0xff,counter+1)
      );
    }
    // 0x441744 ends with 0x43FD34(this,0). The registered controller checks
    // the existing mirror bit, runs both native class-layer render sinks and
    // clears bit 0x08 in native order.
    nativeRefreshBattleActorClassPresentation({
      bytes:this.state.memory.bytes.subarray(
        offset,offset+NATIVE_ACTOR_SIZE
      )
    },0,{renderClassLayer:()=>{}});
    for(const reset of plan.actorByte08ModeResets??[]){
      reset.actor.bytes[0x08]=reset.byte08;
      reset.actor.bytes[0x0e]=reset.byte0e;
    }
    if(unit){
      unit.actorFlags=this.state.memory.readU8(address+0x0d);
      unit.statusFlags=0;
      unit.hidden=true;
    }
    const position=this.nativeActorPositionForSlot(slot);
    const occupancyIndex=position.y*this.state.width+position.x;
    // 0x442AE4 -> 0x435900 writes 0xFF to the map cell at actor +0x06/+0x07;
    // it does not require the current occupant byte to equal this slot.
    this.state.occupancy[occupancyIndex]=0xff;
    return true;
  }

  /**
   * 0x441744 always ends a successful retirement with 0x43FD34(actor,0).
   * Once the actor is status 3, that mirrored-presentation bit must remain
   * clear even if an asynchronous combat record commits stale flags later.
   */
  private enforceNativeRetiredActorFlagState():void{
    for(const unit of this.state.units){
      const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      if(this.state.memory.readU8(address+0x0c)!==3)continue;
      nativeClearActorFlag0d(this.actorRecord(unit),8);
      unit.actorFlags=this.state.memory.readU8(address+0x0d);
      unit.hidden=true;
    }
  }

  private unitId(unit:S00UnitView){return `slot-${unit.slot}`;}
  private nativeSameSide(first:S00UnitView,second:S00UnitView){
    return (
      this.state.memory.readU8(S00_ACTOR_BASE+first.slot*NATIVE_ACTOR_SIZE+4)<0x23
    )===(
      this.state.memory.readU8(S00_ACTOR_BASE+second.slot*NATIVE_ACTOR_SIZE+4)<0x23
    );
  }
  private nativeManualControllable(unit:S00UnitView):boolean{
    return this.isNativeActorPresent(unit)
      &&this.state.memory.readU8(
        S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+4
      )<0x23;
  }
  private nativeActorActed(unit:S00UnitView):boolean{
    return (this.state.memory.readU8(
      S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
    )&2)!==0;
  }
  private areHostile(unit:S00UnitView){
    return this.selected!==undefined&&!this.nativeSameSide(unit,this.selected);
  }

  private attackTargetsFor(unit:S00UnitView){
    const range=nativeAttackRange(this.costActor(unit),itemCategories,classRanges);
    return this.state.units.filter(target=>
      this.isNativeActorPresent(target)&&!this.nativeSameSide(unit,target)
      &&nativeInAttackRange(
        this.costActor(unit),this.costActor(target),range,targetShapes.shapes
      ));
  }

  private attackRangeOverlay(unit:S00UnitView){
    const range=nativeAttackRange(this.costActor(unit),itemCategories,classRanges);
    if(range===255)return new Array(this.state.width*this.state.height).fill(255);
    return this.rangeOverlay(unit,range,false);
  }

  private showUnitSelection(
    unit:S00UnitView,controller:'manual'|'ai'='manual'
  ):void{
    const position=this.nativeActorPositionForSlot(unit.slot);
    unit.x=position.x;
    unit.y=position.y;
    if(controller==='ai'&&this.isNativeActorPresent(unit)){
      this.reach=this.costsFor(unit);
      this.renderer.setSelection(
        unit,this.attackRangeOverlay(unit),'attack',this.reach,0,1
      );
      return;
    }
    if(this.nativeManualControllable(unit)){
      this.reach=this.costsFor(unit);
      const actorRecord=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
      const attackMode=this.state.memory.readU8(
        actorRecord+0x0e
      );
      // 0x43D538 sets +0x68 for the normal manual branch and +0x64 for
      // class-7/status-byte-5 selections. 0x45218F consumes those fields.
      const manual=this.state.memory.readU8(actorRecord+5)!==0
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
    const position=this.nativeActorPositionForSlot(unit.slot);
    const cursor=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
    nativePrepareStrategyCursor({
      bytes:cursor,width:this.state.width,height:this.state.height,
      viewBytes:this.renderer.nativeBattlefieldRangeViewBytes(),
      mode:shape,origin:position.x|(position.y<<8),includeOrigin
    });
    const overlay=new Array<number>(this.state.width*this.state.height).fill(255);
    const cellCount=this.state.width*this.state.height;
    for(let index=0;index<cellCount;index++)overlay[index]=cursor[index]?1:255;
    return overlay;
  }

  private strategyTargetInRange(
    unit:S00UnitView,shape:number,includeOrigin:boolean,x:number,y:number
  ):boolean{
    const position=this.nativeActorPositionForSlot(unit.slot);
    if(x<0||y<0||x>=this.state.width||y>=this.state.height)return false;
    const cursor=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
    nativePrepareStrategyCursor({
      bytes:cursor,width:this.state.width,height:this.state.height,
      viewBytes:this.renderer.nativeBattlefieldRangeViewBytes(),
      mode:shape,origin:position.x|(position.y<<8),includeOrigin
    });
    return cursor[y*this.state.width+x]!==0;
  }

  private rangeOverlay(unit:S00UnitView,shape:number,includeOrigin:boolean){
    const position=this.nativeActorPositionForSlot(unit.slot);
    const overlay=new Array<number>(this.state.width*this.state.height).fill(255);
    for(const cell of nativeRangeCells(
      {x:position.x,y:position.y},shape,includeOrigin,
      this.state.width,this.state.height
    )){
      overlay[cell]=1;
    }
    return overlay;
  }

  private itemTargetInRange(
    owner:S00UnitView,x:number,y:number
  ):boolean{
    const position=this.nativeActorPositionForSlot(owner.slot);
    const index=y*this.state.width+x;
    return nativeRangeCells(
      {x:position.x,y:position.y},1,true,
      this.state.width,this.state.height
    ).includes(index);
  }

  /** Execute the opcode-85 0x41591C -> 0x4591A1 placement transaction. */
  async placeNativeActor(
    unitId:number,x:number,y:number,direction:number,frame?:number
  ):Promise<void>{
    const memory=this.state.memory;
    let actorAddress:number|undefined;
    for(let slot=0;slot<0x73;slot++){
      const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
      if(memory.readU16(address)===unitId){
        actorAddress=address;
        break;
      }
    }
    const trace:typeof this.actorPlacementTrace[number]={
      unitId,x,y,direction,
      ...(frame===undefined?{}:{frame}),
      beforeStatus:actorAddress===undefined
        ?undefined:memory.readU8(actorAddress+0x0c),
      result:-1,calls:[],slices:[]
    };
    if(this.actorPlacementTrace.length<8192){
      this.actorPlacementTrace.push(trace);
    }
    const unit=this.unitByUnitId(unitId);
    if(unit){
      await this.renderer.prepareNativeUnitSpecial(
        this.nativeUnitArtForActor(this.actorRecord(unit))
      );
    }
    trace.result=await nativePlaceBattleUnit4591a1(
      unitId,x,y,direction,this.nativeUnitPlacementHost(
        unitId,trace.calls,trace.slices
        ,frame
      )
    );
    if(actorAddress!==undefined){
      trace.afterStatus=memory.readU8(actorAddress+0x0c);
    }
    if(unit&&actorAddress!==undefined){
      const actor=this.actorRecord(unit);
      unit.x=actor.bytes[6]??unit.x;
      unit.y=actor.bytes[7]??unit.y;
      unit.direction=(actor.bytes[0x0f]??unit.direction)&3;
      unit.actorFlags=actor.bytes[0x0d]??unit.actorFlags;
      unit.hidden=actor.bytes[0x0c]!==2;
    }
    this.renderer.refresh();
    this.onChange();
  }

  /**
   * Host sinks for 0x4591A1. Actor lookup, config selection, flag rewriting,
   * branch choice, slice schedule and roster-removal order stay in the
   * registered native function; this adapter supplies records and surfaces.
   */
  private nativeUnitPlacementHost(
    unitId:number,calls:string[],
    slices:Array<{
      slice:number;frame:number;inputHash:number;hash:number;nonzero:number;
      rgbaHash:number;rgbaNonzero:number;
      backgroundHash:number;composedHash:number;expectedComposedHash:number;
    }>,frameOverride?:number
  ):NativeActorPlacementHost{
    const memory=this.state.memory;
    const recordAt=(address:number,length:number)=>({
      bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+length
      )
    });
    const battleRecords=Array.from({length:0x73},(_,slot)=>
      recordAt(S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,NATIVE_ACTOR_SIZE)
    );
    const characterRecord=(index:number)=>recordAt(
      NATIVE_CHARACTER_BASE+(index&0x1ff)*NATIVE_CHARACTER_SIZE,
      NATIVE_CHARACTER_SIZE
    );
    const viewBytes=this.nativeBattleViewBytes();
    const view={
      bytes:viewBytes,x:0,y:0,width:this.state.width,height:this.state.height,
      cellWidth:memory.readU32(0x004b4250+0x14),
      cellHeight:memory.readU32(0x004b4250+0x18)
    };
    const positionHost=this.nativeBattleActorPlacementHost();
    const tracedSound=Object.create(this.sound) as NativeSoundState;
    tracedSound.play=(id:number,mode:number,retry=0)=>{
      calls.push('47467a');
      return this.sound.play(id,mode,retry);
    };
    tracedSound.playWrapper=(id:number,force=false)=>{
      calls.push('47467a');
      return this.sound.playWrapper(id,force);
    };
    let recordedCameraCenter=false;
    let placementSlice=4;
    let timerValue=0;
    const tracedTimer=new Proxy({value:0},{
      get:(_target,property)=>property==='value'?timerValue:undefined,
      set:(_target,property,value)=>{
        if(property==='value'){
          calls.push('403340');
          timerValue=Number(value)>>>0;
          return true;
        }
        return false;
      }
    });
    const initializationHost={
      ...positionHost,
      characterRecord,
      runtimeConfig:()=>recordAt(NATIVE_RUNTIME_MODE_BASE,16),
      classGrowthTable:()=>
        recordAt(
          NATIVE_CLASS_GROWTH_BASE,
          0x35*NATIVE_CLASS_GROWTH_RECORD_SIZE
        ).bytes,
      equipmentItems:()=>equipmentAttributes as NativeItemAttribute[],
      showInvalidActorClass:()=>{}
    };
    let now=0;
    return {
      battleRecords,
      configRecord:(pointer:number)=>{
        const slot=Math.trunc(
          (pointer-(0x00492f90+0x2044))/0x40
        );
        const records=this.nativeScenarioSetupRecords();
        const record=records[slot];
        if(!record)throw new RangeError(
          `Native scenario config slot ${slot} is missing`
        );
        return record;
      },
      view,mapWidth:this.state.width,mapHeight:this.state.height,
      sound:tracedSound,
      resource:()=>new Uint8Array(0x1000),
      timer:tracedTimer,nowMs:()=>(now+=10),
      pump:()=>{calls.push('42c4e0');},
      beginDrawing:()=>{},endDrawing:()=>{},
      tileAt:()=>{calls.push('4036f9');return 0;},drawTile:()=>{},
      drawCells:(x,y,width,height)=>
        this.renderer.refreshNativeBattlefieldCells(x,y,width,height),
      showCameraStep:step=>{
        if(!recordedCameraCenter){
          recordedCameraCenter=true;
          calls.push('45503f');
        }
        this.renderer.centerCameraOnCell(step.x,step.y);
      },
      removeFromRoster:()=>{
        calls.push('479a01');
        this.renderer.refresh();
      },
      call:(address:string,...args:unknown[]):number=>{
        if(address==='4573c1'){
          return nativeActorTransitionEligibility4573c1(
            args[0] as NativeRecord,{characterRecord}
          );
        }
        if(address==='44274c'){
          nativeInitializeBattleActor(
            args[0] as NativeRecord,Number(args[1])>>>0,Number(args[2])>>>0,
            Number(args[3])&0xff,Number(args[4])&0xff,initializationHost
          );
          const unit=this.unitByUnitId(unitId);
          if(unit){
            const actor=this.actorRecord(unit);
            unit.x=actor.bytes[6]??unit.x;
            unit.y=actor.bytes[7]??unit.y;
            unit.direction=(actor.bytes[0x0f]??unit.direction)&3;
            unit.actorFlags=actor.bytes[0x0d]??unit.actorFlags;
            unit.hidden=actor.bytes[0x0c]!==2;
          }
          return 1;
        }
        if(address==='45137c'){
          calls.push('45137c');
          const unit=this.unitByUnitId(unitId);
          if(unit){
            const trace=this.renderer.drawNativeUnitPlacementFrame(
              unit,placementSlice,Number(args[0])>>>0,Number(args[1])>>>0
              ,frameOverride
            );
            if(trace)slices.push(trace);
          }
          placementSlice=Math.min(0x30,placementSlice+4);
          return 1;
        }
        if(address==='44a88a'){
          calls.push('44a88a');
          this.renderer.refresh();
          return 1;
        }
        if([
          '41e5db','41e5f6','47fd13','47fcfd','403340','42c4e0'
        ].includes(address))calls.push(address);
        if([
          '43e572','47fd13','47fcfd','41e5db','41e5f6'
        ].includes(address))return 0;
        return 0;
      }
    };
  }

  private nativeBattleActorPlacementHost(){
    const memory=this.state.memory;
    const battleRecords=Array.from({length:0x73},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const characterRecord=(unitId:number):NativeRecord=>{
      const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
        -memory.base;
      return {bytes:memory.bytes.subarray(
        offset,offset+NATIVE_CHARACTER_SIZE
      )};
    };
    const viewBytes=this.nativeBattleViewBytes();
    const view={
      bytes:viewBytes,
      x:0,y:0,width:this.state.width,height:this.state.height,
      cellWidth:memory.readU32(0x004b4250+0x14),
      cellHeight:memory.readU32(0x004b4250+0x18)
    };
    const positionHost={
      width:this.state.width,height:this.state.height,
      occupancy:this.state.occupancy,terrain:this.state.terrain,
      movementTable:NATIVE_TERRAIN_MOVEMENT,battleRecords,characterRecord,
      battleView:()=>view,
      renderClassLayer:()=>{},
      drawCells:()=>{},
      validateMove:()=>true,
      battlefieldWidth:()=>this.state.width,
      battlefieldHeight:()=>this.state.height,
      waitTicks:(ticks:number)=>this.waitTicks(ticks)
    };
    let scriptedTarget:{x:number;y:number}|undefined;
    return {
      get scriptedTarget(){return scriptedTarget;},
      ...positionHost,
      actorBySlot:(slot:number)=>{
        const record=battleRecords[slot&0xff];
        return record?{
          slot:slot&0xff,x:record.bytes[6]!,y:record.bytes[7]!,
          direction:record.bytes[0x0f]!
        }:undefined;
      },
      actorRecord:(slot:number)=>{
        const record=battleRecords[slot&0xff];
        if(!record)throw new RangeError(`Native actor slot ${slot} is missing`);
        return record;
      },
      setActorDirection:(slot:number,direction:number)=>{
        memory.writeU8(
          S00_ACTOR_BASE+(slot&0xff)*NATIVE_ACTOR_SIZE+0x0f,
          direction&3
        );
        const unit=this.state.units.find(candidate=>candidate.slot===slot);
        if(unit)unit.direction=direction&3;
      },
      call:(address:string,...args:unknown[]):number=>{
        if(address==='45503f'){
          const target=args[0];
          const record=typeof target==='number'
            ?{bytes:memory.bytes.subarray(
              (target>>>0)-memory.base,(target>>>0)-memory.base+0x54
            )}
            :target as NativeRecord;
          nativeCenterCameraOnTile({
            record,x:Number(args[1])&0xff,y:Number(args[2])&0xff,
            mapWidth:this.state.width,mapHeight:this.state.height
          });
          this.renderer.syncNativeViewCamera();
          this.renderer.refresh();
          return 1;
        }
        if(address==='47467a'){
          this.sound.playWrapper(Number(args[1]??0)&0xff);
          return 0;
        }
        if(address==='403340')return 0;
        if(address==='42c4e0')return 0;
        if(address==='43fcc9'){
          this.renderer.refreshNativeUnitCell(args[0] as NativeRecord);
          return 0;
        }
        if(address==='442b03'){
          nativeApplyBattleActorPosition(
            args[0] as NativeRecord,Number(args[1]),Number(args[2]),
            Number(args[3]),Number(args[4]),positionHost
          );
          return 1;
        }
        if(address==='442669'){
          nativeSetBoundedEffectState(
            args[0] as NativeRecord,Number(args[1])
          );
          return 1;
        }
        if(address==='45b6d0'){
          const packed=Number(args[1])>>>0;
          nativeUpdateActorMoveCoordinates(
            args[0] as NativeRecord,packed&255,(packed>>>8)&255,
            positionHost
          );
          return 1;
        }
        if(address==='43ad1c'){
          const actor=args[0] as NativeRecord;
          scriptedTarget={x:actor.bytes[9]!,y:actor.bytes[10]!};
          return 1;
        }
        if(address==='43e572')return 0;
        if(address==='40e090'||address==='47fa40')return 0;
        return 1;
      }
    };
  }

  /**
   * EEX opcode 76 mode 1 continuation from 0x414F42. Unlike mode 0, it does
   * not enter 0x4570EE or rebuild the actor from its unit-id lookup: it reads
   * the same-index 0x492F90 setup record, places the status-1 actor through
   * 0x442B03, plays sound 15, centres 0x4B4250, refreshes the cell and minimap,
   * then pumps four native ticks.
   */
  private async presentNativeEexAppearanceModeOne(
    actorIndex:number,placement:NativeEexAppearanceModeOnePlacement
  ):Promise<void>{
    const positionHost=this.nativeBattleActorPlacementHost();
    const actor=positionHost.actorRecord(actorIndex);
    if(nativeRecordByte0c(actor)!==1)return;
    for(const call of placement.calls){
      switch(call.address){
        case '442b03':
          nativeApplyBattleActorPosition(
            actor,call.x,call.y,call.presentationFlag,call.skipFlag,
            positionHost
          );
          break;
        case '47467a':
          this.sound.playWrapper(call.soundId);
          break;
        case '45503f':
          nativeCenterCameraOnTile({
            record:positionHost.battleView(),x:call.x,y:call.y,
            mapWidth:this.state.width,mapHeight:this.state.height
          });
          this.renderer.syncNativeViewCamera();
          break;
        case '43fcc9':
          this.renderer.refreshNativeUnitCell(actor);
          break;
        case '44a88a':
          // The small-map owner redraw remains a Canvas host sink.
          this.renderer.refresh();
          break;
        case '403340':
          await this.storyWait(call.waitTicks);
          break;
        case '42c4e0':
          break;
      }
    }

    const unit=this.state.units.find(candidate=>candidate.slot===actorIndex);
    if(!unit)return;
    unit.hidden=actor.bytes[0x0c]!==2;
    unit.x=actor.bytes[6]??unit.x;
    unit.y=actor.bytes[7]??unit.y;
    unit.direction=(actor.bytes[0x0f]??unit.direction)&3;
    unit.actorFlags=actor.bytes[0x0d]??unit.actorFlags;
  }

  /**
   * EEX opcode 76 delegates to 0x414F42. Mode 0 reaches 0x4570EE, which is
   * responsible for the status-1 -> status-2 transition and the scenario
   * placement pair at 0x492F90. Keeping that controller in the host path is
   * required: only clearing the Web view's `hidden` flag leaves the native
   * actor as a non-present deployment record.
   */
  private async presentNativeScriptedActorMove(
    unit:S00UnitView
  ):Promise<number>{
    const memory=this.state.memory;
    const battleRecords=Array.from({length:0x73},(_,slot)=>{
      const offset=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+NATIVE_ACTOR_SIZE)};
    });
    const characterRecord=(unitId:number):NativeRecord=>{
      const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
        -memory.base;
      return {bytes:memory.bytes.subarray(
        offset,offset+NATIVE_CHARACTER_SIZE
      )};
    };
    const viewBytes=this.nativeBattleViewBytes();
    const view={bytes:viewBytes,x:0,y:0,width:this.state.width,height:this.state.height,
    cellWidth:memory.readU32(0x004b4250+0x14),
    cellHeight:memory.readU32(0x004b4250+0x18)};
    const positionHost={
      width:this.state.width,height:this.state.height,
      occupancy:this.state.occupancy,terrain:this.state.terrain,
      movementTable:NATIVE_TERRAIN_MOVEMENT,battleRecords,characterRecord,
      battleView:()=>view,
      renderClassLayer:()=>{},
      drawCells:()=>{},
      validateMove:()=>true,
      battlefieldWidth:()=>this.state.width,
      battlefieldHeight:()=>this.state.height
    };
    this.renderer.setNativePresentationDrawSuspended(true);
    this.renderer.beginNativeActionPresentationClock();
    let appearanceSlice=0;
    let appearanceSourceOffset=0;
    let result:number;
    try{
      result=await nativePresentScriptedActorMove(
        this.nativeActorUnitIdForSlot(unit.slot),{
        configRecords:this.nativeScenarioSetupRecords(),
        battleRecords,view,frame:{depth:0},characterRecord,
        beginPresentation:()=>{},endPresentation:()=>{},
        waitTicks:(ticks:number)=>this.storyWait(ticks),
        call:(address:string,...args:unknown[]):number=>{
          if(address==='442b03'){
            nativeApplyBattleActorPosition(
              args[0] as NativeRecord,Number(args[1]),Number(args[2]),
              Number(args[3]),Number(args[4]),positionHost
            );
            return 1;
          }
          if(address==='45503f'){
            nativeCenterCameraOnTile({
              record:positionHost.battleView(),
              x:Number(args[1])&0xff,y:Number(args[2])&0xff,
              mapWidth:this.state.width,mapHeight:this.state.height
            });
            this.renderer.syncNativeViewCamera();
            return 1;
          }
          if(address==='47467a'){
            this.sound.playWrapper(Number(args[1])&0xff);
            return 1;
          }
          if(address==='47fcfd'){
            appearanceSlice=0x30-Math.trunc(appearanceSourceOffset/0x30);
            return 1;
          }
          if(address==='45137c'){
            this.renderer.drawNativeScriptedAppearanceSlice(
              unit,appearanceSlice,Number(args[0]),Number(args[1])
            );
            return 1;
          }
          if(address==='4036f9'){
            this.renderer.refreshNativeBattlefieldCells(
              Number(args[0])&0xff,Number(args[1])&0xff,1,1
            );
            return 1;
          }
          if(address==='43fcc9'){
            this.renderer.refreshNativeUnitCell(args[0] as NativeRecord);
            return 1;
          }
          if(address==='44a88a'){
            this.renderer.refresh();
            return 1;
          }
          if(address==='43e572')return 0;
          if(address==='40e090')return 0;
          if(address==='47fa40'){
            const offset=Number(args[1])>>>0;
            if(offset<=0x900&&offset%0x30===0){
              appearanceSourceOffset=offset;
            }
            return 0;
          }
          return 1;
        }
        }
      );
      const actor=battleRecords[unit.slot]!;
      unit.hidden=actor.bytes[0x0c]!==2;
      unit.x=actor.bytes[6]??unit.x;
      unit.y=actor.bytes[7]??unit.y;
      unit.direction=(actor.bytes[15]??unit.direction)&3;
      unit.actorFlags=actor.bytes[0x0d]??unit.actorFlags;
    }finally{
      this.renderer.endNativeActionPresentationClock();
      this.renderer.setNativePresentationDrawSuspended(false);
    }
    this.renderer.refresh();
    return result;
  }

  private activateActor(unit:S00UnitView){
    unit.hidden=false;
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    if(this.state.memory.readU8(address+0x0c)===1){
      this.state.memory.writeU8(address+0x0c,2);
    }
    const index=unit.y*this.state.width+unit.x;
    if(index>=0&&index<this.state.occupancy.length)this.state.occupancy[index]=unit.slot;
    this.renderer.refresh();
  }

  private captureNativeActionOrigin(unit:S00UnitView):void{
    if(this.actionOrigin?.slot===unit.slot)return;
    const position=this.nativeActorPositionForSlot(unit.slot);
    this.actionOrigin={
      slot:unit.slot,x:position.x,y:position.y,
      direction:this.nativeActorFacingForSlot(unit.slot).direction
    };
  }

  private commitNativeActionOrigin():void{
    this.actionOrigin=undefined;
  }

  private restoreNativeActionOrigin():void{
    const origin=this.actionOrigin;
    if(!origin)return;
    const unit=this.state.units.find(candidate=>candidate.slot===origin.slot);
    if(!unit){
      this.actionOrigin=undefined;
      return;
    }
    const record=this.actorRecord(unit);
    nativeClearActorFlag0d(record,4);
    this.writeNativeActorOccupancy(unit,0xff);
    unit.x=origin.x;
    unit.y=origin.y;
    unit.direction=origin.direction&3;
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    this.state.memory.writeU8(address+6,unit.x);
    this.state.memory.writeU8(address+7,unit.y);
    this.state.memory.writeU8(address+15,unit.direction);
    this.writeNativeActorOccupancy(unit,unit.slot);
    // 0x43DDE3 restores the saved facing after 0x4350C0 and mirrors it
    // through 0x43FD34. Directions 1/3 own the presented-image bit 0x08;
    // directions 0/2 intentionally leave that bit untouched.
    if(unit.direction===1)nativeSetRecordByte0dBits(record,8);
    else if(unit.direction===3)nativeClearActorFlag0d(record,8);
    unit.actorFlags=this.state.memory.readU8(address+0x0d);
    this.actionOrigin=undefined;
    this.renderer.refresh();
  }

  private clearNativeSelection(render=true){
    this.selected=undefined;
    this.actionMenuReady=false;
    this.actionOrigin=undefined;
    this.reach=undefined;
    this.actionMode=undefined;
    this.pendingItemId=undefined;
    this.pendingStrategyEffectId=undefined;
    // 0x453E32 owns the transient unit-information row. Every path that
    // releases the native selection must clear that row as well, otherwise it
    // can survive cancels, scene changes, save loads or an AI-side return.
    this.renderer.clearNativeBattleUnitInformationOverlay();
    this.renderer.setSelection(
      undefined,undefined,'move',undefined,0,0,render
    );
  }

  private writeActorPosition(unit:S00UnitView,x:number,y:number,direction:number){
    const address=0x004b2c50+unit.slot*0x24;
    unit.x=x;unit.y=y;
    unit.direction=direction&3;
    this.state.memory.writeU8(address+6,x);
    this.state.memory.writeU8(address+7,y);
    this.state.memory.writeU8(address+15,unit.direction);
  }

  private beginNativeMovement(unit:S00UnitView){
    this.writeNativeActorOccupancy(unit,0xff);
  }

  private finishNativeMovement(unit:S00UnitView){
    this.writeNativeActorOccupancy(unit,unit.slot);
    // 0x442ABB restores the actor's occupancy and immediately calls
    // 0x43FCC9 before 0x43D538 applies the movement-complete bit through
    // 0x442718(actor,4). Refresh the destination cell in that same order so
    // stale hover/range pixels cannot survive the final path step.
    this.renderer.refreshNativeUnitCell(this.actorRecord(unit));
    nativeSetRecordByte0dBits(this.actorRecord(unit),4);
    unit.actorFlags=this.state.memory.readU8(
      0x004b2c50+unit.slot*0x24+0x0d
    );
  }

  /**
   * 0x43A956's AI path completion differs from the manual 0x43D538 state-4
   * tail: while actor flag 0x80 is clear it writes movement bit 0x04 before
   * 0x442ABB restores occupancy and refreshes the destination cell, then
   * 0x44A88A refreshes the battle surface. A hidden actor keeps 0x80 and does
   * not receive the movement bit.
   */
  private finishNativeAiMovement(unit:S00UnitView){
    const record=this.actorRecord(unit);
    if(((record.bytes[0x0d]??0)&0x80)===0){
      nativeSetRecordByte0dBits(record,4);
    }
    this.writeNativeActorOccupancy(unit,unit.slot);
    this.renderer.refreshNativeUnitCell(record);
    unit.actorFlags=this.state.memory.readU8(
      0x004b2c50+unit.slot*0x24+0x0d
    );
    this.renderer.refresh();
  }

  private writeNativeActorOccupancy(
    unit:S00UnitView,slotValue:number
  ){
    const memory=this.state.memory;
    const records=Array.from({length:0x73},(_,slot)=>({
      bytes:memory.bytes.subarray(
        S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE-memory.base,
        S00_ACTOR_BASE+(slot+1)*NATIVE_ACTOR_SIZE-memory.base
      )
    }));
    nativeWriteBattleOccupancy(
      this.actorRecord(unit),slotValue,records,
      this.state.occupancy,this.state.width
    );
  }

  private commitNativeAiTargetAction(unit:S00UnitView):void{
    const record=this.actorRecord(unit);
    nativeSetRecordByte0dBits(record,2);
    nativeSetRecordByte0dBits(record,4);
    unit.actorFlags=this.state.memory.readU8(
      S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0d
    );
    this.renderer.refresh();
  }

  private writeActorDirection(unit:S00UnitView,direction:number){
    unit.direction=direction&3;
    this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+15,unit.direction);
    const record=this.actorRecord(unit);
    if(unit.direction===1)nativeSetRecordByte0dBits(record,8);
    else nativeClearActorFlag0d(record,8);
    unit.actorFlags=this.state.memory.readU8(0x004b2c50+unit.slot*0x24+13);
    this.renderer.refresh();
  }

  private refreshNativeActorFacingPresentation(
    sourceSlot:number,targetSlot:number,recordCombatTrace=false
  ){
    nativeRefreshActorFacingPresentation(sourceSlot,targetSlot,{
      actorBySlot:slot=>{
        const unit=this.state.units.find(
          candidate=>candidate.slot===(slot&255)
        );
        if(!unit)return undefined;
        const position=this.nativeActorPositionForSlot(unit.slot);
        return{
          slot:unit.slot,x:position.x,y:position.y,
          direction:this.state.memory.readU8(
            S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0f
          )
        };
      },
      actorRecord:slot=>{
        const unit=this.state.units.find(
          candidate=>candidate.slot===(slot&255)
        );
        if(!unit)throw new RangeError(
          `Native facing actor slot ${slot&255} is missing`
        );
        return this.actorRecord(unit);
      },
      setActorDirection:(slot,direction)=>{
        const unit=this.state.units.find(
          candidate=>candidate.slot===(slot&255)
        );
        if(!unit)return;
        unit.direction=direction&255;
        this.state.memory.writeU8(
          S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE+0x0f,
          unit.direction
        );
      },
      renderClassLayer:()=>{}
    });
    if(recordCombatTrace){
      const sourceAddress=S00_ACTOR_BASE
        +sourceSlot*NATIVE_ACTOR_SIZE;
      const targetAddress=targetSlot===0xff?sourceAddress:S00_ACTOR_BASE
        +targetSlot*NATIVE_ACTOR_SIZE;
      this.nativeCombatTrace.push({
        phase:'facing',attackerSlot:targetSlot,defenderSlot:sourceSlot,
        attackerDirection:this.state.memory.readU8(targetAddress+0x0f)&3,
        defenderDirection:this.state.memory.readU8(sourceAddress+0x0f)&3,
        attackerFlags:this.state.memory.readU8(targetAddress+0x0d),
        defenderFlags:this.state.memory.readU8(sourceAddress+0x0d),
        runtimeCounter:this.nativeAttackTailCounter
      });
    }
    this.renderer.refresh();
  }
}

function applyNativeBattleSaveActor(
  unit:S00UnitView,record:NativeBattleSaveActor,actor:Uint8Array
){
  const dword=(offset:number)=>(actor[offset]
    |(actor[offset+1]!<<8)|(actor[offset+2]!<<16)
    |(actor[offset+3]!<<24))>>>0;
  const status=actor[0x0c]??record.stateByte;
  unit.hp=dword(0x10);
  unit.mp=dword(0x14);
  unit.x=actor[6]??record.x;
  unit.y=actor[7]??record.y;
  unit.attackMode=actor[0x0e]??unit.attackMode;
  unit.direction=(actor[0x0f]??unit.direction)&3;
  unit.actorFlags=actor[0x0d]??unit.actorFlags;
  unit.statusFlags=actor[0x1e]??0;
  unit.nativeStateByte1e=unit.statusFlags;
  unit.nativeStateBytes={
    byte18:actor[0x18]??0,byte19:actor[0x19]??0,
    byte1a:actor[0x1a]??0,byte1b:actor[0x1b]??0,
    byte1c:actor[0x1c]??0,byte1d:actor[0x1d]??0
  };
  unit.movementTier=unit.nativeStateBytes.byte1d;
  unit.nativeSaveStateByte=status;
  unit.hidden=status!==2;
  unit.acted=(unit.actorFlags&2)!==0;
}

