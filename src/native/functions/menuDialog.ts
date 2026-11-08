import {defineNativeFunction} from '../registry';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';
import {
  nativeConstructor472a50,nativeConstructor472cb0,
  nativeDestroyComposite472b80,nativeDestroyComposite472de0,
  type NativeItemCompositeLifecycleHost,type NativeItemObjectRecord
} from './itemObjectState';
import type {NativeItemDescriptorLifecycleHost}
  from './itemRecordLifecycle';
import {nativeSetMfcNestedDword} from './mfcWindowState';
import type {NativeMenuSubclassHost} from './menuOwner';
import type {
  NativeControlLifecycleGlobal,NativeControlLifecycleHost
} from './toolbarControl';
import {
  nativeMouseActionState,type NativeMouseState,
  type NativeMouseTrackingHost
} from './battleWindowProcedures';
import type {NativeTimer} from './clock';
import {nativeScheduleWait,nativeWaitForTimer} from './clock';
import {
  nativeTextMoveToXY,nativeProcessTextString,
  type NativeTextState,type NativeTextStateHost
} from './textState';
import {nativeTextByteNeedsSecond} from './recordLeaves';
import {nativePumpWindowMessages} from './windowMessages';

export interface NativeMenuDrawPacingHost {
  timer:NativeTimer;
  mouseState:NativeMouseState;
  mouse:NativeMouseTrackingHost;
  nowMs():number;
  pump():void;
}

/** Original 0x42C56B mouse-action gate used by animated menu text. */
export const nativeMenuTextMouseAction=defineNativeFunction(
  {
    address:'0x0042C56B',
    name:'FUN_0042c56b',
    evidence:'docs/native-main/pseudocode/0042c56b.c'
  },
  (host:NativeMenuDrawPacingHost):0|1|2=>{
    nativePumpWindowMessages({pumpOne:host.pump});
    return nativeMouseActionState(host.mouseState,host.mouse);
  }
);

/** Original 0x42C600 wait until the mouse-action gate reports no action. */
export const nativeWaitForMenuAction=defineNativeFunction(
  {
    address:'0x0042C600',name:'FUN_0042c600',
    evidence:'docs/native-main/pseudocode/0042c600.c'
  },
  (host:NativeMenuDrawPacingHost):void=>{
    while(true){
      const action=nativeMenuTextMouseAction(host);
      if(action===0)return;
      nativePumpWindowMessages({pumpOne:host.pump});
    }
  }
);

export interface NativeMenuCharacterDrawHost extends NativeMenuDrawPacingHost {
  text:NativeTextState;
  textHost:NativeTextStateHost;
}

function waitMenuTextTick(host:NativeMenuDrawPacingHost,ticks:number):void{
  nativeScheduleWait(host.timer,ticks,host.nowMs());
  nativeWaitForTimer(host.timer,host.nowMs,host.pump);
}

/**
 * Original 0x42C8B0 native DBCS menu text painter.
 *
 * Each byte pair is positioned independently; rendering-enabled text waits
 * one native tick per character and stops pacing permanently after a mouse
 * action. Control pairs A1 42/A2, A1 43/53/54 and A1 7E add their original
 * six-tick waits before the next character.
 */
export const nativeDrawMenuText=defineNativeFunction(
  {
    address:'0x0042C8B0',
    name:'FUN_0042c8b0',
    evidence:'docs/native-main/pseudocode/0042c8b0.c'
  },
  (
    startX:number,startY:number,bytes:Uint8Array,
    paced:number,host:NativeMenuCharacterDrawHost
  ):number=>{
    let offset=0,x=startX,count=0,pacing=paced;
    while(offset<bytes.length&&bytes[offset]!==10&&bytes[offset]!==0){
      if(pacing!==0&&nativeMenuTextMouseAction(host)!==0)pacing=0;
      if(pacing!==0)waitMenuTextTick(host,1);
      if(nativeTextByteNeedsSecond(bytes[offset]!)===0){
        nativeTextMoveToXY(host.text,x,startY);
        nativeProcessTextString(
          host.text,bytes.subarray(offset,offset+1),host.textHost
        );
        offset++;
        count++;
        x++;
        continue;
      }
      const second=bytes[offset+1]??0;
      nativeTextMoveToXY(host.text,x,startY);
      nativeProcessTextString(
        host.text,bytes.subarray(offset,offset+2),host.textHost
      );
      offset+=2;
      count+=2;
      x+=2;
      if(pacing!==0&&bytes[offset-2]===0xa1){
        if(second===0x42||second===0xa2){
          if((bytes[offset]??0)!==0)waitMenuTextTick(host,1);
        }else if(
          second===0x43||second===0x53||second===0x54
        ){
          if(
            (bytes[offset]??0)!==0xa3
            ||(bytes[offset+1]??0)!==0xa9
          )waitMenuTextTick(host,6);
        }else if(second===0x7e&&(bytes[offset]??0)!==0){
          waitMenuTextTick(host,6);
        }
      }
    }
    if(bytes[offset]===10)count++;
    if(bytes[offset]===13)count+=2;
    return count;
  }
);

export interface NativeMenuController {
  bytes:Uint8Array;
}

export interface NativeMenuDialogHost {
  ensureController():NativeMenuController|undefined;
  initializeController(
    controller:NativeMenuController,window:unknown,
    parameter:NativeMenuController
  ):void;
  controllerForWindow(window:unknown):NativeMenuController|undefined;
  dispatch(
    controller:NativeMenuController,message:number,
    wParam:number,lParam:number
  ):number;
}

