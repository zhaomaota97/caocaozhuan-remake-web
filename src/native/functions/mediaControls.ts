import {defineNativeFunction} from '../registry';
import {
  nativeMciDeviceOpen,type NativeMciDeviceState
} from './mediaLifecycle';

export interface NativeMciWindowState extends NativeMciDeviceState {
  hookHandle:number;
  parentWindow:number;
  videoWindow:number;
  overlayMode:number;
  stopRequested:number;
  active:number;
  mode:number;
  rect:{left:number;top:number;right:number;bottom:number};
}

export interface NativeMciControlHost {
  sendCommand(
    deviceId:number,message:number,flags:number,parameter?:number|unknown
  ):number;
  callNextHook(
    hook:number,code:number,wParam:number,parameters:readonly number[]
  ):void;
  unhook(hook:number):void;
  invalidateRect(window:unknown,repaint:number):void;
  updateWindow(window:unknown):void;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  getVideoSize(deviceId:number):{width:number;height:number};
  clientToScreen(
    window:unknown,x:number,y:number
  ):{x:number;y:number};
  setWindowPosition(
    window:number,x:number,y:number,width:number,height:number,flags:number
  ):void;
  queryStatus(deviceId:number):number;
  openDevice(
    parameters:{parentWindow:number;source:unknown}
  ):{success:boolean;deviceId:number};
  showDeviceError(parent:unknown):void;
  queryWindow(deviceId:number):number;
  setActiveWindow(window:unknown):void;
  windowThreadId(window:number):number;
  installMouseHook(
    hookType:number,threadId:number
  ):number;
}

/** Original 0x41EFBE mouse hook callback. */
export const nativeMouseHook41efbe=defineNativeFunction(
  {
    address:'0x0041EFBE',name:'FUN_0041efbe',
    evidence:'docs/native-main/pseudocode/0041efbe.c'
  },
  (
    code:number,wParam:number,parameters:readonly number[],
    state:NativeMciWindowState,host:NativeMciControlHost
  ):void=>{
    if(code>=0){
      const point=parameters[0]??0;
      const message=parameters[1]??0;
      if(message===0x201){
        if(state.overlayMode===0){
          host.sendCommand(
            state.deviceId,0x0806,1,state.parentWindow&0xffff
          );
        }else if(point===state.videoWindow){
          state.stopRequested=1;
        }
      }
    }
    host.callNextHook(state.hookHandle,code,wParam,parameters);
  }
);

/** Original 0x41F0CB video-overlay hook teardown. */
export const nativeCloseMediaOverlay41f0cb=defineNativeFunction(
  {
    address:'0x0041F0CB',name:'FUN_0041f0cb',
    evidence:'docs/native-main/pseudocode/0041f0cb.c'
  },
  (
    state:NativeMciWindowState,window:unknown,
    host:NativeMciControlHost
  ):1=>{
    if(state.active!==0){
      host.unhook(state.hookHandle);
      host.sendCommand(state.deviceId,0x0804,0);
      state.mode=0;
      state.active=0;
      host.invalidateRect(window,1);
      host.updateWindow(window);
    }
    return 1;
  }
);

/** Original 0x41F2DA video window centering and client-to-screen update. */
export const nativePositionMediaWindow41f2da=defineNativeFunction(
  {
    address:'0x0041F2DA',name:'FUN_0041f2da',
    evidence:'docs/native-main/pseudocode/0041f2da.c'
  },
  (
    state:NativeMciWindowState,window:unknown,
    host:NativeMciControlHost
  ):void=>{
    if(state.active===0)return;
    const client=host.clientRect(window);
    const size=host.getVideoSize(state.deviceId);
    state.rect.left=Math.trunc(client.right/2-size.width/2);
    state.rect.top=Math.trunc(client.bottom/2-size.height/2);
    state.rect.right=state.rect.left+size.width;
    state.rect.bottom=state.rect.top+size.height;
    const screen=host.clientToScreen(
      window,state.rect.left,state.rect.top
    );
    state.rect.left=screen.x;
    state.rect.top=screen.y;
    host.setWindowPosition(
      state.videoWindow,state.rect.left,state.rect.top+0x10,
      size.width,size.height,0
    );
  }
);

