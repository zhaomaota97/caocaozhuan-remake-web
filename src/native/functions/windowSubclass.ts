import {defineNativeFunction} from '../registry';

export interface NativeWindowControllerRecord {
  next?:NativeWindowControllerRecord;
  window:number;
  controller:unknown;
}

export interface NativeWindowControllerRegistry {
  head?:NativeWindowControllerRecord;
}

/** Original 0x462650 linked-list controller lookup. */
export const nativeFindWindowController=defineNativeFunction(
  {
    address:'0x00462650',name:'FUN_00462650',
    evidence:'docs/native-main/pseudocode/00462650.c'
  },
  (
    registry:NativeWindowControllerRegistry,window:number
  ):unknown|undefined=>{
    let record=registry.head;
    while(record){
      if(record.window===window)return record.controller;
      record=record.next;
    }
    return undefined;
  }
);

export interface NativeControllerListHost {
  allocateNode?(
    window:number,controller:unknown
  ):NativeWindowControllerRecord|undefined;
  releaseNode?(node:NativeWindowControllerRecord):void;
}

/**
 * Original 0x46254D controller-list insertion. Empty lists allocate the head.
 * Existing lists append after the terminal node unless the window is already
 * present. The native path returns one even when node allocation fails.
 */
export const nativeInsertWindowController=defineNativeFunction(
  {
    address:'0x0046254D',name:'FUN_0046254d',
    evidence:'docs/native-main/pseudocode/0046254d.c'
  },
  (
    registry:NativeWindowControllerRegistry,window:number,
    controller:unknown,host:NativeControllerListHost
  ):0|1=>{
    const allocate=host.allocateNode
      ??((window,controller)=>({window,controller}));
    if(!registry.head){
      registry.head=allocate(window,controller);
      return 1;
    }
    let node=registry.head;
    while(node.window!==window){
      if(!node.next){
        node.next=allocate(window,controller);
        return 1;
      }
      node=node.next;
    }
    return 0;
  }
);

/**
 * Original 0x462696 controller-list removal. Head removal replaces the head;
 * interior removal links the predecessor to the successor. The detached node
 * next pointer is cleared before the native node destructor runs.
 */
export const nativeRemoveWindowController=defineNativeFunction(
  {
    address:'0x00462696',name:'FUN_00462696',
    evidence:'docs/native-main/pseudocode/00462696.c'
  },
  (
    registry:NativeWindowControllerRegistry,window:number,
    host:NativeControllerListHost
  ):0|1=>{
    let node=registry.head;
    if(!node){
      throw new RangeError('Native window-controller registry is empty');
    }
    if(node.window===window){
      registry.head=node.next;
      node.next=undefined;
      host.releaseNode?.(node);
      return 1;
    }
    while(node.next){
      if(node.next.window===window){
        const detached=node.next;
        node.next=detached.next;
        detached.next=undefined;
        host.releaseNode?.(detached);
        return 1;
      }
      node=node.next;
    }
    return 0;
  }
);

export interface NativeWindowSubclassState {
  window:number;
  oldWindowProc:number;
  controller:unknown;
}

export interface NativeWindowSubclassGlobal {
  registry?:NativeWindowControllerRegistry;
}

export interface NativeWindowSubclassHost extends NativeControllerListHost {
  allocateRegistry():NativeWindowControllerRegistry;
  initializeRegistry(registry:NativeWindowControllerRegistry):void;
  setWindowProc(window:number,procedure:number):number;
  /** Retained for existing hosts; native binding now calls 0x46254D directly. */
  bind?(
    registry:NativeWindowControllerRegistry,window:number,controller:unknown
  ):void;
}

/** Original 0x46280A global registry creation and window subclass binding. */
export const nativeBindWindowController=defineNativeFunction(
  {
    address:'0x0046280A',name:'FUN_0046280a',
    evidence:'docs/native-main/pseudocode/0046280a.c'
  },
  (
    global:NativeWindowSubclassGlobal,state:NativeWindowSubclassState,
    window:number,host:NativeWindowSubclassHost
  ):void=>{
    if(!global.registry){
      global.registry=host.allocateRegistry();
      host.initializeRegistry(global.registry);
    }
    state.window=window;
    state.oldWindowProc=host.setWindowProc(window,0x462934);
    nativeInsertWindowController(
      global.registry,window,state.controller,host
    );
  }
);

