import {defineNativeFunction} from '../registry';
import {
  nativeInitializeEquipmentDialogController,
  type NativeEquipmentDialogControllerHost,
  type NativeEquipmentDialogControllerState
} from './equipmentDialog';
import {
  nativeMoveEquipmentSelection,nativeUpdateEquipmentSelectionPreview
} from './equipmentSelection';
import {
  nativeDecrementTimer2c,nativeSceneSetDword04
} from './recordFields';
import {
  nativeHideAndDetachWindow,nativeHitTestCaptureControls,
  nativeIncrementMfcCaptureCounter,nativeMeasureListControl,
  nativeDispatchCapturedMouseUp,
  type NativeCaptureCounterHost,type NativeControlMeasureHost,
  type NativeControlMeasureState,type NativeHideDetachWindowHost,
  type NativeHideDetachWindowState
} from './mfcWindowState';
import {
  nativeBeginMenuListMouseCapture,
  type NativeMenuListMouseDownHost
} from './listController';
import {nativeDrawEquipmentListItem,type NativeOwnerDrawState,
  type NativeOwnerDrawHost} from './ownerDraw';
import type {NativeCaptureReleaseHost,NativeCaptureHitState} from './mfcWindowState';
import type {NativeMenuListRecord} from './listController';

export interface NativeEquipmentWindowProcState
  extends NativeEquipmentDialogControllerState {
  measurement:NativeControlMeasureState;
  hideDetach:NativeHideDetachWindowState;
  ownerDraw:NativeOwnerDrawState;
}

