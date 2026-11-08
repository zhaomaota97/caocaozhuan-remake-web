import {defineNativeFunction} from '../registry';

/** Original 0x480580 atexit callback invoker. */
export const nativeInvokeRegisteredExitCallback480580=defineNativeFunction(
  {
    address:'0x00480580',name:'FUN_00480580',
    evidence:'docs/native-main/pseudocode/00480580.c'
  },
  (state:{callback?:()=>void}):1=>{
    state.callback?.();
    return 1;
  }
);

/** Original 0x4805A0 current-drive-letter index from the first path byte. */
export const nativeCurrentDirectoryIndex4805a0=defineNativeFunction(
  {
    address:'0x004805A0',name:'FUN_004805a0',
    evidence:'docs/native-main/pseudocode/004805a0.c'
  },
  (host:{currentDirectory():Uint8Array}):number=>
    (((host.currentDirectory()[0]??0)|0x20)-0x60)|0
);

export interface NativeConditionalTextHost {
  call(address:string,...args:unknown[]):number;
}

/** Original 0x4806BD conditional native text drawing. */
export const nativeConditionalDrawText4806bd=defineNativeFunction(
  {
    address:'0x004806BD',name:'FUN_004806bd',
    evidence:'docs/native-main/pseudocode/004806bd.c'
  },
  (
    enabled:number,bytes:ArrayLike<number>,x:number,flags:number,
    height:number,extra:ArrayLike<number>,host:NativeConditionalTextHost
  ):void=>{
    if(enabled!==0){
      host.call('47e382',bytes,x,flags,height,extra);
    }
  }
);

export interface NativeRuntimeEnvironmentState {
  flags:number;
  environment:Uint8Array;
  firstUnavailable:number;
  selectedIndex:number;
  registeredCallback:unknown;
  heapHandle:unknown;
}

