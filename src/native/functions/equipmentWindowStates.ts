import {defineNativeFunction} from '../registry';
import {
  nativeCenterWindow,type NativeCenterWindowHost
} from './toolbarControl';
import {
  nativeBindWindowController,
  type NativeWindowControllerRegistry,type NativeWindowSubclassGlobal,
  type NativeWindowSubclassState
} from './windowSubclass';
import {
  nativeInitializeResultColumns,type NativeResultColumnHost
} from './modalDialog';
import {nativeConfigMoney,type NativeConfigState}
  from '../script/scenarioConfigCommand';
import {
  nativeEnablePopupControls,type NativePopupEnableHost,
  type NativePopupEnableState
} from './mfcWindowState';
import {nativeSoundUpdateWrapper,type NativeSoundState}
  from './sound';
import type {NativeRectValue} from './toolbarControl';
import {
  nativeSetToolbarCommandArray,type NativeToolbarArrayHost,
  type NativeToolbarArrayState
} from './toolbarControl';
import {
  nativeActivateColumnListSelection,
  nativeBuildItemPoolToolbarButtons,
  type NativeColumnListHost,type NativeItemPoolToolbarHost
} from './listController';
import {
  nativeSetSelectedCommand,type NativeCommandSelectionState
} from './toolbarControl';
import {nativeFitTabWidths} from './toolbarControl';
import type {
  NativeEquipmentTables
} from './equipment';
import type {NativeIndexedRecord} from './miscNativeFunctions';

export interface NativeResultListControllerState {
  rootWindow:number;
  ownerWindow:number;
  extension:NativeWindowSubclassState;
  windowSubclass:NativeWindowSubclassGlobal;
}

export interface NativeResultListControllerHost
  extends NativeResultColumnHost {
  centerWindowHost():NativeCenterWindowHost;
  dialogItem(dialog:unknown,controlId:number):unknown;
  setDlgItemInt(
    dialog:unknown,controlId:number,value:number,signed:boolean
  ):boolean;
  allocateRegistry():NativeWindowControllerRegistry;
  initializeRegistry(registry:NativeWindowControllerRegistry):void;
  setWindowProc(window:number,procedure:number):number;
  bind?(
    registry:NativeWindowControllerRegistry,window:number,controller:unknown
  ):void;
}

/**
 * Original 0x46AEB8 result-list controller initialization. Window centering
 * happens first, then money text, subclass binding, two column handles, and
 * the final LVM-style 0x130C notification.
 */
export const nativeInitializeResultListController=defineNativeFunction(
  {
    address:'0x0046AEB8',name:'FUN_0046aeb8',
    evidence:'docs/native-main/pseudocode/0046aeb8.c'
  },
  (
    state:NativeResultListControllerState,config:NativeConfigState,
    host:NativeResultListControllerHost
  ):void=>{
    nativeCenterWindow(
      state.rootWindow,state.ownerWindow,host.centerWindowHost()
    );
    host.setDlgItemInt(
      state.rootWindow,0x475,nativeConfigMoney(config),false
    );
    const list=host.dialogItem(state.rootWindow,0x56d) as number;
    nativeBindWindowController(
      state.windowSubclass,state.extension,list,host
    );
    const controls=[
      Number(host.dialogItem(state.rootWindow,0x5b1))>>>0,
      Number(host.dialogItem(state.rootWindow,0x3eb))>>>0
    ];
    nativeInitializeResultColumns(
      list,0x00486c60,controls,host
    );
    host.sendMessage(list,0x130c,0,0);
  }
);

/** Original 0x46B931 alternate result-list controller initialization. */
export const nativeInitializeAlternateResultList=defineNativeFunction(
  {
    address:'0x0046B931',name:'FUN_0046b931',
    evidence:'docs/native-main/pseudocode/0046b931.c'
  },
  (
    state:NativeResultListControllerState,config:NativeConfigState,
    host:NativeResultListControllerHost
  ):void=>{
    nativeCenterWindow(
      state.rootWindow,state.ownerWindow,host.centerWindowHost()
    );
    host.setDlgItemInt(
      state.rootWindow,0x475,nativeConfigMoney(config),false
    );
    const list=host.dialogItem(state.rootWindow,0x56e) as number;
    nativeBindWindowController(
      state.windowSubclass,state.extension,list,host
    );
    const controls=[0x5b1,0x3eb].map(id=>
      Number(host.dialogItem(state.rootWindow,id))>>>0
    );
    nativeInitializeResultColumns(
      list,0x00486c78,controls,host
    );
  }
);

function readU32(state:{bytes:Uint8Array},offset:number):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native equipment page state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getUint32(offset,true);
}

export interface NativeEquipmentPageState {
  bytes:Uint8Array;
  popup:NativePopupEnableState;
  sound:NativeSoundState;
  popupHost:NativePopupEnableHost;
}

export interface NativeEquipmentPageHost {
  isWindowVisible(window:unknown):boolean;
  showWindow(window:unknown,command:number):void;
}

/**
 * Original 0x46AF6E equipment page switch. Mode changes update the shared
 * sound only while the dialog is visible; page zero and page one have
 * opposite popup-control and window visibility states.
 */