export interface NativeEquipmentWindowProcHost
  extends NativeEquipmentDialogControllerHost {
  callBaseProcedure(
    vtable:number,window:unknown,message:number,
    wParam:number,lParam:number
  ):number;
  invokeEquipmentSlot0(wParam:number,lParam:number):void;
  invokeEquipmentSlot8(value:number):void;
  invokeEquipmentSlot12(value:number):void;
  endDialog(window:number,result:number):void;
  captureWindow():unknown;
  releaseCapture():void;
  focusedWindow():unknown;
  windowStyle(window:unknown):number;
  parentWindow(window:unknown):unknown;
  modalOwner(window:unknown):unknown;
  setCapture(window:unknown):void;
  invokeCaptureSlot4(value:number):void;
  cursorPosition():{x:number;y:number};
  windowFromPoint(x:number,y:number):unknown;
  isWindowEnabled(window:unknown):boolean;
  windowRectPixels(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  pointInRect(
    rect:{left:number;top:number;right:number;bottom:number},
    point:{x:number;y:number}
  ):boolean;
  getContext(window:unknown):unknown;
  releaseContext(window:unknown,context:unknown):void;
  verticalResolution(context:unknown):number;
  refresh(mode:number):void;
  drawSurfaceFrame():void;
  setInk(value:number,primary:number,secondary:number):void;
  call(address:string,...args:number[]):number;
  ownerDrawHost():NativeOwnerDrawHost;
}

function readU32(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native equipment window state is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeI32(record:{bytes:Uint8Array},offset:number,value:number):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native equipment window state is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

function captureCounterState(
  equipment:NativeEquipmentDialogControllerState['equipment']
):{captureWindow:unknown;counter:number}{
  return {
    captureWindow:readU32(equipment,4),
    get counter(){return readU32(equipment,0x2c)|0;},
    set counter(value:number){writeI32(equipment,0x2c,value);}
  };
}

function captureHitHost(host:NativeEquipmentWindowProcHost){
  return {
    cursorPosition:host.cursorPosition,
    windowFromPoint:host.windowFromPoint,
    windowStyle:host.windowStyle,
    parentWindow:host.parentWindow,
    dialogItem:host.dialogItem,
    isWindowEnabled:host.isWindowEnabled,
    windowRect:host.windowRectPixels,
    pointInRect:host.pointInRect,
    captureWindow:host.captureWindow,
    invokeCaptureSlot4:host.invokeCaptureSlot4,
    releaseCapture:host.releaseCapture
  };
}

function menuMouseHost(host:NativeEquipmentWindowProcHost){
  return {
    windowStyle:host.windowStyle,
    parentWindow:host.parentWindow,
    modalOwner:host.modalOwner,
    cursorPosition:host.cursorPosition,
    windowFromPoint:host.windowFromPoint,
    dialogItem:host.dialogItem,
    isWindowEnabled:host.isWindowEnabled,
    windowRect:host.windowRectPixels,
    pointInRect:host.pointInRect,
    invokeSlot4:(value:number)=>host.invokeCaptureSlot4(value),
    setCapture:host.setCapture
  } satisfies NativeMenuListMouseDownHost;
}

/**
 * Original 0x46C065 equipment popup window procedure. Base-window dispatch
 * precedes all messages except WM_CTLCOLOR; the equipment controller owns
 * command handling, close teardown, menu capture and the three captured mouse
 * paths.
 */
export const nativeEquipmentWindowProc=defineNativeFunction(
  {
    address:'0x0046C065',name:'FUN_0046c065',status:'partial',
    evidence:'docs/native-main/pseudocode/0046c065.c'
  },
  (
    state:NativeEquipmentWindowProcState,window:unknown,message:number,
    wParam:number,lParam:number,host:NativeEquipmentWindowProcHost
  ):number=>{
    const vtable=readU32(state.extension,0);
    if(message===0x110){
      host.callBaseProcedure(vtable,window,0x110,wParam,0x5b1);
      nativeInitializeEquipmentDialogController(state,host);
      return 0;
    }
    if(message!==0x138){
      if(host.callBaseProcedure(
        vtable,window,message,wParam,lParam
      )!==0)return 1;
    }
    if(message<0x21){
      if(message===0x20){
        return nativeBeginMenuListMouseCapture(
          state.equipment as NativeMenuListRecord&NativeCaptureHitState,
          wParam,lParam,menuMouseHost(host)
        );
      }
      if(message===2){
        nativeHideAndDetachWindow(
          state.hideDetach,host as NativeHideDetachWindowHost
        );
        nativeSceneSetDword04({bytes:state.equipment.bytes},0);
      }
    }else if(message<0x112){
      if(message===0x111){
        const id=wParam&0xffff;
        if(id<0x404){
          if(id===0x403){
            nativeMoveEquipmentSelection(state.equipment,-1,host);
          }else if(id===2){
            host.endDialog(state.rootWindow,0);
          }
        }else if(id===0x404){
          nativeMoveEquipmentSelection(state.equipment,1,host);
        }else if(id===0x44a){
          const notification=((wParam>>>16)&0xffff)<<16>>16;
          nativeUpdateEquipmentSelectionPreview(
            state.equipment,notification,lParam,host
          );
        }
      }else if(message===0x2b){
        return nativeDrawEquipmentListItem(
          state.ownerDraw,state.ownerDraw.drawItem(lParam),host.ownerDrawHost()
        );
      }else if(message===0x2c){
        nativeMeasureListControl(
          state.equipment,wParam,state.measurement,
          host as NativeControlMeasureHost
        );
        return 1;
      }
    }else{
      if(message===0x138){
        host.invokeEquipmentSlot0(wParam,lParam);
      }else if(message===0x200){
        nativeDispatchCapturedMouseUp(
          state.equipment as NativeCaptureHitState,
          captureHitHost(host) as NativeCaptureReleaseHost
        );
      }else if(message===0x202||message===0x205){
        if(host.captureWindow()===window){
          const counter=captureCounterState(state.equipment);
          nativeIncrementMfcCaptureCounter(
            counter,host as NativeCaptureCounterHost
          );
          const hit=nativeHitTestCaptureControls(
            state.equipment as NativeCaptureHitState,
            captureHitHost(host)
          );
          if(message===0x202)host.invokeEquipmentSlot8(hit);
          else host.invokeEquipmentSlot12(hit);
          nativeDecrementTimer2c({bytes:state.equipment.bytes});
        }
      }
    }
    return 0;
  }
);
