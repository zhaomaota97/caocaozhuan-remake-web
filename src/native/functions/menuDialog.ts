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
    status:'partial',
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
    status:'partial',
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
    status:'partial',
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
