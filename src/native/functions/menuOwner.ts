import {defineNativeFunction} from '../registry';
import {nativeReleaseMenuController,type NativeMenuController} from './menuDialog';
import {
  nativeBindWindowController,nativeDetachWindowController,
  type NativeWindowControllerRegistry,type NativeWindowSubclassHost,
  type NativeWindowSubclassState
} from './windowSubclass';
import {
  nativeDestroyControlLifecycle,
  type NativeControlLifecycleGlobal,type NativeControlLifecycleHost,
  type NativeControlLifecycleState
} from './toolbarControl';

export interface NativeMenuOwnerNode {
  bytes:Uint8Array;
}

function readU32(node:NativeMenuOwnerNode,offset:number):number{
  if(offset+4>node.bytes.length){
    throw new RangeError('Native menu-owner record is truncated');
  }
  return new DataView(
    node.bytes.buffer,node.bytes.byteOffset,node.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  node:NativeMenuOwnerNode,offset:number,value:number
):void{
  if(offset+4>node.bytes.length){
    throw new RangeError('Native menu-owner record is truncated');
  }
  new DataView(
    node.bytes.buffer,node.bytes.byteOffset,node.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function childNode(node:NativeMenuOwnerNode):NativeMenuOwnerNode{
  if(node.bytes.length<0x18){
    throw new RangeError('Native menu-owner child state is truncated');
  }
  return {bytes:node.bytes.subarray(0xc)};
}

export interface NativeMenuOwnerHost {
  ownerForWindow(window:number):NativeMenuOwnerNode|undefined;
  ownerClassName(node:NativeMenuOwnerNode):string;
  resolveChild(pointer:number):NativeMenuOwnerNode|undefined;
  releaseChild(pointer:number):void;
  isWindowEnabled(window:number):boolean;
  enableWindow(window:number,enabled:boolean):void;
  isWindow(window:number):boolean;
  lookupMenuController(window:number):NativeMenuController|undefined;
  isModalMenuController(controller:NativeMenuController):boolean;
  destroyOwnerBase(node:NativeMenuOwnerNode):void;
  freeOwner(node:NativeMenuOwnerNode):void;
}

/** Original 0x46E7E6 RCANCEL dialog-owner lookup. */
export const nativeFindCancelDialogOwner=defineNativeFunction(
  {
    address:'0x0046E7E6',
    name:'FUN_0046e7e6',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e7e6.c'
  },
  (
    window:number,host:NativeMenuOwnerHost
  ):NativeMenuOwnerNode|undefined=>{
    const owner=host.ownerForWindow(window);
    return owner&&host.ownerClassName(owner)==='RCANCEL_DLG_OWNER'
      ?owner:undefined;
  }
);

/**
 * Original 0x46E377 menu-owner destructor. The object vtable is stored before
 * recursively destroying child owners and invoking the native base destructor.
 */
export const nativeDestroyMenuOwner=defineNativeFunction(
  {
    address:'0x0046E377',
    name:'FUN_0046e377',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e377.c'
  },
  (
    node:NativeMenuOwnerNode,
    global:NativeControlLifecycleGlobal,
    host:NativeMenuOwnerDestroyHost
  ):void=>{
    writeU32(node,0,0x004865e0);
    nativeDestroyMenuOwnerChain(node,global,host);
    const state:NativeControlLifecycleState={
      currentVtable:readU32(node,0),
      window:readU32(node,8),
      oldWindowProc:readU32(node,4),
      controller:node
    };
    nativeDestroyControlLifecycle(state,global,host);
    writeU32(node,0,state.currentVtable);
    writeU32(node,4,state.window);
    writeU32(node,8,state.oldWindowProc);
  }
);

/** Original 0x473110 owner destructor with the native delete flag. */
export const nativeReleaseMenuOwner=defineNativeFunction(
  {
    address:'0x00473110',
    name:'FUN_00473110',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00473110.c'
  },
  (
    node:NativeMenuOwnerNode,deleteFlag:number,
    global:NativeControlLifecycleGlobal,
    host:NativeMenuOwnerDestroyHost
  ):void=>{
    nativeDestroyMenuOwner(node,global,host);
    if((deleteFlag&1)!==0)host.freeOwner(node);
  }
);

export interface NativeMenuSubclassHost
  extends NativeMenuOwnerHost, NativeWindowSubclassHost {
  removeWindowController(
    registry:NativeWindowControllerRegistry,window:number
  ):void;
  setWindowProc(window:number,procedure:number):number;
}

export interface NativeMenuOwnerDestroyHost
  extends NativeMenuSubclassHost,NativeControlLifecycleHost {}

function subclassState(
  node:NativeMenuOwnerNode,controller:unknown
):NativeWindowSubclassState{
  return {
    window:readU32(node,8),
    oldWindowProc:readU32(node,4),
    controller
  };
}

function commitSubclassState(
  node:NativeMenuOwnerNode,state:NativeWindowSubclassState
):void{
  writeU32(node,8,state.window);
  writeU32(node,4,state.oldWindowProc);
}

/** Original 0x46E70C enable-on-bind and subclass registration. */
export const nativeAttachMenuOwnerWindow=defineNativeFunction(
  {
    address:'0x0046E70C',
    name:'FUN_0046e70c',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e70c.c'
  },
  (
    node:NativeMenuOwnerNode,window:number,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeMenuSubclassHost
  ):void=>{
    if(!host.isWindowEnabled(window)){
      host.enableWindow(window,true);
      writeU32(node,0x14,1);
    }
    const state=subclassState(node,node);
    nativeBindWindowController(global,state,window,{
      allocateRegistry:()=>host.allocateRegistry(),
      initializeRegistry:registry=>host.initializeRegistry(registry),
      setWindowProc:(target,procedure)=>host.setWindowProc(target,procedure),
      bind:(registry,target,controller)=>
        host.bind(registry,target,controller)
    });
    commitSubclassState(node,state);
  }
);

export interface NativeOwnerEnumerationHost
  extends NativeMenuSubclassHost {
  windowStyle(window:number):number;
  windowVisible(window:number):boolean;
  currentChild(node:NativeMenuOwnerNode):number;
  allocateOwnerNode():{
    pointer:number;
    node:NativeMenuOwnerNode;
  };
  initializeOwnerNode(node:NativeMenuOwnerNode):void;
  scene?:NativeMenuSceneState;
}

export interface NativeMenuSceneState {
  registry?:NativeWindowControllerRegistry;
}

/**
 * Original 0x46E5FF EnumThreadWindows callback. Only visible child windows
 * without an existing owner and modal role are appended to the owner chain.
 */
export const nativeProcessMenuOwnerWindow=defineNativeFunction(
  {
    address:'0x0046E5FF',
    name:'FUN_0046e5ff',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e5ff.c'
  },
  (
    window:number,state:{controller:NativeMenuOwnerNode},
    host:NativeOwnerEnumerationHost
  ):number=>{
    if((host.windowStyle(window)&0x80000000)===0)return 1;
    if(!host.windowVisible(window))return 1;
    if(nativeFindCancelDialogOwner(window,host)!==undefined)return 1;
    if(nativeIsModalMenuWindow(window,host)
      ||window===host.currentChild(state.controller)){
      return 1;
    }
    nativeAttachMenuOwnerWindow(
      state.controller,window,host.scene??{},host
    );
    const allocated=host.allocateOwnerNode();
    host.initializeOwnerNode(allocated.node);
    writeU32(state.controller,0xc,allocated.pointer);
    writeU32(allocated.node,0x10,readU32(state.controller,0x10));
    state.controller=allocated.node;
    return 1;
  }
);

/** Original 0x46E749 conditional disable and subclass removal. */
export const nativeDetachMenuOwnerWindow=defineNativeFunction(
  {
    address:'0x0046E749',
    name:'FUN_0046e749',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e749.c'
  },
  (
    node:NativeMenuOwnerNode,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeMenuSubclassHost
  ):void=>{
    if(readU32(node,0x14)!==0){
      host.enableWindow(readU32(node,8),false);
      writeU32(node,0x14,0);
    }
    const state=subclassState(node,node);
    nativeDetachWindowController(global.registry??{},state,{
      remove:(registry,window)=>host.removeWindowController(registry,window),
      setWindowProc:(window,procedure)=>host.setWindowProc(window,procedure)
    });
    commitSubclassState(node,state);
  }
);

/**
 * Original 0x46E77E recursive owner teardown. Child destruction happens before
 * the child allocation is released, then the current window is detached and
 * target +0x10 is cleared.
 */
export const nativeDestroyMenuOwnerChain=defineNativeFunction(
  {
    address:'0x0046E77E',
    name:'FUN_0046e77e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e77e.c'
  },
  (
    node:NativeMenuOwnerNode,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeMenuSubclassHost
  ):void=>{
    const pointer=readU32(node,0xc);
    if(pointer!==0){
      const child=host.resolveChild(pointer);
      if(!child)throw new RangeError(`No native menu-owner child ${pointer}`);
      nativeDestroyMenuOwnerChain(child,global,host);
      if(readU32(node,0xc)!==0)host.releaseChild(readU32(node,0xc));
      writeU32(node,0xc,0);
    }
    nativeDetachMenuOwnerWindow(node,global,host);
    writeU32(node,0x10,0);
  }
);

/** Original 0x46E9F9 modal-controller query for an existing window. */
export const nativeIsModalMenuWindow=defineNativeFunction(
  {
    address:'0x0046E9F9',
    name:'FUN_0046e9f9',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e9f9.c'
  },
  (window:number,host:NativeMenuOwnerHost):boolean=>{
    if(!host.isWindow(window))return false;
    const controller=host.lookupMenuController(window);
    return controller!==undefined&&host.isModalMenuController(controller);
  }
);

export interface NativeMenuOwnerSelectionHost
  extends NativeOwnerEnumerationHost {
  parentWindow(window:number):number;
  threadWindows(window:number):readonly number[];
  ownerParent(owner:NativeMenuOwnerNode):number;
}

/**
 * Original 0x46E523 owner-tree selection. An existing RCANCEL owner walks to
 * the topmost owned window; otherwise a non-modal parent enumerates thread
 * windows with 0x46E5FF and binds the resulting chain to the top-level parent.
 */
export const nativeSelectMenuOwner=defineNativeFunction(
  {
    address:'0x0046E523',
    name:'FUN_0046e523',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e523.c'
  },
  (
    controller:NativeMenuOwnerNode,childWindow:number,parentWindow:number,
    host:NativeMenuOwnerSelectionHost
  ):void=>{
    if(childWindow===0)return;
    writeU32(controller,0x10,childWindow);
    let owner=nativeFindCancelDialogOwner(parentWindow,host);
    if(owner===undefined){
      if(!nativeIsModalMenuWindow(parentWindow,host)){
        const state={controller};
        for(const window of host.threadWindows(parentWindow)){
          nativeProcessMenuOwnerWindow(window,state,host);
        }
        let root=parentWindow;
        let parent=host.parentWindow(root);
        while(parent!==0){
          root=parent;
          parent=host.parentWindow(root);
        }
        nativeAttachMenuOwnerWindow(state.controller,root,host.scene??{},host);
      }else{
        nativeAttachMenuOwnerWindow(controller,parentWindow,host.scene??{},host);
      }
      return;
    }
    let selected:number;
    do{
      selected=host.ownerParent(owner);
      owner=nativeFindCancelDialogOwner(selected,host);
    }while(owner!==undefined);
    nativeAttachMenuOwnerWindow(controller,selected,host.scene??{},host);
  }
);

export interface NativeMenuOwnerActivationHost
  extends NativeMenuOwnerHost, NativeMenuSubclassHost {
  parentWindow(window:number):number;
  activateOwner(
    owner:NativeMenuOwnerNode,window:number,parent:number
  ):void;
  cursor(kind:number):unknown;
  setCursor(cursor:unknown):unknown;
}

/** Original 0x46E982 parent re-enable, owner activation and cursor restore. */
export const nativeRestoreMenuOwnerActivation=defineNativeFunction(
  {
    address:'0x0046E982',
    name:'FUN_0046e982',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e982.c'
  },
  (
    controller:NativeMenuOwnerNode,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeMenuOwnerActivationHost
  ):void=>{
    const window=readU32(controller,4);
    const parent=host.parentWindow(window);
    host.enableWindow(parent,true);
    if(parent!==0)host.activateOwner(childNode(controller),window,parent);
    host.setCursor(host.cursor(0x7f00));
  }
);

/** Original 0x46E9DB child-chain destruction followed by controller release. */
export const nativeDestroyMenuOwnerController=defineNativeFunction(
  {
    address:'0x0046E9DB',
    name:'FUN_0046e9db',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e9db.c'
  },
  (
    controller:NativeMenuOwnerNode,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeMenuSubclassHost&{
      destroyController(controller:NativeMenuController,value:number):void;
    }
  ):void=>{
    nativeDestroyMenuOwnerChain(childNode(controller),global,host);
    nativeReleaseMenuController(controller,{
      ...host,
      parentWindow:()=>0,
      activateWindow:()=>undefined,
      destroyWindow:()=>undefined,
      hideWindow:()=>undefined,
      setParent:()=>undefined,
      finish:()=>undefined
    });
  }
);

export interface NativeMenuOwnerDispatchHost {
  childWindow(controller:NativeMenuOwnerNode):number;
  ownerParent(owner:NativeMenuOwnerNode):number;
  getActiveWindow():number;
  setActiveWindow(window:number):void;
  sendMessage(
    window:number,message:number,wParam:number,lParam:number
  ):number;
  base(message:number,wParam:number,lParam:number):number;
}

/** Original 0x46E3C8 modal owner window-procedure delegation. */
export const nativeDispatchMenuOwnerMessage=defineNativeFunction(
  {
    address:'0x0046E3C8',
    name:'FUN_0046e3c8',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e3c8.c'
  },
  (
    controller:NativeMenuOwnerNode,message:number,wParam:number,lParam:number,
    host:NativeMenuOwnerDispatchHost&NativeMenuOwnerHost
  ):number=>{
    if(message<0xa6){
      if(message!==0xa5){
        if(message===0x20){
          const notification=lParam>>>16;
          if(notification===0x204){
            host.sendMessage(
              host.childWindow(controller),0x20,wParam,lParam
            );
            return 0;
          }
          if(notification===0x205){
            return host.sendMessage(
              host.childWindow(controller),0x111,2,0
            );
          }
        }else if(message===0x21){
          let window=host.childWindow(controller);
          let owner=host.ownerForWindow(window);
          while(owner){
            window=host.ownerParent(owner);
            owner=host.ownerForWindow(window);
          }
          if(window!==host.getActiveWindow())host.setActiveWindow(window);
          return 4;
        }
        return host.base(message,wParam,lParam);
      }
    }else if(message===0x111){
      if((wParam&0xffff)===2){
        return host.sendMessage(host.childWindow(controller),0x111,2,0);
      }
      return host.base(message,wParam,lParam);
    }else if(message!==0x205){
      return host.base(message,wParam,lParam);
    }
    host.sendMessage(host.childWindow(controller),message,wParam,lParam);
    return host.base(message,wParam,lParam);
  }
);

export interface NativeMenuDragState {
  cursor:unknown;
  offsetX:number;
  offsetY:number;
}

export interface NativeMenuDragHost {
  getCapture():number;
  setCapture(window:number):void;
  releaseCapture():void;
  cursor(kind:number):unknown;
  setCursor(cursor:unknown):unknown;
  clientToScreen(window:number,x:number,y:number):{x:number;y:number};
  setWindowPosition(window:number,x:number,y:number,flags:number):void;
  sendCommand(window:number,value:number):number;
}

/** Original 0x46E81F menu drag capture and WM_SETCURSOR close branch. */
export const nativeDragMenuOwner=defineNativeFunction(
  {
    address:'0x0046E81F',
    name:'FUN_0046e81f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046e81f.c'
  },
  (
    controller:NativeMenuOwnerNode,message:number,wParam:number,lParam:number,
    state:NativeMenuDragState,host:NativeMenuDragHost
  ):number=>{
    const window=readU32(controller,4);
    if(message<0x201){
      if(message===0x200&&host.getCapture()===window){
        const point=host.clientToScreen(
          window,lParam&0xffff,(lParam>>>16)&0xffff
        );
        host.setWindowPosition(
          window,point.x-state.offsetX,point.y-state.offsetY,5
        );
      }else if(message===0x20&&(lParam>>>16)===0x205){
        host.sendCommand(window,2);
      }
    }else if(message===0x201){
      host.setCapture(window);
      state.cursor=host.setCursor(host.cursor(0x7f86));
      state.offsetX=lParam&0xffff;
      state.offsetY=(lParam>>>16)&0xffff;
    }else if(message===0x202&&host.getCapture()===window){
      host.setCursor(state.cursor);
      host.releaseCapture();
    }
    void wParam;
    return 0;
  }
);

export interface NativeModalForwardHost {
  dispatchModal(
    modal:number,window:number,message:number,wParam:number,lParam:number
  ):number;
  base(message:number,wParam:number,lParam:number):number;
}

function forwardModal(
  controller:NativeMenuOwnerNode,message:number,wParam:number,lParam:number,
  host:NativeModalForwardHost,offset:number
):number{
  const modal=readU32(controller,offset);
  const window=readU32(controller,4);
  if(host.dispatchModal(modal,window,message,wParam,lParam)===0){
    return host.base(message,wParam,lParam);
  }
  return 1;
}

/** Original 0x46EA3D modal dispatch at controller +0x24. */
export const nativeForwardMenuModalMessage=defineNativeFunction(
  {
    address:'0x0046EA3D',
    name:'FUN_0046ea3d',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046ea3d.c'
  },
  (
    controller:NativeMenuOwnerNode,message:number,wParam:number,lParam:number,
    host:NativeModalForwardHost
  ):number=>forwardModal(controller,message,wParam,lParam,host,0x24)
);

/** Original 0x46EB1A second modal forwarding variant. */
export const nativeForwardMenuModalMessageAlternate=defineNativeFunction(
  {
    address:'0x0046EB1A',
    name:'FUN_0046eb1a',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046eb1a.c'
  },
  (
    controller:NativeMenuOwnerNode,message:number,wParam:number,lParam:number,
    host:NativeModalForwardHost
  ):number=>forwardModal(controller,message,wParam,lParam,host,0x24)
);

export interface NativeModalInitializeHost extends NativeModalForwardHost {
  dialogItem(window:number,control:number):number;
}

function initializeModal(
  controller:NativeMenuOwnerNode,host:NativeModalInitializeHost,
  offset:number
):void{
  const window=readU32(controller,4);
  const item=host.dialogItem(window,0x521);
  host.dispatchModal(readU32(controller,offset),window,0x110,item,0x521);
}

/** Original 0x46EA8E modal control-0x521 initialization. */
export const nativeInitializeMenuModal=defineNativeFunction(
  {
    address:'0x0046EA8E',
    name:'FUN_0046ea8e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046ea8e.c'
  },
  (
    controller:NativeMenuOwnerNode,host:NativeModalInitializeHost
  ):void=>initializeModal(controller,host,0x24)
);

/** Original 0x46EB6B alternate modal control-0x521 initialization. */
export const nativeInitializeMenuModalAlternate=defineNativeFunction(
  {
    address:'0x0046EB6B',
    name:'FUN_0046eb6b',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046eb6b.c'
  },
  (
    controller:NativeMenuOwnerNode,host:NativeModalInitializeHost
  ):void=>initializeModal(controller,host,0x24)
);

export interface NativeMenuOwnerPaintHost {
  drawWindowBackground(context:unknown,window:unknown):void;
  paintNested(context:unknown,window:unknown,modal:number):void;
}

/** Original 0x46EACC owner background then nested paint call order. */
export const nativePaintMenuOwner=defineNativeFunction(
  {
    address:'0x0046EACC',
    name:'FUN_0046eacc',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046eacc.c'
  },
  (
    controller:NativeMenuOwnerNode,context:unknown,window:unknown,
    host:NativeMenuOwnerPaintHost
  ):void=>{
    host.drawWindowBackground(context,window);
    host.paintNested(context,window,readU32(controller,0x24));
  }
);
