import {defineNativeFunction} from '../registry';
import {
  nativeRuntimeModeIsThree,type NativeByteRecord
} from './accessors';
import {
  nativeScheduleScaledWait,nativeWaitForTimer,type NativeTimer
} from './clock';
import {nativeSetMfcWindowVisibility} from './mfcWindowState';
import {
  nativeCleanupTile409caa,nativeCreateTileDibBitmap409b08,
  nativePrepareTileColorBitmap40a51c,nativeTileSourceHeight409c11,
  type NativeTileCleanupHost,type NativeTileColorBitmapHost,
  type NativeTileDibBitmapHost,type NativeTileObject
} from './ownerDraw';
import {nativePointerSecondDword} from './miscNativeFunctions';
import {
  nativeEffectDword18,nativeEffectDword1c,nativeInterpreterDword24,
  nativeSceneDword08,type NativeRecord
} from './recordFields';

export interface NativeMessageWaitState {
  bytes:Uint8Array;
}

function writeMessageWaitDword(
  state:NativeMessageWaitState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native message-wait state is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

function readMessageWaitDword(
  state:NativeMessageWaitState,offset:number
):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native message-wait state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getInt32(offset,true);
}

export interface NativeMessageWaitHost {
  dispatchMessage():void;
}

/**
 * Original 0x47C4A5 wait setter. A nonzero target with a nonzero +8 state
 * pumps messages until the +0x14 completion field becomes nonzero.
 */
export const nativeSetMessageWaitTarget=defineNativeFunction(
  {
    address:'0x0047C4A5',
    name:'FUN_0047c4a5',
    evidence:'docs/native-main/pseudocode/0047c4a5.c'
  },
  (
    state:NativeMessageWaitState,value:number,host:NativeMessageWaitHost
  ):void=>{
    writeMessageWaitDword(state,0x10,value);
    if(readMessageWaitDword(state,8)!==0&&value!==0){
      while(readMessageWaitDword(state,0x14)===0)host.dispatchMessage();
    }
  }
);

export interface NativeKeyQueue {
  buffer:Uint16Array;
  writeIndex:number;
  count:number;
}

/** Original 0x47F220 bounded native keyboard FIFO write. */
export const nativeEnqueueWindowKey=defineNativeFunction(
  {
    address:'0x0047F220',name:'FUN_0047f220',
    evidence:'docs/native-main/pseudocode/0047f220.c'
  },
  (queue:NativeKeyQueue,value:number):void=>{
    if(queue.buffer.length<0x10)throw new RangeError('Native key queue is truncated');
    if(queue.count>=0x10)return;
    queue.buffer[queue.writeIndex]=value&0xffff;
    queue.writeIndex=(queue.writeIndex+1)&0x0f;
    queue.count++;
  }
);

export interface NativeCommandEnqueueHost {
  enqueue(value:number):void;
}

/** Original 0x47F210 command enqueue adapter. */
export const nativeEnqueueWindowCommand=defineNativeFunction(
  {
    address:'0x0047F210',name:'FUN_0047f210',
    evidence:'docs/native-main/pseudocode/0047f210.c'
  },
  (value:number,host:NativeCommandEnqueueHost):void=>{
    host.enqueue(value&0xff);
  }
);

export interface NativeChildListRefreshState {
  control:unknown;
}

export interface NativeChildListRefreshHost {
  sendMessage(
    control:unknown,message:number,wParam:number,lParam:number
  ):unknown;
}

/**
 * Original 0x46403F list refresh. The embedded control at +0x10 receives
 * LVM_UPDATE with all message arguments zero.
 */
export const nativeRefreshChildList=defineNativeFunction(
  {
    address:'0x0046403F',name:'FUN_0046403f',
    evidence:'docs/native-main/pseudocode/0046403f.c'
  },
  (
    state:NativeChildListRefreshState,host:NativeChildListRefreshHost
  ):void=>{
    host.sendMessage(state.control,0x102a,0,0);
  }
);

const NATIVE_VIRTUAL_KEYS=new Map<number,number>([
  [0x21,0x4900],[0x22,0x5100],[0x23,0x4f00],[0x24,0x4700],
  [0x25,0x4b00],[0x26,0x4800],[0x27,0x4d00],[0x28,0x5000],
  [0x2d,0x5200],[0x2e,0x5300]
]);

/** Original 0x47F24B virtual-key translation and enqueue. */
export const nativeTranslateWindowKey=defineNativeFunction(
  {
    address:'0x0047F24B',name:'FUN_0047f24b',
    evidence:'docs/native-main/pseudocode/0047f24b.c'
  },
  (key:number,host:NativeCommandEnqueueHost):void=>{
    const value=key&0xffff;
    let translated=0;
    if(value<0x70||value>0x79){
      translated=NATIVE_VIRTUAL_KEYS.get(value)??0;
    }else{
      translated=(value&0x0f)+0x3b00;
    }
    if(translated!==0)host.enqueue(translated&0xffff);
  }
);

export interface NativeMessagePumpHost {
  pumpOne():void;
}

/** Original 0x47EAC4 peek/translate/dispatch gate. */
export const nativePumpWindowMessages=defineNativeFunction(
  {
    address:'0x0047EAC4',name:'FUN_0047eac4',
    evidence:'docs/native-main/pseudocode/0047eac4.c'
  },
  (host:NativeMessagePumpHost):void=>{
    host.pumpOne();
  }
);

export interface NativeScriptQueueWaitHost extends NativeMessagePumpHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x44C601. The 0x492F90 interpreter reports its queued count from
 * +0x24; each iteration advances one queue entry, pumps one message and
 * stops immediately when scene state dword +0x08 becomes zero.
 */
export const nativeWaitForScriptQueue=defineNativeFunction(
  {
    address:'0x0044C601',
    name:'FUN_0044c601',
    evidence:
      'docs/native-main/pseudocode/0044c601.c; cached +0x24 count, ' +
      '0x4180C1 advance and exact +0x08 early-stop read'
  },
  (state:NativeRecord,host:NativeScriptQueueWaitHost):void=>{
    const count=nativeInterpreterDword24(state);
    for(let index=0;index<count;index++){
      host.call('4180c1',state);
      nativePumpWindowMessages(host);
      if(nativeSceneDword08(state)===0)return;
    }
  }
);

