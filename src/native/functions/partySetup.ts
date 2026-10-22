import {defineNativeFunction} from '../registry';
import {
  nativeOpenE5Container,nativeReadE5Resource,type NativeE5Container
} from './e5Container';
import {
  nativeCloseResourceHandle,nativeCloseResourceHandleWrapper4032,
  nativeInitializeResourceHandle,type NativeHandleDependencies,
  type NativeHandleRecord
} from './frameResource';
import {
  nativeBattleAtOrAboveTwoThirds,nativeGridColumnCoordinate,
  nativeGridCellOffset,nativeGridRowCoordinate,nativeIndexedDword8c,
  nativePixelRowOffset,nativePointerArrayDword,
  nativeSetIndexedByte28,nativeSetIndexedDword8c
} from './miscNativeFunctions';
import {
  nativeDeriveRecordByte09,nativeFindIndexedByte,nativeFindLongIndexedByte
} from './recordLeaves';
import {nativeUiRecordByte09} from './recordFields';
import {nativeFormatTextVarargs} from './textFormat';

export const NATIVE_PARTY_SETUP_SIZE=0x214;
export const NATIVE_PARTY_SETUP_VISIBLE_COUNT=30;
export const NATIVE_PARTY_SETUP_SELECTED_COUNT=15;
export const NATIVE_PARTY_SETUP_NONE=0xff;
/** GBK bytes at 0x48E460 used by 0x45DAA5. */
export const NATIVE_PARTY_SETUP_COUNT_FORMAT=Uint8Array.from([
  0xb3,0xf6,0xd5,0xf3,0xce,0xe4,0xbd,0xab,0x20,0x20,0x2d,0x20,
  0x25,0x32,0x64,0x2f,0x25,0x32,0x64
]);

const CANDIDATE_COUNT=0x04;
const HOVERED_CANDIDATE=0x08;
const CLICKED_CANDIDATE=0x09;
const VISIBLE_CANDIDATE_BASE=0x0a;
const SELECTED_CANDIDATE_BASE=0x28;
const DIALOG_WINDOW=0x88;
const CANDIDATE_STATE_BASE=0x8c;
const SELECTED_LENGTH=0x108;
const LIMIT=0x10c;
const REQUIRED=0x110;

export interface NativePartySetupState {
  /** Original 0x214-byte object allocated at 0x45E6B3. */
  readonly bytes:Uint8Array;
  /** The external pointer array addressed through object +0 and FUN_0045f830. */
  candidates:readonly number[];
}

export interface NativePartySetupMutationHost {
  playSelectionSound(sound:number,index:number):void;
  redrawSelectedSlot(index:number):void;
  redrawCandidate(index:number):void;
  updateDerivedView():void;
}

export interface NativePartySetupHoverHost {
  redrawCandidate(index:number):void;
  updateDetails():void;
  showTooltip(index:number):void;
  restoreTooltip():void;
}

export interface NativePartySetupDialogHost {
  runDialog(state:NativePartySetupState):void;
}

export interface NativePartySetupLayoutHost
  extends NativeHandleDependencies {
  loadContainer(name:string):Uint8Array|undefined;
  hideNameWindow():void;
  dialogClientRect():{left:number;top:number;right:number;bottom:number};
  childClientRect(control:number):
    {left:number;top:number;right:number;bottom:number};
  moveWindow(control:number,x:number,y:number,width:number,height:number):void;
  selectSurface(index:number):void;
  setDrawingParameters(value:number,first:number,second:number):void;
  blitCurrentSurface(
    x:number,y:number,width:number,height:number,source:Uint8Array
  ):void;
  setParent(kind:'portrait'|'selected'|'name',parentControl:number):boolean;
  showWindow(kind:'portrait'|'selected'|'name'):void;
  setWindowPos(
    control:number,x:number,y:number,width:number,height:number,flags:number
  ):void;
  reportParentFailure(kind:'portrait'|'selected'):void;
  readonly resourceBuffer:Uint8Array;
}

export const NATIVE_PARTY_SETUP_LAYOUT={
  portraitWidth:400,
  portraitHeight:296,
  selectedWidth:400,
  selectedHeight:128,
  nameWidth:58,
  nameHeight:84,
  slotWidth:50,
  slotHeight:50,
  slotStrideX:50,
  slotStrideY:64,
  slotOffsetY:13,
  resourceSlotStride:0xc80,
  portraitControl:0x43f,
  selectedControl:0x441,
  countControl:0x56c,
  nameControl:0x434
} as const;

