import {defineNativeFunction} from '../registry';
import {
  nativeRequestProcessExit,type NativeProcessExitState
} from './gdiWrappers';
import {nativeRepeatCallback} from './gdiWrappers';
import {
  nativeConstantZero48061d,nativeNoop47f96b
} from './miscNativeFunctions';
import {nativeCopyColumnLabel} from './modalDialog';
import {
  nativeFormatTextVarargs,nativeParseFieldWidth,
  nativeParseLeadingFraction,nativeParseLengthModifier,
  nativeParsePrintfFlags,nativeWriteOptionalCharacter,
  nativeWritePaddedText,type NativeFormatArgument,
  type NativeTextCursor
} from './textFormat';
import {
  nativeInitializeGraphicsSurface,type NativeGraphicsSurfaceState
} from './windowSurfaceState';
import type {NativeSurfaceDrawState} from './windowDrawingState';
import {
  nativeCleanupWindowGraphics,type NativeGraphicsCleanupHost,
  type NativeGraphicsCleanupState
} from './windowMessages';
import type {NativeSurfaceInitializeHost} from './windowSurfaceState';

/** Original 0x480422 CRT sprintf entry over the native formatter. */
export const nativeCrtSprintf=defineNativeFunction(
  {
    address:'0x00480422',
    name:'FUN_00480422',
    evidence:'docs/native-main/pseudocode/00480422.c'
  },
  (
    destination:Uint8Array,format:Uint8Array,
    args:readonly NativeFormatArgument[]=[]
  ):Uint8Array=>{
    const value=nativeFormatTextVarargs(format,args);
    if(value.length+1>destination.length){
      throw new RangeError('Native sprintf destination is truncated');
    }
    destination.set(value,0);
    destination[value.length]=0;
    return destination;
  }
);

export interface NativeCrtAllocationHost {
  allocate(size:number):unknown;
  swapHeapState(value:unknown):unknown;
}

/** Original 0x480FE0 CRT heap allocation wrapper. */
export const nativeHeapAllocate480fe0=defineNativeFunction(
  {
    address:'0x00480FE0',
    name:'FUN_00480fe0',
    evidence:'docs/native-main/pseudocode/00480fe0.c'
  },
  (size:number,host:NativeCrtAllocationHost):unknown=>host.allocate(size>>>0)
);

/** Original 0x480FF0 process-global heap-state swap. */
export const nativeSwapHeapState480ff0=defineNativeFunction(
  {
    address:'0x00480FF0',
    name:'FUN_00480ff0',
    evidence:'docs/native-main/pseudocode/00480ff0.c'
  },
  (value:unknown,host:NativeCrtAllocationHost):unknown=>
    host.swapHeapState(value)
);

/**
 * Visual Studio 1998 `_memset`. The optimized dword path is behaviorally
 * equivalent to filling the requested byte range; the destination pointer is
 * returned by the native function.
 */
export const nativeMemSet=defineNativeFunction(
  {
    address:'0x00480B30',
    name:'_memset',
    evidence:'docs/native-main/pseudocode/00480b30.c'
  },
  (destination:Uint8Array,value:number,size:number):Uint8Array=>{
    const count=size>>>0;
    if(count>destination.length){
      throw new RangeError('Native memset destination is truncated');
    }
    destination.fill(value&0xff,0,count);
    return destination;
  }
);

/**
 * Visual Studio 1998 `memcpy`. Overlap is handled as if the source were
 * copied through a temporary, matching TypedArray.set semantics.
 */
export const nativeMemCopy=defineNativeFunction(
  {
    address:'0x004807F0',
    name:'FUN_004807f0',
    evidence:'docs/native-main/pseudocode/004807f0.c'
  },
  (
    destination:Uint8Array,source:Uint8Array,size:number
  ):Uint8Array=>{
    const count=size>>>0;
    if(count>source.length||count>destination.length){
      throw new RangeError('Native memcpy range is truncated');
    }
    destination.set(source.subarray(0,count),0);
    return destination;
  }
);

/**
 * Original 0x4819E0 CRT memmove. The optimized forward/reverse dword paths
 * preserve the same overlapping-copy result as the typed-array temporary.
 */