export interface NativePopupPanelHost {
  isWindow(window:unknown):boolean;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x475FC7 popup dismissal. The native owner contains three child
 * panel states at +0x18, +0x4C and +0x80; mode values outside 0..2 do nothing.
 */
export const nativeDismissPopupPanel=defineNativeFunction(
  {
    address:'0x00475FC7',
    name:'FUN_00475fc7',
    evidence:
      'docs/native-main/pseudocode/00475fc7.c; ' +
      '0x462E1A is registered by nativeSuspendListPanelImage462e1a'
  },
  (
    owner:NativePopupOwnerControlState,mode:number,
    host:NativeListSuspendHost
  ):void=>{
    if(!host.isWindow(owner.window))return;
    if(mode>=0&&mode<3){
      nativeSuspendListPanelImage462e1a(owner.lists[mode]!,host);
    }
  }
);

/**
 * Original 0x476029 two-state popup setter. The native selected record is
 * +0xB4 for mode 0 and +0xE0 for every other mode.
 */
export const nativeSetPopupPanelState=defineNativeFunction(
  {
    address:'0x00476029',
    name:'FUN_00476029',
    evidence:
      'docs/native-main/pseudocode/00476029.c; ' +
      '0x463183 is registered by nativeRedrawImageControl463183'
  },
  (
    owner:NativePopupOwnerControlState,mode:number,value:number,
    host:NativeImageRedrawHost
  ):void=>{
    nativeRedrawImageControl463183(
      owner.images[mode===0?0:1]!,value,host
    );
  }
);

export interface NativePopupWindowUpdateHost {
  window:unknown;
  isWindow(window:unknown):boolean;
  lockWindowUpdate(window:unknown):void;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x476176 three-panel window-update transaction. */
export const nativeUpdateThreePopupPanels=defineNativeFunction(
  {
    address:'0x00476176',
    name:'FUN_00476176',
    evidence:
      'docs/native-main/pseudocode/00476176.c; ' +
      '0x462B2C child controllers remain host calls'
  },
  (
    owner:NativePopupOwnerControlState,value:number,
    host:NativeListPanelVisibilityHost&{
      lockWindowUpdate(window:unknown):void;
    }
  ):void=>{
    if(!host.isWindow(owner.window))return;
    host.lockWindowUpdate(owner.window);
    for(const panel of owner.lists){
      nativeSetListPanelVisibility462b2c(panel,value,host);
    }
    host.lockWindowUpdate(undefined);
  }
);

/** Original 0x475E67 five-panel update and +0x10C state write. */
export const nativeUpdateFivePopupPanels=defineNativeFunction(
  {
    address:'0x00475E67',
    name:'FUN_00475e67',
    evidence:
      'docs/native-main/pseudocode/00475e67.c; ' +
      '0x462B2C/0x46305A child controllers remain host calls'
  },
  (
    state:NativePopupOwnerControlState&{
      bytes:Uint8Array;field10c:number;
    },
    value:number,host:NativeListPanelVisibilityHost&{
      showWindow(window:unknown,command:number):void;
      lockWindowUpdate(window:unknown):void;
    }
  ):void=>{
    if(host.isWindow(state.window)){
      host.lockWindowUpdate(state.window);
      for(const panel of state.lists){
        nativeSetListPanelVisibility462b2c(panel,value,host);
      }
      for(const image of state.images){
        nativeSetMfcWindowVisibility(image,value,host);
      }
      host.lockWindowUpdate(undefined);
    }
    state.field10c=value|0;
  }
);

export interface NativePopupToolbarState {
  window:unknown;
  lists:[
    NativePanelDepthControlState,NativePanelDepthControlState,
    NativePanelDepthControlState
  ];
  images:[NativeImageControlState,NativeImageControlState];
  field0c?:number;
  buttonData?:unknown;
  buttonCount?:number;
  updateValue:number;
  openHandle?:unknown;
}

export interface NativePopupToolbarHost {
  isWindow(window:unknown):boolean;
  mainWidth():number;
  mainHeight():number;
  auxiliaryWidth():number;
  auxiliaryHeight():number;
  call(address:string,...args:unknown[]):number;
}

export interface NativeToolbarWindowState {
  window:unknown;
  field0c?:number;
  buttonData?:unknown;
  buttonCount?:number;
}

/**
 * Original 0x46359E toolbar creation. The native function only creates the
 * toolbar when its stored window is absent, binds it through 0x46280A and
 * records the button table/count at +0x10/+0x14.
 */
export const nativeCreateToolbar46359e=defineNativeFunction(
  {
    address:'0x0046359E',
    name:'FUN_0046359e',
    evidence:
      'docs/native-main/pseudocode/0046359e.c; ' +
      'CreateToolbarEx and controller binding remain host calls'
  },
  (
    state:NativeToolbarWindowState,parent:unknown,windowStyle:number,
    controlId:number,imageCount:number,instance:number,
    bitmapResource:number,buttonData:unknown,buttonCount:number,
    buttonWidth:number,buttonHeight:number,arg11:number,
    arg12:number,arg13:number,host:NativePopupToolbarHost
  ):unknown=>{
    if(!host.isWindow(state.window)){
      const window=host.call(
        'CreateToolbarEx',parent,windowStyle,controlId,imageCount,instance,
        bitmapResource,buttonData,buttonCount,buttonWidth,buttonHeight,
        arg11,arg12,arg13
      );
      state.window=window;
      if(window!==0)host.call('46280a',state,window);
      state.field0c=0;
      state.buttonData=buttonData;
      state.buttonCount=buttonCount;
    }
    return state.window;
  }
);

export interface NativeListWindowHost {
  isWindow(window:unknown):boolean;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x462A32 static list-control creation. The native window is
 * two pixels wider and taller than its embedded list child.
 */
export const nativeCreateStaticListControl462a32=defineNativeFunction(
  {
    address:'0x00462A32',
    name:'FUN_00462a32',
    evidence:
      'docs/native-main/pseudocode/00462a32.c; ' +
      'Win32 creation, parenting and visibility operations remain host calls'
  },
  (
    state:NativePanelDepthControlState,parent:unknown,childWindow:unknown,
    color:number,x:number,y:number,width:number,height:number,
    initialValue:number,host:NativeListWindowHost
  ):unknown=>{
    const window=host.call(
      'CreateWindowExA',0,0x0048e6b4,0x004b6908,0x5000100e,
      x,y,(width+2)|0,(height+2)|0,parent,0,0x004b6a60,0
    );
    state.window=window;
    state.color=color;
    if(window!==0){
      host.call('46280a',state,window);
      if(host.isWindow(childWindow)){
        state.childWindow=childWindow;
        host.call('SetParent',childWindow,window);
        host.call('MoveWindow',childWindow,0,0,width,height,0);
        host.call('462b2c',state,initialValue);
      }
    }
    return state.window;
  }
);

/**
 * Original 0x462F79 image-control creation. The static window size comes from
 * the tile object loaded by 0x40971D; bitmap preparation and visibility are
 * retained in native order.
 */
export const nativeCreateImageControl462f79=defineNativeFunction(
  {
    address:'0x00462F79',
    name:'FUN_00462f79',
    evidence:
      'docs/native-main/pseudocode/00462f79.c; ' +
      'resource, bitmap and Win32 operations remain host calls'
  },
  (
    state:NativeImageControlState,parent:unknown,resourceId:number,
    x:number,y:number,visible:number,host:NativeListWindowHost
  ):unknown=>{
    host.call('40971d',state.tile,0x004b6a60,resourceId);
    const height=host.call('409c11',state.tile);
    const width=host.call('409bf2',state.tile);
    const window=host.call(
      'CreateWindowExA',0,0x0048e6bc,0x004b690c,0x4000000e,
      x,y,width,height,parent,0,0x004b6a60,0
    );
    state.window=window;
    if(window!==0){
      host.call('46280a',state,window);
      if(state.depth===0){
        host.call('40a51c',state.tile);
      }else{
        const dc=host.call('GetDC',window);
        host.call('409b08',state.tile,dc);
        host.call('ReleaseDC',window,dc);
      }
      host.call('46305a',state,visible);
    }
    return state.window;
  }
);

/**
 * Original 0x475D21 toolbar-owner initialization. The native toolbar is
 * created only when its window is absent, followed by three child list
 * panels and the two image controls at fixed positions.
 */
export const nativeInitializePopupToolbar475d21=defineNativeFunction(
  {
    address:'0x00475D21',
    name:'FUN_00475d21',
    evidence:
      'docs/native-main/pseudocode/00475d21.c; ' +
      'toolbar and child control creation remain explicit host calls'
  },
  (
    state:NativePopupToolbarState,parent:unknown,
    host:NativePopupToolbarHost
  ):unknown=>{
    if(!host.isWindow(state.window)){
      nativeCreateToolbar46359e(
        state,parent,0x50000100,0x71,0x0d,0x004b6a60,
        0x6a,0x0048e9b0,10,0x18,0x1c,0,0,0x14,host
      );
      if(state.window!==0&&state.window!==undefined&&state.window!==null){
        nativeCreateStaticListControl462a32(
          state.lists[0],state.window,0x004b6014,
          0x12,0x10e,2,host.mainWidth(),host.mainHeight(),0,host
        );
        nativeCreateStaticListControl462a32(
          state.lists[1],state.window,0x004b6018,
          0x13,0x1bf,2,host.auxiliaryWidth(),host.auxiliaryHeight(),0,host
        );
        nativeCreateStaticListControl462a32(
          state.lists[2],state.window,0x004b5fdc,
          4,0x156,0x19,200,8,0,host
        );
        nativeCreateImageControl462f79(
          state.images[0],state.window,0x15e,0x142,0x16,0,host
        );
        nativeCreateImageControl462f79(
          state.images[1],state.window,0x15f,0x222,0x16,0,host
        );
      }
      state.updateValue=0;
    }
    return state.window;
  }
);

/**
 * Original 0x476203 popup-owner initialization wrapper. The native dword
 * result at 0x4B6A8C is recorded and returned as a boolean.
 */
export const nativeQueryPopupToolbar476203=defineNativeFunction(
  {
    address:'0x00476203',
    name:'FUN_00476203',
    evidence:
      'docs/native-main/pseudocode/00476203.c; ' +
      '0x475D21 retains explicit control-creation host calls'
  },
  (
    state:NativePopupToolbarState,parent:unknown,
    host:NativePopupToolbarHost
  ):boolean=>{
    const result=nativeInitializePopupToolbar475d21(state,parent,host);
    state.openHandle=result;
    return result!==0;
  }
);

export interface NativePresentationWindowTeardownHost {
  helperWindow:unknown;
  mainWindow:unknown;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x4764B8 runtime presentation-window teardown. */
export const nativeTeardownPresentationWindow=defineNativeFunction(
  {
    address:'0x004764B8',
    name:'FUN_004764b8',
    evidence:
      'docs/native-main/pseudocode/004764b8.c; ' +
      'Win32 show/message and media teardown remain host calls'
  },
  (host:NativePresentationWindowTeardownHost):void=>{
    host.call('ShowWindow',host.helperWindow,0);
    host.call('46364f',0x004b6bc0);
    host.call('476203',host.mainWindow);
    host.call('SendMessageA',host.helperWindow,5,0,0);
    host.call('ShowWindow',host.helperWindow,5);
    host.call('4759bc',0);
  }
);

export interface NativePanelDepthControlState {
  window:unknown;
  childWindow:unknown;
  depth:number;
  color:number;
  tile:NativeTileObject;
}

export interface NativePanelResumeHost {
  isWindow(window:unknown):boolean;
  call(address:string,...args:unknown[]):number;
  tileCleanupHost():NativeTileCleanupHost;
}

export interface NativePanelDepthHost extends NativePanelResumeHost {
  isWindowVisible(window:unknown):boolean;
}

export interface NativeListSuspendHost extends NativePanelDepthHost {
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  swapHeapState(value:unknown):unknown;
  allocate(size:number):unknown;
  getDC(window:unknown):unknown;
  releaseDC(window:unknown,dc:unknown):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):unknown;
  showWindow(window:unknown,command:number):void;
}

/**
 * Original 0x462BDE list-panel suspension. The native code snapshots the
 * selected client rectangle into a temporary indexed surface, initializes the
 * panel tile, sends the resulting bitmap in WM_SETIMAGE, hides the child and
 * restores the selected graphics surface.
 */
export const nativeSuspendListPanelImage462bde=defineNativeFunction(
  {
    address:'0x00462BDE',
    name:'FUN_00462bde',
    evidence:
      'docs/native-main/pseudocode/00462bde.c; ' +
      'surface, bitmap and Win32 operations remain explicit host calls'
  },
  (
    state:NativePanelDepthControlState,host:NativeListSuspendHost
  ):void=>{
    const rect=host.clientRect(state.window);
    const width=(rect.right-rect.left)|0;
    const height=(rect.bottom-rect.top)|0;
    const previous=host.swapHeapState(0);
    const buffer=host.allocate((width*height)>>>0);
    host.swapHeapState(previous);
    if(buffer===undefined||buffer===null||buffer===0)return;

    host.call('47cae3',state.color);
    host.call('47e251',0,0,width,height,buffer);
    host.call('40979d',state.tile,buffer,width,height);
    const dc=host.getDC(state.window);
    const bitmap=host.call('409b08',state.tile,dc);
    host.sendMessage(state.window,0x172,0,bitmap);
    host.releaseDC(state.window,dc);
    host.showWindow(state.childWindow,0);
    host.call('47cae3',0);
    host.call('481020',buffer);
  }
);

/**
 * Original 0x462E1A post-dismiss list-panel snapshot. Unlike 0x462BDE it
 * runs only at positive depth and initializes the tile through 0x40995F.
 */
export const nativeSuspendListPanelImage462e1a=defineNativeFunction(
  {
    address:'0x00462E1A',
    name:'FUN_00462e1a',
    evidence:
      'docs/native-main/pseudocode/00462e1a.c; ' +
      'surface, bitmap and Win32 operations remain explicit host calls'
  },
  (
    state:NativePanelDepthControlState,host:NativeListSuspendHost
  ):void=>{
    if(state.depth<=0)return;
    const rect=host.clientRect(state.window);
    const width=(rect.right-rect.left)|0;
    const height=(rect.bottom-rect.top)|0;
    const previous=host.swapHeapState(0);
    const buffer=host.allocate((width*height)>>>0);
    host.swapHeapState(previous);
    if(buffer===undefined||buffer===null||buffer===0)return;

    host.call('47cae3',state.color);
    host.call('47e251',0,0,width,height,buffer);
    host.call('40995f',state.tile,buffer,width,height);
    const dc=host.getDC(state.window);
    const bitmap=host.call('409b08',state.tile,dc);
    host.sendMessage(state.window,0x172,0,bitmap);
    host.releaseDC(state.window,dc);
    host.showWindow(state.childWindow,0);
    host.call('47cae3',0);
    host.call('481020',buffer);
  }
);

export interface NativeListResumeHost extends NativePanelResumeHost {
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):unknown;
  showWindow(window:unknown,command:number):void;
  setWindowPos(
    window:unknown,insertAfter:unknown,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
}

/**
 * Original 0x462CF4 list-panel restore. WM_GETIMAGE decides whether the child
 * is shown and resized; the tile object is cleaned up unconditionally.
 */
export const nativeRestoreListPanelImage462cf4=defineNativeFunction(
  {
    address:'0x00462CF4',
    name:'FUN_00462cf4',
    evidence:'docs/native-main/pseudocode/00462cf4.c'
  },
  (
    state:NativePanelDepthControlState,host:NativeListResumeHost
  ):void=>{
    if(host.sendMessage(state.window,0x173,0,0)!==0){
      host.showWindow(state.childWindow,5);
      host.sendMessage(state.window,0x172,0,0);
      const info=state.tile.info;
      const height=(
        nativeTileSourceHeight409c11(
          info?{header:{bytes:info}}:{}
        )|0
      )+2;
      const width=nativePointerSecondDword(
        new DataView(
          state.tile.bytes.buffer,state.tile.bytes.byteOffset,
          state.tile.bytes.byteLength
        ).getUint32(0,true),
        info?new DataView(
          info.buffer,info.byteOffset,info.byteLength
        ).getUint32(4,true):0
      )|0;
      host.setWindowPos(
        state.window,undefined,0,0,(width+2)|0,height,0x26
      );
    }
    nativeCleanupTile409caa(state.tile,host.tileCleanupHost());
  }
);

export interface NativeListPanelVisibilityHost
  extends NativeListSuspendHost,NativeListResumeHost {}

/**
 * Original 0x462B2C list-panel visibility update. Zero hides and restores a
 * previously acquired bitmap; nonzero either shows at depth zero or invokes
 * the native snapshot path.
 */
export const nativeSetListPanelVisibility462b2c=defineNativeFunction(
  {
    address:'0x00462B2C',
    name:'FUN_00462b2c',
    evidence:
      'docs/native-main/pseudocode/00462b2c.c; ' +
      'surface and Win32 operations remain explicit host calls'
  },
  (
    state:NativePanelDepthControlState,value:number,
    host:NativeListPanelVisibilityHost
  ):void=>{
    if(value===0){
      host.showWindow(state.childWindow,0);
      if(
        state.depth>0
        &&host.sendMessage(state.window,0x173,0,0)!==0
      ){
        host.sendMessage(state.window,0x172,0,0);
        const height=(host.call('409c11',state.tile)|0)+2;
        const width=host.call('409bf2',state.tile)|0;
        host.setWindowPos(
          state.window,undefined,0,0,(width+2)|0,height,0x26
        );
      }
    }else if(state.depth===0){
      host.showWindow(state.childWindow,5);
    }else{
      nativeSuspendListPanelImage462bde(state,host);
    }
  }
);

/**
 * Original 0x462D7C list-panel display suspension. The child list is only
 * dismissed while its depth is zero and its image window is visible.
 */
export const nativeSuspendListPanel462d7c=defineNativeFunction(
  {
    address:'0x00462D7C',
    name:'FUN_00462d7c',
    evidence:
      'docs/native-main/pseudocode/00462d7c.c; ' +
      '0x462BDE remains an explicit host call'
  },
  (
    state:NativePanelDepthControlState,host:NativeListSuspendHost
  ):void=>{
    if(
      host.isWindow(state.window)
      &&host.isWindowVisible(state.childWindow)
      &&state.depth===0
    ){
      nativeSuspendListPanelImage462bde(state,host);
    }
    state.depth=(state.depth+1)|0;
  }
);

/**
 * Original 0x462DC9 list-panel display resume. A depth reaching zero invokes
 * the native list restore before the negative clamp.
 */
export const nativeResumeListPanel462dc9=defineNativeFunction(
  {
    address:'0x00462DC9',
    name:'FUN_00462dc9',
    evidence:
      'docs/native-main/pseudocode/00462dc9.c; ' +
      '0x462CF4 remains an explicit host call'
  },
  (
    state:NativePanelDepthControlState,host:NativeListResumeHost
  ):void=>{
    state.depth=(state.depth-1)|0;
    if(state.depth===0&&host.isWindow(state.window)){
      nativeRestoreListPanelImage462cf4(state,host);
      return;
    }
    if(state.depth<0)state.depth=0;
  }
);

export interface NativeImageControlState {
  window:unknown;
  depth:number;
  tile:NativeTileObject;
}

export interface NativeImageControlHost {
  isWindow(window:unknown):boolean;
  getDC(window:unknown):unknown;
  releaseDC(window:unknown,dc:unknown):void;
  invalidateRect(window:unknown,rect:unknown,erase:number):void;
  updateWindow(window:unknown):void;
  tileDibHost():NativeTileDibBitmapHost;
  tileColorHost():NativeTileColorBitmapHost;
}

/**
 * Original 0x46308D image-control acquisition. When its depth is zero the
 * native DIB bitmap is rebuilt from the control's tile object before the
 * invalidation and depth increment.
 */
export const nativeSuspendImageControl46308d=defineNativeFunction(
  {
    address:'0x0046308D',
    name:'FUN_0046308d',
    evidence:
      'docs/native-main/pseudocode/0046308d.c; ' +
      '0x409B08 remains an explicit host call'
  },
  (
    state:NativeImageControlState,host:NativeImageControlHost
  ):void=>{
    if(host.isWindow(state.window)&&state.depth===0){
      const dc=host.getDC(state.window);
      nativeCreateTileDibBitmap409b08(state.tile,dc,host.tileDibHost());
      host.releaseDC(state.window,dc);
      host.invalidateRect(state.window,undefined,0);
      host.updateWindow(state.window);
    }
    state.depth=(state.depth+1)|0;
  }
);

/**
 * Original 0x463111 image-control release. At zero remaining depth the tile
 * color bitmap is prepared before invalidation; negative depth is clamped.
 */
export const nativeResumeImageControl463111=defineNativeFunction(
  {
    address:'0x00463111',
    name:'FUN_00463111',
    evidence:
      'docs/native-main/pseudocode/00463111.c; ' +
      '0x40A51C remains an explicit host call'
  },
  (
    state:NativeImageControlState,host:NativeImageControlHost
  ):void=>{
    state.depth=(state.depth-1)|0;
    if(state.depth===0&&host.isWindow(state.window)){
      nativePrepareTileColorBitmap40a51c(state.tile,host.tileColorHost());
      host.invalidateRect(state.window,undefined,0);
      host.updateWindow(state.window);
      return;
    }
    if(state.depth<0)state.depth=0;
  }
);

export interface NativeImageRedrawHost {
  isWindowVisible(window:unknown):boolean;
  getDC(window:unknown):unknown;
  releaseDC(window:unknown,dc:unknown):void;
  createCompatibleDC(dc:unknown):unknown;
  deleteDC(dc:unknown):void;
  selectObject(dc:unknown,object:unknown):unknown;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x463183 image-control repaint. Mode zero draws the tile through
 * 0x40A1C2. Other modes select the tile's +0x14 bitmap and perform the native
 * SRCCOPY/AND/SRCCOPY BitBlt sequence before releasing both DCs.
 */
export const nativeRedrawImageControl463183=defineNativeFunction(
  {
    address:'0x00463183',
    name:'FUN_00463183',
    evidence:
      'docs/native-main/pseudocode/00463183.c; ' +
      'GDI bitmap and image-list operations remain explicit host calls'
  },
  (
    state:{window:unknown;tile:unknown},mode:number,
    host:NativeImageRedrawHost
  ):void=>{
    if(!host.isWindowVisible(state.window))return;
    const dc=host.getDC(state.window);
    if(mode===0){
      host.call('40a1c2',state.tile,dc,0,0,0,1);
    }else{
      const source=host.createCompatibleDC(dc);
      const bitmap=host.call('472840',state.tile);
      host.selectObject(source,bitmap);
      for(const operation of [0x550009,0x8800c6,0x550009]){
        const height=host.call('409c11',state.tile);
        const width=host.call('409bf2',state.tile);
        host.call(
          'BitBlt',dc,0,0,width,height,source,0,0,operation
        );
      }
      host.deleteDC(source);
    }
    host.releaseDC(state.window,dc);
  }
);

export interface NativePopupOwnerControlState {
  window:unknown;
  lists:[
    NativePanelDepthControlState,NativePanelDepthControlState,
    NativePanelDepthControlState
  ];
  images:[NativeImageControlState,NativeImageControlState];
}

/**
 * Original 0x475EFA owner display suspension. Native offsets +0x18, +0x4C
 * and +0x80 are list panels; +0xB4 and +0xE0 are image controls.
 */
export const nativeSuspendPopupOwnerControls475efa=defineNativeFunction(
  {
    address:'0x00475EFA',
    name:'FUN_00475efa',
    evidence:
      'docs/native-main/pseudocode/00475efa.c; ' +
      'child suspension functions retain explicit host boundaries'
  },
  (
    state:NativePopupOwnerControlState,
    host:NativeListSuspendHost&NativeImageControlHost
  ):void=>{
    for(const panel of state.lists)nativeSuspendListPanel462d7c(panel,host);
    for(const image of state.images)nativeSuspendImageControl46308d(
      image,host
    );
  }
);

export interface NativePopupOwnerResumeHost
  extends NativeImageControlHost,NativeListResumeHost {
  lockWindowUpdate(window:unknown):void;
}

/**
 * Original 0x475F45 owner display resume. The owner is locked only when it
 * is a valid window; the same condition is rechecked before unlocking.
 */
export const nativeResumePopupOwnerControls475f45=defineNativeFunction(
  {
    address:'0x00475F45',
    name:'FUN_00475f45',
    evidence:
      'docs/native-main/pseudocode/00475f45.c; ' +
      'child resume functions retain explicit host boundaries'
  },
  (
    state:NativePopupOwnerControlState,
    host:NativePopupOwnerResumeHost
  ):void=>{
    if(host.isWindow(state.window))host.lockWindowUpdate(state.window);
    for(const panel of state.lists)nativeResumeListPanel462dc9(panel,host);
    if(host.isWindow(state.window))host.lockWindowUpdate(undefined);
    for(const image of state.images)nativeResumeImageControl463111(
      image,host
    );
  }
);

/** Original 0x47EA6A non-blocking native input availability check. */
export const nativeWindowInputPending=defineNativeFunction(
  {
    address:'0x0047EA6A',name:'FUN_0047ea6a',
    evidence:'docs/native-main/pseudocode/0047ea6a.c'
  },
  (queue:NativeKeyQueue,host:NativeMessagePumpHost):boolean=>{
    nativePumpWindowMessages(host);
    return queue.count!==0;
  }
);

export interface NativeWindowInputValue {
  value:number;
  prefix:number;
}

/**
 * Original 0x47EA7B blocking queue read. The host message pump is the only
 * browser-specific boundary; queue count and read-index arithmetic are native.
 */
export const nativeReadWindowInput=defineNativeFunction(
  {
    address:'0x0047EA7B',name:'FUN_0047ea7b',
    evidence:'docs/native-main/pseudocode/0047ea7b.c'
  },
  (queue:NativeKeyQueue,readIndex:number,host:NativeMessagePumpHost):NativeWindowInputValue=>{
    while(queue.count===0)nativePumpWindowMessages(host);
    const value=queue.buffer[readIndex&0x0f];
    if(value===undefined)throw new RangeError('Native key queue read is out of range');
    queue.count--;
    return {value,prefix:0};
  }
);

export interface NativePaintHookState {
  paintHook:((visible:boolean)=>void)|undefined;
}

/** Original 0x47EABA root-window paint callback assignment. */
export const nativeSetWindowPaintHook=defineNativeFunction(
  {
    address:'0x0047EABA',name:'FUN_0047eaba',
    evidence:'docs/native-main/pseudocode/0047eaba.c'
  },
  (
    state:NativePaintHookState,hook:((visible:boolean)=>void)|undefined
  ):void=>{
    state.paintHook=hook;
  }
);

export interface NativeGraphicsCleanupState {
  surfaces:ArrayLike<unknown>;
  palette:unknown|undefined;
}

export interface NativeGraphicsCleanupHost {
  releaseSurface(index:number):void;
  clearSurface(index:number):void;
  restoreMapMode():void;
  restoreObject(kind:'a'|'b'):void;
  deleteObject(kind:'surface'|'backing'|'palette'):void;
  deleteDeviceContext():void;
}

/** Original 0x47D107 graphics and palette teardown. */
export const nativeCleanupWindowGraphics=defineNativeFunction(
  {
    address:'0x0047D107',name:'FUN_0047d107',
    evidence:'docs/native-main/pseudocode/0047d107.c'
  },
  (
    state:NativeGraphicsCleanupState,host:NativeGraphicsCleanupHost
  ):void=>{
    if(state.surfaces.length>0&&state.surfaces[0]){
      for(let index=0;index<state.surfaces.length;index++){
        host.releaseSurface(index);
        host.clearSurface(index);
      }
      host.restoreMapMode();
      host.restoreObject('a');
      host.restoreObject('b');
      host.deleteObject('surface');
      host.deleteDeviceContext();
      host.deleteObject('backing');
    }
    if(state.palette){
      host.deleteObject('palette');
      state.palette=undefined;
    }
  }
);

export interface NativeRootWindowProcState {
  keyboard:NativeKeyQueue;
  quitCode:number;
  menuActive:boolean;
  mouseFlags:number;
  paintHook:((visible:boolean)=>void)|undefined;
  palette:unknown|undefined;
  paletteSyncEnabled:boolean;
  surfaces:ArrayLike<unknown>;
}

export interface NativeRootWindowProcHost {
  defWindowProc(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
  cleanupGraphics():void;
  postQuit(code:number):void;
  beginPaint(window:unknown):unknown;
  selectPalette(context:unknown,palette:unknown):void;
  realizePalette(context:unknown):number;
  endPaint(window:unknown,context:unknown):void;
  findSurface(window:unknown):number;
  blitSurface(
    index:number,x:number,y:number,width:number,height:number
  ):void;
  surfaceWidth(index:number):number;
  surfaceHeight(index:number):number;
  invalidate(window:unknown):void;
  restoreMenuResources():void;
  rebuildPalette():void;
  applyPalette(index:number):void;
  getContext(window:unknown):unknown;
  releaseContext(window:unknown,context:unknown):void;
}

/**
 * Original 0x47EF5F root window procedure. It preserves message-range
 * branching, fallthrough to DefWindowProc, immediate-return messages, mouse
 * state bits, palette realization and quota tail behavior.
 */
export const nativeRootWindowProc=defineNativeFunction(
  {
    address:'0x0047EF5F',name:'FUN_0047ef5f',
    evidence:'docs/native-main/pseudocode/0047ef5f.c'
  },
  (
    state:NativeRootWindowProcState,window:unknown,message:number,
    wParam:unknown,lParam:number,host:NativeRootWindowProcHost
  ):number=>{
    if(message<6){
      if(message===5){
        if(wParam===1){
          state.menuActive=true;
        }else if(wParam===0&&state.menuActive){
          state.menuActive=false;
          host.restoreMenuResources();
        }
      }else if(message===2){
        host.cleanupGraphics();
        host.postQuit(state.quitCode);
        return 0;
      }
      return host.defWindowProc(window,message,wParam,lParam);
    }
    if(message<0x10){
      if(message!==0x0f){
        if(message===6){
          state.paintHook?.(wParam!==0);
        }else if(message===7){
          host.invalidate(window);
          return 0;
        }
        return host.defWindowProc(window,message,wParam,lParam);
      }
      const context=host.beginPaint(window);
      if(state.palette){
        host.selectPalette(context,state.palette);
        host.realizePalette(context);
      }
      const index=host.findSurface(window);
      host.blitSurface(
        index,0,0,host.surfaceWidth(index),host.surfaceHeight(index)
      );
      host.endPaint(window,context);
      return 0;
    }
    if(message<0x15){
      if(message!==0x14&&message===0x10){
        state.paintHook?.(false);
      }
      return 0;
    }
    if(message<0x101){
      if(message!==0x100){
        if(message===0x7e)host.rebuildPalette();
        return host.defWindowProc(window,message,wParam,lParam);
      }
      nativeTranslateWindowKey(Number(wParam),{
        enqueue:(value)=>nativeEnqueueWindowKey(state.keyboard,value)
      });
      return 0;
    }
    if(message!==0x102){
      if(message===0x201)state.mouseFlags|=1;
      else if(message===0x202)state.mouseFlags&=~1;
      else if(message===0x204)state.mouseFlags|=2;
      else if(message===0x205)state.mouseFlags&=~2;
      else if(message===0x30f||(message===0x311&&wParam!==window)){
        if(state.paletteSyncEnabled&&state.surfaces.length>0){
          for(let index=0;index<state.surfaces.length;index++){
            host.applyPalette(index);
          }
        }
        const context=host.getContext(window);
        if(state.palette)host.selectPalette(context,state.palette);
        const realized=host.realizePalette(context);
        host.releaseContext(window,context);
        if(realized!==0){
          host.invalidate(window);
          return realized;
        }
        return 0;
      }
      return host.defWindowProc(window,message,wParam,lParam);
    }
    nativeEnqueueWindowCommand(Number(wParam)&0xff,{
      enqueue:(value)=>nativeEnqueueWindowKey(state.keyboard,value)
    });
    return 0;
  }
);

export interface NativeMessagePumpMode2Host extends NativeMessagePumpHost {
  peekMessage():
    |{message:number;wParam:unknown;lParam:number}
    |undefined;
  translateMessage(message:{message:number;wParam:unknown;lParam:number}):void;
  dispatchMessage(message:{message:number;wParam:unknown;lParam:number}):void;
}

/**
 * Original 0x47EAF5 message-pump mode dispatcher. Mode one drains the native
 * key queue; mode two peeks/translates/dispatches until empty while folding
 * mouse press/release messages into the persistent mouse flag dword.
 */
export const nativeDrainWindowMessages=defineNativeFunction(
  {
    address:'0x0047EAF5',name:'FUN_0047eaf5',
    evidence:'docs/native-main/pseudocode/0047eaf5.c'
  },
  (
    mode:number,queue:NativeKeyQueue,mouse:{flags:number},
    host:NativeMessagePumpMode2Host
  ):void=>{
    if(mode===1){
      while(nativeWindowInputPending(queue,host)){
        const readIndex=(queue.writeIndex-queue.count)&0x0f;
        nativeReadWindowInput(queue,readIndex,host);
      }
      return;
    }
    if(mode!==2)return;
    while(true){
      const message=host.peekMessage();
      if(!message)break;
      const forwarded={...message};
      if(message.message===0x201)mouse.flags|=1;
      else if(message.message===0x202)mouse.flags&=~1;
      else if(message.message===0x204)mouse.flags|=2;
      else if(message.message===0x205)mouse.flags&=~2;
      if(
        message.message===0x201||message.message===0x202
        ||message.message===0x204||message.message===0x205
      )forwarded.message=0;
      host.translateMessage(forwarded);
      host.dispatchMessage(forwarded);
    }
  }
);

export interface NativeDrainAndPumpHost extends NativeMessagePumpMode2Host {}

function drainAndPump(
  mode:number,queue:NativeKeyQueue,mouse:{flags:number},
  host:NativeDrainAndPumpHost
):void{
  nativeDrainWindowMessages(mode,queue,mouse,host);
  nativePumpWindowMessages(host);
}

/** Original 0x42C557 mode-two drain followed by one message pump. */
export const nativeDrainMouseMessages=defineNativeFunction(
  {
    address:'0x0042C557',
    name:'FUN_0042c557',
    evidence:'docs/native-main/pseudocode/0042c557.c'
  },
  (
    queue:NativeKeyQueue,mouse:{flags:number},host:NativeDrainAndPumpHost
  ):void=>drainAndPump(2,queue,mouse,host)
);

/** Original 0x42C89C mode-one key drain followed by one message pump. */
export const nativeDrainKeyboardMessages=defineNativeFunction(
  {
    address:'0x0042C89C',
    name:'FUN_0042c89c',
    evidence:'docs/native-main/pseudocode/0042c89c.c'
  },
  (
    queue:NativeKeyQueue,mouse:{flags:number},host:NativeDrainAndPumpHost
  ):void=>drainAndPump(1,queue,mouse,host)
);

export interface NativeCursorModeState {
  window:unknown;
  mode:number;
}

/** Original 0x4262A2 cursor target and clamped mode write. */
export const nativeSetCursorMode=defineNativeFunction(
  {
    address:'0x004262A2',name:'FUN_004262a2',
    evidence:'docs/native-main/pseudocode/004262a2.c'
  },
  (state:NativeCursorModeState,window:unknown,mode:number):void=>{
    state.mode=mode<0x18?mode|0:0x0c;
    state.window=window;
  }
);

export interface NativeCursorApplyHost {
  activeWindow():unknown;
  setCursor(index:number):void;
}

/** Original 0x4262E3 active-window cursor application. */
export const nativeApplyCursorMode=defineNativeFunction(
  {
    address:'0x004262E3',name:'FUN_004262e3',
    evidence:'docs/native-main/pseudocode/004262e3.c'
  },
  (state:NativeCursorModeState,host:NativeCursorApplyHost):void=>{
    if(host.activeWindow()===state.window)host.setCursor(state.mode);
  }
);

export interface NativeCursorVisibilityState {
  visible:number;
}

/** Original 0x426066 one-time cursor visibility restore. */
export const nativeRestoreCursorVisibility=defineNativeFunction(
  {
    address:'0x00426066',name:'FUN_00426066',
    evidence:'docs/native-main/pseudocode/00426066.c'
  },
  (
    state:NativeCursorVisibilityState,
    host:{showCursor(command:number):void}
  ):void=>{
    if(state.visible!==0)return;
    host.showCursor(1);
    state.visible=1;
  }
);

export interface NativeWindowOcclusionState {
  cursorX:number;
  cursorY:number;
}

export interface NativeWindowOcclusionHost {
  refreshCursor(
    state:NativeWindowOcclusionState,mainWindow:unknown
  ):void;
  clientToScreen(
    window:unknown,point:{x:number;y:number}
  ):{x:number;y:number};
  windowRect(
    window:unknown
  ):{left:number;top:number;right:number;bottom:number};
  isWindowVisible(window:unknown):boolean;
}

function pointInRect(
  x:number,y:number,
  rect:{left:number;top:number;right:number;bottom:number}
):boolean{
  return rect.left<=x&&x<=rect.right&&rect.top<=y&&y<=rect.bottom;
}

/**
 * Original 0x47C156 screen-point overlap query. The main window must contain
 * the current cursor before either the tooltip or roster window is tested.
 */
export const nativeWindowOverlapsCursor=defineNativeFunction(
  {
    address:'0x0047C156',name:'FUN_0047c156',
    evidence:'docs/native-main/pseudocode/0047c156.c'
  },
  (
    state:NativeWindowOcclusionState,mainWindow:unknown,
    tooltipWindow:unknown,rosterWindow:unknown,
    host:NativeWindowOcclusionHost
  ):0|1=>{
    host.refreshCursor(state,mainWindow);
    const point=host.clientToScreen(
      mainWindow,{x:state.cursorX,y:state.cursorY}
    );
    if(!pointInRect(point.x,point.y,host.windowRect(mainWindow)))return 0;
    if(
      host.isWindowVisible(tooltipWindow)
      &&pointInRect(point.x,point.y,host.windowRect(tooltipWindow))
    )return 1;
    if(
      host.isWindowVisible(rosterWindow)
      &&pointInRect(point.x,point.y,host.windowRect(rosterWindow))
    )return 1;
    return 0;
  }
);

export interface NativeCursorQueryHost extends NativeWindowOcclusionHost {
  pumpOne():void;
  activeWindow():unknown;
  mainWindow:unknown;
  tooltipWindow:unknown;
  rosterWindow:unknown;
  runtimeMode:NativeByteRecord;
  cursorX:number;
  cursorY:number;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  cursorMode:NativeCursorModeState;
  applyCursor():void;
}

/**
 * Original 0x42B81B cursor mode query. Popup/roster overlap and the native
 * runtime threshold select mode 0xC; other in-client positions use param 1.
 */
export const nativeRefreshCursorMode42b81b=defineNativeFunction(
  {
    address:'0x0042B81B',name:'FUN_0042b81b',
    evidence:'docs/native-main/pseudocode/0042b81b.c'
  },
  (mode:number,host:NativeCursorQueryHost):void=>{
    host.pumpOne();
    if(host.activeWindow()!==host.mainWindow)return;
    const cursor={cursorX:host.cursorX,cursorY:host.cursorY};
    if(nativeWindowOverlapsCursor(
      cursor,
      host.mainWindow,host.tooltipWindow,host.rosterWindow,
      {
        refreshCursor:(state,_window)=>{
          state.cursorX=host.cursorX;
          state.cursorY=host.cursorY;
        },
        clientToScreen:host.clientToScreen,
        windowRect:host.windowRect,
        isWindowVisible:host.isWindowVisible
      }
    )!==0){
      nativeSetCursorMode(host.cursorMode,host.mainWindow,0x0c);
      host.applyCursor();
      return;
    }
    const rect=host.clientRect(host.mainWindow);
    const x=cursor.cursorX;
    const y=cursor.cursorY;
    if(!(rect.left<x&&x<rect.right&&rect.top<y&&y<rect.bottom))return;
    const threshold=nativeRuntimeModeIsThree(host.runtimeMode)
      ?0x38:0x28;
    if(threshold<y||rect.right<=x||rect.bottom<=y){
      if(threshold<y&&x<rect.right){
        nativeSetCursorMode(host.cursorMode,host.mainWindow,0x0c);
        host.applyCursor();
      }
    }else{
      nativeSetCursorMode(host.cursorMode,host.mainWindow,mode);
      host.applyCursor();
    }
  }
);

export interface NativeLowPixelCursorLoopState {
  window:unknown;
  cursorMode:NativeCursorModeState;
}

export interface NativeLowPixelCursorLoopHost {
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x42C733 low-pixel cursor loop. It starts cursor mode 10, polls
 * 0x42C56B until a mouse action, and toggles the bottom-panel mode and cursor
 * mode according to the native 0x28/0x38 client threshold.
 */
export const nativeRunLowPixelCursorLoop42c733=defineNativeFunction(
  {
    address:'0x0042C733',
    name:'FUN_0042c733',
    evidence:
      'docs/native-main/pseudocode/0042c733.c; ' +
      'mouse, cursor and message operations remain explicit host calls'
  },
  (
    state:NativeLowPixelCursorLoopState,
    host:NativeLowPixelCursorLoopHost
  ):void=>{
    let mode=10;
    host.call('SendMessageA',state.window,0x202,0,0);
    host.call('42b81b',mode&0xff);
    host.call('42c600');
    host.call('42c4cb',3);
    while(host.call('42c56b')===0){
      host.call('47eac4');
      const x=host.call('425c26',0x00497fb0);
      const y=host.call('425c37',0x00497fb0);
      const rect=host.clientRect(state.window);
      if(
        rect.left<x&&x<rect.right&&rect.top<y&&y<rect.bottom
      ){
        const threshold=host.call('40b922')!==0?0x38:0x28;
        if(threshold<y||rect.right<=x){
          if(host.call('42f7f0',0x004b1b18)!==0){
            mode^=1;
            host.call('42b81b',mode&0xff);
            host.call('42c4cb',3);
          }
        }else{
          host.call('4262a2',state.cursorMode,state.window,0x0c);
          host.call('4262e3',state.cursorMode);
        }
      }
    }
    host.call('42c600');
    host.call('42b81b',0);
  }
);

export interface NativeAnimatedFrameWaitHost {
  drainMouse():void;
  drainKeyboard():void;
  timer:NativeTimer;
  gate():number;
  pumpOne():void;
  cursorRecord:NativeRecord;
  mainWindow:unknown;
  runtimeMode:NativeByteRecord;
  clientRect():{left:number;top:number;right:number;bottom:number};
  cursorMode:NativeCursorModeState;
  applyCursor():void;
  nowMs():number;
}

/**
 * Original 0x42C646 frame pacer. Each iteration schedules the one-tick native
 * wait, checks the mouse-action gate, pumps one message, applies the native
 * client-relative cursor mode, and waits through the timer-expiry pump.
 */
export const nativePaceAnimatedFrames=defineNativeFunction(
  {
    address:'0x0042C646',name:'FUN_0042c646',
    evidence:'docs/native-main/pseudocode/0042c646.c'
  },
  (frameCount:number,host:NativeAnimatedFrameWaitHost):void=>{
    host.drainMouse();
    host.drainKeyboard();
    let remaining=frameCount|0;
    while(remaining!==0){
      nativeScheduleScaledWait(host.timer,1,host.nowMs());
      if(host.gate()!==0)return;
      host.pumpOne();
      const x=nativeEffectDword18(host.cursorRecord);
      const y=nativeEffectDword1c(host.cursorRecord);
      const rect=host.clientRect();
      if(
        rect.left<x&&x<rect.right
        &&rect.top<y&&y<rect.bottom
      ){
        const threshold=nativeRuntimeModeIsThree(host.runtimeMode)
          ?0x38:0x28;
        nativeSetCursorMode(
          host.cursorMode,host.mainWindow,
          threshold<y||rect.right<=x?0:0x0c
        );
        host.applyCursor();
      }
      nativeWaitForTimer(host.timer,host.nowMs,host.pumpOne);
      remaining--;
    }
  }
);

/** Original 0x42C540 thirty-tick animation pacing wrapper. */
export const nativePaceAnimatedFrameCount=defineNativeFunction(
  {
    address:'0x0042C540',name:'FUN_0042c540',
    evidence:'docs/native-main/pseudocode/0042c540.c'
  },
  (count:number,host:NativeAnimatedFrameWaitHost):void=>
    nativePaceAnimatedFrames(Math.imul(count|0,0x1e),host)
);
