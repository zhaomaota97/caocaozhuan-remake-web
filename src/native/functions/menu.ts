import {defineNativeFunction} from '../registry';
import {
  nativeClearConfigBits0Through3,nativeSetConfigBits0Through3,
  nativeSceneDword520,nativeSceneSetDword04,
  type NativeRecord
} from './recordFields';
import {nativePointerIsNull} from './miscNativeFunctions';

export interface NativeToolbarMenuHost {
  send(windowHandle:number,message:number,id:number,lparam:number):void;
}

const NATIVE_TOOLBAR_WINDOW=0x004b6a8c;
const NATIVE_TOOLBAR_IDS=[0x65,0x66,0x6b,0x69,0x9cd3,0x9cd6,0x9cd7,0x6a,0x6c,0x6d,0x6e,0x6f];
const NATIVE_MODE_TWO_IDS=[0x6c,0x6d,0x6e,0x6f];

/** Original 0x475B17 toolbar/menu command enable pass. */
export const nativeSetToolbarMenuState=defineNativeFunction(
  {
    address:'0x00475B17',
    name:'FUN_00475b17',
    evidence:'docs/native-main/pseudocode/00475b17.c'
  },
  (mode:number,runtimeModeIsThree:()=>boolean,host:NativeToolbarMenuHost):void=>{
    const value=mode&0xffff;
    for(const id of NATIVE_TOOLBAR_IDS){
      host.send(NATIVE_TOOLBAR_WINDOW,0x401,id,value);
    }
    if(mode!==0&&!runtimeModeIsThree()){
      for(const id of NATIVE_MODE_TWO_IDS){
        host.send(NATIVE_TOOLBAR_WINDOW,0x401,id,0);
      }
    }
  }
);

export interface NativeApplicationMenuHost {
  setEnabled(group:number,item:number,enabled:boolean):void;
  refresh():void;
}

/** Original 0x4759BC top-level menu enable state. */
export const nativeSetApplicationMenuState=defineNativeFunction(
  {
    address:'0x004759BC',
    name:'FUN_004759bc',
    evidence:'docs/native-main/pseudocode/004759bc.c'
  },
  (
    mode:number,
    runtimeModeIsThree:()=>boolean,
    toolbar:NativeToolbarMenuHost,
    menu:NativeApplicationMenuHost
  ):void=>{
    nativeSetToolbarMenuState(mode,runtimeModeIsThree,toolbar);
    const enabled=mode!==0;
    for(let item=0;item<3;item++)menu.setEnabled(0,item,enabled);
    menu.setEnabled(1,0x6b,enabled);
    const runtimeMode=runtimeModeIsThree();
    if(mode!==0&&!runtimeMode){
      menu.setEnabled(1,0x6e,true);
      menu.setEnabled(1,0x6d,true);
    }else{
      menu.setEnabled(1,0x6e,enabled);
      menu.setEnabled(1,0x6d,enabled);
    }
    for(let item=0;item<6;item++)menu.setEnabled(2,item,enabled);
    if(!runtimeMode&&mode!==0){
      menu.setEnabled(2,0x6a,true);
      menu.setEnabled(2,0x6c,true);
    }
    menu.refresh();
  }
);

export interface NativeTopMenuSyncHost
  extends NativeToolbarMenuHost,NativeApplicationMenuHost {
  menuChecked():boolean;
  runtimeModeIsThree():boolean;
  state():{value:number};
  configRecord():NativeRecord;
}

/** Original 0x426B35 top-level menu/configuration synchronization. */
export const nativeSynchronizeTopMenu426b35=defineNativeFunction(
  {
    address:'0x00426B35',name:'FUN_00426b35',
    evidence:'docs/native-main/pseudocode/00426b35.c'
  },
  (mode:number,host:NativeTopMenuSyncHost):void=>{
    const checked=host.menuChecked();
    if(!checked&&mode===1)return;
    if(checked&&mode===0)return;
    nativeSetApplicationMenuState(
      mode,host.runtimeModeIsThree,host,host
    );
    if(!nativePointerIsNull(host.state().value)){
      if(mode===0)nativeSetConfigBits0Through3(host.configRecord());
      else nativeClearConfigBits0Through3(host.configRecord());
    }
  }
);

