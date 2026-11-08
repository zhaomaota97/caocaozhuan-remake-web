import {defineNativeFunction} from '../registry';
import {
  nativeDetachWindowController,type NativeWindowControllerRegistry,
  type NativeWindowSubclassGlobal,
  type NativeWindowSubclassState
} from './windowSubclass';

export interface NativeToolbarStateHost {
  send(message:number,wParam:number,state:Int32Array):number;
}

export interface NativeDestroyableOwnerNode {
  bytes:Uint8Array;
}

export interface NativeDestroyableOwnerHost {
  resolve(pointer:number):NativeDestroyableOwnerNode|undefined;
  freeNode(node:NativeDestroyableOwnerNode):void;
}

function ownerPointer(node:NativeDestroyableOwnerNode):number{
  if(node.bytes.length<4){
    throw new RangeError('Native destroyable-owner record is truncated');
  }
  return new DataView(
    node.bytes.buffer,node.bytes.byteOffset,node.bytes.byteLength
  ).getUint32(0,true);
}

/** Original 0x4624CF linked owner destruction. */
export const nativeDestroyLinkedOwner=defineNativeFunction(
  {
    address:'0x004624CF',
    name:'FUN_004624cf',
    evidence:'docs/native-main/pseudocode/004624cf.c'
  },
  (node:NativeDestroyableOwnerNode,host:NativeDestroyableOwnerHost):void=>{
    const pointer=ownerPointer(node);
    if(pointer===0)return;
    const child=host.resolve(pointer);
    if(child)nativeDestroyToolbarOwner4727c0(child,1,host);
  }
);

/** Original 0x4727C0 toolbar-owner destruction and optional free. */
export const nativeDestroyToolbarOwner4727c0=defineNativeFunction(
  {
    address:'0x004727C0',
    name:'FUN_004727c0',
    evidence:'docs/native-main/pseudocode/004727c0.c'
  },
  (
    node:NativeDestroyableOwnerNode,flags:number,
    host:NativeDestroyableOwnerHost
  ):NativeDestroyableOwnerNode=>{
    nativeDestroyLinkedOwner(node,host);
    if((flags&1)!==0)host.freeNode(node);
    return node;
  }
);

/** Original 0x46250E linked-owner entry used by toolbar teardown. */
export const nativeDestroyToolbarOwner46250e=defineNativeFunction(
  {
    address:'0x0046250E',
    name:'FUN_0046250e',
    evidence:'docs/native-main/pseudocode/0046250e.c'
  },
  (node:NativeDestroyableOwnerNode,host:NativeDestroyableOwnerHost):void=>{
    const pointer=ownerPointer(node);
    if(pointer===0)return;
    const child=host.resolve(pointer);
    if(child)nativeDestroyToolbarOwner4727c0(child,1,host);
  }
);

/** Original 0x4727F0 toolbar-owner destruction entry and optional free. */
export const nativeDestroyToolbarOwner=defineNativeFunction(
  {
    address:'0x004727F0',
    name:'FUN_004727f0',
    evidence:'docs/native-main/pseudocode/004727f0.c'
  },
  (
    node:NativeDestroyableOwnerNode,flags:number,
    host:NativeDestroyableOwnerHost
  ):NativeDestroyableOwnerNode=>{
    nativeDestroyToolbarOwner46250e(node,host);
    if((flags&1)!==0)host.freeNode(node);
    return node;
  }
);

/** Original 0x463F9C toolbar state query wrapper. */
export const nativeQueryToolbarState=defineNativeFunction(
  {
    address:'0x00463F9C',name:'FUN_00463f9c',
    evidence:'docs/native-main/pseudocode/00463f9c.c'
  },
  (host:NativeToolbarStateHost,value:number):number=>{
    const state=Int32Array.from([4,value|0,0,0]);
    host.send(0x1005,0,state);
    return state[3]!;
  }
);