export interface NativeMenuObjectHost {
  initializeCursor(controller:NativeMenuController):void;
  initialize(controller:NativeMenuController):void;
  destroy(controller:NativeMenuController):void;
  endDialog(controller:NativeMenuController):void;
  updateBold(controller:NativeMenuController):void;
  base(
    controller:NativeMenuController,message:number,
    wParam:number,lParam:number
  ):number;
  notify(controller:NativeMenuController,wParam:number,lParam:number):void;
  paint(controller:NativeMenuController,wParam:number,lParam:number):void;
  ownerDraw(controller:NativeMenuController,wParam:number,lParam:number):void;
  refreshTemporarySurface(window:unknown):void;
  refresh(window:unknown):void;
}

export interface NativeMenuDialogOpenHost {
  dialogBox(resource:number,parent:unknown):number;
}

export interface NativeMenuFlashDialogHost {
  attachController(controller:unknown):void;
  close(
    controller:unknown,window:unknown,message:number,
    wParam:number,lParam:number
  ):void;
  dispatch(
    controller:unknown,window:unknown,message:number,
    wParam:number,lParam:number
  ):number;
}

export interface NativeMenuCreateHost {
  createDialog(
    resource:number,parent:unknown,controller:NativeMenuController
  ):unknown;
}

export interface NativeMenuDestroyHost {
  parentWindow(window:unknown):unknown;
  activateWindow(window:unknown):void;
  destroyWindow(window:unknown):void;
  destroyController(controller:NativeMenuController,value:number):void;
  hideWindow(window:unknown):void;
  setParent(window:unknown,parent:unknown):void;
  finish(controller:NativeMenuController):void;
}

/** Original 0x46D00B flash-dialog procedure and global controller lifetime. */
export const nativeMenuFlashDialogProc=defineNativeFunction(
  {
    address:'0x0046D00B',
    name:'FUN_0046d00b',
    evidence:'docs/native-main/pseudocode/0046d00b.c'
  },
  (
    state:{controller:unknown|undefined},window:unknown,message:number,
    wParam:number,lParam:number,host:NativeMenuFlashDialogHost
  ):number=>{
    if(message===0x110){
      state.controller=window;
      host.attachController(window);
    }else if(message===2){
      host.close(state.controller,window,2,wParam,lParam);
      host.attachController(undefined);
      state.controller=undefined;
      return 0;
    }
    return state.controller===undefined
      ?0:host.dispatch(state.controller,window,message,wParam,lParam);
  }
);

/** Original 0x46D0C8 CreateDialogParamA wrapper for resource 0x159. */
export const nativeCreateMenuDialog=defineNativeFunction(
  {
    address:'0x0046D0C8',
    name:'FUN_0046d0c8',
    evidence:'docs/native-main/pseudocode/0046d0c8.c'
  },
  (
    controller:NativeMenuController,parent:unknown,host:NativeMenuCreateHost
  ):unknown=>host.createDialog(0x159,parent,controller)
);

/** Original 0x46D3D2 controller dialog parameter and creation. */
export const nativeInitializeMenuFlashDialog=defineNativeFunction(
  {
    address:'0x0046D3D2',
    name:'FUN_0046d3d2',
    evidence:'docs/native-main/pseudocode/0046d3d2.c'
  },
  (
    controller:NativeMenuController,parent:unknown,parameter:number,
    host:NativeMenuCreateHost
  ):unknown=>{
    writeU32(controller,0x24,parameter);
    return nativeCreateMenuDialog(controller,parent,host);
  }
);

/** Original 0x46D3F9 dialog-window teardown. */
export const nativeDestroyMenuFlashDialog=defineNativeFunction(
  {
    address:'0x0046D3F9',
    name:'FUN_0046d3f9',
    evidence:'docs/native-main/pseudocode/0046d3f9.c'
  },
  (controller:NativeMenuController,host:NativeMenuDestroyHost):void=>{
    writeU32(controller,0x28,0);
    const window=readU32(controller,4);
    host.activateWindow(host.parentWindow(window));
    host.destroyWindow(window);
  }
);

/** Original 0x46D207 associated controller release. */
export const nativeReleaseMenuController=defineNativeFunction(
  {
    address:'0x0046D207',
    name:'FUN_0046d207',
    evidence:'docs/native-main/pseudocode/0046d207.c'
  },
  (controller:NativeMenuController,host:NativeMenuDestroyHost):void=>{
    host.destroyController(controller,readU32(controller,4));
    writeU32(controller,4,0);
  }
);

/** Original 0x46D96F companion-window hide and parent restoration. */
export const nativeRestoreMenuCompanion=defineNativeFunction(
  {
    address:'0x0046D96F',
    name:'FUN_0046d96f',
    evidence:'docs/native-main/pseudocode/0046d96f.c'
  },
  (
    controller:NativeMenuController,companionWindow:unknown,
    mainWindow:unknown,host:NativeMenuDestroyHost
  ):void=>{
    host.hideWindow(companionWindow);
    host.setParent(companionWindow,mainWindow);
    host.finish(controller);
  }
);

export interface NativeMenuLookupHost {
  lookup(window:number):number|undefined;
}

/** Original 0x46D1D5 global menu-manager lookup. */
export const nativeLookupMenuController=defineNativeFunction(
  {
    address:'0x0046D1D5',
    name:'FUN_0046d1d5',
    evidence:'docs/native-main/pseudocode/0046d1d5.c'
  },
  (
    managerAvailable:boolean,window:number,host:NativeMenuLookupHost
  ):number=>{
    if(!managerAvailable)return 0;
    return host.lookup(window)??0;
  }
);