function emptyE5Container():NativeE5Container{
  return{bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
}

/**
 * Original 0x45EA9F party-setup surface and child-window layout. Surface
 * allocation and drawing destinations are host sinks; resource indexes,
 * geometry, parent order and slot-image selection remain native.
 */
export const nativeLayoutPartySetup=defineNativeFunction(
  {
    address:'0x0045EA9F',
    name:'FUN_0045ea9f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045ea9f.c'
  },
  (state:NativePartySetupState,host:NativePartySetupLayoutHost):void=>{
    const layout=NATIVE_PARTY_SETUP_LAYOUT;
    host.hideNameWindow();
    const dialog=host.dialogClientRect();
    const countRect=host.childClientRect(layout.countControl);
    let remaining=dialog.bottom
      -(layout.portraitHeight+4+layout.selectedHeight)
      -countRect.top-(countRect.bottom-countRect.top);
    if(remaining<0)remaining=0;
    const portraitRect=host.childClientRect(layout.portraitControl);
    const x=Math.trunc(
      (portraitRect.right+portraitRect.left-layout.portraitWidth-2)/2
    );
    let y=Math.trunc(remaining/2);
    host.moveWindow(
      layout.portraitControl,x,y,layout.portraitWidth+2,layout.portraitHeight+2
    );
    host.selectSurface(7);
    host.setDrawingParameters(0,0x1f,0);

    const handle:NativeHandleRecord={handle:0};
    nativeInitializeResourceHandle(handle);
    const container=emptyE5Container();
    if(!nativeOpenE5Container(container,'U_SELECT.E5',{
      load:name=>host.loadContainer(name)
    })){
      nativeCloseResourceHandleWrapper4032(handle,host);
      throw new RangeError('Native party-setup U_SELECT.E5 container is missing');
    }
    handle.handle=1;
    const loadResource=(index:number,offset:number):Uint8Array=>{
      const result=nativeReadE5Resource(container,index);
      if(!result.output||offset+result.output.length>host.resourceBuffer.length){
        throw new RangeError('Native party-setup resource buffer is truncated');
      }
      host.resourceBuffer.set(result.output,offset);
      return host.resourceBuffer.subarray(offset,offset+result.output.length);
    };
    try{
      const portrait=loadResource(3,0);
      host.blitCurrentSurface(
        0,0,layout.portraitWidth,layout.portraitHeight,portrait
      );
      if(!host.setParent('portrait',layout.portraitControl)){
        host.reportParentFailure('portrait');
      }
      host.moveWindow(
        0,0,0,layout.portraitWidth,layout.portraitHeight
      );

      y+=2+layout.portraitHeight;
      host.moveWindow(
        layout.countControl,x,y,countRect.right,countRect.bottom
      );
      y+=countRect.bottom;
      host.moveWindow(
        layout.selectedControl,x,y,
        layout.selectedWidth+2,layout.selectedHeight+2
      );
      host.selectSurface(8);
      host.setDrawingParameters(0,0x1f,0);
      const selected=loadResource(4,0);
      host.blitCurrentSurface(
        0,0,layout.selectedWidth,layout.selectedHeight,selected
      );
      host.setDrawingParameters(4,0x1f,0);

      const limit=readU32(state,LIMIT);
      const required=readU32(state,REQUIRED);
      const threshold=Math.trunc((limit*2)/3);
      for(let index=0;index<limit;index++){
        const resourceIndex=index<required?2:index<threshold?1:0;
        const slot=loadResource(
          resourceIndex,resourceIndex*layout.resourceSlotStride
        );
        host.blitCurrentSurface(
          (index%8)*layout.slotStrideX,
          Math.trunc(index/8)*layout.slotStrideY+layout.slotOffsetY,
          layout.slotWidth,layout.slotHeight,slot
        );
      }
      nativeCloseResourceHandle(handle,host);
      if(!host.setParent('selected',layout.selectedControl)){
        host.reportParentFailure('selected');
      }
      host.moveWindow(
        0,0,0,layout.selectedWidth,layout.selectedHeight
      );
      host.selectSurface(0);
      host.showWindow('portrait');
      host.showWindow('selected');

      host.setParent('name',layout.nameControl);
      const nameRect=host.childClientRect(layout.nameControl);
      host.setWindowPos(
        layout.nameControl,
        Math.trunc(
          (nameRect.left-2+nameRect.right-layout.nameWidth)/2
        ),
        Math.trunc(
          (nameRect.top-2+nameRect.bottom-layout.nameHeight)/2
        ),
        layout.nameWidth+2,layout.nameHeight+2,0x0c
      );
      host.moveWindow(0,0,0,layout.nameWidth,layout.nameHeight);
      host.showWindow('name');
    }finally{
      nativeCloseResourceHandleWrapper4032(handle,host);
    }
  }
);

export interface NativePartySetupControlHost {
  enableControl(controlId:number,enabled:boolean):void;
}

export interface NativePartySetupDialogProcHost extends NativePartySetupControlHost {
  initializeLayout(window:number):void;
  prepareCandidateSurfaces():void;
  renderCandidates():void;
  renderSelectedSlots():void;
  renderTabs():void;
  refreshDetails():void;
  referenceWindow():number;
  centerWindow(window:number,reference:number):void;
  drawPanel(window:number):void;
  drawFrameExtra(window:number):void;
  drawBackground(window:number):void;
  drawFrame(window:number):void;
  drawOwnerItem(state:NativePartySetupState,window:number):void;
  refreshTemporarySurface(window:number):void;
  refreshWindow(window:number):void;
  cleanupSurfaces():void;
  finishConfirm():void;
  finishCancel():void;
  endDialog(window:number,result:number):void;
}

export interface NativePartySetupBarDrawHost {
  clientRect(window:number):{left:number;top:number;right:number;bottom:number};
  controlId(window:number):number;
  drawBar(
    state:NativePartySetupState,stateOffset:number,
    drawContext:unknown,rect:{left:number;top:number;right:number;bottom:number},
    labelAddress:number,mode:number
  ):void;
}

export interface NativePartySetupRefreshHost {
  beginDrawing():void;
  endDrawing():void;
  selectSurface(index:number):void;
  redrawCandidate(index:number):void;
  redrawSelectedSlot(index:number):void;
  setControlText(controlId:number,text:Uint8Array):void;
}

export interface NativePartySetupSelectedRedrawHost {
  selectSurface(index:number):void;
  beginDrawing():void;
  selectPattern(index:number):void;
  drawCandidateCache(slot:number,x:number,y:number):void;
  drawSelectedEmblem(candidate:number,x:number,y:number):void;
  endDrawing():void;
}

function dataView(state:NativePartySetupState):DataView{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

function readU8(state:NativePartySetupState,offset:number):number{
  return state.bytes[offset]!;
}

function writeU8(state:NativePartySetupState,offset:number,value:number):void{
  state.bytes[offset]=value&0xff;
}

function readU32(state:NativePartySetupState,offset:number):number{
  return dataView(state).getUint32(offset,true);
}

function writeU32(state:NativePartySetupState,offset:number,value:number):void{
  dataView(state).setUint32(offset,value>>>0,true);
}

function readI32(state:NativePartySetupState,offset:number):number{
  return dataView(state).getInt32(offset,true);
}

function writeI32(state:NativePartySetupState,offset:number,value:number):void{
  dataView(state).setInt32(offset,value|0,true);
}

function requireCandidateSlot(index:number):number{
  if(index<0||index>=NATIVE_PARTY_SETUP_VISIBLE_COUNT){
    throw new RangeError(`Native party-setup candidate ${index} is outside 0..29`);
  }
  return index;
}

function requireSelectedSlot(index:number):number{
  if(index<0||index>=NATIVE_PARTY_SETUP_SELECTED_COUNT){
    throw new RangeError(`Native party-setup slot ${index} is outside 0..14`);
  }
  return index;
}

/**
 * Original 0x45BE6D object constructor. Resource handles and GDI objects are
 * host-owned; all selection fields are created at their native offsets.
 */
export const nativeCreatePartySetupState=defineNativeFunction(
  {
    address:'0x0045BE6D',name:'FUN_0045be6d',status:'partial',
    evidence:'docs/native-main/pseudocode/0045be6d.c'
  },
  (candidates:readonly number[]=[]):NativePartySetupState=>{
    const state:NativePartySetupState={
      bytes:new Uint8Array(NATIVE_PARTY_SETUP_SIZE),candidates:[...candidates]
    };
    writeU8(state,HOVERED_CANDIDATE,NATIVE_PARTY_SETUP_NONE);
    writeU8(state,CLICKED_CANDIDATE,NATIVE_PARTY_SETUP_NONE);
    writeU32(state,DIALOG_WINDOW,0);
    return state;
  }
);

/** Original 0x45D7F4 selection-state reset. */
export const nativeResetPartySetupSelection=defineNativeFunction(
  {
    address:'0x0045D7F4',name:'FUN_0045d7f4',status:'ported',
    evidence:'docs/native-main/pseudocode/0045d7f4.c'
  },
  (state:NativePartySetupState):void=>{
    for(let index=0;index<NATIVE_PARTY_SETUP_VISIBLE_COUNT;index++){
      writeU32(state,CANDIDATE_STATE_BASE+index*4,0);
    }
    for(let index=0;index<NATIVE_PARTY_SETUP_SELECTED_COUNT;index++){
      writeU8(state,SELECTED_CANDIDATE_BASE+index,NATIVE_PARTY_SETUP_NONE);
    }
    writeI32(state,SELECTED_LENGTH,0);
  }
);

/**
 * Original 0x45C119 initialization after the constructor. The native routine
 * also rebuilds cached candidate surfaces from U_SELECT.E5 and fonts; those
 * host-side resource mutations are not selection decisions and remain outside
 * this function.
 */
export const nativeInitializePartySetup=defineNativeFunction(
  {
    address:'0x0045C119',name:'FUN_0045c119',status:'partial',
    evidence:'docs/native-main/pseudocode/0045c119.c'
  },
  (
    state:NativePartySetupState,candidates:readonly number[],
    required:number,limit:number
  ):NativePartySetupState=>{
    const count=candidates.length;
    if(required>NATIVE_PARTY_SETUP_VISIBLE_COUNT){
      throw new RangeError(`Native party setup requires ${required} candidate flags`);
    }
    if(required>NATIVE_PARTY_SETUP_SELECTED_COUNT){
      throw new RangeError(`Native party setup requires ${required} selected slots`);
    }
    state.candidates=[...candidates];
    writeU8(state,HOVERED_CANDIDATE,0);
    writeU8(state,CLICKED_CANDIDATE,NATIVE_PARTY_SETUP_NONE);
    writeU32(state,DIALOG_WINDOW,0);
    writeU32(state,CANDIDATE_COUNT,count);
    nativeResetPartySetupSelection(state);
    for(let index=0;index<NATIVE_PARTY_SETUP_VISIBLE_COUNT;index++){
      writeU8(
        state,VISIBLE_CANDIDATE_BASE+index,
        index<count?index:NATIVE_PARTY_SETUP_NONE
      );
    }
    for(let index=0;index<NATIVE_PARTY_SETUP_SELECTED_COUNT;index++){
      writeU8(
        state,SELECTED_CANDIDATE_BASE+index,
        index<required?index:NATIVE_PARTY_SETUP_NONE
      );
    }
    writeI32(state,LIMIT,Math.min(limit,count));
    writeU32(state,REQUIRED,required);
    for(let index=0;index<required;index++){
      writeU32(state,CANDIDATE_STATE_BASE+index*4,1);
    }
    writeI32(state,SELECTED_LENGTH,required);
    return state;
  }
);

/**
 * Original 0x45E6B3 dialog orchestration.
 *
 * The modal run itself is a host message-pump concern. The 31-dword output
 * buffer, slot-to-candidate conversion through 0x45F790/0x45F830, and trailing
 * zeros are preserved here.
 */
export const nativeRunPartySetupDialog=defineNativeFunction(
  {
    address:'0x0045E6B3',name:'FUN_0045e6b3',status:'partial',
    evidence:'docs/native-main/pseudocode/0045e6b3.c'
  },
  (
    candidates:readonly number[],required:number,limit:number,
    host:NativePartySetupDialogHost
  ):{state:NativePartySetupState;identities:number[]}=>{
    const state=nativeInitializePartySetup(
      nativeCreatePartySetupState(),candidates,required,limit
    );
    const identities=new Array<number>(31).fill(0);
    host.runDialog(state);
    for(let slot=0;slot<NATIVE_PARTY_SETUP_SELECTED_COUNT;slot++){
      const candidate=nativePartySetupSelectedCandidate(state,slot);
      if(candidate!==NATIVE_PARTY_SETUP_NONE){
        identities[slot]=nativePartySetupCandidateIdentity(state,candidate);
      }
    }
    return {state,identities};
  }
);

/** Wrapper for the registered original 0x45F7B0 getter. */
export const nativePartySetupClickedCandidate=(state:NativePartySetupState):number=>
  nativeUiRecordByte09(state);

/** Wrapper for the registered original 0x45F7F0 getter. */
export const nativePartySetupCandidateState=(
  state:NativePartySetupState,candidate:number
):number=>nativeIndexedDword8c(state,requireCandidateSlot(candidate));

/** Wrapper for the registered original 0x45F810 setter. */
export const nativeSetPartySetupCandidateState=(
  state:NativePartySetupState,candidate:number,value:number
):void=>{
  nativeSetIndexedDword8c(state,requireCandidateSlot(candidate),value);
};

/** Wrapper for the registered original 0x45F790 getter. */
export const nativePartySetupSelectedCandidate=(
  state:NativePartySetupState,slot:number
):number=>nativeSetIndexedByte28(state,slot);

/** Wrapper for the registered original 0x45F830 external array getter. */
export const nativePartySetupCandidateIdentity=(
  state:NativePartySetupState,index:number
):number=>{
  if(state.candidates[index]===undefined){
    throw new RangeError(`Native party-setup candidate pointer ${index} is absent`);
  }
  return nativePointerArrayDword(state,index);
};

/** Wrapper for the registered original 0x45D2BD visible-array lookup. */
export const nativePartySetupVisiblePosition=(
  state:NativePartySetupState,candidate:number
):number=>nativeFindIndexedByte(state,candidate);

/** Wrapper for the registered original 0x45D305 selected-slot lookup. */
export const nativePartySetupSelectedPosition=(
  state:NativePartySetupState,candidate:number
):number=>nativeFindLongIndexedByte(state,candidate);

/** Wrapper for 0x45D350 after its original 0x45D2BD index lookup. */
export const nativePartySetupCandidateX=(
  state:NativePartySetupState,candidate:number
):number=>nativeGridColumnCoordinate(
  nativePartySetupVisiblePosition(state,candidate)
);

/** Wrapper for 0x45D37A after its original 0x45D2BD index lookup. */
export const nativePartySetupCandidateY=(
  state:NativePartySetupState,candidate:number
):number=>nativeGridRowCoordinate(
  nativePartySetupVisiblePosition(state,candidate)
);

/** Original 0x45C57A candidate-area hit test. */
export const nativePartySetupCandidateAt=defineNativeFunction(
  {
    address:'0x0045C57A',name:'FUN_0045c57a',status:'ported',
    evidence:'docs/native-main/pseudocode/0045c57a.c'
  },
  (state:NativePartySetupState,x:number,y:number):number=>{
    const column=Math.trunc(((x-8)>>>0)/0x38);
    const row=Math.trunc(((y-8)>>>0)/0x48);
    if(column>=7||row>=4)return NATIVE_PARTY_SETUP_NONE;
    const visible=column+row*7;
    if(visible>=readU32(state,CANDIDATE_COUNT))return NATIVE_PARTY_SETUP_NONE;
    return readU8(state,VISIBLE_CANDIDATE_BASE+visible);
  }
);

/** Original 0x45C614 selected-area hit test. */
export const nativePartySetupSelectedAt=defineNativeFunction(
  {
    address:'0x0045C614',name:'FUN_0045c614',status:'ported',
    evidence:'docs/native-main/pseudocode/0045c614.c'
  },
  (state:NativePartySetupState,x:number,y:number):number=>{
    const column=Math.trunc((x>>>0)/0x32);
    const row=(y>>>0)>>6;
    if(column>=8||row>=2)return NATIVE_PARTY_SETUP_NONE;
    const slot=column+row*8;
    if(slot>=readU32(state,SELECTED_LENGTH))return NATIVE_PARTY_SETUP_NONE;
    return readU8(state,SELECTED_CANDIDATE_BASE+slot);
  }
);

/** Original 0x45CAE9 hovered-candidate update. */
export const nativeHoverPartySetupCandidate=defineNativeFunction(
  {
    address:'0x0045CAE9',name:'FUN_0045cae9',status:'partial',
    evidence:'docs/native-main/pseudocode/0045cae9.c'
  },
  (
    state:NativePartySetupState,candidateValue:number,
    host:NativePartySetupHoverHost
  ):number=>{
    const candidate=candidateValue&0xff;
    const previous=readU8(state,HOVERED_CANDIDATE);
    if(previous!==NATIVE_PARTY_SETUP_NONE&&previous!==candidate){
      host.redrawCandidate(previous);
    }
    if(candidate===NATIVE_PARTY_SETUP_NONE){
      writeU8(state,HOVERED_CANDIDATE,NATIVE_PARTY_SETUP_NONE);
      return candidate;
    }
    if(candidate>=readU32(state,REQUIRED)){
      host.showTooltip(candidate);
    }
    if(previous!==candidate){
      writeU8(state,HOVERED_CANDIDATE,candidate);
      host.updateDetails();
    }
    return candidate;
  }
);

/** Original 0x45D7AF hover-tooltip restoration on WM_MOUSELEAVE. */
export const nativeRestorePartySetupHover=defineNativeFunction(
  {
    address:'0x0045D7AF',name:'FUN_0045d7af',status:'partial',
    evidence:'docs/native-main/pseudocode/0045d7af.c'
  },
  (
    state:NativePartySetupState,host:NativePartySetupHoverHost
  ):void=>{
    if(readU8(state,HOVERED_CANDIDATE)!==NATIVE_PARTY_SETUP_NONE){
      host.restoreTooltip();
    }
  }
);

/**
 * Original 0x45C085 clicked-candidate write and confirmation control update.
 * The 0xFF sentinel always disables control 1; any other candidate enables it
 * only when the native two-thirds threshold is met.
 */
export const nativeUpdatePartySetupClickedCandidate=defineNativeFunction(
  {
    address:'0x0045C085',
    name:'FUN_0045c085',
    evidence:'docs/native-main/pseudocode/0045c085.c'
  },
  (
    state:NativePartySetupState,candidateValue:number,
    host:NativePartySetupControlHost
  ):void=>{
    const candidate=candidateValue&0xff;
    writeU8(state,CLICKED_CANDIDATE,candidate);
    host.enableControl(
      1,
      candidate!==NATIVE_PARTY_SETUP_NONE
        &&nativePartySetupConfirmationEnabled(state)
    );
  }
);

/**
 * Original 0x45C528 dialog-window commit and conditional confirmation enable.
 * The native path only enables control 1 after a nonempty selected list.
 */
export const nativeApplyPartySetupDialogWindow=defineNativeFunction(
  {
    address:'0x0045C528',
    name:'FUN_0045c528',
    evidence:'docs/native-main/pseudocode/0045c528.c'
  },
  (
    state:NativePartySetupState,dialogWindow:number,
    host:NativePartySetupControlHost
  ):void=>{
    if(dialogWindow!==0)writeU32(state,DIALOG_WINDOW,dialogWindow>>>0);
    if(readU32(state,SELECTED_LENGTH)===0)return;
    if(!nativePartySetupConfirmationEnabled(state))return;
    host.enableControl(1,true);
  }
);

/**
 * Original 0x45E87D party-setup dialog procedure.
 *
 * Window painting, control enabling, surface ownership and dialog termination
 * are host sinks. The branch order and all native helper call points remain in
 * this function.
 */
export const nativePartySetupDialogProc=defineNativeFunction(
  {
    address:'0x0045E87D',
    name:'FUN_0045e87d',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e87d.c'
  },
  (
    state:NativePartySetupState,window:number,message:number,
    wParam:number,lParam:number,host:NativePartySetupDialogProcHost
  ):number=>{
    if(message<0x111){
      if(message===0x110){
        host.initializeLayout(window);
        nativeApplyPartySetupDialogWindow(state,window,host);
        host.prepareCandidateSurfaces();
        host.renderCandidates();
        host.renderSelectedSlots();
        host.renderTabs();
        host.refreshDetails();
        host.centerWindow(window,host.referenceWindow());
      }else if(message===0x2b){
        host.drawPanel(lParam);
      }
    }else if(message<0x136){
      if(message===0x135){
        host.drawFrameExtra(lParam);
      }else if(message===0x111){
        const control=wParam&0xffff;
        if(control===1){
          host.finishConfirm();
          host.endDialog(window,0);
        }else if(control===2){
          nativeUpdatePartySetupClickedCandidate(
            state,NATIVE_PARTY_SETUP_NONE,host
          );
          nativeResetPartySetupSelection(state);
          host.finishCancel();
          host.cleanupSurfaces();
          host.endDialog(window,0);
        }
      }
    }else if(message<0x310){
      if(message===0x30f){
        host.refreshTemporarySurface(window);
      }else if(message===0x136){
        host.drawBackground(lParam);
      }else if(message===0x138){
        host.drawFrame(lParam);
        host.drawOwnerItem(state,lParam);
      }
    }else if(message===0x311){
      host.refreshWindow(window);
    }
    return 0;
  }
);

/** Original 0x45D42E party-setup status-bar owner-draw dispatch. */
export const nativeDrawPartySetupBar=defineNativeFunction(
  {
    address:'0x0045D42E',
    name:'FUN_0045d42e',
    evidence:'docs/native-main/pseudocode/0045d42e.c'
  },
  (
    state:NativePartySetupState,drawContext:unknown,window:number,
    host:NativePartySetupBarDrawHost
  ):void=>{
    const rect=host.clientRect(window);
    const controlId=host.controlId(window);
    let stateOffset:number,mode:number,labelAddress:number;
    switch(controlId){
      case 0x560:
        stateOffset=0x114;mode=1;labelAddress=0x004b5f5c;break;
      case 0x564:
        stateOffset=0x134;mode=3;labelAddress=0x004b5f60;break;
      case 0x565:
        stateOffset=0x154;mode=5;labelAddress=0x004b5f64;break;
      case 0x566:
        stateOffset=0x174;mode=6;labelAddress=0x004b5f68;break;
      case 0x567:
        stateOffset=0x194;mode=6;labelAddress=0x004b5f6c;break;
      case 0x568:
        stateOffset=0x1b4;mode=6;labelAddress=0x004b5f70;break;
      case 0x569:
        stateOffset=0x1d4;mode=6;labelAddress=0x004b5f74;break;
      case 0x56a:
        stateOffset=0x1f4;mode=6;labelAddress=0x004b5f78;break;
      default:
        return;
    }
    host.drawBar(state,stateOffset,drawContext,rect,labelAddress,mode);
  }
);

/**
 * Original 0x45D217 candidate refresh loop. The native surface selection and
 * per-candidate drawing sink stay host-owned; loop order remains native.
 */
export const nativeRefreshPartySetupCandidates=defineNativeFunction(
  {
    address:'0x0045D217',
    name:'FUN_0045d217',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045d217.c'
  },
  (state:NativePartySetupState,host:NativePartySetupRefreshHost):void=>{
    host.beginDrawing();
    const count=readU32(state,CANDIDATE_COUNT);
    for(let index=0;index<count;index++){
      host.redrawCandidate(index);
    }
    host.selectSurface(7);
    host.endDrawing();
    host.selectSurface(0);
    nativeUpdatePartySetupCount(state,host);
  }
);

/** Original 0x45CE20 selected-slot refresh loop. */
export const nativeRefreshPartySetupSelected=defineNativeFunction(
  {
    address:'0x0045CE20',
    name:'FUN_0045ce20',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045ce20.c'
  },
  (state:NativePartySetupState,host:NativePartySetupRefreshHost):void=>{
    host.beginDrawing();
    const count=readU32(state,SELECTED_LENGTH);
    for(let index=0;index<count;index++){
      host.redrawSelectedSlot(index);
    }
    host.endDrawing();
    nativeUpdatePartySetupCount(state,host);
  }
);

/** Wrappers for registered 0x45D3F4/0x45D415 selected-slot coordinates. */
export const nativePartySetupSelectedCellX=nativeGridCellOffset;
export const nativePartySetupSelectedCellY=nativePixelRowOffset;

/** Original 0x45CD34 one selected-slot cache and emblem redraw. */
export const nativeRedrawPartySetupSelectedSlot=defineNativeFunction(
  {
    address:'0x0045CD34',
    name:'FUN_0045cd34',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045cd34.c'
  },
  (
    state:NativePartySetupState,slotValue:number,
    host:NativePartySetupSelectedRedrawHost
  ):void=>{
    const slot=requireSelectedSlot(slotValue);
    const x=nativePartySetupSelectedCellX(slot);
    const y=nativePartySetupSelectedCellY(slot);
    host.selectSurface(8);
    host.beginDrawing();
    host.selectPattern(0);
    host.drawCandidateCache(slot,x,y);
    host.selectPattern(4);
    host.drawSelectedEmblem(
      readU8(state,SELECTED_CANDIDATE_BASE+slot),x,y
    );
    host.selectPattern(0);
    host.endDrawing();
  }
);

/** Original 0x45DAA5 count control text write. */
export const nativeUpdatePartySetupCount=defineNativeFunction(
  {
    address:'0x0045DAA5',
    name:'FUN_0045daa5',
    evidence:'docs/native-main/pseudocode/0045daa5.c'
  },
  (state:NativePartySetupState,host:NativePartySetupRefreshHost):void=>{
    host.setControlText(
      0x056c,
      nativeFormatTextVarargs(NATIVE_PARTY_SETUP_COUNT_FORMAT,[
        readU32(state,SELECTED_LENGTH),readU32(state,LIMIT)
      ])
    );
  }
);

/**
 * Original 0x45C0EE confirmation threshold. The native expression compares
 * the selected dword against the integer division of twice the limit.
 */
export const nativePartySetupConfirmationEnabled=(
  state:NativePartySetupState
):boolean=>nativeBattleAtOrAboveTwoThirds(state);

export interface NativePartySetupDetailRow {
  name:string;
  className:string;
  portraitIndex:number;
  level:number;
  attack:number;
  spirit:number;
  defense:number;
  agility:number;
  luck:number;
  hp:number;
  mp:number;
  experience:number;
  move:number;
}

export interface NativePartySetupDetailHost {
  drawPortrait(portraitIndex:number):void;
  setText(controlId:number,text:string):void;
  setBar(controlId:number,value:number,minimum:number,maximum:number):void;
}

/**
 * Original 0x45C697 selected-candidate detail refresh.
 *
 * The routine writes portrait, name, class, level, five attributes and the
 * HP/MP/exp/combat bars in native control-id and call order. The HP control
 * uses the native 500-unit bar rather than the character's current maximum.
 */
export const nativeRefreshPartySetupDetails=defineNativeFunction(
  {
    address:'0x0045C697',
    name:'FUN_0045c697',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045c697.c'
  },
  (
    row:NativePartySetupDetailRow,host:NativePartySetupDetailHost
  ):void=>{
    host.drawPortrait(row.portraitIndex);
    host.setText(1139,row.name);
    host.setText(1141,row.className);
    host.setText(1017,String(row.level));
    host.setText(1018,String(row.attack));
    host.setText(1377,String(row.spirit));
    host.setText(1009,String(row.defense));
    host.setText(1378,String(row.agility));
    host.setText(1379,String(row.luck));
    host.setText(1022,String(row.hp));
    host.setBar(1376,row.hp,0,500);
    host.setText(1011,String(row.mp));
    host.setBar(1380,row.mp,0,250);
    host.setText(1013,row.experience<0?'--':String(row.experience));
    host.setBar(1381,row.experience<0?100:row.experience,0,100);
    host.setText(1006,String(row.attack));
    host.setBar(1382,row.attack,0,400);
    host.setText(1023,String(row.spirit));
    host.setBar(1383,row.spirit,0,400);
    host.setText(1024,String(row.defense));
    host.setBar(1384,row.defense,0,400);
    host.setText(1012,String(row.agility));
    host.setBar(1385,row.agility,0,400);
    host.setText(1007,String(row.luck));
    host.setBar(1386,row.luck,0,400);
    host.setText(1008,String(row.move));
  }
);

/** Wrapper for the registered original 0x45C052 cursor derivation. */
export const nativeClearPartySetupClickedCandidate=(
  state:NativePartySetupState
):void=>nativeDeriveRecordByte09(state);

/**
 * Original 0x45D85D selection toggle and selected-slot compaction.
 *
 * Sound presentation and the cursor-dependent hover/detail refresh are invoked
 * through the host at the same points as the native side effects.
 */
export const nativeTogglePartySetupCandidate=defineNativeFunction(
  {
    address:'0x0045D85D',name:'FUN_0045d85d',status:'partial',
    evidence:'docs/native-main/pseudocode/0045d85d.c'
  },
  (
    state:NativePartySetupState,candidateValue:number,
    host:NativePartySetupMutationHost
  ):boolean=>{
    const candidate=candidateValue&0xff;
    if(nativePartySetupCandidateState(state,candidate)===0){
      if(readU32(state,SELECTED_LENGTH)>=readU32(state,LIMIT))return false;
      const slot=readI32(state,SELECTED_LENGTH);
      requireSelectedSlot(slot);
      host.playSelectionSound(0x0f,1);
      nativeSetPartySetupCandidateState(state,candidate,1);
      writeU8(state,SELECTED_CANDIDATE_BASE+slot,candidate);
      host.redrawSelectedSlot(slot);
      writeI32(state,SELECTED_LENGTH,slot+1);
    }else{
      host.playSelectionSound(1,1);
      nativeSetPartySetupCandidateState(state,candidate,0);
      let slot=nativePartySetupSelectedPosition(state,candidate);
      if(slot===NATIVE_PARTY_SETUP_NONE)return false;
      const selectedLength=readU32(state,SELECTED_LENGTH);
      for(;slot<selectedLength-1;slot++){
        writeU8(
          state,SELECTED_CANDIDATE_BASE+slot,
          readU8(state,SELECTED_CANDIDATE_BASE+slot+1)
        );
        host.redrawSelectedSlot(slot);
      }
      writeI32(state,SELECTED_LENGTH,selectedLength-1);
      writeU8(
        state,SELECTED_CANDIDATE_BASE+(selectedLength-1),
        NATIVE_PARTY_SETUP_NONE
      );
      host.redrawSelectedSlot(selectedLength-1);
    }
    host.updateDerivedView();
    return true;
  }
);

export const NATIVE_PARTY_SETUP_OFFSETS={
  candidates:0x00,
  candidateCount:0x04,
  hovered:0x08,
  clicked:0x09,
  visible:0x0a,
  selected:0x28,
  dialogWindow:0x88,
  candidateStates:0x8c,
  selectedLength:0x108,
  limit:0x10c,
  required:0x110
} as const;
