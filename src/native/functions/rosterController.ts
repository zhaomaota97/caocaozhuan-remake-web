import {defineNativeFunction} from '../registry';
import {
  nativeActorSlotForUnit,type NativeBattleActorIdentity
} from '../script/additionalHandlers';
import {
  nativeClampAdd,nativeConfigMoney,type NativeConfigState
} from '../script/scenarioConfigCommand';
import {
  nativePartyAvailable,nativePartyIdentity
} from '../script/partySelectionCommand';
import {
  nativeRuntimeModeIsThree,nativeUnitByte2b,type NativeByteRecord
} from './accessors';
import type {NativeItemAttribute} from './attributes';
import {
  nativeActorBoundedByte05,nativeActorFriendlyByte04,
  nativeActorIndexedByte11
} from './miscNativeFunctions';
import {nativeRedrawUnitInfoPages} from './miscWindowFunctions';
import {
  nativePaletteSelector41de30,nativePaletteSelector41de70,
  nativePaletteSelector41deb0,nativePaletteSelector41def0,
  nativePaletteSelector41df30
} from './paletteFade';
import {nativeFormatRouteLevel4758d0} from './crtMemory';
import {nativeFormatUnitName} from './recordLeaves';
import {nativeActorByte2c,type NativeRecord} from './recordFields';
import {nativePortraitIndex} from './portraits';
import {
  nativePlaySoundWrapper,type NativeSoundState
} from './sound';
import {nativeFormatTextVarargs} from './textFormat';
import {
  nativePositionUnitInfoPortrait,nativeUnitInfoBiography,
  nativeUnitInfoClassTraits,nativeUnitInfoEquipmentPage,
  nativeUnitInfoMoveText,nativeUnitInfoStatusText,nativeUnitClassLabel,
  type NativeUnitInfoClassTraits,type NativeUnitInfoEquipmentEntry,
  type NativeUnitInfoMessageHost,type NativeUnitInfoPortraitHost
} from './unitInfo';
import {
  nativeSelectGraphicsSurface,type NativeGraphicsSurfaceState,
  type NativeSurfaceSelectHost
} from './windowSurfaceState';

export const NATIVE_ROSTER_COLUMNS=[
  {type:0,label:'\u6b66\u5c06\u540d',format:0},
  {type:1,label:'\u90e8\u961f\u5c5e\u6027',format:2},
  {type:2,label:'Lv',format:1},
  {type:3,label:'Exp',format:1},
  {type:4,label:'HP',format:2},
  {type:5,label:'MP',format:2},
  {type:6,label:'\u653b\u51fb',format:1},
  {type:7,label:'\u7cbe\u795e',format:1},
  {type:8,label:'\u9632\u5fa1',format:1},
  {type:9,label:'\u7206\u53d1',format:1},
  {type:10,label:'\u58eb\u6c14',format:1}
] as const;

export interface NativeRosterActorRecord {
  bytes:Uint8Array;
  unitId:number;
  statusClass:number;
}

export interface NativeRosterListState {
  runtimeModeThree:boolean;
  friendlyGroup:boolean;
  selectedRow:number;
  rows:number[];
}

/**
 * Original 0x47980D actor scan and list-table rebuild. Runtime actors are
 * accepted only with status class 2; parameter 1 selects actor byte +4
 * below 0x23 (friendly) and parameter 0 selects the opposite range.
 */
export const nativeRebuildRosterList=defineNativeFunction(
  {
    address:'0x0047980D',
    name:'FUN_0047980d',
    evidence:'docs/native-main/pseudocode/0047980d.c'
  },
  (
    state:NativeRosterListState,
    actors:readonly NativeRosterActorRecord[],
    friendlyGroup:boolean
  ):number=>{
    state.rows.length=0x200;
    state.rows.fill(0xffffffff);
    let count=0;
    for(
      let slot=0;
      slot<0x73&&slot<actors.length;
      slot++
    ){
      const actor=actors[slot]!;
      if((actor.statusClass&255)!==2)continue;
      if(nativeActorFriendlyByte04(actor)!==friendlyGroup)continue;
      state.rows[count]=actor.unitId&0xffff;
      let index=count;
      count++;
      while(
        index>0
        &&(state.rows[index]!>>>0)<(state.rows[index-1]!>>>0)
      ){
        const swap=state.rows[index-1]!;
        state.rows[index-1]=state.rows[index]!;
        state.rows[index]=swap;
        index--;
      }
    }
    return count;
  }
);