export const nativeCrtMemMove4819e0=defineNativeFunction(
  {
    address:'0x004819E0',name:'FUN_004819e0',
    evidence:'docs/native-main/pseudocode/004819e0.c'
  },
  (
    destination:Uint8Array,source:Uint8Array,size:number
  ):Uint8Array=>{
    const count=size>>>0;
    if(count>source.length||count>destination.length){
      throw new RangeError('Native memmove range is truncated');
    }
    destination.set(source.subarray(0,count),0);
    return destination;
  }
);

/** Original 0x4811A0 CRT strcat. */
export const nativeCrtStrcat=defineNativeFunction(
  {
    address:'0x004811A0',
    name:'FUN_004811a0',
    evidence:'docs/native-main/pseudocode/004811a0.c'
  },
  (destination:Uint8Array,source:Uint8Array):Uint8Array=>{
    const destinationEnd=destination.indexOf(0);
    const sourceEnd=source.indexOf(0);
    if(destinationEnd<0||sourceEnd<0){
      throw new RangeError('Native strcat input is not NUL-terminated');
    }
    if(destinationEnd+sourceEnd+1>destination.length){
      throw new RangeError('Native strcat destination is truncated');
    }
    destination.set(source.subarray(0,sourceEnd),destinationEnd);
    destination[destinationEnd+sourceEnd]=0;
    return destination;
  }
);

/** Original 0x4813C0 CRT strlen. */
export const nativeCrtStrlen=defineNativeFunction(
  {
    address:'0x004813C0',
    name:'_strlen',
    evidence:'docs/native-main/pseudocode/004813c0.c'
  },
  (source:Uint8Array):number=>{
    const end=source.indexOf(0);
    return end<0?source.length:end;
  }
);

export interface NativeStrcmpiHost {
  localeActive:boolean;
  toUpper(value:number):number;
}

function asciiUpper(value:number):number{
  const byte=value&0xff;
  return byte>=0x61&&byte<=0x7a?byte-0x20:byte;
}

/** Original 0x481750 `__strcmpi` with C-locale and DLL-locale branches. */
export const nativeCrtStrcmpi=defineNativeFunction(
  {
    address:'0x00481750',
    name:'__strcmpi',
    evidence:'docs/native-main/pseudocode/00481750.c'
  },
  (first:Uint8Array,second:Uint8Array,host:NativeStrcmpiHost):number=>{
    for(let index=0;;index++){
      const left=(first[index]??0)&0xff;
      const right=(second[index]??0)&0xff;
      if(left===right){
        if(left===0)return 0;
        continue;
      }
      const upperLeft=host.localeActive
        ?host.toUpper(left)&0xff
        :asciiUpper(left);
      const upperRight=host.localeActive
        ?host.toUpper(right)&0xff
        :asciiUpper(right);
      if(upperLeft===upperRight)continue;
      return upperLeft<upperRight?-1:1;
    }
  }
);

export type NativePrintfArgument=number|Uint8Array;
export type NativePrintfWrite=(value:number)=>void;

/**
 * Original 0x47FEE2 integer conversion and padding. Prefix precedence follows
 * the native sequential '+'/space/'#'/'-' writes; zero and centered padding
 * are selected independently around the precision-expanded digits.
 */
export const nativeFormatPrintfInteger47fee2=defineNativeFunction(
  {
    address:'0x0047FEE2',name:'FUN_0047fee2',
    evidence:'docs/native-main/pseudocode/0047fee2.c'
  },
  (
    write:NativePrintfWrite,value:number,flags:number,width:number,
    precision:number,base:number,uppercase:number
  ):number=>{
    let prefix=0;
    if((flags&2)!==0)prefix=0x2b;
    if((flags&8)!==0)prefix=0x20;
    if((flags&0x10)!==0)prefix=0x30;
    if((flags&0x40)!==0)prefix=0x2d;
    const digits=new Uint8Array(12);
    nativeFormatUnsignedBase47fbf4(value>>>0,digits,base,0);
    if(
      digits[0]!>0x60&&digits[0]!<0x67&&uppercase===0
    )digits[0]=digits[0]!-0x20;
    const digitLength=nativeCrtStrlen(digits);
    const digitWidth=Math.max(digitLength,precision|0);
    const hashWidth=(flags&0x20)>>>5;
    const prefixWidth=prefix!==0?1:0;
    let padding=(width|0)-(hashWidth+prefixWidth+digitWidth);
    let count=0;
    if((flags&1)===0){
      const zeroPadding=(flags&4)!==0;
      if(zeroPadding){
        count+=nativeWriteOptionalCharacter(
          write,prefix,flags,uppercase
        );
      }
      const leftPadding=(flags&0x80)!==0
        ?Math.trunc(padding/2):padding;
      count+=nativeRepeatCallback(
        write,leftPadding,zeroPadding?0x30:0x20
      );
      if(!zeroPadding){
        count+=nativeWriteOptionalCharacter(
          write,prefix,flags,uppercase
        );
      }
      count+=nativeWritePaddedText(
        write,digits,(precision|0)-digitLength
      );
      if((flags&0x80)===0)return count;
      padding-=leftPadding;
    }else{
      count+=nativeWriteOptionalCharacter(
        write,prefix,flags,uppercase
      );
      count+=nativeWritePaddedText(
        write,digits,(precision|0)-digitLength
      );
    }
    return count+nativeRepeatCallback(write,padding,0x20);
  }
);

