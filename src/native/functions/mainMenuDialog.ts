import {defineNativeFunction} from '../registry';
import {nativeRefreshBattleHud} from './battleHud';
import type {NativeControlMessageHost} from './settingsDialog';
import {
  nativeDrawSystemBackground,nativeDrawSystemFrame,
  nativeDrawSystemFrameExtra,nativeDrawSystemPanel,
  nativeRefreshTemporarySurface,type NativeSystemDrawingHost,
  type NativeTemporarySurfaceHost,type NativeTemporarySurfaceState
} from './uiDrawingWrappers';

export interface NativeMainMenuSelection {
  value:number;
}

export interface NativeMainMenuDialogHost
  extends NativeControlMessageHost {
  readonly drawing:NativeSystemDrawingHost;
  readonly temporary:NativeTemporarySurfaceHost;
  endDialog(window:unknown,result:number):void;
  mainWindow():unknown;
  mapNameWindow():unknown;
  turnNameWindow():unknown;
  smallMapWindow():unknown;
  invalidate(window:unknown):void;
  update(window:unknown):void;
}

/**
 * Original 0x41C069 startup-menu dialog procedure. It stores the selected
 * menu command in DAT_0049773C and preserves the native 1/0 return values.
 */
export const nativeMainMenuDialogProc=defineNativeFunction(
  {
    address:'0x0041C069',
    name:'FUN_0041c069',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041c069.c'
  },
  (
    window:unknown,message:number,wParam:number,lParam:unknown,
    selection:NativeMainMenuSelection,host:NativeMainMenuDialogHost
  ):number=>{
    if(message<0x111){
      if(message===0x110)return 1;
      if(message!==0x2b)return 0;
      nativeDrawSystemPanel(lParam,1,null,host.drawing);
    }else if(message<0x136){
      if(message===0x135){
        nativeDrawSystemFrameExtra(
          wParam,lParam,1,null,null,host.drawing
        );
      }else if(message===0x111){
        switch(wParam&0xffff){
          case 0x0403:
            host.endDialog(window,1);
            selection.value=0;
            return 0;
          case 0x0404:
            host.endDialog(window,1);
            selection.value=1;
            return 0;
          case 0x0422:
            host.endDialog(window,1);
            selection.value=2;
            return 0;
          case 0x0423:
            host.endDialog(window,1);
            selection.value=3;
            return 1;
          default:
            return 0;
        }
      }else{
        return 0;
      }
    }else if(message<0x310){
      if(message===0x30f){
        const state:NativeTemporarySurfaceState={
          surface:'temporary',mainWindow:host.mainWindow()
        };
        nativeRefreshTemporarySurface(state,window,host.temporary);
      }else if(message===0x136){
        nativeDrawSystemBackground(wParam,lParam,1,null,host.drawing);
      }else if(message===0x138){
        nativeDrawSystemFrame(wParam,lParam,1,null,host.drawing);
      }else{
        return 0;
      }
    }else if(message===0x311){
      nativeRefreshBattleHud({
        target:window,
        mainWindow:host.mainWindow(),
        mapName:host.mapNameWindow(),
        turnName:host.turnNameWindow(),
        smallMap:host.smallMapWindow(),
        dependencies:{invalidate:host.invalidate,update:host.update}
      });
    }else{
      return 0;
    }
    return 1;
  }
);