/** GBK bytes at 0x48EBD4 used by 0x4783C1. */
export const NATIVE_ROSTER_SORTIE_RETREAT_FORMAT=Uint8Array.from([
  0xb3,0xf6,0xd5,0xf3,0xca,0xfd,0x20,0x25,0x32,0x64,0x20,0x20,
  0xb3,0xb7,0xcd,0xcb,0xca,0xfd,0x20,0x25,0x32,0x64
]);

export interface NativeRosterAuxRefreshHost {
  dialogItem(window:unknown,controlId:number):unknown;
  refreshList(state:unknown):void;
}

/** Original 0x478615 conditional roster list refresh for control 0x521. */
export const nativeRefreshRosterAuxControl=defineNativeFunction(
  {
    address:'0x00478615',name:'FUN_00478615',
    evidence:'docs/native-main/pseudocode/00478615.c'
  },
  (
    window:unknown,listState:unknown,host:NativeRosterAuxRefreshHost
  ):void=>{
    if(host.dialogItem(window,0x521)===undefined)return;
    host.refreshList(listState);
  }
);

export interface NativeRosterCommandListState {
  byte14:number;
  listWindow:unknown;
}

export interface NativeRosterCommandRefreshHost {
  resetCommandStorage(count:number,values:readonly number[]):void;
  initializeCommandList():void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):unknown;
  rowRecord(index:number):NativeRecord;
  actorRecord(unitId:number):NativeRecord;
  addCommand(group:number,index:number):void;
  resizeColumns():void;
  selectCommand(index:number,reset:number):void;
}

/**
 * Original 0x4658C0 roster auxiliary command refresh.
 *
 * Empty storage installs the native `[0,2,2]` command tuple before rebuilding.
 * For a selected actor, all 68 class/level command rows are appended in order,
 * followed by column fitting and first-command selection.
 */
export const nativeRefreshRosterAuxiliary4658c0=defineNativeFunction(
  {
    address:'0x004658C0',name:'FUN_004658c0',
    evidence:'docs/native-main/pseudocode/004658c0.c'
  },
  (
    state:NativeRosterCommandListState,selectedRow:number,
    table:readonly number[],host:NativeRosterCommandRefreshHost
  ):void=>{
    if(state.byte14===0){
      host.resetCommandStorage(2,[0,2,2]);
      host.initializeCommandList();
    }else{
      host.sendMessage(state.listWindow,0x1009,0,0);
    }
    if((selectedRow>>>0)===0xffff)return;
    const unitId=table[selectedRow]??0xffff;
    const character=host.actorRecord(unitId);
    const classId=nativeUnitByte2b(character);
    const level=nativeActorByte2c(character);
    for(let index=0;index<0x44;index++){
      const row=host.rowRecord(index);
      const required=nativeActorIndexedByte11(row,classId);
      if(required!==0&&required<=level)host.addCommand(0,index);
    }
    host.resizeColumns();
    host.selectCommand(0,0);
  }
);

export interface NativeRosterUnitPanelHost
  extends NativeUnitInfoMessageHost {
  dialogItem(window:unknown,controlId:number):unknown;
  setItemInt(window:unknown,controlId:number,value:number):void;
  setItemText(window:unknown,controlId:number,text:Uint8Array):void;
  biographyOutput():Uint8Array;
}

/**
 * Original 0x4783C1 unit record panel. The five signed palette selectors,
 * biography reset/copy, availability branch and native status format are
 * retained in call order; dialog text updates remain host sinks.
 */
export const nativeRefreshRosterUnitPanel=defineNativeFunction(
  {
    address:'0x004783C1',name:'FUN_004783c1',
    evidence:'docs/native-main/pseudocode/004783c1.c'
  },
  (
    character:NativeRecord,window:unknown,host:NativeRosterUnitPanelHost
  ):void=>{
    if(host.dialogItem(window,0x5a6)===undefined)return;
    host.setItemInt(
      window,0x3fa,nativePaletteSelector41de30(character,1)&0xff
    );
    host.setItemInt(
      window,0x561,nativePaletteSelector41deb0(character,1)&0xff
    );
    host.setItemInt(
      window,0x3f1,nativePaletteSelector41de70(character,1)&0xff
    );
    host.setItemInt(
      window,0x562,nativePaletteSelector41df30(character,1)&0xff
    );
    host.setItemInt(
      window,0x563,nativePaletteSelector41def0(character,1)&0xff
    );

    const unitId=nativePartyIdentity(
      (character.bytes[0]??0)|((character.bytes[1]??0)<<8)
    );
    const biography=host.biographyOutput();
    if(biography.length===0)throw new RangeError(
      'Native roster biography output is empty'
    );
    biography[0]=0;
    if(unitId<0xae) nativeUnitInfoBiography(biography,unitId,host);
    host.setItemText(window,0x5a6,biography);

    const available=nativePartyAvailable({
      byte2a:character.bytes[0x2a]??0xff
    });
    if(available){
      host.setItemText(window,0x5ce,nativeFormatTextVarargs(
        NATIVE_ROSTER_SORTIE_RETREAT_FORMAT,[
          character.bytes[0x27]??0,
          character.bytes[0x29]??0
        ]
      ));
    }else{
      host.setItemText(window,0x5ce,Uint8Array.of(0));
    }
  }
);

