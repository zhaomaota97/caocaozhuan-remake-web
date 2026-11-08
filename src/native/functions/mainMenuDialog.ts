import {defineNativeFunction} from '../registry';
import {nativeRefreshBattleHud} from './battleHud';
import {
  nativeDestroyStartupMenuDialog,nativeInitializeStartupMenuDialog,
  type NativeItemCompositeLifecycleHost,type NativeItemObjectRecord
} from './itemObjectState';
import {nativeOpenSaveLoadDialog} from './menuDialog';
import {nativeUiOpenByte78} from './miscNativeFunctions';
import {nativeReadRuntimeModeByte} from './miscNativeFunctions';
import {
  nativeInitializeDataTables,type NativeDataInitializationHost
} from './dataInitialization';
import {nativeInitializeCommonRecord,type NativeCommonRecord} from './items';
import {nativeFillMemory} from './recordLeaves';
import {
  nativeResourceViewPointer,type NativeResourceView
} from './frameResource';
import {
  nativeSelectMusicTrack,type NativeMusicState
} from './sound';
import type {
  NativeControlLifecycleGlobal,NativeControlLifecycleHost
} from './toolbarControl';
import type {
  NativeApplicationMenuHost,NativeToolbarMenuHost
} from './menu';
import {nativeSetApplicationMenuState} from './menu';
import {
  nativeSetConfigBits0Through3,nativeConfigSetByte01
} from './recordFields';
import {
  nativeLaunchEnvironmentSettings,
  type NativeEnvironmentDialogLaunchHost
} from './settingsDialog';
import type {NativeControlMessageHost} from './settingsDialog';
import {
  nativeDrawSystemBackground,nativeDrawSystemFrame,
  nativeDrawSystemFrameExtra,nativeDrawSystemPanel,
  nativeRefreshTemporarySurface,type NativeSystemDrawingHost,
  type NativeTemporarySurfaceHost,type NativeTemporarySurfaceState
} from './uiDrawingWrappers';

export interface NativeMainMenuSelection {
  value:number;
}

export interface NativeMainMenuDialogHost
  extends NativeControlMessageHost {
  readonly drawing:NativeSystemDrawingHost;
  readonly temporary:NativeTemporarySurfaceHost;
  endDialog(window:unknown,result:number):void;
  mainWindow():unknown;
  mapNameWindow():unknown;
  turnNameWindow():unknown;
  smallMapWindow():unknown;
  invalidate(window:unknown):void;
  update(window:unknown):void;
}

export interface NativeStartupWindowVisibilityHost {
  isVisible(window:number):boolean;
  hide(window:number):void;
  sendMessage(window:number,message:number,wParam:number,lParam:number):void;
}

/**
 * Original 0x47C0E9 startup-window cleanup. Each of the three native window
 * handles is tested for visibility before its specific close operation.
 */
export const nativeHideStartupMenuWindows=defineNativeFunction(
  {
    address:'0x0047C0E9',
    name:'FUN_0047c0e9',
    evidence:'docs/native-main/pseudocode/0047c0e9.c'
  },
  (host:NativeStartupWindowVisibilityHost):void=>{
    if(host.isVisible(0x004b5fdc))host.hide(0x004b5fdc);
    if(host.isVisible(0x004b5fd8)){
      host.sendMessage(0x004b5fd8,0x111,0x9cbd,0);
    }
    if(host.isVisible(0x004b7508))host.hide(0x004b7508);
  }
);

/**
 * Original 0x41C069 startup-menu dialog procedure. It stores the selected
 * menu command in DAT_0049773C and preserves the native 1/0 return values.
 */