/** Original 0x463D83 toolbar bitmap-change wrapper. */
export const nativeChangeToolbarBitmap=defineNativeFunction(
  {
    address:'0x00463D83',name:'FUN_00463d83',
    evidence:'docs/native-main/pseudocode/00463d83.c'
  },
  (host:NativeToolbarStateHost,command:number,bitmap:number):boolean=>{
    const state=Int32Array.from([
      0x0f,command&0xff,0,0,0xffffffff,0x20,0xffffffff,bitmap|0
    ]);
    return host.send(0x1007,0,state)!==-1;
  }
);

export interface NativeToolbarArrayState {
  count:number;
  values?:Uint32Array;
}

export interface NativeToolbarArrayHost {
  release(values:Uint32Array|undefined):void;
}

/** Original 0x463CFB toolbar command-array replacement. */
export const nativeSetToolbarCommandArray=defineNativeFunction(
  {
    address:'0x00463CFB',name:'FUN_00463cfb',
    evidence:'docs/native-main/pseudocode/00463cfb.c'
  },
  (
    state:NativeToolbarArrayState,count:number,
    values:ArrayLike<number>,host:NativeToolbarArrayHost
  ):void=>{
    const length=count&0xff;
    if(state.values)host.release(state.values);
    state.count=length;
    state.values=new Uint32Array(length);
    for(let index=0;index<length;index++){
      state.values[index]=(values[index]??0)>>>0;
    }
  }
);

export interface NativeCaptureCounterState {
  counter:number;
}

export interface NativeCaptureHost {
  capturedWindow():unknown;
  toolbarWindow():unknown;
  releaseCapture():void;
}

/** Original 0x463E67 capture-release counter. */
export const nativeIncrementCaptureCounter=defineNativeFunction(
  {
    address:'0x00463E67',name:'FUN_00463e67',
    evidence:'docs/native-main/pseudocode/00463e67.c'
  },
  (state:NativeCaptureCounterState,host:NativeCaptureHost):void=>{
    state.counter=(state.counter+1)|0;
    if(host.capturedWindow()===host.toolbarWindow())host.releaseCapture();
  }
);

/** Original 0x463E95 command reference-count release. */
export const nativeReleaseCommandReference=defineNativeFunction(
  {
    address:'0x00463E95',name:'FUN_00463e95',
    evidence:'docs/native-main/pseudocode/00463e95.c'
  },
  (state:{references:number},onZero:()=>void):void=>{
    state.references=(state.references-1)|0;
    if(state.references<1){
      state.references=0;
      onZero();
    }
  }
);

export interface NativeWindowUpdateState {
  lockCount:number;
}

export interface NativeWindowUpdateHost {
  lock(window:unknown):void;
  unlock():void;
}

/** Original 0x463F36 nested window-update lock entry. */
export const nativeBeginWindowUpdate=defineNativeFunction(
  {
    address:'0x00463F36',name:'FUN_00463f36',
    evidence:'docs/native-main/pseudocode/00463f36.c'
  },
  (
    state:NativeWindowUpdateState,window:unknown,
    host:NativeWindowUpdateHost
  ):void=>{
    const previous=state.lockCount;
    state.lockCount=(state.lockCount+1)|0;
    if(previous===0)host.lock(window);
  }
);

/** Original 0x463F67 nested window-update lock exit. */
export const nativeEndWindowUpdate=defineNativeFunction(
  {
    address:'0x00463F67',name:'FUN_00463f67',
    evidence:'docs/native-main/pseudocode/00463f67.c'
  },
  (
    state:NativeWindowUpdateState,host:NativeWindowUpdateHost
  ):void=>{
    state.lockCount=(state.lockCount-1)|0;
    if(state.lockCount<1){
      state.lockCount=0;
      host.unlock();
    }
  }
);

export interface NativeControlLifecycleState extends NativeWindowSubclassState {
  currentVtable:number;
  extraBuffer?:unknown;
  extension?:unknown;
}

export interface NativeControlLifecycleGlobal extends NativeWindowSubclassGlobal {
  count:number;
}

export interface NativeControlLifecycleHost {
  setVtable(state:NativeControlLifecycleState,address:number):void;
  releaseExtra(value:unknown):void;
  destroyExtension(value:unknown):void;
  remove?(
    registry:NativeWindowControllerRegistry,window:number
  ):void;
  setWindowProc(window:number,procedure:number):number;
  releaseRegistry(registry:NativeWindowControllerRegistry):void;
}