export interface NativeMenuButtonDispatchHost {
  invokePrimary():void;
  dispatchBase():void;
}

/** Original 0x46DB13 menu button command/primary callback branch. */
export const nativeDispatchMenuButton=defineNativeFunction(
  {
    address:'0x0046DB13',
    name:'FUN_0046db13',
    evidence:'docs/native-main/pseudocode/0046db13.c'
  },
  (
    message:number,command:number,host:NativeMenuButtonDispatchHost
  ):void=>{
    if(message===0x111&&command===1)host.invokePrimary();
    host.dispatchBase();
  }
);

export interface NativeMenuCenterHost {
  windowRect(window:number):{
    left:number;top:number;right:number;bottom:number;
  };
  menuAnchorRect(controller:NativeMenuController):{
    left:number;top:number;right:number;bottom:number;
  };
  setWindowPosition(window:number,x:number,y:number,flags:number):void;
}

/** Original 0x46DB60 parent-centered menu placement with anchor clamp. */
export const nativeCenterMenuDialog=defineNativeFunction(
  {
    address:'0x0046DB60',
    name:'FUN_0046db60',
    evidence:'docs/native-main/pseudocode/0046db60.c'
  },
  (
    controller:NativeMenuController,parentWindow:number,
    host:NativeMenuCenterHost
  ):void=>{
    const parent=host.windowRect(parentWindow);
    const dialogWindow=readU32(controller,4);
    const dialog=host.windowRect(dialogWindow);
    const x=Math.trunc(
      (parent.right+parent.left-(dialog.right-dialog.left))/2
    );
    let y=Math.trunc(
      (parent.bottom+parent.top-(dialog.bottom-dialog.top))/2
    );
    const anchor=host.menuAnchorRect(controller);
    if(y<anchor.bottom)y=anchor.bottom;
    host.setWindowPosition(dialogWindow,x,y,5);
  }
);

export interface NativeMenuActivateHost {
  invokeMode10():void;
}

/** Original 0x46DBFC mode flag and primary vtable call. */
export const nativeActivateMenuDialog=defineNativeFunction(
  {
    address:'0x0046DBFC',
    name:'FUN_0046dbfc',
    evidence:'docs/native-main/pseudocode/0046dbfc.c'
  },
  (controller:NativeMenuController,host:NativeMenuActivateHost):void=>{
    writeU32(controller,0x38,1);
    host.invokeMode10();
  }
);

export interface NativeMenuCloseHost {
  activateMode(mode:number):void;
  playSound(sound:number):void;
  endDialog(window:number,result:number):void;
}

/** Original 0x46DD05 menu confirmation close branch. */
export const nativeCloseMenuDialog=defineNativeFunction(
  {
    address:'0x0046DD05',
    name:'FUN_0046dd05',
    evidence:'docs/native-main/pseudocode/0046dd05.c'
  },
  (controller:NativeMenuController,host:NativeMenuCloseHost):void=>{
    host.activateMode(2);
    host.playSound(readU32(controller,0x3c)===0?10:9);
    host.endDialog(readU32(controller,4),1);
  }
);

export interface NativeMenuNumericSetupHost {
  openNumericEditor(
    controller:NativeMenuController,resource:number,window:unknown,
    text:number|undefined,initialValue:number
  ):void;
}

/** Original 0x46DD57 numeric editor initialization. */
export const nativeInitializeMenuNumeric=defineNativeFunction(
  {
    address:'0x0046DD57',
    name:'FUN_0046dd57',
    evidence:'docs/native-main/pseudocode/0046dd57.c'
  },
  (
    controller:NativeMenuController,window:unknown,value:number,
    digitLimit:number,mode:number,host:NativeMenuNumericSetupHost
  ):void=>{
    writeU32(controller,0x44,value);
    writeU8(controller,0x40,1);
    writeU32(controller,0x3c,mode);
    writeU8(controller,0x41,digitLimit);
    writeU32(controller,0x48,10);
    writeU8(controller,0x4c,1);
    while(readU32(controller,0x48)<=(digitLimit&255)){
      writeU32(controller,0x48,readU32(controller,0x48)*10);
      writeU8(controller,0x4c,(readU8(controller,0x4c)+1)&255);
    }
    host.openNumericEditor(controller,0x140,window,undefined,mode);
  }
);

function subController(
  controller:NativeMenuController,offset:number
):NativeMenuController{
  if(offset<0||offset>=controller.bytes.length){
    throw new RangeError('Native menu sub-controller offset is outside the record');
  }
  return {bytes:controller.bytes.subarray(offset)};
}

export interface NativeDialogTextHost {
  formatText(
    formatAddress:number,args:readonly NativeFormatArgument[]
  ):Uint8Array;
  setWindowText(window:unknown,text:Uint8Array):void;
}

/**
 * Original 0x461DDC formatted dialog-control text helper. The 0x40FAA0
 * formatter owns byte output; SetWindowTextA remains the host sink.
 */
export const nativeSetFormattedDialogText=defineNativeFunction(
  {
    address:'0x00461DDC',
    name:'FUN_00461ddc',
    evidence:'docs/native-main/pseudocode/00461ddc.c'
  },
  (
    window:unknown,formatAddress:number,
    args:readonly NativeFormatArgument[],host:NativeDialogTextHost
  ):void=>{
    const format=host.formatText(formatAddress,args);
    host.setWindowText(window,nativeFormatTextVarargs(format,args));
  }
);

