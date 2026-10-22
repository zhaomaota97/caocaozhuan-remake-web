import {defineNativeFunction} from '../registry';
import {
  nativeDestroyControlLifecycle,nativeDestroyStaticControl,
  nativeDestroyGlobalToolbarControl,nativeDestroyToolbarControl,
  nativeDestroyToolbarControlInner,
  nativeInitializeControl463322,nativeInitializeControlLifecycle,
  nativeSetToolbarCommandArray,
  type NativeControlConstructorState,
  type NativeControlLifecycleGlobal,type NativeControlLifecycleHost,
  type NativeControlLifecycleState,type NativeToolbarArrayHost,
  type NativeToolbarArrayState
} from './toolbarControl';
import {
  nativeDrawSystemBackground,nativeDrawSystemFrame,
  nativeDrawSystemFrameExtra,type NativeSystemDrawingHost
} from './uiDrawingWrappers';
import {nativeFillMemory} from './recordLeaves';
import {
  nativeDestroyMenuOwner,type NativeMenuOwnerDestroyHost,
  type NativeMenuSubclassHost
} from './menuOwner';
import type {NativeWindowControllerRegistry} from './windowSubclass';
import {nativeIdentity45f710} from './miscNativeFunctions';
import {nativeThunk476e76,type NativeThunkHost} from './thunks';
import {
  nativeDestroyArrayRecords,nativeInitializeArrayRecords,
  type NativeArrayConstructionHost,type NativeArrayLifecycleHost
} from './arrayLifecycle';
import {
  nativeDestroyItemDescriptorBase,nativeInitializeItemDescriptorBase,
  type NativeItemDescriptorLifecycleHost
} from './itemRecordLifecycle';
import {nativeInitializeProgressText} from './uiDrawingWrappers';
import {
  nativeInitializeMfcObject472d40,nativeInitializeMfcObject472d80
} from './mfcWindowState';

export interface NativeItemObjectRecord {
  bytes:Uint8Array;
}

