import {defineNativeFunction} from '../registry';
import {
  nativeNoop42b510
} from './miscNativeFunctions';
import {
  nativeMemSet
} from './crtMemory';
import {
  nativeResetResourceLayer,type NativeResourceLayerState
} from './resourceLayer';
import {
  type NativeHeapFreeHost
} from './arrayLifecycle';
import {
  nativeThunk403179,nativeThunk403188,nativeThunk4031b8,
  nativeThunk4031c7,type NativeThunkDispatchHost
} from './thunks';
import {
  nativeSceneByte01,type NativeRecord
} from './recordFields';
import {
  nativeResourceViewPointer,
  type NativeResourceView,type NativeResourceViewDependencies
} from './frameResource';
import {
  nativeReadFixedHeader402805
} from './applicationWrappers';

/**
 * Original 0x40133E ATL module destructor. Resource-layer teardown runs
 * before the native 0x42B510 no-op cleanup leaf.
 */
export const nativeDestroyWinModule40133e=defineNativeFunction(
  {
    address:'0x0040133E',
    name:'~CAtlWinModule',
    evidence:'docs/native-main/pseudocode/0040133e.c'
  },
  (
    state:NativeResourceLayerState,host:NativeHeapFreeHost
  ):void=>{
    nativeResetResourceLayer(state,host);
    nativeNoop42b510();
  }
);

/** Original 0x40316A two-stage startup wrapper. */
export const nativeInitializeWinModule40316a=defineNativeFunction(
  {
    address:'0x0040316A',
    name:'FUN_0040316a',
    evidence:'docs/native-main/pseudocode/0040316a.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk403179(host);
    nativeThunk403188(host);
  }
);

/**
 * Original 0x40319A global ATL destructor target. The module object is
 * passed explicitly so the resource-layer state remains native-owned.
 */
export const nativeDestroyGlobalWinModule40319a=defineNativeFunction(
  {
    address:'0x0040319A',
    name:'$E2',
    evidence:'docs/native-main/pseudocode/0040319a.c'
  },
  (
    state:NativeResourceLayerState,host:NativeHeapFreeHost
  ):void=>{
    nativeDestroyWinModule40133e(state,host);
  }
);

/** Original 0x4031A9 second two-stage startup wrapper. */
export const nativeInitializeWinModule4031a9=defineNativeFunction(
  {
    address:'0x004031A9',
    name:'FUN_004031a9',
    evidence:'docs/native-main/pseudocode/004031a9.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk4031b8(host);
    nativeThunk4031c7(host);
  }
);

/** Original 0x403470 clear the two 0xA0-byte native storage halves. */
export const nativeClearDualStorage403470=defineNativeFunction(
  {
    address:'0x00403470',
    name:'FUN_00403470',
    evidence:'docs/native-main/pseudocode/00403470.c'
  },
  (state:{bytes:Uint8Array}):void=>{
    if(state.bytes.length<0x140){
      throw new RangeError('Native dual storage is truncated');
    }
    nativeMemSet(state.bytes.subarray(0,0xa0),0,0xa0);
    nativeMemSet(state.bytes.subarray(0xa0,0x140),0,0xa0);
  }
);

export interface NativeSceneExitState {
  /** DAT_004ABF9C. */
  mode:number;
}

export interface NativeSceneDrainHost {
  advanceStoryQueue():void;
}

export interface NativeSceneResetHost extends NativeSceneDrainHost {
  rebuildSceneBackground():void;
}

/** Original 0x40BBA8 scene drain until an exit bit or mode two. */
export const nativeDrainSceneUntilExit40bba8=defineNativeFunction(
  {
    address:'0x0040BBA8',
    name:'FUN_0040bba8',
    evidence:'docs/native-main/pseudocode/0040bba8.c'
  },
  (
    state:NativeSceneExitState,
    host:NativeSceneDrainHost
  ):void=>{
    while((state.mode&0x6e)===0){
      if(state.mode!==2)host.advanceStoryQueue();
    }
  }
);

/**
 * Original 0x40BDD7 scene presentation reset. It clears the mode, rebuilds
 * the background and enters the native exit-drain loop.
 */
export const nativeResetAndDrainScene40bdd7=defineNativeFunction(
  {
    address:'0x0040BDD7',
    name:'FUN_0040bdd7',
    evidence:'docs/native-main/pseudocode/0040bdd7.c'
  },
  (
    state:NativeSceneExitState,
    host:NativeSceneResetHost
  ):number=>{
    state.mode=0;
    host.rebuildSceneBackground();
    nativeDrainSceneUntilExit40bba8(state,host);
    return state.mode;
  }
);

/**
 * Original 0x402F21 20-pixel row-offset calculation. The two 0x4036C0
 * dimension queries occur after the first and third row bytes are read.
 */
