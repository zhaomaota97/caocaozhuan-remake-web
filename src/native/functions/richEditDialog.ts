import {defineNativeFunction} from '../registry';

export interface NativeRichEditDialogState {
  bytes:Uint8Array;
}

export interface NativeRichEditDialogHost {
  windowAt(state:NativeRichEditDialogState,offset:number):unknown;
  isWindowVisible(window:unknown):boolean;
  updateBold():void;
  showWindow(window:unknown,command:number):void;
}

/**
 * Original 0x4682D6 rich-edit/state pane switch.
 *
 * When the cached mode changes while the dialog is visible, the native bold
 * notification runs before either pane is shown. Mode zero shows object
 * +0x5C with SW_SHOW and hides +0xDB4; mode one does the inverse.
 */
export const nativeSetRichEditDialogMode=defineNativeFunction(
  {
    address:'0x004682D6',
    name:'FUN_004682d6',
    evidence:'docs/native-main/pseudocode/004682d6.c'
  },
  (
    state:NativeRichEditDialogState,mode:number,
    host:NativeRichEditDialogHost
  ):void=>{
    const value=mode&0xff;
    if(
      state.bytes[0x58]!==value
      &&host.isWindowVisible(host.windowAt(state,0x50))
    )host.updateBold();
    if(value===0){
      host.showWindow(host.windowAt(state,0xdb4),0);
      host.showWindow(host.windowAt(state,0x5c),5);
    }else if(value===1){
      host.showWindow(host.windowAt(state,0x5c),0);
      host.showWindow(host.windowAt(state,0xdb4),5);
    }
    if(state.bytes.length<=0x58){
      throw new RangeError('Native rich-edit dialog state is truncated');
    }
    state.bytes[0x58]=value;
  }
);

export interface NativeRichEditDialogProcHost extends NativeRichEditDialogHost {
  initializeBase():void;
  dispatchPrimary(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  dispatchSecondary(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  sendMessage(window:unknown,message:number,wParam:number,lParam:number):number;
  endDialog(window:unknown,result:number):void;
  dialogWindow(state:NativeRichEditDialogState):unknown;
}

export interface NativeRichEditNotification {
  hwndFrom:unknown;
  code:number;
}

/**
 * Original 0x4680E7 embedded rich-edit dialog procedure.
 *
 * Initialization initializes the base object, dispatches both child-list
 * messages with IDs 0x5B1/0x3EB, then selects pane zero. Normal messages first
 * offer the primary child and only the secondary child when the primary
 * returns zero.
 */
export const nativeRichEditDialogProc=defineNativeFunction(
  {
    address:'0x004680E7',
    name:'FUN_004680e7',
    evidence:'docs/native-main/pseudocode/004680e7.c'
  },
  (
    state:NativeRichEditDialogState,window:unknown,message:number,
    wParam:number,lParam:unknown,host:NativeRichEditDialogProcHost
  ):0|1=>{
    if(message===0x110){
      host.initializeBase();
      host.dispatchPrimary(window,0x110,wParam,0x5b1);
      host.dispatchSecondary(window,0x110,wParam,0x3eb);
      nativeSetRichEditDialogMode(state,0,host);
      return 0;
    }
    if(host.dispatchPrimary(window,message,wParam,lParam)!==0)return 1;
    if(host.dispatchSecondary(window,message,wParam,lParam)!==0)return 1;
    if(message===0x4e){
      const notification=lParam as NativeRichEditNotification;
      if(notification.code===-0x227){
        nativeSetRichEditDialogMode(
          state,host.sendMessage(notification.hwndFrom,0x130b,0,0)&0xff,host
        );
      }
    }else if(message===0x111&&(wParam&0xffff)===2){
      host.endDialog(host.dialogWindow(state),0);
    }
    return 0;
  }
);