export interface NativeMainMenuResourceHost {
  getMenu(window:unknown):unknown;
  loadMenu(instance:unknown,name:string):unknown;
  setMenu(window:unknown,menu:unknown):void;
  drawMenuBar(window:unknown):void;
  destroyMenu(menu:unknown):void;
}

/**
 * Original 0x475967 application-menu replacement. The previous menu is read
 * first; APPMENU is loaded, installed and drawn before old-menu destruction.
 */
export const nativeLoadApplicationMenu=defineNativeFunction(
  {
    address:'0x00475967',name:'FUN_00475967',
    evidence:'docs/native-main/pseudocode/00475967.c'
  },
  (
    mainWindow:unknown,instance:unknown,host:NativeMainMenuResourceHost
  ):void=>{
    const previous=host.getMenu(mainWindow);
    const loaded=host.loadMenu(instance,'APPMENU');
    host.setMenu(mainWindow,loaded);
    host.drawMenuBar(mainWindow);
    host.destroyMenu(previous);
  }
);

/**
 * Original 0x475CEA positional menu-item uncheck loop. MF_BYPOSITION (0x400)
 * is sent for every index in `0..count-1`.
 */
export const nativeClearMenuChecks=defineNativeFunction(
  {
    address:'0x00475CEA',name:'FUN_00475cea',
    evidence:'docs/native-main/pseudocode/00475cea.c'
  },
  (
    menu:unknown,count:number,
    host:{checkMenuItem(menu:unknown,index:number,flags:number):void}
  ):void=>{
    for(let index=0;index<(count|0);index++){
      host.checkMenuItem(menu,index,0x400);
    }
  }
);

const NATIVE_WINDOW_TITLE=Uint8Array.of(
  0xc8,0xfd,0xb9,0xfa,0xd6,0xbe,0xb2,0xdc,0xb2,0xd9,0xb4,0xab
);

export interface NativeMainWindowChromeHost {
  mainWindow():unknown;
  getWindowStyle(window:unknown,index:number):number;
  setWindowStyle(window:unknown,index:number,value:number):void;
  isMinimized(window:unknown):boolean;
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  setWindowText(window:unknown,text:Uint8Array):void;
  updateWindow(window:unknown):void;
}

/**
 * Original 0x47BC88 main-window frame-style and title update.
 *
 * The native title bits 0x30000 are cleared for zero and set for nonzero.
 * The window rectangle is captured only while the window is not minimized;
 * after that the fixed title is installed and the window is updated.
 */
export const nativeSetMainWindowChrome=defineNativeFunction(
  {
    address:'0x0047BC88',
    name:'FUN_0047bc88',
    evidence:'docs/native-main/pseudocode/0047bc88.c'
  },
  (mode:number,host:NativeMainWindowChromeHost):void=>{
    const window=host.mainWindow();
    let style=host.getWindowStyle(window,-16)>>>0;
    style=mode===0?style&0xfffcffff:(style|0x30000)>>>0;
    host.setWindowStyle(window,-16,style);
    if(!host.isMinimized(window))host.windowRect(window);
    host.setWindowText(window,NATIVE_WINDOW_TITLE);
    host.updateWindow(window);
  }
);

export interface NativeMainWindowModeHost
  extends NativeMainWindowChromeHost,NativeToolbarMenuHost,
    NativeApplicationMenuHost {
  runtimeModeIsThree():boolean;
}

/** Original 0x449DE6 main-window/menu mode transaction. */
export const nativeSetMainWindowMode=defineNativeFunction(
  {
    address:'0x00449DE6',
    name:'FUN_00449de6',
    evidence:'docs/native-main/pseudocode/00449de6.c'
  },
  (
    scene:NativeRecord,fullMode:number,host:NativeMainWindowModeHost
  ):void=>{
    const mode=fullMode===0?0:nativeSceneDword520(scene);
    nativeSetMainWindowChrome(mode,host);
    nativeSetApplicationMenuState(
      mode,host.runtimeModeIsThree,host,host
    );
    nativeSceneSetDword04(scene,mode);
  }
);