/** Original 0x480061 string conversion, precision clamp and field padding. */
export const nativeFormatPrintfString480061=defineNativeFunction(
  {
    address:'0x00480061',name:'FUN_00480061',
    evidence:'docs/native-main/pseudocode/00480061.c'
  },
  (
    write:NativePrintfWrite,source:Uint8Array,flags:number,
    width:number,precision:number
  ):number=>{
    const length=nativeCrtStrlen(source);
    let count=(precision|0)===0||length<(precision>>>0)
      ?length:(precision>>>0);
    let padding=Math.max(0,(width|0)-count);
    let written=0;
    const writeCharacters=()=>{
      for(let index=0;index<count;index++)write(source[index]!);
    };
    if((flags&1)===0){
      let leftPadding=(flags&0x80)!==0
        ?Math.trunc(padding/2):padding;
      written+=nativeRepeatCallback(
        write,leftPadding,(flags&4)!==0?0x30:0x20
      );
      writeCharacters();
      written+=count;
      if((flags&0x80)===0)return written;
      padding-=leftPadding;
    }else{
      writeCharacters();
      written+=count;
    }
    return written+nativeRepeatCallback(write,padding,0x20);
  }
);

function printfArgument(
  arguments_:readonly NativePrintfArgument[],index:number
):NativePrintfArgument{
  return arguments_[index]??0;
}

/**
 * Original 0x480138 CRT output engine. Parsing order is flags, width,
 * precision, length modifier and conversion byte; width/precision `*`
 * arguments are consumed before the conversion value.
 */
export const nativeFormatPrintfOutput480138=defineNativeFunction(
  {
    address:'0x00480138',name:'FUN_00480138',
    evidence:'docs/native-main/pseudocode/00480138.c'
  },
  (
    format:Uint8Array,arguments_:readonly NativePrintfArgument[],
    write:NativePrintfWrite
  ):number=>{
    const cursor:NativeTextCursor={offset:0};
    let argumentIndex=0;
    let written=0;
    while((format[cursor.offset]??0)!==0){
      if(format[cursor.offset]!==0x25){
        write(format[cursor.offset++]!);
        written++;
        continue;
      }
      if(format[cursor.offset+1]===0x25){
        write(0x25);
        cursor.offset+=2;
        written++;
        continue;
      }
      cursor.offset++;
      const flags=nativeParsePrintfFlags(format,cursor);
      let width=nativeParseFieldWidth(format,cursor);
      if((width>>>0)===0xffffffff){
        width=printfArgument(arguments_,argumentIndex++) as number;
      }
      let precision=nativeParseLeadingFraction(format,cursor);
      if((precision>>>0)===0xffffffff){
        precision=printfArgument(arguments_,argumentIndex++) as number;
      }
      nativeParseLengthModifier(format,cursor);
      const conversion=format[cursor.offset++]??0;
      if(conversion===0x63){
        write((printfArgument(arguments_,argumentIndex++) as number)&0xff);
        written++;
      }else if(conversion===0x64||conversion===0x69){
        let value=(printfArgument(arguments_,argumentIndex++) as number)>>>0;
        let actualFlags=flags&~0x10;
        if((value|0)<0){
          value=(-value)>>>0;
          actualFlags=(flags&~0x12)|0x40;
        }
        written+=nativeFormatPrintfInteger47fee2(
          write,value,actualFlags,width,precision,10,0
        );
      }else if(conversion===0x6f){
        written+=nativeFormatPrintfInteger47fee2(
          write,(printfArgument(arguments_,argumentIndex++) as number)>>>0,
          flags&~0x0a,width,precision,8,0
        );
      }else if(conversion===0x73){
        const value=printfArgument(arguments_,argumentIndex++);
        const source=value instanceof Uint8Array?value:Uint8Array.of(0);
        written+=nativeFormatPrintfString480061(
          write,source,flags,width,precision
        );
      }else if(conversion===0x75){
        written+=nativeFormatPrintfInteger47fee2(
          write,(printfArgument(arguments_,argumentIndex++) as number)>>>0,
          flags&~0x10,width,precision,10,0
        );
      }else if(conversion===0x78||conversion===0x58){
        let actualFlags=flags&~0x0a;
        if((flags&0x10)!==0)actualFlags|=0x20;
        written+=nativeFormatPrintfInteger47fee2(
          write,(printfArgument(arguments_,argumentIndex++) as number)>>>0,
          actualFlags,width,precision,0x10,conversion===0x78?0x20:0
        );
      }
    }
    return written;
  }
);