export const NATIVE_ROSTER_CLASS_RELATION_TEXTS=[
  '\u005b \u6211\u519b \u005d',
  '\u005b \u53cb\u519b \u005d',
  '\u005b \u654c\u519b \u005d'
] as const;

export interface NativeRosterPanelHost
  extends NativeRosterAuxRefreshHost,NativeRosterUnitPanelHost,
    NativeUnitInfoPortraitHost {
  window:unknown;
  selectedRow:number;
  rowUnitIds:readonly number[];
  rowListState:unknown;
  runtimeModeIsThree:boolean;
  character:NativeRecord;
  common:NativeRecord;
  actors:readonly NativeBattleActorIdentity[];
  actorRecord(slot:number):NativeRecord|undefined;
  portraitWindow:unknown;
  portraitWidth:number;
  portraitHeight:number;
  screenWidth:number;
  screenHeight:number;
  items:readonly NativeItemAttribute[];
  itemName(itemId:number):string;
  classMove:number;
  classGrowthRecord:NativeRecord;
  config:NativeConfigState;
  staticText(address:number):Uint8Array;
  encodeText(text:string):Uint8Array;
  enableControl(window:unknown,controlId:number,enabled:boolean):void;
  showControl(window:unknown,controlId:number,command:number):void;
  refreshEquipment(entries:readonly NativeUnitInfoEquipmentEntry[]):void;
  refreshTraits(traits:NativeUnitInfoClassTraits):void;
  selectSurface(index:number):void;
  setSurfaceDrawMode(mode:number):void;
  setSurfaceDrawParameters(value:number,first:number,second:number):void;
  portraitResourceBase():unknown;
  blitSurface(
    x:number,y:number,width:number,height:number,source:unknown
  ):void;
  portraitBuffer():Uint8Array;
  readPortraitResource(index:number,output:Uint8Array):void;
}

function rosterIdentity(character:NativeRecord):number{
  return nativePartyIdentity(
    (character.bytes[0]??0)|((character.bytes[1]??0)<<8)
  );
}

function activeRosterRecord(
  host:NativeRosterPanelHost,identity:number
):number{
  return nativeActorSlotForUnit(
    identity,host.actors,host.runtimeModeIsThree
  );
}

/**
 * Original 0x478688 record-window refresh orchestrator.
 *
 * Control enablement, actor-slot resolution, class relation, level, portrait,
 * status, equipment, auxiliary, stat and class-trait refresh calls retain their
 * native order. Win32 control operations and surface resources are host sinks.
 */