export const nativeComputeStorageRowOffset402f21=defineNativeFunction(
  {
    address:'0x00402F21',
    name:'FUN_00402f21',
    evidence:'docs/native-main/pseudocode/00402f21.c'
  },
  (
    state:{bytes:Uint8Array},
    host:{dimension():number}
  ):number=>{
    if(state.bytes.length<0x20){
      throw new RangeError('Native storage row state is truncated');
    }
    const first=state.bytes[0x1c]!;
    const second=state.bytes[0x1d]!;
    const firstDimension=host.dimension()|0;
    const third=state.bytes[0x1e]!;
    const secondDimension=host.dimension()|0;
    return (
      first*0x14+0x14+second*firstDimension
      +third*secondDimension+state.bytes[0x1f]!*0x300
    )|0;
  }
);

export interface NativeExceptionContinuationHost {
  reset(target:NativeResourceLayerState):void;
  call(address:string,...args:unknown[]):unknown;
  continuation(address:number):unknown;
}

/**
 * Original 0x402016 exception continuation. The native stack slot supplies
 * the module target; it must be captured explicitly because it is an
 * EH-generated frame local rather than a normal argument.
 */
export const nativeExceptionContinue402016=defineNativeFunction(
  {
    address:'0x00402016',
    name:'Catch@00402016',
    evidence:
      'docs/native-main/pseudocode/00402016.c; captured EH target is an explicit input'
  },
  (
    target:NativeResourceLayerState,host:NativeExceptionContinuationHost
  ):unknown=>{
    host.reset(target);
    host.call('481030',0,0);
    return host.continuation(0x0040202d);
  }
);

/**
 * Original 0x40310A exception continuation. It releases the captured module
 * target with value one before continuing at 0x403123.
 */
export const nativeExceptionContinue40310a=defineNativeFunction(
  {
    address:'0x0040310A',
    name:'Catch@0040310a',
    evidence:
      'docs/native-main/pseudocode/0040310a.c; captured EH target is an explicit input'
  },
  (
    target:unknown,host:NativeExceptionContinuationHost
  ):unknown=>{
    host.call('4025ae',target,1);
    host.call('481030',0,0);
    return host.continuation(0x00403123);
  }
);

export interface NativeBackgroundRenderState {
  scene:NativeRecord;
  resourceView:NativeResourceView;
  cachedKey:[number,number,number];
}

export interface NativeBackgroundRenderHost
  extends NativeResourceViewDependencies {
  sceneMode():number;
  mapPointer(offset:number):unknown;
  loadMapDescriptor(key:number,pointer:unknown):void;
  call(address:string,...args:unknown[]):number;
}

export interface NativeSceneBackgroundSelection {
  sceneMode:number;
  sceneByte:number;
  resourceIndex:number;
  workSize:number;
  copyMode:'linear'|'tiled';
}

/**
 * Resource/key selection from original 0x40BC37. This is the non-side-effect
 * portion used by the browser host to load the exact MMAP/PMPALET entry before
 * the native draw sequence runs.
 */
export function nativeSceneBackgroundSelection40bc37(
  sceneModeValue:number,sceneByteValue:number
):NativeSceneBackgroundSelection{
  const sceneMode=sceneModeValue&0xff;
  const sceneByte=sceneByteValue&0xff;
  if(sceneMode===0){
    return {sceneMode,sceneByte,resourceIndex:sceneByte,
      workSize:0x3e800,copyMode:'linear'};
  }
  if(sceneMode===1){
    return {sceneMode,sceneByte,resourceIndex:(sceneByte+0x72)&0xff,
      workSize:0x7d000,copyMode:'linear'};
  }
  if(sceneMode===2){
    return {sceneMode,sceneByte,resourceIndex:(sceneByte+0x28)&0xff,
      workSize:0,copyMode:'tiled'};
  }
  return {sceneMode,sceneByte,resourceIndex:sceneByte,
    workSize:0,copyMode:'linear'};
}

/**
 * Original 0x40BC37 scene background selection and redraw transaction.
 *
 * Scene mode 0/1/2 selects the 0x3E800/0x7D000/0 map block and its additive
 * scene-byte key. The cached key suppresses descriptor reloads, while all
 * cursor, window, palette and drawing calls retain native order.
 */
export const nativeRenderSceneBackground40bc37=defineNativeFunction(
  {
    address:'0x0040BC37',
    name:'FUN_0040bc37',
    evidence:
      'docs/native-main/pseudocode/0040bc37.c; resource and drawing sinks ' +
      'remain explicit host adapters'
  },
  (
    state:NativeBackgroundRenderState,
    host:NativeBackgroundRenderHost
  ):void=>{
    const originalSceneByte=nativeSceneByte01(state.scene);
    const sceneMode=host.sceneMode()&0xff;
    const selection=nativeSceneBackgroundSelection40bc37(
      sceneMode,originalSceneByte
    );
    const sceneByte=selection.resourceIndex;
    host.call('42b81b',0xe);
    let pointer:unknown=undefined;
    if(sceneMode===0){
      pointer=host.mapPointer(0x3e800);
      if(state.cachedKey[0]!==sceneByte){
        host.call('40bc1a',sceneByte,pointer);
        state.cachedKey[0]=sceneByte;
      }
    }else if(sceneMode===1){
      pointer=host.mapPointer(0x7d000);
      if(state.cachedKey[1]!==sceneByte){
        state.cachedKey[1]=sceneByte;
        host.call('40bc1a',sceneByte,pointer);
      }
    }else if(sceneMode===2){
      pointer=host.mapPointer(0);
      if(state.cachedKey[2]!==sceneByte){
        state.cachedKey[2]=sceneByte;
        host.call('40bc1a',sceneByte,pointer);
      }
    }
    host.call('47cae3',0);
    host.call('47b4f7');
    host.call('41e5db');
    host.call('41e68f');
    host.call('41e050',sceneByte,0);
    host.call('47d1ca',7);
    host.call('47e09b',0,0x28,0x280,400,pointer);
    host.call('41e5f6');
    host.call('42b81b',0);
  }
);

