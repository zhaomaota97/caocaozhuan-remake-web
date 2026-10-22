import {defineNativeFunction} from '../registry';
import {
  nativeChildClientRect,type NativeChildRectHost
} from './toolbarControl';

export interface NativeSettingsControlHost {
  dialogWindow(record:{bytes:Uint8Array}):unknown;
  actionWindow(record:{bytes:Uint8Array}):unknown;
  childWindow(record:{bytes:Uint8Array},control:number):number;
  sendCommand(window:unknown,message:number,wParam:number,lParam:number):number;
  invalidateRect(window:unknown,rect:unknown,erase:boolean):void;
  updateWindow(window:unknown):void;
}

/** Original 0x45D275 settings OK button dispatch. */
export const nativeAcceptSettingsDialog=defineNativeFunction(
  {
    address:'0x0045D275',
    name:'FUN_0045d275',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045d275.c'
  },
  (record:{bytes:Uint8Array},host:NativeSettingsControlHost):void=>{
    host.sendCommand(host.actionWindow(record),0x111,1,0);
  }
);

/** Original 0x45D299 settings cancel button dispatch. */
export const nativeCancelSettingsDialog=defineNativeFunction(
  {
    address:'0x0045D299',
    name:'FUN_0045d299',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045d299.c'
  },
  (record:{bytes:Uint8Array},host:NativeSettingsControlHost):void=>{
    host.sendCommand(host.actionWindow(record),0x111,2,0);
  }
);

/**
 * Original 0x45D5A2 eight-control invalidation pass. Control rectangles are
 * converted to parent-client coordinates before invalidation.
 */
export const nativeRefreshSettingsControls=defineNativeFunction(
  {
    address:'0x0045D5A2',
    name:'FUN_0045d5a2',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045d5a2.c'
  },
  (
    record:{bytes:Uint8Array},
    host:NativeSettingsControlHost&NativeChildRectHost
  ):void=>{
    const window=host.dialogWindow(record);
    for(const control of [0x560,0x564,0x565,0x566,0x567,0x568,0x569,0x56a]){
      const child=host.childWindow(record,control);
      const rect=nativeChildClientRect(child,host).rect;
      host.invalidateRect(window,rect,false);
    }
    host.updateWindow(window);
  }
);

export interface NativeCommandManagerHost {
  clearCommandImages(record:{bytes:Uint8Array}):void;
  releaseManager(record:{bytes:Uint8Array}):void;
}

/** Original 0x45F680 command-image clear and optional release. */
export const nativeClearCommandImages=defineNativeFunction(
  {
    address:'0x0045F680',
    name:'FUN_0045f680',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f680.c'
  },
  (
    record:{bytes:Uint8Array},flags:number,
    host:NativeCommandManagerHost
  ):{bytes:Uint8Array}=>{
    host.clearCommandImages(record);
    if((flags&1)!==0)host.releaseManager(record);
    return record;
  }
);

export interface NativeSettingsSurfaceHost {
  hideWindow(kind:'top'|'side'|'bottom'):void;
  selectSurface(index:number):void;
  resetSurface():void;
  setDrawingParameters(value:number,first:number,second:number):void;
  setParent(kind:'top'|'side'|'bottom',parent:unknown):void;
  mainWindow():unknown;
  gridSize():{width:number;height:number};
  resizeView(x:number,y:number,width:number,height:number):void;
}

/** Original 0x45F0E0 settings subwindow surface teardown and reflow. */
export const nativeResetSettingsLayout=defineNativeFunction(
  {
    address:'0x0045F0E0',
    name:'FUN_0045f0e0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f0e0.c'
  },
  (host:NativeSettingsSurfaceHost):void=>{
    const areas:[
      'top'|'side'|'bottom',number
    ][]=[['top',7],['side',8],['bottom',0x10]];
    for(const [kind,surface] of areas){
      host.hideWindow(kind);
      host.selectSurface(surface);
      host.resetSurface();
      host.setDrawingParameters(0,0x1f,0);
      host.selectSurface(0);
      host.setParent(kind,host.mainWindow());
    }
    const grid=host.gridSize();
    host.resizeView(
      0,
      0x28,
      Math.trunc((grid.width+0x2f)/0x30)*0x30,
      Math.trunc((grid.height+7)/0x30)*0x30+0x28
    );
  }
);