/** Original 0x41F3E4 media-window play restart. */
export const nativeRestartMediaWindow41f3e4=defineNativeFunction(
  {
    address:'0x0041F3E4',name:'FUN_0041f3e4',
    evidence:'docs/native-main/pseudocode/0041f3e4.c'
  },
  (
    state:NativeMciWindowState,window:number,host:NativeMciControlHost
  ):1=>{
    state.mode=1;
    if(state.mode===0){
      host.sendCommand(state.deviceId,0x0809,0);
    }else{
      host.sendCommand(state.deviceId,0x0807,0x100);
      host.sendCommand(state.deviceId,0x0806,1,window&0xffff);
    }
    return 1;
  }
);

/** Original 0x41F480 media notification callback state update. */
export const nativeMediaNotification41f480=defineNativeFunction(
  {
    address:'0x0041F480',name:'FUN_0041f480',
    evidence:'docs/native-main/pseudocode/0041f480.c'
  },
  (
    state:NativeMciWindowState,notification:number,deviceId:number
  ):0|1=>{
    if(deviceId===state.deviceId&&notification===1){
      state.mode=0;
      return 1;
    }
    return 0;
  }
);

/** Original 0x41F6B3 media-status equality query. */
export const nativeMediaStatusIs21141f6b3=defineNativeFunction(
  {
    address:'0x0041F6B3',name:'FUN_0041f6b3',
    evidence:'docs/native-main/pseudocode/0041f6b3.c'
  },
  (state:NativeMciWindowState,host:NativeMciControlHost):0|1=>{
    if(!nativeMciDeviceOpen(state))return 0;
    return host.queryStatus(state.deviceId)===0x211?1:0;
  }
);

/** Original 0x41F707 media-status exclusion query. */
export const nativeMediaStatusAvailable41f707=defineNativeFunction(
  {
    address:'0x0041F707',name:'FUN_0041f707',
    evidence:'docs/native-main/pseudocode/0041f707.c'
  },
  (state:NativeMciWindowState,host:NativeMciControlHost):0|1=>{
    if(!nativeMciDeviceOpen(state))return 1;
    const status=host.queryStatus(state.deviceId);
    return status===0x20e||status===0x211?0:1;
  }
);

/** Original 0x41F13B MCI video device initialization. */
export const nativeInitializeMediaDevice41f13b=defineNativeFunction(
  {
    address:'0x0041F13B',name:'FUN_0041f13b',
    evidence:'docs/native-main/pseudocode/0041f13b.c'
  },
  (
    state:NativeMciWindowState,parent:unknown,source:unknown,
    host:NativeMciControlHost
  ):boolean=>{
    if(state.active!==0)nativeCloseMediaOverlay41f0cb(state,parent,host);
    let opened=false;
    let deviceId=0;
    for(let attempt=0;attempt<=4;attempt++){
      const result=host.openDevice({parentWindow:state.parentWindow,source});
      if(result.success){
        opened=true;
        deviceId=result.deviceId&0xffff;
        break;
      }
      if(attempt===4)break;
    }
    if(!opened){
      host.showDeviceError(parent);
      state.active=0;
      return false;
    }
    state.deviceId=deviceId;
    state.active=1;
    host.sendCommand(state.deviceId,0x0841,0x40000,[0,0,5,0]);
    state.videoWindow=host.queryWindow(state.deviceId);
    nativePositionMediaWindow41f2da(state,parent,host);
    host.invalidateRect(parent,0);
    host.updateWindow(parent);
    host.setActiveWindow(state.parentWindow);
    const threadId=host.windowThreadId(state.videoWindow);
    state.hookHandle=host.installMouseHook(3,threadId);
    return true;
  }
);

/** Original 0x41F838 global media notification wrapper. */
export const nativeMediaNotificationWrapper41f838=defineNativeFunction(
  {
    address:'0x0041F838',name:'FUN_0041f838',
    evidence:'docs/native-main/pseudocode/0041f838.c'
  },
  (
    state:NativeMciWindowState,notification:number,deviceId:number
  ):void=>{
    nativeMediaNotification41f480(state,notification,deviceId);
  }
);

/** Original 0x41F84F global video position wrapper. */
export const nativePositionMediaWrapper41f84f=defineNativeFunction(
  {
    address:'0x0041F84F',name:'FUN_0041f84f',
    evidence:'docs/native-main/pseudocode/0041f84f.c'
  },
  (
    state:NativeMciWindowState,window:unknown,
    host:NativeMciControlHost
  ):void=>{
    nativePositionMediaWindow41f2da(state,window,host);
  }
);