export interface NativeTableLoadState {
  bytes:Uint8Array;
  stream:unknown;
  /** Native +0x0C: the two 0xA0-byte pointer halves. */
  tablePointer?:{
    first:Array<Uint8Array|undefined>;
    second:Array<Uint8Array|undefined>;
  };
  /** Native +0x0C allocation backing the two pointer halves. */
  tableBlock?:Uint8Array;
  /** Native +0x50. */
  chunkIndex:number;
}

export interface NativeTableLoadHost {
  read(
    stream:unknown,offset:number,size:number,destination:Uint8Array
  ):number;
  chunkSize():number;
  indexForSize(size:number):number;
  allocate(size:number):Uint8Array|undefined;
  free(buffer:Uint8Array):void;
  swapHeap(value:unknown):unknown;
  status():number;
  prepare(stream:unknown,size:number,mode:number):void;
}

/**
 * Original 0x4028A6 two-half table reader. The first byte at +0x1D selects
 * the primary record count and +0x1E the secondary count. Every successful
 * allocation is read in full or the function returns zero.
 */
export const nativeReadTableChunks4028a6=defineNativeFunction(
  {
    address:'0x004028A6',
    name:'FUN_004028a6',
    evidence:
      'docs/native-main/pseudocode/004028a6.c; exact two-half allocation/read ' +
      'order and failure returns'
  },
  (state:NativeTableLoadState,host:NativeTableLoadHost):0|1=>{
    if(state.bytes.length<0x24){
      throw new RangeError('Native table-load state is truncated');
    }
    const size=host.chunkSize();
    host.prepare(state.stream,(state.bytes[0x1c]!*0x14+0x14)>>>0,0);
    const table=state.tablePointer??={
      first:new Array<Uint8Array|undefined>(40),
      second:new Array<Uint8Array|undefined>(40)
    };
    for(let index=0;index<state.bytes[0x1d]!;index++){
      if(host.status()!==1)return 0;
      const heap=host.swapHeap(0);
      const buffer=host.allocate(size);
      host.swapHeap(heap);
      table.first[index]=buffer;
      if(!buffer)return 0;
      if(host.read(state.stream,0,size,buffer)!==size)return 0;
    }
    for(let index=0;index<state.bytes[0x1e]!;index++){
      if(host.status()!==1)return 0;
      const heap=host.swapHeap(0);
      const buffer=host.allocate(size);
      host.swapHeap(heap);
      table.second[index]=buffer;
      if(!buffer)return 0;
      if(host.read(state.stream,0,size,buffer)!==size)return 0;
    }
    return 1;
  }
);

/**
 * Original 0x4026BA table initialization transaction. The fixed header,
 * chunk index, previous table teardown, two-half allocation and child reader
 * run in that order. A null two-half allocation still returns success; a
 * child read failure frees the table and also returns success to its caller.
 */
export const nativeInitializeTable4026ba=defineNativeFunction(
  {
    address:'0x004026BA',
    name:'FUN_004026ba',
    evidence:
      'docs/native-main/pseudocode/004026ba.c; header, table teardown, ' +
      'two-half allocation and failure cleanup order'
  },
  (state:NativeTableLoadState,host:NativeTableLoadHost):0|1=>{
    if(!nativeReadFixedHeader402805(
      {bytes:state.bytes,stream:state.stream},
      {read:host.read}
    ))return 0;
    const size=host.chunkSize();
    state.chunkIndex=host.indexForSize(size);
    if(state.tableBlock){
      host.free(state.tableBlock);
      state.tableBlock=undefined;
      state.tablePointer=undefined;
    }
    const heap=host.swapHeap(0);
    const cleared=host.allocate(0x140);
    if(cleared)nativeClearDualStorage403470({bytes:cleared});
    host.swapHeap(heap);
    state.tablePointer=cleared
      ?{
        first:new Array<Uint8Array|undefined>(40),
        second:new Array<Uint8Array|undefined>(40)
      }
      :undefined;
    state.tableBlock=cleared;
    if(state.tablePointer){
      if(nativeReadTableChunks4028a6(state,host)!==0)return 1;
      if(state.tableBlock)host.free(state.tableBlock);
      state.tableBlock=undefined;
      state.tablePointer=undefined;
    }
    return 1;
  }
);