export const NATIVE_PATH_SEPARATOR=Uint8Array.of(0x5c,0);
export const NATIVE_RELATIVE_DIRECTORY=Uint8Array.of(0x2e,0);

export interface NativePathBuffer {
  bytes:Uint8Array;
}

/**
 * Original 0x418E90 directory/path concatenation. A supplied directory
 * replaces the global buffer, then the separator and relative path append.
 */
export const nativeJoinDirectoryPath418e90=defineNativeFunction(
  {
    address:'0x00418E90',name:'FUN_00418e90',
    evidence:'docs/native-main/pseudocode/00418e90.c'
  },
  (
    state:NativePathBuffer,directory:Uint8Array|undefined,path:Uint8Array
  ):Uint8Array=>{
    if(directory){
      nativeCopyColumnLabel(state.bytes,directory);
      nativeCrtStrcat(state.bytes,NATIVE_PATH_SEPARATOR);
    }
    nativeCrtStrcat(state.bytes,path);
    return state.bytes;
  }
);

/** Original 0x418F06 dot-relative path construction. */
export const nativeBuildRelativePath418f06=defineNativeFunction(
  {
    address:'0x00418F06',name:'FUN_00418f06',
    evidence:'docs/native-main/pseudocode/00418f06.c'
  },
  (state:NativePathBuffer,path:Uint8Array):Uint8Array=>{
    const local=new Uint8Array(0x104);
    nativeCopyColumnLabel(local,NATIVE_RELATIVE_DIRECTORY);
    return nativeJoinDirectoryPath418e90(state,local,path);
  }
);

export interface NativeCurrentDirectoryHost {
  currentDirectory():Uint8Array;
}

/** Original 0x418ED4 current-directory path construction. */
export const nativeBuildCurrentDirectoryPath418ed4=defineNativeFunction(
  {
    address:'0x00418ED4',name:'FUN_00418ed4',
    evidence:'docs/native-main/pseudocode/00418ed4.c'
  },
  (
    state:NativePathBuffer,path:Uint8Array,host:NativeCurrentDirectoryHost
  ):Uint8Array=>nativeJoinDirectoryPath418e90(
    state,host.currentDirectory(),path
  )
);

export interface NativeFilePathState {
  handle:unknown;
}

export interface NativeFilePathHost extends NativeCurrentDirectoryHost {
  openFile(path:Uint8Array,access:number):unknown|undefined;
}

/**
 * Original 0x418F5C two-stage file open. The absolute/current-directory path
 * is retried seven times; generic-write failures return immediately, while
 * read/update modes make a second seven-attempt dot-relative fallback.
 */