export interface NativeMenuFlashMessage {
  hwnd:unknown;
  message:number;
  wParam:number;
  lParam:number;
}

export interface NativeMenuFlashLoopHost {
  setTimer(window:unknown,id:number,elapsed:number):number;
  cursor(index:number):unknown;
  pressedCursor():unknown;
  setCursor(cursor:unknown):unknown;
  getMessage():NativeMenuFlashMessage|undefined;
  translateMessage(message:NativeMenuFlashMessage):void;
  dispatchMessage(message:NativeMenuFlashMessage):void;
  killTimer(window:unknown,id:number):void;
}

/**
 * Original 0x46D4D7 flash-menu message pump. Timer 0x300, button state,
 * cursor table entries 10/11, close messages and dispatch gating are kept in
 * native order. GetMessageA returning zero restores the original cursor and
 * kills the timer.
 */
export const nativeRunMenuFlashLoop=defineNativeFunction(
  {
    address:'0x0046D4D7',
    name:'FUN_0046d4d7',
    evidence:'docs/native-main/pseudocode/0046d4d7.c'
  },
  (
    controller:NativeMenuController,host:NativeMenuFlashLoopHost
  ):void=>{
    const window=readU32(controller,4);
    const timer=host.setTimer(window,0,300);
    writeU32(controller,0x28,1);
    let buttonDown=false;
    let cursorIndex=10;
    const originalCursor=host.setCursor(host.cursor(cursorIndex));
    while(readU32(controller,0x28)!==0){
      const message=host.getMessage();
      if(message===undefined)break;
      let dispatch=true;
      if(message.message<0xa3){
        if(message.message===0xa2){
          writeU32(controller,0x28,0);
        }else if(message.message===0x20){
          const notification=message.lParam>>>16;
          if(notification===0x205||notification===0x202){
            writeU32(controller,0x28,0);
          }
          host.setCursor(host.cursor(cursorIndex));
          dispatch=false;
        }
      }else if(message.message<0x114){
        if(message.message===0xa5){
          writeU32(controller,0x28,0);
        }else if(message.message===0x113&&message.hwnd===window&&!buttonDown){
          cursorIndex=cursorIndex===10?11:10;
          host.setCursor(host.cursor(cursorIndex));
        }
      }else if(message.message===0x200){
        if((message.wParam&1)===1){
          buttonDown=true;
          cursorIndex=11;
        }else if((message.wParam&2)===2){
          buttonDown=true;
          cursorIndex=10;
        }else{
          buttonDown=false;
        }
        host.setCursor(host.cursor(cursorIndex));
      }else if(message.message===0x201){
        if(!buttonDown){
          buttonDown=true;
          cursorIndex=11;
          host.setCursor(host.pressedCursor());
        }
      }else if(message.message===0x202||message.message===0x205){
        writeU32(controller,0x28,0);
      }else if(message.message===0x204){
        if(!buttonDown){
          buttonDown=true;
          cursorIndex=10;
          host.setCursor(host.cursor(cursorIndex));
        }
      }
      if(dispatch&&readU32(controller,0x28)!==0){
        host.translateMessage(message);
        host.dispatchMessage(message);
      }
    }
    host.setCursor(originalCursor);
    host.killTimer(window,timer);
  }
);

export interface NativeMenuDialogFlowHost {
  dialogParameter():number;
  createFlashDialog(
    controller:NativeMenuController,parent:unknown,parameter:number
  ):unknown;
  renderLines(text:Uint8Array):void;
  openDialog(
    controller:NativeMenuController,resource:number,parent:unknown
  ):number;
  runFlash(controller:NativeMenuController):void;
  destroyFlash(controller:NativeMenuController):void;
}

/**
 * Original 0x46DC1C flash/numeric dialog transaction. The nested controller
 * starts at record +0x0C while this function's mode/cursor fields remain in
 * the outer record at +0x3C and +0x38.
 */
export const nativeRunMenuDialogFlow=defineNativeFunction(
  {
    address:'0x0046DC1C',
    name:'FUN_0046dc1c',
    evidence:'docs/native-main/pseudocode/0046dc1c.c'
  },
  (
    controller:NativeMenuController,resource:number,parent:unknown,
    text:Uint8Array|undefined,mode:number,host:NativeMenuDialogFlowHost
  ):number=>{
    writeU32(controller,0x3c,mode);
    const nested=subController(controller,0xc);
    const parameter=host.dialogParameter();
    const window=host.createFlashDialog(nested,parent,parameter);
    if(text!==undefined)host.renderLines(text);
    const result=host.openDialog(controller,resource,window);
    if(readU32(controller,0x38)!==0){
      host.runFlash(nested);
      writeU32(controller,0x38,0);
    }
    host.destroyFlash(nested);
    return result;
  }
);

export interface NativeMenuNumericUpdateHost
  extends NativeMenuItemFormatHost {
  setDlgItemText(
    window:unknown,control:number,textAddress:number
  ):void;
  setDlgItemInt(
    window:unknown,control:number,value:number,signed:boolean
  ):void;
  enableControl(window:unknown,control:number,enabled:boolean):void;
  sendDlgItemMessage(
    window:unknown,control:number,message:number,
    wParam:number,lParam:number
  ):number;
}

/**
 * Original 0x46E1AC numeric value update. Value wrapping, signed digit-limit
 * reduction, success-byte storage, limit-text message and item formatting all
 * preserve the native branch order.
 */