export const nativeRefreshRosterRecordWindow=defineNativeFunction(
  {
    address:'0x00478688',name:'FUN_00478688',
    evidence:'docs/native-main/pseudocode/00478688.c'
  },
  (host:NativeRosterPanelHost):void=>{
    const window=host.window;
    host.enableControl(window,0x403,host.selectedRow!==0);
    const nextRow=nativeClampAdd(host.selectedRow,1,0x200);
    host.enableControl(
      window,0x404,(host.rowUnitIds[nextRow]??0xffffffff)<0x200
    );

    const identity=rosterIdentity(host.character);
    let actorSlot=activeRosterRecord(host,identity);
    host.setItemText(window,0x3eb,host.staticText(0x004b7540));
    host.setItemText(window,0x3ea,nativeFormatUnitName(host.character));
    if(actorSlot===0xff){
      host.showControl(window,0x3f7,0);
    }else{
      const actor=host.actorRecord(actorSlot);
      if(!actor)throw new RangeError(
        `Native roster actor ${actorSlot} is unavailable`
      );
      const relation=nativeActorBoundedByte05(actor);
      const text=relation===0?NATIVE_ROSTER_CLASS_RELATION_TEXTS[0]
        :relation===1?NATIVE_ROSTER_CLASS_RELATION_TEXTS[1]
          :relation===2||relation===3
            ?NATIVE_ROSTER_CLASS_RELATION_TEXTS[2]
            :host.staticText(0x004b7544);
      host.setItemText(
        window,0x3f7,
        typeof text==='string'?host.encodeText(text):text
      );
      host.showControl(window,0x3f7,5);
    }

    host.setItemText(
      window,0x3f8,
      host.encodeText(nativeUnitClassLabel(host.character.bytes[0x2b]??0))
    );
    const level=new Uint8Array(10);
    nativeFormatRouteLevel4758d0(
      host.character.bytes[0x2c]??0,level,10
    );
    host.setItemText(window,0x3f9,level);

    actorSlot=activeRosterRecord(host,identity);
    const actor=actorSlot===0xff?undefined:host.actorRecord(actorSlot);
    host.setItemText(
      window,0x5a3,
      host.encodeText(nativeUnitInfoStatusText(actor))
    );

    const portrait=host.portraitBuffer();
    if(portrait.length===0)throw new RangeError(
      'Native roster portrait buffer is empty'
    );
    portrait[0]=0;
    host.readPortraitResource(
      nativePortraitIndex(host.character,host.common),portrait
    );
    host.selectSurface(1);
    host.setSurfaceDrawMode(7);
    host.setSurfaceDrawParameters(4,0x12,0);
    host.blitSurface(
      0,0,host.screenWidth,host.screenHeight,
      host.portraitResourceBase()
    );
    host.selectSurface(0);
    nativePositionUnitInfoPortrait({
      dialog:window,portraitWindow:host.portraitWindow,
      portraitWidth:host.portraitWidth,
      portraitHeight:host.portraitHeight
    },host);

    host.setItemText(
      window,0x3f0,
      host.encodeText(nativeUnitInfoMoveText(
        host.character,actor,host.items,host.classMove
      ))
    );
    host.refreshEquipment(nativeUnitInfoEquipmentPage(
      host.character,host.items,host.itemName
    ));
    nativeRefreshRosterAuxControl(
      window,host.rowListState,host
    );
    nativeRefreshRosterUnitPanel(host.character,window,host);
    host.refreshTraits(nativeUnitInfoClassTraits(
      host.character.bytes[0x2b]??0,host.classGrowthRecord
    ));

    if(identity===0){
      host.showControl(window,0x52b,5);
      host.showControl(window,0x432,5);
      host.setItemInt(window,0x432,nativeConfigMoney(host.config));
    }else{
      host.showControl(window,0x52b,0);
      host.showControl(window,0x432,0);
    }
  }
);

export interface NativeRosterRecordSelectionHost
  extends NativeSurfaceSelectHost {
  rosterWindow:unknown;
  isWindowVisible():boolean;
  sound:NativeSoundState;
  recordHost(unitId:number,selectedRow:number):NativeRosterPanelHost;
  redrawPages(window:unknown):void;
  showWindow(window:unknown,command:number):void;
  surface:NativeGraphicsSurfaceState;
}

/**
 * Original 0x479728 selected record refresh. Out-of-range ids return before
 * every side effect; the sound only runs while the roster window is hidden.
 */
export const nativeSelectRosterRecord=defineNativeFunction(
  {
    address:'0x00479728',name:'FUN_00479728',
    evidence:'docs/native-main/pseudocode/00479728.c'
  },
  (
    unitId:number,selectedRow:number,
    host:NativeRosterRecordSelectionHost
  ):void=>{
    const value=unitId>>>0;
    if(value>=0x200)return;
    if(!host.isWindowVisible()){
      nativePlaySoundWrapper(host.sound,0,1);
    }
    nativeRefreshRosterRecordWindow(
      host.recordHost(value,selectedRow)
    );
    host.redrawPages(host.rosterWindow);
    host.showWindow(host.rosterWindow,9);
    nativeSelectGraphicsSurface(host.surface,0,host);
  }
);

export interface NativeRosterUnitSelectionHost
  extends NativeRosterRecordSelectionHost {
  runtimeMode:NativeByteRecord;
  state:NativeRosterListState;
  actors:readonly NativeRosterActorRecord[];
  table(index:number):number;
}

/**
 * Original 0x479795 unit-id selection. Runtime mode rebuilds the friendly
 * table, falls back once to the enemy table on 0xFFFF, then dispatches the
 * selected dword through 0x479728.
 */
