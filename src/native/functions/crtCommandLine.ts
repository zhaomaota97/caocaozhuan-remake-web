import {defineNativeFunction} from '../registry';
import {
  nativeAllocateHeap482890,
  type NativeHeapAllocationHost,
  type NativeHeapRetryState
} from './crtHeap';
import {nativeAmsgExit481980} from './crtSupportLeaves';

export interface NativeCommandLineLocaleState {
  /** DAT_004BCDE8; byte zero is unused and byte code + 1 is queried. */
  attributes:Uint8Array;
}

export interface NativeCommandLineHost {
  /**
   * Supplies the native pointer value written into the argv table. The browser
   * host may map a backing buffer to a synthetic address, but 0x483160 itself
   * still writes four-byte pointers rather than JavaScript object references.
   */
  addressOf(buffer:Uint8Array,offset:number):number;
}

export interface NativeCommandLineOutput {
  /** Native *param_4. */
  argumentCount:number;
  /** Native *param_5, including argument terminators and the initial name. */
  characterCount:number;
}

function commandLineByte(input:Uint8Array,offset:number):number{
  const value=input[offset];
  if(value===undefined){
    throw new RangeError(
      `Native command line is not NUL-terminated at offset ${offset}`
    );
  }
  return value;
}

function commandLineLeadByte(
  locale:NativeCommandLineLocaleState,value:number
):boolean{
  return (((locale.attributes[(value&0xff)+1]??0)&4)!==0);
}

/**
 * Original 0x483160 CRT command-line parser.
 *
 * The first quoted name and every subsequent argument retain Microsoft's
 * historical backslash/quote rules. `destination` may be omitted for the
 * native sizing pass; `argv` may be omitted when only argument and byte counts
 * are requested. When both output buffers are present, each argv entry is the
 * native address of its NUL-terminated string in `destination`.
 */
export const nativeParseCommandLine483160=defineNativeFunction(
  {
    address:'0x00483160',
    name:'FUN_00483160',
    evidence:
      'docs/native-main/pseudocode/00483160.c; original disassembly ' +
      'Ekd5.exe:0x00483160; DAT_004BCDE9 lead-byte flags'
  },
  (
    commandLine:Uint8Array,
    argv:Uint32Array|undefined,
    destination:Uint8Array|undefined,
    output:NativeCommandLineOutput,
    locale:NativeCommandLineLocaleState,
    host:NativeCommandLineHost
  ):void=>{
    let characterCount=0;
    let argumentCount=1;
    let destinationOffset=0;
    let argumentIndex=0;

    output.characterCount=0;
    output.argumentCount=1;

    const writeByte=(value:number):void=>{
      characterCount++;
      if(destination){
        if(destinationOffset>=destination.length){
          throw new RangeError('Native command-line destination is truncated');
        }
        destination[destinationOffset++]=value&0xff;
      }
    };
    const writeArgumentPointer=():void=>{
      if(!argv)return;
      if(argumentIndex>=argv.length){
        throw new RangeError('Native command-line argv table is truncated');
      }
      argv[argumentIndex++]=destination
        ?host.addressOf(destination,destinationOffset)>>>0
        :0;
    };
    const read=(offset:number):number=>commandLineByte(commandLine,offset);

    let cursor=0;
    writeArgumentPointer();

    if(read(0)===0x22){
      let nextPointer=1;
      let value=read(nextPointer);
      while(value!==0x22&&value!==0){
        const scanned=nextPointer;
        if(commandLineLeadByte(locale,value)){
          writeByte(read(scanned));
          nextPointer++;
        }
        writeByte(read(nextPointer));
        cursor=nextPointer;
        nextPointer=cursor+1;
        value=read(nextPointer);
      }
      writeByte(0);
      if(read(nextPointer)===0x22)nextPointer++;
      cursor=nextPointer;
    }else{
      let value:number;
      let nextPointer:number;
      do{
        writeByte(read(cursor));
        value=read(cursor);
        nextPointer=cursor+1;
        if(commandLineLeadByte(locale,value)){
          writeByte(read(nextPointer));
          nextPointer=cursor+2;
        }
        if(value===0x20)break;
        if(value===0){
          nextPointer--;
          break;
        }
        cursor=nextPointer;
      }while(value!==0x09);
      if(value!==0&&destination){
        if(destinationOffset===0){
          throw new RangeError('Native command-line destination cursor underflow');
        }
        destination[destinationOffset-1]=0;
      }
      cursor=nextPointer;
    }

    let quoted=false;
    while(read(cursor)!==0){
      while(read(cursor)===0x20||read(cursor)===0x09)cursor++;
      if(read(cursor)===0)break;

      writeArgumentPointer();
      argumentCount++;

      while(true){
        let copyCharacter=true;
        let backslashCount=0;
        let value=read(cursor);
        while(value===0x5c){
          value=read(++cursor);
          backslashCount++;
        }
        if(read(cursor)===0x22){
          if((backslashCount&1)===0){
            if(quoted&&read(cursor+1)===0x22){
              cursor++;
            }else{
              copyCharacter=false;
            }
            quoted=!quoted;
          }
          backslashCount>>=1;
        }
        while(backslashCount!==0){
          writeByte(0x5c);
          backslashCount--;
        }

        value=read(cursor);
        if(
          value===0
          ||(!quoted&&(value===0x20||value===0x09))
        )break;
        if(copyCharacter){
          if(commandLineLeadByte(locale,value)){
            writeByte(value);
            cursor++;
          }
          writeByte(read(cursor));
          cursor++;
        }else{
          cursor++;
        }
      }
      writeByte(0);
    }

    if(argv){
      if(argumentIndex>=argv.length){
        throw new RangeError('Native command-line argv table is truncated');
      }
      argv[argumentIndex]=0;
    }
    argumentCount++;

    output.argumentCount=argumentCount;
    output.characterCount=characterCount;
  }
);