export const nativeSwitchEquipmentPage=defineNativeFunction(
  {
    address:'0x0046AF6E',name:'FUN_0046af6e',
    evidence:'docs/native-main/pseudocode/0046af6e.c'
  },
  (
    state:NativeEquipmentPageState,page:number,
    host:NativeEquipmentPageHost
  ):void=>{
    const mode=page&0xff;
    const previous=state.bytes[8]!;
    if(
      previous!==mode&&host.isWindowVisible(readU32(state,0))
    )nativeSoundUpdateWrapper(state.sound,0);
    if(mode===0){
      nativeEnablePopupControls(state.popup,1,state.popupHost);
      host.showWindow(readU32(state,0xe0+0x10),0);
      host.showWindow(readU32(state,0x0c+0x10),5);
    }else if(mode===1){
      nativeEnablePopupControls(state.popup,0,state.popupHost);
      host.showWindow(readU32(state,0x0c+0x10),0);
      host.showWindow(readU32(state,0xe0+0x10),5);
    }
    state.bytes[8]=mode;
  }
);

export interface NativeAlternateEquipmentPageHost {
  isWindowVisible(window:unknown):boolean;
  showWindow(window:unknown,command:number):void;
}

/**
 * Original 0x46B9DC alternate result/equipment page switch.
 */
export const nativeSwitchAlternateEquipmentPage=defineNativeFunction(
  {
    address:'0x0046B9DC',name:'FUN_0046b9dc',
    evidence:'docs/native-main/pseudocode/0046b9dc.c'
  },
  (
    state:{bytes:Uint8Array;sound:NativeSoundState},page:number,
    host:NativeAlternateEquipmentPageHost
  ):void=>{
    const mode=page&0xff;
    const previous=state.bytes[8]!;
    if(
      previous!==mode&&host.isWindowVisible(readU32(state,0))
    )nativeSoundUpdateWrapper(state.sound,0);
    if(mode===0){
      host.showWindow(readU32(state,0x6a0+0x10),0);
      host.showWindow(readU32(state,0x0c+0x10),5);
    }else if(mode===1){
      host.showWindow(readU32(state,0x0c+0x10),0);
      host.showWindow(readU32(state,0x6a0+0x10),5);
    }
    state.bytes[8]=mode;
  }
);

export interface NativeEquipmentPageInitializeState {
  bytes:Uint8Array;
  outputAddress:number;
  toolbar:NativeToolbarArrayState;
  selection:NativeCommandSelectionState;
  selectedImageList:NativeIndexedRecord;
  types:readonly number[];
  tables:NativeEquipmentTables;
}

export interface NativeEquipmentPageInitializeHost
  extends NativeToolbarArrayHost {
  commonRecord:NativeItemPoolToolbarHost['commonRecord'];
  endDialog:NativeItemPoolToolbarHost['endDialog'];
  sendMessage:NativeItemPoolToolbarHost['sendMessage'];
  sendToolbar(message:number,wParam:number,state:Int32Array):number;
  sendList(window:number,message:number,wParam:number,lParam:number):number;
  clientWidth(window:number):number;
  itemWidth(index:number):number;
  showWindow(window:number,visible:boolean):void;
  mulDiv(value:number,numerator:number,denominator:number):number;
  setColumn(
    window:number,column:number,label:string,align:0|1|2
  ):void;
  setFocus(window:number):void;
  onSelectionChange(value:number):void;
}

/**
 * Original 0x46B32A equipment list-page initialization. Mode zero installs
 * the seven-command template and activates the current column selection;
 * mode one clears the list. Both then rebuild the 200x8 item-pool table,
 * clear selection state, fit tabs and focus the list.
 */
export const nativeInitializeEquipmentPageList=defineNativeFunction(
  {
    address:'0x0046B32A',name:'FUN_0046b32a',
    evidence:'docs/native-main/pseudocode/0046b32a.c'
  },
  (
    state:NativeEquipmentPageInitializeState,
    host:NativeEquipmentPageInitializeHost
  ):void=>{
    if(state.bytes.length<0x54+200*8){
      throw new RangeError('Native equipment-page list state is truncated');
    }
    const window=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(0x10,true);
    const columnHost={...host,send:host.sendList} satisfies
      NativeColumnListHost;
    const toolbarHost={
      ...host,send:host.sendToolbar
    } satisfies NativeItemPoolToolbarHost;
    if(state.bytes[0x14]===0){
      nativeSetToolbarCommandArray(
        state.toolbar,6,[0,3,1,2,5,9],host
      );
      state.bytes[0x14]=state.toolbar.count;
      nativeActivateColumnListSelection(
        state,state.selectedImageList,state.types,columnHost
      );
    }else{
      host.sendMessage(window,0x1009,0,0);
    }
    nativeBuildItemPoolToolbarButtons(
      state,state.bytes.subarray(0x54),state.outputAddress+0x54,
      0xff,true,undefined,state.tables,toolbarHost
    );
    nativeSetSelectedCommand(
      state.selection,0,false,host.onSelectionChange
    );
    nativeFitTabWidths(
      {window,count:state.bytes[0x14]!},columnHost
    );
    host.setFocus(window);
  }
);