function lifecycleRecord(
  state:NativeControlLifecycleState
):{bytes:Uint8Array}{
  const record=state.controller as {bytes?:Uint8Array}|undefined;
  if(!record?.bytes)throw new RangeError('Native lifecycle record is missing');
  return record as {bytes:Uint8Array};
}

function readLifecycleU32(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native lifecycle record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeLifecycleU32(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native lifecycle record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/**
 * Native control +0/+4/+8 layout shared by 0x46280A and 0x46279F:
 * vtable, previous window procedure, then HWND.
 */
export function nativeReadControlLifecycleState(
  record:{bytes:Uint8Array},offset=0
):NativeControlLifecycleState{
  const embedded={bytes:record.bytes.subarray(offset)};
  return {
    window:readLifecycleU32(embedded,8),
    oldWindowProc:readLifecycleU32(embedded,4),
    currentVtable:readLifecycleU32(embedded,0),
    controller:embedded
  };
}

export function nativeCommitControlLifecycleState(
  state:NativeControlLifecycleState
):void{
  const record=lifecycleRecord(state);
  writeLifecycleU32(record,0,state.currentVtable);
  writeLifecycleU32(record,4,state.oldWindowProc);
  writeLifecycleU32(record,8,state.window);
}

/** Original 0x462765 base controller constructor fields. */
export const nativeInitializeControlLifecycle=defineNativeFunction(
  {
    address:'0x00462765',name:'FUN_00462765',
    evidence:'docs/native-main/pseudocode/00462765.c'
  },
  (
    state:NativeControlLifecycleState,
    global:NativeControlLifecycleGlobal
  ):void=>{
    state.currentVtable=0x486f00;
    global.count=(global.count+1)|0;
    state.window=0;
    state.oldWindowProc=0;
  }
);

export interface NativeControlConstructorState
  extends NativeControlLifecycleState {
  field0c:unknown;
  field10:unknown;
}

/**
 * Original 0x463322 derived-control constructor. The base lifecycle fields
 * are installed first, object dwords +0x0C/+0x10 are cleared, then vtable
 * 0x486F10 replaces the base vtable.
 */
export const nativeInitializeControl463322=defineNativeFunction(
  {
    address:'0x00463322',name:'FUN_00463322',
    evidence:'docs/native-main/pseudocode/00463322.c'
  },
  (
    state:NativeControlConstructorState,
    global:NativeControlLifecycleGlobal
  ):NativeControlConstructorState=>{
    nativeInitializeControlLifecycle(state,global);
    state.field0c=0;
    state.field10=0;
    state.currentVtable=0x486f10;
    return state;
  }
);

/** Original 0x47B3C0 derived window-control constructor. */
export const nativeInitializeWindowControl47b3c0=defineNativeFunction(
  {
    address:'0x0047B3C0',name:'FUN_0047b3c0',
    evidence:'docs/native-main/pseudocode/0047b3c0.c'
  },
  (
    state:NativeControlConstructorState,
    global:NativeControlLifecycleGlobal
  ):NativeControlConstructorState=>{
    nativeInitializeControlLifecycle(state,global);
    state.field0c=0;
    state.field10=0;
    state.currentVtable=0x4876f0;
    return state;
  }
);

/** Original 0x46279F base controller destructor. */
export const nativeDestroyControlLifecycle=defineNativeFunction(
  {
    address:'0x0046279F',name:'FUN_0046279f',
    evidence:'docs/native-main/pseudocode/0046279f.c'
  },
  (
    state:NativeControlLifecycleState,
    global:NativeControlLifecycleGlobal,host:NativeControlLifecycleHost
  ):void=>{
    state.currentVtable=0x486f00;
    if(global.registry){
      nativeDetachWindowController(global.registry,state,host);
    }
    global.count=(global.count-1)|0;
    if(global.count===0){
      if(global.registry)host.releaseRegistry(global.registry);
      global.registry=undefined;
    }
  }
);

/** Original 0x463C83 self-drawn static-control destructor. */
export const nativeDestroyStaticControl=defineNativeFunction(
  {
    address:'0x00463C83',name:'FUN_00463c83',
    evidence:'docs/native-main/pseudocode/00463c83.c'
  },
  (
    state:NativeControlLifecycleState,
    global:NativeControlLifecycleGlobal,host:NativeControlLifecycleHost
  ):void=>{
    const record=lifecycleRecord(state);
    host.setVtable(state,0x486f20);
    const extraBuffer=readLifecycleU32(record,0x18);
    if(extraBuffer!==0)host.releaseExtra(extraBuffer);
    const embedded=nativeReadControlLifecycleState(record,0x40);
    nativeDestroyControlLifecycle(embedded,global,host);
    nativeCommitControlLifecycleState(embedded);
    nativeDestroyControlLifecycle(state,global,host);
  }
);

/** Original 0x475830 toolbar-control inner destructor. */
export const nativeDestroyToolbarControlInner=defineNativeFunction(
  {
    address:'0x00475830',name:'FUN_00475830',
    evidence:'docs/native-main/pseudocode/00475830.c'
  },
  (
    state:NativeControlLifecycleState,
    global:NativeControlLifecycleGlobal,host:NativeControlLifecycleHost
  ):void=>{
    nativeDestroyStaticControl(state,global,host);
  }
);

/** Original 0x475790 toolbar-control destructor entry. */
export const nativeDestroyToolbarControl=defineNativeFunction(
  {
    address:'0x00475790',name:'FUN_00475790',
    evidence:'docs/native-main/pseudocode/00475790.c'
  },
  (
    state:NativeControlLifecycleState,
    global:NativeControlLifecycleGlobal,host:NativeControlLifecycleHost
  ):void=>{
    nativeDestroyToolbarControlInner(state,global,host);
  }
);

/** Original 0x478606 global toolbar-control destruction entry. */
export const nativeDestroyGlobalToolbarControl=defineNativeFunction(
  {
    address:'0x00478606',
    name:'FUN_00478606',
    evidence:'docs/native-main/pseudocode/00478606.c'
  },
  (
    state:NativeControlLifecycleState,global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>nativeDestroyToolbarControl(state,global,host)
);

export interface NativeTabLayoutState {
  window:number;
  count:number;
}

export interface NativeTabLayoutHost {
  clientWidth(window:number):number;
  itemWidth(index:number):number;
  send(window:number,message:number,wParam:number,lParam:number):number;
  showWindow(window:number,visible:boolean):void;
  mulDiv(value:number,numerator:number,denominator:number):number;
}

/**
 * Original 0x4640CD tab-width fitting pass. The requested item widths are
 * sampled once; every resize pass calculates right-to-left MulDiv widths and
 * gives the accumulated remainder to item zero.
 */
export const nativeFitTabWidths=defineNativeFunction(
  {
    address:'0x004640CD',name:'FUN_004640cd',
    evidence:'docs/native-main/pseudocode/004640cd.c'
  },
  (state:NativeTabLayoutState,host:NativeTabLayoutHost):void=>{
    let currentTotal=0;
    let requestedTotal=0;
    for(let index=0;index<(state.count&0xff);index++){
      currentTotal+=host.send(state.window,0x101d,index,0);
      requestedTotal+=host.itemWidth(index);
    }
    let clientWidth=host.clientWidth(state.window);
    if(currentTotal===clientWidth)return;
    host.showWindow(state.window,false);
    let remaining=clientWidth-currentTotal;
    while(remaining!==0){
      let available=clientWidth;
      for(let index=(state.count&0xff)-1;index>=0;index--){
        let width=host.mulDiv(
          host.itemWidth(index),clientWidth,requestedTotal
        );
        available-=width;
        if(index===0)width+=available;
        host.send(state.window,0x101e,index,width&0xffff);
      }
      currentTotal+=remaining;
      clientWidth=host.clientWidth(state.window);
      remaining=clientWidth-currentTotal;
    }
    host.showWindow(state.window,true);
  }
);

export interface NativeRectValue {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeChildRectHost {
  parent(window:number):number;
  clientToScreen(window:number,point:{x:number;y:number}):boolean;
  screenToClient(window:number,point:{x:number;y:number}):boolean;
  clientRect(window:number):NativeRectValue|undefined;
}

export interface NativeChildRectResult {
  rect:NativeRectValue;
  result:number;
}

/** Original 0x461B6A child-client rectangle in parent coordinates. */
export const nativeChildClientRect=defineNativeFunction(
  {
    address:'0x00461B6A',name:'FUN_00461b6a',
    evidence:'docs/native-main/pseudocode/00461b6a.c'
  },
  (
    window:number,host:NativeChildRectHost
  ):NativeChildRectResult=>{
    const parent=host.parent(window);
    const point={x:0,y:0};
    let result=1;
    result*=host.clientToScreen(window,point)?1:0;
    result*=host.screenToClient(parent,point)?1:0;
    const rect=host.clientRect(window);
    if(!rect)throw new Error('Native child client rectangle is unavailable');
    const converted={
      left:rect.left+point.x,right:rect.right+point.x,
      top:rect.top+point.y,bottom:rect.bottom+point.y
    };
    return {rect:converted,result};
  }
);

export interface NativeCenterWindowHost {
  windowRect(window:number):NativeRectValue;
  isVisible(window:number):boolean;
  isIconic(window:number):boolean;
  workArea():NativeRectValue;
  setWindowPosition(window:number,x:number,y:number,flags:number):void;
}

/** Original 0x4623A6 center-window placement with work-area clamping. */
export const nativeCenterWindow=defineNativeFunction(
  {
    address:'0x004623A6',name:'FUN_004623a6',
    evidence:'docs/native-main/pseudocode/004623a6.c'
  },
  (
    window:number,reference:number,host:NativeCenterWindowHost
  ):void=>{
    const source=host.windowRect(window);
    const area=host.isVisible(reference)&&!host.isIconic(reference)
      ?host.windowRect(reference)
      :host.workArea();
    const width=source.right-source.left;
    const height=source.bottom-source.top;
    let x=Math.trunc(
      ((area.right+area.left)-width)/2
    );
    let y=Math.trunc(
      ((area.bottom+area.top)-height)/2
    );
    const work=host.workArea();
    x=Math.max(work.left,x);
    y=Math.max(work.top,y);
    if(work.right<x+width)x=work.right-width;
    if(work.bottom<y+height)y=work.bottom-height;
    host.setWindowPosition(window,x,y,5);
  }
);

export interface NativeCommandSelectionState {
  selected:number;
}

/** Original 0x464D2B selected command state and owner notification. */
export const nativeSetSelectedCommand=defineNativeFunction(
  {
    address:'0x00464D2B',name:'FUN_00464d2b',
    evidence:'docs/native-main/pseudocode/00464d2b.c'
  },
  (
    state:NativeCommandSelectionState,value:number,notify:boolean,
    onChange:(value:number)=>void
  ):void=>{
    state.selected=notify?value:-1;
    onChange(value);
  }
);

export interface NativeToolbarTextHost {
  textColor():number;
  specialMode():boolean;
  itemEnabled():boolean;
  command():number;
  draw(
    text:string,rect:NativeRectValue,flags:number,
    color:number,shadow:number
  ):void;
}

/** Original 0x464D62 owner-draw text color/shadow selection. */
export const nativeDrawToolbarText=defineNativeFunction(
  {
    address:'0x00464D62',name:'FUN_00464d62',
    evidence:'docs/native-main/pseudocode/00464d62.c'
  },
  (
    text:string,rect:NativeRectValue,flags:number,
    host:NativeToolbarTextHost
  ):void=>{
    const color=host.textColor();
    let shadow=0xffffffff;
    if(
      (!host.specialMode()&&!host.itemEnabled()&&color!==0xffffff)
      ||(host.specialMode()&&color!==0xffffff)
    ){
      shadow=host.command()===0x1000015?0x1000013:0xffffff;
    }
    host.draw(text,rect,flags,color,shadow);
  }
);