export const nativeSelectRosterUnitByValue=defineNativeFunction(
  {
    address:'0x00479795',name:'FUN_00479795',
    evidence:'docs/native-main/pseudocode/00479795.c'
  },
  (unitId:number,host:NativeRosterUnitSelectionHost):void=>{
    if(nativeRuntimeModeIsThree(host.runtimeMode)){
      nativeRebuildRosterList(host.state,host.actors,true);
      host.state.selectedRow=host.state.rows.indexOf(unitId>>>0);
      if(host.state.selectedRow<0){
        nativeRebuildRosterList(host.state,host.actors,false);
        host.state.selectedRow=host.state.rows.indexOf(unitId>>>0);
      }
    }else{
      host.state.selectedRow=host.state.rows.indexOf(unitId>>>0);
    }
    const row=host.state.selectedRow<0?0xffffffff:host.state.selectedRow;
    nativeSelectRosterRecord(
      row===0xffffffff?0xffffffff:host.table(row),
      host.state.selectedRow,host
    );
  }
);

export interface NativeRosterGroupHost {
  playUpdateSound():void;
  clearListSelection():void;
  refreshList():void;
}

/**
 * Original 0x47AE51 friendly/enemy group switch. Commands 0x409 and 0x413
 * enter here with parameter 1 and 0 respectively.
 */
export const nativeSelectRosterGroup=defineNativeFunction(
  {
    address:'0x0047AE51',
    name:'FUN_0047ae51',
    evidence:'docs/native-main/pseudocode/0047ae51.c'
  },
  (
    state:NativeRosterListState,group:boolean,
    host:NativeRosterGroupHost
  ):0|1=>{
    if(state.friendlyGroup===group)return 1;
    host.playUpdateSound();
    state.friendlyGroup=group;
    host.clearListSelection();
    host.refreshList();
    return 1;
  }
);

export interface NativeRosterInitHost {
  setGroupCheck(controlId:number,checked:boolean):void;
  centerWindow():void;
  setColumn(
    index:number,type:number,label:string,format:number
  ):void;
  showGroupControls(visible:boolean):void;
  createImageList():void;
  refreshList():void;
}

/**
 * Original 0x47A3CC roster initialization. It binds runtime mode, checks the
 * friendly radio, installs all eleven columns, conditionally hides the group
 * radios and then creates the list image list before rebuilding rows.
 */
export const nativeInitializeRosterDialog=defineNativeFunction(
  {
    address:'0x0047A3CC',
    name:'FUN_0047a3cc',
    evidence:'docs/native-main/pseudocode/0047a3cc.c'
  },
  (
    state:NativeRosterListState,runtimeModeThree:boolean,
    host:NativeRosterInitHost
  ):void=>{
    state.runtimeModeThree=runtimeModeThree;
    host.setGroupCheck(1033,true);
    state.friendlyGroup=true;
    host.centerWindow();
    for(let index=0;index<NATIVE_ROSTER_COLUMNS.length;index++){
      const column=NATIVE_ROSTER_COLUMNS[index]!;
      host.setColumn(index,column.type,column.label,column.format);
    }
    host.showGroupControls(runtimeModeThree);
    host.createImageList();
    host.refreshList();
  }
);

export interface NativeRosterRefreshHost {
  allCharacterIds():readonly number[];
  insertRow(index:number,unitId:number):void;
  restoreSelection(row:number):void;
  resizeColumns():void;
}

/**
 * Original 0x479D12 list refresh. Runtime mode rebuilds from live actors and
 * the selected friendly/enemy group; non-runtime mode scans the full character
 * table. The selected ListView row and column-fit pass follow the rebuild.
 */
export const nativeRefreshRosterRows=defineNativeFunction(
  {
    address:'0x00479D12',
    name:'FUN_00479d12',
    evidence:'docs/native-main/pseudocode/00479d12.c'
  },
  (
    state:NativeRosterListState,
    actors:readonly NativeRosterActorRecord[],
    host:NativeRosterRefreshHost
  ):number=>{
    let count:number;
    if(state.runtimeModeThree){
      count=nativeRebuildRosterList(
        state,actors,state.friendlyGroup
      );
    }else{
      const identities=host.allCharacterIds();
      count=identities.length;
      state.rows.length=0x200;
      state.rows.fill(0xffffffff);
      for(let index=0;index<count&&index<0x200;index++){
        state.rows[index]=identities[index]!&0xffff;
      }
    }
    for(let index=0;index<count;index++){
      host.insertRow(index,state.rows[index]!);
    }
    if(state.selectedRow>=0)host.restoreSelection(state.selectedRow);
    host.resizeColumns();
    return count;
  }
);