/** Original 0x463636 controller attachment wrapper. */
export const nativeAttachWindowController=defineNativeFunction(
  {
    address:'0x00463636',name:'FUN_00463636',
    evidence:'docs/native-main/pseudocode/00463636.c'
  },
  (
    global:NativeWindowSubclassGlobal,state:NativeWindowSubclassState,
    window:number,host:NativeWindowSubclassHost
  ):void=>{
    nativeBindWindowController(global,state,window,host);
  }
);

/** Original 0x462904 controller lookup with a null-object fallback. */
export const nativeFindWindowControllerOrZero=defineNativeFunction(
  {
    address:'0x00462904',name:'FUN_00462904',
    evidence:'docs/native-main/pseudocode/00462904.c'
  },
  (
    registry:NativeWindowControllerRegistry,window:number
  ):unknown=>nativeFindWindowController(registry,window)??0
);

export interface NativeChildControllerBindState {
  parentWindow:unknown;
  controller:NativeWindowSubclassState;
}

export interface NativeChildControllerBindHost
  extends NativeWindowSubclassHost {
  childWindowFromPoint(parent:unknown,x:number,y:number):number;
}

/**
 * Original 0x464A44 child-controller bind. Point (0,0) is queried against the
 * stored parent; null/self results are ignored, otherwise the embedded
 * controller at +0x40 is bound through 0x46280A.
 */
export const nativeBindChildWindowController=defineNativeFunction(
  {
    address:'0x00464A44',name:'FUN_00464a44',
    evidence:'docs/native-main/pseudocode/00464a44.c'
  },
  (
    state:NativeChildControllerBindState,
    global:NativeWindowSubclassGlobal,
    host:NativeChildControllerBindHost
  ):void=>{
    const child=host.childWindowFromPoint(state.parentWindow,0,0);
    if(child===0||child===state.parentWindow)return;
    nativeBindWindowController(global,state.controller,child,host);
  }
);

export interface NativeWindowSubclassProcHost extends NativeControllerListHost {
  dispatch(
    controller:unknown,message:number,wParam:unknown,lParam:unknown
  ):number;
  stateController(controller:unknown):NativeWindowSubclassState;
  setWindowProc(window:number,procedure:number):number;
}

/**
 * Original 0x462934 subclass window procedure. WM_DESTROY forwards first,
 * then unsubclasses and clears the controller's window field.
 */
export const nativeWindowSubclassProc=defineNativeFunction(
  {
    address:'0x00462934',name:'FUN_00462934',
    evidence:'docs/native-main/pseudocode/00462934.c'
  },
  (
    registry:NativeWindowControllerRegistry,window:number,message:number,
    wParam:unknown,lParam:unknown,host:NativeWindowSubclassProcHost
  ):number=>{
    const controller=nativeFindWindowController(registry,window);
    if(controller===undefined){
      throw new RangeError(`No native window controller for ${window}`);
    }
    const result=host.dispatch(controller,message,wParam,lParam);
    if(message===2){
      const state=host.stateController(controller);
      nativeDetachWindowController(registry,state,host);
      state.window=0;
    }
    return result;
  }
);

export interface NativeWindowSubclassDetachHost
  extends NativeControllerListHost {
  setWindowProc(window:number,procedure:number):number;
}

/** Original 0x4628BE remove subclass and restore the previous WndProc. */
export const nativeDetachWindowController=defineNativeFunction(
  {
    address:'0x004628BE',name:'FUN_004628be',
    evidence:'docs/native-main/pseudocode/004628be.c'
  },
  (
    registry:NativeWindowControllerRegistry,
    state:NativeWindowSubclassState,host:NativeWindowSubclassDetachHost
  ):void=>{
    if(state.oldWindowProc===0)return;
    nativeRemoveWindowController(registry,state.window,host);
    host.setWindowProc(state.window,state.oldWindowProc);
    state.oldWindowProc=0;
  }
);

export interface NativeOriginalWindowProcHost {
  callWindowProc(
    procedure:number,window:number,message:number,
    wParam:unknown,lParam:unknown
  ):void;
}

/**
 * Original 0x4629DF stored-window-proc call. The controller fields, not the
 * caller's window argument, supply both the procedure and destination HWND.
 */
export const nativeCallOriginalWindowProc=defineNativeFunction(
  {
    address:'0x004629DF',name:'FUN_004629df',
    evidence:'docs/native-main/pseudocode/004629df.c'
  },
  (
    state:NativeWindowSubclassState,message:number,wParam:unknown,
    lParam:unknown,host:NativeOriginalWindowProcHost
  ):void=>{
    host.callWindowProc(
      state.oldWindowProc,state.window,message,wParam,lParam
    );
  }
);
