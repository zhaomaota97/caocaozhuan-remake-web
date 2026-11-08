import {defineNativeFunction} from '../registry';
import {
  nativeFreeHeapAllocation481020,type NativeHeapFreeHost
} from './arrayLifecycle';
import {nativeMemCopy,nativeMemSet} from './crtMemory';
import {
  nativeHeapAllocate480fe0,nativeSwapHeapState480ff0,
  type NativeCrtAllocationHost
} from './crtMemory';
import {
  nativeOpenE5Container,nativeReadE5Resource,
  type NativeE5Container,type NativeE5ContainerHost
} from './e5Container';
import {nativeBattleCellToClient} from './camera';
import {
  nativeClearRecordDword,nativeDialogDword14,nativeDialogDword18
} from './recordFields';
import {
  nativeInitializeCoreState403420,nativeInitializeCoreState403600
} from './coreStateAccessors';

export interface NativeResourceLayerState {
  bytes:Uint8Array;
}

function fillLayer(
  state:NativeResourceLayerState,offset:number,size:number
):void{
  if(offset+size>state.bytes.length){
    throw new RangeError('Native resource-layer state is truncated');
  }
  state.bytes.fill(0,offset,offset+size);
}

function resourceLayerView(state:NativeResourceLayerState):DataView{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

function readLayerDword(state:NativeResourceLayerState,offset:number):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native resource-layer state is truncated');
  }
  return resourceLayerView(state).getUint32(offset,true);
}

function writeLayerDword(
  state:NativeResourceLayerState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native resource-layer state is truncated');
  }
  resourceLayerView(state).setUint32(offset,value>>>0,true);
}

/** Original 0x4033B0 three pointer-table initializer. */
export const nativeInitializeResourceLayerTables=defineNativeFunction(
  {
    address:'0x004033B0',
    name:'FUN_004033b0',
    evidence:'docs/native-main/pseudocode/004033b0.c'
  },
  (state:NativeResourceLayerState):NativeResourceLayerState=>{
    nativeInitializeCoreState403420(state);
    fillLayer(state,0xb4,0xa0);
    fillLayer(state,0x154,0xa0);
    fillLayer(state,500,0xa0);
    writeLayerDword(state,0x294,0);
    return state;
  }
);

/** Original 0x401265 complete resource-layer initializer. */
export const nativeInitializeResourceLayer=defineNativeFunction(
  {
    address:'0x00401265',
    name:'FUN_00401265',
    evidence:'docs/native-main/pseudocode/00401265.c'
  },
  (state:NativeResourceLayerState):NativeResourceLayerState=>{
    nativeInitializeResourceLayerTables(state);
    for(const offset of [0x298,0x29c,0x2a0])writeLayerDword(state,offset,0);
    state.bytes[0x2a4]=0;
    state.bytes[0x319]=0;
    for(const [offset,size] of [
      [0x31c,0x3a0],[0x6bc,0x3a0],[0xa5c,0x1d0],
      [0xc2c,0x1d0],[0xdfc,0x1d4]
    ] as const)fillLayer(state,offset,size);
    writeLayerDword(state,0xfd0,0);
    return state;
  }
);

/** Original 0x4017AF insertion sort for the visible resource-layer pairs. */
export const nativeSortVisibleResourceLayers=defineNativeFunction(
  {
    address:'0x004017AF',
    name:'FUN_004017af',
    evidence:'docs/native-main/pseudocode/004017af.c'
  },
  (state:NativeResourceLayerState):void=>{
    const count=state.bytes[0x2a4]??0;
    for(let outer=1;outer<count;outer++){
      let index=outer;
      while(index>0){
        const first=readLayerDword(state,800+index*8)|0;
        const second=readLayerDword(state,0x318+index*8)|0;
        const third=readLayerDword(state,0x31c+index*8)|0;
        const fourth=readLayerDword(state,0x314+index*8)|0;
        if(!(first<second||(first===second&&third<fourth)))break;
        const firstPrevious=readLayerDword(state,0x314+index*8);
        const secondPrevious=readLayerDword(state,0x318+index*8);
        writeLayerDword(
          state,0x314+index*8,readLayerDword(state,0x31c+index*8)
        );
        writeLayerDword(
          state,0x318+index*8,readLayerDword(state,800+index*8)
        );
        writeLayerDword(state,0x31c+index*8,firstPrevious);
        writeLayerDword(state,800+index*8,secondPrevious);
        index--;
      }
    }
  }
);

/** Original 0x4018BD visible-layer overlap flags. */
export const nativeMarkVisibleResourceLayerOverlaps=defineNativeFunction(
  {
    address:'0x004018BD',
    name:'FUN_004018bd',
    evidence:'docs/native-main/pseudocode/004018bd.c'
  },
  (state:NativeResourceLayerState):void=>{
    const width=readLayerDword(state,8)|0;
    const height=readLayerDword(state,0xc)|0;
    const count=state.bytes[0x2a4]??0;
    for(let outer=0;outer<count;outer++){
      writeLayerDword(state,0xa5c+outer*4,0);
      for(let inner=outer;inner>=0;inner--){
        const outerY=readLayerDword(state,800+outer*8)|0;
        const innerY=readLayerDword(state,800+inner*8)|0;
        const outerX=readLayerDword(state,0x31c+outer*8)|0;
        const innerX=readLayerDword(state,0x31c+inner*8)|0;
        if(
          outerY<innerY+height
          &&outerX<innerX+width
          &&innerX<outerX+width
        ){
          writeLayerDword(state,0xa5c+outer*4,1);
          break;
        }
      }
    }
  }
);

