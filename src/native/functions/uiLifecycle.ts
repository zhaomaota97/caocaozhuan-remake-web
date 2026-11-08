import {defineNativeFunction} from '../registry';

export interface NativeUiLifecycleState {
  bytes:Uint8Array;
}

export interface NativeUiLifecycleHost {
  call(address:string,...args:unknown[]):unknown;
}

function writeDword(
  state:NativeUiLifecycleState,offset:number,value:number
):void{
  if(state.bytes.length<offset+4){
    throw new RangeError('Native UI lifecycle record is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/**
 * Original 0x472F50 two-vector UI object constructor.
 */
export const nativeConstructUiObject472f50=defineNativeFunction(
  {
    address:'0x00472F50',name:'FUN_00472f50',
    evidence:
      'docs/native-main/pseudocode/00472f50.c; exact 0x403380/0x481440 ' +
      'constructor offsets and field writes'
  },
  (
    state:NativeUiLifecycleState,host:NativeUiLifecycleHost
  ):NativeUiLifecycleState=>{
    if(state.bytes.length<0xd0){
      throw new RangeError('Native UI object record is truncated');
    }
    host.call(
      '403380',state.bytes.subarray(0x30),0x20,3,'472ff0'
    );
    host.call(
      '481440',state.bytes.subarray(0x90),0x14,3,'463322'
    );
    writeDword(state,0,0x00487278);
    writeDword(state,4,0);
    writeDword(state,0x20,0);
    writeDword(state,0x24,0);
    state.bytes[0x28]=3;
    writeDword(state,0x2c,0);
    return state;
  }
);

/** Original 0x4730D0 derived UI object constructor. */
export const nativeConstructUiObject4730d0=defineNativeFunction(
  {
    address:'0x004730D0',name:'FUN_004730d0',
    evidence:'docs/native-main/pseudocode/004730d0.c'
  },
  (
    state:NativeUiLifecycleState,host:NativeUiLifecycleHost
  ):NativeUiLifecycleState=>{
    nativeConstructUiObject472f50(state,host);
    writeDword(state,0,0x00487400);
    return state;
  }
);

export interface NativeUiRecoveryState {
  alternateWindow:unknown;
}

/**
 * Original 0x474BA7 create alternate UI only when its global handle is null.
 */
export const nativeRecoverAlternateUi474ba7=defineNativeFunction(
  {
    address:'0x00474BA7',name:'FUN_00474ba7',
    evidence:
      'docs/native-main/pseudocode/00474ba7.c; null-global gate and exact ' +
      '0x474AF0/0x47C0E9/0x42B7B7 order'
  },
  (
    state:NativeUiRecoveryState,host:NativeUiLifecycleHost
  ):void=>{
    if(state.alternateWindow)return;
    if(host.call('474af0',0x0048e878,0x0048e860,1)!==0){
      host.call('47c0e9');
      host.call('42b7b7');
    }
  }
);

export interface NativeToolbarCreateState {
  parent:unknown;
  window:unknown;
  childA:unknown;
  childB:unknown;
  childC:unknown;
}

export interface NativeToolbarLifecycleHost {
  moduleHandle:unknown;
  isWindow(window:unknown):boolean;
  showWindow(window:unknown,command:number):void;
  destroyWindow(window:unknown):void;
  initCommonControls():void;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x476063 toolbar and three child-control construction.
 */
export const nativeCreateToolbar476063=defineNativeFunction(
  {
    address:'0x00476063',name:'FUN_00476063',
    evidence:
      'docs/native-main/pseudocode/00476063.c; exact toolbar and three ' +
      '0x462A32 child-control arguments'
  },
  (
    state:NativeToolbarCreateState,host:NativeToolbarLifecycleHost
  ):unknown=>{
    if(host.isWindow(state.window))return state.window;
    host.call(
      '46359e',state,state.parent,0x50000100,0x71,0x0d,
      host.moduleHandle,0x12e,0x0048ea78,0x0f,0x18,0x18,0,0,0x14
    );
    if(!state.window)return state.window;
    host.call('46367b',state,0x38);
    host.call(
      '462a32',state.childA,state.window,0x004b5fdc,4,0x196,1,
      0x00486828,0x0048682c,0
    );
    host.call(
      '462a32',state.childB,state.window,0x004b6014,0x12,
      0x00486900,0x00486904,0x00486908,0x0048690c,0
    );
    host.call(
      '462a32',state.childC,state.window,0x004b6018,0x13,
      0x00486910,0x00486914,0x80,0x0048691c,0
    );
    return state.window;
  }
);

export interface NativeGlobalToolbarState {
  window:unknown;
}

/** Original 0x4761D9 global toolbar creation wrapper. */
export const nativeCreateGlobalToolbar4761d9=defineNativeFunction(
  {
    address:'0x004761D9',name:'FUN_004761d9',
    evidence:'docs/native-main/pseudocode/004761d9.c'
  },
  (
    global:NativeGlobalToolbarState,parent:unknown,
    state:NativeToolbarCreateState,host:NativeToolbarLifecycleHost
  ):boolean=>{
    state.parent=parent;
    global.window=nativeCreateToolbar476063(state,host);
    return global.window!==0
      &&global.window!==undefined
      &&global.window!==null;
  }
);

/** Original 0x47645E toolbar destroy/recreate sequence. */
export const nativeRecreateGlobalToolbar47645e=defineNativeFunction(
  {
    address:'0x0047645E',name:'FUN_0047645e',
    evidence:'docs/native-main/pseudocode/0047645e.c'
  },
  (
    global:NativeGlobalToolbarState,mainWindow:unknown,
    state:NativeToolbarCreateState,host:NativeToolbarLifecycleHost
  ):void=>{
    host.showWindow(global.window,0);
    host.destroyWindow(global.window);
    nativeCreateGlobalToolbar4761d9(
      global,mainWindow,state,host
    );
    host.call('SendMessageA',global.window,5,0,0);
    host.showWindow(global.window,5);
    host.call('4759bc',0);
  }
);

export interface NativeCommonControlsHost {
  initCommonControls():void;
  createToolbar(parent:unknown):boolean;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x476894 common-controls and toolbar session bootstrap.
 */
export const nativeInitializeCommonControls476894=defineNativeFunction(
  {
    address:'0x00476894',name:'FUN_00476894',
    evidence:
      'docs/native-main/pseudocode/00476894.c; exact common-control, toolbar ' +
      'and 0x4759BC success/failure order'
  },
  (parent:unknown,host:NativeCommonControlsHost):0|-1=>{
    host.initCommonControls();
    if(!host.createToolbar(parent))return -1;
    host.call('4759bc',0);
    return 0;
  }
);

export interface NativeMainWindowResizeState {
  mainWindow:unknown;
  toolbarWindow:unknown;
}

export interface NativeMainWindowResizeHost {
  isIconic(window:unknown):boolean;
  showWindow(window:unknown,command:number):void;
  setWindowPosition(
    window:unknown,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  setWindowTextBytes(window:unknown,text:Uint8Array):void;
  updateWindow(window:unknown):void;
  maxTrackRect():{
    left:number;top:number;right:number;bottom:number;
  };
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x47BB9F maximized main-window and toolbar resize.
 */
export const nativeApplyMaximizedWindow47bb9f=defineNativeFunction(
  {
    address:'0x0047BB9F',name:'FUN_0047bb9f',
    evidence:
      'docs/native-main/pseudocode/0047bb9f.c; exact tracked rectangle, ' +
      '0x62 position flags and 0x0048E848 title bytes'
  },
  (
    state:NativeMainWindowResizeState,host:NativeMainWindowResizeHost
  ):void=>{
    const rect=host.maxTrackRect();
    const width=rect.right-rect.left;
    const height=rect.bottom-rect.top;
    if(host.isIconic(state.mainWindow)){
      host.showWindow(state.mainWindow,9);
    }
    host.setWindowPosition(
      state.mainWindow,0,0,width,height+1,0x62
    );
    host.sendMessage(
      state.toolbarWindow,5,0,width|(height*0x100)
    );
    host.setWindowTextBytes(
      state.mainWindow,
      Uint8Array.of(0xc8,0xfd,0xb9,0xfa,0xd6,0xbe,0xb2,0xdc,0xb2,0xd9,0)
    );
    host.updateWindow(state.mainWindow);
  }
);

export interface NativeApplicationStartHost {
  call(address:string,...args:unknown[]):number;
  capturedReturnValue:number;
}

/**
 * Original 0x4755B4 application-start transaction.
 *
 * The native success path returns uninitialized stack local `[ebp-0x14]`.
 * A live capture is required; the failure path returns zero.
 */
export const nativeStartApplication4755b4=defineNativeFunction(
  {
    address:'0x004755B4',name:'FUN_004755b4',
    evidence:
      'docs/native-main/pseudocode/004755b4.c; success return is native ' +
      'stack-residual [ebp-0x14]'
  },
  (
    instance:unknown,previousInstance:number,
    host:NativeApplicationStartHost,
    commandLine?:unknown,showWindow?:number
  ):number=>{
    if(host.call('475264',instance,previousInstance)===0)return 0;
    host.call('47eaba','474ba7');
    host.call('42b941');
    host.call('425fa8');
    return host.capturedReturnValue|0;
  }
);

export interface NativeApplicationWindowState {
  moduleHandle:unknown;
  mainWindow:unknown;
}

export interface NativeApplicationWindowHost {
  findExistingWindow():unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  isIconic(window:unknown):boolean;
  lastActivePopup(window:unknown):unknown;
  bringWindowToTop(window:unknown):void;
  showMessageDialog(messageId:number):void;
  setModuleHandle(module:unknown):void;
  acquireScreenDC():unknown;
  deviceBitsPerPixel(dc:unknown):number;
  releaseScreenDC(dc:unknown):void;
  registerWindowClass(
    style:number,procedure:string,module:unknown,
    iconId:number,background:number,menuName:string,className:string
  ):boolean;
  workArea():{
    left:number;top:number;right:number;bottom:number;
  };
  setSourceExtent(width:number,height:number):void;
  createMainWindow(module:unknown,style:number):unknown;
  systemMetrics():{
    workLeft:number;workTop:number;workRight:number;workBottom:number;
    left:number;top:number;right:number;bottom:number;
  };
  setWindowRect(
    window:unknown,x:number,y:number,width:number,height:number,
    reason:number
  ):void;
  setScreenExtent(width:number,height:number):void;
  setWorkspaceRect(width:number,height:number):void;
  adjustWindowRect(x:number,y:number,enabled:boolean):void;
  createCursors():boolean;
  initializeInput(module:unknown):boolean;
  initializeCommonControls(window:unknown):boolean;
  setTimer(window:unknown,id:number,milliseconds:number):void;
}

/**
 * Original 0x475264 application class/window creation transaction.
 */
export const nativeCreateApplicationWindow475264=defineNativeFunction(
  {
    address:'0x00475264',name:'FUN_00475264',
    evidence:
      'docs/native-main/pseudocode/00475264.c; exact existing-window, class, ' +
      'screen-size, workspace, cursor, input, toolbar and timer order'
  },
  (
    state:NativeApplicationWindowState,module:unknown,mode:number,
    host:NativeApplicationWindowHost
  ):0|1=>{
    const existing=host.findExistingWindow();
    if(existing){
      if(host.isIconic(existing)){
        host.sendMessage(existing,0x112,0xf120,0);
      }
      const popup=host.lastActivePopup(existing);
      host.bringWindowToTop(existing);
      if(popup!==existing)host.bringWindowToTop(popup);
      host.showMessageDialog(0x0048e958);
      return 0;
    }
    state.moduleHandle=module;
    host.setModuleHandle(module);
    const dc=host.acquireScreenDC();
    if(dc){
      const bits=host.deviceBitsPerPixel(dc);
      host.releaseScreenDC(dc);
      if(bits<8){
        host.showMessageDialog(0x0048e964);
        return 0;
      }
    }
    if(mode===0){
      if(!host.registerWindowClass(
        0x100b,'474e57',module,0x89,6,'APPMENU','Ekd5'
      ))return 0;
    }
    const work=host.workArea();
    const workWidth=work.right-work.left;
    const workHeight=work.bottom-work.top;
    if(workWidth<0x280||workHeight<0x188){
      host.showMessageDialog(0x0048e988);
      return 0;
    }
    const sourceWidth=(
      (Math.trunc((workWidth+(workWidth>>31&0x0f))/16)+1)*16
    )>>>0;
    let sourceHeight=(
      (Math.trunc((workHeight+(workHeight>>31&0x0f))/16)+1)*16
    )>>>0;
    if(sourceHeight<0x1e0)sourceHeight=0x1e0;
    host.setSourceExtent(sourceWidth,sourceHeight);
    state.mainWindow=host.createMainWindow(
      module,0x023f0000
    );
    if(!state.mainWindow)return 0;

    const metrics=host.systemMetrics();
    const availableWidth=
      metrics.workRight-metrics.workLeft;
    const availableHeight=
      metrics.workBottom-metrics.workTop;
    let targetWidth=(
      (Math.trunc(
        (availableWidth+(availableWidth>>31&0x0f))/16
      )+1)*16
    )>>>0;
    let targetHeight=(
      (Math.trunc(
        (availableHeight+(availableHeight>>31&0x0f))/16
      )+1)*16
    )>>>0;
    if(targetWidth<0x280)targetWidth=0x280;
    if(targetHeight<0x1e0)targetHeight=0x1e0;
    host.setWindowRect(
      state.mainWindow,0,0,targetWidth,targetHeight,1
    );
    host.setScreenExtent(availableWidth,availableHeight);
    host.adjustWindowRect(availableWidth,availableHeight,false);
    host.setWorkspaceRect(
      Math.min(sourceWidth,availableWidth),
      Math.min(sourceHeight,availableHeight)-0x28
    );
    if(!host.createCursors())return 0;
    if(!host.initializeInput(module))return 0;
    if(!host.initializeCommonControls(state.mainWindow))return 0;
    host.setTimer(state.mainWindow,999,500);
    return 1;
  }
);