export interface NativeRosterDialogHost {
  initializeController():boolean;
  controllerAvailable():boolean;
  invokeController(message:number,wParam:number,lParam:number):boolean;
  clearController():void;
  endDialog():void;
  selectGroup(group:boolean):void;
}

/**
 * Original 0x47AE9C roster dialog procedure. The base dialog/controller
 * dispatch runs first; unhandled WM_COMMAND messages select group 1 or 0 or
 * close on command 2.
 */
export const nativeDispatchRosterDialogMessage=defineNativeFunction(
  {
    address:'0x0047AE9C',
    name:'FUN_0047ae9c',
    evidence:'docs/native-main/pseudocode/0047ae9c.c'
  },
  (
    message:number,wParam:number,lParam:number,
    host:NativeRosterDialogHost
  ):0|1=>{
    if(message===0x110)return host.initializeController()?1:0;
    if(
      !host.controllerAvailable()
      ||!host.invokeController(message,wParam,lParam)
    ){
      if(message===2)host.clearController();
      else if(message===0x111){
        const command=wParam&0xffff;
        if(command===2)host.endDialog();
        else if(command===0x409)host.selectGroup(true);
        else if(command===0x413)host.selectGroup(false);
      }
      return 0;
    }
    return 1;
  }
);

export interface NativeRosterRowRecord {
  unitId:number;
}

export interface NativeRosterActivationHost {
  rowRecord(index:number):NativeRosterRowRecord|undefined;
  openUnitInfo(unitId:number):void;
  mapControllerActive:boolean;
  selectBattleUnit(unitId:number):void;
  activateMainWindow():void;
}

/**
 * Original 0x47ADE4 row activation. It resolves the ListView row through
 * 0x463F9C, opens unit information through 0x479795, and updates the battle
 * selection when the map controller is attached.
 */
export const nativeActivateRosterRow=defineNativeFunction(
  {
    address:'0x0047ADE4',
    name:'FUN_0047ade4',
    evidence:'docs/native-main/pseudocode/0047ade4.c'
  },
  (
    row:number,host:NativeRosterActivationHost
  ):void=>{
    if(row<0)return;
    const record=host.rowRecord(row);
    if(!record)return;
    host.openUnitInfo(record.unitId);
    if(host.mapControllerActive)host.selectBattleUnit(record.unitId);
    host.activateMainWindow();
  }
);

export interface NativeRosterRemovalState {
  visible:boolean;
  count:number;
}

export interface NativeRosterRemovalHost {
  runtimeModeThree():boolean;
  battleSlot(unitId:number):number;
  sideForSlot(slot:number):number;
  actorFlagForSlot(slot:number):boolean;
  rebuildList(flag:boolean):void;
  findVisibleRow(unitId:number):number;
  rowAt(index:number):number;
  selectUnit(unitId:number):void;
  abortInvalidList():void;
}

/**
 * Original 0x479A01 visibility/runtime branch for removing a unit from the
 * live roster. The count is decremented before the post-removal row lookup;
 * an out-of-range row enters the native invalid-list branch.
 */
export const nativeUpdateVisibleRosterUnit=defineNativeFunction(
  {
    address:'0x00479A01',name:'FUN_00479a01',
    evidence:'docs/native-main/pseudocode/00479a01.c'
  },
  (
    state:NativeRosterRemovalState,unitId:number,
    host:NativeRosterRemovalHost
  ):void=>{
    if(!state.visible||state.count>=0x200)return;
    if(host.runtimeModeThree()){
      const slot=host.battleSlot(unitId)&0xff;
      if(slot>0x72)return;
      if(host.sideForSlot(slot)===3){
        if(host.rowAt(state.count)===unitId){
          if(state.count!==0)state.count=(state.count-1)|0;
          host.rebuildList(host.actorFlagForSlot(slot));
          unitId=host.rowAt(state.count);
          if(unitId>0x1ff){
            state.count=-1;
            host.abortInvalidList();
            return;
          }
        }else{
          const row=host.findVisibleRow(unitId);
          if(row<state.count){
            host.rebuildList(host.actorFlagForSlot(slot));
            state.count=(state.count-1)|0;
          }
        }
      }
    }
    if(host.rowAt(state.count)===unitId)host.selectUnit(unitId);
  }
);
