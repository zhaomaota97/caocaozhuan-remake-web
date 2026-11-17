import {
  NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE,
  type S00State,type S00UnitView
} from '../native/state/s00';
import {NATIVE_RUNTIME_MODE_BASE} from '../native/state/tables';
import nativeBattleTextAssets from
  '../../data/mappings/native-battle-text-assets.json';
import nativeClassNames from
  '../../data/mappings/native-class-names.json';
import {
  nativeBattleEffectTypeName,nativeBattleWeatherTypeName
} from '../native/functions/battleEffectTypeNames';
import terrainNames from
  '../../data/mappings/terrain-names.json';
import nativeTargetResourceIcons from
  '../../data/mappings/native-target-resource-icons.json';
import nativePaletteResourceLengths from
  '../../data/mappings/native-palette-resource-lengths.json';
import nativeWindowsSystemPalette from
  '../../data/mappings/native-windows-system-palette.json';
import nativeProgressBrushes from
  '../../data/mappings/native-progress-brushes.json';
import equipmentAttributes from
  '../../data/rules/native-equipment-attributes.json';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp
} from '../native/functions/growth';
import {
  nativeEquipmentAttributeTotal
} from '../native/functions/attributes';
import {
  advanceNativeEffectSequences as advanceNativeEffectSequencesSource,
  bindNativeEffectObjectSources as bindNativeEffectObjects,
  executeNativeEffectObjectTarget as executeNativeEffectObjectTargetSource,
  spawnNativeEffectObject as spawnNativeEffectObjectSource,
  type NativeEffectObjectBindResult,type NativeEffectObjectCache,
  type NativeEffectTargetResult
} from './nativeEffectObjectBind';
import {loadBinaryResource} from './binaryResource';
import {
  nativeClearNamePutSurface,
  nativeHideNameTooltip,nativeNameTooltipLayout,
  nativePaintNamePutText,
  nativeSelectHoveredTerrain,
  type NativeHoverSelectionState,type NativeNameTooltipLayoutHost,
  type NativeNameTooltipState
} from '../native/functions/nameTooltip';
import {
  nativeDispatchResourceIndex426923
} from '../native/functions/resourceIndex';
import {
  nativeMovementCameraStep,nativeMovementFrames,NATIVE_DIRECTIONS
} from '../native/functions/movement';
import {
  nativeQueryBattleHoverCell454003
} from '../native/functions/battleHoverCell';
import type {NativeCursorTrackerState}
  from '../native/functions/cursorTracking';
import {
  nativeScrollBattlefieldAtEdges454709
} from '../native/functions/battleEdgeScroll';
import type {NativeGameRng} from '../native/functions/rng';
import {
  nativeClearStrategyCursor
} from '../native/functions/strategyPresentation';
import {
  nativeClearEffectIndex428b22
} from '../native/functions/effectIndexOps';
import {
  NATIVE_ANIMATION_CONFIG_BASE,NATIVE_IDLE_WAIT_MS,
  nativeActorIdleFrame,nativeActorRenderOverlay,nativeAttackBankSelection,
  nativeAttackAtlasFrameOffset,nativeAttackHitVisual,nativeAttackPresentationTimeline,
  nativeDamageDisplayFrames,nativeHitSpriteMirrored,
  nativeBattleUnitDetailDisplayFrames450036,
  nativeUnitMovementArt,nativeUnitSpecialIndex,nativeUnitVanishTimeline
} from '../native/functions/animation';
import {
  nativePrepareBattleUnitDetailValues450036
} from '../native/functions/battleUnitDetailPanel';
import {
  NATIVE_BATTLE_HUD_CLASS_REGISTRARS,NATIVE_BATTLE_HUD_LAYOUT,
  NATIVE_BATTLE_HUD_SURFACE_LAYOUT,
  NATIVE_BATTLE_HUD_COMPACT_SURFACE_LAYOUT,
  NATIVE_BATTLE_HUD_FULL_SURFACE_LAYOUT,
  nativeCreateBattleHud,type NativeBattleHudControl,
  nativeMaximizeBattleWindow,
  nativeBattleWindowMinMaxInfo,
  nativeMinimizeBattleWindow,
  NATIVE_BATTLE_HEADER_BACKGROUND,
  NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS,
  nativeRenderBattleMapName,nativeRenderBattleTurnName,
  nativeRestoreBattleWindow,type NativeBattleHeaderPaintHost,
  type NativeBattleWindowMediaEvent,
  type NativeWindowClassRegistration
} from '../native/functions/battleHud';
import {
  nativeAllocateBattleBuffers42bac8,
  nativeInitializeBattleStartup42b95e,
  nativeLoadBattleMark42ba29,
  nativeOpenBattleResources42bc2b,
  nativePresentBattleChapterLogo42bd60,
  nativePresentBattleIntro42bf1e,
  nativePresentBattleLogo42bc5f,
  nativePresentBattleOutro42bf54,
  runNativeBattleModeEntry42c0a2Async,
  type NativeBattleStartupScreenHost
} from '../native/functions/battleStartup';
import {NATIVE_PLAY_AGAIN_FORMAT}
  from '../native/functions/nativeMessages';
import {
  nativeDrawLegacyTextLine,nativeDrawLegacyTextLineAlternate,
  nativePresentLegacyBattleText42cb6d,
  nativePresentBattleText,
  NATIVE_LEGACY_BATTLE_TEXT_STACK_LAYOUT,
  type NativeBattleTextPanelHost
} from '../native/functions/legacyTextRenderer';
import {
  nativeResolveEffectPosition4289f8,nativeResolveEffectType428a69
} from '../native/functions/effectIndexOps';
import {NATIVE_COMMON_RECORD_BASE} from '../native/functions/items';
import {
  nativeOpenE5Container,nativeReadE5Resource,type NativeE5Container
} from '../native/functions/e5Container';
import {
  nativeDrawProgressBar,nativeDrawSimpleProgressBar
} from '../native/functions/progressBar';
import {
  nativeDrawUnitInfoGauge476b85,nativePaintCharacterGauge4794a2
} from '../native/functions/unitInfoWindowProcs';
import {nativeUnitStateMask} from '../native/functions/accessors';
import {
  nativeDrawSystemFrame,nativeInitializeProgressText
} from '../native/functions/uiDrawingWrappers';
import {
  nativeSetRecordDwords00_04_08
} from '../native/functions/recordLeaves';
import {
    NATIVE_BATTLEFIELD_RANGE_CELLS,NATIVE_RANGE_TILE_SIZE,
    nativeBattleCellOverlayLayers,nativeBattlefieldCellVisible,
    nativeBattleMarkerResourceOffset,
    nativeInitializeBattlefieldRangeView,nativeRangeHatchMask,
    nativeRangeCursorContains,nativeResetBattlefieldRangeSelection,
    nativeSetBattlefieldOverlayMask,nativeUpdateBattlefieldCursorCell
} from '../native/functions/battlefieldRange';
import type {
  NativeAdditionalAttackVisual,NativeAttackTimelineFrame,NativeAttackVisual,
  NativeAuxiliaryPresentation,NativeUnitVanishFrame,NativeUnitVanishMode
} from '../native/functions/animation';
import {nativeFacingBetween} from '../native/functions/facing';
import {nativeMirrorIndexedRows} from '../native/functions/frameResource';
import {NATIVE_TICK_MS,nativeDeadline} from '../native/functions/clock';
import {nativeShadePalette41e405}
  from '../native/functions/paletteFade';
import {nativePresentEquipmentGrowth4083ef}
  from '../native/functions/equipmentGrowthNotification';
import {
  nativeRefreshUnitCell,nativeSetBattleViewPending
} from '../native/functions/battleView';
import {
  nativeCleanupEffectSystem42b6b2,nativeTeardownEffectSystem42b5f0
}
  from '../native/functions/effects';
import {nativeUnitActionFrameSpec}
  from '../native/functions/unitActionArt';
import {
  nativeClearActorFlag0d,nativeClearUiWord28,nativeConfigSetWord02,
  nativeIncrementActorByte05,
  nativeUiSetWord04,nativeUiSetWord06,nativeUiSetWord08,
  nativeUiSetWord1e,nativeUiSetWord2e,nativeUiSetWord3a,
  nativeCharacterWord28,nativeUiWord2e,nativeUiWord3a,
  type NativeRecord
} from '../native/functions/recordFields';
import {
  nativeCommitEffectSelection4299bd,nativeRebuildEffectObjects42a054,
  nativeInitializePmap428857,nativeRefreshEffectSelection429f30
} from '../native/functions/effectSelection';
import {nativeRunEffectSelection429908}
  from '../native/functions/effectSelectionLoop';
import {
  nativeScenePmapArchiveIndex48b8d0,nativeScenePmapSelector48b8d0
} from '../native/functions/scenePmapSelection';
import {
  nativeFormatUnitName,nativeSetMaskedWord28,nativeSetRecordByte0dBits,
  nativeSetRecordDword10
} from '../native/functions/recordLeaves';
import {
  nativeSortEffectRecords427c37
} from '../native/functions/effectRecordOps';
import {nativeBuildProjectionTable427b5c}
  from '../native/functions/mapProjection';
import {nativeDrawBattleActors427a94}
  from '../native/functions/battleActorRender';
import {nativeCollectRosterRecords427e77}
  from '../native/functions/rosterScan';
import {
  nativeBuildPaletteLookup,nativeDarkenedColorPixel,nativeFlashColorPixel,
  nativeBlendMaskedIndexed4300c8,
  nativeBlendIndexedAndDraw,nativeBlendIndexedPixels,
  nativePaletteColorIndex,nativeStatusColorPixel,
  nativeTintIndexedRectangle
} from '../native/functions/palette';
import {loadNativePersistentPalette} from './nativePalette';
import {
  nativeDrawSurfaceRectangle,nativeSetSurfaceDrawMode,
  nativeSetSurfaceDrawParameters,
  nativeSetSurfacePattern,type NativeSurfaceDrawState,
  type NativeSurfacePatternState,type NativeSurfaceRectangleState
} from '../native/functions/windowDrawingState';
import {
  nativeBlitSurface,nativeFillSurfacePattern
} from '../native/functions/surfaceBlit';
import {
  nativeDrawButtonIcon,nativePaintOwnerDrawTabItem,nativeResolveButtonPaint
} from '../native/functions/uiDrawingWrappers';
import {
  nativeDrawListRow4646af,type NativeListRowDrawHost
} from '../native/functions/listRowDrawer';
import {
  nativeSetListRowColor464599,type NativeListRowVisualHost
} from '../native/functions/uiWindowControllers';
import {
  nativeIndexedPointerStateSelected
} from '../native/functions/miscNativeFunctions';
import {nativeCoreStatePredicate403262}
  from '../native/functions/coreStateAccessors';
import {
  nativeDrawCompositeResourceLayer,nativeRunResourceLayerController
} from '../native/functions/resourceLayer';
import {nativeFitTabWidths} from '../native/functions/toolbarControl';
import {
  nativeBattleCellToClient,nativeCameraFollowActor,nativeCameraSetPosition,
  nativeCenterCameraOnTile
} from '../native/functions/camera';
import {
  NATIVE_WEATHER_CONFIG_BASE,nativeWeatherDisplayIndex
} from '../native/functions/weather';
import {
  NATIVE_DIGIT_HEIGHT,NATIVE_DIGIT_WIDTH,digitGlyphMask,
  nativeExpandGlyphMask,nativeExpandShadowMask
} from '../native/functions/font';
import {
  NATIVE_COMBO_GDI_TEXT_METRICS,NATIVE_DIALOG_GDI_TEXT_METRICS,
  NATIVE_GDI_TEXT_METRICS,NATIVE_TAB_GDI_TEXT_METRICS,
  NATIVE_TERRAIN_GDI_TEXT_METRICS,
  nativeCapturedActionMenuLabelMask,
  nativeCapturedActionMenuLabelBackgroundMask,
  nativeCapturedComboGDIGlyph,nativeCapturedDialogGDIGlyph,nativeCapturedGDIGlyph,
  nativeCapturedTerrainGDIGlyph,decodeNativeGlyphHex,
  nativeCapturedTabGDIGlyph,nativeEncodeGbkText,
  nativeBattlePhaseTextMask,
  type NativeTabGlyphContext
} from '../native/functions/glyphAssets';
import {
  NATIVE_PARTY_SETUP_COUNT_FORMAT,NATIVE_PARTY_SETUP_LAYOUT,
  NATIVE_PARTY_SETUP_OFFSETS,NATIVE_PARTY_SETUP_SORT_LABELS,
  NATIVE_PARTY_SETUP_SORT_RECTS,
  nativePartySetupCandidateX,
  nativePartySetupCandidateY,nativePartySetupConfirmationEnabled,
  nativePartySetupTooltipCellX,
  nativeDrawPartySetupCandidate,
  nativePartySetupSelectedCandidate,nativeRefreshPartySetupDetails,
  nativePartySetupDetailMetrics,
  nativePartySetupVisiblePosition,
  type NativePartySetupCandidateDrawHost,
  type NativePartySetupRosterRow,
  type NativePartySetupState
} from '../native/functions/partySetup';
import {nativeFormatTextVarargs} from '../native/functions/textFormat';
import {nativePortraitIndex} from '../native/functions/portraits';
import {nativeSetGdiState} from '../native/functions/gdiWrappers';
import {
  nativePaceAnimatedFrameCount,nativeRefreshCursorMode42b81b
}
  from '../native/functions/windowMessages';
import {
  nativeSceneBackgroundSelection40bc37
} from '../native/functions/startupLeaves';
import {NativeCursorHost} from './nativeCursor';
import {NativeFloatingWindows} from './nativeFloatingWindows';
import {
  decodeNativeIndexedPng,type NativeIndexedPng
} from './indexedPng';
import type {
  NativeCampaignObjectResult,NativeCampaignObjectRuntime
} from './nativeCampaignObjects';
import {
  createNativeTextState,nativeProcessTextByte,nativeProcessTextString,
  nativeTextMoveToXY,nativeTextSetLineX
} from '../native/functions/textState';
import {
  nativePaintBattleUnitInformation,nativePaintDefaultBattleUnitInformation,
  type NativeBattleUnitPanelDependencies
} from '../native/functions/battleUnitHud';
import {
  nativeProjectBattleViewportCoordinate
} from '../native/functions/battleView';
import {
  nativeLayoutConfirmDialog,
  type NativeConfirmDialogLayoutHost,
  type NativeConfirmDialogRect
} from '../native/functions/confirmDialog';
import {
  nativePaintSaveListRow,type NativeSaveListHeader
} from '../native/save/list';
import {
  nativeMenuTextMouseAction,
  nativeDispatchMenuMainFlow,
  nativeDispatchMenuNumericMessage,nativeEndMenuNumericDialog,
  nativeInitializeMenuNumeric,nativeInitializeMenuNumericDialog,
  nativeRunMenuDialogFlow,
  nativeUpdateMenuNumericValue,type NativeMenuController
} from '../native/functions/menuDialog';
import {
  nativeBattleMouseActivate474e57,nativeUpdatePointerInput,
  type NativePointerInputState
} from '../native/functions/battleWindowProcedures';
import {
  NATIVE_ROSTER_COLUMN_LABELS,nativeCompareRosterRows,nativePaintRosterRow,
  nativeRosterColumnWidth,type NativeRosterRow
} from '../native/functions/rosterOverview';
import {
  nativeActivateRosterRow,nativeDispatchRosterDialogMessage,
  nativeInitializeRosterDialog,nativeRefreshRosterRows,
  nativeSelectRosterGroup,nativeUpdateVisibleRosterUnit,
  type NativeRosterListState
} from '../native/functions/rosterController';
import {
  NATIVE_TERRAIN_COLUMN_LABELS,nativePaintTerrainRow,
  nativeTerrainColumnWidth,type NativeTerrainRow,
  type NativeTerrainCellStyle
} from '../native/functions/terrainOverview';
import {
  NATIVE_ITEM_COLUMN_TYPES,nativeItemColumnLabel,
  nativeItemColumnWidth,nativeItemIconAssetIndex,nativePaintItemRow,
  type NativeItemRow as NativeItemOverviewRow
} from '../native/functions/itemOverview';
import {
  NATIVE_STRATEGY_COLUMN_LABELS,
  NATIVE_UNIT_INFO_STRATEGY_COLUMN_LABELS,
  NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES,nativeStrategyColumnWidth,
  nativeStrategyCostAvailable,nativeLayoutStrategyPopup,
  nativePaintStrategyListRow,type NativeStrategyPopupGeometryInput,
  type NativeStrategyPopupLayout
} from '../native/functions/effectTable';
import {
  NATIVE_TREASURE_COLUMNS,NATIVE_TREASURE_ENTRY_COUNT,
  NATIVE_TREASURE_VISIBLE_ENTRIES,NATIVE_TREASURE_VISIBLE_ROWS,
  nativeTreasureEntryView,nativeTreasureGridPage,
  type NativeTreasureEntry
} from '../native/functions/treasureCatalog';
import {
  nativeBuildTreasureGrid47072d,
  nativeLayoutTreasureDialog470e93,
  nativeTreasureScrollCommand470df3,
  type NativeTreasureScrollState
} from '../native/functions/treasureWindowProcs';
import {
  NATIVE_DIALOGUE_PATTERN_LABELS,nativeDialoguePatternLabel
} from '../native/functions/settingsDialog';
import {
  NATIVE_UNIT_INFO_PAGE_RESOURCES,NATIVE_UNIT_INFO_TAB_LABELS,
  nativeUnitInfoPageResource
} from '../native/functions/unitInfo';
import {
  nativePositionUnitInfoPortrait
} from '../native/functions/unitInfo';
import {
  nativeUnitTerrainMaskOffset,nativeWriteUnitTerrainMask
} from '../native/functions/unitTerrain';
import {
  nativeSetApplicationMenuState
} from '../native/functions/menu';
import {
  nativeBeginSmallMapDrag,nativeEndSmallMapDrag,
  nativeHideSmallMapWindows,nativeMoveSmallMapDrag,
  nativeRenderSmallMap,
  type NativeSmallMapViewportState
} from '../native/functions/smallMap';
import {nativePortraitRgb,selectPortraitPalette} from './portraitPalette';
import {
  NATIVE_STORY_CAPTURE_RESOURCE_OFFSETS,
  NATIVE_STORY_PORTRAIT_RESOURCE_OFFSETS,
  nativeDismissStoryPortrait433070,nativePresentStoryPortrait,
  nativeStoryActorRecords
} from '../native/script/storyPresentation';
import battleToolbar from '../../data/mappings/battle-toolbar-full.json';
import compactBattleToolbar from '../../data/mappings/battle-toolbar.json';
import nativeUiTemplates from '../../data/mappings/native-ui-templates.json';
import nativeAppMenu from '../../data/mappings/native-appmenu.json';
import nativeDialogTheme from '../../data/mappings/native-dialog-theme.json';
import nativeModalCaptionAssets
  from '../../data/mappings/native-modal-captions.json';
import nativeShopCombo from '../../data/mappings/native-shop-combo.json';
import nativeSystemFacePattern
  from '../../data/mappings/native-system-face-pattern.json';
import nativeUnitInfoGroupFaces
  from '../../data/mappings/native-unit-info-group-faces.json';
import nativeKankyouClientStipple
  from '../../data/mappings/native-kankyou-client-stipple.json';
import nativePartySetupClientStipple
  from '../../data/mappings/native-party-setup-client-stipple.json';
import nativeItemMenuRuntime
  from '../../data/mappings/native-item-menu-runtime.json';
import nativeComboClosedTheme from './nativeComboClosedTheme';
import {
  NATIVE_UI_LIST_SURFACE,NATIVE_UI_LIST_THEME,nativeUiListCssColor
} from './nativeUiListTheme';
import {nativeEquipmentTierThreshold}
  from '../native/functions/equipment';
import unitTerrainMasks from '../../data/mappings/unit-terrain-masks.json';
import specialTerrainLayers from '../../data/mappings/special-terrain-layers.json';
import nativeEffectLearningTable
  from '../../data/mappings/native-effect-learning-table.json';
import mcallLayouts from '../../data/mappings/mcall-layouts.json';
import itemCategories from '../../data/rules/item-categories.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import nativeTerrainHeaderGlyphs
  from '../../data/mappings/native-terrain-header-glyphs.json';
import nativeStrategyHeaderGlyphs
  from '../../data/mappings/native-strategy-header-glyphs.json';
import nativeCharacterNameIndex
  from '../../data/mappings/native-character-name-index.json';

const TILE=48;
function nativeCaptureHash(bytes:Uint8Array):number{
  let hash=2166136261;
  for(const byte of bytes)hash=Math.imul(hash^byte,16777619);
  return hash>>>0;
}
const ATTACK_TILE=64;
let TOP=0x38;
// 0x451AB5 establishes the client battlefield at Y 0x38. 0x454003 and
// 0x44FA7E use the same origin for hit testing and cell projection. The 0x28
// displacement in 0x427A94 belongs to its internal 640x400 surface and must
// not be used as the client map origin.
let MAP_TOP=TOP;
// drawNativeFontText centers a glyph around its y argument. These offsets
// convert the native 0x42CB6D/0x42D5F1 GDI cell origins (+6/+0x1E) to that
// host origin without changing the native positioning constants.
const NATIVE_BATTLE_TEXT_NAME_ORIGIN_Y=0x0e;
const NATIVE_BATTLE_TEXT_ROW_ORIGIN_Y=0x26;
// 0x451A60 reports the same live battle-view client origin used by 0x465FF9
// popups and by the 0x450036 frame placement.
let NATIVE_BATTLE_VIEW_ORIGIN_Y=0x38;
const NATIVE_TERRAIN_EFFECT_TABLE_BASE=0x004af4c0;
const NATIVE_SHOP_COLUMN_TYPES={
  327:[0,4,5,11,9],
  328:[0,3,1,2,5,8],
  329:[0,5,11,9]
} as const;
const NATIVE_SAVE_DIALOG_GEOMETRY={
  window:[362,229] as const,
  client:[356,200] as const,
  origin:[3,29] as const,
  cancel:[275,173,75,21] as const
};
const NATIVE_SHOP_COLUMN_ALIGNMENTS=[
  0,1,1,2,2,1,1,1,2,1,2,1,2
] as const;
const nativeEffectTableBytes=decodeBase64Bytes(
  nativeEffectLearningTable.bytesBase64
);
const nativeSystemFacePatternBytes=decodeBase64Bytes(
  nativeSystemFacePattern.indicesBase64
);
const NATIVE_PARTY_SETUP_RIGHT_ALIGNED_DETAIL_VALUES=new Set([
  1018,1377,1009,1378,1379
]);
const nativeTerrainMovementRecords=new Map<number,{bytes:Uint8Array}>(
  terrainMovement.map(row=>[
    row.movementType,
    {bytes:Uint8Array.from([...row.adaptation,...row.costs])}
  ])
);
const NATIVE_TERRAIN_HEADER_GLYPHS=nativeTerrainHeaderGlyphs.columns.map(
  column=>({
    label:column.label,left:column.left,width:column.width,
    height:column.height,rowBytes:column.rowBytes,
    mask:decodeNativeGlyphHex(column.maskHex)
  })
);
const NATIVE_STRATEGY_HEADER_GLYPHS=nativeStrategyHeaderGlyphs.columns.map(
  column=>({
    label:column.label,left:column.left,width:column.width,
    height:column.height,rowBytes:column.rowBytes,
    mask:decodeNativeGlyphHex(column.maskHex)
  })
);
const NATIVE_DIRECT_PALETTE=new Uint8Array(768);
const NATIVE_DIRECT_LOOKUP=new Uint8Array(4096);
for(let blue=0;blue<16;blue++){
  for(let red=0;red<16;red++){
    for(let green=0;green<16;green++){
      const index=blue*256+red*16+green;
      NATIVE_DIRECT_PALETTE[index*3]=blue;
      NATIVE_DIRECT_PALETTE[index*3+1]=red;
      NATIVE_DIRECT_PALETTE[index*3+2]=green;
      NATIVE_DIRECT_LOOKUP[index]=index;
    }
  }
}
const BASE_WINDOW_W=640;
const BASE_WINDOW_H=440;
// Native 0x47B4F7's maximized outer window is the work area. The Web host
// carries the 28px title bar, 19px menu bar and two 1px frame borders around
// the renderer, so those pixels must be removed from the client viewport just
// as AdjustWindowRect does for the native HWND.
const NATIVE_WINDOW_CHROME_HEIGHT=49;
let VIEW_W=BASE_WINDOW_W;
let VIEW_H=BASE_WINDOW_H;
const BATTLEFIELD_X=0;
let BATTLEFIELD_Y=TOP;
let BATTLEFIELD_VIEW_W=0x270;
let BATTLEFIELD_VIEW_H=0x180;
interface AttackPresentationState {
  step:number;
  attackingUnit:S00UnitView;
  defendingUnit?:S00UnitView;
  additionalTargets:Array<{
    unit:S00UnitView;hpDamage:number;mpDamage:number;direction:number;
  }>;
  attackerDirection:number;
  defenderDirection:number;
  hpDamage:number;
  mpDamage:number;
  critical:boolean;
  attacker?:NativeAttackVisual;
  defender?:NativeAttackVisual;
  additional?:readonly NativeAdditionalAttackVisual[];
}

interface UnitRemovalState {
  unit:S00UnitView;
  frame:NativeUnitVanishFrame;
}

interface AuxiliaryPresentationState {
  unit:S00UnitView;
  frame:NativeAuxiliaryPresentation['frames'][number];
}

interface NativeUnitPresentationPose {
  pixelX:number;pixelY:number;frame:number;flip:boolean;
}

interface PortraitBank {
  width:number;height:number;
  faces:Array<{index:number;pixelsBase64:string}>;
  palettes:Array<{file:string;index:number;nativeBgrBase64:string}>;
}

interface StoryActorSprite {
  slot:number;unitId:number;x:number;y:number;image:HTMLCanvasElement;
  portraitIndices:Int16Array;
  backgroundIndices:Uint8Array;
}

interface NativeBattleRenderEntry {
  unit?:S00UnitView;
  recordIndex:number;
  record:NativeBattleRenderSlot;
}

interface NativeBattleRenderSlot {
  bytes:Uint8Array;
  recordIndex:number;
  unit?:S00UnitView;
}

interface ActedMovementArt {
  scenes:Record<string,number>;
  banks:Array<{profile:number;assets:Array<{art:number;url:string}>}>;
}

interface StatusIconArt {
  rows:Array<{
    offset:number;url:string;width:number;height:number;
    indicesBase64?:string;
  }>;
}

interface ScenePalettes {
  scenes:Record<string,number[]>;
}

interface NativePaletteResourceLengths {
  pmpalet:number[];
  spalet:number[];
}

interface MapPalettes {
  maps:Record<string,string>;
}

interface CompositeTimelineLayout {
  width:number;
  height:number;
  image_offsets:number[];
  mask_offsets:number[];
  palette_offsets:number[];
  timeline:McallTimelineEvent[];
}

interface MeffLayout extends CompositeTimelineLayout {
  entry:number;
  interval:number;
  extra:number;
}

interface McallTimelineEvent {
  image:number;
  palette:number;
  mask_or_blend:number;
  strength:number;
  mask_mode:number;
  x:number;
  y:number;
  control:number;
}

interface McallLayout extends CompositeTimelineLayout {
  file:string;
  events:number;
  images:number;
  masks:number;
  palettes:number;
  interval:number;
  extra:number;
}

interface BattleToolbarDefinition {
  width:number;
  height:number;
  buttons:Array<{commandId:number;bitmapIndex:number;separator:boolean}>;
}

const TOOLBAR_BUTTON_WIDTH=30;
const TOOLBAR_BUTTON_ADVANCE=31;
const TOOLBAR_SEPARATOR_ADVANCE=8;
const TOOLBAR_BITMAP_INSET_X=3;
const TOOLBAR_BITMAP_INSET_Y=3;
const TOOLBAR_LEFT=0;
const TOOLBAR_TOP=4;

interface NativeDialogControl {
  id:number;
  style?:number;
  exStyle?:number;
  windowClass?:string|{ordinal:number};
  rectDlu?:[number,number,number,number];
  nativeRectPixels?:[number,number,number,number];
  nativeResolvedRectPixels?:[number,number,number,number];
  nativeItemHeightPixels?:number;
  nativeTabSelectionRects?:[number,number,number,number][][];
  nativeTabDisplayRect?:[number,number,number,number];
  text:string|{ordinal:number};
}

interface NativeDialogTemplate {
  resourceId:number|null;
  resourceName?:string|null;
  title?:string;
  font?:{
    pointSize:number;
    face:string;
  };
  nativeClientPixels?:[number,number];
  nativeWindowPixels?:[number,number];
  nativeClientOriginPixels?:[number,number];
  dialogBasePixels?:[number,number];
  controls:NativeDialogControl[];
}

interface NativeUiTemplateDocument {
  dialogs:NativeDialogTemplate[];
  menus?:Array<{
    resourceName?:string|null;
    items:Array<NativeMenuEntry>;
  }>;
}

interface NativeMenuEntry {
  flags:number;
  text:string;
  id?:number;
  children?:NativeMenuEntry[];
}

interface NativePartySetupArtDocument {
  panels:{
    roster:{width:number;height:number;url:string};
    selected:{width:number;height:number;url:string};
  };
  backgrounds:Array<{
    index:number;
    role:'optional'|'threshold'|'required';
    width:number;
    height:number;
    url:string;
  }>;
  candidateCards:Array<{
    row:number;
    column:number;
    width:number;
    height:number;
    url:string;
  }>;
}

interface NativeActionMenuPlacement {
  x:number;
  y:number;
  enabled:Readonly<Record<number,boolean>>;
}

interface NativeStrategyRow {
  effectId:number;
  name:string;
  effectText:string;
  cost:number;
  supported:boolean;
  iconIndex:number;
}

interface UnitTerrainMaskRow {
  size:number;
  terrain:number;
  offset:number;
  blocked:boolean[];
}

interface UnitTerrainMaskDocument {
  source:string;
  rows:UnitTerrainMaskRow[];
}

interface SpecialTerrainLayerRow {
  size:number;
  direction:number;
  phase:number;
  maskOffset:number;
  overlayOffset:number;
  blocked:boolean[];
  overlay:number[];
}

interface SpecialTerrainLayerDocument {
  terrain:number;
  rows:SpecialTerrainLayerRow[];
}

interface NativeItemRow {
  itemId:number;
  name:string;
  effect:string;
  stock:number;
  iconUrl?:string;
}

interface NativeUnitInfoView {
  name:string;
  className:string;
  level:number;
  experience:number;
  portraitIndex:number;
  baseStats:[number,number,number,number,number];
  hp:number;
  maxHp:number;
  mp:number;
  maxMp:number;
  attack:number;
  defense:number;
  agility:number;
  luck:number;
  spirit:number;
  gaugeMaximums:[number,number,number,number,number];
  gaugeTypes:[number,number,number,number,number];
  move:number;
  moveText:string;
  money:number;
  actorSlot:number;
  affiliation:number;
  statusText:string;
  moneyVisible:boolean;
  unitId:number;
  x:number;
  y:number;
  equipment:Array<{
    itemId:number;name:string;level:number;experience:number;
    effectText:string;iconUrl?:string;
  }>;
  biography:string;
  battleSummary:string;
  classTraits:{
    className:string;weaponType:string;armorType:string;
    attackRank:string;spiritRank:string;defenseRank:string;
    agilityRank:string;luckRank:string;move:number;
  };
  movementArt:number;
  attackRange:number;
  classDescription:string;
  strategies:Array<{
    name:string;effectText:string;cost:number;supported:boolean;iconIndex:number;
  }>;
  canPrevious:boolean;
  canNext:boolean;
  onPrevious():unknown;
  onNext():unknown;
  onClose():unknown;
}

interface HoveredTerrainHit {
  slot:number;
  x:number;
  y:number;
  terrain:number;
  renderIndex:number;
  label:string;
  anchorX:number;
  anchorY:number;
}

interface NativeSaveDialogRow {
  label:string;
  present:boolean;
  header:NativeSaveListHeader;
}

interface NativeSettingsView {
  sound:boolean;
  music:boolean;
  movementSpeed:number;
  messageSpeed:number;
  autoMaximize:boolean;
  autoMinimap:boolean;
  keepDialogueOpen:boolean;
  dialoguePattern:number;
  dialogueDropdownOpen?:boolean;
  onConfirm(settings:{
    sound:boolean;music:boolean;movementSpeed:number;messageSpeed:number;
    autoMaximize:boolean;autoMinimap:boolean;keepDialogueOpen:boolean;
    dialoguePattern:number;
  }):void;
  onCancel():void;
}

interface NativeToolbarDialog {
  templateId:number;
  title:string;
  headers:string[];
  rows:string[][];
  rosterRows?:readonly NativeRosterRow[];
  rosterFriendly?:boolean;
  rosterGroupControls?:boolean;
  rosterSortColumn?:number;
  rosterSelectedRow?:number;
  onRosterUnit?(unitId:number):void;
  terrainRows?:readonly NativeTerrainRow[];
  itemViews?:{
    weapons:readonly NativeItemOverviewRow[];
    items:readonly NativeItemOverviewRow[];
  };
  itemSelectedRow?:number;
  itemTab?:0|1;
  treasureEntries?:readonly NativeTreasureEntry[];
  treasurePage?:number;
  treasureGridColumns?:number;
  treasureGridVisibleRows?:number;
  treasureSelectedItemId?:number;
  listScroll?:number;
}

interface NativeShopCharacterView {
  unitId:number;
  name:string;
  classId:number;
  className:string;
  level:number;
  experience:number;
  levelCap:number;
  hp:number;
  maxHp:number;
  mp:number;
  maxMp:number;
  attack:number;
  spirit:number;
  defense:number;
  agility:number;
  luck:number;
  move:number;
  portraitUrl?:string;
  weapon?:{
    name:string;level:number;experience:number;
    effect:string;additionalEffect:string;iconUrl?:string;
  };
  armor?:{
    name:string;level:number;experience:number;
    effect:string;additionalEffect:string;iconUrl?:string;
  };
  subItem?:{
    name:string;effect:string;iconUrl?:string;
  };
}

interface NativeShopView {
  resourceId:327|328|329;
  rows:readonly NativeItemOverviewRow[];
  selectedRow?:number;
  scroll?:number;
  money:number;
  character?:NativeShopCharacterView;
  characters?:readonly NativeShopCharacterView[];
  selectedCharacterIndex?:number;
  comboEnabled?:boolean;
  onCharacterSelect?(index:number):void;
  canPrevious?:boolean;
  canNext?:boolean;
  nativeDialogState?():unknown;
  onListSelection?(listControlId:number,index:number):void;
  onRow?(row:NativeItemOverviewRow,index:number):void;
  onPrevious?():void;
  onNext?():void;
  onClose():void;
}

interface NativeStrategyDetailView {
  effectId:number;
  name:string;
  effectLabel:string;
  cost:number;
  targetShape:number;
  effectShape:number;
  iconIndex:number;
  description:string;
  hitareaBytes?:Uint8Array;
  effareaBytes?:Uint8Array;
  originX?:number;
  originY?:number;
  nativeLifecycleState?():unknown;
  onClose():void;
}

interface NativeConfirmView {
  title:string;
  message:string;
  onAccept():void;
  onCancel?():void;
  resourceId?:339|340;
}

export interface NativeNumericDialogResult {
  value:number;
  accepted:boolean;
}

interface NativeNumericDialogView {
  min:number;
  max:number;
  value:number;
  mode:number;
  itemId:number;
  controller:NativeMenuController;
  resolve(result:NativeNumericDialogResult):void;
}

export interface NativeCompactConfirmResult {
  accepted:boolean;
  mode:number;
}

interface NativeCompactConfirmView {
  text:string;
  mode:number;
  controller:NativeMenuController;
  resolve(result:NativeCompactConfirmResult):void;
}

interface NativeMainMenuView {
  onCommand(command:1027|1028|1058|1059):void;
}

interface NativeDialogueView {
  speaker:string;
  text:string;
  choices?:string[];
  choiceDefault?:number;
}

export interface NativePartySetupView {
  state:NativePartySetupState;
  limit:number;
  forced:number[];
  excluded:number[];
  roster:NativePartySetupRosterRow[];
  onHover(x:number,y:number):unknown;
  onLeave():unknown;
  onSortDown(x:number,y:number):unknown;
  onSortMove(x:number,y:number):unknown;
  onSortUp(x:number,y:number):unknown;
  onCandidate(x:number,y:number):unknown;
  onSelected(x:number,y:number):unknown;
  onConfirm():unknown;
  onCancel():unknown;
}

export type SelectionOverlayKind='move'|'attack'|'strategy';

function decodeBase64Bytes(value:string):Uint8Array{
  const binary=atob(value);
  return Uint8Array.from(binary,character=>character.charCodeAt(0));
}

function loadImage(src:string):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error(`Failed to load ${src}`));
    image.src=src;
  });
}

async function loadBytes(src:string):Promise<Uint8Array|undefined>{
  return loadBinaryResource(src);
}

async function loadIndexedPngImage(src:string):Promise<{
  image:HTMLImageElement;indexed:NativeIndexedPng;
}>{
  const bytes=await loadBytes(src);
  if(!bytes)throw new Error(`Failed to load ${src}`);
  const copy=new Uint8Array(bytes);
  const url=URL.createObjectURL(
    new Blob([copy.buffer as ArrayBuffer],{type:'image/png'})
  );
  try{
    const [image,indexed]=await Promise.all([
      loadImage(url),decodeNativeIndexedPng(bytes)
    ]);
    return {image,indexed};
  }finally{
    URL.revokeObjectURL(url);
  }
}

export class BattleCanvas {
  private readonly context:CanvasRenderingContext2D;
  private readonly minimapWindow:HTMLElement;
  private readonly minimapCanvas:HTMLCanvasElement;
  private readonly minimapContext:CanvasRenderingContext2D;
  private map?:HTMLImageElement;
  private nativeBattleMapIndices?:NativeIndexedPng;
  nativeBattleMapAsset='';
  private minimapImage?:HTMLImageElement;
  private campaignMap?:HTMLCanvasElement;
  private campaignMapInfo?:{
    backgroundIndex:number;paletteIndex:number;width:number;height:number;
    layout:'tiled'|'linear';
  };
  private campaignObjects?:HTMLCanvasElement;
  private campaignObjectInfo?:NativeCampaignObjectResult;
  private nativeCampaignObjectRuntime?:NativeCampaignObjectRuntime;
  private campaignPalette?:Uint8Array;
  private nativeCampaignPmapBytes?:Uint8Array;
  private nativeCampaignPmapObjectBytes?:Uint8Array;
  private nativeCampaignOriginX=0;
  private nativeCampaignOriginY=0;
  private readonly nativeCampaignEffectIdentities=new Set<number>();
  private readonly weatherFrames:HTMLCanvasElement[][]=[];
  private nativeEffectSpawnTrace?:{
    identity:number;stage:string;error?:string;
  };
  private toolbarImage?:HTMLImageElement;
  private compactToolbarImage?:HTMLImageElement;
  private disabledToolbarImage?:HTMLImageElement;
  private compactDisabledToolbarImage?:HTMLImageElement;
  private toolbarIndicatorImages:HTMLImageElement[]=[];
  private markerImage?:HTMLImageElement;
  private nativeConfirmIcon?:HTMLImageElement;
  private readonly nativeTerrainIcons=new Map<number,HTMLImageElement>();
  private nativeGateContainer?:NativeE5Container;
  private readonly nativeGateFrames=new Map<number,HTMLCanvasElement[]>();
  private readonly nativeGateIndexFrames=new Map<number,Uint8Array[]>();
  private nativeBattlePhaseTransition?:{
    columns:number;
    rows:number;
    hatchColor:number;
    revealed:Set<number>;
    clearing:boolean;
    text:Array<{
      label:string;
      rect:{left:number;top:number;right:number;bottom:number};
      panelSize:number;
      color:number;
      offset:number;
    }>;
  };
  private readonly nativeItemIcons=new Map<string,HTMLImageElement>();
  private readonly unitImages=new Map<number,HTMLImageElement>();
  private readonly attackImages=new Map<number,HTMLImageElement>();
  private readonly rawAttackImages=new Map<number,Uint8Array>();
  private readonly rawSpecialImages=new Map<number,Uint8Array>();
  private readonly attackFlashImages=new Map<string,HTMLCanvasElement>();
  private readonly specialFlashImages=new Map<string,HTMLCanvasElement>();
  private readonly actedUnitImages=new Map<number,HTMLImageElement>();
  private readonly statusIconImages=new Map<number,HTMLImageElement>();
  private readonly statusIconIndexRows=new Map<number,{
    width:number;height:number;indices:Uint8Array;
  }>();
  private readonly nativeStatusIconImages=new Map<number,HTMLCanvasElement>();
  private readonly rawMovementImages=new Map<number,Uint8Array>();
  private readonly partySetupPortraitRaw=new Map<number,Uint8Array>();
  private nativeMarkBytes?:Uint8Array;
  private readonly nativeMarkEffectDraws:Array<{
    effectType:number;resourceOffset:number;
    x:number;y:number;width:number;height:number;
  }>=[];
  private readonly rawHitareaImages=new Map<number,Uint8Array>();
  private readonly rawEffareaImages=new Map<number,Uint8Array>();
  private readonly hitareaLoading=new Set<number>();
  private readonly effareaLoading=new Set<number>();
  private readonly hitareaFrames=new Map<string,HTMLCanvasElement>();
  private readonly effareaFrames=new Map<string,HTMLCanvasElement>();
  private readonly statusUnitImages=new Map<string,HTMLCanvasElement>();
  private readonly unitTerrainMaskRows=new Map<string,boolean[]>();
  private readonly terrainClippedUnitImages=new Map<string,HTMLCanvasElement>();
  private readonly terrainClippedAttackImages=new Map<string,HTMLCanvasElement>();
  private readonly meffRaw=new Map<number,Uint8Array>();
  private readonly meffFrames=new Map<string,HTMLCanvasElement>();
  private readonly fireOverlayFrames:HTMLCanvasElement[]=[];
  private nativeTerrainIndexCache=
    new WeakMap<CanvasImageSource,Int16Array>();
  private nativeStoryActorIndexCache=
    new WeakMap<CanvasImageSource,Int16Array>();
  private meffLayouts:MeffLayout[]=[];
  private paletteLookup?:Uint8Array;
  private scenePalette?:number[];
  private nativeScenePalette?:number[];
  private nativePaletteLookup?:Uint8Array;
  private mapPalette?:Uint8Array;
  private readonly mcallResources=new Map<number,Uint8Array>();
  private readonly mcallLayoutEntries=mcallLayouts as McallLayout[];
  private readonly nativeMcallPresentationHistory:Array<{
    index:number;x:number;y:number;focus:boolean;
    frameTicks:number[];trailingTicks:number;
    coordinateSpace?:'cell'|'client';centerX?:number;centerY?:number;
  }>=[];
  private nativeMcallFrameTrace?:{
    frame:number;mapIndexPixels:number;unitIndexPixels:number;
    rangeIndexPixels:number;markerIndexPixels:number;gateIndexPixels:number;
    replacementIndexPixels:number;storyIndexPixels:number;
    effectIndexPixels:number;recoveredPixels:number;
  };
  private readonly specialImages=new Map<number,HTMLImageElement>();
  private preparedMcall?:number;
  private cameraY=0;
  private cameraX=0;
  private selected?:S00UnitView;
  private hoveredUnit?:S00UnitView;
  private hoveredTerrain?:HoveredTerrainHit;
  private nativeBattleRenderProjection?:Int16Array;
  private nativeEffectSurfaceTrace?:{
    recordIndex:number;hasPmap:boolean;sourcePointer:number;
    resourceLength:number;width:number;height:number;x:number;y:number;
  };
  private nativeBattleRenderSlots:NativeBattleRenderSlot[]=
    Array.from({length:0x80},(_,recordIndex)=>({
      bytes:new Uint8Array(0x40),recordIndex
    }));
  private readonly nativeBattleRenderSlotByUnit=
    new Map<S00UnitView,number>();
  private readonly unsupportedNativeEffectRecords=new Set<number>();
  private drawScheduled=false;
  private nativePresentationDrawSuspended=false;
  private nativePresentationFrameDrawn=false;
  private nativeDialogueActionFrame?:{
    unit:S00UnitView;action:number;surfaceOffset:number;
    x:number;y:number;width:number;height:number;callIndex:number;
  };
  private nativeActionPresentationClock?:{
    wasAnimating:boolean;previousPhase:number|undefined;
  };
  private nativeSurfaceInitialized=false;
  private nativeStartupSurfaceOwned=false;
  private nativeBattleEntryTitleImage?:HTMLCanvasElement;
  private nativeProgressGaugeDisplay?:number;
  private readonly nativeProgressGaugeFrames:number[]=[];
  private readonly nameTooltipState:NativeNameTooltipState={
    visible:false,text:'',anchorX:0,anchorY:0
  };
  private readonly hoverSelectionState:NativeHoverSelectionState={
    enabled:true,lastIndex:0,slot:0xffff,name:'',renderIndex:0xffff
  };
  private effectSelectionPreviousIndex=0xffff;
  private effectSelectionSelectedIndex=0xffff;
  private effectSelectionMarkerPointer=0;
  private nativeCursorModeReapplyGeneration=0;
  private effectSelectionMouseAction=0;
  private effectSelectionPreviousMouseAction=0;
  private readonly campaignMapOverlayWords=new Uint16Array(4000);
  private effectSelectionLoopTrace?:{
    calls:readonly string[];sceneIdentity?:number;
    result:number;yielded:boolean;
  };
  private tooltipCursorX=0;
  private tooltipCursorY=0;
  private tooltipButtons=0;
  private readonly tooltipMouseBytes=new Uint8Array(0x40);
  private reach?:number[];
  private reachKind:SelectionOverlayKind='move';
  private influence?:number[];
  private influenceContext0x64=0;
  private influenceManual0x68=0;
  private readonly rangeHatches=new Map<number,HTMLCanvasElement>();
  private readonly rangeHatchMasks=new Map<number,Uint8Array>();
  private readonly battlefieldRangeView={bytes:new Uint8Array(0x1b90)};
  private readonly battleHoverCellState={
    view:this.battlefieldRangeView,
    cache:Uint8Array.of(0xff,0xff),
    initialized:false
  };
  private readonly edgeScrollCamera={x:0,y:0,width:0,height:0};
  private readonly edgeScrollMouseState={
    bytes:new Uint8Array(0x40),
    window:undefined as unknown
  };
  private readonly nativePointerInputState:NativePointerInputState={
    window:undefined,cursorX:0,cursorY:0,x:0,y:0,
    leftPrevious:0,leftCurrent:0,rightPrevious:0,rightCurrent:0
  };
  private readonly edgeScrollTimer={value:0};
  private readonly edgeScrollDirection={value:0};
  private edgeScrollInterval?:number;
  private pointerPixel={x:0,y:0};
  private pointerInsideBattlefield=false;
  private pointerPositionValid=false;
  private latestClientPointer={x:0,y:0,buttons:0,valid:false};
  private battlefieldRangeViewWidth=-1;
  private battlefieldRangeViewHeight=-1;
  private animating=false;
  private readonly hiddenUnits=new Set<S00UnitView>();
  private readonly presentationUnits=new Set<S00UnitView>();
  private readonly nativeUnitPresentationPoses=
    new Map<S00UnitView,NativeUnitPresentationPose>();
  private nativeAnimationPhaseOverride?:number;
  private attackPresentation?:AttackPresentationState;
  private nativeAttackEffectOverlay?:{
    unit:S00UnitView;
    image:HTMLCanvasElement;
  };
  private nativeItemActionOverlay?:{
    image:HTMLCanvasElement;x:number;y:number;
  };
  private nativeItemContainer?:NativeE5Container;
  private nativeItemContainerBytes?:Uint8Array;
  private readonly nativeItemIndices=new Map<number,Uint8Array>();
  private readonly nativeItemActionHistory:Array<{
    phase:'source-raised'|'source-origin'|'target-blend';
    frame?:number;
    x:number;y:number;
    sourceHash?:number;destinationHash?:number;
    itemSourceHash?:number;outputHash?:number;
    knownPixels?:number;mapPixels?:number;recoveredPixels?:number;
    recoveredSample?:{
      x:number;y:number;pixel:number[];mapIndex?:number;mapColor?:number[];
    };
  }>=[];
  private unitRemoval?:UnitRemovalState;
  private auxiliaryPresentation?:AuxiliaryPresentationState;
  private battleText?:{unit:S00UnitView;text:string};
  private nativeBattleHint?:{
    text:string;left:number;bottomY:number;panelWidth:number;columns:number;
  };
  private readonly nativeBattleHintHistory:string[]=[];
  private nativeEquipmentGrowthTimer?:number;
  private nativeEquipmentGrowthTrace?:{
    unitIndex:number;slot:number;message?:string;
    iconIndex?:number;iconPainted?:boolean;
  };
  private readonly targetResourcePresentationHistory:Array<{
    unitId:number;branch:'detail'|'compact';
    frames:Array<{hp:number;mp:number}>;
    itemFrames:number;finalWait:number;
    currentStatus:number;frameCellX:number;frameCellY:number;
    objectSelector:number;
    cameraX:number;cameraY:number;viewportWidth:number;viewportHeight:number;
  }>=[];
  private readonly rangeViewPresentationHistory:Array<{
    kind:'unit-info'|'target-resource';unitId:number;
    frameCellX:number;frameCellY:number;width:number;height:number;
    cameraX:number;cameraY:number;sourceX:number;sourceY:number;
  }>=[];
  private nativeTargetResourceOverlay?:{
    unit:S00UnitView;
    branch:'detail'|'compact';
    frameHeight:2|3;
    className:string;
    frames:Array<{hp:number;mp:number;status:number}>;
    frameIndex:number;
    itemGrowth0:number;
    itemGrowth1:number;
    phase:'static'|'values'|'items';
    itemFrameOffset:number;
    itemValue0:number;
    itemValue1:number;
    frameCellX:number;
    frameCellY:number;
    cleanPreDarkFrame:ImageData;
    cleanPreDarkFramePhase1:ImageData;
    preDarkFrame:ImageData;
    preDarkFramePhase1:ImageData;
    darkenedFrame:ImageData;
    shadowPaletteIndex:number;
    animationPhaseOverride?:number;
  };
  private nativeBattleUnitInformationOverlay?:{
    x:number;y:number;image:HTMLCanvasElement;changedPixels:number;
    paintedPixels:number;indices:Uint8Array;originalIndices:Uint8Array;
    glyphTrace:Array<{
      code:number;x:number;y:number;foreground:number;green:number;
      shadow:number;shadowMode:number;
    }>;
    textTrace:Array<{bytes:number[];cursorBefore:number;cursorAfter:number}>;
    blitTrace:Array<{
      x:number;y:number;width:number;height:number;mode:number;operation:number;
      clip:{x:number;y:number;right:number;bottom:number}|undefined;
      origin:{x:number;y:number};
    }>;
  };
  private battleTextPaneFlag=0;
  private battleTextLastRecord:unknown;
  private readonly nativeBattleTextImages=
    new Map<string,HTMLCanvasElement>();
  private battleTextPanelLayout?:{
    panelX:number;panelY:number;captureX:number;captureY:number;
    horizontal:number;
    orientation:number;isActor:boolean;width:number;height:number;
    portraitIndex?:number;
    effectType?:number;effectX?:number;effectY?:number;
    effectResourceOffset?:number;effectIconX?:number;effectIconY?:number;
    portraitX?:number;portraitY?:number;pointerX?:number;pointerY?:number;
  };
  private debugCoordinates=false;
  private portraitBank?:PortraitBank;
  private readonly portraitImages=new Map<string,HTMLCanvasElement>();
  private readonly storyActors=new Map<number,StoryActorSprite>();
  private storyTextLines:string[]=[];
  private storyTextRows:number[]=[];
  private storyTextCursorY=0x170;
  private storyTextBackdrop?:ImageData;
  private storyTextPanelIndices?:Uint8Array;
  private storyTextHistoryRestorePending=true;
  private hudMapName='S_00';
  private hudTurnName='';
  private hudTurnCurrent=0;
  private hudTurnLimit=0;
  private hudBattleActive=false;
  private hudBattleToolbarActive=false;
  private hudBattlefieldActive=false;
  private hudBattleEntryPending=false;
  private hudStoryHeaderLabels=false;
  private hudCompactToolbar=false;
  private nativeSmallMapVisible=false;
  private nativeSmallMapSuppressedByMinimize=false;
  private readonly smallMapViewport:NativeSmallMapViewportState={
    visible:false,left:0,top:0,right:0,bottom:0
  };
  private readonly smallMapDragState={bytes:new Uint8Array(0x50)};
  private readonly smallMapDragConfiguration={bytes:new Uint8Array(0x51c)};
  private readonly smallMapDragView={bytes:new Uint8Array(0x70)};
  private smallMapDragging=false;
  private smallMapDragPointerId?:number;
  private smallMapDragStartCameraX=0;
  private smallMapDragStartCameraY=0;
  private smallMapDragStartX=0;
  private smallMapDragStartY=0;
  private smallMapDragCurrentX=0;
  private smallMapDragCurrentY=0;
  private smallMapDragSelection?:{
    left:number;top:number;right:number;bottom:number;
  };
  private readonly nativeHudControls=new Map<number,NativeBattleHudControl>();
  private readonly nativeHudClassRecords:NativeWindowClassRegistration[]=[];
  private actionMenuTemplate?:NativeDialogTemplate;
  private readonly nativeModalCaptions=new Map<string,{
    active:HTMLImageElement;inactive:HTMLImageElement
  }>();
  private readonly nativeShopComboButtons=new Map<number,HTMLImageElement>();
  private readonly nativeShopComboFields=new Map<number,HTMLImageElement>();
  private readonly nativeShopComboDisabled=new Map<number,HTMLImageElement>();
  private nativeDialogTopLayer=-1;
  private nativeDialogRenderLayer=-1;
  private nativeDialogClosePressed=false;
  private nativeDialogCloseRelease?:()=>void;
  private nativeWindowActive=true;
  private readonly actionMenuIcons:HTMLImageElement[]=[];
  private readonly actionMenuDisabledIcons:{
    left:HTMLImageElement;right:HTMLImageElement
  }[]=[];
  private readonly strategyIcons=new Map<number,HTMLImageElement>();
  private readonly strategyLargeIcons=new Map<number,HTMLImageElement>();
  private readonly disabledActionMenuIcons=new Map<
    HTMLImageElement,{highlight:HTMLCanvasElement;shadow:HTMLCanvasElement}
  >();
  private actionMenuPlacement?:NativeActionMenuPlacement;
  private actionMenuPointer?:{controlId:number;pressed:boolean};
  private actionMenuFocusControlId?:number;
  private nativeDialogPatternOrigin?:{x:number;y:number};
  private strategyMenuTemplate?:NativeDialogTemplate;
  private strategyMenuRows?:readonly NativeStrategyRow[];
  private strategyMenuLayout?:NativeStrategyPopupLayout;
  private strategyMenuMp=0;
  readonly strategyMpTrace:string[]=[];
  private strategyMenuMaximumMp=0;
  private strategyMenuName='';
  private strategyMenuScroll=0;
  private strategyMenuSelectedRow=-1;
  private itemMenuTemplate?:NativeDialogTemplate;
  private itemMenuRows?:readonly NativeItemRow[];
  private itemMenuLoadGeneration=0;
  private itemMenuLoadPending=false;
  private itemMenuScroll=0;
  private itemMenuHoverRow?:number;
  private itemMenuSelectedRow?:number;
  private unitInfoTemplate?:NativeDialogTemplate;
  private readonly unitInfoPageTemplates=new Map<number,NativeDialogTemplate>();
  private unitInfoView?:NativeUnitInfoView;
  private unitInfoTab=0;
  private readonly unitInfoTabStrips=new Map<number,HTMLImageElement>();
  private readonly unitInfoTabFrames=new Map<number,HTMLImageElement>();
  private readonly unitInfoGroupFaces=new Map<number,HTMLImageElement>();
  private readonly unitInfoRootGroupFaces=new Map<number,HTMLImageElement>();
  private readonly unitInfoAdditionalGroupFaces=
    new Map<string,HTMLImageElement>();
  private readonly unitInfoStaticBackgrounds=new Map<number,HTMLImageElement>();
  private unitInfoMovementBackground?:HTMLImageElement;
  private unitInfoPageBackground?:HTMLImageElement;
  private unitInfoStrategyHeader?:HTMLImageElement;
  private unitInfoLoadGeneration=0;
  private unitInfoLoadPending=false;
  private readonly ownerDrawTabFrameState={
    class8Initialized:true,class1Initialized:true
  };
  private unitInfoValueRedrawQueued=false;
  readonly unitInfoAbilityGaugeClipTrace:Array<{
    controlId:number;color:number;
    clip:{left:number;top:number;right:number;bottom:number}|undefined;
    applyExcluded:boolean;
    excluded:{left:number;top:number;right:number;bottom:number}|undefined;
  }>=[];
  private readonly unitInfoPageScroll=new Map<number,number>();
  private saveDialogTemplates=new Map<number,NativeDialogTemplate>();
  private saveDialogMode?:'save'|'load';
  private saveDialogRows?:readonly NativeSaveDialogRow[];
  private saveDialogSelected=0xffffffff;
  private saveDialogHover?:number;
  private saveDialogButtonPressed?:number;
  private settingsTemplate?:NativeDialogTemplate;
  private settingsView?:NativeSettingsView;
  private settingsControlPressed?:number;
  private settingsControlPointerInside=true;
  private settingsComboHover?:number;
  private settingsButtonPressed?:number;
  private settingsButtonPointerInside=true;
  private readonly toolbarDialogTemplates=new Map<number,NativeDialogTemplate>();
  private toolbarDialog?:NativeToolbarDialog;
  private toolbarDialogLoadGeneration=0;
  private toolbarDialogLoadPending=false;
  private shopView?:NativeShopView;
  private shopLoadGeneration=0;
  private shopLoadPending=false;
  private shopHoverRow?:number;
  private shopComboOpen=false;
  private shopComboHover?:number;
  private strategyDetailView?:NativeStrategyDetailView;
  private strategyDetailLoadGeneration=0;
  private strategyDetailLoadPending=false;
  private shopPortrait?:HTMLImageElement;
  private numericDialog?:NativeNumericDialogView;
  private compactConfirmDialog?:NativeCompactConfirmView;
  private effectObjectInitialization?:{
    rebuildObjects:number;suppressionFlag:number;calls:readonly string[];
  };
  private nativeBattleEffectTable?:NativeRecord[];
  private nativePmapObjectBytes?:Uint8Array;
  private nativeBattlePmapBytes?:Uint8Array;
  private readonly nativePmapMapWords=new Uint16Array(0x4e20);
  private nativePmapInitializationState?:{
    sceneByte:number;selector:number;archiveIndex:number;
    storedSelector:number;mapWords:number;calls:readonly string[];
  };
  private nativeEffectObjectBinding?:NativeEffectObjectBindResult;
  private nativeEffectObjectBindingTask?:Promise<NativeEffectObjectBindResult>;
  private nativeEffectObjectBindingRefreshPending=false;
  private nativeEffectObjectBindingError?:string;
  private nativeCampaignObjectRefreshTail:Promise<void>=Promise.resolve();
  private nativeGameRng?:NativeGameRng;
  private nativeEffectObjectCache?:NativeEffectObjectCache;
  private readonly nativeRuntimeEffectResources=
    new Map<number,Uint8Array>();
  private readonly nativeEffectDirectionFlags={value:0};
  private readonly nativeEffectPathBuffers=new Map<number,Uint8Array>();
  private readonly nativeEffectPathArena=new Uint8Array(0x8000);
  private nativeEffectTargetState?:NativeEffectTargetResult;
  private readonly nativeEffectTargetTrace:Array<{
    identity:number;x:number;y:number;trailing:number;
    status:number;recordIndex:number;pathBit:number;observedAt:number;
    completedAt:number;beforeFlags:number;afterFlags:number;
    screenX:number;screenY:number;direction:number;state:number;
    pathOffset:number;
  }>=[];
  private nativeEffectLastTick=-1;
  private nativeEffectTickTask?:Promise<void>;
  private nativeEffectTickRequestPending=false;
  private nativeFireOverlayFrame=-1;
  private nativeEffectFallbackFadeTrace?:{
    levels:number[];holdTicks:number;ownerResumed:boolean;
  };
  private mainMenuView?:NativeMainMenuView;
  private mainMenuHover?:1027|1028|1058|1059;
  private mainMenuPressed?:1027|1028|1058|1059;
  private nativeMainMenuActiveImage?:HTMLImageElement;
  private nativeMainMenuInactiveImage?:HTMLImageElement;
  private readonly menuRoots:Array<{
    root:HTMLElement;trigger:HTMLButtonElement;
  }>=[];
  private readonly windowFrame:HTMLElement;
  private nativeWindowMaximized=true;
  private nativeWindowMinimized=false;
  private confirmView?:NativeConfirmView;
  private dialogueView?:NativeDialogueView;
  private dialogueUnitId?:number;
  private dialoguePaneFlag=1;
  private dialogueChoiceDefault=0xffff;
  private dialogueChoiceHover=-1;
  private dialogueChoicePressed=-1;
  private dialogueChoiceFadeFrame=0;
  private readonly dialogueChoiceFadeFrames:number[]=[];
  private dialogueChoiceInputReady=false;
  private dialogueChoiceFadeTimer?:number;
  private dialogueChoiceReady?:Promise<void>;
  private dialogueChoiceReadyResolve?:()=>void;
  private dialoguePanelLayout?:{
    panelX:number;panelY:number;width:number;height:number;
    horizontal:number;activeCharacter:boolean;
    portraitX?:number;portraitY?:number;
    pointerX?:number;pointerY?:number;
  };
  private pendingBattleTextAdvance?:()=>void;
  private pendingStoryTextAdvance?:()=>void;
  private pendingNativePreviewAdvance?:()=>void;
  nativePreviewPacingEnabled=true;
  autoAdvanceNativeBattleText=false;
  private partySetupTemplate?:NativeDialogTemplate;
  private partySetupView?:NativePartySetupView;
  private partySetupSortPressed=false;
  private partySetupLoadGeneration=0;
  private partySetupLoadPending=false;
  private partySetupRosterBackground?:Uint8Array;
  private partySetupSelectedBackground?:Uint8Array;
  private partySetupTooltip?:{
    candidate:number;text:string;x:number;y:number;drawY:number;
    candidateX:number;candidateY:number;cellX:number;gbkByteLength:number;
  };
  private partySetupPanelCanvases?:{
    palette:ArrayLike<number>;roster:HTMLCanvasElement;selected:HTMLCanvasElement;
  };
  private readonly partySetupSlotBackgrounds=new Map<number,Uint8Array>();
  private readonly partySetupCandidateCards=new Map<number,Uint8Array>();
  private readonly partySetupSlotImages=new Map<number,HTMLCanvasElement>();
  private readonly partySetupMovementFrames=new Map<string,HTMLCanvasElement>();
  private readonly partySetupMovementLoading=new Set<number>();
  private readonly nativeProgressPatterns=new Map<number,HTMLCanvasElement>();
  private readonly nativeStretchedProgressPatterns=
    new Map<string,HTMLCanvasElement>();
  private readonly nativeGlyphMasks=new Map<string,Uint8Array>();
  private readonly nativeGlyphMaskImages=new Map<string,HTMLCanvasElement>();
  private readonly nativeToolbarEnabledCommands=new Map<number,boolean>();
  private readonly nativeToolbarDisabledImages=
    new Map<string,HTMLCanvasElement>();
  private nativeSystemFacePatternCanvas?:HTMLCanvasElement;
  private readonly nativeListSurfaceCanvases=new Map<string,HTMLCanvasElement>();
  private readonly nativeCursor:NativeCursorHost;
  private nativeBattleStartupCursorTracker!:NativeCursorTrackerState;
  private nativeBattleStartupTrace?:{
    calls:readonly {
      address:string;
      arguments:readonly (string|number|boolean)[];
    }[];
    nestedHostCalls:readonly string[];
    screen:readonly [number,number];
    cursorMode:number;
    cursorBytes:readonly number[];
    presentationBlits:readonly {
      x:number;y:number;width:number;height:number;
    }[];
    presentationRequests:readonly {
      kind:'video'|'blit'|'delay'|'fade';
      mode?:number;source?:string;x?:number;y?:number;
      width?:number;height?:number;milliseconds?:number;
      arguments?:readonly number[];
      direction?:'clear'|'in'|'out';
    }[];
    completed:boolean;
    drawSuppressionMaximum:number;
    drawSuppressionDepth:number;
    error?:string;
  };
  nativeStartupPresentationEnabled=false;
  nativeMediaPresentationEnabled=false;
  onNativeStartupPresentationReady?:()=>void;
  onNativeMenuLoopExit?:()=>void;
  private nativeStartupPresentationReadyNotified=false;
  private nativeDrawSuppressionDepth=0;
  private nativeStartupDrawSuppressionMaximum=0;
  private nativeBattleGameOverVisible=false;
  private nativeBattleGameOverPromptTimer?:number;
  private nativeBattleRetryTrace?:{
    calls:string[];chapterCalls:string[];result?:number;
  };
  private nativeBattleExitVisible=false;
  private nativeBattleExitFadeStep=10;
  private readonly nativeBattleExitFadeHistory:number[]=[];
  private nativeBattleExitIndexedFrame?:{
    indices:Uint8Array;palette:Uint8Array;
  };
  private readonly nativeBattleExitFadeFrames=new Map<number,HTMLCanvasElement>();
  private readonly nativeBattleLogoIndexedImages=new Map<string,{
    indices:Uint8Array;palette:Uint8Array;width:number;height:number;
    transparentIndex?:number;
  }>();
  private readonly nativeStartupFadeImages=new Map<string,HTMLCanvasElement>();
  private nativeStartupPaletteLevel=10;
  private readonly nativeStartupFadeTrace:Array<{
    direction:'clear'|'in'|'out';levels:number[];
  }>=[];
  private nativeStartupPresentationStill?:Array<{
    source:string;x:number;y:number;width:number;height:number;
  }>;
  private nativeStartupVideoFrame?:{
    video:HTMLVideoElement;width:number;height:number;
  };
  private nativeStartupVideoSkipState?:{
    mode:number;arguments:number[];skipEnabled:boolean;skipped:boolean;
  };
  private nativeStartupPresentationGeneration=0;
  private nativeStartupVideoAbort?:()=>void;
  private nativeStartupVideoAudioMuted=true;
  private nativeMediaAudioHardMuted=false;
  private nativeMediaPresentationTrace?:{
    mode:number;started:boolean;audioMuted:boolean;
    arguments:number[];skipEnabled:boolean;skipped:boolean;
  };
  private readonly nativeBattleLogoImages=new Map<string,HTMLCanvasElement>();
  private readonly nativeBattleStartupGdiState={value:0};
  private readonly nativeFloatingWindows:NativeFloatingWindows;
  private nativeFloatingFollowsViewport=true;

  constructor(
    private readonly canvas:HTMLCanvasElement,
    private readonly state:S00State,
    private readonly onTile:(x:number,y:number,unitSlot?:number)=>void,
    private readonly onCommand:(commandId:number)=>void=()=>{},
    private readonly onRightClick:(x:number,y:number)=>void=()=>{},
    private readonly onNativeSound:(id:number)=>void=()=>{},
    private readonly onFloatingCommand:(index:number)=>void=()=>{},
    private readonly onCampaignObject:
      (effectIndex:number,identity:number)=>void=()=>{},
    private readonly onNativeSelectionFrame:()=>void=()=>{},
    private readonly onNativeWindowMedia:
      (event:NativeBattleWindowMediaEvent)=>void=()=>{}
  ){
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    this.context=context;
    context.imageSmoothingEnabled=false;
    const parent=canvas.parentElement;
    if(!parent)throw new Error('Battle canvas parent is missing');
    const frame=document.createElement('section');
    frame.className='native-window-frame';
    this.windowFrame=frame;
    const titlebar=document.createElement('div');
    titlebar.className='native-window-titlebar';
    const titleIcon=document.createElement('img');
    titleIcon.className='native-window-icon';
    titleIcon.src='/assets/ui/native-confirm-137.png';
    titleIcon.alt='';
    titleIcon.draggable=false;
    const titleText=document.createElement('strong');
    titleText.textContent='\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20';
    const titleControls=document.createElement('span');
    titleControls.className='native-window-controls';
    const minimizeButton=document.createElement('button');
    minimizeButton.type='button';
    minimizeButton.textContent='\u2212';
    minimizeButton.setAttribute('aria-label','\u6700\u5c0f\u5316');
    const maximizeButton=document.createElement('button');
    maximizeButton.type='button';
    maximizeButton.textContent='\u25a1';
    maximizeButton.setAttribute('aria-label','\u6700\u5927\u5316');
    const closeButton=document.createElement('button');
    closeButton.type='button';
    closeButton.textContent='\u00d7';
    closeButton.setAttribute('aria-label','\u5173\u95ed');
    titleControls.append(minimizeButton,maximizeButton,closeButton);
    const applyWindowMode=()=>{
      this.windowFrame.dataset.minimized=String(this.nativeWindowMinimized);
      this.draw();
    };
    const battleWindowView=()=>({
      bytes:this.state.memory.bytes.subarray(
        0x004b4250-this.state.memory.base,
        0x004b4250-this.state.memory.base+0x54
      )
    });
    const windowHost={
      minimize:()=>{
        this.nativeWindowMinimized=true;
        if(this.nativeSmallMapVisible){
          this.nativeSmallMapSuppressedByMinimize=true;
          this.nativeSmallMapVisible=false;
        }
        applyWindowMode();
      },
      restore:()=>{
        this.nativeWindowMinimized=false;
        if(this.nativeSmallMapSuppressedByMinimize){
          this.nativeSmallMapSuppressedByMinimize=false;
          this.nativeSmallMapVisible=true;
        }
        applyWindowMode();
      },
      maximize:()=>{
        this.nativeWindowMaximized=true;
        this.nativeWindowMinimized=false;
        applyWindowMode();
      },
      nativeCloseMciDeviceWrapper41f8ba:()=>{
        this.nativeStartupVideoFrame?.video.pause();
        this.onNativeWindowMedia('mci-close');
      },
      nativePauseCdAudio4744fb:()=>this.onNativeWindowMedia('cd-pause'),
      nativeSilenceBusySound47471e:()=>this.onNativeWindowMedia('sound-silence'),
      nativeReplayPendingSound47473c:()=>this.onNativeWindowMedia('sound-replay'),
      nativeResumeCdAudio474516:()=>this.onNativeWindowMedia('cd-resume'),
      nativePlayMciParentWindow41f8c9:()=>{
        const video=this.nativeStartupVideoFrame?.video;
        if(video)void video.play().catch(()=>{});
        this.onNativeWindowMedia('mci-play');
      }
    };
    const restoreMaximizedWindow=()=>nativeRestoreBattleWindow(battleWindowView(),{
      ...windowHost,
      minimize:windowHost.minimize,
      restore:()=>{
        this.nativeWindowMaximized=false;
        this.nativeWindowMinimized=false;
        if(this.nativeSmallMapSuppressedByMinimize){
          this.nativeSmallMapSuppressedByMinimize=false;
          this.nativeSmallMapVisible=true;
        }
        applyWindowMode();
      },
      maximize:windowHost.maximize
    });
    minimizeButton.addEventListener('click',()=>{
      if(this.nativeWindowMinimized){
        nativeRestoreBattleWindow(battleWindowView(),windowHost);
      }else{
        nativeMinimizeBattleWindow(battleWindowView(),windowHost);
      }
    });
    maximizeButton.addEventListener('click',()=>{
      if(this.nativeWindowMaximized){
        restoreMaximizedWindow();
      }else{
        nativeMaximizeBattleWindow(windowHost);
      }
    });
    // 0x474E57 WM_NCLBUTTONDBLCLK only suppresses caption activation when
    // WS_MAXIMIZEBOX is absent. The native battle style is 0x023F0000, so a
    // double click on HTCAPTION follows DefWindowProc's maximize/restore rule.
    titlebar.addEventListener('dblclick',event=>{
      const target=event.target;
      if(target instanceof Element&&target.closest('button'))return;
      event.preventDefault();
      const icon=titleIcon.getBoundingClientRect();
      if(
        event.clientX>=icon.left&&event.clientX<icon.right
        &&event.clientY>=icon.top&&event.clientY<icon.bottom
      ){
        // DefWindowProc's HTSYSMENU double-click closes the top-level window.
        this.onCommand(104);
        return;
      }
      if(this.nativeWindowMaximized)restoreMaximizedWindow();
      else nativeMaximizeBattleWindow(windowHost);
    });
    closeButton.addEventListener('click',()=>this.onCommand(104));
    titlebar.append(titleIcon,titleText,titleControls);
    const menubar=document.createElement('nav');
    menubar.className='native-menu-bar';
    menubar.setAttribute('aria-label','\u6e38\u620f\u83dc\u5355');
    const blockNativeChromeSelection=(element:HTMLElement)=>{
      element.addEventListener('selectstart',event=>event.preventDefault());
      element.addEventListener('dragstart',event=>event.preventDefault());
    };
    // Win32 chrome has no document-selection state. Keep the boundary on the
    // complete frame so dynamically inserted captions and child controls
    // inherit the same non-selectable behaviour while retaining hover/press.
    blockNativeChromeSelection(frame);
    blockNativeChromeSelection(titlebar);
    blockNativeChromeSelection(menubar);
    const appMenu=(nativeUiTemplates as unknown as NativeUiTemplateDocument)
      .menus?.find(menu=>menu.resourceName==='APPMENU');
    let openMenu:HTMLElement|undefined;
    const enabledPopupItems=(root:HTMLElement)=>
      [...root.querySelectorAll<HTMLButtonElement>(
        '.native-menu-popup button:not(:disabled)'
      )];
    const focusPopupItem=(root:HTMLElement,offset:number)=>{
      const items=enabledPopupItems(root);
      if(items.length===0)return;
      const current=items.indexOf(document.activeElement as HTMLButtonElement);
      const index=current<0
        ?offset<0?items.length-1:0
        :(current+offset+items.length)%items.length;
      items[index]!.focus();
    };
    const openRoot=(root:HTMLElement,focusFirst=false)=>{
      if(openMenu!==root){
        closeMenus(false);
        openMenu=root;
        root.dataset.open='true';
      }
      const trigger=root.querySelector<HTMLButtonElement>(
        ':scope > button'
      );
      trigger?.setAttribute('aria-expanded','true');
      if(focusFirst)focusPopupItem(root,1);
    };
    const moveRoot=(root:HTMLElement,offset:number)=>{
      const current=this.menuRoots.findIndex(entry=>entry.root===root);
      if(current<0||this.menuRoots.length===0)return;
      const next=(current+offset+this.menuRoots.length)
        %this.menuRoots.length;
      const target=this.menuRoots[next]!;
      openRoot(target.root,true);
    };
    const closeMenus=(exitMenuLoop=true)=>{
      const wasOpen=openMenu!==undefined;
      if(openMenu){
        openMenu.removeAttribute('data-open');
        openMenu.querySelector<HTMLButtonElement>(
          ':scope > button'
        )?.setAttribute('aria-expanded','false');
      }
      openMenu=undefined;
      if(wasOpen&&exitMenuLoop)this.onNativeMenuLoopExit?.();
    };
    for(const entry of appMenu?.items??[]){
      if(!entry.children)continue;
      const rootIndex=this.menuRoots.length;
      const root=document.createElement('div');
      root.className='native-menu-root';
      const trigger=document.createElement('button');
      trigger.type='button';
      trigger.textContent=entry.text;
      trigger.setAttribute('aria-haspopup','menu');
      trigger.setAttribute('aria-expanded','false');
      const popup=document.createElement('div');
      popup.className='native-menu-popup';
      const measured=nativeAppMenu.popups.find(
        candidate=>candidate.rootIndex===rootIndex
      );
      const popupWidth=Math.max(
        0,...(measured?.items??[]).map(item=>item.rect?.[2]??0)
      );
      if(popupWidth>0)popup.style.width=`${popupWidth}px`;
      for(const child of entry.children){
        if(!child.id&&!child.text){
          const separator=document.createElement('div');
          separator.className='native-menu-separator';
          popup.append(separator);
          continue;
        }
        const item=document.createElement('button');
        item.type='button';
        item.textContent=child.text;
        if(child.id)item.dataset.command=String(child.id);
        item.disabled=(child.flags&1)!==0;
        item.addEventListener('click',()=>{
          closeMenus();
          if(child.id)this.onCommand(child.id);
        });
        popup.append(item);
      }
      trigger.addEventListener('click',event=>{
        event.stopPropagation();
        if(openMenu===root){
          closeMenus();
        }else{
          openRoot(root);
        }
      });
      trigger.addEventListener('mouseenter',()=>{
        if(openMenu&&openMenu!==root)openRoot(root);
      });
      trigger.addEventListener('keydown',event=>{
        if(event.key==='ArrowDown'){
          event.preventDefault();
          openRoot(root,true);
        }else if(event.key==='ArrowLeft'){
          event.preventDefault();
          moveRoot(root,-1);
        }else if(event.key==='ArrowRight'){
          event.preventDefault();
          moveRoot(root,1);
        }
      });
      popup.addEventListener('keydown',event=>{
        if(event.key==='ArrowDown'){
          event.preventDefault();
          focusPopupItem(root,1);
        }else if(event.key==='ArrowUp'){
          event.preventDefault();
          focusPopupItem(root,-1);
        }else if(event.key==='ArrowLeft'){
          event.preventDefault();
          moveRoot(root,-1);
        }else if(event.key==='ArrowRight'){
          event.preventDefault();
          moveRoot(root,1);
        }else if(event.key==='Escape'){
          event.preventDefault();
          closeMenus();
          trigger.focus();
        }
      });
      root.append(trigger,popup);
      menubar.append(root);
      this.menuRoots.push({root,trigger});
    }
    document.addEventListener('pointerdown',event=>{
      if(!menubar.contains(event.target as Node))closeMenus();
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='F10'&&this.menuRoots.length>0){
        event.preventDefault();
        openRoot(this.menuRoots[0]!.root,true);
      }else if(event.key==='Escape'&&openMenu){
        event.preventDefault();
        const trigger=openMenu.querySelector<HTMLButtonElement>(
          ':scope > button'
        );
        closeMenus();
        trigger?.focus();
      }
    });
    const stage=document.createElement('div');
    stage.className='battle-stage';
    frame.append(titlebar,menubar,stage);
    parent.insertBefore(frame,canvas);
    this.nativeCursor=new NativeCursorHost(frame,canvas);
    this.nativeBattleStartupCursorTracker={
      mainWindow:canvas,cursorWindow:canvas,bytes:new Uint8Array(0x40)
    };
    this.edgeScrollMouseState.window=canvas;
    this.nativeFloatingWindows=new NativeFloatingWindows();
    this.nativeCursor.reset();
    titlebar.addEventListener('pointerenter',()=>this.setNativeCursorMode(0x0c));
    menubar.addEventListener('pointerenter',()=>this.setNativeCursorMode(0x0c));
    frame.addEventListener('pointerleave',()=>this.setNativeCursorMode(0x0c));
    window.addEventListener('blur',()=>{
      this.nativeWindowActive=false;
      // 0x454003 rejects the live cell when GetActiveWindow() is no longer the
      // battle window. Clear the 0x45461C/0x4544D3 hover transaction and stop
      // the edge timer before browser focus leaves the tab.
      this.clearPointerHover();
      this.nativeCursor.apply();
      this.draw();
    });
    window.addEventListener('focus',()=>{
      this.nativeWindowActive=true;
      this.nativeCursor.apply();
      // Native 0x4261DD samples GetCursorPos every frame. A browser focus
      // transition does not necessarily emit pointermove, so replay the last
      // client point through 0x454003 once the window is active again.
      requestAnimationFrame(()=>this.refreshNativePointerHover());
      this.draw();
    });
    // WM_MOUSEACTIVATE is delivered before child pointer messages. Native
    // 0x474E57 returns MA_ACTIVATEANCHOR (2) for runtime-mode-three clicks
    // below y=0x38, activating the top-level window while consuming the click.
    window.addEventListener('pointerdown',event=>{
      if(this.nativeWindowActive)return;
      const rect=this.canvas.getBoundingClientRect();
      const pointerY=(event.clientY-rect.top)*VIEW_H/rect.height;
      if(nativeBattleMouseActivate474e57(
        this.state.memory.readU8(0x004ac63c)===3,pointerY
      )!==2)return;
      this.nativeWindowActive=true;
      this.nativeCursor.apply();
      this.draw();
      event.preventDefault();
      event.stopImmediatePropagation();
    },true);
    for(const selector of [
      '#action-menu','#item-menu','#strategy-menu','#save-dialog',
      '#settings-dialog','#dialogue'
    ]){
      document.querySelector(selector)?.addEventListener(
        'pointerenter',()=>this.setNativeCursorMode(0x0c)
      );
    }
    const minimapWindow=document.createElement('section');
    minimapWindow.id='native-small-map-window';
    minimapWindow.hidden=true;
    minimapWindow.setAttribute('role','dialog');
    minimapWindow.setAttribute('aria-label','\u6218\u573a\u7f29\u5c0f\u56fe');
    const minimapCaption=document.createElement('div');
    minimapCaption.className='native-small-map-caption';
    const minimapIcon=document.createElement('img');
    minimapIcon.className='native-small-map-icon';
    minimapIcon.src='/assets/ui/native-confirm-137.png';
    minimapIcon.alt='';
    minimapIcon.draggable=false;
    const minimapTitle=document.createElement('span');
    minimapTitle.textContent='\u6218\u573a\u7f29\u5c0f\u56fe';
    const minimapClose=document.createElement('button');
    minimapClose.type='button';
    minimapClose.textContent='\u00d7';
    minimapClose.setAttribute('aria-label','\u5173\u95ed\u5c0f\u5730\u56fe');
    minimapCaption.append(minimapIcon,minimapTitle,minimapClose);
    blockNativeChromeSelection(minimapCaption);
    const minimapCanvas=document.createElement('canvas');
    minimapCanvas.width=126;
    minimapCanvas.height=126;
    minimapWindow.append(minimapCaption,minimapCanvas);
    stage.append(canvas,minimapWindow);
    const minimapContext=minimapCanvas.getContext('2d');
    if(!minimapContext)throw new Error('Minimap 2D is unavailable');
    minimapContext.imageSmoothingEnabled=false;
    this.minimapWindow=minimapWindow;
    this.minimapCanvas=minimapCanvas;
    this.minimapContext=minimapContext;
    minimapClose.addEventListener('click',()=>this.hideNativeSmallMap());
    minimapCanvas.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      event.preventDefault();
      event.stopPropagation();
      this.beginNativeSmallMapDrag(event);
    });
    minimapCanvas.addEventListener('pointermove',event=>{
      if(!this.smallMapDragging)return;
      event.preventDefault();
      event.stopPropagation();
      this.moveNativeSmallMapDrag(event);
    });
    const finish=(event:PointerEvent|MouseEvent)=>{
      if(!this.smallMapDragging)return;
      event.preventDefault();
      event.stopPropagation();
      this.endNativeSmallMapDrag(event);
    };
    minimapCanvas.addEventListener('pointerup',finish);
    minimapCanvas.addEventListener('pointercancel',finish);
    window.addEventListener('pointerup',finish,true);
    window.addEventListener('pointercancel',finish,true);
    window.addEventListener('mouseup',finish,true);
    const created=nativeCreateBattleHud({
      parent:this.canvas,
      dependencies:{
        registerWindowClass:(address)=>
          NATIVE_BATTLE_HUD_CLASS_REGISTRARS[address](
            this.canvas,
            {
              registerWindowClass:(_instance,record)=>{
                this.nativeHudClassRecords.push(record);
                return this.nativeHudClassRecords.length;
              }
            }
          )!==0,
        createControl:(control)=>{
          this.nativeHudControls.set(control.index,control);
          return control;
        },
        sizeControl:()=>{},
        finish:()=>{}
      }
    });
    if(created!==1)throw new Error('Native battle HUD creation failed');
    canvas.addEventListener('pointerdown',event=>this.handlePointer(event));
    canvas.addEventListener('pointerup',event=>{
      if(this.nativeModalLoadPending())return;
      if(this.actionMenuPlacement)return;
      this.setNativePointerButtons(event.buttons);
      this.setNativeEffectSelectionMouseAction(event.buttons);
      const rect=this.canvas.getBoundingClientRect();
      const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
      const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
      this.completeNativeDialogClosePointer(pixelX,pixelY);
      if(this.completeNativePartySetupSortPointer(pixelX,pixelY))return;
      if(this.completeNativeMainMenuPointer(pixelX,pixelY))return;
      if(this.compactConfirmDialog)this.resolveNativeCompactConfirm(false);
    });
    window.addEventListener(
      'pointerup',event=>{this.completeNativeSettingsPointer(event);},true
    );
    window.addEventListener('pointerup',event=>{
      if(!this.nativeDialogClosePressed)return;
      const rect=this.canvas.getBoundingClientRect();
      this.completeNativeDialogClosePointer(
        (event.clientX-rect.left)*VIEW_W/rect.width,
        (event.clientY-rect.top)*VIEW_H/rect.height
      );
    },true);
    window.addEventListener('pointerup',event=>{
      if(!this.partySetupSortPressed)return;
      const rect=this.canvas.getBoundingClientRect();
      this.completeNativePartySetupSortPointer(
        (event.clientX-rect.left)*VIEW_W/rect.width,
        (event.clientY-rect.top)*VIEW_H/rect.height
      );
    },true);
    window.addEventListener('pointerup',event=>{
      if(this.mainMenuPressed===undefined)return;
      const rect=this.canvas.getBoundingClientRect();
      this.completeNativeMainMenuPointer(
        (event.clientX-rect.left)*VIEW_W/rect.width,
        (event.clientY-rect.top)*VIEW_H/rect.height
      );
    },true);
    canvas.addEventListener('pointermove',event=>this.handlePointerMove(event));
    document.addEventListener('pointermove',event=>{
      this.latestClientPointer={
        x:event.clientX,y:event.clientY,
        buttons:event.buttons,valid:true
      };
    },true);
    document.addEventListener('keydown',event=>{
      if(this.nativeBattleExitVisible){
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if(this.nativeModalLoadPending()){
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if(this.compactConfirmDialog){
        event.preventDefault();
        event.stopPropagation();
        if(event.key==='Enter'||event.key===' '){
          this.resolveNativeCompactConfirm(true);
        }else if(event.key==='Escape'){
          this.resolveNativeCompactConfirm(false);
        }
        return;
      }
      if(this.numericDialog){
        event.preventDefault();
        event.stopPropagation();
        if(/^\d$/.test(event.key)){
          const next=this.numericDialog.value*10+Number(event.key);
          this.setNativeNumericDialogValue(next);
        }else if(event.key==='Backspace'){
          this.setNativeNumericDialogValue(
            Math.trunc(this.numericDialog.value/10)
          );
        }else if(event.key==='ArrowUp'||event.key==='ArrowDown'){
          const delta=event.key==='ArrowUp'?1:-1;
          const value=this.numericDialog.value+delta;
          this.setNativeNumericDialogValue(
            value<this.numericDialog.min
              ?this.numericDialog.max
              :value>this.numericDialog.max?this.numericDialog.min:value
          );
        }else if(event.key==='Enter'){
          this.acceptNativeNumericDialog();
        }else if(event.key==='Escape'){
          this.cancelNativeNumericDialog();
        }
        return;
      }
      if(event.key==='Escape'&&this.strategyDetailView){
        event.preventDefault();
        event.stopPropagation();
        this.strategyDetailView.onClose();
        return;
      }
      if(event.key==='Escape'&&this.shopView){
        event.preventDefault();
        event.stopPropagation();
        this.shopView.onClose();
        return;
      }
      if(this.shopView&&event.key==='Enter'){
        event.preventDefault();
        event.stopPropagation();
        const view=this.shopView;
        const selected=view.rows[view.selectedRow??0];
        if(selected)view.onRow?.(selected,view.selectedRow??0);
        return;
      }
      if(
        this.shopView
        &&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End']
          .includes(event.key)
      ){
        event.preventDefault();
        event.stopPropagation();
        const view=this.shopView;
        const template=this.toolbarDialogTemplates.get(view.resourceId);
        const list=template?.controls.find(
          control=>control.id===1457
        )?.nativeRectPixels;
        if(!list||view.rows.length===0)return;
        const visibleRows=Math.max(1,Math.floor((list[3]-18)/16));
        const current=Math.max(
          0,Math.min(view.rows.length-1,view.selectedRow??0)
        );
        const next=event.key==='Home'?0
          :event.key==='End'?view.rows.length-1
          :event.key==='PageDown'?current+visibleRows
          :event.key==='PageUp'?current-visibleRows
          :event.key==='ArrowDown'?current+1:current-1;
        const selectedRow=Math.max(
          0,Math.min(view.rows.length-1,next)
        );
        let scroll=view.scroll??0;
        if(selectedRow<scroll)scroll=selectedRow;
        else if(selectedRow>=scroll+visibleRows){
          scroll=selectedRow-visibleRows+1;
        }
        scroll=Math.max(
          0,Math.min(
            Math.max(0,view.rows.length-visibleRows),scroll
          )
        );
        this.shopView={...view,selectedRow,scroll};
        this.draw();
        return;
      }
      if(
        event.key==='Escape'
        &&this.nativeSmallMapVisible
        &&!document.querySelector(
          '[role=dialog]:not([hidden]):not(#native-small-map-window)'
        )
        &&!document.querySelector(
          '.native-menu-root[data-open="true"]'
        )
        &&!document.querySelector(
          '#action-menu:not([hidden]), #item-menu:not([hidden]), '
          +'#strategy-menu:not([hidden])'
        )
      ){
        event.preventDefault();
        event.stopPropagation();
        this.hideNativeSmallMap();
        return;
      }
    },true);
    canvas.addEventListener('pointerleave',()=>{
      // 0x454003 only owns a battlefield cell while the pointer is inside the
      // client battlefield. Native popups and dialogs are separate windows,
      // not transparent children of the battlefield surface. The browser
      // represents them as sibling DOM nodes, so every canvas leave must run
      // the 0x45461C/0x4544D3 clear transaction. Retaining the last cell here
      // leaves stale NamePut state and can keep 0x454709 edge scrolling active
      // after the pointer has moved onto a toolbar, menu or dialog.
      this.pointerInsideBattlefield=false;
      this.pointerPositionValid=false;
      this.stopNativeEdgeScroll();
      this.setNativeCursorMode(0x0c);
      this.partySetupView?.onLeave();
      if(this.shopHoverRow!==undefined){
        this.shopHoverRow=undefined;
        this.draw();
      }
      this.clearToolbarTooltip();
      this.clearPointerHover();
    });
    canvas.addEventListener('contextmenu',event=>{
      event.preventDefault();
      this.handleRightPointer(event);
    });
    canvas.addEventListener('dblclick',event=>this.handleDoubleClick(event));
    canvas.addEventListener('wheel',event=>{
      event.preventDefault();
      if(this.nativeModalLoadPending())return;
      if(this.actionMenuPlacement)return;
      if(this.strategyDetailView)return;
      if(this.dialogueView||this.mainMenuView||this.nativeStartupPresentationStill
        ||this.nativeStartupPresentationEnabled)return;
      if(this.shopView){
        const view=this.shopView;
        const template=this.toolbarDialogTemplates.get(view.resourceId);
        const list=template?.controls.find(
          control=>control.id===1457
        )?.nativeRectPixels;
        if(list){
          const visibleRows=Math.max(1,Math.floor((list[3]-18)/16));
          const maximum=Math.max(0,view.rows.length-visibleRows);
          const scroll=Math.max(
            0,Math.min(
              maximum,
              (view.scroll??0)+(event.deltaY>0?1:-1)
            )
          );
          if(scroll!==(view.scroll??0)){
            this.shopView={...view,scroll};
            this.draw();
          }
        }
        return;
      }
      if(this.unitInfoView&&this.unitInfoTab===2){
        const bounds=this.nativeUnitInfoPageListBounds(200);
        const rect=canvas.getBoundingClientRect();
        const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
        const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
        if(
          bounds&&pixelX>=bounds.left
          &&pixelX<bounds.left+bounds.width
          &&pixelY>=bounds.top&&pixelY<bounds.top+bounds.height
        ){
          const visible=Math.max(
            1,Math.floor((bounds.height-2-16)/bounds.rowHeight)
          );
          const maximum=Math.max(0,this.unitInfoView.strategies.length-visible);
          const current=this.unitInfoPageScroll.get(200)??0;
          const next=Math.max(
            0,Math.min(maximum,current+(event.deltaY>0?1:-1))
          );
          if(next!==current){
            this.unitInfoPageScroll.set(200,next);
            this.draw();
          }
          return;
        }
      }
      if(
        this.toolbarDialog?.templateId===333
        &&this.toolbarDialog.treasureEntries
        &&this.toolbarDialog.treasureSelectedItemId===undefined
      ){
        const columns=this.toolbarDialog.treasureGridColumns
          ??NATIVE_TREASURE_COLUMNS;
        const visibleRows=this.toolbarDialog.treasureGridVisibleRows
          ??NATIVE_TREASURE_VISIBLE_ROWS;
        const totalRows=Math.ceil(
          NATIVE_TREASURE_ENTRY_COUNT/columns
        );
        const page=Math.max(
          0,Math.min(
            Math.max(0,totalRows-visibleRows),
            (this.toolbarDialog.treasurePage??0)
              +(event.deltaY>0?1:-1)
          )
        );
        this.toolbarDialog={...this.toolbarDialog,treasurePage:page};
        this.draw();
        return;
      }
      if(
        this.toolbarDialog
        &&[186,325,335].includes(this.toolbarDialog.templateId)
      ){
        const dialog=this.toolbarDialog;
        const itemTab=dialog.itemTab??0;
        const rows=dialog.templateId===186
          ?this.nativeRosterRowsForDialog(dialog)
          :dialog.templateId===325
            ?dialog.itemViews?.[itemTab===0?'weapons':'items']
            :dialog.terrainRows;
        const visibleRows=dialog.templateId===335
          ?8:dialog.templateId===325?15:14;
        const maximum=Math.max(0,(rows?.length??0)-visibleRows);
        const scroll=Math.max(
          0,Math.min(
            maximum,
            (dialog.listScroll??0)+(event.deltaY>0?1:-1)
          )
        );
        if(scroll!==(dialog.listScroll??0)){
          this.toolbarDialog={...dialog,listScroll:scroll};
          this.draw();
        }
        return;
      }
      const maximumY=Math.max(
        0,this.state.height-Math.trunc(BATTLEFIELD_VIEW_H/TILE)
      );
      if(this.nativeBattlePhaseTransition)return;
      if(this.animating)return;
      if(this.strategyMenuRows||this.itemMenuRows||this.dialogueView
        ||this.mainMenuView||this.nativeStartupPresentationStill
        ||this.nativeStartupPresentationEnabled
        ||this.nativeBattleGameOverVisible||this.nativeBattleExitVisible
        ||this.partySetupView||this.confirmView||this.toolbarDialog
        ||this.unitInfoView||this.settingsView)return;
      const currentY=Math.trunc(this.cameraY/TILE);
      const nextY=Math.max(
        0,Math.min(maximumY,currentY+(event.deltaY>0?1:-1))
      );
      this.commitNativeCameraCell(
        Math.trunc(this.cameraX/TILE),nextY
      );
      this.refreshBattlefieldHoverAtCurrentPointer();
    },{passive:false});
    window.addEventListener('resize',()=>{
      requestAnimationFrame(()=>{
        const pointer=this.latestClientPointer;
        if(pointer.valid){
          if(document.elementFromPoint(pointer.x,pointer.y)===this.canvas){
            this.handlePointerMove(new PointerEvent('pointermove',{
              clientX:pointer.x,clientY:pointer.y,buttons:pointer.buttons
            }));
          }else{
            this.clearPointerHover();
          }
        }
        this.draw();
      });
    });
    window.setInterval(()=>{
      // 0x455CB2 owns the idle 0x406730 advance after battle mode three is
      // active. Startup menus and the R00 campaign/story loop are separate
      // native state machines; running this clock there changed +5 while the
      // native effect trace kept it at zero.
      if(
        this.animating
        ||this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)!==3
      )return;
      nativeIncrementActorByte05(this.configRecord());
      this.nativeFireOverlayFrame=this.animationPhase()&3;
      this.refreshNativePointerHover();
      this.draw();
    },NATIVE_IDLE_WAIT_MS);
    window.setInterval(()=>{
      this.requestNativeEffectSequenceTick();
    },NATIVE_TICK_MS);
  }

  /**
   * 0x429908 enters the next scene iteration immediately whenever the
   * configured timer or a previously blocking transaction has elapsed. A
   * browser interval alone can add another 50 ms after dialogue releases the
   * same loop, so request the iteration at the native release point.
   */
  private requestNativeEffectSequenceTick():void{
    if(!this.nativeBattleEffectTable)return;
    if(this.nativeEffectTickTask){
      this.nativeEffectTickRequestPending=true;
      return;
    }
    this.nativeEffectTickRequestPending=false;
    this.nativeEffectTickTask=this.tickNativeEffectSequences().finally(()=>{
      this.nativeEffectTickTask=undefined;
      if(this.nativeEffectTickRequestPending)this.requestNativeEffectSequenceTick();
    });
  }

  async load(){
    const [
      {default:actedMovementArt},{default:statusIconArt},{default:scenePalettes},
      {default:meffLayouts},{default:mapPalettes},{default:partySetupArt}
    ]=await Promise.all([
      import('../../data/mappings/acted-movement-art.json'),
      import('../../data/mappings/status-icon-art.json'),
      import('../../data/mappings/scene-palettes.json'),
      import('../../data/mappings/meff-layouts.json'),
      import('../../data/mappings/map-palettes.json'),
      import('../../data/mappings/native-party-setup-art.json')
    ]);
    const encodedPalette=(mapPalettes as MapPalettes).maps[String(this.state.mapId)];
    if(!encodedPalette)throw new Error(`Missing map palette ${this.state.mapId}`);
    this.mapPalette=decodeBase64Bytes(encodedPalette);
    const templates=nativeUiTemplates as unknown as NativeUiTemplateDocument;
    await this.nativeFloatingWindows.load();
    this.actionMenuTemplate=templates.dialogs.find(dialog=>dialog.resourceId===279);
    if(!this.actionMenuTemplate){
      throw new Error('Native action-menu dialog resource 279 is missing');
    }
    this.strategyMenuTemplate=templates.dialogs.find(dialog=>dialog.resourceId===282);
    if(!this.strategyMenuTemplate){
      throw new Error('Native strategy-menu dialog resource 282 is missing');
    }
    this.itemMenuTemplate=templates.dialogs.find(dialog=>dialog.resourceId===242);
    if(!this.itemMenuTemplate){
      throw new Error('Native item-menu dialog resource 242 is missing');
    }
    this.unitInfoTemplate=templates.dialogs.find(dialog=>dialog.resourceId===166);
    if(!this.unitInfoTemplate){
      throw new Error('Native unit-information dialog resource 166 is missing');
    }
    for(const resourceId of NATIVE_UNIT_INFO_PAGE_RESOURCES){
      const template=templates.dialogs.find(dialog=>dialog.resourceId===resourceId);
      if(!template){
        throw new Error(`Native unit-information page ${resourceId} is missing`);
      }
      this.unitInfoPageTemplates.set(resourceId,template);
    }
    for(const resourceId of [337,338]){
      const template=templates.dialogs.find(dialog=>dialog.resourceId===resourceId);
      if(!template){
        throw new Error(`Native save/load dialog resource ${resourceId} is missing`);
      }
      this.saveDialogTemplates.set(resourceId,template);
    }
    this.settingsTemplate=templates.dialogs.find(
      dialog=>dialog.resourceName==='KANKYOU'
    );
    if(!this.settingsTemplate){
      throw new Error('Native environment-settings dialog is missing');
    }
    this.partySetupTemplate=templates.dialogs.find(dialog=>dialog.resourceId===236);
    if(!this.partySetupTemplate){
      throw new Error('Native party-setup dialog resource 236 is missing');
    }
    const partySetupDocument=partySetupArt as NativePartySetupArtDocument;
    this.partySetupRosterBackground=await loadBytes(
      partySetupDocument.panels.roster.url
    );
    this.partySetupSelectedBackground=await loadBytes(
      partySetupDocument.panels.selected.url
    );
    if(
      this.partySetupRosterBackground?.length
        !==partySetupDocument.panels.roster.width
          *partySetupDocument.panels.roster.height
      ||this.partySetupSelectedBackground?.length
        !==partySetupDocument.panels.selected.width
          *partySetupDocument.panels.selected.height
    )throw new Error('Native party-setup panel resources are incomplete');
    for(const background of partySetupDocument.backgrounds){
      const bytes=await loadBytes(background.url);
      if(!bytes||bytes.length!==background.width*background.height){
        throw new Error(`Native party-setup background ${background.index} is incomplete`);
      }
      this.partySetupSlotBackgrounds.set(background.index,bytes);
    }
    for(
      const card
        of partySetupDocument.candidateCards
    ){
      const bytes=await loadBytes(card.url);
      if(!bytes||bytes.length!==card.width*card.height){
        throw new Error(
          `Native party-setup card ${card.row},${card.column} is incomplete`
        );
      }
      this.partySetupCandidateCards.set(
        card.row*7+card.column,bytes
      );
    }
    for(const resourceId of [
      167,186,193,285,320,325,327,328,329,333,334,335,339,340,346,347,348
    ]){
      const template=templates.dialogs.find(dialog=>dialog.resourceId===resourceId);
      if(!template){
        throw new Error(`Native toolbar dialog resource ${resourceId} is missing`);
      }
      if(resourceId===193){
        // The isolated PrintWindow capture is 219x182 and includes a five-pixel
        // shadow on each side. The live startup dialog's GetWindowRect is
        // 209x172 around the same 203x143 client, so the real non-client
        // border is three pixels and the caption/client origin is (3,26).
        template.nativeWindowPixels=[209,172];
        template.nativeClientOriginPixels=[3,26];
      }
      this.toolbarDialogTemplates.set(resourceId,template);
    }
    this.actionMenuIcons.push(...await Promise.all(
      Array.from({length:4},(_,index)=>loadImage(
        `/assets/ui/dll/cmdicon/${String(index).padStart(4,'0')}.png`
      ))
    ));
    await Promise.all(Object.entries(nativeModalCaptionAssets.assets).map(
      async([key,asset])=>{
        this.nativeModalCaptions.set(key,{
          active:await loadImage(asset.states.active.url),
          inactive:await loadImage(asset.states.inactive.url)
        });
      }
    ));
    for(const [resourceId,capture] of Object.entries(nativeShopCombo.captures)){
      this.nativeShopComboButtons.set(
        Number(resourceId),await loadImage(capture.url)
      );
    }
    for(const [resourceId,field] of Object.entries(nativeShopCombo.fields)){
      this.nativeShopComboFields.set(
        Number(resourceId),await loadImage(field.url)
      );
    }
    for(const [resourceId,disabled] of Object.entries(nativeShopCombo.disabled)){
      this.nativeShopComboDisabled.set(
        Number(resourceId),await loadImage(disabled.url)
      );
    }
    this.actionMenuDisabledIcons.push(...await Promise.all(
      Array.from({length:4},async(_,index)=>{
        const name=String(index).padStart(4,'0');
        return {
          left:await loadImage(`/assets/ui/dll/cmdicon/disabled-${name}-left.png`),
          right:await loadImage(`/assets/ui/dll/cmdicon/disabled-${name}-right.png`)
        };
      })
    ));
    const strategyIcons=await Promise.all(
      Array.from({length:31},(_,index)=>loadImage(
        `/assets/ui/dll/mgcicon/${String(index*2).padStart(4,'0')}.png`
      ))
    );
    const strategyLargeIcons=await Promise.all(
      Array.from({length:31},(_,index)=>loadImage(
        `/assets/ui/dll/mgcicon/${String(index*2+1).padStart(4,'0')}.png`
      ))
    );
    for(const [index,icon] of strategyIcons.entries()){
      this.strategyIcons.set(index,icon);
    }
    for(const [index,icon] of strategyLargeIcons.entries()){
      this.strategyLargeIcons.set(index,icon);
    }
    this.meffLayouts=meffLayouts as MeffLayout[];
    const battleMapAsset=
      `/assets/maps/battle-${String(this.state.mapId).padStart(2,'0')}.png`;
    const battleMap=await loadIndexedPngImage(battleMapAsset);
    this.map=battleMap.image;
    this.nativeBattleMapAsset=battleMapAsset;
    this.nativeSurfaceInitialized=false;
    this.nativeBattleMapIndices=battleMap.indexed;
    this.minimapImage=await loadImage(
      `/assets/maps/minimap-${String(this.state.mapId).padStart(2,'0')}.png`
    );
    this.toolbarImage=await loadImage(
      '/assets/ui/battle-toolbar-full/strip.png'
    );
    this.compactToolbarImage=await loadImage(
      '/assets/ui/battle-toolbar/strip.png'
    );
    this.disabledToolbarImage=await loadImage(
      '/assets/ui/battle-toolbar-full/disabled-strip.png'
    );
    this.compactDisabledToolbarImage=await loadImage(
      '/assets/ui/battle-toolbar/disabled-strip.png'
    );
    this.toolbarIndicatorImages=await Promise.all([350,351].map(
      resourceId=>loadImage(
        `/assets/ui/battle-toolbar-full/indicator-${resourceId}.png`
      )
    ));
    this.markerImage=await loadImage('/assets/markers/native-markers.png');
    const gateBytes=await loadBytes(
      '/assets/native-extracted/runtime-game/Gate.e5'
    );
    if(!gateBytes)throw new Error('Native Gate.e5 container is unavailable');
    const gateContainer:NativeE5Container={
      bytes:new Uint8Array(0),dictionary:new Uint8Array(0)
    };
    if(!nativeOpenE5Container(
      gateContainer,'GATE.E5',
      {load:name=>name==='GATE.E5'?gateBytes:undefined}
    ))throw new Error('Native Gate.e5 container could not be opened');
    this.nativeGateContainer=gateContainer;
    // 0x452744 kind zero reads MARK.E5 at 0x8BC0 + (phase & 3) * 0x900.
    // Extract those four original 48x48 indexed frames from the migrated
    // marker atlas instead of baking scene colors from a screenshot.
    for(let phase=0;phase<4;phase++){
      const frame=document.createElement('canvas');
      frame.width=TILE;frame.height=TILE;
      const context=frame.getContext('2d');
      if(!context)throw new Error('Native fire-overlay canvas is unavailable');
      context.drawImage(
        this.markerImage!,(3+phase)*TILE,0,TILE,TILE,0,0,TILE,TILE
      );
      this.fireOverlayFrames.push(frame);
    }
    this.nativeConfirmIcon=await loadImage(
      '/assets/ui/native-confirm-137.png'
    );
    this.nativeMainMenuInactiveImage=await loadImage(
      '/assets/ui/native-main-menu-inactive.png'
    );
    this.nativeMainMenuActiveImage=await loadImage(
      '/assets/ui/native-main-menu-active.png'
    );
    await Promise.all(Array.from({length:28},async(_,terrainId)=>{
      this.nativeTerrainIcons.set(
        terrainId,
        await loadImage(
          `/assets/ui/dll/mapatr/${String(terrainId).padStart(4,'0')}.png`
        )
      );
    }));
    const arts=[...new Set(this.state.units.map(unit=>this.unitArt(unit)))];
    await Promise.all(arts.map(async art=>{
      this.unitImages.set(art,await loadImage(`/assets/animations/movement/mov-${String(art).padStart(3,'0')}.png`));
      const bytes=await loadBytes(
        `/assets/native-extracted/Unit_mov/resource_${String(art).padStart(4,'0')}.bin`
      );
      if(bytes)this.rawMovementImages.set(art,bytes);
    }));
    this.installNativeScenePalette(
      (scenePalettes as ScenePalettes).scenes[String(this.state.mapId)]
    );
    this.nativeMarkBytes=await loadBytes(
      '/assets/native-extracted/runtime-game/Mark.e5'
    );
    for(const row of (unitTerrainMasks as UnitTerrainMaskDocument).rows){
      this.unitTerrainMaskRows.set(`${row.offset}:${row.size}`,row.blocked);
    }
    const weatherResources=await Promise.all(
      Array.from({length:5},(_,index)=>loadBytes(
        `/assets/native-extracted/Weather/resource_${String(index).padStart(4,'0')}.bin`
      ))
    );
    const weatherPalette=this.nativeScenePaletteDisplayBytes();
    for(const bytes of weatherResources){
      if(!bytes)throw new Error('Native Weather.e5 resources are incomplete');
      this.weatherFrames.push(Array.from({length:4},(_,frame)=>
        this.indexedFrame(bytes,216,50,frame*0x2a30,weatherPalette)
      ));
    }
    const acted=(actedMovementArt as ActedMovementArt);
    const profile=acted.scenes[String(this.state.mapId)];
    const bank=acted.banks.find(row=>row.profile===profile);
    if(bank){
      await Promise.all(bank.assets.filter(asset=>arts.includes(asset.art)).map(async asset=>{
        this.actedUnitImages.set(asset.art,await loadImage(asset.url));
      }));
    }
    await Promise.all((statusIconArt as StatusIconArt).rows.map(async row=>{
      if(row.indicesBase64){
        this.statusIconIndexRows.set(row.offset,{
          width:row.width,height:row.height,
          indices:decodeBase64Bytes(row.indicesBase64)
        });
      }else{
        this.statusIconImages.set(row.offset,await loadImage(row.url));
      }
    }));
    const portraitResponse=await fetch('/assets/portraits/bank.json');
    if(portraitResponse.ok)this.portraitBank=await portraitResponse.json() as PortraitBank;
    await this.initializeNativeBattleStartup();
    this.draw();
    this.notifyNativeStartupPresentationReady();
  }

  /**
   * Production adapter for the original 0x42B95E startup transaction.
   *
   * The browser already owns window creation, memory reservations and E5
   * extraction, but the native transaction must still establish its exact
   * call order and cursor-tracker state. Resource and presentation entries are
   * routed through their registered native ports so nested control flow is
   * observable instead of being replaced by a scene-level bootstrap.
   */
  private async initializeNativeBattleStartup():Promise<void>{
    this.nativeStartupFadeTrace.length=0;
    this.nativeStartupPaletteLevel=10;
    this.nativeDrawSuppressionDepth=0;
    this.nativeStartupDrawSuppressionMaximum=0;
    const topLevelCalls:Array<{
      address:string;
      arguments:Array<string|number|boolean>;
    }>=[];
    const nestedHostCalls:string[]=[];
    const presentationBlits:Array<{
      x:number;y:number;width:number;height:number;
    }>=[];
    const presentationRequests:Array<{
      kind:'video'|'blit'|'delay'|'fade';
      mode?:number;source?:string;x?:number;y?:number;
      width?:number;height?:number;milliseconds?:number;
      arguments?:readonly number[];
      direction?:'clear'|'in'|'out';
    }>=[];
    const resourcePointers=new Map<number,string>();
    let depth=0;
    const summarize=(value:unknown):string|number|boolean=>{
      if(
        typeof value==='string'||typeof value==='number'
        ||typeof value==='boolean'
      )return value;
      if(value instanceof Uint8Array)return `bytes:${value.length}`;
      return typeof value==='object'&&value!==null?'object':'undefined';
    };
    const commonRecord:NativeRecord={bytes:this.state.memory.bytes.subarray(
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
    )};
    const runtimeModeRecord:NativeRecord={bytes:this.state.memory.bytes.subarray(
      NATIVE_RUNTIME_MODE_BASE-this.state.memory.base,
      NATIVE_RUNTIME_MODE_BASE-this.state.memory.base+0x20
    )};
    const clientToScreen=(point:{x:number;y:number})=>{
      const rect=this.canvas.getBoundingClientRect();
      return {
        x:Math.round(rect.left+point.x*rect.width/VIEW_W),
        y:Math.round(rect.top+point.y*rect.height/VIEW_H)
      };
    };
    const host:NativeBattleStartupScreenHost={
      screenWidth:VIEW_W,
      screenHeight:VIEW_H,
      mainWindow:this.canvas,
      cursorTracker:this.nativeBattleStartupCursorTracker,
      clientToScreen:(_window,point)=>clientToScreen(point),
      setCursorPosition:()=>{},
      setCursor:index=>this.setNativeCursorMode(index),
      call:(address:string,...args:unknown[]):number=>{
        nestedHostCalls.push(address);
        if(depth===0){
          topLevelCalls.push({
            address,arguments:args.map(summarize)
          });
        }
        depth++;
        try{
          switch(address){
            case '4759bc':
              this.setNativeApplicationMenuMode(
                Number(args[0])&0xff,
                this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3
              );
              return 0;
            case '40be00':{
              const target=Number(args[0]);
              if(target===NATIVE_RUNTIME_MODE_BASE){
                this.state.memory.writeU8(target,Number(args[1])&0xff);
              }
              return 0;
            }
            case '47ec82':return 0;
            case '47b4f7':
              this.nativeSurfaceInitialized=false;
              return 0;
            case '48044d':return 1;
            case '42c89c':return 0;
            case '42bac8':
              nativeAllocateBattleBuffers42bac8(host);
              return 0;
            case '41e050':return 0;
            case '41e222':
              presentationRequests.push({kind:'fade',direction:'clear'});
              return 0;
            case '41e5c2':
              presentationRequests.push({kind:'fade',direction:'out'});
              return 0;
            case '41e405':
              presentationRequests.push({kind:'fade',direction:'in'});
              return 0;
            case '41e5db':
              this.nativeDrawSuppressionDepth++;
              this.nativeStartupDrawSuppressionMaximum=Math.max(
                this.nativeStartupDrawSuppressionMaximum,
                this.nativeDrawSuppressionDepth
              );
              return 1;
            case '41e5f6':
              if(this.nativeDrawSuppressionDepth>0){
                this.nativeDrawSuppressionDepth--;
              }
              return 0;
            case '41e68f':
              this.nativeSurfaceInitialized=false;
              return 0;
            case '42ba29':
              nativeLoadBattleMark42ba29(host);
              return 0;
            case '42c858':
              nativeConfigSetWord02(commonRecord,Number(args[0])&0xffff);
              if(this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===2){
                this.requestDraw();
              }
              return 0;
            case '42b81b':{
              const cursorView=new DataView(
                this.nativeBattleStartupCursorTracker.bytes.buffer,
                this.nativeBattleStartupCursorTracker.bytes.byteOffset,
                this.nativeBattleStartupCursorTracker.bytes.byteLength
              );
              const cursorMode={
                window:this.canvas as unknown,mode:0x0c
              };
              nativeRefreshCursorMode42b81b(
                Number(args[0])&0xff,{
                  pumpOne:()=>{},
                  activeWindow:()=>document.hasFocus()?this.canvas:null,
                  mainWindow:this.canvas,
                  tooltipWindow:undefined,
                  rosterWindow:undefined,
                  runtimeMode:runtimeModeRecord,
                  cursorX:cursorView.getInt32(0x18,true),
                  cursorY:cursorView.getInt32(0x1c,true),
                  refreshCursor:()=>{},
                  clientRect:()=>({
                    left:0,top:0,right:VIEW_W,bottom:VIEW_H
                  }),
                  clientToScreen:(_window,point)=>clientToScreen(point),
                  windowRect:()=>{
                    const rect=this.canvas.getBoundingClientRect();
                    return{
                      left:rect.left,top:rect.top,
                      right:rect.right,bottom:rect.bottom
                    };
                  },
                  isWindowVisible:()=>false,
                  cursorMode,
                  applyCursor:()=>this.setNativeCursorMode(cursorMode.mode)
                }
              );
              return 0;
            }
            case '42bc2b':
              nativeOpenBattleResources42bc2b(host);
              return 0;
            case '47fb05':
              nativeSetGdiState(
                this.nativeBattleStartupGdiState,Number(args[0])|0
              );
              return 0;
            case '475967':return 0;
            case '42bf54':
              nativePresentBattleOutro42bf54({
                commonWord:this.state.memory.readU16(
                  NATIVE_COMMON_RECORD_BASE
                ),
                call:host.call
              });
              return 0;
            case '42bc5f':
              nativePresentBattleLogo42bc5f(host);
              return 0;
            case '42bf1e':
              nativePresentBattleIntro42bf1e({
                commonWord:this.state.memory.readU16(
                  NATIVE_COMMON_RECORD_BASE
                ),
                call:host.call
              });
              return 0;
            case '42bd60':
              nativePresentBattleChapterLogo42bd60(host);
              return 0;
            case '47f975':return 1;
            case '40e090':return this.nativeMarkBytes?.length??0x1c7e0;
            case '47fa40':{
              const base=Number.parseInt(String(args[0]),16);
              return (base+(Number(args[1])|0))>>>0;
            }
            case '41fc89':{
              const index=Number(args[1])&0xffff;
              const pointer=Number(args[2])>>>0;
              if(index===12)resourcePointers.set(pointer,'logo12');
              else if(index===0)resourcePointers.set(pointer,'logo0');
              else if(index>=1&&index<=3){
                resourcePointers.set(pointer,`logo${index}`);
              }
              return 0;
            }
            case '41a284':return 1;
            case '47e09b':{
              const blit={
                x:Number(args[0])|0,y:Number(args[1])|0,
                width:Number(args[2])|0,height:Number(args[3])|0
              };
              presentationBlits.push(blit);
              presentationRequests.push({
                kind:'blit',
                source:resourcePointers.get(Number(args[4])>>>0)??'unknown',
                ...blit
              });
              return 0;
            }
            case '41f862':
              presentationRequests.push({
                kind:'video',mode:Number(args[0])&0xff,
                arguments:args.map(argument=>Number(argument)|0)
              });
              return 0;
            case '42c540':
              presentationRequests.push({
                kind:'delay',
                milliseconds:Math.imul(Number(args[0])|0,0x1e)
                  *2*NATIVE_TICK_MS
              });
              return 0;
            default:return 0;
          }
        }finally{
          depth--;
        }
      }
    };

    let completed=false;
    let error:string|undefined;
    try{
      completed=nativeInitializeBattleStartup42b95e(host)===1;
    }catch(cause){
      error=cause instanceof Error?cause.message:String(cause);
    }
    this.nativeBattleStartupTrace={
      calls:topLevelCalls,
      nestedHostCalls,
      screen:[VIEW_W,VIEW_H],
      cursorMode:this.nativeCursor.snapshot().mode,
      cursorBytes:Array.from(this.nativeBattleStartupCursorTracker.bytes),
      presentationBlits,
      presentationRequests,
      completed,
      drawSuppressionMaximum:this.nativeStartupDrawSuppressionMaximum,
      drawSuppressionDepth:this.nativeDrawSuppressionDepth,
      ...(error===undefined?{}:{error})
    };
    if(completed&&this.nativeStartupPresentationEnabled&&error===undefined){
      await this.presentNativeBattleStartup(presentationRequests);
    }
  }

  private nativeLogoDisplayPalette(nativePalette:Uint8Array):Uint8Array{
    return Uint8Array.from({length:0x300},(_,offset)=>{
      const source=Math.trunc(offset/3)*3+[1,2,0][offset%3]!;
      return (nativePalette[source]??0)*0x10;
    });
  }

  private async loadNativeBattleLogoImages():Promise<void>{
    if(this.nativeBattleLogoImages.size!==0)return;
    const [logoBytes,paletteBytes]=await Promise.all([
      loadBytes('/assets/native-extracted/runtime-game/Logo.e5'),
      loadBytes('/assets/native-extracted/runtime-game/Logo_p.e5')
    ]);
    if(!logoBytes||!paletteBytes){
      throw new Error('Native battle LOGO resources are unavailable');
    }
    const logo:NativeE5Container={bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
    const palette:NativeE5Container={
      bytes:new Uint8Array(0),dictionary:new Uint8Array(0)
    };
    if(!nativeOpenE5Container(logo,'LOGO.E5',{load:()=>logoBytes})
      ||!nativeOpenE5Container(palette,'LOGO_P.E5',{load:()=>paletteBytes})){
      throw new Error('Native battle LOGO containers could not be opened');
    }
    const nativePalette=new Uint8Array(0x300);
    const loadPalette=(index:number):Uint8Array=>{
      const raw=nativeReadE5Resource(palette,index).output;
      if(!raw)throw new Error(`Native battle LOGO palette ${index} is missing`);
      // 0x0041E050 copies the decoded resource prefix into the persistent
      // 0x497770 buffer, shifts the complete 0x300-byte buffer right by four
      // and rebuilds the RGB lookup. A short resource deliberately preserves
      // the preceding palette tail.
      nativePalette.set(raw.subarray(0,Math.min(0x300,raw.length)),0);
      for(let offset=0;offset<nativePalette.length;offset++){
        nativePalette[offset]=(nativePalette[offset]??0)>>4;
      }
      return Uint8Array.from(nativePalette);
    };
    // 0x42B95E loads LOGO_P entry 0 before 0x42BC5F switches to entry 3.
    loadPalette(0);
    const thirdWavePalette=loadPalette(3);
    // 0x42BD60 switches back to LOGO_P entry 0 for the chapter composition.
    const chapterPalette=loadPalette(0);
    // 0x42C0A2 selects LOGO_P entry 2 before loading LOGO.E5 entry 7.
    const gameOverPalette=loadPalette(2);
    // 0x42B6B2 selects LOGO_P entry 1 before loading LOGO.E5 entry 6.
    const exitPalette=loadPalette(1);
    const publish=(name:string,index:number,width:number,height:number,
      nativePalette:Uint8Array,transparentIndex?:number)=>{
      const bytes=nativeReadE5Resource(logo,index).output;
      if(!bytes||bytes.length!==width*height){
        throw new RangeError(`Native battle LOGO entry ${index} is incomplete`);
      }
      if(name==='logo6'){
        this.nativeBattleExitIndexedFrame={
          indices:bytes.slice(),palette:nativePalette.slice()
        };
        this.nativeBattleExitFadeFrames.clear();
      }
      const shownPalette=this.nativeLogoDisplayPalette(nativePalette);
      this.nativeBattleLogoIndexedImages.set(name,{
        indices:bytes.slice(),palette:nativePalette.slice(),width,height,
        transparentIndex
      });
      this.nativeStartupFadeImages.clear();
      this.nativeBattleLogoImages.set(
        name,this.indexedFrame(
          bytes,width,height,0,shownPalette,transparentIndex
        )
      );
    };
    publish('logo0',0,640,400,chapterPalette);
    publish('logo1',1,64,64,chapterPalette,0);
    publish('logo2',2,64,64,chapterPalette,0);
    publish('logo3',3,64,64,chapterPalette,0);
    publish('logo6',6,640,400,exitPalette);
    publish('logo7',7,640,400,gameOverPalette);
    publish('logo12',12,640,480,thirdWavePalette);
  }

  private async presentNativeBattleStartup(requests:readonly {
    kind:'video'|'blit'|'delay'|'fade';
    mode?:number;source?:string;x?:number;y?:number;
    width?:number;height?:number;milliseconds?:number;
    arguments?:readonly number[];
    direction?:'clear'|'in'|'out';
  }[]):Promise<void>{
    const generation=this.nativeStartupPresentationGeneration;
    await this.loadNativeBattleLogoImages();
    let stillStarted=false;
    for(const request of requests){
      if(generation!==this.nativeStartupPresentationGeneration)return;
      if(request.kind==='fade'){
        await this.presentNativeStartupFade(
          request.direction??'clear',generation
        );
        continue;
      }
      if(request.kind==='blit'){
        if(!this.nativeStartupPresentationStill){
          this.nativeStartupPresentationStill=[];
          stillStarted=true;
        }
        if(
          request.source&&request.source!=='unknown'
          &&this.nativeBattleLogoImages.has(request.source)
        ){
          this.nativeStartupPresentationStill.push({
            source:request.source,
            x:request.x??0,y:request.y??0,
            width:request.width??0,height:request.height??0
          });
        }
        if(stillStarted){
          this.draw();
          this.notifyNativeStartupPresentationReady();
        }
        continue;
      }
      if(request.kind==='delay'){
        await new Promise<void>(resolve=>window.setTimeout(
          resolve,Math.max(0,request.milliseconds??0)
        ));
        if(generation!==this.nativeStartupPresentationGeneration)return;
        continue;
      }
      this.nativeStartupPresentationStill=undefined;
      this.nativeStartupPaletteLevel=10;
      await this.presentNativeBattleStartupVideo(
        request.mode??0,request.arguments,generation,true
      );
      if(generation!==this.nativeStartupPresentationGeneration)return;
      stillStarted=false;
    }
  }

  private async presentNativeStartupFade(
    direction:'clear'|'in'|'out',generation:number
  ):Promise<void>{
    const trace={direction,levels:[] as number[]};
    if(this.nativeStartupFadeTrace.length>=16)this.nativeStartupFadeTrace.shift();
    this.nativeStartupFadeTrace.push(trace);
    if(direction==='clear'){
      this.nativeStartupPaletteLevel=0;
      trace.levels.push(0);
      this.draw();
      return;
    }
    if(direction==='in'){
      for(let level=0;level<10;level++){
        if(generation!==this.nativeStartupPresentationGeneration)return;
        this.nativeStartupPaletteLevel=level;
        trace.levels.push(level);
        this.draw();
        await waitUntil(nativeDeadline(performance.now(),1));
      }
      this.nativeStartupPaletteLevel=10;
      this.draw();
      await waitUntil(nativeDeadline(performance.now(),3));
      return;
    }
    for(let level=10;level>=0;level--){
      if(generation!==this.nativeStartupPresentationGeneration)return;
      this.nativeStartupPaletteLevel=level;
      trace.levels.push(level);
      this.draw();
      await waitUntil(nativeDeadline(performance.now(),1));
    }
  }

  private notifyNativeStartupPresentationReady():void{
    if(this.nativeStartupPresentationReadyNotified)return;
    this.nativeStartupPresentationReadyNotified=true;
    this.onNativeStartupPresentationReady?.();
  }

  private async presentNativeBattleStartupVideo(
    mode:number,args:readonly number[]=[],
    presentationGeneration?:number,deferBlankDraw=false
  ):Promise<void>{
    const names:Record<number,string>={
      0:'Logo.webm',1:'Open.webm',2:'End.webm',3:'Press.webm'
    };
    const name=names[mode&0xff];
    if(!name)return;
    const video=document.createElement('video');
    video.preload='auto';
    video.playsInline=true;
    // Attempt the native unmuted path first. Some browsers reject autoplay
    // with audio until the page has user activation; only that policy error
    // should fall back to the muted track.
    video.muted=this.nativeMediaAudioHardMuted;
    // Public assets are not content-hashed by Vite. Keep the clean page URL
    // while versioning the media request so browsers cannot reuse the older
    // profile-1 LOGO transcode after a deploy.
    video.src=`/assets/video/${name}?v=20261105-2`;
    this.nativeStartupVideoAudioMuted=video.muted;
    await new Promise<void>((resolve,reject)=>{
      const timeout=window.setTimeout(
        ()=>reject(new Error(`Native startup video ${name} timed out`)),15_000
      );
      video.addEventListener('canplay',()=>{
        window.clearTimeout(timeout);resolve();
      },{once:true});
      video.addEventListener('error',()=>{
        window.clearTimeout(timeout);
        reject(new Error(`Native startup video ${name} failed to decode`));
      },{once:true});
      video.load();
    });
    if(
      presentationGeneration!==undefined
      &&presentationGeneration!==this.nativeStartupPresentationGeneration
    ){
      video.removeAttribute('src');
      video.load();
      return;
    }
    const width=video.videoWidth,height=video.videoHeight;
    const pacing=Number(args[4]??0)!==0;
    // 0x41F4BD only enters its interruptible 0x42C646 pacing loop when the
    // final (pacing) argument is nonzero. The third argument is resumeRequest,
    // not a stop flag; startup LOGO uses [0,0,1,0,0] and must run to the MCI
    // notification even if the user clicks the canvas.
    const skipEnabled=pacing;
    let skipped=false;
    this.nativeStartupVideoSkipState={
      mode:mode&0xff,arguments:[...args],skipEnabled,skipped:false
    };
    let settlePlayback:(()=>void)|undefined;
    const stopPlayback=()=>{
      skipped=true;
      video.pause();
      settlePlayback?.();
    };
    this.nativeStartupVideoAbort=stopPlayback;
    const handlePointerDown=(event:PointerEvent)=>{
      const rect=this.canvas.getBoundingClientRect();
      const clientX=(event.clientX-rect.left)*VIEW_W/rect.width;
      const clientY=(event.clientY-rect.top)*VIEW_H/rect.height;
      const left=Math.trunc((VIEW_W-width)/2);
      const top=Math.trunc((VIEW_H-height)/2);
      const insideVideoWindow=(
        clientX>=left&&clientX<left+width
        &&clientY>=top&&clientY<top+height
      );
      // 0x41EFBE is a hook on the AVI child window. Clicks outside that child
      // do not set DAT_00497A90 and therefore must not stop the clip.
      if(skipEnabled&&insideVideoWindow){
        event.preventDefault();
        event.stopImmediatePropagation();
        stopPlayback();
        return;
      }
      if(!video.muted||this.nativeMediaAudioHardMuted)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // AVIWnd32 owns the active presentation window. Preserve that input
      // boundary and use the first browser gesture to restore the native AVI
      // audio track after an autoplay-muted start.
      if(
        !this.nativeMediaAudioHardMuted
        &&video.muted&&navigator.userActivation.hasBeenActive
      ){
        video.muted=false;
        this.nativeStartupVideoAudioMuted=false;
        void video.play().catch(()=>{
          video.muted=true;
          this.nativeStartupVideoAudioMuted=true;
        });
      }
    };
    this.canvas.addEventListener(
      'pointerdown',handlePointerDown,{capture:true}
    );
    this.nativeStartupVideoFrame={video,width,height};
    if(this.nativeMediaAudioHardMuted){
      await video.play();
    }else{
      try{
        await video.play();
      }catch{
        this.nativeStartupVideoAudioMuted=true;
        video.muted=true;
        await video.play();
      }
    }
    try{
      await new Promise<void>((resolve,reject)=>{
        settlePlayback=resolve;
        if(skipped){
          resolve();
          return;
        }
        video.addEventListener('ended',()=>resolve(),{once:true});
        video.addEventListener('error',()=>reject(
          new Error(`Native startup video ${name} stopped during playback`)
        ),{once:true});
        const paint=()=>{
          this.draw();
          this.notifyNativeStartupPresentationReady();
          if(!video.ended&&!video.paused){
            requestAnimationFrame(paint);
          }
        };
        requestAnimationFrame(paint);
      });
    }finally{
      if(this.nativeStartupVideoAbort===stopPlayback){
        this.nativeStartupVideoAbort=undefined;
      }
      this.canvas.removeEventListener(
        'pointerdown',handlePointerDown,{capture:true}
      );
      this.nativeStartupVideoSkipState={
        mode:mode&0xff,arguments:[...args],skipEnabled,skipped
      };
      this.nativeStartupVideoFrame=undefined;
      video.pause();
      video.removeAttribute('src');
      video.load();
      // The startup trace always presents the next native LOGO request after
      // an AVI returns. Drawing here first exposes the underlying battle
      // surface for one paint, which is not part of 0x42B95E. Keep the final
      // decoded frame visible until that next request commits its still.
      if(!deferBlankDraw)this.draw();
    }
  }

  private drawNativeStartupVideoFrame():void{
    const frame=this.nativeStartupVideoFrame;
    if(!frame)return;
    const context=this.context;
    // Startup presentation is fixed to the native 640x440 application client.
    // The decoder must be centered against the dimensions at paint time; the
    // old cached origin was calculated before the battle-window resize and
    // therefore shifted 512x384/320x240 media to the right.
    const x=Math.trunc((VIEW_W-frame.width)/2);
    const y=Math.trunc((VIEW_H-frame.height)/2);
    context.save();
    context.fillStyle='#000';
    context.fillRect(0,0,VIEW_W,VIEW_H);
    context.imageSmoothingEnabled=false;
    context.drawImage(
      frame.video,x,y,frame.width,frame.height
    );
    context.restore();
  }

  private drawNativeStartupPresentationStill():void{
    const still=this.nativeStartupPresentationStill;
    if(!still)return;
    const context=this.context;
    context.save();
    context.imageSmoothingEnabled=false;
    for(const blit of still){
      let image=this.nativeBattleLogoImages.get(blit.source);
      const indexed=this.nativeBattleLogoIndexedImages.get(blit.source);
      if(indexed&&this.nativeStartupPaletteLevel<10){
        const key=`${blit.source}:${this.nativeStartupPaletteLevel}`;
        const cached=this.nativeStartupFadeImages.get(key);
        if(cached)image=cached;
        else{
          const shaded=indexed.palette.slice();
          nativeShadePalette41e405(
            shaded,indexed.palette,this.nativeStartupPaletteLevel
          );
          const palette=this.nativeLogoDisplayPalette(shaded);
          image=this.indexedFrame(
            indexed.indices,indexed.width,indexed.height,0,palette,
            indexed.transparentIndex
          );
          this.nativeStartupFadeImages.set(key,image);
        }
      }
      if(!image)continue;
      context.drawImage(
        image,0,0,image.width,image.height,
        blit.x,blit.y,blit.width,blit.height
      );
    }
    context.restore();
  }

  private drawNativeBattleGameOverSurface():void{
    const image=this.nativeBattleLogoImages.get('logo7');
    if(!image)return;
    const context=this.context;
    context.save();
    context.imageSmoothingEnabled=false;
    context.drawImage(image,0,0x28,640,400);
    context.restore();
  }

  private drawNativeBattleExitSurface():void{
    const image=this.nativeBattleExitFrameAt(
      this.nativeBattleExitFadeStep
    );
    if(!image)return;
    const context=this.context;
    context.save();
    context.imageSmoothingEnabled=false;
    context.drawImage(image,0,0x28,640,400);
    context.restore();
  }

  private nativeBattleExitFrameAt(step:number):HTMLCanvasElement|undefined{
    if(step>=10)return this.nativeBattleLogoImages.get('logo6');
    const indexed=this.nativeBattleExitIndexedFrame;
    if(!indexed)return undefined;
    const cached=this.nativeBattleExitFadeFrames.get(step);
    if(cached)return cached;
    const shaded=indexed.palette.slice();
    nativeShadePalette41e405(shaded,indexed.palette,step);
    const palette=this.nativeLogoDisplayPalette(shaded);
    const frame=this.indexedFrame(
      indexed.indices,640,400,0,palette
    );
    this.nativeBattleExitFadeFrames.set(step,frame);
    return frame;
  }

  /**
   * Browser message-pump adapter for 0x41E405. The native routine blocks while
   * applying ten display-palette levels and then restores the full palette.
   * Canvas cannot block its event loop, so each native pump becomes one paint
   * and one 50 ms tick; the final 0x42C4E0 three-tick hold is preserved.
   */
  private async presentNativeEffectFallbackFade():Promise<void>{
    const source=this.scenePalette?.slice();
    if(!source||source.length<768)return;
    const width=this.context.canvas.width;
    const height=this.context.canvas.height;
    const original=this.context.getImageData(0,0,width,height);
    const nativeSource=Uint8Array.from(source);
    this.nativeEffectFallbackFadeTrace={
      levels:[],holdTicks:3,ownerResumed:false
    };
    const inverse=new Map<number,number>();
    for(let index=1;index<0x100;index++){
      const key=((source[index*3]??0)<<16)
        |((source[index*3+1]??0)<<8)
        |(source[index*3+2]??0);
      if(!inverse.has(key))inverse.set(key,index);
    }
    try{
      for(let level=0;level<10;level++){
        this.nativeEffectFallbackFadeTrace.levels.push(level);
        const shaded=Uint8Array.from(nativeSource);
        nativeShadePalette41e405(shaded,nativeSource,level);
        const frame=new ImageData(
          new Uint8ClampedArray(original.data),width,height
        );
        for(let offset=0;offset<frame.data.length;offset+=4){
          const key=(frame.data[offset]!<<16)
            |(frame.data[offset+1]!<<8)
            |frame.data[offset+2]!;
          const index=inverse.get(key);
          if(index===undefined)continue;
          frame.data[offset]=(shaded[index*3]??0)*0x10;
          frame.data[offset+1]=(shaded[index*3+1]??0)*0x10;
          frame.data[offset+2]=(shaded[index*3+2]??0)*0x10;
        }
        this.context.putImageData(frame,0,0);
        await waitUntil(nativeDeadline(performance.now(),1));
      }
    }finally{
      this.context.putImageData(original,0,0);
    }
    await waitUntil(nativeDeadline(performance.now(),3));
    // 0x41E405 restores the full palette, waits three native ticks, then calls
    // 0x475F45 to resume and repaint the five suspended owner controls. The
    // Canvas host keeps those layers in one surface, so the equivalent owner
    // resume is one full native draw after the final hold.
    this.draw();
    this.nativeEffectFallbackFadeTrace.ownerResumed=true;
  }

  nativeEffectFallbackFadeState(){
    const trace=this.nativeEffectFallbackFadeTrace;
    return trace?{...trace,levels:[...trace.levels]}:undefined;
  }

  hideNativeStartupPresentation():void{
    this.nativeStartupPresentationGeneration++;
    this.nativeStartupVideoAbort?.();
    this.nativeStartupVideoAbort=undefined;
    this.nativeStartupPresentationStill=undefined;
    this.nativeStartupVideoFrame=undefined;
    this.draw();
  }

  restoreNativeBattleGeometry():void{
    this.syncNativeWindowSize();
    this.draw();
  }

  setNativeWindowMaximizedState(maximized:boolean,redraw=true):void{
    this.nativeWindowMaximized=Boolean(maximized);
    this.syncNativeWindowSize();
    if(redraw)this.draw();
  }

  /** Cold startup owns the client until the first real scene surface exists. */
  setNativeStartupSurfaceOwned(owned:boolean):void{
    this.nativeStartupSurfaceOwned=Boolean(owned);
    this.draw();
  }

  nativeStartupSurfaceState(){
    return{
      owned:this.nativeStartupSurfaceOwned,
      entryTitle:Boolean(this.nativeBattleEntryTitleImage),
      campaign:Boolean(this.campaignMap)
    };
  }

  /**
   * Opening half of 0x44D427 before actor setup: select Spalet[state[0]],
   * blit LOGO.E5 entry 4 at (0,0x38), then paint the battle name through the
   * three native offset passes (0x18 at +2, 0x15 at +1, 0x12 at +0).
   */
  async presentNativeBattleEntryTitle(mapName:string):Promise<void>{
    const [logoBytes,spaletBytes]=await Promise.all([
      loadBytes('/assets/native-extracted/runtime-game/Logo.e5'),
      loadBytes('/assets/native-extracted/runtime-game/Spalet.e5')
    ]);
    if(!logoBytes||!spaletBytes)throw new Error(
      'Native battle-entry LOGO/Spalet resources are unavailable'
    );
    const logo:NativeE5Container={bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
    const spalet:NativeE5Container={bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
    if(!nativeOpenE5Container(logo,'LOGO.E5',{load:()=>logoBytes})
      ||!nativeOpenE5Container(spalet,'SPALET.E5',{load:()=>spaletBytes})){
      throw new Error('Native battle-entry palette containers are unavailable');
    }
    const indices=nativeReadE5Resource(logo,4).output;
    const palette=nativeReadE5Resource(
      spalet,this.state.mapId&0xffff
    ).output;
    if(!indices||indices.length!==640*400||!palette){
      throw new RangeError('Native battle-entry LOGO or Spalet data is incomplete');
    }
    const title=document.createElement('canvas');
    title.width=VIEW_W;title.height=VIEW_H;
    const c=title.getContext('2d');
    if(!c)throw new Error('Canvas 2D is unavailable');
    c.imageSmoothingEnabled=false;
    // 0x44D427 blits entry 4 only over y=0x38..0x1C8. The top strip belongs
    // to the already-created battle toolbar, not to the preceding story map.
    // Use the system-face base and let drawNativeStartupOwnedSurface compose
    // the toolbar owner over it.
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,VIEW_W,VIEW_H);
    c.drawImage(this.indexedFrame(
      indices,640,400,0,this.nativeLogoDisplayPalette(palette)
    ),0,0x38);
    const titleText=nativeBattlePhaseTextMask(mapName,0x40);
    const titleX=Math.trunc((VIEW_W-titleText.width)/2);
    const titleY=Math.trunc((0x38+VIEW_H-titleText.height)/2);
    for(const [color,offset] of [
      [this.nativeScenePaletteColor(0x18),2],
      [this.nativeScenePaletteColor(0x15),1],
      [this.nativeScenePaletteColor(0x12),0]
    ] as const){
      c.drawImage(this.nativePackedGlyphMaskImage(
        `battle-entry:${mapName}:${color}`,titleText.mask,
        titleText.width,titleText.height,color
      ),titleX+offset,titleY+offset);
    }
    this.nativeBattleEntryTitleImage=title;
    this.nativeStartupSurfaceOwned=true;
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),10));
    // 0x41E405 finishes its ten palette-reveal frames with the explicit
    // 0x403340(...,3) -> 0x42C4E0 hold before returning to 0x44D427.
    await waitUntil(nativeDeadline(performance.now(),3));
  }

  nativeBattleEntryTitleState(){
    return{visible:Boolean(this.nativeBattleEntryTitleImage)};
  }

  async presentNativeProgressGauge(
    steps:readonly number[],final:number
  ):Promise<void>{
    this.nativeProgressGaugeFrames.length=0;
    for(const step of steps.slice(0,5)){
      this.nativeProgressGaugeDisplay=step&0xff;
      this.nativeProgressGaugeFrames.push(this.nativeProgressGaugeDisplay);
      this.draw();
      await waitUntil(nativeDeadline(performance.now(),3));
    }
    this.nativeProgressGaugeDisplay=final&0xff;
    this.nativeProgressGaugeFrames.push(this.nativeProgressGaugeDisplay);
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),1));
    this.nativeProgressGaugeDisplay=undefined;
    this.draw();
  }

  nativeProgressGaugeState(){
    return{
      display:this.nativeProgressGaugeDisplay,
      frames:this.nativeProgressGaugeFrames.slice()
    };
  }

  setNativeMediaAudioHardMuted(muted:boolean):void{
    this.nativeMediaAudioHardMuted=muted;
    const frame=this.nativeStartupVideoFrame;
    if(!frame)return;
    frame.video.muted=muted;
    this.nativeStartupVideoAudioMuted=muted;
  }

  async playNativeMedia(
    mode:number,args:readonly number[]=[]
  ):Promise<void>{
    if(!this.nativeMediaPresentationEnabled){
      this.nativeMediaPresentationTrace={
        mode:mode&0xff,started:false,audioMuted:true,
        arguments:[...args],skipEnabled:false,skipped:false
      };
      return;
    }
    this.nativeStartupPresentationStill=undefined;
    this.nativeMediaPresentationTrace={
      mode:mode&0xff,started:true,audioMuted:false,
      arguments:[...args],skipEnabled:false,skipped:false
    };
    await this.presentNativeBattleStartupVideo(mode&0xff,args);
    const skip=this.nativeStartupVideoSkipState;
    this.nativeMediaPresentationTrace={
      mode:mode&0xff,started:true,
      audioMuted:this.nativeStartupVideoAudioMuted,
      arguments:[...args],skipEnabled:skip?.skipEnabled??false,
      skipped:skip?.skipped??false
    };
  }

  nativeMediaState(){
    return this.nativeMediaPresentationTrace
      ?{...this.nativeMediaPresentationTrace}:undefined;
  }

  nativeStartupPresentationState(){
    return{
      visible:Boolean(
        this.nativeStartupPresentationStill||this.nativeStartupVideoFrame
      ),
      still:this.nativeStartupPresentationStill?.map(blit=>({...blit}))??[],
      video:Boolean(this.nativeStartupVideoFrame),
      paletteLevel:this.nativeStartupPaletteLevel,
      fades:this.nativeStartupFadeTrace.map(fade=>({
        direction:fade.direction,levels:[...fade.levels]
      })),
      audioMuted:this.nativeStartupVideoAudioMuted,
      videoSkip:this.nativeStartupVideoSkipState
        ?{...this.nativeStartupVideoSkipState,
          arguments:[...this.nativeStartupVideoSkipState.arguments]}
        :undefined
    };
  }

  nativeBattleGameOverState(){
    return{
      visible:this.nativeBattleGameOverVisible,
      exitVisible:this.nativeBattleExitVisible,
      promptScheduled:this.nativeBattleGameOverPromptTimer!==undefined,
      confirm:this.nativeConfirmState(),
      trace:this.nativeBattleRetryTrace?{
        calls:this.nativeBattleRetryTrace.calls.slice(),
        chapterCalls:this.nativeBattleRetryTrace.chapterCalls.slice(),
        result:this.nativeBattleRetryTrace.result
      }:undefined
    };
  }

  /**
   * 0x42C0A2 displays LOGO.E5 entry 7 for 0x32 native ticks, then calls
   * 0x42F699(1) for the retry decision. The resource/palette loading and
   * presentation are host responsibilities; the callbacks remain owned by
   * the application state machine.
   */
  async showNativeBattleGameOverPrompt(
    onAccept:()=>void,onCancel?:()=>void
  ):Promise<void>{
    await this.loadNativeBattleLogoImages();
    this.nativeBattleGameOverVisible=false;
    this.confirmView=undefined;
    this.nativeBattleRetryTrace={calls:[],chapterCalls:[]};
    this.draw();
    if(this.nativeBattleGameOverPromptTimer!==undefined){
      window.clearTimeout(this.nativeBattleGameOverPromptTimer);
    }
    let releasePresentationWait=()=>{};
    const presentationWait=new Promise<void>(resolve=>{
      releasePresentationWait=resolve;
    });
    this.nativeBattleGameOverPromptTimer=window.setTimeout(()=>{
      this.nativeBattleGameOverPromptTimer=undefined;
      if(!this.nativeBattleGameOverVisible)return;
      releasePresentationWait();
    },0x32*NATIVE_TICK_MS);
    let activeFramePending=true;
    void runNativeBattleModeEntry42c0a2Async({
      mainWindow:this.canvas,
      activeFlag:()=>activeFramePending,
      call:(address,...args)=>{
        this.nativeBattleRetryTrace?.calls.push(address);
        if(address==='47fa40'){
          const base=Number.parseInt(String(args[0]),16);
          return (base+(Number(args[1])|0))>>>0;
        }
        if(address==='47e09b'||address==='41e5db'||address==='41e5f6'){
          this.nativeBattleGameOverVisible=true;
          this.draw();
        }
        return 0;
      },
      waitActiveFrame:async()=>{
        activeFramePending=false;
        await waitUntil(nativeDeadline(performance.now(),1));
      },
      waitPresentationTicks:async()=>{
        await presentationWait;
      },
      retryResult:()=>new Promise<number>(resolve=>{
        const terminator=NATIVE_PLAY_AGAIN_FORMAT.indexOf(0);
        const message=new TextDecoder('gbk').decode(
          terminator<0
            ?NATIVE_PLAY_AGAIN_FORMAT
            :NATIVE_PLAY_AGAIN_FORMAT.subarray(0,terminator)
        );
        this.showNativeConfirm(
          '\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20',message,
          ()=>resolve(1),
          ()=>resolve(0),
          340
        );
      })
    }).then(result=>{
      if(this.nativeBattleRetryTrace)this.nativeBattleRetryTrace.result=result;
      if(result!==0){
        this.hideNativeBattleGameOver();
        onAccept();
      }else{
        onCancel?.();
      }
    }).catch(error=>{
      console.error('Native 0x42C0A2 retry continuation failed',error);
      this.nativeBattleGameOverPromptTimer=undefined;
      onCancel?.();
    });
  }

  hideNativeBattleGameOver():void{
    if(this.nativeBattleGameOverPromptTimer!==undefined){
      window.clearTimeout(this.nativeBattleGameOverPromptTimer);
      this.nativeBattleGameOverPromptTimer=undefined;
    }
    if(!this.nativeBattleGameOverVisible)return;
    this.nativeBattleGameOverVisible=false;
    this.draw();
  }

  /**
   * Exit branch of 0x42C0A2. A rejected retry returns through 0x42B941 to
   * 0x42B5F0(1); 0x42B6B2 selects LOGO_P entry 1, loads LOGO.E5 entry 6,
   * blits its 640x400 surface at (0,40), fades it, and delays three native
   * 0x42C540 units before the caller destroys the application window.
   */
  async showNativeBattleExitSurface():Promise<void>{
    await this.loadNativeBattleLogoImages();
    if(this.nativeBattleGameOverPromptTimer!==undefined){
      window.clearTimeout(this.nativeBattleGameOverPromptTimer);
      this.nativeBattleGameOverPromptTimer=undefined;
    }
    // 0x42B5F0 tears down the battle/startup UI before 0x42B6B2 paints the
    // process-exit surface. Invalidate any in-flight startup continuation so
    // it cannot restore the main menu behind the exit frame.
    this.nativeStartupPresentationGeneration++;
    this.nativeStartupVideoAbort?.();
    this.nativeStartupVideoAbort=undefined;
    this.nativeStartupPresentationStill=undefined;
    this.nativeStartupVideoFrame=undefined;
    this.nativeStartupVideoSkipState=undefined;
    this.nativeStartupPresentationEnabled=false;
    this.mainMenuView=undefined;
    this.mainMenuHover=undefined;
    this.mainMenuPressed=undefined;
    this.confirmView=undefined;
    this.nativeBattleGameOverVisible=false;
    this.nativeBattleExitVisible=true;
    this.nativeBattleExitFadeStep=10;
    this.nativeBattleExitFadeHistory.length=0;
    this.draw();
    this.notifyNativeStartupPresentationReady();
    let exitDelayUnits=3;
    const cleanupState={logoFlag:1,localRecord:{}};
    nativeTeardownEffectSystem42b5f0(1,{
      mainWindow:this.canvas,
      runtimeModeIsThree:()=>
        this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
      call:(address,...args)=>{
        this.nativeBattleRetryTrace?.calls.push(address);
        if(address==='47fa40'){
          const base=Number.parseInt(String(args[0]),16);
          return (base+(Number(args[1])|0))>>>0;
        }
        if(address==='42b6b2'){
          nativeCleanupEffectSystem42b6b2(cleanupState,{
            call:(nestedAddress,...nestedArgs)=>{
              this.nativeBattleRetryTrace?.calls.push(nestedAddress);
              if(nestedAddress==='47fa40'){
                const base=Number.parseInt(String(nestedArgs[0]),16);
                return (base+(Number(nestedArgs[1])|0))>>>0;
              }
              if(nestedAddress==='47e09b'){
                this.nativeBattleExitVisible=true;
                this.draw();
              }else if(nestedAddress==='41e5f6'){
                cleanupState.logoFlag=0;
                this.draw();
              }else if(nestedAddress==='42c540'){
                exitDelayUnits=Number(nestedArgs[0])|0;
              }
              return 0;
            }
          });
        }
        return 0;
      }
    });
    // 0x41E405 scales palette entries 0x0A..0xF5 by step*10 percent for ten
    // pumped frames. 0x42C540(3) then requests 90 0x1E-unit slices, each of
    // which expands to two native 50 ms ticks through 0x42C4CB.
    for(let step=0;step<10;step++){
      this.nativeBattleExitFadeStep=step;
      this.nativeBattleExitFadeHistory.push(step);
      this.draw();
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    this.nativeBattleExitFadeStep=10;
    this.draw();
    await waitUntil(nativeDeadline(
      performance.now(),exitDelayUnits*0x1e*2
    ));
  }

  nativeBattleExitState(){
    return{
      visible:this.nativeBattleExitVisible,
      fadeStep:this.nativeBattleExitFadeStep,
      fadeSteps:this.nativeBattleExitFadeHistory.slice()
    };
  }

  /** Original 0x42BD60 LOGO.E5 chapter frame shown after retry accepts. */
  async showNativeBattleChapterLogos():Promise<void>{
    await this.loadNativeBattleLogoImages();
    this.nativeBattleGameOverVisible=false;
    const commonRecord:NativeRecord={bytes:this.state.memory.bytes.subarray(
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
    )};
    nativeConfigSetWord02(commonRecord,1);
    this.nativeBattleRetryTrace?.calls.push('42c858');
    this.setNativeApplicationMenuMode(
      0,this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3
    );
    this.nativeBattleRetryTrace?.calls.push('4759bc');
    const stills:NonNullable<typeof this.nativeStartupPresentationStill>=[];
    let blitIndex=0;
    this.nativeBattleRetryTrace?.calls.push('42bd60');
    nativePresentBattleChapterLogo42bd60({
      call:(address,...args)=>{
        this.nativeBattleRetryTrace?.chapterCalls.push(address);
        if(address==='47fa40'){
          const base=Number.parseInt(String(args[0]),16);
          return (base+(Number(args[1])|0))>>>0;
        }
        if(address==='41a284')return 1;
        if(address==='47e09b'){
          stills.push({
            source:blitIndex===0?'logo0':`logo${blitIndex}`,
            x:Number(args[0])|0,y:Number(args[1])|0,
            width:Number(args[2])|0,height:Number(args[3])|0
          });
          blitIndex++;
        }
        return 0;
      }
    });
    this.nativeStartupPresentationStill=stills;
    this.nativeStartupPresentationEnabled=true;
    this.draw();
    this.notifyNativeStartupPresentationReady();
  }

  /**
   * 0x41E050 overwrites only the decoded Spalet prefix. Spalet stores B/R/G
   * channel bytes; Canvas uses R/G/B. The complete persistent buffer is then
   * shifted right by four, including the tail left by a 738-byte resource.
   */
  private installNativeScenePalette(
    rawPalette:readonly number[]|undefined,
    displayPalette?:readonly number[]
  ):void{
    if(!rawPalette)return;
    const lengths=nativePaletteResourceLengths as NativePaletteResourceLengths;
    const length=lengths.spalet[this.state.mapId]??rawPalette.length;
    const previousNative=this.nativeScenePalette??Array(768).fill(0);
    const loaded=Uint8Array.from(
      rawPalette.slice(0,length),value=>(value??0)<<4
    );
    const {native,lookup}=loadNativePersistentPalette(
      previousNative,loaded
    );
    const scene=displayPalette
      ?Array.from({length:768},(_,index)=>displayPalette[index]??0)
      :Array.from({length:768},(_,index)=>{
        const source=Math.trunc(index/3)*3+[1,2,0][index%3]!;
        return native[source]??0;
      });
    this.overlayNativeSystemDisplayEntries(scene);
    this.nativeScenePalette=native;
    this.scenePalette=scene;
    this.nativePaletteLookup=lookup;
    this.paletteLookup=nativeBuildPaletteLookup(scene);
    this.invalidateNativePaletteDerivedCaches();
  }

  private overlayNativeSystemDisplayEntries(scene:number[]):void{
    for(const entry of nativeWindowsSystemPalette.entries){
      scene[entry.index*3]=entry.r/0x10;
      scene[entry.index*3+1]=entry.g/0x10;
      scene[entry.index*3+2]=entry.b/0x10;
    }
  }

  private invalidateNativePaletteDerivedCaches():void{
    // These canvases are indexed-source conversions, not palette-independent
    // PNG assets. A scene/display palette replacement must invalidate them or
    // later unit actions reuse pixels converted through the previous palette.
    this.specialFlashImages.clear();
    this.attackFlashImages.clear();
    this.statusUnitImages.clear();
    this.terrainClippedUnitImages.clear();
    this.terrainClippedAttackImages.clear();
    this.nativeStatusIconImages.clear();
    this.hitareaFrames.clear();
    this.effareaFrames.clear();
    this.nativeTerrainIndexCache=new WeakMap();
    this.nativeStoryActorIndexCache=new WeakMap();
    this.partySetupSlotImages.clear();
    this.partySetupMovementFrames.clear();
    this.partySetupPanelCanvases=undefined;
    this.nativeProgressPatterns.clear();
    this.nativeStretchedProgressPatterns.clear();
    // GATE.E5 and range hatch frames are also indexed canvases. They are not
    // map-owner resources and must be invalidated for ordinary campaign scene
    // changes, not only by reloadNativeMap after a save changes the map id.
    this.nativeGateFrames.clear();
    this.nativeGateIndexFrames.clear();
    this.rangeHatches.clear();
    this.rangeHatchMasks.clear();
  }

  private invalidateNativeEffectSceneState():void{
    // 0x428857 reloads the scene-selected PMAP and map-index state whenever
    // the scene changes.
    this.nativeBattlePmapBytes=undefined;
    this.nativeEffectObjectBinding=undefined;
    this.nativeEffectObjectBindingRefreshPending=true;
    this.nativeRuntimeEffectResources.clear();
    this.nativeEffectPathBuffers.clear();
    this.nativeEffectPathArena.fill(0);
    this.nativeEffectTargetState=undefined;
  }

  /** Reload the map-dependent resources after a native save changes mapId. */
  async reloadNativeMap(){
    this.nativeBattleEntryTitleImage=undefined;
    this.nativeStartupSurfaceOwned=false;
    this.invalidateNativeEffectSceneState();
    this.campaignMap=undefined;
    this.campaignMapInfo=undefined;
    this.campaignObjects=undefined;
    this.campaignObjectInfo=undefined;
    this.nativeCampaignObjectRuntime=undefined;
    this.campaignPalette=undefined;
    const [
      {default:actedMovementArt},{default:scenePalettes},{default:mapPalettes}
    ]=await Promise.all([
      import('../../data/mappings/acted-movement-art.json'),
      import('../../data/mappings/scene-palettes.json'),
      import('../../data/mappings/map-palettes.json')
    ]);
    const encodedPalette=(mapPalettes as MapPalettes).maps[String(this.state.mapId)];
    if(!encodedPalette)throw new Error(`Missing map palette ${this.state.mapId}`);
    this.mapPalette=decodeBase64Bytes(encodedPalette);
    // Gate frames are palette-dependent, so a save that changes mapId must
    // not reuse frames decoded with the previous map's Spalet entry.
    const battleMapAsset=
      `/assets/maps/battle-${String(this.state.mapId).padStart(2,'0')}.png`;
    const [battleMap,minimapImage]=await Promise.all([
      loadIndexedPngImage(battleMapAsset),
      loadImage(`/assets/maps/minimap-${String(this.state.mapId).padStart(2,'0')}.png`)
    ]);
    this.map=battleMap.image;
    this.nativeBattleMapAsset=battleMapAsset;
    this.nativeSurfaceInitialized=false;
    this.nativeBattleMapIndices=battleMap.indexed;
    this.minimapImage=minimapImage;
    this.installNativeScenePalette(
      (scenePalettes as ScenePalettes).scenes[String(this.state.mapId)]
    );

    this.weatherFrames.length=0;
    const weatherResources=await Promise.all(
      Array.from({length:5},(_,index)=>loadBytes(
        `/assets/native-extracted/Weather/resource_${String(index).padStart(4,'0')}.bin`
      ))
    );
    const weatherPalette=this.nativeScenePaletteDisplayBytes();
    for(const bytes of weatherResources){
      if(!bytes)throw new Error('Native Weather.e5 resources are incomplete');
      this.weatherFrames.push(Array.from({length:4},(_,frame)=>
        this.indexedFrame(bytes,216,50,frame*0x2a30,weatherPalette)
      ));
    }

    const arts=[...new Set(this.state.units.map(unit=>this.unitArt(unit)))];
    await Promise.all(arts.map(async art=>{
      if(!this.unitImages.has(art)){
        this.unitImages.set(
          art,await loadImage(
            `/assets/animations/movement/mov-${String(art).padStart(3,'0')}.png`
          )
        );
      }
      if(!this.rawMovementImages.has(art)){
        const bytes=await loadBytes(
          `/assets/native-extracted/Unit_mov/resource_${String(art).padStart(4,'0')}.bin`
        );
        if(bytes)this.rawMovementImages.set(art,bytes);
      }
    }));

    this.actedUnitImages.clear();
    const acted=actedMovementArt as ActedMovementArt;
    const profile=acted.scenes[String(this.state.mapId)];
    const bank=acted.banks.find(row=>row.profile===profile);
    if(bank){
      await Promise.all(bank.assets
        .filter(asset=>arts.includes(asset.art))
        .map(async asset=>{
          this.actedUnitImages.set(
            asset.art,await loadImage(asset.url)
          );
        }));
    }
    const focus=this.state.units.find(unit=>!this.unitHidden(unit)&&this.unitHp(unit)>0);
    if(focus)await this.focusCell(this.unitX(focus),this.unitY(focus));
    // 0x42A054 dispatches each resident class-0x1000 record through 0x428EB0
    // after the scene PMAP/PALET resources are available. A loaded save can
    // contain non-unit map effects that must regain their +0x10 PMAPOBJ
    // source after this host reload. One unsupported source does not abort the
    // native rebuild loop, so keep the other valid bindings and diagnostics.
    if(this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3){
      await this.bindNativeEffectObjectSources({
        draw:false,throwOnUnsupported:false
      }).catch(()=>undefined);
    }
    this.draw();
  }

  /**
   * Original 0x40BC37 mode-2 scene background. MMAP stores a row-major
   * 80x50 atlas of 8x8 indexed tiles (not a linear 640x400 image). The
   * selected PMPALET entry is stored B,R,G and is expanded by masking 0xF0.
   */
  async loadNativeCampaignMap(
    backgroundIndex:number,paletteIndex=backgroundIndex,
    layout:'tiled'|'linear'='tiled'
  ){
    this.invalidateNativeEffectSceneState();
    const name=(index:number)=>String(Math.max(0,index)&0xffff).padStart(4,'0');
    const [source,palette]=await Promise.all([
      loadBytes(`/assets/native-extracted/Mmap/resource_${name(backgroundIndex)}.bin`),
      loadBytes(`/assets/native-extracted/Pmpalet/resource_${name(paletteIndex)}.bin`)
    ]);
    if(!source||source.length!==640*400){
      throw new RangeError(`Native MMAP ${backgroundIndex} is unavailable`);
    }
    if(!palette||palette.length===0||palette.length>768){
      throw new RangeError(`Native PMPALET ${paletteIndex} is unavailable`);
    }
    // 0x41E050 overwrites the resource prefix, then shifts the complete
    // 768-byte persistent buffer right by four bits. A short resource therefore
    // shifts the preceding tail as well instead of preserving it verbatim.
    const previousNative=this.nativeScenePalette??Array(768).fill(0);
    const nativeState=loadNativePersistentPalette(previousNative,palette);
    const nativePalette=nativeState.native;
    const mergedPalette=Uint8Array.from(nativePalette,value=>value<<4);
    const canvas=document.createElement('canvas');
    canvas.width=640;
    canvas.height=400;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    const image=context.createImageData(640,400);
    if(layout==='linear'){
      for(let pixel=0;pixel<640*400;pixel++){
        const index=source[pixel]??0;
        const output=pixel*4;
        image.data[output]=(mergedPalette[index*3+1]??0)&0xf0;
        image.data[output+1]=(mergedPalette[index*3+2]??0)&0xf0;
        image.data[output+2]=(mergedPalette[index*3]??0)&0xf0;
        image.data[output+3]=255;
      }
    }else{
      for(let tile=0;tile<80*50;tile++){
        const tileX=(tile%80)*8,tileY=Math.trunc(tile/80)*8;
        for(let y=0;y<8;y++){
          for(let x=0;x<8;x++){
            const index=source[tile*64+y*8+x]??0;
            const output=((tileY+y)*640+tileX+x)*4;
            image.data[output]=(mergedPalette[index*3+1]??0)&0xf0;
            image.data[output+1]=(mergedPalette[index*3+2]??0)&0xf0;
            image.data[output+2]=(mergedPalette[index*3]??0)&0xf0;
            image.data[output+3]=255;
          }
        }
      }
    }
    context.putImageData(image,0,0);
    this.campaignMap=canvas;
    this.nativeBattleEntryTitleImage=undefined;
    this.nativeStartupSurfaceOwned=false;
    this.nativeSurfaceInitialized=false;
    this.campaignPalette=palette.slice();
    this.campaignMapInfo={
      backgroundIndex,paletteIndex,width:640,height:400,layout
    };
    this.scenePalette=Array.from({length:768},(_,index)=>{
      const source=Math.trunc(index/3)*3+[1,2,0][index%3]!;
      return nativePalette[source]??0;
    });
    this.overlayNativeSystemDisplayEntries(this.scenePalette);
    this.nativeScenePalette=nativePalette;
    this.paletteLookup=nativeBuildPaletteLookup(this.scenePalette);
    this.nativePaletteLookup=nativeState.lookup;
    this.invalidateNativePaletteDerivedCaches();
    this.setNativeSmallMapVisible(false);
    this.draw();
    return this.campaignMapInfo;
  }

  /**
   * Original 0x40BC37 background selection. Mode 0 and 1 blit a linear
   * 640x400 indexed bitmap; mode 2 is the campaign 80x50 tile atlas. The
   * mode-1 row is the pre-battle story background (`sceneByte + 0x72`).
   */
  async loadNativeSceneBackground(
    sceneMode:number,sceneByte:number
  ){
    const selection=nativeSceneBackgroundSelection40bc37(sceneMode,sceneByte);
    if(selection.sceneMode<0||selection.sceneMode>2)return undefined;
    return this.loadNativeCampaignMap(
      selection.resourceIndex,selection.resourceIndex,selection.copyMode
    );
  }

  clearNativeCampaignSurface(redraw=true){
    this.campaignMap=undefined;
    this.campaignMapInfo=undefined;
    this.campaignPalette=undefined;
    this.campaignObjects=undefined;
    this.campaignObjectInfo=undefined;
    this.map=undefined;
    this.nativeBattleMapAsset='';
    this.nativeSurfaceInitialized=false;
    this.nativeBattleMapIndices=undefined;
    this.minimapImage=undefined;
    if(redraw)this.draw();
  }

  nativeCampaignMapState(){
    return this.campaignMapInfo?{...this.campaignMapInfo}:undefined;
  }

  async loadNativeCampaignObjects(
    effectTable:NativeRecord[],pmapIndex:number,originX=0,originY=0
  ){
    if(!this.campaignPalette)throw new Error(
      'Native campaign palette must load before scene objects'
    );
    const name=(index:number)=>String(Math.max(0,index)&0xffff).padStart(4,'0');
    const [pmap,pmapObject]=await Promise.all([
      loadBytes(`/assets/native-extracted/Pmap/resource_${name(pmapIndex)}.bin`),
      loadBytes('/assets/native-extracted/runtime-game/Pmapobj.e5')
    ]);
    if(!pmap)throw new RangeError(`Native PMAP ${pmapIndex} is unavailable`);
    if(!pmapObject)throw new RangeError('Native PMAPOBJ.E5 is unavailable');
    this.nativeCampaignPmapBytes=pmap;
    this.nativeCampaignPmapObjectBytes=pmapObject;
    this.nativePmapObjectBytes=pmapObject;
    this.nativeCampaignOriginX=originX;
    this.nativeCampaignOriginY=originY;
    this.nativeCampaignEffectIdentities.clear();
    const result=await this.composeCampaignObjectState(effectTable,true);
    this.nativeEffectObjectCache=result.runtime;
    this.draw();
    return result;
  }

  private async composeCampaignObjectState(
    effectTable=this.nativeBattleEffectTable,resetObjects=false
  ):Promise<NativeCampaignObjectResult>{
    const pmap=this.nativeCampaignPmapBytes;
    const pmapObject=this.nativeCampaignPmapObjectBytes;
    const palette=this.campaignPalette;
    if(!effectTable||!pmap||!pmapObject||!palette){
      throw new RangeError('Native campaign object sources are unavailable');
    }
    const {composeNativeCampaignObjects}=await import('./nativeCampaignObjects');
    const result=await composeNativeCampaignObjects({
      effectTable,memory:this.state.memory,pmap,pmapObject,
      palette,rng:this.requireNativeGameRng(),
      originX:this.nativeCampaignOriginX,
      presentPaletteFade41e405:()=>this.presentNativeEffectFallbackFade(),
      originY:this.nativeCampaignOriginY,
      resetObjects,
      previousEffectIndex:this.effectSelectionPreviousIndex,
      runtime:this.nativeCampaignObjectRuntime
    });
    this.campaignObjects=result.canvas;
    this.campaignObjectInfo=result;
    this.nativeCampaignObjectRuntime=result.runtime;
    this.effectSelectionPreviousIndex=result.previousEffectIndex;
    return result;
  }

  async refreshNativeCampaignObjects():
    Promise<NativeCampaignObjectResult|undefined>{
    if(!this.hasNativeCampaignObjectSources())return undefined;
    // 0x428EB0 rebuilds the native record table while composing the scene
    // surface. Concurrent browser callers must not interleave those mutations:
    // an older composition can otherwise finish last and restore a direction
    // or position that a later native opcode already changed.
    const operation=this.nativeCampaignObjectRefreshTail.then(
      ()=>this.composeCampaignObjectState(),
      ()=>this.composeCampaignObjectState()
    );
    this.nativeCampaignObjectRefreshTail=operation.then(
      ()=>undefined,()=>undefined
    );
    return operation;
  }

  hasNativeCampaignObjectSources():boolean{
    return Boolean(
      this.nativeBattleEffectTable
      &&this.nativeCampaignPmapBytes
      &&this.nativeCampaignPmapObjectBytes
      &&this.campaignPalette
    );
  }

  nativeCampaignObjectState(){
    const result=this.campaignObjectInfo;
    if(!result)return undefined;
    return {
      requested:result.requested,count:result.count,
      drawnPixels:result.drawnPixels,
      sourceReads:result.sourceReads,sourceBytes:result.sourceBytes,
      boundResources:result.boundResources,
      missingSources:result.missingSources,
      spawnResults:result.spawnResults.map(row=>({...row})),
      records:result.records.map(row=>({...row}))
    };
  }

  /**
   * Execute one registered 0x429908 campaign-object frame. The browser host
   * yields after 0x4299BD instead of blocking the main thread in the native
   * timer pump; all pre-commit and commit ordering remains native.
   */
  commitNativeCampaignObject(
    effectIndex:number,
    selectScene:(identity:number)=>void
  ):boolean{
    const table=this.campaignMap
      ?this.nativeEffectObjectTable():this.nativeBattleEffectTable;
    const selectedIndex=effectIndex&0xffff;
    if(!table||selectedIndex>=0x80)return false;
    let sceneIdentity:number|undefined;
    const commonOffset=
      NATIVE_COMMON_RECORD_BASE-this.state.memory.base;
    const sceneOffset=0x00492f90-this.state.memory.base;
    const commonRecord={bytes:this.state.memory.bytes.subarray(
      commonOffset,commonOffset+0x2a8
    )};
    const sceneGlobals={
      suppressionFlag:this.state.memory.readU32(0x0049efa8),
      mode:this.state.memory.readU32(0x004abf9c)
    };
    const sceneRecord={bytes:this.state.memory.bytes.subarray(
      sceneOffset,sceneOffset+4
    )};
    const tooltipPresentation={...this.nameTooltipState};
    const tooltip={
      selectedIndex,
      previousIndex:this.effectSelectionPreviousIndex,
      markerPointer:this.effectSelectionMarkerPointer,
      commonRecord,
      tooltip:tooltipPresentation
    };
    const commitState={
      action:this.effectSelectionMouseAction,
      selectedIndex,
      previousIndex:this.effectSelectionPreviousIndex,
      errorState:this.state.memory.readU32(0x0049cee0)|0,
      mouseAction:this.effectSelectionMouseAction,
      previousMouseAction:this.effectSelectionPreviousMouseAction,
      commonRecord,
      effectTable:table,
      tooltip:tooltipPresentation,
      mapOverlay:{
        words:this.campaignMapOverlayWords,
        call:(_address:string,..._args:unknown[])=>0
      },
      sceneGlobals,
      sceneRecord
    };
    const records=this.campaignObjectInfo?.records??[];
    const hoveredUnits=records.map(record=>({
      slot:record.index,
      name:this.nativeCampaignObjectName(record.identity),
      anchorX:record.screenX,anchorY:record.screenY,
      status:0x8001,type:record.identity,renderIndex:record.index
    }));
    const hoverSelection={
      enabled:true,lastIndex:hoveredUnits.length,
      slot:0xffff,name:'',renderIndex:0xffff
    };
    const calls:string[]=[];
    let yielded=false;
    const tooltipHost=this.nativeNameTooltipLayoutHost(0);
    const host={
      ...tooltipHost,
      synchronizeMenu:()=>{},
      record:(index:number)=>table[index],
      selectRoster:()=>{},
      call:(address:string,...args:unknown[])=>{
        calls.push(address);
        if(address==='4181dd'){
          sceneIdentity=Number(args[1]??0)&0xffff;
          sceneGlobals.mode=2;
          selectScene(sceneIdentity);
        }
        return 0;
      },
      nowMs:()=>performance.now(),
      mouseAction:()=>this.effectSelectionMouseAction,
      stopAfterCommit:()=>{
        yielded=true;
        return true;
      },
      pumpOne:()=>{},
      activeWindow:()=>document.hasFocus()?this.canvas:null,
      mainWindow:()=>this.canvas,
      cursorPosition:()=>({x:this.tooltipCursorX,y:this.tooltipCursorY}),
      screenToClient:(_window:unknown,point:{x:number;y:number})=>point,
      clientRect:()=>({left:0,top:0,right:VIEW_W,bottom:VIEW_H}),
      allocate:()=>0,
      memoryAt:()=>new Uint8Array(),
      occupied:()=>false,
      dimension:()=>100,
      identityObject:()=>undefined,
      defaultObject:()=>({bytes:new Uint8Array(0x40)}),
      effectWorkspace:()=>new Uint8Array(0x3c000),
      attachEffectResource:()=>{},
      loadPmapObjectContainer:()=>undefined,
      closeHandle:()=>true,
      setEffectMarker:()=>{},
      recordAddress:()=>0,
      occupancyWord:()=>0xf000,
      showMessage:()=>{},
      terrainTable:new Uint8Array(0x100),
      presentPaletteFade41e405:()=>this.presentNativeEffectFallbackFade(),
      beginPresentationFrame:()=>{},
      endPresentationFrame:()=>{},
      setCursorMode:(mode:number)=>this.setNativeCursorMode(mode),
      tooltipText:()=>'',
      tooltipTextBytes:()=>0,
      tooltipAnchor:()=>({x:this.tooltipCursorX,y:this.tooltipCursorY}),
      viewport:()=>({width:VIEW_W,height:VIEW_H}),
      words:this.campaignMapOverlayWords,
      tileIndices:new Uint16Array(10000),
      rowStride:200,startX:0
    };
    const result=nativeRunEffectSelection429908({
      configRecord:commonRecord,
      timer:{value:0},
      mouseState:{bytes:new Uint8Array(0x40),window:this.canvas},
      mouseAction:this.effectSelectionMouseAction,
      tooltip,
      hoveredUnits,
      hoverSelection,
      sceneGlobals,
      sceneRecord,
      effectTable:table,
      effectMapView:{limit:0x100000,basePointer:0,mode:4},
      effectFlags:{value:0},
      effectMap:{
        effectRecords:new Uint8Array(8000),
        field50:0,field54:0,fieldCef0:0,fieldCeb0:0,fieldCeb2:0,
        fieldCeb8:0,fieldCeb6:0,fieldCeb4:0,basePointer:0,endPointer:0,
        cursorPointer:0,secondaryCursorPointer:0,fieldCeba:0,
        mapWords:new Uint16Array()
      },
      mapWords:this.campaignMapOverlayWords,
      tileIndices:new Uint16Array(10000),
      rowStride:200,startX:0,
      commit:commitState
    },host);
    this.effectSelectionLoopTrace={
      calls,sceneIdentity,result,yielded
    };
    this.nameTooltipState.visible=tooltipPresentation.visible;
    this.nameTooltipState.text=tooltipPresentation.text;
    this.nameTooltipState.anchorX=tooltipPresentation.anchorX;
    this.nameTooltipState.anchorY=tooltipPresentation.anchorY;
    this.effectSelectionPreviousMouseAction=commitState.previousMouseAction;
    this.state.memory.writeU32(0x0049cee0,commitState.errorState|0);
    if(sceneIdentity===undefined)return false;
    this.effectSelectionSelectedIndex=0xffff;
    this.effectSelectionMarkerPointer=0;
    return true;
  }

  private setNativeEffectSelectionMouseAction(actionValue:number):void{
    const action=actionValue&1;
    if(action===this.effectSelectionMouseAction)return;
    this.effectSelectionMouseAction=action;
    // A release reaches 0x4299BD first and 0x429B81(action 0) has no side
    // effects, so its changed-action latch is complete before the next press.
    if(action===0)this.effectSelectionPreviousMouseAction=0;
  }

  setSelection(
    unit?:S00UnitView,reach?:number[],reachKind:SelectionOverlayKind='move',
    influence?:number[],influenceContext0x64=0,influenceManual0x68=0,
    render=true
  ){
    this.selected=unit;
    this.reach=reach;
    this.reachKind=reachKind;
    this.influence=influence;
    this.influenceContext0x64=influenceContext0x64;
    this.influenceManual0x68=influenceManual0x68;
    nativeResetBattlefieldRangeSelection({
      view:this.battlefieldRangeView,
      cursor:new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS),
      actor:unit?{x:this.unitX(unit),y:this.unitY(unit)}:undefined,
      mapWidth:this.state.width,
      mapHeight:this.state.height
    },unit?.slot??0xff);
    if(render)this.draw();
  }

  /** Draw the transient 0x4539DC range cursor produced by 0x441488. */
  setNativePreviewRange(
    cursor?:Uint8Array,movementContext0x64=0,manualMovement0x68=0
  ):void{
    if(!cursor){
      this.reach=undefined;
      this.influence=undefined;
      this.influenceContext0x64=0;
      this.influenceManual0x68=0;
    }else{
      const overlay=new Array<number>(this.state.width*this.state.height).fill(255);
      for(let index=0;index<overlay.length;index++){
        overlay[index]=cursor[index]?1:255;
      }
      this.influenceContext0x64=movementContext0x64|0;
      this.influenceManual0x68=manualMovement0x68|0;
      if(movementContext0x64!==0||manualMovement0x68!==0){
        // 0x441488 sets view +0x68 before 0x4539DC for the movement preview.
        // 0x45218F therefore takes the movement-hatch branch (0x5A/0x3C),
        // not the zero-context 0x28 strategy hatch.
        this.influence=overlay;
        this.reach=undefined;
      }else{
        this.reach=overlay;
        this.reachKind='attack';
        this.influence=undefined;
      }
    }
    this.requestDraw();
  }

  setNativeHud(
    mapName:string,turnName:string,battleActive=false,
    currentTurn=0,turnLimit=0,storyHeaderLabels=false,
    compactToolbar=false,battlefieldActive=battleActive,
    battleEntryPending=false,toolbarActive=battleActive
  ){
    this.hudMapName=mapName;
    this.hudTurnName=turnName;
    this.hudTurnCurrent=currentTurn;
    this.hudTurnLimit=turnLimit;
    this.hudBattleActive=battleActive;
    this.hudBattleToolbarActive=toolbarActive;
    this.hudBattlefieldActive=battlefieldActive;
    this.hudBattleEntryPending=battleEntryPending;
    this.hudStoryHeaderLabels=storyHeaderLabels;
    this.hudCompactToolbar=compactToolbar;
    this.draw();
  }

  nativeBattleHeaderState(){
    return {
      mapName:this.hudMapName,
      turnName:this.hudTurnName,
      active:this.hudBattleActive,
      toolbarActive:this.hudBattleToolbarActive,
      battlefieldActive:this.hudBattlefieldActive,
      battleEntryPending:this.hudBattleEntryPending,
      storyHeaderLabels:this.hudStoryHeaderLabels,
      compactToolbar:this.hudCompactToolbar,
      textVisible:this.hudBattleToolbarActive&&!this.hudBattleEntryPending&&(
        this.hudBattlefieldActive||this.hudStoryHeaderLabels
      )
    };
  }

  nativeBattleStartupState(){
    const trace=this.nativeBattleStartupTrace;
    return trace?{
      ...trace,
      calls:trace.calls.map(call=>({
        address:call.address,arguments:[...call.arguments]
      })),
      nestedHostCalls:[...trace.nestedHostCalls],
      cursorBytes:[...trace.cursorBytes],
      presentationBlits:trace.presentationBlits.map(blit=>({...blit}))
    }:undefined;
  }

  setNativeSmallMapVisible(visible:boolean){
    if(this.nativeSmallMapVisible===visible)return;
    this.nativeSmallMapVisible=visible;
    this.draw();
  }

  setNativeApplicationMenuMode(
    mode:number,runtimeModeIsThree:boolean
  ):void{
    nativeSetApplicationMenuState(
      mode,()=>runtimeModeIsThree,
      {
        send:(_window,_message,id,lparam)=>{
          this.nativeToolbarEnabledCommands.set(id,(lparam&0xffff)!==0);
        }
      },
      {
        setEnabled:(group,item,enabled)=>{
          if(group===0){
            const root=this.menuRoots[item];
            if(root)root.trigger.disabled=!enabled;
            return;
          }
          const root=this.menuRoots[group];
          if(!root)return;
          const buttons=[...root.root.querySelectorAll<HTMLButtonElement>(
            '.native-menu-popup button'
          )];
          const button=item<6
            ?buttons[item]
            :buttons.find(candidate=>
              Number(candidate.dataset.command)===item
            );
          if(button)button.disabled=!enabled;
        },
        refresh:()=>{}
      }
    );
    this.draw();
  }

  nativeToolbarCommandEnabled(commandId:number):boolean{
    const enabled=this.nativeToolbarEnabledCommands.get(commandId)!==false;
    if(commandId===104)return enabled;
    return enabled&&!this.battleText&&!this.dialogueView
      &&this.nativeDialogTopLayer<0;
  }

  private setToolbarTooltip(pixelX:number,pixelY:number):boolean{
    const command=this.toolbarCommandAt(pixelX,pixelY);
    if(command===undefined||!this.nativeToolbarCommandEnabled(command)){
      this.clearToolbarTooltip();
      return false;
    }
    const label=battleToolbar.buttons.find(
      button=>button.commandId===command
    )?.label;
    if(label===undefined||label===''){
      this.clearToolbarTooltip();
      return true;
    }
    if(this.canvas.title!==label)this.canvas.title=label;
    return true;
  }

  private clearToolbarTooltip():void{
    if(this.canvas.hasAttribute('title'))this.canvas.removeAttribute('title');
  }

  toggleNativeSmallMap(){
    this.setNativeSmallMapVisible(!this.nativeSmallMapVisible);
  }

  nativeSmallMapState(){
    const image=this.minimapImage;
    const canvasRect=this.canvas.getBoundingClientRect();
    const minimapRect=this.minimapWindow.hidden
      ?undefined
      :this.minimapWindow.getBoundingClientRect();
    return {
      visible:this.nativeSmallMapVisible,
      suppressedByMinimize:this.nativeSmallMapSuppressedByMinimize,
      width:image?.naturalWidth??0,
      height:image?.naturalHeight??0,
      outsideMain:Boolean(
        minimapRect&&minimapRect.left>=canvasRect.right-1
      ),
      bounds:minimapRect?{
        x:minimapRect.x,y:minimapRect.y,
        width:minimapRect.width,height:minimapRect.height
      }:undefined
    };
  }

  showNativeActionMenu(
    screenX:number,screenY:number,
    enabled:Readonly<Record<number,boolean>>
  ){
    const rect=this.canvas.getBoundingClientRect();
    this.actionMenuPlacement={
      x:(screenX-rect.left)*VIEW_W/rect.width,
      y:(screenY-rect.top)*VIEW_H/rect.height,
      enabled
    };
    this.draw();
  }

  hideNativeActionMenu(){
    if(!this.actionMenuPlacement)return;
    this.actionMenuPlacement=undefined;
    this.actionMenuPointer=undefined;
    this.actionMenuFocusControlId=undefined;
    this.draw();
  }

  setNativeActionMenuPointer(controlId?:number,pressed=false){
    const next=controlId===undefined?undefined:{controlId,pressed};
    if(
      this.actionMenuPointer?.controlId===next?.controlId
      &&this.actionMenuPointer?.pressed===next?.pressed
    )return;
    this.actionMenuPointer=next;
    this.draw();
  }

  setNativeActionMenuFocus(controlId?:number){
    if(this.actionMenuFocusControlId===controlId)return;
    this.actionMenuFocusControlId=controlId;
    this.draw();
  }

  nativeActionMenuBounds(){
    if(!this.actionMenuPlacement||!this.actionMenuTemplate)return undefined;
    const [width,height]=this.actionMenuTemplate.nativeWindowPixels??[89,122];
    return {...this.actionMenuPlacement,width,height};
  }

  nativeActionMenuControlLayout(){
    const template=this.actionMenuTemplate;
    if(!template)return [];
    return this.nativeDialogControlLayout(template);
  }

  nativeItemMenuControlLayout(){
    const template=this.itemMenuTemplate;
    if(!template)return [];
    const layout=this.nativeItemMenuLayout();
    return this.nativeDialogControlLayout(template).map(control=>{
      if(
        control.controlId===2
        &&nativeItemMenuRuntime.listWindowRect[1]!
          +layout.listWindowHeight>=control.top
      ){
        return {...control,width:0,height:0};
      }
      if(control.controlId!==1313)return control;
      const headerHeight=nativeItemMenuRuntime.headerHeight;
      return {
        ...control,
        left:control.left+2,
        top:control.top+2+headerHeight,
        width:nativeItemMenuRuntime.clientRect[2],
        height:layout.clientHeight-headerHeight
      };
    });
  }

  nativeItemMenuHoverState(){
    return {hover:this.itemMenuHoverRow};
  }

  setNativeItemMenuHover(row?:number){
    const next=row===undefined?undefined:Math.trunc(row);
    if(next===this.itemMenuHoverRow)return;
    this.itemMenuHoverRow=next;
    this.draw();
  }

  nativeItemMenuSelectionState(){
    return {selected:this.itemMenuSelectedRow};
  }

  setNativeItemMenuSelection(row?:number){
    const count=this.itemMenuRows?.length??0;
    const next=row===undefined||count===0
      ?undefined
      :Math.max(0,Math.min(count-1,Math.trunc(row)));
    if(next===this.itemMenuSelectedRow)return;
    this.itemMenuSelectedRow=next;
    this.draw();
  }

  nativeStrategyMenuControlLayout(){
    const template=this.strategyMenuTemplate;
    if(!template)return [];
    const controls=this.nativeDialogControlLayout(template);
    const layout=this.strategyMenuLayout;
    if(!layout)return controls;
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    return controls.map(control=>{
      if(control.controlId===1313){
        return {...control,width:layout.list.width,height:layout.list.height};
      }
      if(control.controlId===2){
        return {
          ...control,
          left:borderX+layout.cancel.x,top:borderY+layout.cancel.y,
          width:layout.cancel.width,height:layout.cancel.height
        };
      }
      return control;
    });
  }

  private nativeDialogControlLayout(template:NativeDialogTemplate){
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    return template.controls.flatMap(control=>{
      const rect=control.nativeRectPixels;
      return rect?[{
        controlId:control.id,
        left:borderX+rect[0],top:borderY+rect[1],
        width:rect[2],height:rect[3]
      }]:[];
    });
  }

  showNativeStrategyMenu(
    rows:readonly NativeStrategyRow[],mp=0,name='',
    layout?:NativeStrategyPopupLayout,maximumMp=mp
  ){
    this.strategyMenuRows=rows;
    this.strategyMenuLayout=layout;
    this.strategyMenuMp=mp;
    this.strategyMenuMaximumMp=maximumMp;
    this.strategyMenuName=name;
    this.strategyMenuScroll=0;
    this.strategyMenuSelectedRow=-1;
    this.draw();
  }

  hideNativeStrategyMenu(){
    if(!this.strategyMenuRows)return;
    this.strategyMenuRows=undefined;
    this.strategyMenuLayout=undefined;
    this.strategyMenuScroll=0;
    this.strategyMenuSelectedRow=-1;
    this.draw();
  }

  setNativeStrategyMenuScroll(scroll:number):void{
    const rows=this.strategyMenuRows?.length??0;
    const listHeight=this.strategyMenuLayout?.list.height
      ??this.strategyMenuTemplate?.controls.find(
        control=>control.id===1313
      )?.nativeRectPixels?.[3]??240;
    const visibleRows=Math.max(0,Math.floor((listHeight-18)/17));
    const next=Math.max(0,Math.min(
      Math.max(0,rows-visibleRows),Math.trunc(scroll)
    ));
    if(next===this.strategyMenuScroll)return;
    this.strategyMenuScroll=next;
    this.draw();
  }

  setNativeStrategyMenuSelection(row:number):void{
    const count=this.strategyMenuRows?.length??0;
    const next=Math.max(0,Math.min(Math.max(0,count-1),Math.trunc(row)));
    if(next===this.strategyMenuSelectedRow)return;
    this.strategyMenuSelectedRow=next;
    this.draw();
  }

  nativeStrategyPopupGeometry(
    actorX:number,actorY:number
  ):NativeStrategyPopupGeometryInput|undefined{
    const template=this.strategyMenuTemplate;
    if(!template)return undefined;
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const list=controls.get(1313);
    const cancel=controls.get(2);
    if(!list?.nativeRectPixels||!cancel?.nativeRectPixels)return undefined;
    const [listX,listY,listWidth,listHeight]=list.nativeRectPixels;
    const [cancelX,cancelY,cancelWidth,cancelHeight]=cancel.nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[248,293];
    return {
      view:{
        originX:0,originY:NATIVE_BATTLE_VIEW_ORIGIN_Y,
        cameraX:this.cameraX,cameraY:this.cameraY,
        width:BATTLEFIELD_VIEW_W,height:BATTLEFIELD_VIEW_H
      },
      actor:{x:actorX,y:actorY},
      // 0x465FF9 uses LVM_GETITEMRECT, not the template's nominal 16px
      // metric. The live resource-282 ListView reports a 16px header and
      // 17px item advance, so row zero begins at top 18. Five minimum rows
      // resolve to the observed 248x158 window and 239x105 ListView.
      itemHeight:17,itemTop:18,
      list:{width:listWidth,height:listHeight},
      window:{width:windowWidth,height:windowHeight},
      cancel:{x:cancelX,y:cancelY,width:cancelWidth,height:cancelHeight}
    };
  }

  nativeStrategyMenuLayout(
    rowCount:number,actorX:number,actorY:number
  ):NativeStrategyPopupLayout|undefined{
    const geometry=this.nativeStrategyPopupGeometry(actorX,actorY);
    return geometry
      ?nativeLayoutStrategyPopup({...geometry,rowCount})
      :undefined;
  }

  nativeStrategyMenuBounds(){
    if(!this.strategyMenuRows||!this.strategyMenuTemplate)return undefined;
    const [width,height]=this.strategyMenuTemplate.nativeWindowPixels??[248,293];
    const listWidth=this.strategyMenuLayout?.list.width
      ??this.strategyMenuTemplate.controls.find(
        control=>control.id===1313
      )?.nativeRectPixels?.[2]??239;
    return {
      x:this.strategyMenuLayout?.window.x??0x10,
      y:this.strategyMenuLayout?.window.y??0x38,
      width:this.strategyMenuLayout?.window.width??width,
      height:this.strategyMenuLayout?.window.height??height,
      rowCount:this.strategyMenuRows.length,
      scroll:this.strategyMenuScroll,
      firstVisibleRow:this.strategyMenuRows[this.strategyMenuScroll],
      selectedRow:this.strategyMenuSelectedRow,
      selectedRowData:this.strategyMenuRows[this.strategyMenuSelectedRow],
      unitName:this.strategyMenuName,mp:this.strategyMenuMp,
      maximumMp:this.strategyMenuMaximumMp,
      columns:[...NATIVE_STRATEGY_COLUMN_LABELS],
      columnWidths:this.nativeStrategyMenuColumnWidths(listWidth),
      firstRow:this.strategyMenuRows[0]
    };
  }

  private nativeStrategyMenuColumnWidths(listWidth:number):number[]{
    const availableWidth=listWidth-4;
    const measureText=(text:string):number=>{
      // LVM_GETSTRINGWIDTHA on the live resource-282 ListView returns 53px
      // for the two 4-cell header strings and 14px for 99. These measured
      // widths plus 0x465453's 0x16/0x0C/0x0C padding produce requests
      // [75,65,26], which 0x4640CD fits to the native [106,92,37].
      if(text===NATIVE_STRATEGY_COLUMN_LABELS[0])return 53;
      if(text==='\u80fd\u529b\u4e0a\u5347')return 53;
      if(text==='99')return 14;
      return this.nativeTextDisplayUnits(text)*8;
    };
    const requested=[0,1,2].map(type=>nativeStrategyColumnWidth(type,{
      measureText
    }));
    const widths=[0,0,0];
    nativeFitTabWidths({window:0,count:3},{
      clientWidth:()=>availableWidth,
      itemWidth:index=>requested[index]??0,
      send:(_window,message,index,lParam)=>{
        if(message===0x101d)return widths[index]??0;
        if(message===0x101e)widths[index]=lParam&0xffff;
        return 0;
      },
      showWindow:()=>{},
      mulDiv:(value,numerator,denominator)=>denominator===0
        ?-1
        :Math.floor(
          (value*numerator+Math.trunc(denominator/2))/denominator
        )
    });
    return widths;
  }

  private nativeUnitInfoStrategyColumnWidths(listWidth:number):number[]{
    const availableWidth=listWidth-4;
    const measureText=(text:string):number=>{
      if(text==='\u7b56\u7565\u540d')return 53;
      if(text==='99')return 14;
      return this.nativeTextDisplayUnits(text)*8;
    };
    const requested=NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES.map(type=>
      nativeStrategyColumnWidth(type,{measureText})
    );
    const widths=NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES.map(()=>0);
    nativeFitTabWidths({
      window:0,count:NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES.length
    },{
      clientWidth:()=>availableWidth,
      itemWidth:index=>requested[index]??0,
      send:(_window,message,index,lParam)=>{
        if(message===0x101d)return widths[index]??0;
        if(message===0x101e)widths[index]=lParam&0xffff;
        return 0;
      },
      showWindow:()=>{},
      mulDiv:(value,numerator,denominator)=>denominator===0
        ?-1
        :Math.floor(
          (value*numerator+Math.trunc(denominator/2))/denominator
        )
    });
    return widths;
  }

  async showNativeItemMenu(rows:readonly NativeItemRow[]):Promise<boolean>{
    const generation=++this.itemMenuLoadGeneration;
    this.itemMenuLoadPending=true;
    try{
      await Promise.all(rows.flatMap(row=>{
        const url=row.iconUrl;
        if(!url||this.nativeItemIcons.has(url))return [];
        return [loadImage(url).then(image=>{
          this.nativeItemIcons.set(url,image);
        })];
      }));
    }catch(error){
      if(generation!==this.itemMenuLoadGeneration)return false;
      this.itemMenuLoadPending=false;
      throw error;
    }
    if(generation!==this.itemMenuLoadGeneration)return false;
    this.itemMenuLoadPending=false;
    this.itemMenuRows=rows;
    this.itemMenuScroll=0;
    this.itemMenuHoverRow=undefined;
    this.itemMenuSelectedRow=undefined;
    this.draw();
    return true;
  }

  hideNativeItemMenu(){
    ++this.itemMenuLoadGeneration;
    this.itemMenuLoadPending=false;
    if(!this.itemMenuRows)return;
    this.itemMenuRows=undefined;
    this.itemMenuScroll=0;
    this.itemMenuHoverRow=undefined;
    this.itemMenuSelectedRow=undefined;
    this.draw();
  }

  setNativeItemMenuScroll(scroll:number):void{
    const rows=this.itemMenuRows?.length??0;
    const layout=this.nativeItemMenuLayout();
    const visibleRows=Math.max(
      1,Math.floor(
        (layout.clientHeight-nativeItemMenuRuntime.headerHeight)
          /nativeItemMenuRuntime.rowHeight
      )
    );
    const next=Math.max(0,Math.min(
      Math.max(0,rows-visibleRows),Math.trunc(scroll)
    ));
    if(next===this.itemMenuScroll)return;
    this.itemMenuScroll=next;
    this.itemMenuHoverRow=undefined;
    this.draw();
  }

  private nativeItemMenuLayout(){
    const rows=this.itemMenuRows?.length??0;
    const headerHeight=nativeItemMenuRuntime.headerHeight;
    const clientHeight=Math.max(
      nativeItemMenuRuntime.minClientHeight,
      headerHeight+rows*nativeItemMenuRuntime.rowHeight
    );
    return {
      clientHeight,
      listWindowHeight:clientHeight+nativeItemMenuRuntime.listWindowBorder
    };
  }

  nativeItemMenuBounds(){
    if(!this.itemMenuRows||!this.itemMenuTemplate)return undefined;
    const [width,height]=this.itemMenuTemplate.nativeWindowPixels??[261,278];
    return {
      x:0x10,y:0x38,width,height,rowCount:this.itemMenuRows.length,
      scroll:this.itemMenuScroll,
      firstVisibleRow:this.itemMenuRows[this.itemMenuScroll]
    };
  }

  async showNativeUnitInfo(
    view:NativeUnitInfoView,preserveTab=false
  ):Promise<boolean>{
    const generation=++this.unitInfoLoadGeneration;
    this.unitInfoLoadPending=true;
    try{
      await Promise.all([
        this.ensurePartySetupMovementArt([view.movementArt]),
        this.ensureHitareaArt(view.attackRange),
        ...Array.from({length:5},async(_,index)=>{
          if(this.unitInfoTabStrips.has(index))return;
          const image=await loadImage(
            `/assets/ui/native-unit-info-tab-strip-${index}.png`
          );
          this.unitInfoTabStrips.set(index,image);
        }),
        ...nativeUnitInfoGroupFaces.tabFrames.map(async frame=>{
          if(this.unitInfoTabFrames.has(frame.index))return;
          this.unitInfoTabFrames.set(
            frame.index,await loadImage(frame.url)
          );
        }),
        ...nativeUnitInfoGroupFaces.groups.map(async group=>{
          if(this.unitInfoGroupFaces.has(group.index))return;
          this.unitInfoGroupFaces.set(
            group.index,await loadImage(group.url)
          );
        }),
        ...nativeUnitInfoGroupFaces.rootGroups.map(async group=>{
          if(this.unitInfoRootGroupFaces.has(group.index))return;
          this.unitInfoRootGroupFaces.set(
            group.index,await loadImage(group.url)
          );
        }),
        ...nativeUnitInfoGroupFaces.additionalGroups.map(async group=>{
          const key=`${group.resourceId}:${group.index}`;
          if(this.unitInfoAdditionalGroupFaces.has(key))return;
          this.unitInfoAdditionalGroupFaces.set(
            key,await loadImage(group.url)
          );
        }),
        (async()=>{
          if(this.unitInfoPageBackground)return;
          this.unitInfoPageBackground=await loadImage(
            nativeUnitInfoGroupFaces.pageBackground.url
          );
        })(),
        ...nativeUnitInfoGroupFaces.staticBackgrounds.map(async background=>{
          if(this.unitInfoStaticBackgrounds.has(background.resourceId))return;
          this.unitInfoStaticBackgrounds.set(
            background.resourceId,await loadImage(background.url)
          );
        }),
        (async()=>{
          if(this.unitInfoMovementBackground)return;
          this.unitInfoMovementBackground=await loadImage(
            nativeUnitInfoGroupFaces.movementBackground.url
          );
        })(),
        (async()=>{
          if(this.unitInfoStrategyHeader)return;
          this.unitInfoStrategyHeader=await loadImage(
            nativeUnitInfoGroupFaces.strategyHeader.url
          );
        })(),
        ...view.equipment.map(async equipment=>{
          if(!equipment.iconUrl||this.nativeItemIcons.has(equipment.iconUrl))return;
          this.nativeItemIcons.set(
            equipment.iconUrl,await loadImage(equipment.iconUrl)
          );
        })
      ]);
    }catch(error){
      if(generation!==this.unitInfoLoadGeneration)return false;
      this.unitInfoLoadPending=false;
      throw error;
    }
    if(generation!==this.unitInfoLoadGeneration)return false;
    this.unitInfoLoadPending=false;
    this.unitInfoView=view;
    if(!preserveTab)this.unitInfoTab=0;
    this.draw();
    return true;
  }

  hideNativeUnitInfo(){
    ++this.unitInfoLoadGeneration;
    this.unitInfoLoadPending=false;
    if(!this.unitInfoView)return;
    this.unitInfoView=undefined;
    this.unitInfoPageScroll.clear();
    this.draw();
  }

  nativeUnitInfoBounds(){
    if(!this.unitInfoView||!this.unitInfoTemplate)return undefined;
    const [width,height]=this.unitInfoTemplate.nativeWindowPixels??[285,340];
    return {
      width,height,tab:this.unitInfoTab,
      pageResourceId:nativeUnitInfoPageResource(this.unitInfoTab),
      pageScroll:this.unitInfoPageScroll.get(
        nativeUnitInfoPageResource(this.unitInfoTab)??-1
      )??0,
      unitId:this.unitInfoView.unitId,
      canPrevious:this.unitInfoView.canPrevious,
      canNext:this.unitInfoView.canNext
    };
  }

  nativeUnitInfoStrategyColumnLayout(){
    const template=this.unitInfoPageTemplates.get(200);
    if(!template)return undefined;
    const control=template.controls.find(entry=>entry.id===1313);
    const rect=control
      ?this.nativeDialogControlRect(template,control)
      :undefined;
    if(!rect)return undefined;
    return {
      types:[...NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES],
      labels:[...NATIVE_UNIT_INFO_STRATEGY_COLUMN_LABELS],
      widths:this.nativeUnitInfoStrategyColumnWidths(rect[2])
    };
  }

  nativeUnitInfoPageIndex():number{
    return this.unitInfoView?this.unitInfoTab:-1;
  }

  selectNativeUnitInfoTab(index:number):boolean{
    if(!this.unitInfoView)return false;
    const next=Math.max(0,Math.min(4,Math.trunc(index)));
    if(next===this.unitInfoTab)return false;
    this.unitInfoTab=next;
    this.draw();
    return true;
  }

  redrawNativeUnitInfoValues():void{
    if(this.unitInfoValueRedrawQueued)return;
    this.unitInfoValueRedrawQueued=true;
    queueMicrotask(()=>{
      this.unitInfoValueRedrawQueued=false;
      if(this.unitInfoView)this.draw();
    });
  }

  showNativeSaveDialog(
    mode:'save'|'load',rows:readonly NativeSaveDialogRow[],
    selected=0xffffffff
  ){
    this.saveDialogMode=mode;
    this.saveDialogRows=rows;
    this.saveDialogSelected=selected;
    this.saveDialogHover=undefined;
    this.saveDialogButtonPressed=undefined;
    this.draw();
  }

  hideNativeSaveDialog(){
    if(!this.saveDialogMode)return;
    this.saveDialogMode=undefined;
    this.saveDialogRows=undefined;
    this.saveDialogSelected=0xffffffff;
    this.saveDialogHover=undefined;
    this.saveDialogButtonPressed=undefined;
    this.draw();
  }

  setNativeSaveDialogPointer(index?:number){
    if(this.saveDialogHover===index)return;
    this.saveDialogHover=index;
    this.draw();
  }

  nativeSaveDialogPointerState(){
    return {
      hover:this.saveDialogHover,selected:this.saveDialogSelected,
      buttonPressed:this.saveDialogButtonPressed
    };
  }

  setNativeSaveDialogButtonPressed(id?:number){
    if(this.saveDialogButtonPressed===id)return;
    this.saveDialogButtonPressed=id;
    this.draw();
  }

  nativeSaveDialogBounds(){
    if(!this.saveDialogMode)return undefined;
    const resourceId=this.saveDialogMode==='save'?338:337;
    const template=this.saveDialogTemplates.get(resourceId);
    if(!template)return undefined;
    const [width,height]=NATIVE_SAVE_DIALOG_GEOMETRY.window;
    return {
      width,height,rowCount:this.saveDialogRows?.length??0,
      labels:this.saveDialogRows?.map(row=>row.label)??[]
    };
  }

  nativeSaveDialogControlLayout(){
    if(!this.saveDialogMode)return [];
    const resourceId=this.saveDialogMode==='save'?338:337;
    const template=this.saveDialogTemplates.get(resourceId);
    if(!template)return [];
    const [borderX,borderY]=NATIVE_SAVE_DIALOG_GEOMETRY.origin;
    return template.controls.flatMap(control=>{
      const rect=control.id===2
        ?NATIVE_SAVE_DIALOG_GEOMETRY.cancel
        :control.nativeRectPixels;
      if(!rect)return [];
      return [{
        controlId:control.id,left:borderX+rect[0],top:borderY+rect[1],
        width:rect[2],height:rect[3]
      }];
    });
  }

  showNativeSettings(view:NativeSettingsView){
    this.settingsView={...view,dialogueDropdownOpen:false};
    this.settingsControlPressed=undefined;
    this.settingsControlPointerInside=true;
    this.settingsComboHover=undefined;
    this.settingsButtonPressed=undefined;
    this.settingsButtonPointerInside=true;
    this.draw();
  }

  hideNativeSettings(){
    if(!this.settingsView)return;
    this.settingsView=undefined;
    this.settingsControlPressed=undefined;
    this.settingsComboHover=undefined;
    this.settingsButtonPressed=undefined;
    this.draw();
  }

  nativeSettingsBounds(){
    if(!this.settingsView||!this.settingsTemplate)return undefined;
    const [width,height]=this.settingsTemplate.nativeWindowPixels??[261,368];
    return {width,height};
  }

  nativeSettingsState(){
    if(!this.settingsView)return undefined;
    const {
      sound,music,movementSpeed,messageSpeed,
      autoMaximize,autoMinimap,keepDialogueOpen,dialoguePattern
    }=this.settingsView;
    return {
      sound,music,movementSpeed,messageSpeed,
      autoMaximize,autoMinimap,keepDialogueOpen,dialoguePattern
    };
  }

  nativeSettingsControlPointerState(){
    return {pressedControl:this.settingsControlPressed};
  }

  nativeSettingsComboState(){
    return {
      open:this.settingsView?.dialogueDropdownOpen??false,
      hover:this.settingsComboHover
    };
  }

  async showNativeToolbarDialog(dialog:NativeToolbarDialog):Promise<boolean>{
    const generation=++this.toolbarDialogLoadGeneration;
    this.toolbarDialogLoadPending=true;
    const toolbarDialog:NativeToolbarDialog={
      ...dialog,itemTab:0,treasurePage:0,
      treasureGridColumns:NATIVE_TREASURE_COLUMNS,
      treasureGridVisibleRows:NATIVE_TREASURE_VISIBLE_ROWS,
      treasureSelectedItemId:undefined,
      listScroll:0,
      rosterFriendly:dialog.templateId===186?true:dialog.rosterFriendly,
      rosterSelectedRow:dialog.templateId===186?-1:dialog.rosterSelectedRow,
      itemSelectedRow:dialog.templateId===325?-1:dialog.itemSelectedRow
    };
    if(dialog.templateId===186){
      const rosterState:NativeRosterListState={
        runtimeModeThree:false,friendlyGroup:true,selectedRow:-1,rows:[]
      };
      nativeInitializeRosterDialog(
        rosterState,
        this.state.memory.readU8(0x004ac63c)===3,
        {
          setGroupCheck:()=>{},
          centerWindow:()=>{},
          setColumn:()=>{},
          showGroupControls:visible=>{
            toolbarDialog.rosterGroupControls=visible;
          },
          createImageList:()=>{},
          refreshList:()=>{}
        }
      );
    }
    const imageLoads:Promise<void>[]=[];
    if(dialog.treasureEntries){
      imageLoads.push(Promise.all(dialog.treasureEntries.map(async entry=>{
        if(this.nativeItemIcons.has(entry.iconUrl))return;
        this.nativeItemIcons.set(
          entry.iconUrl,await loadImage(entry.iconUrl)
        );
      })).then(()=>{}));
    }
    if(dialog.itemViews){
      const iconIndices=new Set([
        ...dialog.itemViews.weapons,...dialog.itemViews.items
      ].flatMap(row=>row.iconIndex===undefined?[]:[row.iconIndex]));
      imageLoads.push(Promise.all([...iconIndices].map(async iconIndex=>{
        const url=`/assets/ui/dll/itemicon/${
          String(iconIndex*2).padStart(4,'0')
        }.png`;
        if(this.nativeItemIcons.has(url))return;
        this.nativeItemIcons.set(url,await loadImage(url));
      })).then(()=>{}));
    }
    try{
      await Promise.all(imageLoads);
    }catch(error){
      if(generation!==this.toolbarDialogLoadGeneration)return false;
      this.toolbarDialogLoadPending=false;
      throw error;
    }
    if(generation!==this.toolbarDialogLoadGeneration)return false;
    this.toolbarDialogLoadPending=false;
    this.toolbarDialog=toolbarDialog;
    this.draw();
    return true;
  }

  hideNativeToolbarDialog(){
    ++this.toolbarDialogLoadGeneration;
    this.toolbarDialogLoadPending=false;
    if(!this.toolbarDialog)return;
    this.toolbarDialog=undefined;
    this.draw();
  }

  async showNativeShop(view:NativeShopView):Promise<boolean>{
    const generation=++this.shopLoadGeneration;
    this.shopLoadPending=true;
    const rows=view.rows;
    const normalized:NativeShopView={
      ...view,
      selectedRow:Math.max(
        0,Math.min(rows.length-1,Math.trunc(view.selectedRow??0))
      ),
      scroll:Math.max(0,Math.trunc(view.scroll??0))
    };
    const portraitUrl=view.character?.portraitUrl;
    const iconUrls=new Set([
      view.character?.weapon?.iconUrl,
      view.character?.armor?.iconUrl,
      view.character?.subItem?.iconUrl,
      ...view.rows.flatMap(row=>row.iconIndex===undefined?[]:[
        `/assets/ui/dll/itemicon/${
          String(row.iconIndex*2).padStart(4,'0')
        }.png`
      ])
    ].filter((url):url is string=>Boolean(url)));
    let portrait:HTMLImageElement|undefined;
    try{
      [portrait]=await Promise.all([
        portraitUrl?loadImage(portraitUrl):Promise.resolve(undefined),
        ...[...iconUrls].map(async url=>{
          if(this.nativeItemIcons.has(url))return;
          this.nativeItemIcons.set(url,await loadImage(url));
        })
      ]);
    }catch(error){
      if(generation!==this.shopLoadGeneration)return false;
      this.shopLoadPending=false;
      throw error;
    }
    if(generation!==this.shopLoadGeneration)return false;
    this.shopLoadPending=false;
    this.shopView=normalized;
    this.shopHoverRow=undefined;
    this.shopComboOpen=false;
    this.shopComboHover=undefined;
    this.shopPortrait=portrait;
    this.draw();
    return true;
  }

  hideNativeShop(){
    ++this.shopLoadGeneration;
    this.shopLoadPending=false;
    if(!this.shopView)return;
    this.shopView=undefined;
    this.shopHoverRow=undefined;
    this.shopComboOpen=false;
    this.shopComboHover=undefined;
    this.shopPortrait=undefined;
    this.draw();
  }

  nativeShopState(){
    const view=this.shopView;
    if(!view)return undefined;
    const template=this.toolbarDialogTemplates.get(view.resourceId);
    return {
      resourceId:view.resourceId,
      title:template?.title??'',
      width:template?.nativeWindowPixels?.[0]??0,
      height:template?.nativeWindowPixels?.[1]??0,
      clientWidth:template?.nativeClientPixels?.[0]??0,
      clientHeight:template?.nativeClientPixels?.[1]??0,
      rowCount:view.rows.length,
      selectedRow:view.selectedRow??0,
      scroll:view.scroll??0,
      money:view.money,
      characterUnitId:view.character?.unitId,
      characterName:view.character?.name,
      canPrevious:Boolean(view.canPrevious),
      canNext:Boolean(view.canNext),
      comboOpen:this.shopComboOpen,
      comboHover:this.shopComboHover,
      comboEnabled:view.comboEnabled!==false,
      comboCharacters:view.characters?.map(character=>character.name),
      comboClasses:view.characters?.map(character=>character.className),
      nativeDialog:view.nativeDialogState?.()
    };
  }

  async showNativeStrategyDetail(
    view:NativeStrategyDetailView
  ):Promise<boolean>{
    const generation=++this.strategyDetailLoadGeneration;
    this.strategyDetailLoadPending=true;
    const hitareaIndex=(view.targetShape&255)===0xff
      ?0x10:view.targetShape&255;
    const effareaIndex=(view.effectShape&255)===0xff
      ?1:view.effectShape&255;
    if(view.hitareaBytes?.length===0x1000){
      this.rawHitareaImages.set(hitareaIndex,view.hitareaBytes);
    }else{
      try{
        await this.ensureHitareaArt(hitareaIndex);
      }catch(error){
        if(generation!==this.strategyDetailLoadGeneration)return false;
        this.strategyDetailLoadPending=false;
        throw error;
      }
    }
    if(view.effareaBytes?.length===0x1000){
      this.rawEffareaImages.set(effareaIndex,view.effareaBytes);
    }else{
      try{
        await this.ensureEffareaArt(effareaIndex);
      }catch(error){
        if(generation!==this.strategyDetailLoadGeneration)return false;
        this.strategyDetailLoadPending=false;
        throw error;
      }
    }
    if(generation!==this.strategyDetailLoadGeneration)return false;
    this.strategyDetailLoadPending=false;
    this.strategyDetailView={...view};
    this.draw();
    return true;
  }

  hideNativeStrategyDetail(){
    ++this.strategyDetailLoadGeneration;
    this.strategyDetailLoadPending=false;
    if(!this.strategyDetailView)return;
    this.strategyDetailView=undefined;
    this.draw();
  }

  nativeStrategyDetailState(){
    const view=this.strategyDetailView;
    if(!view)return undefined;
    const template=this.toolbarDialogTemplates.get(285);
    return {
      ...view,
      width:template?.nativeWindowPixels?.[0]??0,
      height:template?.nativeWindowPixels?.[1]??0,
      clientWidth:template?.nativeClientPixels?.[0]??0,
      clientHeight:template?.nativeClientPixels?.[1]??0,
      nativeInitialized:Boolean(
        view.hitareaBytes?.length===0x1000
        &&view.effareaBytes?.length===0x1000
      ),
      hitareaLength:view.hitareaBytes?.length,
      effareaLength:view.effareaBytes?.length,
      hitareaLoaded:this.rawHitareaImages.has(
        (view.targetShape&255)===0xff?0x10:view.targetShape&255
      ),
      effareaLoaded:this.rawEffareaImages.has(
        (view.effectShape&255)===0xff?1:view.effectShape&255
      ),
      nativeLifecycle:view.nativeLifecycleState?.()
    };
  }

  showNativeNumericDialog(input:{
    value:number;min:number;max:number;mode?:number;itemId?:number;
  }):Promise<NativeNumericDialogResult>{
    if(this.numericDialog)this.numericDialog.resolve({
      value:this.numericDialog.value,accepted:false
    });
    const min=Math.max(0,Math.trunc(input.min));
    const max=Math.max(min,Math.trunc(input.max));
    return new Promise(resolve=>{
      const controller:NativeMenuController={bytes:new Uint8Array(0x100)};
      const mode=Math.trunc(input.mode??1);
      const itemId=Math.trunc(input.itemId??0);
      const numericHost={
        ...this.nativeNumericMenuHost(),
        hideCaret:()=>{},
        getDlgItemInt:()=>({value:0,valid:false}),
        dispatchBase:()=>{},
        dialogItem:()=>0,
        focusControl:()=>{},
        formatText:()=>Uint8Array.of(0),
        setWindowText:()=>{},
        itemCategory:(id:number)=>itemCategories.find(
          item=>item.id===id
        )?.categoryByte??0,
        invokeMode10:()=>{}
      };
      nativeInitializeMenuNumeric(
        controller,null,itemId,max,mode,{
          openNumericEditor:(
            current,resource,parent
          )=>nativeRunMenuDialogFlow(
            current,resource,parent,undefined,mode,{
              dialogParameter:()=>0,
              createFlashDialog:()=>1,
              renderLines:()=>{},
              openDialog:outer=>{
                new DataView(outer.bytes.buffer).setUint32(4,1,true);
                nativeInitializeMenuNumericDialog(outer,numericHost);
                return 1;
              },
              runFlash:()=>{},
              destroyFlash:()=>{}
            }
          )
        }
      );
      nativeUpdateMenuNumericValue(
        controller,Math.max(min,Math.min(max,Math.trunc(input.value))),1,
        numericHost
      );
      this.numericDialog={
        min,max,value:controller.bytes[0x40]??min,mode,itemId,controller,resolve
      };
      this.syncNativeWindowSize();
      this.draw();
    });
  }

  showNativeCompactConfirm(
    text:string,mode=1
  ):Promise<NativeCompactConfirmResult>{
    if(this.compactConfirmDialog){
      this.compactConfirmDialog.resolve({
        accepted:false,mode:this.compactConfirmDialog.mode
      });
    }
    const nativeText=nativeEncodeGbkText(text);
    return new Promise(resolve=>{
      const controller:NativeMenuController={bytes:new Uint8Array(0x100)};
      let view:NativeCompactConfirmView|undefined;
      nativeDispatchMenuMainFlow(
        null,0,nativeText,mode&255,{
          legacyDialogMode:()=>false,
          alternateDialogMode:()=>false,
          createController:()=>controller,
          createFlashDialog:()=>1,
          renderLines:()=>{},
          runFlash:()=>{},
          destroyFlash:()=>{},
          openNumeric:(resource,parent,source,direction)=>{
            if(resource!==0x15a)return 0;
            return nativeRunMenuDialogFlow(
              controller,resource,parent,source,direction,{
                dialogParameter:()=>0,
                createFlashDialog:()=>1,
                renderLines:()=>{},
                openDialog:outer=>{
                  new DataView(
                    outer.bytes.buffer,outer.bytes.byteOffset,
                    outer.bytes.byteLength
                  ).setUint32(4,0x00340001,true);
                  view={
                    text,mode:direction?1:2,controller:outer,resolve
                  };
                  this.compactConfirmDialog=view;
                  return 1;
                },
                runFlash:()=>{},
                destroyFlash:()=>{}
              }
            );
          },
          showText:()=>{},
          showFormatted:()=>false
        }
      );
      if(!view){
        resolve({accepted:false,mode});
        return;
      }
      this.syncNativeWindowSize();
      this.setNativeCursorMode(10);
      this.draw();
    });
  }

  nativeCompactConfirmState(){
    const view=this.compactConfirmDialog;
    if(!view)return undefined;
    return{
      text:view.text,
      mode:view.mode,
      resourceId:346,
      controllerMode:new DataView(
        view.controller.bytes.buffer,
        view.controller.bytes.byteOffset,
        view.controller.bytes.byteLength
      ).getUint32(0x3c,true)
    };
  }

  private resolveNativeCompactConfirm(accepted:boolean):void{
    const view=this.compactConfirmDialog;
    if(!view)return;
    this.compactConfirmDialog=undefined;
    this.syncNativeWindowSize();
    this.setNativeCursorMode(0x0c);
    this.draw();
    view.resolve({accepted,mode:view.mode});
  }

  nativeNumericDialogState(){
    return this.numericDialog?{
      value:this.numericDialog.value,
      min:this.numericDialog.min,
      max:this.numericDialog.max,
      mode:this.numericDialog.mode,
      itemId:this.numericDialog.itemId
    }:undefined;
  }

  acceptNativeNumericDialog():void{
    const dialog=this.numericDialog;
    if(!dialog)return;
    let acceptedValue=0;
    nativeEndMenuNumericDialog(dialog.controller,{
      commenceEffects:()=>{},
      playSound:id=>this.onNativeSound(id),
      endDialog:(_window,result)=>{acceptedValue=result&0xff;}
    });
    this.numericDialog=undefined;
    this.syncNativeWindowSize();
    this.draw();
    dialog.resolve({value:acceptedValue,accepted:true});
  }

  cancelNativeNumericDialog():void{
    const dialog=this.numericDialog;
    if(!dialog)return;
    this.numericDialog=undefined;
    this.syncNativeWindowSize();
    this.draw();
    dialog.resolve({value:dialog.value,accepted:false});
  }

  showNativeMainMenu(
    onCommand:(command:1027|1028|1058|1059)=>void
  ):void{
    this.mainMenuView={onCommand};
    this.mainMenuHover=undefined;
    this.mainMenuPressed=undefined;
    this.syncNativeWindowSize();
    this.draw();
  }

  hideNativeMainMenu():void{
    if(!this.mainMenuView)return;
    this.mainMenuView=undefined;
    this.mainMenuHover=undefined;
    this.mainMenuPressed=undefined;
    this.syncNativeWindowSize();
    this.draw();
  }

  nativeMainMenuState():{visible:boolean}{
    return {visible:this.mainMenuView!==undefined};
  }

  nativeMainMenuPointerState(){
    return {hover:this.mainMenuHover,pressed:this.mainMenuPressed};
  }

  private nativeNumericMenuHost(){
    return {
      modifyItem:()=>{},
      renderFormat:()=>{},
      setDlgItemText:()=>{},
      setDlgItemInt:()=>{},
      enableControl:()=>{},
      sendDlgItemMessage:()=>0
    };
  }

  private setNativeNumericDialogValue(value:number):void{
    const dialog=this.numericDialog;
    if(!dialog)return;
    nativeDispatchMenuNumericMessage(
      dialog.controller,0x115,0,0,{
        ...this.nativeNumericMenuHost(),
        hideCaret:()=>{},
        getDlgItemInt:()=>({value,valid:true}),
        dispatchBase:()=>{}
      }
    );
    this.numericDialog={
      ...dialog,value:dialog.controller.bytes[0x40]??dialog.min
    };
    this.draw();
  }

  nativeToolbarDialogState(){
    if(!this.toolbarDialog)return undefined;
    const itemTab=this.toolbarDialog.itemTab??0;
    const itemTypes=this.toolbarDialog.itemViews
      ?NATIVE_ITEM_COLUMN_TYPES[itemTab===0?'weapons':'items']
      :undefined;
    const itemRows=this.toolbarDialog.itemViews
      ?this.toolbarDialog.itemViews[itemTab===0?'weapons':'items']
      :undefined;
    const rosterRows=this.nativeRosterRowsForDialog(this.toolbarDialog);
    const template=this.toolbarDialogTemplates.get(
      this.toolbarDialog.templateId
    );
    const catalog=this.toolbarDialog.templateId===333
      &&this.toolbarDialog.treasureEntries
      ?this.nativeTreasureCatalogWindowMetrics(
        this.toolbarDialog.treasureEntries
      )
      :undefined;
    return {
      templateId:this.toolbarDialog.templateId,
      title:this.toolbarDialog.title,
      width:catalog?.width??template?.nativeWindowPixels?.[0],
      height:catalog?.height??template?.nativeWindowPixels?.[1],
      clientWidth:catalog?.clientWidth
        ??template?.nativeClientPixels?.[0],
      clientHeight:catalog?.clientHeight
        ??template?.nativeClientPixels?.[1],
      rowCount:itemRows?.length
        ??this.toolbarDialog.treasureEntries?.length
        ??rosterRows?.length
        ??this.toolbarDialog.terrainRows?.length
        ??this.toolbarDialog.rows.length,
      columns:this.toolbarDialog.templateId===186
        ?[...NATIVE_ROSTER_COLUMN_LABELS]
        :this.toolbarDialog.templateId===335
          ?[...NATIVE_TERRAIN_COLUMN_LABELS]
          :itemTypes?.map(nativeItemColumnLabel),
      firstRosterRow:rosterRows?.[0],
      firstTerrainRow:this.toolbarDialog.terrainRows?.[0],
      itemTab:this.toolbarDialog.itemViews?itemTab:undefined,
      firstItemRow:itemRows?.[0],
      treasurePage:this.toolbarDialog.treasureEntries
        ?this.toolbarDialog.treasurePage??0:undefined,
      treasureGridVisibleRows:this.toolbarDialog.treasureGridVisibleRows,
      firstTreasureEntry:this.toolbarDialog.treasureEntries?.[0],
      treasureSelectedItemId:this.toolbarDialog.treasureSelectedItemId,
      listScroll:this.toolbarDialog.listScroll??0,
      rosterFriendly:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterFriendly:undefined,
      rosterGroupControls:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterGroupControls:undefined,
      rosterSortColumn:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterSortColumn:undefined,
      rosterSelectedRow:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterSelectedRow:undefined,
      itemSelectedRow:this.toolbarDialog.templateId===325
        ?this.toolbarDialog.itemSelectedRow:undefined
    };
  }

  private nativeRosterRowsForDialog(
    dialog:NativeToolbarDialog
  ):readonly NativeRosterRow[]|undefined{
    if(!dialog.rosterRows)return undefined;
    if(dialog.rosterGroupControls===false)return dialog.rosterRows;
    const friendly=dialog.rosterFriendly!==false;
    const state:NativeRosterListState={
      runtimeModeThree:true,friendlyGroup:friendly,
      selectedRow:-1,rows:[]
    };
    nativeRefreshRosterRows(
      state,dialog.rosterRows.map(row=>{
        const bytes=new Uint8Array(5);
        bytes[4]=row.battleSlot&255;
        return {
          bytes,unitId:row.unitId,statusClass:row.statusClass
        };
      }),{
        allCharacterIds:()=>dialog.rosterRows!.map(row=>row.unitId),
        insertRow:()=>{},
        restoreSelection:()=>{},
        resizeColumns:()=>{}
      }
    );
    return state.rows.flatMap(unitId=>{
      const row=dialog.rosterRows!.find(candidate=>
        candidate.unitId===unitId
      );
      return row?[row]:[];
    });
  }

  showNativeConfirm(
    title:string,message:string,onAccept:()=>void,
    onCancel?:()=>void,resourceId:339|340=340
  ){
    this.confirmView={title,message,onAccept,onCancel,resourceId};
    this.draw();
  }

  hideNativeConfirm(){
    if(!this.confirmView)return;
    this.confirmView=undefined;
    this.draw();
  }

  nativeConfirmState(){
    if(!this.confirmView)return undefined;
    return {
      title:this.confirmView.title,
      message:this.confirmView.message,
      resourceId:this.confirmView.resourceId??340
    };
  }

  nativeConfirmBounds(){
    const layout=this.nativeConfirmLayout();
    if(!layout)return undefined;
    return {
      width:layout.windowWidth,
      height:layout.windowHeight,
      origin:[layout.originX,layout.originY] as [number,number],
      buttons:layout.buttons.map(button=>({
        id:button.id,
        x:layout.originX+layout.borderX+button.x+Math.trunc(button.width/2),
        y:layout.originY+layout.borderY+button.y+Math.trunc(button.height/2)
      }))
    };
  }

  showNativeFloatingCommands(x=VIEW_W,y=VIEW_H):void{
    this.nativeFloatingFollowsViewport=arguments.length===0;
    this.nativeFloatingWindows.showAt(x,y);
    this.draw();
  }

  hideNativeFloatingCommands():void{
    this.nativeFloatingWindows.hide();
    this.draw();
  }

  hideNativeNameTooltip():void{
    nativeHideNameTooltip(this.nameTooltipState,{showWindow:()=>{}});
    this.requestDraw();
  }

  nativeFloatingCommandsState(){
    return this.nativeFloatingWindows.snapshot();
  }

  nativeFloatingCommandAt(x:number,y:number):number|undefined{
    if(this.hudBattlefieldActive)return undefined;
    const state=this.nativeFloatingWindows.snapshot();
    return state.windows.find(window=>
      window.visible
      &&x>=window.x&&x<window.x+window.width
      &&y>=window.y&&y<window.y+window.height
    )?.index;
  }

  nativeRangeOverlayVisible():boolean{
    return !this.animating&&Boolean(this.influence||this.reach);
  }

  setNativeGameRng(rng:NativeGameRng):void{
    const firstConnection=this.nativeGameRng===undefined;
    this.nativeGameRng=rng;
    if(firstConnection)this.requestNativeEffectSequenceTick();
  }

  nativeGameRngState():number|undefined{
    return this.nativeGameRng?.state;
  }

  nativePaletteLookupForPalette(palette:ArrayLike<number>):Uint8Array{
    return nativeBuildPaletteLookup(palette);
  }

  private requireNativeGameRng():NativeGameRng{
    if(!this.nativeGameRng)throw new Error(
      'Native global RNG 0x48ECD4 is not connected'
    );
    return this.nativeGameRng;
  }

  private nativeEffectCacheState():NativeEffectObjectCache{
    this.nativeEffectObjectCache??={
      cacheTypes:new Uint8Array(0x0f).fill(0xff),
      cacheTimers:new Uint8Array(0x0f).fill(0xff),
      cacheWorkspaces:Array.from(
        {length:0x0f},()=>new Uint8Array(0x3c000)
      )
    };
    return this.nativeEffectObjectCache;
  }

  initializeNativeEffectObjectPresentation(
    effectTable:NativeRecord[],configRecord:NativeRecord
  ):{
    rebuildObjects:number;suppressionFlag:number;calls:readonly string[];
  }{
    this.nativeBattleEffectTable=effectTable;
    this.nativePmapObjectBytes=undefined;
    this.nativeEffectObjectBinding=undefined;
    this.nativeEffectObjectBindingTask=undefined;
    this.nativeEffectObjectBindingRefreshPending=false;
    this.nativeEffectObjectBindingError=undefined;
    this.nativeRuntimeEffectResources.clear();
    this.nativeEffectObjectCache=undefined;
    this.nativeEffectDirectionFlags.value=0;
    this.nativeEffectPathBuffers.clear();
    this.nativeEffectPathArena.fill(0);
    this.nativeEffectTargetState=undefined;
    this.nativeEffectTargetTrace.length=0;
    this.nativeEffectLastTick=-1;
    this.nativeFireOverlayFrame=-1;
    this.nativeBattleRenderSlots=effectTable.map((record,recordIndex)=>({
      bytes:record.bytes,recordIndex
    }));
    this.nativeBattleRenderSlotByUnit.clear();
    this.unsupportedNativeEffectRecords.clear();
    const calls:string[]=[];
    const state={
      rebuildObjects:1,
      suppressionFlag:1,
      effectTable,
      resourceView:{
        limit:0x100000,
        basePointer:this.state.memory.base,
        mode:4
      },
      configRecord,
      objectA:{bytes:new Uint8Array(4)},
      objectB:{bytes:new Uint8Array(4)},
      renderer:{bytes:new Uint8Array(4)}
    };
    const memoryBase=this.state.memory.base;
    const memoryBytes=this.state.memory.bytes;
    nativeRebuildEffectObjects42a054(state,{
      allocate:()=>0,
      memoryAt:(pointer,size)=>{
        const offset=Math.trunc(pointer)-memoryBase;
        if(offset<0||offset+size>memoryBytes.length){
          return new Uint8Array(size);
        }
        return memoryBytes.subarray(offset,offset+size);
      },
      call:(address,..._args)=>{
        calls.push(address);
        if(address==='419d22')this.nativeFloatingWindows.initialize();
        return 0;
      }
    });
    const result={
      rebuildObjects:state.rebuildObjects,
      suppressionFlag:state.suppressionFlag,
      calls
    };
    this.effectObjectInitialization=result;
    return result;
  }

  nativeEffectObjectInitializationState(){
    return this.effectObjectInitialization;
  }

  /** Rebind the 0x49CF68 render view after a save replaces its 128 records. */
  reloadNativeEffectTable(effectTable:NativeRecord[]):void{
    const objectOffset=0x0049cf68-this.state.memory.base;
    for(let index=0;index<0x80;index++){
      const record=effectTable[index];
      if(!record)throw new RangeError(
        `Native effect table entry ${index} is missing`
      );
      if(record.bytes.byteLength<0x40)throw new RangeError(
        `Native effect table entry ${index} is truncated`
      );
      this.state.memory.bytes.set(
        record.bytes.subarray(0,0x40),objectOffset+index*0x40
      );
    }
    this.nativeBattleEffectTable=effectTable;
    this.nativeBattleRenderProjection=undefined;
    this.nativeBattleRenderSlots=effectTable.map((record,recordIndex)=>({
      bytes:record.bytes,recordIndex
    }));
    this.nativeBattleRenderSlotByUnit.clear();
    this.unsupportedNativeEffectRecords.clear();
    this.nativeEffectObjectBinding=undefined;
    this.nativeRuntimeEffectResources.clear();
    this.nativeEffectObjectCache=undefined;
    this.nativeBattlePmapBytes=undefined;
    this.nativeEffectLastTick=-1;
    // The restored 0x49CF68 table represents a fresh live scene state. The
    // native 0x429908 loop performs its first iteration before consuming the
    // configured wait, so do not leave that iteration to the next browser
    // interval.
    this.requestNativeEffectSequenceTick();
  }

  /** Original 0x426BD5 clear all 0x80 records reached from opcode 0x47. */
  clearNativeEffectObjects():void{
    const memory=this.state.memory;
    const objectOffset=0x0049cf68-memory.base;
    for(let index=0;index<0x80;index++){
      const offset=objectOffset+index*0x40;
      if(offset<0||offset+0x40>memory.bytes.length){
        throw new RangeError('Native effect object table is outside memory');
      }
      const record={bytes:memory.bytes.subarray(offset,offset+0x40)};
      // 0x426BD5 invokes 0x42ABF0, 0x42AF50(record,0) and
      // 0x4728A0(record,0) for each of the 128 native object slots.
      nativeClearUiWord28(record);
      nativeUiSetWord2e(record,0);
      nativeSetRecordDword10(record,0);
    }
    for(const record of this.nativeBattleEffectTable??[]){
      nativeClearUiWord28(record);
      nativeUiSetWord2e(record,0);
      nativeSetRecordDword10(record,0);
    }
    for(const slot of this.nativeBattleRenderSlots){
      slot.unit=undefined;
    }
    this.nativeBattleRenderSlotByUnit.clear();
    this.nativeEffectObjectBinding=undefined;
    this.nativeEffectObjectBindingRefreshPending=false;
    this.nativeRuntimeEffectResources.clear();
    this.nativeEffectDirectionFlags.value=0;
    this.nativeEffectPathBuffers.clear();
    this.nativeEffectPathArena.fill(0);
    this.nativeEffectTargetState=undefined;
    this.nativeEffectLastTick=-1;
    this.unsupportedNativeEffectRecords.clear();
    this.storyActors.clear();
    this.storyTextLines=[];
    this.storyTextRows=[];
    this.storyTextCursorY=0x170;
    this.storyTextBackdrop=undefined;
    this.storyTextPanelIndices=undefined;
    this.storyTextHistoryRestorePending=true;
  }

  async bindNativeEffectObjectSources(
    options:{draw?:boolean;throwOnUnsupported?:boolean}={}
  ){
    if(this.campaignMap)return undefined;
    const table=this.nativeBattleEffectTable;
    if(!table)return undefined;
    if(this.nativeEffectObjectBindingTask)return this.nativeEffectObjectBindingTask;
    const task=(async()=>{
      let result:NativeEffectObjectBindResult|undefined;
      do{
        this.nativeEffectObjectBindingRefreshPending=false;
        this.nativeBattleRenderOrder();
        const {pmapObject}=await this.loadNativeBattleEffectSources();
        const pmapDimensions=this.nativeBattlePmapDimensions();
        result=await bindNativeEffectObjects({
          effectTable:table,memory:this.state.memory,
          pmapObject,rng:this.requireNativeGameRng(),
          width:this.state.width,height:this.state.height,layerCount:4,
          presentPaletteFade41e405:()=>this.presentNativeEffectFallbackFade(),
          pmapWidth:pmapDimensions?.width,
          pmapHeight:pmapDimensions?.height,
          pmapLayerCount:pmapDimensions?.layerCount,
          occupancyWord:(x,y,layer)=>
            this.nativeBattlePmapOccupancyWord(x,y,layer),
          cache:this.nativeEffectCacheState(),
          includeRecord:(_record,index)=>
            this.nativeBattleRenderSlots[index]?.unit===undefined
        });
        const failed=result.spawnResults.find(
          ({index})=>index<0||index>=0x80
        );
        // 0x428EB0 mutates the live 0x49CF68 record. The async resource pass
        // runs against scratch records so an unsupported identity can leave
        // unrelated live records intact. 0x42A054 still clears the current
        // source record before 0x428EB0, including when resolution fails;
        // successful records then commit the complete bound record.
        for(const index of result.clearIndexes){
          const source=table[index];
          if(source)nativeClearUiWord28(source);
        }
        for(const writeback of result.writebacks){
          const target=table[writeback.index];
          if(!target)throw new RangeError(
            `Native effect writeback slot ${writeback.index} is unavailable`
          );
          target.bytes.set(writeback.bytes.subarray(0,target.bytes.length));
        }
        if(failed&&options.throwOnUnsupported!==false)throw new RangeError(
          `Native effect source binding failed for identity 0x${
            failed.identity.toString(16)
          }: 0x${failed.index.toString(16)}`
        );
        this.nativeEffectObjectBinding=result;
        this.nativeRuntimeEffectResources.clear();
        for(const [pointer,resource] of result.resources){
          this.nativeRuntimeEffectResources.set(pointer,resource);
        }
        this.nativeEffectObjectBindingError=undefined;
        this.nativeBattleRenderOrder();
        if(options.draw!==false)this.draw();
      }while(this.nativeEffectObjectBindingRefreshPending);
      return result;
    })();
    this.nativeEffectObjectBindingTask=task;
    try{
      return await task;
    }catch(error){
      this.nativeEffectObjectBinding=undefined;
      this.nativeEffectObjectBindingError=String(error);
      throw error;
    }finally{
      this.nativeEffectObjectBindingTask=undefined;
    }
  }

  async spawnNativeEffectObject(
    identity:number,x:number,y:number,fourth:number,
    facing:number,subtype:number,deferSceneComposition=false
  ){
    this.nativeEffectSpawnTrace={identity,stage:'start'};
    const table=this.campaignMap
      ?this.nativeEffectObjectTable():this.nativeBattleEffectTable;
    if(!table){this.nativeEffectSpawnTrace.stage='missing-table';return undefined;}
    try{
    // 0x428EB0 runs inside the scene transaction. Do not let an older
    // 0x427A94 composition finish after the record mutation and project the
    // new record before the following scene frame owns +0x1E/+0x20.
    await this.nativeCampaignObjectRefreshTail;
    const {pmapObject}=await this.loadNativeBattleEffectSources();
    const pmapDimensions=this.nativeBattlePmapDimensions();
    this.nativeEffectSpawnTrace.stage='sources-loaded';
    const result=await spawnNativeEffectObjectSource({
      effectTable:table,memory:this.state.memory,
      pmapObject,rng:this.requireNativeGameRng(),
      width:this.state.width,height:this.state.height,layerCount:4,
      presentPaletteFade41e405:()=>this.presentNativeEffectFallbackFade(),
      pmapWidth:pmapDimensions?.width,
      pmapHeight:pmapDimensions?.height,
      pmapLayerCount:pmapDimensions?.layerCount,
      occupancyWord:(cellX,cellY,layer)=>
        this.nativeBattlePmapOccupancyWord(cellX,cellY,layer),
      cache:this.nativeEffectCacheState(),
      identity,x,y,fourth,facing,subtype
    });
    this.nativeEffectSpawnTrace.stage='object-spawned';
    if(result.resource){
      this.nativeRuntimeEffectResources.set(
        result.sourcePointer,result.resource
      );
      this.nativeCampaignObjectRuntime?.resources.set(
        result.sourcePointer,result.resource
      );
    }
    if(this.campaignMap){
      this.nativeCampaignEffectIdentities.add(result.identity&0xffff);
      // 0x428EB0 commits the object; the following frame's 0x427A94 draw
      // owns +0x1E/+0x20 projection. Do not advance those words here.
      this.nativeEffectSpawnTrace.stage='campaign-draw-deferred';
      if(!deferSceneComposition)await this.refreshNativeCampaignObjects();
    }
    this.nativeBattleRenderOrder();
    this.draw();
    this.nativeEffectSpawnTrace.stage='complete';
    return result;
    }catch(error){
      this.nativeEffectSpawnTrace.error=String(error);
      this.nativeEffectSpawnTrace.stage='error';
      throw error;
    }
  }

  /** Original opcode-49 predicate-false side effect through 0x428B22. */
  async clearNativeMapEffect(identity:number):Promise<boolean>{
    const memory=this.state.memory;
    const objectBase=0x0049cf68-memory.base;
    const table=Array.from({length:0x80},(_,index)=>({
      bytes:memory.bytes.subarray(
        objectBase+index*0x40,objectBase+(index+1)*0x40
      )
    }));
    const record=(pointer:number):NativeRecord=>{
      const index=Math.trunc((pointer-0x0049cf68)/0x40);
      const entry=table[index];
      if(!entry)throw new RangeError(
        'Native 0x428B22 record is outside the effect table'
      );
      return entry;
    };
    const selection={effectIndex:this.effectSelectionPreviousIndex};
    const result=nativeClearEffectIndex428b22(
      identity&0xffff,
      selection,
      {effectTable:table,record}
    );
    this.effectSelectionPreviousIndex=selection.effectIndex;
    if(result===0xffff)return true;
    this.nativeCampaignEffectIdentities.delete(identity&0xffff);
    if(this.campaignMap)await this.refreshNativeCampaignObjects();
    this.nativeBattleRenderOrder();
    this.draw();
    return true;
  }

  nativeEffectSpawnState(){
    return this.nativeEffectSpawnTrace
      ?{...this.nativeEffectSpawnTrace}:undefined;
  }

  /**
   * Native battle effect rendering assumes both PMAPOBJ texture banks and the
   * current battle PMAP are already resident. Keep that host precondition in
   * one place for restored records and runtime opcode-48 spawns.
   */
  private async loadNativeBattleEffectSources():Promise<{
    pmapObject:Uint8Array;pmap:Uint8Array;
  }>{
    if(!this.nativePmapObjectBytes){
      const bytes=await loadBytes(
        '/assets/native-extracted/runtime-game/Pmapobj.e5'
      );
      if(!bytes)throw new RangeError('Native PMAPOBJ.E5 is unavailable');
      this.nativePmapObjectBytes=bytes;
    }
    if(!this.nativeBattlePmapBytes){
      if(this.campaignMap&&this.nativeCampaignPmapBytes){
        this.nativeBattlePmapBytes=this.nativeCampaignPmapBytes;
      }else{
        const sceneByte=this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE+1);
        const pmapIndex=nativeScenePmapArchiveIndex48b8d0(sceneByte);
        const name=String(pmapIndex).padStart(4,'0');
        const bytes=await loadBytes(
          `/assets/native-extracted/Pmap/resource_${name}.bin`
        );
        if(!bytes)throw new RangeError('Native battle PMAP is unavailable');
        this.nativeBattlePmapBytes=bytes;
      }
      this.nativeBattlePmapDimensions();
      this.initializeNativePmapState();
    }
    return {
      pmapObject:this.nativePmapObjectBytes,
      pmap:this.nativeBattlePmapBytes
    };
  }

  /** PMAP dimensions are resource-header values read by 0x426BB6. */
  private nativeBattlePmapDimensions():
    {width:number;height:number;layerCount:number}|undefined{
    const pmap=this.nativeBattlePmapBytes;
    if(!pmap)return undefined;
    if(pmap.length<0x10)throw new RangeError('Native PMAP header is truncated');
    const view=new DataView(pmap.buffer,pmap.byteOffset,pmap.byteLength);
    const width=view.getUint16(2,true);
    const height=view.getUint16(4,true);
    const layerCount=view.getUint16(6,true);
    if(
      width===0||height===0||layerCount===0
      ||pmap.length!==0x10+width*height*layerCount*2
    )throw new RangeError('Native PMAP resource header is invalid');
    return {width,height,layerCount};
  }

  /** Execute registered 0x428857 against the already-resident PMAP bytes. */
  private initializeNativePmapState():void{
    const pmap=this.nativeBattlePmapBytes;
    if(!pmap)return;
    const sceneByte=this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE+1);
    const sceneOffset=NATIVE_RUNTIME_MODE_BASE-this.state.memory.base;
    const sceneRecord={bytes:this.state.memory.bytes.subarray(
      sceneOffset,sceneOffset+2
    )};
    const basePointer=this.state.memory.base;
    const resourceView={limit:pmap.length,basePointer,mode:4};
    const calls:string[]=[];
    const view=new DataView(pmap.buffer,pmap.byteOffset,pmap.byteLength);
    nativeInitializePmap428857({
      sceneRecord,resourceView,mapWords:this.nativePmapMapWords
    },{
      allocate:()=>0,
      beginResource:()=>calls.push('4032b0'),
      openResource:(name:string)=>calls.push(`41fb35:${name}`),
      readResource:(index:number)=>calls.push(`41fc89:${index}`),
      closeResource:()=>calls.push('4192c5'),
      endResource:()=>calls.push('4032d0'),
      memoryWord:(pointer:number)=>{
        const offset=(pointer-basePointer)>>>0;
        return offset+2<=pmap.length?view.getUint16(offset,true):0;
      },
      writeWord:(pointer:number,value:number)=>{
        const offset=(pointer-basePointer)>>>0;
        if(offset+2>pmap.length)throw new RangeError(
          'Native PMAP selector write is outside the resource'
        );
        view.setUint16(offset,value&0xffff,true);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push(args.length?`${address}:${args.join(',')}`:address);
        return 0;
      }
    });
    this.nativePmapInitializationState={
      sceneByte,
      selector:nativeScenePmapSelector48b8d0(sceneByte),
      archiveIndex:nativeScenePmapArchiveIndex48b8d0(sceneByte),
      storedSelector:view.getUint16(0,true),
      mapWords:this.nativePmapMapWords.length,
      calls
    };
  }

  nativePmapInitializationStateValue(){
    return this.nativePmapInitializationState
      ?{...this.nativePmapInitializationState,
        calls:[...this.nativePmapInitializationState.calls]}
      :undefined;
  }

  /** Original 0x4270D3 PMAP.E5 16-bit layer-word lookup. */
  private nativeBattlePmapOccupancyWord(
    x:number,y:number,layer:number
  ):number{
    const pmap=this.nativeBattlePmapBytes;
    if(!pmap||pmap.length<0x12)return 0;
    const view=new DataView(pmap.buffer,pmap.byteOffset,pmap.byteLength);
    const width=view.getUint16(2,true);
    const height=view.getUint16(4,true);
    const layers=view.getUint16(6,true);
    if(x<0||x>=width||y<0||y>=height||layer<0||layer>=layers){
      return 0xf000;
    }
    const offset=0x10+((layer*width*height+y*width+x)<<1);
    return offset+2<=pmap.length?view.getUint16(offset,true):0xf000;
  }

  private nativeEffectObjectTable():NativeRecord[]{
    const memory=this.state.memory;
    const base=0x0049cf68-memory.base;
    return Array.from({length:0x80},(_,index)=>({
      bytes:memory.bytes.subarray(
        base+index*0x40,base+(index+1)*0x40
      )
    }));
  }

  /** Canonical effect table currently consumed by native scene rendering. */
  nativeRuntimeEffectTable():NativeRecord[]|undefined{
    return this.campaignMap
      ?this.nativeEffectObjectTable():this.nativeBattleEffectTable;
  }

  async executeNativeEffectObjectTarget(
    identity:number,x:number,y:number,trailing:number
  ){
    // Native 0x429159 timestamps are sampled at function entry. Capture the
    // browser boundary before any awaited resource preparation so the target
    // trace measures EEX call spacing rather than host load/completion time.
    const observedAt=performance.now();
    const table=this.campaignMap
      ?this.nativeEffectObjectTable():this.nativeBattleEffectTable;
    if(!table)return undefined;
    const {pmapObject}=await this.loadNativeBattleEffectSources();
    const pmapDimensions=this.nativeBattlePmapDimensions();
    const beforeFlags=this.nativeEffectDirectionFlags.value;
    const result=executeNativeEffectObjectTargetSource({
      effectTable:table,memory:this.state.memory,
      pmapObject,rng:this.requireNativeGameRng(),
      width:this.state.width,height:this.state.height,layerCount:4,
      pmapWidth:pmapDimensions?.width,
      pmapHeight:pmapDimensions?.height,
      pmapLayerCount:pmapDimensions?.layerCount,
      occupancyWord:(cellX,cellY,layer)=>
        this.nativeBattlePmapOccupancyWord(cellX,cellY,layer),
      identity,x,y,trailing,
      directionFlags:this.nativeEffectDirectionFlags
    });
    this.nativeEffectTargetState={...result};
    if(result.status===0&&result.path){
      const record=table[result.recordIndex];
      if(record){
        const bit=record.bytes[0x3c]!|(record.bytes[0x3d]!<<8);
        this.nativeEffectPathBuffers.set(bit,result.path);
        this.nativeEffectPathArena.set(result.path,bit*0x400);
      }
    }
    if(this.nativeEffectTargetTrace.length<1024){
      const record=table[result.recordIndex];
      this.nativeEffectTargetTrace.push({
        identity:identity&0xffff,x,y,trailing,
        status:result.status,recordIndex:result.recordIndex,
        pathBit:record?record.bytes[0x3c]!|(record.bytes[0x3d]!<<8):0xffff,
        observedAt,completedAt:performance.now(),beforeFlags,
        afterFlags:this.nativeEffectDirectionFlags.value,
        screenX:(((record?.bytes[0x1e]??0)|((record?.bytes[0x1f]??0)<<8))
          <<16)>>16,
        screenY:(((record?.bytes[0x20]??0)|((record?.bytes[0x21]??0)<<8))
          <<16)>>16,
        direction:record?.bytes[0x2e]!|(record?.bytes[0x2f]!<<8)|0,
        state:record?.bytes[0x30]!|(record?.bytes[0x31]!<<8)|0,
        pathOffset:record?.bytes[0x3e]!|(record?.bytes[0x3f]!<<8)|0
      });
    }
    this.nativeBattleRenderOrder();
    this.draw();
    return result;
  }

  async waitNativeEffectTarget(identity:number):Promise<void>{
    const table=this.campaignMap
      ?this.nativeEffectObjectTable():this.nativeBattleEffectTable;
    if(!table)return;
    const expected=identity&0xffff;
    const deadline=performance.now()+30_000;
    while(performance.now()<deadline){
      const record=table.find(candidate=>{
        const active=candidate.bytes[0x28]!|(candidate.bytes[0x29]!<<8);
        return (active&0x8000)!==0
          &&(nativeUiWord3a(candidate)&0xffff)===expected;
      });
      if(!record)return;
      const state=record.bytes[0x30]!|(record.bytes[0x31]!<<8);
      if(state!==2)return;
      await new Promise<void>(resolve=>{
        setTimeout(resolve,NATIVE_TICK_MS);
      });
    }
    throw new RangeError(
      `Native map effect 0x${expected.toString(16)} did not finish its path`
    );
  }

  nativeEffectTargetBindingState(){
    return this.nativeEffectTargetState?{
      status:this.nativeEffectTargetState.status,
      recordIndex:this.nativeEffectTargetState.recordIndex,
      path:this.nativeEffectTargetState.path
        ?Array.from(this.nativeEffectTargetState.path):undefined,
      distanceCount:this.nativeEffectTargetState.distances
        ?.filter(value=>value!==0xfefe).length??0,
      directionFlags:this.nativeEffectDirectionFlags.value,
      pathBufferBits:[...this.nativeEffectPathBuffers.keys()],
      arenaPath:Array.from(this.nativeEffectPathArena.subarray(0,16)),
      arenaPathBit1:Array.from(
        this.nativeEffectPathArena.subarray(0x400,0x410)
      ),
      trace:this.nativeEffectTargetTrace.map(row=>({...row}))
    }:undefined;
  }

  private async tickNativeEffectSequences(nowMs=performance.now()):Promise<void>{
    if(!this.nativeBattleEffectTable)return;
    // Native 0x42D5F1 owns a blocking dialogue loop after 0x413661 enters it.
    // The scene loop does not return to 0x429C95/0x42A361 until that panel is
    // dismissed, so browser timers must not advance effect records while the
    // same dialogue view is open.
    if(this.dialogueView)return;
    let redraw=false;
    if(this.state.terrainOverlay.size&&this.fireOverlayFrames.length){
      const phase=this.animationPhase()&3;
      if(phase!==this.nativeFireOverlayFrame){
        this.nativeFireOverlayFrame=phase;
        redraw=true;
      }
    }
    const tick=Math.floor(nowMs/NATIVE_TICK_MS);
    const wait=this.configRecord().bytes[8]??0;
    // 0x429908 schedules the next wait before 0x429D71/0x429F30/0x429C95
    // and only reaches 0x42C4E0 at the end of that same iteration. The first
    // scene iteration therefore advances every live effect immediately; its
    // configured wait is the delay before the second iteration, not before
    // the first advance. A negative baseline means no iteration has run yet.
    if(
      wait>0&&this.nativeEffectLastTick>=0
      &&tick-this.nativeEffectLastTick<wait
    ){
      if(redraw)this.draw();
      return;
    }
    this.nativeEffectLastTick=tick;
    const advanced=this.advanceNativeEffectSequences();
    if(this.campaignMap){
      // 0x429908 always runs 0x427FF2 -> 0x427A94 for each non-terminal
      // iteration. Object composition cannot be skipped when no effect state
      // changed: camera motion and palette/screen phase still affect what the
      // native draw pass publishes to the live records and visible surface.
      await this.refreshNativeCampaignObjects();
      redraw=true;
    }else if(advanced.length){
      redraw=true;
    }
    if(redraw)this.draw();
  }

  advanceNativeEffectSequences(){
    const table=this.campaignMap
      ?this.nativeEffectObjectTable():this.nativeBattleEffectTable;
    if(!table)return [];
    const pmapDimensions=this.nativeBattlePmapDimensions();
    const results=advanceNativeEffectSequencesSource({
      effectTable:table,memory:this.state.memory,
      pmapObject:this.nativePmapObjectBytes??new Uint8Array(),
      rng:this.requireNativeGameRng(),
      width:this.state.width,height:this.state.height,layerCount:4,
      pmapWidth:pmapDimensions?.width,
      pmapHeight:pmapDimensions?.height,
      pmapLayerCount:pmapDimensions?.layerCount,
      occupancyWord:(cellX,cellY,layer)=>
        this.nativeBattlePmapOccupancyWord(cellX,cellY,layer),
      pathArena:this.nativeEffectPathArena,
      directionFlags:this.nativeEffectDirectionFlags,
      includeRecord:this.campaignMap
        ?record=>this.nativeCampaignEffectIdentities.has(
          nativeUiWord3a(record)&0xffff
        )
        :(_record,index)=>{
          // Battle actors and effects share 0x49CF68. Campaign 0x429C95 prune
          // semantics must not retire unit-bound render records during the
          // battle sequence timer; only non-unit effect slots participate.
          return this.nativeBattleRenderSlots[index]?.unit===undefined;
        }
    });
    for(const result of results){
      if(result.released){
        this.nativeEffectPathBuffers.delete(result.pathBit);
        // Path release sets record state 4 but keeps the 0x49CF68 object
        // resident. Only 0x428B22/0x426BD5 remove it from the campaign set.
      }
    }
    return results;
  }

  refreshNativeEffectObjectSources():void{
    this.nativeEffectObjectBindingRefreshPending=true;
    void this.bindNativeEffectObjectSources().catch(()=>{});
  }

  nativeEffectObjectBindingState(){
    return this.nativeEffectObjectBinding
      ?{
        requested:this.nativeEffectObjectBinding.requested,
        spawnResults:this.nativeEffectObjectBinding.spawnResults.map(
          row=>({...row})
        ),
        records:this.nativeEffectObjectBinding.records.map(row=>({...row})),
        resourceCount:this.nativeEffectObjectBinding.resources.size,
        error:this.nativeEffectObjectBindingError
      }
      :this.nativeEffectObjectBindingError
        ?{error:this.nativeEffectObjectBindingError}
        :undefined;
  }

  showNativeDialogueLine(speaker:string,text:string,speakerId?:number){
    const matchedUnit=this.state.units.find(unit=>
      this.nativeUnitName(unit)===speaker
    );
    // Numeric EEX speakers are authoritative. Named speakers are resolved to
    // the same id by 0x414F42/0x42D5F1 before this host sink is entered.
    const unitId=speakerId??(
      nativeCharacterNameIndex.names as Record<string,number>
    )[speaker]??(matchedUnit?this.unitId(matchedUnit):undefined);
    if(unitId===undefined){
      if(this.dialogueUnitId===undefined)this.dialoguePaneFlag=1;
    }else if(unitId===0){
      this.dialoguePaneFlag=1;
      this.dialogueUnitId=0;
    }else if(unitId!==this.dialogueUnitId){
      // 0x42D5F1 toggles when the resolved text-record handle changes. The
      // initial pane flag is one, so the first defined record also flips it.
      this.dialoguePaneFlag=this.dialoguePaneFlag===0?1:0;
      this.dialogueUnitId=unitId;
    }
    const displaySpeaker=unitId===undefined
      ?speaker
      :this.nativeCharacterDisplayName(unitId)??speaker;
    this.dialogueView={speaker:displaySpeaker,text};
    this.draw();
  }

  private nativeCharacterDisplayName(unitId:number):string|undefined{
    if(unitId<0||unitId>=0x200)return undefined;
    // 0x42D5F1 resolves the source speaker and 0x407757 stores the formatted
    // display bytes at character +0x37 before the panel is painted.
    const offset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE+0x37
      -this.state.memory.base;
    if(
      offset<0
      ||offset+0x11>this.state.memory.bytes.length
    )return undefined;
    const record={bytes:this.state.memory.bytes.subarray(
      offset-0x37,offset-0x37+NATIVE_CHARACTER_SIZE
    )};
    const name=nativeFormatUnitName(record);
    if(name.length===0)return undefined;
    return new TextDecoder('gbk').decode(name);
  }

  private nativeCharacterIndexForName(name:string):number|undefined{
    if(!name)return undefined;
    const captured=(nativeCharacterNameIndex.names as Record<string,number>)[name];
    if(captured!==undefined)return captured;
    const target=nativeEncodeGbkText(name);
    const memory=this.state.memory;
    for(let index=0;index<0x200;index++){
      const offset=NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE-memory.base;
      let length=0;
      while(length<12&&memory.bytes[offset+length]!==0)length++;
      if(length!==target.length)continue;
      let matches=true;
      for(let byte=0;byte<length;byte++){
        if(memory.bytes[offset+byte]!==target[byte]){
          matches=false;break;
        }
      }
      if(matches)return index;
    }
    return undefined;
  }

  showNativeDialogueChoices(choices:string[],choiceDefault=0xffff){
    const rows=this.nativeDialogueChoiceLayout(choices);
    this.dialogueChoiceDefault=choiceDefault;
    this.dialogueChoiceHover=-1;
    this.dialogueChoicePressed=-1;
    this.dialogueChoiceFadeFrame=0x0f;
    this.dialogueChoiceFadeFrames.length=0;
    this.dialogueChoiceFadeFrames.push(this.dialogueChoiceFadeFrame);
    this.dialogueChoiceInputReady=false;
    if(this.dialogueChoiceFadeTimer!==undefined){
      window.clearTimeout(this.dialogueChoiceFadeTimer);
    }
    this.dialogueChoiceReady=new Promise<void>(resolve=>{
      this.dialogueChoiceReadyResolve=resolve;
    });
    this.dialogueView={speaker:'',text:'请选择',choices};
    this.draw();
    this.scheduleNativeDialogueChoiceDissolve();
  }

  async showNativeDialogueChoicePressed(index:number):Promise<void>{
    await this.dialogueChoiceReady;
    const choices=this.dialogueView?.choices;
    if(!choices||index<0||index>=choices.length)return;
    this.dialogueChoiceHover=-1;
    this.dialogueChoicePressed=index;
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),2));
  }

  setNativeDialogueChoiceHover(index:number|undefined):void{
    if(!this.dialogueView?.choices||!this.dialogueChoiceInputReady)return;
    const next=index===undefined?-1:index;
    if(next>=this.dialogueView.choices.length)return;
    if(this.dialogueChoiceHover===next)return;
    this.dialogueChoiceHover=next;
    this.draw();
  }

  private scheduleNativeDialogueChoiceDissolve(){
    const tick=()=>{
      if(!this.dialogueView?.choices)return;
      if(this.dialogueChoiceFadeFrame<=1){
        this.dialogueChoiceInputReady=true;
        this.dialogueChoiceFadeTimer=undefined;
        this.draw();
        const resolve=this.dialogueChoiceReadyResolve;
        this.dialogueChoiceReadyResolve=undefined;
        resolve?.();
        return;
      }
      this.dialogueChoiceFadeFrame--;
      this.dialogueChoiceFadeFrames.push(this.dialogueChoiceFadeFrame);
      this.draw();
      this.dialogueChoiceFadeTimer=window.setTimeout(
        tick,NATIVE_TICK_MS
      );
    };
    this.dialogueChoiceFadeTimer=window.setTimeout(
      tick,NATIVE_TICK_MS
    );
  }

  nativeDialogueChoiceLayout(choices:readonly string[]){
    const halfWidth=Math.trunc(VIEW_W/2);
    const halfHeight=Math.trunc(VIEW_H/2);
    const rowX=Math.trunc((halfWidth-0x68)/8)*8;
    return choices.slice(0,3).map((_choice,index)=>({
      x:rowX,
      y:halfHeight-0x31+0x1e+index*0x14,
      width:0x120,
      height:0x12
    }));
  }

  hideNativeDialogue(){
    if(!this.dialogueView)return;
    if(this.dialogueChoiceFadeTimer!==undefined){
      window.clearTimeout(this.dialogueChoiceFadeTimer);
      this.dialogueChoiceFadeTimer=undefined;
    }
    const resolve=this.dialogueChoiceReadyResolve;
    this.dialogueChoiceReadyResolve=undefined;
    resolve?.();
    this.dialogueView=undefined;
    this.dialogueUnitId=undefined;
    this.dialogueChoiceHover=-1;
    this.dialogueChoicePressed=-1;
    this.dialogueChoiceFadeFrame=0;
    this.dialogueChoiceInputReady=false;
    this.dialoguePanelLayout=undefined;
    // The native dialogue restores its saved panel surface; the preceding
    // action frame was only being retained while that dialogue owned the
    // composite. Opcode 83 starts the next native presentation immediately.
    this.nativeDialogueActionFrame=undefined;
    this.draw();
    // 0x42D5F1 returns into the already-active 0x429908 iteration. If its
    // scheduled wait has elapsed while dialogue blocked the loop, that
    // iteration proceeds immediately instead of waiting for another browser
    // interval.
    this.requestNativeEffectSequenceTick();
  }

  nativeDialogueState(){
    if(!this.dialogueView)return undefined;
    return {
      speaker:this.dialogueView.speaker,
      unitId:this.dialogueUnitId,
      text:this.dialogueView.text,
      choices:this.dialogueView.choices?.length??0,
      choiceDefault:this.dialogueView.choices
        ?this.dialogueChoiceDefault:undefined,
      choicePressed:this.dialogueView.choices
        ?this.dialogueChoicePressed:undefined,
      choiceHover:this.dialogueView.choices
        ?this.dialogueChoiceHover:undefined,
      choiceFadeFrame:this.dialogueView.choices
        ?this.dialogueChoiceFadeFrame:undefined,
      choiceFadeFrames:this.dialogueView.choices
        ?[...this.dialogueChoiceFadeFrames]:undefined,
      choiceReady:this.dialogueView.choices
        ?this.dialogueChoiceInputReady:undefined,
      effectMarker:this.dialogueUnitId===undefined
        ?undefined:this.nativeDialogueEffectMarker(this.dialogueUnitId),
      layout:this.dialoguePanelLayout
        ?{...this.dialoguePanelLayout}:undefined
    };
  }

  async showNativePartySetup(view:NativePartySetupView):Promise<boolean>{
    const generation=++this.partySetupLoadGeneration;
    this.partySetupLoadPending=true;
    try{
      await this.ensurePartySetupMovementArt(
        view.roster.map(row=>row.movementArt)
      );
    }catch(error){
      if(generation!==this.partySetupLoadGeneration)return false;
      this.partySetupLoadPending=false;
      throw error;
    }
    if(generation!==this.partySetupLoadGeneration)return false;
    this.partySetupLoadPending=false;
    this.partySetupTooltip=undefined;
    this.partySetupView=view;
    this.draw();
    return true;
  }

  hideNativePartySetup(){
    ++this.partySetupLoadGeneration;
    this.partySetupLoadPending=false;
    this.partySetupTooltip=undefined;
    if(!this.partySetupView)return;
    this.partySetupView=undefined;
    this.draw();
  }

  nativePartySetupBounds(){
    if(!this.partySetupView||!this.partySetupTemplate)return undefined;
    const [width,height]=this.partySetupTemplate.nativeWindowPixels??[615,494];
    return {width,height,limit:this.partySetupView.limit};
  }

  nativePartySetupNameWindowState(){
    if(!this.partySetupView||!this.partySetupTemplate)return undefined;
    const frame=this.partySetupTemplate.controls.find(
      control=>control.id===1076
    )?.nativeRectPixels??[416,18,60,86];
    const data=new DataView(
      this.partySetupView.state.bytes.buffer,
      this.partySetupView.state.bytes.byteOffset,
      this.partySetupView.state.bytes.byteLength
    );
    const hovered=this.partySetupView.state.bytes[
      NATIVE_PARTY_SETUP_OFFSETS.hovered
    ]??0xff;
    return {
      visible:true,
      parentControl:1076,
      frame:[frame[0],frame[1],frame[2],frame[3]] as [
        number,number,number,number
      ],
      childRect:[frame[0]+1,frame[1]+1,58,84] as [
        number,number,number,number
      ],
      width:58,
      height:84,
      hovered,
      candidateCount:data.getUint32(
        NATIVE_PARTY_SETUP_OFFSETS.candidateCount,true
      ),
      surface:'portrait'
    };
  }

  private async ensurePartySetupMovementArt(arts:readonly number[]):Promise<void>{
    await Promise.all([...new Set(arts)].map(async art=>{
      if(
        !Number.isInteger(art)||art<0||art>0x96
        ||this.partySetupPortraitRaw.has(art)
        ||this.partySetupMovementLoading.has(art)
      )return;
      this.partySetupMovementLoading.add(art);
      try{
        // 0x45C119 calls 0x406947 for the movement-art base, then maps it
        // through 0x43FC48 before reading UNIT_MOV.E5. For candidate rows the
        // slot/palette selector is frame zero, so 0x43FC48(base, 0) is the
        // exact resource index used by the native portrait bank.
        const resourceIndex=nativeUnitSpecialIndex(art,0)&0xff;
        const bytes=await loadBytes(
          `/assets/native-extracted/Unit_mov/resource_${String(resourceIndex).padStart(4,'0')}.bin`
        );
        // 0x45C119 copies the native decode buffer at +0x3600 into the party
        // portrait bank. UNIT_MOV frames are 0x900 bytes, so this is frame 6.
        if(bytes&&bytes.length>=0x3f00){
          this.partySetupPortraitRaw.set(
            art,bytes.subarray(0x3600,0x3f00)
          );
        }
      }finally{
        this.partySetupMovementLoading.delete(art);
      }
    }));
    if(!this.unitInfoLoadPending&&!this.partySetupLoadPending
      &&(this.partySetupView||this.unitInfoView)){
      this.draw();
    }
  }

  private async ensureHitareaArt(index:number):Promise<void>{
    if(
      !Number.isInteger(index)||index<0||index>15
      ||this.rawHitareaImages.has(index)||this.hitareaLoading.has(index)
    )return;
    this.hitareaLoading.add(index);
    try{
      const bytes=await loadBytes(
        `/assets/native-extracted/Hitarea/resource_${String(index).padStart(4,'0')}.bin`
      );
      if(bytes&&bytes.length>=0x1000){
        this.rawHitareaImages.set(index,bytes.subarray(0,0x1000));
      }
    }finally{
      this.hitareaLoading.delete(index);
    }
    if(!this.unitInfoLoadPending
      &&(this.unitInfoView||this.strategyDetailView))this.draw();
  }

  private async ensureEffareaArt(index:number):Promise<void>{
    if(
      !Number.isInteger(index)||index<0||index>9
      ||this.rawEffareaImages.has(index)||this.effareaLoading.has(index)
    )return;
    this.effareaLoading.add(index);
    try{
      const bytes=await loadBytes(
        `/assets/native-extracted/Effarea/resource_${
          String(index).padStart(4,'0')
        }.bin`
      );
      if(bytes&&bytes.length>=0x1000){
        this.rawEffareaImages.set(index,bytes.subarray(0,0x1000));
      }
    }finally{
      this.effareaLoading.delete(index);
    }
    if(!this.strategyDetailLoadPending&&this.strategyDetailView)this.draw();
  }

  private hitareaFrame(index:number):HTMLCanvasElement|undefined{
    const raw=this.rawHitareaImages.get(index);
    const palette=this.scenePalette;
    if(!raw||!palette)return undefined;
    const key=String(index);
    const cached=this.hitareaFrames.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=64;canvas.height=64;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(64,64);
    for(let pixel=0;pixel<64*64;pixel++){
      const value=raw[pixel]??0;
      const target=pixel*4;
      image.data[target]=(palette[value*3]??0)*16;
      image.data[target+1]=(palette[value*3+1]??0)*16;
      image.data[target+2]=(palette[value*3+2]??0)*16;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.hitareaFrames.set(key,canvas);
    return canvas;
  }

  private effareaFrame(index:number):HTMLCanvasElement|undefined{
    const raw=this.rawEffareaImages.get(index);
    const palette=this.scenePalette;
    if(!raw||!palette)return undefined;
    const key=String(index);
    const cached=this.effareaFrames.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=64;
    canvas.height=64;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(64,64);
    for(let pixel=0;pixel<64*64;pixel++){
      const value=raw[pixel]??0;
      const target=pixel*4;
      image.data[target]=(palette[value*3]??0)*16;
      image.data[target+1]=(palette[value*3+1]??0)*16;
      image.data[target+2]=(palette[value*3+2]??0)*16;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.effareaFrames.set(key,canvas);
    return canvas;
  }

  private partySetupMovementFrame(
    art:number,darkened:boolean,selected=false
  ):HTMLCanvasElement|undefined{
    const raw=this.partySetupPortraitRaw.get(art);
    const palette=this.scenePalette;
    const nativePalette=this.nativeScenePalette;
    const nativeLookup=this.nativePaletteLookup;
    if(!raw||!palette||!nativePalette||!nativeLookup)return undefined;
    const key=`${art}:${darkened?6:0}:${selected?1:0}`;
    const cached=this.partySetupMovementFrames.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=48;
    canvas.height=48;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const source=new Uint8Array(48*48);
    for(let pixel=0;pixel<48*48;pixel++){
      const value=raw[pixel]!;
      source[pixel]=value===0?0:darkened
        ?nativeDarkenedColorPixel(value,6,nativePalette,nativeLookup)
        :value;
    }
    let composite=source;
    if(selected){
      const white=nativePaletteColorIndex([15,15,15],palette);
      const destination=new Uint8Array(48*48).fill(white);
      composite=new Uint8Array(48*48);
      nativeBlendIndexedAndDraw({
        width:48,height:48,source,destination,output:composite,
        opacity:11,invert:false,palette:nativePalette,
        lookup:nativeLookup,sampleOpacity:6
      },()=>{});
    }
    const image=context.createImageData(48,48);
    for(let pixel=0;pixel<48*48;pixel++){
      const index=composite[pixel]!;
      if(index===0&&!selected)continue;
      const output=pixel*4;
      image.data[output]=(palette[index*3]??0)*16;
      image.data[output+1]=(palette[index*3+1]??0)*16;
      image.data[output+2]=(palette[index*3+2]??0)*16;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    this.partySetupMovementFrames.set(key,canvas);
    return canvas;
  }

  private nativeProgressPattern(offset:number):HTMLCanvasElement|undefined{
    const cached=this.nativeProgressPatterns.get(offset);
    if(cached)return cached;
    const palette=this.scenePalette;
    const brushes=nativeProgressBrushes.brushes as Record<string,string>;
    const encoded=brushes[String(offset)];
    if(!palette||!encoded)return undefined;
    const source=decodeBase64Bytes(encoded);
    const width=nativeProgressBrushes.width;
    const height=nativeProgressBrushes.height;
    if(source.length!==width*height)return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(width,height);
    for(let pixel=0;pixel<source.length;pixel++){
      const index=source[pixel]!;
      const target=pixel*4;
      image.data[target]=(palette[index*3]??0)*16;
      image.data[target+1]=(palette[index*3+1]??0)*16;
      image.data[target+2]=(palette[index*3+2]??0)*16;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.nativeProgressPatterns.set(offset,canvas);
    return canvas;
  }

  private nativeStretchedProgressPattern(
    offset:number,width:number,height:number
  ):HTMLCanvasElement|undefined{
    const key=`${offset}:${width}:${height}`;
    const cached=this.nativeStretchedProgressPatterns.get(key);
    if(cached)return cached;
    const palette=this.scenePalette;
    const brushes=nativeProgressBrushes.brushes as Record<string,string>;
    const encoded=brushes[String(offset)];
    if(!palette||!encoded||width<=0||height<=0)return undefined;
    const source=decodeBase64Bytes(encoded);
    const sourceWidth=nativeProgressBrushes.width;
    const sourceHeight=nativeProgressBrushes.height;
    if(source.length!==sourceWidth*sourceHeight)return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(width,height);
    for(let y=0;y<height;y++){
      // GDI StretchBlt COLORONCOLOR chooses the nearest source row in the
      // unclipped 8-pixel brush. Using the endpoint-aligned (height-1)
      // denominator duplicated source row 5 where the native 8->10 expansion
      // selects row 6 on target row 7.
      const sourceY=height===1?0:Math.min(
        sourceHeight-1,Math.round(y*sourceHeight/height)
      );
      for(let x=0;x<width;x++){
        const sourceX=width===1?0:Math.min(
          sourceWidth-1,Math.round(x*sourceWidth/width)
        );
        const index=source[sourceY*sourceWidth+sourceX]!;
        const target=(y*width+x)*4;
        image.data[target]=(palette[index*3]??0)*16;
        image.data[target+1]=(palette[index*3+1]??0)*16;
        image.data[target+2]=(palette[index*3+2]??0)*16;
        image.data[target+3]=255;
      }
    }
    context.putImageData(image,0,0);
    this.nativeStretchedProgressPatterns.set(key,canvas);
    return canvas;
  }

  /**
   * 0x46146F is drawn through the unit-info child HDC. The color client
   * capture shows that the 0xC0/0x100 source indexes retain the scene-palette
   * gradient; flattening them to one dark teal was a grayscale PrintWindow
   * artifact from the earlier probe.
   */
  private nativeUnitInfoProgressPattern(
    offset:number,width:number,height:number
  ):HTMLCanvasElement|undefined{
    return this.nativeStretchedProgressPattern(offset,width,height);
  }

  private partySetupSlotBackground(index:number):HTMLCanvasElement|undefined{
    const cached=this.partySetupSlotImages.get(index);
    if(cached)return cached;
    const raw=this.partySetupSlotBackgrounds.get(index);
    const palette=this.scenePalette;
    if(!raw||!palette)return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=50;
    canvas.height=50;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(50,50);
    for(let pixel=0;pixel<50*50;pixel++){
      const source=raw[pixel]!;
      if(source===0)continue;
      const output=pixel*4;
      image.data[output]=(palette[source*3]??0)*16;
      image.data[output+1]=(palette[source*3+1]??0)*16;
      image.data[output+2]=(palette[source*3+2]??0)*16;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    this.partySetupSlotImages.set(index,canvas);
    return canvas;
  }

  private partySetupPanelBackgrounds(){
    const palette=this.scenePalette;
    const roster=this.partySetupRosterBackground;
    const selected=this.partySetupSelectedBackground;
    if(!palette||!roster||!selected)return undefined;
    if(this.partySetupPanelCanvases?.palette===palette){
      return this.partySetupPanelCanvases;
    }
    const toCanvas=(source:Uint8Array,width:number,height:number)=>{
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d');
      if(!context)throw new Error('Canvas 2D is unavailable');
      const image=context.createImageData(width,height);
      for(let pixel=0;pixel<width*height;pixel++){
        const index=source[pixel]??0;
        const target=pixel*4;
        image.data[target]=(palette[index*3]??0)*16;
        image.data[target+1]=(palette[index*3+1]??0)*16;
        image.data[target+2]=(palette[index*3+2]??0)*16;
        image.data[target+3]=255;
      }
      context.putImageData(image,0,0);
      return canvas;
    };
    this.partySetupPanelCanvases={
      palette,
      roster:toCanvas(roster,400,296),
      selected:toCanvas(selected,400,128)
    };
    return this.partySetupPanelCanvases;
  }

  private drawNativePartySetupSortRows(
    borderX:number,borderY:number,
    placement:NonNullable<ReturnType<BattleCanvas['nativePartySetupLayoutRects']>>
  ):void{
    const roster=this.partySetupRosterBackground;
    const nativePalette=this.nativeScenePalette;
    const nativeLookup=this.nativePaletteLookup;
    const displayPalette=this.scenePalette;
    if(!roster||!nativePalette||!nativeLookup||!displayPalette)return;
    const state=this.partySetupView?.state;
    const selector=state?.sortSelector??1;
    // 0x45DAF5 receives surface-local row rectangles. The surface origin is
    // (5,7) in the resource-236 client, so a row at (300,244) tints/copies the
    // roster pixels beginning at (302,248) and blits them at client (307,255).
    const surfaceOriginX=placement.portraitFrame[0]+1;
    const surfaceOriginY=placement.portraitFrame[1]+1;
    const rows=[
      {top:244,value:1,text:NATIVE_PARTY_SETUP_SORT_LABELS[0]},
      {top:266,value:2,text:NATIVE_PARTY_SETUP_SORT_LABELS[1]}
    ];
    for(const row of rows){
      const sourceX=302;
      const sourceY=row.top+4;
      const width=88;
      const height=16;
      const tinted=new Uint8Array(width*height);
      for(let y=0;y<height;y++){
        tinted.set(
          roster.subarray(
            (sourceY+y)*400+sourceX,
            (sourceY+y)*400+sourceX+width
          ),y*width
        );
      }
      nativeTintIndexedRectangle(
        tinted,width,height,0,0x70,0xf0,0x3d,0,
        nativePalette,nativeLookup
      );
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d');
      if(!context)continue;
      const image=context.createImageData(width,height);
      for(let pixel=0;pixel<tinted.length;pixel++){
        const index=tinted[pixel]!;
        const target=pixel*4;
        image.data[target]=(displayPalette[index*3]??0)*16;
        image.data[target+1]=(displayPalette[index*3+1]??0)*16;
        image.data[target+2]=(displayPalette[index*3+2]??0)*16;
        image.data[target+3]=255;
      }
      context.putImageData(image,0,0);
      const screenX=surfaceOriginX+sourceX;
      const screenY=surfaceOriginY+sourceY;
      this.context.drawImage(canvas,borderX+screenX,borderY+screenY);
      const textX=borderX+surfaceOriginX+304;
      const textTop=borderY+surfaceOriginY+row.top;
      this.drawNativeFontText(
        row.text,textX+2,textTop+12,{color:'#000000'}
      );
      this.drawNativeFontText(
        row.text,textX,textTop+8,{
          color:this.nativeScenePaletteColor(
            row.value===selector?0x12:0x18
          )
        }
      );
    }
  }

  private nativePartySetupLayoutRects(){
    const template=this.partySetupTemplate;
    if(!template)return undefined;
    const [,clientHeight]=template.nativeClientPixels??[599,455];
    const count=template.controls.find(control=>control.id===0x56c);
    const portrait=template.controls.find(control=>control.id===0x43f);
    const countHeight=count?.nativeRectPixels?.[3]??14;
    const portraitRect=portrait?.nativeRectPixels??[6,8,399,306];
    const x=Math.trunc(
      (portraitRect[0]+portraitRect[0]+portraitRect[2]
        -NATIVE_PARTY_SETUP_LAYOUT.portraitWidth-2)/2
    );
    let y=Math.trunc((
      clientHeight
      -(NATIVE_PARTY_SETUP_LAYOUT.portraitHeight+4
        +NATIVE_PARTY_SETUP_LAYOUT.selectedHeight)
      -countHeight
    )/2);
    if(y<0)y=0;
    const portraitFrame:[number,number,number,number]=[
      x,y,NATIVE_PARTY_SETUP_LAYOUT.portraitWidth+2,
      NATIVE_PARTY_SETUP_LAYOUT.portraitHeight+2
    ];
    y+=2+NATIVE_PARTY_SETUP_LAYOUT.portraitHeight;
    const countRect:[number,number,number,number]=[
      x,y,(count?.nativeRectPixels?.[0]??41)
        +(count?.nativeRectPixels?.[2]??128),
      countHeight
    ];
    y+=countHeight;
    const selectedFrame:[number,number,number,number]=[
      x,y,NATIVE_PARTY_SETUP_LAYOUT.selectedWidth+2,
      NATIVE_PARTY_SETUP_LAYOUT.selectedHeight+2
    ];
    return {portraitFrame,countRect,selectedFrame};
  }

  portraitDataUrl(index:number):string|undefined{
    return this.portraitImage(index)?.toDataURL('image/png');
  }

  refresh(){this.draw();}

  refreshNativePointerHover():void{
    const pointer=this.latestClientPointer;
    if(!pointer.valid)return;
    if(!document.hasFocus()){
      if(this.pointerInsideBattlefield||this.pointerPositionValid){
        this.clearPointerHover();
      }
      return;
    }
    if(document.elementFromPoint(pointer.x,pointer.y)!==this.canvas){
      // A modal can open under a stationary pointer without producing a fresh
      // pointerleave event. 0x454003 would no longer own a battlefield cell in
      // that window, so clear the previous 0x45461C/0x4544D3 transaction rather
      // than leaving NamePut and edge-scroll state latched behind the popup.
      if(this.pointerInsideBattlefield||this.pointerPositionValid){
        this.clearPointerHover();
      }
      return;
    }
    if(this.edgeScrollInterval!==undefined)return;
    this.handlePointerMove(new PointerEvent('pointermove',{
      clientX:pointer.x,clientY:pointer.y,buttons:pointer.buttons
    }));
  }

  setDebugCoordinates(enabled:boolean){
    this.debugCoordinates=enabled;
    this.draw();
  }

  tileClientPoint(x:number,y:number){
    const rect=this.canvas.getBoundingClientRect();
    const bytes=new Uint8Array(0x1c);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x04,this.cameraX,true);
    data.setUint32(0x08,this.cameraY,true);
    const point=nativeBattleCellToClient(
      {bytes},(x&255)|((y&255)<<8)
    );
    return {
      x:rect.left+(point.x+TILE/2)*rect.width/VIEW_W,
      y:rect.top+(point.y+TILE/2)*rect.height/VIEW_H
    };
  }

  nativeViewMetrics(){
    const rect=this.canvas.getBoundingClientRect();
    return {
      cameraX:this.cameraX,cameraY:this.cameraY,
      width:VIEW_W,height:VIEW_H,
      battlefieldTop:TOP,
      battlefieldWidth:BATTLEFIELD_VIEW_W,
      battlefieldHeight:BATTLEFIELD_VIEW_H,
      rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height}
    };
  }

  /**
   * 0x47BB9F briefly maximizes the native main window before the saved battle
   * window size is restored. 0x45503F therefore centers the first camera
   * against the maximized client width, not the subsequently restored battle
   * viewport. The Win32 border adjustment brings the 1280-pixel test desktop
   * to the captured 1256-pixel client width.
   */
  nativeInitialBattleCameraWidth():number{
    const screenWidth=window.screen?.availWidth||window.screen?.width
      ||document.documentElement.clientWidth;
    return Math.max(BATTLEFIELD_VIEW_W,screenWidth-24);
  }

  syncNativeViewCamera():void{
    this.cameraX=this.state.memory.readU32(0x004b4254)>>>0;
    this.cameraY=this.state.memory.readU32(0x004b4258)>>>0;
    this.syncNativeBattlefieldCameraFields();
    this.requestDraw();
  }

  nativeHoveredTerrain(){
    const hovered=this.hoveredTerrain;
    if(!hovered)return undefined;
    return {
      ...hovered,
      name:hovered.label,
      tooltip:{...this.nameTooltipState}
    };
  }

  nativeBattleTextState(){
    if(!this.battleText)return undefined;
    return {
      unitId:this.unitId(this.battleText.unit),text:this.battleText.text,
      layout:this.battleTextPanelLayout
        ?{...this.battleTextPanelLayout}:undefined
    };
  }

  nativeMarkEffectDrawHistory(){
    return this.nativeMarkEffectDraws.map(row=>({...row}));
  }

  nativeTargetResourcePresentationState(){
    return this.targetResourcePresentationHistory.map(row=>({
      ...row,frames:row.frames.map(frame=>({...frame}))
    }));
  }

  nativeRangeViewPresentationState(){
    return this.rangeViewPresentationHistory.map(row=>({...row}));
  }

  /**
   * Render the default 0x4049E -> 0x404BD battle-unit information row through
   * the registered native controller. The overlay is rendered once into an
   * offscreen canvas so replaying later host frames cannot consume native RNG
   * or repeat target-selection state changes.
   */
  paintDefaultNativeBattleUnitInformation(
    actor:NativeRecord,preSurface?:Uint8Array
  ):void{
    this.paintNativeBattleUnitInformation(actor,0,0xff,0xff,{
      map:{
        x:actor.bytes[6]!,y:actor.bytes[7]!,width:this.state.width,
        height:this.state.height,terrain:this.state.terrain
      }
    },preSurface);
  }

  paintNativeBattleUnitInformation(
    actor:NativeRecord,mode:number,targetSlot:number,effectId:number,
    dependencies:NativeBattleUnitPanelDependencies,preSurface?:Uint8Array
  ):void{
    const view={bytes:this.battlefieldRangeView.bytes.slice(0,0x54)};
    const targetUnit=this.state.units.find(
      unit=>unit.slot===(targetSlot&0xff)
    );
    const targetRecord:NativeRecord=!targetUnit
      ?{bytes:new Uint8Array(0x24)}
      :{bytes:this.state.memory.bytes.subarray(
        0x004b2c50+(targetUnit.slot&0xff)*0x24-this.state.memory.base,
        0x004b2c50+(targetUnit.slot&0xff)*0x24-this.state.memory.base+0x24
      )};
    const coordinate=nativeProjectBattleViewportCoordinate(
      actor.bytes[6]!|(actor.bytes[7]!<<8),4,2,targetSlot&0xff,view,{
        objectRecord:()=>targetRecord
      }
    );
    this.rangeViewPresentationHistory.push({
      kind:'unit-info',
      unitId:(actor.bytes[0]??0)|((actor.bytes[1]??0)<<8),
      frameCellX:coordinate&255,frameCellY:(coordinate>>>8)&255,
      width:4,height:2,cameraX:this.cameraX,cameraY:this.cameraY,
      sourceX:actor.bytes[6]??255,sourceY:actor.bytes[7]??255
    });
    const x=(coordinate&0xff)*TILE;
    const y=((coordinate>>>8)&0xff)*TILE+NATIVE_BATTLE_VIEW_ORIGIN_Y;
    const width=4*TILE,height=2*TILE;
    if(preSurface&&preSurface.length!==width*height){
      throw new RangeError('Native unit-information pre-surface size mismatch');
    }
    const baseSurface=preSurface
      ?preSurface.slice()
      :this.nativeCanvasIndexRegion(x,y,width,height);
    const originalIndices=baseSurface.slice();
    const liveOriginalPixels=preSurface
      ?undefined
      :this.context.getImageData(x,y,width,height);
    const viewData=new DataView(view.bytes.buffer);
    viewData.setInt32(0x3c,-x,true);
    viewData.setInt32(0x40,-((coordinate>>>8)&0xff)*TILE,true);
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return;
    context.imageSmoothingEnabled=false;
    const palette=this.nativeScenePalette;
    const lookup=this.nativePaletteLookup;
    const displayPalette=this.scenePalette;
    if(!palette||!lookup||!displayPalette)return;
    const color=(index:number):string=>{
      const offset=(index&0xff)*3;
      return `rgb(${(displayPalette[offset]??0)*16},${
        (displayPalette[offset+1]??0)*16
      },${(displayPalette[offset+2]??0)*16
      })`;
    };
    const originalPixels=liveOriginalPixels??(()=>{
      const image=context.createImageData(width,height);
      for(let index=0;index<baseSurface.length;index++){
        const source=(baseSurface[index]??0)*3;
        const offset=index*4;
        image.data[offset]=(displayPalette[source]??0)*16;
        image.data[offset+1]=(displayPalette[source+1]??0)*16;
        image.data[offset+2]=(displayPalette[source+2]??0)*16;
        image.data[offset+3]=255;
      }
      return image;
    })();
    const putIndexed=(
      pixels:Uint8Array,pixelWidth:number,pixelHeight:number,
      destinationX:number,destinationY:number,
      sourceStride=pixelWidth,updateBase=false
    ):void=>{
      const image=context.createImageData(pixelWidth,pixelHeight);
      for(let row=0;row<pixelHeight;row++){
        for(let column=0;column<pixelWidth;column++){
          const index=pixels[row*sourceStride+column]??0;
          if(index===0)continue;
          const offset=(row*pixelWidth+column)*4;
          const paletteOffset=(index&0xff)*3;
          image.data[offset]=(displayPalette[paletteOffset]??0)*16;
          image.data[offset+1]=(displayPalette[paletteOffset+1]??0)*16;
          image.data[offset+2]=(displayPalette[paletteOffset+2]??0)*16;
          image.data[offset+3]=255;
          if(updateBase){
            const base=(destinationY+row)*width+destinationX+column;
            if(base<baseSurface.length)baseSurface[base]=index;
          }
        }
      }
      context.putImageData(image,destinationX,destinationY);
    };
    const paintIndices=(
      surface:Uint8Array,sourceX:number,sourceY:number,
      sourceWidth:number,sourceHeight:number,destinationX=sourceX,
      destinationY=sourceY,widthToDraw=sourceWidth,
      heightToDraw=sourceHeight
    ):void=>{
      const pixels=new Uint8Array(widthToDraw*heightToDraw);
      for(let row=0;row<heightToDraw;row++){
        for(let column=0;column<widthToDraw;column++){
          pixels[row*widthToDraw+column]=surface[
            (sourceY+row)*TILE*4+sourceX+column
          ]??0;
        }
      }
      putIndexed(
        pixels,widthToDraw,heightToDraw,destinationX,destinationY
      );
    };
    let gaugeX=0,gaugeY=0;
    let gaugePatternRows=0;
    let gaugePattern=new Uint8Array(0);
    const glyphTrace:Array<{
      code:number;x:number;y:number;foreground:number;green:number;
      shadow:number;shadowMode:number;
    }>= [];
    const blitTrace:Array<{
      x:number;y:number;width:number;height:number;mode:number;operation:number;
      clip:{x:number;y:number;right:number;bottom:number}|undefined;
      origin:{x:number;y:number};
    }>= [];
    const textTrace:Array<{
      bytes:number[];cursorBefore:number;cursorAfter:number;
    }>= [];
    const updateGlyphIndices=(
      image:HTMLCanvasElement,left:number,top:number,index:number
    ):void=>{
      const source=image.getContext('2d');
      if(!source)return;
      const pixels=source.getImageData(0,0,image.width,image.height).data;
      for(let row=0;row<image.height;row++){
        const targetY=top+row;
        if(targetY<0||targetY>=height)continue;
        for(let column=0;column<image.width;column++){
          const targetX=left+column;
          if(targetX<0||targetX>=width||pixels[(row*image.width+column)*4+3]===0){
            continue;
          }
          baseSurface[targetY*width+targetX]=index&0xff;
        }
      }
    };
    const glyphHost={
      nativePaceAnimatedFrameCount:(count:number)=>
        this.nativePaceTextAnimatedFrames42c540(count),
      drawGlyph:(input:{
        code:number;x:number;y:number;foreground:number;green:number;
        blue:number;shadow:number;shadowMode:number;
      }):number=>{
        glyphTrace.push({
          code:input.code,x:input.x,y:input.y,foreground:input.foreground,
          green:input.green,shadow:input.shadow,shadowMode:input.shadowMode
        });
        const doubleByte=input.code>=0x200;
        // The native 0x4404BD surface retains every glyph color in the indexed
        // backing store, including the actor-name ramps 0x2A/0xAD/0xAC.
        const indexGlyph=true;
        const digitMask=digitGlyphMask(input.code);
        const mask=digitMask
          ?digitMask
          :nativeExpandGlyphMask(
            this.nativeFallbackGlyphMask(input.code,doubleByte),doubleByte
          );
        const foreground=color(input.green||0x12);
        const key=digitMask
          ?`digit:${input.code}`
          :`battle-unit:${doubleByte?'2':'1'}:${input.code}`;
        if(input.shadowMode!==0){
          const rowBytes=doubleByte?2:1;
          const shadowMask=digitMask
            ?mask
            :mask.subarray(NATIVE_GDI_TEXT_METRICS.verticalOffset*rowBytes);
          const shadowImage=this.nativeGlyphMaskImage(
            `shadow:${key}`,
            nativeExpandShadowMask(shadowMask,doubleByte),doubleByte,
            color(input.shadow||0x1f)
          );
          context.drawImage(
            shadowImage,
            input.x*8,input.y
          );
          if(indexGlyph){
            updateGlyphIndices(
              shadowImage,input.x*8,input.y,input.shadow||0x1f
            );
          }
        }
        const glyphImage=digitMask
            ?this.nativeGlyphMaskImage(key,mask,doubleByte,foreground)
            :this.nativeDialogGlyphMaskImage(
              key,mask,doubleByte,foreground,NATIVE_GDI_TEXT_METRICS
            );
        context.drawImage(
          glyphImage,
          input.x*8,input.y
        );
        if(indexGlyph){
          updateGlyphIndices(glyphImage,input.x*8,input.y,input.green||0x12);
        }
        return 0;
      }
    };
    const text=createNativeTextState();
    const textData=new DataView(text.bytes.buffer);
    textData.setInt32(0x0c,0,true);
    textData.setInt32(0x10,Math.trunc(width/8)-1,true);
    textData.setInt32(0x14,0,true);
    textData.setInt32(0x18,height-1,true);
    const drawing={
      currentSurface:0,deferred:false,
      surfaceWidth:[width],surfaceHeight:[height],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const surfaceState={
      currentSurface:0,strides:[width],
      originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:width-1,bottom:height-1}],
      drawModes:[7],drawValues:[0],drawParametersA:[0],drawParametersB:[0],
      dither:new Uint8Array(16),surfaceWidth:[width],surfaceHeight:[height],
      drawMode:0
    };
    const graphics={
      count:1,current:0,handles:[0],width:[width],height:[height],
      flip:[0],bases:[0],baseAddress:0
    };
    const bounds={left:[0],top:[0],right:[width-1],bottom:[height-1]};
    const scratch=new Uint8Array(0x6900);
    const unitId=new DataView(
      actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
    ).getUint32(0,true);
    const unit=this.state.units.find(candidate=>
      this.unitId(candidate)===unitId
    );
    const host={
      characterRecord:(index:number):NativeRecord=>{
        const offset=NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE
          -this.state.memory.base;
        return {bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      },
      actorTableRecord:(movementType:number):NativeRecord=>{
        const offset=0x004ae4e0+movementType*0x3c-this.state.memory.base;
        return {bytes:this.state.memory.bytes.subarray(offset,offset+0x3c)};
      },
      weatherRecord:(index:number):NativeRecord=>{
        const offset=0x004a1140+(index&0xff)*0x19-this.state.memory.base;
        return {bytes:this.state.memory.bytes.subarray(offset,offset+0x19)};
      },
      effectRecord:(index:number):NativeRecord=>{
        const offset=0x004af4c0+(index&0xff)*0x46-this.state.memory.base;
        return {bytes:this.state.memory.bytes.subarray(offset,offset+0x46)};
      },
      effectName:nativeBattleEffectTypeName,
      weatherName:nativeBattleWeatherTypeName,
      className:(classId:number):Uint8Array=>{
        const row=nativeClassNames.rows.find(item=>item.classId===classId);
        return Uint8Array.from(
          row?.rawHex.match(/../g)??[],value=>Number.parseInt(value,16)
        );
      },
      terrainName:(terrain:number):Uint8Array=>
        nativeEncodeGbkText(terrainNames[terrain]??String(terrain)),
      objectRecord:(_objectId:number):NativeRecord=>targetRecord,
      resource:(offset:number):Uint8Array=>{
        if(offset===0x6900)return scratch;
        const asset=nativeTargetResourceIcons.resources.find(
          row=>(row as {offset?:number}).offset===offset
        );
        return asset?decodeBase64Bytes(asset.base64):new Uint8Array(offset);
      },
      beginLayer:()=>{},endLayer:()=>{},
      palette,lookup,
      alternateView:()=>false,
      viewWidth:()=>width,
      viewHeight:()=>height,
      setInk:()=>{},
      blit:(
        screenX:number,screenY:number,blitWidth:number,blitHeight:number,
        source:Uint8Array
      )=>{
        // 0x451913 calls the registered 0x47E09B pipeline. In particular, a
        // non-mode-7 surface expands packed four-bit source pixels before an
        // operation-4 blit and treats (source & 0xF)===0 as transparent.
        // Copying every nonzero byte skipped that native draw-mode contract and
        // was visible in the second 0x441488 mode-1 target row icons.
        blitTrace.push({
          x:screenX,y:screenY,width:blitWidth,height:blitHeight,
          mode:surfaceState.drawModes[0]??0,
          operation:surfaceState.drawValues[0]??0,
          clip:surfaceState.clipRects[0]?{...surfaceState.clipRects[0]}:undefined,
          origin:{x:surfaceState.originX[0]??0,y:surfaceState.originY[0]??0}
        });
        nativeBlitSurface(
          {...surfaceState,clipRects:[{
            x:0,y:0,right:width-1,bottom:height-1
          }]},screenX,screenY,blitWidth,blitHeight,source,{
            surfaceBytes:()=>baseSurface,
            surfaceOffset:(_index,pixelX:number,pixelY:number)=>
              pixelY*width+pixelX,
            flush:(_index,flushX,flushY,flushWidth,flushHeight)=>
              paintIndices(
                baseSurface,flushX,flushY,flushWidth,flushHeight,
                flushX,flushY,flushWidth,flushHeight
              )
          }
        );
      },
      surfaceBytes:()=>baseSurface,
      surfaceOffset:(_index:number,left:number,top:number)=>top*width+left,
      flush:(
        _index:number,left:number,top:number,flushWidth:number,
        flushHeight:number
      )=>{
        paintIndices(
          baseSurface,left,top,flushWidth,flushHeight,
          left,top,flushWidth,flushHeight
        );
      },
      readByte:(address:number)=>baseSurface[address]??0,
      writeByte:(address:number,value:number)=>{
        if(address<baseSurface.length)baseSurface[address]=value&0xff;
      },
      maximum:(kind:0|1):number=>
        !unit?1:kind===0?this.unitMaximumHp(unit):this.unitMaximumMp(unit),
      beginDrawing:()=>{},clearGauge:(
        left:number,top:number,clearWidth:number,clearHeight:number
      )=>{
        gaugeX=left;gaugeY=top;
        nativeSetSurfaceDrawParameters(drawing,0,0x1f,0);
        for(let row=0;row<clearHeight;row++){
          const destinationY=top+row;
          if(destinationY<0||destinationY>=height)continue;
          for(let column=0;column<clearWidth;column++){
            const destinationX=left+column;
            if(destinationX<0||destinationX>=width)continue;
            baseSurface[destinationY*width+destinationX]=0x1f;
          }
        }
        context.fillStyle=color(0x1f);
        context.fillRect(left,top,clearWidth,clearHeight);
      },
      drawIcon:(offset:number)=>{
        const asset=nativeTargetResourceIcons.resources.find(
          row=>(row as {offset?:number}).offset===offset
        ) as {width:number;height:number;base64:string}|undefined;
        if(!asset)return;
        gaugePatternRows=asset.height;
        gaugePattern=new Uint8Array(decodeBase64Bytes(asset.base64));
      },
      drawBar:(
        left:number,top:number,right:number,bottom:number
      )=>{
        if(gaugePatternRows<=0||gaugePattern.length<gaugePatternRows*8)return;
        nativeFillSurfacePattern({
          currentSurface:0,
          clipRects:[{x:0,y:0,right:width-1,bottom:height-1}],
          strides:[width],
          drawModes:[drawing.drawModes[0]??0],
          drawValues:[drawing.drawValues[0]??0],
          patternRows:gaugePatternRows,pattern:gaugePattern
        },{x:left,y:top,right,bottom},{
          surfaceBytes:()=>baseSurface,
          surfaceOffset:(_index:number,pixelX:number,pixelY:number)=>
            pixelY*width+pixelX,
          flush:(_index:number,flushX:number,flushY:number,
            flushWidth:number,flushHeight:number)=>{
            paintIndices(
              baseSurface,flushX,flushY,flushWidth,flushHeight,
              flushX,flushY,flushWidth,flushHeight
            );
          }
        });
      },
      endDrawing:()=>{},moveText:(left:number,top:number)=>{
        nativeTextMoveToXY(text,left,top);
        gaugeX=left*8;gaugeY=top+8;
      },
      drawText:(name:Uint8Array)=>{
        const cursorBefore=new DataView(
          text.bytes.buffer,text.bytes.byteOffset,text.bytes.byteLength
        ).getInt32(4,true);
        nativeProcessTextString(text,name,glyphHost);
        textTrace.push({
          bytes:Array.from(name),cursorBefore,
          cursorAfter:new DataView(
            text.bytes.buffer,text.bytes.byteOffset,text.bytes.byteLength
          ).getInt32(4,true)
        });
      },
      nativePaceAnimatedFrameCount:(count:number)=>
        this.nativePaceTextAnimatedFrames42c540(count),
      drawGlyph:glyphHost.drawGlyph
    };
    const surface={state:surfaceState,drawing,graphics,bounds,
      frame:{depth:0}};
    if((mode&0xff)===0&&(targetSlot&0xff)===0xff&&(effectId&0xff)===0xff){
      nativePaintDefaultBattleUnitInformation(
        actor,view,text,surface,dependencies,host
      );
    }else{
      nativePaintBattleUnitInformation(
        actor,mode,targetSlot,effectId,view,text,surface,dependencies,host
      );
    }
    // 0x4404BD ends with 0x453E81(view, 1). The renderer intentionally gives
    // the row controller a bounded view copy, so materialize that native
    // pending flag back into the live 0x4B4250 record. Without this write the
    // empty-cell branch of 0x44E1D3 observes 0x453E97==0 and cannot clear the
    // row through 0x453E32.
    this.battlefieldRangeView.bytes.set(
      view.bytes.subarray(0x50,0x54),0x50
    );
    // 0x4404BD ends with 0x453E81(view, 1); it does not refresh the pending
    // cursor cell. That 0x453E32/0x45218F transaction belongs to the outer
    // 0x4541A9 hover loop and runs before this row call. Replaying it here
    // overwrites the actor name, gauges and icons that the row just painted.
    let changedPixels=0;
    const rendered=context.getImageData(0,0,width,height);
    let paintedPixels=0;
    for(let index=0;index<width*height;index++){
      const offset=index*4;
      if(rendered.data[offset+3]!==0)paintedPixels++;
      if(
        rendered.data[offset]!==originalPixels.data[offset]
        ||rendered.data[offset+1]!==originalPixels.data[offset+1]
        ||rendered.data[offset+2]!==originalPixels.data[offset+2]
      )changedPixels++;
    }
    this.nativeBattleUnitInformationOverlay={
      x,y,image:canvas,changedPixels,paintedPixels,
      indices:baseSurface.slice(),originalIndices,glyphTrace,textTrace,blitTrace
    };
    this.requestDraw();
  }

  nativeBattleUnitInformationState(){
    const overlay=this.nativeBattleUnitInformationOverlay;
    if(!overlay)return undefined;
    return {
      x:overlay.x,y:overlay.y,
      width:overlay.image.width,height:overlay.image.height,
      changedPixels:overlay.changedPixels,
      paintedPixels:overlay.paintedPixels,
      glyphTrace:overlay.glyphTrace.map(glyph=>({...glyph})),
      textTrace:overlay.textTrace.map(row=>({...row,bytes:[...row.bytes]}))
    };
  }

  clearNativeBattleUnitInformationOverlay():void{
    const hadOverlay=Boolean(this.nativeBattleUnitInformationOverlay);
    this.nativeBattleUnitInformationOverlay=undefined;
    // 0x449CAE flushes the pending range-view transaction before starting the
    // side loop. Keep the renderer's live view record in sync with that write;
    // otherwise the next host copy restores the stale pending flag into memory.
    this.battlefieldRangeView.bytes[0x50]=0;
    this.commitNativeBattleViewRecord();
    if(hadOverlay)this.requestDraw();
  }

  async showBattleText(unit:S00UnitView,text:string,ticks=24){
    this.battleText={unit,text};
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),ticks));
    if(this.battleText?.unit===unit&&this.battleText.text===text)this.battleText=undefined;
    this.draw();
  }

  /**
   * Host paint sink for the 0x42F433 three-line battle message. Geometry is
   * derived from the native byte-length and runtime-mode branches; the message
   * bytes and call ownership remain in the registered 0x42F699 path.
   */
  showNativeBattleHint(textBytes:Uint8Array):void{
    const terminator=textBytes.indexOf(0);
    const bytes=terminator<0?textBytes:textBytes.subarray(0,terminator);
    if(bytes.length===0)return;
    const halfLength=(bytes.length%2===0)
      ?bytes.length>>1:(bytes.length>>1)+1;
    const remainder=halfLength%3;
    const columns=remainder===0
      ?Math.max(3,Math.trunc(halfLength/3)+1)
      :remainder===1
        ?Math.max(3,Math.trunc(halfLength/3)+1)
        :Math.max(3,Math.trunc(halfLength/3)+2);
    const runtimeBattle=this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3;
    const centerX=runtimeBattle
      ?Math.trunc(this.state.width*TILE/2):0x140;
    const bottomY=runtimeBattle
      ?Math.trunc(this.state.height*TILE/2)-0x30:0xa0;
    const panelWidth=columns*0x30;
    this.nativeBattleHint={
      text:new TextDecoder('gbk').decode(bytes),
      left:(centerX-(panelWidth>>1))>>>0,bottomY,panelWidth,columns
    };
    this.nativeBattleHintHistory.push(this.nativeBattleHint.text);
    if(this.nativeBattleHintHistory.length>64)this.nativeBattleHintHistory.shift();
    this.draw();
  }

  nativeBattleHintState(){
    return this.nativeBattleHint?{...this.nativeBattleHint}:undefined;
  }

  nativeBattleHintHistoryState():readonly string[]{
    return [...this.nativeBattleHintHistory];
  }

  nativeEquipmentGrowthState(){
    return this.nativeEquipmentGrowthTrace
      ?{...this.nativeEquipmentGrowthTrace}:undefined;
  }

  /** Canvas host for the registered 0x4083EF equipment-growth panel. */
  async showNativeEquipmentGrowth(unitIndex:number,slot:number):Promise<void>{
    const memory=this.state.memory;
    const itemBase=0x004a1140;
    const itemSize=0x19;
    const equipmentRecords=Array.from({length:0x100},(_,itemId)=>({
      bytes:memory.bytes.subarray(
        itemBase+itemId*itemSize-memory.base,
        itemBase+(itemId+1)*itemSize-memory.base
      )
    }));
    if(this.nativeEquipmentGrowthTimer!==undefined){
      window.clearTimeout(this.nativeEquipmentGrowthTimer);
    }
    const trace:NonNullable<typeof this.nativeEquipmentGrowthTrace>={
      unitIndex,slot,message:slot===0?'武器等级上升！':'护具等级上升！'
    };
    this.nativeEquipmentGrowthTrace=trace;
    const unitBytes=memory.bytes.subarray(
      NATIVE_CHARACTER_BASE+unitIndex*NATIVE_CHARACTER_SIZE-memory.base,
      NATIVE_CHARACTER_BASE+(unitIndex+1)*NATIVE_CHARACTER_SIZE-memory.base
    );
    const itemId=unitBytes[0x2e+slot*3]??0xff;
    const itemRecord=equipmentRecords[itemId];
    const iconIndex=itemRecord?nativeItemIconAssetIndex(itemRecord)+1:undefined;
    trace.iconIndex=iconIndex;
    const iconUrl=iconIndex===undefined
      ?undefined
      :`/assets/ui/dll/itemicon/${
        String(iconIndex).padStart(4,'0')
      }.png`;
    let icon=iconUrl?this.nativeItemIcons.get(iconUrl):undefined;
    if(iconUrl&&!icon){
      try{
        icon=await loadImage(iconUrl);
        this.nativeItemIcons.set(iconUrl,icon);
      }catch{}
    }
    nativePresentEquipmentGrowth4083ef(unitIndex,slot,{
      unitRecord:index=>({bytes:memory.bytes.subarray(
        NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE-memory.base,
        NATIVE_CHARACTER_BASE+(index+1)*NATIVE_CHARACTER_SIZE-memory.base
      )}),
      equipmentRecords,
      runtimeMode:{bytes:memory.bytes.subarray(
        NATIVE_RUNTIME_MODE_BASE-memory.base,
        NATIVE_RUNTIME_MODE_BASE-memory.base+1
      )},
      dialog:{bytes:this.battlefieldRangeView.bytes},
      text:createNativeTextState(),
      call:(address,...args)=>{
        if(address==='4735bb'){
          this.context.fillStyle='#000000';
          this.context.fillRect(
            Number(args[0])>>>0,Number(args[1])|0,0xf0,0x60
          );
        }
        if(address==='47e09b'&&icon){
          this.context.imageSmoothingEnabled=false;
          this.context.drawImage(
            icon,Number(args[0])|0,Number(args[1])|0,0x20,0x20
          );
          trace.iconPainted=true;
        }
        return 0;
      },
      drawText:(bytes,x,y,color)=>{
        const end=bytes.indexOf(0);
        const text=new TextDecoder('gbk').decode(
          end<0?bytes:bytes.subarray(0,end)
        );
        this.drawNativeFontText(
          text,x*8,y,
          {color:this.nativeScenePaletteColor(color),glyphSource:'game'}
        );
      },
      drawNumber:(value,x,y,color)=>this.drawNativeFontText(
        String(value),x*8,y,
        {color:this.nativeScenePaletteColor(color),glyphSource:'game'}
      )
    });
    this.nativeEquipmentGrowthTimer=window.setTimeout(()=>{
      this.nativeEquipmentGrowthTimer=undefined;
      this.draw();
    },0x28*NATIVE_TICK_MS);
  }

  dismissNativeBattleHint():void{
    if(!this.nativeBattleHint)return;
    this.nativeBattleHint=undefined;
    this.draw();
  }

  async showNativeBattleText(unit:S00UnitView,text:string){
    this.battleText={unit,text};
    this.draw();
    await new Promise<void>(resolve=>{
      if(this.autoAdvanceNativeBattleText){
        resolve();
        return;
      }
      this.pendingBattleTextAdvance=()=>{
        this.pendingBattleTextAdvance=undefined;
        resolve();
      };
    });
    if(this.battleText?.unit===unit&&this.battleText.text===text){
      this.battleText=undefined;
    }
    this.draw();
  }

  async showDamageText(
    unit:S00UnitView,hpDamage:number,mpDamage:number,
    currentHp=this.unitHp(unit),currentMp=this.unitMp(unit),
    holdTicks=4
  ){
    if(hpDamage===0&&mpDamage===0)return;
    const frames=nativeDamageDisplayFrames(currentHp,currentMp,hpDamage,mpDamage);
    for(const frame of frames){
      this.battleText={unit,text:`HP ${frame.hp}   MP ${frame.mp}`};
      this.draw();
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    // 0x450984 ends with 4 or 8 native ticks depending on its final
    // parameter. 0x405889 passes that value through, and 0x44DF61 always
    // requests the eight-tick branch.
    await waitUntil(nativeDeadline(
      performance.now(),Math.max(0,Math.trunc(holdTicks))
    ));
    if(this.battleText?.unit===unit)this.battleText=undefined;
    this.completeNativeDamagePanel();
  }

  /**
   * Tail of 0x450984: 0x45461C clears the viewport hover pair and redraws its
   * previous region; 0x453E32 then consumes the pending 4x3 information row.
   * One full native surface draw removes both transient layers on Canvas.
   */
  completeNativeDamagePanel():void{
    nativeClearStrategyCursor({
      record:this.battlefieldRangeView.bytes,
      applyMove:()=>{},
      flushCursor:()=>{}
    });
    this.battleHoverCellState.cache[0]=0xff;
    this.battleHoverCellState.cache[1]=0xff;
    this.state.memory.writeU8(0x004b4248,0xff);
    this.state.memory.writeU8(0x004b4249,0xff);
    this.clearNativeBattleUnitInformationOverlay();
    this.draw();
  }

  async showNativeTargetResource(
    unit:S00UnitView,
    input:{
      branch:'detail'|'compact';
      hpChange:number;mpChange:number;statusChange:number;
      itemGrowth0:number;itemGrowth1:number;
      finalFlag:number;zeroMode:number;
      currentHp:number;currentMp:number;currentStatus:number;
      frameCellX:number;frameCellY:number;objectSelector?:number;
    }
  ):Promise<boolean>{
    if(
      (input.hpChange|0)===0&&(input.mpChange|0)===0
      &&(input.statusChange>>>0)===0
      &&(input.itemGrowth0>>>0)===0&&(input.itemGrowth1>>>0)===0
    )return false;
    // 0x450984 owns a fresh 4x2/4x3 transient. Consume any hover/unit-info
    // row before capturing the pre-dark frame; otherwise the stale row is
    // baked into the restoration surface and appears over the result panel.
    this.clearNativeBattleUnitInformationOverlay();
    const detail=input.branch==='detail';
    const frameHeight:2|3=detail?3:2;
    const targetCoordinate=nativeProjectBattleViewportCoordinate(
      this.unitX(unit)|(this.unitY(unit)<<8),4,frameHeight,
      input.objectSelector??unit.slot,
      {bytes:this.battlefieldRangeView.bytes},{
        objectRecord:id=>({bytes:this.state.memory.bytes.subarray(
          0x004b2c50+(id&0xff)*0x24-this.state.memory.base,
          0x004b2c50+(id&0xff)*0x24-this.state.memory.base+0x24
        )})
      }
    );
    const frameCellX=targetCoordinate&255;
    const frameCellY=(targetCoordinate>>>8)&255;
    // 0x450036 calls 0x453C17 with 4x3 cells; the inline 0x450984 compact
    // branch calls it with 4x2 cells. Those four bytes remain in the live
    // range view and are serialized with battle state.
    this.battlefieldRangeView.bytes[0x44]=frameCellX;
    this.battlefieldRangeView.bytes[0x45]=frameCellY;
    this.battlefieldRangeView.bytes[0x46]=4;
    this.battlefieldRangeView.bytes[0x47]=frameHeight;
    nativeSetBattleViewPending(this.nativeBattlefieldViewState(),true);
    this.commitNativeBattleViewRecord();
    this.rangeViewPresentationHistory.push({
      kind:'target-resource',unitId:this.unitId(unit),
      frameCellX,frameCellY,
      width:4,height:frameHeight,cameraX:this.cameraX,cameraY:this.cameraY,
      sourceX:this.unitX(unit),sourceY:this.unitY(unit)
    });

    const characterOffset=NATIVE_CHARACTER_BASE
      +this.unitId(unit)*NATIVE_CHARACTER_SIZE-this.state.memory.base;
    const character={bytes:this.state.memory.bytes.subarray(
      characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
    )};
    const prepared=detail
      ?nativePrepareBattleUnitDetailValues450036(
        character,input.hpChange,input.mpChange,input.statusChange,
        input.itemGrowth0,input.itemGrowth1
      )
      :undefined;
    const statusChange=prepared?.statusChange??0;
    const itemGrowth0=prepared?.itemGrowth0??0;
    const itemGrowth1=prepared?.itemGrowth1??0;
    const animateValues=detail
      ?(input.hpChange!==0||input.mpChange!==0||statusChange!==0)
      :(input.hpChange!==0||input.mpChange!==0);
    const itemFrames=detail&&(itemGrowth0!==0||itemGrowth1!==0)?4:0;
    const finalWait=input.finalFlag!==0?8:4;
    const frames=detail
      ?nativeBattleUnitDetailDisplayFrames450036(
        input.currentHp,input.currentMp,input.currentStatus,
        input.hpChange,input.mpChange,statusChange
      )
      :nativeDamageDisplayFrames(
        input.currentHp,input.currentMp,input.hpChange,input.mpChange
      ).map(frame=>({...frame,status:0}));
    this.targetResourcePresentationHistory.push({
      unitId:this.unitId(unit),branch:input.branch,frames,
      itemFrames,finalWait,
      currentStatus:prepared?.statusChange!==undefined
        ?input.currentStatus+prepared.statusChange
        :input.currentStatus,
      frameCellX,frameCellY,
      objectSelector:(input.objectSelector??unit.slot)&0xff,
      cameraX:this.cameraX,cameraY:this.cameraY,
      viewportWidth:new DataView(this.battlefieldRangeView.bytes.buffer)
        .getUint32(0x14,true),
      viewportHeight:new DataView(this.battlefieldRangeView.bytes.buffer)
        .getUint32(0x18,true)
    });

    const classRow=nativeClassNames.rows.find(
      row=>row.classId===this.unitClassId(unit)
    );
    const classBytes=classRow
      ?Uint8Array.from(classRow.rawHex.match(/../g)??[],
        value=>Number.parseInt(value,16))
      :new Uint8Array();
    const className=classBytes.length
      ?new TextDecoder('gbk').decode(classBytes)
      :String(this.unitClassId(unit));
    const frameX=BATTLEFIELD_X+frameCellX*TILE;
    const frameY=MAP_TOP+frameCellY*TILE;
    const captureWidth=4*TILE,captureHeight=frameHeight*TILE;
    const hoverX=this.battlefieldRangeView.bytes[0x54];
    const hoverY=this.battlefieldRangeView.bytes[0x55];
    const animationPhase=this.state.memory.readU8(0x004b3d0d);
    this.battlefieldRangeView.bytes[0x54]=0xff;
    this.battlefieldRangeView.bytes[0x55]=0xff;
    this.state.memory.writeU8(0x004b3d0d,0);
    this.draw();
    const cleanPreDarkFrame=this.context.getImageData(
      frameX,frameY,captureWidth,captureHeight
    );
    this.state.memory.writeU8(0x004b3d0d,1);
    this.draw();
    const cleanPreDarkFramePhase1=this.context.getImageData(
      frameX,frameY,captureWidth,captureHeight
    );
    this.battlefieldRangeView.bytes[0x54]=hoverX;
    this.battlefieldRangeView.bytes[0x55]=hoverY;
    this.state.memory.writeU8(0x004b3d0d,0);
    this.draw();
    const preDarkFrame=this.context.getImageData(
      frameX,frameY,captureWidth,captureHeight
    );
    this.state.memory.writeU8(0x004b3d0d,1);
    this.draw();
    const preDarkFramePhase1=this.context.getImageData(
      frameX,frameY,captureWidth,captureHeight
    );
    this.state.memory.writeU8(0x004b3d0d,animationPhase);
    this.draw();
    this.state.memory.writeU8(0x004b3d0d,0);
    this.draw();
    this.darkenNativeTargetFrame(
      frameX,frameY,captureWidth,captureHeight
    );
    const darkenedFrame=this.context.getImageData(
      frameX,frameY,captureWidth,captureHeight
    );
    this.state.memory.writeU8(0x004b3d0d,animationPhase);
    const classByte5=this.unitRecord(unit).bytes[5]??0xff;
    const normalizedSide=classByte5<4?classByte5:0;
    const shadowPaletteIndex=detail
      ?0x2a:normalizedSide===1?0xad:normalizedSide===2||normalizedSide===3
        ?0xac:0x1f;
    const overlay=this.nativeTargetResourceOverlay={
      unit,branch:input.branch,frameHeight,className,frames,frameIndex:0,
      itemGrowth0,itemGrowth1,
      phase:'static' as 'static'|'values'|'items',
      itemFrameOffset:0,
      itemValue0:this.unitEquipmentSlots(unit)[0]?.byte2??0xff,
      itemValue1:this.unitEquipmentSlots(unit)[1]?.byte2??0xff,
      frameCellX,frameCellY,
      cleanPreDarkFrame,cleanPreDarkFramePhase1,
      preDarkFrame,preDarkFramePhase1,darkenedFrame,
      shadowPaletteIndex,animationPhaseOverride:0
    };
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),1));
    if(animateValues){
      overlay.phase='values';
      for(let index=0;index<frames.length;index++){
        overlay.animationPhaseOverride=index%2===1?1:0;
        overlay.frameIndex=index;
        this.draw();
        await waitUntil(nativeDeadline(performance.now(),1));
      }
      if(detail)await waitUntil(nativeDeadline(performance.now(),4));
    }
    if(itemFrames!==0){
      overlay.phase='items';
      for(let index=0;index<itemFrames;index++){
        overlay.animationPhaseOverride=index%2===1?1:0;
        overlay.itemFrameOffset=index+1;
        this.draw();
        await waitUntil(nativeDeadline(performance.now(),1));
      }
    }
    await waitUntil(nativeDeadline(performance.now(),finalWait));
    overlay.itemFrameOffset=0;
    if(this.nativeTargetResourceOverlay===overlay){
      this.nativeTargetResourceOverlay=undefined;
    }
    this.completeNativeDamagePanel();
    return true;
  }

  private async presentStoryActorFrames(actor:StoryActorSprite):Promise<void>{
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    if(!palette||!lookup){
      this.context.drawImage(actor.image,actor.x,actor.y);
      return;
    }
    const source=new Uint8Array(0x40*0x50);
    for(let index=0;index<source.length;index++){
      const value=actor.portraitIndices[index]??-1;
      source[index]=value<0?0:value;
    }
    const captured=new Uint8Array(0x40*0x50);
    const work=new Uint8Array(0x40*0x50);
    const surface=new Uint8Array(VIEW_W*VIEW_H);
    surface.set(this.nativeCanvasIndexRegion(0,0,VIEW_W,VIEW_H));
    const surfaceState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:VIEW_W-1,bottom:VIEW_H-1}],
      drawModes:[7],drawValues:[0],strides:[VIEW_W]
    };
    const surfaceHost={
      surfaceBytes:()=>surface,
      surfaceOffset:(_index:number,x:number,y:number)=>y*VIEW_W+x,
      flush:(
        _surface:number,x:number,y:number,width:number,height:number
      )=>this.drawNativeIndexedSurfaceRectangle(
        surface,VIEW_W,x,y,width,height
      )
    };
    const portraitOffset=NATIVE_STORY_PORTRAIT_RESOURCE_OFFSETS[
      actor.slot
    ]!>>>0;
    const captureOffset=NATIVE_STORY_CAPTURE_RESOURCE_OFFSETS[
      actor.slot
    ]!>>>0;
    const memory=this.state.memory;
    const commonOffset=0x004b0770-memory.base;
    await nativePresentStoryPortrait(
      nativeStoryActorRecords(memory),0,actor.slot,1,1,{
        portraitResourceOffsets:NATIVE_STORY_PORTRAIT_RESOURCE_OFFSETS,
        surfaceResourceOffsets:NATIVE_STORY_CAPTURE_RESOURCE_OFFSETS,
        frame:{depth:0},palette,lookup,
        beginPresentation:()=>{},endPresentation:()=>{},
        characterRecord:unitId=>{
          const offset=NATIVE_CHARACTER_BASE
            +unitId*NATIVE_CHARACTER_SIZE-memory.base;
          return {bytes:memory.bytes.subarray(
            offset,offset+NATIVE_CHARACTER_SIZE
          )};
        },
        commonRecord:{bytes:memory.bytes.subarray(
          commonOffset,commonOffset+0x2a8
        )},
        call:()=>0,
        waitTicks:ticks=>waitUntil(nativeDeadline(performance.now(),ticks)),
        loadResource:offset=>
          offset===0x20800?work
            :offset===portraitOffset?source
            :offset===captureOffset?captured
            :(()=>{throw new RangeError(
              `Unknown story portrait resource ${offset.toString(16)}`
            );})(),
        blitSurface:()=>({state:surfaceState,host:surfaceHost}),
        readSurface:()=>({state:surfaceState,host:{
          surfaceBytes:()=>surface,
          surfaceOffset:(_index:number,x:number,y:number)=>y*VIEW_W+x
        }})
      }
    );
  }

  async setStoryActor(
    slot:number,unitId:number,portraitIndex:number,x:number,y:number,
    animate:boolean
  ):Promise<boolean>{
    const image=this.portraitImage(portraitIndex);
    if(!image)return false;
    const portrait=this.nativeStoryActorIndices(image);
    this.draw();
    const backgroundIndices=this.nativeCanvasIndexRegion(x,y,0x40,0x50);
    const actor={
      slot,unitId,x,y,image,
      portraitIndices:portrait?.indices??new Int16Array(0x40*0x50),
      backgroundIndices
    };
    if(!animate){
      this.storyActors.set(slot,actor);
      this.draw();
    }else{
      await this.presentStoryActorFrames(actor);
      this.storyActors.set(slot,actor);
    }
    return true;
  }

  storyActorPalette():ArrayLike<number>{
    return this.nativeScenePalette??new Uint8Array(0);
  }

  clearStoryPresentation(){
    this.pendingStoryTextAdvance?.();
    this.storyActors.clear();
    this.storyTextLines=[];
    this.storyTextRows=[];
    this.storyTextCursorY=0x170;
    this.storyTextBackdrop=undefined;
    this.storyTextPanelIndices=undefined;
    this.storyTextHistoryRestorePending=true;
    this.draw();
  }

  async dismissStoryActor(unitId:number):Promise<boolean>{
    const slot=nativeStoryActorRecords(this.state.memory)
      .findIndex(record=>{
        const value=record.bytes[0]!|(record.bytes[1]!<<8)
          |(record.bytes[2]!<<16)|(record.bytes[3]!<<24);
        return (value>>>0)===(unitId&0xffff);
      });
    const actor=this.storyActors.get(slot);
    if(slot<0||!actor)return true;
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    if(!palette||!lookup)return false;

    const source=new Uint8Array(0x40*0x50);
    for(let index=0;index<source.length;index++){
      const value=actor.portraitIndices[index]??-1;
      source[index]=value<0?0:value;
    }
    const captured=actor.backgroundIndices;
    const work=new Uint8Array(0x40*0x50);
    const surface=new Uint8Array(VIEW_W*VIEW_H);
    surface.set(this.nativeCanvasIndexRegion(0,0,VIEW_W,VIEW_H));
    const destinationX=Math.trunc(actor.x);
    const destinationY=Math.trunc(actor.y);
    for(let y=0;y<0x50;y++){
      const targetY=destinationY+y;
      if(targetY<0||targetY>=VIEW_H)continue;
      const targetX=Math.max(0,destinationX);
      const sourceX=targetX-destinationX;
      const width=Math.min(0x40-sourceX,VIEW_W-targetX);
      if(width<=0)continue;
      surface.set(
        captured.subarray(y*0x40+sourceX,y*0x40+sourceX+width),
        targetY*VIEW_W+targetX
      );
    }
    const portraitOffset=NATIVE_STORY_PORTRAIT_RESOURCE_OFFSETS[slot]!>>>0;
    const captureOffset=NATIVE_STORY_CAPTURE_RESOURCE_OFFSETS[slot]!>>>0;
    const surfaceState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:VIEW_W-1,bottom:VIEW_H-1}],
      drawModes:[7],drawValues:[0],strides:[VIEW_W]
    };
    const surfaceHost={
      surfaceBytes:()=>surface,
      surfaceOffset:(_index:number,x:number,y:number)=>y*VIEW_W+x,
      flush:(
        _surface:number,x:number,y:number,width:number,height:number
      )=>this.drawNativeIndexedSurfaceRectangle(
        surface,VIEW_W,x,y,width,height
      )
    };
    await nativeDismissStoryPortrait433070(
      nativeStoryActorRecords(this.state.memory),unitId,{
        portraitResourceOffsets:NATIVE_STORY_PORTRAIT_RESOURCE_OFFSETS,
        frameResourceOffsets:NATIVE_STORY_CAPTURE_RESOURCE_OFFSETS,
        frame:{depth:0},palette,lookup,
        loadResource:offset=>
          offset===0x20800?work
            :offset===portraitOffset?source
            :offset===captureOffset?captured
            :(()=>{throw new RangeError(
              `Unknown story portrait resource ${offset.toString(16)}`
            );})(),
        blitSurface:()=>({state:surfaceState,host:surfaceHost}),
        readSurface:()=>({state:surfaceState,host:{
          surfaceBytes:()=>surface,
          surfaceOffset:(_index:number,x:number,y:number)=>y*VIEW_W+x
        }}),
        beginPresentation:()=>{},endPresentation:()=>{},
        waitTicks:ticks=>waitUntil(nativeDeadline(performance.now(),ticks))
      }
    );
    this.storyActors.delete(slot);
    return true;
  }

  async animateStoryActor(steps:Array<{slot:number;x:number;y:number}>):Promise<boolean>{
    if(!steps.length)return false;
    for(const step of steps){
      const actor=this.storyActors.get(step.slot);
      if(!actor)continue;
      this.storyActors.delete(actor.slot);
      this.draw();
      const background=this.nativeCanvasIndexRegion(
        step.x,step.y,0x40,0x50
      );
      actor.x=step.x;
      actor.y=step.y;
      actor.backgroundIndices=background;
      await this.presentStoryActorFrames(actor);
      this.storyActors.set(actor.slot,actor);
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    return true;
  }

  async showStoryText(
    text:string,first:number,second:number
  ):Promise<void>{
    if(this.storyTextHistoryRestorePending){
      await this.presentStoryTextHistoryRestore();
    }
    // 0x4327EF advances +0x64 before testing the second-argument clear and
    // the 0x1B7 history boundary. The previous host inserted a blank row,
    // which lost the real cursor and made overflow clearing unreachable.
    if(second!==0)this.storyTextCursorY+=0x18;
    if(
      first===0
      ||(second!==0&&this.storyTextCursorY>0x1b7)
    ){
      this.storyTextLines=[];
      this.storyTextRows=[];
      this.storyTextCursorY=0x170;
    }
    const lines=text.split(/\r?\n/);
    // A terminal newline is consumed with the final run but does not create
    // an extra row in native 0x4327EF.
    if(lines.at(-1)==='')lines.pop();
    for(const line of lines){
      this.storyTextLines.push(line);
      this.storyTextRows.push(this.storyTextCursorY);
      this.storyTextCursorY+=0x18;
    }
    if(lines.length)this.storyTextCursorY-=0x18;
    this.draw();
  }

  /** Original 0x42C646 pacing: a main-window mouse action ends the wait. */
  async paceStoryText(ticks:number):Promise<void>{
    const count=Math.max(0,ticks|0);
    if(count===0)return;
    await new Promise<void>(resolve=>{
      let settled=false;
      let timer:ReturnType<typeof setTimeout>;
      const finish=()=>{
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        this.pendingStoryTextAdvance=undefined;
        resolve();
      };
      this.pendingStoryTextAdvance=finish;
      timer=setTimeout(
        finish,
        Math.max(0,nativeDeadline(performance.now(),count)-performance.now())
      );
    });
  }

  /**
   * Original 0x42C733 low-pixel branch selected by common word bit 0x800.
   * It starts cursor mode 10, toggles the bottom-panel cursor every three
   * native ticks, and exits on the same mouse-action gate.
   */
  async paceLowPixelStoryText():Promise<void>{
    await new Promise<void>(resolve=>{
      let settled=false;
      let mode=10;
      let timer:ReturnType<typeof setTimeout>;
      const finish=()=>{
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        this.pendingStoryTextAdvance=undefined;
        this.setNativeCursorMode(0);
        resolve();
      };
      this.setNativeCursorMode(mode);
      this.pendingStoryTextAdvance=finish;
      const toggle=()=>{
        if(settled)return;
        mode^=1;
        this.setNativeCursorMode(mode);
        timer=setTimeout(toggle,NATIVE_TICK_MS*3);
      };
      timer=setTimeout(toggle,NATIVE_TICK_MS*3);
    });
  }

  /**
   * Original 0x4327EF +0x68 history restore. The native routine snapshots the
   * 0x280x0x50 panel, blits five successively darker indexed frames with a
   * two-tick wait, then keeps the final darkened panel as the clearing source.
   */
  private async presentStoryTextHistoryRestore():Promise<void>{
    this.draw();
    const source=this.context.getImageData(0,0x168,0x280,0x50);
    const inverse=this.nativeDisplayPaletteInverse();
    let darkened:ImageData|undefined;
    for(let frame=0;frame<5;frame++){
      darkened=this.nativeDarkenedCanvasImage(source,frame,inverse);
      this.context.putImageData(darkened,0,0x168);
      await waitUntil(nativeDeadline(performance.now(),2));
    }
    this.storyTextBackdrop=darkened;
    this.storyTextHistoryRestorePending=false;
  }

  async playAttack(
    unit:S00UnitView,
    direction:number,
    defender?:S00UnitView,
    hpDamage=0,
    mpDamage=0,
    resultFlag=0,
    onSound?:(id:number)=>void,
    additionalTargets:Array<{
      unit:S00UnitView;hpDamage:number;mpDamage:number;direction:number;
    }>=[]
  ){
    const attackBank=nativeAttackBankSelection(this.unitArt(unit),direction);
    if(!this.attackImages.has(attackBank.resourceIndex)){
      this.attackImages.set(
        attackBank.resourceIndex,
        await loadImage(
          `/assets/animations/atk/atk-${String(attackBank.resourceIndex).padStart(3,'0')}.png`
        )
      );
    }
    let rawAttack=this.rawAttackImages.get(attackBank.resourceIndex);
    if(!rawAttack){
      rawAttack=await loadBytes(
        `/assets/native-extracted/Unit_atk/resource_${String(attackBank.resourceIndex).padStart(4,'0')}.bin`
      );
      if(rawAttack)this.rawAttackImages.set(attackBank.resourceIndex,rawAttack);
    }
    let rawSpecial:Uint8Array|undefined;
    if(defender){
      const specialIndex=this.unitArt(defender);
      if(!this.specialImages.has(specialIndex)){
        this.specialImages.set(
          specialIndex,
          await loadImage(
            `/assets/animations/spc/spc-${String(specialIndex).padStart(3,'0')}.png`
          )
        );
      }
      rawSpecial=this.rawSpecialImages.get(specialIndex);
      if(!rawSpecial){
        rawSpecial=await loadBytes(
          `/assets/native-extracted/Unit_spc/resource_${String(specialIndex).padStart(4,'0')}.bin`
        );
        if(rawSpecial)this.rawSpecialImages.set(specialIndex,rawSpecial);
      }
    }
    const defenderDirection=defender
      ?nativeFacingBetween(
        {...defender,x:this.unitX(defender),y:this.unitY(defender),
          direction:this.unitDirection(defender)},
        {...unit,x:this.unitX(unit),y:this.unitY(unit),
          direction:this.unitDirection(unit)},false):0;
    const timeline=nativeAttackPresentationTimeline({
      attackerClassId:this.unitClassId(unit),
      targetHp:defender?this.unitHp(defender):0,
      hpDamage,mpDamage,resultFlag,
      attackerDirection:direction,
      defenderDirection,
      maximumHp:defender?this.unitMaximumHp(defender):0,
      additionalTargets:additionalTargets.map(target=>({
        slot:target.unit.slot,hp:this.unitHp(target.unit),maximumHp:this.unitMaximumHp(target.unit),
        hpDamage:target.hpDamage,mpDamage:target.mpDamage,
        direction:this.unitDirection(target.unit)
      }))
    });
    const wasAnimating=this.animating;
    const previousPhase=this.nativeAnimationPhaseOverride;
    this.animating=true;
    this.nativeAnimationPhaseOverride??=this.animationPhase();
    this.presentationUnits.add(unit);
    if(defender)this.presentationUnits.add(defender);
    if(defender)this.hiddenUnits.add(defender);
    for(const target of additionalTargets){
      this.presentationUnits.add(target.unit);
      this.hiddenUnits.add(target.unit);
    }
    this.hiddenUnits.add(unit);
    this.attackPresentation={
      step:-1,attackingUnit:unit,defendingUnit:defender,
      additionalTargets,
      attackerDirection:direction&3,defenderDirection,
      hpDamage,mpDamage,critical:resultFlag!==0
    };
    let previous=performance.now();
    try{
      for(const frame of timeline){
        this.applyAttackTimelineFrame(frame,defender);
        this.draw();
        if(frame.sound!==undefined)onSound?.(frame.sound);
        for(const sound of frame.additionalSounds??[])onSound?.(sound);
        previous=nativeDeadline(previous,frame.holdTicks);
        await waitUntil(previous);
      }
    }finally{
      this.animating=wasAnimating;
      this.nativeAnimationPhaseOverride=previousPhase;
      this.attackPresentation=undefined;
      this.hiddenUnits.clear();
      this.presentationUnits.delete(unit);
      if(defender)this.presentationUnits.delete(defender);
      for(const target of additionalTargets)this.presentationUnits.delete(target.unit);
      this.draw();
    }
  }

  async playNativeAttackEffectFrame(
    unit:S00UnitView,surfaceOffset:number
  ):Promise<boolean>{
    let raw=this.rawAttackImages.get(this.unitArt(unit));
    if(!raw){
      raw=await loadBytes(
        `/assets/native-extracted/Unit_atk/resource_${
          String(this.unitArt(unit)).padStart(4,'0')
        }.bin`
      );
      if(raw)this.rawAttackImages.set(this.unitArt(unit),raw);
    }
    if(!raw)return false;
    let image:HTMLCanvasElement|undefined;
    if(surfaceOffset===0xa000){
      const primary=raw.subarray(0xa000,0xb000);
      const overlay=raw.subarray(0x9000,0xa000);
      if(primary.length<ATTACK_TILE*ATTACK_TILE
        ||overlay.length<ATTACK_TILE*ATTACK_TILE)return false;
      const combined=new Uint8Array(ATTACK_TILE*ATTACK_TILE);
      combined.set(primary);
      nativeMirrorIndexedRows(
        overlay,combined,0,0,ATTACK_TILE,ATTACK_TILE
      );
      image=this.indexedSpriteImage(
        this.attackFlashImages,
        `native-effect:${this.unitArt(unit)}:a000`,
        combined,0,ATTACK_TILE,ATTACK_TILE,[],false
      );
    }else{
      const bank=surfaceOffset===0x1000?0
        :surfaceOffset===0x5000?1
          :surfaceOffset===0x9000?2:undefined;
      if(bank===undefined)return false;
      image=this.attackSpriteImage(
        this.unitArt(unit),raw,bank,1,[]
      );
    }
    if(!image)return false;
    const clipped=this.terrainClippedAttackFrame(
      unit,image,0,0,false,
      `native-effect:${this.unitArt(unit)}:${surfaceOffset.toString(16)}`
    )??image;
    const wasAnimating=this.animating;
    const previousPhase=this.nativeAnimationPhaseOverride;
    const wasPresentation=this.presentationUnits.has(unit);
    const wasHidden=this.hiddenUnits.has(unit);
    this.animating=true;
    this.nativeAnimationPhaseOverride??=this.animationPhase();
    this.presentationUnits.add(unit);
    this.hiddenUnits.add(unit);
    this.nativeUnitPresentationPoses.delete(unit);
    try{
      // 0x4218D6 stores and clears the actor's 64x64 surface before drawing
      // the attack frame. Excluding the actor from the scene layer is the host
      // equivalent of that native background save; otherwise idle and attack
      // pixels are composited on top of each other.
      this.nativeAttackEffectOverlay={unit,image:clipped};
      this.draw();
      await waitUntil(performance.now()+20);
      this.nativeAttackEffectOverlay=undefined;
      this.draw();
      return true;
    }finally{
      this.nativeAttackEffectOverlay=undefined;
      this.animating=wasAnimating;
      this.nativeAnimationPhaseOverride=previousPhase;
      if(!wasPresentation)this.presentationUnits.delete(unit);
      if(!wasHidden)this.hiddenUnits.delete(unit);
      this.draw();
    }
  }

  async playUnitRemoval(
    unit:S00UnitView,mode:NativeUnitVanishMode,
    onSound?:(id:number)=>void
  ){
    if(!this.specialImages.has(this.unitArt(unit))){
      this.specialImages.set(
        this.unitArt(unit),
        await loadImage(
          `/assets/animations/spc/spc-${String(this.unitArt(unit)).padStart(3,'0')}.png`
        )
      );
    }
    if(!this.rawSpecialImages.has(this.unitArt(unit))){
      const raw=await loadBytes(
        `/assets/native-extracted/Unit_spc/resource_${String(this.unitArt(unit)).padStart(4,'0')}.bin`
      );
      if(raw)this.rawSpecialImages.set(this.unitArt(unit),raw);
    }
    const timeline=nativeUnitVanishTimeline(mode);
    const wasAnimating=this.animating;
    this.animating=true;
    this.presentationUnits.add(unit);
    this.hiddenUnits.add(unit);
    let previous=performance.now();
    try{
      for(const frame of timeline){
        this.unitRemoval={unit,frame};
        if(frame.soundBeforeDraw&&frame.sound!==undefined)onSound?.(frame.sound);
        this.draw();
        if(!frame.soundBeforeDraw&&frame.sound!==undefined)onSound?.(frame.sound);
        previous=nativeDeadline(previous,frame.holdTicks);
        await waitUntil(previous);
      }
    }finally{
      this.unitRemoval=undefined;
      this.animating=wasAnimating;
      this.hiddenUnits.delete(unit);
      this.presentationUnits.delete(unit);
      this.draw();
    }
  }

  async playAuxiliaryPresentations(presentations:readonly NativeAuxiliaryPresentation[]){
    if(!presentations.length)return false;
    for(const art of new Set(presentations.map(row=>row.art))){
      if(!this.specialImages.has(art)){
        this.specialImages.set(
          art,
          await loadImage(`/assets/animations/spc/spc-${String(art).padStart(3,'0')}.png`)
        );
      }
      if(!this.rawSpecialImages.has(art)){
        const raw=await loadBytes(
          `/assets/native-extracted/Unit_spc/resource_${String(art).padStart(4,'0')}.bin`
        );
        if(raw)this.rawSpecialImages.set(art,raw);
      }
    }
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    try{
      for(const presentation of presentations){
        const unit=this.state.units.find(candidate=>candidate.slot===presentation.slot);
        if(!unit)continue;
        this.presentationUnits.add(unit);
        this.hiddenUnits.add(unit);
        for(const frame of presentation.frames){
          this.auxiliaryPresentation={unit,frame};
          this.draw();
          previous=nativeDeadline(previous,presentation.holdTicks);
          await waitUntil(previous);
        }
        this.auxiliaryPresentation=undefined;
        this.hiddenUnits.delete(unit);
        this.presentationUnits.delete(unit);
      }
      return true;
    }finally{
      this.auxiliaryPresentation=undefined;
      this.animating=wasAnimating;
      this.hiddenUnits.clear();
      this.draw();
    }
  }

  private applyAttackTimelineFrame(
    frame:NativeAttackTimelineFrame,defender?:S00UnitView
  ){
    if(frame.phaseIncrement!==0)nativeIncrementActorByte05(this.configRecord());
    if(frame.markTargetInjured&&defender){
      const record=this.unitRecord(defender);
      nativeSetRecordByte0dBits(record,0x20);
      defender.actorFlags=record.bytes[0x0d]!;
    }
    for(const slot of frame.injuredSlots??[]){
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      if(!unit)continue;
      const record=this.unitRecord(unit);
      nativeSetRecordByte0dBits(record,0x20);
      unit.actorFlags=record.bytes[0x0d]!;
    }
    this.attackPresentation={
      step:frame.step,
      attackingUnit:this.attackPresentation!.attackingUnit,
      defendingUnit:this.attackPresentation!.defendingUnit,
      additionalTargets:this.attackPresentation!.additionalTargets,
      attackerDirection:this.attackPresentation!.attackerDirection,
      defenderDirection:this.attackPresentation!.defenderDirection,
      hpDamage:this.attackPresentation!.hpDamage,
      mpDamage:this.attackPresentation!.mpDamage,
      critical:this.attackPresentation!.critical,
      attacker:frame.attacker,
      defender:frame.defender,
      additional:frame.additional
    };
  }

  async resetBattlefield(){
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),30));
    this.draw();
  }

  async prepareMcall(index:number){
    if(index<0||index>8)return false;
    if(!await this.preloadMcall(index))return false;
    this.preparedMcall=index;
    return true;
  }

  selectMcall(index:number){
    if(index<0||index>8||!this.mcallResources.has(index))return false;
    this.preparedMcall=index;
    return true;
  }

  private async preloadMcall(index:number){
    if(index<0||index>8)return false;
    if(!this.mcallResources.has(index)){
      const bytes=await loadBytes(
        `/assets/native-extracted/runtime-game/Mcall${String(index).padStart(2,'0')}.e5`
      );
      if(!bytes)return false;
      this.mcallResources.set(index,bytes);
    }
    return true;
  }

  async playMeffClip(
    entry:number,x:number,y:number,focus:boolean,
    onSound?:(fileIndex:number)=>void
  ){
    const layout=this.meffLayouts.find(row=>row.entry===entry);
    if(!layout)return false;
    let raw=this.meffRaw.get(entry);
    if(!raw){
      const loaded=await loadBytes(
        `/assets/native-extracted/Meff/resource_${String(entry).padStart(4,'0')}.bin`
      );
      if(!loaded)return false;
      raw=loaded;
      this.meffRaw.set(entry,raw);
    }
    if(focus)await this.focusCell(x,y);
    const centerX=x*TILE-this.cameraX+TILE/2;
    const centerY=TOP+y*TILE-this.cameraY+TILE/2;
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    try{
      for(let index=0;index<layout.timeline.length;index++){
        const event=layout.timeline[index]!;
        this.draw();
        this.drawMeffFrameThroughNativeController(
          raw,layout,event,centerX,centerY,onSound
        );
        previous=nativeDeadline(previous,Math.max(1,Math.trunc(layout.interval/50)));
        await waitUntil(previous);
      }
      return true;
    }finally{
      this.animating=wasAnimating;
      this.draw();
    }
  }

  async playMeffClipAtTargets(
    entry:number,targets:readonly {x:number;y:number}[],
    onSound?:(fileIndex:number)=>void
  ){
    if(targets.length===0)return false;
    const layout=this.meffLayouts.find(row=>row.entry===entry);
    if(!layout)return false;
    let raw=this.meffRaw.get(entry);
    if(!raw){
      const loaded=await loadBytes(
        `/assets/native-extracted/Meff/resource_${String(entry).padStart(4,'0')}.bin`
      );
      if(!loaded)return false;
      raw=loaded;
      this.meffRaw.set(entry,raw);
    }
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    try{
      for(let index=0;index<layout.timeline.length;index++){
        const event=layout.timeline[index]!;
        this.draw();
        for(const [targetIndex,target] of targets.entries()){
          this.drawMeffFrameThroughNativeController(
            raw,layout,event,
            target.x*TILE-this.cameraX+TILE/2,
            TOP+target.y*TILE-this.cameraY+TILE/2,
            targetIndex===0?onSound:undefined
          );
        }
        previous=nativeDeadline(
          previous,Math.max(1,Math.trunc(layout.interval/50))
        );
        await waitUntil(previous);
      }
      return true;
    }finally{
      this.animating=wasAnimating;
      this.draw();
    }
  }

  /**
   * 0x449F91 centers its MEFF transition on the native client centre through
   * 0x4019A4; unlike battle-action clips this is not anchored to a map cell.
   */
  async playMeffClipAtViewportCenter(
    entry:number,onSound?:(fileIndex:number)=>void
  ){
    const layout=this.meffLayouts.find(row=>row.entry===entry);
    if(!layout)return false;
    let raw=this.meffRaw.get(entry);
    if(!raw){
      const loaded=await loadBytes(
        `/assets/native-extracted/Meff/resource_${String(entry).padStart(4,'0')}.bin`
      );
      if(!loaded)return false;
      raw=loaded;
      this.meffRaw.set(entry,raw);
    }
    const centerX=Math.trunc(VIEW_W/2)-Math.trunc(layout.width/2);
    const centerY=Math.trunc(VIEW_H/2)-Math.trunc(layout.height/2);
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    try{
      for(let index=0;index<layout.timeline.length;index++){
        const event=layout.timeline[index]!;
        this.draw();
        this.drawMeffFrameThroughNativeController(
          raw,layout,event,
          centerX+layout.width/2,centerY+layout.height/2,onSound
        );
        previous=nativeDeadline(previous,Math.max(1,Math.trunc(layout.interval/50)));
        await waitUntil(previous);
      }
      return true;
    }finally{
      this.animating=wasAnimating;
      this.draw();
    }
  }

  async playMeffClipAtClientCenter(
    entry:number,centerX:number,centerY:number,
    onSound?:(fileIndex:number)=>void
  ){
    const layout=this.meffLayouts.find(row=>row.entry===entry);
    if(!layout)return false;
    let raw=this.meffRaw.get(entry);
    if(!raw){
      const loaded=await loadBytes(
        `/assets/native-extracted/Meff/resource_${String(entry).padStart(4,'0')}.bin`
      );
      if(!loaded)return false;
      raw=loaded;
      this.meffRaw.set(entry,raw);
    }
    const originX=Math.trunc(centerX)-Math.trunc(layout.width/2);
    const originY=Math.trunc(centerY)-Math.trunc(layout.height/2);
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    try{
      for(let index=0;index<layout.timeline.length;index++){
        const event=layout.timeline[index]!;
        this.draw();
        this.drawMeffFrameThroughNativeController(
          raw,layout,event,
          originX+layout.width/2,originY+layout.height/2,onSound
        );
        previous=nativeDeadline(
          previous,Math.max(1,Math.trunc(layout.interval/50))
        );
        await waitUntil(previous);
      }
      return true;
    }finally{
      this.animating=wasAnimating;
      this.draw();
    }
  }

  async playPreparedMcall(
    x:number,y:number,focus:boolean,onSound?:(fileIndex:number)=>void
  ){
    const index=this.preparedMcall;
    if(index===undefined)return false;
    if(focus)await this.focusCell(x,y);
    return this.playMcallIndexAtClientCenter(
      index,x*TILE-this.cameraX+TILE/2,
      TOP+y*TILE-this.cameraY+TILE/2,onSound,{x,y,focus}
    );
  }

  /** 0x421879/0x403014 clip playback centered on a native client coordinate. */
  async playPreparedMcallAtClientCenter(
    centerX:number,centerY:number,onSound?:(fileIndex:number)=>void
  ){
    const index=this.preparedMcall;
    if(index===undefined)return false;
    return this.playMcallIndexAtClientCenter(
      index,centerX,centerY,onSound,
      {x:0,y:0,focus:false,coordinateSpace:'client'}
    );
  }

  private async playMcallIndexAtClientCenter(
    index:number,centerX:number,centerY:number,
    onSound:((fileIndex:number)=>void)|undefined,
    history:{x:number;y:number;focus:boolean;coordinateSpace?:'client'}
  ){
    const raw=this.mcallResources.get(index);
    const layout=this.mcallLayoutEntries.find(
      row=>row.file===`Mcall${String(index).padStart(2,'0')}.e5`
    );
    if(!raw||!layout)return false;
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    const frameTicks:number[]=[];
    const soundState={bytes:new Uint8Array(0x59)};
    try{
      for(const [frameIndex,event] of layout.timeline.entries()){
        this.draw();
        this.drawMcallFrame(raw,layout,event,centerX,centerY);
        soundState.bytes[0x58]=frameIndex&255;
        soundState.bytes[0x40]=event.control&255;
        if(
          nativeCoreStatePredicate403262(soundState)!==0
          &&onSound
        )onSound(layout.extra&255);
        const ticks=Math.max(1,Math.trunc(layout.interval/50));
        frameTicks.push(ticks);
        previous=nativeDeadline(previous,ticks);
        await waitUntil(previous);
      }
      // 0x421879 waits four additional ticks after 0x403014 returns.
      const trailingTicks=4;
      previous=nativeDeadline(previous,trailingTicks);
      await waitUntil(previous);
      this.nativeMcallPresentationHistory.push({
        index,...history,frameTicks,trailingTicks,
        ...(history.coordinateSpace==='client'?{centerX,centerY}:{})
      });
      return true;
    }finally{
      this.animating=wasAnimating;
      this.draw();
    }
  }

  nativeMcallPresentationState(){
    return this.nativeMcallPresentationHistory.map(row=>({
      ...row,frameTicks:row.frameTicks.slice()
    }));
  }

  /**
   * Production adapter for 0x401E5C. Its controller owns layer ordering,
   * 0x40208B draw selection, 0x402221 reads, 0x40227F composite dispatch,
   * 0x4031E8 control selection and 0x40205E sound refresh. Browser timing is
   * awaited by the surrounding playback loop after this synchronous frame.
   */
  private drawMeffFrameThroughNativeController(
    raw:Uint8Array,
    layout:CompositeTimelineLayout&{entry?:number;extra:number},
    event:McallTimelineEvent,
    centerX:number,centerY:number,onSound?:((fileIndex:number)=>void)
  ):void{
    const state={bytes:new Uint8Array(0x1000)};
    const view=new DataView(state.bytes.buffer);
    state.bytes[0]=1;
    state.bytes[0x2a4]=1;
    view.setUint32(4,1,true);
    view.setUint32(0xfd0,(layout.entry??0)+1,true);
    const layer={bytes:new Uint8Array(0x14)};
    const layerView=new DataView(layer.bytes.buffer);
    // Native frame header bytes +0..+3 consumed by 0x40227F.
    layer.bytes[0]=event.image&255;
    layer.bytes[1]=event.palette&255;
    layer.bytes[2]=event.mask_or_blend&255;
    layer.bytes[3]=event.strength&255;
    layerView.setUint32(4,event.mask_mode>>>0,true);
    layerView.setInt32(8,event.x|0,true);
    layerView.setInt32(0xc,event.y|0,true);
    layer.bytes[0x10]=event.control&255;
    const selected={bytes:Uint8Array.of(1)};
    nativeRunResourceLayerController(state,{
      layer:()=>layer,
      call:(address:string)=>{
        if(address==='40208b')return 1;
        if(address==='40227f'){
          this.drawMcallFrame(raw,layout,event,centerX,centerY);
          return 0;
        }
        if(address==='4031e8'){
          return nativeIndexedPointerStateSelected(
            selected,0,{record:()=>layer}
          );
        }
        if(address==='40205e'){
          if(onSound)onSound(layout.extra&255);
          return 0;
        }
        return 0;
      }
    });
  }

  private nativeTerrainIndices(image:CanvasImageSource):Int16Array|undefined{
    const cached=this.nativeTerrainIndexCache.get(image);
    if(cached)return cached;
    const palette=this.nativeScenePalette;
    if(!palette)return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=TILE;canvas.height=TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    context.imageSmoothingEnabled=false;
    context.drawImage(image,0,0,TILE,TILE);
    const data=context.getImageData(0,0,TILE,TILE).data;
    const indices=new Int16Array(TILE*TILE);
    for(let pixel=0;pixel<indices.length;pixel++){
      const offset=pixel*4;
      if((data[offset+3]??0)!==255){
        indices[pixel]=-1;
        continue;
      }
      indices[pixel]=nativePaletteColorIndex([
        data[offset+2]!>>4,data[offset]!>>4,data[offset+1]!>>4
      ],palette);
    }
    this.nativeTerrainIndexCache.set(image,indices);
    return indices;
  }

  private nativeStoryActorIndices(image:CanvasImageSource):{
    width:number;height:number;indices:Int16Array;
  }|undefined{
    const cached=this.nativeStoryActorIndexCache.get(image);
    const width=(image as HTMLImageElement).naturalWidth
      ||(image as HTMLCanvasElement).width;
    const height=(image as HTMLImageElement).naturalHeight
      ||(image as HTMLCanvasElement).height;
    if(cached&&width*height===cached.length)return {width,height,indices:cached};
    const palette=this.nativeScenePalette;
    if(!palette||width<=0||height<=0)return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    context.imageSmoothingEnabled=false;
    context.drawImage(image,0,0);
    const data=context.getImageData(0,0,width,height).data;
    const indices=new Int16Array(width*height);
    for(let pixel=0;pixel<indices.length;pixel++){
      const offset=pixel*4;
      if((data[offset+3]??0)!==255){
        indices[pixel]=-1;
        continue;
      }
      indices[pixel]=nativePaletteColorIndex([
        data[offset+2]!>>4,data[offset]!>>4,data[offset+1]!>>4
      ],palette);
    }
    this.nativeStoryActorIndexCache.set(image,indices);
    return {width,height,indices};
  }

  private nativeIndexedUnitRegion(
    left:number,top:number,width:number,height:number
  ):{
    indices:Uint8Array;known:Uint8Array;iconPixels:number;
    effectPixels:number;markerPixels:number;rangePixels:number;
    gatePixels:number;replacementPixels:number;storyPixels:number;
  }{
    const indices=new Uint8Array(width*height);
    const known=new Uint8Array(width*height);
    let iconPixels=0;
    let effectPixels=0;
    let markerPixels=0;
    let rangePixels=0;
    let gatePixels=0;
    let replacementPixels=0;
    let storyPixels=0;
    const palette=this.nativeScenePalette;
    const lookup=this.nativePaletteLookup;
    if(!palette||!lookup)return {
      indices,known,iconPixels,effectPixels,markerPixels,rangePixels,
      gatePixels,replacementPixels,storyPixels
    };
    const marks=this.nativeMarkBytes;
    const drawMark=(resourceOffset:number|undefined,cellX:number,cellY:number)=>{
      if(resourceOffset===undefined||!marks)return;
      const destinationX=cellX*TILE-this.cameraX;
      const destinationY=MAP_TOP+cellY*TILE-this.cameraY;
      for(let y=0;y<TILE;y++){
        const targetY=destinationY+y-top;
        if(targetY<0||targetY>=height)continue;
        for(let x=0;x<TILE;x++){
          const targetX=destinationX+x-left;
          if(targetX<0||targetX>=width)continue;
          const sourceOffset=resourceOffset+y*TILE+x;
          if(sourceOffset>=marks.length)continue;
          const index=marks[sourceOffset]!;
          if(index===0)continue;
          const target=targetY*width+targetX;
          indices[target]=index;
          known[target]=1;
          markerPixels++;
        }
      }
    };
    const drawHatch=(resourceOffset:number,cellX:number,cellY:number)=>{
      let mask=this.rangeHatchMasks.get(resourceOffset);
      // 0x451DBD owns +0x6E and the 0x900-byte hatch mask. The cached Canvas
      // copy may be reused, but the native state transaction still has to run
      // whenever the active palette changed or 0x451AB5 reset the record.
      if(
        !mask||this.battlefieldRangeView.bytes[0x6e]!==(resourceOffset&0xff)
      ){
        mask=nativeRangeHatchMask({
          viewBytes:this.battlefieldRangeView.bytes,
          paletteIndex:resourceOffset,destination:new Uint8Array(0),
          destinationY:0,host:{call:()=>0}
        });
        this.rangeHatchMasks.set(resourceOffset,mask);
      }
      const destinationX=cellX*TILE-this.cameraX;
      const destinationY=MAP_TOP+cellY*TILE-this.cameraY;
      for(let y=0;y<TILE;y++){
        const targetY=destinationY+y-top;
        if(targetY<0||targetY>=height)continue;
        for(let x=0;x<TILE;x++){
          if(mask[y*TILE+x]===0)continue;
          const targetX=destinationX+x-left;
          if(targetX<0||targetX>=width)continue;
          const target=targetY*width+targetX;
          indices[target]=resourceOffset&255;
          known[target]=1;
          rangePixels++;
        }
      }
    };
    if(!this.campaignMap){
      const firePhase=this.animationPhase()&3;
      this.nativeFireOverlayFrame=firePhase;
      for(const [index,overlay] of this.state.terrainOverlay){
        const cellX=index%this.state.width;
        const cellY=Math.trunc(index/this.state.width);
        if(overlay.appearance!==undefined){
          const frames=this.nativeGateOverlayIndices(overlay.appearance);
          for(let tile=0;tile<9;tile++){
            const targetCellX=cellX+tile%3-1;
            const targetCellY=cellY+Math.trunc(tile/3)-1;
            if(
              targetCellX<0||targetCellX>=this.state.width
              ||targetCellY<0||targetCellY>=this.state.height
            )continue;
            const destinationX=targetCellX*TILE-this.cameraX;
            const destinationY=MAP_TOP+targetCellY*TILE-this.cameraY;
            const source=frames[tile]!;
            for(let y=0;y<TILE;y++){
              const targetY=destinationY+y-top;
              if(targetY<0||targetY>=height)continue;
              for(let x=0;x<TILE;x++){
                const targetX=destinationX+x-left;
                if(targetX<0||targetX>=width)continue;
                const target=targetY*width+targetX;
                indices[target]=source[y*TILE+x]!;
                known[target]=1;
                gatePixels++;
              }
            }
          }
          continue;
        }
        const image=overlay.replacement===26&&this.fireOverlayFrames.length
          ?this.fireOverlayFrames[firePhase]
          :this.nativeTerrainIcons.get(overlay.replacement);
        if(!image)continue;
        const source=this.nativeTerrainIndices(image);
        if(!source)continue;
        const destinationX=cellX*TILE-this.cameraX;
        const destinationY=MAP_TOP+cellY*TILE-this.cameraY;
        for(let y=0;y<TILE;y++){
          const targetY=destinationY+y-top;
          if(targetY<0||targetY>=height)continue;
          for(let x=0;x<TILE;x++){
            const targetX=destinationX+x-left;
            if(targetX<0||targetX>=width)continue;
            const index=source[y*TILE+x]!;
            if(index<0)continue;
            const target=targetY*width+targetX;
            indices[target]=index;
            known[target]=1;
            replacementPixels++;
          }
        }
      }
    }
    if(!this.campaignMap&&this.nativeRangeOverlayVisible()){
      for(let index=0;index<this.state.width*this.state.height;index++){
        const x=index%this.state.width;
        const y=Math.trunc(index/this.state.width);
        // 0x45218F draws the range only when 0x453B6D returns zero. A
        // nonzero result means this cell lies inside the 4x3 unit-information
        // exclusion rectangle, not that it is the only drawable region.
        if(nativeBattlefieldCellVisible(
          this.battlefieldRangeView,
          x*TILE-this.cameraX,y*TILE-this.cameraY
        ))continue;
        const layers=nativeBattleCellOverlayLayers({
          movementCell:this.influence?.[index]??0xff,
          movementContext0x64:this.influenceContext0x64,
          manualMovement0x68:this.influenceManual0x68,
          attackCell:this.reach?.[index]??0xff,
          attackKind:this.reachKind
        });
        for(const layer of layers){
          if(layer.kind==='movement-hatch'){
            if(this.influence&&this.influence[index]!==0xff){
              drawHatch(layer.paletteIndex,x,y);
            }
          }else if(layer.kind==='strategy-hatch'){
            const value=this.reach?.[index]??0xff;
            if(value!==0xff&&value!==0){
              drawHatch(layer.paletteIndex,x,y);
            }
          }else if(this.battlefieldRangeView.bytes[0x1b85]!==0xff){
            drawMark(layer.resourceOffset,x,y);
          }
        }
      }
    }
    if(!this.campaignMap){
      const phase=this.animationPhase();
      for(const marker of this.state.markers){
        drawMark(
          nativeBattleMarkerResourceOffset(marker.kind,phase),
          marker.x,marker.y
        );
      }
      const view=this.battlefieldRangeView.bytes;
      const hoverX=view[0x54]??0xff,hoverY=view[0x55]??0xff;
      if(hoverX!==0xff&&hoverY!==0xff){
        const origin=hoverX|(hoverY<<8);
        for(let y=0;y<this.state.height;y++){
          for(let x=0;x<this.state.width;x++){
            const localX=Math.trunc((x*TILE-this.cameraX)/TILE)&0xff;
            const localY=Math.trunc((y*TILE-this.cameraY)/TILE)&0xff;
            if(!nativeRangeCursorContains({
              bytes:new Uint8Array(0),width:this.state.width,
              height:this.state.height,mode:view[0x61]??0,
              origin,x:localX,y:localY
            }))continue;
            drawMark(
              localX===hoverX&&localY===hoverY?0x1ec0:0x15c0,x,y
            );
          }
        }
      }
    }
    if(!this.campaignMap){
      for(const entry of this.nativeBattleRenderOrder()){
        const unit=entry.unit;
        if(!unit){
        const effect=this.nativeEffectRecordSurface(entry);
        if(!effect)continue;
        for(let y=0;y<effect.height;y++){
          const targetY=effect.y+y-top;
          if(targetY<0||targetY>=height)continue;
          for(let x=0;x<effect.width;x++){
            const targetX=effect.x+x-left;
            if(targetX<0||targetX>=width)continue;
            const index=effect.surface[
              (effect.y+y)*effect.surfaceWidth+effect.x+x
            ]!;
            if(index===0)continue;
            const target=targetY*width+targetX;
            indices[target]=index;
            known[target]=1;
            effectPixels++;
          }
        }
        continue;
      }
      if(
        this.nativeActorStatusClass(unit)===3||this.unitHidden(unit)
        ||this.unitHp(unit)<=0||this.hiddenUnits.has(unit)
      )continue;
      const source=this.rawMovementImages.get(this.unitArt(unit));
      if(!source)continue;
      const frame=nativeActorIdleFrame(
        this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
      );
      const mirrored=this.mirrorsFrame(unit,frame);
      const sourceOffset=frame*TILE*TILE;
      if(sourceOffset+TILE*TILE>source.length)continue;
      const terrain=this.state.terrain[
        this.unitY(unit)*this.state.width+this.unitX(unit)
      ]??0xff;
      const special=terrain===specialTerrainLayers.terrain
        ?(specialTerrainLayers as SpecialTerrainLayerDocument).rows.find(
          candidate=>candidate.size===TILE
            &&candidate.direction===this.unitDirection(unit)
            &&candidate.phase===(this.animationPhase()&1)
        )
        :undefined;
      if(terrain===specialTerrainLayers.terrain&&!special)continue;
      const maskOffset=special?undefined:
        nativeUnitTerrainMaskOffset(terrain,TILE);
      const blocked=special?undefined:maskOffset===undefined?undefined:
        this.unitTerrainMaskRows.get(`${maskOffset}:${TILE}`);
      if(!special&&maskOffset!==undefined&&!blocked)continue;
      const layerMirrored=mirrored!==(this.unitDirection(unit)===1);
      const overlay=nativeActorRenderOverlay(
        this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
      );
      const destinationX=this.unitX(unit)*TILE-this.cameraX;
      const destinationY=TOP+this.unitY(unit)*TILE-this.cameraY;
      for(let y=0;y<TILE;y++){
        const targetY=destinationY+y-top;
        if(targetY<0||targetY>=height)continue;
        for(let x=0;x<TILE;x++){
          const targetX=destinationX+x-left;
          if(targetX<0||targetX>=width)continue;
          const sourceX=mirrored?TILE-1-x:x;
          if(blocked?.[y*TILE+sourceX])continue;
          const overlayX=layerMirrored?TILE-1-x:x;
          const specialIndex=special?.overlay[y*TILE+overlayX]??0;
          if(specialIndex!==0){
            const target=targetY*width+targetX;
            indices[target]=specialIndex;
            known[target]=1;
            continue;
          }
          if(special?.blocked[y*TILE+overlayX])continue;
          let index=source[sourceOffset+y*TILE+sourceX]!;
          if(index===0)continue;
          if(overlay.darkened){
            index=nativeDarkenedColorPixel(index,4,palette,lookup);
          }
          if(overlay.statusColor){
            index=nativeStatusColorPixel(index,palette,lookup);
          }
          const target=targetY*width+targetX;
          indices[target]=index;
          known[target]=1;
        }
      }
        const icon=overlay.icon;
        const marks=this.nativeMarkBytes;
        if(!icon||!marks||this.presentationUnits.has(unit))continue;
        const iconLeft=destinationX+icon.x;
        const iconTop=destinationY+icon.y;
        for(let y=0;y<16;y++){
          const targetY=iconTop+y-top;
          if(targetY<0||targetY>=height)continue;
          for(let x=0;x<16;x++){
            const targetX=iconLeft+x-left;
            if(targetX<0||targetX>=width)continue;
            const sourceOffset=icon.offset+y*16+x;
            if(sourceOffset>=marks.length)continue;
            const index=marks[sourceOffset]!;
            if(index===0)continue;
            const target=targetY*width+targetX;
            indices[target]=index;
            known[target]=1;
            iconPixels++;
          }
        }
      }
    }
    for(const actor of this.storyActors.values()){
      const source=this.nativeStoryActorIndices(actor.image);
      if(!source)continue;
      const destinationX=Math.trunc(actor.x);
      const destinationY=Math.trunc(actor.y);
      for(let y=0;y<source.height;y++){
        const targetY=destinationY+y-top;
        if(targetY<0||targetY>=height)continue;
        for(let x=0;x<source.width;x++){
          const targetX=destinationX+x-left;
          if(targetX<0||targetX>=width)continue;
          const index=source.indices[y*source.width+x]!;
          if(index<0)continue;
          const target=targetY*width+targetX;
          indices[target]=index;
          known[target]=1;
          storyPixels++;
        }
      }
    }
    const storyPanel=this.storyTextPanelIndices;
    if(storyPanel){
      for(let y=0;y<0x50;y++){
        const targetY=0x168+y-top;
        if(targetY<0||targetY>=height)continue;
        for(let x=0;x<0x280;x++){
          const targetX=x-left;
          if(targetX<0||targetX>=width)continue;
          const target=targetY*width+targetX;
          indices[target]=storyPanel[y*0x280+x]!;
          known[target]=1;
          storyPixels++;
        }
      }
    }
    return {
      indices,known,iconPixels,effectPixels,markerPixels,rangePixels,
      gatePixels,replacementPixels,storyPixels
    };
  }

  private drawMcallFrame(
    raw:Uint8Array,layout:CompositeTimelineLayout,event:McallTimelineEvent,
    centerX:number,centerY:number
  ):void{
    const sourcePaletteGlobal=this.nativeScenePalette;
    const destinationPalette=this.nativeScenePalette;
    const lookup=this.nativePaletteLookup;
    if(
      !sourcePaletteGlobal||!destinationPalette||!lookup
      ||event.image>=layout.image_offsets.length
    )return;
    const imageOffset=layout.image_offsets[event.image]!;
    const pixelCount=layout.width*layout.height;
    if(imageOffset+pixelCount>raw.length)return;
    const source=raw.subarray(imageOffset,imageOffset+pixelCount);
    const left=Math.trunc(centerX-layout.width/2+event.x);
    const top=Math.trunc(centerY-layout.height/2+event.y);
    const clipLeft=Math.max(BATTLEFIELD_X,left,0);
    const clipTop=Math.max(TOP,top,0);
    const clipRight=Math.min(
      BATTLEFIELD_X+BATTLEFIELD_VIEW_W,left+layout.width,VIEW_W
    );
    const clipBottom=Math.min(
      TOP+BATTLEFIELD_VIEW_H,top+layout.height,VIEW_H
    );
    const clipWidth=clipRight-clipLeft;
    const clipHeight=clipBottom-clipTop;
    if(clipWidth<=0||clipHeight<=0)return;

    const background=new Uint8Array(pixelCount);
    const image=this.context.getImageData(
      clipLeft,clipTop,clipWidth,clipHeight
    );
    const indexedMap=this.campaignMap?undefined:this.nativeBattleMapIndices;
    const unitLayer=this.nativeIndexedUnitRegion(
      clipLeft,clipTop,clipWidth,clipHeight
    );
    const unitIndexPixels=unitLayer.known.reduce(
      (sum,value)=>sum+value,0
    )-unitLayer.effectPixels-unitLayer.markerPixels-unitLayer.rangePixels
      -unitLayer.gatePixels-unitLayer.replacementPixels-unitLayer.storyPixels;
    let mapIndexPixels=0,recoveredPixels=0;
    for(let y=0;y<clipHeight;y++){
      for(let x=0;x<clipWidth;x++){
        const sourcePixel=(y*clipWidth+x)*4;
        const regionPixel=y*clipWidth+x;
        if(unitLayer.known[regionPixel]){
          background[
            (clipTop-top+y)*layout.width+(clipLeft-left+x)
          ]=unitLayer.indices[regionPixel]!;
          continue;
        }
        const destinationPixel=
          (clipTop-top+y)*layout.width+(clipLeft-left+x);
        const mapX=clipLeft+x+this.cameraX;
        const mapY=clipTop+y-TOP+this.cameraY;
        if(
          indexedMap&&mapX>=0&&mapY>=0
          &&mapX<indexedMap.width&&mapY<indexedMap.height
        ){
          const mapIndex=indexedMap.indices[mapY*indexedMap.width+mapX]!;
          const paletteOffset=mapIndex*3;
          if(
            image.data[sourcePixel]===
              (destinationPalette[paletteOffset+1]??0)*16
            &&image.data[sourcePixel+1]===
              (destinationPalette[paletteOffset+2]??0)*16
            &&image.data[sourcePixel+2]===
              (destinationPalette[paletteOffset]??0)*16
          ){
            background[destinationPixel]=mapIndex;
            mapIndexPixels++;
            continue;
          }
        }
        recoveredPixels++;
        background[destinationPixel]=nativePaletteColorIndex([
          image.data[sourcePixel+2]!>>4,
          image.data[sourcePixel]!>>4,
          image.data[sourcePixel+1]!>>4
        ],destinationPalette);
      }
    }
    this.nativeMcallFrameTrace={
      frame:event.image,mapIndexPixels,unitIndexPixels,
      rangeIndexPixels:unitLayer.rangePixels,
      markerIndexPixels:unitLayer.markerPixels,
      gateIndexPixels:unitLayer.gatePixels,
      replacementIndexPixels:unitLayer.replacementPixels,
      storyIndexPixels:unitLayer.storyPixels,
      effectIndexPixels:unitLayer.effectPixels,recoveredPixels
    };

    const alternateOffset=layout.palette_offsets[event.palette];
    const alternate=event.palette===255||alternateOffset===undefined
      ?undefined:raw.subarray(alternateOffset,alternateOffset+0x300);
    const sourcePalette=alternate??sourcePaletteGlobal;
    const maskOffset=layout.mask_offsets[event.mask_or_blend];
    const secondary=event.mask_mode===0||maskOffset===undefined
      ?undefined:raw.subarray(maskOffset,maskOffset+pixelCount);
    const output=new Uint8Array(pixelCount);
    const primaryBuffers=layout.image_offsets.map(offset=>
      raw.subarray(offset,offset+pixelCount)
    );
    const secondaryBuffers=layout.mask_offsets.map(offset=>
      raw.subarray(offset,offset+pixelCount)
    );
    const alternateBuffers=layout.palette_offsets.map(offset=>
      raw.subarray(offset,offset+0x300)
    );

    // 0x47E09B is a host sink. Rendering through the captured palette keeps
    // the native 0x40227F call order intact for flat and composited modes.
    const drawIndexedSurface=(
      surfaceX:number,surfaceY:number,surfaceWidth:number,surfaceHeight:number,
      buffer:unknown
    ):void=>{
      if(!(buffer instanceof Uint8Array))return;
      if(buffer.length<surfaceWidth*surfaceHeight)return;
      const drawLeft=Math.max(BATTLEFIELD_X,surfaceX,0);
      const drawTop=Math.max(TOP,surfaceY,0);
      const drawRight=Math.min(
        BATTLEFIELD_X+BATTLEFIELD_VIEW_W,surfaceX+surfaceWidth,VIEW_W
      );
      const drawBottom=Math.min(
        TOP+BATTLEFIELD_VIEW_H,surfaceY+surfaceHeight,VIEW_H
      );
      const drawWidth=drawRight-drawLeft;
      const drawHeight=drawBottom-drawTop;
      if(drawWidth<=0||drawHeight<=0)return;
      const frame=this.context.createImageData(drawWidth,drawHeight);
      for(let y=0;y<drawHeight;y++){
        for(let x=0;x<drawWidth;x++){
          const index=buffer[
            (drawTop-surfaceY+y)*surfaceWidth+(drawLeft-surfaceX+x)
          ]!;
          const sourcePixel=(y*drawWidth+x)*4;
          frame.data[sourcePixel]=(destinationPalette[index*3+1]??0)*16;
          frame.data[sourcePixel+1]=(destinationPalette[index*3+2]??0)*16;
          frame.data[sourcePixel+2]=(destinationPalette[index*3]??0)*16;
          frame.data[sourcePixel+3]=255;
        }
      }
      this.context.putImageData(frame,drawLeft,drawTop);
    };

    nativeDrawCompositeResourceLayer(0,0,{
      width:layout.width,
      height:layout.height,
      current:{
        index:event.image,
        mode:event.mask_mode,
        secondaryIndex:event.mask_or_blend,
        flags:event.strength,
        alternateIndex:event.palette
      },
      layer:{x:left,y:top,buffer:background},
      primaryBuffers,
      secondaryBuffers,
      alternateBuffers,
      globalBuffer:output,
      call:(address:string,...args:unknown[])=>{
        if(address==='47e09b'){
          const [x,y,width,height,buffer]=args as [
            number,number,number,number,unknown
          ];
          // The destination already contains the captured layer buffer.
          if(buffer!==background)drawIndexedSurface(x,y,width,height,buffer);
          return 0;
        }
        if(address==='43030e'){
          const [x,y,width,height,primary,destination,drawn,,
            opacity,,palette,strength]=args as [
            number,number,number,number,Uint8Array,Uint8Array,Uint8Array,
            number,number,number,Uint8Array|undefined,number
          ];
          nativeBlendIndexedPixels({
            width,height,source:primary,destination,output:drawn,
            opacity,sampleOpacity:strength,invert:false,
            palette:palette??sourcePalette,destinationPalette,lookup
          });
          drawIndexedSurface(x,y,width,height,drawn);
          return 0;
        }
        if(address==='430369'){
          const [x,y,width,height,primary,mask,destination,drawn,,
            palette,flags]=args as [
            number,number,number,number,Uint8Array,Uint8Array,Uint8Array,
            Uint8Array,number,Uint8Array|undefined,number
          ];
          nativeBlendMaskedIndexed4300c8(
            width,height,primary,mask,destination,drawn,
            palette??sourcePalette,destinationPalette,lookup,flags
          );
          drawIndexedSurface(x,y,width,height,drawn);
          return 0;
        }
        return 0;
      }
    });
  }

  nativeMcallFramePresentationState(){
    return this.nativeMcallFrameTrace?{...this.nativeMcallFrameTrace}:undefined;
  }

  async focusCell(x:number,y:number){
    const record={bytes:new Uint8Array(0x20)};
    const set=(offset:number,value:number)=>{
      for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
    };
    set(0x14,BATTLEFIELD_VIEW_W);
    set(0x18,BATTLEFIELD_VIEW_H);
    set(4,this.cameraX);
    set(8,this.cameraY);
    const steps=nativeCenterCameraOnTile({
      record,x,y,mapWidth:this.state.width,mapHeight:this.state.height
    });
    for(const step of steps){
      this.cameraX=step.x*TILE;
      this.cameraY=step.y*TILE;
      this.syncNativeBattlefieldCameraFields();
      this.draw();
    }
  }

  centerCameraOnCell(x:number,y:number):void{
    const record={bytes:new Uint8Array(0x20)};
    const set=(offset:number,value:number)=>{
      for(let index=0;index<4;index++){
        record.bytes[offset+index]=value>>>(index*8);
      }
    };
    set(0x14,BATTLEFIELD_VIEW_W);
    set(0x18,BATTLEFIELD_VIEW_H);
    set(4,this.cameraX);
    set(8,this.cameraY);
    const steps=nativeCenterCameraOnTile({
      record,x,y,mapWidth:this.state.width,mapHeight:this.state.height
    });
    for(const step of steps){
      this.cameraX=step.x*TILE;
      this.cameraY=step.y*TILE;
      this.syncNativeBattlefieldCameraFields();
    }
    if(steps.length)this.draw();
  }

  async followActor(sourceX:number,sourceY:number,targetX:number,targetY:number){
    const wasAnimating=this.animating;
    this.animating=true;
    const camera={
      x:this.cameraX,y:this.cameraY,
      width:BATTLEFIELD_VIEW_W,height:BATTLEFIELD_VIEW_H
    };
    const commits:Array<{camera:typeof camera;step:{x:number;y:number}}>=[];
    try{
      nativeCameraFollowActor(
        camera,sourceX,sourceY,targetX,targetY,
        this.state.width,this.state.height,
        (_camera,step)=>commits.push({camera:{...camera},step})
      );
      for(const commit of commits){
        this.cameraX=commit.camera.x;
        this.cameraY=commit.camera.y;
        this.syncNativeBattlefieldCameraFields();
        this.draw();
      }
    }finally{
      this.animating=wasAnimating;
    }
  }

  async showNativeCameraStep(x:number,y:number):Promise<void>{
    this.cameraX=(x&0xff)*TILE;
    this.cameraY=(y&0xff)*TILE;
    this.syncNativeBattlefieldCameraFields();
    this.draw();
  }

  /**
   * Host sink for 0x42B81B(0) in the 0x44E851 AI actor sequence. The native
   * function selects mode 0 only below the client chrome; otherwise it retains
   * the system arrow.
   */
  prepareNativeAiCursor():void{
    this.nativeBattleUnitInformationOverlay=undefined;
    if(!document.hasFocus())return;
    this.setNativeCursorMode(
      this.pointerInsideBattlefield&&this.pointerPixel.y>=0x28?0:0x0c
    );
  }

  /**
   * Host sink for the explicit SendMessageA(mainWindow, WM_LBUTTONUP, 0, 0)
   * issued by 0x44E851 after 0x43AD1C.  The pointer packet is recorded through
   * the registered 0x4260B2 state update even though the AI click has no
   * physical pointer coordinates.
   */
  sendNativeAiLeftButtonUp():void{
    nativeUpdatePointerInput(
      this.nativePointerInputState,this.canvas,0x202,0,{
        cursorPosition:()=>({...this.pointerPixel})
      }
    );
    this.setNativePointerButtons(0);
  }

  /** Registered 0x42C56B main-window mouse-action gate for AI preview frames. */
  nativePreviewMouseAction():0|1|2{
    let now=performance.now();
    return nativeMenuTextMouseAction({
      timer:this.edgeScrollTimer,
      mouseState:this.edgeScrollMouseState,
      mouse:{
        pumpOne:()=>{},
        activeWindow:()=>document.hasFocus()?this.canvas:null,
        mainWindow:()=>this.canvas,
        cursorPosition:()=>({...this.pointerPixel}),
        screenToClient:(_window,point)=>point,
        clientRect:()=>({
          left:0,top:0,right:VIEW_W,bottom:VIEW_H
        })
      },
      nowMs:()=>now,
      pump:()=>{now+=100;}
    });
  }

  /**
   * Browser pump for 0x42C646. Each loop schedules the native two-tick wait,
   * checks 0x42C56B, then yields to the browser until the deadline or a click.
   */
  async paceNativePreviewFrames(frameCount:number):Promise<void>{
    if(!this.nativePreviewPacingEnabled)return;
    let remaining=frameCount|0;
    while(remaining!==0){
      const deadline=nativeDeadline(performance.now(),2);
      if(this.nativePreviewMouseAction()!==0)return;
      await new Promise<void>(resolve=>{
        let settled=false;
        let timer:ReturnType<typeof setTimeout>;
        const finish=()=>{
          if(settled)return;
          settled=true;
          clearTimeout(timer);
          if(this.pendingNativePreviewAdvance===finish){
            this.pendingNativePreviewAdvance=undefined;
          }
          resolve();
        };
        this.pendingNativePreviewAdvance=finish;
        timer=setTimeout(finish,Math.max(0,deadline-performance.now()));
      });
      remaining--;
    }
  }

  /** Host sink for the 0x43FCC9 selected-cell refresh reached by 0x44E851. */
  refreshNativeUnitCell(record:{bytes:Uint8Array}):void{
    nativeRefreshUnitCell(record,this.battlefieldRangeView,{
      drawCells:()=>this.draw()
    });
  }

  async animatePath(unit:S00UnitView,directions:number[],onStep:(x:number,y:number,direction:number)=>void){
    if(this.animating)return false;
    this.animating=true;
    this.nativeAnimationPhaseOverride=this.animationPhase();
    this.presentationUnits.add(unit);
    // Native movement presentation starts from actor +0x06/+0x07. Keep a
    // local cursor so a host-only caller with no writeback callback can still
    // advance its view mirror one step at a time.
    let currentX=this.unitX(unit),currentY=this.unitY(unit);
    try{
      for(const direction of directions){
        const [dx,dy]=NATIVE_DIRECTIONS[direction];
        const startX=currentX,startY=currentY;
        if(direction===1)nativeSetRecordByte0dBits(this.unitRecord(unit),8);
        else if(direction===3)nativeClearActorFlag0d(this.unitRecord(unit),8);
        unit.actorFlags=this.unitRecord(unit).bytes[0x0d]!;
        const cameraStep=nativeMovementCameraStep({
          cameraX:this.cameraX,cameraY:this.cameraY,
          viewportWidth:BATTLEFIELD_VIEW_W,
          viewportHeight:BATTLEFIELD_VIEW_H,
          actorX:startX,actorY:startY,direction,
          mapWidth:this.state.width,mapHeight:this.state.height
        });
        if(cameraStep.scroll){
          this.cameraX=cameraStep.cameraX;
          this.cameraY=cameraStep.cameraY;
          this.syncNativeBattlefieldCameraFields();
          this.requestDraw();
        }
        const setting=this.state.memory.readU8(0x004b0778);
        for(const sample of nativeMovementFrames(
          this.unitClassId(unit),direction,setting
        )){
          this.drawUnitAt(
            unit,startX*TILE+dx*sample.progress,startY*TILE+dy*sample.progress,
            sample.frame,this.mirrorsFrame(unit,sample.frame)
          );
          await waitUntil(nativeDeadline(performance.now(),1));
        }
        const nextX=startX+dx;
        const nextY=startY+dy;
        // Session callbacks write the native actor record and occupancy.
        // Invoke them before advancing the view object so writeActorPosition
        // still sees the true previous tile. Pure presentation callers leave
        // the object untouched, so retain the view-only fallback.
        onStep(nextX,nextY,direction);
        const liveX=this.unitX(unit),liveY=this.unitY(unit);
        if(liveX===startX&&liveY===startY){
          unit.x=nextX;
          unit.y=nextY;
          currentX=nextX;
          currentY=nextY;
        }else{
          currentX=liveX;
          currentY=liveY;
        }
        this.draw();
      }
      return true;
    }finally{
      this.animating=false;
      this.nativeAnimationPhaseOverride=undefined;
      this.presentationUnits.delete(unit);
      this.nativeUnitPresentationPoses.delete(unit);
      this.draw();
    }
  }

  draw(){
    this.syncNativeWindowSize();
    // Once 0x45137C has committed an action frame, an unrelated browser
    // message must not repaint the complete scene over the held frame. The
    // native controller remains the only surface owner until 0x45778F ends.
    if(
      this.nativePresentationDrawSuspended
      &&this.nativePresentationFrameDrawn
    )return;
    // 0x41E5DB/0x41E5F6 bracket owner-surface composition. Native paints are
    // suspended until the matching resume call; background browser timers must
    // not expose an intermediate composition frame through this same window.
    if(this.nativeDrawSuppressionDepth>0)return;
    if(this.nativeStartupVideoFrame){
      this.drawNativeStartupVideoFrame();
      return;
    }
    if(this.nativeStartupSurfaceOwned){
      this.drawNativeStartupOwnedSurface();
      return;
    }
    this.nativeDialogPatternOrigin=undefined;
    const c=this.context;
    c.fillStyle='#000';
    const mapPixelWidth=Math.min(
      VIEW_W,Math.max(1,this.state.width*TILE)
    );
    if(!this.nativeSurfaceInitialized){
      c.fillRect(0,0,VIEW_W,VIEW_H);
      this.nativeSurfaceInitialized=true;
    }else{
      c.fillRect(0,0,VIEW_W,TOP);
      c.fillRect(0,TOP,mapPixelWidth,BATTLEFIELD_VIEW_H);
      c.fillRect(
        0,TOP+BATTLEFIELD_VIEW_H,VIEW_W,
        VIEW_H-TOP-BATTLEFIELD_VIEW_H
      );
    }
    c.save();
    c.beginPath();
    c.rect(
      BATTLEFIELD_X,BATTLEFIELD_Y,
      BATTLEFIELD_VIEW_W,BATTLEFIELD_VIEW_H
    );
    c.clip();
    // Native 0x40BC37 draws into the 0x270x0x300 battlefield surface. Keep
    // the map blit inside that client clip so visible map height cannot
    // overwrite the preserved bottom strip.
    if(this.campaignMap)c.drawImage(this.campaignMap,0,MAP_TOP);
    else if(this.map)c.drawImage(
      this.map,-this.cameraX,MAP_TOP-this.cameraY
    );
    if(!this.campaignMap)this.drawNativeTerrainOverlays();
    if(this.campaignObjects)c.drawImage(this.campaignObjects,0,0);
    if(!this.campaignMap){
      this.drawReachOverlay();
      this.drawBattleMarkers();
      this.drawBattlefieldHoverCursor();
    }
    if(!this.campaignMap){
      for(const entry of this.nativeBattleRenderOrder()){
        const {unit}=entry;
        if(!unit){
          this.drawNativeEffectRecord(entry);
          continue;
        }
        if(this.presentationUnits.has(unit))continue;
        // The active path sample owns this actor's presentation position. It
        // is painted below after every committed actor/effect so unrelated
        // timer-driven draw() calls cannot snap the sprite back to the old
        // actor-table cell between interpolation frames.
        if(this.nativeUnitPresentationPoses.has(unit))continue;
        if(
          this.nativeActorStatusClass(unit)===3
          ||this.unitHidden(unit)||this.unitHp(unit)<=0||this.hiddenUnits.has(unit)
        )continue;
        const image=this.unitImage(unit);
        if(!image)continue;
        const frame=nativeActorIdleFrame(
          this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
        );
        const mirrored=this.mirrorsFrame(unit,frame);
        const clipped=this.terrainClippedUnitFrame(
          unit,image,frame,mirrored
        );
        if(clipped){
          c.drawImage(
            clipped,
            this.unitX(unit)*TILE-this.cameraX,
            TOP+this.unitY(unit)*TILE-this.cameraY
          );
        }else{
          this.drawFrame(
            image,frame*TILE,0,TILE,TILE,
            this.unitX(unit)*TILE-this.cameraX,
            TOP+this.unitY(unit)*TILE-this.cameraY,
            TILE,TILE,mirrored
          );
        }
      }
      for(const [unit,pose] of this.nativeUnitPresentationPoses){
        if(
          this.nativeActorStatusClass(unit)===3
          ||this.unitHidden(unit)||this.unitHp(unit)<=0
          ||this.hiddenUnits.has(unit)
        )continue;
        const image=this.unitImage(unit);
        if(!image)continue;
        const clipped=this.terrainClippedUnitFrame(
          unit,image,pose.frame,pose.flip
        );
        if(clipped){
          c.drawImage(
            clipped,
            pose.pixelX-this.cameraX,
            TOP+pose.pixelY-this.cameraY
          );
        }else{
          this.drawFrame(
            image,pose.frame*TILE,0,TILE,TILE,
            pose.pixelX-this.cameraX,TOP+pose.pixelY-this.cameraY,
            TILE,TILE,pose.flip
          );
        }
      }
      this.drawNativeDialogueActionFrame();
      this.drawAttackPresentation();
      this.drawNativeAttackEffectOverlay();
      this.drawNativeItemActionOverlay();
      this.drawUnitRemoval();
      this.drawAuxiliaryPresentation();
      this.drawStatusIcons();
      this.drawDebugCoordinates();
      this.drawHoveredTerrain();
    }
    for(const actor of this.storyActors.values()){
      c.drawImage(actor.image,actor.x,actor.y);
    }
    this.drawStoryTextBackdrop();
    this.drawStoryText();
    this.updateStoryTextPanelIndices();
    if(this.battleText)this.drawBattleText(this.battleText.unit,this.battleText.text);
    this.drawNativeBattleUnitInformationOverlay();
    // 0x450984 paints directly over the hover/unit-information row. The
    // target-resource surface therefore owns the final composition whenever
    // both transients exist; the pair is consumed together by 0x453E32.
    this.drawNativeTargetResourceOverlay();
    this.drawNativeBattlePhaseTransition();
    c.restore();
    const gameOverPresentation=this.nativeBattleGameOverVisible;
    const exitPresentation=this.nativeBattleExitVisible;
    const startupPresentation=Boolean(
      this.nativeStartupPresentationStill
      ||(this.nativeStartupPresentationEnabled&&this.mainMenuView)
    );
    if(gameOverPresentation||exitPresentation||startupPresentation){
      c.fillStyle='#f0f0f0';
      c.fillRect(0,0,VIEW_W,VIEW_H);
      const layout=this.activeBattleHeaderLayout();
      const headerRects=[layout.mapName,layout.headerTurnName];
      if(layout.progress){
        headerRects.push({...layout.progress,width:layout.progress.width+1});
      }
      for(const rect of headerRects){
        c.fillStyle='#f0f0f0';
        c.fillRect(rect.x,rect.y,rect.width,rect.height);
        c.fillStyle='#a0a0a0';
        c.fillRect(rect.x-1,rect.y-1,rect.width+2,1);
        c.fillRect(rect.x-1,rect.y-1,1,rect.height+2);
        c.fillStyle='#ffffff';
        c.fillRect(rect.x-1,rect.y+rect.height,rect.width+2,1);
        c.fillRect(rect.x+rect.width,rect.y-1,1,rect.height+2);
      }
      this.drawNativeToolbar(false);
      this.drawNativeToolbarBaselines();
      if(gameOverPresentation){
        this.drawNativeBattleGameOverSurface();
      }else if(exitPresentation){
        this.drawNativeBattleExitSurface();
        // 0x42B5F0 has already torn down the game UI before 0x42B6B2 paints
        // the process-exit surface. No stale menu or dialog may sit over it.
        return;
      }else{
        this.drawNativeStartupPresentationStill();
      }
    }else{
      this.drawNativeBattleHud();
      this.drawNativeBattleHint();
    }
    this.drawNativeActionMenu();
    this.drawNativeStrategyMenu();
    this.drawNativeItemMenu();
    this.drawNativeDialogLayers([
      {active:Boolean(this.unitInfoView),draw:()=>this.drawNativeUnitInfo()},
      {active:Boolean(this.saveDialogMode),draw:()=>this.drawNativeSaveDialog()},
      {active:Boolean(this.settingsView),draw:()=>this.drawNativeSettings()},
      {active:Boolean(this.toolbarDialog),draw:()=>this.drawNativeToolbarDialog()},
      {active:Boolean(this.confirmView),draw:()=>this.drawNativeConfirm()},
      {active:Boolean(this.mainMenuView),draw:()=>this.drawNativeMainMenu()},
      {active:false,draw:()=>this.drawNativeSmallMap()},
      {active:Boolean(this.dialogueView),draw:()=>this.drawNativeDialogue()}
    ]);
    // Resource-297 is a set of native child windows above the mode-2 client.
    // They remain visible over the in-client dialogue surface, while later
    // modal dialogs still own the foreground.
    this.drawNativeFloatingCommands();
    this.drawNativeDialogLayers([
      {active:Boolean(this.partySetupView),draw:()=>this.drawNativePartySetup()},
      {active:Boolean(this.shopView),draw:()=>this.drawNativeShop()},
      {active:Boolean(this.compactConfirmDialog),
        draw:()=>this.drawNativeCompactConfirm()},
      {active:Boolean(this.numericDialog),
        draw:()=>this.drawNativeNumericDialog()},
      {active:Boolean(this.strategyDetailView),
        draw:()=>this.drawNativeStrategyDetail()}
    ]);
  }

  /**
   * A cold application start owns a 640x440 startup client. Until a native
   * scene command has produced a campaign or battle surface, the preloaded
   * battle atlas is not an owner and must never be painted underneath LOGO or
   * menu transitions.
   */
  private drawNativeStartupOwnedSurface():void{
    const c=this.context;
    const still=this.nativeStartupPresentationStill;
    c.fillStyle=still||this.nativeBattleEntryTitleImage?'#f0f0f0':'#000';
    c.fillRect(0,0,VIEW_W,VIEW_H);
    if(this.nativeBattleEntryTitleImage){
      c.drawImage(this.nativeBattleEntryTitleImage,0,0);
      this.drawNativeBattleHud();
    }else if(still){
      const layout=this.activeBattleHeaderLayout();
      const headerRects=[layout.mapName,layout.headerTurnName];
      if(layout.progress){
        headerRects.push({...layout.progress,width:layout.progress.width+1});
      }
      for(const rect of headerRects){
        c.fillStyle='#f0f0f0';
        c.fillRect(rect.x,rect.y,rect.width,rect.height);
        c.fillStyle='#a0a0a0';
        c.fillRect(rect.x-1,rect.y-1,rect.width+2,1);
        c.fillRect(rect.x-1,rect.y-1,1,rect.height+2);
        c.fillStyle='#ffffff';
        c.fillRect(rect.x-1,rect.y+rect.height,rect.width+2,1);
        c.fillRect(rect.x+rect.width,rect.y-1,1,rect.height+2);
      }
      this.drawNativeToolbar(false);
      this.drawNativeToolbarBaselines();
      this.drawNativeStartupPresentationStill();
    }
    this.drawNativeDialogLayers([
      {active:Boolean(this.saveDialogMode),draw:()=>this.drawNativeSaveDialog()},
      {active:Boolean(this.settingsView),draw:()=>this.drawNativeSettings()},
      {active:Boolean(this.confirmView),draw:()=>this.drawNativeConfirm()},
      {active:Boolean(this.mainMenuView),draw:()=>this.drawNativeMainMenu()}
    ]);
  }

  refreshNativeBattlefieldCells(
    x:number,y:number,columns:number,rows:number
  ):void{
    if(this.campaignMap||!this.map)return;
    const c=this.context;
    const cameraCellX=Math.trunc(this.cameraX/TILE);
    const cameraCellY=Math.trunc(this.cameraY/TILE);
    c.save();
    c.beginPath();
    c.rect(
      BATTLEFIELD_X,BATTLEFIELD_Y,
      BATTLEFIELD_VIEW_W,BATTLEFIELD_VIEW_H
    );
    c.clip();
    c.imageSmoothingEnabled=false;
    for(let cellY=y;cellY<y+rows;cellY++){
      const destinationY=MAP_TOP+cellY*TILE;
      if(destinationY>=BATTLEFIELD_Y+BATTLEFIELD_VIEW_H)continue;
      for(let cellX=x;cellX<x+columns;cellX++){
        const destinationX=cellX*TILE;
        if(destinationX>=BATTLEFIELD_X+BATTLEFIELD_VIEW_W)continue;
        const worldX=(cameraCellX+cellX)&0xff;
        const worldY=(cameraCellY+cellY)&0xff;
        const tileIndex=worldX+worldY*this.state.width;
        if(tileIndex<0||tileIndex>=this.state.width*this.state.height){
          continue;
        }
        const sourceX=(tileIndex%this.state.width)*TILE;
        const sourceY=Math.trunc(tileIndex/this.state.width)*TILE;
        c.drawImage(
          this.map,
          sourceX,sourceY,TILE,TILE,
          destinationX,destinationY,TILE,TILE
        );
      }
    }
    c.restore();
  }

  setNativePresentationDrawSuspended(suspended:boolean):void{
    this.nativePresentationDrawSuspended=suspended;
    if(!suspended)this.nativePresentationFrameDrawn=false;
  }

  /**
   * The browser idle clock stands in for native 0x455CB2. 0x45778F owns the
   * battle surface and action byte +5 while presenting UNIT_SPC/MOV/ATK
   * frames, so the idle message must not run concurrently with that controller
   * or repaint the scene over the frame being held by 0x45137C.
   */
  beginNativeActionPresentationClock():void{
    if(this.nativeActionPresentationClock)return;
    this.nativeActionPresentationClock={
      wasAnimating:this.animating,
      previousPhase:this.nativeAnimationPhaseOverride
    };
    this.animating=true;
    this.nativeAnimationPhaseOverride??=this.animationPhase();
  }

  endNativeActionPresentationClock():void{
    const saved=this.nativeActionPresentationClock;
    if(!saved)return;
    this.nativeActionPresentationClock=undefined;
    this.animating=saved.wasAnimating;
    this.nativeAnimationPhaseOverride=saved.previousPhase;
  }

  drawNativeUnitCell(
    unit:S00UnitView,
    destinationX=this.unitX(unit)*TILE-this.cameraX,
    destinationY=TOP+this.unitY(unit)*TILE-this.cameraY
  ):void{
    if(
      this.nativeActorStatusClass(unit)===3
      ||this.unitHidden(unit)||this.unitHp(unit)<=0||this.hiddenUnits.has(unit)
    )return;
    const image=this.unitImage(unit);
    if(!image)return;
    const frame=nativeActorIdleFrame(
      this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
    );
    const mirrored=this.mirrorsFrame(unit,frame);
    const clipped=this.terrainClippedUnitFrame(
      unit,image,frame,mirrored
    );
    if(clipped){this.context.drawImage(
      clipped,destinationX,destinationY
    );}else{
      this.drawFrame(
        image,frame*TILE,0,TILE,TILE,
        destinationX,destinationY,TILE,TILE,mirrored
      );
    }
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
    );
    this.drawStatusIcon(unit,overlay.icon,destinationX,destinationY);
  }

  async prepareNativeUnitSpecial(art:number):Promise<void>{
    const index=art&0xff;
    if(this.rawSpecialImages.has(index))return;
    const raw=await loadBytes(
      `/assets/native-extracted/Unit_spc/resource_${String(index).padStart(4,'0')}.bin`
    );
    if(raw)this.rawSpecialImages.set(index,raw);
  }

  async prepareNativeUnitActionArt(
    unit:S00UnitView,action:number
  ):Promise<void>{
    const actionByte=action&0xff;
    if([1,2,3,10,11].includes(actionByte)){
      await this.prepareNativeUnitSpecial(this.unitArt(unit));
    }
    if([4,8,9,11,12].includes(actionByte)){
      if(!this.rawMovementImages.has(this.unitArt(unit))){
        const raw=await loadBytes(
          `/assets/native-extracted/Unit_mov/resource_${String(this.unitArt(unit)).padStart(4,'0')}.bin`
        );
        if(raw)this.rawMovementImages.set(this.unitArt(unit),raw);
      }
    }
    if([5,6,7].includes(actionByte)&&!this.rawAttackImages.has(this.unitArt(unit))){
      const raw=await loadBytes(
        `/assets/native-extracted/Unit_atk/resource_${String(this.unitArt(unit)).padStart(4,'0')}.bin`
      );
      if(raw)this.rawAttackImages.set(this.unitArt(unit),raw);
    }
  }

  drawNativeUnitSpecialFrame(
    unit:S00UnitView,frame:number,
    x:number,y:number,width:number,height:number
  ):boolean{
    const raw=this.rawSpecialImages.get(this.unitArt(unit));
    if(!raw)return false;
    const image=this.specialSpriteImage(
      this.unitArt(unit),raw,frame&0xff,[],false
    );
    if(!image)return false;
    this.drawFrame(image,0,0,TILE,TILE,x,y,width,height,false);
    return true;
  }

  /**
   * 0x4591A1 transition buffer before 0x45137C. The selected UNIT_SPC frame
   * is copied as its first `slice` rows into the bottom of a cleared 48x48
   * destination. Palette conversion and terrain masking happen afterward.
   */
  drawNativeUnitPlacementFrame(
    unit:S00UnitView,sliceValue:number,x:number,y:number,
    frameOverride?:number
  ):({
    slice:number;frame:number;inputHash:number;hash:number;nonzero:number;
    rgbaHash:number;rgbaNonzero:number;
    backgroundHash:number;composedHash:number;expectedComposedHash:number;
  })|undefined{
    const raw=this.rawSpecialImages.get(this.unitArt(unit));
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    if(!raw||!palette||!lookup)return undefined;
    const slice=Math.max(1,Math.min(TILE,sliceValue&0xff));
    const frame=frameOverride??nativeActorIdleFrame(
      this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
    );
    const sourceOffset=frame*TILE*TILE;
    if(sourceOffset+TILE*TILE>raw.length)return undefined;
    const indices=new Uint8Array(TILE*TILE);
    const paletteData=new Uint8ClampedArray(TILE*TILE*4);
    for(let row=0;row<slice;row++){
      for(let column=0;column<TILE;column++){
        const sourceIndex=sourceOffset+row*TILE+column;
        const destinationRow=TILE-slice+row;
        const destinationIndex=destinationRow*TILE+column;
        indices[destinationIndex]=raw[sourceIndex]??0;
      }
    }
    const indexHash=(source:Uint8Array)=>{
      let hash=0x811c9dc5;
      for(const value of source)hash=Math.imul(hash^value,0x01000193)>>>0;
      return hash;
    };
    const inputHash=indexHash(indices);
    const terrain=this.state.terrain[
      this.unitY(unit)*this.state.width+this.unitX(unit)
    ]??0xff;
    const maskOffset=nativeUnitTerrainMaskOffset(terrain,TILE);
    if(maskOffset!==undefined){
      const blocked=this.unitTerrainMaskRows.get(`${maskOffset}:${TILE}`);
      if(blocked){
        nativeWriteUnitTerrainMask(
          indices,Uint8Array.from(blocked,value=>value?1:0),
          TILE,TILE,0
        );
      }
    }
    let hash=0x811c9dc5,nonzero=0;
    for(let pixel=0;pixel<indices.length;pixel++){
      const index=indices[pixel]!;
      hash=(Math.imul(hash^index,0x01000193)>>>0);
      if(index===0)continue;
      nonzero++;
      const target=pixel*4;
      paletteData[target]=(palette[index*3+1]??0)*16;
      paletteData[target+1]=(palette[index*3+2]??0)*16;
      paletteData[target+2]=(palette[index*3]??0)*16;
      paletteData[target+3]=255;
    }
    const image=document.createElement('canvas');
    image.width=TILE;image.height=TILE;
    const imageContext=image.getContext('2d');
    if(!imageContext)return undefined;
    const pixels=imageContext.createImageData(TILE,TILE);
    pixels.data.set(paletteData);
    imageContext.putImageData(pixels,0,0);
    const key=`native-placement:${this.unitArt(unit)}:${frame}:${slice}`;
    const clipped=this.terrainClippedUnitFrame(
      unit,image,0,false,key
    );
    const rendered=clipped??image;
    const renderedCanvas=document.createElement('canvas');
    renderedCanvas.width=TILE;renderedCanvas.height=TILE;
    const renderedContext=renderedCanvas.getContext('2d');
    if(!renderedContext)return undefined;
    renderedContext.drawImage(rendered,0,0);
    const rgba=renderedContext.getImageData(0,0,TILE,TILE).data;
    let rgbaHash=0x811c9dc5,rgbaNonzero=0;
    for(const value of rgba)rgbaHash=Math.imul(
      rgbaHash^value,0x01000193
    )>>>0;
    for(let pixel=3;pixel<rgba.length;pixel+=4){
      if(rgba[pixel]!==0)rgbaNonzero++;
    }
    const hashPixels=(data:Uint8ClampedArray):number=>{
      let value=0x811c9dc5;
      for(const channel of data)value=Math.imul(
        value^channel,0x01000193
      )>>>0;
      return value;
    };
    const canCapture=x>=0&&y>=0
      &&x+TILE<=this.context.canvas.width
      &&y+TILE<=this.context.canvas.height;
    const background=canCapture
      ?this.context.getImageData(x,y,TILE,TILE).data
      :new Uint8ClampedArray(TILE*TILE*4);
    const backgroundHash=hashPixels(background);
    const expectedComposed=background.slice();
    for(let pixel=0;pixel<TILE*TILE;pixel++){
      const target=pixel*4;
      if(rgba[target+3]===0)continue;
      expectedComposed.set(rgba.subarray(target,target+4),target);
    }
    // An off-screen transition still produces the native unit surface, but
    // there is no host destination pixel to composite. Keep the expected host
    // hash identical to the sampled background in that case; surface and RGBA
    // comparisons above remain authoritative for the generated unit.
    const expectedComposedHash=canCapture
      ?hashPixels(expectedComposed):backgroundHash;
    this.context.drawImage(rendered,x,y);
    const composedHash=canCapture
      ?hashPixels(this.context.getImageData(x,y,TILE,TILE).data)
      :backgroundHash;
    return {
      slice,frame,inputHash,hash,nonzero,rgbaHash,rgbaNonzero,
      backgroundHash,composedHash,expectedComposedHash
    };
  }

  drawNativeUnitActionFrame(
    unit:S00UnitView,action:number,surfaceOffset:number,
    x:number,y:number,width:number,height:number,callIndex=0
  ):boolean{
    if(this.nativeDialogueActionFrame?.unit===unit){
      this.nativeDialogueActionFrame=undefined;
    }
    const spec=nativeUnitActionFrameSpec(
      action,surfaceOffset,callIndex,this.unitDirection(unit)
    );
    if(!spec)return false;
    let image:HTMLCanvasElement|undefined;
    let mirrored=spec.mirrored===true;
    if(spec.kind==='spc'){
      const raw=this.rawSpecialImages.get(this.unitArt(unit));
      if(raw)image=this.specialSpriteImage(
        this.unitArt(unit),raw,spec.frame,[],false
      );
    }else if(spec.kind==='mov'){
      const raw=this.rawMovementImages.get(this.unitArt(unit));
      if(raw)image=this.indexedSpriteImage(
        this.specialFlashImages,`action-mov:${this.unitArt(unit)}:${spec.frame}`,
        raw,spec.frame*TILE*TILE,TILE,TILE,[],false
      );
    }else{
      const raw=this.rawAttackImages.get(this.unitArt(unit));
      if(raw){
        const attackBank=nativeAttackBankSelection(
          this.unitArt(unit),this.unitDirection(unit)
        );
        mirrored=mirrored!==attackBank.mirrored;
        image=this.attackSpriteImage(
          this.unitArt(unit),raw,attackBank.bank,spec.frame,[]
        );
      }
    }
    if(!image)return false;
    const key=`native-action:${this.unitArt(unit)}:${action&0xff}:`
      +`${surfaceOffset>>>0}:${spec.frame}:${(callIndex>>>0)>=8?1:0}`;
    const clipped=spec.kind==='atk'
      ?this.terrainClippedAttackFrame(
        unit,image,0,0,mirrored,key
      )
      :this.terrainClippedUnitFrame(
        unit,image,0,mirrored,key
      );
    if(clipped){
      this.context.drawImage(clipped,x,y);
      this.nativePresentationFrameDrawn=true;
      this.nativeDialogueActionFrame={
        unit,action:action&0xff,surfaceOffset:surfaceOffset>>>0,
        x,y,width,height,callIndex
      };
      return true;
    }
    this.drawFrame(
      image,0,0,width,height,x,y,width,height,mirrored
    );
    this.nativePresentationFrameDrawn=true;
    this.nativeDialogueActionFrame={
      unit,action:action&0xff,surfaceOffset:surfaceOffset>>>0,
      x,y,width,height,callIndex
    };
    return true;
  }

  /**
   * Host sink for the twelve 0x45137C calls emitted by 0x4570EE. Native
   * clears the 48x48 destination, copies the bottom `slice` rows of the
   * actor's 0x43E572 idle tile, then presents that partial surface.
   */
  drawNativeScriptedAppearanceSlice(
    unit:S00UnitView,slice:number,x:number,y:number
  ):boolean{
    const visible=Math.max(0,Math.min(TILE,Math.trunc(slice)));
    if(visible===0)return false;
    const image=this.unitImage(unit);
    if(!image)return false;
    const frame=nativeActorIdleFrame(
      this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
    );
    const mirrored=this.mirrorsFrame(unit,frame);
    this.drawFrame(
      image,frame*TILE,TILE-visible,TILE,visible,
      x,y+visible,TILE,visible,mirrored
    );
    this.nativePresentationFrameDrawn=true;
    return true;
  }

  private drawNativeDialogueActionFrame():void{
    const frame=this.nativeDialogueActionFrame;
    if(!frame||!this.dialogueView)return;
    this.drawNativeUnitActionFrame(
      frame.unit,frame.action,frame.surfaceOffset,
      frame.x,frame.y,frame.width,frame.height,frame.callIndex
    );
  }

  captureNativePresentationSurface(
    x:number,y:number,width:number,height:number
  ):ImageData|undefined{
    const left=Math.max(0,Math.trunc(x));
    const top=Math.max(0,Math.trunc(y));
    const right=Math.min(this.canvas.width,Math.trunc(x)+width);
    const bottom=Math.min(this.canvas.height,Math.trunc(y)+height);
    if(right<=left||bottom<=top)return undefined;
    return this.context.getImageData(left,top,right-left,bottom-top);
  }

  restoreNativePresentationSurface(
    image:ImageData|undefined,x:number,y:number
  ):void{
    if(!image)return;
    this.context.putImageData(image,Math.trunc(x),Math.trunc(y));
  }

  beginNativeBattlePhaseTransition(
    hatchColor:number,columns:number,rows:number
  ):void{
    this.nativeBattlePhaseTransition={
      columns:columns&0xff,rows:rows&0xff,
      hatchColor:hatchColor&0xff,revealed:new Set(),clearing:false,text:[]
    };
    this.draw();
  }

  setNativeBattlePhaseColumn(column:number):void{
    const transition=this.nativeBattlePhaseTransition;
    if(!transition)return;
    if(transition.clearing)transition.revealed.delete(column&0xff);
    else transition.revealed.add(column&0xff);
  }

  beginNativeBattlePhaseClear():void{
    if(this.nativeBattlePhaseTransition){
      this.nativeBattlePhaseTransition.clearing=true;
    }
  }

  addNativeBattlePhaseText(
    label:string,rect:{left:number;top:number;right:number;bottom:number},
    panelSize:number,color:number,offset:number
  ):void{
    this.nativeBattlePhaseTransition?.text.push({
      label:label.replace(/\0.*$/s,''),
      rect:{...rect},panelSize,color:color&0xff,offset
    });
  }

  endNativeBattlePhaseTransition():void{
    this.nativeBattlePhaseTransition=undefined;
    this.draw();
  }

  private drawNativeBattlePhaseTransition():void{
    const transition=this.nativeBattlePhaseTransition;
    if(!transition||transition.revealed.size===0)return;
    let first=transition.columns;
    let last=-1;
    for(const column of transition.revealed){
      first=Math.min(first,column);
      last=Math.max(last,column);
    }
    if(last<first)return;
    const c=this.context;
    const left=BATTLEFIELD_X+first*TILE;
    const right=BATTLEFIELD_X+(last+1)*TILE;
    c.save();
    c.beginPath();
    c.rect(left,TOP,right-left,transition.rows*TILE);
    c.clip();
    if(!transition.clearing){
      const patternCanvas=document.createElement('canvas');
      patternCanvas.width=2;
      patternCanvas.height=2;
      const patternContext=patternCanvas.getContext('2d');
      if(patternContext){
        patternContext.fillStyle=this.nativeMapPaletteColor(
          transition.hatchColor,'#000000'
        );
        patternContext.fillRect(0,0,1,1);
        patternContext.fillRect(1,1,1,1);
        const pattern=c.createPattern(patternCanvas,'repeat');
        if(pattern){
          c.fillStyle=pattern;
          c.fillRect(left,TOP,right-left,transition.rows*TILE);
        }
      }
    }
    for(const layer of transition.text){
      // 0x47D239 selects entries 0x12/0x24/0x2A from the battle map palette.
      const color=this.nativeMapPaletteColor(layer.color,'#f0f0f0');
      const text=nativeBattlePhaseTextMask(layer.label,layer.panelSize);
      const image=this.nativePackedGlyphMaskImage(
        `phase:${layer.label}`,text.mask,text.width,text.height,color
      );
      c.drawImage(
        image,
        BATTLEFIELD_X+(layer.rect.left+layer.rect.right-text.width)/2
          +layer.offset,
        // 0x41E9B4 centers against the complete GetClientRect result. The
        // battlefield TOP is already represented by the native client rect;
        // adding it again moves phase/turn text 56 pixels down from native.
        (layer.rect.top+layer.rect.bottom-text.height)/2+layer.offset
      );
    }
    c.restore();
  }

  private drawNativeBattleHud(){
    const c=this.context;
    if(this.hudBattleToolbarActive&&this.hudBattleEntryPending){
      // 0x44D427 runs before the compact toolbar's normal paint state. The
      // captured entry frame window-75-2.png contains four full-width owner
      // edge rows above the first button row; painting the later A0/FF bevel
      // here creates a Web-only white strip until 0x44E851 returns command.
      const entryEdge=[0xc0,0xd9,0xf6,0xf0] as const;
      for(let y=0;y<entryEdge.length;y++){
        const shade=entryEdge[y]!;
        c.fillStyle=`rgb(${shade},${shade},${shade})`;
        c.fillRect(0,y,VIEW_W,1);
      }
      c.fillStyle='#f0f0f0';
      c.fillRect(0,entryEdge.length,VIEW_W,MAP_TOP-entryEdge.length);
    }else{
      c.fillStyle=this.hudBattleToolbarActive?'#f0f0f0':'#000';
      c.fillRect(0,0,VIEW_W,MAP_TOP);
    }
    if(this.hudBattleToolbarActive){
      this.drawNativeToolbar();
      if(this.hudBattleEntryPending){
        // 0x413D13 case 3 leaves the toolbar window alive but clears its battle
        // header/progress clients until 0x44E851 returns player command. The
        // Weather child is still present as an empty raised window.
        this.drawNativeBattleEntryWeatherShell();
      }else if(this.hudCompactToolbar&&!this.hudStoryHeaderLabels){
        this.drawNativeWeather();
      }else{
        this.drawNativeSimpleProgressBar();
      }
    }
    if(this.hudBattleToolbarActive&&!this.hudBattleEntryPending&&(
      this.hudBattleActive||this.hudBattlefieldActive
      ||this.hudStoryHeaderLabels
    ))this.drawNativeBattleHeader(
      this.hudBattlefieldActive||this.hudStoryHeaderLabels
      ||(!this.campaignMap&&Boolean(this.hudMapName||this.hudTurnName))
    );
    // 0x475D21/0x476063 create the map-name, turn-name and baseline surfaces
    // as toolbar children. They cannot paint while the toolbar HWND is absent;
    // doing so leaves orphaned white header borders on the black owner client.
    if(this.hudBattleToolbarActive)this.drawNativeToolbarBaselines();
  }

  private drawNativeToolbarBaselines():void{
    const definition=this.activeBattleToolbar();
    const baseline=TOOLBAR_TOP+definition.height+5;
    const c=this.context;
    let x=TOOLBAR_LEFT;
    let groupStart=x;
    for(const button of definition.buttons){
      if(button.separator){
        c.fillStyle='#696969';
        c.fillRect(groupStart,baseline,x-groupStart,1);
        c.fillStyle='#f0f0f0';
        c.fillRect(x,baseline,TOOLBAR_SEPARATOR_ADVANCE,1);
        x+=TOOLBAR_SEPARATOR_ADVANCE;
        groupStart=x;
        continue;
      }
      x+=TOOLBAR_BUTTON_ADVANCE;
    }
    if(x>groupStart){
      c.fillStyle='#696969';
      c.fillRect(groupStart,baseline,x-groupStart,1);
    }
  }

  private drawNativeFloatingCommands():void{
    if(
      this.hudBattlefieldActive
      ||this.mainMenuView
      ||this.nativeStartupPresentationStill
      ||this.nativeStartupPresentationEnabled
    )return;
    const c=this.context;
    const state=this.nativeFloatingWindows.snapshot();
    if(
      state.initialized
      &&state.windows.some(window=>window.visible)
      &&this.nativeFloatingFollowsViewport
      &&(state.x!==VIEW_W||state.y!==VIEW_H)
    ){
      // 0x419F22 re-anchors child windows after the native main-window size
      // change; their offsets remain relative to the client bottom-right.
      this.nativeFloatingWindows.moveAt(VIEW_W,VIEW_H);
    }
    c.save();
    this.nativeFloatingWindows.draw(c);
    c.restore();
  }

  private drawNativeBattleHint():void{
    const hint=this.nativeBattleHint;
    if(!hint)return;
    const c=this.context;
    c.save();
    c.fillStyle='#000000';
    c.fillRect(hint.left,hint.bottomY,hint.panelWidth,0x30);
    c.fillStyle='#04ac00';
    c.fillRect(hint.left,hint.bottomY,hint.panelWidth,1);
    c.fillRect(hint.left,hint.bottomY+0x2f,hint.panelWidth,1);
    const characters=Array.from(hint.text);
    const perLine=Math.max(1,Math.ceil(characters.length/3));
    for(let line=0;line<3;line++){
      const text=characters.slice(line*perLine,(line+1)*perLine).join('');
      if(!text)continue;
      this.drawNativeFontText(
        text,hint.left+Math.trunc(hint.panelWidth/2),
        hint.bottomY+8+line*0x10,
        {align:'center',color:'#04ac00',glyphSource:'game'}
      );
    }
    c.restore();
  }

  private drawNativeBattleHeader(renderLabels=true):void{
    const c=this.context;
    const palette=this.mapPalette;
    const headerLayout=this.activeBattleHeaderLayout();
    const color=(index:number)=>{
      if(!palette||index*3+2>=palette.length)return '#000000';
      return `rgb(${palette[index*3]},${palette[index*3+1]},`
        +`${palette[index*3+2]})`;
    };
    let surface=0x12;
    let rowCount=0,rowWidth=0;
    let textX=0,textY=0;
    const drawState:NativeSurfaceDrawState={
      currentSurface:surface,deferred:true,
      surfaceWidth:new Array<number>(0x14).fill(0),
      surfaceHeight:new Array<number>(0x14).fill(0),
      dirty:{
        x:new Array<number>(0x14).fill(0),
        y:new Array<number>(0x14).fill(0),
        width:new Array<number>(0x14).fill(0),
        height:new Array<number>(0x14).fill(0)
      },
      drawModes:new Array<number>(0x14).fill(0),
      drawMasks:new Array<number>(0x14).fill(0),
      drawValues:new Array<number>(0x14).fill(0),
      drawParametersA:new Array<number>(0x14).fill(0),
      drawParametersB:new Array<number>(0x14).fill(0)
    };
    const patternState:NativeSurfacePatternState={
      currentSurface:surface,drawModes:drawState.drawModes,
      rowCount:0,pattern:new Uint8Array(0x120)
    };
    const rectangleState:NativeSurfaceRectangleState={
      currentSurface:surface,
      originX:new Array<number>(0x14).fill(0),
      originY:new Array<number>(0x14).fill(0)
    };
    const paintPatternRectangle=(
      x:number,y:number,width:number,height:number
    )=>{
      const rect=surface===0x12
        ?headerLayout.mapName
        :headerLayout.headerTurnName;
      if(width<=0||height<=0)return;
      const surfacePixels=new Uint8Array(rect.width*rect.height);
      const clipRects=new Array(rect.width>0?0x14:0).fill(undefined);
      clipRects[surface]={x:0,y:0,right:rect.width-1,bottom:rect.height-1};
      nativeFillSurfacePattern(
        {
          currentSurface:surface,clipRects,
          strides:new Array<number>(0x14).fill(rect.width),
          drawModes:drawState.drawModes,drawValues:drawState.drawValues,
          patternRows:rowCount,pattern:patternState.pattern
        },
        {x,y,right:x+width-1,bottom:y+height-1},
        {
          surfaceBytes:()=>surfacePixels,
          surfaceOffset:(_index,px,py)=>px+py*rect.width,
          flush:(_index,left,top,flushWidth,flushHeight)=>{
            for(let row=0;row<flushHeight;row++){
              for(let column=0;column<flushWidth;column++){
                const value=surfacePixels[
                  left+column+(top+row)*rect.width
                ]??0;
                c.fillStyle=color(value);
                c.fillRect(
                  rect.x+left+column,rect.y+top+row,1,1
                );
              }
            }
          }
        }
      );
      if(rowWidth!==8){
        throw new RangeError('Native header pattern pitch is not eight');
      }
    };
    const paintHeaderFrame=(
      rect:{x:number;y:number;width:number;height:number}
    ):void=>{
      c.fillStyle='#a0a0a0';
      c.fillRect(rect.x-1,rect.y-1,rect.width+2,1);
      c.fillRect(rect.x-1,rect.y-1,1,rect.height+2);
      c.fillStyle='#ffffff';
      c.fillRect(rect.x-1,rect.y+rect.height,rect.width+2,1);
      c.fillRect(rect.x+rect.width,rect.y-1,1,rect.height+2);
    };
    const host:NativeBattleHeaderPaintHost={
      surfaceWidth:headerLayout.mapName.width,
      surfaceHeight:headerLayout.mapName.height,
      selectSurface:(index:number)=>{
        surface=index;
        drawState.currentSurface=index;
        patternState.currentSurface=index;
        rectangleState.currentSurface=index;
        const rect=index===0x12
          ?headerLayout.mapName
          :index===0x13
            ?headerLayout.headerTurnName
            :undefined;
        host.surfaceWidth=rect?.width??0;
        host.surfaceHeight=rect?.height??0;
      },
      beginDrawing:()=>{},
      setRenderMode:(mode:number)=>nativeSetSurfaceDrawMode(drawState,mode),
      setPattern:(pitch:number,rows:number,ink:Uint8Array)=>{
        rowWidth=pitch;
        rowCount=rows;
        nativeSetSurfacePattern(patternState,rows,ink);
      },
      fillRectangle:(
        x:number,y:number,width:number,height:number,operation:number
      )=>nativeDrawSurfaceRectangle(
        rectangleState,x,y,width,height,operation,
        {
          directPattern:rect=>paintPatternRectangle(
            rect.x,rect.y,rect.right-rect.x,rect.bottom-rect.y
          ),
          ditheredPattern:rect=>paintPatternRectangle(
            rect.x,rect.y,rect.right-rect.x,rect.bottom-rect.y
          ),
          maskedPattern:rect=>paintPatternRectangle(
            rect.x,rect.y,rect.right-rect.x+1,rect.bottom-rect.y+1
          ),
          setDither:()=>{}
        }
      ),
      setInk:(foreground,first,second)=>
        nativeSetSurfaceDrawParameters(
          drawState,foreground,first,second
        ),
      measureText:(text:string)=>this.nativeTextDisplayUnits(text),
      setTextRed:()=>{},
      setTextGreen:()=>{},
      setTextBlue:()=>{},
      moveText:(x:number,y:number)=>{textX=x;textY=y;},
      drawText:(text:string)=>{
        if(!renderLabels)return;
        const rect=surface===0x12
          ?headerLayout.mapName
          :headerLayout.headerTurnName;
        this.drawNativeFontText(
          text,rect.x+textX*8,rect.y+textY+8,
          {
            // 0x47622D/0x47631D select foreground 4 and draw the glyph mask
            // directly. The capture contains only the #f0 text ink and the
            // pattern beneath it; the former host outline is not native.
            color:'#f0f0f0',
            shadowMode:false
          }
        );
      },
      mulDiv:(value:number,numerator:number,denominator:number)=>
        denominator===0
          ?-1
          :Math.floor(
            (value*numerator+Math.trunc(denominator/2))/denominator
          ),
      endDrawing:()=>{}
    };
    paintHeaderFrame(headerLayout.mapName);
    paintHeaderFrame(headerLayout.headerTurnName);
    const paintHeaderSurface=(
      rect:{x:number;y:number;width:number;height:number}
    ):void=>{
      for(let y=0;y<rect.height;y++){
        for(let x=0;x<rect.width;x++){
          const ink=NATIVE_BATTLE_HEADER_BACKGROUND[
            (y%0x12)*0x08+(x&0x07)
          ]??0;
          c.fillStyle=color(ink);
          c.fillRect(rect.x+x,rect.y+y,1,1);
        }
      }
    };
    // 0x47EF5F WM_PAINT blits the complete child surface. A blank story
    // header still owns the class-background surface, but must not execute
    // 0x47631D's numeric turn overlay (its first 1/20 width is red).
    paintHeaderSurface(headerLayout.mapName);
    paintHeaderSurface(headerLayout.headerTurnName);
    if(!renderLabels)return;
    const paintLegacyHeaderLabel=(
      text:string,alternate:boolean
    ):void=>{
      const rect=alternate
        ?headerLayout.headerTurnName
        :headerLayout.mapName;
      const encoded=nativeEncodeGbkText(text);
      const legacyHost={
        runtimeModeIsThree:()=>this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
        windowWidth:()=>rect.width,
        windowHeight:()=>rect.height,
        call:(address:string,...args:unknown[]):number=>{
          const number=(index:number)=>Number(args[index]??0);
          if(address==='47cae3'){
            host.selectSurface(number(0)&0xff);
            return 0;
          }
          if(address==='47d1ca'){
            host.setRenderMode(number(0));
            return 0;
          }
          if(address==='47fa40'){
            const offset=number(1);
            if(offset!==0x1b4c0)throw new Error(
              `Unsupported native legacy-header pattern ${offset.toString(16)}`
            );
            return offset;
          }
          if(address==='47d38d'){
            host.setPattern(
              number(0),number(1),NATIVE_BATTLE_HEADER_BACKGROUND
            );
            return 0;
          }
          if(address==='47dbc3'){
            host.fillRectangle(
              number(0),number(1),number(2),number(3),number(4)
            );
            return 0;
          }
          if(address==='47d1f1'){
            host.setInk(number(0),number(1),number(2));
            return 0;
          }
          if(address==='MoveToXY'){
            host.moveText(number(2),number(3));
            return 0;
          }
          if(address==='40faa0'){
            host.drawText(text);
            return 0;
          }
          if(address==='40ed36'||address==='40ec84'
            ||address==='40ecbc'||address==='41e5db'
            ||address==='41e5f6'||address==='475fc7'){
            return 0;
          }
          throw new Error(`Unsupported native legacy-header call ${address}`);
        }
      };
      if(alternate)nativeDrawLegacyTextLineAlternate(encoded,legacyHost);
      else nativeDrawLegacyTextLine(encoded,legacyHost);
    };
    if(this.hudStoryHeaderLabels){
      // 0x47650F / 0x476612 are the story-controlled header surfaces. They
      // replace 0x47631D's numeric turn label instead of feeding that string
      // through the turn-counter formatter.
      paintLegacyHeaderLabel(this.hudMapName,false);
      paintLegacyHeaderLabel(this.hudTurnName,true);
    }else{
      nativeRenderBattleMapName(this.hudMapName,host);
      nativeRenderBattleTurnName(
        this.hudTurnCurrent,this.hudTurnLimit,host
      );
    }
  }

  private syncNativeWindowSize():void{
    let maximized={width:BASE_WINDOW_W,height:BASE_WINDOW_H};
    // 0x42B95E owns the startup presentation before the battle window is
    // resized for the selected scenario. The native startup captures are
    // 640x440; applying the battle maximized geometry here leaves the
    // 640x400 chapter logo surrounded by the still-current battle surface.
    const startupClient=Boolean(
      this.nativeStartupPresentationStill||this.nativeStartupVideoFrame
    );
    if(this.nativeWindowMaximized&&!startupClient){
      const workWidth=window.screen?.availWidth||window.screen?.width
        ||document.documentElement.clientWidth;
      const workHeight=window.screen?.availHeight||window.screen?.height
        ||document.documentElement.clientHeight;
      const viewBytes=new Uint8Array(0x44);
      const viewData=new DataView(viewBytes.buffer);
      viewData.setUint32(0x00,1,true);
      // 0x47B75A consumes the desktop work area through SPI_GETWORKAREA.
      // In the browser host the document viewport is the corresponding work
      // area; the physical monitor can be larger than the Web window.
      viewData.setUint32(0x2c,workWidth,true);
      viewData.setUint32(0x30,workHeight,true);
      viewData.setUint32(0x34,this.state.width*TILE,true);
      viewData.setUint32(0x38,this.state.height*TILE,true);
      viewData.setUint32(0x40,8,true);
      const info={
        maxSizeWidth:0,maxSizeHeight:0,maxTrackWidth:0,maxTrackHeight:0,
        minTrackWidth:0,minTrackHeight:0
      };
      nativeBattleWindowMinMaxInfo(
        {bytes:viewBytes},this.canvas,info,{
          systemMetric:index=>index===0
            ?workWidth:index===1?workHeight:
            index===0x0f?20:index===4?23:index===0x37?19:0,
          workArea:()=>({
            left:0,top:0,
            right:workWidth,bottom:workHeight
          }),
          adjustWindowRect:rect=>({
            // AdjustWindowRect reports eight-pixel non-client borders for
            // 0x23F0000 on the captured Windows desktop. The previous seven-
            // pixel approximation shortened both the maximized client width
            // and height by two pixels.
            left:rect.left-8,top:rect.top-8,
            right:rect.right+8,bottom:rect.bottom+8
          }),
          windowStyle:()=>0x23f0000
        }
      );
      maximized={
        width:info.maxSizeWidth-6,
        height:info.maxSizeHeight-49
      };
    }
    let width=maximized.width;
    let height=Math.min(
      maximized.height,
      Math.max(
        BASE_WINDOW_H,
        (window.screen?.availHeight||window.screen?.height
          ||document.documentElement.clientHeight)-NATIVE_WINDOW_CHROME_HEIGHT
      )
    );
    const include=(template:NativeDialogTemplate|undefined)=>{
      const windowSize=template?.nativeWindowPixels;
      if(!windowSize)return;
      width=Math.max(width,windowSize[0]);
      height=Math.max(height,windowSize[1]);
    };
    include(this.actionMenuTemplate);
    include(this.strategyMenuTemplate);
    include(this.unitInfoTemplate);
    include(this.settingsTemplate);
    if(this.partySetupView)include(this.partySetupTemplate);
    if(this.saveDialogMode){
      include(this.saveDialogTemplates.get(
        this.saveDialogMode==='save'?338:337
      ));
    }
    if(this.toolbarDialog){
      include(this.toolbarDialogTemplates.get(this.toolbarDialog.templateId));
    }
    if(this.shopView){
      include(this.toolbarDialogTemplates.get(this.shopView.resourceId));
    }
    if(this.strategyDetailView)include(this.toolbarDialogTemplates.get(285));
    if(this.numericDialog)include(this.toolbarDialogTemplates.get(320));
    if(this.compactConfirmDialog){
      include(this.toolbarDialogTemplates.get(346));
    }
    if(this.mainMenuView)include(this.toolbarDialogTemplates.get(193));
    // Campaign/story scenes are 640x400 surfaces whose native client origin is
    // 0x28. The battle map keeps the 0x38 range-view origin; only its
    // maximized client reserves the final eight rows. Treating every
    // non-maximized window as a story scene shifted battles, while keeping
    // 0x38 for campaign scenes shifted the complete slot-9 scene down 16px.
    const scenePresentation=Boolean(this.campaignMap);
    const previousTop=TOP;
    TOP=scenePresentation?0x28:0x38;
    MAP_TOP=TOP;
    BATTLEFIELD_Y=TOP;
    NATIVE_BATTLE_VIEW_ORIGIN_Y=TOP;
    if(width!==VIEW_W||height!==VIEW_H||TOP!==previousTop){
      VIEW_W=width;
      VIEW_H=height;
      BATTLEFIELD_VIEW_W=Math.max(1,VIEW_W);
      BATTLEFIELD_VIEW_H=Math.max(1,VIEW_H-TOP);
      this.canvas.width=width;
      this.canvas.height=height;
      this.nativeSurfaceInitialized=false;
      this.context.imageSmoothingEnabled=false;
    }
    this.syncCanvasDisplaySize();
    this.syncNativeBattlefieldRangeView();
  }

  private syncNativeBattlefieldRangeView():void{
    if(
      this.battlefieldRangeViewWidth===BATTLEFIELD_VIEW_W
      &&this.battlefieldRangeViewHeight===BATTLEFIELD_VIEW_H
    )return;
    this.battlefieldRangeViewWidth=BATTLEFIELD_VIEW_W;
    this.battlefieldRangeViewHeight=BATTLEFIELD_VIEW_H;
    const view=new DataView(this.battlefieldRangeView.bytes.buffer);
    view.setInt32(0x2c,VIEW_W,true);
    view.setInt32(0x30,VIEW_H,true);
    nativeInitializeBattlefieldRangeView(
      this.battlefieldRangeView,0,TOP,
      BATTLEFIELD_VIEW_W,BATTLEFIELD_VIEW_H,
      this.state.width,this.state.height
    );
    nativeSetBattlefieldOverlayMask(this.battlefieldRangeView,0x1f);
  }

  nativeBattlefieldCursorCell(){
    return {
      x:this.battlefieldRangeView.bytes[0x54]??0xff,
      y:this.battlefieldRangeView.bytes[0x55]??0xff
    };
  }

  nativeHoveredUnitSlotAtCell(x:number,y:number):number|undefined {
    const unit=this.hoveredUnit;
    return unit&&this.unitX(unit)===x&&this.unitY(unit)===y?unit.slot:undefined;
  }

  nativeBattlefieldRangeViewBytes():Uint8Array{
    this.syncNativeBattlefieldRangeView();
    return this.battlefieldRangeView.bytes;
  }

  /** Populate the Win32 work-area fields retained by the native range view. */
  finalizeNativeBattleRangeView():void{
    const view=new DataView(this.battlefieldRangeView.bytes.buffer);
    const workWidth=window.screen?.availWidth||window.screen?.width
      ||document.documentElement.clientWidth;
    const workHeight=window.screen?.availHeight||window.screen?.height
      ||document.documentElement.clientHeight;
    const maximizedClientWidth=Math.max(BATTLEFIELD_VIEW_W,workWidth-24);
    view.setInt32(0x1c,maximizedClientWidth,true);
    view.setInt32(0x20,BATTLEFIELD_VIEW_H,true);
    view.setInt32(0x24,workWidth,true);
    view.setInt32(0x28,workHeight,true);
    view.setInt32(0x2c,workWidth,true);
    view.setInt32(0x30,workHeight,true);
    // 0x451AB5 and the surrounding window setup intentionally leave
    // +0x44..+0x47 untouched. Those four exclusion-rectangle bytes belong to
    // 0x453C17 and must not be synthesized from the viewport dimensions:
    // doing so makes the +0x50 unit-information pending flag exclude the
    // entire map once a unit is hovered or selected.
    view.setInt32(0x50,0,true);
  }

  syncNativeSmallMapViewportState(originX=0,originY=0):void{
    const view=new DataView(this.battlefieldRangeView.bytes.buffer);
    this.smallMapViewport.left=
      Math.trunc((view.getUint32(0x04,true)*6)/0x30)+originX;
    this.smallMapViewport.top=
      Math.trunc((view.getUint32(0x08,true)*6)/0x30)+originY;
    this.smallMapViewport.right=this.smallMapViewport.left-1+
      Math.trunc((view.getUint32(0x14,true)*6)/0x30);
    this.smallMapViewport.bottom=this.smallMapViewport.top-1+
      Math.trunc((view.getUint32(0x18,true)*6)/0x30);
    this.smallMapViewport.visible=true;
    const memory=this.state.memory;
    memory.writeU32(0x004b3d08+0x50c,this.smallMapViewport.left>>>0);
    memory.writeU32(0x004b3d08+0x510,this.smallMapViewport.top>>>0);
    memory.writeU32(0x004b3d08+0x514,this.smallMapViewport.right>>>0);
    memory.writeU32(0x004b3d08+0x518,this.smallMapViewport.bottom>>>0);
    memory.writeU8(0x004b3d08+0x51c,1);
    memory.writeU8(0x004b3d08+0x520,1);
  }

  private syncCanvasDisplaySize():void{
    this.canvas.style.width=`${VIEW_W}px`;
    this.canvas.style.height=`${VIEW_H}px`;
  }

  private activeBattleToolbar():BattleToolbarDefinition{
    return (this.hudCompactToolbar&&!this.hudStoryHeaderLabels
      ?compactBattleToolbar:battleToolbar) as BattleToolbarDefinition;
  }

  private activeBattleHeaderLayout():{
    mapName:{x:number;y:number;width:number;height:number};
    headerTurnName:{x:number;y:number;width:number;height:number};
    weather:{x:number;y:number;width:number;height:number};
    progress?:{x:number;y:number;width:number;height:number};
  }{
    if(!this.hudCompactToolbar||this.hudStoryHeaderLabels){
      return NATIVE_BATTLE_HUD_FULL_SURFACE_LAYOUT;
    }
    // The header controls are child windows of the compact ToolbarWindow32.
    // Their HWND rectangles are relative to the 3px/46px main-window
    // non-client origin; the 968x832 reference client frame places their
    // visible surfaces one pixel right and three pixels below the DLU-template
    // origin. Hosts using the eight-pixel AdjustWindowRect path expose a
    // two-pixel wider 970-pixel client while retaining those child origins.
    const source=NATIVE_BATTLE_HUD_COMPACT_SURFACE_LAYOUT;
    return {
      mapName:{...source.mapName,x:source.mapName.x+1,y:source.mapName.y+3},
      headerTurnName:{
        ...source.headerTurnName,
        x:source.headerTurnName.x+1,y:source.headerTurnName.y+3
      },
      weather:source.weather
    };
  }

  private drawNativeToolbar(showIndicators=true){
    const compact=this.hudCompactToolbar&&!this.hudStoryHeaderLabels;
    const image=compact?this.compactToolbarImage:this.toolbarImage;
    const disabledImage=compact
      ?this.compactDisabledToolbarImage:this.disabledToolbarImage;
    if(!image)return;
    const definition=this.activeBattleToolbar();
    const toolbarTop=TOOLBAR_TOP;
    const c=this.context;
    let toolbarWidth=compact?TOOLBAR_LEFT:0;
    for(const button of definition.buttons){
      toolbarWidth+=button.separator
        ?TOOLBAR_SEPARATOR_ADVANCE:TOOLBAR_BUTTON_ADVANCE;
    }
    if(!this.hudBattleEntryPending){
      c.fillStyle='#a0a0a0';
      c.fillRect(0,0,toolbarWidth,1);
      c.fillStyle='#ffffff';
      c.fillRect(0,1,toolbarWidth,1);
    }
    let x=compact?TOOLBAR_LEFT:0;
    for(const button of definition.buttons){
      if(button.separator){
        x+=TOOLBAR_SEPARATOR_ADVANCE;
        continue;
      }
      const buttonHeight=definition.height+5;
      const buttonBottom=toolbarTop+buttonHeight-1;
      c.fillStyle='#f0f0f0';
      c.fillRect(x,toolbarTop,TOOLBAR_BUTTON_WIDTH,buttonHeight);
      c.fillStyle='#ffffff';
      c.fillRect(x,toolbarTop,TOOLBAR_BUTTON_WIDTH,1);
      c.fillRect(x,toolbarTop,1,buttonHeight);
      c.fillStyle='#e3e3e3';
      c.fillRect(x+1,toolbarTop+1,TOOLBAR_BUTTON_WIDTH-2,1);
      c.fillRect(x+1,toolbarTop+1,1,buttonHeight-2);
      c.fillStyle='#a0a0a0';
      c.fillRect(
        x+1,buttonBottom,
        TOOLBAR_BUTTON_WIDTH-2,1
      );
      c.fillRect(
        x+TOOLBAR_BUTTON_WIDTH-1,toolbarTop+1,
        1,buttonHeight-1
      );
      c.fillStyle='#696969';
      c.fillRect(
        x+TOOLBAR_BUTTON_WIDTH,toolbarTop,1,buttonHeight
      );
      c.fillRect(x,buttonBottom+1,TOOLBAR_BUTTON_WIDTH+1,1);
      if(this.nativeToolbarCommandEnabled(button.commandId)){
        c.drawImage(
          this.nativeToolbarCell(button.bitmapIndex,image,false),
          x+TOOLBAR_BITMAP_INSET_X,toolbarTop+TOOLBAR_BITMAP_INSET_Y
        );
      }else if(disabledImage){
        c.drawImage(
          disabledImage,button.bitmapIndex*(definition.width+1),0,
          definition.width+1,definition.height+1,
          x+TOOLBAR_BITMAP_INSET_X,toolbarTop+TOOLBAR_BITMAP_INSET_Y,
          definition.width+1,definition.height+1
        );
      }else{
        c.drawImage(
          this.nativeToolbarCell(button.bitmapIndex,image,true),
          x+TOOLBAR_BITMAP_INSET_X,toolbarTop+TOOLBAR_BITMAP_INSET_Y
        );
      }
      x+=TOOLBAR_BUTTON_ADVANCE;
    }
    if(compact||!showIndicators)return;
    const indicatorPositions=[
      {x:0x142,y:0x18},
      {x:0x222,y:0x18}
    ] as const;
    for(let index=0;index<indicatorPositions.length;index++){
      const image=this.toolbarIndicatorImages[index];
      if(!image)continue;
      c.drawImage(
        this.nativeToolbarIndicator(image),
        indicatorPositions[index]!.x,indicatorPositions[index]!.y
      );
    }
  }

  private nativeToolbarIndicator(image:HTMLImageElement):HTMLCanvasElement{
    const key=`indicator-key:${image.currentSrc}`;
    const cached=this.nativeToolbarDisabledImages.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    context.drawImage(image,0,0);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    for(let offset=0;offset<pixels.data.length;offset+=4){
      // 0x4613F3 uses (247,0,255) as the native magenta transparency key.
      if(pixels.data[offset]===0xf7&&pixels.data[offset+1]===0
        &&pixels.data[offset+2]===0xff)pixels.data[offset+3]=0;
    }
    context.putImageData(pixels,0,0);
    this.nativeToolbarDisabledImages.set(key,canvas);
    return canvas;
  }

  private nativeToolbarCell(
    bitmapIndex:number,image:HTMLImageElement,disabled:boolean
  ):HTMLCanvasElement{
    const key=`${bitmapIndex}:${disabled}:${image.currentSrc}`;
    const cached=this.nativeToolbarDisabledImages.get(key);
    if(cached)return cached;
    const definition=this.activeBattleToolbar();
    const canvas=document.createElement('canvas');
    canvas.width=definition.width;
    canvas.height=definition.height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    context.drawImage(
      image,bitmapIndex*definition.width,0,
      definition.width,definition.height,
      0,0,definition.width,definition.height
    );
    const pixels=context.getImageData(
      0,0,definition.width,definition.height
    );
    for(let offset=0;offset<pixels.data.length;offset+=4){
      const red=pixels.data[offset]!;
      const green=pixels.data[offset+1]!;
      const blue=pixels.data[offset+2]!;
      if(red===0xc0&&green===0xc0&&blue===0xc0){
        pixels.data[offset+3]=0;
        continue;
      }
      if(disabled&&!(red===0xff&&green===0xff&&blue===0xff)){
        // Native disabled icons are a mask. White highlight pixels survive;
        // every other opaque image pixel uses the single #a0a0a0 ink value.
        pixels.data[offset]=0xa0;
        pixels.data[offset+1]=0xa0;
        pixels.data[offset+2]=0xa0;
      }
    }
    context.putImageData(pixels,0,0);
    this.nativeToolbarDisabledImages.set(key,canvas);
    return canvas;
  }

  nativeDisabledToolbarImage(
    bitmapIndex:number,image:HTMLImageElement
  ):HTMLCanvasElement{
    return this.nativeToolbarCell(bitmapIndex,image,true);
  }

  private drawNativeWeather(){
    let weatherIndex=0;
    try{
      weatherIndex=nativeWeatherDisplayIndex({
        bytes:this.state.memory.bytes.subarray(
          NATIVE_WEATHER_CONFIG_BASE-this.state.memory.base,
          NATIVE_WEATHER_CONFIG_BASE-this.state.memory.base+0x20
        )
      });
    }catch{}
    const frameIndex=this.state.memory.readU8(0x004b3d08+0x18)&3;
    const frames=this.weatherFrames[weatherIndex];
    const frame=frames?.[frameIndex]??frames?.[0];
    const weather=this.activeBattleHeaderLayout().weather;
    if(!frame)return;
    const context=this.context;
    const outerWidth=weather.width+2,outerHeight=weather.height+4;
    context.fillStyle='#f0f0f0';
    context.fillRect(weather.x,weather.y,outerWidth,outerHeight);
    context.fillStyle='#ffffff';
    context.fillRect(weather.x,weather.y,outerWidth,1);
    context.fillRect(
      weather.x+outerWidth-1,weather.y+2,1,weather.height+2
    );
    context.fillRect(
      weather.x,weather.y+outerHeight-1,outerWidth,1
    );
    context.fillStyle='#a0a0a0';
    context.fillRect(weather.x,weather.y+2,outerWidth-1,1);
    context.fillRect(weather.x,weather.y+2,1,weather.height+1);
    context.drawImage(frame,weather.x+1,weather.y+3);
  }

  /**
   * Empty Weather child captured during the 0x44D427/0x413D13 entry interval.
   * The 216x50 client is inset by its native raised edge; the surrounding
   * one-pixel owner shadow starts at (x-1,y+2), not at the later loaded image
   * origin. Keeping the shell visible prevents the toolbar child row from
   * collapsing into an unexplained blank band before 0x44E851.
   */
  private drawNativeBattleEntryWeatherShell():void{
    const weather=this.activeBattleHeaderLayout().weather;
    const c=this.context;
    const left=weather.x-1;
    const right=weather.x+weather.width;
    const top=weather.y+2;
    const bottom=weather.y+weather.height+4;
    const fill=(x:number,y:number,width:number,shade:number)=>{
      c.fillStyle=`rgb(${shade},${shade},${shade})`;
      c.fillRect(x,y,width,1);
    };
    fill(left,top,1,201);
    fill(weather.x,top,weather.width,192);
    fill(right,top,1,238);
    fill(right+1,top,1,242);
    fill(left,top+1,1,176);
    fill(weather.x,top+1,1,198);
    fill(weather.x+1,top+1,weather.width-1,208);
    fill(right,top+1,1,246);
    fill(right+1,top+1,1,243);
    for(let y=top+2;y<=bottom-2;y++){
      fill(left,y,1,176);
      fill(weather.x,y,1,224);
      fill(weather.x+1,y,weather.width-1,240);
      fill(right,y,1,252);
      fill(right+1,y,1,243);
    }
    fill(left,bottom-1,1,222);
    fill(weather.x,bottom-1,1,243);
    fill(weather.x+1,bottom-1,weather.width-1,249);
    fill(right,bottom-1,1,254);
    fill(right+1,bottom-1,1,243);
    fill(left,bottom,1,245);
    fill(weather.x,bottom,weather.width+1,246);
    fill(right+1,bottom,1,241);
  }

  private drawNativeSimpleProgressBar(){
    const rect=this.activeBattleHeaderLayout().progress;
    if(!rect)return;
    const value=this.nativeProgressGaugeDisplay
      ??this.state.memory.readU8(0x004b0782);
    let pattern=NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.low;
    const c=this.context;
    c.fillStyle='#a0a0a0';
    c.fillRect(rect.x-1,rect.y-1,rect.width+2,1);
    c.fillRect(rect.x-1,rect.y-1,1,rect.height+2);
    c.fillStyle='#ffffff';
    c.fillRect(rect.x-1,rect.y+rect.height,rect.width+2,1);
    c.fillRect(rect.x+rect.width+1,rect.y-1,1,rect.height+2);
    const color=(index:number)=>{
      if(!this.mapPalette||index*3+2>=this.mapPalette.length)return '#000000';
      return `rgb(${this.mapPalette[index*3]},${
        this.mapPalette[index*3+1]
      },${this.mapPalette[index*3+2]})`;
    };
    const fillPattern=(
      left:number,top:number,right:number,bottom:number
    )=>{
      for(let y=top;y<=bottom;y++){
        for(let x=left;x<=right;x++){
          c.fillStyle=color(pattern[(y&7)*8+(x&7)]??0);
          c.fillRect(rect.x+x,rect.y+y,1,1);
        }
      }
    };
    nativeDrawSimpleProgressBar(value,{
      runtimeModeIsThree:()=>this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
      call:(address,...args)=>{
        if(address==='47fa40'){
          const offset=Number(args[1]??0);
          const selected=offset===0
            ?NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.low
            :offset===0x40
              ?NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.mid
              :offset===0xc0
                ?NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.high
                :undefined;
          if(!selected)throw new Error(
            `Unsupported native simple-progress pattern ${offset.toString(16)}`
          );
          pattern=selected;
          return offset;
        }
        if(address==='47d38d'){
          if(Number(args[0])!==8||Number(args[1])!==8){
            throw new Error('Native simple-progress pattern is not 8x8');
          }
          return 0;
        }
        if(address==='47dbc3'){
          fillPattern(
            Number(args[0]),Number(args[1]),
            Number(args[2]),Number(args[3])
          );
          return 0;
        }
        if(address==='47cae3'||address==='47d1ca'
          ||address==='47d1f1'||address==='41e5db'
          ||address==='41e5f6'||address==='475fc7'){
          return 0;
        }
        throw new Error(`Unsupported native simple-progress call ${address}`);
      }
    });
  }

  private drawHudWindow(
    rect:{x:number;y:number;width:number;height:number},text:string,
    font:string,align:'left'|'center',color='#000000',raised=false,
    background='#f0f0f0',shadowColor?:string
  ){
    if(!text)return;
    const c=this.context;
    c.save();
    c.fillStyle=background;
    c.fillRect(rect.x,rect.y,rect.width,rect.height);
    c.fillStyle=background==='#000080'
      ?'#808080'
      :raised?'#ffffff':'#a0a0a0';
    c.fillRect(rect.x,rect.y,rect.width,1);
    c.fillRect(rect.x,rect.y,1,rect.height);
    c.fillStyle=background==='#000080'
      ?'#ffffff'
      :raised?'#a0a0a0':'#ffffff';
    c.fillRect(rect.x,rect.y+rect.height-1,rect.width,1);
    c.fillRect(rect.x+rect.width-1,rect.y,1,rect.height);
    c.beginPath();
    c.rect(rect.x+3,rect.y+3,rect.width-6,rect.height-6);
    c.clip();
    this.drawNativeFontText(
      text,align==='center'?rect.x+rect.width/2:rect.x+1,
      rect.y+rect.height/2,{
        font,color,align,
        shadowMode:shadowColor!==undefined,
        shadowColor
      }
    );
    c.restore();
  }

  private drawNativeActionMenu(){
    const placement=this.actionMenuPlacement;
    const template=this.actionMenuTemplate;
    if(!placement||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[89,122];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[83,116];
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const c=this.context;
    c.save();
    c.translate(placement.x,placement.y);
    c.imageSmoothingEnabled=false;
    this.drawNativePopupFrame(windowWidth,windowHeight);
    // Native GDI client capture of resource 279: the client's top and left
    // highlight are white, while the bottom and right shadow are #696969.
    // The former reversed black/white outline was a Web-only substitute.
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#696969';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
    // The dialog itself is also initialized with the native system-face
    // brush. Gaps between the resource's child controls therefore carry the
    // same 48x48 pattern, anchored at the dialog client origin.
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    const iconByControl:Record<number,number>={0x507:0,0x508:1,0x509:2,0x50b:3};
    for(const control of template.controls){
      if(!control.nativeRectPixels)continue;
      const [x,y,width,height]=control.nativeRectPixels;
      const label=typeof control.text==='string'?control.text:'';
      const iconIndex=iconByControl[control.id];
      this.drawNativeDialogButton(
        borderX+x,borderY+y,width,height,label,
        placement.enabled[control.id]!==false,
        iconIndex===undefined?undefined:this.actionMenuIcons[iconIndex],
        undefined,
        this.actionMenuPointer?.controlId===control.id
          ?(this.actionMenuPointer.pressed?'pressed':'hover')
          :'normal',
        control.style,this.actionMenuFocusControlId===control.id,
        iconIndex===undefined?undefined:this.actionMenuDisabledIcons[iconIndex],
        true,{x,y}
      );
    }
    c.restore();
  }

  private nativeSystemFacePatternImage():HTMLCanvasElement{
    const cached=this.nativeSystemFacePatternCanvas;
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=nativeSystemFacePattern.width;
    canvas.height=nativeSystemFacePattern.height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    const image=context.createImageData(canvas.width,canvas.height);
    for(let index=0;index<nativeSystemFacePatternBytes.length;index++){
      const sourceIndex=nativeSystemFacePatternBytes[index]!;
      const shade=nativeSystemFacePattern.shadeByIndex[
        String(sourceIndex) as keyof typeof nativeSystemFacePattern.shadeByIndex
      ]??0;
      const output=index*4;
      image.data[output]=shade;
      image.data[output+1]=shade;
      image.data[output+2]=shade;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    this.nativeSystemFacePatternCanvas=canvas;
    return canvas;
  }

  private fillNativeSystemFace(
    x:number,y:number,width:number,height:number,
    anchorX?:number,anchorY?:number
  ):void{
    const pattern=this.nativeSystemFacePatternImage();
    const c=this.context;
    const patternWidth=pattern.width;
    const patternHeight=pattern.height;
    // 0x4710C8 derives the brush origin in the top-level window's client
    // coordinates. The Canvas transform already contains that root-to-dialog
    // translation, so preserve it instead of restarting every child at (0,0).
    const transform=c.getTransform();
    const resolvedAnchorX=anchorX??(transform.e+x);
    const resolvedAnchorY=anchorY??(transform.f+y);
    const offsetX=((Math.trunc(resolvedAnchorX)%patternWidth)+patternWidth)
      %patternWidth;
    const offsetY=((Math.trunc(resolvedAnchorY)%patternHeight)+patternHeight)
      %patternHeight;
    c.save();
    c.beginPath();
    c.rect(x,y,width,height);
    c.clip();
    for(let sourceY=-offsetY;sourceY<height;sourceY+=patternHeight){
      for(let sourceX=-offsetX;sourceX<width;sourceX+=patternWidth){
        c.drawImage(pattern,x+sourceX,y+sourceY);
      }
    }
    c.restore();
  }

  private fillNativeDialogClientFace(
    x:number,y:number,width:number,height:number,
    windowOrigin=false
  ):void{
    this.nativeDialogPatternOrigin={x,y};
    // Resource 348 paints from the owner's top-level client origin. Other
    // child-dialog surfaces retain their local 0x4710C8 brush anchor, which is
    // observable in the action-menu and unit-info captured-system-face cases.
    this.fillNativeSystemFace(
      x,y,width,height,windowOrigin?undefined:0,windowOrigin?undefined:0
    );
  }

  private nativeListSurfaceImage(
    kind:'normalEven'|'normalOdd'|'selected'|'saveSelected'
      |'unavailableSelected'
  ):HTMLCanvasElement{
    const cached=this.nativeListSurfaceCanvases.get(kind);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=nativeSystemFacePattern.width;
    canvas.height=nativeSystemFacePattern.height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    const image=context.createImageData(canvas.width,canvas.height);
    const shades=NATIVE_UI_LIST_SURFACE[kind] as Record<
      number,readonly [number,number,number]
    >;
    for(let index=0;index<nativeSystemFacePatternBytes.length;index++){
      const sourceIndex=nativeSystemFacePatternBytes[index]!;
      const color=shades[sourceIndex];
      if(!color)throw new RangeError(
        `Unmapped native list pattern index ${sourceIndex}`
      );
      const output=index*4;
      image.data[output]=color[0];
      image.data[output+1]=color[1];
      image.data[output+2]=color[2];
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    this.nativeListSurfaceCanvases.set(kind,canvas);
    return canvas;
  }

  private fillNativeListSurface(
    x:number,y:number,width:number,height:number,
    kind:'normalEven'|'normalOdd'|'selected'|'saveSelected'
      |'unavailableSelected',
    phaseX=x,phaseY=y
  ):void{
    const pattern=this.nativeListSurfaceImage(kind);
    const c=this.context;
    const offsetX=((Math.trunc(phaseX)%pattern.width)+pattern.width)%pattern.width;
    const offsetY=((Math.trunc(phaseY)%pattern.height)+pattern.height)%pattern.height;
    c.save();
    c.beginPath();
    c.rect(x,y,width,height);
    c.clip();
    for(let sourceY=-offsetY;sourceY<height;sourceY+=pattern.height){
      for(let sourceX=-offsetX;sourceX<width;sourceX+=pattern.width){
        c.drawImage(pattern,x+sourceX,y+sourceY);
      }
    }
    c.restore();
  }

  /**
   * Standard (non-owner-draw) Win32 ComboBox face from the live KANKYOU
   * capture. Resource 1488 is CBS_DROPDOWNLIST, so 0x472000 (ODT_TAB) is not
   * part of this path. The host paints the standard control chrome and uses
   * the captured left-aligned text inset.
   */
  private drawNativeStandardCombo(
    x:number,y:number,width:number,height:number,label:string
  ):void{
    const c=this.context;
    const theme=nativeComboClosedTheme;
    const colors=theme.colors;
    const buttonX=x+width-theme.metrics.buttonOffsetFromRight;
    c.fillStyle=colors.field;
    c.fillRect(x,y,width,height-1);
    c.fillStyle=colors.borderDark;
    c.fillRect(x,y,width-1,1);
    c.fillRect(x,y,1,height-1);
    c.fillStyle=colors.bevelDark;
    c.fillRect(x+1,y+1,width-3,1);
    c.fillRect(x+1,y+1,1,height-3);
    c.fillStyle=colors.bevelLight;
    c.fillRect(x+1,y+height-2,width-2,1);
    c.fillRect(x+width-2,y+1,1,height-2);
    c.fillStyle=colors.field;
    c.fillRect(x+2,y+2,buttonX-x-2,height-4);
    const buttonWidth=width-(buttonX-x);
    c.fillStyle=colors.face;
    c.fillRect(buttonX+1,y+2,buttonWidth-4,height-4);
    c.fillStyle=colors.bevelLight;
    c.fillRect(buttonX,y+2,1,height-4);
    c.fillRect(
      buttonX+1,y+theme.metrics.buttonInnerOffset,
      buttonWidth-4,1
    );
    c.fillStyle=colors.field;
    c.fillRect(buttonX+1,y+3,buttonWidth-4,1);
    c.fillRect(buttonX+1,y+4,1,height-8);
    c.fillStyle=colors.face;
    c.fillRect(buttonX+2,y+4,buttonWidth-6,height-8);
    c.fillStyle=colors.borderDark;
    c.fillRect(buttonX+buttonWidth-4,y+3,1,height-7);
    c.fillRect(buttonX+1,y+height-4,buttonWidth-4,1);
    c.fillStyle=colors.bevelDark;
    c.fillRect(buttonX,y+height-3,buttonWidth-2,1);
    c.fillRect(x+width-3,y+2,1,height-4);
    const arrowX=buttonX+4;
    const arrowY=y+Math.trunc((height-theme.metrics.arrowHeight)/2);
    c.fillStyle=colors.arrow;
    for(let row=0;row<theme.metrics.arrowHeight;row++){
      const rowWidth=theme.metrics.arrowWidth-row*2;
      c.fillRect(arrowX+row,arrowY+row,rowWidth,1);
    }
    c.fillStyle=colors.field;
    c.fillRect(x,y+height-1,width,1);
    this.drawNativeFontText(
      label,x+theme.metrics.textInsetLeft,y+height/2,{
        align:'left',maxWidth:buttonX-x-8,color:colors.text,
        glyphSource:'dialog'
      }
    );
  }

  private drawNativeOwnerDrawTabLabel(
    rect:{left:number;top:number;width:number;height:number},label:string,
    template:NativeDialogTemplate,textOffsetY=0,
    glyphContext?:Omit<NativeTabGlyphContext,'characterIndex'>,
    textNudgeX=0,textNudgeY=0
  ):void{
    const c=this.context;
    const target={
      left:rect.left,top:rect.top,
      right:rect.left+rect.width,bottom:rect.top+rect.height
    };
    nativePaintOwnerDrawTabItem(
      this.ownerDrawTabFrameState,{
        kind:0x65,itemIndex:0,imageIndex:-1,window:'unit-info-tab',
        drawContext:c,background:0x0f,rect:target
      },1,undefined,{
        beginControlDrawing:()=>{},
        rootWindow:()=> 'battle',
        clientPointInRoot:()=>({x:0,y:0}),
        clientRect:()=>target,
        systemColor:index=>index,
        initializeClass8:()=>{},
        initializeClass1:()=>{},
        drawClass8:(_drawContext,_color,fillTarget)=>{
          const area=fillTarget as typeof target;
          this.fillNativeSystemFace(
            area.left,area.top,area.right-area.left,area.bottom-area.top,0,0
          );
          return 1;
        },
        drawClass1:()=>1,
        fillRect:(_drawContext,color,fillTarget)=>{
          const area=fillTarget as typeof target;
          c.fillStyle=`#${color.toString(16).padStart(6,'0')}`;
          c.fillRect(
            area.left,area.top,area.right-area.left,area.bottom-area.top
          );
        },
        itemText:()=>label,
        textExtent:()=>this.measureNativeDialogText(
          label,template,'tab'
        ),
        itemRect:()=>({
          left:0,top:0,right:rect.width,bottom:rect.height
        }),
        drawItemIcon:()=>{},
        isEnabled:()=>true,
        legacyTextShadowEnabled:()=>false,
        renderText:(_drawContext,text,_length,flags,_color,textRect)=>{
          const area=textRect as typeof target;
          const align=(flags&2)!==0
            ?'right'
            :(flags&1)!==0?'center':'left';
          this.drawNativeDialogText(
            text,area.left+textNudgeX,
            area.top+textOffsetY+textNudgeY,
            area.right-area.left,area.bottom-area.top,template,align,'tab',
            glyphContext
          );
        }
      }
    );
  }

  private drawNativeDialogButton(
    x:number,y:number,width:number,height:number,label:string,
    enabled:boolean,icon?:HTMLImageElement,font?:string,
    interaction:'normal'|'hover'|'pressed'='normal',
    style?:number,focusRing=false,
    disabledIcon?:{left:HTMLImageElement;right:HTMLImageElement},
    actionMenuGlyphs=false,
    brushOrigin?:{x:number;y:number},
    singlePixelChrome=false
  ){
    const c=this.context;
    const nativePaint=style===undefined?undefined:nativeResolveButtonPaint(
      style,interaction==='pressed'?4:0,enabled,
      {left:x,top:y,right:x+width,bottom:y+height}
    );
    const pressed=nativePaint?.pressed??interaction==='pressed';
    const buttonKind=style===undefined?0:style&0xf;
    // 0x4719B4 always enters 0x4710C8 with COLOR_BTNFACE before its
    // control-kind branches. When that brush is available it tiles
    // DAT_004B6058 across the full control, including ordinary
    // BS_PUSHBUTTON controls. Resource 279 is painted with the brush origin
    // at the dialog client origin, which its live capture pins independently
    // from the dialog's screen position.
    if(nativePaint){
      const patternOrigin=brushOrigin??(
        this.nativeDialogPatternOrigin
          ?{
            x:x-this.nativeDialogPatternOrigin.x,
            y:y-this.nativeDialogPatternOrigin.y
          }
          :undefined
      );
      this.fillNativeSystemFace(
        x,y,width,height,patternOrigin?.x,patternOrigin?.y
      );
    }else{
      c.fillStyle='#f0f0f0';
      c.fillRect(x,y,width,height);
    }
    if(buttonKind===0){
      if((actionMenuGlyphs||singlePixelChrome)&&!pressed){
        // The live resource-279 client capture has a one-pixel white
        // top/left bevel, not the generic two-line raised highlight, followed
        // by a two-line bottom/right shadow.
        c.fillStyle='#ffffff';
        c.fillRect(x,y,width-1,1);
        c.fillRect(x,y,1,height);
        c.fillStyle='#a0a0a0';
        c.fillRect(x+1,y+height-2,width-2,1);
        c.fillRect(x+width-2,y+1,1,height-2);
        c.fillStyle='#696969';
        c.fillRect(x,y+height-1,width,1);
        c.fillRect(x+width-1,y,1,height);
      }else{
        this.drawNativeDialogPushButtonFrame(x,y,width,height,pressed);
      }
    }else{
      c.fillStyle=pressed?'#646464':'#ffffff';
      c.fillRect(x,y,width,1);c.fillRect(x,y,1,height);
      c.fillStyle=pressed?'#a0a0a0':'#ffffff';
      c.fillRect(x+1,y+1,width-2,1);
      c.fillRect(x+1,y+1,1,height-2);
      c.fillStyle=pressed?'#646464':'#696969';
      c.fillRect(x,y+height-1,width,1);
      c.fillRect(x+width-1,y,1,height);
      c.fillStyle='#a0a0a0';
      c.fillRect(x+1,y+height-2,width-2,1);
      c.fillRect(x+width-2,y+1,1,height-2);
    }
    if(buttonKind===1){
      // BS_DEFPUSHBUTTON adds the native one-pixel #646464 outer frame on
      // every side. The generic push-button frame only owns the top edge.
      c.fillStyle='#a0a0a0';
      c.fillRect(x+2,y+height-3,width-4,1);
      c.fillRect(x+width-3,y+2,1,height-4);
      c.fillStyle='#696969';
      c.fillRect(x+1,y+height-2,width-2,1);
      c.fillRect(x+width-2,y+1,1,height-2);
      c.fillStyle='#646464';
      c.fillRect(x,y,width,1);
      c.fillRect(x,y+height-1,width,1);
      c.fillRect(x,y,1,height);
      c.fillRect(x+width-1,y,1,height);
    }
    const contentRect=nativePaint?.contentRect??{
      left:x+2,top:y+2,right:x+width-2,bottom:y+height-2
    };
    if(icon){
      c.save();
      c.globalAlpha=1;
      nativeDrawButtonIcon(c,contentRect,enabled,3,{
        iconSize:()=>({width:icon.width,height:icon.height}),
        drawIcon:(drawContext,iconX,iconY)=>{
          (drawContext as CanvasRenderingContext2D).drawImage(
            icon,iconX,iconY
          );
        },
        drawDisabledIcon:(drawContext,iconX,iconY,iconWidth,iconHeight)=>{
          if(disabledIcon){
            // 0x472403 draws disabled icons through DrawStateA with flags
            // 0x23. Transparent icon pixels reveal the live button face; only
            // the captured white/gray disabled ink belongs to the image.
            const image=iconX<(contentRect.left+contentRect.right)/2
              ?disabledIcon.left:disabledIcon.right;
            (drawContext as CanvasRenderingContext2D).drawImage(
              image,iconX,iconY
            );
            return;
          }
          const disabled=this.disabledActionMenuIcon(icon);
          const context=drawContext as CanvasRenderingContext2D;
          context.drawImage(
            disabled.highlight,iconX+1,iconY+1,iconWidth,iconHeight
          );
          context.drawImage(
            disabled.shadow,iconX,iconY,iconWidth,iconHeight
          );
        }
      });
      c.restore();
    }
    c.save();
    c.beginPath();
    c.rect(
      contentRect.left,contentRect.top,
      contentRect.right-contentRect.left,
      contentRect.bottom-contentRect.top
    );
    c.clip();
    const textAlign:'left'|'center'|'right'=nativePaint===undefined
      ?'center'
      :(nativePaint.textFlags&2)!==0?'right'
        :(nativePaint.textFlags&1)!==0?'center':'left';
    const labelX=textAlign==='right'
      ?contentRect.right-1
      :textAlign==='left'?contentRect.left+1
        :(contentRect.left+contentRect.right)/2;
    const labelY=(contentRect.top+contentRect.bottom)/2;
    const actionLabelMask=actionMenuGlyphs
      ?nativeCapturedActionMenuLabelMask(
        enabled?'enabled':'disabled',label
      )
      :undefined;
    if(actionLabelMask){
      // 0x4719B4 moves the complete pressed content rectangle. Disabled
      // labels retain DrawState's white highlight, so both their background
      // and gray glyph advance with the same one-pixel offset.
      const pressedLabelOffset=actionMenuGlyphs&&pressed?1:0;
      if(!enabled){
        const background=nativeCapturedActionMenuLabelBackgroundMask(
          pressed?'disabled-pressed':'disabled',label
        );
        if(background){
          c.drawImage(this.nativePackedGlyphMaskImage(
            `action-background:${pressed?'pressed':'normal'}:${label}`,
            background.mask,
            background.width,background.height,'#ffffff'
          ),x+28+pressedLabelOffset,y+4+pressedLabelOffset);
        }
      }
      c.drawImage(this.nativePackedGlyphMaskImage(
        `action:${enabled?'enabled':'disabled'}:${label}`,actionLabelMask.mask,
        actionLabelMask.width,actionLabelMask.height,
        enabled?'#000000':'#a0a0a0'
      ),x+28+pressedLabelOffset,y+4+pressedLabelOffset);
    }else if(enabled){
      this.drawNativeFontText(label,labelX,labelY,{
        align:textAlign,color:'#000000',
        maxWidth:Math.max(1,contentRect.right-contentRect.left),
        glyphSource:'dialog'
      });
    }else{
      this.drawNativeFontText(label,labelX+1,labelY+1,{
        align:textAlign,color:'#ffffff',
        maxWidth:Math.max(1,contentRect.right-contentRect.left),
        glyphSource:'dialog'
      });
      this.drawNativeFontText(label,labelX,labelY,{
        align:textAlign,color:'#a0a0a0',
        maxWidth:Math.max(1,contentRect.right-contentRect.left),
        glyphSource:'dialog'
      });
    }
    if(focusRing&&enabled){
      c.save();
      c.strokeStyle='#000000';
      c.setLineDash([1,1]);
      c.strokeRect(x+3.5,y+3.5,width-7,height-7);
      c.restore();
    }
    c.restore();
  }

  private drawNativeDialogPushButtonFrame(
    x:number,y:number,width:number,height:number,pressed:boolean
  ):void{
    const c=this.context;
    const dark='#696969';
    const shadow='#a0a0a0';
    const light='#e3e3e3';
    const white='#ffffff';
    if(!pressed){
      c.fillStyle=white;c.fillRect(x,y,width-1,1);
      c.fillStyle=dark;c.fillRect(x+width-1,y,1,1);
      c.fillStyle=white;c.fillRect(x,y+1,1,1);
      c.fillStyle=shadow;c.fillRect(x+width-2,y+1,1,1);
      c.fillStyle=dark;c.fillRect(x+width-1,y+1,1,1);
      c.fillStyle=white;c.fillRect(x,y+2,1,height-4);
      c.fillStyle=shadow;c.fillRect(x+width-2,y+2,1,height-4);
      c.fillStyle=dark;c.fillRect(x+width-1,y+2,1,height-4);
      c.fillStyle=white;c.fillRect(x,y+height-2,1,1);
      c.fillStyle=shadow;c.fillRect(x+1,y+height-2,width-2,1);
      c.fillStyle=dark;c.fillRect(x+width-1,y+height-2,1,1);
      c.fillStyle=dark;c.fillRect(x,y+height-1,width,1);
      return;
    }
    c.fillStyle=dark;c.fillRect(x,y,width-1,1);
    c.fillStyle=white;c.fillRect(x+width-1,y,1,1);
    c.fillStyle=dark;c.fillRect(x,y+1,1,1);
    c.fillStyle=shadow;c.fillRect(x+1,y+1,width-3,1);
    c.fillStyle=light;c.fillRect(x+width-2,y+1,1,1);
    c.fillStyle=white;c.fillRect(x+width-1,y+1,1,1);
    c.fillStyle=dark;c.fillRect(x,y+2,1,height-4);
    c.fillStyle=shadow;c.fillRect(x+1,y+2,1,height-4);
    c.fillStyle=light;c.fillRect(x+width-2,y+2,1,height-4);
    c.fillStyle=white;c.fillRect(x+width-1,y+2,1,height-4);
    c.fillStyle=dark;c.fillRect(x,y+height-2,1,1);
    c.fillStyle=light;c.fillRect(x+1,y+height-2,width-2,1);
    c.fillStyle=white;c.fillRect(x+width-1,y+height-2,1,1);
    c.fillStyle=white;c.fillRect(x,y+height-1,width,1);
  }

  private disabledActionMenuIcon(icon:HTMLImageElement){
    const cached=this.disabledActionMenuIcons.get(icon);
    if(cached)return cached;
    const silhouette=(color:string)=>{
      const canvas=document.createElement('canvas');
      canvas.width=icon.width;
      canvas.height=icon.height;
      const context=canvas.getContext('2d')!;
      context.drawImage(icon,0,0);
      context.globalCompositeOperation='source-in';
      context.fillStyle=color;
      context.fillRect(0,0,canvas.width,canvas.height);
      return canvas;
    };
    const result={
      highlight:silhouette('#ffffff'),
      shadow:silhouette('#a0a0a0')
    };
    this.disabledActionMenuIcons.set(icon,result);
    return result;
  }

  private nativeDialogControlRect(
    template:NativeDialogTemplate,control:NativeDialogControl
  ):[number,number,number,number]|undefined{
    if(control.nativeRectPixels)return control.nativeRectPixels;
    const rect=control.rectDlu;
    if(!rect)return undefined;
    const [baseX,baseY]=template.dialogBasePixels??[6,12];
    return [
      Math.round(rect[0]*baseX/4),
      Math.round(rect[1]*baseY/8),
      Math.round(rect[2]*baseX/4),
      Math.round(rect[3]*baseY/8)
    ];
  }

  /**
   * Original client origin measured from a hidden instance of the dialog.
   * The fallback preserves legacy resources that have no measured client
   * origin; all game dialogs with a non-client frame now use the exact axis
   * offsets instead of assuming a symmetric frame.
   */
  private nativeDialogClientOrigin(
    template:NativeDialogTemplate
  ): [number,number] {
    if(template.nativeClientOriginPixels)return [
      ...template.nativeClientOriginPixels
    ];
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[0,0];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[0,0];
    return [
      Math.trunc((windowWidth-clientWidth)/2),
      Math.trunc((windowHeight-clientHeight)/2)
    ];
  }

  private drawNativeDialogLayers(
    layers:ReadonlyArray<{active:boolean;draw:()=>void}>
  ):void{
    let top=-1;
    for(let index=0;index<layers.length;index++){
      if(layers[index]!.active)top=index;
    }
    this.nativeDialogTopLayer=top;
    try{
      for(let index=0;index<layers.length;index++){
        this.nativeDialogRenderLayer=index;
        layers[index]!.draw();
      }
    }finally{
      this.nativeDialogTopLayer=-1;
      this.nativeDialogRenderLayer=-1;
    }
  }

  private drawNativePopupFrame(width:number,height:number):void{
    const c=this.context;
    c.fillStyle=nativeDialogTheme.borderless.outer;
    c.fillRect(0,0,width,height);
    c.fillStyle=nativeDialogTheme.borderless.highlight;
    c.fillRect(1,1,width-2,height-2);
    this.fillNativeSystemFace(2,2,width-4,height-4,0,0);
    c.fillStyle='#696969';
    c.fillRect(width-1,1,1,height-2);
    c.fillStyle='#7f7f7f';
    c.fillRect(1,height-1,width-2,1);
  }

  private drawNativeFramedWindowBase(width:number,height:number):void{
    const c=this.context;
    this.fillNativeSystemFace(0,0,width,height,0,0);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,width,1);
    c.fillRect(0,0,1,height);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,height-1,width,1);
    c.fillRect(width-1,0,1,height);
  }

  private drawNativeCaption(
    windowWidth:number,windowHeight:number,borderX:number,borderY:number,
    title:string,font:string
  ):void{
    const c=this.context;
    c.fillStyle=nativeDialogTheme.framed.sideFrame;
    c.fillRect(0,borderY,borderX,windowHeight-borderY);
    c.fillRect(
      windowWidth-borderX,borderY,borderX,windowHeight-borderY
    );
    c.fillRect(0,windowHeight-borderX,windowWidth,borderX);
    const active=this.nativeWindowActive&&(
      this.nativeDialogRenderLayer<0
      ||this.nativeDialogRenderLayer===this.nativeDialogTopLayer
    );
    const caption=this.nativeModalCaptions.get(
      `${windowWidth}x${borderY}:${title}`
    );
    const closePressed=active&&this.nativeDialogClosePressed;
    if(caption){
      if(closePressed){
        c.fillStyle=nativeDialogTheme.framed.caption;
        c.fillRect(0,0,windowWidth,borderY);
      }
      c.save();
      if(closePressed)c.globalAlpha=0.4;
      c.drawImage(active?caption.active:caption.inactive,0,0);
      c.restore();
      return;
    }
    c.fillStyle=nativeDialogTheme.framed.caption;
    c.fillRect(0,0,windowWidth,borderY);
    c.save();
    if(closePressed)c.globalAlpha=0.4;
    this.drawNativeFontText(
      title,nativeDialogTheme.framed.titleX,Math.trunc(borderY/2),{
        color:nativeDialogTheme.framed.title,
        maxWidth:Math.max(1,windowWidth-nativeDialogTheme.framed.titleX*2)
      }
    );
    if(borderY>=12){
      const x=windowWidth-nativeDialogTheme.framed.titleX;
      const y=Math.trunc(borderY/2)-5;
      c.strokeStyle=nativeDialogTheme.framed.closeGlyph;
      c.lineWidth=1;
      c.beginPath();
      c.moveTo(x+0.5,y+0.5);
      c.lineTo(
        x+nativeDialogTheme.framed.closeGlyphSize-0.5,
        y+nativeDialogTheme.framed.closeGlyphSize-0.5
      );
      c.moveTo(
        x+nativeDialogTheme.framed.closeGlyphSize-0.5,y+0.5
      );
      c.lineTo(
        x+0.5,y+nativeDialogTheme.framed.closeGlyphSize-0.5
      );
      c.stroke();
    }
    c.restore();
  }

  private nativeDialogCaptionCloseHit(
    template:NativeDialogTemplate,
    originX:number,originY:number,
    pixelX:number,pixelY:number
  ):boolean{
    const [windowWidth]=template.nativeWindowPixels??[0,0];
    const [,borderY]=this.nativeDialogClientOrigin(template);
    const height=Math.max(0,borderY-8);
    if(height<12)return false;
    const x=originX+windowWidth-20;
    const y=originY+4+Math.trunc((height-14)/2);
    return pixelX>=x&&pixelX<x+16&&pixelY>=y&&pixelY<y+14;
  }

  private nativeDialogCloseTargetAt(
    pixelX:number,pixelY:number
  ):(()=>void)|undefined{
    const target=(
      template:NativeDialogTemplate|undefined,release:()=>void
    )=>{
      if(!template)return undefined;
      const [windowWidth,windowHeight]=
        template.nativeWindowPixels??[0,0];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      return this.nativeDialogCaptionCloseHit(
        template,originX,originY,pixelX,pixelY
      )?release:undefined;
    };

    if(this.strategyDetailView){
      const view=this.strategyDetailView;
      const hit=target(
        this.toolbarDialogTemplates.get(285),()=>view.onClose()
      );
      if(hit)return hit;
    }
    if(this.numericDialog){
      const hit=target(
        this.toolbarDialogTemplates.get(320),
        ()=>this.cancelNativeNumericDialog()
      );
      if(hit)return hit;
    }
    if(this.compactConfirmDialog){
      const hit=target(
        this.toolbarDialogTemplates.get(346),
        ()=>this.resolveNativeCompactConfirm(false)
      );
      if(hit)return hit;
    }
    if(this.shopView){
      const view=this.shopView;
      const hit=target(
        this.toolbarDialogTemplates.get(view.resourceId),
        ()=>view.onClose()
      );
      if(hit)return hit;
    }
    if(this.partySetupView&&this.partySetupTemplate){
      const view=this.partySetupView;
      const hit=target(
        this.partySetupTemplate,()=>view.onCancel()
      );
      if(hit)return hit;
    }
    if(this.settingsView&&this.settingsTemplate){
      const view=this.settingsView;
      const hit=target(this.settingsTemplate,()=>{
        view.onCancel();
        this.hideNativeSettings();
      });
      if(hit)return hit;
    }
    if(this.toolbarDialog){
      const hit=target(
        this.toolbarDialogTemplates.get(this.toolbarDialog.templateId),
        ()=>this.hideNativeToolbarDialog()
      );
      if(hit)return hit;
    }
    if(this.confirmView){
      const layout=this.nativeConfirmLayout();
      if(layout&&this.nativeDialogCaptionCloseHit(
        layout.template,layout.originX,layout.originY,pixelX,pixelY
      )){
        const onCancel=this.confirmView.onCancel;
        return()=>{
          this.confirmView=undefined;
          this.draw();
          onCancel?.();
        };
      }
    }
    if(this.mainMenuView){
      const hit=target(
        this.toolbarDialogTemplates.get(193),
        ()=>this.hideNativeMainMenu()
      );
      if(hit)return hit;
    }
    if(this.unitInfoView){
      const view=this.unitInfoView;
      const hit=target(this.unitInfoTemplate,()=>view.onClose());
      if(hit)return hit;
    }
    return undefined;
  }

  private beginNativeDialogClosePointer(
    pixelX:number,pixelY:number
  ):boolean{
    const release=this.nativeDialogCloseTargetAt(pixelX,pixelY);
    if(!release)return false;
    this.nativeDialogClosePressed=true;
    this.nativeDialogCloseRelease=release;
    this.draw();
    return true;
  }

  private completeNativeDialogClosePointer(
    pixelX:number,pixelY:number
  ):void{
    if(!this.nativeDialogClosePressed)return;
    const release=this.nativeDialogCloseRelease;
    const releasedOver=Boolean(
      this.nativeDialogCloseTargetAt(pixelX,pixelY)
    );
    this.nativeDialogClosePressed=false;
    this.nativeDialogCloseRelease=undefined;
    this.draw();
    if(releasedOver)release?.();
  }

  private completeNativePartySetupSortPointer(
    pixelX:number,pixelY:number
  ):boolean{
    if(!this.partySetupSortPressed)return false;
    this.partySetupSortPressed=false;
    const view=this.partySetupView;
    const template=this.partySetupTemplate;
    const placement=this.nativePartySetupLayoutRects();
    if(!view||!template||!placement)return true;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[615,494];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const rosterX=placement.portraitFrame[0]+1;
    const rosterY=placement.portraitFrame[1]+1;
    view.onSortUp(
      pixelX-originX-borderX-rosterX,
      pixelY-originY-borderY-rosterY
    );
    return true;
  }

  private drawNativeGroupBox(
    x:number,y:number,width:number,height:number,label:string,
    template:NativeDialogTemplate
  ):void{
    const c=this.context;
    // Native BS_GROUPBOX paints a one-pixel #a0a0a0 frame. The caption cuts
    // the left portion of the top edge; the right edge ends one pixel before
    // the measured control rectangle and the bottom edge is the final shadow
    // row above that boundary.
    c.fillStyle='#a0a0a0';
    const right=x+Math.max(0,width-2);
    const bottom=y+Math.max(6,height-2);
    c.fillRect(x,y+6,7,1);
    c.fillRect(x,y+6,1,Math.max(0,bottom-y-5));
    c.fillRect(right,y+6,1,Math.max(0,bottom-y-5));
    c.fillRect(x,bottom,Math.max(0,right-x+1),1);
    c.fillStyle='#ffffff';
    c.fillRect(x,y+height-1,width,1);
    if(!label)return;
    const textWidth=this.measureNativeDialogText(label,template).width;
    const textRight=x+9+Math.ceil(textWidth)+2;
    c.fillRect(x+1,y+7,width-3,1);
    c.fillRect(x+1,y+7,1,height-9);
    c.fillRect(x+width-1,y+7,1,height-9);
    c.fillStyle='#a0a0a0';
    c.fillRect(textRight,y+6,Math.max(0,right-textRight+1),1);
    this.drawNativeDialogText(
      label,x+9,y,textWidth+2,12,template,'left'
    );
  }

  private drawNativeStaticControl(
    template:NativeDialogTemplate,control:NativeDialogControl,
    x:number,y:number,text?:string,
    align:'left'|'center'|'right'='left',repaintFace=false
  ):void{
    const rect=this.nativeDialogControlRect(template,control);
    if(!rect)return;
    const [controlX,controlY,width,height]=rect;
    const c=this.context;
    if(repaintFace){
      // Text statics use the shared 48x48 face brush. Its global control
      // origin yields the same phase as the client brush at this rectangle.
      const [dialogBorderX,dialogBorderY]=
        this.nativeDialogClientOrigin(template);
      this.fillNativeSystemFace(
        x+controlX,y+controlY,width,height,
        x-dialogBorderX+controlX,y-dialogBorderY+controlY
      );
    }
    const value=text??(
      typeof control.text==='string'?control.text:''
    );
    const type=(control.style??0)&0xf;
    const staticClass=control.windowClass==='Static'
      ||(typeof control.windowClass==='object'
        &&control.windowClass?.ordinal===130);
    if(staticClass&&type===7){
      // Static SS_BLACKFRAME separators 1444/1445 are two-pixel controls in
      // resource 179. The native static paints one #a0a0a0 row at the control
      // origin; routing them through the six-pixel group-box inset moved the
      // complete rule down and made it one pixel too long.
      c.fillStyle='#a0a0a0';
      c.fillRect(x+controlX,y+controlY,width-1,1);
      c.fillStyle='#ffffff';
      c.fillRect(x+controlX+width-1,y+controlY,1,1);
      return;
    }
    if(type===7){
      this.drawNativeGroupBox(
        x+controlX,y+controlY,width,height,value,template
      );
      if(template.resourceId===166||template.resourceId===178){
        const groups=template.resourceId===166
          ?nativeUnitInfoGroupFaces.rootGroups
          :nativeUnitInfoGroupFaces.groups;
        const group=groups.find(
          row=>row.rect[0]===controlX&&row.rect[1]===controlY
            &&row.rect[2]===width&&row.rect[3]===height
        );
        const face=group?(template.resourceId===166
          ?this.unitInfoRootGroupFaces.get(group.index)
          :this.unitInfoGroupFaces.get(group.index))
          :undefined;
        if(face){
          c.imageSmoothingEnabled=false;
          c.drawImage(face,x+controlX,y+controlY);
        }
      }
      const additional=nativeUnitInfoGroupFaces.additionalGroups.find(
        row=>row.resourceId===template.resourceId
          &&row.rect[0]===controlX&&row.rect[1]===controlY
          &&row.rect[2]===width&&row.rect[3]===height
      );
      const additionalFace=additional
        ?this.unitInfoAdditionalGroupFaces.get(
          `${additional.resourceId}:${additional.index}`
        )
        :undefined;
      if(additionalFace){
        c.imageSmoothingEnabled=false;
        c.drawImage(additionalFace,x+controlX,y+controlY);
      }
      return;
    }
    if(staticClass&&((control.style??0)&0x00800000)!==0){
      // The live 1018/1449 owner-draw statics have WS_BORDER. Their native
      // visible frame is the one-pixel #a0 top/left edge; right/bottom remain
      // transparent and the custom child owns the interior.
      c.fillStyle='#a0a0a0';
      c.fillRect(x+controlX,y+controlY,width-1,1);
      c.fillRect(x+controlX,y+controlY+1,1,height-2);
    }
    if(!value)return;
    const styleAlign=(control.style??0)&3;
    // WS_EX_RIGHT is a separate extended style. Resource 205's five base
    // stats and other SetDlgItemInt fields are SS_LEFT plus WS_EX_RIGHT, so
    // dropping exStyle moved every numeric value to the control's left edge.
    const staticAlign:'left'|'center'|'right'=styleAlign
      ?styleAlign===2?'right':'center'
      :((control.exStyle??0)&0x1000)!==0?'right':'left';
    const resolvedAlign=align==='left'?staticAlign:align;
    const renderedValue=template.resourceId===284&&control.id===65535
      &&control.nativeRectPixels?.[0]===12
      &&control.nativeRectPixels?.[1]===105
      ?value.slice(0,2)
      :value;
    this.drawNativeDialogText(
      renderedValue,x+controlX,y+controlY,width,height,template,
      resolvedAlign,'dialog',undefined,'top'
    );
  }

  private nativeFallbackGlyphMask(
    code:number,doubleByte:boolean
  ):Uint8Array{
    const key=`${doubleByte?'2':'1'}:${code}`;
    const cached=this.nativeGlyphMasks.get(key);
    if(cached)return cached;
    const result=nativeCapturedGDIGlyph(code,doubleByte);
    this.nativeGlyphMasks.set(key,result);
    return result;
  }

  private nativeGlyphMaskImage(
    key:string,mask:Uint8Array,doubleByte:boolean,color:string
  ):HTMLCanvasElement{
    const cacheKey=`${key}:${doubleByte?'2':'1'}:${color}`;
    const cached=this.nativeGlyphMaskImages.get(cacheKey);
    if(cached)return cached;
    const width=doubleByte?16:8;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=NATIVE_DIGIT_HEIGHT;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    context.fillStyle=color;
    for(let y=0;y<NATIVE_DIGIT_HEIGHT;y++){
      for(let x=0;x<width;x++){
        const row=mask[y*(doubleByte?2:1)+Math.trunc(x/8)]??0;
        if((row&(1<<(7-(x&7))))!==0)context.fillRect(x,y,1,1);
      }
    }
    this.nativeGlyphMaskImages.set(cacheKey,canvas);
    return canvas;
  }

  private nativeDialogGlyphMaskImage(
    key:string,mask:Uint8Array,doubleByte:boolean,color:string,
    metrics:{height:number;maxCharWidth:number;verticalOffset:number}
  ):HTMLCanvasElement{
    const cacheKey=`dialog:${key}:${doubleByte?'2':'1'}:${color}`;
    const cached=this.nativeGlyphMaskImages.get(cacheKey);
    if(cached)return cached;
    const width=doubleByte
      ?metrics.maxCharWidth*2:metrics.maxCharWidth;
    const height=metrics.height;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    context.fillStyle=color;
    for(let y=0;y<height;y++){
      const sourceY=y+metrics.verticalOffset;
      for(let x=0;x<width;x++){
        const row=mask[
          sourceY*(doubleByte?2:1)+Math.trunc(x/8)
        ]??0;
        if((row&(1<<(7-(x&7))))!==0)context.fillRect(x,y,1,1);
      }
    }
    this.nativeGlyphMaskImages.set(cacheKey,canvas);
    return canvas;
  }

  private nativePackedGlyphMaskImage(
    key:string,mask:Uint8Array,width:number,height:number,color:string
  ):HTMLCanvasElement{
    const cacheKey=`packed:${key}:${width}:${height}:${color}`;
    const cached=this.nativeGlyphMaskImages.get(cacheKey);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    context.fillStyle=color;
    const rowBytes=Math.ceil(width/8);
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        const row=mask[y*rowBytes+Math.trunc(x/8)]??0;
        if((row&(1<<(7-(x&7))))!==0)context.fillRect(x,y,1,1);
      }
    }
    this.nativeGlyphMaskImages.set(cacheKey,canvas);
    return canvas;
  }

  /**
   * Browser-side clock/message-pump adapter for the registered 0x42C540
   * wrapper. 0x40EDC0's ESC-W sequence calls it with one unit, while 0x42C646
   * expands that unit to 0x1E native two-tick frames.
   */
  private nativePaceTextAnimatedFrames42c540(count:number):void{
    const runtimeOffset=
      NATIVE_RUNTIME_MODE_BASE-this.state.memory.base;
    const runtimeMode={
      bytes:this.state.memory.bytes.subarray(
        runtimeOffset,runtimeOffset+4
      )
    };
    const cursorRecord={bytes:new Uint8Array(0x20)};
    const cursorMode={window:this.canvas as unknown,mode:0x0c};
    nativePaceAnimatedFrameCount(count,{
      drainMouse:()=>{},
      drainKeyboard:()=>{},
      timer:{value:0},
      gate:()=>this.effectSelectionMouseAction,
      pumpOne:()=>{},
      cursorRecord,
      mainWindow:this.canvas,
      runtimeMode,
      clientRect:()=>({
        left:0,top:0,right:VIEW_W,bottom:VIEW_H
      }),
      cursorMode,
      applyCursor:()=>this.setNativeCursorMode(cursorMode.mode),
      nowMs:()=>performance.now()
    });
  }

  private drawNativeFontText(
    text:string,x:number,y:number,
    options:{
      font?:string;
      color?:string;
      align?:'left'|'center'|'right';
      maxWidth?:number;
      shadowMode?:boolean;
      shadowColor?:string;
      glyphSource?:'game'|'dialog'|'tab'|'terrain'|'combo';
      cellAdvance?:number;
      tabGlyphContext?:Omit<NativeTabGlyphContext,'characterIndex'>;
    }={}
  ):void{
    if(!text)return;
    const c=this.context;
    const color=options.color??'#000000';
    const align=options.align??'left';
    const metrics=options.glyphSource==='combo'
      ?NATIVE_COMBO_GDI_TEXT_METRICS
      :options.glyphSource==='tab'
      ?NATIVE_TAB_GDI_TEXT_METRICS
      :options.glyphSource==='dialog'
        ?NATIVE_DIALOG_GDI_TEXT_METRICS
        :options.glyphSource==='terrain'
          ?NATIVE_TERRAIN_GDI_TEXT_METRICS
        :options.glyphSource===undefined
          ?NATIVE_GDI_TEXT_METRICS
          :undefined;
    const glyphHeight=metrics?.height??NATIVE_DIGIT_HEIGHT;
    const glyphWidth=metrics?.maxCharWidth??NATIVE_DIGIT_WIDTH;
    // 0x40F548 renders at `text-cell x << 3`; DBCS characters consume two
    // cells regardless of the narrower GDI glyph raster width.
    // Dialog/tab/terrain glyph sets carry their measured GDI cell width.
    // Falling back to the 8px in-game font grid stretched every 12px DBCS
    // label even though the captured mask itself was correct.
    const cellWidth=options.cellAdvance??(metrics?.maxCharWidth??8);
    const units=this.nativeTextDisplayUnits(text);
    const boxWidth=Math.max(cellWidth,options.maxWidth??units*cellWidth);
    const columns=Math.max(1,Math.ceil(boxWidth/cellWidth));
    const textWidth=Math.max(
      cellWidth,Math.min(units*cellWidth,boxWidth)
    );
    const startX=Math.trunc(align==='center'
      ?x-textWidth/2
      :align==='right'?x-textWidth:x);
    const topY=Math.trunc(y-glyphHeight/2);
    const lineCount=Math.max(1,text.split(/\r\n|\r|\n/).length);
    const state=createNativeTextState();
    const stateView=new DataView(state.bytes.buffer);
    stateView.setInt32(0x04,0,true);
    stateView.setInt32(0x08,0,true);
    stateView.setInt32(0x0c,0,true);
    stateView.setInt32(0x10,columns-1,true);
    stateView.setInt32(0x14,0,true);
    stateView.setInt32(0x18,glyphHeight,true);
    stateView.setUint32(0x34,options.shadowMode?1:0,true);
    state.bytes[0x24]=glyphHeight;
    nativeTextSetLineX(state,0);
    c.save();
    c.fillStyle=color;
    c.beginPath();
    const dialogMWideBearing=options.glyphSource==='dialog'
      &&(text.startsWith('MAX')
        ||(text.includes('MP')&&text.trim()!=='MP'));
    const bearingInset=dialogMWideBearing?1:0;
    c.rect(
      startX-bearingInset,topY,boxWidth+bearingInset,
      lineCount*glyphHeight
    );
    c.clip();
    const host={
      nativePaceAnimatedFrameCount:(count:number)=>
        this.nativePaceTextAnimatedFrames42c540(count),
      drawGlyph:(input:{
        code:number;x:number;y:number;shadowMode:number;
      })=>{
        const glyphX=startX+input.x*cellWidth;
        const doubleByte=input.code>=0x200;
        const digitMask=doubleByte?undefined:digitGlyphMask(input.code);
        // Only the 0x40F548 in-game font selects 0x48B2A8 before rasterizing.
        // Dialog/tab/terrain/combo controls use their own captured GDI font;
        // treating their 18-row masks as 16-row digit masks clips the glyph.
        const digitTable=digitMask&&(
          options.glyphSource===undefined||options.glyphSource==='game'
        )?digitMask:undefined;
        const glyphY=topY+input.y;
        const tabGlyphContext=options.glyphSource==='tab'
          &&options.tabGlyphContext
          ?{
            ...options.tabGlyphContext,
            characterIndex:doubleByte?Math.trunc(input.x/2):input.x
          }
          :undefined;
        const mask=options.glyphSource==='tab'
          ?nativeCapturedTabGDIGlyph(input.code,doubleByte,tabGlyphContext)
          :options.glyphSource==='combo'
            ?nativeCapturedComboGDIGlyph(input.code,doubleByte)
          :options.glyphSource==='dialog'
            ?nativeCapturedDialogGDIGlyph(input.code,doubleByte)
            :options.glyphSource==='terrain'
              ?nativeCapturedTerrainGDIGlyph(input.code,doubleByte)
            :digitTable
              ?digitTable
              :nativeExpandGlyphMask(
                this.nativeFallbackGlyphMask(input.code,doubleByte),doubleByte
              );
        const key=options.glyphSource==='tab'
          ?`tab:${tabGlyphContext
            ?`${tabGlyphContext.resourceId}:${tabGlyphContext.state}:`
              +`${tabGlyphContext.label}:${tabGlyphContext.characterIndex}`
            :'generic'}:${doubleByte?'2':'1'}:${input.code}`
          :options.glyphSource==='combo'
            ?`combo:${doubleByte?'2':'1'}:${input.code}`
            :options.glyphSource==='dialog'
            ?`dialog:${doubleByte?'2':'1'}:${input.code}`
            :options.glyphSource==='terrain'
              ?`terrain:${doubleByte?'2':'1'}:${input.code}`
            :digitTable
              ?`digit:${input.code}`
              :`text:${doubleByte?'2':'1'}:${input.code}`;
        const maskImage=(
          imageKey:string,imageMask:Uint8Array,imageColor:string
        ):HTMLCanvasElement=>{
          if(digitTable)return this.nativeGlyphMaskImage(
            imageKey,imageMask,doubleByte,imageColor
          );
          return metrics
            ?this.nativeDialogGlyphMaskImage(
              imageKey,imageMask,doubleByte,imageColor,
              {...metrics,maxCharWidth:glyphWidth}
            )
            :this.nativeGlyphMaskImage(
              imageKey,imageMask,doubleByte,imageColor
            );
        };
        if(input.shadowMode!==0){
          const shadow=nativeExpandShadowMask(mask,doubleByte);
          c.drawImage(
            maskImage(
              `shadow:${key}`,shadow,options.shadowColor??'#707070'
            ),glyphX,glyphY
          );
        }
        c.drawImage(
          maskImage(key,mask,color),
          glyphX,glyphY
        );
        if(dialogMWideBearing&&!doubleByte&&input.code===0x4d){
          // The native 12px dialog font's capital M has a one-pixel left
          // serif on the first and final visible rows. The exported six-pixel
          // cell mask cannot represent that negative left bearing.
          c.fillRect(glyphX-1,glyphY+2,1,1);
          c.fillRect(glyphX-1,glyphY+9,1,1);
        }
        return 0;
      }
    };
    for(const code of nativeEncodeGbkText(text)){
      nativeProcessTextByte(state,code,host);
    }
    c.restore();
  }

  private nativeTextDisplayUnits(text:string):number{
    let current=0,maximum=0;
    const characters=Array.from(text);
    for(let index=0;index<characters.length;index++){
      const character=characters[index]!;
      if(character==='\x1b'){
        const command=characters[index+1];
        index+=command===undefined?0:1;
        if(command==='='&&index+1<characters.length)index++;
        continue;
      }
      if(character==='\n'){
        maximum=Math.max(maximum,current);
        current=0;
      }else if(character!=='\r'){
        current+=character.charCodeAt(0)<0x80?1:2;
      }
    }
    return Math.max(maximum,current);
  }

  private indexedFrame(
    source:Uint8Array,width:number,height:number,offset:number,
    palette:ArrayLike<number>|undefined,transparentIndex?:number
  ){
    if(!palette)throw new Error('Native scene palette is unavailable');
    const needed=width*height;
    if(offset+needed>source.length){
      throw new RangeError('Native indexed frame is truncated');
    }
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    const image=context.createImageData(width,height);
    for(let pixel=0;pixel<needed;pixel++){
      const sourceIndex=source[offset+pixel]!;
      const output=pixel*4;
      if(sourceIndex===transparentIndex)continue;
      const paletteOffset=sourceIndex*3;
      image.data[output]=palette[paletteOffset]??0;
      image.data[output+1]=palette[paletteOffset+1]??0;
      image.data[output+2]=palette[paletteOffset+2]??0;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    return canvas;
  }

  private drawNativeStrategyMenuLegacy(){
    const rows=this.strategyMenuRows;
    const template=this.strategyMenuTemplate;
    if(!rows||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[248,293];
    const clientWidth=windowWidth-(template.nativeWindowPixels?.[0]??248)
      +(template.nativeClientPixels?.[0]??242);
    const clientHeight=windowHeight-(template.nativeWindowPixels?.[1]??293)
      +(template.nativeClientPixels?.[1]??287);
    const originX=0x10;
    const originY=0x38;
    const borderX=Math.trunc((windowWidth-clientWidth)/2);
    const borderY=Math.trunc((windowHeight-clientHeight)/2);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const listRect=controls.get(1313)?.nativeRectPixels;
    const cancelRect=controls.get(2)?.nativeRectPixels;
    if(!listRect||!cancelRect)return;
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    this.drawNativePopupFrame(windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillRect(borderX,clientHeight-1,clientWidth,1);
    c.fillRect(clientWidth-1,borderY,1,clientHeight);
    const [listX,listY,listWidth,listHeight]=listRect;
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY,listWidth,listHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+listX,borderY+listY,listWidth,1);
    c.fillRect(borderX+listX,borderY+listY,1,listHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY+listHeight-1,listWidth,1);
    c.fillRect(borderX+listX+listWidth-1,borderY+listY,1,listHeight);
    this.drawNativeFontText(
      '策略',borderX+6,borderY+11,{color:'#000000'}
    );
    this.drawNativeFontText(
      'MP',borderX+76,borderY+11,{color:'#000000'}
    );
    this.drawNativeFontText(
      String(this.strategyMenuMp),borderX+100,borderY+11,
      {color:'#000000'}
    );
    const rowHeight=22;
    const visibleRows=Math.min(rows.length,Math.floor(listHeight/rowHeight));
    for(let index=0;index<visibleRows;index++){
      const row=rows[index];
      const y=borderY+listY+2+index*rowHeight+Math.trunc(rowHeight/2);
      const color=row.supported?'#000000':'#a0a0a0';
      this.drawNativeFontText(
        row.name,borderX+listX+7,y,{
          color,maxWidth:listWidth-48
        }
      );
      this.drawNativeFontText(
        String(row.cost),borderX+listX+listWidth-9,y,{
          color,align:'right',maxWidth:40
        }
      );
    }
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],'取消',true,
      undefined,undefined,'normal',undefined,false,undefined,false,
      undefined,true
    );
    c.restore();
  }

  private drawNativeStrategyMenu(){
    const rows=this.strategyMenuRows;
    const template=this.strategyMenuTemplate;
    if(!rows||!template)return;
    const [windowWidth,windowHeight]=[
      this.strategyMenuLayout?.window.width
        ??template.nativeWindowPixels?.[0]??248,
      this.strategyMenuLayout?.window.height
        ??template.nativeWindowPixels?.[1]??293
    ];
    // Resource 282 is resized by 0x465FF9. Its client face must follow the
    // dynamic window height instead of retaining the nominal 248x293 window's
    // 242x287 client height. The live five-row window is 248x158 with a
    // 242x152 client; keeping the static client paints ~129 extra rows below
    // the real popup and outside the HTML hit surface.
    const [baseWindowWidth,baseWindowHeight]=
      template.nativeWindowPixels??[248,293];
    const [baseClientWidth,baseClientHeight]=
      template.nativeClientPixels??[242,287];
    const clientWidth=Math.max(
      0,windowWidth-(baseWindowWidth-baseClientWidth)
    );
    const clientHeight=Math.max(
      0,windowHeight-(baseWindowHeight-baseClientHeight)
    );
    const originX=this.strategyMenuLayout?.window.x??0x10;
    const originY=this.strategyMenuLayout?.window.y??0x38;
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const baseListRect=controls.get(1313)?.nativeRectPixels;
    const baseCancelRect=controls.get(2)?.nativeRectPixels;
    const listRect=baseListRect&&this.strategyMenuLayout
      ?[
        baseListRect[0],baseListRect[1],
        this.strategyMenuLayout.list.width,
        this.strategyMenuLayout.list.height
      ] as [number,number,number,number]
      :baseListRect;
    const cancelRect=this.strategyMenuLayout
      ?[
        this.strategyMenuLayout.cancel.x,
        this.strategyMenuLayout.cancel.y,
        this.strategyMenuLayout.cancel.width,
        this.strategyMenuLayout.cancel.height
      ] as [number,number,number,number]
      :baseCancelRect;
    if(!listRect||!cancelRect)return;
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    this.drawNativePopupFrame(windowWidth,windowHeight);
    this.fillNativeDialogClientFace(
      borderX,borderY,clientWidth,clientHeight
    );
    // Resource 282's live client capture has a white four-edge baseline.
    // The black top/left rule belongs to resource 279, not this owner-drawn
    // strategy popup.
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    // The resource-282 client face continues through its right edge; the
    // top/left/bottom white rule does not overwrite the final face column.
    const [listX,listY,listWidth,listHeight]=listRect;
    this.drawNativeSunkenPanel(
      borderX+listX,borderY+listY,listWidth-1,listHeight-1,
      'normalEven',listX+1,listY+1
    );
    const nameRect=controls.get(1002)?.nativeRectPixels??[6,4,56,15];
    const mpLabelRect=controls.get(1485)?.nativeRectPixels??[76,4,20,15];
    const mpValueRect=controls.get(1380)?.nativeRectPixels??[100,4,114,15];
    this.drawNativeFontText(
      this.strategyMenuName,borderX+nameRect[0],borderY+nameRect[1]+6,
      {maxWidth:nameRect[2],glyphSource:'dialog'}
    );
    const mpLabel=controls.get(1485)?.text;
    this.drawNativeFontText(
      typeof mpLabel==='string'?mpLabel:'MP',
      borderX+mpLabelRect[0],borderY+mpLabelRect[1]+6,
      {maxWidth:mpLabelRect[2],glyphSource:'dialog'}
    );
    this.drawNativeStrategyMpBar(
      borderX+mpValueRect[0],borderY+mpValueRect[1],
      mpValueRect[2],mpValueRect[3],
      this.strategyMenuMp,this.strategyMenuMaximumMp
    );
    const headerHeight=14;
    const headerTop=borderY+listY+2;
    this.fillNativeSystemFace(
      borderX+listX+1,headerTop,listWidth-2,headerHeight,
      listX+1,listY+2
    );
    // The first SysHeader32 row is the white face highlight. Its dither starts
    // on the second row, unlike a generic system-face fill.
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX+1,headerTop,listWidth-2,1);
    c.fillStyle='#e3e3e3';
    c.fillRect(borderX+listX+3,headerTop+1,listWidth-4,1);
    const columnWidths=this.nativeStrategyMenuColumnWidths(listWidth);
    const columnX=[
      borderX+listX+1,
      borderX+listX+1+columnWidths[0]!,
      borderX+listX+1+columnWidths[0]!+columnWidths[1]!
    ];
    for(let index=0;index<NATIVE_STRATEGY_COLUMN_LABELS.length;index++){
      // Each SysHeader32 cell has a one-pixel #e3 inner highlight at its left.
      c.fillStyle='#e3e3e3';
      c.fillRect(
        columnX[index]!+2,headerTop+2,1,headerHeight-2
      );
      if(index>0){
        c.fillStyle='#696969';
        c.fillRect(columnX[index]!,headerTop,1,headerHeight+2);
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX[index]!-1,headerTop+1,1,headerHeight);
        c.fillStyle='#ffffff';
        c.fillRect(columnX[index]!+1,headerTop,1,headerHeight+2);
      }
    }
    const rightHeaderEdge=columnX[2]!+columnWidths[2]!;
    c.fillStyle='#696969';
    c.fillRect(rightHeaderEdge,headerTop,1,headerHeight+2);
    c.fillStyle='#a0a0a0';
    c.fillRect(rightHeaderEdge-1,headerTop+1,1,headerHeight);
    for(const header of NATIVE_STRATEGY_HEADER_GLYPHS){
      c.drawImage(this.nativePackedGlyphMaskImage(
        `strategy-header:${header.label}:${header.width}`,
        header.mask,header.width,header.height,'#000000'
      ),borderX+header.left,borderY+nativeStrategyHeaderGlyphs.top);
    }
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+listX+1,headerTop+headerHeight,listWidth-3,1);
    c.fillStyle='#696969';
    c.fillRect(borderX+listX+1,headerTop+headerHeight+1,listWidth-3,1);
    // Preserve the outer shadow and per-cell highlights through the two
    // closing SysHeader32 rows. The final face column stays #e3.
    c.fillStyle='#696969';
    c.fillRect(borderX+listX+1,headerTop,1,headerHeight+2);
    for(const x of [
      columnX[1]!,columnX[2]!,rightHeaderEdge
    ]){
      c.fillRect(x,headerTop,1,headerHeight+2);
    }
    c.fillStyle='#ffffff';
    for(const x of [
      borderX+listX+2,columnX[1]!+1,columnX[2]!+1
    ]){
      c.fillRect(x,headerTop,1,headerHeight+1);
    }
    c.fillStyle='#e3e3e3';
    c.fillRect(rightHeaderEdge+1,headerTop,1,headerHeight+2);
    const rowHeight=17;
    const visibleRows=Math.min(
      rows.length,Math.floor((listHeight-18)/rowHeight)
    );
    for(let index=0;index<visibleRows;index++){
      const rowIndex=this.strategyMenuScroll+index;
      const row=rows[rowIndex];
      if(!row)break;
      const rowTop=borderY+listY+18+index*rowHeight;
      const selected=rowIndex===this.strategyMenuSelectedRow;
      const costEnabled=row.supported&&nativeStrategyCostAvailable(
        rowIndex,row.cost,this.strategyMenuMp
      );
      const rowTextColor=this.drawNativeUiListRow({
        row:rowIndex,selected,available:costEnabled,
        phaseX:listX+1,phaseY:listY+18+index*rowHeight,
        rect:{
          left:borderX+listX+1,top:rowTop,
          right:borderX+listX+listWidth-1,bottom:rowTop+rowHeight
        },
        columnWidths
      });
      nativePaintStrategyListRow({
        rowRect:{
          left:columnX[0]!,top:rowTop,
          right:columnX[2]!+columnWidths[2]!,bottom:rowTop+rowHeight
        },
        columnTypes:[0,1,2],columnWidths,columnStates:[0,0,0],
        iconIndex:row.iconIndex,name:row.name,effectText:row.effectText,
        cost:row.cost,costEnabled
      },{
        prepareRow:()=>{},
        cellState:()=>0,
        drawImage:(imageIndex,x,y)=>{
          const icon=this.strategyIcons.get(imageIndex);
          // The SysListView32 image-list origin is one pixel right of the
          // generic row-rect left used by the text sink.
          if(icon)c.drawImage(icon,x+1,y,16,16);
        },
        drawText:(column,text,rect,_style,color)=>{
          this.drawNativeFontText(
            text,column===1
              ?Math.trunc((rect.left+rect.right)/2)+4
              :column===2?rect.right+1:rect.left+1,
            rect.top+Math.trunc(rowHeight/2),{
              align:column===1?'center':column===2?'right':'left',
              maxWidth:rect.right-rect.left,
              glyphSource:'dialog',
              color:nativeUiListCssColor(
                color===NATIVE_UI_LIST_THEME.unaffordableCost
                  ?NATIVE_UI_LIST_THEME.unaffordableCost
                  :rowTextColor
              )
            }
          );
        }
      });
    }
    const innerTop=borderY+listY+18;
    const innerBottom=borderY+listY+listHeight-3;
    c.fillStyle='#696969';
    c.fillRect(borderX+listX+1,innerTop,1,innerBottom-innerTop+1);
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX+2,innerTop,1,innerBottom-innerTop+1);
    c.fillStyle='#c0c0c0';
    c.fillRect(borderX+listX+listWidth-3,innerTop,1,innerBottom-innerTop+1);
    c.fillStyle='#e3e3e3';
    c.fillRect(borderX+listX+listWidth-2,innerTop,1,innerBottom-innerTop+1);
    const bodyTop=borderY+listY+18;
    const bodyBottom=borderY+listY+listHeight-3;
    for(let index=1;index<columnX.length;index++){
      c.fillStyle='#c0c0c0';
      c.fillRect(columnX[index]!,bodyTop,1,bodyBottom-bodyTop+1);
      c.fillStyle='#ffffff';
      c.fillRect(columnX[index]!+1,bodyTop,1,bodyBottom-bodyTop+1);
    }
    // SysListView32 leaves the row below its #e3 bottom edge white before the
    // owner-dialog face resumes.
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX,borderY+listY+listHeight-1,clientWidth,1
    );
    const cancelLabel=controls.get(2)?.text;
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],
      typeof cancelLabel==='string'?cancelLabel:'',true,
      undefined,undefined,'normal',controls.get(2)?.style,false
    );
    c.restore();
  }

  private drawNativeStrategyMpBar(
    x:number,y:number,width:number,height:number,
    current:number,maximum:number
  ):void{
    this.strategyMpTrace.length=0;
    const progress=new Uint8Array(0x20);
    const view=new DataView(progress.buffer);
    view.setInt32(0,current,true);
    view.setInt32(4,current,true);
    view.setInt32(8,maximum,true);
    view.setInt32(0x0c,2,true);
    const c=this.context;
    let pattern=NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.low;
    const paletteColor=(index:number):string=>{
      if(
        !this.mapPalette||index*3+2>=this.mapPalette.length
      )return '#000000';
      return `rgb(${this.mapPalette[index*3]},${
        this.mapPalette[index*3+1]
      },${this.mapPalette[index*3+2]})`;
    };
    const fillPattern=(rect:{
      left:number;top:number;right:number;bottom:number
    })=>{
      const width=Math.max(1,rect.right-rect.left);
      const height=Math.max(1,rect.bottom-rect.top);
      for(let top=rect.top;top<rect.bottom;top++){
        for(let left=rect.left;left<rect.right;left++){
          const sourceX=Math.min(7,Math.round((left-rect.left)*8/width));
          const sourceY=Math.min(7,Math.round((top-rect.top)*8/height));
          c.fillStyle=paletteColor(pattern[sourceY*8+sourceX]??0);
          c.fillRect(left,top,1,1);
        }
      }
    };
    let textClip:{left:number;top:number;right:number;bottom:number}|undefined;
    c.save();
    c.translate(x,y);
    nativeDrawProgressBar({bytes:progress},{
      left:0,top:1,right:width,bottom:height-1
    },undefined,9,{
      systemColor:index=>index===0x0f?0xf0f0f0:index===8?0:0xffffff,
      fillSolid:(rect,color)=>{
        c.fillStyle=nativeUiListCssColor(color);
        c.fillRect(
          rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top
        );
      },
      createClip:rect=>({...rect}),
      selectClip:(_region,rect)=>{textClip={...rect};},
      resetClip:()=>{},
      deleteClip:()=>{},
      beginPattern:()=>{},
      selectPattern:source=>{pattern=source;},
      fillPattern,
      endPattern:()=>{},
      resource:offset=>offset===0x40
        ?NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.mid
        :offset===0xc0
          ?NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.high
          :NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS.low,
      drawText:(text,rect,flags,color)=>{
        this.strategyMpTrace.push(String.fromCharCode(...text));
        const align=(flags&2)!==0?'right':'left';
        c.save();
        if(textClip){
          c.beginPath();
          c.rect(
            textClip.left,textClip.top,
            textClip.right-textClip.left,textClip.bottom-textClip.top
          );
          c.clip();
        }
        this.drawNativeFontText(
          String.fromCharCode(...text),align==='right'
            ?rect.right-1:rect.left+3,
          rect.top+5,{
            align,maxWidth:rect.right-rect.left,
            color:nativeUiListCssColor(color),glyphSource:'dialog'
          }
        );
        c.restore();
      }
    });
    c.fillStyle='#a0a0a0';
    c.fillRect(0,0,width-1,1);
    c.fillRect(0,0,1,height-1);
    c.fillStyle='#ffffff';
    c.fillRect(width-1,0,1,height);
    c.fillRect(0,height-1,1,1);
    c.fillRect(1,height-1,width-1,1);
    c.restore();
  }

  private drawNativeUiListRow(input:{
    row:number;
    selected:boolean;
    available:boolean;
    rect:{left:number;top:number;right:number;bottom:number};
    columnWidths:readonly number[];
    phaseX?:number;phaseY?:number;
  }):number{
    const c=this.context;
    let pen:{color:number;width:number}|undefined;
    let previousPen:{color:number;width:number}|undefined;
    let startX=0,startY=0;
    let textColor=0;
    const bytes=new Uint8Array(0x40);
    const view=new DataView(bytes.buffer);
    view.setUint32(0x28,NATIVE_UI_LIST_THEME.normalEvenBackground,true);
    view.setUint32(0x2c,NATIVE_UI_LIST_THEME.normalOddBackground,true);
    view.setUint32(0x30,NATIVE_UI_LIST_THEME.normalEvenText,true);
    view.setUint32(0x34,NATIVE_UI_LIST_THEME.normalOddText,true);
    view.setUint32(0x38,NATIVE_UI_LIST_THEME.selectedBackground,true);
    const visualState={bytes,listWindow:'native-list'};
    const drawHost:NativeListRowDrawHost&NativeListRowVisualHost={
      brushesInitialized:false,
      initializeBrushes:()=>{},
      rootWindow:()=> 'battle',
      clientToScreen:()=>({x:0,y:0}),
      screenToClient:(_window,point)=>point,
      rowRectangle:()=>input.rect,
      selectedIndex:()=>Number.MAX_SAFE_INTEGER,
      paintBrush:()=>false,
      fillRectangle:(_hdc,rect,color)=>{
        const width=rect.right-rect.left,height=rect.bottom-rect.top;
        if(color===NATIVE_UI_LIST_THEME.normalEvenBackground){
          this.fillNativeListSurface(
            rect.left,rect.top,width,height,'normalEven',
            input.phaseX,input.phaseY
          );
        }else if(color===NATIVE_UI_LIST_THEME.normalOddBackground){
          this.fillNativeListSurface(
            rect.left,rect.top,width,height,'normalOdd',
            input.phaseX,input.phaseY
          );
        }else if(color===NATIVE_UI_LIST_THEME.selectedBackground){
          this.fillNativeListSurface(
            rect.left,rect.top,width,height,'selected',
            input.phaseX,input.phaseY
          );
        }else if(
          color===NATIVE_UI_LIST_THEME.selectedUnavailableBackground
        ){
          this.fillNativeListSurface(
            rect.left,rect.top,width,height,'unavailableSelected',
            input.phaseX,input.phaseY
          );
        }else{
          c.fillStyle=nativeUiListCssColor(color);
          c.fillRect(rect.left,rect.top,width,height);
        }
      },
      createPen:(color,width)=>({color,width}),
      selectObject:(_hdc,object)=>{
        const prior=pen;
        pen=object as {color:number;width:number};
        previousPen=prior;
        return prior;
      },
      moveTo:(_hdc,x,y)=>{startX=x;startY=y;},
      lineTo:(_hdc,x,y)=>{
        if(!pen)return;
        c.fillStyle=nativeUiListCssColor(pen.color);
        c.fillRect(
          Math.min(startX,x),Math.min(startY,y),
          Math.max(1,Math.abs(x-startX)),Math.max(1,Math.abs(y-startY))
        );
      },
      columnWidth:(_window,index)=>input.columnWidths[index]??1,
      deleteObject:()=>{},
      sendMessage:(_window,message,_wParam,_lParam)=>
        message===0x102c?(input.selected?2:0):0,
      queryColumn:()=>input.available?1:0,
      setTextColor:(_hdc,color)=>{textColor=color;},
      call:(address,...args)=>{
        if(address==='4646af'){
          nativeDrawListRow4646af(
            args[0] as {
              window:unknown;selectionColorA:number;
              selectionColorB:number;columnCount:number;
            },
            args[1],args[2] as number,args[3] as number,drawHost
          );
        }
        return 0;
      }
    };
    nativeSetListRowColor464599(
      visualState,{item:input.row,hdc:c},drawHost
    );
    pen=previousPen;
    return textColor;
  }

  private nativeRosterColumnWidths(
    template:NativeDialogTemplate,listWidth:number
  ):number[]{
    const measure=(text:string)=>
      this.measureNativeDialogText(text,template).width;
    const requested=NATIVE_ROSTER_COLUMN_LABELS.map((_,column)=>
      nativeRosterColumnWidth(column,measure)
    );
    const fitted=[...requested];
    nativeFitTabWidths({window:0,count:requested.length},{
      clientWidth:()=>listWidth-21,
      itemWidth:index=>requested[index]??0,
      send:(_window,message,index,value)=>{
        if(message===0x101d)return fitted[index]??0;
        if(message===0x101e)fitted[index]=value&0xffff;
        return 0;
      },
      showWindow:()=>{},
      mulDiv:(value,numerator,denominator)=>denominator===0
        ?-1
        :Math.floor(
          (value*numerator+Math.trunc(denominator/2))/denominator
        )
    });
    return fitted;
  }

  private drawNativeItemMenu(){
    const rows=this.itemMenuRows;
    const template=this.itemMenuTemplate;
    if(!rows||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,278];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[255,272];
    const originX=0x10;
    const originY=0x38;
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const itemLayout=this.nativeItemMenuLayout();
    const listRect:[number,number,number,number]=[
      nativeItemMenuRuntime.listWindowRect[0]!,
      nativeItemMenuRuntime.listWindowRect[1]!,
      nativeItemMenuRuntime.listWindowRect[2]!,
      itemLayout.listWindowHeight
    ];
    const cancelRect=controls.get(2)?.nativeRectPixels;
    if(!listRect||!cancelRect)return;
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    this.drawNativePopupFrame(windowWidth,windowHeight);
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
    const [listX,listY,listWidth,listHeight]=listRect;
    const listWindowX=borderX+listX,listWindowY=borderY+listY;
    c.save();
    c.beginPath();
    c.rect(borderX,borderY,clientWidth,clientHeight);
    c.clip();
    this.fillNativeSystemFace(
      listWindowX,listWindowY,listWidth,listHeight
    );
    c.fillStyle='#a0a0a0';
    c.fillRect(listWindowX,listWindowY,listWidth,1);
    c.fillRect(listWindowX,listWindowY,1,listHeight);
    c.fillStyle='#ffffff';
    c.fillRect(listWindowX,listWindowY+listHeight-1,listWidth,1);
    c.fillRect(listWindowX+listWidth-1,listWindowY,1,listHeight);
    const headerHeight=nativeItemMenuRuntime.headerHeight;
    const rowHeight=nativeItemMenuRuntime.rowHeight;
    const listClientWidth=nativeItemMenuRuntime.clientRect[2];
    const listClientHeight=itemLayout.clientHeight;
    const clientX=listWindowX+2,clientY=listWindowY+2;
    const contentY=clientY+headerHeight;
    const contentHeight=listClientHeight-headerHeight;
    const columnWidths=nativeItemMenuRuntime.columnWidths;
    const visibleRows=Math.min(
      rows.length,Math.ceil(contentHeight/rowHeight)
    );
    const columnLeft=[
      clientX,
      clientX+(columnWidths[0]??0),
      clientX+(columnWidths[0]??0)+(columnWidths[1]??0)
    ];
    this.fillNativeSystemFace(
      clientX,clientY,listClientWidth,headerHeight
    );
    const headerLabels=['\u540d\u79f0','\u529f\u6548','\u5e93\u5b58'];
    const headerAlignments=['left','center','right'] as const;
    for(let index=0;index<headerLabels.length;index++){
      this.drawNativeDialogText(
        headerLabels[index]!,columnLeft[index]!,
        clientY,columnWidths[index]??0,headerHeight,template,
        headerAlignments[index]
      );
      if(index>0){
        c.fillStyle='#737373';
        c.fillRect(columnLeft[index]!-1,clientY,1,headerHeight);
        c.fillStyle='#e3e3e3';
        c.fillRect(columnLeft[index]!,clientY,1,headerHeight);
      }
    }
    for(let index=0;index<visibleRows;index++){
      const rowIndex=this.itemMenuScroll+index;
      const row=rows[rowIndex];
      if(!row)break;
      const rowTop=contentY+index*rowHeight;
      const selected=rowIndex===this.itemMenuSelectedRow;
      const textColor=nativeUiListCssColor(this.drawNativeUiListRow({
        row:rowIndex,selected,available:true,
        rect:{
          left:clientX,top:rowTop,
          right:clientX+listClientWidth,bottom:rowTop+rowHeight
        },
        columnWidths,
        phaseX:clientX,phaseY:rowIndex*rowHeight+clientY
      }));
      const y=rowTop+Math.trunc(rowHeight/2);
      const icon=row.iconUrl?this.nativeItemIcons.get(row.iconUrl):undefined;
      if(icon){
        c.drawImage(
          icon,columnLeft[0]!+1,rowTop,16,16
        );
      }
      this.drawNativeFontText(
        row.name,columnLeft[0]!+17,y,{
          color:textColor,maxWidth:Math.max(1,(columnWidths[0]??0)-22),
          glyphSource:'dialog'
        }
      );
      this.drawNativeFontText(
        row.effect,columnLeft[1]!+(columnWidths[1]??0)/2,y,{
          color:textColor,align:'center',maxWidth:columnWidths[1]??1,
          glyphSource:'dialog'
        }
      );
      this.drawNativeFontText(
        String(row.stock),
        columnLeft[2]!+(columnWidths[2]??1)-5,y,{
          color:textColor,align:'right',maxWidth:columnWidths[2]??1,
          glyphSource:'dialog'
        }
      );
    }
    c.restore();
    if(listWindowY+listHeight<borderY+cancelRect[1]){
      this.drawNativeDialogButton(
        borderX+cancelRect[0],borderY+cancelRect[1],
        cancelRect[2],cancelRect[3],'取消',true,
        undefined,undefined,'normal',controls.get(2)?.style,true
      );
    }
    c.restore();
  }

  private drawNativeUnitInfoLegacy(){
    const view=this.unitInfoView!;
    const template=this.unitInfoTemplate;
    if(!view||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[285,340];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[279,311];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const borderX=Math.trunc((windowWidth-clientWidth)/2);
    const borderY=Math.trunc((windowHeight-clientHeight)/2);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,clientHeight-1,clientWidth,1);
    c.fillRect(clientWidth-1,borderY,1,clientHeight);
    const client=(
      x:number,y:number,width:number,height:number,color='#f0f0f0'
    )=>{
      c.fillStyle=color;
      c.fillRect(borderX+x,borderY+y,width,height);
    };
    client(0,0,clientWidth,clientHeight);
    c.fillStyle='#000000';
    c.font='14px SimSun,serif';
    c.textAlign='center';
    c.textBaseline='middle';
    this.drawNativeFontText(view.name,186,11,{
      align:'center',font:'14px SimSun,serif',maxWidth:360
    });
    c.fillStyle='#000000';
    c.fillRect(4,23,364,1);
    client(6,6,76,107,'#000000');
    const portrait=this.portraitImage(view.portraitIndex);
    if(portrait)c.drawImage(portrait,borderX+6,borderY+6);
    c.textAlign='left';
    c.font='12px SimSun,serif';
    c.fillStyle='#000000';
    this.drawNativeFontText(view.name,borderX+92,borderY+25,{
      maxWidth:110,font:'12px SimSun,serif'
    });
    this.drawNativeFontText(view.className,borderX+92,borderY+47,{
      maxWidth:110,font:'12px SimSun,serif'
    });
    this.drawNativeFontText(`Lv ${view.level}`,borderX+92,borderY+69,{
      maxWidth:110,font:'12px SimSun,serif'
    });
    this.drawNativeFontText(`Exp ${view.experience}`,borderX+92,borderY+91,{
      maxWidth:110,font:'12px SimSun,serif'
    });
    this.drawNativeFontText(
      `HP ${view.hp} / ${view.maxHp}`,borderX+12,borderY+127,
      {maxWidth:140,font:'12px SimSun,serif'}
    );
    this.drawNativeFontText(
      `MP ${view.mp} / ${view.maxMp}`,borderX+12,borderY+151,
      {maxWidth:140,font:'12px SimSun,serif'}
    );
    this.drawNativeFontText(
      `坐标 ${view.x}, ${view.y}`,borderX+12,borderY+185
    );
    this.drawNativeFontText(
      `单位 ID ${view.unitId}`,borderX+12,borderY+209
    );
    this.drawNativeFontText(
      `阵营 ${view.affiliation}`,borderX+12,borderY+233
    );
    this.drawNativeFontText(
      view.equipment.map(item=>item.name).join(' / '),
      borderX+12,borderY+263,{maxWidth:140,font:'12px SimSun,serif'}
    );
    const tabX=borderX+166;
    const tabY=borderY+6;
    const tabWidth=200;
    const tabHeight=24;
    c.fillStyle='#a0a0a0';
    c.fillRect(tabX,tabY,tabWidth,tabHeight+317);
    c.fillStyle='#ffffff';
    c.fillRect(tabX+1,tabY+1,tabWidth-2,tabHeight+315);
    const tabs=['能力','装备','策略','武将列传','部队特性'];
    for(let index=0;index<tabs.length;index++){
      const x=tabX+index*40;
      c.fillStyle=index===this.unitInfoTab?'#f0f0f0':'#f0f0f0';
      c.fillRect(x,tabY,40,tabHeight);
      c.fillStyle=index===this.unitInfoTab?'#ffffff':'#a0a0a0';
      c.fillRect(x,tabY,40,1);
      c.fillRect(x,tabY,1,tabHeight);
      c.fillStyle=index===this.unitInfoTab?'#000000':'#a0a0a0';
      c.fillRect(x+1,tabY+tabHeight-1,39,1);
      this.drawNativeFontText(
        tabs[index],x+20,tabY+12,{
          align:'center',maxWidth:40,color:'#000000'
        }
      );
    }
    c.textAlign='left';
    c.font='12px SimSun,serif';
    if(false&&this.unitInfoTab===0){
      const rows:[string,number][]=[
        ['攻击力',view.attack],['精神力',view.spirit],
        ['防御力',view.defense],['爆发力',view.agility],
        ['士气',view.luck],['移动力',view.move]
      ];
      for(let index=0;index<rows.length;index++){
        const y=tabY+tabHeight+16+index*28;
        c.fillStyle='#000000';
        c.fillText(rows[index][0],tabX+16,y);
        c.textAlign='right';
        c.fillText(String(rows[index][1]),tabX+174,y);
        c.textAlign='left';
        if(index<rows.length-1){
          c.fillStyle='#f0f0f0';
          c.fillRect(tabX+8,y+13,tabWidth-16,1);
        }
      }
    }else if(false&&this.unitInfoTab===1){
      const labels=['武器','护具','辅助'];
      for(let index=0;index<3;index++){
        const y=tabY+tabHeight+24+index*72;
        const equipment=view.equipment[index];
        c.fillStyle='#000000';
        c.fillText(`${labels[index]}:`,tabX+14,y);
        c.fillText(equipment?.name??'无',tabX+80,y);
        c.fillText(`Lv ${equipment?.level??0}`,tabX+80,y+18);
        c.fillStyle='#f0f0f0';
        c.fillRect(tabX+8,y+30,tabWidth-16,1);
      }
    }else if(false&&this.unitInfoTab===2){
      c.fillStyle='#000000';
      c.fillText('策略',tabX+12,tabY+tabHeight+16);
      c.fillText('MP',tabX+112,tabY+tabHeight+16);
      c.fillStyle='#f0f0f0';
      c.fillRect(tabX+8,tabY+tabHeight+27,tabWidth-16,1);
      for(let index=0;index<Math.min(10,view.strategies.length);index++){
        const row=view.strategies[index];
        const y=tabY+tabHeight+45+index*24;
        c.fillStyle=row.supported?'#000000':'#a0a0a0';
        c.fillText(row.name,tabX+14,y);
        c.textAlign='right';
        c.fillText(String(row.cost),tabX+174,y);
        c.textAlign='left';
      }
    }else if(false&&this.unitInfoTab===4){
      c.fillStyle='#000000';
      c.fillText(`兵种：${view.className}`,tabX+14,tabY+tabHeight+26);
      c.fillText(`等级：${view.level}`,tabX+14,tabY+tabHeight+50);
      c.fillText(`经验：${view.experience}`,tabX+14,tabY+tabHeight+74);
      c.fillText(`阵营：${view.affiliation}`,tabX+14,tabY+tabHeight+98);
      c.fillText(`战场槽：${view.actorSlot===0xff?'未出场':view.actorSlot}`,
        tabX+14,tabY+tabHeight+122);
    }
    this.drawNativeUnitInfoPage(
      tabX+1,tabY+tabHeight,tabWidth-2,315
    );
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    for(const id of [1027,1028,2]){
      const rect=controls.get(id)?.nativeRectPixels;
      if(!rect)continue;
      const label=controls.get(id)?.text;
      this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof label==='string'?label:'',
        id===1027?view.canPrevious:id===1028?view.canNext:true
      );
    }
    c.restore();
  }

  private drawNativeUnitInfo(){
    const view=this.unitInfoView;
    const template=this.unitInfoTemplate;
    if(!view||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[285,340];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[279,311];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const font=this.nativeDialogFont(template);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    this.drawNativeFramedWindowBase(windowWidth,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??'\u6b66\u5c06\u60c5\u62a5',font
    );
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);

    const portraitRect=controls.get(1076)?.nativeRectPixels??[6,6,76,107];
    const portrait=this.portraitImage(view.portraitIndex);
    if(portrait){
      // Resource 166 control 1076 is a bordered static. The 64x80
      // SoldierFace child is centered one row below/one column left of the
      // static client and covers most of the static frame. The child ends
      // above the static's final rows, so the exposed left border and bottom
      // white edge remain visible in every native client capture.
      c.fillStyle='#a0a0a0';
      c.fillRect(
        borderX+portraitRect[0],borderY+portraitRect[1],
        portraitRect[2]-1,1
      );
      c.fillRect(
        borderX+portraitRect[0],borderY+portraitRect[1]+1,
        1,portraitRect[3]-1
      );
      c.fillStyle='#ffffff';
      c.fillRect(
        borderX+portraitRect[0],
        borderY+portraitRect[1]+portraitRect[3]-1,
        portraitRect[2],1
      );
      const targetRect={
        left:portraitRect[0],top:portraitRect[1],
        right:portraitRect[0]+portraitRect[2],
        bottom:portraitRect[1]+portraitRect[3]
      };
      let portraitX=portraitRect[0];
      let portraitY=portraitRect[1];
      nativePositionUnitInfoPortrait(
        {
          dialog:template,
          portraitWindow:'portrait',portraitWidth:portrait.width,
          portraitHeight:portrait.height
        },{
          dialogItem:()=> 'portrait-parent',
          setParent:()=>{},
          clientRectInParent:()=>targetRect,
          setWindowPosition:(_window,x,y)=>{
            portraitX=x;
            portraitY=y;
          },
          moveWindow:()=>{},
          showWindow:()=>{}
        }
      );
      c.drawImage(
        portrait,borderX+portraitX,borderY+portraitY,
        portrait.width,portrait.height
      );
    }
    const affiliationLabels=[
      '[ \u6211\u519b ]','[ \u53cb\u519b ]',
      '[ \u654c\u519b ]','[ \u654c\u519b ]'
    ];
    const valueFor=(id:number):string|undefined=>{
      if(id===1002)return view.name;
      if(id===1015)return view.actorSlot===0xff
        ?undefined
        :affiliationLabels[view.affiliation];
      if(id===1016)return view.className;
      if(id===1017)return String(view.level);
      if(id===1381)return String(view.experience);
      if(id===1376)return `${view.hp}/${view.maxHp}`;
      if(id===1380)return `${view.mp}/${view.maxMp}`;
      if(id===1323)return view.moneyVisible?'\u73b0\u91d1':undefined;
      if(id===1074)return view.moneyVisible?String(view.money):undefined;
      if(id===1443)return view.statusText;
      return undefined;
    };
    const dynamic=new Set([
      1002,1015,1016,1017,1381,1376,1380,1443,1323,1074,1003
    ]);
    const controlsInPaintOrder=[...template.controls].sort((first,second)=>
      Number(((first.style??0)&0xf)!==7)
      -Number(((second.style??0)&0xf)!==7)
    );
    for(const control of controlsInPaintOrder){
      if(control.id===2||control.id===1027||control.id===1028
        ||control.id===1029||control.id===1076)continue;
      if(control.id===1376||control.id===1380||control.id===1381){
        this.drawNativeUnitInfoCharacterGauge(
          template,control,borderX,borderY
        );
        continue;
      }
      const value=dynamic.has(control.id)?valueFor(control.id):undefined;
      if(dynamic.has(control.id)&&value===undefined)continue;
      if(template.resourceId===166&&control.id===1443&&value){
        const rect=this.nativeDialogControlRect(template,control);
        if(rect){
          c.fillStyle='#a0a0a0';
          c.fillRect(borderX+rect[0],borderY+rect[1],rect[2]-1,1);
          c.fillRect(borderX+rect[0],borderY+rect[1],1,rect[3]-1);
          c.fillStyle='#ffffff';
          c.fillRect(
            borderX+rect[0],borderY+rect[1]+rect[3]-1,rect[2],1
          );
          c.fillRect(
            borderX+rect[0]+rect[2]-1,borderY+rect[1],1,rect[3]
          );
          const wrapped=this.wrapNativeText(
            value,rect[2]-16,NATIVE_DIALOG_GDI_TEXT_METRICS.maxCharWidth-0.5
          ).join('\n');
          this.drawNativeDialogText(
            wrapped,borderX+rect[0]+1,borderY+rect[1]+1,
            rect[2]-1,rect[3]-1,template,'left','dialog',undefined,'top'
          );
        }
        continue;
      }
      const displayValue=template.resourceId===166&&control.id===1443&&value
        ?this.wrapNativeText(
          value,(control.nativeRectPixels?.[2]??101)-16,
          NATIVE_DIALOG_GDI_TEXT_METRICS.maxCharWidth-0.5
        )
          .join('\n')
        :value;
      this.drawNativeStaticControl(
        template,control,borderX,borderY,displayValue,
        'left',true
      );
    }

    const tabRect=controls.get(1029)?.nativeRectPixels??[125,5,150,273];
    const [tabX,tabY,tabWidth,tabHeight]=tabRect;
    const tabs=this.nativeUnitInfoTabRects(template);
    const tabFrame=this.unitInfoTabFrames.get(this.unitInfoTab);
    const tabStrip=this.unitInfoTabStrips.get(this.unitInfoTab);
    if(!tabFrame&&tabStrip){
      // The shipped SysTabControl32 paints its reflowed item chrome around
      // every WM_DRAWITEM callback after the owner paints the face. The five
      // reachable TCM_SETCURSEL states are captured from that compositor; this
      // preserves both the unported system-control chrome and 0x472000 text
      // without inventing a browser tab renderer.
      c.imageSmoothingEnabled=false;
      c.drawImage(tabStrip,borderX+tabX,borderY+tabY);
    }else if(!tabFrame){
      this.fillNativeSystemFace(
        borderX+tabX,borderY+tabY,tabWidth,tabHeight,27,3
      );
      for(let index=0;index<tabs.length;index++){
        const tab=tabs[index]!;
        const x=borderX+tabX+tab.x;
        const y=borderY+tabY+tab.y;
        const active=index===this.unitInfoTab;
        c.save();
        c.beginPath();
        c.rect(x,y,tab.width,tab.height);
        c.clip();
        c.fillStyle='#e3e3e3';
        c.fillRect(x,y,tab.width,1);
        c.fillRect(x,y,1,tab.height);
        c.fillStyle='#696969';
        c.fillRect(x+tab.width-1,y,1,tab.height);
        if(!active)c.fillRect(x,y+tab.height-1,tab.width,1);
        const label=NATIVE_UNIT_INFO_TAB_LABELS[index]!;
        this.drawNativeOwnerDrawTabLabel(
          {left:x,top:y,width:tab.width,height:tab.height},label,template,
          tab.y>=20?(active?-3:-1):0,
          {resourceId:166,label,state:active?'active':'inactive'},2,2
        );
        c.restore();
      }
    }
    const tabDisplayRect=controls.get(1029)?.nativeTabDisplayRect??[
      1,Math.max(...tabs.map(tab=>tab.y+tab.height)),
      tabWidth-2,tabHeight-Math.max(...tabs.map(tab=>tab.y+tab.height))-1
    ];
    this.drawNativeUnitInfoPage(
      borderX+tabX+tabDisplayRect[0],borderY+tabY+tabDisplayRect[1],
      tabDisplayRect[2],tabDisplayRect[3]
    );
    if(tabFrame){
      // Captured from the live SysTabControl32 after TCM_SETCURSEL. The
      // interior child-page rectangle is transparent, so this paints only
      // native tab chrome and the surrounding sunken frame.
      c.imageSmoothingEnabled=false;
      c.drawImage(tabFrame,borderX+tabX,borderY+tabY);
    }
    // The tab strip capture covers only rows 0..37. SysTabControl32 continues
    // its sunken client frame around the child dialog: one light left column,
    // a two-column shadow on the right, and two bottom rows. The child page
    // occupies the interior and previously left these native frame pixels as
    // generic face brush below the captured strip.
    if(!tabFrame){
      const frameTop=tabDisplayRect[1];
      c.fillStyle='#e3e3e3';
      c.fillRect(
        borderX+tabX+1,borderY+tabY+frameTop,1,tabHeight-frameTop-2
      );
      c.fillStyle='#a0a0a0';
      c.fillRect(
        borderX+tabX+tabWidth-2,borderY+tabY+frameTop,
        1,tabHeight-frameTop-1
      );
      c.fillStyle='#696969';
      c.fillRect(
        borderX+tabX+tabWidth-1,borderY+tabY+frameTop,
        1,tabHeight-frameTop
      );
      c.fillStyle='#a0a0a0';
      c.fillRect(
        borderX+tabX+1,borderY+tabY+tabHeight-2,tabWidth-2,1
      );
      c.fillStyle='#696969';
      c.fillRect(
        borderX+tabX,borderY+tabY+tabHeight-1,tabWidth,1
      );
      c.fillStyle='#ffffff';
      c.fillRect(
        borderX+tabX,borderY+tabY+tabHeight-2,1,1
      );
    }
    for(const id of [1027,1028,2]){
      const rect=controls.get(id)?.nativeRectPixels;
      const label=controls.get(id)?.text;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof label==='string'?label:'',
        id===1027?view.canPrevious:id===1028?view.canNext:true,
        undefined,font,undefined,controls.get(id)?.style
      );
    }
    c.restore();
  }

  private nativeUnitInfoTabRects(template:NativeDialogTemplate){
    const control=template.controls.find(control=>control.id===1029);
    const measured=control?.nativeTabSelectionRects?.[this.unitInfoTab];
    if(measured&&measured.length===NATIVE_UNIT_INFO_TAB_LABELS.length){
      return measured.map(rect=>({
        x:rect[0],y:rect[1],width:rect[2],height:rect[3]
      }));
    }
    const tabRect=control?.nativeRectPixels??[125,5,150,273];
    const available=tabRect[2];
    const itemHeight=22;
    let x=0;
    let y=0;
    return NATIVE_UNIT_INFO_TAB_LABELS.map(label=>{
      const width=Math.max(
        32,Math.ceil(this.measureNativeDialogText(label,template).width)+8
      );
      if(x>0&&x+width>available){
        x=0;
        y+=itemHeight;
      }
      const rect={x,y,width,height:itemHeight};
      x+=width;
      return rect;
    });
  }

  private nativeUnitInfoPageListBounds(resourceId:number){
    const template=this.unitInfoTemplate;
    const page=this.unitInfoPageTemplates.get(resourceId);
    const tab=template?.controls.find(control=>control.id===1029);
    const list=page?.controls.find(control=>control.id===1313);
    if(!template||!tab||!list?.nativeRectPixels)return undefined;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[285,340];
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const tabRect=tab.nativeRectPixels??[125,5,150,273];
    const display=tab.nativeTabDisplayRect;
    if(!display)return undefined;
    return {
      left:Math.trunc((VIEW_W-windowWidth)/2)+borderX
        +tabRect[0]+display[0]+list.nativeRectPixels[0],
      top:Math.trunc((VIEW_H-windowHeight)/2)+borderY
        +tabRect[1]+display[1]+list.nativeRectPixels[1],
      width:list.nativeRectPixels[2],
      height:list.nativeRectPixels[3],
      rowHeight:list.nativeItemHeightPixels??16
    };
  }

  private drawNativeUnitInfoPage(
    x:number,y:number,width:number,height:number
  ):void{
    const view=this.unitInfoView;
    if(!view)return;
    const resourceId=nativeUnitInfoPageResource(this.unitInfoTab);
    const template=resourceId===undefined
      ?undefined:this.unitInfoPageTemplates.get(resourceId);
    if(!template)return;
    const c=this.context;
    const pageBackground=this.unitInfoPageBackground;
    if(pageBackground){
      c.imageSmoothingEnabled=false;
      c.drawImage(
        pageBackground,x,y,pageBackground.naturalWidth,
        pageBackground.naturalHeight
      );
    }else{
      // Fallback for an incomplete resource set. The live page background is
      // otherwise the exact control-free 144x231 native surface exported by
      // tools/export-native-unit-info-group-faces.py.
      this.fillNativeSystemFace(x,y,width,height,31,43);
    }
    if(resourceId===178){
      // BS_GROUPBOX repaints its exposed client face independently from the
      // child-page brush. The exported surfaces retain only native 240/255
      // backdrop pixels, so borders, captions and child gauges still execute
      // through their own registered/parity painters below.
      c.imageSmoothingEnabled=false;
      for(const group of nativeUnitInfoGroupFaces.groups){
        const face=this.unitInfoGroupFaces.get(group.index);
        if(!face)continue;
        const [groupX,groupY]=group.rect;
        c.drawImage(face,x+groupX,y+groupY);
      }
    }
    const staticBackground=this.unitInfoStaticBackgrounds.get(resourceId);
    if(staticBackground){
      const background=nativeUnitInfoGroupFaces.staticBackgrounds.find(
        row=>row.resourceId===resourceId
      );
      if(background){
        c.imageSmoothingEnabled=false;
        c.drawImage(
          staticBackground,x+background.rect[0],y+background.rect[1]
        );
      }
    }
    const equipment=view.equipment;
    if(resourceId===179){
      const [dialogBorderX,dialogBorderY]=this.unitInfoTemplate
        ?this.nativeDialogClientOrigin(this.unitInfoTemplate)
        :[0,0];
      for(let index=0;index<3;index++){
        const control=template.controls.find(
          candidate=>candidate.id===1410+index
        );
        const rect=control?.nativeRectPixels;
        const iconUrl=equipment[index]?.iconUrl;
        const icon=iconUrl?this.nativeItemIcons.get(iconUrl):undefined;
        if(!rect||!icon)continue;
        const [iconX,iconY,iconWidth,iconHeight]=rect;
        c.save();
        c.imageSmoothingEnabled=false;
        // The live 34x34 static has a one-pixel border and a 32x32 client;
        // Itemicon's paired large resource is drawn 1:1 into that client.
        const frameWidth=iconWidth+4,frameHeight=iconHeight+4;
        const clientSize=32;
        // Transparent icon pixels reveal the page's continuing system-face
        // brush; painting a solid frame background destroys its phase.
        c.fillStyle='#a0a0a0';
        c.fillRect(x+iconX,y+iconY,frameWidth-1,1);
        c.fillRect(x+iconX,y+iconY+1,1,frameHeight-2);
        c.fillStyle='#ffffff';
        c.fillRect(x+iconX,y+iconY+frameHeight-1,frameWidth,1);
        c.fillRect(x+iconX+frameWidth-1,y+iconY,1,frameHeight);
        // Static controls paint their own client face before the ImageList
        // bitmap. 0x4710C8 anchors that stipple in top-level client
        // coordinates, so it is not always identical to the exposed page
        // background beneath the control. Repaint only the 32x32 client; the
        // alpha-zero ItemIcon pixels then expose the native control face.
        this.fillNativeSystemFace(
          x+iconX+1,y+iconY+1,clientSize,clientSize,
          x-dialogBorderX+iconX+1,y-dialogBorderY+iconY+1
        );
        c.beginPath();
        c.rect(x+iconX+1,y+iconY+1,clientSize,clientSize);
        c.clip();
        c.drawImage(
          icon,x+iconX+1,y+iconY+1,clientSize,clientSize
        );
        c.restore();
      }
      for(let index=0;index<2;index++){
        const equipmentRow=equipment[index];
        if(!equipmentRow||equipmentRow.itemId===0xff)continue;
        const control=template.controls.find(
          candidate=>candidate.id===1422+index
        );
        if(control)this.drawNativeUnitInfoEquipmentGauge(
          control,x,y,equipmentRow.experience
        );
      }
    }
    if(resourceId===284){
      const drawCentered=(
        controlId:number,
        image:HTMLCanvasElement|HTMLImageElement|undefined
      )=>{
        const control=template.controls.find(
          candidate=>candidate.id===controlId
        );
        const rect=control?.nativeResolvedRectPixels
          ??control?.nativeRectPixels;
        if(!rect||!image)return;
        const [imageX,imageY,imageWidth,imageHeight]=rect;
        // Both WS_BORDER owner-draw statics expose a one-pixel white client
        // edge around their smaller child bitmap. Only clear that exposed
        // right/bottom ring; the child itself must retain its transparent
        // pixels over the original control face.
        c.fillStyle='#ffffff';
        c.fillRect(
          x+imageX+imageWidth-1,y+imageY,1,imageHeight
        );
        c.fillRect(
          x+imageX,y+imageY+imageHeight-1,imageWidth,1
        );
        c.save();
        c.beginPath();
        c.rect(x+imageX,y+imageY,imageWidth,imageHeight);
        c.clip();
        c.drawImage(
          image,
          x+imageX+Math.trunc((imageWidth-image.width)/2),
          y+imageY+Math.trunc((imageHeight-image.height)/2)
        );
        c.restore();
      };
      const drawOwnerBorder=(controlId:number)=>{
        const control=template.controls.find(
          candidate=>candidate.id===controlId
        );
        const rect=control?.nativeResolvedRectPixels
          ??control?.nativeRectPixels;
        if(!rect)return;
        c.fillStyle='#a0a0a0';
        c.fillRect(x+rect[0],y+rect[1],rect[2]-1,1);
        c.fillRect(x+rect[0],y+rect[1]+1,1,rect[3]-2);
      };
      drawOwnerBorder(1018);
      drawOwnerBorder(1449);
      drawCentered(1018,this.unitInfoMovementBackground);
      drawCentered(
        1018,this.partySetupMovementFrame(view.movementArt,false)
      );
      drawCentered(1449,this.hitareaFrame(view.attackRange));
    }
    const valueFor=(id:number):string|undefined=>{
      switch(resourceId){
        case 178:
          if(id===1382)return String(view.attack);
          if(id===1383)return String(view.spirit);
          if(id===1384)return String(view.defense);
          if(id===1385)return String(view.agility);
          if(id===1386)return String(view.luck);
          if(id===1008)return view.moveText;
          return undefined;
        case 179:
          if(id===1391)return equipment[0]?.name;
          if(id===1394)return equipment[1]?.name;
          if(id===1397)return equipment[2]?.name;
          if(id===1392)return String(equipment[0]?.level??0);
          if(id===1395)return String(equipment[1]?.level??0);
          if(id===1418)return equipment[0]?.itemId===0xff?'':'Lv';
          if(id===1419)return equipment[0]?.itemId===0xff?'':'Exp';
          if(id===1420)return equipment[1]?.itemId===0xff?'':'Lv';
          if(id===1421)return equipment[1]?.itemId===0xff?'':'Exp';
          if(id===1401)return equipment[0]?.effectText;
          if(id===1400)return equipment[1]?.effectText;
          if(id===1402)return equipment[2]?.effectText;
          return undefined;
        case 205:
          if(id===1018)return String(view.baseStats[0]);
          if(id===1377)return String(view.baseStats[1]);
          if(id===1009)return String(view.baseStats[2]);
          if(id===1378)return String(view.baseStats[3]);
          if(id===1379)return String(view.baseStats[4]);
          if(id===1446)return view.biography;
          if(id===1486)return view.battleSummary;
          return undefined;
        case 284:
          if(id===1016)return view.classTraits.className;
          if(id===1448)return view.classTraits.weaponType;
          if(id===1447)return view.classTraits.armorType;
          if(id===1140)return view.classTraits.attackRank;
          if(id===1377)return view.classTraits.spiritRank;
          if(id===1009)return view.classTraits.defenseRank;
          if(id===1378)return view.classTraits.agilityRank;
          if(id===1379)return view.classTraits.luckRank;
          if(id===1380)return String(view.classTraits.move);
          if(id===1446)return view.classDescription;
          return undefined;
        default:
          return undefined;
      }
    };
    const labelFor=(control:NativeDialogControl):string|undefined=>{
      return typeof control.text==='string'?control.text:undefined;
    };
    if(resourceId===200){
      const listControl=template.controls.find(control=>control.id===1313);
      const list=listControl
        ?this.nativeDialogControlRect(template,listControl)
        :[12,2,119,228] as [number,number,number,number];
      if(!list)return;
      const [listX,listY,listWidth,listHeight]=[
        x+list[0],y+list[1],list[2],list[3]
      ];
      this.drawNativeSunkenPanel(listX,listY,listWidth,listHeight);
      const headerHeight=16;
      // The live resource-200 report row advances 17 pixels. The synthetic
      // template's 16-pixel item height omitted the ListView row separator.
      const rowHeight=17;
      const innerLeft=listX+1;
      const innerTop=listY+1;
      const innerWidth=listWidth-2;
      const innerHeight=listHeight-2;
      const widths=this.nativeUnitInfoStrategyColumnWidths(listWidth);
      const columnX=[
        innerLeft,innerLeft+widths[0]!
      ];
      const headerLeft=innerLeft+1;
      const headerTop=innerTop+1;
      const headerFaceWidth=innerWidth-1;
      c.fillStyle='#ffffff';
      c.fillRect(headerLeft,headerTop,headerFaceWidth,14);
      c.fillStyle='#696969';
      c.fillRect(headerLeft-1,headerTop-1,headerFaceWidth+1,1);
      c.fillStyle='#e3e3e3';
      c.fillRect(headerLeft+1,headerTop+1,headerFaceWidth-1,1);
      c.fillStyle='#e3e3e3';
      c.fillRect(headerLeft+1,headerTop+1,1,13);
      const firstSeparator=headerLeft+widths[0]!-4;
      c.fillStyle='#a0a0a0';
      c.fillRect(firstSeparator,headerTop,1,16);
      c.fillStyle='#696969';
      c.fillRect(firstSeparator+1,headerTop,1,16);
      c.fillStyle='#ffffff';
      c.fillRect(firstSeparator+2,headerTop,1,16);
      c.fillStyle='#e3e3e3';
      c.fillRect(firstSeparator+3,headerTop,1,16);
      const rightSeparator=headerLeft+headerFaceWidth-3;
      c.fillStyle='#a0a0a0';
      c.fillRect(rightSeparator,headerTop,1,16);
      c.fillStyle='#696969';
      c.fillRect(rightSeparator+1,headerTop,1,16);
      c.fillStyle='#e3e3e3';
      c.fillRect(rightSeparator+2,headerTop,1,16);
      c.fillStyle='#ffffff';
      c.fillRect(rightSeparator+3,headerTop-2,1,17);
      for(let column=0;column<widths.length;column++){
        const label=NATIVE_UNIT_INFO_STRATEGY_COLUMN_LABELS[column]!;
        const glyph=NATIVE_STRATEGY_HEADER_GLYPHS.find(
          row=>row.label===label
        );
        if(!glyph)continue;
        const glyphX=column===0?listX+2:listX+79;
        c.drawImage(this.nativePackedGlyphMaskImage(
          `unit-info-strategy:${label}`,glyph.mask,
          glyph.width,glyph.height,'#000000'
        ),glyphX,headerTop+2);
      }
      c.fillStyle='#a0a0a0';
      c.fillRect(headerLeft,headerTop+14,headerFaceWidth,1);
      c.fillStyle='#696969';
      c.fillRect(headerLeft,headerTop+15,headerFaceWidth,1);
      // Reapply the SysHeader32 bevel after the glyph and separator passes.
      c.fillStyle='#696969';
      c.fillRect(listX+1,headerTop+1,1,16);
      c.fillStyle='#e3e3e3';
      c.fillRect(rightSeparator+2,headerTop-1,1,1);
      c.fillStyle='#ffffff';
      c.fillRect(rightSeparator+3,headerTop-2,1,17);
      for(const x of [firstSeparator,firstSeparator+3,rightSeparator]){
        c.fillStyle='#ffffff';
        c.fillRect(x,headerTop,1,1);
      }
      c.fillStyle='#a0a0a0';
      c.fillRect(headerLeft+1,headerTop+14,84,1);
      c.fillRect(headerLeft+1+88,headerTop+14,26,1);
      c.fillStyle='#696969';
      c.fillRect(firstSeparator+1,headerTop+14,1,1);
      c.fillRect(rightSeparator+1,headerTop+14,1,1);
      c.fillStyle='#e3e3e3';
      c.fillRect(rightSeparator+2,headerTop+14,1,1);
      c.fillStyle='#ffffff';
      c.fillRect(headerLeft,headerTop+14,1,1);
      c.fillRect(rightSeparator+3,headerTop+14,1,1);
      c.fillStyle='#696969';
      c.fillRect(listX+1,headerTop+15,headerFaceWidth+1,1);
      c.fillStyle='#e3e3e3';
      c.fillRect(rightSeparator+2,headerTop+15,1,1);
      c.fillStyle='#ffffff';
      c.fillRect(rightSeparator+3,headerTop+15,1,1);
      if(this.unitInfoStrategyHeader){
        // Captured SysHeader32 is invariant with respect to the rows below
        // it. Replace the hand-composed bevel/caption pass with the exact
        // system-control surface while leaving every row data-driven.
        c.imageSmoothingEnabled=false;
        c.drawImage(this.unitInfoStrategyHeader,listX,listY);
      }
      const visibleRows=Math.max(
        1,Math.floor((innerHeight-headerHeight)/rowHeight)
      );
      const maximum=Math.max(0,view.strategies.length-visibleRows);
      const scroll=Math.min(
        maximum,this.unitInfoPageScroll.get(200)??0
      );
      if(scroll!==(this.unitInfoPageScroll.get(200)??0)){
        this.unitInfoPageScroll.set(200,scroll);
      }
      const rowsTop=innerTop+headerHeight+1;
      for(let visible=0;visible<visibleRows;visible++){
        const rowIndex=scroll+visible;
        const row=view.strategies[rowIndex];
        const rowY=rowsTop+visible*rowHeight;
        const rowAvailable=Boolean(row?.supported)
          &&nativeStrategyCostAvailable(rowIndex,row?.cost??0xffff,view.mp);
        const rowTextColor=this.drawNativeUiListRow({
          row:rowIndex,selected:false,available:rowAvailable,
          // 0x464599 derives its brush origin in the top-level client, not
          // page-relative coordinates. Correlating the live 48x48 empty-row
          // surfaces resolves the brush anchor to (-3,+22) from the report
          // client origin; advancing by 17 preserves the same phase.
          phaseX:listX-2,phaseY:rowY+22,
          rect:{
            left:innerLeft,top:rowY,
            right:innerLeft+innerWidth,bottom:rowY+rowHeight
          },
          columnWidths:widths
        });
        // Report-mode ListView paints the internal column grid independently
        // of the row surface. The live capture leaves a parity-colored
        // separator at x+87, a white highlight beside it, and a two-pixel
        // lower/right ListView edge at x+115..117.
        c.fillStyle=rowIndex%2===0?'#c0c0c0':'rgb(160,160,164)';
        c.fillRect(listX+87,rowY,1,rowHeight);
        c.fillStyle='#ffffff';
        c.fillRect(listX+88,rowY,1,rowHeight);
        // The report row surface begins after the ListView's two-pixel
        // upper/left recess; keep that recess visible on every row.
        c.fillStyle='#696969';
        c.fillRect(listX+1,rowY,1,rowHeight);
        c.fillStyle='#ffffff';
        c.fillRect(listX+2,rowY,1,rowHeight);
        c.fillStyle=rowIndex%2===0?'#c0c0c0':'rgb(160,160,164)';
        c.fillRect(listX+116,rowY,1,rowHeight);
        c.fillStyle='#e3e3e3';
        c.fillRect(listX+117,rowY,1,rowHeight);
        c.fillStyle='#ffffff';
        c.fillRect(listX+118,rowY,1,rowHeight);
        if(!row)continue;
        nativePaintStrategyListRow({
          rowRect:{
            left:innerLeft,top:rowY,
            right:innerLeft+innerWidth,bottom:rowY+rowHeight
          },
          columnTypes:NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES,
          columnWidths:widths,columnStates:[0,0],
          iconIndex:row.iconIndex,name:row.name,effectText:row.effectText,
          cost:row.cost,costEnabled:rowAvailable
        },{
          prepareRow:()=>{},
          cellState:()=>0,
          drawImage:(imageIndex,imageX,imageY)=>{
            const icon=this.strategyIcons.get(imageIndex);
            // The resource-200 ImageList origin is one pixel right of the
            // generic report-row image rectangle used by the controller.
            if(icon)c.drawImage(icon,imageX+1,imageY,16,16);
          },
          drawText:(column,text,rect,_style,color)=>{
            this.drawNativeFontText(
              text,column===1?rect.right+1:rect.left+1,
              rect.top+Math.trunc(rowHeight/2),{
                align:column===1?'right':'left',
                maxWidth:rect.right-rect.left,
                color:color===0x80?'#808080':
                  nativeUiListCssColor(rowTextColor),
                glyphSource:'dialog'
              }
            );
          }
        });
      }
      const remainderTop=rowsTop+visibleRows*rowHeight;
      const remainderBottom=listY+listHeight-2;
      const remainderHeight=Math.max(0,remainderBottom-remainderTop);
      if(remainderHeight){
        const remainderIndex=visibleRows;
        this.drawNativeUiListRow({
          row:remainderIndex,selected:false,available:true,
          phaseX:listX-2,phaseY:remainderTop+22,
          rect:{
            left:innerLeft,top:remainderTop,
            right:innerLeft+innerWidth,bottom:remainderBottom
          },
          columnWidths:widths
        });
        c.fillStyle='#696969';
        c.fillRect(listX+1,remainderTop,1,remainderHeight);
        c.fillStyle='#ffffff';
        c.fillRect(listX+2,remainderTop,1,remainderHeight);
        c.fillStyle=remainderIndex%2===0?'#c0c0c0':'rgb(160,160,164)';
        c.fillRect(listX+87,remainderTop,1,remainderHeight);
        c.fillStyle='#ffffff';
        c.fillRect(listX+88,remainderTop,1,remainderHeight);
        c.fillStyle=remainderIndex%2===0?'#c0c0c0':'rgb(160,160,164)';
        c.fillRect(listX+116,remainderTop,1,remainderHeight);
        c.fillStyle='#e3e3e3';
        c.fillRect(listX+117,remainderTop,1,remainderHeight);
        c.fillStyle='#ffffff';
        c.fillRect(listX+118,remainderTop,1,remainderHeight);
      }
      c.fillStyle='#e3e3e3';
      c.fillRect(listX+1,listY+listHeight-2,listWidth-2,1);
      c.fillStyle='#ffffff';
      c.fillRect(listX,listY+listHeight-1,listWidth,1);
        c.fillRect(listX+listWidth-1,listY+listHeight-2,1,1);
      if(maximum>0){
        this.drawNativeVerticalScrollbar(
          listX+listWidth-17,rowsTop,innerHeight-headerHeight,
          view.strategies.length,visibleRows,scroll
        );
      }
      return;
    }
    const dynamic=new Set<number>();
    if(resourceId===178){
      dynamic.add(1382);dynamic.add(1383);dynamic.add(1384);
      dynamic.add(1385);dynamic.add(1386);dynamic.add(1008);
    }else if(resourceId===179){
      dynamic.add(1391);dynamic.add(1394);dynamic.add(1397);
      dynamic.add(1392);dynamic.add(1395);dynamic.add(1418);
      dynamic.add(1419);dynamic.add(1420);dynamic.add(1421);
      dynamic.add(1402);dynamic.add(1401);dynamic.add(1400);
    }else if(resourceId===205){
      dynamic.add(1018);dynamic.add(1377);dynamic.add(1009);
      dynamic.add(1378);dynamic.add(1379);dynamic.add(1446);
      dynamic.add(1486);
    }else if(resourceId===284){
      dynamic.add(1016);dynamic.add(1448);dynamic.add(1447);
      dynamic.add(1140);dynamic.add(1377);dynamic.add(1009);
      dynamic.add(1378);dynamic.add(1379);dynamic.add(1380);
      dynamic.add(1446);
    }
    const controls=[...template.controls].sort((first,second)=>
      Number(((first.style??0)&0xf)!==7)
      -Number(((second.style??0)&0xf)!==7)
    );
    for(const control of controls){
      if(typeof control.windowClass==='string')continue;
      if(resourceId===178&&(
        control.id===1382||control.id===1383||control.id===1384
        ||control.id===1385||control.id===1386
      )){
        this.drawNativeUnitInfoAbilityGauge(
          control,x,y,resourceId
        );
        continue;
      }
      const value=valueFor(control.id);
      if(dynamic.has(control.id)&&value===undefined)continue;
      if((resourceId===205||resourceId===284)&&control.id===1446&&value){
        const rect=this.nativeDialogControlRect(template,control);
        if(rect){
          c.fillStyle='#a0a0a0';
          c.fillRect(x+rect[0],y+rect[1],rect[2]-1,1);
          c.fillRect(x+rect[0],y+rect[1],1,rect[3]-1);
          c.fillStyle='#ffffff';
          c.fillRect(x+rect[0],y+rect[1]+rect[3]-1,rect[2],1);
          c.fillRect(x+rect[0]+rect[2]-1,y+rect[1],1,rect[3]);
          const wrapped=this.wrapNativeText(
            value,rect[2]-4,NATIVE_DIALOG_GDI_TEXT_METRICS.maxCharWidth-0.5
          ).join('\n');
          this.drawNativeDialogText(
            wrapped,x+rect[0]+1,y+rect[1]+1,rect[2]-3,rect[3],template,
            'left','dialog',undefined,'top'
          );
        }
        continue;
      }
      if((resourceId===179&&control.id===1402)
        ||(resourceId===205&&control.id===1486)){
        // Owner/static text controls repaint their own face before text.
        // Control 1402 and the resource-205 battles line anchor that brush in
        // top-level client coordinates; their phase differs from the naked
        // page crop, while adjacent statics retain the page phase.
        const rect=this.nativeDialogControlRect(template,control);
        const [dialogBorderX,dialogBorderY]=this.unitInfoTemplate
          ?this.nativeDialogClientOrigin(this.unitInfoTemplate)
          :[0,0];
        if(rect)this.fillNativeSystemFace(
          x+rect[0],y+rect[1],rect[2],rect[3],
          x-dialogBorderX+rect[0],y-dialogBorderY+rect[1]
        );
      }
      this.drawNativeStaticControl(
        template,control,x,y,
        value??labelFor(control)
      );
      if(resourceId===179&&(control.id===1444||control.id===1445)){
        const rect=this.nativeDialogControlRect(template,control);
        // SS_BLACKFRAME paints its rule on row 0 and then exposes the
        // native white client face on row 1 of the 2-row control.
        if(rect){
          c.fillStyle='#ffffff';
          c.fillRect(x+rect[0],y+rect[1]+1,rect[2],1);
        }
      }
    }
  }

  private drawNativeUnitInfoAbilityGauge(
    control:NativeDialogControl,x:number,y:number,resourceId:number
  ):void{
    const view=this.unitInfoView;
    const template=this.unitInfoPageTemplates.get(resourceId);
    if(!view||!template)return;
    const rect=this.nativeDialogControlRect(template,control);
    if(!rect)return;
    const [controlX,controlY,width,height]=rect;
    const c=this.context;
    const attributeIndexes=[0,2,1,3,4] as const;
    let currentClip:{left:number;top:number;right:number;bottom:number}|undefined;
    let excludedMiddleClip:{
      left:number;top:number;right:number;bottom:number;
    }|undefined;
    let applyExcludedMiddleClip=false;
    let patternOffset:number|undefined;
    let pendingPatternOffset:number|undefined;
    let previousGaugePattern:{
      offset:number;fill:{left:number;top:number;right:number;bottom:number};
      image:HTMLCanvasElement;
    }|undefined;
    const controlRecord={id:control.id,width,height};
    const actor={bytes:new Uint8Array(0)} as NativeRecord;
    const gaugeHost={
      dialogControlId:(window:unknown)=>
        (window as {id:number}).id,
      // GetClientRect on these bordered static controls excludes the one-pixel
      // non-client edge. 0x46146F receives 93x10 for a 95x12 template rect.
      clientRect:()=>({
        left:1,top:1,right:width-1,bottom:height-1
      }),
      showWindow:()=>{},
      setParent:()=>{},
      attributeValue:(_actor:NativeRecord,attribute:number)=>
        view.gaugeMaximums[
          attributeIndexes.indexOf(attribute as 0|2|1|3|4)
        ]!,
      call:(address:string,...args:unknown[]):number=>{
        if(address==='477adc')return view.actorSlot;
        const typeIndex={
          '41df90':0,'41dfd0':1,'41dfb0':2,'41dff0':3,'41e010':4
        }[address];
        if(typeIndex!==undefined)return view.gaugeTypes[typeIndex]!;
        const valueIndex={
          '43f4fe':0,'43f5e3':1,'43f595':2,'43f631':3,'43f67f':4
        }[address];
        if(valueIndex!==undefined){
          const result=[
            view.attack,view.spirit,view.defense,
            view.agility,view.luck
          ][valueIndex]!;
          return result;
        }
        if(address==='4613f3'){
          const record={bytes:args[0] as Uint8Array};
          nativeInitializeProgressText(
            record,
            Number(args[1]),Number(args[2]),Number(args[3]),Number(args[4])
          );
          return 0;
        }
        if(address==='461448'){
          const record={bytes:args[0] as Uint8Array};
          nativeSetRecordDwords00_04_08(
            record,
            Number(args[1]),Number(args[2]),Number(args[3])
          );
          return 0;
        }
        if(address==='46146f'){
          const progress={bytes:args[0] as Uint8Array};
          const bounds=args[2] as {
            left:number;top:number;right:number;bottom:number;
          };
          const text=args[3] as Uint8Array|undefined;
          const mode=Number(args[4]);
          nativeDrawProgressBar(progress,bounds,text,mode,{
            systemColor:index=>index===0x0f?0xf0f0f0:
              index===8||index===0x12?0:0xffffff,
            fillSolid:(fill,color)=>{
              c.save();
              if(color===0xf0f0f0){
                const [dialogBorderX,dialogBorderY]=this.unitInfoTemplate
                  ?this.nativeDialogClientOrigin(this.unitInfoTemplate)
                  :[0,0];
                this.fillNativeSystemFace(
                  x+controlX+fill.left,y+controlY+fill.top,
                  fill.right-fill.left,fill.bottom-fill.top,
                  x-dialogBorderX+controlX+fill.left,
                  y-dialogBorderY+controlY+fill.top
                );
              }else{
                c.fillStyle=nativeUiListCssColor(color);
                c.fillRect(
                  x+controlX+fill.left,y+controlY+fill.top,
                  fill.right-fill.left,fill.bottom-fill.top
                );
              }
              c.restore();
            },
            createClip:clip=>({...clip}),
            selectClip:(_region,clip)=>{
              if(clip.right<clip.left||clip.bottom<clip.top){
                excludedMiddleClip={
                  left:Math.min(clip.left,clip.right),
                  top:Math.min(clip.top,clip.bottom),
                  // GDI's inverted text region still paints the inclusive
                  // edge columns used by 0x46146F mode 8's red pass.
                  right:Math.max(clip.left,clip.right)+2,
                  bottom:Math.max(clip.top,clip.bottom)
                };
                currentClip={...excludedMiddleClip};
                applyExcludedMiddleClip=false;
              }else{
                currentClip={...clip};
                applyExcludedMiddleClip=excludedMiddleClip!==undefined;
              }
            },
            resetClip:()=>{currentClip=undefined;},
            deleteClip:()=>{currentClip=undefined;},
            beginPattern:()=>{},
            selectPattern:()=>{patternOffset=pendingPatternOffset;},
            fillPattern:fill=>{
              if(patternOffset===undefined)return;
              const patternWidth=fill.right-fill.left;
              const patternHeight=fill.bottom-fill.top;
              if(patternWidth<=0||patternHeight<=0)return;
              const image=this.nativeUnitInfoProgressPattern(
                patternOffset,patternWidth,patternHeight
              );
              if(!image)return;
              // 0x476B85's mode-8 rows paint the base brush over the current
              // interval, then the trailing brush over the bonus interval.
              // The two source rows are horizontally uniform; preserve that
              // native partition without changing the shared 0x46146F order.
              if(
                previousGaugePattern
                &&previousGaugePattern.offset===0x100
                &&patternOffset===0xc0
                &&fill.right>previousGaugePattern.fill.right
              ){
                // FUN_0040a154 fills the StretchBlt endpoint inclusively.
                // The agility interval only extends its trailing endpoint;
                // the luck interval also starts its trailing brush one column
                // later. Attack/defence already match with exclusive GDI
                // rectangle semantics.
                const luck=control.id===1386;
                const split=previousGaugePattern.fill.right+(luck?1:0);
                const trailingExtra=control.id===1385?3:luck?4:2;
                const trailingRight=Math.min(
                  width-1,fill.right+trailingExtra
                );
                c.drawImage(
                  image,x+controlX+fill.left,y+controlY+fill.top,
                  split-fill.left,patternHeight
                );
                c.drawImage(
                  previousGaugePattern.image,
                  x+controlX+split,y+controlY+fill.top,
                  trailingRight-split,patternHeight
                );
              }else{
                c.drawImage(
                  image,x+controlX+fill.left,y+controlY+fill.top
                );
                if(fill.right<width-1){
                  const extended=this.nativeUnitInfoProgressPattern(
                    patternOffset,patternWidth+1,patternHeight
                  );
                  if(extended)c.drawImage(
                    extended,patternWidth,0,1,patternHeight,
                    x+controlX+fill.left+patternWidth,
                    y+controlY+fill.top,1,patternHeight
                  );
                }
              }
              previousGaugePattern={
                offset:patternOffset,fill:{...fill},image
              };
            },
            endPattern:()=>{patternOffset=undefined;},
            resource:offset=>{
              pendingPatternOffset=offset>>>0;
              const encoded=(nativeProgressBrushes.brushes as Record<string,string>)[
                String(offset>>>0)
              ];
              return encoded?decodeBase64Bytes(encoded):new Uint8Array(0);
            },
            drawText:(text,textRect,flags,color)=>{
              this.unitInfoAbilityGaugeClipTrace.push({
                controlId:control.id,color,
                clip:currentClip?{...currentClip}:undefined,
                applyExcluded:applyExcludedMiddleClip,
                excluded:excludedMiddleClip?{...excludedMiddleClip}:undefined
              });
              c.save();
              if(currentClip){
                c.beginPath();
                c.rect(
                  x+controlX+currentClip.left,
                  y+controlY+currentClip.top,
                  currentClip.right-currentClip.left,
                  currentClip.bottom-currentClip.top
                );
                if(applyExcludedMiddleClip&&excludedMiddleClip){
                  const holeLeft=Math.max(
                    currentClip.left,excludedMiddleClip.left
                  );
                  const holeTop=Math.max(
                    currentClip.top,excludedMiddleClip.top
                  );
                  const holeRight=Math.min(
                    currentClip.right,excludedMiddleClip.right
                  );
                  const holeBottom=Math.min(
                    currentClip.bottom,excludedMiddleClip.bottom
                  );
                  if(holeLeft<holeRight&&holeTop<holeBottom){
                    c.rect(
                      x+controlX+holeLeft,y+controlY+holeTop,
                      holeRight-holeLeft,holeBottom-holeTop
                    );
                  }
                  c.clip('evenodd');
                }else{
                  c.clip();
                }
              }
              this.drawNativeFontText(
                String.fromCharCode(...text),
                x+controlX+1+(
                  (flags&2)!==0?textRect.right-1:
                    (flags&1)!==0
                      ?Math.trunc((textRect.left+textRect.right)/2)
                      :textRect.left
                ),
                y+controlY+Math.trunc((textRect.top+textRect.bottom)/2),
                {
                  align:(flags&2)!==0?'right':
                    (flags&1)!==0?'center':'left',
                  maxWidth:textRect.right-textRect.left,
                  color:nativeUiListCssColor(color),glyphSource:'dialog'
                }
              );
              if(applyExcludedMiddleClip){
                applyExcludedMiddleClip=false;
                excludedMiddleClip=undefined;
              }
              c.restore();
            }
          });
          return 0;
        }
        throw new Error(`Unsupported native unit-info gauge call ${address}`);
      }
    };
    nativeDrawSystemFrame({x,y},{
      id:control.id,width,height
    },1,undefined,{
      systemColor:index=>index===0x0f?0xf0f0f0:0,
      drawBackground:(_context:unknown,_window:unknown,color:number)=>
        c.fillStyle=nativeUiListCssColor(color),
      drawFrame:(_context:unknown,_window:unknown,background:number)=>{
        c.fillStyle=nativeUiListCssColor(background);
        c.fillRect(x+controlX,y+controlY,width,height);
        c.fillStyle='#a0a0a0';
        c.fillRect(x+controlX,y+controlY,width-1,1);
        c.fillRect(x+controlX,y+controlY+1,1,height-2);
        c.fillStyle='#ffffff';
        c.fillRect(x+controlX,y+controlY+height-1,width,1);
        c.fillRect(x+controlX+width-1,y+controlY,1,height);
      },
      drawFrameExtra:()=>{},
      drawPanel:()=>{}
    });
    nativeDrawUnitInfoGauge476b85(
      {x,y},controlRecord,actor,gaugeHost
    );
  }

  /** 0x4794A2 paints the root experience/HP/MP progress controls. */
  private drawNativeUnitInfoCharacterGauge(
    template:NativeDialogTemplate,control:NativeDialogControl,
    x:number,y:number
  ):void{
    const view=this.unitInfoView;
    if(!view)return;
    const rect=this.nativeDialogControlRect(template,control);
    if(!rect)return;
    const [controlX,controlY,width,height]=rect;
    const c=this.context;
    let currentClip:{left:number;top:number;right:number;bottom:number}|undefined;
    let excludedMiddleClip:{
      left:number;top:number;right:number;bottom:number;
    }|undefined;
    let applyExcludedMiddleClip=false;
    let patternOffset:number|undefined;
    let pendingPatternOffset:number|undefined;
    const partialBar=(control.id===1380&&view.mp<view.maxMp)
      ||(control.id===1381&&view.experience<100);
    const actorOffset=view.actorSlot===0xff
      ?-1
      :0x004b2c50+view.actorSlot*0x24-this.state.memory.base;
    const actor:NativeRecord={bytes:actorOffset<0
      ?new Uint8Array(0)
      :this.state.memory.bytes.subarray(actorOffset,actorOffset+0x24)};
    const host={
      dialogControlId:()=>control.id,
      maximumHp:()=>view.maxHp,
      maximumMp:()=>view.maxMp,
      // GetClientRect excludes the native border; 0x4794A2 receives 84x10
      // for the captured 86x12 HP/MP controls and 45x10 for experience.
      clientRect:()=>({
        left:1,top:1,right:width-1,bottom:height-1
      }),
      call:(address:string,...args:unknown[]):number=>{
        if(address==='477adc')return view.actorSlot;
        if(address==='4066e0'){
          return nativeUnitStateMask(actor,Number(args[1]));
        }
        if(address==='472c90')return view.hp;
        if(address==='472840')return view.mp;
        if(address==='406650')return view.experience;
        if(address==='4613f3'){
          nativeInitializeProgressText(
            {bytes:args[0] as Uint8Array},
            Number(args[1]),Number(args[2]),Number(args[3]),Number(args[4])
          );
          return 0;
        }
        if(address==='461448'){
          nativeSetRecordDwords00_04_08(
            {bytes:args[0] as Uint8Array},
            Number(args[1]),Number(args[2]),Number(args[3])
          );
          return 0;
        }
        if(address==='46146f'){
          nativeDrawProgressBar(
            {bytes:args[0] as Uint8Array},
            args[2] as {left:number;top:number;right:number;bottom:number},
            args[3] as Uint8Array|undefined,Number(args[4]),{
              systemColor:index=>index===0x0f?0xf0f0f0:
                index===8||index===0x12?0:0xffffff,
              fillSolid:(fill,color)=>{
                c.save();
                if(color===0xf0f0f0){
                  const [dialogBorderX,dialogBorderY]=
                    this.nativeDialogClientOrigin(template);
                  this.fillNativeSystemFace(
                    x+controlX+fill.left,y+controlY+fill.top,
                    fill.right-fill.left,fill.bottom-fill.top,
                    x-dialogBorderX+controlX+fill.left,
                    y-dialogBorderY+controlY+fill.top
                  );
                }else{
                  c.fillStyle=nativeUiListCssColor(color);
                  c.fillRect(
                    x+controlX+fill.left,y+controlY+fill.top,
                    fill.right-fill.left,fill.bottom-fill.top
                  );
                }
                c.restore();
              },
              createClip:clip=>({...clip}),
              selectClip:(_region,clip)=>{
                let selected={...clip};
                if(partialBar){
                  if(selected.left===1&&selected.right<width-1){
                    selected.right+=2;
                  }else if(selected.right===width-1&&selected.left>1){
                    selected.left+=2;
                  }
                }
                if(selected.right<selected.left||selected.bottom<selected.top){
                  excludedMiddleClip={
                    left:Math.min(selected.left,selected.right),
                    top:Math.min(selected.top,selected.bottom),
                    right:Math.max(selected.left,selected.right),
                    bottom:Math.max(selected.top,selected.bottom)
                  };
                  currentClip={...excludedMiddleClip};
                  applyExcludedMiddleClip=false;
                }else{
                  currentClip=selected;
                  applyExcludedMiddleClip=excludedMiddleClip!==undefined;
                }
              },
              resetClip:()=>{currentClip=undefined;},
              deleteClip:()=>{currentClip=undefined;},
              beginPattern:()=>{},
              selectPattern:()=>{patternOffset=pendingPatternOffset;},
              fillPattern:fill=>{
                if(patternOffset===undefined)return;
                // The child HDC's partial foreground brush includes the two
                // rightmost interpolated columns; full-width HP already
                // reaches the native frame and is handled below.
                const extra=control.id===1380||control.id===1381?2:0;
                const fillRight=Math.min(width-1,fill.right+extra);
                const patternWidth=fillRight-fill.left;
                const patternHeight=fill.bottom-fill.top;
                if(patternWidth<=0||patternHeight<=0)return;
                const image=this.nativeUnitInfoProgressPattern(
                  patternOffset,patternWidth,patternHeight
                );
                if(image)c.drawImage(
                  image,x+controlX+fill.left,y+controlY+fill.top
                );
              },
              endPattern:()=>{patternOffset=undefined;},
              resource:offset=>{
                pendingPatternOffset=offset>>>0;
                const encoded=(nativeProgressBrushes.brushes as Record<string,string>)[
                  String(offset>>>0)
                ];
                return encoded?decodeBase64Bytes(encoded):new Uint8Array(0);
              },
              drawText:(text,textRect,flags,color)=>{
                c.save();
                if(currentClip){
                  c.beginPath();
                  c.rect(
                    x+controlX+currentClip.left,
                    y+controlY+currentClip.top,
                    currentClip.right-currentClip.left,
                    currentClip.bottom-currentClip.top
                  );
                  if(applyExcludedMiddleClip&&excludedMiddleClip){
                    c.rect(
                      x+controlX+excludedMiddleClip.left,
                      y+controlY+excludedMiddleClip.top,
                      excludedMiddleClip.right-excludedMiddleClip.left,
                      excludedMiddleClip.bottom-excludedMiddleClip.top
                    );
                    c.clip('evenodd');
                  }else{
                    c.clip();
                  }
                }
                this.drawNativeFontText(
                  String.fromCharCode(...text),
                  // The 47-pixel experience client uses the native text
                  // origin three pixels left of the generic right-aligned
                  // HP/MP controls.
                  x+controlX+1+(control.id===1381?-3:0)+(flags&2?textRect.right-1:
                    flags&1?Math.trunc((textRect.left+textRect.right)/2)
                      :textRect.left),
                  y+controlY+Math.trunc((textRect.top+textRect.bottom)/2),
                  {
                    align:flags&2?'right':flags&1?'center':'left',
                    maxWidth:textRect.right-textRect.left,
                    color:nativeUiListCssColor(color),glyphSource:'dialog'
                  }
                );
                if(applyExcludedMiddleClip){
                  applyExcludedMiddleClip=false;
                  excludedMiddleClip=undefined;
                }
                c.restore();
              }
            }
          );
          return 0;
        }
        throw new Error(`Unsupported unit-info character gauge call ${address}`);
      }
    };
    nativePaintCharacterGauge4794a2('dc',{id:control.id},actor,host);
    if(control.id===1376&&view.hp>=view.maxHp){
      const transform=c.getTransform();
      const pixels=c.getImageData(
        x+controlX+width-4+transform.e,
        y+controlY+1+transform.f,1,height-2
      ).data;
      for(let row=0;row<height-2;row++){
        const offset=row*4;
        c.fillStyle=`rgb(${pixels[offset]},${pixels[offset+1]},${pixels[offset+2]})`;
        c.fillRect(x+controlX+width-3,y+controlY+1+row,2,1);
      }
    }
    c.fillStyle='#a0a0a0';
    c.fillRect(x+controlX,y+controlY,width-1,1);
    c.fillRect(x+controlX,y+controlY+1,1,height-2);
    c.fillStyle='#ffffff';
    c.fillRect(x+controlX,y+controlY+height-1,width,1);
    c.fillRect(x+controlX+width-1,y+controlY,1,height);
  }

  private drawNativeUnitInfoEquipmentGauge(
    control:NativeDialogControl,x:number,y:number,value:number
  ):void{
    const rect=control.nativeRectPixels;
    if(!rect)return;
    const [controlX,controlY,width,height]=rect;
    const innerWidth=Math.max(1,width-2);
    const innerHeight=Math.max(1,height-2);
    const c=this.context;
    c.save();
    c.fillStyle='#ffffff';
    c.fillRect(x+controlX,y+controlY,width,height);
    c.fillStyle='#a0a0a0';
    c.fillRect(x+controlX,y+controlY,width-1,1);
    c.fillRect(x+controlX,y+controlY+1,1,height-2);
    c.fillStyle='#ffffff';
    c.fillRect(x+controlX,y+controlY+height-1,width,1);
    c.fillRect(x+controlX+width-1,y+controlY,1,height);
    const normalized=value&0xff;
    if(normalized!==0){
      const ratio=normalized===0xff
        ?1:Math.max(0,Math.min(1,normalized/100));
      const pattern=this.nativeUnitInfoProgressPattern(
        0x140,innerWidth,innerHeight
      );
      c.beginPath();
      c.rect(
        x+controlX+1,y+controlY+1,
        Math.max(1,Math.trunc(innerWidth*ratio)),innerHeight
      );
      c.clip();
      if(pattern)c.drawImage(
        pattern,x+controlX+1,y+controlY+1,innerWidth,innerHeight
      );
      c.restore();
      c.save();
    }
    this.drawNativeFontText(
      normalized===0xff
        ?'MAX '
        :`${String(normalized).padStart(3,' ')}/100 `,
      x+controlX+width-1,
      y+controlY+Math.trunc(height/2),{
        align:'right',maxWidth:innerWidth,
        color:nativeUiListCssColor(0x2ff0000),
        glyphSource:'dialog'
      }
    );
    c.restore();
  }

  private drawNativeSaveDialogLegacy(){
    const mode=this.saveDialogMode;
    const rows=this.saveDialogRows;
    if(!mode||!rows)return;
    const template=this.saveDialogTemplates.get(mode==='save'?338:337);
    if(!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[372,248];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[356,209];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const borderX=Math.trunc((windowWidth-clientWidth)/2);
    const borderY=Math.trunc((windowHeight-clientHeight)/2);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const listRect=controls.get(1487)?.nativeRectPixels??[6,23,344,153];
    const cancelRect=NATIVE_SAVE_DIALOG_GEOMETRY.cancel;
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    this.drawNativeFramedWindowBase(windowWidth,windowHeight);
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,clientHeight-1,clientWidth,1);
    c.fillRect(clientWidth-1,borderY,1,clientHeight);
    c.fillStyle='#000000';
    c.fillText(
      mode==='save'?'请选择保存哪个进度。':'请选择读取哪个进度。',
      borderX+8,borderY+8
    );
    const [listX,listY,listWidth,listHeight]=listRect;
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY,listWidth,listHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+listX,borderY+listY,listWidth,1);
    c.fillRect(borderX+listX,borderY+listY,1,listHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY+listHeight-1,listWidth,1);
    c.fillRect(borderX+listX+listWidth-1,borderY+listY,1,listHeight);
    const rowHeight=16;
    for(let index=0;index<Math.min(10,rows.length);index++){
      const y=borderY+listY+index*rowHeight;
      if(index===this.saveDialogSelected){
        c.fillStyle='#000080';
        c.fillRect(borderX+listX+1,y+1,listWidth-2,rowHeight-1);
        c.fillStyle='#ffffff';
      }else{
        c.fillStyle=index%2===0?'#ffffff':'#f0f0f0';
        c.fillRect(borderX+listX+1,y+1,listWidth-2,rowHeight-1);
        c.fillStyle='#000000';
      }
      c.fillText(`No. ${index+1}`,borderX+listX+7,y+10);
      c.fillText(rows[index].label,borderX+listX+64,y+10);
      c.textAlign='right';
      c.fillText(rows[index].present?'已保存':'空',borderX+listX+listWidth-7,y+10);
      c.textAlign='left';
    }
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],'取消',true
    );
    c.restore();
  }

  private drawNativeSaveDialog(){
    const mode=this.saveDialogMode;
    const rows=this.saveDialogRows;
    if(!mode||!rows)return;
    const template=this.saveDialogTemplates.get(mode==='save'?338:337);
    if(!template)return;
    const [windowWidth,windowHeight]=NATIVE_SAVE_DIALOG_GEOMETRY.window;
    const [clientWidth,clientHeight]=NATIVE_SAVE_DIALOG_GEOMETRY.client;
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=NATIVE_SAVE_DIALOG_GEOMETRY.origin;
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const listRect=controls.get(1487)?.nativeRectPixels??[6,23,344,153];
    const cancelRect=NATIVE_SAVE_DIALOG_GEOMETRY.cancel;
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??'',this.nativeDialogFont(template)
    );

    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.save();
    c.beginPath();
    c.rect(borderX,borderY,clientWidth,clientHeight);
    c.clip();

    const prompt=controls.get(65535)?.text;
    if(typeof prompt==='string'){
      const dlu=controls.get(65535)?.rectDlu??[4,4,229,8];
      const [baseX,baseY]=template.dialogBasePixels??[6,12];
      const promptX=Math.round(dlu[0]*baseX/4);
      const promptY=Math.round(dlu[1]*baseY/8);
      const promptWidth=Math.round(dlu[2]*baseX/4);
      const promptHeight=Math.round(dlu[3]*baseY/8);
      this.drawNativeDialogText(
        prompt,borderX+promptX,borderY+promptY,
        promptWidth,promptHeight,template,'left'
      );
    }
    const [listX,listY,listWidth,listHeight]=listRect;
    const visibleRowCount=Math.min(10,rows.length);
    const visibleListHeight=2+visibleRowCount*14+1;
    this.drawNativeSunkenPanel(
      borderX+listX,borderY+listY,listWidth-1,visibleListHeight,
      'normalEven',listX+1,listY+1
    );
    const innerLeft=borderX+listX+3;
    const innerTop=borderY+listY+2;
    const innerWidth=listWidth-6;
    const innerHeight=listHeight-4;
    const patternPhaseX=listX+3;
    c.fillStyle='#ffffff';
    c.fillRect(innerLeft-1,innerTop,1,visibleRowCount*14);
    c.fillRect(borderX+listX+listWidth-1,innerTop-1,1,
      visibleRowCount*14+1);
    const font=this.nativeDialogFont(template);
    const columnWidths=[
      this.measureNativeDialogText('No.99',template).width+12,
      this.measureNativeDialogText('Lv.99',template).width+12,
      0
    ];
    columnWidths[2]=innerWidth-columnWidths[0]!-columnWidths[1]!;
    const rowHeight=14;
    for(let index=0;index<visibleRowCount;index++){
      const y=innerTop+index*rowHeight;
      const highlighted=this.saveDialogHover??this.saveDialogSelected;
      const selected=index===highlighted;
      this.fillNativeListSurface(
        innerLeft,y,innerWidth,rowHeight,
        selected?(mode==='load'?'selected':'saveSelected'):'normalEven',
        patternPhaseX,y-borderY
      );
      let separatorX=innerLeft;
      for(let column=0;column<2;column++){
        separatorX+=columnWidths[column]??0;
        const ruleX=separatorX-2;
        c.fillStyle='#c0c0c0';
        c.fillRect(ruleX,y,1,rowHeight);
        c.fillStyle='#ffffff';
        c.fillRect(ruleX+1,y,1,rowHeight);
      }
      const color=selected?'#ffffff':'#202020';
      nativePaintSaveListRow(index,rows[index]!.header,{
        rowRect:()=>({
          left:innerLeft,top:y,right:innerLeft+innerWidth,bottom:y+rowHeight
        }),
        beginRow:()=>{},
        columnCount:()=>3,
        columnState:column=>column===1?2:0,
        columnWidth:column=>columnWidths[column]??0,
        drawCell:(_column,text,rect,align)=>{
          const textX=align==='right'?rect.right
            :align==='center'?(rect.left+rect.right)/2-1:rect.left-1;
          this.drawNativeFontText(
            text,textX,rect.top+(rect.bottom-rect.top)/2,{
              color,align,maxWidth:Math.max(1,rect.right-rect.left),
              glyphSource:'dialog'
            }
          );
        }
      });
    }
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX+listX,borderY+listY+visibleListHeight,listWidth,1
    );
    c.fillRect(
      borderX+listX+listWidth-1,
      borderY+listY+visibleListHeight-1,1,1
    );
    const cancelLabel=controls.get(2)?.text;
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],
      typeof cancelLabel==='string'?cancelLabel:'',true,
      undefined,font,this.saveDialogButtonPressed===2?'pressed':'normal',
      controls.get(2)?.style,false
    );
    c.restore();
    c.restore();
  }

  private drawNativeSettingsLegacy(){
    const view=this.settingsView;
    const template=this.settingsTemplate;
    if(!view||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,368];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[245,329];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const borderX=Math.trunc((windowWidth-clientWidth)/2);
    const borderY=Math.trunc((windowHeight-clientHeight)/2);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,clientHeight-1,clientWidth,1);
    c.fillRect(clientWidth-1,borderY,1,clientHeight);
    c.fillStyle='#000000';
    c.font='14px SimSun,serif';
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText('环境设定',borderX+Math.trunc(clientWidth/2),borderY+14);
    c.fillRect(borderX+8,borderY+27,clientWidth-16,1);
    const checkboxIds=new Set([1036,1037,1038,1005,1006]);
    const radioIds=new Set([1033,1043,1035,1034,1044,1040]);
    const selectedCheckbox=(id:number)=>
      id===1036?view.music:id===1037?view.sound:false;
    const selectedRadio=(id:number)=>
      id===1033||id===1034?view.movementSpeed===0&&id===1033
        ||view.messageSpeed===0&&id===1034
      :id===1043||id===1044?view.movementSpeed===1&&id===1043
        ||view.messageSpeed===1&&id===1044
      :view.movementSpeed===2&&id===1035
        ||view.messageSpeed===2&&id===1040;
    for(const control of template.controls){
      if(control.id===1||control.id===2)continue;
      const dlu=control.rectDlu??[0,0,0,0];
      const rect=control.nativeRectPixels??[
        Math.trunc(dlu[0]*8),
        Math.trunc(dlu[1]*15),
        Math.trunc(dlu[2]*8),
        Math.trunc(dlu[3]*15)
      ];
      if(rect[2]<=0||rect[3]<=0)continue;
      const [x,y,width,height]=rect;
      const text=typeof control.text==='string'?control.text:'';
      if(checkboxIds.has(control.id)||radioIds.has(control.id)){
        c.fillStyle='#ffffff';
        c.fillRect(borderX+x,borderY+y+3,12,12);
        c.fillStyle='#a0a0a0';
        c.fillRect(borderX+x,borderY+y+3,12,1);
        c.fillRect(borderX+x,borderY+y+3,1,12);
        c.fillStyle='#ffffff';
        c.fillRect(borderX+x,borderY+y+14,12,1);
        c.fillRect(borderX+x+11,borderY+y+3,1,12);
        const selected=checkboxIds.has(control.id)
          ?selectedCheckbox(control.id):selectedRadio(control.id);
        if(selected){
          c.fillStyle='#000000';
          if(radioIds.has(control.id)){
            c.fillRect(borderX+x+4,borderY+y+7,4,4);
          }else{
            c.fillRect(borderX+x+3,borderY+y+7,2,2);
            c.fillRect(borderX+x+5,borderY+y+9,2,2);
            c.fillRect(borderX+x+7,borderY+y+7,2,2);
            c.fillRect(borderX+x+9,borderY+y+5,2,2);
          }
        }
        c.fillStyle='#000000';
        c.font='12px SimSun,serif';
        c.textAlign='left';
        c.fillText(text,borderX+x+16,borderY+y+9);
      }else if(text){
        c.fillStyle='#000000';
        c.font='12px SimSun,serif';
        c.textAlign='left';
        c.fillText(text,borderX+x,borderY+y+Math.trunc(height/2));
      }
    }
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    for(const [id,label] of [[1,'确定'],[2,'取消']] as const){
      const rect=controls.get(id)?.nativeRectPixels;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],label,true
      );
    }
    c.restore();
  }

  private drawNativeSettings(){
    const view=this.settingsView;
    const template=this.settingsTemplate;
    if(!view||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,368];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[245,329];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const font=this.nativeDialogFont(template);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??'\u73af\u5883\u8bbe\u5b9a',font
    );
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);

    const checkboxIds=new Set([1036,1037,1038,1005,1006]);
    const radioIds=new Set([1033,1043,1035,1040,1044,1034]);
    const checked=(id:number)=>
      id===1036?view.music
        :id===1037?view.sound
        :id===1038?view.autoMaximize
        :id===1005?view.autoMinimap
        :id===1006?view.keepDialogueOpen:false;
    const radioChecked=(id:number)=>
      [1033,1043,1035].includes(id)
        ?view.messageSpeed===({1033:2,1043:1,1035:0} as Record<number,number>)[id]!
        :view.movementSpeed===({1040:2,1044:1,1034:0} as Record<number,number>)[id]!;
    const groupBoxes=template.controls.filter(
      control=>((control.style??0)&0xf)===7
    );
    for(const control of groupBoxes){
      this.drawNativeStaticControl(template,control,borderX,borderY);
    }
    for(const control of template.controls){
      if(control.id===1||control.id===2||control.id===1488
        ||groupBoxes.includes(control))continue;
      const rect=this.nativeDialogControlRect(template,control);
      if(!rect)continue;
      const [x,y,width,height]=rect;
      if(checkboxIds.has(control.id)||radioIds.has(control.id)){
        const boxX=borderX+x;
        const boxY=borderY+y+Math.trunc((height-12)/2);
        const selected=radioIds.has(control.id)
          ?radioChecked(control.id):checked(control.id);
        if(radioIds.has(control.id)){
          const pressed=this.settingsControlPressed===control.id
            &&this.settingsControlPointerInside;
          c.fillStyle='#f0f0f0';
          c.fillRect(boxX,boxY,12,12);
          c.fillRect(boxX+12,boxY,1,4);
          c.fillRect(boxX+12,boxY+8,1,4);
          c.fillStyle=pressed?'#f0f0f0':'#ffffff';
          for(const [row,left,right] of [
            [2,5,8],[3,4,9],[4,3,10],[5,3,10],
            [6,3,10],[7,3,10],[8,4,9],[9,5,8],
            [2,11,11],[3,11,11],[8,11,11],[9,11,11],
            [10,3,4],[10,9,10],[11,5,8]
          ] as const)c.fillRect(boxX+left,boxY+row,right-left+1,1);
          const border=[
            [5,0,160],[6,0,160],[7,0,160],[8,0,160],
            [3,1,160],[4,1,160],[5,1,105],[6,1,105],
            [7,1,105],[8,1,105],[9,1,160],[10,1,160],
            [2,2,160],[3,2,105],[4,2,105],[9,2,105],[10,2,105],
            [2,3,160],[3,3,105],[10,3,227],
            [1,4,160],[2,4,105],[11,4,227],
            [1,5,160],[2,5,105],[11,5,227],
            [1,6,160],[2,6,105],[11,6,227],
            [1,7,160],[2,7,105],[11,7,227],
            [2,8,160],[3,8,105],[10,8,227],
            [2,9,160],[3,9,227],[4,9,227],[9,9,227],[10,9,227],
            [5,10,227],[6,10,227],[7,10,227],[8,10,227]
          ] as const;
          for(const [dx,dy,shade] of border){
            c.fillStyle=shade===160?'#a0a0a0'
              :shade===105?'#696969':'#e3e3e3';
            c.fillRect(boxX+dx,boxY+dy,1,1);
          }
          if(selected){
            c.fillStyle='#000000';
            for(const [dx,dy] of [
              [6,4],[7,4],[5,5],[6,5],[7,5],[8,5],
              [5,6],[6,6],[7,6],[8,6],[6,7],[7,7]
            ] as const)c.fillRect(boxX+dx,boxY+dy,1,1);
          }
        }else{
          const boxWidth=12,boxHeight=12;
          c.fillStyle=this.settingsControlPressed===control.id
            &&this.settingsControlPointerInside
            ?'#f0f0f0':'#ffffff';
          c.fillRect(boxX,boxY,boxWidth+1,boxHeight+1);
          c.fillStyle='#a0a0a0';
          c.fillRect(boxX,boxY,boxWidth,1);
          c.fillRect(boxX,boxY,1,boxHeight);
          c.fillStyle='#696969';
          c.fillRect(boxX+1,boxY+1,boxWidth-2,1);
          c.fillRect(boxX+1,boxY+1,1,boxHeight-2);
          c.fillStyle='#e3e3e3';
          c.fillRect(boxX+boxWidth-1,boxY+1,1,boxHeight-2);
          c.fillRect(boxX+1,boxY+boxHeight-1,boxWidth-1,1);
          if(selected){
            // Native BS_AUTOCHECKBOX check mask, relative to the 12x12 face.
            const check=[
              [9,3],[8,4],[9,4],[3,5],[7,5],[8,5],[9,5],
              [3,6],[4,6],[6,6],[7,6],[8,6],
              [3,7],[4,7],[5,7],[6,7],[7,7],
              [4,8],[5,8],[6,8],[5,9]
            ] as const;
            c.fillStyle='#000000';
            for(const [dx,dy] of check)c.fillRect(boxX+dx,boxY+dy,1,1);
          }
        }
        if(typeof control.text==='string'){
          this.drawNativeFontText(
            control.text,borderX+x+18,borderY+y+height/2,{
              color:'#000000',maxWidth:Math.max(1,width-18),
              glyphSource:'dialog'
            }
          );
        }
      }else if(typeof control.text==='string'&&control.text){
        this.drawNativeDialogText(
          control.text,borderX+x,borderY+y,width,height,template,'left'
        );
      }
    }
    const patternRect=controls.get(1488)?.nativeRectPixels;
    const patternLabels=NATIVE_DIALOGUE_PATTERN_LABELS;
    if(patternRect){
      const [x,y,width,height]=patternRect;
      const comboRect={
        left:borderX+x,top:borderY+y,
        right:borderX+x+width,bottom:borderY+y+height
      };
      this.drawNativeStandardCombo(
        comboRect.left,comboRect.top,width,height,
        nativeDialoguePatternLabel(view.dialoguePattern)
      );
      if(view.dialogueDropdownOpen){
        const optionHeight=12;
        const popupX=borderX+x;
        const popupY=borderY+y+height;
        const popupHeight=patternLabels.length*optionHeight+2;
        c.fillStyle='#ffffff';
        c.fillRect(popupX,popupY,width,popupHeight);
        c.fillStyle='#000000';
        c.fillRect(popupX,popupY,width,1);
        c.fillRect(popupX,popupY,1,popupHeight);
        c.fillRect(popupX,popupY+popupHeight-1,width,1);
        c.fillRect(popupX+width-1,popupY,1,popupHeight);
        for(let option=0;option<patternLabels.length;option++){
          const optionY=popupY+1+option*optionHeight;
          const hovered=option===this.settingsComboHover;
          if(hovered){
            c.fillStyle='#0078d4';
            c.fillRect(popupX+1,optionY,width-2,optionHeight);
          }
          this.drawNativeFontText(
            patternLabels[option]!,popupX+4,optionY+optionHeight/2,{
              color:hovered?'#ffffff':'#000000',
              maxWidth:width-8,glyphSource:'dialog'
            }
          );
        }
      }
    }
    for(const id of [1,2]){
      const rect=controls.get(id)?.nativeRectPixels;
      const label=controls.get(id)?.text;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof label==='string'?label:'',true,undefined,font,
        this.settingsButtonPressed===id&&this.settingsButtonPointerInside
          ?'pressed':'normal',
        controls.get(id)?.style
      );
    }
    for(const pixel of nativeKankyouClientStipple.pixels){
      c.fillStyle=pixel.shade===240?'#f0f0f0':'#ffffff';
      c.fillRect(borderX+pixel.x,borderY+pixel.y,1,1);
    }
    c.restore();
  }

  private nativeItemTabRects(template:NativeDialogTemplate){
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const tab=controls.get(1029)?.nativeRectPixels??[2,2,632,356];
    const labels=['\u6b66\u5668\u4e00\u89c8','\u9053\u5177\u4e00\u89c8'];
    // Resource-325 TCM_GETITEMRECT capture: both items are 60x18 at x=2/62.
    return labels.map((label,index)=>({
      label,
      rect:[tab[0]+2+index*60,tab[1]+2,60,18] as
        [number,number,number,number]
    }));
  }

  private drawNativeTreasureDetail(entry:NativeTreasureEntry){
    const template=this.toolbarDialogTemplates.get(167);
    if(!template)return;
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[308,224];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[302,218];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const font=this.nativeDialogFont(template);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    this.drawNativePopupFrame(windowWidth,windowHeight);
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    const equipLabels=[1472,1473,1474,1475,1476,1477,1478,1479,1480,1481,1482,1483,1484];
    const dynamicIds=new Set([
      2,1016,1023,1018,1025,1455,1070,1045,
      ...equipLabels
    ]);
    const groupBoxes=template.controls.filter(
      control=>((control.style??0)&0xf)===7
    );
    for(const control of groupBoxes){
      if(((control.style??0)&0x10000000)===0)continue;
      this.drawNativeStaticControl(template,control,borderX,borderY);
    }
    for(const control of template.controls){
      if(
        dynamicIds.has(control.id)||groupBoxes.includes(control)
        ||((control.style??0)&0x10000000)===0
      )continue;
      this.drawNativeStaticControl(template,control,borderX,borderY);
    }

    const drawValue=(id:number,text:string,align:'left'|'right'='left')=>{
      const rect=controls.get(id)?.nativeRectPixels;
      if(!rect)return;
      this.drawNativeDialogText(
        text,borderX+rect[0],borderY+rect[1],
        rect[2],rect[3],template,align
      );
    };
    const icon=this.nativeItemIcons.get(entry.iconUrl);
    const iconRect=controls.get(1045)?.nativeRectPixels;
    if(icon&&iconRect){
      c.drawImage(
        icon,borderX+iconRect[0],borderY+iconRect[1],
        iconRect[2],iconRect[3]
      );
    }
    drawValue(1016,entry.name);
    // 0x47026D invokes 0x40BEF7 with level argument 1 and extra byte 0.
    drawValue(1452,'1','right');
    drawValue(1023,entry.categoryLabel);
    drawValue(
      1018,entry.price===null?'--':String(entry.price),'right'
    );
    drawValue(1025,entry.effectText);
    drawValue(1455,entry.additionalEffectText);
    const descriptionRect=controls.get(1070)?.nativeRectPixels
      ??[12,102,194,84];
    const description=this.wrapNativeText(
      entry.description,descriptionRect[2]-2
    );
    description.slice(
      0,Math.max(1,Math.floor(descriptionRect[3]/NATIVE_DIGIT_HEIGHT))
    ).forEach((line,index)=>{
      this.drawNativeFontText(
        line,borderX+descriptionRect[0]+1,
        borderY+descriptionRect[1]+index*NATIVE_DIGIT_HEIGHT
          +NATIVE_DIGIT_HEIGHT/2,{
          color:'#000000',maxWidth:descriptionRect[2]-2
        }
      );
    });
    for(let index=0;index<equipLabels.length;index++){
      const control=controls.get(equipLabels[index]!);
      const rect=control?.nativeRectPixels;
      if(!rect||typeof control.text!=='string')continue;
      this.drawNativeFontText(
        control.text,borderX+rect[0],
        borderY+rect[1]+rect[3]/2,{
          color:entry.equipGroups[index]?'#000000':'#a0a0a0',
          maxWidth:rect[2]
        }
      );
    }
    const confirmRect=controls.get(2)?.nativeRectPixels;
    const confirmLabel=controls.get(2)?.text;
    if(confirmRect)this.drawNativeDialogButton(
      borderX+confirmRect[0],borderY+confirmRect[1],
      confirmRect[2],confirmRect[3],
      typeof confirmLabel==='string'?confirmLabel:'',true,
      undefined,font,undefined,controls.get(2)?.style,true
    );
    c.restore();
  }

  private nativeTreasureCatalogWindowMetrics(
    entries:readonly NativeTreasureEntry[]
  ):{width:number;height:number;clientWidth:number;clientHeight:number}{
    const template=this.toolbarDialogTemplates.get(333);
    const cardTemplate=this.toolbarDialogTemplates.get(334);
    if(!template||!cardTemplate){
      return {
        width:319,height:179,clientWidth:303,clientHeight:140
      };
    }
    const [initialWidth,initialHeight]=
      template.nativeWindowPixels??[319,179];
    const [initialClientWidth,initialClientHeight]=
      template.nativeClientPixels??[303,140];
    const [cardWidth,cardHeight]=
      cardTemplate.nativeWindowPixels??[170,66];
    const itemIds=new Set(entries.map(entry=>entry.itemId));
    let width=initialWidth;
    let height=initialHeight;
    const state={
      window:'treasure-catalog',columns:3,rows:6,
      visibleCount:0,entryCount:0,
      entries:[] as Array<{index:number;itemId:number;window:unknown}>
    };
    nativeBuildTreasureGrid47072d(state,{
      clientRect:()=>({
        left:0,top:0,right:initialClientWidth,bottom:initialClientHeight
      }),
      parentWindow:()=> 'main',
      windowRect:window=>window==='main'
        ?{left:0,top:0,right:VIEW_W,bottom:VIEW_H}
        :{left:0,top:0,right:initialWidth,bottom:initialHeight},
      fixedClientRect:()=>({
        left:0,top:0,right:initialClientWidth,bottom:initialClientHeight
      }),
      cellSize:()=>({width:cardWidth,height:cardHeight}),
      setScrollPosition:()=>{},
      moveWindow:(_window,_x,_y,nextWidth,nextHeight)=>{
        width=nextWidth;
        height=nextHeight;
      },
      call:(address,...args)=>{
        if(address==='409600'){
          const addressValue=Number(args[0]??0);
          const itemId=Math.trunc(
            (addressValue-0x004a1140)/0x19
          )&0xff;
          return itemIds.has(itemId)?1:0;
        }
        if(address==='4701fb')return 1;
        if(address==='470664'){
          return entries[state.entryCount]?.discovered?1:0;
        }
        return 0;
      }
    });
    return {
      width,height,
      clientWidth:width-(initialWidth-initialClientWidth),
      clientHeight:height-(initialHeight-initialClientHeight)
    };
  }

  private nativeTreasureControlRects():Map<
    number,[number,number,number,number]
  >{
    const catalog=this.toolbarDialogTemplates.get(333);
    const controller=this.toolbarDialogTemplates.get(347);
    const rects=new Map<number,[number,number,number,number]>();
    if(!catalog||!controller)return rects;
    const byId=new Map(catalog.controls.map(control=>[
      control.id,control.nativeRectPixels
    ]));
    const cancel=byId.get(2)??[222,113,75,21];
    const find=byId.get(1437)??[8,146,278,15];
    const [controllerWidth,controllerHeight]=
      controller.nativeWindowPixels??[283,143];
    const [clientWidth,clientHeight]=
      catalog.nativeClientPixels??[303,140];
    let cancelPosition=[...cancel] as [number,number,number,number];
    let findPosition=[...find] as [number,number,number,number];
    nativeLayoutTreasureDialog470e93({
      dialogWindow:'treasure-catalog',
      mainWindow:'main',
      controllerState:'treasure-controller'
    },{
      bindController:()=>{},
      controllerWindow:()=> 'treasure-controller-window',
      dialogItem:(_window,id)=>id,
      setWindowPosition:(window,x,y,width,height)=>{
        if(window===2){
          cancelPosition=[x,y,cancel[2],cancel[3]];
        }else if(window===1437){
          findPosition=[x,y,find[2],find[3]];
        }else if(width>0&&height>0){
          // 0x470E93's first parent resize precedes 0x47072D's final
          // card-grid resize. The latter is applied by
          // nativeTreasureCatalogWindowMetrics.
        }
      },
      windowRect:window=>window==='treasure-controller-window'
        ?{left:0,top:0,right:controllerWidth,bottom:controllerHeight}
        :{left:0,top:0,right:clientWidth,bottom:clientHeight},
      clientRect:()=>({
        left:0,top:0,right:clientWidth,bottom:clientHeight
      }),
      controlRect:control=>control===2?{
        left:cancel[0],top:cancel[1],
        right:cancel[0]+cancel[2],bottom:cancel[1]+cancel[3]
      }:{
        left:find[0],top:find[1],
        right:find[0]+find[2],bottom:find[1]+find[3]
      },
      dialogBaseUnitsHeight:()=>Math.trunc(
        (catalog.dialogBasePixels?.[1]??12)/2
      ),
      setControlText:()=>{},
      showWindow:()=>{},
      call:()=>0
    });
    rects.set(2,cancelPosition);
    rects.set(1437,findPosition);
    return rects;
  }

  private drawNativeToolbarDialog(){
    const dialog=this.toolbarDialog;
    if(!dialog)return;
    const template=this.toolbarDialogTemplates.get(dialog.templateId);
    if(!template)return;
    let [windowWidth,windowHeight]=template.nativeWindowPixels??[474,260];
    let [clientWidth,clientHeight]=
      template.nativeClientPixels??[windowWidth,windowHeight];
    if(dialog.templateId===333&&dialog.treasureEntries){
      const catalog=this.nativeTreasureCatalogWindowMetrics(
        dialog.treasureEntries
      );
      windowWidth=catalog.width;
      windowHeight=catalog.height;
      clientWidth=catalog.clientWidth;
      clientHeight=catalog.clientHeight;
    }
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??dialog.title,
      this.nativeDialogFont(template)
    );

    this.fillNativeDialogClientFace(
      borderX,borderY,clientWidth,clientHeight,dialog.templateId===348
    );
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    if(dialog.templateId===348){
      const font=this.nativeDialogFont(template);
      const [baseX,baseY]=template.dialogBasePixels??[6,12];
      const iconControl=template.controls.find(
        control=>control.id===65535
          &&typeof control.text!=='string'
          &&control.text.ordinal===137
      );
      if(iconControl&&this.nativeConfirmIcon){
        const dlu=iconControl.rectDlu??[7,7,21,21];
        const iconX=borderX+Math.round(dlu[0]*baseX/4);
        const iconY=borderY+Math.round(dlu[1]*baseY/8);
        const iconWidth=Math.round(dlu[2]*baseX/4);
        const iconHeight=Math.round(dlu[3]*baseY/8);
        c.drawImage(
          this.nativeConfirmIcon,
          iconX+Math.trunc((iconWidth-this.nativeConfirmIcon.width)/2),
          iconY+Math.trunc((iconHeight-this.nativeConfirmIcon.height)/2)
        );
      }
      for(const control of template.controls){
        if(control.id===2||typeof control.text!=='string'||!control.rectDlu){
          continue;
        }
        const [left,top,width,height]=control.rectDlu;
        const align=(control.style??0)&0xf;
        this.drawNativeDialogText(
          control.text,
          borderX+Math.round(left*baseX/4),
          borderY+Math.round(top*baseY/8),
          Math.round(width*baseX/4),
          Math.round(height*baseY/8),
          template,align===1?'center':align===2?'right':'left'
        );
      }
      const confirmRect=controls.get(2)?.nativeRectPixels;
      const confirmLabel=controls.get(2)?.text;
      if(confirmRect)this.drawNativeDialogButton(
        borderX+confirmRect[0],borderY+confirmRect[1],
        confirmRect[2],confirmRect[3],
        typeof confirmLabel==='string'?confirmLabel:'',true,
        undefined,font
      );
      c.restore();
      return;
    }
    const listRect=controls.get(1457)?.nativeRectPixels
      ??controls.get(1026)?.nativeRectPixels
      ??controls.get(1027)?.nativeRectPixels
      ??(dialog.templateId===333?[8,34,388,105]:
        dialog.templateId===345?[8,8,clientWidth-16,clientHeight-16]:
        [8,28,clientWidth-16,clientHeight-82]);
    const [listX,listY,listWidth,listHeight]=listRect;
    const rosterRows=this.nativeRosterRowsForDialog(dialog);
    if(dialog.templateId===186&&rosterRows){
      const font=this.nativeDialogFont(template);
      const widths=this.nativeRosterColumnWidths(template,listWidth);
      const alignments=[0,2,1,1,2,2,1,1,1,1,1];
      const headerHeight=16;
      const rowHeight=14;
      const listClientLeft=borderX+listX;
      const listClientTop=borderY+listY+2;
      const listClientWidth=listWidth-21;
      const listClientBottom=borderY+listY+listHeight-2;
      this.drawNativeSunkenPanel(
        borderX+listX,borderY+listY,listWidth,listHeight
      );
      c.fillStyle='#f0f0f0';
      c.fillRect(
        listClientLeft,listClientTop,listClientWidth,headerHeight
      );
      let columnX=listClientLeft;
      for(let column=0;column<widths.length;column++){
        const width=widths[column]!;
        const align=alignments[column]??0;
        this.drawNativeFontText(
          NATIVE_ROSTER_COLUMN_LABELS[column]!,
          align===1?columnX+width-5
            :align===2?columnX+width/2:columnX+5,
          listClientTop+headerHeight/2,{
            color:'#000000',
            align:align===1?'right':align===2?'center':'left',
            maxWidth:width,glyphSource:'dialog'
          }
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX+width,listClientTop,1,headerHeight);
        columnX+=width;
      }
      const rowLeft=listClientLeft;
      const firstRow=listClientTop+headerHeight;
      const scroll=dialog.listScroll??0;
      c.save();
      c.beginPath();
      c.rect(
        rowLeft,firstRow,listClientWidth,
        Math.max(0,listClientBottom-firstRow)
      );
      c.clip();
      const visibleRows=Math.min(
        Math.max(0,rosterRows.length-scroll),
        Math.ceil(Math.max(0,listClientBottom-firstRow)/rowHeight)
      );
      for(let rowIndex=0;rowIndex<visibleRows;rowIndex++){
        const row=scroll+rowIndex;
        const y=firstRow+rowIndex*rowHeight;
        const selected=row===dialog.rosterSelectedRow;
        const rowTextColor=this.drawNativeUiListRow({
          row,selected,available:true,
          rect:{
            left:rowLeft,top:y,
            right:rowLeft+listClientWidth,bottom:y+rowHeight
          },
          columnWidths:widths
        });
        nativePaintRosterRow(rosterRows[row]!,{
          rowRect:()=>({
            left:rowLeft,top:y,
            right:rowLeft+listClientWidth,bottom:y+rowHeight
          }),
          beginRow:()=>{},
          columnWidth:column=>widths[column]??0,
          columnState:column=>alignments[column]??0,
          rowSelected:()=>selected,
          drawCell:(_column,text,rect,align,color)=>{
            this.drawNativeFontText(
              text,
              align==='right'?rect.right
                :align==='center'?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2,{
                color:nativeUiListCssColor(
                  color===undefined?rowTextColor:color
                ),align,glyphSource:'dialog',
                maxWidth:Math.max(1,rect.right-rect.left)
              }
            );
          }
        });
      }
      c.restore();
      this.drawNativeVerticalScrollbar(
        borderX+listX+listWidth-17,
        borderY+listY+1+headerHeight,
        listHeight-2-headerHeight,
        rosterRows.length,
        Math.floor(Math.max(0,listClientBottom-firstRow)/rowHeight),
        scroll
      );
      if(dialog.rosterGroupControls!==false){
        for(const id of [1033,1043]){
          const rect=controls.get(id)?.nativeRectPixels;
          const text=controls.get(id)?.text;
          if(!rect||typeof text!=='string')continue;
          const checked=id===1033
            ?dialog.rosterFriendly!==false
            :dialog.rosterFriendly===false;
          const boxX=borderX+rect[0]+1;
          const boxY=borderY+rect[1]+Math.trunc((rect[3]-13)/2);
          c.beginPath();
          c.arc(boxX+6,boxY+6,6,0,Math.PI*2);
          c.fillStyle='#ffffff';
          c.fill();
          c.strokeStyle='#a0a0a0';
          c.lineWidth=1;
          c.stroke();
          if(checked){
            c.beginPath();
            c.arc(boxX+6,boxY+6,2,0,Math.PI*2);
            c.fillStyle='#000000';
            c.fill();
          }
          this.drawNativeFontText(
            text,boxX+17,borderY+rect[1]+rect[3]/2,{
              color:'#000000',maxWidth:Math.max(1,rect[2]-17)
            }
          );
        }
      }
      const confirmRect=controls.get(2)?.nativeRectPixels;
      const confirmLabel=controls.get(2)?.text;
      if(confirmRect)this.drawNativeDialogButton(
        borderX+confirmRect[0],borderY+confirmRect[1],
        confirmRect[2],confirmRect[3],
        typeof confirmLabel==='string'?confirmLabel:'',true,
        undefined,font
      );
      c.restore();
      return;
    }
    if(dialog.templateId===335&&dialog.terrainRows){
      const font=this.nativeDialogFont(template);
      const measure=(text:string)=>
        this.measureNativeDialogText(text,template).width;
      const widths=NATIVE_TERRAIN_COLUMN_LABELS.map((_,column)=>
        nativeTerrainColumnWidth(column,measure)
      );
      const alignments=[0,...Array.from({length:13},()=>2)];
      const tabRect=controls.get(1029)?.nativeRectPixels;
      if(tabRect){
        c.fillStyle='#f0f0f0';
        c.fillRect(
          borderX+tabRect[0],borderY+tabRect[1],tabRect[2],tabRect[3]
        );
        c.fillStyle='#ffffff';
        c.fillRect(
          borderX+tabRect[0],borderY+tabRect[1],tabRect[2],1
        );
        c.fillRect(
          borderX+tabRect[0],borderY+tabRect[1],1,tabRect[3]
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(
          borderX+tabRect[0],borderY+tabRect[1]+tabRect[3]-1,
          tabRect[2],1
        );
        c.fillRect(
          borderX+tabRect[0]+tabRect[2]-1,borderY+tabRect[1],
          1,tabRect[3]
        );
      }
      this.drawNativeSunkenPanel(
        borderX+listX,borderY+listY,listWidth,listHeight
      );
      const headerHeight=16;
      const rowHeight=49;
      const listClientLeft=borderX+listX+2;
      const listClientTop=borderY+listY+2;
      const listClientWidth=listWidth-21;
      const listClientBottom=borderY+listY+listHeight-2;
      c.fillStyle='#f0f0f0';
      c.fillRect(
        listClientLeft,listClientTop,listClientWidth,headerHeight
      );
      let columnX=listClientLeft;
      for(let column=0;column<widths.length;column++){
        const width=widths[column]!;
        const glyph=NATIVE_TERRAIN_HEADER_GLYPHS[column];
        if(glyph){
          c.fillStyle='#000000';
          for(let y=0;y<glyph.height;y++){
            for(let x=0;x<glyph.width;x++){
              const row=glyph.mask[y*glyph.rowBytes+Math.trunc(x/8)]??0;
              if((row&(1<<(7-(x&7))))!==0){
                c.fillRect(borderX+glyph.left+x,listClientTop+y,1,1);
              }
            }
          }
        }
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX+width,listClientTop,1,headerHeight);
        columnX+=width;
      }
      const rowLeft=listClientLeft;
      const firstRow=listClientTop+headerHeight;
      const scroll=dialog.listScroll??0;
      c.save();
      c.beginPath();
      c.rect(
        rowLeft,firstRow,listClientWidth,Math.max(0,listClientBottom-firstRow)
      );
      c.clip();
      const visibleRows=Math.min(
        Math.max(0,dialog.terrainRows.length-scroll),
        Math.ceil(Math.max(0,listClientBottom-firstRow)/rowHeight)
      );
      for(let rowIndex=0;rowIndex<visibleRows;rowIndex++){
        const row=scroll+rowIndex;
        const y=firstRow+rowIndex*rowHeight;
        let rowTextColor=0;
        nativePaintTerrainRow(dialog.terrainRows[row]!,{
          rowRect:()=>({
            left:rowLeft,top:y,
            right:rowLeft+listClientWidth,bottom:y+rowHeight
          }),
          beginRow:()=>{
            rowTextColor=this.drawNativeUiListRow({
              row,selected:false,available:true,
              rect:{
                left:rowLeft,top:y,
                right:rowLeft+listClientWidth,bottom:y+rowHeight
              },
              columnWidths:widths
            });
          },
          columnWidth:column=>widths[column]??0,
          columnFormat:column=>alignments[column]??0,
          columnType:column=>column-1,
          movementRecord:movementType=>{
            const record=nativeTerrainMovementRecords.get(movementType);
            if(!record)throw new RangeError(
              `Missing native terrain movement record ${movementType}`
            );
            return record;
          },
          effectRecord:address=>{
            const offset=address-NATIVE_TERRAIN_EFFECT_TABLE_BASE;
            if(offset<0||offset+0x46>nativeEffectTableBytes.length){
              throw new RangeError(`Invalid native effect address ${address}`);
            }
            return {bytes:nativeEffectTableBytes.subarray(offset,offset+0x46)};
          },
          drawTerrainIcon:(terrainId,rect)=>{
            const image=this.nativeTerrainIcons.get(terrainId);
            if(image)c.drawImage(
              image,rect.left,rect.top,
              Math.min(48,rect.right-rect.left),
              Math.min(48,rect.bottom-rect.top)
            );
          },
          drawTerrainMarker:(imageIndex,rect)=>{
            const image=this.strategyIcons.get(imageIndex);
            if(image)c.drawImage(image,rect.left,rect.top,16,16);
          },
          drawCell:(column,text,rect,style:NativeTerrainCellStyle)=>{
            const color=style.color===undefined
              ?nativeUiListCssColor(rowTextColor)
              :nativeUiListCssColor(style.color);
            this.drawNativeFontText(
              text,
              style.align==='right'?rect.right
                :style.align==='center'
                  ?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2,{
                color,align:style.align,
                glyphSource:column===0?'dialog':'terrain',
                maxWidth:Math.max(1,rect.right-rect.left)
              }
            );
          }
        });
      }
      c.restore();
      this.drawNativeVerticalScrollbar(
        borderX+listX+listWidth-17,
        borderY+listY+1+headerHeight,
        listHeight-2-headerHeight,
        dialog.terrainRows.length,
        Math.floor(Math.max(0,listClientBottom-firstRow)/rowHeight),
        scroll
      );
      const confirmRect=controls.get(2)?.nativeRectPixels;
      const confirmLabel=controls.get(2)?.text;
      if(confirmRect)this.drawNativeDialogButton(
        borderX+confirmRect[0],borderY+confirmRect[1],
        confirmRect[2],confirmRect[3],
        typeof confirmLabel==='string'?confirmLabel:'',true,
        undefined,font
      );
      c.restore();
      return;
    }
    if(dialog.templateId===325&&dialog.itemViews){
      const font=this.nativeDialogFont(template);
      const tab=dialog.itemTab??0;
      const types=NATIVE_ITEM_COLUMN_TYPES[tab===0?'weapons':'items'];
      const rows=dialog.itemViews[tab===0?'weapons':'items'];
      const tabRects=this.nativeItemTabRects(template);
      for(let index=0;index<tabRects.length;index++){
        const {label,rect}=tabRects[index]!;
        const active=index===tab;
        c.fillStyle='#f0f0f0';
        c.fillRect(borderX+rect[0],borderY+rect[1],rect[2],rect[3]+2);
        c.fillStyle='#ffffff';
        c.fillRect(borderX+rect[0],borderY+rect[1],rect[2],1);
        c.fillRect(borderX+rect[0],borderY+rect[1],1,rect[3]);
        c.fillStyle='#a0a0a0';
        c.fillRect(
          borderX+rect[0],borderY+rect[1]+rect[3]-1,rect[2],1
        );
        c.fillRect(
          borderX+rect[0]+rect[2]-1,borderY+rect[1],1,rect[3]
        );
        this.drawNativeOwnerDrawTabLabel(
          {
            left:borderX+rect[0],top:borderY+rect[1],
            width:rect[2],height:rect[3]
          },label,template,active?-2:0,
          {resourceId:325,label,state:active?'active':'inactive'}
        );
        if(active){
          c.fillStyle='#f0f0f0';
          c.fillRect(
            borderX+rect[0]+1,borderY+rect[1]+rect[3]-1,
            rect[2]-2,2
          );
        }
      }
      const tabRect=controls.get(1029)?.nativeRectPixels??[2,2,632,356];
      c.fillStyle='#ffffff';
      c.fillRect(
        borderX+tabRect[0],borderY+tabRect[1]+20,
        tabRect[2],1
      );
      c.fillRect(
        borderX+tabRect[0],borderY+tabRect[1]+20,
        1,tabRect[3]-20
      );
      c.fillStyle='#a0a0a0';
      c.fillRect(
        borderX+tabRect[0],borderY+tabRect[1]+tabRect[3]-1,
        tabRect[2],1
      );
      c.fillRect(
        borderX+tabRect[0]+tabRect[2]-1,borderY+tabRect[1]+20,
        1,tabRect[3]-20
      );
      this.drawNativeSunkenPanel(
        borderX+listX,borderY+listY,listWidth,listHeight
      );
      const headerHeight=16;
      const measure=(text:string)=>
        this.measureNativeDialogText(text,template).width;
      const requestedWidths=types.map(type=>nativeItemColumnWidth(type,measure));
      const fittedWidths=[...requestedWidths];
      const visibleRowsBeforeFit=Math.floor((listHeight-2-headerHeight)/16);
      const clientWidth=listWidth-2
        -(rows.length>visibleRowsBeforeFit?17:0);
      nativeFitTabWidths({window:0,count:types.length},{
        clientWidth:()=>clientWidth,
        itemWidth:index=>requestedWidths[index]??0,
        send:(_window,message,index,value)=>{
          if(message===0x101d)return fittedWidths[index]??0;
          if(message===0x101e)fittedWidths[index]=value&0xffff;
          return 0;
        },
        showWindow:()=>{},
        mulDiv:(value,numerator,denominator)=>denominator===0
          ?-1
          :Math.floor(
            (value*numerator+Math.trunc(denominator/2))/denominator
          )
      });
      const widths=new Map<number,number>();
      for(const [index,type] of types.entries())widths.set(
        type,fittedWidths[index]??0
      );
      const alignments=[0,1,1,2,2,1,1,1,2,1,2,1,2];
      c.fillStyle='#f0f0f0';
      c.fillRect(
        borderX+listX+1,borderY+listY+1,listWidth-2,headerHeight
      );
      let columnX=borderX+listX+1;
      for(let column=0;column<types.length;column++){
        const type=types[column]!;
        const width=widths.get(type)??0;
        const align=alignments[type]??0;
        this.drawNativeFontText(
          nativeItemColumnLabel(type),
          align===1?columnX+width-5
            :align===2?columnX+width/2:columnX+5,
          borderY+listY+1+headerHeight/2,{
            color:'#000000',
            align:align===1?'right':align===2?'center':'left',
            maxWidth:width
          }
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX+width-1,borderY+listY+1,1,headerHeight);
        columnX+=width;
      }
      const rowLeft=borderX+listX+1;
      const firstRow=borderY+listY+1+headerHeight;
      const scroll=dialog.listScroll??0;
      const visibleRows=Math.min(
        Math.max(0,rows.length-scroll),
        Math.floor((listHeight-2-headerHeight)/16)
      );
      const columnWidths=types.map(type=>widths.get(type)??0);
      for(let rowIndex=0;rowIndex<visibleRows;rowIndex++){
        const row=scroll+rowIndex;
        const y=firstRow+rowIndex*16;
        const selected=row===dialog.itemSelectedRow;
        const rowTextColor=this.drawNativeUiListRow({
          row,selected,available:true,
          rect:{left:rowLeft,top:y,right:rowLeft+listWidth-2,bottom:y+16},
          columnWidths
        });
        nativePaintItemRow(types,rows[row]!,{
          rowRect:()=>({
            left:rowLeft,top:y,right:rowLeft+listWidth-2,bottom:y+16
          }),
          beginRow:()=>{},
          columnWidth:type=>widths.get(type)??0,
          columnState:column=>{
            const type=types[column]??0;
            return alignments[type]??0;
          },
          rowSelected:()=>selected,
          drawImage:(imageIndex,x,y)=>{
            const icon=this.nativeItemIcons.get(
              `/assets/ui/dll/itemicon/${
                String(imageIndex*2).padStart(4,'0')
              }.png`
            );
            if(icon)c.drawImage(icon,x,y,16,16);
          },
          drawCell:(_column,text,rect,align,color)=>{
            const textColor=nativeUiListCssColor(
              color===undefined?rowTextColor:color
            );
            this.drawNativeFontText(
              text,
              align==='right'?rect.right
                :align==='center'?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2,{
                color:textColor,align,
                maxWidth:Math.max(1,rect.right-rect.left)
              }
            );
          }
        });
      }
      this.drawNativeVerticalScrollbar(
        borderX+listX+listWidth-17,
        borderY+listY+1+headerHeight,
        listHeight-2-headerHeight,
        rows.length,
        Math.floor((listHeight-2-headerHeight)/16),
        scroll
      );
      const confirmRect=controls.get(2)?.nativeRectPixels;
      const confirmLabel=controls.get(2)?.text;
      if(confirmRect)this.drawNativeDialogButton(
        borderX+confirmRect[0],borderY+confirmRect[1],
        confirmRect[2],confirmRect[3],
        typeof confirmLabel==='string'?confirmLabel:'',true,
        undefined,font
      );
      c.restore();
      return;
    }
    if(dialog.templateId===333&&dialog.treasureEntries){
      const font=this.nativeDialogFont(template);
      let page=dialog.treasurePage??0;
      const left=0;
      const top=0;
      const width=clientWidth;
      const height=clientHeight;
      const cardTemplate=this.toolbarDialogTemplates.get(334);
      const [cardWidth,cardHeight]=
        cardTemplate?.nativeWindowPixels??[
          Math.trunc(width/NATIVE_TREASURE_COLUMNS),
          Math.trunc(height/NATIVE_TREASURE_VISIBLE_ROWS)
        ];
      c.fillStyle='#f0f0f0';
      c.fillRect(borderX+left,borderY+top,width,height);
      const gridState={
        columns:dialog.treasureGridColumns??NATIVE_TREASURE_COLUMNS,
        visibleRows:dialog.treasureGridVisibleRows??2
      };
      const positions=new Map<number,{x:number;y:number}>();
      nativeTreasureGridPage(
        gridState,width,height,{
          cardSize:()=>({width:cardWidth,height:cardHeight}),
          scrollPosition:()=>page,
          lockWindowUpdate:()=>{},
          moveCard:(index,x,y)=>positions.set(index,{x,y}),
          unlockWindowUpdate:()=>{},
          setScrollInfo:(_minimum,_maximum,_visible,position)=>{
            page=position;
          }
        }
      );
      if(
        page!==(dialog.treasurePage??0)
        ||gridState.columns!==dialog.treasureGridColumns
        ||gridState.visibleRows!==dialog.treasureGridVisibleRows
      ){
        this.toolbarDialog={
          ...this.toolbarDialog!,treasurePage:page,
          treasureGridColumns:gridState.columns,
          treasureGridVisibleRows:gridState.visibleRows
        };
      }
      c.save();
      c.beginPath();
      c.rect(borderX+left,borderY+top,width,height);
      c.clip();
      for(const [index,position] of positions){
        if(
          position.y+cardHeight<=0||position.y>=height
          ||position.x+cardWidth<=0||position.x>=width
        )continue;
        const entry=dialog.treasureEntries[index];
        if(!entry)continue;
        const text=nativeTreasureEntryView(entry);
        const cardX=borderX+left+position.x;
        const cardY=borderY+top+position.y;
        c.save();
        c.translate(cardX,cardY);
        c.beginPath();
        c.rect(0,0,cardWidth,cardHeight);
        c.clip();
        this.drawNativePopupFrame(cardWidth,cardHeight);
        if(entry.discovered){
          const image=this.nativeItemIcons.get(entry.iconUrl);
          if(image)c.drawImage(image,3+11,3+12,27,30);
        }
        this.drawNativeFontText(
          text.title,3+48,3+19,{
            color:entry.discovered?'#000000':'#808080',
            maxWidth:cardWidth-51
          }
        );
        if(entry.discovered){
          this.drawNativeFontText(
            text.additionalEffect,3+48,3+46,{
              color:'#000000',maxWidth:cardWidth-51
            }
          );
        }
        c.restore();
      }
      c.restore();
      const totalRows=Math.trunc(
        (NATIVE_TREASURE_ENTRY_COUNT-1)/gridState.columns
      )+1;
      this.drawNativeVerticalScrollbar(
        borderX+left+width,borderY+top,height,
        totalRows,gridState.visibleRows,page
      );
      const found=dialog.treasureEntries.filter(entry=>entry.discovered).length;
      const layoutRects=this.nativeTreasureControlRects();
      const findRect=layoutRects.get(1437)
        ??controls.get(1437)?.nativeRectPixels??[8,146,278,15];
      this.drawNativeDialogText(
        `Find: ${found} / ${dialog.treasureEntries.length}`,
        borderX+findRect[0],borderY+findRect[1],
        findRect[2],findRect[3],template,'left'
      );
      const confirmRect=layoutRects.get(2)
        ??controls.get(2)?.nativeRectPixels;
      const confirmLabel=controls.get(2)?.text;
      if(confirmRect)this.drawNativeDialogButton(
        borderX+confirmRect[0],borderY+confirmRect[1],
        confirmRect[2],confirmRect[3],
        typeof confirmLabel==='string'?confirmLabel:'',true,
        undefined,font,undefined,controls.get(2)?.style,true
      );
      const selected=dialog.treasureSelectedItemId===undefined
        ?undefined:dialog.treasureEntries.find(
          entry=>entry.itemId===dialog.treasureSelectedItemId
        );
      c.restore();
      if(selected)this.drawNativeTreasureDetail(selected);
      return;
    }
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY,listWidth,listHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+listX,borderY+listY,listWidth,1);
    c.fillRect(borderX+listX,borderY+listY,1,listHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY+listHeight-1,listWidth,1);
    c.fillRect(borderX+listX+listWidth-1,borderY+listY,1,listHeight);
    const columns=Math.max(1,dialog.headers.length);
    const columnWidth=Math.trunc(listWidth/columns);
    if(dialog.headers.length){
      c.fillStyle='#f0f0f0';
      c.fillRect(borderX+listX+1,borderY+listY+1,listWidth-2,20);
      for(let column=0;column<columns;column++){
        this.drawNativeFontText(
          dialog.headers[column],
          borderX+listX+4+column*columnWidth,
          borderY+listY+10,{
            color:'#000000',maxWidth:columnWidth-8
          }
        );
      }
    }
    const firstY=listY+(dialog.headers.length?23:4);
    const rowHeight=20;
    const visibleRows=Math.min(
      dialog.rows.length,Math.floor((listHeight-(firstY-listY)-3)/rowHeight)
    );
    for(let row=0;row<visibleRows;row++){
      const y=borderY+firstY+row*rowHeight+10;
      for(let column=0;column<columns;column++){
        this.drawNativeFontText(
          dialog.rows[row][column]??'',
          borderX+listX+4+column*columnWidth,y,{
            color:'#000000',maxWidth:columnWidth-8
          }
        );
      }
      c.fillStyle='#f0f0f0';
      c.fillRect(borderX+listX+2,y+9,listWidth-4,1);
    }
    const font=this.nativeDialogFont(template);
    for(const control of template.controls){
      if(typeof control.text!=='string'||!control.nativeRectPixels)continue;
      if(typeof control.windowClass==='string'
        ||control.windowClass?.ordinal!==130)continue;
      const [x,y,width,height]=control.nativeRectPixels;
      this.drawNativeDialogText(
        control.text,borderX+x,borderY+y,width,height,template,'left'
      );
    }
    const cancelRect=controls.get(2)?.nativeRectPixels;
    if(cancelRect){
      const cancelLabel=controls.get(2)?.text;
      this.drawNativeDialogButton(
        borderX+cancelRect[0],borderY+cancelRect[1],
        cancelRect[2],cancelRect[3],
        typeof cancelLabel==='string'?cancelLabel:'',true,
        undefined,font
      );
    }
    c.restore();
  }

  private drawNativeShop(){
    const view=this.shopView;
    if(!view)return;
    const template=this.toolbarDialogTemplates.get(view.resourceId);
    if(!template)return;
    const [windowWidth,windowHeight]=
      template.nativeWindowPixels??[606,380];
    const [clientWidth,clientHeight]=
      template.nativeClientPixels??[590,341];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(
      template.controls.map(control=>[control.id,control])
    );
    const c=this.context;
    const font=this.nativeDialogFont(template);
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,template.title??'',
      font
    );
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    const character=view.character;
    const selected=view.rows[view.selectedRow??0];
    const overrides=new Map<number,string>();
    overrides.set(1141,String(view.money));
    if(character){
      overrides.set(1098,character.name);
      overrides.set(1137,String(character.level));
      overrides.set(1173,String(character.hp));
      overrides.set(1016,'');
      overrides.set(1174,String(character.mp));
      overrides.set(1017,'');
      overrides.set(1179,String(character.attack));
      overrides.set(1178,'');
      overrides.set(1181,String(character.spirit));
      overrides.set(1176,'');
      overrides.set(1180,String(character.defense));
      overrides.set(1177,'');
      overrides.set(1159,String(character.agility));
      overrides.set(1019,'');
      overrides.set(1182,String(character.luck));
      overrides.set(1015,'');
      overrides.set(1183,String(character.move));
      overrides.set(1018,'');
      if(character.weapon){
        overrides.set(1391,`Wepon: ${character.weapon.name}`);
        overrides.set(1392,String(character.weapon.level));
        overrides.set(1422,String(character.weapon.experience));
        overrides.set(1401,character.weapon.effect);
        overrides.set(1416,character.weapon.additionalEffect);
      }
      if(character.armor){
        overrides.set(1394,`Armor: ${character.armor.name}`);
        overrides.set(1395,String(character.armor.level));
        overrides.set(1423,String(character.armor.experience));
        overrides.set(1400,character.armor.effect);
        overrides.set(1417,character.armor.additionalEffect);
      }
      if(character.subItem){
        overrides.set(1397,`Sub Item: ${character.subItem.name}`);
        overrides.set(1402,character.subItem.effect);
      }
    }
    for(const control of template.controls){
      if(
        control.id===1457||control.id===1003
        ||control.id===1389||control.id===1390
        ||control.id===2||control.id===1027||control.id===1028
        ||control.id===1076||control.id===1098
        ||control.id===1410||control.id===1411||control.id===1412
      )continue;
      const text=overrides.get(control.id);
      if(text!==undefined){
        const rect=this.nativeDialogControlRect(template,control);
        if(!rect)continue;
        this.drawNativeDialogText(
          text,borderX+rect[0],borderY+rect[1],
          rect[2],rect[3],template,
          ((control.style??0)&0xe)===2?'right':'left'
        );
      }else{
        this.drawNativeStaticControl(template,control,borderX,borderY);
      }
    }

    if(character?.portraitUrl&&this.shopPortrait){
      const portrait=controls.get(1076)?.nativeRectPixels??[5,35,60,86];
      c.drawImage(
        this.shopPortrait,borderX+portrait[0],borderY+portrait[1],
        portrait[2],portrait[3]
      );
    }
    const drawEquipmentIcon=(
      id:number,url:string|undefined
    )=>{
      if(!url)return;
      const image=this.nativeItemIcons.get(url);
      const rect=controls.get(id)?.nativeRectPixels;
      if(!image||!rect)return;
      c.drawImage(
        image,borderX+rect[0],borderY+rect[1],
        rect[2],rect[3]
      );
    };
    drawEquipmentIcon(1410,character?.weapon?.iconUrl);
    drawEquipmentIcon(1411,character?.armor?.iconUrl);
    drawEquipmentIcon(1412,character?.subItem?.iconUrl);
    if(controls.get(1098)?.nativeRectPixels){
      const rect=controls.get(1098)!.nativeRectPixels!;
      const comboField=(
        view.comboEnabled===false
          ?this.nativeShopComboDisabled.get(view.resourceId)
          :this.nativeShopComboFields.get(view.resourceId)
      );
      if(comboField){
        c.drawImage(
          comboField,borderX+rect[0],borderY+rect[1],rect[2],rect[3]
        );
        this.drawNativeFontText(
          character?.name??'',borderX+rect[0]+5,borderY+rect[1]+12,{
            align:'left',
            color:view.comboEnabled===false
              ?NATIVE_UI_LIST_THEME.colors[0x18]:'#000000',
            glyphSource:'dialog',
            maxWidth:Math.max(1,rect[2]-24)
          }
        );
      }else{
        this.drawNativeStandardCombo(
          borderX+rect[0],borderY+rect[1],rect[2],rect[3],
          character?.name??''
        );
        const comboButton=this.nativeShopComboButtons.get(view.resourceId);
        if(comboButton)c.drawImage(
          comboButton,borderX+rect[0]+rect[2]-19,borderY+rect[1]
        );
      }
      if(this.shopComboOpen&&view.characters?.length){
        const popupX=borderX+rect[0];
        const popupY=borderY+rect[1]+rect[3];
        const popupWidth=rect[2];
        const popupHeight=view.characters.length*14+10;
        const rowTop=popupY+5;
        // 0x46A1A3 fills the entire DRAWITEMSTRUCT rectangle with the
        // button-face brush and then PatBlt(WHITENESS) clears it to white.
        // The client row is not horizontally inset or list-pattern textured.
        const rowX=popupX;
        const rowWidth=popupWidth;
        const rowAreaHeight=view.characters.length*14;
        c.fillStyle='#a0a0a0';
        c.fillRect(popupX,popupY,popupWidth,popupHeight);
        c.fillStyle='#ffffff';
        c.fillRect(popupX+1,popupY+1,popupWidth-2,popupHeight-2);
        c.fillStyle='#ffffff';
        c.fillRect(rowX,rowTop,rowWidth,rowAreaHeight);
        const firstNameWidth=this.measureNativeDialogText(
          '\u6700\u591a\u6b66\u5c06\u6570',template
        ).width;
        const firstNameX=popupX+5;
        const separatorX=firstNameX+firstNameWidth+5;
        const classX=separatorX+7;
        for(let index=0;index<view.characters.length;index++){
          const rowY=rowTop+index*14;
          const character=view.characters[index]!;
          const hovered=index===this.shopComboHover;
          if(index===this.shopComboHover){
            this.fillNativeListSurface(
              rowX,rowY,rowWidth,14,'selected'
            );
          }
          const nameTextColor=view.comboEnabled===false
            ?NATIVE_UI_LIST_THEME.colors[0x18]
            :hovered?'#ffffff':'#000000';
          const classTextColor=view.comboEnabled===false
            ?NATIVE_UI_LIST_THEME.colors[0x18]
            :hovered
            ?'#ffffff'
            :nativeEquipmentTierThreshold(
              character.classId,character.level
            )?'rgb(128,0,0)':'#000000';
          this.drawNativeFontText(
            character.name,firstNameX,rowY+7,{
              align:'left',color:nameTextColor,maxWidth:firstNameWidth,
              shadowMode:true,shadowColor:'#ffffff',glyphSource:'combo'
            }
          );
          c.fillStyle='#c0c0c0';
          c.fillRect(separatorX,rowY,1,14);
          c.fillStyle='#ffffff';
          c.fillRect(separatorX+1,rowY,1,14);
          this.drawNativeFontText(
            character.className,classX,rowY+7,{
              align:'left',color:classTextColor,
              maxWidth:Math.max(1,popupX+popupWidth-classX-4),
              shadowMode:true,shadowColor:'#ffffff',glyphSource:'combo'
            }
          );
        }
      }
    }

    const list=controls.get(1457)?.nativeRectPixels;
    if(list){
      const [listX,listY,listWidth,listHeight]=list;
      this.drawNativeSunkenPanel(
        borderX+listX,borderY+listY,listWidth,listHeight
      );
      const types=NATIVE_SHOP_COLUMN_TYPES[view.resourceId];
      const requested=types.map(type=>nativeItemColumnWidth(
        type,text=>this.measureNativeDialogText(text,template).width
      ));
      const widths=[...requested];
      const available=Math.max(1,listWidth-2);
      const requestedTotal=requested.reduce((sum,value)=>sum+value,0);
      if(requestedTotal<available){
        widths[0]=(widths[0]??0)+(available-requestedTotal);
      }else if(requestedTotal>0){
        let consumed=0;
        for(let index=widths.length-1;index>=0;index--){
          const scaled=Math.trunc(
            requested[index]!*available/requestedTotal
          );
          widths[index]=scaled;
          consumed+=scaled;
        }
        widths[0]=(widths[0]??0)+(available-consumed);
      }
      const widthByType=new Map<number,number>(
        types.map((type,index)=>[type,widths[index]??0])
      );
      const headerHeight=16;
      c.fillStyle='#f0f0f0';
      c.fillRect(
        borderX+listX+1,borderY+listY+1,listWidth-2,headerHeight
      );
      let columnX=borderX+listX+1;
      for(let column=0;column<types.length;column++){
        const type=types[column]!;
        const width=widths[column]??0;
        const align=NATIVE_SHOP_COLUMN_ALIGNMENTS[type]??0;
        this.drawNativeFontText(
          nativeItemColumnLabel(type),
          align===1?columnX+width-5
            :align===2?columnX+width/2:columnX+5,
          borderY+listY+1+headerHeight/2,{
            color:'#000000',
            align:align===1?'right':align===2?'center':'left',
            maxWidth:width
          }
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX+width-1,borderY+listY+1,1,headerHeight);
        columnX+=width;
      }
      c.fillStyle='#a0a0a0';
      c.fillRect(borderX+listX+1,borderY+listY+headerHeight,listWidth-2,1);
      const rowHeight=16;
      const visibleRows=Math.max(
        0,Math.floor((listHeight-2-headerHeight)/rowHeight)
      );
      const scroll=Math.min(
        Math.max(0,view.rows.length-visibleRows),view.scroll??0
      );
      if(scroll!==(view.scroll??0))this.shopView={...view,scroll};
      const firstRow=borderY+listY+1+headerHeight;
      for(let offset=0;offset<visibleRows;offset++){
        const index=scroll+offset;
        const row=view.rows[index];
        if(!row)break;
        const top=firstRow+offset*rowHeight;
        const rowHovered=index===this.shopHoverRow;
        this.fillNativeListSurface(
          borderX+listX+1,top,listWidth-2,rowHeight,
          rowHovered?'selected':
            (index%2===0?'normalEven':'normalOdd'),
          0,index*rowHeight
        );
        nativePaintItemRow(types,row,{
          rowRect:()=>({
            left:borderX+listX+1,top,
            right:borderX+listX+listWidth-1,bottom:top+rowHeight
          }),
          beginRow:()=>{},
          columnWidth:type=>widthByType.get(type)??0,
          columnState:column=>NATIVE_SHOP_COLUMN_ALIGNMENTS[
            types[column]??0
          ]??0,
          rowSelected:()=>rowHovered,
          drawImage:(imageIndex,x,y)=>{
            const icon=this.nativeItemIcons.get(
              `/assets/ui/dll/itemicon/${
                String(imageIndex*2).padStart(4,'0')
              }.png`
            );
            if(icon)c.drawImage(icon,x,y,16,16);
          },
          drawCell:(_column,text,rect,align,color)=>{
            const textColor=rowHovered
              ?'#ffffff'
              :color===undefined
                ?NATIVE_UI_LIST_THEME.colors[0x1e]
                :nativeUiListCssColor(color);
            this.drawNativeFontText(
              text,
              align==='right'?rect.right
                :align==='center'?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2,{
                color:textColor,align,
                maxWidth:Math.max(1,rect.right-rect.left)
              }
            );
          }
        });
      }
      this.drawNativeVerticalScrollbar(
        borderX+listX+listWidth-17,
        borderY+listY+1+headerHeight,
        listHeight-2-headerHeight,
        view.rows.length,visibleRows,scroll
      );
    }

    for(const id of [2,1027,1028]){
      const rect=controls.get(id)?.nativeRectPixels;
      const label=controls.get(id)?.text;
      if(!rect)continue;
      const enabled=id===1027?view.canPrevious!==false
        :id===1028?view.canNext!==false:true;
      this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof label==='string'?label:'',enabled,undefined,font
      );
    }

    if(
      view.resourceId===327
      &&selected
      &&!character
    ){
      this.drawNativeDialogText(
        selected.name,borderX+477,borderY+41,95,12,template,'left'
      );
    }
    c.restore();
  }

  private drawNativeStrategyDetail(){
    const view=this.strategyDetailView;
    if(!view)return;
    const template=this.toolbarDialogTemplates.get(285);
    if(!template)return;
    const [windowWidth,windowHeight]=
      template.nativeWindowPixels??[269,222];
    const [clientWidth,clientHeight]=
      template.nativeClientPixels??[263,216];
    const originX=view.originX
      ??Math.trunc((VIEW_W-windowWidth)/2);
    const originY=view.originY
      ??Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(
      template.controls.map(control=>[control.id,control])
    );
    const c=this.context;
    const font=this.nativeDialogFont(template);
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    this.drawNativePopupFrame(windowWidth,windowHeight);
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    for(const control of template.controls){
      if(
        control.id===2||control.id===1314||control.id===1315
        ||control.id===1010||control.id===1023||control.id===1317
        ||control.id===1318||control.id===1319||control.id===1320
      )continue;
      this.drawNativeStaticControl(template,control,borderX,borderY);
    }
    const drawText=(
      id:number,text:string,
      align:'left'|'center'|'right'='left'
    )=>{
      const rect=controls.get(id)?.nativeRectPixels;
      if(!rect)return;
      this.drawNativeDialogText(
        text,borderX+rect[0],borderY+rect[1],
        rect[2],rect[3],template,align
      );
    };
    drawText(1314,view.name,'center');
    drawText(1023,view.effectLabel,'center');
    drawText(1010,String(view.cost),'right');

    const descriptionRect=controls.get(1317)?.nativeRectPixels
      ??[6,102,177,84];
    c.save();
    c.beginPath();
    c.rect(
      borderX+descriptionRect[0],borderY+descriptionRect[1],
      descriptionRect[2],descriptionRect[3]
    );
    c.clip();
    const lineHeight=NATIVE_DIGIT_HEIGHT;
    this.wrapNativeText(
      view.description,descriptionRect[2]-2
    ).slice(
      0,Math.max(1,Math.floor(descriptionRect[3]/lineHeight))
    ).forEach((line,index)=>{
      this.drawNativeFontText(
        line,borderX+descriptionRect[0]+1,
        borderY+descriptionRect[1]+index*lineHeight+lineHeight/2,{
          color:'#000000',maxWidth:descriptionRect[2]-2
        }
      );
    });
    c.restore();

    const iconRect=controls.get(1318)?.nativeRectPixels;
    const icon=this.strategyLargeIcons.get(view.iconIndex);
    if(iconRect&&icon){
      const width=Math.min(32,iconRect[2]);
      const height=Math.min(32,iconRect[3]);
      c.drawImage(
        icon,
        borderX+iconRect[0]+Math.trunc((iconRect[2]-width)/2),
        borderY+iconRect[1]+Math.trunc((iconRect[3]-height)/2),
        width,height
      );
    }
    const hitareaIndex=(view.targetShape&255)===0xff
      ?0x10:view.targetShape&255;
    const effareaIndex=(view.effectShape&255)===0xff
      ?1:view.effectShape&255;
    const hitarea=this.hitareaFrame(hitareaIndex);
    const hitRect=controls.get(1319)?.nativeRectPixels;
    if(hitarea&&hitRect){
      c.drawImage(
        hitarea,borderX+hitRect[0],borderY+hitRect[1],
        hitRect[2],hitRect[3]
      );
    }
    const effarea=this.effareaFrame(effareaIndex);
    const effectRect=controls.get(1320)?.nativeRectPixels;
    if(effarea&&effectRect){
      c.drawImage(
        effarea,borderX+effectRect[0],borderY+effectRect[1],
        effectRect[2],effectRect[3]
      );
    }
    const confirmRect=controls.get(2)?.nativeRectPixels;
    const confirmLabel=controls.get(2)?.text;
    if(confirmRect)this.drawNativeDialogButton(
      borderX+confirmRect[0],borderY+confirmRect[1],
      confirmRect[2],confirmRect[3],
      typeof confirmLabel==='string'?confirmLabel:'',true,
      undefined,font
    );
    c.restore();
  }

  private nativeDialogFont(template:NativeDialogTemplate):string{
    const pointSize=template.font?.pointSize??9;
    const pixelSize=Math.max(1,Math.trunc(pointSize*96/72));
    const face=template.font?.face??'宋体';
    return `${pixelSize}px ${face},SimSun,serif`;
  }

  private measureNativeDialogText(
    text:string,template:NativeDialogTemplate,
    glyphSource:'dialog'|'tab'='dialog'
  ){
    const metrics=glyphSource==='tab'
      ?NATIVE_TAB_GDI_TEXT_METRICS:NATIVE_DIALOG_GDI_TEXT_METRICS;
    const lines=text.split(/\r\n|\r|\n/);
    const width=Math.max(
      1,...lines.map(line=>
        this.nativeTextDisplayUnits(line)*metrics.maxCharWidth
      )
    );
    return {
      width,
      height:Math.max(1,lines.length*metrics.height)
    };
  }

  private drawNativeDialogText(
    text:string,x:number,y:number,width:number,height:number,
    template:NativeDialogTemplate,align:'left'|'center'|'right'='center',
    glyphSource:'dialog'|'tab'='dialog',
    tabGlyphContext?:Omit<NativeTabGlyphContext,'characterIndex'>,
    verticalAlign:'center'|'top'='center'
  ){
    const lineHeight=glyphSource==='tab'
      ?NATIVE_TAB_GDI_TEXT_METRICS.height
      :NATIVE_DIALOG_GDI_TEXT_METRICS.height;
    const lines=text.split(/\r\n|\r|\n/);
    // DrawText centers with integer rectangle arithmetic. Passing a half
    // coordinate to drawImage turns glyph edge pixels into antialiased grays,
    // while the native 1bpp blit preserves them as exact black.
    const textX=align==='center'
      ?x+Math.trunc(width/2)
      :align==='right'?x+width:x;
    const firstY=verticalAlign==='top'
      ?y:y+Math.trunc((height-lines.length*lineHeight)/2);
    for(let index=0;index<lines.length;index++){
      this.drawNativeFontText(
        lines[index]!,textX,
        firstY+index*lineHeight+lineHeight/2,{
          align,maxWidth:width,color:'#000000',glyphSource,tabGlyphContext
        }
      );
    }
  }

  private nativeConfirmLayout(){
    const view=this.confirmView;
    if(!view)return undefined;
    const resourceId=view.resourceId??340;
    const template=this.toolbarDialogTemplates.get(resourceId);
    if(!template)return undefined;
    const [initialClientWidth,initialClientHeight]=
      template.nativeClientPixels??[resourceId===339?95:182,86];
    const [initialWindowWidth,initialWindowHeight]=
      template.nativeWindowPixels??[
        initialClientWidth+16,initialClientHeight+39
      ];
    let clientWidth=initialClientWidth;
    let clientHeight=initialClientHeight;
    let windowWidth=initialWindowWidth;
    let windowHeight=initialWindowHeight;
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const message=controls.get(1332)?.nativeRectPixels;
    if(!message)return undefined;
    const buttonIds=resourceId===339?[1]:[6,7];
    const rects=new Map<number,NativeConfirmDialogRect>();
    rects.set(1332,{
      id:1332,x:message[0],y:message[1],
      width:message[2],height:message[3],
      style:controls.get(1332)?.style??0
    });
    for(const id of buttonIds){
      const rect=controls.get(id)?.nativeRectPixels;
      if(!rect)continue;
      rects.set(id,{
        id,x:rect[0],y:rect[1],width:rect[2],height:rect[3],
        style:controls.get(id)?.style??0
      });
    }
    const host:NativeConfirmDialogLayoutHost={
      measureText:text=>this.measureNativeDialogText(text,template),
      dialogItemRect:id=>rects.get(id),
      setDialogItemRect:rect=>{
        rects.set(rect.id,{...rect});
      },
      dialogItemStyle:id=>rects.get(id)?.style,
      setDialogItemStyle:(id,style)=>{
        const rect=rects.get(id);
        if(rect)rect.style=style;
      },
      setDialogItemText:()=>{},
      setDialogWindowText:()=>{},
      resizeDialog:(extraWidth,extraHeight)=>{
        windowWidth+=extraWidth;
        windowHeight+=extraHeight;
        clientWidth+=extraWidth;
        clientHeight+=extraHeight;
      },
      clientWidth:()=>clientWidth,
      dialogButtons:()=>buttonIds
        .map(id=>rects.get(id))
        .filter((rect):rect is NativeConfirmDialogRect=>rect!==undefined),
      setDialogButtonPosition:(id,x,y)=>{
        const rect=rects.get(id);
        if(!rect)throw new Error(`Native confirm button ${id} is missing`);
        rect.x=x;
        rect.y=y;
      },
      focusDialogButton:()=>{},
      themeDialog:()=>{}
    };
    nativeLayoutConfirmDialog(view.message,view.title,1,host);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    return {
      template,view,resourceId,windowWidth,windowHeight,
      clientWidth,clientHeight,borderX,borderY,
      originX:Math.trunc((VIEW_W-windowWidth)/2),
      originY:Math.trunc((VIEW_H-windowHeight)/2),
      messageRect:rects.get(1332)!,
      buttons:buttonIds
        .map(id=>rects.get(id))
        .filter((rect):rect is NativeConfirmDialogRect=>rect!==undefined)
    };
  }

  private nativeMainMenuControlAt(
    pixelX:number,pixelY:number
  ):1027|1028|1058|1059|undefined{
    if(!this.mainMenuView)return undefined;
    const template=this.toolbarDialogTemplates.get(193);
    if(!template)return undefined;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[219,182];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    return template.controls.find(control=>{
      const rect=control.nativeRectPixels;
      return Boolean(
        rect&&[1027,1028,1058,1059].includes(control.id)
        &&pixelX>=originX+borderX+rect[0]
        &&pixelX<originX+borderX+rect[0]+rect[2]
        &&pixelY>=originY+borderY+rect[1]
        &&pixelY<originY+borderY+rect[1]+rect[3]
      );
    })?.id as 1027|1028|1058|1059|undefined;
  }

  private completeNativeMainMenuPointer(
    pixelX:number,pixelY:number
  ):boolean{
    const view=this.mainMenuView;
    if(!view)return false;
    const released=this.nativeMainMenuControlAt(pixelX,pixelY);
    const pressed=this.mainMenuPressed;
    this.mainMenuHover=released;
    this.mainMenuPressed=undefined;
    this.draw();
    if(pressed!==undefined&&pressed===released)view.onCommand(pressed);
    return true;
  }

  private drawNativeMainMenu(){
    if(!this.mainMenuView)return;
    const template=this.toolbarDialogTemplates.get(193);
    if(!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[219,182];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[203,143];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const font=this.nativeDialogFont(template);
    const c=this.context;
    if(!this.nativeWindowActive&&this.nativeMainMenuInactiveImage){
      c.save();
      c.translate(originX,originY);
      c.imageSmoothingEnabled=false;
      // The isolated inactive capture includes the same five-pixel PrintWindow
      // shadow as the template. Strip it so the live 209x172 window keeps the
      // real three-pixel frame around the native 203x143 client.
      c.drawImage(
        this.nativeMainMenuInactiveImage,
        5,5,windowWidth,windowHeight,0,0,windowWidth,windowHeight
      );
      c.restore();
      return;
    }
    if(this.nativeWindowActive&&this.nativeMainMenuActiveImage){
      c.save();
      c.translate(originX,originY);
      c.imageSmoothingEnabled=false;
      c.drawImage(this.nativeMainMenuActiveImage,0,0);
      if(this.mainMenuPressed!==undefined){
        const control=template.controls.find(
          row=>row.id===this.mainMenuPressed
        );
        const rect=control?.nativeRectPixels;
        if(control&&rect&&typeof control.text==='string'){
          this.drawNativeDialogButton(
            borderX+rect[0],borderY+rect[1],rect[2],rect[3],control.text,
            true,undefined,font,'pressed',
            control.id===1027?((control.style??0)|1):control.style
          );
        }
      }
      c.restore();
      return;
    }
    c.save();
    c.translate(originX,originY);
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??'\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20',
      font
    );
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    for(const control of template.controls){
      if(!control.nativeRectPixels||typeof control.text!=='string')continue;
      const [x,y,width,height]=control.nativeRectPixels;
      this.drawNativeDialogButton(
        borderX+x,borderY+y,width,height,control.text,true,undefined,font
        ,this.mainMenuPressed===control.id?'pressed':'normal',
        control.id===1027?((control.style??0)|1):control.style
      );
    }
    c.restore();
  }

  private drawNativeCompactConfirm(){
    const dialog=this.compactConfirmDialog;
    if(!dialog)return;
    const template=this.toolbarDialogTemplates.get(346);
    if(!template)return;
    const controls=new Map(
      template.controls.map(control=>[control.id,control])
    );
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[199,81];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[183,42];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const font=this.nativeDialogFont(template);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    this.fillNativeDialogClientFace(0,0,windowWidth,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title||'\u786e\u8ba4',font
    );
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    for(const id of [1,2]){
      const control=controls.get(id);
      const rect=control?.nativeRectPixels;
      if(!rect)continue;
      this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof control.text==='string'?control.text:'',
        true,undefined,font,undefined,control.style,id===1
      );
    }
    c.restore();
  }

  private drawNativeNumericDialog(){
    const dialog=this.numericDialog;
    if(!dialog)return;
    const template=this.toolbarDialogTemplates.get(320);
    if(!template)return;
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[226,119];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[210,80];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const font=this.nativeDialogFont(template);
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??'\u8f93\u5165\u6570\u503c',font
    );
    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    const label=controls.get(1436)?.nativeRectPixels??[17,17,104,12];
    this.drawNativeDialogText(
      `Count ( ${dialog.min}- ${dialog.max} )\u2236`,
      borderX+label[0],borderY+label[1],label[2],label[3],
      template,'left'
    );
    const edit=controls.get(1437)?.nativeRectPixels??[123,11,44,24];
    this.drawNativeSunkenPanel(
      borderX+edit[0],borderY+edit[1],edit[2],edit[3]
    );
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX+edit[0]+1,borderY+edit[1]+1,edit[2]-2,edit[3]-2
    );
    this.drawNativeFontText(
      String(dialog.value),
      borderX+edit[0]+edit[2]-4,
      borderY+edit[1]+Math.trunc(edit[3]/2),{
        color:'#000000',align:'right',maxWidth:edit[2]-8
      }
    );

    const spin=controls.get(1438)?.nativeRectPixels??[168,11,17,24];
    const spinX=borderX+spin[0],spinY=borderY+spin[1];
    for(let half=0;half<2;half++){
      const top=spinY+half*Math.trunc(spin[3]/2);
      const height=Math.trunc(spin[3]/2);
      c.fillStyle='#f0f0f0';
      c.fillRect(spinX,top,spin[2],height);
      c.fillStyle='#ffffff';
      c.fillRect(spinX,top,spin[2],1);
      c.fillRect(spinX,top,1,height);
      c.fillStyle='#a0a0a0';
      c.fillRect(spinX,top+height-1,spin[2],1);
      c.fillRect(spinX+spin[2]-1,top,1,height);
      c.fillStyle='#000000';
      c.beginPath();
      if(half===0){
        c.moveTo(spinX+5,top+height-5);
        c.lineTo(spinX+Math.trunc(spin[2]/2),top+4);
        c.lineTo(spinX+spin[2]-5,top+height-5);
      }else{
        c.moveTo(spinX+5,top+4);
        c.lineTo(spinX+Math.trunc(spin[2]/2),top+height-5);
        c.lineTo(spinX+spin[2]-5,top+4);
      }
      c.closePath();
      c.fill();
    }

    for(const id of [1,2]){
      const control=controls.get(id);
      const rect=control?.nativeRectPixels;
      if(!rect)continue;
      this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof control.text==='string'?control.text:'',true,undefined,font,
        undefined,control.style
      );
    }
    c.restore();
  }

  private drawNativeConfirm(){
    const layout=this.nativeConfirmLayout();
    if(!layout)return;
    const {
      template,view,windowWidth,windowHeight,clientWidth,clientHeight,
      borderX,borderY,originX,originY
    }=layout;
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      view.title,this.nativeDialogFont(template)
    );

    this.fillNativeDialogClientFace(borderX,borderY,clientWidth,clientHeight);

    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const iconControl=controls.get(65535);
    const [baseX,baseY]=template.dialogBasePixels??[6,12];
    if(iconControl&&this.nativeConfirmIcon){
      const nativeRect=iconControl.nativeRectPixels;
      const dlu=iconControl.rectDlu??[7,7,18,20];
      const iconX=borderX+(nativeRect?.[0]
        ??Math.round(dlu[0]*baseX/4));
      const iconY=borderY+(nativeRect?.[1]
        ??Math.round(dlu[1]*baseY/8));
      const iconWidth=nativeRect?.[2]
        ??Math.round(dlu[2]*baseX/4);
      const iconHeight=nativeRect?.[3]
        ??Math.round(dlu[3]*baseY/8);
      c.drawImage(
        this.nativeConfirmIcon,
        iconX+Math.trunc((iconWidth-this.nativeConfirmIcon.width)/2),
        iconY+Math.trunc((iconHeight-this.nativeConfirmIcon.height)/2)
      );
    }
    const messageRect=layout.messageRect;
    this.drawNativeDialogText(
      view.message,
      borderX+messageRect.x,borderY+messageRect.y,
      messageRect.width,messageRect.height,template
    );
    for(const button of layout.buttons){
      const label=controls.get(button.id)?.text;
      this.drawNativeDialogButton(
        borderX+button.x,borderY+button.y,
        button.width,button.height,
        typeof label==='string'?label:'',true,
        undefined,this.nativeDialogFont(template),
        undefined,controls.get(button.id)?.style
      );
    }
    c.restore();
  }

  private hideNativeSmallMap(){
    if(!this.nativeSmallMapVisible)return;
    nativeHideSmallMapWindows(
      {
        windows:Array(0x15).fill(this.minimapWindow),
        commandWindow:this.minimapCanvas
      },
      {
        showWindow:(_window,visible)=>{
          if(!visible)this.nativeSmallMapVisible=false;
        },
        sendCommand:()=>{},
        refresh:()=>this.draw()
      }
    );
    this.nativeSmallMapVisible=false;
    this.draw();
  }

  private configureNativeSmallMapDrag(){
    const configuration=this.smallMapDragConfiguration.bytes;
    const view=this.smallMapDragView.bytes;
    const memory=this.state.memory;
    const viewOffset=0x004b4250-memory.base;
    configuration.fill(0);
    const configData=new DataView(configuration.buffer);
    // 0x460D59 reads the bounds in native interleaved order:
    // +0x508 left, +0x50C top, +0x510 right, +0x514 bottom.
    configData.setUint32(0x508,this.smallMapViewport.left,true);
    configData.setUint32(0x50c,this.smallMapViewport.top,true);
    configData.setUint32(0x510,this.smallMapViewport.right,true);
    configData.setUint32(0x514,this.smallMapViewport.bottom,true);
    configData.setUint32(0x518,this.smallMapViewport.bottom,true);
    view.set(memory.bytes.subarray(viewOffset,viewOffset+view.length));
  }

  private nativeSmallMapDragPoint(event:PointerEvent):number{
    const rect=this.minimapCanvas.getBoundingClientRect();
    const x=Math.max(0,Math.min(
      this.minimapCanvas.width-1,
      Math.trunc((event.clientX-rect.left)
        *this.minimapCanvas.width/rect.width)
    ));
    const y=Math.max(0,Math.min(
      this.minimapCanvas.height-1,
      Math.trunc((event.clientY-rect.top)
        *this.minimapCanvas.height/rect.height)
    ));
    return ((y&0xffff)<<16)|(x&0xffff);
  }

  private applyNativeSmallMapDragPointer(){
    this.cameraX=Math.max(0,Math.min(
      Math.max(0,this.state.width*TILE-BATTLEFIELD_VIEW_W),
      this.smallMapDragStartCameraX
        +(this.smallMapDragCurrentX-this.smallMapDragStartX)*TILE/6
    ));
    this.cameraY=Math.max(0,Math.min(
      Math.max(0,this.state.height*TILE-BATTLEFIELD_VIEW_H),
      this.smallMapDragStartCameraY
        +(this.smallMapDragCurrentY-this.smallMapDragStartY)*TILE/6
    ));
  }

  private beginNativeSmallMapDrag(event:PointerEvent){
    this.configureNativeSmallMapDrag();
    this.smallMapDragStartCameraX=this.cameraX;
    this.smallMapDragStartCameraY=this.cameraY;
    const point=this.nativeSmallMapDragPoint(event);
    this.smallMapDragStartX=point&0xffff;
    this.smallMapDragStartY=(point>>>16)&0xffff;
    this.smallMapDragCurrentX=point&0xffff;
    this.smallMapDragCurrentY=(point>>>16)&0xffff;
    this.smallMapDragPointerId=event.pointerId;
    let captured=false;
    nativeBeginSmallMapDrag(
      this.smallMapDragState,
      this.smallMapDragConfiguration,
      this.smallMapDragView,
      this.minimapCanvas,
      point,
      {
        setCapture:()=>{
          captured=true;
          try{
            this.minimapCanvas.setPointerCapture(event.pointerId);
          }catch{}
        }
      }
    );
    this.smallMapDragging=captured;
    if(captured){
      const data=new DataView(this.smallMapDragState.bytes.buffer);
      this.smallMapDragSelection={
        left:data.getInt32(0x38,true),top:data.getInt32(0x3c,true),
        right:data.getInt32(0x40,true),bottom:data.getInt32(0x44,true)
      };
    }else this.smallMapDragPointerId=undefined;
  }

  private moveNativeSmallMapDrag(event:PointerEvent){
    if(
      this.smallMapDragPointerId!==undefined
      &&event.pointerId!==this.smallMapDragPointerId
    )return;
    const point=this.nativeSmallMapDragPoint(event);
    this.smallMapDragCurrentX=point&0xffff;
    this.smallMapDragCurrentY=(point>>>16)&0xffff;
    nativeMoveSmallMapDrag(
      this.smallMapDragState,
      this.smallMapDragConfiguration,
      this.smallMapDragView,
      this.minimapCanvas,
      point,
      {
        releaseCapture:()=>{
          this.smallMapDragging=false;
          this.smallMapDragPointerId=undefined;
        },
        eraseSelectionFrame:()=>{this.smallMapDragSelection=undefined;},
        drawSelectionFrame:(left,top,right,bottom)=>{
          this.smallMapDragSelection={left,top,right,bottom};
        },
        refresh:()=>{}
      }
    );
    this.draw();
  }

  private endNativeSmallMapDrag(event:PointerEvent|MouseEvent){
    try{
      nativeEndSmallMapDrag(
        this.smallMapDragState,
        this.smallMapDragConfiguration,
        this.smallMapDragView,
        this.minimapCanvas,
        {
          setCapture:()=>{},
          releaseCapture:()=>{
            this.smallMapDragging=false;
            this.smallMapDragPointerId=undefined;
          },
          refresh:()=>{}
        }
      );
      this.applyNativeSmallMapDragPointer();
      this.syncNativeBattlefieldCameraFields();
    }finally{
      this.smallMapDragging=false;
      this.smallMapDragPointerId=undefined;
      this.smallMapDragSelection=undefined;
      try{
        if(
          'pointerId' in event
          &&this.minimapCanvas.hasPointerCapture(event.pointerId)
        ){
          this.minimapCanvas.releasePointerCapture(event.pointerId);
        }
      }catch{}
      this.draw();
    }
  }

  refreshNativeSmallMap():void{
    this.drawNativeSmallMap();
  }

  refreshNativeRosterAfterRetirement(unitId:number):boolean{
    const dialog=this.toolbarDialog;
    if(!dialog||dialog.templateId!==186||!dialog.rosterRows)return false;
    const selected=dialog.rosterSelectedRow??-1;
    if(selected<0)return false;
    const liveRows=()=>dialog.rosterRows!.map(row=>({...row,
      statusClass:this.state.memory.readU8(
        0x004b2c50+row.battleSlot*0x24+0x0c
      )
    }));
    let friendly=dialog.rosterFriendly!==false;
    let rows=this.nativeRosterRowsForDialog({
      ...dialog,rosterRows:liveRows(),rosterFriendly:friendly
    })??[];
    const state={visible:true,count:selected};
    nativeUpdateVisibleRosterUnit(state,unitId,{
      runtimeModeThree:()=>this.state.memory.readU8(0x004ac63c)===3,
      battleSlot:()=>dialog.rosterRows!.find(row=>row.unitId===unitId)
        ?.battleSlot??0xff,
      sideForSlot:slot=>this.state.memory.readU8(
        0x004b2c50+(slot&0xff)*0x24+0x0c
      ),
      actorFlagForSlot:slot=>this.state.memory.readU8(
        0x004b2c50+(slot&0xff)*0x24+0x04
      )<0x23,
      rebuildList:flag=>{
        friendly=flag;
        rows=this.nativeRosterRowsForDialog({
          ...dialog,rosterRows:liveRows(),rosterFriendly:flag
        })??[];
      },
      findVisibleRow:target=>rows.findIndex(row=>row.unitId===target),
      rowAt:index=>index<0||index>=rows.length
        ?0xffffffff:rows[index]!.unitId,
      selectUnit:target=>{
        const index=rows.findIndex(row=>row.unitId===target);
        if(index>=0)state.count=index;
      },
      abortInvalidList:()=>{state.count=-1;}
    });
    this.toolbarDialog={
      ...dialog,rosterRows:liveRows(),rosterFriendly:friendly,
      rosterSelectedRow:state.count<0||state.count>=0x200?-1:state.count
    };
    this.draw();
    return true;
  }

  private drawNativeSmallMap(){
    const image=this.minimapImage;
    if(!this.nativeSmallMapVisible||!image){
      this.minimapWindow.hidden=true;
      return;
    }
    const border=0;
    const width=image.naturalWidth;
    const height=image.naturalHeight;
    if(this.minimapCanvas.width!==width)this.minimapCanvas.width=width;
    if(this.minimapCanvas.height!==height)this.minimapCanvas.height=height;
    const c=this.minimapContext;
    c.imageSmoothingEnabled=false;
    c.clearRect(0,0,width,height);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,width,height);
    let ink=0x1f;
    const paletteColor=(index:number)=>{
      const palette=this.mapPalette;
      return palette&&index*3+2<palette.length
        ?`rgb(${palette[index*3]},${palette[index*3+1]},`
          +`${palette[index*3+2]})`
        :'#000000';
    };
    const viewBytes=new Uint8Array(0x3c);
    const viewData=new DataView(viewBytes.buffer);
    viewData.setUint32(0x04,this.cameraX,true);
    viewData.setUint32(0x08,this.cameraY,true);
    viewData.setUint32(0x14,BATTLEFIELD_VIEW_W,true);
    viewData.setUint32(0x18,BATTLEFIELD_VIEW_H,true);
    viewData.setUint32(0x34,this.state.width*TILE,true);
    viewData.setUint32(0x38,this.state.height*TILE,true);
    nativeRenderSmallMap(
      {bytes:viewBytes},border,border,
      this.state.units.map(unit=>({
        x:this.unitX(unit),y:this.unitY(unit),
        // 0x44A436 reads the affiliation byte from live actor +0x05.
        affiliation:this.unitRecord(unit).bytes[5]??0xff,
        flags:this.unitStatusFlags(unit),
        active:!this.unitHidden(unit)&&this.unitHp(unit)>0
      })),this.smallMapViewport,{
        selectSurface:()=>{},
        setRenderMode:()=>{},
        setInk:(_mode,color)=>{
          ink=color;
        },
        beginLayer:()=>{},
        drawMap:(x,y,mapWidth,mapHeight)=>{
          c.drawImage(image,x,y,mapWidth,mapHeight);
        },
        drawRectangle:(left,top,right,bottom)=>{
          c.fillStyle=paletteColor(ink);
          c.fillRect(left,top,right-left+1,bottom-top+1);
        },
        drawBorder:(left,top,right,bottom,operation)=>{
          if(operation!==0||this.smallMapDragging)return;
          c.strokeStyle='#ffffff';
          c.lineWidth=1;
          c.strokeRect(
            left,top,
            Math.max(1,right-left),
            Math.max(1,bottom-top)
          );
        },
        endLayer:()=>{},
        activateMainWindow:()=>{}
      }
    );
    const dragSelection=this.smallMapDragging
      ?this.smallMapDragSelection:undefined;
    if(dragSelection){
      c.strokeStyle='#ffffff';
      c.lineWidth=1;
      c.strokeRect(
        dragSelection.left,dragSelection.top,
        Math.max(1,dragSelection.right-dragSelection.left),
        Math.max(1,dragSelection.bottom-dragSelection.top)
      );
    }
    // 0x44A6DB is a state transaction called from 0x44A88A. Drawing the
    // window is not itself a native writeback point; writing here after a
    // later camera move destroys the captured native small-map rectangle.
    const scale=this.canvas.getBoundingClientRect().width/VIEW_W;
    this.minimapWindow.hidden=false;
    this.minimapWindow.style.width=`${Math.floor((width+6)*scale)}px`;
    this.minimapWindow.style.height=`${Math.floor((height+24)*scale)}px`;
    this.minimapCanvas.style.width=`${Math.floor(width*scale)}px`;
    this.minimapCanvas.style.height=`${Math.floor(height*scale)}px`;
    const caption=this.minimapWindow.querySelector<HTMLElement>(
      '.native-small-map-caption'
    );
    if(caption){
      caption.style.height=`${Math.max(16,Math.floor(18*scale))}px`;
      caption.style.fontSize=`${Math.max(10,Math.floor(12*scale))}px`;
    }
    const close=this.minimapWindow.querySelector<HTMLButtonElement>('button');
    if(close){
      close.style.width=`${Math.max(16,Math.floor(18*scale))}px`;
      close.style.height=`${Math.max(14,Math.floor(16*scale))}px`;
      close.style.fontSize=`${Math.max(10,Math.floor(12*scale))}px`;
    }
  }

  private nativeScenePaletteRgb(index:number):readonly [number,number,number]|undefined{
    const palette=this.scenePalette;
    if(!palette||index*3+2>=palette.length)return undefined;
    return [
      (palette[index*3]??0)*0x10,
      (palette[index*3+1]??0)*0x10,
      (palette[index*3+2]??0)*0x10
    ];
  }

  /** Spalet stores B/R/G nibbles; native indexed blits expand each nibble. */
  private nativeScenePaletteDisplayBytes():number[]|undefined{
    const palette=this.scenePalette;
    if(!palette||palette.length<768)return undefined;
    const display=Array.from(
      {length:768},(_,index)=>(palette[index]??0)*0x10
    );
    // 0x41E050 changes the scene-controlled entries, while the native
    // 0xB9548 display table retains the system entries outside 10..245.
    for(const entry of nativeWindowsSystemPalette.entries){
      display[entry.index*3]=entry.r;
      display[entry.index*3+1]=entry.g;
      display[entry.index*3+2]=entry.b;
    }
    return display;
  }

  private nativeBattleTextColor(index:number):string{
    const colors=(nativeBattleTextAssets.indexColors as Record<
      string,readonly number[]
    >)[String(index)];
    return `rgb(${colors?.[0]??0},${colors?.[1]??0},${colors?.[2]??0})`;
  }

  private nativeScenePaletteColor(index:number):string{
    const colors=this.nativeScenePaletteRgb(index);
    if(!colors)return '#000000';
    return `rgb(${colors[0]},${colors[1]},${colors[2]})`;
  }

  private nativeBattleTextImage(
    name:string
  ):HTMLCanvasElement|undefined{
    const cached=this.nativeBattleTextImages.get(name);
    if(cached)return cached;
    const asset=nativeBattleTextAssets.assets.find(
      row=>row.name===name
    );
    if(!asset)return undefined;
    const pixels=decodeBase64Bytes(asset.pixelsBase64);
    const canvas=document.createElement('canvas');
    canvas.width=asset.width;
    canvas.height=asset.height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(asset.width,asset.height);
    for(let pixel=0;pixel<asset.width*asset.height;pixel++){
      const index=pixels[pixel]??0;
      const color=(nativeBattleTextAssets.indexColors as Record<
        string,readonly number[]
      >)[String(index)];
      if(pixels[pixel]===nativeBattleTextAssets.transparentIndex)continue;
      const target=pixel*4;
      image.data[target]=color?.[0]??0;
      image.data[target+1]=color?.[1]??0;
      image.data[target+2]=color?.[2]??0;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.nativeBattleTextImages.set(name,canvas);
    return canvas;
  }

  private drawNativeBattleTextImage(
    name:string,x:number,y:number,flipX=false,flipY=false
  ):void{
    const image=this.nativeBattleTextImage(name);
    if(!image)return;
    const c=this.context;
    c.save();
    c.translate(
      x+(flipX?image.width:0),y+(flipY?image.height:0)
    );
    c.scale(flipX?-1:1,flipY?-1:1);
    c.drawImage(image,0,0);
    c.restore();
  }

  private paintNativeBattleTextPanel(
    x:number,y:number,width:number,height:number,selected=false
  ):void{
    const c=this.context;
    const panel=this.nativeBattleTextImage(
      selected?'selectedPanel':'panel'
    );
    if(panel){
      for(let top=y;top<y+height;top+=panel.height){
        for(let left=x;left<x+width;left+=panel.width){
          c.drawImage(panel,left,top);
        }
      }
    }
    for(let edge=0;edge<3;edge++){
      c.fillStyle=this.nativeBattleTextColor(
        (selected?0x18:0x83)+edge*2
      );
      if(selected){
        c.fillRect(x,y+height+edge,width+1,1);
        c.fillRect(x+width+edge,y,1,height+3);
      }else{
        c.fillRect(x+edge,y+height+edge,width-edge+1,1);
        c.fillRect(
          x+width+edge,y+edge,1,height-edge+3
        );
      }
    }
    c.fillStyle=this.nativeBattleTextColor(selected?0x13:0x80);
    c.fillRect(x,y-1,width+1,1);
    c.fillRect(x-1,y-1,1,height+2);
  }

  private paintNativeDialoguePanel(
    panelX:number,panelY:number,width:number,height:number,
    selected=false
  ):void{
    this.paintNativeBattleTextPanel(
      panelX,panelY,width,height,selected
    );
  }

  private nativeDialogueChoicePortrait(
    portraitIndex:number,panelX:number,panelY:number,stage:number
  ):HTMLCanvasElement|undefined{
    const bank=this.portraitBank;
    const face=bank?.faces.find(row=>row.index===portraitIndex);
    const destinationPalette=this.nativeScenePalette;
    const destinationLookup=this.nativePaletteLookup;
    if(!bank||!face||!destinationPalette||!destinationLookup){
      return this.portraitImage(portraitIndex);
    }
    const source=decodeBase64Bytes(face.pixelsBase64);
    if(
      source.length<bank.width*bank.height
    )return this.portraitImage(portraitIndex);
    // 0x42DE12 passes param_8=null to 0x42FD5A, so the native function
    // falls back to DAT_00497770 for both source and destination colors.
    const palette=destinationPalette;
    const background=this.context.getImageData(
      panelX+8,panelY+8,bank.width,bank.height
    ).data;
    const destination=new Uint8Array(bank.width*bank.height);
    for(let pixel=0;pixel<destination.length;pixel++){
      const offset=pixel*4;
      destination[pixel]=nativePaletteColorIndex([
        (background[offset+2]??0)>>4,
        (background[offset]??0)>>4,
        (background[offset+1]??0)>>4
      ],destinationPalette);
    }
    const output=new Uint8Array(destination.length);
    nativeBlendIndexedPixels({
      width:bank.width,height:bank.height,source,destination,output,
      opacity:stage&0xff,invert:true,palette,destinationPalette,
      lookup:destinationLookup
    });
    const canvas=document.createElement('canvas');
    canvas.width=bank.width;canvas.height=bank.height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(bank.width,bank.height);
    for(let pixel=0;pixel<output.length;pixel++){
      const color=output[pixel]??0;
      const target=pixel*4;
      image.data[target]=(destinationPalette[color*3+1]??0)*16;
      image.data[target+1]=(destinationPalette[color*3+2]??0)*16;
      image.data[target+2]=(destinationPalette[color*3]??0)*16;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    return canvas;
  }

  private drawNativeDialogue(){
    const view=this.dialogueView;
    if(!view)return;
    const c=this.context;
    const unitId=this.dialogueUnitId;
    if(view.choices){
      const halfWidth=Math.trunc(VIEW_W/2);
      const halfHeight=Math.trunc(VIEW_H/2);
      const panelX=halfWidth-0xd8;
      const panelY=halfHeight-0x30;
      const rows=this.nativeDialogueChoiceLayout(view.choices);
      this.dialoguePanelLayout={
        panelX,panelY,width:0x1b0,height:0x60,
        horizontal:0,activeCharacter:false
      };
      c.save();
      this.paintNativeDialoguePanel(panelX,panelY,0x1b0,0x60,true);
      if(this.dialogueChoiceDefault!==0xffff){
        const characterOffset=NATIVE_CHARACTER_BASE
          +this.dialogueChoiceDefault*NATIVE_CHARACTER_SIZE
          -this.state.memory.base;
        const commonOffset=0x004b0770-this.state.memory.base;
        const portraitIndex=nativePortraitIndex(
          {bytes:this.state.memory.bytes.subarray(
            characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
          )},
          {bytes:this.state.memory.bytes.subarray(
            commonOffset,commonOffset+0x2a8
          )}
        );
        const portrait=this.dialogueChoiceFadeFrame>0
          ?this.nativeDialogueChoicePortrait(
            portraitIndex,panelX,panelY,
            this.dialogueChoiceFadeFrame
          )
          :this.portraitImage(portraitIndex);
        if(portrait)c.drawImage(portrait,panelX+8,panelY+8);
      }
      if(this.dialogueChoiceInputReady){
        c.fillStyle=this.nativeBattleTextColor(0x12);
        c.fillRect(panelX+0x70,panelY+0x1a,0x120,0x40);
        this.drawNativeBattleTextImage(
          'pointerHorizontalAlternate',
          panelX+0x50,panelY+0x3c
        );
        this.drawNativeBattleTextImage(
          'leftCap',panelX+0x60,panelY+0x1a
        );
        this.drawNativeBattleTextImage(
          'rightCap',panelX+0x190,panelY+0x1a
        );
        for(let index=0;index<rows.length;index++){
          const row=rows[index]!;
          const pressed=index===this.dialogueChoicePressed;
          const hovered=index===this.dialogueChoiceHover;
          if(pressed){
            c.fillStyle=this.nativeScenePaletteColor(0x28);
            c.fillRect(row.x,row.y,row.width,row.height);
          }else if(hovered){
            // 0x42E42B(param=0) maps row text 0x1F to 0x12 and the remaining
            // 0x120x0x12 row pixels to 0x3A before the hover row is blitted.
            c.fillStyle=this.nativeScenePaletteColor(0x3a);
            c.fillRect(row.x,row.y,row.width,row.height);
          }
          this.drawNativeFontText(
            `${index+1}.${view.choices[index]}`,row.x,row.y+9,{
              color:this.nativeScenePaletteColor(
                pressed||hovered?0x12:0x1f
              ),
              maxWidth:row.width-0x10
            }
          );
        }
      }
      c.restore();
      return;
    }
    if(!view.choices&&unitId!==undefined&&unitId<0x200){
      // 0x42D5F1 active-character branch. The portrait panel alternates
      // sides per text-record owner, then sits above or below the actor.
      const width=0x1b0;
      const height=0x60;
      // 0x455E44/0x455E6B read the live viewport dimensions. The battle
      // window grows after the 640x440 story scene, so clamping these values
      // moves the native right-hand pane and lower-row origin into the map.
      const layoutWidth=VIEW_W;
      const layoutHeight=VIEW_H;
      const selectedUnit=this.state.units.find(
        unit=>this.unitId(unit)===unitId
      );
      const actorY=selectedUnit
        ?TOP+selectedUnit.y*TILE-this.cameraY
        :-Infinity;
      const panelX=this.dialoguePaneFlag!==0
        ?0x10:Math.max(0,layoutWidth-0x1c0);
      const panelY=actorY>Math.trunc((layoutHeight-0x28)/2)
        ?0x38:Math.max(0,layoutHeight-0x70);
      const horizontal=this.dialoguePaneFlag!==0?0x50:0;
      const portraitX=this.dialoguePaneFlag!==0
        ?panelX+0x08:panelX+0x168;
      const portraitY=panelY+8;
      const pointerX=this.dialoguePaneFlag!==0
        ?panelX+0x50:panelX+0x150;
      const pointerY=panelY+0x3c;
      this.dialoguePanelLayout={
        panelX,panelY,width,height,horizontal,activeCharacter:true,
        portraitX,portraitY,pointerX,pointerY
      };
      c.save();
      this.drawNativeDialogueEffectMarker(unitId,c);
      this.paintNativeDialoguePanel(panelX,panelY,width,height);
      c.fillStyle=this.nativeBattleTextColor(0x12);
      c.fillRect(
        panelX+horizontal+0x20,panelY+0x1a,0x120,0x40
      );
      this.drawNativeBattleTextImage(
        horizontal===0
          ?'pointerVerticalAlternate':'pointerHorizontalAlternate',
        pointerX,pointerY
      );
      this.drawNativeBattleTextImage(
        'leftCap',panelX+horizontal+0x10,panelY+0x1a
      );
      this.drawNativeBattleTextImage(
        'rightCap',panelX+horizontal+0x140,panelY+0x1a
      );

      this.drawNativeFontText(
        view.speaker,panelX+horizontal+0x10,
        panelY+NATIVE_BATTLE_TEXT_NAME_ORIGIN_Y,{
          color:'#0000f0',maxWidth:0x150
        }
      );
      const commonOffset=0x004b0770-this.state.memory.base;
      const response={bytes:this.state.memory.bytes.subarray(
        commonOffset,commonOffset+0x2a8
      )};
      const characterOffset=NATIVE_CHARACTER_BASE
        +unitId*NATIVE_CHARACTER_SIZE-this.state.memory.base;
      const portrait=this.portraitImage(nativePortraitIndex(
        {bytes:this.state.memory.bytes.subarray(
          characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
        )},response
      ));
      if(portrait)c.drawImage(
        portrait,portraitX,portraitY
      );
      const lines=this.wrapNativeText(view.text,0x120);
      lines.slice(0,3).forEach((line,index)=>{
        this.drawNativeFontText(
          line,panelX+horizontal+0x20,
          panelY+NATIVE_BATTLE_TEXT_ROW_ORIGIN_Y+index*0x14,{
            color:'#000000',maxWidth:0x120
          }
        );
      });
      c.restore();
      return;
    }
    const layoutWidth=VIEW_W;
    const layoutHeight=VIEW_H;
    const x=(layoutWidth>>1)-0xa0;
    const y=((layoutHeight-0x5a)>>1)-0x10;
    const width=0x150;
    const height=0x90;
    this.dialoguePanelLayout={
      panelX:x,panelY:y,width,height,horizontal:0,activeCharacter:false
    };
    c.save();
    this.paintNativeDialoguePanel(x,y,width,height);
    const lines=this.wrapNativeText(view.text,0x120);
    lines.slice(0,4).forEach((line,index)=>{
      this.drawNativeFontText(
        line,x+0x18,y+0x1c+index*0x1e,
        {
          color:this.nativeScenePaletteColor(0xac),
          maxWidth:0x120
        }
      );
    });
    c.restore();
  }

  /**
   * Native 0x42D5F1 active-record marker. 0x428A69 maps record direction
   * 0/1 to type 1 and direction 2/3 to type 3; 0x4289F8 supplies the signed
   * screen origin. Type 1 reads MARK.E5 +0x840 at (x+40,y-16), while every
   * other valid type reads +0xA80 at (x-16,y-16).
   */
  private nativeDialogueEffectMarker(unitId:number):{
    effectType:1|3;x:number;y:number;resourceOffset:number
  }|undefined{
    const table=this.nativeRuntimeEffectTable();
    if(!table)return undefined;
    const identity=(unitId&0xffff)|0x1000;
    const record=table.find(candidate=>
      (nativeCharacterWord28(candidate)&0x8000)!==0
      &&(nativeUiWord3a(candidate)&0xffff)===identity
    );
    if(!record)return undefined;
    const direction=nativeUiWord2e(record)&0xffff;
    const effectType=direction===0||direction===1?1:
      direction===2||direction===3?3:undefined;
    if(effectType===undefined)return undefined;
    const word=(offset:number)=>{
      const value=record.bytes[offset]!|(record.bytes[offset+1]!<<8);
      return value>=0x8000?value-0x10000:value;
    };
    const screenX=word(0x1e),screenY=word(0x20);
    return {
      effectType,
      x:screenX+(effectType===3?-0x10:0x28),
      y:screenY-0x10,
      resourceOffset:effectType===1?0x840:0xa80
    };
  }

  private drawNativeDialogueEffectMarker(
    unitId:number,context:CanvasRenderingContext2D
  ){
    const marker=this.nativeDialogueEffectMarker(unitId);
    if(!marker)return;
    this.drawNativeMarkEffectMarker(
      marker.effectType,marker.x,marker.y,context
    );
  }

  /**
   * Native 0x42D5F1 resolves MARK.E5 0x840 for effect type 1 and the
   * conditional +0x240 branch (0xA80) for every other rendered type.
   */
  private drawNativeMarkEffectMarker(
    effectType:number,x:number,y:number,
    context:CanvasRenderingContext2D=this.context
  ):void{
    const marks=this.nativeMarkBytes;
    if(!marks||effectType===0xff)return;
    const resourceOffset=effectType===1?0x840:0xa80;
    this.nativeMarkEffectDraws.push({
      effectType,resourceOffset,x,y,width:0x18,height:0x18
    });
    if(this.nativeMarkEffectDraws.length>0x100)this.nativeMarkEffectDraws.shift();
    context.save();
    context.imageSmoothingEnabled=false;
    for(let pixelY=0;pixelY<0x18;pixelY++){
      for(let pixelX=0;pixelX<0x18;pixelX++){
        const sourceOffset=resourceOffset+pixelY*0x18+pixelX;
        const index=marks[sourceOffset];
        if(!index)continue;
        context.fillStyle=this.nativeScenePaletteColor(index);
        context.fillRect(x+pixelX,y+pixelY,1,1);
      }
    }
    context.restore();
  }

  private drawNativePartySetupLegacy(){
    const view=this.partySetupView;
    const template=this.partySetupTemplate;
    if(!view||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[615,494];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[599,455];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const borderX=Math.trunc((windowWidth-clientWidth)/2);
    const borderY=Math.trunc((windowHeight-clientHeight)/2);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,clientHeight-1,clientWidth,1);
    c.fillRect(clientWidth-1,borderY,1,clientHeight);
    const rosterRect=controls.get(1087)?.nativeRectPixels??[8,9,532,383];
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX+rosterRect[0],borderY+rosterRect[1],
      rosterRect[2],rosterRect[3]
    );
    c.fillStyle='#a0a0a0';
    c.fillRect(
      borderX+rosterRect[0],borderY+rosterRect[1],
      rosterRect[2],1
    );
    c.fillRect(
      borderX+rosterRect[0],borderY+rosterRect[1],
      1,rosterRect[3]
    );
    c.fillStyle='#000000';
    c.font='12px SimSun,serif';
    c.textAlign='left';
    c.textBaseline='middle';
    const forced=new Set(view.forced.filter(identity=>identity!==0xffff));
    const visible=view.roster.slice(0,15);
    for(let index=0;index<visible.length;index++){
      const row=visible[index];
      const metrics=nativePartySetupDetailMetrics(
        row.character,row.items,row.classMove
      );
      const y=borderY+rosterRect[1]+8+index*24;
      if(forced.has(row.unitId)){}
      c.fillStyle=forced.has(row.unitId)?'#000080':'#000000';
      if(forced.has(row.unitId)){
        c.fillRect(
          borderX+rosterRect[0]+1,y-10,
          rosterRect[2]-2,22
        );
        c.fillStyle='#ffffff';
      }
      c.fillText(row.name,borderX+rosterRect[0]+10,y);
      c.fillText(row.className,borderX+rosterRect[0]+110,y);
      c.fillText(`Lv ${row.level}`,borderX+rosterRect[0]+240,y);
      c.fillText(`${metrics.hp}/${metrics.mp}`,borderX+rosterRect[0]+320,y);
    }
    const selectedRect=controls.get(1089)?.nativeRectPixels??[8,413,532,135];
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX+selectedRect[0],borderY+selectedRect[1],
      selectedRect[2],selectedRect[3]
    );
    c.fillStyle='#000000';
    for(let index=0;index<4;index++){
      const identity=view.forced[index];
      const unit=view.roster.find(row=>row.unitId===identity);
      c.fillText(
        `${index+1}. ${unit?.name??(identity===undefined||identity===0xffff?'空位':'未加入')}`,
        borderX+selectedRect[0]+10+Math.trunc(index%2)*(selectedRect[2]/2),
        borderY+selectedRect[1]+22+Math.trunc(index/2)*30
      );
    }
    c.textAlign='center';
    c.fillText(
      `Count ( ${view.forced.filter(value=>value!==undefined&&value!==0xffff).length} / ${view.limit} )`,
      borderX+139,borderY+402
    );
    c.textAlign='left';
    const selected=view.roster.find(row=>row.unitId===view.forced[0]);
    if(selected){
      const metrics=nativePartySetupDetailMetrics(
        selected.character,selected.items,selected.classMove
      );
      c.fillText(selected.name,borderX+640,borderY+33);
      c.fillText(selected.className,borderX+640,borderY+52);
      c.fillText(`Lv ${selected.level}`,borderX+734,borderY+52);
      c.fillText(`HP ${metrics.hp}`,borderX+562,borderY+159);
      c.fillText(`MP ${metrics.mp}`,borderX+562,borderY+203);
    }
    for(const [id,label] of [[1,'决定'],[2,'取消']] as const){
      const rect=controls.get(id)?.nativeRectPixels;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],label,true
      );
    }
    c.restore();
  }

  private drawNativePartySetup(){
    const view=this.partySetupView;
    const template=this.partySetupTemplate;
    if(!view||!template)return;
    const state=view.state;
    const data=new DataView(state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength);
    const candidateCount=data.getUint32(NATIVE_PARTY_SETUP_OFFSETS.candidateCount,true);
    const selectedLength=data.getUint32(NATIVE_PARTY_SETUP_OFFSETS.selectedLength,true);
    const required=data.getUint32(NATIVE_PARTY_SETUP_OFFSETS.required,true);
    const hovered=state.bytes[NATIVE_PARTY_SETUP_OFFSETS.hovered]??0xff;
    const rosterByUnit=new Map(view.roster.map(row=>[row.unitId,row]));
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[615,494];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[599,455];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const c=this.context;
    c.save();
    c.translate(originX,originY);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    this.drawNativeCaption(
      windowWidth,windowHeight,borderX,borderY,
      template.title??'\u9009\u62e9\u6b66\u5c06',
      this.nativeDialogFont(template)
    );
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
    this.fillNativeDialogClientFace(
      borderX,borderY,clientWidth,clientHeight
    );

    const placement=this.nativePartySetupLayoutRects();
    if(!placement)return;
    const rosterFrame=placement.portraitFrame;
    const rosterRect:[number,number,number,number]=[
      rosterFrame[0]+1,rosterFrame[1]+1,
      NATIVE_PARTY_SETUP_LAYOUT.portraitWidth,
      NATIVE_PARTY_SETUP_LAYOUT.portraitHeight
    ];
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX+rosterFrame[0],borderY+rosterFrame[1],
      rosterFrame[2],rosterFrame[3]
    );
    c.fillStyle='#a0a0a0';
    c.fillRect(
      borderX+rosterFrame[0],borderY+rosterFrame[1],
      rosterFrame[2],1
    );
    c.fillRect(
      borderX+rosterFrame[0],borderY+rosterFrame[1],
      1,rosterFrame[3]
    );
    const panelBackgrounds=this.partySetupPanelBackgrounds();
    if(panelBackgrounds){
      c.save();
      c.beginPath();
      c.rect(borderX+rosterRect[0],borderY+rosterRect[1],rosterRect[2],rosterRect[3]);
      c.clip();
      c.drawImage(
        panelBackgrounds.roster,
        borderX+rosterRect[0],borderY+rosterRect[1]
      );
      c.restore();
    }
    const candidatePalette=this.scenePalette;
    const candidateLookup=this.paletteLookup;
    const candidateNativePalette=this.nativeScenePalette;
    const candidateNativeLookup=this.nativePaletteLookup;
    for(
      let candidate=0;
      candidate<Math.min(candidateCount,30)
      &&candidatePalette&&candidateLookup;
      candidate++
    ){
      const x=borderX+rosterRect[0]+nativePartySetupCandidateX(state,candidate);
      const y=borderY+rosterRect[1]+nativePartySetupCandidateY(state,candidate);
      const identity=state.candidates[candidate];
      const row=identity===undefined?undefined:rosterByUnit.get(identity);
      const visiblePosition=nativePartySetupVisiblePosition(state,candidate);
      const nativeCard=this.partySetupCandidateCards.get(visiblePosition);
      const card=nativeCard?.slice()??new Uint8Array(0x38*0x40).fill(
        nativePaletteColorIndex([15,15,15],candidatePalette)
      );
      const localCanvas=document.createElement('canvas');
      localCanvas.width=0x38;
      localCanvas.height=0x40;
      const local=localCanvas.getContext('2d');
      if(!local)continue;
      local.imageSmoothingEnabled=false;
      const putCard=()=>{
        const image=local.createImageData(0x38,0x40);
        for(let pixel=0;pixel<card.length;pixel++){
          const color=card[pixel]??0;
          const target=pixel*4;
          image.data[target]=(candidatePalette[color*3]??0)*16;
          image.data[target+1]=(candidatePalette[color*3+1]??0)*16;
          image.data[target+2]=(candidatePalette[color*3+2]??0)*16;
          image.data[target+3]=255;
        }
        local.putImageData(image,0,0);
      };
      const portrait=new Uint8Array(0x900);
      const raw=this.partySetupPortraitRaw.get(row?.movementArt??0xff);
      if(raw){
        for(let pixel=0;pixel<portrait.length;pixel++){
          const value=raw[pixel]??0;
          // 0x45C119 darkens the first `required` entries in the native
          // portrait bank before 0x45CE6D ever paints them. Candidate cards
          // then blend the selected state over that already-darkened source.
          portrait[pixel]=candidate<required&&value!==0
            &&candidateNativePalette&&candidateNativeLookup
            ?nativeDarkenedColorPixel(
              value,6,candidateNativePalette,candidateNativeLookup
            )
            :value;
        }
      }
      const candidateX=nativePartySetupCandidateX(state,candidate);
      const candidateY=nativePartySetupCandidateY(state,candidate);
      const surfaceState={
        currentSurface:7,
        originX:new Array(8).fill(-candidateX),
        originY:new Array(8).fill(-candidateY),
        clipRects:new Array(8).fill(undefined).map(()=>
          ({x:0,y:0,right:0x37,bottom:0x3f})),
        get drawModes(){return drawing.drawModes;},
        get drawValues(){return drawing.drawValues;},
        strides:new Array(8).fill(0x38)
      };
      const surfaceHost={
        surfaceBytes:()=>card,
        surfaceOffset:(_index:number,left:number,top:number)=>
          top*0x38+left,
        flush:()=>putCard()
      };
      const text=createNativeTextState();
      const textData=new DataView(
        text.bytes.buffer,text.bytes.byteOffset,text.bytes.byteLength
      );
      textData.setUint32(0x10,0xff,true);
      textData.setUint32(0x18,0xff,true);
      const drawing={
        currentSurface:0,deferred:false,
        surfaceWidth:new Array(8).fill(0x38),
        surfaceHeight:new Array(8).fill(0x40),
        dirty:{
          x:new Array(8).fill(0),y:new Array(8).fill(0),
          width:new Array(8).fill(0),height:new Array(8).fill(0)
        },
        drawModes:new Array(8).fill(7),
        drawMasks:new Array(8).fill(0),
        drawValues:new Array(8).fill(0),
        drawParametersA:new Array(8).fill(0),
        drawParametersB:new Array(8).fill(0)
      };
      const graphics={
        count:8,current:0,handles:new Array(8).fill(0),
        width:new Array(8).fill(0x38),height:new Array(8).fill(0x40),
        flip:new Array(8).fill(0),bases:new Array(8).fill(0),
        baseAddress:0
      };
      const candidateHost:NativePartySetupCandidateDrawHost={
        graphics,
        graphicsSelection:{
          lockSurface:index=>{
            drawing.currentSurface=index;
            return 0;
          }
        },
        frame:{depth:0},
        frameNesting:{beginLayer:()=>{},endLayer:()=>{}},
        drawing,
        cardView:{limit:0x100000,basePointer:0,mode:4},
        portraitView:{limit:0x100000,basePointer:0,mode:4},
        resourceView:{allocate:()=>0},
        resourceBytes:(_pointer,size)=>size===0xe00
          ?card.slice() : portrait,
        surfaceBlit:()=>({state:surfaceState,host:surfaceHost}),
        surfaceRead:()=>({state:surfaceState,host:surfaceHost}),
        temporarySurface:card.slice(),
        // 0x45CE6D calls 0x43030E with an explicit null palette and lookup.
        // 0x42FD5A therefore uses DAT_00497770 and DAT_004B1B28, whose Web
        // mirrors are the native B/R/G palette and lookup. scenePalette is
        // the display-order palette used only by putCard's final RGBA export.
        palette:candidateNativePalette??candidatePalette,
        lookup:candidateNativeLookup??candidateLookup,
        actorRecord:()=>{
          const actorIdentity=identity??0;
          const offset=NATIVE_CHARACTER_BASE
            +actorIdentity*NATIVE_CHARACTER_SIZE-this.state.memory.base;
          return {bytes:this.state.memory.bytes.subarray(
            offset,offset+NATIVE_CHARACTER_SIZE
          )};
        },
        text,
        textHost:{
          nativePaceAnimatedFrameCount:count=>
            this.nativePaceTextAnimatedFrames42c540(count),
          drawGlyph:input=>{
            const doubleByte=input.code>=0x200;
            const digitMask=digitGlyphMask(input.code);
            const mask=digitMask
              ?digitMask
              :nativeExpandGlyphMask(
                this.nativeFallbackGlyphMask(input.code,doubleByte),
                doubleByte
              );
            const key=digitMask
              ?`digit:${input.code}`
              :`text:${doubleByte?'2':'1'}:${input.code}`;
            const maskImage=(imageKey:string,imageMask:Uint8Array,color:string)=>
              digitMask
                ?this.nativeGlyphMaskImage(
                  imageKey,imageMask,doubleByte,color
                )
                :this.nativeDialogGlyphMaskImage(
                  imageKey,imageMask,doubleByte,color,NATIVE_GDI_TEXT_METRICS
                );
            const glyphX=input.x*8-candidateX;
            const glyphY=input.y-candidateY;
            if(input.shadowMode!==0){
              local.drawImage(
                maskImage(
                  `shadow:${key}`,
                  nativeExpandShadowMask(mask,doubleByte),
                  this.nativeScenePaletteColor(input.shadow)
                ),
                glyphX,glyphY
              );
            }
            local.drawImage(
              maskImage(key,mask,this.nativeScenePaletteColor(input.green)),
              glyphX,glyphY
            );
            return 0;
          }
        },
        textNesting:{begin:()=>{},end:()=>{}}
      };
      nativeDrawPartySetupCandidate(state,candidate,candidateHost);
      c.drawImage(localCanvas,x,y);
    }

    const selectedFrame=placement.selectedFrame;
    const selectedRect:[number,number,number,number]=[
      selectedFrame[0]+1,selectedFrame[1]+1,
      NATIVE_PARTY_SETUP_LAYOUT.selectedWidth,
      NATIVE_PARTY_SETUP_LAYOUT.selectedHeight
    ];
    c.fillStyle='#ffffff';
    c.fillRect(
      borderX+selectedFrame[0],borderY+selectedFrame[1],
      selectedFrame[2],selectedFrame[3]
    );
    c.fillStyle='#a0a0a0';
    c.fillRect(
      borderX+selectedFrame[0],borderY+selectedFrame[1],
      selectedFrame[2],1
    );
    c.fillRect(
      borderX+selectedFrame[0],borderY+selectedFrame[1],
      1,selectedFrame[3]
    );
    if(panelBackgrounds){
      c.save();
      c.beginPath();
      c.rect(
        borderX+selectedRect[0],borderY+selectedRect[1],
        selectedRect[2],selectedRect[3]
      );
      c.clip();
      c.drawImage(
        panelBackgrounds.selected,
        borderX+selectedRect[0],borderY+selectedRect[1]
      );
      c.restore();
    }
    const threshold=Math.trunc(
      (((view.limit<<1)>>>0)/3)
    );
    // The selected-side surface owns every available slot up to +0x10C.
    // +0x108 only controls which of those slots currently contain candidate
    // sprites; it must not suppress the native empty-slot backgrounds.
    for(let slot=0;slot<Math.min(view.limit,15);slot++){
      const candidate=nativePartySetupSelectedCandidate(state,slot);
      const x=borderX+selectedRect[0]+(slot%8)*0x32;
      const y=borderY+selectedRect[1]+Math.trunc(slot/8)*0x40+0x0d;
      const backgroundIndex=slot<required?2:slot<threshold?1:0;
      const background=this.partySetupSlotBackground(backgroundIndex);
      if(background)c.drawImage(background,x,y,50,50);
      if(candidate===0xff)continue;
      const identity=state.candidates[candidate];
      const row=identity===undefined?undefined:rosterByUnit.get(identity);
      const sprite=this.partySetupMovementFrame(
        row?.movementArt??0xff,candidate<required
      );
      if(sprite)c.drawImage(
        sprite,
        borderX+selectedRect[0]+(slot%8)*0x32+1,
        borderY+selectedRect[1]+Math.trunc(slot/8)*0x40+1,
        48,48
      );
    }

    this.drawNativePartySetupSortRows(
      borderX,borderY,placement
    );

    const countText=new TextDecoder('gbk').decode(nativeFormatTextVarargs(
      NATIVE_PARTY_SETUP_COUNT_FORMAT,[selectedLength,view.limit]
    ));

    const detailsIdentity=hovered<candidateCount?state.candidates[hovered]:undefined;
    const details=detailsIdentity===undefined
      ?undefined:rosterByUnit.get(detailsIdentity);
    const detailValues=new Map<number,string>();
    const detailBars=new Map<
      number,{value:number;minimum:number;maximum:number}
    >();
    if(details){
      nativeRefreshPartySetupDetails(details,{
        drawPortrait:(portraitIndex)=>{
          const portrait=this.portraitImage(portraitIndex);
          const frame=controls.get(1076)?.nativeRectPixels??[416,18,60,86];
          if(portrait){
            // The surrounding static control contributes its one-pixel
            // top/left #a0 frame at (413,20); the native capture has no
            // matching right or bottom edge.
            c.fillStyle='#a0a0a0';
            c.fillRect(
              borderX+frame[0]-3,borderY+frame[1]+2,65,1
            );
            c.fillRect(
              borderX+frame[0]-3,borderY+frame[1]+2,1,81
            );
            c.drawImage(
              portrait,
              // The native SoldierFace child is a full 64x80 surface centered
              // over control 0x434. It extends beyond the 60-pixel control
              // rectangle; the live 2/7 capture matches source pixels at
              // (414,21) exactly, not a crop or stretch into 58x84.
              borderX+frame[0]-2,borderY+frame[1]+3,64,80
            );
          }
        },
        setText:(controlId,text)=>detailValues.set(controlId,text),
        setBar:(controlId,value,minimum,maximum)=>{
          detailBars.set(controlId,{value,minimum,maximum});
        }
      });
      const barControls=new Set([1376,1380,1381,1382,1383,1384,1385,1386]);
      const groupBoxes=template.controls.filter(
        control=>((control.style??0)&0xf)===7
      );
      for(const control of groupBoxes){
        this.drawNativeStaticControl(template,control,borderX,borderY);
      }
      for(const control of template.controls){
        if(
          control.id===1||control.id===2||control.id===1076
          ||control.id===1087||control.id===1089||control.id===1388
          ||barControls.has(control.id)
          ||groupBoxes.includes(control)
        )continue;
        const value=detailValues.get(control.id);
        if(
          control.id>=0x3e0&&control.id<0x600&&value===undefined
          &&((control.style??0)&0xf)!==7
        )continue;
        this.drawNativeStaticControl(
          template,control,borderX,borderY,value,
          NATIVE_PARTY_SETUP_RIGHT_ALIGNED_DETAIL_VALUES.has(control.id)
            ?'right':'left',
          true
        );
      }
      for(const [id,bar] of detailBars){
        const control=controls.get(id);
        if(!control)continue;
        const rect=this.nativeDialogControlRect(template,control);
        if(!rect)continue;
        const [x,y,width,height]=rect;
        const mode=id===0x560?1:id===0x564?3:id===0x565?5:6;
        const left=borderX+x,top=borderY+y;
        c.fillStyle='#a0a0a0';
        c.fillRect(left,top,width,1);
        c.fillRect(left,top+1,1,height-1);
        // Native 0x46146F paints only the filled portion. The unfilled rows
        // retain the dialog client face, including its 48x48 brush texture.
        const brushOffset=mode===1?0x80:mode===3?0x40:mode===5?0x140:0xc0;
        const brush=this.nativeProgressPattern(brushOffset);
        if(brush){
          const span=Math.max(0,bar.maximum-bar.minimum);
          const fraction=span===0?0:Math.max(
            0,Math.min(1,(bar.value-bar.minimum)/span)
          );
          const fillWidth=fraction===0?0:Math.max(
            1,Math.trunc((width-2)*fraction)
          );
          if(fillWidth>0){
            // 0x40A095 uses StretchBlt with COLORONCOLOR. GDI's nearest
            // source selection is endpoint-aligned, which differs from Canvas
            // drawImage when 8 source rows become 9 destination rows.
            const stretched=this.nativeStretchedProgressPattern(
              brushOffset,fillWidth,height-2
            );
            if(stretched)c.drawImage(stretched,left+1,top+1);
          }
        }
      }
    }
    const countControl=controls.get(0x56c);
    if(countControl)this.drawNativeStaticControl(
      template,{...countControl,nativeRectPixels:placement.countRect},
      borderX,borderY,countText,'left',true
    );

    c.textAlign='center';
    for(const [id,label] of [
      [1,'\u51b3\u5b9a'],[2,'\u53d6\u6d88']
    ] as const){
      const control=controls.get(id);
      const rect=control?.nativeRectPixels;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],label,
        id===1?nativePartySetupConfirmationEnabled(state):true,
        // Neither resource-236 command has keyboard focus in the live 2/7
        // state. The BS_DEFPUSHBUTTON bit is therefore rendered through the
        // normal unfocused branch rather than adding a #646464 outer frame.
        undefined,undefined,'normal',
        control?.style===undefined?undefined:control.style&~0xf,false
      );
    }
    for(const pixel of nativePartySetupClientStipple.pixels){
      c.fillStyle=pixel.shade===240?'#f0f0f0':'#ffffff';
      c.fillRect(borderX+pixel.x,borderY+pixel.y,1,1);
    }
    const tooltip=this.partySetupTooltip;
    if(tooltip){
      // Native 0x40FAA0 consumes the 0x40EBD7 y as the glyph top. The generic
      // host sink centers the raster around its y argument, so add half the
      // native in-game glyph height without changing the captured layout value.
      this.drawNativeFontText(tooltip.text,tooltip.x,tooltip.drawY,{
        color:this.nativeScenePaletteColor(0x12),
        shadowMode:true,
        shadowColor:this.nativeScenePaletteColor(0x28)
      });
    }
    c.restore();
  }

  showNativePartySetupTooltip(candidate:number):void{
    const view=this.partySetupView;
    if(!view)return;
    const state=view.state;
    const identity=state.candidates[candidate&255];
    const row=identity===undefined
      ?undefined:view.roster.find(entry=>entry.unitId===identity);
    if(!row)return;
    const template=this.partySetupTemplate;
    if(!template)return;
    const placement=this.nativePartySetupLayoutRects();
    if(!placement)return;
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const candidateTextX=nativePartySetupCandidateX(state,candidate)&255;
    const candidateY=nativePartySetupCandidateY(state,candidate)&255;
    // 0x47FC5A counts NUL-terminated GBK bytes, not Unicode code points.
    const textLength=nativeEncodeGbkText(row.name).length;
    const textCellX=nativePartySetupTooltipCellX(
      candidateTextX,textLength
    );
    const y=borderY+placement.portraitFrame[1]+1+candidateY+0x30;
    this.partySetupTooltip={
      candidate:candidate&255,text:row.name,
      x:borderX+placement.portraitFrame[0]+1+textCellX*8,
      y,drawY:Math.trunc(y+NATIVE_GDI_TEXT_METRICS.height/2),
      candidateX:candidateTextX,candidateY,cellX:textCellX,
      gbkByteLength:textLength
    };
    this.draw();
  }

  restoreNativePartySetupTooltip():void{
    if(!this.clearNativePartySetupTooltip())return;
    this.draw();
  }

  clearNativePartySetupTooltip():boolean{
    if(!this.partySetupTooltip)return false;
    this.partySetupTooltip=undefined;
    return true;
  }

  nativePartySetupTooltipState(){
    return this.partySetupTooltip?{...this.partySetupTooltip}:undefined;
  }

  private drawNativeSunkenPanel(
    x:number,y:number,width:number,height:number,
    surface?:'normalEven',phaseX=0,phaseY=0
  ):void{
    const c=this.context;
    if(surface){
      this.fillNativeListSurface(
        x+1,y+1,width-2,height-2,surface,phaseX,phaseY
      );
      c.fillStyle='#a0a0a0';
      c.fillRect(x,y,width,1);
      c.fillRect(x,y,1,height);
      c.fillStyle='#696969';
      c.fillRect(x+1,y+1,width-1,1);
      c.fillRect(x+1,y+2,1,height-2);
      c.fillStyle='#c0c0c0';
      c.fillRect(x+width-2,y+2,1,height-3);
      c.fillStyle='#e3e3e3';
      c.fillRect(x+1,y+height-1,width-1,1);
      c.fillRect(x+width-1,y+1,1,height-1);
      return;
    }else{
      c.fillStyle='#ffffff';
      c.fillRect(x,y,width,height);
    }
    c.fillStyle='#a0a0a0';
    c.fillRect(x,y,width,1);
    c.fillRect(x,y,1,height);
    c.fillStyle='#000000';
    c.fillRect(x,y+height-1,width,1);
    c.fillRect(x+width-1,y,1,height);
  }

  private drawNativeVerticalScrollbar(
    x:number,y:number,height:number,totalRows:number,
    visibleRows:number,scroll:number
  ):void{
    if(height<=0||totalRows<=visibleRows)return;
    const c=this.context;
    const width=16;
    const arrowHeight=16;
    c.fillStyle='#f0f0f0';
    c.fillRect(x,y,width,height);
    const arrow=(top:number,up:boolean)=>{
      c.fillStyle='#f0f0f0';
      c.fillRect(x,top,width,arrowHeight);
      c.fillStyle='#ffffff';
      c.fillRect(x,top,width,1);
      c.fillRect(x,top,1,arrowHeight);
      c.fillStyle='#000000';
      c.fillRect(x,top+arrowHeight-1,width,1);
      c.fillRect(x+width-1,top,1,arrowHeight);
      const centerX=x+8;
      const centerY=top+8;
      c.beginPath();
      if(up){
        c.moveTo(centerX,centerY-4);
        c.lineTo(centerX+4,centerY+3);
        c.lineTo(centerX-4,centerY+3);
      }else{
        c.moveTo(centerX,centerY+4);
        c.lineTo(centerX+4,centerY-3);
        c.lineTo(centerX-4,centerY-3);
      }
      c.closePath();
      c.fill();
    };
    arrow(y,true);
    arrow(y+height-arrowHeight,false);
    const trackY=y+arrowHeight;
    const trackHeight=Math.max(0,height-arrowHeight*2);
    if(trackHeight===0)return;
    c.fillStyle='#f0f0f0';
    c.fillRect(x,trackY,width,trackHeight);
    c.fillStyle='#a0a0a0';
    for(let row=0;row<trackHeight;row++){
      c.fillRect(x+1+((row&1)*2),trackY+row,1,1);
      c.fillRect(x+6+((row&1)*2),trackY+row,1,1);
      c.fillRect(x+11+((row&1)*2),trackY+row,1,1);
    }
    const maximum=Math.max(1,totalRows-visibleRows);
    const thumbHeight=Math.max(
      16,Math.trunc(trackHeight*visibleRows/totalRows)
    );
    const thumbY=trackY+Math.min(
      trackHeight-thumbHeight,
      Math.trunc((trackHeight-thumbHeight)*scroll/maximum)
    );
    c.fillStyle='#f0f0f0';
    c.fillRect(x+1,thumbY,width-2,thumbHeight);
    c.fillStyle='#ffffff';
    c.fillRect(x+1,thumbY,width-2,1);
    c.fillRect(x+1,thumbY,1,thumbHeight);
    c.fillStyle='#000000';
    c.fillRect(x+1,thumbY+thumbHeight-1,width-2,1);
    c.fillRect(x+width-2,thumbY,1,thumbHeight);
  }

  private wrapNativeText(
    text:string,maxWidth:number,glyphWidth=NATIVE_DIGIT_WIDTH
  ){
    const lines:string[]=[];
    for(const paragraph of text.split(/\r?\n/)){
      let line='';
      let units=0;
      for(const character of paragraph){
        const candidate=line+character;
        const characterUnits=character.charCodeAt(0)<0x80?1:2;
        if(line&&(units+characterUnits)*glyphWidth>maxWidth){
          lines.push(line);
          line=character;
          units=characterUnits;
        }else{
          line=candidate;
          units+=characterUnits;
        }
      }
      lines.push(line);
    }
    // GDI's CJK word-break path keeps closing punctuation with the preceding
    // character instead of allowing it to start a new line. The biography
    // capture demonstrates the one-character carry from "基" to "础。".
    const lineStarts='\u3002\uff0c\uff1b\uff1a\uff01\uff1f\uff09\u300b\u300d\u300f\u3011\u3009\u300b\u201d\u2019';
    for(let index=1;index<lines.length;index++){
      while(lines[index]&&lineStarts.includes(lines[index]![0]!)
        &&(lines[index-1]?.length??0)>1){
        const previous=lines[index-1]!;
        lines[index]=previous.slice(-1)+lines[index]!;
        lines[index-1]=previous.slice(0,-1);
      }
    }
    return lines;
  }

  private setHoveredUnit(unit:S00UnitView|undefined):void{
    if(this.hoveredUnit===unit)return;
    this.hoveredUnit=unit;
    this.requestDraw();
  }

  private setHoveredTerrain(
    terrain:HoveredTerrainHit|undefined
  ):void{
    if(
      this.hoveredTerrain?.x===terrain?.x
      &&this.hoveredTerrain?.y===terrain?.y
      &&this.hoveredTerrain?.terrain===terrain?.terrain
    ){
      this.hoveredTerrain=terrain;
      return;
    }
    this.hoveredTerrain=terrain;
    this.requestDraw();
  }

  private updateNativeBattlefieldHoverCell(x:number,y:number):void{
    const view=new DataView(this.battlefieldRangeView.bytes.buffer);
    const previous={
      x:this.battleHoverCellState.cache[0],
      y:this.battleHoverCellState.cache[1]
    };
    view.setInt32(0x04,this.cameraX,true);
    view.setInt32(0x08,this.cameraY,true);
    view.setInt32(0x1b70,Math.trunc(x),true);
    view.setInt32(0x1b74,Math.trunc(y),true);
    nativeQueryBattleHoverCell454003(
      this.battleHoverCellState,{
        call:(address,...args)=>{
          if(address==='45461c'){
            nativeClearStrategyCursor({
              record:this.battlefieldRangeView.bytes,
              applyMove:()=>{},
              flushCursor:()=>{}
            });
            return 0;
          }
          if(address==='4544d3'){
            const cell=args[1] as Uint8Array;
            nativeUpdateBattlefieldCursorCell(
              this.battlefieldRangeView,
              {x:cell[0]??0xff,y:cell[1]??0xff},
              {drawRegion:()=>{}}
            );
            return 0;
          }
          return 0;
        },
        clientRect:()=>({right:VIEW_W,bottom:VIEW_H}),
        activeWindow:()=>document.hasFocus()?this.canvas:null,
        mainWindow:this.canvas
      }
    );
    // 0x454003 owns the global DAT_004B4248 pair through its cache state.
    // Materialize that pair into the live native image before the enclosing
    // 0x44E1D3 frame reads it through 0x454003/0x435884.
    this.state.memory.writeU8(
      0x004b4248,this.battleHoverCellState.cache[0]??0xff
    );
    this.state.memory.writeU8(
      0x004b4249,this.battleHoverCellState.cache[1]??0xff
    );
    // Native 0x4B4250 is one live control record. The Web host keeps a
    // contiguous mirror so native drawing functions can operate on the same
    // bytes, but every hover transaction must materialize the complete 0x70
    // byte control prefix back into the emulated image. Committing only the
    // global cursor pair leaves a stale pending bit at +0x50 observable to the
    // next native caller.
    this.commitNativeBattleViewRecord();
    if(
      previous.x!==this.battleHoverCellState.cache[0]
      ||previous.y!==this.battleHoverCellState.cache[1]
    )this.requestDraw();
  }

  private syncNativeBattlefieldCameraFields():void{
    const view=new DataView(this.battlefieldRangeView.bytes.buffer);
    view.setInt32(0x04,this.cameraX,true);
    view.setInt32(0x08,this.cameraY,true);
    if(this.pointerInsideBattlefield||this.pointerPositionValid){
      this.updateNativeBattlefieldHoverCell(
        this.pointerPixel.x,this.pointerPixel.y
      );
    }
    this.commitNativeBattleViewRecord();
    // 0x44A6DB keeps the CPane minimap viewport synchronized with the live
    // camera. This must run after every camera commit, not only during scene
    // load, or the next drag starts from a stale selection rectangle.
    this.syncNativeSmallMapViewportState();
  }

  private commitNativeBattleViewRecord():void{
    this.state.memory.bytes.set(
      this.battlefieldRangeView.bytes.subarray(0,0x70),
      0x004b4250-this.state.memory.base
    );
  }

  private setNativePointerButtons(buttons:number):void{
    const state=new DataView(this.edgeScrollMouseState.bytes.buffer);
    state.setInt32(0x28,(buttons&1)!==0?1:0,true);
    state.setInt32(0x30,(buttons&2)!==0?2:0,true);
  }

  private nativeBattlefieldViewState(){
    return {
      bytes:this.battlefieldRangeView.bytes,
      x:this.cameraX,y:this.cameraY,
      width:this.state.width,height:this.state.height,
      cellWidth:BATTLEFIELD_VIEW_W,cellHeight:BATTLEFIELD_VIEW_H
    };
  }

  private runNativeBattlefieldEdgeScroll():boolean{
    if(this.animating){
      this.stopNativeEdgeScroll();
      return false;
    }
    const view=this.nativeBattlefieldViewState();
    const camera=this.edgeScrollCamera;
    camera.x=this.cameraX;
    camera.y=this.cameraY;
    camera.width=BATTLEFIELD_VIEW_W;
    camera.height=BATTLEFIELD_VIEW_H;
    this.edgeScrollDirection.value=0;
    let now=performance.now();
    const moved=nativeScrollBattlefieldAtEdges454709({
      view,camera,
      mapWidth:this.state.width,mapHeight:this.state.height,
      clientRect:{left:0,top:0,right:VIEW_W,bottom:VIEW_H},
      popupUnderCursor:()=>false,
      activeWindowIsMain:()=>document.hasFocus(),
      direction:this.edgeScrollDirection,
      menu:{
        timer:this.edgeScrollTimer,
        mouseState:this.edgeScrollMouseState,
        mouse:{
          pumpOne:()=>{},
          activeWindow:()=>document.hasFocus()?this.canvas:null,
          mainWindow:()=>this.canvas,
          cursorPosition:()=>({...this.pointerPixel}),
          screenToClient:(_window,point)=>point,
          clientRect:()=>({
            left:0,top:0,right:VIEW_W,bottom:VIEW_H
          })
        },
        nowMs:()=>now,
        pump:()=>{now+=100;}
      },
      refreshViewHost:{
        beginDrawing:()=>{},
        clearBattlefield:()=>{},
        drawBattlefield:()=>{},
        endDrawing:()=>{}
      },
      setCursorMode:mode=>this.setNativeCursorMode(mode)
    })===1;
    this.cameraX=camera.x;
    this.cameraY=camera.y;
    this.syncNativeBattlefieldCameraFields();
    if(this.edgeScrollDirection.value!==0)this.startNativeEdgeScroll();
    else this.stopNativeEdgeScroll();
    if(moved)this.requestDraw();
    return moved;
  }

  private startNativeEdgeScroll():void{
    if(this.edgeScrollInterval!==undefined)return;
    this.edgeScrollInterval=window.setInterval(()=>{
      if(!this.pointerInsideBattlefield){
        this.stopNativeEdgeScroll();
        return;
      }
      this.runNativeBattlefieldEdgeScroll();
      this.updateNativeBattlefieldHoverCell(
        this.pointerPixel.x,this.pointerPixel.y
      );
      this.updateHoveredUnitAt(
        this.pointerPixel.x,this.pointerPixel.y
      );
      this.onNativeSelectionFrame();
      this.requestDraw();
    },100);
  }

  private stopNativeEdgeScroll():void{
    if(this.edgeScrollInterval===undefined)return;
    window.clearInterval(this.edgeScrollInterval);
    this.edgeScrollInterval=undefined;
  }

  private commitNativeCameraCell(cellX:number,cellY:number):void{
    const camera=this.edgeScrollCamera;
    camera.x=this.cameraX;
    camera.y=this.cameraY;
    camera.width=BATTLEFIELD_VIEW_W;
    camera.height=BATTLEFIELD_VIEW_H;
    if(!nativeCameraSetPosition(camera,cellX,cellY,0))return;
    this.cameraX=camera.x;
    this.cameraY=camera.y;
    this.syncNativeBattlefieldCameraFields();
  }

  private refreshBattlefieldHoverAtCurrentPointer():void{
    if(!this.pointerInsideBattlefield)return;
    this.updateNativeBattlefieldHoverCell(
      this.pointerPixel.x,this.pointerPixel.y
    );
    this.updateHoveredUnitAt(
      this.pointerPixel.x,this.pointerPixel.y
    );
    this.onNativeSelectionFrame();
    this.setNativeCursorMode(this.edgeScrollDirection.value);
    this.draw();
  }

  private clearPointerHover():void{
    this.pointerInsideBattlefield=false;
    this.pointerPositionValid=false;
    this.stopNativeEdgeScroll();
    this.updateNativeBattlefieldHoverCell(-1,-1);
    this.effectSelectionSelectedIndex=0xffff;
    this.effectSelectionMarkerPointer=0;
    nativeHideNameTooltip(this.nameTooltipState,{showWindow:()=>{}});
    if(!this.hoveredUnit&&!this.hoveredTerrain)return;
    this.hoveredUnit=undefined;
    this.hoveredTerrain=undefined;
    this.onNativeSelectionFrame();
    this.requestDraw();
  }

  private requestDraw():void{
    if(this.nativePresentationDrawSuspended)return;
    if(this.drawScheduled)return;
    this.drawScheduled=true;
    requestAnimationFrame(()=>{
      this.drawScheduled=false;
      if(this.nativePresentationDrawSuspended)return;
      this.draw();
    });
  }

  private nativeShopRowAt(pixelX:number,pixelY:number):number|undefined{
    const view=this.shopView;
    if(!view)return undefined;
    const template=this.toolbarDialogTemplates.get(view.resourceId);
    if(!template)return undefined;
    const [windowWidth,windowHeight]=
      template.nativeWindowPixels??[606,380];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const list=template.controls.find(
      control=>control.id===1457
    )?.nativeRectPixels;
    if(!list)return undefined;
    const clientX=pixelX-originX-borderX;
    const clientY=pixelY-originY-borderY;
    const firstRow=list[1]+1+16;
    if(
      clientX<list[0]||clientX>=list[0]+list[2]
      ||clientY<firstRow||clientY>=list[1]+list[3]-1
    )return undefined;
    const localRow=Math.floor((clientY-firstRow)/16);
    const index=(view.scroll??0)+localRow;
    return index>=0&&index<view.rows.length?index:undefined;
  }

  private nativeShopComboHit(
    pixelX:number,pixelY:number
  ):{control:boolean;row?:number}|undefined{
    const view=this.shopView;
    if(!view||(view.resourceId!==327&&view.resourceId!==328))return undefined;
    const template=this.toolbarDialogTemplates.get(view.resourceId);
    const combo=template?.controls.find(control=>control.id===1098)
      ?.nativeRectPixels;
    if(!template||!combo)return undefined;
    const [windowWidth,windowHeight]=
      template.nativeWindowPixels??[606,380];
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const clientX=pixelX-Math.trunc((VIEW_W-windowWidth)/2)-borderX;
    const clientY=pixelY-Math.trunc((VIEW_H-windowHeight)/2)-borderY;
    if(
      clientX>=combo[0]&&clientX<combo[0]+combo[2]
      &&clientY>=combo[1]&&clientY<combo[1]+combo[3]
    )return {control:true};
    if(!this.shopComboOpen||!view.characters)return undefined;
    const listTop=combo[1]+combo[3];
    if(
      clientX<combo[0]||clientX>=combo[0]+combo[2]
      ||clientY<listTop||clientY>=listTop+5+view.characters.length*14+5
    )return undefined;
    const row=Math.floor((clientY-listTop-5)/14);
    return row>=0&&row<view.characters.length?{control:false,row}:undefined;
  }

  private nativeModalLoadPending():boolean{
    return this.unitInfoLoadPending
      ||this.partySetupLoadPending
      ||this.shopLoadPending
      ||this.itemMenuLoadPending
      ||this.strategyDetailLoadPending
      ||this.toolbarDialogLoadPending;
  }

  private handlePointerMove(event:PointerEvent):void{
    if(this.nativeModalLoadPending())return;
    if(this.actionMenuPlacement)return;
    if(this.dialogueView){
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.nativeBattleExitVisible){
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    this.setNativePointerButtons(event.buttons);
    this.setNativeEffectSelectionMouseAction(event.buttons);
    if(this.shopView){
      const rect=this.canvas.getBoundingClientRect();
      const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
      const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
      const comboHit=this.nativeShopComboHit(pixelX,pixelY);
      const comboHover=comboHit?.row;
      if(comboHover!==this.shopComboHover){
        this.shopComboHover=comboHover;
        this.draw();
      }
      const hover=this.shopComboOpen
        ?undefined:this.nativeShopRowAt(pixelX,pixelY);
      if(hover!==this.shopHoverRow){
        this.shopHoverRow=hover;
        this.draw();
      }
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.mainMenuView){
      const rect=this.canvas.getBoundingClientRect();
      const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
      const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
      const hover=this.nativeMainMenuControlAt(pixelX,pixelY);
      if(hover!==this.mainMenuHover){
        this.mainMenuHover=hover;
        this.draw();
      }
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.numericDialog||this.strategyDetailView){
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.compactConfirmDialog){
      this.setNativeCursorMode(10);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.partySetupView&&this.partySetupTemplate){
      this.setNativeCursorMode(0x0c);
      const rect=this.canvas.getBoundingClientRect();
      const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
      const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
      const template=this.partySetupTemplate;
      const [windowWidth,windowHeight]=template.nativeWindowPixels??[615,494];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      const placement=this.nativePartySetupLayoutRects();
      const area=placement?[
        placement.portraitFrame[0]+1,placement.portraitFrame[1]+1,
        NATIVE_PARTY_SETUP_LAYOUT.portraitWidth,
        NATIVE_PARTY_SETUP_LAYOUT.portraitHeight
      ] as const:undefined;
      const clientX=pixelX-originX-borderX;
      const clientY=pixelY-originY-borderY;
      if(this.partySetupSortPressed){
        this.partySetupView.onSortMove(
          area?clientX-area[0]:-1,area?clientY-area[1]:-1
        );
        this.clearToolbarTooltip();
        this.clearPointerHover();
        return;
      }
      this.partySetupView.onHover(
        area?clientX-area[0]:-1,area?clientY-area[1]:-1
      );
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.settingsView&&this.settingsTemplate){
      const rect=this.canvas.getBoundingClientRect();
      const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
      const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
      let changed=false;
      if(this.settingsControlPressed!==undefined){
        const inside=this.nativeSettingsToggleAt(pixelX,pixelY)
          ===this.settingsControlPressed;
        if(inside!==this.settingsControlPointerInside){
          this.settingsControlPointerInside=inside;
          changed=true;
        }
      }
      if(this.settingsButtonPressed!==undefined){
        const inside=this.nativeSettingsButtonAt(pixelX,pixelY)
          ===this.settingsButtonPressed;
        if(inside!==this.settingsButtonPointerInside){
          this.settingsButtonPointerInside=inside;
          changed=true;
        }
      }
      if(this.settingsView.dialogueDropdownOpen){
        const hover=this.nativeSettingsComboOptionAt(pixelX,pixelY);
        if(hover!==this.settingsComboHover){
          this.settingsComboHover=hover;
          changed=true;
        }
      }
      if(changed)this.draw();
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    if(this.settingsView||this.confirmView||this.toolbarDialog||this.unitInfoView){
      this.setNativeCursorMode(0x0c);
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
    this.pointerPixel={x:pixelX,y:pixelY};
    this.pointerPositionValid=true;
    this.pointerInsideBattlefield=true;
    this.tooltipCursorX=pixelX;
    this.tooltipCursorY=pixelY;
    this.tooltipButtons=event.buttons;
    if(this.setToolbarTooltip(pixelX,pixelY)){
      this.stopNativeEdgeScroll();
      this.setNativeCursorMode(0x0c);
      this.clearPointerHover();
      return;
    }
    this.clearToolbarTooltip();
    if(
      pixelX<BATTLEFIELD_X
      ||pixelX>=BATTLEFIELD_X+BATTLEFIELD_VIEW_W
      ||pixelY>=BATTLEFIELD_Y+BATTLEFIELD_VIEW_H
    ){
      this.pointerInsideBattlefield=false;
      this.stopNativeEdgeScroll();
      this.setNativeCursorMode(0x0c);
      this.clearPointerHover();
      return;
    }
    if(this.campaignMap){
      this.stopNativeEdgeScroll();
      this.updateNativeCampaignHover(pixelX,pixelY);
      return;
    }
    this.updateNativeBattlefieldHoverCell(pixelX,pixelY);
    this.runNativeBattlefieldEdgeScroll();
    this.updateNativeBattlefieldHoverCell(pixelX,pixelY);
    this.updateHoveredUnitAt(pixelX,pixelY);
    this.onNativeSelectionFrame();
  }

  private updateHoveredUnitAt(pixelX:number,pixelY:number):void{
    const hoverUnits=this.nativeBattleRenderOrder()
      .flatMap(({unit:candidate,recordIndex})=>candidate?[{
        slot:candidate.slot,
        name:this.nativeUnitName(candidate),
        anchorX:this.unitX(candidate)*TILE-this.cameraX,
        anchorY:TOP+this.unitY(candidate)*TILE-this.cameraY,
        status:0x8001,
        type:0x1000|(this.unitId(candidate)&0xfff),
        renderIndex:recordIndex
      }]:[]);
    this.hoverSelectionState.enabled=true;
    this.hoverSelectionState.lastIndex=hoverUnits.length;
    nativeSelectHoveredTerrain(
      hoverUnits,pixelX,pixelY,this.hoverSelectionState
    );
    const unit=this.hoverSelectionState.slot===0xffff
      ?undefined
      :this.state.units.find(
        candidate=>candidate.slot===this.hoverSelectionState.slot
      );
    const label=this.hoverSelectionState.name;
    const terrain=unit
      ?this.state.terrain[
        this.unitY(unit)*this.state.width+this.unitX(unit)
      ]??0xffff
      :0xffff;
    const terrainHover=unit===undefined
      ||this.hoverSelectionState.renderIndex===0xffff||label===''
      ?undefined:{
        slot:this.hoverSelectionState.slot,
        x:this.unitX(unit),y:this.unitY(unit),
        terrain,
        renderIndex:this.hoverSelectionState.renderIndex,
        label,
        anchorX:this.unitX(unit)*TILE-this.cameraX,
        anchorY:TOP+this.unitY(unit)*TILE-this.cameraY
      };
    this.setHoveredTerrain(terrainHover);
    this.setHoveredUnit(unit);
    // 0x429D71 stores the 0x42896A render-table index in DAT_00498078. The
    // actor slot is only the host lookup key for the hovered S00UnitView.
    const selectedIndex=unit
      ?this.hoverSelectionState.renderIndex&0xffff:0xffff;
    this.effectSelectionSelectedIndex=selectedIndex;
    const hoveredIdentity=unit?0x1000|(this.unitId(unit)&0xfff):0;
    this.effectSelectionMarkerPointer=unit
      ?this.nativeHoverMarkerPointer(hoveredIdentity):0;
    // 0x429D71 has already refreshed the scene-selection identity for this
    // pointer sample. Keep DAT_0049CEE4 in that same state before 0x429F30 so
    // a stationary hover keeps cursor mode zero; only a committed selection
    // change should expose the mode-one transient.
    this.effectSelectionPreviousIndex=selectedIndex;
    const textBytes=Array.from(label).reduce(
      (count,character)=>count+(character.charCodeAt(0)<0x80?1:2),0
    );
    const commonOffset=0x004b0770-this.state.memory.base;
    // 0x429908 calls 0x429D71 and 0x429F30 every pass. The common-word gate
    // belongs inside 0x429F30/0x460936; skipping the whole call leaves a stale
    // NamePut surface visible when the gate turns off.
    nativeRefreshEffectSelection429f30({
      selectedIndex,previousIndex:this.effectSelectionPreviousIndex,
      markerPointer:this.effectSelectionMarkerPointer,
      commonRecord:{bytes:this.state.memory.bytes.subarray(
        commonOffset,commonOffset+0x2a8
      )},
      tooltip:this.nameTooltipState
    },{
      ...this.nativeNameTooltipLayoutHost(textBytes),
      beginPresentationFrame:()=>{},endPresentationFrame:()=>{},
      setCursorMode:mode=>{
        this.setNativeCursorMode(mode);
        this.scheduleNativeCursorModeReapply(mode);
      },
      tooltipText:selection=>selection===selectedIndex?label:'',
      tooltipTextBytes:selection=>selection===selectedIndex?textBytes:0,
      tooltipAnchor:selection=>{
        const target=this.nativeBattleRenderSlots[selection]?.unit;
        return target?{
          x:this.unitX(target)*TILE-this.cameraX,
          y:TOP+this.unitY(target)*TILE-this.cameraY
        }:{x:0,y:0};
      },
      viewport:()=>({width:VIEW_W,height:VIEW_H})
    });
  }

  /**
   * Pointer hover can schedule a coalesced battlefield draw in the same event
   * turn. Reapply the native 0x429F30 mode after that draw so a modal/toolbar
   * default cannot overwrite the selection-specific mode. A newer pointer
   * frame invalidates older callbacks; otherwise a stale unit-hover mode can
   * briefly overwrite a newer empty-cell mode.
   */
  private scheduleNativeCursorModeReapply(mode:number):void{
    const generation=++this.nativeCursorModeReapplyGeneration;
    requestAnimationFrame(()=>{
      if(
        generation===this.nativeCursorModeReapplyGeneration
        &&this.pointerInsideBattlefield
      )this.setNativeCursorMode(mode);
    });
  }

  /**
   * Materialize the browser-equivalent 0x49CF68 slots, collect them through
   * 0x427E77 and apply the native 0x427C37 projection-order selection sort.
   * The render and hover paths must consume this same order; state.units is a
   * scenario view order and is not the native draw list.
   */
  private nativeBattleRenderOrder():NativeBattleRenderEntry[]{
    // 0x49CF68 is the mode-3 battle render table. Story/startup modes own
    // campaign PMAP objects and must not synthesize battle slots here.
    if(this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)!==3)return [];
    if(this.state.units.length>0x80){
      throw new RangeError('Native battle render table exceeds 0x80 slots');
    }
    const activeUnits=this.state.units.filter(unit=>
      this.nativeActorStatusClass(unit)!==3
      &&!this.unitHidden(unit)&&this.unitHp(unit)>0&&!this.hiddenUnits.has(unit)
    );
    const activeSet=new Set(activeUnits);
    for(const [unit,index] of this.nativeBattleRenderSlotByUnit){
      if(activeSet.has(unit))continue;
      const slot=this.nativeBattleRenderSlots[index];
      if(slot?.unit===unit)slot.unit=undefined;
      if(slot)nativeClearUiWord28(slot);
      this.nativeBattleRenderSlotByUnit.delete(unit);
    }
    for(const unit of activeUnits){
      let index=this.nativeBattleRenderSlotByUnit.get(unit);
      if(index===undefined){
        index=this.nativeBattleRenderSlots.findIndex(slot=>{
          if(slot.unit!==undefined)return false;
          const active=slot.bytes[0x28]!|(slot.bytes[0x29]!<<8);
          if((active&0x8000)===0)return false;
          const identity=slot.bytes[0x3a]!|(slot.bytes[0x3b]!<<8);
          return (identity&0xf000)===0x1000
            &&(identity&0x0fff)===(this.unitId(unit)&0xfff);
        });
        if(index<0){
          index=this.nativeBattleRenderSlots.findIndex(slot=>
            slot.unit===undefined
            &&((slot.bytes[0x28]!|(slot.bytes[0x29]!<<8))&0x8001)===0
          );
        }
        if(index<0)throw new RangeError('Native 0x49CF68 render table is full');
        this.nativeBattleRenderSlots[index]!.unit=unit;
        this.nativeBattleRenderSlotByUnit.set(unit,index);
      }
      const entry=this.nativeBattleRenderSlots[index]!;
      nativeUiSetWord04(entry,this.unitX(unit));
      nativeUiSetWord06(entry,this.unitY(unit));
      nativeUiSetWord08(entry,0);
      nativeUiSetWord1e(
        entry,this.unitX(unit)*TILE-this.cameraX,
        TOP+this.unitY(unit)*TILE-this.cameraY
      );
      nativeUiSetWord3a(entry,0x1000|(this.unitId(unit)&0xfff));
      nativeClearUiWord28(entry);
      nativeSetMaskedWord28(entry,0x8001,0xffff);
    }
    let projection=this.nativeBattleRenderProjection;
    if(!projection){
      projection=new Int16Array(10000);
      nativeBuildProjectionTable427b5c(projection);
      this.nativeBattleRenderProjection=projection;
    }
    const active={count:0,records:[] as number[]};
    nativeCollectRosterRecords427e77(active,{
      record:pointer=>{
        const index=(pointer-0x0049cf68)>>6;
        const entry=this.nativeBattleRenderSlots[index];
        if(!entry)throw new RangeError(
          'Native 0x49CF68 render pointer is outside the 0x80-slot table'
        );
        return entry;
      }
    });
    const records=active.records.map(pointer=>{
      const entry=this.nativeBattleRenderSlots[(pointer-0x0049cf68)>>6];
      if(!entry)throw new RangeError(
        'Native 0x49EFC0 render pointer is outside the 0x80-slot table'
      );
      return entry;
    });
    nativeSortEffectRecords427c37({records,projection});
    const ordered=records.map(record=>{
      const entry=record as NativeBattleRenderSlot;
      return {
        unit:entry.unit,recordIndex:entry.recordIndex,record:entry
      };
    });
    this.unsupportedNativeEffectRecords.clear();
    for(const entry of ordered){
      if(!entry.unit)this.unsupportedNativeEffectRecords.add(entry.recordIndex);
    }
    return ordered;
  }

  nativeUnsupportedEffectRecords(){
    return [...this.unsupportedNativeEffectRecords].map(recordIndex=>{
      const entry=this.nativeBattleRenderSlots[recordIndex];
      if(!entry)throw new RangeError(
        'Unsupported native effect record escaped the render table'
      );
      return {
        recordIndex,
        identity:entry.bytes[0x3a]!|(entry.bytes[0x3b]!<<8),
        x:entry.bytes[0x04]!|(entry.bytes[0x05]!<<8),
        y:entry.bytes[0x06]!|(entry.bytes[0x07]!<<8)
      };
    });
  }

  private setNativeCursorMode(mode:number):void{
    // Any explicit native cursor write invalidates older deferred hover
    // reapplications. Modal opening, battlefield exit and edge scrolling all
    // reach this setter directly.
    this.nativeCursorModeReapplyGeneration++;
    this.nativeCursor.setMode(mode);
  }

  private handleRightPointer(event:MouseEvent):void{
    if(this.nativeModalLoadPending())return;
    if(this.actionMenuPlacement)return;
    if(this.nativeBattleExitVisible)return;
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
    if(this.compactConfirmDialog){
      this.resolveNativeCompactConfirm(false);
      return;
    }
    if(this.numericDialog){
      this.cancelNativeNumericDialog();
      return;
    }
    if(this.mainMenuView)return;
    if(this.shopView){
      this.shopView.onClose();
      return;
    }
    if(this.strategyDetailView){
      this.strategyDetailView.onClose();
      return;
    }
    if(this.partySetupView){
      this.partySetupView.onCancel();
      return;
    }
    if(this.settingsView){
      this.settingsView.onCancel();
      this.hideNativeSettings();
      return;
    }
    if(this.confirmView){
      const onCancel=this.confirmView.onCancel;
      this.confirmView=undefined;
      this.draw();
      onCancel?.();
      return;
    }
    if(this.toolbarDialog){
      this.hideNativeToolbarDialog();
      return;
    }
    if(this.unitInfoView){
      this.unitInfoView.onClose();
      return;
    }
    if(
      pixelY<TOP
      ||pixelX<BATTLEFIELD_X
      ||pixelX>=BATTLEFIELD_X+BATTLEFIELD_VIEW_W
      ||pixelY>=BATTLEFIELD_Y+BATTLEFIELD_VIEW_H
    ){
      this.onRightClick(-1,-1);
      return;
    }
    const x=Math.floor((pixelX+this.cameraX)/TILE);
    const y=Math.floor((pixelY-TOP+this.cameraY)/TILE);
    this.updateNativeBattlefieldHoverCell(pixelX,pixelY);
    this.updateHoveredUnitAt(pixelX,pixelY);
    this.onRightClick(x,y);
  }

  private nativeSettingsToggleAt(
    pixelX:number,pixelY:number
  ):number|undefined{
    const template=this.settingsTemplate;
    if(!template||!this.settingsView)return undefined;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,368];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const clientX=pixelX-originX-borderX;
    const clientY=pixelY-originY-borderY;
    const ids=[1036,1037,1038,1005,1006,1033,1043,1035,1040,1044,1034];
    for(const id of ids){
      const rect=template.controls.find(control=>control.id===id)
        ?.nativeRectPixels;
      if(
        rect&&clientX>=rect[0]&&clientX<rect[0]+rect[2]
        &&clientY>=rect[1]&&clientY<rect[1]+rect[3]
      )return id;
    }
    return undefined;
  }

  private nativeSettingsComboOptionAt(
    pixelX:number,pixelY:number
  ):number|undefined{
    const template=this.settingsTemplate;
    if(!template||!this.settingsView?.dialogueDropdownOpen)return undefined;
    const rect=template.controls.find(control=>control.id===1488)
      ?.nativeRectPixels;
    if(!rect)return undefined;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,368];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const clientX=pixelX-originX-borderX;
    const clientY=pixelY-originY-borderY;
    const [x,y,width,height]=rect;
    if(clientX<x||clientX>=x+width)return undefined;
    const relative=clientY-(y+height+1);
    if(relative<0||relative>=5*12)return undefined;
    return Math.trunc(relative/12);
  }

  private nativeSettingsButtonAt(
    pixelX:number,pixelY:number
  ):number|undefined{
    const template=this.settingsTemplate;
    if(!template||!this.settingsView)return undefined;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,368];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const clientX=pixelX-originX-borderX;
    const clientY=pixelY-originY-borderY;
    for(const id of [1,2]){
      const rect=template.controls.find(control=>control.id===id)
        ?.nativeRectPixels;
      if(
        rect&&clientX>=rect[0]&&clientX<rect[0]+rect[2]
        &&clientY>=rect[1]&&clientY<rect[1]+rect[3]
      )return id;
    }
    return undefined;
  }

  private completeNativeSettingsPointer(event:PointerEvent):boolean{
    if(
      this.settingsControlPressed===undefined
      &&this.settingsButtonPressed===undefined
    )return false;
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
    const pressed=this.settingsControlPressed;
    const pressedButton=this.settingsButtonPressed;
    const releasedOver=this.nativeSettingsToggleAt(pixelX,pixelY);
    const releasedButton=this.nativeSettingsButtonAt(pixelX,pixelY);
    this.settingsControlPressed=undefined;
    this.settingsButtonPressed=undefined;
    this.settingsButtonPointerInside=true;
    this.settingsControlPointerInside=true;
    const view=this.settingsView;
    if(view&&pressed!==undefined&&releasedOver===pressed){
      if(pressed===1036)this.settingsView={...view,music:!view.music};
      else if(pressed===1037)this.settingsView={...view,sound:!view.sound};
      else if(pressed===1038)this.settingsView={
        ...view,autoMaximize:!view.autoMaximize
      };
      else if(pressed===1005)this.settingsView={
        ...view,autoMinimap:!view.autoMinimap
      };
      else if(pressed===1006)this.settingsView={
        ...view,keepDialogueOpen:!view.keepDialogueOpen
      };
      else if(pressed===1033)this.settingsView={...view,messageSpeed:2};
      else if(pressed===1043)this.settingsView={...view,messageSpeed:1};
      else if(pressed===1035)this.settingsView={...view,messageSpeed:0};
      else if(pressed===1040)this.settingsView={...view,movementSpeed:2};
      else if(pressed===1044)this.settingsView={...view,movementSpeed:1};
      else if(pressed===1034)this.settingsView={...view,movementSpeed:0};
    }else if(
      view&&pressedButton!==undefined&&releasedButton===pressedButton
    ){
      if(pressedButton===1){
        view.onConfirm({
          sound:view.sound,music:view.music,
          movementSpeed:view.movementSpeed,messageSpeed:view.messageSpeed,
          autoMaximize:view.autoMaximize,autoMinimap:view.autoMinimap,
          keepDialogueOpen:view.keepDialogueOpen,
          dialoguePattern:view.dialoguePattern
        });
        this.hideNativeSettings();
      }else if(pressedButton===2){
        view.onCancel();
        this.hideNativeSettings();
      }
    }
    this.draw();
    return true;
  }

  private handlePointer(event:PointerEvent){
    if(this.nativeModalLoadPending()){
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    // 0x45BC05 opens resource 279 through the native modal dialog path. The
    // owning battle window is disabled while that dialog is present, so a
    // pointer press outside the menu cannot reach the battlefield.
    if(this.actionMenuPlacement){
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if(this.dialogueView){
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if(this.nativeBattleExitVisible){
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.setNativePointerButtons(event.buttons);
    this.setNativeEffectSelectionMouseAction(event.button===0?1:0);
    // Native 0x4260B2 records WM_RBUTTONDOWN before the later context-menu
    // command runs. Only the battlefield command itself is left-button-only.
    if(event.button!==0)return;
    if(this.pendingNativePreviewAdvance){
      this.pendingNativePreviewAdvance();
      return;
    }
    if(this.pendingStoryTextAdvance){
      this.pendingStoryTextAdvance();
      return;
    }
    if(this.nativeBattleHint){
      this.dismissNativeBattleHint();
      return;
    }
    if(this.pendingBattleTextAdvance){
      this.pendingBattleTextAdvance();
      return;
    }
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
    if(this.beginNativeDialogClosePointer(pixelX,pixelY))return;
    if(this.compactConfirmDialog){
      this.setNativeCursorMode(11);
      const template=this.toolbarDialogTemplates.get(346);
      if(!template)return;
      const [windowWidth,windowHeight]=template.nativeWindowPixels??[199,81];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      const hit=(id:number)=>{
        const item=template.controls.find(
          control=>control.id===id
        )?.nativeRectPixels;
        return Boolean(
          item&&pixelX>=originX+borderX+item[0]
          &&pixelX<originX+borderX+item[0]+item[2]
          &&pixelY>=originY+borderY+item[1]
          &&pixelY<originY+borderY+item[1]+item[3]
        );
      };
      if(hit(1))this.resolveNativeCompactConfirm(true);
      else if(hit(2))this.resolveNativeCompactConfirm(false);
      return;
    }
    if(this.numericDialog){
      const template=this.toolbarDialogTemplates.get(320);
      if(!template)return;
      const [windowWidth,windowHeight]=template.nativeWindowPixels??[226,119];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      if(this.nativeDialogCaptionCloseHit(
        template,originX,originY,pixelX,pixelY
      )){
        this.cancelNativeNumericDialog();
        return;
      }
      const hit=(id:number)=>{
        const rect=template.controls.find(
          control=>control.id===id
        )?.nativeRectPixels;
        return Boolean(
          rect&&pixelX>=originX+borderX+rect[0]
          &&pixelX<originX+borderX+rect[0]+rect[2]
          &&pixelY>=originY+borderY+rect[1]
          &&pixelY<originY+borderY+rect[1]+rect[3]
        );
      };
      if(hit(1)){
        this.acceptNativeNumericDialog();
        return;
      }
      if(hit(2)){
        this.cancelNativeNumericDialog();
        return;
      }
      if(hit(1438)){
        const rect=template.controls.find(
          control=>control.id===1438
        )!.nativeRectPixels!;
        const delta=pixelY<originY+borderY+rect[1]+rect[3]/2?1:-1;
        const value=this.numericDialog.value+delta;
        this.setNativeNumericDialogValue(
          value<this.numericDialog.min
            ?this.numericDialog.max
            :value>this.numericDialog.max?this.numericDialog.min:value
        );
        return;
      }
      if(hit(1437)||hit(1436))return;
      return;
    }
    if(this.strategyDetailView){
      const view=this.strategyDetailView;
      const template=this.toolbarDialogTemplates.get(285);
      if(!template)return;
      const [windowWidth,windowHeight]=
        template.nativeWindowPixels??[269,222];
      const originX=view.originX
        ??Math.trunc((VIEW_W-windowWidth)/2);
      const originY=view.originY
        ??Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      const confirm=template.controls.find(
        control=>control.id===2
      )?.nativeRectPixels;
      if(
        confirm
        &&pixelX>=originX+borderX+confirm[0]
        &&pixelX<originX+borderX+confirm[0]+confirm[2]
        &&pixelY>=originY+borderY+confirm[1]
        &&pixelY<originY+borderY+confirm[1]+confirm[3]
      ){
        view.onClose();
      }
      return;
    }
    if(this.shopView){
      const view=this.shopView;
      const template=this.toolbarDialogTemplates.get(view.resourceId);
      if(!template)return;
      const [windowWidth,windowHeight]=
        template.nativeWindowPixels??[606,380];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      if(this.nativeDialogCaptionCloseHit(
        template,originX,originY,pixelX,pixelY
      )){
        view.onClose();
        return;
      }
      const clientX=pixelX-originX-borderX;
      const clientY=pixelY-originY-borderY;
      const controls=new Map(
        template.controls.map(control=>[control.id,control])
      );
      const inside=(id:number)=>{
        const rect=controls.get(id)?.nativeRectPixels;
        return Boolean(
          rect&&clientX>=rect[0]&&clientX<rect[0]+rect[2]
          &&clientY>=rect[1]&&clientY<rect[1]+rect[3]
        );
      };
      const comboHit=this.nativeShopComboHit(pixelX,pixelY);
      if(comboHit?.control&&view.comboEnabled!==false){
        this.shopComboOpen=!this.shopComboOpen;
        this.shopComboHover=undefined;
        this.draw();
        return;
      }
      if(comboHit?.row!==undefined){
        view.onCharacterSelect?.(comboHit.row);
        this.shopComboOpen=false;
        this.shopComboHover=undefined;
        this.draw();
        return;
      }
      if(this.shopComboOpen){
        this.shopComboOpen=false;
        this.shopComboHover=undefined;
        this.draw();
        return;
      }
      if(inside(2)){
        view.onClose();
        return;
      }
      if(inside(1027)){
        if(view.canPrevious)view.onPrevious?.();
        return;
      }
      if(inside(1028)){
        if(view.canNext)view.onNext?.();
        return;
      }
      const index=this.nativeShopRowAt(pixelX,pixelY);
      if(index!==undefined){
        const selected=view.rows[index];
        if(selected){
          this.shopView={...view,selectedRow:index};
          view.onRow?.(selected,index);
          this.draw();
        }
      }
      return;
    }
    if(this.mainMenuView){
      this.mainMenuHover=this.nativeMainMenuControlAt(pixelX,pixelY);
      this.mainMenuPressed=this.mainMenuHover;
      this.draw();
      return;
    }
    if(this.partySetupView&&this.partySetupTemplate){
      const template=this.partySetupTemplate;
      const [windowWidth,windowHeight]=template.nativeWindowPixels??[615,494];
      const [clientWidth,clientHeight]=template.nativeClientPixels??[599,455];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      if(this.nativeDialogCaptionCloseHit(
        template,originX,originY,pixelX,pixelY
      )){
        this.partySetupView.onCancel();
        return;
      }
      const clientX=pixelX-originX-borderX;
      const clientY=pixelY-originY-borderY;
      const inside=(control:NativeDialogControl|undefined)=>{
        const r=control?.nativeRectPixels;
        return Boolean(
          r&&clientX>=r[0]&&clientX<r[0]+r[2]
          &&clientY>=r[1]&&clientY<r[1]+r[3]
        );
      };
      const controls=new Map(template.controls.map(control=>[control.id,control]));
      const placement=this.nativePartySetupLayoutRects();
      if(!placement)return;
      const roster:[number,number,number,number]=[
        placement.portraitFrame[0]+1,placement.portraitFrame[1]+1,
        NATIVE_PARTY_SETUP_LAYOUT.portraitWidth,
        NATIVE_PARTY_SETUP_LAYOUT.portraitHeight
      ];
      const selected:[number,number,number,number]=[
        placement.selectedFrame[0]+1,placement.selectedFrame[1]+1,
        NATIVE_PARTY_SETUP_LAYOUT.selectedWidth,
        NATIVE_PARTY_SETUP_LAYOUT.selectedHeight
      ];
      const insideRect=(r:[number,number,number,number])=>
        clientX>=r[0]&&clientX<r[0]+r[2]
        &&clientY>=r[1]&&clientY<r[1]+r[3];
      if(insideRect(roster)){
        const localX=clientX-roster[0];
        const localY=clientY-roster[1];
        if(NATIVE_PARTY_SETUP_SORT_RECTS.some(row=>
          localX>=row.left&&localX<row.right
          &&localY>=row.top&&localY<row.bottom
        )){
          this.partySetupView.onSortDown(localX,localY);
          this.partySetupSortPressed=true;
          return;
        }
      }
      if(insideRect(roster)){
        const r=roster;
        this.partySetupView.onCandidate(clientX-r[0],clientY-r[1]);
      }else if(insideRect(selected)){
        const r=selected;
        this.partySetupView.onSelected(clientX-r[0],clientY-r[1]);
      }else if(inside(controls.get(1))){
        if(nativePartySetupConfirmationEnabled(this.partySetupView.state)){
          this.partySetupView.onConfirm();
        }
      }else if(inside(controls.get(2))){
        this.partySetupView.onCancel();
      }
      return;
    }
    if(this.settingsView&&this.settingsTemplate){
      const template=this.settingsTemplate;
      const view=this.settingsView;
      const [windowWidth,windowHeight]=template.nativeWindowPixels??[261,368];
      const [clientWidth,clientHeight]=template.nativeClientPixels??[245,329];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(template);
      if(this.nativeDialogCaptionCloseHit(
        template,originX,originY,pixelX,pixelY
      )){
        view.onCancel();
        this.hideNativeSettings();
        return;
      }
      const clientX=pixelX-originX-borderX;
      const clientY=pixelY-originY-borderY;
      const controls=new Map(
        template.controls.map(control=>[control.id,control])
      );
      const inside=(id:number)=>{
        const rect=controls.get(id)?.nativeRectPixels;
        return Boolean(
          rect&&clientX>=rect[0]&&clientX<rect[0]+rect[2]
          &&clientY>=rect[1]&&clientY<rect[1]+rect[3]
        );
      };
      const patternRect=controls.get(1488)?.nativeRectPixels;
      if(view.dialogueDropdownOpen&&patternRect){
        const [x,y,width,height]=patternRect;
        for(let option=0;option<5;option++){
          const optionY=y+height+1+option*12;
          if(
            clientX>=x&&clientX<x+width
            &&clientY>=optionY&&clientY<optionY+12
          ){
            this.settingsView={
              ...view,dialoguePattern:option,dialogueDropdownOpen:false
            };
            this.settingsComboHover=undefined;
            this.draw();
            return;
          }
        }
        this.settingsView={...view,dialogueDropdownOpen:false};
        this.settingsComboHover=undefined;
        this.draw();
        return;
      }
      const settingsButton=this.nativeSettingsButtonAt(pixelX,pixelY);
      if(settingsButton!==undefined){
        this.settingsButtonPressed=settingsButton;
        this.settingsButtonPointerInside=true;
        this.draw();
        return;
      }
      const settingsToggle=this.nativeSettingsToggleAt(pixelX,pixelY);
      if(settingsToggle!==undefined){
        this.settingsControlPressed=settingsToggle;
        this.settingsControlPointerInside=true;
        this.draw();
        return;
      }
      if(inside(1488)){
        this.settingsView={...view,dialogueDropdownOpen:true};
        this.settingsComboHover=undefined;
        this.draw();
      }
      return;
    }
    if(this.confirmView){
      const layout=this.nativeConfirmLayout();
      if(layout){
        if(this.nativeDialogCaptionCloseHit(
          layout.template,layout.originX,layout.originY,pixelX,pixelY
        )){
          const onCancel=this.confirmView.onCancel;
          this.confirmView=undefined;
          this.draw();
          onCancel?.();
          return;
        }
        const acceptId=layout.resourceId===339?1:6;
        const cancelId=layout.resourceId===339?undefined:7;
        const hit=(id:number|undefined)=>{
          if(id===undefined)return false;
          const button=layout.buttons.find(candidate=>candidate.id===id);
          if(!button)return false;
          const x=layout.originX+layout.borderX+button.x;
          const y=layout.originY+layout.borderY+button.y;
          return pixelX>=x&&pixelX<x+button.width
            &&pixelY>=y&&pixelY<y+button.height;
        };
        if(hit(acceptId)){
          const onAccept=this.confirmView.onAccept;
          this.confirmView=undefined;
          this.draw();
          onAccept();
        }else if(hit(cancelId)){
          const onCancel=this.confirmView.onCancel;
          this.confirmView=undefined;
          this.draw();
          onCancel?.();
        }
      }
      return;
    }
    if(this.toolbarDialog){
      const template=this.toolbarDialogTemplates.get(this.toolbarDialog.templateId);
      if(template){
        let [windowWidth,windowHeight]=
          template.nativeWindowPixels??[474,260];
        let [clientWidth,clientHeight]=
          template.nativeClientPixels??[windowWidth,windowHeight];
        if(this.toolbarDialog.templateId===333
          &&this.toolbarDialog.treasureEntries){
          const catalog=this.nativeTreasureCatalogWindowMetrics(
            this.toolbarDialog.treasureEntries
          );
          windowWidth=catalog.width;
          windowHeight=catalog.height;
          clientWidth=catalog.clientWidth;
          clientHeight=catalog.clientHeight;
        }
        const originX=Math.trunc((VIEW_W-windowWidth)/2);
        const originY=Math.trunc((VIEW_H-windowHeight)/2);
        const [borderX,borderY]=this.nativeDialogClientOrigin(template);
        if(this.nativeDialogCaptionCloseHit(
          template,originX,originY,pixelX,pixelY
        )){
          this.hideNativeToolbarDialog();
          return;
        }
        if(
          this.toolbarDialog.templateId===186
          &&this.toolbarDialog.rosterGroupControls!==false
        ){
          const hitControl=(id:number)=>{
            const rect=template.controls.find(
              control=>control.id===id
            )?.nativeRectPixels;
            return Boolean(
              rect&&pixelX>=originX+borderX+rect[0]
              &&pixelX<originX+borderX+rect[0]+rect[2]
              &&pixelY>=originY+borderY+rect[1]
              &&pixelY<originY+borderY+rect[1]+rect[3]
            );
          };
          const selectGroup=(friendly:boolean)=>{
            const state:NativeRosterListState={
              runtimeModeThree:true,
              friendlyGroup:this.toolbarDialog!.rosterFriendly!==false,
              selectedRow:-1,
              rows:[]
            };
            nativeSelectRosterGroup(state,friendly,{
              playUpdateSound:()=>this.onNativeSound(0),
              clearListSelection:()=>{},
              refreshList:()=>{
                this.toolbarDialog={
                  ...this.toolbarDialog!,rosterFriendly:friendly,listScroll:0,
                  rosterSelectedRow:-1
                };
              }
            });
            this.draw();
          };
          for(const command of [1033,1043]){
            if(!hitControl(command))continue;
            nativeDispatchRosterDialogMessage(0x111,command,0,{
              initializeController:()=>false,
              controllerAvailable:()=>true,
              invokeController:()=>false,
              clearController:()=>{},
              endDialog:()=>this.hideNativeToolbarDialog(),
              selectGroup
            });
            return;
          }
          const list=template.controls.find(
            control=>control.id===1026
          )?.nativeRectPixels??[8,4,758,287];
          const headerLeft=originX+borderX+list[0];
          const headerTop=originY+borderY+list[1]+2;
          if(
            pixelY>=headerTop&&pixelY<headerTop+16
            &&pixelX>=headerLeft&&pixelX<headerLeft+list[2]-2
          ){
            const widths=this.nativeRosterColumnWidths(template,list[2]);
            let column=0;
            let right=headerLeft;
            while(column<widths.length){
              right+=widths[column]!;
              if(pixelX<right)break;
              column++;
            }
            if(column<widths.length&&this.toolbarDialog.rosterRows){
              this.toolbarDialog={
                ...this.toolbarDialog,
                rosterRows:[...this.toolbarDialog.rosterRows].sort(
                  (first,second)=>
                    nativeCompareRosterRows(first,second,column)
                ),
                rosterSortColumn:column,
                listScroll:0,rosterSelectedRow:-1
              };
              this.draw();
            }
            return;
          }
        }
        const listRows=this.toolbarDialog.templateId===186
          ?this.nativeRosterRowsForDialog(this.toolbarDialog)
          :this.toolbarDialog.templateId===325
            ?this.toolbarDialog.itemViews?.[
              (this.toolbarDialog.itemTab??0)===0?'weapons':'items'
            ]
            :this.toolbarDialog.templateId===335
              ?this.toolbarDialog.terrainRows
              :undefined;
        if(listRows){
          const list=template.controls.find(control=>
            control.id===1457||control.id===1026||control.id===1027
          )?.nativeRectPixels;
          const listRect=list??(
            this.toolbarDialog.templateId===335
              ?[16,32,760,405]
              :this.toolbarDialog.templateId===325
                ?[4,28,614,324]
                :[8,4,758,287]
          );
          const scrollbarX=originX+borderX+listRect[0]+listRect[2]-17;
          const listTop=originY+borderY+listRect[1]+1+16;
          const listBottom=listTop+listRect[3]-2-16;
          if(
            pixelX>=scrollbarX&&pixelX<scrollbarX+16
            &&pixelY>=listTop&&pixelY<listBottom
          ){
            const rowHeight=this.toolbarDialog.templateId===335?48:16;
            const visible=Math.max(
              1,Math.floor((listRect[3]-2-16)/rowHeight)
            );
            const maximum=Math.max(0,listRows.length-visible);
            const scroll=this.toolbarDialog.listScroll??0;
            const delta=pixelY<listTop+16?-1
              :pixelY>=listBottom-16?1
                :pixelY<(listTop+listBottom)/2?-visible:visible;
            const next=Math.max(0,Math.min(maximum,scroll+delta));
            if(next!==scroll){
              this.toolbarDialog={
                ...this.toolbarDialog,listScroll:next
              };
              this.draw();
            }
            return;
          }
          if(
            (
              this.toolbarDialog.templateId===186
              ||this.toolbarDialog.templateId===325
            )
            &&pixelX>=originX+borderX+listRect[0]
            &&pixelX<scrollbarX
            &&pixelY>=listTop&&pixelY<listBottom
          ){
            const visible=Math.floor(
              (listRect[3]-2-16)/16
            );
            const row=Math.floor((pixelY-listTop)/16);
            const index=(this.toolbarDialog.listScroll??0)+row;
            if(
              row>=0&&row<visible&&index>=0&&index<listRows.length
              &&index!==(this.toolbarDialog.templateId===186
                ?this.toolbarDialog.rosterSelectedRow
                :this.toolbarDialog.itemSelectedRow)
            ){
              this.toolbarDialog=this.toolbarDialog.templateId===186
                ?{...this.toolbarDialog,rosterSelectedRow:index}
                :{...this.toolbarDialog,itemSelectedRow:index};
              this.draw();
            }
            if(row>=0&&row<visible)return;
          }
        }
        if(this.toolbarDialog.templateId===333&&this.toolbarDialog.treasureEntries){
          if(this.toolbarDialog.treasureSelectedItemId!==undefined){
            const detail=this.toolbarDialogTemplates.get(167);
            const confirm=detail?.controls.find(
              control=>control.id===2
            )?.nativeRectPixels;
            if(detail&&confirm){
              const [detailWindowWidth,detailWindowHeight]=
                detail.nativeWindowPixels??[308,224];
              const [detailClientWidth,detailClientHeight]=
                detail.nativeClientPixels??[302,218];
              const detailOriginX=Math.trunc(
                (VIEW_W-detailWindowWidth)/2
              );
              const detailOriginY=Math.trunc(
                (VIEW_H-detailWindowHeight)/2
              );
              const detailBorderX=Math.trunc(
                (detailWindowWidth-detailClientWidth)/2
              );
              const detailBorderY=Math.trunc(
                (detailWindowHeight-detailClientHeight)/2
              );
              const x=detailOriginX+detailBorderX+confirm[0];
              const y=detailOriginY+detailBorderY+confirm[1];
              if(
                pixelX>=x&&pixelX<x+confirm[2]
                &&pixelY>=y&&pixelY<y+confirm[3]
              ){
                this.toolbarDialog={
                  ...this.toolbarDialog,treasureSelectedItemId:undefined
                };
                this.draw();
              }
            }
            return;
          }
          const columns=this.toolbarDialog.treasureGridColumns
            ??NATIVE_TREASURE_COLUMNS;
          const visibleRows=this.toolbarDialog.treasureGridVisibleRows
            ??NATIVE_TREASURE_VISIBLE_ROWS;
          const gridLeft=originX+borderX;
          const gridTop=originY+borderY;
          const gridWidth=clientWidth;
          const gridHeight=clientHeight;
          const cardTemplate=this.toolbarDialogTemplates.get(334);
          const [cardWidth,cardHeight]=
            cardTemplate?.nativeWindowPixels??[
              Math.trunc(gridWidth/columns),
              Math.trunc(gridHeight/visibleRows)
            ];
          const scrollbarLeft=gridLeft+gridWidth;
          if(
            pixelX>=scrollbarLeft&&pixelX<scrollbarLeft+16
            &&pixelY>=gridTop&&pixelY<gridTop+gridHeight
          ){
            const totalRows=Math.trunc(
              (NATIVE_TREASURE_ENTRY_COUNT-1)/columns
            )+1;
            const maximum=Math.max(0,totalRows-visibleRows);
            const current=this.toolbarDialog.treasurePage??0;
            const trackTop=gridTop+16;
            const trackHeight=gridHeight-32;
            const thumbHeight=Math.max(
              16,Math.trunc(trackHeight*visibleRows/totalRows)
            );
            const thumbTop=trackTop+Math.trunc(
              maximum===0?0:
                (trackHeight-thumbHeight)*current/maximum
            );
            let command=0;
            let thumbValue=current;
            if(pixelY<trackTop)command=0;
            else if(pixelY>=trackTop+trackHeight)command=1;
            else if(
              pixelY>=thumbTop&&pixelY<thumbTop+thumbHeight
            ){
              command=5;
              const travel=Math.max(1,trackHeight-thumbHeight);
              thumbValue=Math.max(
                0,Math.min(
                  maximum,
                  Math.round(
                    (pixelY-trackTop-thumbHeight/2)
                    *maximum/travel
                  )
                )
              );
            }else if(pixelY<thumbTop)command=2;
            else command=3;
            let page=current;
            const scrollState:NativeTreasureScrollState={
              window:'treasure-grid',columns,rows:visibleRows
            };
            nativeTreasureScrollCommand470df3(
              scrollState,command,thumbValue,{
                windowRect:()=>({
                  left:0,top:0,right:gridWidth+16,bottom:gridHeight
                }),
                clientRect:()=>({
                  left:0,top:0,right:gridWidth,bottom:gridHeight
                }),
                cellSize:()=>({width:cardWidth,height:cardHeight}),
                scrollRange:()=>({minimum:0,maximum:totalRows-1}),
                scrollPosition:()=>page,
                scrollWindow:()=>{},
                invalidateRect:()=>{},
                setScrollPosition:(_window,position)=>page=position,
                setScrollTo:position=>page=position
              }
            );
            if(page!==current){
              this.toolbarDialog={
                ...this.toolbarDialog,treasurePage:page
              };
              this.draw();
            }
            return;
          }
          if(
            pixelX>=gridLeft&&pixelX<gridLeft+cardWidth*columns
            &&pixelY>=gridTop&&pixelY<gridTop+cardHeight*visibleRows
          ){
            const column=Math.trunc((pixelX-gridLeft)/cardWidth);
            const row=Math.trunc((pixelY-gridTop)/cardHeight);
            const index=(this.toolbarDialog.treasurePage??0)
              *columns+row*columns+column;
            const entry=this.toolbarDialog.treasureEntries[index];
            if(entry){
              this.toolbarDialog={
                ...this.toolbarDialog,treasureSelectedItemId:entry.itemId
              };
              this.draw();
            }
            return;
          }
        }
        if(this.toolbarDialog.templateId===325&&this.toolbarDialog.itemViews){
          for(let index=0;index<2;index++){
            const rect=this.nativeItemTabRects(template)[index]!.rect;
            const x=originX+borderX+rect[0];
            const y=originY+borderY+rect[1];
            if(
              pixelX>=x&&pixelX<x+rect[2]
              &&pixelY>=y&&pixelY<y+rect[3]
            ){
              this.toolbarDialog={
                ...this.toolbarDialog,itemTab:index as 0|1,listScroll:0,
                itemSelectedRow:-1
              };
              this.draw();
              return;
            }
          }
        }
        const cancel=this.toolbarDialog.templateId===333
          ?this.nativeTreasureControlRects().get(2)
          :template.controls.find(control=>control.id===2)?.nativeRectPixels;
        if(
          this.toolbarDialog.templateId===345
          ||(cancel&&pixelX>=originX+borderX+cancel[0]
            &&pixelX<originX+borderX+cancel[0]+cancel[2]
            &&pixelY>=originY+borderY+cancel[1]
            &&pixelY<originY+borderY+cancel[1]+cancel[3])
        ){
          this.hideNativeToolbarDialog();
        }
      }
      return;
    }
    if(this.unitInfoView&&this.unitInfoTemplate){
      const [windowWidth,windowHeight]=this.unitInfoTemplate.nativeWindowPixels??[285,340];
      const [clientWidth,clientHeight]=this.unitInfoTemplate.nativeClientPixels??[279,311];
      const originX=Math.trunc((VIEW_W-windowWidth)/2);
      const originY=Math.trunc((VIEW_H-windowHeight)/2);
      const [borderX,borderY]=this.nativeDialogClientOrigin(this.unitInfoTemplate);
      if(this.nativeDialogCaptionCloseHit(
        this.unitInfoTemplate,originX,originY,pixelX,pixelY
      )){
        this.unitInfoView.onClose();
        return;
      }
      const clientX=pixelX-originX-borderX;
      const clientY=pixelY-originY-borderY;
      const controls=new Map(
        this.unitInfoTemplate.controls.map(control=>[control.id,control])
      );
      const inside=(id:number)=>{
        const r=controls.get(id)?.nativeRectPixels;
        return Boolean(
          r&&clientX>=r[0]&&clientX<r[0]+r[2]
          &&clientY>=r[1]&&clientY<r[1]+r[3]
        );
      };
      if(inside(1027)){
        if(this.unitInfoView.canPrevious)this.unitInfoView.onPrevious();
        return;
      }
      if(inside(1028)){
        if(this.unitInfoView.canNext)this.unitInfoView.onNext();
        return;
      }
      if(inside(2)){
        this.unitInfoView.onClose();
        return;
      }
      if(this.unitInfoTab===2){
        const list=this.nativeUnitInfoPageListBounds(200);
        if(list){
          const visible=Math.max(
            1,Math.floor((list.height-2-16)/list.rowHeight)
          );
          const maximum=Math.max(
            0,this.unitInfoView.strategies.length-visible
          );
          const scrollbarX=list.left+list.width-17;
          const listTop=list.top+1+16;
          const listBottom=listTop+list.height-2-16;
          if(
            maximum>0&&pixelX>=scrollbarX&&pixelX<scrollbarX+16
            &&pixelY>=listTop&&pixelY<listBottom
          ){
            const current=this.unitInfoPageScroll.get(200)??0;
            const delta=pixelY<listTop+16?-1
              :pixelY>=listBottom-16?1
                :pixelY<(listTop+listBottom)/2?-visible:visible;
            const next=Math.max(0,Math.min(maximum,current+delta));
            if(next!==current)this.unitInfoPageScroll.set(200,next);
            this.draw();
            return;
          }
        }
      }
      const tabRect=controls.get(1029)?.nativeRectPixels??[125,5,150,273];
      const tabX=originX+borderX+tabRect[0];
      const tabY=originY+borderY+tabRect[1];
      const tab=this.nativeUnitInfoTabRects(this.unitInfoTemplate)
        .findIndex(rect=>
          pixelX>=tabX+rect.x&&pixelX<tabX+rect.x+rect.width
          &&pixelY>=tabY+rect.y&&pixelY<tabY+rect.y+rect.height
        );
      if(tab>=0){
        this.unitInfoTab=tab;
        this.draw();
      }
      return;
    }
    const floating=this.nativeFloatingCommandAt(pixelX,pixelY);
    if(floating!==undefined){
      this.onFloatingCommand(floating);
      return;
    }
    const command=this.toolbarCommandAt(pixelX,pixelY);
    if(
      command!==undefined&&this.nativeToolbarCommandEnabled(command)
    ){
      this.onCommand(command);
      return;
    }
    if(pixelY<TOP)return;
    if(
      pixelX<BATTLEFIELD_X
      ||pixelX>=BATTLEFIELD_X+BATTLEFIELD_VIEW_W
      ||pixelY>=BATTLEFIELD_Y+BATTLEFIELD_VIEW_H
    )return;
    if(this.campaignMap){
      const target=this.updateNativeCampaignHover(pixelX,pixelY);
      if(target){
        this.onCampaignObject(target.index,target.identity);
        return;
      }
    }
    const x=Math.floor((pixelX+this.cameraX)/TILE);
    const y=Math.floor((pixelY-TOP+this.cameraY)/TILE);
    this.updateNativeBattlefieldHoverCell(pixelX,pixelY);
    this.updateHoveredUnitAt(pixelX,pixelY);
    this.onNativeSelectionFrame();
    this.onTile(x,y,this.nativeHoveredUnitSlotAtCell(x,y));
  }

  /**
   * Native campaign-object pointer frame. 0x429D71 resolves the backwards
   * object hit and effect-table index, then 0x429F30 owns NamePut and cursor
   * mode. Keep this path separate from battle-cell hover: campaign maps have
   * no movable battlefield viewport and must not synthesize unit hover.
   */
  private updateNativeCampaignHover(pixelX:number,pixelY:number):
    NativeCampaignObjectResult['records'][number]|undefined{
    const records=this.campaignObjectInfo?.records;
    const effectTable=this.nativeBattleEffectTable;
    if(!records?.length||!effectTable){
      this.effectSelectionSelectedIndex=0xffff;
      this.effectSelectionMarkerPointer=0;
      this.hoveredTerrain=undefined;
      this.hoveredUnit=undefined;
      nativeHideNameTooltip(this.nameTooltipState,{showWindow:()=>{}});
      this.setNativeCursorMode(0);
      this.requestDraw();
      return undefined;
    }
    const units=records.map(record=>({
      slot:record.index,
      name:this.nativeCampaignObjectName(record.identity),
      anchorX:record.screenX,
      anchorY:record.screenY,
      status:0x8001,
      type:record.identity,
      renderIndex:record.index
    }));
    const selection:NativeHoverSelectionState={
      enabled:true,lastIndex:units.length,slot:0xffff,name:'',renderIndex:0xffff
    };
    nativeSelectHoveredTerrain(units,pixelX,pixelY,selection);
    const target=selection.renderIndex===0xffff
      ?undefined:records.find(record=>record.index===selection.renderIndex);
    this.effectSelectionSelectedIndex=target?.index??0xffff;
    this.effectSelectionMarkerPointer=target
      ?this.nativeHoverMarkerPointer(target.identity):0;
    this.hoveredTerrain=undefined;
    this.hoveredUnit=undefined;
    const label=target?selection.name:'';
    const textBytes=Array.from(label).reduce(
      (count,character)=>count+(character.charCodeAt(0)<0x80?1:2),0
    );
    nativeRefreshEffectSelection429f30({
      selectedIndex:this.effectSelectionSelectedIndex,
      previousIndex:this.effectSelectionPreviousIndex,
      markerPointer:this.effectSelectionMarkerPointer,
      commonRecord:{bytes:this.state.memory.bytes.subarray(
        NATIVE_COMMON_RECORD_BASE-this.state.memory.base,
        NATIVE_COMMON_RECORD_BASE-this.state.memory.base+0x2a8
      )},
      tooltip:this.nameTooltipState
    },{
      ...this.nativeNameTooltipLayoutHost(textBytes),
      beginPresentationFrame:()=>{},endPresentationFrame:()=>{},
      setCursorMode:mode=>this.setNativeCursorMode(mode),
      tooltipText:selectionIndex=>selectionIndex===target?.index?label:'',
      tooltipTextBytes:selectionIndex=>selectionIndex===target?.index
        ?textBytes:0,
      tooltipAnchor:selectionIndex=>{
        const record=selectionIndex===target?.index?target:undefined;
        return record
          ?{x:record.screenX,y:record.screenY}
          :{x:0,y:0};
      },
      viewport:()=>({width:VIEW_W,height:VIEW_H})
    });
    this.requestDraw();
    return target;
  }

  private nativeUnitName(unit:S00UnitView):string{
    const unitId=this.unitId(unit);
    if(unitId>=0x200)return '';
    const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
    const offset=address-this.state.memory.base;
    if(offset<0||offset+NATIVE_CHARACTER_SIZE>this.state.memory.bytes.length){
      return '';
    }
    // Hover bookkeeping asks for display strings for every renderable actor.
    // 0x407757 has a visible side effect (+0x37), so formatting the live
    // record here would cache names that the native hover path has not
    // formatted. Format a temporary record and leave runtime state intact.
    return new TextDecoder('gbk').decode(nativeFormatUnitName({
      bytes:this.state.memory.bytes.slice(
        offset,offset+NATIVE_CHARACTER_SIZE
      )
    }));
  }

  private nativeCampaignObjectName(identity:number):string{
    if((identity&0xf000)!==0x1000)return '';
    const unit=identity&0x0fff;
    if(unit>=0x200)return '';
    const address=NATIVE_CHARACTER_BASE+unit*NATIVE_CHARACTER_SIZE;
    const offset=address-this.state.memory.base;
    if(offset<0||offset+NATIVE_CHARACTER_SIZE>this.state.memory.bytes.length){
      return '';
    }
    // This is a hover-only lookup. The native formatter's +0x37 write is not
    // part of the campaign-object hit scan and must not leak into the next
    // battle's character table.
    return new TextDecoder('gbk').decode(nativeFormatUnitName({
      bytes:this.state.memory.bytes.slice(
        offset,offset+NATIVE_CHARACTER_SIZE
      )
    }));
  }

  /**
   * 0x429D71 stores the 0x426923 EAX result in DAT_004A1108. Character
   * identities format and return record+0x37; generic identities return the
   * 0x42AAD0(0x4A1100) pointer. 0x40BE60 returns null above character 0x1FF,
   * which remains an explicit unsupported pointer boundary in the Web host.
   */
  private nativeHoverMarkerPointer(identity:number):number{
    if((identity&0xf000)===0x1000&&(identity&0x0fff)>=0x200)return 0;
    return nativeDispatchResourceIndex426923(identity,{
      characterRecord:pointer=>{
        const offset=pointer-this.state.memory.base;
        if(offset<0||offset+NATIVE_CHARACTER_SIZE>this.state.memory.bytes.length){
          throw new RangeError(`Native character pointer 0x${pointer.toString(16)} is outside memory`);
        }
        return {bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      }
    });
  }

  nativeCampaignEffectSelectionState(){
    return {
      selectedIndex:this.effectSelectionSelectedIndex,
      previousIndex:this.effectSelectionPreviousIndex,
      markerPointer:this.effectSelectionMarkerPointer,
      tooltip:{...this.nameTooltipState}
    };
  }

  nativeEffectSelectionLoopState(){
    return this.effectSelectionLoopTrace
      ?{...this.effectSelectionLoopTrace,calls:[...this.effectSelectionLoopTrace.calls]}
      :undefined;
  }

  private handleDoubleClick(event:MouseEvent):void{
    if(this.nativeModalLoadPending())return;
    if(this.actionMenuPlacement)return;
    if(this.shopView||this.strategyDetailView)return;
    const dialog=this.toolbarDialog;
    const template=dialog&&this.toolbarDialogTemplates.get(dialog.templateId);
    if(dialog?.templateId!==186||!template||!dialog.onRosterUnit)return;
    const rows=this.nativeRosterRowsForDialog(dialog);
    if(!rows)return;
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[597,305];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[581,266];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const list=template.controls.find(
      control=>control.id===1026
    )?.nativeRectPixels??[6,3,569,230];
    const listLeft=originX+borderX+list[0];
    const firstRow=originY+borderY+list[1]+1+16;
    const visibleRows=Math.floor((list[3]-18)/16);
    const row=Math.floor((pixelY-firstRow)/16);
    if(
      pixelX<listLeft||pixelX>=listLeft+list[2]-17
      ||row<0||row>=visibleRows
    )return;
    const index=(dialog.listScroll??0)+row;
    const target=rows[index];
    if(target)nativeActivateRosterRow(index,{
      rowRecord:rowIndex=>{
        const record=rows[rowIndex];
        return record?{unitId:record.unitId}:undefined;
      },
      openUnitInfo:unitId=>dialog.onRosterUnit!(unitId),
      mapControllerActive:false,
      selectBattleUnit:()=>{},
      activateMainWindow:()=>{}
    });
  }

  private toolbarCommandAt(x:number,y:number):number|undefined{
    const definition=this.activeBattleToolbar();
    if(!this.hudBattleActive||y<2||y>=definition.height+8){
      return undefined;
    }
    const compact=this.hudCompactToolbar&&!this.hudStoryHeaderLabels;
    x-=compact?TOOLBAR_LEFT:0;
    let relative=0;
    for(const button of definition.buttons){
      if(button.separator){
        relative+=TOOLBAR_SEPARATOR_ADVANCE;
        continue;
      }
      const advance=TOOLBAR_BUTTON_ADVANCE;
      if(x>=relative&&x<relative+advance)return button.commandId;
      relative+=advance;
    }
    return undefined;
  }

  private drawUnitAt(
    unit:S00UnitView,pixelX:number,pixelY:number,frame:number,flip:boolean
  ){
    // Keep the interpolated path sample in the owner surface state. Timers and
    // nested native callbacks may invoke draw() before the next one-tick path
    // sample; without this pose they repaint the actor at its last committed
    // grid cell and produce a one-frame snap/flicker.
    this.nativeUnitPresentationPoses.set(unit,{pixelX,pixelY,frame,flip});
    this.draw();
  }

  private nativeEffectRecordSurface(entry:NativeBattleRenderEntry):{
    surface:Uint8Array;surfaceWidth:number;x:number;y:number;
    width:number;height:number;
  }|undefined{
    const binding=this.nativeEffectObjectBinding;
    const pmap=this.nativeBattlePmapBytes;
    if(!pmap)return undefined;
    const descriptor=binding?.records.find(
      row=>row.index===entry.recordIndex
    );
    const sourcePointer=descriptor?.sourcePointer
      ??new DataView(
        entry.record.bytes.buffer,entry.record.bytes.byteOffset,
        entry.record.bytes.byteLength
      ).getInt32(0x10,true);
    const resource=(descriptor
      ?binding?.resources.get(sourcePointer)
      :undefined)??this.nativeRuntimeEffectResources.get(sourcePointer);
    this.nativeEffectSurfaceTrace={
      recordIndex:entry.recordIndex,hasPmap:Boolean(pmap),
      sourcePointer,resourceLength:resource?.length??0,
      width:0,height:0,x:0,y:0
    };
    if(!resource)return undefined;
    const surfaceWidth=VIEW_W,surfaceHeight=VIEW_H;
    const surface=new Uint8Array(surfaceWidth*surfaceHeight);
    const drawModes=[7],drawValues=[4];
    const dirty={
      x:[0],y:[0],width:[0],height:[0]
    };
    const drawing:NativeSurfaceDrawState={
      currentSurface:0,deferred:false,
      surfaceWidth:[surfaceWidth],surfaceHeight:[surfaceHeight],
      dirty,drawModes,drawMasks:[0],drawValues,
      drawParametersA:[0],drawParametersB:[0]
    };
    const blit={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:surfaceWidth-1,bottom:surfaceHeight-1}],
      drawModes,drawValues,strides:[surfaceWidth]
    };
    const graphics={
      count:1,current:0,handles:[0],
      width:[surfaceWidth],height:[surfaceHeight],flip:[0],bases:[0],
      baseAddress:0
    };
    const projection=this.nativeBattleRenderProjection
      ??new Int16Array(10000);
    if(!this.nativeBattleRenderProjection){
      nativeBuildProjectionTable427b5c(projection);
      this.nativeBattleRenderProjection=projection;
    }
    nativeDrawBattleActors427a94(
      {count:1,records:[entry.recordIndex]},
      {graphics,drawing,blit},projection,{
        originX:Math.trunc(this.cameraX/TILE),
        originY:Math.trunc(this.cameraY/TILE)
      },{
        allocate:()=>0,
        dimension:(kind:number)=>
          kind===2?this.state.width:kind===4?this.state.height:
          kind===6?1:kind===8?new DataView(
            pmap.buffer,pmap.byteOffset,pmap.byteLength
          ).getUint16(8,true):0,
        mapWord:(pointer:number)=>new DataView(
          pmap.buffer,pmap.byteOffset,pmap.byteLength
        ).getUint16(
          Math.max(0,Math.min(pmap.length-2,pointer)),true
        ),
        lockSurface:()=>0,
        record:()=>entry.record,
        source:(offset:number)=>resource.subarray(offset-sourcePointer),
        surfaceBytes:()=>surface,
        surfaceOffset:(_index,x,y)=>y*surfaceWidth+x,
        flush:(_index,x,y,width,height)=>{
          dirty.x[0]=x;dirty.y[0]=y;
          dirty.width[0]=width;dirty.height[0]=height;
        }
      }
    );
    const width=dirty.width[0]!,height=dirty.height[0]!;
    this.nativeEffectSurfaceTrace={
      recordIndex:entry.recordIndex,hasPmap:true,sourcePointer,
      resourceLength:resource.length,width,height,
      x:dirty.x[0]??0,y:dirty.y[0]??0
    };
    if(!width||!height)return undefined;
    return {
      surface,surfaceWidth,x:dirty.x[0]!,y:dirty.y[0]!,width,height
    };
  }

  nativeEffectSurfaceState(){
    return this.nativeEffectSurfaceTrace
      ?{...this.nativeEffectSurfaceTrace}:undefined;
  }

  private drawNativeEffectRecord(entry:NativeBattleRenderEntry):boolean{
    const binding=this.nativeEffectObjectBinding;
    const palette=this.scenePalette;
    const pmap=this.nativeBattlePmapBytes;
    if(!palette||!pmap)return false;
    const descriptor=binding?.records.find(
      row=>row.index===entry.recordIndex
    );
    const sourcePointer=descriptor?.sourcePointer
      ??new DataView(
        entry.record.bytes.buffer,entry.record.bytes.byteOffset,
        entry.record.bytes.byteLength
      ).getInt32(0x10,true);
    const resource=(descriptor
      ?binding?.resources.get(sourcePointer)
      :undefined)??this.nativeRuntimeEffectResources.get(sourcePointer);
    if(!resource)return false;
    const surfaceWidth=VIEW_W,surfaceHeight=VIEW_H;
    const surface=new Uint8Array(surfaceWidth*surfaceHeight);
    const drawModes=[7],drawValues=[4];
    const dirty={x:[0],y:[0],width:[0],height:[0]};
    const drawing:NativeSurfaceDrawState={
      currentSurface:0,deferred:false,
      surfaceWidth:[surfaceWidth],surfaceHeight:[surfaceHeight],
      dirty,drawModes,drawMasks:[0],drawValues,
      drawParametersA:[0],drawParametersB:[0]
    };
    const blit={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:surfaceWidth-1,bottom:surfaceHeight-1}],
      drawModes,drawValues,strides:[surfaceWidth]
    };
    const graphics={
      count:1,current:0,handles:[0],
      width:[surfaceWidth],height:[surfaceHeight],flip:[0],bases:[0],
      baseAddress:0
    };
    const projection=this.nativeBattleRenderProjection
      ??new Int16Array(10000);
    if(!this.nativeBattleRenderProjection){
      nativeBuildProjectionTable427b5c(projection);
      this.nativeBattleRenderProjection=projection;
    }
    nativeDrawBattleActors427a94(
      {count:1,records:[entry.recordIndex]},
      {graphics,drawing,blit},projection,{
        originX:Math.trunc(this.cameraX/TILE),
        originY:Math.trunc(this.cameraY/TILE)
      },{
        allocate:()=>0,
        dimension:(kind:number)=>
          kind===2?this.state.width:kind===4?this.state.height:
          kind===6?1:kind===8?new DataView(
            pmap.buffer,pmap.byteOffset,pmap.byteLength
          ).getUint16(8,true):0,
        mapWord:(pointer:number)=>new DataView(
          pmap.buffer,pmap.byteOffset,pmap.byteLength
        ).getUint16(
          Math.max(0,Math.min(pmap.length-2,pointer)),true
        ),
        lockSurface:()=>0,
        record:()=>entry.record,
        source:(offset:number)=>resource.subarray(offset-sourcePointer),
        surfaceBytes:()=>surface,
        surfaceOffset:(_index,x,y)=>y*surfaceWidth+x,
        flush:(_index,x,y,width,height)=>{
          dirty.x[0]=x;dirty.y[0]=y;
          dirty.width[0]=width;dirty.height[0]=height;
        }
      }
    );
    const width=dirty.width[0]!,height=dirty.height[0]!;
    if(!width||!height)return false;
    const startX=dirty.x[0]!,startY=dirty.y[0]!;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return false;
    const image=context.createImageData(width,height);
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        const index=surface[(startY+y)*surfaceWidth+startX+x]??0;
        if(index===0)continue;
        const offset=(y*width+x)*4;
        image.data[offset]=(palette[index*3+1]??0)*16;
        image.data[offset+1]=(palette[index*3+2]??0)*16;
        image.data[offset+2]=(palette[index*3]??0)*16;
        image.data[offset+3]=255;
      }
    }
    context.putImageData(image,0,0);
    this.context.drawImage(
      canvas,startX,startY
    );
    return true;
  }

  private drawNativeAttackEffectOverlay():void{
    const overlay=this.nativeAttackEffectOverlay;
    if(!overlay)return;
    const {unit,image}=overlay;
    const destinationX=this.unitX(unit)*TILE-this.cameraX;
    const destinationY=TOP+this.unitY(unit)*TILE-this.cameraY;
    if(this.campaignMap){
      this.context.drawImage(
        this.campaignMap,
        destinationX,destinationY,TILE,TILE,
        destinationX,destinationY,TILE,TILE
      );
    }else if(this.map){
      this.context.drawImage(
        this.map,
        this.unitX(unit)*TILE,this.unitY(unit)*TILE,TILE,TILE,
        destinationX,destinationY,TILE,TILE
      );
    }
    this.context.drawImage(image,destinationX-8,destinationY-8);
  }

  private drawNativeItemActionOverlay():void{
    const overlay=this.nativeItemActionOverlay;
    if(!overlay)return;
    this.context.drawImage(overlay.image,overlay.x,overlay.y);
  }

  private indexedPaletteCanvas(
    source:Uint8Array,width:number,height:number,palette:ArrayLike<number>,
    transparentZero=false
  ):HTMLCanvasElement{
    if(source.length<width*height)throw new RangeError(
      'Native indexed canvas source is truncated'
    );
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    const image=context.createImageData(width,height);
    for(let pixel=0;pixel<width*height;pixel++){
      if(transparentZero&&source[pixel]===0)continue;
      const index=source[pixel]??0;
      const output=pixel*4;
      image.data[output]=(palette[index*3+1]??0)*16;
      image.data[output+1]=(palette[index*3+2]??0)*16;
      image.data[output+2]=(palette[index*3]??0)*16;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    return canvas;
  }

  private indexedCanvasRegion(
    x:number,y:number,width:number,height:number,
    palette:ArrayLike<number>
  ):Uint8Array{
    const clippedX=Math.max(0,Math.min(VIEW_W-width,Math.trunc(x)));
    const clippedY=Math.max(0,Math.min(VIEW_H-height,Math.trunc(y)));
    const data=this.context.getImageData(
      clippedX,clippedY,width,height
    ).data;
    const colors=new Map<number,number>();
    for(let index=1;index<256;index++){
      const r=(palette[index*3+1]??0)*16;
      const g=(palette[index*3+2]??0)*16;
      const b=(palette[index*3]??0)*16;
      const key=(r<<16)|(g<<8)|b;
      if(!colors.has(key))colors.set(key,index);
    }
    const output=new Uint8Array(width*height);
    for(let pixel=0;pixel<width*height;pixel++){
      const offset=pixel*4;
      if((data[offset+3]??0)===0)continue;
      const key=((data[offset]??0)<<16)|((data[offset+1]??0)<<8)
        |(data[offset+2]??0);
      output[pixel]=colors.get(key)??0;
    }
    return output;
  }

  /**
   * Recover a native indexed region without discarding known surface identity
   * through an RGB palette lookup. Unit/effect sources and the battle map have
   * exact indices; reverse lookup remains only the final host fallback for
   * pixels whose native source is not represented by this host.
   */
  private nativeExactCanvasRegion(
    x:number,y:number,width:number,height:number,
    palette:ArrayLike<number>
  ):{
    indices:Uint8Array;knownPixels:number;mapPixels:number;recoveredPixels:number;
    recoveredSample?:{x:number;y:number;pixel:number[];mapIndex?:number;
      mapColor?:number[]};
  }{
    const clippedX=Math.max(0,Math.min(VIEW_W-width,Math.trunc(x)));
    const clippedY=Math.max(0,Math.min(VIEW_H-height,Math.trunc(y)));
    const data=this.context.getImageData(
      clippedX,clippedY,width,height
    ).data;
    const unitLayer=this.nativeIndexedUnitRegion(
      clippedX,clippedY,width,height
    );
    const map=this.campaignMap?undefined:this.nativeBattleMapIndices;
    const mapPalette=this.mapPalette??palette;
    const colors=new Map<number,number>();
    for(let index=1;index<256;index++){
      const r=(palette[index*3+1]??0)*16;
      const g=(palette[index*3+2]??0)*16;
      const b=(palette[index*3]??0)*16;
      const key=(r<<16)|(g<<8)|b;
      if(!colors.has(key))colors.set(key,index);
    }
    const indices=new Uint8Array(width*height);
    let knownPixels=0,mapPixels=0,recoveredPixels=0;
    let recoveredSample:{x:number;y:number;pixel:number[];mapIndex?:number;
      mapColor?:number[]}|undefined;
    for(let py=0;py<height;py++){
      for(let px=0;px<width;px++){
        const pixel=py*width+px;
        if(unitLayer.known[pixel]){
          indices[pixel]=unitLayer.indices[pixel]!;
          knownPixels++;
          continue;
        }
        const mapX=clippedX+px+this.cameraX;
        const mapY=clippedY+py-MAP_TOP+this.cameraY;
        if(
          map&&mapX>=0&&mapY>=0
          &&mapX<map.width&&mapY<map.height
        ){
          const mapIndex=map.indices[mapY*map.width+mapX];
          if(mapIndex!==undefined&&mapIndex>=0){
            const offset=(py*width+px)*4;
            if(mapIndex===0&&(data[offset+3]??0)===0){
              mapPixels++;
              continue;
            }
            const paletteOffset=mapIndex*3;
            if(
              data[offset]===(mapPalette[paletteOffset+1]??0)*16
              &&data[offset+1]===(mapPalette[paletteOffset+2]??0)*16
              &&data[offset+2]===(mapPalette[paletteOffset]??0)*16
            ){
              indices[pixel]=mapIndex&0xff;
              mapPixels++;
              continue;
            }
          }
        }
        if((data[pixel*4+3]??0)===0)continue;
        if(!recoveredSample){
          const mapIndex=map&&mapX>=0&&mapY>=0
            &&mapX<map.width&&mapY<map.height
            ?map.indices[mapY*map.width+mapX]:undefined;
          recoveredSample={
            x:clippedX+px,y:clippedY+py,
            pixel:Array.from(data.slice(pixel*4,pixel*4+4)),
            mapIndex,mapColor:mapIndex===undefined||mapIndex<0
              ?undefined:[
                mapPalette[mapIndex*3]??0,
                mapPalette[mapIndex*3+1]??0,
                mapPalette[mapIndex*3+2]??0
              ]
          };
        }
        const key=((data[pixel*4]??0)<<16)
          |((data[pixel*4+1]??0)<<8)|(data[pixel*4+2]??0);
        indices[pixel]=colors.get(key)??0;
        recoveredPixels++;
      }
    }
    return {indices,knownPixels,mapPixels,recoveredPixels,recoveredSample};
  }

  private async loadNativeItemIndices(itemId:number):Promise<Uint8Array|undefined>{
    const id=itemId&255;
    const cached=this.nativeItemIndices.get(id);
    if(cached)return cached;
    if(!this.nativeItemContainerBytes){
      this.nativeItemContainerBytes=await loadBytes(
        '/assets/native-extracted/runtime-game/Item.e5'
      );
    }
    if(!this.nativeItemContainerBytes)return undefined;
    if(!this.nativeItemContainer){
      const container:NativeE5Container={
        bytes:new Uint8Array(),dictionary:new Uint8Array()
      };
      if(!nativeOpenE5Container(container,'ITEM.E5',{
        load:()=>this.nativeItemContainerBytes
      }))return undefined;
      this.nativeItemContainer=container;
    }
    const resource=nativeReadE5Resource(this.nativeItemContainer,id).output;
    if(!resource||resource.length<32*32)return undefined;
    const indices=resource.slice(0,32*32);
    this.nativeItemIndices.set(id,indices);
    return indices;
  }

  /** Original 0x41C762 indexed item action presentation. */
  async playNativeItemAction(
    source:S00UnitView,target:S00UnitView,itemId:number,
    onSound?:(id:number)=>void
  ):Promise<boolean>{
    const itemIndices=await this.loadNativeItemIndices(itemId);
    // 0x41C762 passes a null palette to 0x42FD5A, which falls back to the
    // raw DAT_00497770 B/R/G table and its 0x42FCC6 lookup.
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    if(!itemIndices||!palette||!lookup)return false;
    const itemSourceHash=nativeCaptureHash(itemIndices);
    const itemImage=this.indexedPaletteCanvas(
      itemIndices,32,32,palette,true
    );
    const sourceX=source.x*TILE-this.cameraX+8;
    const sourceY=TOP+source.y*TILE-this.cameraY;
    const targetX=target.x*TILE-this.cameraX+8;
    const targetY=TOP+target.y*TILE-this.cameraY;
    const wasAnimating=this.animating;
    this.animating=true;
    this.nativeItemActionHistory.length=0;
    let previous=performance.now();
    try{
      // Native 0x451913 receives local_11c + 0x10 for the first stage and
      // local_11c for the second. Native client Y grows downward.
      this.nativeItemActionOverlay={image:itemImage,x:sourceX,y:sourceY+16};
      this.nativeItemActionHistory.push({
        phase:'source-raised',x:sourceX,y:sourceY+16
      });
      this.draw();
      previous=nativeDeadline(previous,5);
      await waitUntil(previous);
      onSound?.(0x29);

      this.nativeItemActionOverlay={image:itemImage,x:sourceX,y:sourceY};
      this.nativeItemActionHistory.push({
        phase:'source-origin',x:sourceX,y:sourceY
      });
      this.draw();
      previous=nativeDeadline(previous,10);
      await waitUntil(previous);

      for(let frame=0;frame<0x10;frame++){
        this.nativeItemActionOverlay=undefined;
        this.draw();
        const targetRegion=this.nativeExactCanvasRegion(
          targetX,targetY,32,32,palette
        );
        const targetReadback=targetRegion.indices;
        const blendInputs={source:itemIndices,destination:targetReadback};
        const blended=nativeBlendIndexedPixels({
          width:32,height:32,...blendInputs,
          output:new Uint8Array(32*32),opacity:frame,invert:true,
          palette,lookup
        });
        const image=this.indexedPaletteCanvas(blended,32,32,palette);
        this.nativeItemActionOverlay={image,x:targetX,y:targetY};
        this.nativeItemActionHistory.push({
          phase:'target-blend',frame,x:targetX,y:targetY,
          sourceHash:nativeCaptureHash(blendInputs.source),itemSourceHash,
          destinationHash:nativeCaptureHash(blendInputs.destination),
          outputHash:nativeCaptureHash(blended),
          knownPixels:targetRegion.knownPixels,
          mapPixels:targetRegion.mapPixels,
          recoveredPixels:targetRegion.recoveredPixels,
          recoveredSample:targetRegion.recoveredSample
        });
        this.draw();
        previous=nativeDeadline(previous,1);
        await waitUntil(previous);
      }
      return true;
    }finally{
      this.nativeItemActionOverlay=undefined;
      this.animating=wasAnimating;
      this.draw();
    }
  }

  nativeItemActionPresentationState(){
    return this.nativeItemActionHistory.map(row=>({...row}));
  }

  private drawNativeTargetResourceBar(
    kind:number,x:number,y:number,width:number
  ):void{
    const asset=nativeTargetResourceIcons.resources.find(
      row=>(row as {barKind?:number}).barKind===kind
    );
    if(!asset)return;
    const packed=decodeBase64Bytes(asset.base64);
    const c=this.context;
    const palette=this.mapPalette;
    for(let py=0;py<asset.height;py++){
      for(let px=0;px<width;px++){
        const sourcePixel=py*asset.width+(px%asset.width);
        const paletteIndex=packed[sourcePixel]??0;
        if(palette&&paletteIndex*3+2<palette.length){
          c.fillStyle=`rgb(${palette[paletteIndex*3]??0},${
            palette[paletteIndex*3+1]??0
          },${palette[paletteIndex*3+2]??0})`;
        }else{
          c.fillStyle='#000000';
        }
        c.fillRect(x+px,y+py,1,1);
      }
    }
  }

  private drawNativeTargetResourceIcon(
    selector:{kind:number}|{itemSlot:number},x:number,y:number
  ):void{
    const asset=nativeTargetResourceIcons.resources.find(row=>{
      const typed=row as {kind?:number;itemSlot?:number};
      return 'kind' in selector
        ?typed.kind===selector.kind
        :typed.itemSlot===selector.itemSlot;
    });
    if(!asset)return;
    const packed=decodeBase64Bytes(asset.base64);
    const c=this.context;
    for(let py=0;py<asset.height;py++){
      for(let px=0;px<asset.width;px++){
        const pixel=py*asset.width+px;
        const paletteIndex=packed[pixel]??0;
        if(paletteIndex===0)continue;
        const palette=this.mapPalette;
        if(palette&&paletteIndex*3+2<palette.length){
          c.fillStyle=`rgb(${palette[paletteIndex*3]??0},${
            palette[paletteIndex*3+1]??0
          },${palette[paletteIndex*3+2]??0})`;
        }else{
          c.fillStyle='#ffffff';
        }
        c.fillRect(x+px,y+py,1,1);
      }
    }
  }

  private nativeMapPaletteColor(index:number,fallback='#000000'):string{
    const palette=this.mapPalette;
    if(!palette||index*3+2>=palette.length)return fallback;
    // Spalet/map palette bytes are stored B/R/G and expanded to native RGB.
    return `rgb(${palette[index*3+1]??0},${palette[index*3+2]??0},${
      palette[index*3]??0
    })`;
  }

  private nativeDisplayPaletteInverse():Map<number,number>{
    const inverse=new Map<number,number>();
    const displayPalette=this.scenePalette;
    if(!displayPalette)return inverse;
    for(let index=1;index<256;index++){
      const red=(displayPalette[index*3]??0)*16;
      const green=(displayPalette[index*3+1]??0)*16;
      const blue=(displayPalette[index*3+2]??0)*16;
      const key=(red<<16)|(green<<8)|blue;
      if(!inverse.has(key))inverse.set(key,index);
    }
    return inverse;
  }

  private nativeCanvasIndexRegion(
    x:number,y:number,width:number,height:number
  ):Uint8Array{
    const palette=this.scenePalette??this.mapPalette;
    if(!palette)return new Uint8Array(width*height);
    return this.nativeExactCanvasRegion(
      x,y,width,height,palette
    ).indices;
  }

  private drawNativeIndexedSurfaceRectangle(
    surface:Uint8Array,stride:number,
    x:number,y:number,width:number,height:number,
    destinationX=x,destinationY=y
  ):void{
    const palette=this.scenePalette;
    if(!palette||width<=0||height<=0)return;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return;
    const image=context.createImageData(width,height);
    for(let row=0;row<height;row++){
      for(let column=0;column<width;column++){
        const index=surface[(y+row)*stride+x+column]??0;
        const output=(row*width+column)*4;
        image.data[output]=(palette[index*3]??0)*16;
        image.data[output+1]=(palette[index*3+1]??0)*16;
        image.data[output+2]=(palette[index*3+2]??0)*16;
        image.data[output+3]=255;
      }
    }
    context.putImageData(image,0,0);
    this.context.imageSmoothingEnabled=false;
    this.context.drawImage(canvas,destinationX,destinationY);
  }

  private nativeDarkenedCanvasImage(
    source:ImageData,amount:number,inverse:Map<number,number>
  ):ImageData{
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    const displayPalette=this.scenePalette;
    if(!palette||!lookup||!displayPalette){
      throw new Error('Native panel palette is unavailable');
    }
    const image=new ImageData(
      new Uint8ClampedArray(source.data),source.width,source.height
    );
    for(let pixel=0;pixel<image.width*image.height;pixel++){
      const offset=pixel*4;
      const red=image.data[offset]??0;
      const green=image.data[offset+1]??0;
      const blue=image.data[offset+2]??0;
      const index=inverse.get((red<<16)|(green<<8)|blue)
        ??nativePaletteColorIndex(
          [red>>4,green>>4,blue>>4],displayPalette
        );
      const darkened=nativeDarkenedColorPixel(index,amount,palette,lookup);
      image.data[offset]=(displayPalette[darkened*3]??0)*16;
      image.data[offset+1]=(displayPalette[darkened*3+1]??0)*16;
      image.data[offset+2]=(displayPalette[darkened*3+2]??0)*16;
    }
    return image;
  }

  /**
   * 0x453C17 captures the four-by-three cell rectangle, remaps every nonzero
   * palette pixel through 0x430480 with amount four, then blits it back. Use
   * the same indexed remap on the already-rendered Canvas pixels.
   */
  private darkenNativeTargetFrame(
    x:number,y:number,width:number,height:number
  ):void{
    const palette=this.nativeScenePalette;
    const lookup=this.nativePaletteLookup;
    const displayPalette=this.scenePalette;
    if(!palette||!lookup||!displayPalette){
      return;
    }
    const source=this.context.getImageData(x,y,width,height);
    const exact=this.nativeExactCanvasRegion(
      x,y,width,height,palette
    ).indices;
    const image=new ImageData(
      new Uint8ClampedArray(source.data),source.width,source.height
    );
    for(let pixel=0;pixel<image.width*image.height;pixel++){
      const offset=pixel*4;
      const darkened=nativeDarkenedColorPixel(
        exact[pixel]??0,4,palette,lookup
      );
      image.data[offset]=(displayPalette[darkened*3]??0)*16;
      image.data[offset+1]=(displayPalette[darkened*3+1]??0)*16;
      image.data[offset+2]=(displayPalette[darkened*3+2]??0)*16;
    }
    this.context.putImageData(image,x,y);
  }

  private drawNativeBattleUnitInformationOverlay():void{
    const overlay=this.nativeBattleUnitInformationOverlay;
    if(!overlay)return;
    this.context.drawImage(overlay.image,overlay.x,overlay.y);
  }

  private drawNativeTargetResourceOverlay():void{
    const overlay=this.nativeTargetResourceOverlay;
    if(!overlay)return;
    const c=this.context;
    const frameWidth=4*TILE,frameHeight=overlay.frameHeight*TILE;
    const outerX=BATTLEFIELD_X+overlay.frameCellX*TILE;
    const outerY=MAP_TOP+overlay.frameCellY*TILE;
    const textX=outerX+8;
    const panelX=outerX+0x30;
    const panelY=outerY+8;
    const frame=overlay.frames[overlay.frameIndex]??overlay.frames[0];
    if(!frame)return;

    const copyRegion=(
      destination:ImageData,source:ImageData,
      left:number,top:number,width:number,height:number,
      sourceWidth=frameWidth
    )=>{
      for(let row=0;row<height;row++){
        const destinationStart=(top+row)*frameWidth*4+left*4;
        const sourceStart=(top+row)*sourceWidth*4+left*4;
        destination.data.set(
          source.data.subarray(sourceStart,sourceStart+width*4),
          destinationStart
        );
      }
    };
    let frameImage:ImageData;
    if(overlay.phase==='static'){
      frameImage=overlay.darkenedFrame;
    }else{
      const base=(
        overlay.phase==='items'
          ?(overlay.animationPhaseOverride===1
            ?overlay.cleanPreDarkFramePhase1:overlay.cleanPreDarkFrame)
          :(overlay.animationPhaseOverride===1
            ?overlay.preDarkFramePhase1:overlay.preDarkFrame)
      );
      frameImage=new ImageData(
        new Uint8ClampedArray(base.data),frameWidth,frameHeight
      );
      if(overlay.phase==='values'){
        copyRegion(
          frameImage,overlay.darkenedFrame,0x30,0x28,0x90,
          overlay.branch==='detail'?0x48:0x30
        );
      }else{
        copyRegion(frameImage,overlay.darkenedFrame,0x30,0x70,0x90,0x20);
      }
    }
    c.putImageData(frameImage,outerX,outerY);
    c.save();

    if(overlay.phase==='static'){
      for(let edge=0;edge<3;edge++){
        c.fillStyle=this.nativeMapPaletteColor(0x1d+edge);
        c.fillRect(outerX+frameWidth-3+edge,outerY,1,frameHeight);
        c.fillRect(outerX,outerY+frameHeight-3+edge,frameWidth,1);
        if(edge===0){
          c.fillStyle=this.nativeMapPaletteColor(0x18);
          c.fillRect(outerX,outerY,frameWidth,1);
          c.fillRect(outerX,outerY,1,frameHeight);
        }
      }
    }else if(overlay.branch==='compact'){
      // The compact branch keeps the 0x453C17 frame visible while its two
      // gauges roll. Its inner value restore does not own the outer border.
      for(let edge=0;edge<3;edge++){
        c.fillStyle=this.nativeMapPaletteColor(0x1d+edge);
        c.fillRect(outerX+frameWidth-3+edge,outerY,1,frameHeight);
        c.fillRect(outerX,outerY+frameHeight-3+edge,frameWidth,1);
        if(edge===0){
          c.fillStyle=this.nativeMapPaletteColor(0x18);
          c.fillRect(outerX,outerY,frameWidth,1);
          c.fillRect(outerX,outerY,1,frameHeight);
        }
      }
    }else if(overlay.phase==='values'){
      for(let edge=0;edge<3;edge++){
        c.fillStyle=this.nativeMapPaletteColor(0x1d+edge);
        c.fillRect(outerX+frameWidth-3+edge,outerY+0x28,1,0x48);
      }
    }else{
      for(let edge=0;edge<3;edge++){
        c.fillStyle=this.nativeMapPaletteColor(0x1d+edge);
        c.fillRect(outerX+frameWidth-3+edge,outerY+0x70,1,0x20);
        c.fillRect(outerX+0x30,outerY+frameHeight-3+edge,0x90,1);
      }
    }
    if(overlay.phase==='static'||overlay.branch==='compact'){
      this.drawNativeFontText(this.nativeUnitName(overlay.unit),textX,panelY+8,{
        // 0x450036 sets palette 0x12 as the background and the
        // affiliation-dependent 0xAD/0xAC/0x1F value as the foreground.
        color:this.nativeScenePaletteColor(0x12),
        shadowMode:true,
        shadowColor:this.nativeScenePaletteColor(
          overlay.shadowPaletteIndex
        )
      });
      this.drawNativeFontText(
        `Lv${this.unitLevel(overlay.unit)}`,
        textX+9*8,panelY+8,{
          color:this.nativeMapPaletteColor(0x12,'#f0f0f0'),
          shadowMode:false
        }
      );
      this.drawNativeFontText(overlay.className,textX+14*8,panelY+8,{
        color:this.nativeMapPaletteColor(0x12,'#f0f0f0'),
        shadowMode:false
      });
    }

    const bars:Array<{y:number;value:number;max:number}>=[
      {y:panelY+0x28,value:frame.hp,max:this.unitMaximumHp(overlay.unit)},
      {y:panelY+0x40,value:frame.mp,max:this.unitMaximumMp(overlay.unit)},
      overlay.branch==='detail'
        ?{y:panelY+0x58,value:frame.status,max:100}
        :undefined
    ].filter((bar):bar is {y:number;value:number;max:number}=>
      bar!==undefined
    );
    if(overlay.phase!=='items')for(let index=0;index<bars.length;index++){
      const bar=bars[index]!;
      const ratio=bar.max===0?0:Math.max(0,Math.min(
        0x80,Math.trunc(Math.trunc(bar.value*100/bar.max)*0x80/100)
      ));
      c.fillStyle=this.nativeMapPaletteColor(0x1f,'#000000');
      c.fillRect(panelX,bar.y,0x80,8);
      if(ratio!==0){
        this.drawNativeTargetResourceBar(index,panelX,bar.y,ratio);
      }
      if(overlay.phase==='static'||overlay.branch==='compact'){
        this.drawNativeTargetResourceIcon(
          {kind:index},textX+8,panelY+0x20+index*0x18
        );
      }
      const textStyle={
        color:this.nativeMapPaletteColor(0x12,'#f0f0f0'),
        shadowMode:true,
        shadowColor:this.nativeMapPaletteColor(0x1f,'#000000')
      } as const;
      this.drawNativeFontText(
        String(bar.value),panelX+0x38,bar.y,
        {...textStyle,align:'right'}
      );
      this.drawNativeFontText(
        '/',panelX+0x40,bar.y,{...textStyle,align:'left'}
      );
      this.drawNativeFontText(
        String(bar.max),panelX+0x68,bar.y,
        {...textStyle,align:'right'}
      );
    }

    if(overlay.branch==='detail'&&overlay.phase!=='values'){
      const itemY=panelY+0x70;
      const equipment=this.unitEquipmentSlots(overlay.unit);
      if(
        overlay.phase==='static'
        &&(equipment[0]?.itemId??0xff)!==0xff
      ){
        this.drawNativeTargetResourceIcon({itemSlot:0},textX+0x10,itemY);
      }
      if((equipment[1]?.itemId??0xff)!==0xff){
        this.drawNativeTargetResourceIcon({itemSlot:1},textX+0x68,itemY);
      }
      if((equipment[0]?.itemId??0xff)!==0xff){
        this.drawNativeFontText(
          overlay.itemValue0===0xff?'--':String(
            overlay.itemValue0+overlay.itemFrameOffset
          ),
          textX+6*8,itemY+8,{
            color:this.nativeMapPaletteColor(0x12,'#f0f0f0'),
            shadowMode:false
          }
        );
      }
      if((equipment[1]?.itemId??0xff)!==0xff){
        this.drawNativeFontText(
          overlay.itemValue1===0xff?'--':String(
            overlay.itemValue1+overlay.itemFrameOffset
          ),
          textX+0x11*8,itemY+8,{
            color:this.nativeMapPaletteColor(0x12,'#f0f0f0'),
            shadowMode:false
          }
        );
      }
    }
    c.restore();
  }

  private drawAttackPresentation(){
    const state=this.attackPresentation;
    if(!state)return;
    if(state.defendingUnit&&state.defender){
      this.drawAttackVisual(state.defendingUnit,state.defender,'defender');
    }
    this.drawAttackVisual(state.attackingUnit,state.attacker,'attacker');
    for(const item of state.additional??[]){
      const target=state.additionalTargets.find(candidate=>candidate.unit.slot===item.slot);
      if(target)this.drawAttackVisual(target.unit,item.visual,'defender',target);
    }
  }

  private drawUnitRemoval(){
    const removal=this.unitRemoval;
    if(!removal)return;
    const {unit,frame}=removal;
    if(frame.kind==='hidden')return;
    const destinationX=this.unitX(unit)*TILE-this.cameraX;
    const destinationY=TOP+this.unitY(unit)*TILE-this.cameraY;
    if(frame.kind==='normal'){
      const image=this.unitImage(unit);
      if(!image)return;
      const idle=nativeActorIdleFrame(
        this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
      );
      this.drawFrame(
        image,idle*TILE,0,TILE,TILE,destinationX,destinationY,TILE,TILE,
        this.mirrorsFrame(unit,idle)
      );
      return;
    }
    if(frame.kind==='movement'){
      const image=this.unitImage(unit);
      if(!image)return;
      this.drawFrame(
        image,frame.frame*TILE,0,TILE,TILE,destinationX,destinationY,
        TILE,TILE,this.mirrorsFrame(unit,frame.frame)
      );
      return;
    }
    const raw=this.rawSpecialImages.get(this.unitArt(unit));
    if(frame.kind==='fade'&&raw){
      this.drawUnitRemovalFade(unit,raw,frame,destinationX,destinationY);
      return;
    }
    const indexed=raw?this.specialSpriteImage(
      this.unitArt(unit),raw,frame.frame,frame.flashStages,false
    ):undefined;
    if(indexed){
      this.drawFrame(
        indexed,0,0,TILE,frame.height,destinationX,destinationY,
        TILE,frame.height,false
      );
      return;
    }
    const image=this.specialImages.get(this.unitArt(unit));
    if(image)this.drawFrame(
      image,frame.frame*TILE,0,TILE,frame.height,destinationX,destinationY,
      TILE,frame.height,false
    );
  }

  private drawAuxiliaryPresentation(){
    const presentation=this.auxiliaryPresentation;
    if(!presentation)return;
    const {unit,frame}=presentation;
    const destinationX=this.unitX(unit)*TILE-this.cameraX;
    const destinationY=TOP+this.unitY(unit)*TILE-this.cameraY;
    const raw=this.rawSpecialImages.get(this.unitArt(unit));
    const indexed=raw?this.specialSpriteImage(
      this.unitArt(unit),raw,frame.frame,[],false
    ):undefined;
    if(indexed){
      this.drawFrame(
        indexed,0,0,TILE,TILE,destinationX,destinationY,
        TILE,TILE,frame.mirrored
      );
      return;
    }
    const image=this.specialImages.get(this.unitArt(unit));
    if(image)this.drawFrame(
      image,frame.frame*TILE,0,TILE,TILE,destinationX,destinationY,
      TILE,TILE,frame.mirrored
    );
  }

  private drawUnitRemovalFade(
    unit:S00UnitView,raw:Uint8Array,frame:NativeUnitVanishFrame,
    destinationX:number,destinationY:number
  ){
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    if(!palette||!lookup)return;
    const background=this.context.getImageData(
      destinationX,destinationY,TILE,TILE
    ).data;
    const destination=new Uint8Array(TILE*TILE);
    for(let pixel=0;pixel<destination.length;pixel++){
      const offset=pixel*4;
      destination[pixel]=nativePaletteColorIndex([
        background[offset+2]>>4,
        background[offset]>>4,
        background[offset+1]>>4
      ],palette);
    }
    const output=new Uint8Array(TILE*TILE);
    nativeBlendIndexedPixels({
      width:TILE,height:TILE,
      source:raw.subarray(frame.frame*TILE*TILE,(frame.frame+1)*TILE*TILE),
      destination,output,opacity:frame.opacity,invert:true,palette,lookup
    });
    const canvas=document.createElement('canvas');
    canvas.width=TILE;canvas.height=TILE;
    const context=canvas.getContext('2d');
    if(!context)return;
    const image=context.createImageData(TILE,TILE);
    for(let pixel=0;pixel<output.length;pixel++){
      const index=output[pixel];
      const offset=pixel*4;
      image.data[offset]=(palette[index*3+1]??0)*16;
      image.data[offset+1]=(palette[index*3+2]??0)*16;
      image.data[offset+2]=(palette[index*3]??0)*16;
      image.data[offset+3]=255;
    }
    context.putImageData(image,0,0);
    this.context.drawImage(canvas,destinationX,destinationY);
  }

  private drawAttackVisual(
    unit:S00UnitView,visual:NativeAttackVisual|undefined,role:'attacker'|'defender',
    secondary?:{hpDamage:number;mpDamage:number;direction:number}
  ){
    if(!visual)return;
    if(visual.kind==='normal'){
      const image=this.unitImage(unit);
      if(!image)return;
      const frame=visual.frame??nativeActorIdleFrame(
        this.unitRecord(unit),this.animationPhase(),this.unitMaximumHp(unit)
      );
      this.drawFrame(
        image,frame*TILE,0,TILE,TILE,
        this.unitX(unit)*TILE-this.cameraX,
        TOP+this.unitY(unit)*TILE-this.cameraY,
        TILE,TILE,this.mirrorsFrame(unit,frame)
      );
      const overlay=nativeActorRenderOverlay(
        this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
      );
      this.drawStatusIcon(unit,overlay.icon);
      return;
    }
    if(visual.kind==='movement'){
      const image=this.unitImage(unit);
      if(!image)return;
      this.drawFrame(
        image,visual.frame*TILE,0,TILE,TILE,
        this.unitX(unit)*TILE-this.cameraX,
        TOP+this.unitY(unit)*TILE-this.cameraY,
        TILE,TILE,this.mirrorsFrame(unit,visual.frame)
      );
      return;
    }
    const state=this.attackPresentation;
    if(!state)return;
    if(visual.kind==='attack'){
      const bank=nativeAttackBankSelection(this.unitArt(unit),state.attackerDirection);
      const raw=this.rawAttackImages.get(bank.resourceIndex);
      const indexed=raw?this.attackSpriteImage(
        bank.resourceIndex,raw,bank.bank,visual.frame,visual.flashStages
      ):undefined;
      if(indexed){
        const clipped=this.terrainClippedAttackFrame(
          unit,indexed,0,0,bank.mirrored,
          `${bank.resourceIndex}:${bank.bank}:${visual.frame}:${visual.flashStages.join(',')}`
        );
        if(clipped)this.context.drawImage(
          clipped,
          this.unitX(unit)*TILE-this.cameraX-8,
          TOP+this.unitY(unit)*TILE-this.cameraY-8
        );
        else this.drawFrame(
          indexed,0,0,ATTACK_TILE,ATTACK_TILE,
          this.unitX(unit)*TILE-this.cameraX-8,
          TOP+this.unitY(unit)*TILE-this.cameraY-8,
          ATTACK_TILE,ATTACK_TILE,bank.mirrored
        );
        return;
      }
      const image=this.attackImages.get(bank.resourceIndex);
      if(image){
        const clipped=this.terrainClippedAttackFrame(
          unit,image,bank.bank*ATTACK_TILE,visual.frame*ATTACK_TILE,
          bank.mirrored,
          `${bank.resourceIndex}:${bank.bank}:${visual.frame}:fallback`
        );
        if(clipped)this.context.drawImage(
          clipped,
          this.unitX(unit)*TILE-this.cameraX-8,
          TOP+this.unitY(unit)*TILE-this.cameraY-8
        );
        else this.drawFrame(
          image,bank.bank*ATTACK_TILE,visual.frame*ATTACK_TILE,
          ATTACK_TILE,ATTACK_TILE,
          this.unitX(unit)*TILE-this.cameraX-8,
          TOP+this.unitY(unit)*TILE-this.cameraY-8,
          ATTACK_TILE,ATTACK_TILE,bank.mirrored
        );
      }
      return;
    }
    const hit=nativeAttackHitVisual(
      secondary?.direction??state.defenderDirection,
      secondary?.hpDamage??state.hpDamage,
      secondary?.mpDamage??state.mpDamage,
      state.critical
    );
    const raw=this.rawSpecialImages.get(this.unitArt(unit));
    const indexed=raw?this.specialSpriteImage(
      this.unitArt(unit),raw,visual.frame,visual.flashStages,visual.criticalColor
    ):undefined;
    const destinationX=this.unitX(unit)*TILE-this.cameraX+hit.offsetX;
    const destinationY=TOP+this.unitY(unit)*TILE-this.cameraY+hit.offsetY;
    const hitDirection=secondary?.direction??state.defenderDirection;
    const mirrored=nativeHitSpriteMirrored(hitDirection);
    if(indexed){
      this.drawFrame(
        indexed,0,0,TILE,TILE,destinationX,destinationY,
        TILE,TILE,mirrored
      );
      return;
    }
    const image=this.specialImages.get(this.unitArt(unit));
    if(image)this.drawFrame(
      image,visual.frame*TILE,0,TILE,TILE,
      destinationX,destinationY,TILE,TILE,mirrored
    );
  }

  private drawStatusIcons(){
    const c=this.context;
    for(const unit of this.state.units){
      if(this.nativeActorStatusClass(unit)===3
        ||this.unitHidden(unit)||this.unitHp(unit)<=0||this.hiddenUnits.has(unit)
        ||this.presentationUnits.has(unit))continue;
      const overlay=nativeActorRenderOverlay(
        this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
      );
      this.drawStatusIcon(unit,overlay.icon);
    }
  }

  private nativeNameTooltipLayoutHost(
    textBytes:number
  ):NativeNameTooltipLayoutHost{
    return {
      selectSurface:()=>{},setRenderMode:()=>{},
      beginLayer:()=>{},moveText:()=>{},
      setTextGreen:()=>{},setTextBlue:()=>{},
      drawFormattedText:()=>{},drawRectangle:()=>{},endLayer:()=>{},
      showWindow:()=>{},updateWindow:()=>{},moveWindow:()=>{},
      surface:()=>({
        x:0,y:0,width:textBytes*8+0x10,height:0x14
      }),
      menuMouseState:()=>{
        new DataView(this.tooltipMouseBytes.buffer)
          .setUint32(0x28,this.tooltipButtons&1,true);
        return {bytes:this.tooltipMouseBytes,window:this.canvas};
      },
      pumpOne:()=>{},activeWindow:()=>document.hasFocus()?this.canvas:null,
      mainWindow:()=>this.canvas,
      cursorPosition:()=>({
        x:this.tooltipCursorX,y:this.tooltipCursorY
      }),
      screenToClient:(_window:unknown,point:{x:number;y:number})=>point,
      clientRect:()=>({
        left:0,top:0,right:VIEW_W,bottom:VIEW_H
      })
    };
  }

  private drawHoveredTerrain(){
    const hovered=this.hoveredTerrain;
    if(!hovered){
      nativeHideNameTooltip(this.nameTooltipState,{showWindow:()=>{}});
      return;
    }
    const label=hovered.label;
    const textBytes=Array.from(label).reduce(
      (count,character)=>count+(character.charCodeAt(0)<0x80?1:2),0
    );
    const layoutHost=this.nativeNameTooltipLayoutHost(textBytes);
    const layout=nativeNameTooltipLayout(
      this.nameTooltipState,
      this.state.memory.readU16(0x004b0772)!==0,
      label,textBytes,hovered.anchorX,hovered.anchorY,
      VIEW_W,VIEW_H,layoutHost
    );
    if(!layout.visible)return;
    const palette=this.mapPalette;
    const paletteColor=(index:number)=>{
      return palette&&index*3+2<palette.length
        ?`rgb(${palette[index*3]},${palette[index*3+1]},`
          +`${palette[index*3+2]})`
        :'#ffffff';
    };
    const c=this.context;
    let textCellX=0,textCellY=0;
    const surface={
      x:layout.x,y:layout.y,width:layout.width,height:layout.height
    };
    const host={
      selectSurface:()=>{},
      setRenderMode:()=>{},
      beginLayer:()=>{c.save();},
      moveText:(x:number,y:number)=>{textCellX=x;textCellY=y;},
      setTextGreen:()=>{},
      setTextBlue:()=>{},
      drawFormattedText:()=>{
        this.drawNativeFontText(
          label,layout.x+textCellX*8,layout.y+textCellY*8+8,
          {align:'left',color:'#000000'}
        );
      },
      drawRectangle:(
        x:number,y:number,width:number,height:number,
        operation:number,color:number
      )=>{
        if(operation!==0)return;
        c.fillStyle=paletteColor(color);
        c.fillRect(x,y,width,height);
      },
      endLayer:()=>{c.restore();}
    };
    nativeClearNamePutSurface(surface,host);
    nativePaintNamePutText(label,textBytes,surface,host);
  }

  private drawReachOverlay(){
    // 0x45218F consumes the live +0x50 flag and the +0x44..+0x47 exclusion
    // rectangle without modifying either field.
    if(!this.nativeRangeOverlayVisible())return;
    const cellCount=this.state.width*this.state.height;
    for(let index=0;index<cellCount;index++){
      const x=index%this.state.width,y=Math.floor(index/this.state.width);
      // Native 0x45218F skips only the cell rectangle returned by 0x453B6D.
      // Keeping +0x50 untouched is required because a zero flag makes the
      // predicate return zero for every cell and therefore draws all ranges.
      if(nativeBattlefieldCellVisible(
        this.battlefieldRangeView,
        x*TILE-this.cameraX,y*TILE-this.cameraY
      ))continue;
      const layers=nativeBattleCellOverlayLayers({
        movementCell:this.influence?.[index]??0xff,
        movementContext0x64:this.influenceContext0x64,
        manualMovement0x68:this.influenceManual0x68,
        attackCell:this.reach?.[index]??0xff,
        attackKind:this.reachKind
      });
      for(const layer of layers){
        if(layer.kind==='movement-hatch'){
          if(this.influence&&this.influence[index]!==0xff){
            this.drawRangeHatchCell(
              x,y,layer.paletteIndex,true
            );
          }
        }else if(layer.kind==='strategy-hatch'){
          const value=this.reach?.[index]??0xff;
          if(value!==0xff&&value!==0){
            this.drawRangeHatchCell(x,y,layer.paletteIndex,false);
          }
        }else if(
          this.markerImage
          &&this.battlefieldRangeView.bytes[0x1b85]!==0xff
        ){
          this.drawMarkerResourceOffset(x,y,layer.resourceOffset);
        }
    }
    }
  }

  private drawRangeHatchCell(
    x:number,y:number,paletteIndex:number,_includeZero:boolean
  ):void{
    const hatch=this.rangeHatch(paletteIndex);
    if(!hatch)return;
    this.context.drawImage(
      hatch,x*TILE-this.cameraX,MAP_TOP+y*TILE-this.cameraY
    );
  }

  private drawRangeHatch(
    range:number[],paletteIndex:number,includeZero:boolean
  ):void{
    const hatch=this.rangeHatch(paletteIndex);
    if(!hatch)return;
    for(let index=0;index<range.length;index++){
      const value=range[index];
      if(value===255||(!includeZero&&value===0))continue;
      const x=index%this.state.width,y=Math.floor(index/this.state.width);
      this.context.drawImage(
        hatch,x*TILE-this.cameraX,MAP_TOP+y*TILE-this.cameraY
      );
    }
  }

  private rangeHatch(paletteIndex:number):HTMLCanvasElement|undefined{
    const cached=this.rangeHatches.get(paletteIndex);
    if(
      cached
      &&this.battlefieldRangeView.bytes[0x6e]===(paletteIndex&0xff)
    )return cached;
    const palette=this.scenePalette;
    if(!palette)return undefined;
    const mask=nativeRangeHatchMask({
      viewBytes:this.battlefieldRangeView.bytes,
      paletteIndex,
      destination:new Uint8Array(0),
      destinationY:0,
      host:{call:()=>0}
    });
    const canvas=document.createElement('canvas');
    canvas.width=TILE;canvas.height=TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(TILE,TILE);
    const red=(palette[paletteIndex*3]??0)*16;
    const green=(palette[paletteIndex*3+1]??0)*16;
    const blue=(palette[paletteIndex*3+2]??0)*16;
    for(let pixel=0;pixel<mask.length;pixel++){
      if(mask[pixel]===0)continue;
      const target=pixel*4;
      image.data[target]=red;
      image.data[target+1]=green;
      image.data[target+2]=blue;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.rangeHatches.set(paletteIndex,canvas);
    return canvas;
  }

  private drawMarkerResourceOffset(
    x:number,y:number,resourceOffset:number|undefined
  ){
    if(resourceOffset===undefined)return;
    let index:number;
    if(resourceOffset===0x0cc0)index=0;
    else if(resourceOffset===0x15c0)index=1;
    else if(resourceOffset===0x1ec0)index=2;
    else if(resourceOffset>=0x8bc0&&resourceOffset<0xafc0){
      index=3+Math.trunc((resourceOffset-0x8bc0)/0x900);
    }else if(resourceOffset>=0xafc0&&resourceOffset<0x1b5e0){
      index=7+Math.trunc((resourceOffset-0xafc0)/0x900);
    }else if(resourceOffset>=0x1b5e0&&resourceOffset<0x1bfe0){
      index=9+Math.trunc((resourceOffset-0x1b5e0)/0x900);
    }else return;
    if(!this.markerImage)return;
    this.drawFrame(
      this.markerImage,index*TILE,0,TILE,TILE,
      x*TILE-this.cameraX,MAP_TOP+y*TILE-this.cameraY,TILE,TILE,false
    );
  }

  private drawBattlefieldHoverCursor():void{
    const view=this.battlefieldRangeView.bytes;
    const hoverX=view[0x54]??0xff;
    const hoverY=view[0x55]??0xff;
    if(hoverX===0xff||hoverY===0xff)return;
    const origin=hoverX|(hoverY<<8);
    for(let y=0;y<this.state.height;y++){
      for(let x=0;x<this.state.width;x++){
        const localX=Math.trunc((x*TILE-this.cameraX)/TILE)&0xff;
        const localY=Math.trunc((y*TILE-this.cameraY)/TILE)&0xff;
        if(!nativeRangeCursorContains({
          bytes:new Uint8Array(0),
          width:this.state.width,height:this.state.height,
          mode:view[0x61]??0,
          origin,x:localX,y:localY
        }))continue;
        this.drawMarkerResourceOffset(
          x,y,localX===hoverX&&localY===hoverY?0x1ec0:0x15c0
        );
      }
    }
  }

  private drawBattleMarkers(){
    const phase=this.animationPhase();
    for(const marker of this.state.markers){
      this.drawMarkerResourceOffset(
        marker.x,marker.y,
        nativeBattleMarkerResourceOffset(marker.kind,phase)
      );
    }
  }

  private drawNativeTerrainOverlays(){
    const context=this.context;
    const firePhase=this.animationPhase()&3;
    this.nativeFireOverlayFrame=firePhase;
    for(const [index,overlay] of this.state.terrainOverlay){
      if(overlay.appearance!==undefined){
        const tiles=this.nativeGateOverlayFrames(overlay.appearance);
        const x=index%this.state.width;
        const y=Math.trunc(index/this.state.width);
        for(let tile=0;tile<9;tile++){
          const targetX=x+tile%3-1;
          const targetY=y+Math.trunc(tile/3)-1;
          if(
            targetX<0||targetX>=this.state.width
            ||targetY<0||targetY>=this.state.height
          )continue;
          context.drawImage(
            tiles[tile]!,
            targetX*TILE-this.cameraX,MAP_TOP+targetY*TILE-this.cameraY,
            TILE,TILE
          );
        }
        continue;
      }
      const image=overlay.replacement===26&&this.fireOverlayFrames.length
        ?this.fireOverlayFrames[firePhase]
        :this.nativeTerrainIcons.get(overlay.replacement);
      if(!image)continue;
      const x=index%this.state.width;
      const y=Math.trunc(index/this.state.width);
      context.drawImage(
        image,x*TILE-this.cameraX,MAP_TOP+y*TILE-this.cameraY,
        TILE,TILE
      );
    }
  }

  private nativeGateOverlayIndices(appearance:number):Uint8Array[]{
    const cached=this.nativeGateIndexFrames.get(appearance);
    if(cached)return cached;
    const container=this.nativeGateContainer;
    if(!container)throw new Error('Native Gate.e5 container is unavailable');
    const resource=nativeReadE5Resource(
      container,(appearance*2-8)&0xffff
    ).output;
    if(!resource||resource.length<9*0x900){
      throw new RangeError(
        `Native Gate.e5 resource ${appearance} is missing or truncated`
      );
    }
    const frames=Array.from({length:9},(_,tile)=>
      resource.slice(tile*0x900,(tile+1)*0x900)
    );
    this.nativeGateIndexFrames.set(appearance,frames);
    return frames;
  }

  private nativeGateOverlayFrames(appearance:number):HTMLCanvasElement[]{
    const cached=this.nativeGateFrames.get(appearance);
    if(cached)return cached;
    const frames=this.nativeGateOverlayIndices(appearance).map(tile=>
      this.indexedFrame(tile,48,48,0,this.mapPalette)
    );
    this.nativeGateFrames.set(appearance,frames);
    return frames;
  }

  private drawDebugCoordinates(){
    if(!this.debugCoordinates)return;
    const context=this.context;
    context.save();
    context.font='11px Consolas,monospace';
    context.textAlign='center';
    context.lineWidth=3;
    context.strokeStyle='rgba(0,0,0,.9)';
    context.fillStyle='#fff3a8';
    for(const unit of this.state.units){
      if(this.nativeActorStatusClass(unit)===3||this.unitHidden(unit))continue;
      const x=this.unitX(unit)*TILE-this.cameraX+TILE/2;
      const y=TOP+this.unitY(unit)*TILE-this.cameraY+12;
      const label=`#${unit.slot} art${this.unitArt(unit)} `
        +`${this.unitX(unit)},${this.unitY(unit)}`;
      context.strokeText(label,x,y);
      context.fillText(label,x,y);
    }
    context.restore();
  }

  private drawStatusIcon(
    unit:S00UnitView,iconPosition?:{offset:number;x:number;y:number},
    destinationX=this.unitX(unit)*TILE-this.cameraX,
    destinationY=TOP+this.unitY(unit)*TILE-this.cameraY
  ){
    if(!iconPosition)return;
    const indexed=this.statusIconIndexRows.get(iconPosition.offset);
    const icon=indexed
      ?this.nativeStatusIconImage(iconPosition.offset,indexed)
      :this.statusIconImages.get(iconPosition.offset);
    if(!icon)return;
    this.context.drawImage(
      icon,destinationX+iconPosition.x,destinationY+iconPosition.y
    );
  }

  private nativeStatusIconImage(
    offset:number,row:{width:number;height:number;indices:Uint8Array}
  ):HTMLCanvasElement|undefined{
    const cached=this.nativeStatusIconImages.get(offset);
    if(cached)return cached;
    const palette=this.nativeScenePalette;
    if(!palette||row.indices.length<row.width*row.height)return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=row.width;canvas.height=row.height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(row.width,row.height);
    for(let pixel=0;pixel<row.width*row.height;pixel++){
      const index=row.indices[pixel]??0;
      if(index===0)continue;
      const target=pixel*4;
      const paletteOffset=index*3;
      image.data[target]=(palette[paletteOffset+1]??0)*16;
      image.data[target+1]=(palette[paletteOffset+2]??0)*16;
      image.data[target+2]=(palette[paletteOffset]??0)*16;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.nativeStatusIconImages.set(offset,canvas);
    return canvas;
  }

  private drawBattleText(unit:S00UnitView,text:string){
    const c=this.context;
    const unitId=this.unitId(unit);
    if(
      this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)!==3
      ||unitId>=0x200
    ){
      this.drawNativeMainBattleText(unit,text,unitId);
      return;
    }
    const characterOffset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
      -this.state.memory.base;
    const character={bytes:this.state.memory.bytes.subarray(
      characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
    )};
    const commonOffset=NATIVE_COMMON_RECORD_BASE-this.state.memory.base;
    const common={bytes:this.state.memory.bytes.subarray(
      commonOffset,commonOffset+0x2a8
    )};
    const config=this.configRecord();
    let layout=this.battleTextPanelLayout;
    const autoStackLayout=NATIVE_LEGACY_BATTLE_TEXT_STACK_LAYOUT;
    const host={
      mainWindow:'battle',
      runtimeModeIsThree:()=>this.state.memory.readU8(NATIVE_RUNTIME_MODE_BASE)===3,
      windowWidth:()=>VIEW_W,
      windowHeight:()=>VIEW_H,
      configRecord:config,
      keyRecord:config,
      lastTextRecord:this.battleTextLastRecord,
      paneFlag:this.battleTextPaneFlag,
      captureBuffer:new Uint8Array(0x10*0x10),
      unitRecord:(index:number)=>{
        const offset=NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE
          -this.state.memory.base;
        return{bytes:this.state.memory.bytes.subarray(
          offset,offset+NATIVE_CHARACTER_SIZE
        )};
      },
      recordIdentity:()=>characterOffset,
      readWord:(_pointer:number)=>((this.unitY(unit)&0xff)<<8)
        |(this.unitX(unit)&0xff),
      defaultStackLayout:()=>autoStackLayout,
      layoutSink:(value:typeof autoStackLayout&{
        panelX:number;panelY:number;captureX:number;captureY:number;
        horizontal:number;isActor:boolean;
      })=>{
        layout=this.battleTextPanelLayout={
          ...value,width:0x1b0,height:0x60
        };
      },
      portraitIndex:(record:NativeRecord)=>nativePortraitIndex(record,common),
      call:(address:string,...args:unknown[])=>{
        if(address==='455e44')return this.state.width*0x30;
        if(address==='455e6b')return this.state.height*0x30;
        if(address==='451a4f'||address==='451a93')return this.cameraX;
        if(address==='451a60'||address==='451aa4')return this.cameraY;
        if(address==='477adc')return unit.slot;
        if(address==='418c90')return this.nativeActorStatusClass(unit);
        if(address==='403360')return 0x70000000;
        if(address==='42c8b0')return args[2] instanceof Uint8Array
          ?args[2].length:1;
        if(address==='407757'){
          const record=args[0];
          if(record&&typeof record==='object'&&'bytes'in record
            &&record.bytes instanceof Uint8Array)nativeFormatUnitName(record as NativeRecord);
          return 0;
        }
        return 0;
      }
    };
    nativePresentLegacyBattleText42cb6d(
      nativeEncodeGbkText(text),unitId,0,host
    );
    const portraitIndex=nativePortraitIndex(character,common);
    if(this.battleTextPanelLayout){
      this.battleTextPanelLayout.portraitIndex=portraitIndex;
    }
    this.battleTextPaneFlag=host.paneFlag;
    this.battleTextLastRecord=host.lastTextRecord;
    if(layout){
      const {
        panelX,panelY,captureX,captureY,horizontal,orientation,width,height
      }=layout;
      const captured=layout.isActor
        ?c.getImageData(captureX,captureY,0x10,0x10)
        :undefined;
      this.paintNativeBattleTextPanel(panelX,panelY,width,height);
      if(layout.isActor){
        if(orientation===0){
          this.drawNativeBattleTextImage(
            'pointerVertical',captureX,captureY,false,true
          );
        }else if(orientation===1){
          this.drawNativeBattleTextImage(
            'pointerHorizontal',captureX,captureY,true,false
          );
        }else if(orientation===2){
          this.drawNativeBattleTextImage(
            'pointerVertical',captureX,captureY
          );
        }else{
          this.drawNativeBattleTextImage(
            'pointerHorizontal',captureX,captureY
          );
        }
      }
      this.drawNativeFontText(
        this.nativeUnitName(unit),panelX+horizontal+0x10,
        panelY+NATIVE_BATTLE_TEXT_NAME_ORIGIN_Y,{
          color:'#0000f0',maxWidth:0x150
      });
      const portrait=this.portraitImage(portraitIndex);
      if(portrait)c.drawImage(
        portrait,panelX+horizontal+0x168,panelY+8
      );
      c.fillStyle=this.nativeBattleTextColor(0x12);
      c.fillRect(
        panelX+horizontal+0x20,panelY+0x1a,0x120,0x40
      );
      this.drawNativeBattleTextImage(
        horizontal===0
          ?'pointerVerticalAlternate':'pointerHorizontalAlternate',
        panelX+horizontal+0x150,panelY+0x3c
      );
      this.drawNativeBattleTextImage(
        'leftCap',panelX+horizontal+0x10,panelY+0x1a
      );
      this.drawNativeBattleTextImage(
        'rightCap',panelX+horizontal+0x140,panelY+0x1a
      );
      this.wrapNativeText(text,0x120).slice(0,3).forEach((line,index)=>{
        this.drawNativeFontText(
          line,panelX+horizontal+0x20,
          panelY+NATIVE_BATTLE_TEXT_ROW_ORIGIN_Y+index*0x14,{
            color:'#000000',maxWidth:0x120
          }
        );
      });
      if(captured)c.putImageData(captured,captureX,captureY);
      return;
    }
    this.battleTextPanelLayout=undefined;
    const lines=text.split('\n');
    const width=Math.max(...lines.map(line=>
      this.nativeTextDisplayUnits(line)*8
    ))+22;
    const height=lines.length*24+16;
    const x=Math.max(6,Math.min(
      VIEW_W-width-6,
      this.unitX(unit)*TILE-this.cameraX+TILE/2-width/2
    ));
    const y=Math.max(
      TOP+4,this.unitY(unit)*TILE+TOP-this.cameraY-height-8
    );
    c.fillStyle='rgba(199,199,189,0.96)';
    c.fillRect(x,y,width,height);
    c.strokeStyle='#f0ead0';
    c.lineWidth=2;
    c.strokeRect(x+1,y+1,width-2,height-2);
    lines.forEach((line,index)=>{
      this.drawNativeFontText(
        line,x+11,y+24+index*24,{
          color:'#181818',maxWidth:width-22
        }
      );
    });
  }

  private drawNativeMainBattleText(
    unit:S00UnitView,text:string,unitId:number
  ):void{
    const uiRecord={bytes:new Uint8Array(0x20)};
    const uiView=new DataView(uiRecord.bytes.buffer);
    uiView.setUint32(0x14,VIEW_W,true);
    uiView.setUint32(0x18,VIEW_H,true);
    const config=this.configRecord();
    const active=unitId<0x200;
    const characterOffset=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE
      -this.state.memory.base;
    const character=active?{bytes:this.state.memory.bytes.subarray(
      characterOffset,characterOffset+NATIVE_CHARACTER_SIZE
    )}:undefined;
    const commonOffset=NATIVE_COMMON_RECORD_BASE-this.state.memory.base;
    const common={bytes:this.state.memory.bytes.subarray(
      commonOffset,commonOffset+0x2a8
    )};
    const portraitIndex=character
      ?nativePortraitIndex(character,common):0;
    const effectTable=this.nativeBattleEffectTable??[];
    const effectHost={
      effectTable,
      record:(pointer:number)=>{
        const index=Math.trunc((pointer>>>0-0x0049cf68)/0x40);
        return effectTable[index]??{bytes:new Uint8Array(0x40)};
      }
    };
    const effectPosition=character&&effectTable.length
      ?nativeResolveEffectPosition4289f8(character,effectHost):undefined;
    const effectType=character&&effectTable.length
      ?nativeResolveEffectType428a69(character,effectHost):0xff;
    const effectResourceOffset=effectType===0xff
      ?undefined
      :effectType===1?0x840:0xa80;
    let effectIconX:number|undefined;
    let effectIconY:number|undefined;
    let panelX=(VIEW_W>>1)-0xa0;
    let panelY=((VIEW_H-0x5a)>>1)-0x10;
    let panelWidth=0x150;
    let panelHeight=0x90;
    const host:NativeBattleTextPanelHost={
        runtimeModeIsThree:()=>false,
        windowWidth:()=>VIEW_W,windowHeight:()=>VIEW_H,
        uiRecord,configRecord:config,keyRecord:config,
        handlerPointer:0,
        lastTextRecord:typeof this.battleTextLastRecord==='number'
          ?this.battleTextLastRecord:0,
        paneFlag:this.battleTextPaneFlag,
        iconBuffer:new Uint8Array(0x18*0x18),
        textRecord:()=>character?{
          record:character,handle:NATIVE_CHARACTER_BASE
            +unitId*NATIVE_CHARACTER_SIZE
        }:undefined,
        effectPosition:()=>effectPosition,effectType:()=>effectType,
        portraitIndex:()=>portraitIndex,
        call:(address,...args)=>{
          if(address==='47e251'&&active&&effectType!==0xff){
            effectIconX=Number(args[0])|0;
            effectIconY=Number(args[1])|0;
          }
          if(address==='4735bb'){
            panelX=Number(args[1])|0;
            panelY=Number(args[2])|0;
            panelWidth=Number(args[3])|0;
            panelHeight=Number(args[4])|0;
            return 0;
          }
          if(address==='473202'){
            panelX=Number(args[0])|0;
            panelY=Number(args[1])|0;
            panelWidth=Number(args[2])|0;
            panelHeight=Number(args[3])|0;
            return 0;
          }
          if(address==='42c8b0')return 1;
          return 0;
        }
      };
    nativePresentBattleText(nativeEncodeGbkText(text),unitId,0,host);
    this.battleTextPaneFlag=host.paneFlag;
    this.battleTextLastRecord=host.lastTextRecord;
    this.battleTextPanelLayout={
      panelX,panelY,captureX:panelX,captureY:panelY,
      horizontal:0,orientation:0,isActor:false,
      width:panelWidth,height:panelHeight,portraitIndex:0,
      effectType,effectX:effectPosition?.x,effectY:effectPosition?.y,
      effectResourceOffset
    };
    this.paintNativeBattleTextPanel(
      panelX,panelY,panelWidth,panelHeight
    );
    if(active){
      const horizontal=host.paneFlag!==0?0x50:0;
      const portraitX=host.paneFlag!==0
        ?panelX+0x08:panelX+0x168;
      const portraitY=panelY+8;
      if(effectIconX!==undefined&&effectIconY!==undefined){
        this.drawNativeMarkEffectMarker(
          effectType,effectIconX,effectIconY
        );
      }
      const portrait=this.portraitImage(portraitIndex);
      if(portrait)this.context.drawImage(
        portrait,portraitX,portraitY
      );
      this.drawNativeFontText(
        this.nativeUnitName(unit),panelX+horizontal+0x10,
        panelY+NATIVE_BATTLE_TEXT_NAME_ORIGIN_Y,{
          color:'#0000f0',maxWidth:0x150
        }
      );
      this.wrapNativeText(text,0x120).slice(0,3).forEach((line,index)=>{
        this.drawNativeFontText(
          line,panelX+horizontal+0x20,
          panelY+NATIVE_BATTLE_TEXT_ROW_ORIGIN_Y+index*0x14,{
            color:'#000000',maxWidth:0x120
          }
        );
      });
      this.battleTextPanelLayout={
        panelX,panelY,captureX:panelX,captureY:panelY,
        horizontal,orientation:0,isActor:true,
        width:panelWidth,height:panelHeight,portraitIndex,
        effectType,effectX:effectPosition?.x,effectY:effectPosition?.y,
        effectResourceOffset,effectIconX,effectIconY,portraitX,portraitY
      };
      return;
    }
    this.wrapNativeText(text,0x120).slice(0,4).forEach((line,index)=>{
      this.drawNativeFontText(
        line,panelX+0x18,panelY+0x14+index*0x1e,{
          color:'#000000',maxWidth:0x120
        }
      );
    });
  }

  private drawStoryText(){
    if(!this.storyTextLines.length)return;
    const c=this.context;
    const color=this.nativeScenePaletteColor(0x12);
    this.storyTextLines.forEach((line,index)=>{
      const row=this.storyTextRows[index]??(0x170+index*0x18);
      this.drawNativeFontText(
        line,8,row+Math.trunc(NATIVE_GDI_TEXT_METRICS.height/2),{
          color,maxWidth:0x280-8
        }
      );
    });
  }

  private drawStoryTextBackdrop(){
    if(this.storyTextBackdrop){
      this.context.putImageData(this.storyTextBackdrop,0,0x168);
    }
  }

  private updateStoryTextPanelIndices(){
    if(!this.storyTextBackdrop&&!this.storyTextLines.length){
      this.storyTextPanelIndices=undefined;
      return;
    }
    this.storyTextPanelIndices=this.nativeCanvasIndexRegion(
      0,0x168,0x280,0x50
    );
  }

  private portraitImage(index:number):HTMLCanvasElement|undefined{
    const key=`${this.state.mapId}:${index}`;
    const cached=this.portraitImages.get(key);
    if(cached)return cached;
    const bank=this.portraitBank;
    if(!bank)return undefined;
    const face=bank.faces.find(row=>row.index===index);
    const palette=selectPortraitPalette(bank.palettes,this.state.mapId);
    if(!face||!palette)return undefined;
    const pixels=decodeBase64Bytes(face.pixelsBase64);
    const colors=decodeBase64Bytes(palette.nativeBgrBase64);
    const canvas=document.createElement('canvas');
    canvas.width=bank.width;canvas.height=bank.height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(bank.width,bank.height);
    for(let pixel=0;pixel<pixels.length;pixel++){
      const rgb=nativePortraitRgb(colors,pixels[pixel]!);
      const target=pixel*4;
      image.data[target]=rgb[0];
      image.data[target+1]=rgb[1];
      image.data[target+2]=rgb[2];
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.portraitImages.set(key,canvas);
    return canvas;
  }

  private configRecord(){
    const offset=NATIVE_ANIMATION_CONFIG_BASE-this.state.memory.base;
    return {bytes:this.state.memory.bytes.subarray(offset,offset+0x20)};
  }

  private animationPhase():number{
    return this.nativeAnimationPhaseOverride??this.configRecord().bytes[5]??0;
  }

  private unitRecord(unit:S00UnitView){
    const slot=unit.slot;
    if(!Number.isInteger(slot)||slot<0||slot>=0x73){
      throw new RangeError(`Native battle actor slot ${slot} is out of range`);
    }
    const offset=0x004b2c50+slot*0x24-this.state.memory.base;
    if(offset<0||offset+0x24>this.state.memory.bytes.length){
      throw new RangeError(`Native battle actor slot ${slot} is outside memory`);
    }
    return {bytes:this.state.memory.bytes.subarray(offset,offset+0x24)};
  }

  private unitHp(unit:S00UnitView):number{
    return this.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x10);
  }

  private unitMp(unit:S00UnitView):number{
    return this.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x14);
  }

  private unitId(unit:S00UnitView):number{
    const bytes=this.unitRecord(unit).bytes;
    return bytes[0]!|(bytes[1]!<<8);
  }

  private unitArt(unit:S00UnitView):number{
    const actor=this.unitRecord(unit);
    const characterAddress=NATIVE_CHARACTER_BASE+this.unitId(unit)
      *NATIVE_CHARACTER_SIZE;
    const offset=characterAddress-this.state.memory.base;
    const character={bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_CHARACTER_SIZE
    )};
    return nativeUnitSpecialIndex(
      nativeUnitMovementArt(character),actor.bytes[5]??0xff
    );
  }

  private unitCharacterByte(unit:S00UnitView,offset:number,fallback:number):number{
    const address=NATIVE_CHARACTER_BASE+this.unitId(unit)*NATIVE_CHARACTER_SIZE
      -this.state.memory.base+offset;
    return this.state.memory.bytes[address]??fallback;
  }

  private unitClassId(unit:S00UnitView):number{
    return this.unitCharacterByte(unit,0x2b,0xff);
  }

  private unitLevel(unit:S00UnitView):number{
    return this.unitCharacterByte(unit,0x2c,0xff);
  }

  private unitMaximumHp(unit:S00UnitView):number{
    const actor=this.unitRecord(unit);
    const characterAddress=NATIVE_CHARACTER_BASE+this.unitId(unit)
      *NATIVE_CHARACTER_SIZE;
    const offset=characterAddress-this.state.memory.base;
    const character={bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_CHARACTER_SIZE
    )};
    const view=new DataView(
      character.bytes.buffer,character.bytes.byteOffset,character.bytes.byteLength
    );
    const slots=Array.from({length:3},(_,slot)=>({
      slot,itemId:character.bytes[0x2e+slot*3]??0xff,
      byte1:character.bytes[0x2f+slot*3]??0,
      byte2:character.bytes[0x30+slot*3]??0
    }));
    return nativeCharacterMaxHp(
      view.getUint32(0x1c,true),
      nativeEquipmentAttributeTotal(slots,equipmentAttributes,5)
    );
  }

  private unitMaximumMp(unit:S00UnitView):number{
    const characterAddress=NATIVE_CHARACTER_BASE+this.unitId(unit)
      *NATIVE_CHARACTER_SIZE;
    const offset=characterAddress-this.state.memory.base;
    const character={bytes:this.state.memory.bytes.subarray(
      offset,offset+NATIVE_CHARACTER_SIZE
    )};
    const slots=Array.from({length:3},(_,slot)=>({
      slot,itemId:character.bytes[0x2e+slot*3]??0xff,
      byte1:character.bytes[0x2f+slot*3]??0,
      byte2:character.bytes[0x30+slot*3]??0
    }));
    return nativeCharacterMaxMp(
      character.bytes[0x20]??0,
      nativeEquipmentAttributeTotal(slots,equipmentAttributes,6)
    );
  }

  private unitEquipmentSlots(unit:S00UnitView):Array<{
    slot:number;itemId:number;byte1:number;byte2:number;
  }>{
    const unitId=this.unitId(unit);
    if(unitId>=0x200)return [];
    const address=NATIVE_CHARACTER_BASE+unitId*NATIVE_CHARACTER_SIZE;
    const offset=address-this.state.memory.base;
    if(offset<0||offset+NATIVE_CHARACTER_SIZE>this.state.memory.bytes.length){
      return [];
    }
    const bytes=this.state.memory.bytes.subarray(
      offset,offset+NATIVE_CHARACTER_SIZE
    );
    return Array.from({length:3},(_,slot)=>({
      slot,itemId:bytes[0x2e+slot*3]??0xff,
      byte1:bytes[0x2f+slot*3]??0,
      byte2:bytes[0x30+slot*3]??0
    }));
  }

  private unitX(unit:S00UnitView):number{
    return this.unitRecord(unit).bytes[6]!;
  }

  private unitY(unit:S00UnitView):number{
    return this.unitRecord(unit).bytes[7]!;
  }

  private unitDirection(unit:S00UnitView):number{
    return this.unitRecord(unit).bytes[0x0f]!&3;
  }

  private unitStatusFlags(unit:S00UnitView):number{
    return this.unitRecord(unit).bytes[0x1e]!;
  }

  private unitHidden(unit:S00UnitView):boolean{
    const record=this.unitRecord(unit).bytes;
    return this.nativeActorStatusClass(unit)!==2
      ||((record[0x0d]??0)&0x80)!==0
      ||(record[0x20]??1)===0;
  }

  private nativeActorStatusClass(unit:S00UnitView){
    return this.unitRecord(unit).bytes[0x0c]??0xff;
  }

  private unitImage(unit:S00UnitView){
    if(this.nativeActorStatusClass(unit)===3)return undefined;
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
    );
    if(overlay.statusColor){
      const status=this.statusUnitImage(this.unitArt(unit),overlay.darkened);
      if(status)return status;
    }
    return overlay.darkened?this.actedUnitImages.get(this.unitArt(unit))
      ??this.unitImages.get(this.unitArt(unit)):this.unitImages.get(this.unitArt(unit));
  }

  private statusUnitImage(art:number,darkened:boolean):HTMLCanvasElement|undefined{
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    const source=this.rawMovementImages.get(art);
    if(!palette||!lookup||!source||source.length<528*48)return undefined;
    const key=`${art}:${Number(darkened)}`;
    const cached=this.statusUnitImages.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=528;canvas.height=48;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const pixels=context.createImageData(528,48);
    for(let pixel=0;pixel<528*48;pixel++){
      let index=source[pixel]??0;
      if(darkened)index=nativeDarkenedColorPixel(index,4,palette,lookup);
      index=nativeStatusColorPixel(index,palette,lookup);
      if(index===0)continue;
      const target=pixel*4;
      // Native palette channels are stored B,R,G.
      pixels.data[target]=(palette[index*3+1]??0)*16;
      pixels.data[target+1]=(palette[index*3+2]??0)*16;
      pixels.data[target+2]=(palette[index*3]??0)*16;
      pixels.data[target+3]=255;
    }
    context.putImageData(pixels,0,0);
    this.statusUnitImages.set(key,canvas);
    return canvas;
  }

  private terrainClippedUnitFrame(
    unit:S00UnitView,image:CanvasImageSource,frame:number,mirrored:boolean,
    keySuffix=''
  ):HTMLCanvasElement|undefined{
    const terrain=this.state.terrain[
      this.unitY(unit)*this.state.width+this.unitX(unit)
    ]??0xff;
    const offset=nativeUnitTerrainMaskOffset(terrain,TILE);
    if(offset===undefined){
      if(terrain===(specialTerrainLayers as SpecialTerrainLayerDocument).terrain){
        return this.specialTerrainClippedUnitFrame(
          unit,image,frame,mirrored,keySuffix
        );
      }
      return undefined;
    }
    const blocked=this.unitTerrainMaskRows.get(`${offset}:${TILE}`);
    if(!blocked)return undefined;
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
    );
    const key=`${this.unitArt(unit)}:${frame}:${terrain}:${Number(mirrored)}:`
      +`${Number(overlay.darkened)}:${Number(overlay.statusColor)}:${keySuffix}`;
    const cached=this.terrainClippedUnitImages.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=TILE;canvas.height=TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    if(mirrored){
      context.translate(TILE,0);
      context.scale(-1,1);
    }
    context.drawImage(
      image,frame*TILE,0,TILE,TILE,0,0,TILE,TILE
    );
    const pixels=context.getImageData(0,0,TILE,TILE);
    for(let y=0;y<TILE;y++){
      for(let x=0;x<TILE;x++){
        const maskX=mirrored?TILE-1-x:x;
        if(blocked[y*TILE+maskX])pixels.data[(y*TILE+x)*4+3]=0;
      }
    }
    context.putImageData(pixels,0,0);
    this.terrainClippedUnitImages.set(key,canvas);
    return canvas;
  }

  private specialTerrainClippedUnitFrame(
    unit:S00UnitView,image:CanvasImageSource,frame:number,mirrored:boolean,
    keySuffix=''
  ):HTMLCanvasElement|undefined{
    const direction=this.unitDirection(unit);
    const phase=this.animationPhase()&1;
    const row=(specialTerrainLayers as SpecialTerrainLayerDocument).rows.find(
      candidate=>candidate.size===TILE
        &&candidate.direction===direction&&candidate.phase===phase
    );
    if(!row)return undefined;
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),this.unitHp(unit)
    );
    const key=`special:${this.unitArt(unit)}:${frame}:${direction}:${phase}:`
      +`${Number(mirrored)}:${Number(overlay.darkened)}:`
      +`${Number(overlay.statusColor)}:${keySuffix}`;
    const cached=this.terrainClippedUnitImages.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=TILE;canvas.height=TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    if(mirrored){
      context.translate(TILE,0);
      context.scale(-1,1);
    }
    context.drawImage(
      image,frame*TILE,0,TILE,TILE,0,0,TILE,TILE
    );
    const pixels=context.getImageData(0,0,TILE,TILE);
    const palette=this.nativeScenePalette;
    const layerMirrored=mirrored!==(direction===1);
    for(let y=0;y<TILE;y++){
      for(let x=0;x<TILE;x++){
        const sourceX=layerMirrored?TILE-1-x:x;
        const pixel=y*TILE+x;
        const target=pixel*4;
        if(row.blocked[y*TILE+sourceX]){
          pixels.data[target+3]=0;
        }
        const overlayIndex=row.overlay[y*TILE+sourceX]??0;
        if(overlayIndex===0||!palette)continue;
        pixels.data[target]=(palette[overlayIndex*3+1]??0)*16;
        pixels.data[target+1]=(palette[overlayIndex*3+2]??0)*16;
        pixels.data[target+2]=(palette[overlayIndex*3]??0)*16;
        pixels.data[target+3]=255;
      }
    }
    context.putImageData(pixels,0,0);
    this.terrainClippedUnitImages.set(key,canvas);
    return canvas;
  }

  private terrainClippedAttackFrame(
    unit:S00UnitView,image:CanvasImageSource,sourceX:number,sourceY:number,
    mirrored:boolean,keySuffix:string
  ):HTMLCanvasElement|undefined{
    const terrain=this.state.terrain[
      this.unitY(unit)*this.state.width+this.unitX(unit)
    ]??0xff;
    const offset=nativeUnitTerrainMaskOffset(terrain,ATTACK_TILE);
    if(offset===undefined){
      if(terrain===(specialTerrainLayers as SpecialTerrainLayerDocument).terrain){
        return this.specialTerrainClippedAttackFrame(
          unit,image,sourceX,sourceY,mirrored,keySuffix
        );
      }
      return undefined;
    }
    const blocked=this.unitTerrainMaskRows.get(
      `${offset}:${ATTACK_TILE}`
    );
    if(!blocked)return undefined;
    const key=`${keySuffix}:${terrain}:${Number(mirrored)}`;
    const cached=this.terrainClippedAttackImages.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=ATTACK_TILE;canvas.height=ATTACK_TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    if(mirrored){
      context.translate(ATTACK_TILE,0);
      context.scale(-1,1);
    }
    context.drawImage(
      image,sourceX,sourceY,ATTACK_TILE,ATTACK_TILE,
      0,0,ATTACK_TILE,ATTACK_TILE
    );
    const pixels=context.getImageData(0,0,ATTACK_TILE,ATTACK_TILE);
    for(let y=0;y<ATTACK_TILE;y++){
      for(let x=0;x<ATTACK_TILE;x++){
        const maskX=mirrored?ATTACK_TILE-1-x:x;
        if(blocked[y*ATTACK_TILE+maskX]){
          pixels.data[(y*ATTACK_TILE+x)*4+3]=0;
        }
      }
    }
    context.putImageData(pixels,0,0);
    this.terrainClippedAttackImages.set(key,canvas);
    return canvas;
  }

  private specialTerrainClippedAttackFrame(
    unit:S00UnitView,image:CanvasImageSource,sourceX:number,sourceY:number,
    mirrored:boolean,keySuffix:string
  ):HTMLCanvasElement|undefined{
    const direction=this.unitDirection(unit);
    const phase=this.animationPhase()&1;
    const row=(specialTerrainLayers as SpecialTerrainLayerDocument).rows.find(
      candidate=>candidate.size===ATTACK_TILE
        &&candidate.direction===direction&&candidate.phase===phase
    );
    if(!row)return undefined;
    const key=`special-attack:${keySuffix}:${direction}:${phase}:`
      +`${Number(mirrored)}`;
    const cached=this.terrainClippedAttackImages.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=ATTACK_TILE;canvas.height=ATTACK_TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    if(mirrored){
      context.translate(ATTACK_TILE,0);
      context.scale(-1,1);
    }
    context.drawImage(
      image,sourceX,sourceY,ATTACK_TILE,ATTACK_TILE,
      0,0,ATTACK_TILE,ATTACK_TILE
    );
    const pixels=context.getImageData(0,0,ATTACK_TILE,ATTACK_TILE);
    const palette=this.nativeScenePalette;
    const layerMirrored=mirrored!==(direction===1);
    for(let y=0;y<ATTACK_TILE;y++){
      for(let x=0;x<ATTACK_TILE;x++){
        const maskX=layerMirrored?ATTACK_TILE-1-x:x;
        if(row.blocked[y*ATTACK_TILE+maskX]){
          pixels.data[(y*ATTACK_TILE+x)*4+3]=0;
        }
      }
    }
    if(palette){
      for(let y=0;y<TILE;y++){
        for(let x=0;x<TILE;x++){
          const overlayX=layerMirrored?TILE-1-x:x;
          const index=row.overlay[y*TILE+overlayX]??0;
          if(index===0)continue;
          const target=((y+8)*ATTACK_TILE+x+8)*4;
          pixels.data[target]=(palette[index*3+1]??0)*16;
          pixels.data[target+1]=(palette[index*3+2]??0)*16;
          pixels.data[target+2]=(palette[index*3]??0)*16;
          pixels.data[target+3]=255;
        }
      }
    }
    context.putImageData(pixels,0,0);
    this.terrainClippedAttackImages.set(key,canvas);
    return canvas;
  }

  private attackSpriteImage(
    resourceIndex:number,source:Uint8Array,bank:number,frame:number,
    flashStages:readonly number[]
  ):HTMLCanvasElement|undefined{
    const key=`${resourceIndex}:${bank}:${frame}:${flashStages.join(',')}`;
    return this.indexedSpriteImage(
      this.attackFlashImages,key,source,nativeAttackAtlasFrameOffset(bank,frame),
      ATTACK_TILE,ATTACK_TILE,flashStages,false
    );
  }

  private specialSpriteImage(
    resourceIndex:number,source:Uint8Array,frame:number,
    flashStages:readonly number[],critical:boolean
  ):HTMLCanvasElement|undefined{
    const key=`${resourceIndex}:${frame}:${flashStages.join(',')}:${Number(critical)}`;
    return this.indexedSpriteImage(
      this.specialFlashImages,key,source,frame*TILE*TILE,TILE,TILE,
      flashStages,critical
    );
  }

  private indexedSpriteImage(
    cache:Map<string,HTMLCanvasElement>,key:string,source:Uint8Array,offset:number,
    width:number,height:number,flashStages:readonly number[],critical=false
  ):HTMLCanvasElement|undefined{
    const palette=this.nativeScenePalette,lookup=this.nativePaletteLookup;
    if(!palette||!lookup||offset+width*height>source.length)return undefined;
    const cached=cache.get(key);
    if(cached)return cached;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const pixels=context.createImageData(width,height);
    for(let pixel=0;pixel<width*height;pixel++){
      let index=source[offset+pixel]??0;
      for(const strength of flashStages){
        index=nativeFlashColorPixel(index,strength,palette,lookup);
      }
      const output=critical
        ?nativeStatusColorPixel(index,palette,lookup,15,15,4):index;
      if(output===0)continue;
      const target=pixel*4;
      pixels.data[target]=(palette[output*3+1]??0)*16;
      pixels.data[target+1]=(palette[output*3+2]??0)*16;
      pixels.data[target+2]=(palette[output*3]??0)*16;
      pixels.data[target+3]=255;
    }
    context.putImageData(pixels,0,0);
    cache.set(key,canvas);
    return canvas;
  }

  private mirrorsFrame(unit:S00UnitView,frame:number):boolean{
    return (this.unitRecord(unit).bytes[0x0d]&8)!==0
      &&[4,5,8].includes(frame);
  }

  private drawFrame(
    image:CanvasImageSource,
    sourceX:number,
    sourceY:number,
    sourceWidth:number,
    sourceHeight:number,
    destinationX:number,
    destinationY:number,
    destinationWidth:number,
    destinationHeight:number,
    flip:boolean
  ){
    if(!flip){
      this.context.drawImage(
        image,sourceX,sourceY,sourceWidth,sourceHeight,
        destinationX,destinationY,destinationWidth,destinationHeight
      );
      return;
    }
    this.context.save();
    this.context.translate(destinationX+destinationWidth,destinationY);
    this.context.scale(-1,1);
    this.context.drawImage(
      image,sourceX,sourceY,sourceWidth,sourceHeight,
      0,0,destinationWidth,destinationHeight
    );
    this.context.restore();
  }

}

function waitUntil(deadline:number){
  return new Promise<void>(resolve=>setTimeout(resolve,Math.max(0,deadline-performance.now())));
}

