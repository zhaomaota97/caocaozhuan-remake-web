import {defineNativeFunction} from '../registry';
import {
  nativeCreateSelectionWindow,
  type NativeSelectionWindowState
} from './miscWindowFunctions';
import {
  nativeHideSmallMapWindows,
  type NativeSmallMapVisibilityState
} from './smallMap';
import {
  nativeShowConfirmMessage,type NativeConfirmMessageHost
} from './miscWindowFunctions';

export interface NativeCancelOwnerHost {
  windowStyle(window:unknown):number;
  parentWindow(window:unknown):unknown;
  cancelDialogOwner(window:unknown):unknown;
}

/** Original 0x47774E root-window cancel-dialog-owner predicate. */
export const nativeWindowHasNoCancelOwner=defineNativeFunction(
  {
    address:'0x0047774E',name:'FUN_0047774e',
    evidence:'docs/native-main/pseudocode/0047774e.c'
  },
  (window:unknown,host:NativeCancelOwnerHost):boolean=>{
    let root=window;
    while((host.windowStyle(root)&0x40000000)===0x40000000){
      root=host.parentWindow(root);
    }
    return host.cancelDialogOwner(root)===undefined;
  }
);

export interface NativeSelectionOpenState {
  selection:NativeSelectionWindowState;
  smallMap:NativeSmallMapVisibilityState;
}

export interface NativeSelectionOpenHost
{
  isWindow(window:unknown):boolean;
  createDialog(
    instance:unknown,resource:number,parent:unknown,
    procedure:number,parameter:number
  ):unknown;
  showSelectionWindow(window:unknown,command:number):void;
  showSmallMapWindow(window:unknown,visible:boolean):void;
  sendCommand(
    window:unknown,message:number,wParam:number,lParam:number
  ):void;
  refresh():void;
}

/** Original 0x479BBD selection-window open plus small-map close path. */
export const nativeOpenSelectionAndCloseSmallMap=defineNativeFunction(
  {
    address:'0x00479BBD',name:'FUN_00479bbd',
    evidence:'docs/native-main/pseudocode/00479bbd.c'
  },
  (state:NativeSelectionOpenState,host:NativeSelectionOpenHost):boolean=>{
    const opened=nativeCreateSelectionWindow(state.selection,{
      isWindow:host.isWindow,
      createDialog:host.createDialog,
      showWindow:host.showSelectionWindow
    });
    if(opened===0)return false;
    nativeHideSmallMapWindows(state.smallMap,{
      showWindow:host.showSmallMapWindow,
      sendCommand:host.sendCommand,
      refresh:host.refresh
    });
    return true;
  }
);

export interface NativeCdAudioOpenState {
  drives:number;
  handle:number;
}

export interface NativeCdAudioOpenHost
  extends NativeConfirmMessageHost {
  initialize():boolean;
  driveCount():number;
  open(label:string):number;
  bytesAt(address:number):Uint8Array;
}

/** Original 0x4743E1 CD-audio initialization and retry loop. */
export const nativeInitializeCdAudioOpen=defineNativeFunction(
  {
    address:'0x004743E1',name:'FUN_004743e1',
    evidence:'docs/native-main/pseudocode/004743e1.c'
  },
  (state:NativeCdAudioOpenState,host:NativeCdAudioOpenHost):0|1=>{
    if(!host.initialize())return 0;
    state.drives=host.driveCount();
    while(true){
      state.handle=host.open('SOUSOU');
      if(state.handle!==-1)return 1;
      if(!nativeShowConfirmMessage(
        host.bytesAt(0x0048e7d4),[],host
      ))return 0;
    }
  }
);
