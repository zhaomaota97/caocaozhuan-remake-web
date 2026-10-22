import {defineNativeFunction} from '../registry';
import {nativeActorFriendlyByte04} from './miscNativeFunctions';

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
    status:'partial',
    evidence:'docs/native-main/pseudocode/0047980d.c'
  },
  (
    state:NativeRosterListState,
    actors:readonly NativeRosterActorRecord[],
    friendlyGroup:boolean
  ):number=>{
    state.rows.length=0;
    for(const actor of actors){
      if((actor.statusClass&255)!==2)continue;
      if(nativeActorFriendlyByte04(actor)!==friendlyGroup)continue;
      if(state.rows.length>=0x200)break;
      state.rows.push(actor.unitId&0xffff);
    }
    return state.rows.length;
  }
);

export interface NativeRosterGroupHost {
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/0047ae51.c'
  },
  (
    state:NativeRosterListState,group:boolean,
    host:NativeRosterGroupHost
  ):0|1=>{
    if(state.friendlyGroup===group)return 1;
    host.clearListSelection();
    state.friendlyGroup=group;
    host.refreshList();
    return 1;
  }
);

export interface NativeRosterInitHost {
  setGroupCheck(controlId:number,checked:boolean):void;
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/0047a3cc.c'
  },
  (
    state:NativeRosterListState,runtimeModeThree:boolean,
    host:NativeRosterInitHost
  ):void=>{
    state.runtimeModeThree=runtimeModeThree;
    state.friendlyGroup=true;
    host.setGroupCheck(1033,true);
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
  replaceRows(rows:readonly number[]):void;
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/00479d12.c'
  },
  (
    state:NativeRosterListState,
    actors:readonly NativeRosterActorRecord[],
    host:NativeRosterRefreshHost
  ):number=>{
    const rows=state.runtimeModeThree
      ?(
        nativeRebuildRosterList(state,actors,state.friendlyGroup),
        state.rows
      )
      :host.allCharacterIds();
    host.replaceRows(rows);
    if(state.selectedRow>=0)host.restoreSelection(state.selectedRow);
    host.resizeColumns();
    return rows.length;
  }
);

export interface NativeRosterDialogHost {
  invokeBase(message:number,wParam:number,lParam:number):boolean;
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/0047ae9c.c'
  },
  (
    message:number,wParam:number,lParam:number,
    host:NativeRosterDialogHost
  ):0|1=>{
    if(host.invokeBase(message,wParam,lParam))return 1;
    if(message!==0x111)return 0;
    const command=wParam&0xffff;
    if(command===2)host.endDialog();
    else if(command===0x409)host.selectGroup(true);
    else if(command===0x413)host.selectGroup(false);
    return 0;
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
    status:'partial',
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
  removeUnit(unitId:number):void;
  abortInvalidList():void;
}

/**
 * Original 0x479A01 visibility/runtime branch for removing a unit from the
 * live roster. The count is decremented before the post-removal row lookup;
 * an out-of-range row enters the native invalid-list branch.
 */
export const nativeUpdateVisibleRosterUnit=defineNativeFunction(
  {
    address:'0x00479A01',name:'FUN_00479a01',status:'partial',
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
    if(host.rowAt(state.count)===unitId)host.removeUnit(unitId);
  }
);
