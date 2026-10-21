import {defineNativeFunction} from '../registry';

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
