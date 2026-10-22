import {defineNativeFunction} from '../registry';
import {
  nativeInitializeItemListObject,
  type NativeItemCompositeLifecycleHost,
  type NativeItemObjectRecord
} from './itemObjectState';
import type {NativeControlLifecycleGlobal} from './toolbarControl';
import {
  nativeDrawSystemControlBackground,
  nativeInitializeProgressText,
  type NativeControlFrameHost,type NativeControlFrameState
} from './uiDrawingWrappers';

export interface NativeMfcObjectRecord {
  bytes:Uint8Array;
}

function readU32(record:NativeMfcObjectRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native MFC object is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeMfcObjectRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native MFC object is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/**
 * Original 0x44A842 CPane border assignment. The native write order is
 * left, right, top, bottom at object offsets +0x50C, +0x514, +0x510, +0x518.
 */
export const nativeSetPaneBorders=defineNativeFunction(
  {
    address:'0x0044A842',name:'CPane::SetBorders',
    evidence:'docs/native-main/pseudocode/0044a842.c'
  },
  (
    pane:NativeMfcObjectRecord,
    borders:{left:number;top:number;right:number;bottom:number}
  ):void=>{
    writeU32(pane,0x50c,borders.left);
    writeU32(pane,0x514,borders.right);
    writeU32(pane,0x510,borders.top);
    writeU32(pane,0x518,borders.bottom);
  }
);

export interface NativeMfcBackgroundState {
  window:unknown;
}

/**
 * Original 0x462A0C stored-window system background call. It delegates to
 * 0x47109E with flags one and null rectangle/origin pointers.
 */
export const nativeDrawMfcControlBackground=defineNativeFunction(
  {
    address:'0x00462A0C',name:'FUN_00462a0c',status:'partial',
    evidence:'docs/native-main/pseudocode/00462a0c.c'
  },
  (
    state:NativeMfcBackgroundState,frameState:NativeControlFrameState,
    drawContext:unknown,host:NativeControlFrameHost
  ):void=>{
    nativeDrawSystemControlBackground(
      frameState,drawContext,state.window,undefined,1,undefined,host
    );
  }
);

export interface NativeDetachedChildState {
  window:unknown;
  field0c:unknown;
}

export interface NativeDetachedChildHost {
  showWindow(window:unknown,command:number):void;
  setParent(window:unknown,parent:unknown):void;
}

/**
 * Original 0x462AF9 child detach. The child is hidden, reparented to null and
 * the controller dword +0x0C is cleared in that order.
 */
export const nativeDetachMfcChild=defineNativeFunction(
  {
    address:'0x00462AF9',name:'FUN_00462af9',
    evidence:'docs/native-main/pseudocode/00462af9.c'
  },
  (
    state:NativeDetachedChildState,host:NativeDetachedChildHost
  ):void=>{
    host.showWindow(state.window,0);
    host.setParent(state.window,0);
    state.field0c=0;
  }
);

export interface NativeStoredWindowVisibilityState {
  window:unknown;
}

/**
 * Original 0x46305A stored-window visibility switch. Zero hides with command
 * 0; every nonzero argument shows with SW_SHOW (5).
 */
export const nativeSetMfcWindowVisibility=defineNativeFunction(
  {
    address:'0x0046305A',name:'FUN_0046305a',
    evidence:'docs/native-main/pseudocode/0046305a.c'
  },
  (
    state:NativeStoredWindowVisibilityState,visible:number,
    host:{showWindow(window:unknown,command:number):void}
  ):void=>{
    host.showWindow(state.window,visible===0?0:5);
  }
);

export interface NativeMfcVirtualDispatchHost {
  detachChild():void;
  invokeVirtual(offset:number,wParam:unknown,lParam:unknown):number;
}

/**
 * Original 0x462F3D derived-window dispatcher. WM_DESTROY (2) detaches the
 * child first, then virtual slot +4 handles every message.
 */
export const nativeDispatchMfcWindowMessage=defineNativeFunction(
  {
    address:'0x00462F3D',name:'FUN_00462f3d',
    evidence:'docs/native-main/pseudocode/00462f3d.c'
  },
  (
    message:number,wParam:unknown,lParam:unknown,
    host:NativeMfcVirtualDispatchHost
  ):number=>{
    if(message===2)host.detachChild();
    return host.invokeVirtual(4,wParam,lParam);
  }
);

/**
 * Original 0x462987 WM_ERASEBKGND specialization. Slot +8 runs first; its
 * zero result falls back to the general slot +4 dispatcher.
 */
export const nativeDispatchMfcEraseBackground=defineNativeFunction(
  {
    address:'0x00462987',name:'FUN_00462987',
    evidence:'docs/native-main/pseudocode/00462987.c'
  },
  (
    message:number,wParam:unknown,lParam:unknown,
    host:NativeMfcVirtualDispatchHost
  ):number=>{
    let result=message===0x14?host.invokeVirtual(8,wParam,lParam):0;
    if(result===0)result=host.invokeVirtual(4,wParam,lParam);
    return result;
  }
);

export interface NativeCaptureCounterState {
  captureWindow:unknown;
  counter:number;
}

export interface NativeCaptureCounterHost {
  captureWindow():unknown;
  releaseCapture():void;
}

/**
 * Original 0x46A72E capture counter update. The stored counter increments
 * first; capture is released only when it currently belongs to +0x04.
 */
export const nativeIncrementMfcCaptureCounter=defineNativeFunction(
  {
    address:'0x0046A72E',name:'FUN_0046a72e',
    evidence:'docs/native-main/pseudocode/0046a72e.c'
  },
  (
    state:NativeCaptureCounterState,host:NativeCaptureCounterHost
  ):void=>{
    state.counter=(state.counter+1)|0;
    if(host.captureWindow()===state.captureWindow)host.releaseCapture();
  }
);

export interface NativeDialogIntegerHost {
  getInteger(
    window:unknown,controlId:number,signed:boolean
  ):{value:number;success:boolean};
  setInteger(
    window:unknown,controlId:number,value:number,signed:boolean
  ):boolean;
}

/**
 * Original 0x468E1A dialog integer synchronization. Equal text with a
 * successful conversion is a no-op true; every other result writes the value
 * through SetDlgItemInt and returns that API result.
 */
export const nativeSynchronizeDialogInteger=defineNativeFunction(
  {
    address:'0x00468E1A',name:'FUN_00468e1a',
    evidence:'docs/native-main/pseudocode/00468e1a.c'
  },
  (
    window:unknown,controlId:number,desired:number,signed:boolean,
    host:NativeDialogIntegerHost
  ):boolean=>{
    const current=host.getInteger(window,controlId,signed);
    if(current.value===desired&&current.success)return true;
    return host.setInteger(window,controlId,desired,signed);
  }
);

export interface NativeDialogTextHost {
  windowText(window:unknown,maximum:number):string;
  textBytes(text:string):number;
  setWindowText(window:unknown,text:string):boolean;
}

/**
 * Original 0x468E67 dialog text synchronization. The 64-byte GetWindowText
 * result is compared by length and bytes before SetWindowText runs.
 */
export const nativeSynchronizeDialogText=defineNativeFunction(
  {
    address:'0x00468E67',name:'FUN_00468e67',
    evidence:'docs/native-main/pseudocode/00468e67.c'
  },
  (
    window:unknown,text:string,host:NativeDialogTextHost
  ):boolean=>{
    const current=host.windowText(window,0x40);
    if(
      host.textBytes(current)===host.textBytes(text)
      &&current===text
    )return true;
    return host.setWindowText(window,text);
  }
);

/** Original 0x472E70 dialog close with result zero. */
export const nativeCloseMfcDialog=defineNativeFunction(
  {
    address:'0x00472E70',name:'FUN_00472e70',
    evidence:'docs/native-main/pseudocode/00472e70.c'
  },
  (
    state:{dialog:unknown},
    host:{endDialog(dialog:unknown,result:number):void}
  ):void=>host.endDialog(state.dialog,0)
);

/** Original 0x4758B0 dialog close with native result two. */
export const nativeCloseMfcDialogResult2=defineNativeFunction(
  {
    address:'0x004758B0',name:'FUN_004758b0',
    evidence:'docs/native-main/pseudocode/004758b0.c'
  },
  (
    state:{dialog:unknown},
    host:{endDialog(dialog:unknown,result:number):void}
  ):void=>host.endDialog(state.dialog,2)
);

/** Original 0x472FF0 progress-text field clear. */
export const nativeResetProgressText=defineNativeFunction(
  {
    address:'0x00472FF0',name:'FUN_00472ff0',
    evidence:'docs/native-main/pseudocode/00472ff0.c'
  },
  (record:{bytes:Uint8Array}):void=>{
    nativeInitializeProgressText(record,0,0,0,0x26);
  }
);

export interface NativeHideDetachWindowState {
  window:unknown;
  parent:unknown;
}

export interface NativeHideDetachWindowHost {
  showWindow(window:unknown,command:number):void;
  refresh(mode:number):void;
  drawSurfaceFrame():void;
  setInk(value:number,primary:number,secondary:number):void;
  setParent(window:unknown,parent:unknown):void;
}

/**
 * Original 0x469E77 popup hide/detach sequence. The surface-frame and ink
 * passes occur between refresh modes 0x10 and 0 before restoring the parent.
 */
export const nativeHideAndDetachWindow=defineNativeFunction(
  {
    address:'0x00469E77',name:'FUN_00469e77',
    evidence:'docs/native-main/pseudocode/00469e77.c'
  },
  (
    state:NativeHideDetachWindowState,host:NativeHideDetachWindowHost
  ):void=>{
    host.showWindow(state.window,0);
    host.refresh(0x10);
    host.drawSurfaceFrame();
    host.setInk(0,0x1f,0);
    host.refresh(0);
    host.setParent(state.window,state.parent);
  }
);

export interface NativeDialogRegionHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  clientRectInParent(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  invalidate(
    window:unknown,
    rect:{left:number;top:number;right:number;bottom:number},
    erase:boolean
  ):void;
  updateWindow(window:unknown):void;
}

/**
 * Original 0x469A5E control-region invalidation. Controls 0x58E and 0x58F are
 * converted to parent coordinates and invalidated in order before one update.
 */
export const nativeInvalidateDialogRegions=defineNativeFunction(
  {
    address:'0x00469A5E',name:'FUN_00469a5e',
    evidence:'docs/native-main/pseudocode/00469a5e.c'
  },
  (dialog:unknown,host:NativeDialogRegionHost):void=>{
    for(const controlId of [0x58e,0x58f]){
      const control=host.dialogItem(dialog,controlId);
      host.invalidate(
        dialog,host.clientRectInParent(control),false
      );
    }
    host.updateWindow(dialog);
  }
);

export interface NativeControlMeasureState {
  bytes:Uint8Array;
}

export interface NativeControlMeasureHost {
  dialogItem(parent:unknown,controlId:number):unknown;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  getContext(window:unknown):unknown;
  releaseContext(window:unknown,context:unknown):void;
  verticalResolution(context:unknown):number;
  mulDiv(value:number,numerator:number,denominator:number):number;
}

/**
 * Original 0x46A118 list-control measurement. Control 0x44A writes its client
 * width to +0x0C and `MulDiv(9,dpi,0x48)+2` to +0x10, then returns true.
 */
export const nativeMeasureListControl=defineNativeFunction(
  {
    address:'0x0046A118',
    name:'FUN_0046a118',
    evidence:'docs/native-main/pseudocode/0046a118.c'
  },
  (
    state:NativeControlMeasureState,controlId:number,
    measurement:{bytes:Uint8Array},host:NativeControlMeasureHost
  ):boolean=>{
    if(controlId!==0x44a)return false;
    if(state.bytes.length<8||measurement.bytes.length<0x14){
      throw new RangeError('Native control measurement is truncated');
    }
    const parent=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(4,true);
    const control=host.dialogItem(parent,0x44a);
    const rect=host.clientRect(control);
    const view=new DataView(
      measurement.bytes.buffer,measurement.bytes.byteOffset,
      measurement.bytes.byteLength
    );
    view.setInt32(0x0c,rect.right-rect.left,true);
    const context=host.getContext(parent);
    const dpi=host.verticalResolution(context);
    view.setInt32(0x10,host.mulDiv(9,dpi,0x48)+2,true);
    host.releaseContext(parent,context);
    return true;
  }
);

const nativeCaptureControlIds=[0x590,0x591,0x592] as const;

export interface NativeCaptureHitState {
  bytes:Uint8Array;
}

export interface NativeCaptureHitHost {
  cursorPosition():{x:number;y:number};
  windowFromPoint(x:number,y:number):unknown;
  windowStyle(window:unknown):number;
  parentWindow(window:unknown):unknown;
  dialogItem(parent:unknown,controlId:number):unknown;
  isWindowEnabled(window:unknown):boolean;
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  pointInRect(
    rect:{left:number;top:number;right:number;bottom:number},
    point:{x:number;y:number}
  ):boolean;
}

/**
 * Original 0x469B7E three-control capture hit test. The child hierarchy is
 * walked to its root, then control IDs are tested in native order.
 */
export const nativeHitTestCaptureControls=defineNativeFunction(
  {
    address:'0x00469B7E',
    name:'FUN_00469b7e',
    evidence:'docs/native-main/pseudocode/00469b7e.c'
  },
  (state:NativeCaptureHitState,host:NativeCaptureHitHost):0|1|2|3=>{
    if(state.bytes.length<8){
      throw new RangeError('Native capture hit state is truncated');
    }
    const parentWindow=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(4,true);
    const point=host.cursorPosition();
    let root=host.windowFromPoint(point.x,point.y);
    while((host.windowStyle(root)&0x40000000)===0x40000000){
      root=host.parentWindow(root);
    }
    const enabledControl=host.dialogItem(
      parentWindow,nativeCaptureControlIds[0]
    );
    if(!host.isWindowEnabled(enabledControl)||root!==parentWindow)return 3;
    for(let index=0;index<3;index++){
      const control=host.dialogItem(
        parentWindow,nativeCaptureControlIds[index]!
      );
      if(host.pointInRect(host.windowRect(control),point)){
        return index as 0|1|2;
      }
    }
    return 3;
  }
);

export interface NativeCaptureReleaseHost extends NativeCaptureHitHost {
  captureWindow():unknown;
  invokeCaptureSlot4(value:number):void;
  releaseCapture():void;
}

/** Original 0x46A852 captured mouse-up hit dispatch. */
export const nativeDispatchCapturedMouseUp=defineNativeFunction(
  {
    address:'0x0046A852',
    name:'FUN_0046a852',
    evidence:'docs/native-main/pseudocode/0046a852.c'
  },
  (state:NativeCaptureHitState,host:NativeCaptureReleaseHost):number=>{
    if(state.bytes.length<8){
      throw new RangeError('Native capture hit state is truncated');
    }
    const window=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(4,true);
    if(host.captureWindow()===window){
      const hit=nativeHitTestCaptureControls(state,host);
      host.invokeCaptureSlot4(hit);
      if(hit>2)host.releaseCapture();
    }
    return 0;
  }
);

const nativePopupControlIds=[
  0x44a,0x44a,0x495,0x3f8,0x496,0x3f9,0x49b,0x49a,0x49d,0x498,
  0x49c,0x499,0x487,0x3fb,0x49e,0x3f7,0x49f,0x3fa,0x471,0x590,
  0x56f,0x582,0x58a,0x570,0x58b,0x58e,0x579,0x588,0x591,0x572,
  0x583,0x58c,0x573,0x58d,0x58f,0x578,0x589,0x592,0x575,0x584,
  0x57a,0x5b2,0x5b3,0x5b4,0x5b5,0x5b6,0x5b7,0x5b8,0x5b9,0x5ba
] as const;

export interface NativePopupEnableState {
  bytes:Uint8Array;
  statusWindow:unknown;
}

export interface NativePopupEnableHost extends NativeDialogRegionHost {
  enableWindow(window:unknown,enabled:boolean):void;
  showWindow(window:unknown,command:number):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
}

/**
 * Original 0x4698DD popup-control enablement. The fifty control IDs are the
 * dwords at native 0x486998; disabling also hides 0x4B600C and disables the
 * two navigation buttons without querying the list.
 */
export const nativeEnablePopupControls=defineNativeFunction(
  {
    address:'0x004698DD',name:'FUN_004698dd',
    evidence:'docs/native-main/pseudocode/004698dd.c; Ekd5.exe:0x486998'
  },
  (state:NativePopupEnableState,enabled:number,host:NativePopupEnableHost):void=>{
    if(state.bytes.length<8){
      throw new RangeError('Native popup control state is truncated');
    }
    const parent=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(4,true);
    for(const controlId of nativePopupControlIds){
      host.enableWindow(host.dialogItem(parent,controlId),enabled!==0);
    }
    if(enabled===0){
      host.showWindow(state.statusWindow,0);
      host.enableWindow(host.dialogItem(parent,0x403),false);
      host.enableWindow(host.dialogItem(parent,0x404),false);
      return;
    }
    host.showWindow(state.statusWindow,5);
    nativeInvalidateDialogRegions(parent,host);
    const list=host.dialogItem(parent,0x44a);
    const selected=host.sendMessage(list,0x147,0,0);
    const count=host.sendMessage(list,0x146,0,0);
    host.enableWindow(host.dialogItem(parent,0x403),selected>=1);
    host.enableWindow(
      host.dialogItem(parent,0x404),selected<count-1
    );
  }
);

/**
 * Original 0x472A10 forwarding setter. The +0x24 subobject is passed to
 * 0x472A30, which writes its +0x50 field.
 */
export const nativeSetMfcNestedDword=defineNativeFunction(
  {
    address:'0x00472A10',
    name:'FUN_00472a10',
    evidence:'docs/native-main/pseudocode/00472a10.c'
  },
  (record:NativeMfcObjectRecord,value:number):void=>{
    writeU32(record,0x24+0x50,value);
  }
);

export interface NativeMfcVirtualCallHost {
  invokeVirtual(
    vtable:number,offset:number,object:unknown,value:number
  ):void;
}

/**
 * Original 0x472B60 virtual slot +0x38 dispatch. The vtable pointer is read
 * from object dword zero before the host invokes the selected entry.
 */
export const nativeInvokeMfcVirtual38=defineNativeFunction(
  {
    address:'0x00472B60',
    name:'FUN_00472b60',
    evidence:'docs/native-main/pseudocode/00472b60.c'
  },
  (
    record:NativeMfcObjectRecord,value:number,
    host:NativeMfcVirtualCallHost
  ):void=>{
    const vtable=readU32(record,0);
    if(vtable===0)throw new RangeError('Native MFC object has no vtable');
    host.invokeVirtual(vtable,0x38,record,value);
  }
);

function initializeMfcObject(
  record:NativeItemObjectRecord,
  global:NativeControlLifecycleGlobal,
  host:NativeItemCompositeLifecycleHost,
  vtable:number
):NativeMfcObjectRecord{
  nativeInitializeItemListObject(record,global,host);
  writeU32(record,0x2c,0x1000015);
  writeU32(record,0x34,0);
  writeU32(record,0,vtable);
  return record;
}

/** Original 0x472D40 MFC derived-object constructor. */
export const nativeInitializeMfcObject472d40=defineNativeFunction(
  {
    address:'0x00472D40',
    name:'FUN_00472d40',
    evidence:'docs/native-main/pseudocode/00472d40.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeMfcObjectRecord=>
    initializeMfcObject(record,global,host,0x00487140)
);

/** Original 0x472D80 sibling MFC derived-object constructor. */
export const nativeInitializeMfcObject472d80=defineNativeFunction(
  {
    address:'0x00472D80',
    name:'FUN_00472d80',
    evidence:'docs/native-main/pseudocode/00472d80.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeMfcObjectRecord=>
    initializeMfcObject(record,global,host,0x00487198)
);