export const nativeUpdateMenuNumericValue=defineNativeFunction(
  {
    address:'0x0046E1AC',
    name:'FUN_0046e1ac',
    evidence:'docs/native-main/pseudocode/0046e1ac.c'
  },
  (
    controller:NativeMenuController,value:number,valid:number,
    host:NativeMenuNumericUpdateHost
  ):void=>{
    const divisor=readU32(controller,0x48)>>>0;
    if(divisor===0)throw new RangeError('Native numeric menu divisor is zero');
    value=(value>>>0)%divisor;
    const window=readU32(controller,4);
    if(valid===0||(value|0)<1){
      host.setDlgItemText(window,0x59d,0x004b6928);
      writeU8(controller,0x40,0);
      host.enableControl(window,1,false);
      const itemId=readU32(controller,0x44);
      const mode=readU32(controller,0x3c);
      host.modifyItem(itemId,mode);
      host.renderFormat(
        mode===0?0x00486dc0:0x00486da8,[itemId]
      );
      return;
    }
    const digitLimit=readU8(controller,0x41);
    while(digitLimit<(value|0)){
      value=(value-Math.trunc(divisor/10))>>>0;
    }
    writeU8(controller,0x40,value);
    host.setDlgItemInt(window,0x59d,readU8(controller,0x40),false);
    const limit=readU8(controller,0x4c);
    host.sendDlgItemMessage(window,0x59d,0xb1,limit,limit);
    nativeFormatMenuItemQuantity(controller,host);
    host.enableControl(window,1,true);
  }
);

export interface NativeMenuNumericMessageHost
  extends NativeMenuNumericUpdateHost {
  hideCaret(window:unknown):void;
  getDlgItemInt(
    window:unknown,control:number,signed:boolean
  ):{value:number;valid:boolean};
  dispatchBase(
    controller:NativeMenuController,message:number,
    wParam:number,lParam:unknown
  ):void;
}

export interface NativeMenuNotification {
  hwndFrom:unknown;
  idFrom:number;
  code:number;
}

/** Original 0x46DE9C numeric-edit notification forwarding. */
export const nativeDispatchMenuNumericMessage=defineNativeFunction(
  {
    address:'0x0046DE9C',
    name:'FUN_0046de9c',
    evidence:'docs/native-main/pseudocode/0046de9c.c'
  },
  (
    controller:NativeMenuController,message:number,wParam:number,
    lParam:unknown,host:NativeMenuNumericMessageHost
  ):void=>{
    if(message===0x4e){
      const notification=lParam as NativeMenuNotification;
      if(notification.code===0x100)host.hideCaret(notification.hwndFrom);
    }else if(message===0x111){
      if((wParam&0xffff)===0x59d&&(wParam>>>16)===0x300){
        const window=readU32(controller,4);
        const result=host.getDlgItemInt(window,0x59d,true);
        nativeUpdateMenuNumericValue(
          controller,result.value,result.valid?1:0,host
        );
      }
    }else if(message===0x115){
      const window=readU32(controller,4);
      const result=host.getDlgItemInt(window,0x59d,true);
      nativeUpdateMenuNumericValue(
        controller,result.value,result.valid?1:0,host
      );
    }
    host.dispatchBase(controller,message,wParam,lParam);
  }
);

export interface NativeMenuNumericInitializeHost
  extends NativeMenuNumericMessageHost, NativeMenuActivateHost,
    NativeDialogTextHost {
  dialogItem(window:unknown,control:number):unknown;
  setDlgItemText(
    window:unknown,control:number,textAddress:number
  ):void;
  focusControl(window:unknown,control:number):void;
  itemCategory(itemId:number):number;
}

/**
 * Original 0x46DFA0 numeric-dialog initialization. Item category 0x63 and
 * above takes the locked-item path after the common edit-control setup.
 */
export const nativeInitializeMenuNumericDialog=defineNativeFunction(
  {
    address:'0x0046DFA0',
    name:'FUN_0046dfa0',
    evidence:'docs/native-main/pseudocode/0046dfa0.c'
  },
  (
    controller:NativeMenuController,host:NativeMenuNumericInitializeHost
  ):void=>{
    const window=readU32(controller,4);
    const digitLimit=readU8(controller,0x41);
    host.sendDlgItemMessage(window,0x59e,0x465,0,digitLimit);
    host.sendDlgItemMessage(
      window,0x59e,0x467,0,digitLimit<2?digitLimit:1
    );
    host.focusControl(window,0x59d);
    host.sendDlgItemMessage(window,0x59d,0xb1,2,2);
    nativeUpdateMenuNumericValue(controller,1,1,host);
    const mode=readU32(controller,0x3c);
    if(mode===0){
      nativeSetFormattedDialogText(
        host.dialogItem(window,0x59c),0x00486ea0,[],host
      );
      host.setDlgItemText(window,1,0x00486e80);
      return;
    }
    nativeSetFormattedDialogText(
      host.dialogItem(window,0x59c),0x00486e88,[],host
    );
    host.setDlgItemText(window,1,0x00486e78);
    const itemId=readU32(controller,0x44);
    if(host.itemCategory(itemId&255)>0x62){
      host.renderFormat(0x00486e18,[itemId]);
      host.enableControl(window,0x59d,false);
      host.enableControl(window,0x59c,false);
      writeU8(controller,0x40,0);
      nativeActivateMenuDialog(controller,host);
    }
  }
);