export const nativeOpenFilePath418f5c=defineNativeFunction(
  {
    address:'0x00418F5C',name:'FUN_00418f5c',
    evidence:'docs/native-main/pseudocode/00418f5c.c'
  },
  (
    state:NativeFilePathState,path:Uint8Array,mode:number,
    host:NativeFilePathHost
  ):0|1=>{
    const access=mode===1||mode===5?0x40000000
      :mode===2||mode===6?0xc0000000:0x80000000;
    if(state.handle!==0&&state.handle!==undefined)return 1;
    const pathState={bytes:new Uint8Array(0x104)};
    const absolute=nativeBuildCurrentDirectoryPath418ed4(
      pathState,path,host
    );
    for(let attempt=0;attempt<=6;attempt++){
      const opened=host.openFile(absolute,access);
      state.handle=opened===undefined?0:opened;
      if(state.handle!==0)break;
    }
    if(state.handle!==0)return 1;
    if(access===0x40000000)return 0;
    pathState.bytes.fill(0);
    const relative=nativeBuildRelativePath418f06(pathState,path);
    for(let attempt=0;attempt<=6;attempt++){
      const opened=host.openFile(relative,access);
      state.handle=opened===undefined?0:opened;
      if(state.handle!==0)break;
    }
    return state.handle!==0?1:0;
  }
);

/**
 * Original 0x47FBF4 recursive unsigned integer conversion.
 *
 * Each recursive return writes one digit and a NUL terminator, so the final
 * byte sequence is the native most-significant-digit-first representation.
 */
export const nativeFormatUnsignedBase47fbf4=defineNativeFunction(
  {
    address:'0x0047FBF4',name:'FUN_0047fbf4',
    evidence:'docs/native-main/pseudocode/0047fbf4.c'
  },
  (
    value:number,destination:Uint8Array,base:number,offset=0
  ):number=>{
    const radix=base>>>0;
    const current=value>>>0;
    if(radix<2)throw new RangeError('Native integer base must be at least two');
    if(offset>=destination.length){
      throw new RangeError('Native integer destination is truncated');
    }
    let cursor=offset;
    if(radix<=current){
      cursor=nativeFormatUnsignedBase47fbf4(
        Math.trunc(current/radix),destination,radix,cursor
      );
    }
    let digit=(current%radix)+0x30;
    if(digit>0x39)digit=current%radix+0x57;
    if(cursor+1>=destination.length){
      throw new RangeError('Native integer destination is truncated');
    }
    destination[cursor]=digit&0xff;
    destination[cursor+1]=0;
    return cursor+1;
  }
);

/** Original 0x47FBC3 signed integer conversion with base-10 minus prefix. */
export const nativeFormatSignedInteger47fbc3=defineNativeFunction(
  {
    address:'0x0047FBC3',name:'FUN_0047fbc3',
    evidence:'docs/native-main/pseudocode/0047fbc3.c'
  },
  (
    value:number,destination:Uint8Array,base:number
  ):Uint8Array=>{
    let current=value>>>0;
    let offset=0;
    if((current|0)<0&&(base>>>0)===10){
      if(destination.length===0){
        throw new RangeError('Native integer destination is truncated');
      }
      destination[0]=0x2d;
      offset=1;
      current=(-current)>>>0;
    }
    nativeFormatUnsignedBase47fbf4(current,destination,base,offset);
    return destination;
  }
);

/** Original 0x4758D0 ten-byte route to the signed CRT formatter. */
export const nativeFormatRouteLevel4758d0=defineNativeFunction(
  {
    address:'0x004758D0',name:'FUN_004758d0',
    evidence:'docs/native-main/pseudocode/004758d0.c'
  },
  (value:number,destination:Uint8Array,base:number):Uint8Array=>
    nativeFormatSignedInteger47fbc3(value,destination,base)
);

export interface NativeCrtExitState {
  /** DAT_004BCBC8 restored through 0x480FF0. */
  heapState:unknown;
  /** DAT_004BCBF9, tested independently for bits 4 and 8. */
  processFlagByte1:number;
  graphics:NativeGraphicsSurfaceState;
  drawing:NativeSurfaceDrawState;
  cleanup:NativeGraphicsCleanupState;
  process:NativeProcessExitState;
}

export interface NativeCrtExitHost
  extends NativeCrtAllocationHost,NativeSurfaceInitializeHost,
    NativeGraphicsCleanupHost {
  destroyWindow(window:unknown):void;
  exitProcess(code:number):void;
}

/**
 * Original 0x480538 CRT/process teardown thiscall.
 *
 * The heap state is swapped first, process flags are tested in bit order, and
 * the native graphics refresh/cleanup calls precede the process-exit gate.
 */
