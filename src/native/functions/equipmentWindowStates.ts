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
  bind(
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