export interface NativeMenuNumericEndHost {
  commenceEffects():void;
  playSound(sound:number):void;
  endDialog(window:unknown,result:number):void;
}

/** Original 0x46E32E successful numeric-menu result commit. */
export const nativeEndMenuNumericDialog=defineNativeFunction(
  {
    address:'0x0046E32E',
    name:'FUN_0046e32e',
    evidence:'docs/native-main/pseudocode/0046e32e.c'
  },
  (
    controller:NativeMenuController,host:NativeMenuNumericEndHost
  ):void=>{
    const mode=readU32(controller,0x3c);
    if(mode===0){
      host.commenceEffects();
      host.playSound(10);
    }
    host.endDialog(readU32(controller,4),readU8(controller,0x40));
  }
);

function writeU8(controller:NativeMenuController,offset:number,value:number):void{
  if(offset>=controller.bytes.length)throw new RangeError('Native menu record is truncated');
  controller.bytes[offset]=value&255;
}

function readU8(controller:NativeMenuController,offset:number):number{
  if(offset>=controller.bytes.length)throw new RangeError('Native menu record is truncated');
  return controller.bytes[offset]!;
}

export interface NativeMenuItemFormatHost {
  modifyItem(itemId:number,mode:number):void;
  renderFormat(formatAddress:number,args:readonly number[]):void;
}

/** Original 0x46DDE0 item-resource quantity mode setup. */
export const nativeFormatMenuItemQuantity=defineNativeFunction(
  {
    address:'0x0046DDE0',
    name:'FUN_0046dde0',
    evidence:'docs/native-main/pseudocode/0046dde0.c'
  },
  (controller:NativeMenuController,host:NativeMenuItemFormatHost):void=>{
    const itemId=readU32(controller,0x44);
    const mode=readU32(controller,0x3c);
    host.modifyItem(itemId,mode);
    if(mode===0){
      host.renderFormat(0x00486d88,[itemId]);
    }else{
      host.renderFormat(0x00486d68,[itemId]);
    }
  }
);

export interface NativeFormattedTextHost {
  formatText(formatAddress:number,args:readonly number[]):string;
  renderText(text:string):void;
}

/** Original 0x46DCBB fixed-menu formatter bridge. */
export const nativeRenderMenuFormat=defineNativeFunction(
  {
    address:'0x0046DCBB',
    name:'FUN_0046dcbb',
    evidence:'docs/native-main/pseudocode/0046dcbb.c'
  },
  (
    formatAddress:number,args:readonly number[],
    host:NativeFormattedTextHost
  ):void=>{
    host.renderText(host.formatText(formatAddress,args));
  }
);

export interface NativeMenuTextLinesHost {
  selectSurface(index:number):void;
  beginDrawing():void;
  preparePanel(
    surface:number,x:number,width:number,y:number,
    first:number,second:number
  ):void;
  setTextColor(color:number):void;
  drawLine(y:number,text:Uint8Array):number;
  endDrawing():void;
}

/** Original 0x46D43A 20-pixel menu line renderer. */
export const nativeRenderMenuLines=defineNativeFunction(
  {
    address:'0x0046D43A',
    name:'FUN_0046d43a',
    evidence:'docs/native-main/pseudocode/0046d43a.c'
  },
  (text:Uint8Array,panelWidth:number,host:NativeMenuTextLinesHost):void=>{
    host.selectSurface(0x14);
    host.beginDrawing();
    host.preparePanel(0x71,0x1b,(panelWidth|0)-0x94,0x40,0,0x12);
    host.setTextColor(0x1f);
    let offset=0;
    for(let y=0x1f;offset<text.length&&text[offset]!==0&&y<0x5b;y+=0x14){
      const consumed=host.drawLine(y,text.subarray(offset));
      if(consumed<=0)break;
      offset+=consumed;
    }
    host.endDrawing();
    host.selectSurface(0);
  }
);

export interface NativeMenuMainFlowHost {
  legacyDialogMode():boolean;
  alternateDialogMode():boolean;
  createController():NativeMenuController;
  createFlashDialog(
    controller:NativeMenuController,parent:unknown,parameter:number
  ):unknown;
  renderLines(text:Uint8Array):void;
  runFlash(controller:NativeMenuController):void;
  destroyFlash(controller:NativeMenuController):void;
  openNumeric(
    resource:number,parent:unknown,text:Uint8Array,direction:number
  ):number;
  showText(
    parent:unknown,text:Uint8Array,first:number,second:number
  ):void;
  showFormatted(
    parent:unknown,text:Uint8Array,formatAddress:number,flag:number
  ):boolean;
}

/**
 * Original 0x46D9A4 menu flow selector. The two native global mode checks
 * choose the legacy text path; otherwise mode 0 runs the flash controller and
 * modes 1/2 run the numeric dialog around resource 0x15A.
 */
export const nativeDispatchMenuMainFlow=defineNativeFunction(
  {
    address:'0x0046D9A4',
    name:'FUN_0046d9a4',
    evidence:'docs/native-main/pseudocode/0046d9a4.c'
  },
  (
    parent:unknown,parameter:number,text:Uint8Array,mode:number,
    host:NativeMenuMainFlowHost
  ):number=>{
    if(!host.legacyDialogMode()&&!host.alternateDialogMode()){
      if(mode===0){
        const controller=host.createController();
        host.createFlashDialog(controller,parent,parameter);
        host.renderLines(text);
        host.runFlash(controller);
        host.destroyFlash(controller);
        return 0;
      }
      if(mode===1||mode===2){
        return host.openNumeric(0x15a,parent,text,mode===1?1:0);
      }
      return 0;
    }
    if(mode===0){
      host.showText(parent,text,0,1);
      return 0;
    }
    if(mode===1){
      return host.showFormatted(parent,text,0x00486e78,1)?1:0;
    }
    if(mode===2){
      return host.showFormatted(parent,text,0x00486e80,1)?1:0;
    }
    return 0;
  }
);

