import {defineNativeFunction} from '../registry';
import {
  nativeResetEquipmentPreview,nativeRefreshEquipmentSlotPage,
  type NativeEquipmentPreviewHost,type NativeEquipmentPreviewState,
  type NativeEquipmentSlotHost,type NativeEquipmentSlotState
} from './equipmentPreview';
import {
  nativeEnablePopupControls,type NativePopupEnableHost
} from './mfcWindowState';
import {
  nativeSoundUpdateWrapper,type NativeSoundState
} from './sound';
import {
  nativePortraitIndex
} from './portraits';
import {
  nativeReadE5Resource,type NativeE5Container
} from './e5Container';
import {
  nativeResourceViewBase,nativeResourceViewPointer,
  type NativeResourceView
} from './frameResource';
import {
  nativeSelectGraphicsSurface,
  type NativeGraphicsSurfaceState
} from './windowSurfaceState';
import {
  nativeSetSurfaceDrawMode,nativeSetSurfaceDrawParameters,
  type NativeSurfaceDrawState
} from './windowDrawingState';
import {
  nativeBlitSurface,type NativeSurfaceBlitState
} from './surfaceBlit';
import type {NativeRecord} from './recordFields';

export interface NativeEquipmentSelectionState
  extends NativeEquipmentPreviewState,NativeEquipmentSlotState {
  statusWindow:unknown;
  currentItemId:number;
  controller:unknown;
  sound:NativeSoundState;
  resourceView:NativeResourceView;
  common:NativeRecord;
  e5:NativeE5Container;
  graphics:NativeGraphicsSurfaceState;
  draw:NativeSurfaceDrawState;
  blit:NativeSurfaceBlitState;
}

export interface NativeEquipmentSelectionHost
  extends NativeEquipmentSlotHost {
  getInteger(
    window:unknown,controlId:number,signed:boolean
  ):{value:number;success:boolean};
  setInteger(
    window:unknown,controlId:number,value:number,signed:boolean
  ):boolean;
  windowText(window:unknown,maximum:number):string;
  textBytes(text:string):number;
  enableWindow(window:unknown,enabled:boolean):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  focusedWindow():unknown;
  invokeControllerSlot54(controller:unknown):void;
  allocate(size:number,alignment:number,mode:number):number;
  writeBytes(address:number,bytes:Uint8Array):void;
  lockSurface(index:number):number;
  surfaceBytes(index:number):Uint8Array;
  surfaceOffset(index:number,x:number,y:number):number;
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
}

function soundRefresh(
  state:NativeEquipmentSelectionState,id:number
):void {
  nativeSoundUpdateWrapper(state.sound,id);
}

/**
 * Original 0x469ECB equipment-list notification. Selection updates preserve
 * the native list messages, enable/disable order, preview reset, portrait
 * resource pipeline, surface parameter order, three slot refreshes and final
 * controller vtable call at +0x54.
 */
export const nativeUpdateEquipmentSelectionPreview=defineNativeFunction(
  {
    address:'0x00469ECB',name:'FUN_00469ecb',
    evidence:'docs/native-main/pseudocode/00469ecb.c; Ekd5.exe:0x4868E8'
  },
  (
    state:NativeEquipmentSelectionState,notification:number,
    suppliedWindow:unknown,host:NativeEquipmentSelectionHost
  ):void=>{
    let list=suppliedWindow;
    const supplied=list!==undefined&&list!==null&&list!==0;
    if(!supplied)list=host.dialogItem(state.dialog,0x44a);
    if(notification===7){
      soundRefresh(state,0);
      return;
    }
    if(notification===9){
      const selected=host.sendMessage(list,0x147,0,0);
      if(selected===-1){
        nativeEnablePopupControls(state,0,{
          ...host,
          invalidate:host.invalidateWindow,
          clientRectInParent:window=>host.clientRect(
            window as number
          )??{left:0,top:0,right:0,bottom:0}
        } as NativePopupEnableHost);
        return;
      }
      const count=host.sendMessage(list,0x146,0,0);
      host.enableWindow(
        host.dialogItem(state.dialog,0x403),selected>=1
      );
      host.enableWindow(
        host.dialogItem(state.dialog,0x404),selected<count-1
      );
      const itemData=host.sendMessage(
        list,0x148,selected,{type:'itemData'}
      );
      if(itemData===-1||(itemData|0)===(state.currentItemId|0))return;
      if(supplied)soundRefresh(state,0);
      state.currentItemId=itemData|0;
      nativeResetEquipmentPreview(state,host);
      const pointer=nativeResourceViewPointer(
        state.resourceView,0,0,4,{allocate:host.allocate}
      );
      const portrait=nativePortraitIndex(state.character,state.common);
      const resource=nativeReadE5Resource(state.e5,portrait);
      host.writeBytes(pointer,resource.output??new Uint8Array());
      nativeSelectGraphicsSurface(state.graphics,0x10,host);
      nativeSetSurfaceDrawMode(state.draw,7);
      nativeSetSurfaceDrawParameters(state.draw,4,0x12,0);
      nativeResourceViewBase(state.resourceView,{
        allocate:host.allocate
      });
      nativeBlitSurface(
        state.blit,0,0,64,80,resource.output??new Uint8Array(),host
      );
      nativeSelectGraphicsSurface(state.graphics,0,host);
      for(let slot=0;slot<3;slot++){
        nativeRefreshEquipmentSlotPage(state,slot,host);
      }
      host.invokeControllerSlot54(state.controller);
      return;
    }
    if(
      notification===10&&host.focusedWindow()===list
    )soundRefresh(state,1);
  }
);

export interface NativeEquipmentSelectionMoveHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  sendMessage(window:unknown,message:number,wParam:number,lParam:number):number;
}

/** Original 0x469ADC clamped equipment-list selection movement. */
export const nativeMoveEquipmentSelection=defineNativeFunction(
  {
    address:'0x00469ADC',name:'FUN_00469adc',
    evidence:'docs/native-main/pseudocode/00469adc.c'
  },
  (
    state:NativeEquipmentSelectionState,delta:number,
    host:NativeEquipmentSelectionMoveHost&NativeEquipmentSelectionHost
  ):void=>{
    const list=host.dialogItem(state.dialog,0x44a);
    const selected=host.sendMessage(list,0x147,0,0);
    let next=selected+delta;
    const count=host.sendMessage(list,0x146,0,0);
    if(next<0)next=0;
    else if(count<=next)next=count-1;
    if(next!==selected){
      host.sendMessage(list,0x14e,next,0);
      nativeUpdateEquipmentSelectionPreview(state,9,undefined,host);
    }
  }
);