export const nativeMainMenuDialogProc=defineNativeFunction(
  {
    address:'0x0041C069',
    name:'FUN_0041c069',
    evidence:'docs/native-main/pseudocode/0041c069.c'
  },
  (
    window:unknown,message:number,wParam:number,lParam:unknown,
    selection:NativeMainMenuSelection,host:NativeMainMenuDialogHost
  ):number=>{
    if(message<0x111){
      if(message===0x110)return 1;
      if(message!==0x2b)return 0;
      nativeDrawSystemPanel(lParam,1,null,host.drawing);
    }else if(message<0x136){
      if(message===0x135){
        nativeDrawSystemFrameExtra(
          wParam,lParam,1,null,null,host.drawing
        );
      }else if(message===0x111){
        switch(wParam&0xffff){
          case 0x0403:
            host.endDialog(window,1);
            selection.value=0;
            return 0;
          case 0x0404:
            host.endDialog(window,1);
            selection.value=1;
            return 0;
          case 0x0422:
            host.endDialog(window,1);
            selection.value=2;
            return 0;
          case 0x0423:
            host.endDialog(window,1);
            selection.value=3;
            return 1;
          default:
            return 0;
        }
      }else{
        return 0;
      }
    }else if(message<0x310){
      if(message===0x30f){
        const state:NativeTemporarySurfaceState={
          surface:'temporary',mainWindow:host.mainWindow()
        };
        nativeRefreshTemporarySurface(state,window,host.temporary);
      }else if(message===0x136){
        nativeDrawSystemBackground(wParam,lParam,1,null,host.drawing);
      }else if(message===0x138){
        nativeDrawSystemFrame(wParam,lParam,1,null,host.drawing);
      }else{
        return 0;
      }
    }else if(message===0x311){
      nativeRefreshBattleHud({
        target:window,
        mainWindow:host.mainWindow(),
        mapName:host.mapNameWindow(),
        turnName:host.turnNameWindow(),
        smallMap:host.smallMapWindow(),
        dependencies:{invalidate:host.invalidate,update:host.update}
      });
    }else{
      return 0;
    }
    return 1;
  }
);

export interface NativeStartupSaveLoadHost
  extends NativeItemCompositeLifecycleHost,NativeControlLifecycleHost {
  parentWindow():unknown;
  dialogBox(resource:number,parent:unknown):number;
}

function nativeOpenStartupSaveLoadMenu(
  mode:0|1,menuState:NativeItemObjectRecord,
  host:NativeStartupSaveLoadHost
):boolean{
  if(nativeUiOpenByte78(menuState))return false;
  const record:NativeItemObjectRecord={bytes:new Uint8Array(0x27c)};
  const global:NativeControlLifecycleGlobal={count:0};
  nativeInitializeStartupMenuDialog(record,global,host);
  let result=-1;
  try{
    result=nativeOpenSaveLoadDialog(
      record,mode,host.parentWindow(),{dialogBox:host.dialogBox}
    );
  }finally{
    nativeDestroyStartupMenuDialog(record,global,host);
  }
  return result>=0&&result<=9;
}

/** Original 0x41A347 startup load-slot menu entry. */
export const nativeOpenStartupLoadMenu=defineNativeFunction(
  {
    address:'0x0041A347',
    name:'FUN_0041a347',
    evidence:'docs/native-main/pseudocode/0041a347.c'
  },
  (
    menuState:NativeItemObjectRecord,host:NativeStartupSaveLoadHost
  ):boolean=>nativeOpenStartupSaveLoadMenu(0,menuState,host)
);

/** Original 0x41A466 startup save-slot menu entry. */
export const nativeOpenStartupSaveMenu=defineNativeFunction(
  {
    address:'0x0041A466',
    name:'FUN_0041a466',
    evidence:'docs/native-main/pseudocode/0041a466.c'
  },
  (
    menuState:NativeItemObjectRecord,host:NativeStartupSaveLoadHost
  ):boolean=>nativeOpenStartupSaveLoadMenu(1,menuState,host)
);

export interface NativeDialogHandleRecord {
  bytes:Uint8Array;
}

export interface NativeDialogHandleHost {
  endDialog(window:number,result:number):void;
}

/** Original 0x419FE2 four-dialog close-and-zero loop. */
export const nativeCloseStartupDialogs=defineNativeFunction(
  {
    address:'0x00419FE2',
    name:'FUN_00419fe2',
    evidence:'docs/native-main/pseudocode/00419fe2.c'
  },
  (record:NativeDialogHandleRecord,host:NativeDialogHandleHost):void=>{
    if(record.bytes.length<0x10){
      throw new RangeError('Native dialog-handle record is truncated');
    }
    const view=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    for(let index=0;index<4;index++){
      host.endDialog(view.getUint32(index*4,true),0);
      view.setUint32(index*4,0,true);
    }
  }
);

