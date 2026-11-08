import {defineNativeFunction} from '../registry';
import {
  nativeThunk475907,nativeThunk475946
} from './thunks';
import type {NativeCallbackHost} from './processCallbackRegistry';
import {
  nativeCleanupTile40b890,nativeDestroyTile40acbc,
  nativeInitializeTileControl47b2d0,nativeInitializeTileControl47b350,
  type NativeTileCleanupHost,type NativeTileDestroyHost,
  type NativeTileObject
} from './ownerDraw';
import {
  nativeCommitControlLifecycleState,
  nativeDestroyControlLifecycle,nativeInitializeWindowControl47b3c0,
  nativeReadControlLifecycleState,
  type NativeControlConstructorState,type NativeControlLifecycleGlobal,
  type NativeControlLifecycleHost
} from './toolbarControl';
import {nativeDestroyItemControl} from './itemObjectState';

export interface NativeUiLifecycleCallHost {
  call(address:string,...args:unknown[]):number;
}

export interface NativeUiLifecycleDispatchHost
  extends NativeUiOwnerLifecycleHost,NativeCallbackHost {}

export interface NativeUiTileLifecycleHost extends NativeTileDestroyHost {
  record(address:number):NativeTileObject;
  displayContext():unknown;
}

export interface NativeUiOwnerLifecycleHost
  extends NativeUiLifecycleCallHost,NativeControlLifecycleHost,
    NativeTileCleanupHost {
  lifecycleGlobal():NativeControlLifecycleGlobal;
}

/** Original 0x47126D editor object teardown. */
export const nativeTeardownEditor47126d=defineNativeFunction(
  {
    address:'0x0047126D',name:'FUN_0047126d',
    evidence:'docs/native-main/pseudocode/0047126d.c'
  },
  (host:NativeUiTileLifecycleHost):void=>{
    nativeDestroyTile40acbc(
      host.record(0x004b6598),host.displayContext(),host
    );
  }
);

/** Original 0x47127C alternate editor object teardown. */
export const nativeTeardownEditor47127c=defineNativeFunction(
  {
    address:'0x0047127C',name:'FUN_0047127c',
    evidence:'docs/native-main/pseudocode/0047127c.c'
  },
  (host:NativeUiTileLifecycleHost):void=>{
    nativeDestroyTile40acbc(
      host.record(0x004b6058),host.displayContext(),host
    );
  }
);

/** Original 0x4758E9 two-part teardown sequence. */
export const nativeTeardownUiSequence4758e9=defineNativeFunction(
  {
    address:'0x004758E9',name:'FUN_004758e9',
    evidence:'docs/native-main/pseudocode/004758e9.c'
  },
  (
    state:NativeUiOwnerState,host:NativeUiLifecycleDispatchHost
  ):void=>{
    nativeConstructMainUi4758f8(state,host);
    nativeThunk475907(host);
  }
);

/** Original 0x4758F8 primary window-state constructor wrapper. */
export const nativeConstructMainUi4758f8=defineNativeFunction(
  {
    address:'0x004758F8',name:'FUN_004758f8',
    evidence:'docs/native-main/pseudocode/004758f8.c'
  },
  (state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost):void=>{
    nativeConstructUiOwner47b080(state,host);
  }
);

/** Original 0x475919 primary window-state destructor wrapper. */
export const nativeDestroyMainUi475919=defineNativeFunction(
  {
    address:'0x00475919',name:'FUN_00475919',
    evidence:'docs/native-main/pseudocode/00475919.c'
  },
  (state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost):void=>{
    nativeDestroyUiOwner47aff0(state,host);
  }
);

/** Original 0x475928 second two-part teardown sequence. */
export const nativeTeardownUiSequence475928=defineNativeFunction(
  {
    address:'0x00475928',name:'FUN_00475928',
    evidence:'docs/native-main/pseudocode/00475928.c'
  },
  (
    state:NativeUiOwnerState,host:NativeUiLifecycleDispatchHost
  ):void=>{
    nativeConstructToolbarUi475937(state,host);
    nativeThunk475946(host);
  }
);

/** Original 0x475937 toolbar-state constructor wrapper. */
export const nativeConstructToolbarUi475937=defineNativeFunction(
  {
    address:'0x00475937',name:'FUN_00475937',
    evidence:'docs/native-main/pseudocode/00475937.c'
  },
  (state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost):void=>{
    nativeConstructToolbarOwner47b230(state,host);
  }
);

/** Original 0x475958 toolbar-state destructor wrapper. */
export const nativeDestroyToolbarUi475958=defineNativeFunction(
  {
    address:'0x00475958',name:'FUN_00475958',
    evidence:'docs/native-main/pseudocode/00475958.c'
  },
  (state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost):void=>{
    nativeDestroyToolbarOwner47b1c0(state,host);
  }
);