export const nativeCrtExit480538=defineNativeFunction(
  {
    address:'0x00480538',name:'FUN_00480538',
    evidence:'docs/native-main/pseudocode/00480538.c; Ekd5.exe:0x480538'
  },
  (
    state:NativeCrtExitState,code:number,cleanupGraphics:number,
    host:NativeCrtExitHost
  ):void=>{
    nativeNoop47f96b();
    nativeSwapHeapState480ff0(state.heapState,host);
    if((state.processFlagByte1&4)!==0)nativeConstantZero48061d();
    if((state.processFlagByte1&8)!==0){
      nativeInitializeGraphicsSurface(state.graphics,state.drawing,host);
      if(cleanupGraphics!==0){
        nativeCleanupWindowGraphics(state.cleanup,host);
      }
    }
    nativeRequestProcessExit(state.process,code,host);
  }
);

export interface NativeCrtCallbackHost {
  dereference(address:number):unknown;
  invoke(callback:unknown):void;
}

/**
 * Original 0x481720 callback-range runner. Pointers advance by four bytes and
 * null entries are skipped.
 */
export const nativeRunCallbackRange481720=defineNativeFunction(
  {
    address:'0x00481720',name:'FUN_00481720',
    evidence:'docs/native-main/pseudocode/00481720.c'
  },
  (
    start:number,end:number,host:NativeCrtCallbackHost
  ):void=>{
    for(let cursor=start;cursor<end;cursor+=4){
      const callback=host.dereference(cursor);
      if(callback!==0&&callback!==undefined&&callback!==null){
        host.invoke(callback);
      }
    }
  }
);

export interface NativeCrtProcessExitState {
  immediateExit:number;
  terminationFlag:number;
  exitMode:number;
  atExitStart:number;
  atExitEnd:number;
  initStart:number;
  initEnd:number;
  terminationStart:number;
  terminationEnd:number;
}

export interface NativeCrtProcessExitHost extends NativeCrtCallbackHost {
  currentProcess():unknown;
  terminateProcess(process:unknown,code:number):void;
  exitProcess(code:number):void;
}

/**
 * Original 0x481670 CRT exit controller. Immediate termination is attempted
 * first, then at-exit callbacks run backwards and both callback ranges run
 * forwards. A zero mode byte takes ExitProcess after setting the internal
 * immediate-exit state.
 */
export const nativeCrtProcessExit481670=defineNativeFunction(
  {
    address:'0x00481670',name:'FUN_00481670',
    evidence:'docs/native-main/pseudocode/00481670.c'
  },
  (
    code:number,mode:number,modeByte:number,
    state:NativeCrtProcessExitState,host:NativeCrtProcessExitHost
  ):void=>{
    if(state.immediateExit===1){
      host.terminateProcess(host.currentProcess(),code>>>0);
    }
    state.terminationFlag=1;
    state.exitMode=modeByte&0xff;
    if(mode===0){
      for(
        let cursor=(state.atExitEnd-4)|0;
        state.atExitStart!==0&&state.atExitStart<=cursor;
        cursor=(cursor-4)|0
      ){
        const callback=host.dereference(cursor);
        if(callback!==0&&callback!==undefined&&callback!==null){
          host.invoke(callback);
        }
      }
      nativeRunCallbackRange481720(
        state.initStart,state.initEnd,host
      );
    }
    nativeRunCallbackRange481720(
      state.terminationStart,state.terminationEnd,host
    );
    if(modeByte===0){
      state.immediateExit=1;
      host.exitProcess(code>>>0);
    }
  }
);

/**
 * Original 0x481630 CRT exit-wrapper entry. It forwards the exit code with
 * both tail arguments zero, making 0x481670 run the full exit path.
 */
export const nativeCrtExitWrapper481630=defineNativeFunction(
  {
    address:'0x00481630',name:'FUN_00481630',
    evidence:'docs/native-main/pseudocode/00481630.c'
  },
  (
    code:number,state:NativeCrtProcessExitState,
    host:NativeCrtProcessExitHost
  ):void=>{
    nativeCrtProcessExit481670(code,0,0,state,host);
  }
);

/**
 * Original 0x481590 callback repetition. Each call receives the pointer in
 * ECX after subtracting the stride from the current address.
 */