export interface NativeMenuPopupPositionHost {
  clientToScreen(x:number,y:number):{x:number;y:number};
  setWindowPosition(
    x:number,y:number,width:number,height:number,flags:number
  ):void;
}

function readU32(controller:NativeMenuController,offset:number):number{
  if(offset+4>controller.bytes.length){
    throw new RangeError('Native menu controller is truncated');
  }
  return new DataView(
    controller.bytes.buffer,controller.bytes.byteOffset,controller.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  controller:NativeMenuController,offset:number,value:number
):void{
  if(offset+4>controller.bytes.length){
    throw new RangeError('Native menu controller is truncated');
  }
  new DataView(
    controller.bytes.buffer,controller.bytes.byteOffset,controller.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/** Original 0x46D22E common modal-menu object message dispatcher. */
export const nativeDispatchMenuObjectMessage=defineNativeFunction(
  {
    address:'0x0046D22E',name:'FUN_0046d22e',
    evidence:'docs/native-main/pseudocode/0046d22e.c'
  },
  (
    controller:NativeMenuController,message:number,
    wParam:number,lParam:number,host:NativeMenuObjectHost
  ):number=>{
    if(message<0x111){
      if(message===0x110){
        host.initializeCursor(controller);
        host.initialize(controller);
      }else if(message===2){
        host.destroy(controller);
      }else{
        return host.base(controller,message,wParam,lParam);
      }
    }else if(message<0x136){
      if(message===0x135){
        host.notify(controller,wParam,lParam);
      }else if(message===0x111){
        if((wParam&0xffff)===2){
          if(lParam===0&&readU32(controller,8)!==0)host.updateBold(controller);
          host.endDialog(controller);
          return 0;
        }
        host.refreshTemporarySurface(readU32(controller,4));
        return host.base(controller,message,wParam,lParam);
      }else{
        return host.base(controller,message,wParam,lParam);
      }
    }else if(message<0x310){
      if(message===0x30f){
        host.refreshTemporarySurface(readU32(controller,4));
        return host.base(controller,message,wParam,lParam);
      }
      if(message===0x136)host.paint(controller,wParam,lParam);
      else if(message===0x138)host.ownerDraw(controller,wParam,lParam);
      else return host.base(controller,message,wParam,lParam);
    }else if(message===0x311){
      host.refresh(readU32(controller,4));
    }else{
      return host.base(controller,message,wParam,lParam);
    }
    return 0;
  }
);

/** Original 0x46D0F8 menu dialog window procedure. */
export const nativeMenuDialogWindowProc=defineNativeFunction(
  {
    address:'0x0046D0F8',name:'FUN_0046d0f8',
    evidence:'docs/native-main/pseudocode/0046d0f8.c'
  },
  (
    window:unknown,message:number,wParam:number,lParam:number,
    parameter:NativeMenuController,host:NativeMenuDialogHost
  ):number=>{
    const controller=host.ensureController();
    if(message===0x110){
      if(!controller)return 0;
      host.initializeController(controller,window,parameter);
      writeU32(controller,4,wParam);
    }
    if(!controller)return 0;
    const localized=host.controllerForWindow(window);
    return localized
      ?host.dispatch(localized,message,wParam,lParam)
      :0;
  }
);

/** Original 0x46D098 modal resource dispatch. */
export const nativeOpenMenuDialog=defineNativeFunction(
  {
    address:'0x0046D098',name:'FUN_0046d098',
    evidence:'docs/native-main/pseudocode/0046d098.c'
  },
  (resource:number,parent:unknown,host:NativeMenuDialogOpenHost):number=>
    host.dialogBox(resource&0xffff,parent)
);

export interface NativeDialogBoxParameterHost {
  dialogBox(
    instance:unknown,resource:number,parent:unknown,
    procedure:number,parameter:NativeMenuController
  ):number;
}

function openNativeDialogResource(
  controller:NativeMenuController,parentOffset:number,
  instance:unknown,parent:unknown,resource:number,procedure:number,
  host:NativeDialogBoxParameterHost
):number{
  writeU32(controller,parentOffset,Number(parent)>>>0);
  return host.dialogBox(
    instance,resource,parent,procedure,controller
  );
}

/** Original 0x4680B2 resource-0x145 modal entry. */
export const nativeOpenDialog145=defineNativeFunction(
  {
    address:'0x004680B2',name:'FUN_004680b2',
    evidence:'docs/native-main/pseudocode/004680b2.c'
  },
  (
    controller:NativeMenuController,instance:unknown,parent:unknown,
    host:NativeDialogBoxParameterHost
  ):number=>openNativeDialogResource(
    controller,0x54,instance,parent,0x145,0x0046d00b,host
  )
);

/** Original 0x46A9CD resource-0x147 modal entry. */
export const nativeOpenDialog147=defineNativeFunction(
  {
    address:'0x0046A9CD',name:'FUN_0046a9cd',
    evidence:'docs/native-main/pseudocode/0046a9cd.c'
  },
  (
    controller:NativeMenuController,instance:unknown,parent:unknown,
    host:NativeDialogBoxParameterHost
  ):number=>openNativeDialogResource(
    controller,0x04,instance,parent,0x147,0x0046ce1c,host
  )
);

/** Original 0x46B799 resource-0x149 modal entry. */
export const nativeOpenDialog149=defineNativeFunction(
  {
    address:'0x0046B799',name:'FUN_0046b799',
    evidence:'docs/native-main/pseudocode/0046b799.c'
  },
  (
    controller:NativeMenuController,instance:unknown,parent:unknown,
    host:NativeDialogBoxParameterHost
  ):number=>openNativeDialogResource(
    controller,0x04,instance,parent,0x149,0x0046cea9,host
  )
);

/** Original 0x46C030 resource-0x148 modal entry. */
export const nativeOpenDialog148=defineNativeFunction(
  {
    address:'0x0046C030',name:'FUN_0046c030',
    evidence:'docs/native-main/pseudocode/0046c030.c'
  },
  (
    controller:NativeMenuController,instance:unknown,parent:unknown,
    host:NativeDialogBoxParameterHost
  ):number=>openNativeDialogResource(
    controller,0x04,instance,parent,0x148,0x0046cf36,host
  )
);

/** Original 0x46EAFC strategy-list dialog opener. */
export const nativeOpenStrategyMenuDialog=defineNativeFunction(
  {
    address:'0x0046EAFC',name:'FUN_0046eafc',
    evidence:'docs/native-main/pseudocode/0046eafc.c'
  },
  (parent:unknown,host:NativeMenuDialogOpenHost):number=>
    nativeOpenMenuDialog(0x11a,parent,host)
);

export interface NativeStrategyMenuWrapperHost
  extends NativeMenuDialogOpenHost,NativeItemCompositeLifecycleHost,
    NativeItemDescriptorLifecycleHost,NativeMenuSubclassHost {}

/**
 * Original 0x4664CB stack strategy-menu wrapper. The local 0x98-byte native
 * object is constructed, receives the argument through 0x472A10, opens
 * resource 0x11A, then is destroyed in the C++ cleanup scope.
 */
export const nativeRunStrategyMenuWrapper=defineNativeFunction(
  {
    address:'0x004664CB',
    name:'FUN_004664cb',
    evidence:'docs/native-main/pseudocode/004664cb.c'
  },
  (
    value:number,global:NativeControlLifecycleGlobal,parent:unknown,
    host:NativeStrategyMenuWrapperHost
  ):number=>{
    const local:NativeItemObjectRecord={bytes:new Uint8Array(0x98)};
    nativeConstructor472a50(local,global,host);
    try{
      nativeSetMfcNestedDword(local,value);
      return nativeOpenStrategyMenuDialog(parent,host)&0xff;
    }finally{
      nativeDestroyComposite472b80(local,global,host);
    }
  }
);

export interface NativeMenu145WrapperHost
  extends NativeDialogBoxParameterHost,NativeItemCompositeLifecycleHost,
    NativeControlLifecycleHost {}

/**
 * Original 0x46838C stack resource-0x145 wrapper. The local 0xE98-byte
 * hierarchy follows constructor, modal call and native destruction order.
 */
export const nativeRunMenu145Dialog=defineNativeFunction(
  {
    address:'0x0046838C',
    name:'FUN_0046838c',
    evidence:'docs/native-main/pseudocode/0046838c.c'
  },
  (
    instance:unknown,parent:unknown,
    global:NativeControlLifecycleGlobal,host:NativeMenu145WrapperHost
  ):void=>{
    const local:NativeItemObjectRecord={bytes:new Uint8Array(0xe98)};
    nativeConstructor472cb0(local,global,host);
    try{
      nativeOpenDialog145(local,instance,parent,host);
    }finally{
      nativeDestroyComposite472de0(local,global,host);
    }
  }
);

/** Original 0x46EBA9 item-list dialog opener. */
export const nativeOpenItemMenuDialog=defineNativeFunction(
  {
    address:'0x0046EBA9',name:'FUN_0046eba9',
    evidence:'docs/native-main/pseudocode/0046eba9.c'
  },
  (parent:unknown,host:NativeMenuDialogOpenHost):number=>
    nativeOpenMenuDialog(0xf2,parent,host)
);

/**
 * Placement tail of original 0x46D749. Item and strategy popup windows use
 * the fixed parent-client origin (0x10,0x38), not cursor-relative centering.
 */
export const nativePositionMenuPopup=defineNativeFunction(
  {
    address:'0x0046D749',
    name:'FUN_0046d749',
    evidence:'docs/native-main/pseudocode/0046d749.c'
  },
  (
    width:number,height:number,host:NativeMenuPopupPositionHost
  ):void=>{
    const screen=host.clientToScreen(0x10,0x38);
    host.setWindowPosition(screen.x,screen.y,width|0,height|0,4);
  }
);

/** Original 0x46EFDC save/load dialog mode selection. */
export const nativeOpenSaveLoadDialog=defineNativeFunction(
  {
    address:'0x0046EFDC',name:'FUN_0046efdc',
    evidence:'docs/native-main/pseudocode/0046efdc.c'
  },
  (
    controller:NativeMenuController,mode:number,
    parent:unknown,host:NativeMenuDialogOpenHost
  ):number=>{
    writeU32(controller,0x278,mode|0);
    if((mode|0)===0)return nativeOpenMenuDialog(0x151,parent,host);
    writeU32(controller,0x44,0x100000d);
    return nativeOpenMenuDialog(0x152,parent,host);
  }
);