export interface NativeUiOwnerState {
  bytes:Uint8Array;
  section06:NativeUiSectionState;
  section13:NativeUiSectionState;
  section20:NativeUiSectionState;
  section2d:NativeUiSectionState;
  section38:NativeUiSectionState;
}

function writeOwnerVtable(state:NativeUiOwnerState,value:number):void{
  if(state.bytes.length<4){
    throw new RangeError('Native UI owner object is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setUint32(0,value>>>0,true);
}

function readU32(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native UI object is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native UI object is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function initializeOwnerControl(
  state:NativeUiOwnerState,global:NativeControlLifecycleGlobal
):void{
  const lifecycle=nativeReadControlLifecycleState(state);
  const constructor:NativeControlConstructorState={
    ...lifecycle,controller:state,
    field0c:readU32(state,0xc),field10:readU32(state,0x10)
  };
  nativeInitializeWindowControl47b3c0(constructor,global);
  nativeCommitControlLifecycleState(constructor);
  writeU32(state,0xc,Number(constructor.field0c));
  writeU32(state,0x10,Number(constructor.field10));
}

function initializeSection(
  section:NativeUiSectionState,variant:'47b2d0'|'47b350',
  global:NativeControlLifecycleGlobal
):void{
  const lifecycle=nativeReadControlLifecycleState(section);
  const constructor:NativeControlConstructorState={
    ...lifecycle,controller:section,
    field0c:readU32(section,0xc),field10:readU32(section,0x10)
  };
  const tile={bytes:section.bytes.subarray(
    variant==='47b2d0'?0x18:0x10
  )};
  const state={
    ...constructor,tile,field14:readU32(section,0x14)
  };
  if(variant==='47b2d0'){
    nativeInitializeTileControl47b2d0(state,global);
    writeU32(section,0x14,Number(state.field14));
  }else{
    nativeInitializeTileControl47b350(state,global);
  }
  nativeCommitControlLifecycleState(state);
  writeU32(section,0xc,Number(state.field0c));
}

function destroySection(
  state:NativeUiSectionState,tileOffset:number,
  host:NativeUiOwnerLifecycleHost
):void{
  nativeCleanupTile40b890(
    {bytes:state.bytes.subarray(tileOffset)},host
  );
  const lifecycle=nativeReadControlLifecycleState(state);
  nativeDestroyControlLifecycle(
    lifecycle,host.lifecycleGlobal(),host
  );
  nativeCommitControlLifecycleState(lifecycle);
}

/** Original 0x47AFF0 nested UI object destructor. */
export const nativeDestroyUiOwner47aff0=defineNativeFunction(
  {
    address:'0x0047AFF0',name:'FUN_0047aff0',
    evidence:'docs/native-main/pseudocode/0047aff0.c'
  },
  (state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost):void=>{
    destroySection(state.section38,0x10,host);
    destroySection(state.section2d,0x10,host);
    destroySection(state.section20,0x18,host);
    destroySection(state.section13,0x18,host);
    destroySection(state.section06,0x18,host);
    nativeDestroyItemControl(state,host.lifecycleGlobal(),host);
  }
);

/** Original 0x47B080 nested UI object constructor. */
export const nativeConstructUiOwner47b080=defineNativeFunction(
  {
    address:'0x0047B080',name:'FUN_0047b080',
    evidence:'docs/native-main/pseudocode/0047b080.c'
  },
  (
    state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost
  ):NativeUiOwnerState=>{
    const global=host.lifecycleGlobal();
    initializeOwnerControl(state,global);
    initializeSection(state.section06,'47b2d0',global);
    initializeSection(state.section13,'47b2d0',global);
    initializeSection(state.section20,'47b2d0',global);
    initializeSection(state.section2d,'47b350',global);
    initializeSection(state.section38,'47b350',global);
    writeOwnerVtable(state,0x00487658);
    return state;
  }
);

export interface NativeUiSectionState {
  bytes:Uint8Array;
}

/** Original 0x47B120 nested section destructor A. */
export const nativeDestroyUiSection47b120=defineNativeFunction(
  {
    address:'0x0047B120',name:'FUN_0047b120',
    evidence:'docs/native-main/pseudocode/0047b120.c'
  },
  (
    state:NativeUiSectionState,host:NativeUiOwnerLifecycleHost
  ):void=>{
    destroySection(state,0x18,host);
  }
);

/** Original 0x47B170 nested section destructor B. */
export const nativeDestroyUiSection47b170=defineNativeFunction(
  {
    address:'0x0047B170',name:'FUN_0047b170',
    evidence:'docs/native-main/pseudocode/0047b170.c'
  },
  (
    state:NativeUiSectionState,host:NativeUiOwnerLifecycleHost
  ):void=>{
    destroySection(state,0x10,host);
  }
);

/** Original 0x47B1C0 toolbar owner destructor. */
export const nativeDestroyToolbarOwner47b1c0=defineNativeFunction(
  {
    address:'0x0047B1C0',name:'FUN_0047b1c0',
    evidence:'docs/native-main/pseudocode/0047b1c0.c'
  },
  (state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost):void=>{
    destroySection(state.section20,0x18,host);
    destroySection(state.section13,0x18,host);
    destroySection(state.section06,0x18,host);
    nativeDestroyItemControl(state,host.lifecycleGlobal(),host);
  }
);

/** Original 0x47B230 toolbar owner constructor. */
export const nativeConstructToolbarOwner47b230=defineNativeFunction(
  {
    address:'0x0047B230',name:'FUN_0047b230',
    evidence:'docs/native-main/pseudocode/0047b230.c'
  },
  (
    state:NativeUiOwnerState,host:NativeUiOwnerLifecycleHost
  ):NativeUiOwnerState=>{
    const global=host.lifecycleGlobal();
    initializeOwnerControl(state,global);
    initializeSection(state.section06,'47b2d0',global);
    initializeSection(state.section13,'47b2d0',global);
    initializeSection(state.section20,'47b2d0',global);
    writeOwnerVtable(state,0x00487668);
    return state;
  }
);

export interface NativeGlobalToolbarToggleHost {
  showWindow(window:unknown,command:number):void;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x479BD9 hide roster and recreate global toolbar. */
export const nativeHideRosterAndRecreateToolbar479bd9=defineNativeFunction(
  {
    address:'0x00479BD9',name:'FUN_00479bd9',
    evidence:
      'docs/native-main/pseudocode/00479bd9.c; exact roster hide and ' +
      '0x47645E toolbar recreation order'
  },
  (
    mainWindow:unknown,host:NativeGlobalToolbarToggleHost
  ):void=>{
    host.showWindow(mainWindow,0);
    host.call('47645e');
  }
);

export interface NativeRosterIndexState {
  ids:Uint32Array;
  current:number;
}

export interface NativeRosterIndexHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x479954 roster-id table reset with a new leading slot.
 */
export const nativeResetRosterIds479954=defineNativeFunction(
  {
    address:'0x00479954',name:'FUN_00479954',
    evidence:
      'docs/native-main/pseudocode/00479954.c; native 0x200-entry dword ' +
      '0x004B6CF0 table, leading slot and 0x479728 refresh'
  },
  (
    state:NativeRosterIndexState,slot:number,
    host:NativeRosterIndexHost
  ):void=>{
    state.ids.fill(0xffff);
    state.current=0;
    state.ids[0]=slot&0xffff;
    state.ids[1]=0xffff;
    host.call('479728',slot);
  }
);

export interface NativeRosterIndexCallHost
  extends NativeRosterIndexHost {
  findRosterIndex(slot:number):number;
}

/**
 * Original 0x4799B0 roster-id insertion/reuse dispatcher.
 */
export const nativeResolveRosterId4799b0=defineNativeFunction(
  {
    address:'0x004799B0',name:'FUN_004799b0',
    evidence:
      'docs/native-main/pseudocode/004799b0.c; exact 0x200 bound, lookup, ' +
      'reset/reuse branch and 0x479728 refresh'
  },
  (
    state:NativeRosterIndexState,slot:number,
    host:NativeRosterIndexCallHost
  ):void=>{
    if((slot>>>0)>=0x200)return;
    const index=host.findRosterIndex(slot)&0xffff;
    state.current=index;
    if(index===0xffff){
      nativeResetRosterIds479954(state,slot,host);
    }else{
      host.call('479728',state.ids[index]);
    }
  }
);

export interface NativeRosterWindowsState {
  windows:[unknown,unknown,unknown];
  ids:[number,number,number];
}

export interface NativeRosterWindowsHost {
  showWindow(window:unknown,command:number):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x479BF1 roster window close and id reset.
 */
export const nativeCloseRosterWindows479bf1=defineNativeFunction(
  {
    address:'0x00479BF1',name:'FUN_00479bf1',
    evidence:
      'docs/native-main/pseudocode/00479bf1.c; exact three-window hide, ' +
      '0xFFFF id clear and 0x426C32 refresh order'
  },
  (
    state:NativeRosterWindowsState,host:NativeRosterWindowsHost
  ):void=>{
    for(const window of state.windows)host.showWindow(window,0);
    state.ids.fill(0xffff);
    host.call('426c32');
  }
);
