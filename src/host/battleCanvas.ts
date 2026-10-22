import type {S00State,S00UnitView} from '../native/state/s00';
import terrainNames from '../../data/mappings/terrain-names.json';
import {
  nativeClearNamePutSurface,
  nativeHideNameTooltip,nativeNameTooltipLayout,
  nativePaintNamePutText,
  nativeSelectHoveredTerrain,
  type NativeNameTooltipState
} from '../native/functions/nameTooltip';
import {
  nativeMovementCameraStep,nativeMovementFrames,NATIVE_DIRECTIONS
} from '../native/functions/movement';
import {
  NATIVE_ANIMATION_CONFIG_BASE,NATIVE_IDLE_WAIT_MS,
  nativeActorIdleFrame,nativeActorRenderOverlay,nativeAttackBankSelection,
  nativeAttackAtlasFrameOffset,nativeAttackHitVisual,nativeAttackPresentationTimeline,
  nativeDamageDisplayFrames,nativeHitSpriteMirrored,nativeUnitVanishTimeline
} from '../native/functions/animation';
import {
  NATIVE_BATTLE_HUD_CLASS_REGISTRARS,NATIVE_BATTLE_HUD_LAYOUT,
  NATIVE_BATTLE_HUD_SURFACE_LAYOUT,
  nativeCreateBattleHud,type NativeBattleHudControl,
  nativeMaximizeBattleWindow,
  nativeBattleWindowMinMaxInfo,
  nativeMinimizeBattleWindow,
  nativeRenderBattleMapName,nativeRenderBattleTurnName,
  nativeRestoreBattleWindow,type NativeBattleHeaderPaintHost,
  type NativeWindowClassRegistration
} from '../native/functions/battleHud';
import {
    NATIVE_RANGE_TILE_SIZE,
    nativeBattleCellOverlayLayers,nativeBattlefieldCellVisible,
    nativeBattleMarkerResourceOffset,
    nativeInitializeBattlefieldRangeView,nativeRangeHatchMask,
    nativeSetBattlefieldOverlayMask,nativeUpdateBattlefieldCursorCell
} from '../native/functions/battlefieldRange';
import type {
  NativeAdditionalAttackVisual,NativeAttackTimelineFrame,NativeAttackVisual,
  NativeAuxiliaryPresentation,NativeUnitVanishFrame,NativeUnitVanishMode
} from '../native/functions/animation';
import {nativeFacingBetween} from '../native/functions/facing';
import {nativeDeadline} from '../native/functions/clock';
import {
  nativeClearActorFlag0d,nativeIncrementActorByte05
} from '../native/functions/recordFields';
import {nativeSetRecordByte0dBits} from '../native/functions/recordLeaves';
import {
  nativeBuildPaletteLookup,nativeDarkenedColorPixel,nativeFlashColorPixel,
  nativeBlendIndexedAndDraw,nativeBlendIndexedPixels,
  nativePaletteColorIndex,nativeStatusColorPixel
} from '../native/functions/palette';
import {
  nativeDrawSurfaceRectangle,nativeSetSurfaceDrawMode,
  nativeSetSurfaceDrawParameters,
  nativeSetSurfacePattern,type NativeSurfaceDrawState,
  type NativeSurfacePatternState,type NativeSurfaceRectangleState
} from '../native/functions/windowDrawingState';
import {
  nativeFillSurfacePattern
} from '../native/functions/surfaceBlit';
import {
  nativeDrawButtonIcon,nativePaintComboItem,nativeResolveButtonPaint
} from '../native/functions/uiDrawingWrappers';
import {nativeFitTabWidths} from '../native/functions/toolbarControl';
import {
  nativeBattleCellToClient,nativeCameraFollowActor,nativeCenterCameraOnTile
} from '../native/functions/camera';
import {
  NATIVE_WEATHER_CONFIG_BASE,nativeWeatherDisplayIndex
} from '../native/functions/weather';
import {
  NATIVE_DIGIT_HEIGHT,NATIVE_DIGIT_WIDTH,nativeDigitGlyph,
  nativeExpandGlyphMask,nativeExpandShadowMask,
  nativeRasterizeDoubleByteGlyph,nativeRasterizeSingleByteGlyph,
  type NativeGlyphRasterHost
} from '../native/functions/font';
import {
  NATIVE_PARTY_SETUP_COUNT_FORMAT,NATIVE_PARTY_SETUP_OFFSETS,
  nativePartySetupCandidateX,
  nativePartySetupCandidateY,nativePartySetupConfirmationEnabled,
  nativePartySetupSelectedCandidate,nativeRefreshPartySetupDetails,
  type NativePartySetupState
} from '../native/functions/partySetup';
import {nativeFormatTextVarargs} from '../native/functions/textFormat';
import {
  createNativeTextState,nativeProcessTextByte,nativeTextSetLineX
} from '../native/functions/textState';
import {
  nativeLayoutConfirmDialog,
  type NativeConfirmDialogLayoutHost,
  type NativeConfirmDialogRect
} from '../native/functions/confirmDialog';
import {
  nativePaintSaveListRow,type NativeSaveListHeader
} from '../native/save/list';
import {
  NATIVE_ROSTER_COLUMN_LABELS,nativeCompareRosterRows,nativePaintRosterRow,
  nativeRosterColumnWidth,type NativeRosterRow
} from '../native/functions/rosterOverview';
import {
  nativeActivateRosterRow,nativeDispatchRosterDialogMessage,
  nativeInitializeRosterDialog,nativeRefreshRosterRows,
  nativeSelectRosterGroup,
  type NativeRosterListState
} from '../native/functions/rosterController';
import {
  NATIVE_TERRAIN_COLUMN_LABELS,nativePaintTerrainRow,
  nativeTerrainColumnWidth,type NativeTerrainRow
} from '../native/functions/terrainOverview';
import {
  NATIVE_ITEM_COLUMN_TYPES,nativeItemColumnLabel,
  nativeItemColumnWidth,nativePaintItemRow,
  type NativeItemRow as NativeItemOverviewRow
} from '../native/functions/itemOverview';
import {
  NATIVE_STRATEGY_COLUMN_LABELS,nativeStrategyColumnWidth,
  nativeStrategyCostAvailable,nativeLayoutStrategyPopup,
  nativePaintStrategyListRow,type NativeStrategyPopupLayout
} from '../native/functions/effectTable';
import {
  NATIVE_TREASURE_COLUMNS,NATIVE_TREASURE_VISIBLE_ENTRIES,
  nativeTreasureGridPage,type NativeTreasureEntry
} from '../native/functions/treasureCatalog';
import {
  NATIVE_DIALOGUE_PATTERN_LABELS,nativeDialoguePatternLabel
} from '../native/functions/settingsDialog';
import {
  NATIVE_UNIT_INFO_PAGE_RESOURCES,NATIVE_UNIT_INFO_TAB_LABELS,
  nativeUnitInfoPageResource
} from '../native/functions/unitInfo';
import {
  nativeUnitTerrainMaskOffset
} from '../native/functions/unitTerrain';
import {
  nativeSetApplicationMenuState
} from '../native/functions/menu';
import {
  nativeRenderSmallMap,
  type NativeSmallMapViewportState
} from '../native/functions/smallMap';
import {selectPortraitPalette} from './portraitPalette';
import battleToolbar from '../../data/mappings/battle-toolbar.json';
import nativeUiTemplates from '../../data/mappings/native-ui-templates.json';
import unitTerrainMasks from '../../data/mappings/unit-terrain-masks.json';
import specialTerrainLayers from '../../data/mappings/special-terrain-layers.json';

const TILE=48;
const ATTACK_TILE=64;
const TOP=0x38;
const BASE_WINDOW_W=640;
const BASE_WINDOW_H=440;
let VIEW_W=BASE_WINDOW_W;
let VIEW_H=BASE_WINDOW_H;
const BATTLEFIELD_X=0;
const BATTLEFIELD_Y=TOP;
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

interface PortraitBank {
  width:number;height:number;
  faces:Array<{index:number;pixelsBase64:string}>;
  palettes:Array<{file:string;index:number;nativeBgrBase64:string}>;
}

interface StoryActorSprite {
  slot:number;unitId:number;x:number;y:number;image:HTMLCanvasElement;
}

interface ActedMovementArt {
  scenes:Record<string,number>;
  banks:Array<{profile:number;assets:Array<{art:number;url:string}>}>;
}

interface StatusIconArt {
  rows:Array<{offset:number;url:string}>;
}

interface ScenePalettes {
  scenes:Record<string,number[]>;
}

interface MapPalettes {
  maps:Record<string,string>;
}

interface MeffLayout {
  entry:number;
  interval:number;
  width:number;
  height:number;
  image_offsets:number[];
  timeline:Array<{image:number;x:number;y:number}>;
}

interface BattleToolbarDefinition {
  width:number;
  height:number;
  buttons:Array<{commandId:number;bitmapIndex:number;separator:boolean}>;
}

const TOOLBAR_BUTTON_GAP=1;
const TOOLBAR_LEFT=4;
const TOOLBAR_TOP=2;

interface NativeDialogControl {
  id:number;
  style?:number;
  windowClass?:string|{ordinal:number};
  rectDlu?:[number,number,number,number];
  nativeRectPixels?:[number,number,number,number];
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
  backgrounds:Array<{
    index:number;
    role:'optional'|'threshold'|'required';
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
  name:string;
  stock:number;
}

interface NativeUnitInfoView {
  name:string;
  className:string;
  level:number;
  experience:number;
  portraitIndex:number;
  hp:number;
  maxHp:number;
  mp:number;
  maxMp:number;
  attack:number;
  defense:number;
  agility:number;
  luck:number;
  spirit:number;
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
  onRosterUnit?(unitId:number):void;
  terrainRows?:readonly NativeTerrainRow[];
  itemViews?:{
    weapons:readonly NativeItemOverviewRow[];
    items:readonly NativeItemOverviewRow[];
  };
  itemTab?:0|1;
  treasureEntries?:readonly NativeTreasureEntry[];
  treasurePage?:number;
  treasureSelectedItemId?:number;
  listScroll?:number;
}

interface NativeConfirmView {
  title:string;
  message:string;
  onAccept():void;
  onCancel?():void;
  resourceId?:339|340;
}

interface NativeDialogueView {
  speaker:string;
  text:string;
  choices?:string[];
}

interface NativePartySetupView {
  state:NativePartySetupState;
  limit:number;
  forced:number[];
  excluded:number[];
  roster:Array<{
    unitId:number;
    name:string;
    className:string;
    level:number;
    experience:number;
    portraitIndex:number;
    movementArt:number;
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
  }>;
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
  const response=await fetch(src);
  return response.ok?new Uint8Array(await response.arrayBuffer()):undefined;
}

export class BattleCanvas {
  private readonly context:CanvasRenderingContext2D;
  private readonly minimapWindow:HTMLElement;
  private readonly minimapCanvas:HTMLCanvasElement;
  private readonly minimapContext:CanvasRenderingContext2D;
  private map?:HTMLImageElement;
  private minimapImage?:HTMLImageElement;
  private readonly weatherFrames:HTMLCanvasElement[]=[];
  private toolbarImage?:HTMLImageElement;
  private markerImage?:HTMLImageElement;
  private nativeConfirmIcon?:HTMLImageElement;
  private readonly nativeTerrainIcons=new Map<number,HTMLImageElement>();
  private readonly nativeItemIcons=new Map<string,HTMLImageElement>();
  private readonly unitImages=new Map<number,HTMLImageElement>();
  private readonly attackImages=new Map<number,HTMLImageElement>();
  private readonly rawAttackImages=new Map<number,Uint8Array>();
  private readonly rawSpecialImages=new Map<number,Uint8Array>();
  private readonly attackFlashImages=new Map<string,HTMLCanvasElement>();
  private readonly specialFlashImages=new Map<string,HTMLCanvasElement>();
  private readonly actedUnitImages=new Map<number,HTMLImageElement>();
  private readonly statusIconImages=new Map<number,HTMLImageElement>();
  private readonly rawMovementImages=new Map<number,Uint8Array>();
  private readonly rawHitareaImages=new Map<number,Uint8Array>();
  private readonly hitareaLoading=new Set<number>();
  private readonly hitareaFrames=new Map<string,HTMLCanvasElement>();
  private readonly statusUnitImages=new Map<string,HTMLCanvasElement>();
  private readonly unitTerrainMaskRows=new Map<string,boolean[]>();
  private readonly terrainClippedUnitImages=new Map<string,HTMLCanvasElement>();
  private readonly terrainClippedAttackImages=new Map<string,HTMLCanvasElement>();
  private readonly meffRaw=new Map<number,Uint8Array>();
  private readonly meffFrames=new Map<string,HTMLCanvasElement>();
  private meffLayouts:MeffLayout[]=[];
  private paletteLookup?:Uint8Array;
  private scenePalette?:number[];
  private mapPalette?:Uint8Array;
  private readonly mcallImages=new Map<number,HTMLImageElement>();
  private readonly specialImages=new Map<number,HTMLImageElement>();
  private preparedMcall?:number;
  private cameraY=0;
  private cameraX=0;
  private selected?:S00UnitView;
  private hoveredUnit?:S00UnitView;
  private hoveredTerrain?:HoveredTerrainHit;
  private readonly nameTooltipState:NativeNameTooltipState={
    visible:false,text:'',anchorX:0,anchorY:0
  };
  private reach?:number[];
  private reachKind:SelectionOverlayKind='move';
  private influence?:number[];
  private influenceContext0x64=0;
  private influenceManual0x68=0;
  private readonly rangeHatches=new Map<number,HTMLCanvasElement>();
  private readonly battlefieldRangeView={bytes:new Uint8Array(0x1b90)};
  private battlefieldRangeViewWidth=-1;
  private battlefieldRangeViewHeight=-1;
  private animating=false;
  private readonly hiddenUnits=new Set<S00UnitView>();
  private readonly presentationUnits=new Set<S00UnitView>();
  private attackPresentation?:AttackPresentationState;
  private unitRemoval?:UnitRemovalState;
  private auxiliaryPresentation?:AuxiliaryPresentationState;
  private battleText?:{unit:S00UnitView;text:string};
  private debugCoordinates=false;
  private portraitBank?:PortraitBank;
  private readonly portraitImages=new Map<number,HTMLCanvasElement>();
  private readonly storyActors=new Map<number,StoryActorSprite>();
  private storyTextLines:string[]=[];
  private hudMapName='S_00';
  private hudTurnName='';
  private hudTurnCurrent=0;
  private hudTurnLimit=0;
  private hudBattleActive=false;
  private nativeSmallMapVisible=false;
  private readonly smallMapViewport:NativeSmallMapViewportState={
    visible:false,left:0,top:0,right:0,bottom:0
  };
  private turnNotice?:string;
  private turnNoticeTimer?:number;
  private readonly nativeHudControls=new Map<number,NativeBattleHudControl>();
  private readonly nativeHudClassRecords:NativeWindowClassRegistration[]=[];
  private actionMenuTemplate?:NativeDialogTemplate;
  private readonly actionMenuIcons:HTMLImageElement[]=[];
  private readonly strategyIcons=new Map<number,HTMLImageElement>();
  private readonly disabledActionMenuIcons=new Map<
    HTMLImageElement,{highlight:HTMLCanvasElement;shadow:HTMLCanvasElement}
  >();
  private actionMenuPlacement?:NativeActionMenuPlacement;
  private actionMenuPointer?:{controlId:number;pressed:boolean};
  private strategyMenuTemplate?:NativeDialogTemplate;
  private strategyMenuRows?:readonly NativeStrategyRow[];
  private strategyMenuLayout?:NativeStrategyPopupLayout;
  private strategyMenuMp=0;
  private strategyMenuName='';
  private strategyMenuScroll=0;
  private itemMenuTemplate?:NativeDialogTemplate;
  private itemMenuRows?:readonly NativeItemRow[];
  private itemMenuScroll=0;
  private unitInfoTemplate?:NativeDialogTemplate;
  private readonly unitInfoPageTemplates=new Map<number,NativeDialogTemplate>();
  private unitInfoView?:NativeUnitInfoView;
  private unitInfoTab=0;
  private readonly unitInfoPageScroll=new Map<number,number>();
  private saveDialogTemplates=new Map<number,NativeDialogTemplate>();
  private saveDialogMode?:'save'|'load';
  private saveDialogRows?:readonly NativeSaveDialogRow[];
  private saveDialogSelected=0xffffffff;
  private settingsTemplate?:NativeDialogTemplate;
  private settingsView?:NativeSettingsView;
  private readonly toolbarDialogTemplates=new Map<number,NativeDialogTemplate>();
  private toolbarDialog?:NativeToolbarDialog;
  private readonly menuRoots:Array<{
    root:HTMLElement;trigger:HTMLButtonElement;
  }>=[];
  private readonly windowFrame:HTMLElement;
  private nativeWindowMaximized=true;
  private nativeWindowMinimized=false;
  private confirmView?:NativeConfirmView;
  private dialogueView?:NativeDialogueView;
  private partySetupTemplate?:NativeDialogTemplate;
  private partySetupView?:NativePartySetupView;
  private readonly partySetupSlotBackgrounds=new Map<number,Uint8Array>();
  private readonly partySetupSlotImages=new Map<number,HTMLCanvasElement>();
  private readonly partySetupMovementFrames=new Map<string,HTMLCanvasElement>();
  private readonly partySetupMovementLoading=new Set<number>();
  private readonly nativeGlyphMasks=new Map<string,Uint8Array>();
  private readonly nativeGlyphMaskImages=new Map<string,HTMLCanvasElement>();
  private readonly nativeToolbarEnabledCommands=new Map<number,boolean>();
  private readonly nativeToolbarDisabledImages=
    new Map<string,HTMLCanvasElement>();