export interface NativeResourceLayerControllerHost {
  /** Native object passed to 0x421F04, or undefined for the NULL call. */
  effectParameter?:unknown;
  /** Resolve the native +0x14 pointer for an outer layer index. */
  layer(index:number):{bytes:Uint8Array};
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x401E5C resource-layer controller. This is deliberately not a
 * thunk to 0x40202D: the controller owns the outer layer loop, the per-layer
 * 0x40208B draw transaction, conditional 0x402221 surface reads, composite
 * 0x40227F draws, input/timer gates and the final unwind continuation.
 */
export const nativeRunResourceLayerController=defineNativeFunction(
  {
    address:'0x00401E5C',
    name:'FUN_00401e5c',
    evidence:'docs/native-main/pseudocode/00401e5c.c'
  },
  (
    state:NativeResourceLayerState,
    host:NativeResourceLayerControllerHost
  ):void=>{
    if(readLayerDword(state,0xfd0)===0)return;
    nativeSortVisibleResourceLayers(state);
    nativeMarkVisibleResourceLayerOverlaps(state);
    let finalize=true;
    host.call('SendMessageA',0x004b6a68,0x202,0,0);
    const outerCount=state.bytes[0]??0;
    for(let outerIndex=0;outerIndex<outerCount;outerIndex++){
      host.call('41e5db');
      const drawChanged=host.call(
        '40208b',state,outerIndex,outerIndex===0?1:0
      )|0;
      if(host.effectParameter!==undefined&&host.effectParameter!==null){
        const effect=host.layer(outerIndex).bytes[0x10]??0;
        if(effect!==0){
          host.call(
            '421f04',host.effectParameter,effect,readLayerDword(state,0xfd0)
          );
        }
      }
      const innerCount=state.bytes[0x2a4]??0;
      for(let innerIndex=0;innerIndex<innerCount;innerIndex++){
        if(
          drawChanged!==0
          ||readLayerDword(state,0xa5c+innerIndex*4)!==0
        ){
          host.call('402221',state,innerIndex);
        }
        host.call('40227f',state,outerIndex,innerIndex);
      }
      if(host.call('42c56b')!==0)finalize=false;
      if(finalize)host.call('42c4e0');
      if(host.call('4031e8',state,outerIndex)!==0){
        host.call('40205e',state);
      }
      host.call('41e5f6');
      host.call('403340',0x004b1b18,readLayerDword(state,4));
    }
    host.call('40202d');
  }
);

export interface NativeResourceLayerDrawHost {
  width:number;
  height:number;
  layerCount:number;
  visible:Uint8Array;
  layerX:Int32Array;
  layerY:Int32Array;
  baseX:Int32Array;
  baseY:Int32Array;
  buffers:readonly unknown[];
  current:{visible:number;x:number;y:number};
  previous:{x:number;y:number};
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x40208B resource-layer draw/position transaction. A changed or
 * first-layer request forces every layer through the draw and repositions its
 * output from the static +0x31C/+0x320 base plus the current +8/+0xC offset.
 */
export const nativeDrawResourceLayer=defineNativeFunction(
  {
    address:'0x0040208B',
    name:'FUN_0040208b',
    evidence:
      'docs/native-main/pseudocode/0040208b.c; ' +
      '0x47E09B indexed-surface draw remains a host sink'
  },
  (
    layerIndex:number,drawValue:number,
    host:NativeResourceLayerDrawHost
  ):number=>{
    host.call('47d1f1',0,0,0);
    const changed=(
      (layerIndex&0xff)===0
      ||host.current.visible!==0
      ||host.current.x!==host.previous.x
      ||host.current.y!==host.previous.y
    );
    host.call('41e5db');
    for(let index=host.layerCount-1;index>=0;index--){
      if(!changed&&(host.visible[index]??0)===0)continue;
      if((drawValue&0xff)===0){
        host.call(
          '47e09b',host.layerX[index]??0,host.layerY[index]??0,
          host.width,host.height,host.buffers[index]
        );
      }
      if(changed){
        host.layerX[index]=(host.baseX[index]??0)+host.current.x;
        host.layerY[index]=(host.baseY[index]??0)+host.current.y;
      }
    }
    host.call('41e5f6');
    return changed?1:0;
  }
);

export interface NativeCompositeResourceLayerHost {
  width:number;
  height:number;
  current:{
    index:number;
    mode:number;
    secondaryIndex:number;
    flags:number;
    alternateIndex:number;
  };
  layer:{x:number;y:number;buffer:unknown};
  primaryBuffers:readonly unknown[];
  secondaryBuffers:readonly unknown[];
  alternateBuffers:readonly unknown[];
  globalBuffer:unknown;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x40227F composite resource-layer draw. Mode zero either executes
 * two flat blits or delegates to 0x43030E; nonzero mode delegates to 0x430369
 * with the secondary buffer table selected by actor byte +2.
 */
export const nativeDrawCompositeResourceLayer=defineNativeFunction(
  {
    address:'0x0040227F',
    name:'FUN_0040227f',
    evidence:
      'docs/native-main/pseudocode/0040227f.c; ' +
      '0x43030E/0x430369 composite blitters remain host calls'
  },
  (
    _layerIndex:number,_targetIndex:number,
    host:NativeCompositeResourceLayerHost
  ):void=>{
    const primary=host.primaryBuffers[host.current.index];
    const alternate=host.current.alternateIndex<0x28
      ?host.alternateBuffers[host.current.alternateIndex]
      :undefined;
    if(host.current.mode===0){
      if(host.current.secondaryIndex===0&&alternate===undefined){
        host.call('41e5db');
        host.call('47d1f1',0,0,0);
        host.call(
          '47e09b',host.layer.x,host.layer.y,
          host.width,host.height,host.layer.buffer
        );
        host.call('47d1f1',4,0,0);
        host.call(
          '47e09b',host.layer.x,host.layer.y,
          host.width,host.height,primary
        );
        host.call('41e5f6');
      }else{
        host.call(
          '43030e',host.layer.x,host.layer.y,host.width,host.height,
          primary,host.layer.buffer,host.globalBuffer,4,
          host.current.secondaryIndex,0,alternate,host.current.flags
        );
      }
    }else{
      host.call(
        '430369',host.layer.x,host.layer.y,host.width,host.height,
        primary,host.secondaryBuffers[host.current.secondaryIndex],
        host.layer.buffer,host.globalBuffer,4,alternate,
        host.current.flags
      );
    }
  }
);

export interface NativeResourceLayerResetHost {
  stateAddress:number;
  pointerAtC:number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4025AE resource-layer record reset. The optional 0x40284F
 * pre-reset precedes two 0x14-byte clears, the 0x4036A0 state reset, five
 * zero dwords, conditional 0x4032F0 release, and the -1000 sentinel pair.
 */
export const nativeResetResourceLayerRecord=defineNativeFunction(
  {
    address:'0x004025AE',
    name:'FUN_004025ae',
    evidence:
      'docs/native-main/pseudocode/004025ae.c; ' +
      'embedded resource-reset helpers remain host calls'
  },
  (
    state:NativeResourceLayerState,preReset:number,
    host:NativeResourceLayerResetHost
  ):void=>{
    if(preReset!==0)host.call('40284f',state);
    fillLayer(state,0x1c,0x14);
    fillLayer(state,0x30,0x14);
    host.call('4036a0',state,0);
    for(const offset of [0x44,0x48,0x4c,0x50,0x54,0x18]){
      writeLayerDword(state,offset,0);
    }
    if(state.bytes.length<=0x58){
      throw new RangeError('Native resource-layer state is truncated');
    }
    state.bytes[0x58]=0;
    if(readLayerDword(state,0xc)!==0){
      if((host.pointerAtC>>>0)!==0){
        host.call('4032f0',host.pointerAtC,1);
      }
      writeLayerDword(state,0xc,0);
    }
    host.call('4192c5',host.stateAddress+8);
    writeLayerDword(state,0x5c,0xfffffc18);
    writeLayerDword(state,0x60,0xfffffc18);
  }
);

export interface NativeAsyncResourceLoadHost
  extends NativeResourceLayerResetHost {
  createThread(startAddress:number,parameter:number):unknown;
  setThreadPriority(thread:unknown,priority:number):void;
}

/**
 * Original 0x402F7F asynchronous resource loader. The record is reset first,
 * two caller values are stored at +0x10/+0x14, and 0x418F5C opens the path.
 * Success prepares the threaded state and creates 0x402574 at priority 2.
 */
export const nativeStartAsyncResourceLoad=defineNativeFunction(
  {
    address:'0x00402F7F',
    name:'FUN_00402f7f',
    evidence:
      'docs/native-main/pseudocode/00402f7f.c; ' +
      '0x418F5C file open remains a host sink'
  },
  (
    state:NativeResourceLayerState,path:unknown,firstValue:number,
    secondValue:number,host:NativeAsyncResourceLoadHost
  ):number=>{
    nativeResetResourceLayerRecord(state,1,host);
    writeLayerDword(state,0x10,firstValue);
    writeLayerDword(state,0x14,secondValue);
    host.call('4192c5',host.stateAddress+8);
    if(host.call('418f5c',host.stateAddress+8,path,0)===0)return 0;
    host.call('4036a0',state,1);
    const thread=host.createThread(0x00402574,host.stateAddress);
    if(thread!==0&&thread!==undefined){
      host.setThreadPriority(thread,2);
    }
    return 1;
  }
);

/**
 * Original 0x403014 threaded resource-frame pump. State word 2 runs every
 * indexed frame, advances/reset callbacks, waits on +0x20, and finalizes the
 * target surface; any other state invokes the 0x4025AE reset.
 */
export const nativePumpAsyncResourceFrames=defineNativeFunction(
  {
    address:'0x00403014',
    name:'FUN_00403014',
    evidence:
      'docs/native-main/pseudocode/00403014.c; ' +
      'frame-buffer callbacks remain host calls'
  },
  (
    state:NativeResourceLayerState,firstValue:number,secondValue:number,
    host:NativeResourceLayerResetHost
  ):void=>{
    host.call('40284f',state);
    if(readLayerDword(state,0)!==2){
      nativeResetResourceLayerRecord(state,1,host);
      return;
    }
    const count=state.bytes[0x1c]??0;
    for(let index=0;index<count;index++){
      host.call('41e5db');
      host.call('402a2e',state,index);
      host.call('402cb5',state,firstValue,secondValue,index===0);
      host.call('42c4e0');
      if(host.call('403262',state)!==0)host.call('403147',state);
      host.call('41e5f6');
      host.call('403340',0x004b1b18,readLayerDword(state,0x20)|0);
    }
    host.call('42c4e0');
    host.call(
      '47e09b',readLayerDword(state,0x5c),readLayerDword(state,0x60),
      readLayerDword(state,0x24),readLayerDword(state,0x28),
      readLayerDword(state,0x50)
    );
    host.call('403123');
  }
);

/** Original 0x403510 complete resource-record initializer. */
export const nativeInitializeResourceRecord403510=defineNativeFunction(
  {
    address:'0x00403510',
    name:'FUN_00403510',
    evidence:'docs/native-main/pseudocode/00403510.c'
  },
  (state:NativeResourceLayerState):NativeResourceLayerState=>{
    if(state.bytes.length<0x64){
      throw new RangeError('Native resource-record state is truncated');
    }
    nativeClearRecordDword({bytes:state.bytes.subarray(8)},0);
    nativeInitializeCoreState403420({bytes:state.bytes.subarray(0x1c)});
    nativeInitializeCoreState403600({bytes:state.bytes.subarray(0x30)});
    state.bytes[0x58]=0;
    for(const offset of [0x54,0x50,0x4c,0x48,0x44]){
      writeLayerDword(state,offset,0);
    }
    writeLayerDword(state,0x5c,0xfffffc18);
    writeLayerDword(state,0x60,0xfffffc18);
    for(const offset of [0,4,12,16,20,24])writeLayerDword(state,offset,0);
    return state;
  }
);

/** Original 0x403650 resource-record cleanup wrapper. */
export const nativeDestroyResourceRecord403650=defineNativeFunction(
  {
    address:'0x00403650',
    name:'FUN_00403650',
    evidence:'docs/native-main/pseudocode/00403650.c'
  },
  (
    state:NativeResourceLayerState,host:NativeResourceLayerResetHost
  ):void=>{
    nativeResetResourceLayerRecord(state,1,host);
    host.call('418f49',host.stateAddress+8);
  }
);

export interface NativeResourceThreadHost {
  thread:unknown;
  sleep(milliseconds:number):void;
  exitCode(thread:unknown):number;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x40284F resource-loader thread join loop. */
export const nativeJoinResourceThread=defineNativeFunction(
  {
    address:'0x0040284F',
    name:'FUN_0040284f',
    evidence:
      'docs/native-main/pseudocode/0040284f.c; ' +
      'message pump and thread APIs remain host boundaries'
  },
  (host:NativeResourceThreadHost):number=>{
    if(host.thread===0||host.thread===undefined)return 0;
    let exit=0x103;
    while(exit===0x103){
      host.call('47eac4');
      host.sleep(0x32);
      exit=host.exitCode(host.thread)>>>0;
    }
    host.thread=0;
    return exit;
  }
);

/** Original 0x403123 scope-exit wrapper for the resource record reset. */
export const nativeResetResourceRecord403123=defineNativeFunction(
  {
    address:'0x00403123',
    name:'FUN_00403123',
    evidence:'docs/native-main/pseudocode/00403123.c'
  },
  (
    state:NativeResourceLayerState,host:NativeResourceLayerResetHost
  ):void=>nativeResetResourceLayerRecord(state,1,host)
);

/** Original 0x403147 indexed resource sound cue. */
export const nativePlayResourceSound403147=defineNativeFunction(
  {
    address:'0x00403147',
    name:'FUN_00403147',
    evidence:'docs/native-main/pseudocode/00403147.c'
  },
  (
    state:NativeResourceLayerState,
    host:Pick<NativeResourceLayerResetHost,'call'>
  ):void=>{
    if(state.bytes.length<=0x2c){
      throw new RangeError('Native resource sound state is truncated');
    }
    host.call('47467a',0x004b69b0,(state.bytes[0x2c]!+100)&0xffffffff,1);
  }
);

/** Original 0x4032F0 resource object destructor wrapper. */
export const nativeDestroyResourceObject4032f0=defineNativeFunction(
  {
    address:'0x004032F0',
    name:'FUN_004032f0',
    evidence:
      'docs/native-main/pseudocode/004032f0.c; ' +
      '0x4034B0 teardown remains a host call'
  },
  (object:unknown,flags:number,host:{call(address:string,...args:unknown[]):number}):unknown=>{
    host.call('4034b0',object);
    if((flags&1)!==0)host.call('481020',object);
    return object;
  }
);

export interface NativeResourcePointerArrayHost {
  primary:readonly unknown[];
  secondary:readonly unknown[];
  call(address:string,...args:unknown[]):number;
}

/** Original 0x4034B0 40-entry paired resource pointer release. */
export const nativeReleaseResourcePointerArrays=defineNativeFunction(
  {
    address:'0x004034B0',
    name:'FUN_004034b0',
    evidence:
      'docs/native-main/pseudocode/004034b0.c; ' +
      '0x481020 CRT free remains a host sink'
  },
  (host:NativeResourcePointerArrayHost):void=>{
    for(let index=0;index<0x28;index++){
      host.call('481020',host.primary[index]);
      host.call('481020',host.secondary[index]);
    }
  }
);

export interface NativeCompositeBlitHost {
  call(address:string,...args:unknown[]):number;
}

/** Original 0x430369 secondary-buffer composite blit wrapper. */
export const nativeCompositeBlit430369=defineNativeFunction(
  {
    address:'0x00430369',
    name:'FUN_00430369',
    evidence:
      'docs/native-main/pseudocode/00430369.c; ' +
      '0x4300C8 composition remains a host call'
  },
  (
    x:number,y:number,width:number,height:number,
    primary:unknown,secondary:unknown,layer:unknown,globalBuffer:unknown,
    depth:number,alternate:unknown,flags:number,host:NativeCompositeBlitHost
  ):void=>{
    host.call(
      '4300c8',width,height,primary,secondary,layer,globalBuffer,
      alternate,flags
    );
    host.call('47d1f1',0,0,0);
    host.call('47e09b',x,y,width,height,globalBuffer);
    void depth;
  }
);

export interface NativeResourceFrameReadHost {
  header:Uint8Array;
  seek(offset:number,origin:number):void;
  read(pointer:number,size:number):number;
  counter(delta:number):number;
  frameStride():number;
  tableValue(index:number,secondary:boolean):number;
  buffer(pointer:number):Uint8Array;
}

/**
 * Original 0x402A2E indexed resource-frame read. The 0x14-byte frame header
 * is read first; then the primary, optional secondary, and optional 0x300-byte
 * overlay records are seeked and loaded through the native record buffers.
 */
export const nativeReadResourceFrame=defineNativeFunction(
  {
    address:'0x00402A2E',
    name:'FUN_00402a2e',
    evidence:
      'docs/native-main/pseudocode/00402a2e.c; ' +
      '0x419167/0x41921F file I/O remains a host adapter'
  },
  (
    state:NativeResourceLayerState,frameValue:number,
    host:NativeResourceFrameReadHost
  ):number=>{
    const frameCount=state.bytes[0x1c]??0;
    if(frameCount===0)throw new RangeError('Native resource frame count is zero');
    const frame=(frameValue&0xff)%frameCount;
    host.seek(frame*0x14+0x14,0);
    if(host.read(0,0x14)!==0x14)return 0;
    state.bytes.set(host.header.subarray(0,0x14),0x30);
    const frameBase=frameCount*0x14+0x14;
    const stride=host.frameStride();

    if(readLayerDword(state,0xc)===0){
      if(readLayerDword(state,0x44)===0){
        writeLayerDword(state,0x44,host.counter(stride));
      }
      host.seek(frameBase+(state.bytes[0x30]??0)*stride,0);
      if(host.read(readLayerDword(state,0x44),stride)!==stride)return 0;
    }else{
      writeLayerDword(
        state,0x44,host.tableValue(state.bytes[0x30]??0,false)
      );
    }

    if(readLayerDword(state,0x34)!==0){
      if(readLayerDword(state,0xc)===0){
        if(readLayerDword(state,0x48)===0){
          writeLayerDword(state,0x48,host.counter(stride));
        }
        host.seek(
          frameBase+(state.bytes[0x1d]??0)*stride
            +(state.bytes[0x32]??0)*stride,
          0
        );
        if(host.read(readLayerDword(state,0x48),stride)!==stride)return 0;
      }else{
        writeLayerDword(
          state,0x48,host.tableValue(state.bytes[0x32]??0,true)
        );
      }
    }

    const overlay=state.bytes[0x31]??0xff;
    if(overlay!==0xff){
      if(readLayerDword(state,0x4c)===0){
        writeLayerDword(state,0x4c,host.counter(0x300));
      }
      host.seek(
        frameBase+(state.bytes[0x1e]??0)*stride+overlay*0x300,0
      );
      if(host.read(readLayerDword(state,0x4c),0x300)!==0x300)return 0;
    }
    state.bytes[0x58]=frame;
    return 1;
  }
);

export interface NativeResourceFrameCompositeHost {
  buffer(pointer:number):unknown;
  counter(delta:number):number;
  frameStride():number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x402CB5 resource-frame composition. Destination coordinates are
 * centered from the requested point and frame size; the old snapshot is
 * restored before a new 0x47E251 capture, then primary/secondary/overlay
 * buffers are composited through 0x43030E or 0x430369.
 */
export const nativeCompositeResourceFrame=defineNativeFunction(
  {
    address:'0x00402CB5',
    name:'FUN_00402cb5',
    evidence:
      'docs/native-main/pseudocode/00402cb5.c; ' +
      '0x43030E/0x430369 and surface buffers remain host adapters'
  },
  (
    state:NativeResourceLayerState,
    centerX:number,centerY:number,forceRefresh:number,
    host:NativeResourceFrameCompositeHost
  ):void=>{
    const width=readLayerDword(state,0x24)|0;
    const height=readLayerDword(state,0x28)|0;
    const destinationX=centerX-Math.trunc(width/2);
    host.call('47d1f1',0,0,0);
    host.call('47eba5',0);
    if(
      forceRefresh!==0
      ||readLayerDword(state,0x5c)!==(destinationX+(readLayerDword(state,0x38)|0))
      ||readLayerDword(state,0x60)!==(readLayerDword(state,0x3c)|0)
    ){
      if(forceRefresh===0){
        host.call(
          '47e09b',readLayerDword(state,0x5c),readLayerDword(state,0x60),
          width,height,host.buffer(readLayerDword(state,0x50))
        );
      }
      writeLayerDword(
        state,0x5c,destinationX+(readLayerDword(state,0x38)|0)
      );
      writeLayerDword(
        state,0x60,(centerY-Math.trunc(height/2))+(readLayerDword(state,0x3c)|0)
      );
      host.call(
        '47e251',readLayerDword(state,0x5c),readLayerDword(state,0x60),
        width,height,host.buffer(readLayerDword(state,0x50))
      );
    }

    if(readLayerDword(state,0xc)===0){
      writeLayerDword(state,0x54,readLayerDword(state,0x44));
    }else if(readLayerDword(state,0x54)===0){
      writeLayerDword(state,0x54,host.counter(host.frameStride()));
    }
    const alternatePointer=readLayerDword(state,0x4c);
    const alternate=(
      (state.bytes[0x31]??0xff)<0x28&&alternatePointer!==0
    )?host.buffer(alternatePointer):undefined;
    const x=readLayerDword(state,0x5c),y=readLayerDword(state,0x60);
    const primary=host.buffer(readLayerDword(state,0x44));
    const snapshot=host.buffer(readLayerDword(state,0x50));
    const transformed=host.buffer(readLayerDword(state,0x54));
    if(readLayerDword(state,0x34)===0){
      if((state.bytes[0x32]??0)===0&&alternate===undefined){
        host.call('47e09b',x,y,width,height,snapshot);
        host.call('47d1f1',4,0,0);
        host.call('47e09b',x,y,width,height,primary);
      }else{
        host.call(
          '43030e',x,y,width,height,primary,snapshot,transformed,
          4,state.bytes[0x32]??0,0,alternate,state.bytes[0x33]??0
        );
      }
    }else{
      host.call(
        '430369',x,y,width,height,primary,
        host.buffer(readLayerDword(state,0x48)),snapshot,transformed,
        4,alternate,state.bytes[0x33]??0
      );
    }
    host.call('47eba5',1);
  }
);

/** Original 0x4011F2 clear the three 0xA0-byte layer pointer arrays. */
export const nativeResetResourceLayerPointers=defineNativeFunction(
  {
    address:'0x004011F2',
    name:'FUN_004011f2',
    evidence:'docs/native-main/pseudocode/004011f2.c'
  },
  (state:NativeResourceLayerState):number=>{
    const previous=readLayerDword(state,0x294);
    for(const offset of [0xb4,0x154,500]){
      nativeMemSet(state.bytes.subarray(offset,offset+0xa0),0,0xa0);
    }
    writeLayerDword(state,0x294,0);
    return previous;
  }
);

/**
 * Original 0x401425 remove one pointer from the +0xDFC list. The last live
 * entry is swapped into the removed slot and its old slot is cleared.
 */
export const nativeRemoveResourceLayerPointer=defineNativeFunction(
  {
    address:'0x00401425',
    name:'FUN_00401425',
    evidence:'docs/native-main/pseudocode/00401425.c'
  },
  (
    state:NativeResourceLayerState,pointer:unknown,
    host:NativeHeapFreeHost
  ):0|1=>{
    if(pointer===0||pointer===undefined)return 0;
    let count=state.bytes[0x319]??0;
    for(let index=0;index<count;index++){
      const offset=0xdfc+index*4;
      if(readLayerDword(state,offset)!==(Number(pointer)>>>0))continue;
      nativeFreeHeapAllocation481020(pointer,host);
      count--;
      state.bytes[0x319]=count&0xff;
      writeLayerDword(
        state,offset,readLayerDword(state,0xdfc+count*4)
      );
      writeLayerDword(state,0xdfc+count*4,0);
      return 1;
    }
    return 0;
  }
);

/** Original 0x4016AB full resource-layer reset. */
export const nativeResetResourceLayer=defineNativeFunction(
  {
    address:'0x004016AB',
    name:'FUN_004016ab',
    evidence:'docs/native-main/pseudocode/004016ab.c'
  },
  (state:NativeResourceLayerState,host:NativeHeapFreeHost):void=>{
    nativeResetResourceLayerPointers(state);
    for(const offset of [0x298,0x29c,0x2a0,0xfd0]){
      writeLayerDword(state,offset,0);
    }
    if(state.bytes.length<0x2a5){
      throw new RangeError('Native resource-layer state is truncated');
    }
    state.bytes[0x2a4]=0;
    for(const [offset,length] of [
      [0x31c,0x3a0],[0x6bc,0x3a0],[0xa5c,0x1d0],[0xc2c,0x1d0]
    ] as const){
      nativeMemSet(state.bytes.subarray(offset,offset+length),0,length);
    }
    for(let index=0;index<(state.bytes[0x319]??0);index++){
      nativeRemoveResourceLayerPointer(
        state,readLayerDword(state,0xdfc+index*4),host
      );
    }
    state.bytes[0x319]=0;
  }
);

/**
 * Original 0x401386 allocate one resource layer and append its pointer.
 * The native count cap is 0x75 entries.
 */
export const nativeAllocateResourceLayer=defineNativeFunction(
  {
    address:'0x00401386',
    name:'FUN_00401386',
    evidence:'docs/native-main/pseudocode/00401386.c'
  },
  (
    state:NativeResourceLayerState,size:number,
    host:NativeCrtAllocationHost
  ):unknown=>{
    const count=state.bytes[0x319]??0;
    if(count>=0x75)return 0;
    const previous=nativeSwapHeapState480ff0(0,host);
    const allocation=nativeHeapAllocate480fe0(size,host);
    nativeSwapHeapState480ff0(previous,host);
    writeLayerDword(state,0xdfc+count*4,Number(allocation)>>>0);
    if(allocation===0||allocation===undefined)return 0;
    state.bytes[0x319]=(count+1)&0xff;
    return allocation;
  }
);

/**
 * Original 0x4019A4 append a bounded list of resource-layer positions.
 *
 * Positions are centered by half a row width/height. Existing destination
 * capacity is consumed first; any remaining entries allocate one image-layer
 * buffer each and abort on allocation failure.
 */
export const nativeAppendResourceLayerPositions=defineNativeFunction(
  {
    address:'0x004019A4',
    name:'FUN_004019a4',
    evidence:'docs/native-main/pseudocode/004019a4.c'
  },
  (
    state:NativeResourceLayerState,count:number,positions:Int32Array,
    host:NativeCrtAllocationHost
  ):number=>{
    const existing=state.bytes[0x2a4]??0;
    let requested=count&0xff;
    if(existing+requested>0x74)requested=(0x74-existing)&0xff;
    const width=readLayerDword(state,8)|0;
    const height=readLayerDword(state,0xc)|0;
    const rowBytes=(width*height)>>>0;
    const halfWidth=Math.trunc(width/2);
    const halfHeight=Math.trunc(height/2);
    const capacity=readLayerDword(state,0x29c)|0;
    let processed=0;
    while(
      processed<requested
      &&(readLayerDword(state,0x2a0)|0)+(rowBytes|0)<capacity
    ){
      const slot=(existing+processed)&0xff;
      writeLayerDword(
        state,0x31c+slot*8,(positions[processed*2]??0)-halfWidth
      );
      writeLayerDword(
        state,0x320+slot*8,(positions[processed*2+1]??0)-halfHeight
      );
      writeLayerDword(state,0x6c0+slot*8,0xfffffc18);
      writeLayerDword(state,0x6bc+slot*8,0xfffffc18);
      writeLayerDword(
        state,0xc2c+slot*4,
        (readLayerDword(state,0x298)+readLayerDword(state,0x2a0))>>>0
      );
      processed++;
      writeLayerDword(
        state,0x2a0,readLayerDword(state,0x2a0)+rowBytes
      );
    }
    for(;processed<requested;processed++){
      const slot=(existing+processed)&0xff;
      const allocation=nativeAllocateResourceLayer(
        state,rowBytes,host
      );
      writeLayerDword(state,0xc2c+slot*4,Number(allocation)>>>0);
      if(allocation===0||allocation===undefined)break;
      writeLayerDword(
        state,0x31c+slot*8,(positions[processed*2]??0)-halfWidth
      );
      writeLayerDword(
        state,0x320+slot*8,(positions[processed*2+1]??0)-halfHeight
      );
      writeLayerDword(state,0x6c0+slot*8,0xfffffc18);
      writeLayerDword(state,0x6bc+slot*8,0xfffffc18);
    }
    state.bytes[0x2a4]=(existing+processed)&0xff;
    return processed;
  }
);

/**
 * Original 0x401000 resource-layer header and pointer-table parser.
 *
 * The 0x14-byte header is copied into the layer object, followed by five-dword
 * child records, pixel rows for the first two image layers, and 0x300-byte
 * records for the third. The returned value is the total allocated size.
 */
export const nativeParseResourceLayerHeader=defineNativeFunction(
  {
    address:'0x00401000',
    name:'FUN_00401000',
    evidence:'docs/native-main/pseudocode/00401000.c'
  },
  (
    state:NativeResourceLayerState,source:Uint8Array,sourceBase=0
  ):number=>{
    if(readLayerDword(state,0x294)!==0)return 0;
    if(source.length<0x14){
      throw new RangeError('Native resource-layer source header is truncated');
    }
    nativeMemCopy(state.bytes,source,0x14);
    writeLayerDword(state,0x294,0x14);
    let cursor=0x14;
    const headerCount=state.bytes[0]??0;
    for(let index=0;index<headerCount;index++){
      writeLayerDword(state,0x14+index*4,(sourceBase+cursor)>>>0);
      cursor+=0x14;
    }
    writeLayerDword(state,0x294,cursor);
    const width=readLayerDword(state,8)|0;
    const height=readLayerDword(state,0xc)|0;
    const rowBytes=(width*height)>>>0;
    for(const [countOffset,tableOffset] of [
      [1,0xb4],[2,0x154]
    ] as const){
      const count=state.bytes[countOffset]??0;
      for(let index=0;index<count;index++){
        writeLayerDword(state,tableOffset+index*4,(sourceBase+cursor)>>>0);
        cursor+=rowBytes;
      }
      writeLayerDword(state,0x294,cursor);
    }
    const count=state.bytes[3]??0;
    for(let index=0;index<count;index++){
      writeLayerDword(state,500+index*4,(sourceBase+cursor)>>>0);
      cursor+=0x300;
    }
    writeLayerDword(state,0x294,cursor);
    return cursor>>>0;
  }
);

export interface NativeResourceLayerLoadHost extends NativeE5ContainerHost {
  addressOf(bytes:Uint8Array):number;
  closeContainer(container:NativeE5Container):void;
  reportLoadFailure():void;
}

/**
 * Original 0x4014F8 decoded resource load into a fresh layer object.
 *
 * The layer is reset first, the selected E5 resource is decoded into the
 * supplied destination, the header/pointer tables are parsed, byte +4 is
 * divided by 50, and the allocated byte total is advanced by one image row.
 */
export const nativeLoadResourceLayer=defineNativeFunction(
  {
    address:'0x004014F8',
    name:'FUN_004014f8',
    evidence:'docs/native-main/pseudocode/004014f8.c'
  },
  (
    state:NativeResourceLayerState,resourceName:string,index:number,
    destination:Uint8Array,container:NativeE5Container,
    host:NativeResourceLayerLoadHost
  ):number=>{
    nativeResetResourceLayer(state,{free:()=>{}});
    const address=host.addressOf(destination)>>>0;
    writeLayerDword(state,0x298,address);
    writeLayerDword(state,0x29c,destination.length>>>0);
    if(!nativeOpenE5Container(container,resourceName,host)){
      host.reportLoadFailure();
      return 0;
    }
    const result=nativeReadE5Resource(container,index&0xff);
    if(result.output){
      if(result.output.length>destination.length){
        throw new RangeError('Native resource-layer destination is truncated');
      }
      destination.set(result.output,0);
    }
    writeLayerDword(
      state,0x2a0,readLayerDword(state,0x2a0)+result.outputSize
    );
    host.closeContainer(container);
    nativeParseResourceLayerHeader(state,destination,address);
    writeLayerDword(
      state,4,Math.trunc(readLayerDword(state,4)/0x32)
    );
    writeLayerDword(
      state,0xfd0,
      (readLayerDword(state,0x298)+readLayerDword(state,0x2a0))>>>0
    );
    writeLayerDword(
      state,0x2a0,
      readLayerDword(state,0x2a0)
        +(readLayerDword(state,8)|0)*(readLayerDword(state,0xc)|0)
    );
    return readLayerDword(state,0x2a0);
  }
);

export interface NativeVisibleResourceLayerInput {
  view:{bytes:Uint8Array};
  battleRecords:readonly {bytes:Uint8Array}[];
}

/** Visible target slots selected by 0x401C88 before layer allocation. */
export function nativeVisibleResourceLayerSlots(
  state:NativeResourceLayerState,count:number,slots:ArrayLike<number>,
  input:NativeVisibleResourceLayerInput
):number[]{
  const maximum=count&0xff;
  const positions:number[]=[];
  for(let index=0;index<maximum;index++){
    const slot=slots[index]??0xff;
    if(slot===0xff)break;
    const actor=input.battleRecords[slot];
    if(!actor||actor.bytes.length<8)continue;
    const screen=nativeBattleCellToClient(
      input.view,actor.bytes[6]!|(actor.bytes[7]!<<8)
    );
    const x=screen.x+0x18,y=screen.y+0x18;
    if(
      x<0||x>=nativeDialogDword14(input.view)
      ||y<=0x37||y>=nativeDialogDword18(input.view)+0x38
    )continue;
    positions.push(slot);
    if(
      positions.length+(state.bytes[0x2a4]??0)===0x74
    )break;
  }
  return positions;
}

/**
 * Original 0x401C88 visible-position selection and layer append.
 *
 * Actor coordinates are converted to client pixels, centered by 0x18, and
 * accepted only below the 0x38 top strip and inside the current view width and
 * height. The combined visible/base count is capped at 0x74.
 */
export const nativeAppendVisibleResourceLayers=defineNativeFunction(
  {
    address:'0x00401C88',
    name:'FUN_00401c88',
    evidence:'docs/native-main/pseudocode/00401c88.c'
  },
  (
    state:NativeResourceLayerState,count:number,
    slots:ArrayLike<number>,input:NativeVisibleResourceLayerInput,
    host:NativeCrtAllocationHost
  ):number=>{
    const visible=nativeVisibleResourceLayerSlots(state,count,slots,input);
    const positions=visible.flatMap(slot=>{
      const actor=input.battleRecords[slot]!;
      const screen=nativeBattleCellToClient(
        input.view,actor.bytes[6]!|(actor.bytes[7]!<<8)
      );
      return [screen.x+0x18,screen.y+0x18];
    });
    return nativeAppendResourceLayerPositions(
      state,positions.length/2,Int32Array.from(positions),host
    );
  }
);

/** Original 0x401E3C one-slot visible-layer wrapper. */
export const nativeAppendVisibleResourceLayerSlot=defineNativeFunction(
  {
    address:'0x00401E3C',
    name:'FUN_00401e3c',
    evidence:'docs/native-main/pseudocode/00401e3c.c'
  },
  (
    state:NativeResourceLayerState,slot:number,
    input:NativeVisibleResourceLayerInput,host:NativeCrtAllocationHost
  ):number=>nativeAppendVisibleResourceLayers(
    state,1,Uint8Array.of(slot&0xff),input,host
  )
);

export interface NativeResourceExceptionFrameState {
  handlerDepth:number;
  finalizeFlag:number;
  allocation:unknown;
  exceptionList:unknown;
  previousExceptionList:unknown;
}

export interface NativeResourceExceptionFrameHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x40202D resource exception unwind tail. The native frame depth
 * is set to -1, optional resource finalization runs in native order, and the
 * previous SEH list is restored.
 */
export const nativeUnwindResourceException40202d=defineNativeFunction(
  {
    address:'0x0040202D',name:'FUN_0040202d',
    evidence:'docs/native-main/pseudocode/0040202d.c'
  },
  (
    state:NativeResourceExceptionFrameState,
    host:NativeResourceExceptionFrameHost
  ):void=>{
    state.handlerDepth=-1;
    if(state.finalizeFlag!==0){
      host.call('42c4e0');
      host.call('40208b',state.allocation,0,0);
    }
    state.exceptionList=state.previousExceptionList;
  }
);