export interface NativeStartupLoadHost
  extends NativeStartupSaveLoadHost,NativeDialogHandleHost {
  readonly runtimeMode:NativeItemObjectRecord;
  readonly configRecord:NativeItemObjectRecord;
  readonly dialogHandles:NativeDialogHandleRecord;
  readonly toolbar:NativeToolbarMenuHost;
  readonly menu:NativeApplicationMenuHost;
  restoreRuntimeModeTwoPresentation():void;
}

/**
 * Original 0x41A3F9 startup load entry and post-load menu/runtime branches.
 */
export const nativeOpenStartupLoadWithRuntimeState=defineNativeFunction(
  {
    address:'0x0041A3F9',
    name:'FUN_0041a3f9',
    evidence:
      'docs/native-main/pseudocode/0041a3f9.c; mode-two state at 0x496F38 ' +
      'and mode-three config at 0x4B3D08 remain distinct'
  },
  (
    menuState:NativeItemObjectRecord,host:NativeStartupLoadHost
  ):boolean=>{
    const runtimeMode=nativeReadRuntimeModeByte(host.runtimeMode);
    const loaded=nativeOpenStartupLoadMenu(menuState,host);
    if(!loaded)return false;
    nativeSetApplicationMenuState(
      0,()=>runtimeMode===3,host.toolbar,host.menu
    );
    if(runtimeMode===2){
      nativeSetConfigBits0Through3(host.dialogHandles);
      host.restoreRuntimeModeTwoPresentation();
      nativeCloseStartupDialogs(host.dialogHandles,host);
    }else if(runtimeMode===3){
      nativeConfigSetByte01(host.configRecord,5);
    }
    return true;
  }
);

export interface NativeStartupControllerHost {
  readonly dataInitialization:NativeDataInitializationHost;
  readonly commonRecord:NativeCommonRecord;
  readonly slotHeaderBuffer:Uint8Array;
  readonly startupMenuState:NativeItemObjectRecord;
  readonly music:NativeMusicState;
  readonly saveLoad:NativeStartupSaveLoadHost;
  readonly settings:NativeEnvironmentDialogLaunchHost;
  readonly startupResourceView:NativeResourceView;
  startupResourcePointer:number;
  runStartupMenu():void;
  menuSelection():number;
  checkStartupResult():boolean;
  reportStartupFailure():void;
  cleanupStartupWindows():void;
  refreshStartupState():void;
  clearStartupSaveId():void;
}

/**
 * Original 0x41BF67 startup controller. File allocation and the modal
 * message pump are host sinks; table loading, menu dispatch order and the
 * success/failure result semantics remain native.
 */
export const nativeRunStartupController=defineNativeFunction(
  {
    address:'0x0041BF67',
    name:'FUN_0041bf67',
    evidence:
      'docs/native-main/pseudocode/0041bf67.c; exact 0x47FA40 resource slot, ' +
      'menu loop, failure cleanup and success tail order'
  },
  (host:NativeStartupControllerHost):number=>{
    let result=0xff;
    host.startupResourcePointer=nativeResourceViewPointer(
      host.startupResourceView,0,0,4
    );
    nativeFillMemory(host.slotHeaderBuffer,0x16,0);
    nativeInitializeDataTables(host.dataInitialization);
    nativeInitializeCommonRecord(host.commonRecord);
    nativeSelectMusicTrack(host.music,0x12);
    do{
      host.runStartupMenu();
      switch(host.menuSelection()){
        case 0:
          result=0;
          break;
        case 1:
          nativeOpenStartupLoadMenu(
            host.startupMenuState,
            host.saveLoad
          );
          break;
        case 2:
          nativeLaunchEnvironmentSettings(host.settings);
          break;
        case 3:
          return -1;
        default:
          break;
      }
    }while(result===0xff);
    if(!host.checkStartupResult()){
      host.reportStartupFailure();
      host.cleanupStartupWindows();
      return -1;
    }
    host.refreshStartupState();
    host.clearStartupSaveId();
    return result;
  }
);