export interface NativeRuntimeEnvironmentHost {
  processOption(option:number):number;
  optionSupported(option:number):number;
  heapCreationOptions():number;
  processOptionValue(option:number):number;
  swapHeapState(value:unknown):unknown;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x48044D CRT runtime-environment probe. The 26 one-byte process
 * options are collected first, then the selected drive-letter index and
 * callback registration complete the native state.
 */
export const nativeInitializeRuntimeEnvironment48044d=defineNativeFunction(
  {
    address:'0x0048044D',name:'FUN_0048044d',
    evidence:
      'docs/native-main/pseudocode/0048044d.c; browser host supplies only ' +
      'OS option probes and the current heap handle'
  },
  (
    state:NativeRuntimeEnvironmentState,
    host:NativeRuntimeEnvironmentHost
  ):0|1=>{
    if(state.environment.length<0x1b){
      throw new RangeError('Native runtime-environment table is truncated');
    }
    state.flags=6;
    if(host.processOption(0)===0){
      host.call('480638');
      state.flags|=0x800;
    }
    if(host.optionSupported(0)!==0)state.flags|=0x400;
    if(host.processOption(1)===0)state.flags|=0x200;
    if(host.heapCreationOptions()!==0)state.flags|=0x1000;
    state.flags|=0x10;
    state.firstUnavailable=0;
    for(let index=1;index<0x1b;index++){
      const value=host.processOptionValue(index);
      if(state.firstUnavailable===0&&value===0){
        state.firstUnavailable=index;
      }
      state.environment[index]=value&0xff;
    }
    state.selectedIndex=host.call('4805a0')&0xff;
    state.environment[0]=state.environment[state.selectedIndex]??0;
    state.heapHandle=host.swapHeapState(
      nativeInvokeRegisteredExitCallback480580
    );
    state.registeredCallback=undefined;
    if(host.call('480612')!==0)state.flags|=0x2000;
    return (state.flags&0xe00)===0xe00?0:1;
  }
);

export interface NativePaletteInitState {
  bytes:Uint8Array;
}

/**
 * Original 0x480638 bitmap palette and text-state initialization. The fixed
 * dword fields preserve their values and call order.
 */
export const nativeInitializeBitmapPalette480638=defineNativeFunction(
  {
    address:'0x00480638',name:'FUN_00480638',
    evidence:'docs/native-main/pseudocode/00480638.c'
  },
  (
    state:NativePaletteInitState,
    host:{call(address:string,...args:unknown[]):number}
  ):void=>{
    if(state.bytes.length<0x40){
      throw new RangeError('Native palette initialization state is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    host.call('47cf49');
    host.call('47d1a5',0x004bcc10,0x004bcc14);
    view.setUint32(0x30,8,true);
    host.call('47fa78',0x004bcc08,0);
    view.setUint32(0x18,0x004bcc08,true);
    view.setUint32(0x1c,0x004bcc0c,true);
    view.setUint32(0x20,0x004bcc10,true);
    view.setUint32(0x24,0x004bcc14,true);
    view.setUint32(0x14,0,true);
    view.setUint32(0x10,0,true);
    host.call('47d1ca',3);
    view.setUint32(0x34,0,true);
    view.setUint32(0x2c,0,true);
    view.setUint32(0x28,0,true);
  }
);

export interface NativeGlyphBitmapHost {
  symbolBitmap(code:number):Uint8Array|undefined;
  setDrawPosition(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4806E4 glyph bitmap selection. Uppercase ASCII uses the fixed
 * 0x48ECF8 table, other symbols use the decoder, and the 16-byte result is
 * always expanded through 0x480788 before drawing.
 */
export const nativeSelectGlyphBitmap4806e4=defineNativeFunction(
  {
    address:'0x004806E4',name:'FUN_004806e4',
    evidence:'docs/native-main/pseudocode/004806e4.c'
  },
  (
    destination:ArrayLike<number>,first:number,packed:number,
    width:number,extra:ArrayLike<number>,state:{enabled:number},
    host:NativeGlyphBitmapHost
  ):void=>{
    const bitmap=new Uint8Array(16);
    const code=packed&0xff;
    const decoded=host.symbolBitmap(packed>>>8);
    let outputSize=packed;
    if(decoded===undefined){
      if(code>0x1f&&code<0x80){
        outputSize=8;
        if(code>=0x20){
          const source=0x0048ecf8+(code-0x20)*0x10;
          const bytes=(host as unknown as {
            memoryAt(pointer:number,size:number):Uint8Array;
          }).memoryAt(source,0x10);
          bitmap.set(bytes.subarray(0,0x10));
        }
      }
    }else{
      bitmap.set(decoded.subarray(0,0x10));
      nativeExpandBitmapBits480788(state.enabled,bitmap,0);
      outputSize=0x10;
    }
    host.call('47d239',0x0048ecf0,0x0048ece8,0x0048ecec);
    nativeConditionalDrawText4806bd(
      state.enabled,destination,first,outputSize,width,bitmap,host
    );
  }
);

/** Original 0x4827DE abort forwarder. */
export const nativeAbortForwarder4827de=defineNativeFunction(
  {
    address:'0x004827DE',name:'_abort',
    evidence:'docs/native-main/pseudocode/004827de.c'
  },
  (host:{abort():never}):never=>host.abort()
);

/** Original 0x48286E no-argument abort-context wrapper. */
export const nativeAbortContext48286e=defineNativeFunction(
  {
    address:'0x0048286E',name:'FUN_0048286e',
    evidence:'docs/native-main/pseudocode/0048286e.c'
  },
  (host:{call(address:string,...args:unknown[]):number}):void=>{
    host.call('482770');
  }
);

/** Original 0x482CC5 local-unwind frame wrapper. */
export const nativeLocalUnwindFrame482cc5=defineNativeFunction(
  {
    address:'0x00482CC5',name:'FUN_00482cc5',
    evidence:'docs/native-main/pseudocode/00482cc5.c'
  },
  (
    state:{bytes:Uint8Array},
    host:{
      localUnwind(frame:NativeUnwindFrameState,targetIndex:number):void;
    }
  ):void=>{
    if(state.bytes.length<0x20){
      throw new RangeError('Native local-unwind wrapper state is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    host.localUnwind(
      {bytes:state.bytes.subarray(view.getUint32(0x18,true))},
      view.getUint32(0x1c,true)
    );
  }
);

/**
 * Original 0x482F70 lead-byte query. The callee return value is preserved;
 * the original Ghidra signature incorrectly declared this wrapper void.
 */
export const nativeInitializeCrtTable482f70=defineNativeFunction(
  {
    address:'0x00482F70',name:'FUN_00482f70',
    evidence:'docs/native-main/pseudocode/00482f70.c'
  },
  (
    value:number,
    host:{call(address:string,...args:unknown[]):number}
  ):number=>host.call('482f90',value>>>0,0,4)
);

/** Original 0x4839B0 -3 CRT cleanup wrapper. */
export const nativeCleanupCrt4839b0=defineNativeFunction(
  {
    address:'0x004839B0',name:'FUN_004839b0',
    evidence:'docs/native-main/pseudocode/004839b0.c'
  },
  (host:{call(address:string,...args:unknown[]):number}):void=>{
    host.call('4834d0',-3);
  }
);

/** Original 0x483BC0 private heap creation. */
export const nativeCreateCrtHeap483bc0=defineNativeFunction(
  {
    address:'0x00483BC0',name:'FUN_00483bc0',
    evidence:'docs/native-main/pseudocode/00483bc0.c'
  },
  (
    state:{heap?:unknown},
    host:{
      createHeap(flags:number,initial:number,maximum:number):unknown;
      initializeHeapTable():boolean;
      destroyHeap(heap:unknown):void;
    }
  ):0|1=>{
    const heap=host.createHeap(1,0x1000,0);
    state.heap=heap;
    if(!heap)return 0;
    if(!host.initializeHeapTable()){
      host.destroyHeap(heap);
      return 0;
    }
    return 1;
  }
);

/** Original 0x483C00 CRT shutdown error dispatch. */
export const nativeCrtShutdownError483c00=defineNativeFunction(
  {
    address:'0x00483C00',name:'FUN_00483c00',
    evidence:'docs/native-main/pseudocode/00483c00.c'
  },
  (
    state:{mode:number;tableMode:number;callback?:()=>void},
    host:{call(address:string,...args:unknown[]):void}
  ):void=>{
    if(state.mode===1||(state.mode===0&&state.tableMode===1)){
      host.call('483c40',0xfc);
      state.callback?.();
      host.call('483c40',0xff);
    }
  }
);

/** Original 0x483E20 readable-memory query. */
export const nativeIsReadable483e20=defineNativeFunction(
  {
    address:'0x00483E20',name:'FUN_00483e20',
    evidence:'docs/native-main/pseudocode/00483e20.c'
  },
  (
    pointer:unknown,size:number,
    host:{isBadReadPointer(pointer:unknown,size:number):boolean}
  ):boolean=>!host.isBadReadPointer(pointer,size)
);

/** Original 0x483E40 writable-memory query. */
export const nativeIsWritable483e40=defineNativeFunction(
  {
    address:'0x00483E40',name:'FUN_00483e40',
    evidence:'docs/native-main/pseudocode/00483e40.c'
  },
  (
    pointer:unknown,size:number,
    host:{isBadWritePointer(pointer:unknown,size:number):boolean}
  ):boolean=>!host.isBadWritePointer(pointer,size)
);

/** Original 0x483E60 executable-address query. */
export const nativeIsExecutable483e60=defineNativeFunction(
  {
    address:'0x00483E60',name:'FUN_00483e60',
    evidence:'docs/native-main/pseudocode/00483e60.c'
  },
  (
    pointer:unknown,
    host:{isBadCodePointer(pointer:unknown):boolean}
  ):boolean=>!host.isBadCodePointer(pointer)
);

/** Original 0x483E80 CRT abort sequence. */
export const nativeAbort483e80=defineNativeFunction(
  {
    address:'0x00483E80',name:'_abort',
    evidence:'docs/native-main/pseudocode/00483e80.c'
  },
  (
    host:{
      call(address:string,...args:unknown[]):void;
      exit(code:number):never;
    }
  ):never=>{
    host.call('483c40',10);
    host.call('484c60',0x16);
    return host.exit(3);
  }
);

/** Original 0x484ED0 RtlUnwind import trampoline. */
export const nativeRtlUnwind484ed0=defineNativeFunction(
  {
    address:'0x00484ED0',name:'RtlUnwind',
    evidence:'docs/native-main/pseudocode/00484ed0.c'
  },
  (
    targetFrame:unknown,targetAddress:unknown,record:unknown,value:unknown,
    host:{rtlUnwindExternal(...args:unknown[]):void}
  ):void=>{
    host.rtlUnwindExternal(targetFrame,targetAddress,record,value);
  }
);

export interface NativeCrtTableEntry {
  id:number;
  value:unknown;
}

/** Original 0x484DE0 bounded CRT table lookup by entry id. */
export const nativeLookupCrtTable484de0=defineNativeFunction(
  {
    address:'0x00484DE0',name:'FUN_00484de0',
    evidence:'docs/native-main/pseudocode/00484de0.c'
  },
  (
    id:number,state:{entries:readonly NativeCrtTableEntry[]}
  ):NativeCrtTableEntry|undefined=>
    state.entries.find(entry=>entry.id===(id|0))
);

/**
 * Original 0x484B60 `_strncpy`. Copy stops at the first NUL and fills every
 * remaining byte in the bounded destination with zero.
 */
export const nativeStringCopy484b60=defineNativeFunction(
  {
    address:'0x00484B60',name:'_strncpy',
    evidence:'docs/native-main/pseudocode/00484b60.c'
  },
  (
    destination:Uint8Array,source:ArrayLike<number>,countValue:number
  ):Uint8Array=>{
    const count=countValue>>>0;
    if(count>destination.length){
      throw new RangeError('Native strncpy destination is truncated');
    }
    let terminated=false;
    for(let index=0;index<count;index++){
      if(!terminated){
        const value=(source[index]??0)&0xff;
        destination[index]=value;
        if(value===0)terminated=true;
      }else{
        destination[index]=0;
      }
    }
    return destination;
  }
);

export interface NativeMessageBoxState {
  module?:unknown;
  messageBox?:((...args:unknown[])=>number)|undefined;
  activeWindow?:(()=>unknown)|undefined;
  lastActivePopup?:((window:unknown)=>unknown)|undefined;
}

/**
 * Original 0x484AD0 lazy user32 MessageBoxA dispatch. The active-window and
 * last-active-popup helpers are optional and are invoked in native order.
 */
export const nativeMessageBoxDispatch484ad0=defineNativeFunction(
  {
    address:'0x00484AD0',name:'FUN_00484ad0',
    evidence:'docs/native-main/pseudocode/00484ad0.c'
  },
  (
    first:unknown,second:unknown,third:unknown,
    state:NativeMessageBoxState,
    host:{
      loadLibrary(name:string):unknown;
      getProcAddress(module:unknown,name:string):unknown;
    }
  ):number=>{
    if(!state.messageBox){
      const module=host.loadLibrary('user32.dll');
      state.module=module;
      if(!module)return 0;
      const messageBox=host.getProcAddress(module,'MessageBoxA');
      if(!messageBox)return 0;
      state.messageBox=messageBox as (...args:unknown[])=>number;
      state.activeWindow=host.getProcAddress(
        module,'GetActiveWindow'
      ) as (()=>unknown)|undefined;
      state.lastActivePopup=host.getProcAddress(
        module,'GetLastActivePopup'
      ) as ((window:unknown)=>unknown)|undefined;
    }
    let owner:unknown=0;
    if(state.activeWindow)owner=state.activeWindow();
    if(owner!==0&&state.lastActivePopup){
      owner=state.lastActivePopup(owner);
    }
    return state.messageBox!(owner,first,second,third)|0;
  }
);

/** Original 0x482670 C++ unwind-table callback dispatch. */
export const nativeUnwindCallback482670=defineNativeFunction(
  {
    address:'0x00482670',name:'FUN_00482670',
    evidence:'docs/native-main/pseudocode/00482670.c'
  },
  (
    state:{callback?:()=>void;argument?:unknown}|undefined,
    host:{indirectJump(callback:()=>void,argument:unknown):void}
  ):void=>{
    if(state?.callback)host.indirectJump(state.callback,state.argument);
  }
);

/** Original 0x4826F0 relative throw-info address calculation. */
export const nativeRelativeThrowInfo4826f0=defineNativeFunction(
  {
    address:'0x004826F0',name:'FUN_004826f0',
    evidence:'docs/native-main/pseudocode/004826f0.c'
  },
  (
    base:number,info:readonly number[],
    host:{readI32(pointer:number):number}
  ):number=>{
    let result=(base+(info[0]??0))|0;
    const indirect=info[1]??-1;
    if(indirect>=0){
      result=(
        result+host.readI32((base+indirect)|0)+(info[2]??0)+indirect
      )|0;
    }
    return result;
  }
);

/** Original 0x482720 CallSettingFrame notify trampoline. */
export const nativeCallSettingFrame482720=defineNativeFunction(
  {
    address:'0x00482720',name:'__CallSettingFrame@12',
    evidence:
      'docs/native-main/pseudocode/00482720.c; browser host executes only ' +
      'the platform notification trampoline'
  },
  (
    first:unknown,second:unknown,flags:number,
    host:{callSettingFrame(first:unknown,second:unknown,flags:number):unknown}
  ):unknown=>host.callSettingFrame(first,second,flags)
);

/** Original 0x482770 terminate callback wrapper. */
export const nativeTerminateHandler482770=defineNativeFunction(
  {
    address:'0x00482770',name:'FUN_00482770',
    evidence:'docs/native-main/pseudocode/00482770.c'
  },
  (
    state:{callback?:()=>void},
    host:{abort():never}
  ):never=>{
    state.callback?.();
    return host.abort();
  }
);

/** Original 0x482800 unexpected-exception callback wrapper. */
export const nativeUnexpectedHandler482800=defineNativeFunction(
  {
    address:'0x00482800',name:'FUN_00482800',
    evidence:'docs/native-main/pseudocode/00482800.c'
  },
  (
    state:{callback?:()=>void},
    host:{
      call(address:string,...args:unknown[]):number;
      abort():never;
    }
  ):never=>{
    state.callback?.();
    host.call('48286e');
    return host.abort();
  }
);

/** Original 0x482F90 locale character-type query. */
export const nativeLocaleType482f90=defineNativeFunction(
  {
    address:'0x00482F90',name:'FUN_00482f90',
    evidence:'docs/native-main/pseudocode/00482f90.c'
  },
  (
    codeValue:number,flagsValue:number,maskValue:number,
    state:{attributes:Uint8Array;c1:Uint16Array}
  ):0|1=>{
    const code=codeValue&0xff;
    const flags=flagsValue>>>0;
    const mask=maskValue&0xff;
    if(((state.attributes[code+1]??0)&mask)!==0)return 1;
    if(flags===0)return 0;
    return ((state.c1[code]??0)&flags)!==0?1:0;
  }
);

/** Original 0x4836E0 code-page selection. */
export const nativeSelectCodePage4836e0=defineNativeFunction(
  {
    address:'0x004836E0',name:'FUN_004836e0',
    evidence:'docs/native-main/pseudocode/004836e0.c'
  },
  (
    value:number,state:{explicit:number;current:number},
    host:{oemCodePage():number;ansiCodePage():number}
  ):number=>{
    if(value===-2){
      state.explicit=1;
      return host.oemCodePage()|0;
    }
    if(value===-3){
      state.explicit=1;
      return host.ansiCodePage()|0;
    }
    const useCurrent=value===-4;
    state.explicit=useCurrent?1:0;
    return useCurrent?state.current|0:value|0;
  }
);

/** Original 0x483730 four-entry code-page to locale-id mapping. */
export const nativeMapCodePage483730=defineNativeFunction(
  {
    address:'0x00483730',name:'FUN_00483730',
    evidence:'docs/native-main/pseudocode/00483730.c'
  },
  (codePage:number):number=>{
    switch(codePage){
      case 0x3a4:return 0x411;
      case 0x3a8:return 0x804;
      case 0x3b5:return 0x412;
      case 0x3b6:return 0x404;
      default:return 0;
    }
  }
);

/** Original 0x483790 locale table reset. */
export const nativeResetLocaleTables483790=defineNativeFunction(
  {
    address:'0x00483790',name:'FUN_00483790',
    evidence:'docs/native-main/pseudocode/00483790.c'
  },
  (
    state:{
      bytes:Uint8Array;
      fields:{
        cff0:number;d884:number;cff4:number;
        cff8:number;cffc:number;d000:number;
      };
    }
  ):void=>{
    if(state.bytes.length<0x101){
      throw new RangeError('Native locale reset state is truncated');
    }
    state.bytes.fill(0,0,0x101);
    state.fields={cff0:0,d884:0,cff4:0,cff8:0,cffc:0,d000:0};
  }
);

export interface NativeExceptionRecord {
  code:number;
  flags:number;
  numberParameters:number;
  information:readonly number[];
}

export interface NativeExceptionHandlerFrame {
  tableRecord:unknown;
  registration:number;
  dispatcher:unknown;
  extra:unknown;
  callback:()=>number;
  abnormal:number;
}

/**
 * Original 0x480D10 SEH dispatcher bridge. The handler callback receives the
 * exception code and the native stack context; the wrapper always returns
 * zero after restoring the captured exception-list state.
 */
export const nativeDispatchSeh480d10=defineNativeFunction(
  {
    address:'0x00480D10',name:'FUN_00480d10',
    evidence:
      'docs/native-main/pseudocode/00480d10.c; captured exception-list ' +
      'frame is supplied by the platform host'
  },
  (
    record:NativeExceptionRecord,second:unknown,third:unknown,fourth:unknown,
    fifth:unknown,sixth:unknown,seventh:unknown,
    host:{
      dispatchException(code:number,context:unknown):number;
      restoreExceptionList():void;
    }
  ):0=>{
    host.dispatchException(record.code,{
      record,second,third,fourth,fifth,sixth,seventh
    });
    host.restoreExceptionList();
    return 0;
  }
);

/**
 * Original 0x480DE0 exception-handler frame update. Nested unwind bits set
 * the abnormal flag immediately; otherwise the C++ dispatcher and conditional
 * RtlUnwind run before the frame callback result is returned.
 */
export const nativeDispatchExceptionFrame480de0=defineNativeFunction(
  {
    address:'0x00480DE0',name:'FUN_00480de0',
    evidence:
      'docs/native-main/pseudocode/00480de0.c; captured exception-list ' +
      'and indirect callback are explicit platform adapters'
  },
  (
    record:NativeExceptionRecord,frame:NativeExceptionHandlerFrame,
    dispatcher:unknown,
    host:{
      call(address:string,...args:unknown[]):number;
      rtlUnwind(frame:NativeExceptionHandlerFrame,record:NativeExceptionRecord):void;
    }
  ):number=>{
    if((record.flags&0x66)!==0){
      frame.abnormal=1;
      return 1;
    }
    host.call(
      '481d20',record,frame.registration,dispatcher,0,
      frame.tableRecord,frame.dispatcher,frame.extra,1
    );
    if(frame.abnormal===0)host.rtlUnwind(frame,record);
    return frame.callback()|0;
  }
);

export interface NativeExceptionTableEntry {
  tryStart:number;
  tryEnd:number;
  data?:unknown;
}

/**
 * Original 0x480E70 reverse exception-table search. The descending scan
 * counts matching regions and returns the first entry below the requested
 * level while writing the inclusive index bounds.
 */
export const nativeFindExceptionRegion480e70=defineNativeFunction(
  {
    address:'0x00480E70',name:'FUN_00480e70',
    evidence:'docs/native-main/pseudocode/00480e70.c'
  },
  (
    state:{entries:readonly NativeExceptionTableEntry[]},
    level:number,pc:number,output:{start:number;end:number}
  ):NativeExceptionTableEntry|undefined=>{
    let index=state.entries.length;
    let end=index;
    let previous=index;
    while(level>=0){
      if(index===0){
        throw new Error('Native exception-table scan underflow');
      }
      index--;
      const entry=state.entries[index];
      if(!entry)throw new RangeError(`Missing exception-table entry ${index}`);
      if(
        (entry.tryStart<pc&&pc<=entry.tryEnd)
        ||index===0
      ){
        level--;
        previous=end;
        end=index;
      }
    }
    const start=index+1;
    output.start=start;
    output.end=previous;
    if(state.entries.length<previous||previous<start){
      throw new Error('Native exception-table bounds are invalid');
    }
    return state.entries[start];
  }
);

export interface NativeCppDispatcherTable {
  signature:number;
  field1:number;
  field3:number;
  field4?:unknown;
}

/**
 * Original 0x481D20 C++ exception dispatcher entry.
 */
export const nativeCppExceptionDispatch481d20=defineNativeFunction(
  {
    address:'0x00481D20',name:'FUN_00481d20',
    evidence:
      'docs/native-main/pseudocode/00481d20.c; captured handler callbacks ' +
      'are supplied by the platform host'
  },
  (
    record:NativeExceptionRecord,registration:unknown,dispatcher:unknown,
    context:unknown,table:NativeCppDispatcherTable,extra:unknown,
    frame:unknown,flag:number,
    host:{
      call(address:string,...args:unknown[]):number;
      readFunction(pointer:number):((...args:unknown[])=>number)|undefined;
    }
  ):number=>{
    if(table.signature!==0x19930520){
      throw new Error('Native C++ dispatcher signature is invalid');
    }
    if((record.flags&0x66)===0){
      if(table.field3!==0){
        if(
          record.code===0xe06d7363
          &&record.information[0]!>0x19930520
        ){
          const callback=host.readFunction(
            (record.information[2]!+8)>>>0
          );
          if(callback){
            return callback(
              record,registration,dispatcher,context,table,extra,frame,flag
            )|0;
          }
        }
        host.call(
          '481df0',record,registration,dispatcher,context,table,flag,frame,extra
        );
      }
    }else if(table.field1!==0&&extra===undefined){
      host.call('482170',registration,context,table,-1);
      return 1;
    }
    return 1;
  }
);

/**
 * Original 0x481330 byte-string comparison. The return is zero for equality,
 * otherwise the unsigned first-byte comparison as -1 or 1.
 */
export const nativeCompareStrings481330=defineNativeFunction(
  {
    address:'0x00481330',name:'fcn.00481330',
    evidence:'checked against original disassembly at 0x00481330'
  },
  (left:ArrayLike<number>,right:ArrayLike<number>):-1|0|1=>{
    for(let index=0;;index++){
      const a=(left[index]??0)&0xff;
      const b=(right[index]??0)&0xff;
      if(a!==b)return a<b?-1:1;
      if(a===0)return 0;
    }
  }
);

/** Original 0x482230 fatal C++ exception check. */
export const nativeFatalCppException482230=defineNativeFunction(
  {
    address:'0x00482230',name:'fcn.00482230',
    evidence:'checked against original disassembly at 0x00482230'
  },
  (
    record:NativeExceptionRecord,
    host:{call(address:string,...args:unknown[]):number}
  ):0=>{
    if(record.code===0xe06d7363)host.call('482770');
    return 0;
  }
);

/** Original 0x482430 specific C++ exception record predicate. */
export const nativeIsCppException482430=defineNativeFunction(
  {
    address:'0x00482430',name:'fcn.00482430',
    evidence:'checked against original disassembly at 0x00482430'
  },
  (record:NativeExceptionRecord):0|1=>(
    record.code===0xe06d7363
    &&record.numberParameters===3
    &&record.information[0]===0x19930520
    &&record.information[2]===0
  )?1:0
);

export interface NativeRuntimeTableEntry {
  /** Native table +0, the exception code searched by 0x482F20. */
  exceptionCode:number;
  /** Native table +4, the runtime event id. */
  id:number;
  /** Native table +8, the current handler value. */
  value:unknown;
}

/** Original 0x482F20 runtime table lookup by exception code. */
export const nativeFindRuntimeTableEntry482f20=defineNativeFunction(
  {
    address:'0x00482F20',name:'fcn.00482f20',
    evidence:'checked against original disassembly at 0x00482f20'
  },
  (
    exceptionCode:number,state:{entries:readonly NativeRuntimeTableEntry[]}
  ):NativeRuntimeTableEntry|undefined=>
    state.entries.find(entry=>entry.exceptionCode===(exceptionCode>>>0))
);

export interface NativeTrapTable {
  count:number;
  entries:readonly {
    nextIndex:number;
    callback?:()=>void;
  }[];
}

/** Original 0x482170 trapped-frame unwind. */
export const nativeUnwindTrapFrames482170=defineNativeFunction(
  {
    address:'0x00482170',name:'FUN_00482170',
    evidence:'docs/native-main/pseudocode/00482170.c'
  },
  (
    state:{frameIndex:number},_second:unknown,table:NativeTrapTable,
    stopIndex:number,
    host:{
      callSettingFrame(callback:()=>void,state:unknown,flags:number):unknown;
    }
  ):void=>{
    let index=state.frameIndex|0;
    while(index!==stopIndex){
      if(index<0||index>=table.count){
        throw new RangeError('Native trap frame index is out of range');
      }
      const entry=table.entries[index];
      if(!entry)throw new RangeError(`Missing native trap frame ${index}`);
      if(entry.callback){
        host.callSettingFrame(entry.callback,state,0x103);
      }
      index=entry.nextIndex|0;
    }
    state.frameIndex=index;
  }
);

/** Original 0x482250 transfer one matched C++ exception into a target frame. */
export const nativeTransferExceptionFrame482250=defineNativeFunction(
  {
    address:'0x00482250',name:'FUN_00482250',
    evidence:
      'docs/native-main/pseudocode/00482250.c; captured indirect transfer ' +
      'is supplied by the platform host'
  },
  (
    record:NativeExceptionRecord,state:{frameIndex:number},
    context:unknown,dispatcher:unknown,table:NativeTrapTable,
    handler:{offset?:number}|undefined,target:unknown,
    entry:{start:number;end:number},extra:unknown,frame:unknown,
    host:{
      call(address:string,...args:unknown[]):number;
      indirectJump(target:unknown,argument:unknown):void;
    }
  ):void=>{
    if(target!==undefined&&target!==null){
      host.call('482460',record,state,handler,target);
    }
    host.call('480be0',frame??state,record);
    host.call('482170',state,dispatcher,table,entry.start);
    state.frameIndex=(entry.end+1)|0;
    const transfer=host.call(
      '4822e0',record,state,context,table,
      handler?.offset??0,extra,0x100
    );
    if(transfer!==0)host.indirectJump(transfer,undefined);
  }
);

/** Original 0x4822E0 handler call with exception-state save/restore. */
export const nativeCallExceptionHandler4822e0=defineNativeFunction(
  {
    address:'0x004822E0',name:'FUN_004822e0',
    evidence:
      'docs/native-main/pseudocode/004822e0.c; captured exception-list ' +
      'state is supplied by the platform host'
  },
  (
    record:NativeExceptionRecord,second:unknown,third:unknown,fourth:unknown,
    fifth:unknown,sixth:number,seventh:number,
    host:{
      call(address:string,...args:unknown[]):number;
      setCurrentException(record:NativeExceptionRecord,context:unknown):void;
    }
  ):number=>{
    host.setCurrentException(record,third);
    const result=host.call(
      '480c80',second,fourth,fifth,sixth,seventh
    );
    host.call('4823ca');
    return result|0;
  }
);

/** Original 0x4823CA captured-register exception cleanup. */
export const nativeExceptionCleanup4823ca=defineNativeFunction(
  {
    address:'0x004823CA',name:'FUN_004823ca',
    evidence:
      'docs/native-main/pseudocode/004823ca.c; captured EBX/EBP/ESI/EDI ' +
      'registers are explicit platform inputs'
  },
  (
    state:{
      exceptionCode:number;
      numberParameters:number;
      information0:number;
      ebx:number;
    },
    host:{
      abnormalTermination():number;
      call(address:string,...args:unknown[]):number;
    }
  ):void=>{
    if(
      (state.exceptionCode|0)===-0x1f928c9d
      &&state.numberParameters===3
      &&state.information0===0x19930520
      &&state.ebx!==0
    ){
      host.abnormalTermination();
      host.call('482670',state);
    }
  }
);

/**
 * Original 0x480788 two-pixel bitmap expansion. Mode zero doubles adjacent
 * bytes into their packed components; nonzero mode writes `value*3` to each
 * of sixteen bytes.
 */
export const nativeExpandBitmapBits480788=defineNativeFunction(
  {
    address:'0x00480788',name:'FUN_00480788',
    evidence:'docs/native-main/pseudocode/00480788.c'
  },
  (enabled:number,bytes:Uint8Array,mode:number):void=>{
    if(enabled!==1)return;
    if(bytes.length<0x10){
      throw new RangeError('Native bitmap expansion buffer is truncated');
    }
    if(mode===0){
      for(let index=0;index<0x10;index+=2){
        const first=bytes[index]!;
        const second=bytes[index+1]!;
        const value=(first*0x100+second)*2;
        bytes[index]=((value>>>8)|first)&0xff;
        bytes[index+1]=(second|value)&0xff;
      }
    }else{
      for(let index=0;index<0x10;index++){
        bytes[index]=((bytes[index]!<<1)|bytes[index]!)&0xff;
      }
    }
  }
);

export interface NativeUnrecoveredJumpHost {
  indirectCall(target:unknown,argument?:unknown):void;
  restoreExceptionList():void;
}

/** Original 0x480B90 unrecovered cleanup jump table. */
export const nativeIndirectCleanupJump480b90=defineNativeFunction(
  {
    address:'0x00480B90',name:'FUN_00480b90',
    evidence:
      'docs/native-main/pseudocode/00480b90.c; the captured cleanup target ' +
      'is an explicit platform input'
  },
  (target:unknown,host:NativeUnrecoveredJumpHost):void=>{
    host.restoreExceptionList();
    host.indirectCall(target);
  }
);

/** Original 0x480BD0 locked indirect jump wrapper. */
export const nativeLockedIndirectJump480bd0=defineNativeFunction(
  {
    address:'0x00480BD0',name:'FUN_00480bd0',
    evidence:
      'docs/native-main/pseudocode/00480bd0.c; the captured cleanup target ' +
      'is an explicit platform input'
  },
  (
    argument:unknown,target:unknown,host:NativeUnrecoveredJumpHost
  ):void=>{
    host.indirectCall(target,argument);
  }
);

export interface NativeExceptionRecordState {
  exceptionFlags:number;
}

export interface NativeRtlUnwindHost {
  rtlUnwind(
    targetFrame:unknown,targetAddress:number,
    exceptionRecord:NativeExceptionRecordState|undefined,returnValue:number
  ):void;
  restoreExceptionList():void;
}

/**
 * Original 0x480BE0 RtlUnwind wrapper. Exception bit 2 is cleared after the
 * unwind and the previous exception list is restored.
 */
export const nativeRtlUnwind480be0=defineNativeFunction(
  {
    address:'0x00480BE0',name:'FUN_00480be0',
    evidence:'docs/native-main/pseudocode/00480be0.c'
  },
  (
    targetFrame:unknown,record:NativeExceptionRecordState,
    host:NativeRtlUnwindHost
  ):void=>{
    host.rtlUnwind(targetFrame,0x00480c0c,record,0);
    record.exceptionFlags&=~2;
    host.restoreExceptionList();
  }
);

/** Original 0x480EF0 global unwind. */
export const nativeGlobalUnwind480ef0=defineNativeFunction(
  {
    address:'0x00480EF0',name:'__global_unwind2',
    evidence:'docs/native-main/pseudocode/00480ef0.c'
  },
  (targetFrame:unknown,host:Pick<NativeRtlUnwindHost,'rtlUnwind'>):void=>{
    host.rtlUnwind(targetFrame,0x00480f08,undefined,0);
  }
);

export interface NativeNlgNotifyState {
  /** DAT_0048F308. */
  target:number;
  /** DAT_0048F304. */
  opAddress:number;
  /** DAT_0048F30C. */
  frame:number;
}

/** Original 0x480FBD NLG notification using captured EAX/EBP. */
export const nativeNlgNotify480fbd=defineNativeFunction(
  {
    address:'0x00480FBD',name:'__NLG_Notify1',
    evidence:
      'docs/native-main/pseudocode/00480fbd.c; EAX/EBP captures are explicit'
  },
  (
    state:NativeNlgNotifyState,param:number,
    captured:{eax:number;ebp:number}
  ):void=>{
    state.target=param|0;
    state.opAddress=captured.eax|0;
    state.frame=captured.ebp|0;
  }
);

/** Original 0x480FC6 NLG notification from the captured EBP frame. */
export const nativeNlgNotify480fc6=defineNativeFunction(
  {
    address:'0x00480FC6',name:'FUN_00480fc6',
    evidence:
      'docs/native-main/pseudocode/00480fc6.c; EAX/EBP captures are explicit'
  },
  (
    state:NativeNlgNotifyState,
    captured:{eax:number;ebp:number;frameTarget:number}
  ):void=>{
    state.target=captured.frameTarget|0;
    state.opAddress=captured.eax|0;
    state.frame=captured.ebp|0;
  }
);

/** Original 0x481030 RaiseException wrapper. */
export const nativeRaiseException481030=defineNativeFunction(
  {
    address:'0x00481030',name:'FUN_00481030',
    evidence:'docs/native-main/pseudocode/00481030.c'
  },
  (
    parameter1:unknown,parameter2:unknown,
    host:{
      raiseException(
        code:number,flags:number,args:unknown[]
      ):void;
    },
    captured:{code:number;flags:number}
  ):void=>{
    host.raiseException(
      captured.code,captured.flags,[parameter1,parameter2]
    );
  }
);

/** Original 0x481600 process-exit callback and two table destructors. */
export const nativeRunExitCallbacks481600=defineNativeFunction(
  {
    address:'0x00481600',name:'FUN_00481600',
    evidence:'docs/native-main/pseudocode/00481600.c'
  },
  (
    state:{callback?:()=>void},
    host:{call(address:string,...args:unknown[]):number}
  ):void=>{
    state.callback?.();
    host.call('481720',0x0048b120,0x0048b12c);
    host.call('481720',0x0048b000,0x0048b11c);
  }
);

/** Original 0x481650 CRT exit wrapper. */
export const nativeExit481650=defineNativeFunction(
  {
    address:'0x00481650',name:'__exit',
    evidence:'docs/native-main/pseudocode/00481650.c'
  },
  (code:number,host:{exit(code:number,quick:number,cleanup:number):never}):
    never=>host.exit(code|0,1,0)
);

export interface NativeUnwindFrameState {
  bytes:Uint8Array;
}

export interface NativeLocalUnwindHost {
  memoryAt(pointer:number,size:number):Uint8Array;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x480F32 local exception unwind. The frame words at +8/+0C select
 * the unwind table and chain index. Each entry advances the chain before its
 * cleanup callback runs only when entry +4 is zero.
 */
export const nativeLocalUnwind480f32=defineNativeFunction(
  {
    address:'0x00480F32',name:'__local_unwind2',
    evidence:'docs/native-main/pseudocode/00480f32.c'
  },
  (
    frame:NativeUnwindFrameState,targetIndex:number,
    host:NativeLocalUnwindHost
  ):void=>{
    if(frame.bytes.length<0x10){
      throw new RangeError('Native local-unwind frame is truncated');
    }
    const data=new DataView(
      frame.bytes.buffer,frame.bytes.byteOffset,frame.bytes.byteLength
    );
    while(true){
      const table=data.getUint32(8,true);
      const index=data.getUint32(0x0c,true);
      if(index===0xffffffff||index===(targetIndex>>>0))break;
      const entry=host.memoryAt((table+index*0x0c)>>>0,0x0c);
      const view=new DataView(
        entry.buffer,entry.byteOffset,entry.byteLength
      );
      data.setUint32(0x0c,view.getUint32(0,true),true);
      if(view.getUint32(4,true)===0){
        host.call('480fc6');
        host.call(`0x${view.getUint32(8,true).toString(16).padStart(8,'0')}`);
      }
    }
  }
);

/** Original 0x480F9A abnormal-termination query from the active EH frame. */
export const nativeAbnormalTermination480f9a=defineNativeFunction(
  {
    address:'0x00480F9A',name:'__abnormal_termination',
    evidence:
      'docs/native-main/pseudocode/00480f9a.c; ExceptionList query is an ' +
      'explicit platform input'
  },
  (host:{abnormalTermination():number}):number=>
    host.abnormalTermination()|0
);

/**
 * Original 0x480C40 exception dispatcher wrapper with the implicit incoming
 * EAX value captured explicitly.
 */
export const nativeDispatchException480c40=defineNativeFunction(
  {
    address:'0x00480C40',name:'FUN_00480c40',
    evidence:
      'docs/native-main/pseudocode/00480c40.c; implicit EAX is an explicit ' +
      'capture input'
  },
  (
    record:unknown,registration:unknown,dispatcher:unknown,context:unknown,
    capturedEax:unknown,
    host:{call(address:string,...args:unknown[]):number}
  ):number=>host.call(
    '481d20',record,registration,dispatcher,context,capturedEax,
    undefined,undefined,0
  )
);

/** Original 0x480C80 Win32 call-settings-frame wrapper. */
export const nativeCallSettingFrame480c80=defineNativeFunction(
  {
    address:'0x00480C80',name:'FUN_00480c80',
    evidence:'docs/native-main/pseudocode/00480c80.c'
  },
  (
    first:unknown,second:unknown,frame:unknown,base:number,layer:number,
    host:{
      enterExceptionFrame(
        first:unknown,second:unknown,frame:unknown,base:number,
        layer:number,handler:number
      ):number;
    }
  ):number=>host.enterExceptionFrame(
    first,second,frame,base,layer,0x00480ce0
  )
);

/** Original 0x480CE0 nested exception continuation. */
export const nativeExceptionContinue480ce0=defineNativeFunction(
  {
    address:'0x00480CE0',name:'FUN_00480ce0',
    evidence:'docs/native-main/pseudocode/00480ce0.c'
  },
  (
    record:unknown,state:{bytes:Uint8Array},dispatcher:unknown,
    host:{call(address:string,...args:unknown[]):number}
  ):number=>{
    if(state.bytes.length<0x18){
      throw new RangeError('Native exception-state frame is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    return host.call(
      '481d20',record,view.getUint32(0x0c,true),dispatcher,0,
      view.getUint32(8,true),view.getUint32(0x10,true),state,0
    );
  }
);

/** Original 0x481980 CRT error-message exit. */
export const nativeAmsgExit481980=defineNativeFunction(
  {
    address:'0x00481980',name:'__amsg_exit',
    evidence:'docs/native-main/pseudocode/00481980.c'
  },
  (
    message:number,state:{useTable:number},
    host:{
      call(address:string,...args:unknown[]):void;
      exit(code:number):never;
    }
  ):never=>{
    if(state.useTable===1)host.call('483c00');
    host.call('483c40',message);
    return host.exit(0xff);
  }
);

/** Original 0x4819B0 CRT error-message process exit. */
export const nativeAmsgExit4819b0=defineNativeFunction(
  {
    address:'0x004819B0',name:'FUN_004819b0',
    evidence:'docs/native-main/pseudocode/004819b0.c'
  },
  (
    message:unknown,state:{useTable:number},
    host:{
      call(address:string,...args:unknown[]):void;
      exitProcess(code:number):never;
    }
  ):never=>{
    if(state.useTable===1)host.call('483c00');
    host.call('483c40',message);
    return host.exitProcess(0xff);
  }
);
