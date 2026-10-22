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

export interface NativeWindowSubclassState {
  window:number;
  oldWindowProc:number;
  controller:unknown;
}

export interface NativeWindowSubclassGlobal {
  registry?:NativeWindowControllerRegistry;
}

export interface NativeWindowSubclassHost {
  allocateRegistry():NativeWindowControllerRegistry;
  initializeRegistry(registry:NativeWindowControllerRegistry):void;
  setWindowProc(window:number,procedure:number):number;
  bind(
    registry:NativeWindowControllerRegistry,window:number,controller:unknown
  ):void;
}

/** Original 0x46280A global registry creation and window subclass binding. */
export const nativeBindWindowController=defineNativeFunction(
  {
    address:'0x0046280A',name:'FUN_0046280a',status:'partial',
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
    host.bind(global.registry,window,state.controller);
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
    address:'0x00464A44',name:'FUN_00464a44',status:'partial',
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

export interface NativeWindowSubclassProcHost {
  dispatch(
    controller:unknown,message:number,wParam:unknown,lParam:unknown
  ):number;
  detach(controller:unknown):void;
  clearControllerWindow(controller:unknown):void;
}

/**
 * Original 0x462934 subclass window procedure. WM_DESTROY forwards first,
 * then unsubclasses and clears the controller's window field.
 */
export const nativeWindowSubclassProc=defineNativeFunction(
  {
    address:'0x00462934',name:'FUN_00462934',status:'partial',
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
      host.detach(controller);
      host.clearControllerWindow(controller);
    }
    return result;
  }
);

export interface NativeWindowSubclassDetachHost {
  remove(registry:NativeWindowControllerRegistry,window:number):void;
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
    host.remove(registry,state.window);
    host.setWindowProc(state.window,state.oldWindowProc);
    state.oldWindowProc=0;
  }
);

export interface NativeOriginalWindowProcHost {
  callWindowProc(
    procedure:number,window:number,message:number,
    wParam:unknown,lParam:unknown
  ):number;
}

/**
 * Original 0x4629DF stored-window-proc call. The controller fields, not the
 * caller's window argument, supply both the procedure and destination HWND.
 */
export const nativeCallOriginalWindowProc=defineNativeFunction(
  {
    address:'0x004629DF',name:'FUN_004629df',status:'partial',
    evidence:'docs/native-main/pseudocode/004629df.c'
  },
  (
    state:NativeWindowSubclassState,message:number,wParam:unknown,
    lParam:unknown,host:NativeOriginalWindowProcHost
  ):number=>host.callWindowProc(
    state.oldWindowProc,state.window,message,wParam,lParam
  )
);