export interface NativeCommandLineState {
  /** DAT_004BCCD8, the native 260-byte module-path buffer. */
  modulePath:Uint8Array;
  /** DAT_004BD888, optionally supplied by the executable entry point. */
  commandLine?:Uint8Array;
  /** DAT_004BCC84 points at modulePath. */
  modulePathPointer:number;
  /** DAT_004BCC6C points at the allocated argv table. */
  argumentTable?:Uint32Array;
  /** Character bytes following the argv table in the same allocation. */
  argumentBytes?:Uint8Array;
  /** Complete allocation backing argumentTable and argumentBytes. */
  argumentStorage?:Uint8Array;
  /** DAT_004BCC68. The native global stores argc - 1. */
  argumentCount:number;
  /** DAT_004BD008, the CRT allocation retry flag. */
  heapRetryFlag:number;
  heapRetry:NativeHeapRetryState;
  errorState:{useTable:number};
}

export interface NativeCommandLineInitializeHost
  extends NativeHeapAllocationHost,NativeCommandLineHost {
  getModuleFileNameA(destination:Uint8Array,size:number):number;
  call(address:string,...args:unknown[]):number;
  exit(code:number):never;
}

/**
 * Original 0x4830C0 executable command-line initialization.
 *
 * The module filename is captured first. 0x483160 then runs once with null
 * output buffers, the combined pointer-table/text allocation is made, and a
 * second parse fills it. The native argc global receives the parser result
 * minus one.
 */
export const nativeInitializeCommandLine4830c0=defineNativeFunction(
  {
    address:'0x004830C0',
    name:'FUN_004830c0',
    evidence:
      'docs/native-main/pseudocode/004830c0.c; original disassembly ' +
      'Ekd5.exe:0x004830c0; delegates to 0x483160 and 0x482890'
  },
  (
    state:NativeCommandLineState,
    locale:NativeCommandLineLocaleState,
    host:NativeCommandLineInitializeHost
  ):void=>{
    if(state.modulePath.length<0x104){
      throw new RangeError('Native module-path state is truncated');
    }
    host.getModuleFileNameA(state.modulePath,0x104);
    state.modulePathPointer=host.addressOf(state.modulePath,0)>>>0;
    const source=state.commandLine&&state.commandLine[0]!==0
      ?state.commandLine
      :state.modulePath;
    const first={argumentCount:0,characterCount:0};
    nativeParseCommandLine483160(
      source,undefined,undefined,first,locale,host
    );
    const size=(first.characterCount+first.argumentCount*4)>>>0;
    const allocated=nativeAllocateHeap482890(
      size,state.heapRetryFlag,state.heapRetry,host
    );
    if(!allocated){
      return nativeAmsgExit481980(8,state.errorState,host);
    }
    if(!(allocated instanceof Uint8Array)){
      throw new TypeError('Native command-line heap returned non-byte storage');
    }
    if(allocated.length<size){
      throw new RangeError('Native command-line allocation is truncated');
    }
    const argumentTable=new Uint32Array(
      allocated.buffer,allocated.byteOffset,first.argumentCount
    );
    const argumentBytes=allocated.subarray(first.argumentCount*4);
    const second={argumentCount:0,characterCount:0};
    nativeParseCommandLine483160(
      source,argumentTable,argumentBytes,second,locale,host
    );

    state.argumentStorage=allocated;
    state.argumentTable=argumentTable;
    state.argumentBytes=argumentBytes;
    state.argumentCount=second.argumentCount-1;
  }
);