  constructor(
    private readonly canvas:HTMLCanvasElement,
    private readonly state:S00State,
    private readonly onTile:(x:number,y:number)=>void,
    private readonly onCommand:(commandId:number)=>void=()=>{},
    private readonly onRightClick:(x:number,y:number)=>void=()=>{}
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
    const windowHost={
      minimize:()=>{
        this.nativeWindowMinimized=true;
        applyWindowMode();
      },
      restore:()=>{
        this.nativeWindowMinimized=false;
        applyWindowMode();
      },
      maximize:()=>{
        this.nativeWindowMaximized=true;
        this.nativeWindowMinimized=false;
        applyWindowMode();
      }
    };
    minimizeButton.addEventListener('click',()=>{
      if(this.nativeWindowMinimized)nativeRestoreBattleWindow(windowHost);
      else nativeMinimizeBattleWindow(windowHost);
    });
    maximizeButton.addEventListener('click',()=>{
      if(this.nativeWindowMaximized){
        this.nativeWindowMaximized=false;
        this.nativeWindowMinimized=false;
        applyWindowMode();
      }else{
        nativeMaximizeBattleWindow(windowHost);
      }
    });
    closeButton.addEventListener('click',()=>this.onCommand(104));
    titlebar.append(titleIcon,titleText,titleControls);
    const menubar=document.createElement('nav');
    menubar.className='native-menu-bar';
    menubar.setAttribute('aria-label','\u6e38\u620f\u83dc\u5355');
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
        closeMenus();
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
    const closeMenus=()=>{
      if(openMenu){
        openMenu.removeAttribute('data-open');
        openMenu.querySelector<HTMLButtonElement>(
          ':scope > button'
        )?.setAttribute('aria-expanded','false');
      }
      openMenu=undefined;
    };
    for(const entry of appMenu?.items??[]){
      if(!entry.children)continue;
      const root=document.createElement('div');
      root.className='native-menu-root';
      const trigger=document.createElement('button');
      trigger.type='button';
      trigger.textContent=entry.text;
      trigger.setAttribute('aria-haspopup','menu');
      trigger.setAttribute('aria-expanded','false');
      const popup=document.createElement('div');
      popup.className='native-menu-popup';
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
    const minimapWindow=document.createElement('section');
    minimapWindow.id='native-small-map-window';
    minimapWindow.hidden=true;
    minimapWindow.setAttribute('role','dialog');
    minimapWindow.setAttribute('aria-label','\u6218\u573a\u7f29\u5c0f\u56fe');
    const minimapCaption=document.createElement('div');
    minimapCaption.className='native-small-map-caption';
    minimapCaption.textContent='\u6218\u573a\u7f29\u5c0f\u56fe';
    const minimapClose=document.createElement('button');
    minimapClose.type='button';
    minimapClose.textContent='\u00d7';
    minimapClose.setAttribute('aria-label','\u5173\u95ed\u5c0f\u5730\u56fe');
    minimapCaption.append(minimapClose);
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
    minimapClose.addEventListener('click',()=>{
      this.nativeSmallMapVisible=false;
      this.draw();
    });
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
    canvas.addEventListener('pointermove',event=>this.handlePointerMove(event));
    canvas.addEventListener('pointerleave',()=>{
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
        const pages=Math.ceil(
          this.toolbarDialog.treasureEntries.length
          /NATIVE_TREASURE_VISIBLE_ENTRIES
        );
        const page=Math.max(
          0,Math.min(
            pages-1,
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
      this.cameraY=Math.max(
        0,Math.min(
          this.state.height*TILE-BATTLEFIELD_VIEW_H,
          this.cameraY+event.deltaY
        )
      );
      this.draw();
    },{passive:false});
    window.addEventListener('resize',()=>this.draw());
    window.setInterval(()=>{
      if(this.animating)return;
      nativeIncrementActorByte05(this.configRecord());
      this.draw();
    },NATIVE_IDLE_WAIT_MS);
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
    for(const background of (partySetupArt as NativePartySetupArtDocument).backgrounds){
      const bytes=await loadBytes(background.url);
      if(!bytes||bytes.length!==background.width*background.height){
        throw new Error(`Native party-setup background ${background.index} is incomplete`);
      }
      this.partySetupSlotBackgrounds.set(background.index,bytes);
    }
    for(const resourceId of [167,186,325,333,335,339,340,348]){
      const template=templates.dialogs.find(dialog=>dialog.resourceId===resourceId);
      if(!template){
        throw new Error(`Native toolbar dialog resource ${resourceId} is missing`);
      }
      this.toolbarDialogTemplates.set(resourceId,template);
    }
    this.actionMenuIcons.push(...await Promise.all(
      Array.from({length:4},(_,index)=>loadImage(
        `/assets/ui/dll/cmdicon/${String(index).padStart(4,'0')}.png`
      ))
    ));
    const strategyIcons=await Promise.all(
      Array.from({length:31},(_,index)=>loadImage(
        `/assets/ui/dll/mgcicon/${String(index*2).padStart(4,'0')}.png`
      ))
    );
    for(const [index,icon] of strategyIcons.entries()){
      this.strategyIcons.set(index*2,icon);
    }
    this.meffLayouts=meffLayouts as MeffLayout[];
    this.map=await loadImage(
      `/assets/maps/battle-${String(this.state.mapId).padStart(2,'0')}.png`
    );
    this.minimapImage=await loadImage(
      `/assets/maps/minimap-${String(this.state.mapId).padStart(2,'0')}.png`
    );
    this.toolbarImage=await loadImage('/assets/ui/battle-toolbar/strip.png');
    this.markerImage=await loadImage('/assets/markers/native-markers.png');
    this.nativeConfirmIcon=await loadImage(
      '/assets/ui/native-confirm-137.png'
    );
    await Promise.all(Array.from({length:28},async(_,terrainId)=>{
      this.nativeTerrainIcons.set(
        terrainId,
        await loadImage(
          `/assets/ui/dll/mapatr/${String(terrainId).padStart(4,'0')}.png`
        )
      );
    }));
    const arts=[...new Set(this.state.units.map(unit=>unit.art))];
    await Promise.all(arts.map(async art=>{
      this.unitImages.set(art,await loadImage(`/assets/animations/movement/mov-${String(art).padStart(3,'0')}.png`));
      const response=await fetch(
        `/assets/native-extracted/Unit_mov/resource_${String(art).padStart(4,'0')}.bin`
      );
      if(response.ok)this.rawMovementImages.set(art,new Uint8Array(await response.arrayBuffer()));
    }));
    this.scenePalette=(scenePalettes as ScenePalettes).scenes[String(this.state.mapId)];
    if(this.scenePalette)this.paletteLookup=nativeBuildPaletteLookup(this.scenePalette);
    for(const row of (unitTerrainMasks as UnitTerrainMaskDocument).rows){
      this.unitTerrainMaskRows.set(`${row.offset}:${row.size}`,row.blocked);
    }
    const weatherResources=await Promise.all(
      Array.from({length:5},(_,index)=>loadBytes(
        `/assets/native-extracted/Weather/resource_${String(index).padStart(4,'0')}.bin`
      ))
    );
    for(const bytes of weatherResources){
      if(!bytes)throw new Error('Native Weather.e5 resources are incomplete');
      this.weatherFrames.push(this.indexedFrame(
        bytes,216,50,0,this.mapPalette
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
      this.statusIconImages.set(row.offset,await loadImage(row.url));
    }));
    const portraitResponse=await fetch('/assets/portraits/bank.json');
    if(portraitResponse.ok)this.portraitBank=await portraitResponse.json() as PortraitBank;
    await Promise.all(Array.from({length:9},(_,index)=>this.preloadMcall(index)));
    this.draw();
  }

  setSelection(
    unit?:S00UnitView,reach?:number[],reachKind:SelectionOverlayKind='move',
    influence?:number[],influenceContext0x64=0,influenceManual0x68=0
  ){
    this.selected=unit;
    this.reach=reach;
    this.reachKind=reachKind;
    this.influence=influence;
    this.influenceContext0x64=influenceContext0x64;
    this.influenceManual0x68=influenceManual0x68;
    this.draw();
  }

  setNativeHud(
    mapName:string,turnName:string,battleActive=false,
    currentTurn=0,turnLimit=0
  ){
    this.hudMapName=mapName;
    this.hudTurnName=turnName;
    this.hudTurnCurrent=currentTurn;
    this.hudTurnLimit=turnLimit;
    this.hudBattleActive=battleActive;
    this.draw();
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
    return this.nativeToolbarEnabledCommands.get(commandId)!==false;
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
    return this.nativeDialogControlLayout(template);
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
    layout?:NativeStrategyPopupLayout
  ){
    this.strategyMenuRows=rows;
    this.strategyMenuLayout=layout;
    this.strategyMenuMp=mp;
    this.strategyMenuName=name;
    this.strategyMenuScroll=0;
    this.draw();
  }

  hideNativeStrategyMenu(){
    if(!this.strategyMenuRows)return;
    this.strategyMenuRows=undefined;
    this.strategyMenuLayout=undefined;
    this.strategyMenuScroll=0;
    this.draw();
  }

  setNativeStrategyMenuScroll(scroll:number):void{
    const rows=this.strategyMenuRows?.length??0;
    const listHeight=this.strategyMenuLayout?.list.height
      ??this.strategyMenuTemplate?.controls.find(
        control=>control.id===1313
      )?.nativeRectPixels?.[3]??240;
    const visibleRows=Math.max(0,Math.floor((listHeight-18)/16));
    const next=Math.max(0,Math.min(
      Math.max(0,rows-visibleRows),Math.trunc(scroll)
    ));
    if(next===this.strategyMenuScroll)return;
    this.strategyMenuScroll=next;
    this.draw();
  }

  nativeStrategyMenuLayout(
    rowCount:number,actorX:number,actorY:number
  ):NativeStrategyPopupLayout|undefined{
    const template=this.strategyMenuTemplate;
    if(!template)return undefined;
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const list=controls.get(1313);
    const cancel=controls.get(2);
    if(!list?.nativeRectPixels||!cancel?.nativeRectPixels)return undefined;
    const [listX,listY,listWidth,listHeight]=list.nativeRectPixels;
    const [cancelX,cancelY,cancelWidth,cancelHeight]=cancel.nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[248,293];
    return nativeLayoutStrategyPopup({
      view:{
        originX:0,originY:TOP,
        cameraX:this.cameraX,cameraY:this.cameraY,
        width:BATTLEFIELD_VIEW_W,height:BATTLEFIELD_VIEW_H
      },
      actor:{x:actorX,y:actorY},rowCount,
      itemHeight:list.nativeItemHeightPixels??16,itemTop:0,
      list:{width:listWidth,height:listHeight},
      window:{width:windowWidth,height:windowHeight},
      cancel:{x:cancelX,y:cancelY,width:cancelWidth,height:cancelHeight}
    });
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
      unitName:this.strategyMenuName,mp:this.strategyMenuMp,
      columns:[...NATIVE_STRATEGY_COLUMN_LABELS],
      columnWidths:this.nativeStrategyMenuColumnWidths(listWidth),
      firstRow:this.strategyMenuRows[0]
    };
  }

  private nativeStrategyMenuColumnWidths(listWidth:number):number[]{
    const availableWidth=listWidth-2;
    const requested=[0,1,2].map(type=>nativeStrategyColumnWidth(type,{
      measureText:text=>this.nativeTextDisplayUnits(text)*8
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

  showNativeItemMenu(rows:readonly NativeItemRow[]){
    this.itemMenuRows=rows;
    this.itemMenuScroll=0;
    this.draw();
  }

  hideNativeItemMenu(){
    if(!this.itemMenuRows)return;
    this.itemMenuRows=undefined;
    this.itemMenuScroll=0;
    this.draw();
  }

  setNativeItemMenuScroll(scroll:number):void{
    const rows=this.itemMenuRows?.length??0;
    const listHeight=this.itemMenuTemplate?.controls.find(
      control=>control.id===1313
    )?.nativeRectPixels?.[3]??240;
    const visibleRows=Math.max(0,Math.floor(listHeight/16));
    const next=Math.max(0,Math.min(
      Math.max(0,rows-visibleRows),Math.trunc(scroll)
    ));
    if(next===this.itemMenuScroll)return;
    this.itemMenuScroll=next;
    this.draw();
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

  showNativeUnitInfo(view:NativeUnitInfoView,preserveTab=false){
    this.unitInfoView=view;
    if(!preserveTab)this.unitInfoTab=0;
    void this.ensurePartySetupMovementArt([view.movementArt]);
    void this.ensureHitareaArt(view.attackRange);
    void Promise.all(view.equipment.map(async equipment=>{
      if(!equipment.iconUrl||this.nativeItemIcons.has(equipment.iconUrl))return;
      this.nativeItemIcons.set(
        equipment.iconUrl,await loadImage(equipment.iconUrl)
      );
    })).then(()=>this.draw());
    this.draw();
  }

  hideNativeUnitInfo(){
    if(!this.unitInfoView)return;
    this.unitInfoView=undefined;
    this.unitInfoPageScroll.clear();
    this.draw();
  }

  nativeUnitInfoBounds(){
    if(!this.unitInfoView||!this.unitInfoTemplate)return undefined;
    const [width,height]=this.unitInfoTemplate.nativeWindowPixels??[295,350];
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

  showNativeSaveDialog(
    mode:'save'|'load',rows:readonly NativeSaveDialogRow[],
    selected=0xffffffff
  ){
    this.saveDialogMode=mode;
    this.saveDialogRows=rows;
    this.saveDialogSelected=selected;
    this.draw();
  }

  hideNativeSaveDialog(){
    if(!this.saveDialogMode)return;
    this.saveDialogMode=undefined;
    this.saveDialogRows=undefined;
    this.saveDialogSelected=0xffffffff;
    this.draw();
  }

  nativeSaveDialogBounds(){
    if(!this.saveDialogMode)return undefined;
    const resourceId=this.saveDialogMode==='save'?338:337;
    const template=this.saveDialogTemplates.get(resourceId);
    if(!template)return undefined;
    const [width,height]=template.nativeWindowPixels??[372,248];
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
    return this.nativeDialogControlLayout(template);
  }

  showNativeSettings(view:NativeSettingsView){
    this.settingsView={...view,dialogueDropdownOpen:false};
    this.draw();
  }

  hideNativeSettings(){
    if(!this.settingsView)return;
    this.settingsView=undefined;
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

  showNativeToolbarDialog(dialog:NativeToolbarDialog){
    this.toolbarDialog={
      ...dialog,itemTab:0,treasurePage:0,treasureSelectedItemId:undefined,
      listScroll:0,
      rosterFriendly:dialog.templateId===186?true:dialog.rosterFriendly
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
          setColumn:()=>{},
          showGroupControls:visible=>{
            this.toolbarDialog={
              ...this.toolbarDialog!,rosterGroupControls:visible
            };
          },
          createImageList:()=>{},
          refreshList:()=>{}
        }
      );
    }
    if(dialog.treasureEntries){
      void Promise.all(dialog.treasureEntries.map(async entry=>{
        if(this.nativeItemIcons.has(entry.iconUrl))return;
        this.nativeItemIcons.set(
          entry.iconUrl,await loadImage(entry.iconUrl)
        );
      })).then(()=>this.draw());
    }
    this.draw();
  }

  hideNativeToolbarDialog(){
    if(!this.toolbarDialog)return;
    this.toolbarDialog=undefined;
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
    return {
      templateId:this.toolbarDialog.templateId,
      title:this.toolbarDialog.title,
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
      firstTreasureEntry:this.toolbarDialog.treasureEntries?.[0],
      treasureSelectedItemId:this.toolbarDialog.treasureSelectedItemId,
      listScroll:this.toolbarDialog.listScroll??0,
      rosterFriendly:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterFriendly:undefined,
      rosterGroupControls:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterGroupControls:undefined,
      rosterSortColumn:this.toolbarDialog.templateId===186
        ?this.toolbarDialog.rosterSortColumn:undefined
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
        replaceRows:()=>{},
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

  showNativeDialogueLine(speaker:string,text:string){
    this.dialogueView={speaker,text};
    this.draw();
  }

  showNativeDialogueChoices(choices:string[]){
    this.dialogueView={speaker:'',text:'请选择',choices};
    this.draw();
  }

  hideNativeDialogue(){
    if(!this.dialogueView)return;
    this.dialogueView=undefined;
    this.draw();
  }

  nativeDialogueState(){
    if(!this.dialogueView)return undefined;
    return {
      speaker:this.dialogueView.speaker,
      text:this.dialogueView.text,
      choices:this.dialogueView.choices?.length??0
    };
  }

  showNativePartySetup(view:NativePartySetupView){
    this.partySetupView=view;
    void this.ensurePartySetupMovementArt(view.roster.map(row=>row.movementArt));
    this.draw();
  }

  hideNativePartySetup(){
    if(!this.partySetupView)return;
    this.partySetupView=undefined;
    this.draw();
  }

  nativePartySetupBounds(){
    if(!this.partySetupView||!this.partySetupTemplate)return undefined;
    const [width,height]=this.partySetupTemplate.nativeWindowPixels??[615,494];
    return {width,height,limit:this.partySetupView.limit};
  }

  private async ensurePartySetupMovementArt(arts:readonly number[]):Promise<void>{
    await Promise.all([...new Set(arts)].map(async art=>{
      if(
        !Number.isInteger(art)||art<0||art>0x96
        ||this.rawMovementImages.has(art)||this.partySetupMovementLoading.has(art)
      )return;
      this.partySetupMovementLoading.add(art);
      try{
        const bytes=await loadBytes(
          `/assets/native-extracted/Unit_mov/resource_${String(art).padStart(4,'0')}.bin`
        );
        if(bytes&&bytes.length>=0x900){
          this.rawMovementImages.set(art,bytes.subarray(0,0x900));
        }
      }finally{
        this.partySetupMovementLoading.delete(art);
      }
    }));
    if(this.partySetupView||this.unitInfoView)this.draw();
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
    if(this.unitInfoView)this.draw();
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
      image.data[target]=(palette[value*3]??0)*17;
      image.data[target+1]=(palette[value*3+1]??0)*17;
      image.data[target+2]=(palette[value*3+2]??0)*17;
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.hitareaFrames.set(key,canvas);
    return canvas;
  }

  private partySetupMovementFrame(
    art:number,darkened:boolean,selected=false
  ):HTMLCanvasElement|undefined{
    const raw=this.rawMovementImages.get(art);
    const palette=this.scenePalette;
    const lookup=this.paletteLookup;
    if(!raw||!palette||!lookup)return undefined;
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
        ?nativeDarkenedColorPixel(value,6,palette,lookup)
        :value;
    }
    let composite=source;
    if(selected){
      const white=nativePaletteColorIndex([15,15,15],palette);
      const destination=new Uint8Array(48*48).fill(white);
      composite=new Uint8Array(48*48);
      nativeBlendIndexedAndDraw({
        width:48,height:48,source,destination,output:composite,
        opacity:11,invert:false,palette,lookup,sampleOpacity:6
      },()=>{});
    }
    const image=context.createImageData(48,48);
    for(let pixel=0;pixel<48*48;pixel++){
      const index=composite[pixel]!;
      if(index===0&&!selected)continue;
      const output=pixel*4;
      image.data[output]=palette[index*3]??0;
      image.data[output+1]=palette[index*3+1]??0;
      image.data[output+2]=palette[index*3+2]??0;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    this.partySetupMovementFrames.set(key,canvas);
    return canvas;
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
      image.data[output]=palette[source*3]??0;
      image.data[output+1]=palette[source*3+1]??0;
      image.data[output+2]=palette[source*3+2]??0;
      image.data[output+3]=255;
    }
    context.putImageData(image,0,0);
    this.partySetupSlotImages.set(index,canvas);
    return canvas;
  }

  showNativeTurnNotice(text:string,ticks=15){
    this.turnNotice=text;
    if(this.turnNoticeTimer!==undefined)window.clearTimeout(this.turnNoticeTimer);
    const delay=Math.max(0,nativeDeadline(performance.now(),ticks)-performance.now());
    this.turnNoticeTimer=window.setTimeout(()=>{
      this.turnNotice=undefined;
      this.turnNoticeTimer=undefined;
      this.draw();
    },delay);
    this.draw();
  }

  portraitDataUrl(index:number):string|undefined{
    return this.portraitImage(index)?.toDataURL('image/png');
  }

  refresh(){this.draw();}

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
      battlefieldWidth:BATTLEFIELD_VIEW_W,
      battlefieldHeight:BATTLEFIELD_VIEW_H,
      rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height}
    };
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

  async showBattleText(unit:S00UnitView,text:string,ticks=24){
    this.battleText={unit,text};
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),ticks));
    if(this.battleText?.unit===unit&&this.battleText.text===text)this.battleText=undefined;
    this.draw();
  }

  async showDamageText(
    unit:S00UnitView,hpDamage:number,mpDamage:number,
    currentHp=unit.hp,currentMp=unit.mp
  ){
    if(hpDamage===0&&mpDamage===0)return;
    const frames=nativeDamageDisplayFrames(currentHp,currentMp,hpDamage,mpDamage);
    for(const frame of frames){
      this.battleText={unit,text:`HP ${frame.hp}   MP ${frame.mp}`};
      this.draw();
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    await waitUntil(nativeDeadline(performance.now(),4));
    if(this.battleText?.unit===unit)this.battleText=undefined;
    this.draw();
  }

  setStoryActor(slot:number,unitId:number,portraitIndex:number,x:number,y:number):boolean{
    const image=this.portraitImage(portraitIndex);
    if(!image)return false;
    this.storyActors.set(slot,{slot,unitId,x,y,image});
    this.draw();
    return true;
  }

  clearStoryPresentation(){
    this.storyActors.clear();
    this.storyTextLines=[];
    this.draw();
  }

  async animateStoryActor(steps:Array<{slot:number;x:number;y:number}>):Promise<boolean>{
    if(!steps.length)return false;
    let previous=performance.now();
    for(const step of steps){
      const actor=this.storyActors.get(step.slot);
      if(!actor)continue;
      actor.x=step.x;
      actor.y=step.y;
      this.draw();
      previous=nativeDeadline(previous,1);
      await waitUntil(previous);
    }
    return true;
  }

  showStoryText(text:string,first:number,second:number):void{
    if(first===0)this.storyTextLines=[];
    if(second!==0)this.storyTextLines.push('');
    const lines=text.split(/\r?\n/);
    this.storyTextLines.push(...lines);
    this.draw();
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
    const attackBank=nativeAttackBankSelection(unit.art,direction);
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
      const specialIndex=defender.art;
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
      ?nativeFacingBetween(defender,unit,false):0;
    const timeline=nativeAttackPresentationTimeline({
      attackerClassId:unit.classId,
      targetHp:defender?.hp??0,
      hpDamage,mpDamage,resultFlag,
      attackerDirection:direction,
      defenderDirection,
      maximumHp:defender?.maxHp??0,
      additionalTargets:additionalTargets.map(target=>({
        slot:target.unit.slot,hp:target.unit.hp,maximumHp:target.unit.maxHp,
        hpDamage:target.hpDamage,mpDamage:target.mpDamage,
        direction:target.direction
      }))
    });
    const wasAnimating=this.animating;
    this.animating=true;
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
      this.attackPresentation=undefined;
      this.hiddenUnits.clear();
      this.presentationUnits.delete(unit);
      if(defender)this.presentationUnits.delete(defender);
      for(const target of additionalTargets)this.presentationUnits.delete(target.unit);
      this.draw();
    }
  }

  async playUnitRemoval(
    unit:S00UnitView,mode:NativeUnitVanishMode,
    onSound?:(id:number)=>void
  ){
    if(!this.specialImages.has(unit.art)){
      this.specialImages.set(
        unit.art,
        await loadImage(
          `/assets/animations/spc/spc-${String(unit.art).padStart(3,'0')}.png`
        )
      );
    }
    if(!this.rawSpecialImages.has(unit.art)){
      const raw=await loadBytes(
        `/assets/native-extracted/Unit_spc/resource_${String(unit.art).padStart(4,'0')}.bin`
      );
      if(raw)this.rawSpecialImages.set(unit.art,raw);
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
      defender.actorFlags=record.bytes[0x0d]??defender.actorFlags;
    }
    for(const slot of frame.injuredSlots??[]){
      const unit=this.state.units.find(candidate=>candidate.slot===slot);
      if(!unit)continue;
      const record=this.unitRecord(unit);
      nativeSetRecordByte0dBits(record,0x20);
      unit.actorFlags=record.bytes[0x0d]??unit.actorFlags;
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
    if(index<0||index>8||!this.mcallImages.has(index))return false;
    this.preparedMcall=index;
    return true;
  }

  private async preloadMcall(index:number){
    if(index<0||index>8)return false;
    if(!this.mcallImages.has(index)){
      this.mcallImages.set(
        index,
        await loadImage(`/assets/effects/Mcall${String(index).padStart(2,'0')}.gif`)
      );
    }
    return true;
  }

  async playMeffClip(entry:number,x:number,y:number,focus:boolean){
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
    const wasAnimating=this.animating;
    this.animating=true;
    let previous=performance.now();
    try{
      for(let index=0;index<layout.timeline.length;index++){
        const event=layout.timeline[index];
        const image=event.image>=0&&event.image<layout.image_offsets.length
          ?event.image:0;
        const offset=layout.image_offsets[image];
        const frame=this.indexedSpriteImage(
          this.meffFrames,`${entry}:${image}:${offset}`,raw,offset,
          layout.width,layout.height,[],false
        );
        this.draw();
        if(frame){
          this.context.drawImage(
            frame,
            x*TILE-this.cameraX+(TILE-layout.width)/2+event.x,
            TOP+y*TILE-this.cameraY+(TILE-layout.height)/2+event.y
          );
        }
        previous=nativeDeadline(previous,Math.max(1,Math.trunc(layout.interval/50)));
        await waitUntil(previous);
      }
      return true;
    }finally{
      this.animating=wasAnimating;
      this.draw();
    }
  }

  async playPreparedMcall(x:number,y:number,focus:boolean){
    if(this.preparedMcall===undefined)return false;
    const image=this.mcallImages.get(this.preparedMcall);
    if(!image)return false;
    if(focus)await this.focusCell(x,y);
    const centerX=x*TILE-this.cameraX+TILE/2;
    const centerY=TOP+y*TILE-this.cameraY+TILE/2;
    for(let frame=0;frame<30;frame++){
      this.draw();
      this.context.drawImage(image,centerX-image.width/2,centerY-image.height/2);
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    this.draw();
    return true;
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
    let previous=performance.now();
    for(const step of steps){
      this.cameraX=step.x*TILE;
      this.cameraY=step.y*TILE;
      this.draw();
      previous=nativeDeadline(previous,1);
      await waitUntil(previous);
    }
  }

  async followActor(sourceX:number,sourceY:number,targetX:number,targetY:number){
    const camera={
      x:this.cameraX,y:this.cameraY,
      width:BATTLEFIELD_VIEW_W,height:BATTLEFIELD_VIEW_H
    };
    let previous=performance.now();
    const commits:Array<{camera:typeof camera;step:{x:number;y:number}}>=[];
    nativeCameraFollowActor(
      camera,sourceX,sourceY,targetX,targetY,
      this.state.width,this.state.height,
      (_camera,step)=>commits.push({camera:{...camera},step})
    );
    for(const commit of commits){
      this.cameraX=commit.camera.x;
      this.cameraY=commit.camera.y;
      this.draw();
      previous=nativeDeadline(previous,1);
      await waitUntil(previous);
    }
  }

  async animatePath(unit:S00UnitView,directions:number[],onStep:(x:number,y:number,direction:number)=>void){
    if(this.animating)return false;
    this.animating=true;
    this.presentationUnits.add(unit);
    try{
      for(const direction of directions){
        const [dx,dy]=NATIVE_DIRECTIONS[direction];
        const startX=unit.x,startY=unit.y;
        if(direction===1)nativeSetRecordByte0dBits(this.unitRecord(unit),8);
        else if(direction===3)nativeClearActorFlag0d(this.unitRecord(unit),8);
        unit.actorFlags=this.unitRecord(unit).bytes[0x0d]??unit.actorFlags;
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
          this.draw();
        }
        const setting=this.state.memory.readU8(0x004b0778);
        for(const sample of nativeMovementFrames(unit.classId,direction,setting)){
          this.drawUnitAt(
            unit,startX*TILE+dx*sample.progress,startY*TILE+dy*sample.progress,
            sample.frame,this.mirrorsFrame(unit,sample.frame)
          );
          await waitUntil(nativeDeadline(performance.now(),1));
        }
        unit.x+=dx;unit.y+=dy;
        onStep(unit.x,unit.y,direction);
        this.draw();
      }
      return true;
    }finally{
      this.animating=false;
      this.presentationUnits.delete(unit);
      this.draw();
    }
  }

  draw(){
    this.syncNativeWindowSize();
    const c=this.context;
    c.fillStyle='#000';
    c.fillRect(0,0,VIEW_W,VIEW_H);
    c.save();
    c.beginPath();
    c.rect(
      BATTLEFIELD_X,BATTLEFIELD_Y,
      BATTLEFIELD_VIEW_W,BATTLEFIELD_VIEW_H
    );
    c.clip();
    if(this.map)c.drawImage(this.map,-this.cameraX,TOP-this.cameraY);
    this.drawReachOverlay();
    this.drawBattleMarkers();
    for(const unit of this.state.units){
      if(unit.hidden||unit.hp<=0||this.hiddenUnits.has(unit))continue;
      const image=this.unitImage(unit);
      if(!image)continue;
      const frame=nativeActorIdleFrame(
        this.unitRecord(unit),this.animationPhase(),unit.maxHp
      );
      const mirrored=this.mirrorsFrame(unit,frame);
      const clipped=this.terrainClippedUnitFrame(
        unit,image,frame,mirrored
      );
      if(clipped){
        c.drawImage(
          clipped,
          unit.x*TILE-this.cameraX,
          TOP+unit.y*TILE-this.cameraY
        );
      }else{
        this.drawFrame(
          image,frame*TILE,0,TILE,TILE,
          unit.x*TILE-this.cameraX,TOP+unit.y*TILE-this.cameraY,
          TILE,TILE,mirrored
        );
      }
      if(unit===this.selected){
        this.drawMarkerResourceOffset(
          unit.x,unit.y,nativeBattleMarkerResourceOffset(3,this.animationPhase())
        );
      }else if(unit===this.hoveredUnit){
        this.drawMarkerResourceOffset(
          unit.x,unit.y,nativeBattleMarkerResourceOffset(3,this.animationPhase())
        );
      }
    }
    this.drawAttackPresentation();
    this.drawUnitRemoval();
    this.drawAuxiliaryPresentation();
    this.drawStatusIcons();
    this.drawDebugCoordinates();
    this.drawHoveredTerrain();
    for(const actor of this.storyActors.values()){
      c.drawImage(actor.image,actor.x,actor.y);
    }
    this.drawStoryText();
    if(this.battleText)this.drawBattleText(this.battleText.unit,this.battleText.text);
    c.restore();
    c.fillStyle='#17232d';
    c.fillRect(0,0,VIEW_W,TOP);
    c.fillStyle='#edf2f5';
    c.font='18px SimSun';
    c.fillText('S_00  颍川黄巾战',18,24);
    c.font='14px SimSun';
    c.fillStyle='#d8c78d';
    c.fillText('原生内存 + 函数级运行时',18,43);
    this.drawNativeBattleHud();
    this.drawNativeActionMenu();
    this.drawNativeStrategyMenu();
    this.drawNativeItemMenu();
    this.drawNativeUnitInfo();
    this.drawNativeSaveDialog();
    this.drawNativeSettings();
    this.drawNativeToolbarDialog();
    this.drawNativeConfirm();
    this.drawNativeSmallMap();
    this.drawNativePartySetup();
    this.drawNativeDialogue();
  }

  private drawNativeBattleHud(){
    const c=this.context;
    const {noticeTurnName}=NATIVE_BATTLE_HUD_LAYOUT;
    c.fillStyle=this.hudBattleActive?'#f0f0f0':'#000';
    c.fillRect(0,0,VIEW_W,TOP);
    if(this.hudBattleActive){
      this.drawNativeToolbar();
      this.drawNativeWeather();
    }
    this.drawNativeBattleHeader();
    if(this.turnNotice){
      this.drawHudWindow(
        noticeTurnName,this.turnNotice,'26px SimSun','center','#000000',true
      );
    }
  }

  private drawNativeBattleHeader():void{
    const c=this.context;
    const palette=this.mapPalette;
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
        ?NATIVE_BATTLE_HUD_SURFACE_LAYOUT.mapName
        :NATIVE_BATTLE_HUD_SURFACE_LAYOUT.headerTurnName;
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
      c.fillStyle='#a0a0a0';
      c.fillRect(rect.x,rect.y,rect.width,1);
      c.fillRect(rect.x,rect.y,1,rect.height);
      c.fillStyle='#ffffff';
      c.fillRect(rect.x,rect.y+rect.height-1,rect.width,1);
      c.fillRect(rect.x+rect.width-1,rect.y,1,rect.height);
    };
    const host:NativeBattleHeaderPaintHost={
      surfaceWidth:NATIVE_BATTLE_HUD_SURFACE_LAYOUT.mapName.width,
      surfaceHeight:NATIVE_BATTLE_HUD_SURFACE_LAYOUT.mapName.height,
      selectSurface:(index:number)=>{
        surface=index;
        drawState.currentSurface=index;
        patternState.currentSurface=index;
        rectangleState.currentSurface=index;
        const rect=index===0x12
          ?NATIVE_BATTLE_HUD_SURFACE_LAYOUT.mapName
          :index===0x13
            ?NATIVE_BATTLE_HUD_SURFACE_LAYOUT.headerTurnName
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
        const rect=surface===0x12
          ?NATIVE_BATTLE_HUD_SURFACE_LAYOUT.mapName
          :NATIVE_BATTLE_HUD_SURFACE_LAYOUT.headerTurnName;
        this.drawNativeFontText(
          text,rect.x+textX*8,rect.y+textY+8,
          {
            color:'#ffffff',
            shadowMode:true,
            shadowColor:surface===0x12?'#005080':'#800000'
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
    nativeRenderBattleMapName(this.hudMapName,host);
    nativeRenderBattleTurnName(
      this.hudTurnCurrent,this.hudTurnLimit,host
    );
  }

  private syncNativeWindowSize():void{
    let maximized={width:BASE_WINDOW_W,height:BASE_WINDOW_H};
    if(this.nativeWindowMaximized){
      const viewBytes=new Uint8Array(0x44);
      const viewData=new DataView(viewBytes.buffer);
      viewData.setUint32(0x00,1,true);
      viewData.setUint32(0x2c,screen.availWidth,true);
      viewData.setUint32(0x30,screen.availHeight,true);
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
            ?screen.width:index===1?screen.height:
            index===0x0f?20:index===4?23:index===0x37?19:0,
          workArea:()=>({
            left:0,top:0,
            right:screen.availWidth,bottom:screen.availHeight
          }),
          adjustWindowRect:rect=>({
            left:rect.left-7,top:rect.top-7,
            right:rect.right+7,bottom:rect.bottom+7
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
    let height=maximized.height;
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
    if(width!==VIEW_W||height!==VIEW_H){
      VIEW_W=width;
      VIEW_H=height;
      BATTLEFIELD_VIEW_W=Math.max(1,VIEW_W-8);
      BATTLEFIELD_VIEW_H=Math.max(1,VIEW_H-TOP);
      this.canvas.width=width;
      this.canvas.height=height;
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
    view.setInt32(0x50,1,true);
    this.battlefieldRangeView.bytes[0x44]=0;
    this.battlefieldRangeView.bytes[0x45]=0;
    this.battlefieldRangeView.bytes[0x46]=
      Math.trunc(BATTLEFIELD_VIEW_W/NATIVE_RANGE_TILE_SIZE);
    this.battlefieldRangeView.bytes[0x47]=
      Math.trunc(BATTLEFIELD_VIEW_H/NATIVE_RANGE_TILE_SIZE);
  }

  nativeBattlefieldCursorCell(){
    return {
      x:this.battlefieldRangeView.bytes[0x54]??0xff,
      y:this.battlefieldRangeView.bytes[0x55]??0xff
    };
  }

  private syncCanvasDisplaySize():void{
    this.canvas.style.width=`${VIEW_W}px`;
    this.canvas.style.height=`${VIEW_H}px`;
  }

  private drawNativeToolbar(){
    const image=this.toolbarImage;
    if(!image)return;
    const definition=battleToolbar as BattleToolbarDefinition;
    const c=this.context;
    let x=TOOLBAR_LEFT;
    for(const button of definition.buttons){
      if(button.separator){
        x+=8;
        continue;
      }
      const width=definition.width;
      const height=definition.height;
      if(this.nativeToolbarCommandEnabled(button.commandId)){
        c.drawImage(
          image,button.bitmapIndex*definition.width,0,
          definition.width,definition.height,x,TOOLBAR_TOP,width,height
        );
      }else{
        c.drawImage(
          this.nativeDisabledToolbarImage(button.bitmapIndex,image),
          x,TOOLBAR_TOP
        );
      }
      x+=width+TOOLBAR_BUTTON_GAP;
    }
  }

  private nativeDisabledToolbarImage(
    bitmapIndex:number,image:HTMLImageElement
  ):HTMLCanvasElement{
    const key=`${bitmapIndex}:${image.currentSrc}`;
    const cached=this.nativeToolbarDisabledImages.get(key);
    if(cached)return cached;
    const definition=battleToolbar as BattleToolbarDefinition;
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
      if(
        Math.abs(red-0xc0)<=4
        &&Math.abs(green-0xc0)<=4
        &&Math.abs(blue-0xc0)<=4
      )continue;
      const luminance=Math.round(red*0.299+green*0.587+blue*0.114);
      const gray=Math.round(0xc0*0.55+luminance*0.45);
      pixels.data[offset]=gray;
      pixels.data[offset+1]=gray;
      pixels.data[offset+2]=gray;
    }
    context.putImageData(pixels,0,0);
    this.nativeToolbarDisabledImages.set(key,canvas);
    return canvas;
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
    const frame=this.weatherFrames[weatherIndex];
    const weather=NATIVE_BATTLE_HUD_SURFACE_LAYOUT.weather;
    if(frame)this.context.drawImage(frame,weather.x,weather.y);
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
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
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
        control.style
      );
    }
    c.restore();
  }

  private drawNativeDialogButton(
    x:number,y:number,width:number,height:number,label:string,
    enabled:boolean,icon?:HTMLImageElement,font?:string,
    interaction:'normal'|'hover'|'pressed'='normal',
    style?:number
  ){
    const c=this.context;
    const nativePaint=style===undefined?undefined:nativeResolveButtonPaint(
      style,interaction==='pressed'?4:0,enabled,
      {left:x,top:y,right:x+width,bottom:y+height}
    );
    const pressed=nativePaint?.pressed??interaction==='pressed';
    // 0x4719B4 derives pressed state from BM_GETSTATE bit 4; it has no
    // separate hot-face fill. Keep the native system button face unchanged.
    c.fillStyle='#f0f0f0';
    c.fillRect(x,y,width,height);
    c.fillStyle=pressed?'#808080':'#ffffff';
    c.fillRect(x,y,width,1);
    c.fillRect(x,y,1,height);
    c.fillStyle=pressed?'#ffffff':'#a0a0a0';
    c.fillRect(x,y+height-1,width,1);
    c.fillRect(x+width-1,y,1,height);
    c.fillStyle=pressed?'#696969':'#e3e3e3';
    c.fillRect(x+1,y+1,width-2,1);
    c.fillRect(x+1,y+1,1,height-2);
    c.fillStyle=pressed?'#e3e3e3':'#696969';
    c.fillRect(x+1,y+height-2,width-2,1);
    c.fillRect(x+width-2,y+1,1,height-2);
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
    if(font){
      c.font=font;
      c.textAlign='center';
      c.textBaseline='middle';
      if(enabled){
        c.fillStyle='#000000';
        c.fillText(label,labelX,labelY);
      }else{
        c.fillStyle='#ffffff';
        c.fillText(label,labelX+1,labelY+1);
        c.fillStyle='#6d6d6d';
        c.fillText(label,labelX,labelY);
      }
    }else{
      if(enabled){
        this.drawNativeFontText(label,labelX,labelY,{
          align:textAlign,color:'#000000'
        });
      }else{
        this.drawNativeFontText(label,labelX+1,labelY+1,{
          align:textAlign,color:'#ffffff'
        });
        this.drawNativeFontText(label,labelX,labelY,{
          align:textAlign,color:'#6d6d6d'
        });
      }
    }
    c.restore();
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

  private drawNativeCaption(
    windowWidth:number,borderY:number,title:string,font:string
  ):void{
    const c=this.context;
    const height=Math.max(0,borderY-8);
    c.fillStyle='#000080';
    c.fillRect(3,3,windowWidth-6,height);
    c.fillStyle='#ffffff';
    c.font=font;
    c.textAlign='left';
    c.textBaseline='middle';
    c.fillText(title,8,3+Math.trunc(height/2));
    if(height<12)return;
    const x=windowWidth-20;
    const y=4+Math.trunc((height-14)/2);
    c.fillStyle='#f0f0f0';
    c.fillRect(x,y,16,14);
    c.fillStyle='#ffffff';
    c.fillRect(x,y,16,1);
    c.fillRect(x,y,1,14);
    c.fillStyle='#000000';
    c.fillRect(x+1,y+13,15,1);
    c.fillRect(x+15,y+1,1,13);
    c.fillRect(x+4,y+4,2,2);
    c.fillRect(x+10,y+4,2,2);
    c.fillRect(x+5,y+6,2,2);
    c.fillRect(x+9,y+6,2,2);
    c.fillRect(x+6,y+8,4,2);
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

  private drawNativeGroupBox(
    x:number,y:number,width:number,height:number,label:string,
    template:NativeDialogTemplate
  ):void{
    const c=this.context;
    c.fillStyle='#a0a0a0';
    c.fillRect(x,y,width,1);
    c.fillRect(x,y+height-1,width,1);
    c.fillRect(x,y+7,1,Math.max(0,height-7));
    c.fillRect(x+width-1,y+7,1,Math.max(0,height-7));
    if(!label)return;
    const textWidth=this.measureNativeDialogText(label,template).width;
    c.fillStyle='#f0f0f0';
    c.fillRect(x+5,y,textWidth+6,1);
    this.drawNativeDialogText(
      label,x+8,y+1,textWidth+2,Math.max(15,height-1),template,'left'
    );
  }

  private drawNativeStaticControl(
    template:NativeDialogTemplate,control:NativeDialogControl,
    x:number,y:number,text?:string,
    align:'left'|'center'='left'
  ):void{
    const rect=this.nativeDialogControlRect(template,control);
    if(!rect)return;
    const [controlX,controlY,width,height]=rect;
    const value=text??(
      typeof control.text==='string'?control.text:''
    );
    const type=(control.style??0)&0xf;
    if(type===7||(width>20&&height<=2)){
      this.drawNativeGroupBox(
        x+controlX,y+controlY,width,height,value,template
      );
      return;
    }
    if(!value)return;
    this.drawNativeDialogText(
      value,x+controlX,y+controlY,width,height,template,align
    );
  }

  private nativeFallbackGlyphMask(
    character:string,doubleByte:boolean
  ):Uint8Array{
    const key=`${doubleByte?'2':'1'}:${character}`;
    const cached=this.nativeGlyphMasks.get(key);
    if(cached)return cached;
    const width=doubleByte?16:8;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=NATIVE_DIGIT_HEIGHT;
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    // Ekd5.exe:0x47CB16 creates the 16-pixel-high, 8-pixel-wide SimSun
    // raster font used by 0x47E79B and 0x47E6B9.
    context.font='16px SimSun,serif';
    context.textAlign='left';
    context.textBaseline='top';
    context.fillStyle='#ffffff';
    context.fillText(character,0,0);
    const pixels=context.getImageData(0,0,width,NATIVE_DIGIT_HEIGHT).data;
    const mask=new Uint8Array(doubleByte?0x20:0x10);
    for(let y=0;y<NATIVE_DIGIT_HEIGHT;y++){
      for(let x=0;x<width;x++){
        if(pixels[(y*width+x)*4+3]!>=0x80){
          mask[y*(doubleByte?2:1)+Math.trunc(x/8)]|=1<<(7-(x&7));
        }
      }
    }
    const rasterHost:NativeGlyphRasterHost={
      rasterizeSingleByteGlyph:()=>mask,
      rasterizeDoubleByteGlyph:()=>mask
    };
    const result=doubleByte
      ?nativeRasterizeDoubleByteGlyph(0x8140,rasterHost)
      :nativeRasterizeSingleByteGlyph(character.charCodeAt(0)&0xff,rasterHost);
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

  private drawNativeFontText(
    text:string,x:number,y:number,
    options:{
      font?:string;
      color?:string;
      align?:'left'|'center'|'right';
      maxWidth?:number;
      shadowMode?:boolean;
      shadowColor?:string;
    }={}
  ):void{
    if(!text)return;
    const c=this.context;
    const font=options.font??'13px SimSun,serif';
    const color=options.color??'#000000';
    const align=options.align??'left';
    const units=this.nativeTextDisplayUnits(text);
    const boxWidth=Math.max(8,options.maxWidth??units*8);
    const columns=Math.max(1,Math.ceil(boxWidth/8));
    const textWidth=Math.max(8,Math.min(units*8,boxWidth));
    const startX=align==='center'
      ?x-textWidth/2
      :align==='right'?x-textWidth:x;
    const topY=y-NATIVE_DIGIT_HEIGHT/2;
    const lineCount=Math.max(1,text.split(/\r\n|\r|\n/).length);
    const state=createNativeTextState();
    const stateView=new DataView(state.bytes.buffer);
    stateView.setInt32(0x04,0,true);
    stateView.setInt32(0x08,0,true);
    stateView.setInt32(0x0c,0,true);
    stateView.setInt32(0x10,columns-1,true);
    stateView.setInt32(0x14,0,true);
    stateView.setInt32(0x18,NATIVE_DIGIT_HEIGHT,true);
    stateView.setUint32(0x34,options.shadowMode?1:0,true);
    state.bytes[0x24]=NATIVE_DIGIT_HEIGHT;
    nativeTextSetLineX(state,0);
    c.save();
    c.font=font;
    c.textAlign='left';
    c.textBaseline='middle';
    c.fillStyle=color;
    c.beginPath();
    c.rect(startX,topY,boxWidth,lineCount*NATIVE_DIGIT_HEIGHT);
    c.clip();
    let unicodeGlyph:string|undefined;
    const host={
      playControlSound:()=>{},
      drawGlyph:(input:{
        code:number;x:number;y:number;shadowMode:number;
      })=>{
        const character=unicodeGlyph??String.fromCharCode(input.code);
        unicodeGlyph=undefined;
        const glyphX=startX+input.x*NATIVE_DIGIT_WIDTH;
        const glyphY=topY+input.y;
        const doubleByte=input.code>=0x200;
        const digitMask=nativeDigitGlyph(input.code);
        const mask=digitMask
          ?digitMask
          :nativeExpandGlyphMask(
            this.nativeFallbackGlyphMask(character,doubleByte),doubleByte
          );
        const key=digitMask
          ?`digit:${input.code}`
          :`text:${doubleByte?'2':'1'}:${character}`;
        if(input.shadowMode!==0){
          const shadow=nativeExpandShadowMask(mask,doubleByte);
          c.drawImage(
            this.nativeGlyphMaskImage(
              `shadow:${key}`,shadow,doubleByte,
              options.shadowColor??'#707070'
            ),glyphX,glyphY
          );
        }
        c.drawImage(
          this.nativeGlyphMaskImage(key,mask,doubleByte,color),
          glyphX,glyphY
        );
        return 0;
      }
    };
    for(const character of text){
      const code=character.charCodeAt(0);
      if(code<=0xff){
        nativeProcessTextByte(state,code,host);
      }else{
        unicodeGlyph=character;
        nativeProcessTextByte(state,0x81,host);
        nativeProcessTextByte(state,0x40,host);
      }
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
    palette:ArrayLike<number>|undefined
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
      const paletteOffset=source[offset+pixel]*3;
      const output=pixel*4;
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
    const [listX,listY,listWidth,listHeight]=listRect;
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY,listWidth,listHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+listX,borderY+listY,listWidth,1);
    c.fillRect(borderX+listX,borderY+listY,1,listHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX+listX,borderY+listY+listHeight-1,listWidth,1);
    c.fillRect(borderX+listX+listWidth-1,borderY+listY,1,listHeight);
    c.fillStyle='#000000';
    c.font='13px SimSun,serif';
    c.textBaseline='middle';
    c.textAlign='left';
    c.fillText('策略',borderX+6,borderY+11);
    c.fillText('MP',borderX+76,borderY+11);
    c.fillText(String(this.strategyMenuMp),borderX+100,borderY+11);
    const rowHeight=22;
    const visibleRows=Math.min(rows.length,Math.floor(listHeight/rowHeight));
    for(let index=0;index<visibleRows;index++){
      const row=rows[index];
      const y=borderY+listY+2+index*rowHeight+Math.trunc(rowHeight/2);
      c.fillStyle=row.supported?'#000000':'#a0a0a0';
      c.textAlign='left';
      c.fillText(row.name,borderX+listX+7,y);
      c.textAlign='right';
      c.fillText(String(row.cost),borderX+listX+listWidth-9,y);
    }
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],'取消',true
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
    const [clientWidth,clientHeight]=template.nativeClientPixels??[242,287];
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
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
    const [listX,listY,listWidth,listHeight]=listRect;
    this.drawNativeSunkenPanel(
      borderX+listX,borderY+listY,listWidth,listHeight
    );
    const nameRect=controls.get(1002)?.nativeRectPixels??[6,4,56,15];
    const mpLabelRect=controls.get(1485)?.nativeRectPixels??[76,4,20,15];
    const mpValueRect=controls.get(1380)?.nativeRectPixels??[100,4,114,15];
    this.drawNativeFontText(
      this.strategyMenuName,borderX+nameRect[0],borderY+nameRect[1]+7,
      {maxWidth:nameRect[2]}
    );
    const mpLabel=controls.get(1485)?.text;
    this.drawNativeFontText(
      typeof mpLabel==='string'?mpLabel:'MP',
      borderX+mpLabelRect[0],borderY+mpLabelRect[1]+7,
      {maxWidth:mpLabelRect[2]}
    );
    this.drawNativeFontText(
      String(this.strategyMenuMp),
      borderX+mpValueRect[0]+mpValueRect[2],
      borderY+mpValueRect[1]+7,{align:'right'}
    );
    const headerHeight=16;
    c.fillStyle='#f0f0f0';
    c.fillRect(
      borderX+listX+1,borderY+listY+1,listWidth-2,headerHeight
    );
    const columnWidths=this.nativeStrategyMenuColumnWidths(listWidth);
    const columnX=[
      borderX+listX+1,
      borderX+listX+1+columnWidths[0]!,
      borderX+listX+1+columnWidths[0]!+columnWidths[1]!
    ];
    const headers=[NATIVE_STRATEGY_COLUMN_LABELS[0],
      NATIVE_STRATEGY_COLUMN_LABELS[1],NATIVE_STRATEGY_COLUMN_LABELS[2]];
    for(let index=0;index<headers.length;index++){
      c.fillStyle='#ffffff';
      c.fillRect(
        columnX[index]!,borderY+listY+1,1,headerHeight
      );
      c.fillStyle='#a0a0a0';
      c.fillRect(
        columnX[index]!+1,borderY+listY+1,1,headerHeight
      );
      this.drawNativeFontText(
        headers[index]!,
        columnX[index]!+(index===2?columnWidths[index]!-3:3),
        borderY+listY+Math.trunc(headerHeight/2),
        index===2?{align:'right'}:{maxWidth:columnWidths[index]!-6}
      );
    }
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+listX+1,borderY+listY+headerHeight,listWidth-2,1);
    const rowHeight=16;
    const visibleRows=Math.min(
      rows.length,Math.floor((listHeight-headerHeight-2)/rowHeight)
    );
    for(let index=0;index<visibleRows;index++){
      const rowIndex=this.strategyMenuScroll+index;
      const row=rows[rowIndex];
      if(!row)break;
      const rowTop=borderY+listY+headerHeight+1+index*rowHeight;
      nativePaintStrategyListRow({
        rowRect:{
          left:columnX[0]!,top:rowTop,
          right:columnX[2]!+columnWidths[2]!,bottom:rowTop+rowHeight
        },
        columnTypes:[0,1,2],columnWidths,columnStates:[0,0,0],
        iconIndex:row.iconIndex,name:row.name,effectText:row.effectText,
        cost:row.cost,costEnabled:row.supported
          &&nativeStrategyCostAvailable(
            rowIndex,row.cost,this.strategyMenuMp
          )
      },{
        prepareRow:()=>{},
        cellState:()=>0,
        drawImage:(imageIndex,x,y)=>{
          const icon=this.strategyIcons.get(imageIndex);
          if(icon)c.drawImage(icon,x,y,16,16);
        },
        drawText:(column,text,rect,_style,color)=>{
          this.drawNativeFontText(
            text,column===2?rect.right-3:rect.left,
            rect.top+Math.trunc(rowHeight/2),{
              align:column===2?'right':'left',
              maxWidth:rect.right-rect.left,
              color:color===0x80?'#808080':'#000000'
            }
          );
        }
      });
    }
    const cancelLabel=controls.get(2)?.text;
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],
      typeof cancelLabel==='string'?cancelLabel:'',true
    );
    c.restore();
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
    const listRect=controls.get(1313)?.nativeRectPixels;
    const cancelRect=controls.get(2)?.nativeRectPixels;
    if(!listRect||!cancelRect)return;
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
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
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
    const visibleRows=Math.min(rows.length,Math.floor((listHeight-4)/rowHeight));
    for(let index=0;index<visibleRows;index++){
      const row=rows[this.itemMenuScroll+index];
      if(!row)break;
      const y=borderY+listY+2+index*rowHeight+Math.trunc(rowHeight/2);
      this.drawNativeFontText(
        row.name,borderX+listX+5,y,{maxWidth:listWidth-48}
      );
      this.drawNativeFontText(
        String(row.stock),borderX+listX+listWidth-5,y,{align:'right'}
      );
    }
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],'取消',true
    );
    c.restore();
  }

  private drawNativeUnitInfoLegacy(){
    const view=this.unitInfoView!;
    const template=this.unitInfoTemplate;
    if(!view||!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[295,350];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[279,311];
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
    c.fillText(`坐标 ${view.x}, ${view.y}`,borderX+12,borderY+185);
    c.fillText(`单位 ID ${view.unitId}`,borderX+12,borderY+209);
    c.fillText(`阵营 ${view.affiliation}`,borderX+12,borderY+233);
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
      c.fillStyle='#000000';
      c.font='9px SimSun,serif';
      c.textAlign='center';
      c.fillText(tabs[index],x+20,tabY+12);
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
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[295,350];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[279,311];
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
      windowWidth,borderY,template.title??'\u6b66\u5c06\u60c5\u62a5',font
    );
    c.fillStyle='#f0f0f0';
    c.fillRect(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    const portraitRect=controls.get(1076)?.nativeRectPixels??[6,6,76,107];
    const portrait=this.portraitImage(view.portraitIndex);
    if(portrait)c.drawImage(
      portrait,borderX+portraitRect[0],borderY+portraitRect[1]
    );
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
      const value=dynamic.has(control.id)?valueFor(control.id):undefined;
      if(dynamic.has(control.id)&&value===undefined)continue;
      this.drawNativeStaticControl(
        template,control,borderX,borderY,value
      );
    }

    const tabRect=controls.get(1029)?.nativeRectPixels??[125,5,150,273];
    const [tabX,tabY,tabWidth,tabHeight]=tabRect;
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX+tabX,borderY+tabY,tabWidth,tabHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX+tabX+1,borderY+tabY+1,tabWidth-2,tabHeight-2);
    const tabs=this.nativeUnitInfoTabRects(template);
    for(let index=0;index<tabs.length;index++){
      const tab=tabs[index]!;
      const x=borderX+tabX+tab.x;
      const y=borderY+tabY+tab.y;
      const active=index===this.unitInfoTab;
      c.save();
      c.beginPath();
      c.rect(x,y,tab.width,tab.height);
      c.clip();
      c.fillStyle=active?'#f0f0f0':'#f0f0f0';
      c.fillRect(x,y,tab.width,tab.height);
      c.fillStyle='#ffffff';
      c.fillRect(x,y,tab.width,1);
      c.fillRect(x,y,1,tab.height);
      c.fillStyle='#a0a0a0';
      c.fillRect(x+tab.width-1,y,1,tab.height);
      if(!active)c.fillRect(x,y+tab.height-1,tab.width,1);
      c.fillStyle='#000000';
      c.font=font;
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillText(
        NATIVE_UNIT_INFO_TAB_LABELS[index]!,x+tab.width/2,y+tab.height/2
      );
      c.restore();
    }
    const tabDisplayRect=controls.get(1029)?.nativeTabDisplayRect??[
      1,Math.max(...tabs.map(tab=>tab.y+tab.height)),
      tabWidth-2,tabHeight-Math.max(...tabs.map(tab=>tab.y+tab.height))-1
    ];
    this.drawNativeUnitInfoPage(
      borderX+tabX+tabDisplayRect[0],borderY+tabY+tabDisplayRect[1],
      tabDisplayRect[2],tabDisplayRect[3]
    );
    for(const id of [1027,1028,2]){
      const rect=controls.get(id)?.nativeRectPixels;
      const label=controls.get(id)?.text;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof label==='string'?label:'',
        id===1027?view.canPrevious:id===1028?view.canNext:true,
        undefined,font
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
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[295,350];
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
    c.fillStyle='#f0f0f0';
    c.fillRect(x,y,width,height);
    const equipment=view.equipment;
    if(resourceId===179){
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
        c.beginPath();
        c.rect(x+iconX,y+iconY,iconWidth,iconHeight);
        c.clip();
        c.drawImage(
          icon,
          x+iconX+Math.trunc((iconWidth-icon.width)/2),
          y+iconY+Math.trunc((iconHeight-icon.height)/2)
        );
        c.restore();
      }
      for(let index=0;index<2;index++){
        const equipmentRow=equipment[index];
        if(!equipmentRow||equipmentRow.itemId===0xff)continue;
        const control=template.controls.find(
          candidate=>candidate.id===1422+index
        );
        const rect=control?.nativeRectPixels;
        if(!rect)continue;
        const [barX,barY,barWidth,barHeight]=rect;
        const ratio=Math.max(
          0,Math.min(1,equipmentRow.experience/100)
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(x+barX,y+barY,barWidth,barHeight);
        c.fillStyle='#000080';
        c.fillRect(
          x+barX+1,y+barY+1,
          Math.trunc((barWidth-2)*ratio),barHeight-2
        );
      }
    }
    if(resourceId===284){
      const drawCentered=(
        controlId:number,image:HTMLCanvasElement|undefined
      )=>{
        const control=template.controls.find(
          candidate=>candidate.id===controlId
        );
        const rect=control?.nativeRectPixels;
        if(!rect||!image)return;
        const [imageX,imageY,imageWidth,imageHeight]=rect;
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
          if(id===1018)return String(view.attack);
          if(id===1377)return String(view.spirit);
          if(id===1009)return String(view.defense);
          if(id===1378)return String(view.agility);
          if(id===1379)return String(view.luck);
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
      const rowHeight=listControl?.nativeItemHeightPixels??16;
      const innerLeft=listX+1;
      const innerTop=listY+1;
      const innerWidth=listWidth-2;
      const innerHeight=listHeight-2;
      const widths=this.nativeStrategyMenuColumnWidths(listWidth);
      const columnX=[
        innerLeft,innerLeft+widths[0]!,innerLeft+widths[0]!+widths[1]!
      ];
      c.fillStyle='#f0f0f0';
      c.fillRect(innerLeft,innerTop,innerWidth,headerHeight);
      for(let column=0;column<widths.length;column++){
        c.fillStyle='#ffffff';
        c.fillRect(columnX[column]!,innerTop,1,headerHeight);
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX[column]!+1,innerTop,1,headerHeight);
        this.drawNativeFontText(
          NATIVE_STRATEGY_COLUMN_LABELS[column]!,
          column===2?columnX[column]!+widths[column]!-3:
            columnX[column]!+3,
          innerTop+Math.trunc(headerHeight/2),
          column===2?{align:'right'}:{maxWidth:widths[column]!-6}
        );
      }
      c.fillStyle='#a0a0a0';
      c.fillRect(innerLeft,innerTop+headerHeight,innerWidth,1);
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
      for(
        let visible=0;
        visible<visibleRows&&scroll+visible<view.strategies.length;
        visible++
      ){
        const row=view.strategies[scroll+visible]!;
        const rowY=rowsTop+visible*rowHeight;
        c.fillStyle='#ffffff';
        c.fillRect(innerLeft,rowY,innerWidth,rowHeight);
        nativePaintStrategyListRow({
          rowRect:{
            left:innerLeft,top:rowY,
            right:innerLeft+innerWidth,bottom:rowY+rowHeight
          },
          columnTypes:[0,1,2],columnWidths:widths,columnStates:[0,0,0],
          iconIndex:row.iconIndex,name:row.name,effectText:row.effectText,
          cost:row.cost,costEnabled:row.supported
            &&nativeStrategyCostAvailable(
              scroll+visible,row.cost,view.mp
            )
        },{
          prepareRow:()=>{},
          cellState:()=>0,
          drawImage:(imageIndex,imageX,imageY)=>{
            const icon=this.strategyIcons.get(imageIndex);
            if(icon)c.drawImage(icon,imageX,imageY,16,16);
          },
          drawText:(column,text,rect,_style,color)=>{
            this.drawNativeFontText(
              text,column===2?rect.right-3:rect.left,
              rect.top+Math.trunc(rowHeight/2),{
                align:column===2?'right':'left',
                maxWidth:rect.right-rect.left,
                color:color===0x80?'#808080':'#000000'
              }
            );
          }
        });
      }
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
      const value=valueFor(control.id);
      if(dynamic.has(control.id)&&value===undefined)continue;
      if((resourceId===205||resourceId===284)&&control.id===1446&&value){
        const rect=this.nativeDialogControlRect(template,control);
        if(rect){
          const wrapped=this.wrapNativeText(value,rect[2]-4).join('\n');
          this.drawNativeDialogText(
            wrapped,x+rect[0]+2,y+rect[1],rect[2]-4,rect[3],template,'left'
          );
        }
        continue;
      }
      this.drawNativeStaticControl(
        template,control,x,y,
        value??labelFor(control)
      );
    }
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
    const cancelRect=controls.get(2)?.nativeRectPixels??[275,182,75,21];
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
    c.font='13px SimSun,serif';
    c.textAlign='left';
    c.textBaseline='middle';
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
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[372,248];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[356,209];
    const originX=Math.trunc((VIEW_W-windowWidth)/2);
    const originY=Math.trunc((VIEW_H-windowHeight)/2);
    const [borderX,borderY]=this.nativeDialogClientOrigin(template);
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const listRect=controls.get(1487)?.nativeRectPixels??[6,23,344,153];
    const cancelRect=controls.get(2)?.nativeRectPixels??[275,182,75,21];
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
      windowWidth,borderY,template.title??'',this.nativeDialogFont(template)
    );

    c.fillStyle='#f0f0f0';
    c.fillRect(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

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
    this.drawNativeSunkenPanel(
      borderX+listX,borderY+listY,listWidth,listHeight
    );
    const innerLeft=borderX+listX+1;
    const innerTop=borderY+listY+1;
    const innerWidth=listWidth-2;
    const innerHeight=listHeight-2;
    const font=this.nativeDialogFont(template);
    const columnWidths=[
      this.measureNativeDialogText('No.99',template).width+12,
      this.measureNativeDialogText('Lv.99',template).width+12,
      0
    ];
    columnWidths[2]=innerWidth-columnWidths[0]!-columnWidths[1]!;
    const rowHeight=16;
    for(let index=0;index<Math.min(10,rows.length);index++){
      const y=innerTop+index*rowHeight;
      const selected=index===this.saveDialogSelected;
      c.fillStyle=selected?'#000080':'#ffffff';
      c.fillRect(innerLeft,y,innerWidth,rowHeight);
      const color=selected?'#ffffff':'#000000';
      nativePaintSaveListRow(index,rows[index]!.header,{
        rowRect:()=>({
          left:innerLeft,top:y,right:innerLeft+innerWidth,bottom:y+rowHeight
        }),
        beginRow:()=>{},
        columnCount:()=>3,
        columnState:()=>0,
        columnWidth:column=>columnWidths[column]??0,
        drawCell:(_column,text,rect,align)=>{
          c.save();
          c.beginPath();
          c.rect(rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top);
          c.clip();
          c.font=font;
          c.fillStyle=color;
          c.textAlign=align==='right'?'right':align==='center'?'center':'left';
          c.textBaseline='middle';
          const textX=align==='right'?rect.right
            :align==='center'?(rect.left+rect.right)/2:rect.left;
          c.fillText(text,textX,rect.top+(rect.bottom-rect.top)/2);
          c.restore();
        }
      });
    }
    const cancelLabel=controls.get(2)?.text;
    this.drawNativeDialogButton(
      borderX+cancelRect[0],borderY+cancelRect[1],
      cancelRect[2],cancelRect[3],
      typeof cancelLabel==='string'?cancelLabel:'',true,
      undefined,font
    );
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
      windowWidth,borderY,template.title??'\u73af\u5883\u8bbe\u5b9a',font
    );
    c.fillStyle='#f0f0f0';
    c.fillRect(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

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
        const boxX=borderX+x+1;
        const boxY=borderY+y+Math.trunc((height-13)/2);
        if(radioIds.has(control.id)){
          c.beginPath();
          c.arc(boxX+6,boxY+6,6,0,Math.PI*2);
          c.fillStyle='#ffffff';
          c.fill();
          c.strokeStyle='#a0a0a0';
          c.stroke();
          if(radioChecked(control.id)){
            c.beginPath();
            c.arc(boxX+6,boxY+6,2,0,Math.PI*2);
            c.fillStyle='#000000';
            c.fill();
          }
        }else{
          c.fillStyle='#ffffff';
          c.fillRect(boxX,boxY,13,13);
          c.fillStyle='#a0a0a0';
          c.fillRect(boxX,boxY,13,1);
          c.fillRect(boxX,boxY,1,13);
          c.fillStyle='#ffffff';
          c.fillRect(boxX,boxY+12,13,1);
          c.fillRect(boxX+12,boxY,1,13);
          if(checked(control.id)){
            c.strokeStyle='#000000';
            c.lineWidth=2;
            c.beginPath();
            c.moveTo(boxX+3,boxY+7);
            c.lineTo(boxX+6,boxY+10);
            c.lineTo(boxX+11,boxY+3);
            c.stroke();
          }
        }
        if(typeof control.text==='string'){
          c.font=font;
          c.fillStyle='#000000';
          c.textAlign='left';
          c.textBaseline='middle';
          c.fillText(
            control.text,borderX+x+17,borderY+y+height/2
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
      nativePaintComboItem(
        {class8Initialized:true,class1Initialized:true},{
          kind:0x65,itemIndex:view.dialoguePattern,window:'dialog-pattern',
          drawContext:c,background:0x0f,rect:comboRect
        },4,undefined,{
          beginControlDrawing:()=>{},
          rootWindow:()=> 'root',
          clientPointInRoot:()=>({x:0,y:0}),
          clientRect:()=>comboRect,
          systemColor:index=>index,
          initializeClass8:()=>{},
          initializeClass1:()=>{},
          drawClass8:(_dc,_color,target)=>{
            const rect=target as {left:number;top:number;right:number;bottom:number};
            c.fillStyle='#ffffff';
            c.fillRect(
              rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top
            );
            c.fillStyle='#a0a0a0';
            c.fillRect(rect.left,rect.top,rect.right-rect.left,1);
            c.fillRect(rect.left,rect.top,1,rect.bottom-rect.top);
            return 1;
          },
          drawClass1:()=>1,
          fillRect:(_dc,_color,target)=>{
            const rect=target as {left:number;top:number;right:number;bottom:number};
            c.fillStyle='#ffffff';
            c.fillRect(
              rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top
            );
          },
          itemText:()=>nativeDialoguePatternLabel(view.dialoguePattern),
          textExtent:text=>{
            c.font=font;
            const measured=c.measureText(text);
            return {width:Math.ceil(measured.width),height:16};
          },
          itemRect:()=>({
            left:0,top:0,right:width-16,bottom:height
          }),
          drawItemIcon:()=>{},
          isEnabled:()=>true,
          legacyTextShadowEnabled:()=>false,
          renderText:(_dc,text,_length,flags,_color,target)=>{
            const align=(flags&2)!==0?'right':(flags&1)!==0?'center':'left';
            this.drawNativeDialogText(
              text,target.left,target.top,
              target.right-target.left,target.bottom-target.top,
              template,align
            );
          }
        }
      );
      c.fillStyle='#f0f0f0';
      c.fillRect(borderX+x+width-16,borderY+y,16,height);
      c.fillStyle='#000000';
      c.beginPath();
      c.moveTo(borderX+x+width-12,borderY+y+9);
      c.lineTo(borderX+x+width-5,borderY+y+9);
      c.lineTo(borderX+x+width-8,borderY+y+14);
      c.closePath();
      c.fill();
      if(view.dialogueDropdownOpen){
        const optionHeight=16;
        for(let option=0;option<patternLabels.length;option++){
          const optionY=borderY+y+height+option*optionHeight;
          c.fillStyle=option===view.dialoguePattern?'#000080':'#ffffff';
          c.fillRect(
            borderX+x,optionY,width-16,optionHeight
          );
          c.fillStyle=option===view.dialoguePattern?'#ffffff':'#000000';
          c.font=font;
          c.fillText(
            patternLabels[option]!,borderX+x+4,optionY+optionHeight/2
          );
        }
      }
    }
    for(const id of [1,2]){
      const rect=controls.get(id)?.nativeRectPixels;
      const label=controls.get(id)?.text;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],
        typeof label==='string'?label:'',true,undefined,font
      );
    }
    c.restore();
  }

  private nativeItemTabRects(template:NativeDialogTemplate){
    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const tab=controls.get(1029)?.nativeRectPixels??[2,2,632,356];
    const labels=['\u6b66\u5668\u4e00\u89c8','\u9053\u5177\u4e00\u89c8'];
    let x=tab[0]+2;
    const y=tab[1]+2;
    const height=22;
    return labels.map(label=>{
      const width=Math.max(
        64,this.measureNativeDialogText(label,template).width+12
      );
      const rect:[number,number,number,number]=[x,y,width,height];
      x+=width;
      return {label,rect};
    });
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
    c.fillStyle='#f0f0f0';
    c.fillRect(0,0,windowWidth,windowHeight);
    c.fillStyle='#ffffff';
    c.fillRect(0,0,windowWidth,1);
    c.fillRect(0,0,1,windowHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(0,windowHeight-1,windowWidth,1);
    c.fillRect(windowWidth-1,0,1,windowHeight);
    c.fillStyle='#f0f0f0';
    c.fillRect(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);
    const icon=this.nativeItemIcons.get(entry.iconUrl);
    if(icon)c.drawImage(icon,borderX+24,borderY+12,32,32);
    this.drawNativeDialogText(
      entry.name,borderX+80,borderY+9,128,15,template,'left'
    );
    this.drawNativeDialogText(
      entry.categoryLabel,borderX+62,borderY+71,46,15,template,'left'
    );
    this.drawNativeDialogText(
      entry.price===null?'--':String(entry.price),
      borderX+62,borderY+94,46,15,template,'left'
    );
    this.drawNativeDialogText(
      entry.effectText,borderX+132,borderY+71,140,15,template,'left'
    );
    this.drawNativeDialogText(
      entry.additionalEffectText,
      borderX+132,borderY+94,140,15,template,'left'
    );
    c.font=font;
    const description=this.wrapNativeText(entry.description,360);
    c.fillStyle='#000000';
    c.textAlign='left';
    c.textBaseline='top';
    description.slice(0,7).forEach((line,index)=>{
      c.fillText(line,borderX+16,borderY+128+index*15);
    });
    const equipLabels=[1472,1473,1474,1475,1476,1477,1478,1479,1480,1481,1482,1483,1484];
    for(let index=0;index<equipLabels.length;index++){
      const control=controls.get(equipLabels[index]!);
      const rect=control?.nativeRectPixels;
      if(!rect||typeof control.text!=='string')continue;
      c.font=font;
      c.fillStyle=entry.equipGroups[index]?'#000000':'#a0a0a0';
      c.fillText(
        control.text,borderX+rect[0],borderY+rect[1]+3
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

  private drawNativeToolbarDialog(){
    const dialog=this.toolbarDialog;
    if(!dialog)return;
    const template=this.toolbarDialogTemplates.get(dialog.templateId);
    if(!template)return;
    const [windowWidth,windowHeight]=template.nativeWindowPixels??[474,260];
    const [clientWidth,clientHeight]=template.nativeClientPixels??[windowWidth,windowHeight];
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
      windowWidth,borderY,template.title??dialog.title,
      this.nativeDialogFont(template)
    );

    c.fillStyle='#f0f0f0';
    c.fillRect(borderX,borderY,clientWidth,clientHeight);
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
      const measure=(text:string)=>
        this.measureNativeDialogText(text,template).width;
      const widths=NATIVE_ROSTER_COLUMN_LABELS.map((_,column)=>
        nativeRosterColumnWidth(column,measure)
      );
      const alignments=[0,2,1,1,2,2,1,1,1,1,1];
      this.drawNativeSunkenPanel(
        borderX+listX,borderY+listY,listWidth,listHeight
      );
      const headerHeight=16;
      c.fillStyle='#f0f0f0';
      c.fillRect(
        borderX+listX+1,borderY+listY+1,listWidth-2,headerHeight
      );
      let columnX=borderX+listX+1;
      for(let column=0;column<widths.length;column++){
        const width=widths[column]!;
        const align=alignments[column]??0;
        c.font=font;
        c.fillStyle='#000000';
        c.textAlign=align===1?'right':align===2?'center':'left';
        c.textBaseline='middle';
        c.fillText(
          NATIVE_ROSTER_COLUMN_LABELS[column]!,
          align===1?columnX+width-5
            :align===2?columnX+width/2:columnX+5,
          borderY+listY+1+headerHeight/2
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX+width-1,borderY+listY+1,1,headerHeight);
        columnX+=width;
      }
      const rowLeft=borderX+listX+1;
      const firstRow=borderY+listY+1+headerHeight;
      const scroll=dialog.listScroll??0;
      const visibleRows=Math.min(
        Math.max(0,rosterRows.length-scroll),
        Math.floor((listHeight-2-headerHeight)/16)
      );
      for(let rowIndex=0;rowIndex<visibleRows;rowIndex++){
        const row=scroll+rowIndex;
        const y=firstRow+rowIndex*16;
        c.fillStyle='#ffffff';
        c.fillRect(rowLeft,y,listWidth-2,16);
        nativePaintRosterRow(rosterRows[row]!,{
          rowRect:()=>({
            left:rowLeft,top:y,right:rowLeft+listWidth-2,bottom:y+16
          }),
          beginRow:()=>{},
          columnWidth:column=>widths[column]??0,
          columnState:column=>alignments[column]??0,
          drawCell:(_column,text,rect,align)=>{
            c.save();
            c.beginPath();
            c.rect(rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top);
            c.clip();
            c.font=font;
            c.fillStyle='#000000';
            c.textAlign=align;
            c.textBaseline='middle';
            c.fillText(
              text,
              align==='right'?rect.right
                :align==='center'?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2
            );
            c.restore();
          }
        });
      }
      this.drawNativeVerticalScrollbar(
        borderX+listX+listWidth-17,
        borderY+listY+1+headerHeight,
        listHeight-2-headerHeight,
        rosterRows.length,
        Math.floor((listHeight-2-headerHeight)/16),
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
          c.font=font;
          c.fillStyle='#000000';
          c.textAlign='left';
          c.textBaseline='middle';
          c.fillText(
            text,boxX+17,borderY+rect[1]+rect[3]/2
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
      const treasureEntries=dialog.treasureEntries!;
      const selected=dialog.treasureSelectedItemId===undefined
        ?undefined:treasureEntries.find(
          entry=>entry.itemId===dialog.treasureSelectedItemId
        );
      if(selected){
        c.restore();
        this.drawNativeTreasureDetail(selected);
        return;
      }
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
      c.fillStyle='#f0f0f0';
      c.fillRect(
        borderX+listX+1,borderY+listY+1,listWidth-2,headerHeight
      );
      let columnX=borderX+listX+1;
      for(let column=0;column<widths.length;column++){
        const width=widths[column]!;
        const align=alignments[column]??0;
        c.font=font;
        c.fillStyle='#000000';
        c.textAlign=align===1?'right':align===2?'center':'left';
        c.textBaseline='middle';
        c.fillText(
          NATIVE_TERRAIN_COLUMN_LABELS[column]!,
          align===1?columnX+width-5
            :align===2?columnX+width/2:columnX+5,
          borderY+listY+1+headerHeight/2
        );
        c.fillStyle='#a0a0a0';
        c.fillRect(columnX+width-1,borderY+listY+1,1,headerHeight);
        columnX+=width;
      }
      const rowLeft=borderX+listX+1;
      const firstRow=borderY+listY+1+headerHeight;
      const scroll=dialog.listScroll??0;
      const visibleRows=Math.min(
        Math.max(0,dialog.terrainRows.length-scroll),
        Math.floor((listHeight-2-headerHeight)/48)
      );
      for(let rowIndex=0;rowIndex<visibleRows;rowIndex++){
        const row=scroll+rowIndex;
        const y=firstRow+rowIndex*48;
        c.fillStyle='#ffffff';
        c.fillRect(rowLeft,y,listWidth-2,48);
        nativePaintTerrainRow(dialog.terrainRows[row]!,{
          rowRect:()=>({
            left:rowLeft,top:y,right:rowLeft+listWidth-2,bottom:y+48
          }),
          beginRow:()=>{},
          columnWidth:column=>widths[column]??0,
          columnState:column=>alignments[column]??0,
          drawTerrainIcon:(terrainId,rect)=>{
            const image=this.nativeTerrainIcons.get(terrainId);
            if(image)c.drawImage(
              image,rect.left,rect.top,
              Math.min(48,rect.right-rect.left),
              Math.min(48,rect.bottom-rect.top)
            );
          },
          drawCell:(_column,text,rect,align)=>{
            c.save();
            c.beginPath();
            c.rect(rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top);
            c.clip();
            c.font=font;
            c.fillStyle='#000000';
            c.textAlign=align;
            c.textBaseline='middle';
            c.fillText(
              text,
              align==='right'?rect.right
                :align==='center'?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2
            );
            c.restore();
          }
        });
      }
      this.drawNativeVerticalScrollbar(
        borderX+listX+listWidth-17,
        borderY+listY+1+headerHeight,
        listHeight-2-headerHeight,
        dialog.terrainRows.length,
        Math.floor((listHeight-2-headerHeight)/48),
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
        c.fillStyle=active?'#f0f0f0':'#ffffff';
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
        c.font=font;
        c.fillStyle='#000000';
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillText(
          label,borderX+rect[0]+rect[2]/2,borderY+rect[1]+rect[3]/2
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
        borderX+tabRect[0],borderY+tabRect[1]+22,
        tabRect[2],1
      );
      c.fillRect(
        borderX+tabRect[0],borderY+tabRect[1]+22,
        1,tabRect[3]-22
      );
      c.fillStyle='#a0a0a0';
      c.fillRect(
        borderX+tabRect[0],borderY+tabRect[1]+tabRect[3]-1,
        tabRect[2],1
      );
      c.fillRect(
        borderX+tabRect[0]+tabRect[2]-1,borderY+tabRect[1]+22,
        1,tabRect[3]-22
      );
      this.drawNativeSunkenPanel(
        borderX+listX,borderY+listY,listWidth,listHeight
      );
      const headerHeight=16;
      const measure=(text:string)=>
        this.measureNativeDialogText(text,template).width;
      const widths=new Map<number,number>();
      for(const type of types){
        widths.set(type,nativeItemColumnWidth(type,measure));
      }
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
        c.font=font;
        c.fillStyle='#000000';
        c.textAlign=align===1?'right':align===2?'center':'left';
        c.textBaseline='middle';
        c.fillText(
          nativeItemColumnLabel(type),
          align===1?columnX+width-5
            :align===2?columnX+width/2:columnX+5,
          borderY+listY+1+headerHeight/2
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
      for(let rowIndex=0;rowIndex<visibleRows;rowIndex++){
        const row=scroll+rowIndex;
        const y=firstRow+rowIndex*16;
        c.fillStyle='#ffffff';
        c.fillRect(rowLeft,y,listWidth-2,16);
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
          drawCell:(_column,text,rect,align)=>{
            c.save();
            c.beginPath();
            c.rect(rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top);
            c.clip();
            c.font=font;
            c.fillStyle='#000000';
            c.textAlign=align;
            c.textBaseline='middle';
            c.fillText(
              text,
              align==='right'?rect.right
                :align==='center'?(rect.left+rect.right)/2:rect.left,
              (rect.top+rect.bottom)/2
            );
            c.restore();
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
      const page=dialog.treasurePage??0;
      const left=8;
      const top=8;
      const width=clientWidth-16;
      const height=125;
      const cardWidth=Math.trunc(width/NATIVE_TREASURE_COLUMNS);
      const cardHeight=Math.trunc(
        height/(NATIVE_TREASURE_VISIBLE_ENTRIES/NATIVE_TREASURE_COLUMNS)
      );
      c.fillStyle='#f0f0f0';
      c.fillRect(borderX+left,borderY+top,width,height);
      nativeTreasureGridPage(
        dialog.treasureEntries,page,cardWidth,cardHeight,{
          drawIcon:(entry,rect)=>{
            const image=this.nativeItemIcons.get(entry.iconUrl);
            if(image)c.drawImage(
              image,
              borderX+left+rect.left+8,
              borderY+top+rect.top+8,
              32,32
            );
          },
          drawTitle:(text,rect)=>{
            c.font=font;
            c.fillStyle='#000000';
            c.textAlign='left';
            c.textBaseline='top';
            c.fillText(
              text,borderX+left+rect.left+44,
              borderY+top+rect.top+8
            );
          },
          drawEffect:(text,rect)=>{
            c.font=font;
            c.fillStyle='#000080';
            c.textAlign='left';
            c.textBaseline='top';
            c.fillText(
              text,borderX+left+rect.left+44,
              borderY+top+rect.top+25
            );
          },
          drawAdditionalEffect:(text,rect)=>{
            c.font=font;
            c.fillStyle='#000000';
            c.textAlign='left';
            c.textBaseline='top';
            c.fillText(
              text,borderX+left+rect.left+44,
              borderY+top+rect.top+40
            );
          }
        }
      );
      const found=dialog.treasureEntries.filter(entry=>entry.discovered).length;
      const findRect=controls.get(1437)?.nativeRectPixels??[8,146,278,15];
      this.drawNativeDialogText(
        `Find: ${found} / ${dialog.treasureEntries.length}`,
        borderX+findRect[0],borderY+findRect[1],
        findRect[2],findRect[3],template,'left'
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
      c.fillStyle='#000000';
      c.font='12px SimSun,serif';
      c.textAlign='left';
      for(let column=0;column<columns;column++){
        c.fillText(
          dialog.headers[column],
          borderX+listX+4+column*columnWidth,
          borderY+listY+11
        );
      }
    }
    const firstY=listY+(dialog.headers.length?23:4);
    const rowHeight=20;
    const visibleRows=Math.min(
      dialog.rows.length,Math.floor((listHeight-(firstY-listY)-3)/rowHeight)
    );
    c.font='12px SimSun,serif';
    for(let row=0;row<visibleRows;row++){
      const y=borderY+firstY+row*rowHeight+10;
      for(let column=0;column<columns;column++){
        c.fillStyle='#000000';
        c.textAlign='left';
        c.fillText(
          dialog.rows[row][column]??'',
          borderX+listX+4+column*columnWidth,y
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

  private nativeDialogFont(template:NativeDialogTemplate):string{
    const pointSize=template.font?.pointSize??9;
    const pixelSize=Math.max(1,Math.trunc(pointSize*96/72));
    const face=template.font?.face??'宋体';
    return `${pixelSize}px ${face},SimSun,serif`;
  }

  private measureNativeDialogText(
    text:string,template:NativeDialogTemplate
  ){
    const c=this.context;
    c.save();
    c.font=this.nativeDialogFont(template);
    const width=Math.ceil(c.measureText(text).width);
    c.restore();
    return {
      width,
      height:Math.max(1,Math.trunc((template.font?.pointSize??9)*96/72))
    };
  }

  private drawNativeDialogText(
    text:string,x:number,y:number,width:number,height:number,
    template:NativeDialogTemplate,align:'left'|'center'|'right'='center'
  ){
    const c=this.context;
    const font=this.nativeDialogFont(template);
    const lineHeight=Math.max(1,Math.trunc((template.font?.pointSize??9)*96/72));
    const lines=text.split(/\r\n|\r|\n/);
    c.save();
    c.font=font;
    c.fillStyle='#000000';
    c.textAlign=align;
    c.textBaseline='top';
    const textX=align==='center'?x+width/2:align==='right'?x+width:x;
    for(let index=0;index<lines.length;index++){
      c.fillText(lines[index]!,textX,y+index*lineHeight);
    }
    c.restore();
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
      windowWidth,borderY,view.title,this.nativeDialogFont(template)
    );

    c.fillStyle='#f0f0f0';
    c.fillRect(borderX,borderY,clientWidth,clientHeight);
    c.fillStyle='#a0a0a0';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    const controls=new Map(template.controls.map(control=>[control.id,control]));
    const iconControl=controls.get(65535);
    const [baseX,baseY]=template.dialogBasePixels??[6,12];
    if(iconControl&&this.nativeConfirmIcon){
      const dlu=iconControl.rectDlu??[7,7,18,20];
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
        undefined,this.nativeDialogFont(template)
      );
    }
    c.restore();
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
        x:unit.x,y:unit.y,
        affiliation:unit.side==='player'?0:unit.side==='ally'?1:2,
        flags:unit.statusFlags,
        active:!unit.hidden&&unit.hp>0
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
          if(operation!==0)return;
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

  private drawNativeDialogue(){
    const view=this.dialogueView;
    if(!view)return;
    const x=0;
    const y=Math.max(0,VIEW_H-80);
    const width=Math.min(VIEW_W,640);
    const height=80;
    const c=this.context;
    c.save();
    c.fillStyle='#f0f0f0';
    c.fillRect(x,y,width,height);
    c.fillStyle='#ffffff';
    c.fillRect(x,y,width,1);
    c.fillRect(x,y,1,height);
    c.fillStyle='#a0a0a0';
    c.fillRect(x,y+height-1,width,1);
    c.fillRect(x+width-1,y,1,height);
    c.fillStyle='#f0f0f0';
    c.fillRect(x+1,y+1,width-2,1);
    c.fillRect(x+1,y+1,1,height-2);
    c.fillStyle='#000000';
    c.fillRect(x+1,y+height-2,width-2,1);
    c.fillRect(x+width-2,y+1,1,height-2);
    c.font='13px SimSun,serif';
    c.textAlign='left';
    c.textBaseline='middle';
    if(view.choices){
      const columnWidth=Math.trunc((width-24)/2);
      for(let index=0;index<view.choices.length;index++){
        const column=index%2;
        const row=Math.trunc(index/2);
        const buttonX=8+column*(columnWidth+8);
        const buttonY=y+8+row*30;
        if(buttonY+26>y+height)break;
        this.drawNativeDialogButton(
          buttonX,buttonY,columnWidth,24,
          `${index+1}. ${view.choices[index]}`,true
        );
      }
    }else{
      if(view.speaker){
        c.fillStyle='#800000';
        c.fillText(view.speaker,x+14,y+14);
      }
      c.fillStyle='#000000';
      const lines=this.wrapNativeText(view.text,width-28);
      lines.slice(0,3).forEach((line,index)=>{
        c.fillText(line,x+14,y+34+index*20);
      });
    }
    c.restore();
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
      c.fillText(`${row.hp}/${row.mp}`,borderX+rosterRect[0]+320,y);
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
      c.fillText(selected.name,borderX+640,borderY+33);
      c.fillText(selected.className,borderX+640,borderY+52);
      c.fillText(`Lv ${selected.level}`,borderX+734,borderY+52);
      c.fillText(`HP ${selected.hp}`,borderX+562,borderY+159);
      c.fillText(`MP ${selected.mp}`,borderX+562,borderY+203);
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
      windowWidth,borderY,template.title??'\u9009\u62e9\u6b66\u5c06',
      this.nativeDialogFont(template)
    );
    c.fillStyle='#000000';
    c.fillRect(borderX,borderY,clientWidth,1);
    c.fillRect(borderX,borderY,1,clientHeight);
    c.fillStyle='#ffffff';
    c.fillRect(borderX,borderY+clientHeight-1,clientWidth,1);
    c.fillRect(borderX+clientWidth-1,borderY,1,clientHeight);

    const rosterRect=controls.get(1087)?.nativeRectPixels??[8,9,532,383];
    this.drawNativeSunkenPanel(
      borderX+rosterRect[0],borderY+rosterRect[1],rosterRect[2],rosterRect[3]
    );
    c.font='12px SimSun,serif';
    c.textAlign='center';
    c.textBaseline='middle';
    for(let candidate=0;candidate<Math.min(candidateCount,30);candidate++){
      const x=borderX+rosterRect[0]+nativePartySetupCandidateX(state,candidate);
      const y=borderY+rosterRect[1]+nativePartySetupCandidateY(state,candidate);
      const identity=state.candidates[candidate];
      const row=identity===undefined?undefined:rosterByUnit.get(identity);
      const selected=(
        data.getUint32(
          NATIVE_PARTY_SETUP_OFFSETS.candidateStates+candidate*4,true
        )!==0
      );
      c.fillStyle='#ffffff';
      c.fillRect(x,y,0x37,0x47);
      const sprite=this.partySetupMovementFrame(
        row?.movementArt??0xff,candidate<required,selected
      );
      if(sprite)c.drawImage(sprite,x,y,48,48);
      c.fillStyle=selected?'#000080':'#000000';
      this.drawNativeFontText(String(row?.level??''),x+28,y+35,{
        align:'center',maxWidth:52,font:'12px SimSun,serif'
      });
      this.drawNativeFontText(row?.name??'',x+28,y+52,{
        align:'center',maxWidth:52,font:'12px SimSun,serif',
        color:selected?'#000080':'#000000'
      });
      if(candidate===hovered){
        c.strokeStyle='#000080';
        c.strokeRect(x+0.5,y+0.5,0x36,0x46);
      }
    }

    const selectedRect=controls.get(1089)?.nativeRectPixels??[8,413,532,135];
    this.drawNativeSunkenPanel(
      borderX+selectedRect[0],borderY+selectedRect[1],
      selectedRect[2],selectedRect[3]
    );
    c.font='11px SimSun,serif';
    const threshold=Math.trunc(
      (((view.limit<<1)>>>0)/3)
    );
    for(let slot=0;slot<Math.min(selectedLength,15);slot++){
      const candidate=nativePartySetupSelectedCandidate(state,slot);
      if(candidate===0xff)continue;
      const identity=state.candidates[candidate];
      const row=identity===undefined?undefined:rosterByUnit.get(identity);
      const x=borderX+selectedRect[0]+(slot%8)*0x32;
      const y=borderY+selectedRect[1]+Math.trunc(slot/8)*0x40+0x0d;
      const backgroundIndex=slot<required?2:slot<threshold?1:0;
      const background=this.partySetupSlotBackground(backgroundIndex);
      if(background)c.drawImage(background,x,y,50,50);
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

    const countText=new TextDecoder('gbk').decode(nativeFormatTextVarargs(
      NATIVE_PARTY_SETUP_COUNT_FORMAT,[selectedLength,view.limit]
    ));

    const detailsIdentity=hovered<candidateCount?state.candidates[hovered]:undefined;
    const details=detailsIdentity===undefined
      ?undefined:rosterByUnit.get(detailsIdentity);
    const detailValues=new Map<number,string>();
    const detailBars=new Map<number,{value:number;maximum:number}>();
    if(details){
      nativeRefreshPartySetupDetails(details,{
        drawPortrait:(portraitIndex)=>{
          const portrait=this.portraitImage(portraitIndex);
          if(portrait)c.drawImage(portrait,borderX+554,borderY+23,80,100);
        },
        setText:(controlId,text)=>detailValues.set(controlId,text),
        setBar:(controlId,value,minimum,maximum)=>{
          detailBars.set(controlId,{value:value-minimum,maximum});
        }
      });
      detailValues.set(1388,countText);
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
          ||control.id===1087||control.id===1089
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
          control.id===1388?'center':'left'
        );
      }
      for(const [id,bar] of detailBars){
        const control=controls.get(id);
        if(!control)continue;
        const rect=this.nativeDialogControlRect(template,control);
        if(!rect)continue;
        const [x,y,width,height]=rect;
        c.fillStyle='#a0a0a0';
        c.fillRect(borderX+x,borderY+y,width,height);
        c.fillStyle='#000080';
        c.fillRect(
          borderX+x+1,borderY+y+1,
          Math.trunc((width-2)*Math.max(
            0,Math.min(1,bar.value/(bar.maximum||1))
          )),
          height-2
        );
      }
    }

    c.textAlign='center';
    for(const [id,label] of [
      [1,'\u51b3\u5b9a'],[2,'\u53d6\u6d88']
    ] as const){
      const rect=controls.get(id)?.nativeRectPixels;
      if(rect)this.drawNativeDialogButton(
        borderX+rect[0],borderY+rect[1],rect[2],rect[3],label,
        id===1?nativePartySetupConfirmationEnabled(state):true
      );
    }
    c.restore();
  }

  private drawNativeSunkenPanel(
    x:number,y:number,width:number,height:number
  ):void{
    const c=this.context;
    c.fillStyle='#ffffff';
    c.fillRect(x,y,width,height);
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

  private wrapNativeText(text:string,maxWidth:number){
    const c=this.context;
    const lines:string[]=[];
    for(const paragraph of text.split(/\r?\n/)){
      let line='';
      for(const character of paragraph){
        const candidate=line+character;
        if(line&&c.measureText(candidate).width>maxWidth){
          lines.push(line);
          line=character;
        }else{
          line=candidate;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  private setHoveredUnit(unit:S00UnitView|undefined):void{
    if(this.hoveredUnit===unit)return;
    this.hoveredUnit=unit;
    this.draw();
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
    this.draw();
  }

  private clearPointerHover():void{
    nativeHideNameTooltip(this.nameTooltipState);
    if(!this.hoveredUnit&&!this.hoveredTerrain)return;
    this.hoveredUnit=undefined;
    this.hoveredTerrain=undefined;
    this.draw();
  }

  private handlePointerMove(event:PointerEvent):void{
    if(
      this.partySetupView||this.settingsView||this.confirmView
      ||this.toolbarDialog||this.unitInfoView
    ){
      this.clearToolbarTooltip();
      this.clearPointerHover();
      return;
    }
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
    if(this.setToolbarTooltip(pixelX,pixelY)){
      this.clearPointerHover();
      return;
    }
    this.clearToolbarTooltip();
    if(
      pixelX<BATTLEFIELD_X
      ||pixelX>=BATTLEFIELD_X+BATTLEFIELD_VIEW_W
      ||pixelY>=BATTLEFIELD_Y+BATTLEFIELD_VIEW_H
    ){
      this.clearPointerHover();
      return;
    }
    const view=new DataView(this.battlefieldRangeView.bytes.buffer);
    view.setInt32(0x04,this.cameraX,true);
    view.setInt32(0x08,this.cameraY,true);
    nativeUpdateBattlefieldCursorCell(
      this.battlefieldRangeView,
      {
        x:Math.floor((pixelX+this.cameraX)/TILE),
        y:Math.floor((pixelY-TOP+this.cameraY)/TILE)
      },
      {drawRegion:()=>{}}
    );
    const hoverUnits=this.state.units
      .filter(candidate=>!candidate.hidden&&candidate.hp>0)
      .map(candidate=>{
        const terrain=this.state.terrain[
          candidate.y*this.state.width+candidate.x
        ];
        return {
          slot:candidate.slot,
          anchorX:candidate.x*TILE-this.cameraX,
          anchorY:TOP+candidate.y*TILE-this.cameraY,
          status:0x8001,
          type:candidate.unitId,
          terrain:terrain??0xffff,
          label:terrain===undefined?'':terrainNames[terrain]??''
        };
      });
    const selection=nativeSelectHoveredTerrain(
      hoverUnits,pixelX,pixelY
    );
    const unit=selection===undefined
      ?undefined
      :this.state.units.find(candidate=>candidate.slot===selection.slot);
    const terrainHover=selection===undefined||unit===undefined
      ||selection.label===''
      ?undefined:{
        slot:selection.slot,
        x:unit.x,y:unit.y,
        terrain:selection.terrain,
        label:selection.label,
        anchorX:selection.anchorX,anchorY:selection.anchorY
      };
    this.setHoveredTerrain(terrainHover);
    this.setHoveredUnit(unit);
  }

  private handleRightPointer(event:MouseEvent):void{
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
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
    this.onRightClick(x,y);
  }

  private handlePointer(event:PointerEvent){
    if(event.button!==0)return;
    const rect=this.canvas.getBoundingClientRect();
    const pixelX=(event.clientX-rect.left)*VIEW_W/rect.width;
    const pixelY=(event.clientY-rect.top)*VIEW_H/rect.height;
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
      if(inside(controls.get(1087))){
        const r=controls.get(1087)!.nativeRectPixels!;
        this.partySetupView.onCandidate(clientX-r[0],clientY-r[1]);
      }else if(inside(controls.get(1089))){
        const r=controls.get(1089)!.nativeRectPixels!;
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
          const optionY=y+height+option*16;
          if(
            clientX>=x&&clientX<x+width-16
            &&clientY>=optionY&&clientY<optionY+16
          ){
            this.settingsView={
              ...view,dialoguePattern:option,dialogueDropdownOpen:false
            };
            this.draw();
            return;
          }
        }
        this.settingsView={...view,dialogueDropdownOpen:false};
        this.draw();
        return;
      }
      if(inside(1488)){
        this.settingsView={...view,dialogueDropdownOpen:true};
        this.draw();
      }else if(inside(1)){
        view.onConfirm({
          sound:view.sound,music:view.music,
          movementSpeed:view.movementSpeed,messageSpeed:view.messageSpeed,
          autoMaximize:view.autoMaximize,autoMinimap:view.autoMinimap,
          keepDialogueOpen:view.keepDialogueOpen,
          dialoguePattern:view.dialoguePattern
        });
        this.hideNativeSettings();
      }else if(inside(2)){
        view.onCancel();
        this.hideNativeSettings();
      }else if(inside(1036)){
        this.settingsView={...view,music:!view.music};
        this.draw();
      }else if(inside(1037)){
        this.settingsView={...view,sound:!view.sound};
        this.draw();
      }else if(inside(1038)){
        this.settingsView={...view,autoMaximize:!view.autoMaximize};
        this.draw();
      }else if(inside(1005)){
        this.settingsView={...view,autoMinimap:!view.autoMinimap};
        this.draw();
      }else if(inside(1006)){
        this.settingsView={
          ...view,keepDialogueOpen:!view.keepDialogueOpen
        };
        this.draw();
      }else if(inside(1033)){
        this.settingsView={...view,messageSpeed:2};
        this.draw();
      }else if(inside(1043)){
        this.settingsView={...view,messageSpeed:1};
        this.draw();
      }else if(inside(1035)){
        this.settingsView={...view,messageSpeed:0};
        this.draw();
      }else if(inside(1040)){
        this.settingsView={...view,movementSpeed:2};
        this.draw();
      }else if(inside(1044)){
        this.settingsView={...view,movementSpeed:1};
        this.draw();
      }else if(inside(1034)){
        this.settingsView={...view,movementSpeed:0};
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
        const [windowWidth,windowHeight]=template.nativeWindowPixels??[474,260];
        const [clientWidth,clientHeight]=template.nativeClientPixels??[windowWidth,windowHeight];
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
              clearListSelection:()=>{},
              refreshList:()=>{
                this.toolbarDialog={
                  ...this.toolbarDialog!,rosterFriendly:friendly,listScroll:0
                };
              }
            });
            this.draw();
          };
          for(const command of [1033,1043]){
            if(!hitControl(command))continue;
            nativeDispatchRosterDialogMessage(0x111,command,0,{
              invokeBase:()=>false,
              endDialog:()=>this.hideNativeToolbarDialog(),
              selectGroup
            });
            return;
          }
          const list=template.controls.find(
            control=>control.id===1026
          )?.nativeRectPixels??[8,4,758,287];
          const headerLeft=originX+borderX+list[0]+1;
          const headerTop=originY+borderY+list[1]+1;
          if(
            pixelY>=headerTop&&pixelY<headerTop+16
            &&pixelX>=headerLeft&&pixelX<headerLeft+list[2]-2
          ){
            const widths=NATIVE_ROSTER_COLUMN_LABELS.map((_,column)=>
              nativeRosterColumnWidth(column,text=>
                this.measureNativeDialogText(text,template).width
              )
            );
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
                listScroll:0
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
          const gridLeft=originX+borderX+8;
          const gridTop=originY+borderY+8;
          const cardWidth=Math.trunc((clientWidth-16)/NATIVE_TREASURE_COLUMNS);
          const cardHeight=Math.trunc(
            125/(NATIVE_TREASURE_VISIBLE_ENTRIES/NATIVE_TREASURE_COLUMNS)
          );
          if(
            pixelX>=gridLeft&&pixelX<gridLeft+cardWidth*NATIVE_TREASURE_COLUMNS
            &&pixelY>=gridTop&&pixelY<gridTop+cardHeight*2
          ){
            const column=Math.trunc((pixelX-gridLeft)/cardWidth);
            const row=Math.trunc((pixelY-gridTop)/cardHeight);
            const index=(this.toolbarDialog.treasurePage??0)
              *NATIVE_TREASURE_VISIBLE_ENTRIES+row*NATIVE_TREASURE_COLUMNS+column;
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
                ...this.toolbarDialog,itemTab:index as 0|1,listScroll:0
              };
              this.draw();
              return;
            }
          }
        }
        const cancel=template.controls.find(control=>control.id===2)?.nativeRectPixels;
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
      const [windowWidth,windowHeight]=this.unitInfoTemplate.nativeWindowPixels??[295,350];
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
    const x=Math.floor((pixelX+this.cameraX)/TILE);
    const y=Math.floor((pixelY-TOP+this.cameraY)/TILE);
    this.onTile(x,y);
  }

  private handleDoubleClick(event:MouseEvent):void{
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
    if(!this.hudBattleActive||y<0||y>=battleToolbar.height){
      return undefined;
    }
    const definition=battleToolbar as BattleToolbarDefinition;
    x-=TOOLBAR_LEFT;
    let relative=0;
    for(const button of definition.buttons){
      if(button.separator){relative+=8;continue;}
      const width=definition.width+TOOLBAR_BUTTON_GAP;
      if(x>=relative&&x<relative+width)return button.commandId;
      relative+=width;
    }
    return undefined;
  }

  private drawUnitAt(
    unit:S00UnitView,pixelX:number,pixelY:number,frame:number,flip:boolean
  ){
    const c=this.context;
    c.save();
    c.beginPath();
    c.rect(
      BATTLEFIELD_X,BATTLEFIELD_Y,
      BATTLEFIELD_VIEW_W,BATTLEFIELD_VIEW_H
    );
    c.clip();
    c.fillStyle='#000';
    c.fillRect(0,TOP,VIEW_W,VIEW_H-TOP);
    if(this.map)c.drawImage(this.map,-this.cameraX,TOP-this.cameraY);
    this.drawReachOverlay();
    this.drawBattleMarkers();
    for(const other of this.state.units){
      if(other.hidden||other.hp<=0||other===unit)continue;
      const image=this.unitImage(other);
      const otherFrame=nativeActorIdleFrame(
        this.unitRecord(other),this.animationPhase(),other.maxHp
      );
      if(image)this.drawFrame(
        image,otherFrame*TILE,0,TILE,TILE,
        other.x*TILE-this.cameraX,TOP+other.y*TILE-this.cameraY,
        TILE,TILE,this.mirrorsFrame(other,otherFrame)
      );
    }
    const image=this.unitImage(unit);
    if(image)this.drawFrame(
      image,frame*TILE,0,TILE,TILE,
      pixelX-this.cameraX,TOP+pixelY-this.cameraY,TILE,TILE,flip
    );
    this.drawStatusIcons();
    c.restore();
    this.drawNativeBattleHud();
    this.drawNativeActionMenu();
    this.drawNativeStrategyMenu();
    this.drawNativeItemMenu();
    this.drawNativeUnitInfo();
    this.drawNativeSaveDialog();
    this.drawNativeSettings();
    this.drawNativeToolbarDialog();
    this.drawNativeConfirm();
    this.drawNativeSmallMap();
    this.drawNativePartySetup();
    this.drawNativeDialogue();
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
    const destinationX=unit.x*TILE-this.cameraX;
    const destinationY=TOP+unit.y*TILE-this.cameraY;
    if(frame.kind==='normal'){
      const image=this.unitImage(unit);
      if(!image)return;
      const idle=nativeActorIdleFrame(
        this.unitRecord(unit),this.animationPhase(),unit.maxHp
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
    const raw=this.rawSpecialImages.get(unit.art);
    if(frame.kind==='fade'&&raw){
      this.drawUnitRemovalFade(unit,raw,frame,destinationX,destinationY);
      return;
    }
    const indexed=raw?this.specialSpriteImage(
      unit.art,raw,frame.frame,frame.flashStages,false
    ):undefined;
    if(indexed){
      this.drawFrame(
        indexed,0,0,TILE,frame.height,destinationX,destinationY,
        TILE,frame.height,false
      );
      return;
    }
    const image=this.specialImages.get(unit.art);
    if(image)this.drawFrame(
      image,frame.frame*TILE,0,TILE,frame.height,destinationX,destinationY,
      TILE,frame.height,false
    );
  }

  private drawAuxiliaryPresentation(){
    const presentation=this.auxiliaryPresentation;
    if(!presentation)return;
    const {unit,frame}=presentation;
    const destinationX=unit.x*TILE-this.cameraX;
    const destinationY=TOP+unit.y*TILE-this.cameraY;
    const raw=this.rawSpecialImages.get(unit.art);
    const indexed=raw?this.specialSpriteImage(
      unit.art,raw,frame.frame,[],false
    ):undefined;
    if(indexed){
      this.drawFrame(
        indexed,0,0,TILE,TILE,destinationX,destinationY,
        TILE,TILE,frame.mirrored
      );
      return;
    }
    const image=this.specialImages.get(unit.art);
    if(image)this.drawFrame(
      image,frame.frame*TILE,0,TILE,TILE,destinationX,destinationY,
      TILE,TILE,frame.mirrored
    );
  }

  private drawUnitRemovalFade(
    unit:S00UnitView,raw:Uint8Array,frame:NativeUnitVanishFrame,
    destinationX:number,destinationY:number
  ){
    const palette=this.scenePalette,lookup=this.paletteLookup;
    if(!palette||!lookup)return;
    const background=this.context.getImageData(
      destinationX,destinationY,TILE,TILE
    ).data;
    const destination=new Uint8Array(TILE*TILE);
    for(let pixel=0;pixel<destination.length;pixel++){
      const offset=pixel*4;
      destination[pixel]=lookup[
        (background[offset+2]>>4)*0x100+
        (background[offset]>>4)*0x10+
        (background[offset+1]>>4)
      ]??0;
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
        this.unitRecord(unit),this.animationPhase(),unit.maxHp
      );
      this.drawFrame(
        image,frame*TILE,0,TILE,TILE,
        unit.x*TILE-this.cameraX,TOP+unit.y*TILE-this.cameraY,
        TILE,TILE,this.mirrorsFrame(unit,frame)
      );
      const overlay=nativeActorRenderOverlay(
        this.unitRecord(unit),this.animationPhase(),unit.hp
      );
      this.drawStatusIcon(unit,overlay.icon);
      return;
    }
    if(visual.kind==='movement'){
      const image=this.unitImage(unit);
      if(!image)return;
      this.drawFrame(
        image,visual.frame*TILE,0,TILE,TILE,
        unit.x*TILE-this.cameraX,TOP+unit.y*TILE-this.cameraY,
        TILE,TILE,this.mirrorsFrame(unit,visual.frame)
      );
      return;
    }
    const state=this.attackPresentation;
    if(!state)return;
    if(visual.kind==='attack'){
      const bank=nativeAttackBankSelection(unit.art,state.attackerDirection);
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
          unit.x*TILE-this.cameraX-8,
          TOP+unit.y*TILE-this.cameraY-8
        );
        else this.drawFrame(
          indexed,0,0,ATTACK_TILE,ATTACK_TILE,
          unit.x*TILE-this.cameraX-8,TOP+unit.y*TILE-this.cameraY-8,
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
          unit.x*TILE-this.cameraX-8,
          TOP+unit.y*TILE-this.cameraY-8
        );
        else this.drawFrame(
          image,bank.bank*ATTACK_TILE,visual.frame*ATTACK_TILE,
          ATTACK_TILE,ATTACK_TILE,
          unit.x*TILE-this.cameraX-8,TOP+unit.y*TILE-this.cameraY-8,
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
    const raw=this.rawSpecialImages.get(unit.art);
    const indexed=raw?this.specialSpriteImage(
      unit.art,raw,visual.frame,visual.flashStages,visual.criticalColor
    ):undefined;
    const destinationX=unit.x*TILE-this.cameraX+hit.offsetX;
    const destinationY=TOP+unit.y*TILE-this.cameraY+hit.offsetY;
    const hitDirection=secondary?.direction??state.defenderDirection;
    const mirrored=nativeHitSpriteMirrored(hitDirection);
    if(indexed){
      this.drawFrame(
        indexed,0,0,TILE,TILE,destinationX,destinationY,
        TILE,TILE,mirrored
      );
      return;
    }
    const image=this.specialImages.get(unit.art);
    if(image)this.drawFrame(
      image,visual.frame*TILE,0,TILE,TILE,
      destinationX,destinationY,TILE,TILE,mirrored
    );
  }

  private drawStatusIcons(){
    const c=this.context;
    for(const unit of this.state.units){
      if(unit.hidden||unit.hp<=0||this.hiddenUnits.has(unit)
        ||this.presentationUnits.has(unit))continue;
      const overlay=nativeActorRenderOverlay(
        this.unitRecord(unit),this.animationPhase(),unit.hp
      );
      this.drawStatusIcon(unit,overlay.icon);
    }
  }

  private drawHoveredTerrain(){
    const hovered=this.hoveredTerrain;
    if(!hovered){
      nativeHideNameTooltip(this.nameTooltipState);
      return;
    }
    const label=hovered.label;
    const textBytes=Array.from(label).reduce(
      (count,character)=>count+(character.charCodeAt(0)<0x80?1:2),0
    );
    const layout=nativeNameTooltipLayout(
      this.nameTooltipState,
      this.state.memory.readU16(0x004b0772)!==0,
      label,textBytes,hovered.anchorX,hovered.anchorY,
      VIEW_W,VIEW_H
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
    const cellCount=this.state.width*this.state.height;
    for(let index=0;index<cellCount;index++){
      const x=index%this.state.width,y=Math.floor(index/this.state.width);
      if(!nativeBattlefieldCellVisible(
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
        }else if(this.markerImage){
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
      hatch,x*TILE-this.cameraX,TOP+y*TILE-this.cameraY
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
        hatch,x*TILE-this.cameraX,TOP+y*TILE-this.cameraY
      );
    }
  }

  private rangeHatch(paletteIndex:number):HTMLCanvasElement|undefined{
    const cached=this.rangeHatches.get(paletteIndex);
    if(cached)return cached;
    const palette=this.scenePalette;
    if(!palette)return undefined;
    const mask=nativeRangeHatchMask({size:TILE,paletteIndex});
    const canvas=document.createElement('canvas');
    canvas.width=TILE;canvas.height=TILE;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(TILE,TILE);
    const red=(palette[paletteIndex*3]??0)*17;
    const green=(palette[paletteIndex*3+1]??0)*17;
    const blue=(palette[paletteIndex*3+2]??0)*17;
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
      x*TILE-this.cameraX,TOP+y*TILE-this.cameraY,TILE,TILE,false
    );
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
      if(unit.hidden)continue;
      const x=unit.x*TILE-this.cameraX+TILE/2;
      const y=TOP+unit.y*TILE-this.cameraY+12;
      const label=`#${unit.slot} art${unit.art} ${unit.x},${unit.y}`;
      context.strokeText(label,x,y);
      context.fillText(label,x,y);
    }
    context.restore();
  }

  private drawStatusIcon(
    unit:S00UnitView,iconPosition?:{offset:number;x:number;y:number}
  ){
    if(!iconPosition)return;
    const icon=this.statusIconImages.get(iconPosition.offset);
    if(!icon)return;
    this.context.drawImage(
      icon,unit.x*TILE-this.cameraX+iconPosition.x,
      TOP+unit.y*TILE-this.cameraY+iconPosition.y
    );
  }

  private drawLegacyHeader(){
    const c=this.context;
    c.fillStyle='#17232d';
    c.fillRect(0,0,VIEW_W,TOP);
    c.fillStyle='#edf2f5';
    c.font='18px SimSun';
    c.fillText('S_00  颍川黄巾战',18,24);
    c.font='14px SimSun';
    c.fillStyle='#d8c78d';
    c.fillText('原生内存 + 函数级运行时',18,43);
  }

  private drawBattleText(unit:S00UnitView,text:string){
    const c=this.context;
    const lines=text.split('\n');
    c.font='16px SimSun,serif';
    const width=Math.max(...lines.map(line=>c.measureText(line).width))+22;
    const height=lines.length*24+16;
    const x=Math.max(6,Math.min(
      VIEW_W-width-6,unit.x*TILE-this.cameraX+TILE/2-width/2
    ));
    const y=Math.max(TOP+4,unit.y*TILE+TOP-this.cameraY-height-8);
    c.fillStyle='rgba(199,199,189,0.96)';
    c.fillRect(x,y,width,height);
    c.strokeStyle='#f0ead0';
    c.lineWidth=2;
    c.strokeRect(x+1,y+1,width-2,height-2);
    c.fillStyle='#181818';
    lines.forEach((line,index)=>c.fillText(line,x+11,y+24+index*24));
  }

  private drawStoryText(){
    if(!this.storyTextLines.length)return;
    const c=this.context;
    c.font='16px SimSun,serif';
    c.fillStyle='#f4f0df';
    c.textBaseline='top';
    this.storyTextLines.forEach((line,index)=>{
      c.fillText(line,8,368+index*24);
    });
    c.textBaseline='alphabetic';
  }

  private portraitImage(index:number):HTMLCanvasElement|undefined{
    const cached=this.portraitImages.get(index);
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
      const color=pixels[pixel]*3;
      const target=pixel*4;
      image.data[target]=colors[color+1];
      image.data[target+1]=colors[color+2];
      image.data[target+2]=colors[color];
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.portraitImages.set(index,canvas);
    return canvas;
  }

  private configRecord(){
    const offset=NATIVE_ANIMATION_CONFIG_BASE-this.state.memory.base;
    return {bytes:this.state.memory.bytes.subarray(offset,offset+0x20)};
  }

  private animationPhase():number{
    return this.configRecord().bytes[5]??0;
  }

  private unitRecord(unit:S00UnitView){
    const offset=0x004b2c50+unit.slot*0x24-this.state.memory.base;
    return {bytes:this.state.memory.bytes.subarray(offset,offset+0x24)};
  }

  private unitImage(unit:S00UnitView){
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),unit.hp
    );
    if(overlay.statusColor){
      const status=this.statusUnitImage(unit.art,overlay.darkened);
      if(status)return status;
    }
    return overlay.darkened?this.actedUnitImages.get(unit.art)
      ??this.unitImages.get(unit.art):this.unitImages.get(unit.art);
  }

  private statusUnitImage(art:number,darkened:boolean):HTMLCanvasElement|undefined{
    const palette=this.scenePalette,lookup=this.paletteLookup;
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
    unit:S00UnitView,image:CanvasImageSource,frame:number,mirrored:boolean
  ):HTMLCanvasElement|undefined{
    const terrain=this.state.terrain[
      unit.y*this.state.width+unit.x
    ]??0xff;
    const offset=nativeUnitTerrainMaskOffset(terrain,TILE);
    if(offset===undefined){
      if(terrain===(specialTerrainLayers as SpecialTerrainLayerDocument).terrain){
        return this.specialTerrainClippedUnitFrame(
          unit,image,frame,mirrored
        );
      }
      return undefined;
    }
    const blocked=this.unitTerrainMaskRows.get(`${offset}:${TILE}`);
    if(!blocked)return undefined;
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),unit.hp
    );
    const key=`${unit.art}:${frame}:${terrain}:${Number(mirrored)}:`
      +`${Number(overlay.darkened)}:${Number(overlay.statusColor)}`;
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
    unit:S00UnitView,image:CanvasImageSource,frame:number,mirrored:boolean
  ):HTMLCanvasElement|undefined{
    const direction=unit.direction&3;
    const phase=this.animationPhase()&1;
    const row=(specialTerrainLayers as SpecialTerrainLayerDocument).rows.find(
      candidate=>candidate.size===TILE
        &&candidate.direction===direction&&candidate.phase===phase
    );
    if(!row)return undefined;
    const overlay=nativeActorRenderOverlay(
      this.unitRecord(unit),this.animationPhase(),unit.hp
    );
    const key=`special:${unit.art}:${frame}:${direction}:${phase}:`
      +`${Number(mirrored)}:${Number(overlay.darkened)}:`
      +`${Number(overlay.statusColor)}`;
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
    const palette=this.scenePalette;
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
      unit.y*this.state.width+unit.x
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
    const direction=unit.direction&3;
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
    const palette=this.scenePalette;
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
    const palette=this.scenePalette,lookup=this.paletteLookup;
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