export const nativeRunStackCleanupCallbacks481590=defineNativeFunction(
  {
    address:'0x00481590',name:'FUN_00481590',
    evidence:'docs/native-main/pseudocode/00481590.c; Ekd5.exe:0x481590'
  },
  (
    first:number,stride:number,count:number,
    callback:(address:number)=>void
  ):void=>{
    let address=first;
    for(let remaining=count|0;remaining>0;remaining--){
      address=(address-stride)|0;
      callback(address);
    }
  }
);

export interface NativeStackCleanupFrame18State {
  depthMinus20:number;
  targetPlus18:number;
}

/**
 * Original 0x4814B8 stack cleanup wrapper. The callback only runs while the
 * native frame field at EBP-0x20 is zero.
 */
export const nativeRunStackCleanupFrame4814b8=defineNativeFunction(
  {
    address:'0x004814B8',name:'FUN_004814B8',
    evidence:'docs/native-main/pseudocode/004814b8.c'
  },
  (
    state:NativeStackCleanupFrame18State,
    edi:number,ebx:number,esi:number,
    callback:(address:number)=>void
  ):void=>{
    if(state.depthMinus20===0){
      nativeRunStackCleanupCallbacks481590(
        edi,ebx,esi,address=>callback(address)
      );
    }
  }
);

export interface NativeStackCleanupFrame14State {
  depthMinus1c:number;
  countPlus10:number;
  targetPlus14:number;
}

/**
 * Original 0x481559 stack cleanup wrapper. The callback receives
 * `ESI - EDI` each iteration while the EBP-0x1C field is zero.
 */
export const nativeRunStackCleanupFrame481559=defineNativeFunction(
  {
    address:'0x00481559',name:'FUN_00481559',
    evidence:'docs/native-main/pseudocode/00481559.c'
  },
  (
    state:NativeStackCleanupFrame14State,
    esi:number,edi:number,
    callback:(address:number)=>void
  ):void=>{
    if(state.depthMinus1c===0){
      nativeRunStackCleanupCallbacks481590(
        esi,edi,state.countPlus10,address=>callback(address)
      );
    }
  }
);

export interface NativeStackProbeHost {
  stackBase:number;
  writeStack(address:number,value:number):void;
}

/**
 * Original 0x481160 compiler stack probe. It advances one page at a time
 * while more than 0xFFF bytes remain, then touches the final return-address
 * slot at `probe - 4 - remaining`.
 */
export const nativeProbeStack481160=defineNativeFunction(
  {
    address:'0x00481160',name:'FUN_00481160',
    evidence:'docs/native-main/pseudocode/00481160.c'
  },
  (
    requestedSize:number,returnAddress:number,host:NativeStackProbeHost
  ):void=>{
    let size=requestedSize>>>0;
    let probe=(host.stackBase+4)|0;
    while(0xfff<size){
      probe=(probe-0x1000)|0;
      size=(size-0x1000)>>>0;
    }
    host.writeStack((probe-4-size)|0,returnAddress>>>0);
  }
);

export interface NativeCrtToggleCaseState {
  localeActive:number;
}

export interface NativeCrtToggleCaseHost {
  singleByteIsLower(value:number):boolean;
  requiresDoubleByte(value:number):boolean;
  mapLower(value:number,length:number):{
    length:number;
    value:number;
  };
}

/**
 * Original 0x482CE0 ASCII/CRT toggle-case conversion. Outside a locale only
 * A-Z is converted. Inside a locale the single-byte ctype check and the
 * requested one/two-byte length precede the host-owned code-page mapping.
 */
export const nativeToggleCase482ce0=defineNativeFunction(
  {
    address:'0x00482CE0',name:'FUN_00482ce0',
    evidence:'docs/native-main/pseudocode/00482ce0.c'
  },
  (
    value:number,state:NativeCrtToggleCaseState,
    host:NativeCrtToggleCaseHost
  ):number=>{
    const original=value>>>0;
    if(state.localeActive===0){
      if(0x40<original&&original<0x5b)return (original+0x20)>>>0;
      return original;
    }
    if(
      original<0x100
      &&!host.singleByteIsLower(original)
    )return original;
    const length=host.requiresDoubleByte(original)?2:1;
    const converted=host.mapLower(original,length);
    if(converted.length===0)return original;
    if(converted.length===1)return converted.value&0xff;
    return (
      ((converted.value>>>8)&0xff)<<8
      |converted.value&0xff
    )>>>0;
  }
);