function readU32(record:NativeItemObjectRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native item object is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeItemObjectRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native item object is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function writeU8(
  record:NativeItemObjectRecord,offset:number,value:number
):void{
  if(offset>=record.bytes.length){
    throw new RangeError('Native item object is truncated');
  }
  record.bytes[offset]=value&255;
}

function subRecord(
  record:NativeItemObjectRecord,offset:number
):NativeItemObjectRecord{
  if(offset<0||offset>=record.bytes.length){
    throw new RangeError('Native item sub-object is outside the allocation');
  }
  return {bytes:record.bytes.subarray(offset)};
}

function lifecycleState(
  record:NativeItemObjectRecord
):NativeControlLifecycleState{
  return {
    window:readU32(record,4),
    oldWindowProc:readU32(record,8),
    currentVtable:readU32(record,0),
    controller:record
  };
}

function commitLifecycleState(
  record:NativeItemObjectRecord,state:NativeControlLifecycleState
):void{
  writeU32(record,0,state.currentVtable);
  writeU32(record,4,state.window);
  writeU32(record,8,state.oldWindowProc);
}

function constructorState(
  record:NativeItemObjectRecord
):NativeControlConstructorState{
  return {
    window:readU32(record,4),
    oldWindowProc:readU32(record,8),
    currentVtable:readU32(record,0),
    controller:record,
    field0c:readU32(record,0xc),
    field10:readU32(record,0x10)
  };
}

function commitConstructorState(
  record:NativeItemObjectRecord,state:NativeControlConstructorState
):void{
  commitLifecycleState(record,state);
  writeU32(record,0xc,Number(state.field0c));
  writeU32(record,0x10,Number(state.field10));
}

/** Original 0x40E3A0 item-dialog base field initialization. */
export const nativeInitializeItemObjectBase=defineNativeFunction(
  {
    address:'0x0040E3A0',
    name:'FUN_0040e3a0',
    evidence:'docs/native-main/pseudocode/0040e3a0.c'
  },
  (record:NativeItemObjectRecord):void=>{
    writeU32(record,0,0x00486590);
    writeU32(record,4,0);
    writeU32(record,8,1);
  }
);

/** Original 0x40E410 control/lifecycle subobject constructor. */
export const nativeInitializeItemControl=defineNativeFunction(
  {
    address:'0x0040E410',
    name:'FUN_0040e410',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e410.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):void=>{
    const state=lifecycleState(record);
    nativeInitializeControlLifecycle(state,global);
    commitLifecycleState(record,state);
    writeU32(record,0,0x004865e0);
    writeU32(record,0xc,0);
    writeU32(record,0x10,0);
    writeU32(record,0x14,0);
  }
);

/** Original 0x40E3E0 item object with embedded control at +0x0C. */
export const nativeInitializeItemObjectWithControl=defineNativeFunction(
  {
    address:'0x0040E3E0',
    name:'FUN_0040e3e0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e3e0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):void=>{
    nativeInitializeItemObjectBase(record);
    nativeInitializeItemControl(subRecord(record,0xc),global);
    writeU32(record,0,0x004865b8);
  }
);

/** Original 0x40E290 item-list control subclass constructor. */
export const nativeInitializeItemListControl=defineNativeFunction(
  {
    address:'0x0040E290',
    name:'FUN_0040e290',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e290.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):void=>{
    const state=lifecycleState(record);
    nativeInitializeControlLifecycle(state,global);
    commitLifecycleState(record,state);
    writeU32(record,0,0x00486580);
  }
);

/** Original 0x40E1F0 control lifecycle destructor. */
export const nativeDestroyItemControl=defineNativeFunction(
  {
    address:'0x0040E1F0',
    name:'FUN_0040e1f0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e1f0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>{
    const state=lifecycleState(record);
    nativeDestroyControlLifecycle(state,global,host);
    commitLifecycleState(record,state);
  }
);

/** Original 0x479155 global item-control destruction entry. */
export const nativeDestroyGlobalItemControl=defineNativeFunction(
  {
    address:'0x00479155',
    name:'FUN_00479155',
    evidence:'docs/native-main/pseudocode/00479155.c'
  },
  (
    record:NativeItemObjectRecord,global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>nativeDestroyItemControl(record,global,host)
);

/** Original 0x40EAB7 initialization of the shared item-dialog state. */
export const nativeInitializeItemDialogState=defineNativeFunction(
  {
    address:'0x0040EAB7',
    name:'FUN_0040eab7',
    evidence:'docs/native-main/pseudocode/0040eab7.c'
  },
  (record:NativeItemObjectRecord):void=>{
    if(record.bytes.length<0x4a)throw new RangeError('Native item-dialog state is truncated');
    for(const offset of [4,8,0xc,0x14,0x20,0x34,0x38,0x3c])writeU32(record,offset,0);
    writeU32(record,0x10,0x9f);
    writeU32(record,0x18,0x3d8);
    writeU32(record,0x1c,8);
    writeU8(record,0x24,0x12);
    writeU8(record,0x25,0);
    nativeFillMemory(record.bytes.subarray(0x40),10,0);
  }
);

export interface NativeItemObjectCallbackHost {
  invokeCallback(
    callbackOffset:number,first:unknown,second:unknown,third:unknown
  ):void;
  endDialog(window:number,result:number):void;
}

export interface NativeItemCompositeLifecycleHost
  extends NativeControlLifecycleHost {
  initializeControlExtension(record:NativeItemObjectRecord):void;
}

/**
 * Original 0x472820 embedded control extension constructor.
 */
export const nativeInitializeItemControlExtension=defineNativeFunction(
  {
    address:'0x00472820',
    name:'FUN_00472820',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00472820.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):void=>{
    const state=lifecycleState(record);
    nativeInitializeControlLifecycle(state,global);
    commitLifecycleState(record,state);
    writeU32(record,0,0x00486f78);
  }
);

/**
 * Original 0x463BAD static item-list control constructor. The embedded
 * extension at +0x40 is initialized before the public vtable is published.
 */
export const nativeInitializeItemStaticControl=defineNativeFunction(
  {
    address:'0x00463BAD',
    name:'FUN_00463bad',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00463bad.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):void=>{
    const state=lifecycleState(record);
    nativeInitializeControlLifecycle(state,global);
    commitLifecycleState(record,state);
    nativeInitializeItemControlExtension(
      subRecord(record,0x40),global
    );
    writeU32(record,0,0x00486f20);
    writeU32(record,0xc,0);
    writeU32(record,0x10,0);
    writeU8(record,0x14,0);
    writeU32(record,0x18,0);
    writeU32(record,0x1c,0xffffffff);
    writeU32(record,0x20,0);
    writeU32(record,0x24,0);
    writeU32(record,0x28,0x1000013);
    writeU32(record,0x2c,0x1000015);
    writeU32(record,0x30,0x100001e);
    writeU32(record,0x34,0);
    writeU32(record,0x38,0x10000aa);
    writeU32(record,0x4c,0);
  }
);

/** Original 0x41C3F0 startup-menu list constructor. */
export const nativeInitializeStartupMenuList=defineNativeFunction(
  {
    address:'0x0041C3F0',
    name:'FUN_0041c3f0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041c3f0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemStaticControl(record,global,host);
    writeU32(record,0,0x00486668);
    writeU32(record,0x2c,readU32(record,0x28));
    writeU32(record,0x34,readU32(record,0x30));
    return record;
  }
);

/** Original 0x41C260 startup-menu dialog constructor. */
export const nativeInitializeStartupMenuDialog=defineNativeFunction(
  {
    address:'0x0041C260',
    name:'FUN_0041c260',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041c260.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    nativeInitializeStartupMenuList(subRecord(record,0xc),global,host);
    writeU32(record,0,0x00486640);
    return record;
  }
);

/** Original 0x41C290 startup-menu dialog destructor. */
export const nativeDestroyStartupMenuDialog=defineNativeFunction(
  {
    address:'0x0041C290',
    name:'FUN_0041c290',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041c290.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>{
    const list=subRecord(record,0xc);
    nativeDestroyToolbarControlInner(lifecycleState(list),global,host);
  }
);

/** Original 0x40E250 specialized item list constructor. */
export const nativeInitializeItemListObject=defineNativeFunction(
  {
    address:'0x0040E250',
    name:'FUN_0040e250',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e250.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):void=>{
    nativeInitializeItemStaticControl(record,global,host);
    writeU32(record,0,0x00486528);
    writeU32(record,0x2c,readU32(record,0x28));
    writeU32(record,0x34,readU32(record,0x30));
  }
);

/** Original 0x43E410 specialized 0x40E250 list-object constructor. */
export const nativeInitializeBattleItemListObject=defineNativeFunction(
  {
    address:'0x0043E410',
    name:'FUN_0043e410',
    evidence:'docs/native-main/pseudocode/0043e410.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemListObject(record,global,host);
    writeU32(record,0,0x00486738);
    writeU32(record,0x50,0);
    return record;
  }
);

/** Original 0x43E340 composite battle-object constructor. */
export const nativeInitializeBattleObject43e340=defineNativeFunction(
  {
    address:'0x0043E340',
    name:'FUN_0043e340',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043e340.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectWithControl(record,global);
    nativeInitializeBattleItemListObject(
      subRecord(record,0x24),global,host
    );
    writeU32(record,0,0x00486710);
    return record;
  }
);

export interface NativeBattleObjectDestroyHost
  extends NativeItemCompositeLifecycleHost,NativeMenuSubclassHost {}

/** Original 0x43E3A0 composite battle-object destructor. */
export const nativeDestroyBattleObject43e3a0=defineNativeFunction(
  {
    address:'0x0043E3A0',
    name:'FUN_0043e3a0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043e3a0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeBattleObjectDestroyHost
  ):void=>{
    const list=subRecord(record,0x24);
    const state=lifecycleState(list);
    nativeDestroyToolbarControl(state,global,host);
    commitLifecycleState(list,state);
    nativeDestroyItemOwnerObject(record,global,host);
  }
);

/** Original 0x40E210 item list vtable wrapper. */
export const nativeInitializeItemListObjectVariant=defineNativeFunction(
  {
    address:'0x0040E210',
    name:'FUN_0040e210',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e210.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):void=>{
    nativeInitializeItemListObject(record,global,host);
    writeU32(record,0,0x004864d0);
  }
);

/** Original 0x40E0B0 aggregate item-dialog constructor. */
export const nativeInitializeItemDialogObject=defineNativeFunction(
  {
    address:'0x0040E0B0',
    name:'FUN_0040e0b0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e0b0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):void=>{
    nativeInitializeItemObjectBase(record);
    nativeInitializeItemListObjectVariant(
      subRecord(record,0x14),global,host
    );
    nativeInitializeItemListControl(
      subRecord(record,0x6a8),global
    );
    writeU32(record,0,0x004864a8);
  }
);

/** Original 0x40E120 aggregate item-dialog destructor. */
export const nativeDestroyItemDialogObject=defineNativeFunction(
  {
    address:'0x0040E120',
    name:'FUN_0040e120',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e120.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):void=>{
    nativeDestroyItemControl(subRecord(record,0x6a8),global,host);
    const state=lifecycleState(subRecord(record,0x14));
    nativeDestroyToolbarControl(state,global,host);
    commitLifecycleState(subRecord(record,0x14),state);
  }
);

/** Original 0x40E460 embedded menu-owner destructor. */
export const nativeDestroyItemOwnerObject=defineNativeFunction(
  {
    address:'0x0040E460',
    name:'FUN_0040e460',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040e460.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeMenuOwnerDestroyHost
  ):void=>nativeDestroyMenuOwner(subRecord(record,0xc),global,host)
);

/** Original 0x45F6B0 action-dialog object constructor. */
export const nativeInitializeActionDialogObject=defineNativeFunction(
  {
    address:'0x0045F6B0',
    name:'FUN_0045f6b0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f6b0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):void=>{
    nativeIdentity45f710(readU32(record,0x24));
    nativeInitializeItemObjectWithControl(record,global);
    writeU32(record,0,0x004867c8);
  }
);

export interface NativeActionDialogDestroyHost
  extends NativeMenuSubclassHost,NativeControlLifecycleHost {
  releaseBase():void;
}

/** Original 0x45F720 action-dialog destructor. */
export const nativeDestroyActionDialogObject=defineNativeFunction(
  {
    address:'0x0045F720',
    name:'FUN_0045f720',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045f720.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeActionDialogDestroyHost
  ):void=>{
    writeU32(record,0,0x004867c8);
    nativeDestroyItemOwnerObject(record,global,host);
    host.releaseBase();
  }
);

/** Original 0x40E2C0 virtual callback +0x04 dispatch. */
export const nativeDispatchItemObjectCallback=defineNativeFunction(
  {
    address:'0x0040E2C0',
    name:'FUN_0040e2c0',
    evidence:'docs/native-main/pseudocode/0040e2c0.c'
  },
  (
    record:NativeItemObjectRecord,first:unknown,second:unknown,third:unknown,
    host:NativeItemObjectCallbackHost
  ):void=>host.invokeCallback(4,first,second,third)
);

/** Original 0x40E2F0 cancel dialog with result 0xFF. */
export const nativeCancelItemDialog=defineNativeFunction(
  {
    address:'0x0040E2F0',
    name:'FUN_0040e2f0',
    evidence:'docs/native-main/pseudocode/0040e2f0.c'
  },
  (
    record:NativeItemObjectRecord,host:NativeItemObjectCallbackHost
  ):void=>host.endDialog(readU32(record,4),0xff)
);

/** Original 0x40E310 system-background draw wrapper. */
export const nativeDrawItemBackground=defineNativeFunction(
  {
    address:'0x0040E310',
    name:'FUN_0040e310',
    evidence:'docs/native-main/pseudocode/0040e310.c'
  },
  (
    context:unknown,window:unknown,host:NativeSystemDrawingHost
  ):void=>nativeDrawSystemBackground(context,window,1,undefined,host)
);

/** Original 0x40E340 system-frame draw wrapper. */
export const nativeDrawItemFrame=defineNativeFunction(
  {
    address:'0x0040E340',
    name:'FUN_0040e340',
    evidence:'docs/native-main/pseudocode/0040e340.c'
  },
  (
    context:unknown,window:unknown,host:NativeSystemDrawingHost
  ):void=>nativeDrawSystemFrame(context,window,1,undefined,host)
);

/** Original 0x40E370 system-frame-extra draw wrapper. */
export const nativeDrawItemFrameExtra=defineNativeFunction(
  {
    address:'0x0040E370',
    name:'FUN_0040e370',
    evidence:'docs/native-main/pseudocode/0040e370.c'
  },
  (
    context:unknown,window:unknown,host:NativeSystemDrawingHost
  ):void=>nativeDrawSystemFrameExtra(
    context,window,1,undefined,undefined,host
  )
);

/** Original 0x475600 base-dialog constructor with vtable 0x487410. */
export const nativeConstructor475600=defineNativeFunction(
  {
    address:'0x00475600',
    name:'FUN_00475600',
    evidence:'docs/native-main/pseudocode/00475600.c'
  },
  (record:NativeItemObjectRecord):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    writeU32(record,0,0x00487410);
    return record;
  }
);

/** Original 0x475810 static-control derived constructor. */
export const nativeConstructor475810=defineNativeFunction(
  {
    address:'0x00475810',
    name:'FUN_00475810',
    evidence:'docs/native-main/pseudocode/00475810.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemStaticControl(record,global,host);
    writeU32(record,0,0x00487580);
    return record;
  }
);

/** Original 0x475750 static-control constructor variant. */
export const nativeConstructor475750=defineNativeFunction(
  {
    address:'0x00475750',
    name:'FUN_00475750',
    evidence:'docs/native-main/pseudocode/00475750.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeConstructor475810(record,global,host);
    writeU32(record,0,0x00487488);
    return record;
  }
);

/** Original 0x475770 second static-control constructor variant. */
export const nativeConstructor475770=defineNativeFunction(
  {
    address:'0x00475770',
    name:'FUN_00475770',
    evidence:'docs/native-main/pseudocode/00475770.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeConstructor475810(record,global,host);
    writeU32(record,0,0x004874e8);
    return record;
  }
);

/** Original 0x475620 embedded two-list dialog constructor. */
export const nativeConstructor475620=defineNativeFunction(
  {
    address:'0x00475620',
    name:'FUN_00475620',
    evidence:'docs/native-main/pseudocode/00475620.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    nativeInitializeItemListControl(subRecord(record,0xc),global);
    nativeConstructor475750(subRecord(record,0x18),global,host);
    nativeConstructor475770(subRecord(record,0x68),global,host);
    writeU32(record,0,0x00487438);
    return record;
  }
);

/** Original 0x475850 constructor with an embedded 0x463322 control at +8. */
export const nativeConstructor475850=defineNativeFunction(
  {
    address:'0x00475850',
    name:'FUN_00475850',
    evidence:'docs/native-main/pseudocode/00475850.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    const state=constructorState(subRecord(record,8));
    nativeInitializeControl463322(state,global);
    commitConstructorState(subRecord(record,8),state);
    writeU32(record,0,0x004875e0);
    return record;
  }
);

/** Original 0x472B40 static-control constructor variant. */
export const nativeConstructor472b40=defineNativeFunction(
  {
    address:'0x00472B40',
    name:'FUN_00472b40',
    evidence:'docs/native-main/pseudocode/00472b40.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemStaticControl(record,global,host);
    writeU32(record,0,0x00487090);
    return record;
  }
);

/** Original 0x47B2B0 derived constructor with vtable 0x487678. */
export const nativeConstructor47b2b0=defineNativeFunction(
  {
    address:'0x0047B2B0',
    name:'FUN_0047b2b0',
    evidence:'docs/native-main/pseudocode/0047b2b0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeConstructor472b40(record,global,host);
    writeU32(record,0,0x00487678);
    return record;
  }
);

/** Original 0x4785E5 global 0x47B2B0 constructor entry. */
export const nativeConstructorGlobal47b2b0=defineNativeFunction(
  {
    address:'0x004785E5',
    name:'FUN_004785e5',
    evidence:'docs/native-main/pseudocode/004785e5.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>nativeConstructor47b2b0(record,global,host)
);

/** Original 0x4785D6 global constructor followed by 0x478606 teardown. */
export const nativeConstructAndDestroyGlobal47b2b0=defineNativeFunction(
  {
    address:'0x004785D6',
    name:'FUN_004785d6',
    evidence:'docs/native-main/pseudocode/004785d6.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):void=>{
    nativeConstructorGlobal47b2b0(record,global,host);
    const state=lifecycleState(record);
    nativeDestroyGlobalToolbarControl(state,global,host);
    commitLifecycleState(record,state);
  }
);

/** Original 0x479C45 toolbar-derived control constructor. */
export const nativeConstructor479c45=defineNativeFunction(
  {
    address:'0x00479C45',
    name:'FUN_00479c45',
    evidence:'docs/native-main/pseudocode/00479c45.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    toolbar:NativeToolbarArrayState,
    host:NativeItemCompositeLifecycleHost&NativeToolbarArrayHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemStaticControl(record,global,host);
    writeU32(record,0,0x00487700);
    writeU32(record,0x54,0);
    writeU32(record,0x58,1);
    nativeSetToolbarCommandArray(
      toolbar,0x0b,[0,1,2,3,4,5,6,7,8,9,10],host
    );
    writeU32(record,0x1c,0);
    return record;
  }
);

/** Original 0x472940 specialized list-object constructor variant. */
export const nativeConstructor472940=defineNativeFunction(
  {
    address:'0x00472940',
    name:'FUN_00472940',
    evidence:'docs/native-main/pseudocode/00472940.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemListObject(record,global,host);
    writeU32(record,0,0x00486f90);
    return record;
  }
);

/** Original 0x473030 list-object constructor and reset dword +0x50. */
export const nativeConstructor473030=defineNativeFunction(
  {
    address:'0x00473030',
    name:'FUN_00473030',
    evidence:'docs/native-main/pseudocode/00473030.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemListObject(record,global,host);
    writeU32(record,0,0x004872e8);
    writeU32(record,0x50,0);
    return record;
  }
);

/** Original 0x473060 list-object constructor variant. */
export const nativeConstructor473060=defineNativeFunction(
  {
    address:'0x00473060',
    name:'FUN_00473060',
    evidence:'docs/native-main/pseudocode/00473060.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemListObject(record,global,host);
    writeU32(record,0,0x00487348);
    return record;
  }
);

/** Original 0x473010 list-object constructor variant. */
export const nativeConstructor473010=defineNativeFunction(
  {
    address:'0x00473010',
    name:'FUN_00473010',
    evidence:'docs/native-main/pseudocode/00473010.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeConstructor473030(record,global,host);
    writeU32(record,0,0x00487288);
    return record;
  }
);

/** Original 0x4730B0 list-object constructor variant. */
export const nativeConstructor4730b0=defineNativeFunction(
  {
    address:'0x004730B0',
    name:'FUN_004730b0',
    evidence:'docs/native-main/pseudocode/004730b0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeConstructor473030(record,global,host);
    writeU32(record,0,0x004873a0);
    return record;
  }
);

/** Original 0x472AB0 list constructor with embedded progress text at +0x54. */
export const nativeConstructor472ab0=defineNativeFunction(
  {
    address:'0x00472AB0',
    name:'FUN_00472ab0',
    evidence:'docs/native-main/pseudocode/00472ab0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost&NativeItemDescriptorLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeConstructor472b40(record,global,host);
    nativeInitializeProgressText(subRecord(record,0x54),0,0,0,0x26);
    writeU32(record,0,0x00487038);
    writeU32(record,0x50,0);
    writeU32(record,0x2c,readU32(record,0x28));
    writeU32(record,0x34,readU32(record,0x30));
    return record;
  }
);

/** Original 0x472960 descriptor object with embedded control at +0x2028. */
export const nativeConstructor472960=defineNativeFunction(
  {
    address:'0x00472960',
    name:'FUN_00472960',
    evidence:'docs/native-main/pseudocode/00472960.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemDescriptorLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemDescriptorBase(record,host);
    const child=subRecord(record,0x2028);
    const state=constructorState(child);
    nativeInitializeControl463322(state,global);
    commitConstructorState(child,state);
    writeU32(record,0,0x00486fe8);
    return record;
  }
);

/** Original 0x472CB0 nested list/control constructor hierarchy. */
export const nativeConstructor472cb0=defineNativeFunction(
  {
    address:'0x00472CB0',
    name:'FUN_00472cb0',
    evidence:'docs/native-main/pseudocode/00472cb0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemListObject(record,global,host);
    nativeInitializeMfcObject472d40(subRecord(record,0x5c),global,host);
    nativeInitializeMfcObject472d80(subRecord(record,0xdb4),global,host);
    nativeInitializeItemListControl(subRecord(record,0xe8c),global);
    writeU32(record,0,0x004870e8);
    writeU32(record,0x50,0);
    writeU32(record,0x54,0);
    return record;
  }
);

/** Original 0x4729C0 embedded control and descriptor-base destruction. */
export const nativeDestroyComposite4729c0=defineNativeFunction(
  {
    address:'0x004729C0',
    name:'FUN_004729c0',
    evidence:'docs/native-main/pseudocode/004729c0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost&NativeItemDescriptorLifecycleHost
  ):void=>{
    nativeDestroyItemControl(subRecord(record,0x2028),global,host);
    nativeDestroyItemDescriptorBase(record,host);
  }
);

/** Original 0x472A50 outer object wrapping 0x472AB0 at +0x24. */
export const nativeConstructor472a50=defineNativeFunction(
  {
    address:'0x00472A50',
    name:'FUN_00472a50',
    evidence:'docs/native-main/pseudocode/00472a50.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost&NativeItemDescriptorLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectWithControl(record,global);
    nativeConstructor472ab0(subRecord(record,0x24),global,host);
    writeU32(record,0,0x00487010);
    return record;
  }
);

/** Original 0x4728C0 three-child menu object constructor. */
export const nativeConstructor4728c0=defineNativeFunction(
  {
    address:'0x004728C0',
    name:'FUN_004728c0',
    evidence:'docs/native-main/pseudocode/004728c0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeItemCompositeLifecycleHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemListObjectVariant(subRecord(record,0xc),global,host);
    nativeConstructor472940(subRecord(record,0x6a0),global,host);
    nativeInitializeItemListControl(subRecord(record,0x778),global);
    writeU32(record,0,0);
    writeU8(record,8,0);
    return record;
  }
);

/** Original 0x4756A0 composite-control destruction order. */
export const nativeDestroyComposite4756a0=defineNativeFunction(
  {
    address:'0x004756A0',
    name:'FUN_004756a0',
    evidence:'docs/native-main/pseudocode/004756a0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>{
    for(const offset of [0x68,0x18]){
      const child=subRecord(record,offset);
      const state=lifecycleState(child);
      nativeDestroyToolbarControl(state,global,host);
      commitLifecycleState(child,state);
    }
    nativeDestroyItemControl(subRecord(record,0xc),global,host);
  }
);

/** Original 0x472B80 toolbar and menu-owner destruction order. */
export const nativeDestroyComposite472b80=defineNativeFunction(
  {
    address:'0x00472B80',
    name:'FUN_00472b80',
    evidence:'docs/native-main/pseudocode/00472b80.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost&NativeMenuSubclassHost
  ):void=>{
    const child=subRecord(record,0x24);
    const state=lifecycleState(child);
    nativeDestroyToolbarControl(state,global,host);
    commitLifecycleState(child,state);
    nativeDestroyItemOwnerObject(record,global,host);
  }
);

/** Original 0x4757B0 object constructor with an array at +0x1C. */
export const nativeConstructor4757b0=defineNativeFunction(
  {
    address:'0x004757B0',
    name:'FUN_004757b0',
    evidence:'docs/native-main/pseudocode/004757b0.c'
  },
  (
    record:NativeItemObjectRecord,
    baseAddress:number,
    host:NativeArrayConstructionHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    nativeInitializeArrayRecords(
      (baseAddress+0x1c)>>>0,0x34,0x32,0x00475850,host
    );
    writeU32(record,0,0x00487548);
    return record;
  }
);

/** Original 0x4757F0 array destruction at object offset +0x1C. */
export const nativeDestroyArray4757f0=defineNativeFunction(
  {
    address:'0x004757F0',
    name:'FUN_004757f0',
    evidence:'docs/native-main/pseudocode/004757f0.c'
  },
  (
    baseAddress:number,
    host:NativeArrayLifecycleHost
  ):void=>{
    nativeDestroyArrayRecords(
      (baseAddress+0x1c)>>>0,0x34,0x32,0x00475880,host
    );
  }
);

/** Original 0x475700 outer object wrapping 0x4757B0 at +0x0C. */
export const nativeConstructor475700=defineNativeFunction(
  {
    address:'0x00475700',
    name:'FUN_00475700',
    evidence:'docs/native-main/pseudocode/00475700.c'
  },
  (
    record:NativeItemObjectRecord,
    baseAddress:number,
    host:NativeArrayConstructionHost
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    nativeConstructor4757b0(
      subRecord(record,0xc),(baseAddress+0xc)>>>0,host
    );
    writeU32(record,0,0x00487460);
    return record;
  }
);

/** Original 0x475730 wrapper destroying the +0x0C array object. */
export const nativeDestroyArray475730=defineNativeFunction(
  {
    address:'0x00475730',
    name:'FUN_00475730',
    evidence:'docs/native-main/pseudocode/00475730.c'
  },
  (baseAddress:number,host:NativeArrayLifecycleHost):void=>{
    nativeDestroyArray4757f0((baseAddress+0xc)>>>0,host);
  }
);

/** Original 0x4726A0 three-element array destruction at +0x90. */
export const nativeDestroyArray4726a0=defineNativeFunction(
  {
    address:'0x004726A0',
    name:'FUN_004726a0',
    evidence:'docs/native-main/pseudocode/004726a0.c'
  },
  (baseAddress:number,host:NativeArrayLifecycleHost):void=>{
    nativeDestroyArrayRecords(
      (baseAddress+0x90)>>>0,0x14,3,0x0040E1F0,host
    );
  }
);

/** Original 0x472680 wrapper around the +0x90 three-element array. */
export const nativeDestroyArray472680=defineNativeFunction(
  {
    address:'0x00472680',
    name:'FUN_00472680',
    evidence:'docs/native-main/pseudocode/00472680.c'
  },
  (baseAddress:number,host:NativeArrayLifecycleHost):void=>{
    nativeDestroyArray4726a0(baseAddress,host);
  }
);

/** Original 0x472750 nested control destruction order. */
export const nativeDestroyComposite472750=defineNativeFunction(
  {
    address:'0x00472750',
    name:'FUN_00472750',
    evidence:'docs/native-main/pseudocode/00472750.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>{
    nativeDestroyItemControl(subRecord(record,0x778),global,host);
    for(const offset of [0x6a0,0xc]){
      const child=subRecord(record,offset);
      const state=lifecycleState(child);
      nativeDestroyToolbarControl(state,global,host);
      commitLifecycleState(child,state);
    }
  }
);

/** Original 0x4726D0 nested control/array destruction order. */
export const nativeDestroyComposite4726d0=defineNativeFunction(
  {
    address:'0x004726D0',
    name:'FUN_004726d0',
    evidence:'docs/native-main/pseudocode/004726d0.c'
  },
  (
    record:NativeItemObjectRecord,
    baseAddress:number,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost&NativeArrayLifecycleHost
  ):void=>{
    nativeDestroyItemControl(subRecord(record,0x27c),global,host);
    nativeDestroyArray4726a0((baseAddress+0x1b0)>>>0,host);
    const toolbar=subRecord(record,0xe0);
    const state=lifecycleState(toolbar);
    nativeDestroyToolbarControl(state,global,host);
    commitLifecycleState(toolbar,state);
    nativeDestroyToolbarControl472660(subRecord(record,0xc),global,host);
  }
);

/** Original 0x472DE0 nested UI-control destruction order. */
export const nativeDestroyComposite472de0=defineNativeFunction(
  {
    address:'0x00472DE0',
    name:'FUN_00472de0',
    evidence:'docs/native-main/pseudocode/00472de0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>{
    nativeDestroyItemControl(subRecord(record,0xe8c),global,host);
    for(const offset of [0xdb4,0x5c]){
      const child=subRecord(record,offset);
      const state=lifecycleState(child);
      nativeDestroyToolbarControl(state,global,host);
      commitLifecycleState(child,state);
    }
    const state=lifecycleState(record);
    nativeDestroyStaticControl(state,global,host);
    commitLifecycleState(record,state);
  }
);

/** Original 0x472F10 item-descriptor base destruction at +0x0C. */
export const nativeDestroyItemDescriptor472f10=defineNativeFunction(
  {
    address:'0x00472F10',
    name:'FUN_00472f10',
    evidence:'docs/native-main/pseudocode/00472f10.c'
  },
  (
    record:NativeItemObjectRecord,
    host:NativeItemDescriptorLifecycleHost
  ):void=>nativeDestroyItemDescriptorBase(
    {bytes:record.bytes.subarray(0xc)},host
  )
);

/** Original 0x472EF0 item-descriptor destruction wrapper. */
export const nativeDestroyItemDescriptor472ef0=defineNativeFunction(
  {
    address:'0x00472EF0',
    name:'FUN_00472ef0',
    evidence:'docs/native-main/pseudocode/00472ef0.c'
  },
  (
    record:NativeItemObjectRecord,
    host:NativeItemDescriptorLifecycleHost
  ):void=>nativeDestroyItemDescriptor472f10(record,host)
);

/** Original 0x475880 item-control destruction at +0x20. */
export const nativeDestroyItemControl475880=defineNativeFunction(
  {
    address:'0x00475880',
    name:'FUN_00475880',
    evidence:'docs/native-main/pseudocode/00475880.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>nativeDestroyItemControl(subRecord(record,0x20),global,host)
);

/** Original 0x472ED0 embedded-control constructor variant. */
export const nativeConstructor472ed0=defineNativeFunction(
  {
    address:'0x00472ED0',
    name:'FUN_00472ed0',
    evidence:'docs/native-main/pseudocode/00472ed0.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectWithControl(record,global);
    writeU32(record,0,0x00487250);
    return record;
  }
);

/** Original 0x472E90 outer object constructor with control at +0x0C. */
export const nativeConstructor472e90=defineNativeFunction(
  {
    address:'0x00472E90',
    name:'FUN_00472e90',
    evidence:'docs/native-main/pseudocode/00472e90.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):NativeItemObjectRecord=>{
    nativeInitializeItemObjectBase(record);
    nativeConstructor472ed0(subRecord(record,0xc),global);
    writeU32(record,0x38,0);
    writeU32(record,0,0x00487220);
    return record;
  }
);

/** Original 0x472E50 final constructor vtable replacement. */
export const nativeConstructor472e50=defineNativeFunction(
  {
    address:'0x00472E50',
    name:'FUN_00472e50',
    evidence:'docs/native-main/pseudocode/00472e50.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal
  ):NativeItemObjectRecord=>{
    nativeConstructor472e90(record,global);
    writeU32(record,0,0x004871f0);
    return record;
  }
);

/** Original 0x472660 toolbar-control destructor wrapper. */
export const nativeDestroyToolbarControl472660=defineNativeFunction(
  {
    address:'0x00472660',
    name:'FUN_00472660',
    evidence:'docs/native-main/pseudocode/00472660.c'
  },
  (
    record:NativeItemObjectRecord,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost
  ):void=>{
    const state=lifecycleState(record);
    nativeDestroyToolbarControl(state,global,host);
    commitLifecycleState(record,state);
  }
);

/** Original 0x472600 composite array then toolbar destruction order. */
export const nativeDestroyComposite472600=defineNativeFunction(
  {
    address:'0x00472600',
    name:'FUN_00472600',
    evidence:'docs/native-main/pseudocode/00472600.c'
  },
  (
    record:NativeItemObjectRecord,baseAddress:number,
    global:NativeControlLifecycleGlobal,
    host:NativeControlLifecycleHost&NativeArrayLifecycleHost
  ):void=>{
    nativeDestroyArray472680((baseAddress+0x6a0)>>>0,host);
    nativeDestroyToolbarControl472660(subRecord(record,8),global,host);
  }
);

export interface NativeFixedMenuControlHost {
  record(address:number):NativeItemObjectRecord;
  lifecycleGlobal():NativeControlLifecycleGlobal;
  lifecycleHost():NativeControlLifecycleHost;
}

const NATIVE_FIXED_MENU_CONTROL_ADDRESSES=[
  0x004b6cd8,0x004b6a78,0x004b74f0
] as const;

/** Original 0x476E53 construction of the three fixed menu controls. */
export const nativeInitializeFixedMenuControls=defineNativeFunction(
  {
    address:'0x00476E53',
    name:'FUN_00476e53',
    evidence:'docs/native-main/pseudocode/00476e53.c'
  },
  (host:NativeFixedMenuControlHost):void=>{
    const global=host.lifecycleGlobal();
    for(const address of NATIVE_FIXED_MENU_CONTROL_ADDRESSES){
      const record=host.record(address);
      const state=constructorState(record);
      nativeInitializeControl463322(state,global);
      commitConstructorState(record,state);
    }
  }
);

/** Original 0x476E88 reverse destruction of the fixed menu controls. */
export const nativeDestroyFixedMenuControls=defineNativeFunction(
  {
    address:'0x00476E88',
    name:'FUN_00476e88',
    evidence:'docs/native-main/pseudocode/00476e88.c'
  },
  (host:NativeFixedMenuControlHost):void=>{
    const global=host.lifecycleGlobal();
    const lifecycleHost=host.lifecycleHost();
    for(const address of [...NATIVE_FIXED_MENU_CONTROL_ADDRESSES].reverse()){
      nativeDestroyItemControl(host.record(address),global,lifecycleHost);
    }
  }
);

/** Original 0x476E44 fixed-control construction and callback registration. */
export const nativeInitializeFixedMenuControlChain=defineNativeFunction(
  {
    address:'0x00476E44',
    name:'FUN_00476e44',
    evidence:'docs/native-main/pseudocode/00476e44.c'
  },
  (
    host:NativeFixedMenuControlHost&NativeThunkHost
  ):void=>{
    nativeInitializeFixedMenuControls(host);
    nativeThunk476e76(host);
  }
);
