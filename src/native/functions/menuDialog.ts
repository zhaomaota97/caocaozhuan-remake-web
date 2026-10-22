import {defineNativeFunction} from '../registry';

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
  initialize(controller:NativeMenuController):void;
  initializeSecondary(controller:NativeMenuController):void;
  destroy(controller:NativeMenuController):void;
  cancel(controller:NativeMenuController):void;
  updateBold(controller:NativeMenuController):void;
  base(
    controller:NativeMenuController,message:number,
    wParam:number,lParam:number
  ):number;
  notify(controller:NativeMenuController,wParam:number,lParam:number):void;
  paint(controller:NativeMenuController,wParam:number,lParam:number):void;
  ownerDraw(controller:NativeMenuController,wParam:number,lParam:number):void;
  reposition(window:unknown):void;
  refresh(window:unknown):void;
}

export interface NativeMenuDialogOpenHost {
  dialogBox(resource:number,parent:unknown):number;
}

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
    address:'0x0046D22E',name:'FUN_0046d22e',status:'partial',
    evidence:'docs/native-main/pseudocode/0046d22e.c'
  },
  (
    controller:NativeMenuController,message:number,
    wParam:number,lParam:number,host:NativeMenuObjectHost
  ):number=>{
    if(message<0x111){
      if(message===0x110){
        host.initialize(controller);
        host.initializeSecondary(controller);
      }else if(message===2){
        host.cancel(controller);
      }else{
        return host.base(controller,message,wParam,lParam);
      }
    }else if(message<0x136){
      if(message===0x135){
        host.notify(controller,wParam,lParam);
      }else if(message===0x111){
        if((wParam&0xffff)===2){
          if(lParam===0&&readU32(controller,8)!==0)host.updateBold(controller);
          host.cancel(controller);
          return 0;
        }
        host.reposition(readU32(controller,4));
        return host.base(controller,message,wParam,lParam);
      }else{
        return host.base(controller,message,wParam,lParam);
      }
    }else if(message<0x310){
      if(message===0x30f){
        host.reposition(readU32(controller,4));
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
    address:'0x0046D0F8',name:'FUN_0046d0f8',status:'partial',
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
    address:'0x0046D098',name:'FUN_0046d098',status:'partial',
    evidence:'docs/native-main/pseudocode/0046d098.c'
  },
  (resource:number,parent:unknown,host:NativeMenuDialogOpenHost):number=>
    host.dialogBox(resource&0xffff,parent)
);

/** Original 0x46EAFC strategy-list dialog opener. */
export const nativeOpenStrategyMenuDialog=defineNativeFunction(
  {
    address:'0x0046EAFC',name:'FUN_0046eafc',status:'partial',
    evidence:'docs/native-main/pseudocode/0046eafc.c'
  },
  (parent:unknown,host:NativeMenuDialogOpenHost):number=>
    nativeOpenMenuDialog(0x11a,parent,host)
);

/** Original 0x46EBA9 item-list dialog opener. */
export const nativeOpenItemMenuDialog=defineNativeFunction(
  {
    address:'0x0046EBA9',name:'FUN_0046eba9',status:'partial',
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
    status:'partial',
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
    address:'0x0046EFDC',name:'FUN_0046efdc',status:'partial',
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
