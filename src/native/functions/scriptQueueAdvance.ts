import {defineNativeFunction} from '../registry';
import {
  nativeAddCursorDelta
} from './recordFields';
import {
  nativeReadInterpreterWord40fce2
} from './textInterpreter';
import {nativeSelectEexBranch} from '../script/eex';
import {
  nativeDispatchEexHandler4109ef,
  type NativeEexDispatchHost
} from '../script/eexDispatch';
import {
  nativeInterpreterArrayLength,
  nativeNoop42b510,
  nativeConstantZero
} from './miscNativeFunctions';
import {
  nativeReadInterpreterWord418c00
} from './resourceIo';

export interface NativeScriptQueueState {
  bytes:Uint8Array;
  /** Native image base used to resolve interpreter pointers stored in bytes. */
  base?:number;
}

export interface NativeScriptQueueHost {
  /** Interpreter vtable +0x10. */
  currentWord():number;
  /** Interpreter vtable +0x08. */
  nextState():number;
  /** Native 0x40FC87 row count. */
  entryCount():number;
  /** Interpreter vtable +0x0C. */
  noAction():number;
  /** Native 0x42B510 parse/error cleanup. */
  clearInterpreter():void;
}

/**
 * Exact callbacks installed in the interpreter vtable at 0x00486610.
 *
 * The live 0x00492F90 object snapshot begins with the vtable pointer
 * 0x00486610. Its relevant entries are +0x00=0x41023C, +0x08=0x4109EF,
 * +0x0C=0x418C00 and +0x10=0x418C20. This factory preserves those native
 * callback addresses instead of letting a browser host invent queue states.
 */
export const NATIVE_SCRIPT_QUEUE_VTABLE=Object.freeze({
  pointer:0x00486610,
  reset:0x0041023c,
  nextState:0x004109ef,
  noAction:0x00418c00,
  currentWord:0x00418c20,
  entryCount:0x0040fc87
});

export function nativeCreateScriptQueueHost(
  state:NativeScriptQueueState,dispatch:NativeEexDispatchHost['dispatch']
):NativeScriptQueueHost{
  return {
    currentWord:()=>nativeConstantZero(),
    nextState:()=>nativeDispatchEexHandler4109ef(
      state,{dispatch}
    ),
    entryCount:()=>nativeInterpreterArrayLength(state),
    noAction:()=>nativeReadInterpreterWord418c00(state),
    clearInterpreter:()=>nativeNoop42b510()
  };
}

function requireQueueRange(
  state:NativeScriptQueueState,offset:number,size:number
):DataView{
  if(offset<0||offset+size>state.bytes.length){
    throw new RangeError(`Native script queue field +0x${offset.toString(16)} is truncated`);
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset+offset,size
  );
}

function readQueueI32(
  state:NativeScriptQueueState,offset:number
):number{
  return requireQueueRange(state,offset,4).getInt32(0,true);
}

function readQueueU16(
  state:NativeScriptQueueState,offset:number
):number{
  return requireQueueRange(state,offset,2).getUint16(0,true);
}

function writeQueueI32(
  state:NativeScriptQueueState,offset:number,value:number
):void{
  requireQueueRange(state,offset,4).setInt32(0,value|0,true);
}

function writeQueueU16(
  state:NativeScriptQueueState,offset:number,value:number
):void{
  requireQueueRange(state,offset,2).setUint16(0,value&0xffff,true);
}

function completeScriptRows(
  state:NativeScriptQueueState,host:NativeScriptQueueHost
):void{
  state.bytes[0x28]=0;
  state.bytes[0x29]=0;
  state.bytes[0x2a]=0;
  state.bytes[0x2b]=0;
  void host;
}

/**
 * Original 0x41084E queue-advance driver.
 *
 * A negative +0x14 rewind is followed by a word read through 0x40FCE2. The
 * primary path delegates to the recursive 0x4105A8 state machine and restores
 * +0x2C when requested.
 */
export const nativeAdvanceScriptRows41084e=defineNativeFunction(
  {
    address:'0x0041084E',name:'FUN_0041084e',
    evidence:'docs/native-main/pseudocode/0041084e.c'
  },
  (
    state:NativeScriptQueueState,advanceValue:number,
    contextValue:number,host:NativeScriptQueueHost
  ):number=>{
    const advance=advanceValue|0;
    const context=contextValue|0;
    if(readQueueI32(state,0x28)===0)return 4;
    if(readQueueI32(state,0x14)<0){
      if(context===0)writeQueueI32(state,0x2c,1);
      const word=nativeReadInterpreterWord40fce2(state);
      if(advance===0){
        nativeAddCursorDelta(state,word);
        if(context===0)writeQueueI32(state,0x2c,0);
        return 0;
      }
    }
    const result=nativeAdvanceScriptRows4105a8(
      state,context,host
    );
    if(result!==2&&context===0)writeQueueI32(state,0x2c,0);
    return result;
  }
);

/**
 * Original 0x4105A8 recursive interpreter state machine.
 *
 * The +0x08 callback result controls the inner loop, +0x10 supplies the word
 * latched into +0x10/+0x14 on result two, and +0x20/+0x30 establish the row
 * boundary through 0x40FC87. Results zero through five are propagated.
 */
export const nativeAdvanceScriptRows4105a8=defineNativeFunction(
  {
    address:'0x004105A8',name:'FUN_004105a8',
    evidence:
      'docs/native-main/pseudocode/004105a8.c; vtable 0x00486610 and ' +
      '0x00492F90 snapshot in live-startup-20261017-194421'
  },
  (
    state:NativeScriptQueueState,contextValue:number,
    host:NativeScriptQueueHost
  ):number=>{
    const context=contextValue|0;
    let continueBranch=true;
    let sawSeven=false;
    let sawNine=false;
    let pendingNestedEntry=readQueueI32(state,0x14)>context;
    let mode=1;
    if(!pendingNestedEntry){
      writeQueueI32(state,0x14,-1);
    }
    while(true){
      if(pendingNestedEntry){
        const nestedMode=(mode===6&&!continueBranch)||mode===1?1:0;
        const nested=nativeAdvanceScriptRows41084e(
          state,nestedMode,context+1,host
        );
        switch(nested){
          case 0:break;
          case 1:return 1;
          case 2:return 2;
          case 3:return 3;
          case 4:return 4;
          case 5:return 5;
          default:return 1;
        }
        if(mode===3){
          if(
            sawSeven
            ||(
              context===0
              &&readQueueI32(state,0x24)===1
            )
          ){
            writeQueueI32(
              state,4,readQueueI32(state,4)+1
            );
            writeQueueI32(state,8,0);
            if(host.entryCount()<=readQueueI32(state,4)){
              completeScriptRows(state,host);
              return 4;
            }
            return 3;
          }
          if(host.entryCount()<=readQueueI32(state,4)){
            completeScriptRows(state,host);
            return 4;
          }
          if(sawNine){
            completeScriptRows(state,host);
            return 4;
          }
          return 0;
        }
        pendingNestedEntry=false;
      }

      if(readQueueI32(state,0x34)!==0){
        nativeReadInterpreterWord40fce2(state);
      }
      const word=host.currentWord();
      mode=host.nextState()|0;
      switch(mode){
        case 0:
        case 1:
        case 3:
          break;
        case 2:
          writeQueueU16(state,0x10,word);
          writeQueueI32(state,0x14,context);
          return 2;
        case 4:
          mode=host.nextState()|0;
          if(mode===0)continueBranch=false;
          else if(mode===1)continueBranch=true;
          else if(mode===5)return 1;
          pendingNestedEntry=true;
          continue;
        case 5:return 1;
        case 7:
          sawSeven=true;
          break;
        case 8:return 5;
        case 9:
          sawNine=true;
          break;
        default:return 1;
      }
    }
  }
);

export interface NativeScriptQueueResetHost {
  call(address:string,...args:unknown[]):unknown;
}

export interface NativeScriptHeaderState extends NativeScriptQueueState {
  bufferHandle?:unknown;
}

export interface NativeScriptHeaderHost {
  free(handle:unknown):void;
  ddeConnection():unknown;
  ddeTransaction(
    data:Uint8Array,count:number,connection:unknown,item:unknown,
    format:number,type:number,timeout:number,result:unknown
  ):number;
  entryDword(
    buffer:Uint8Array,offset:number,index:number
  ):number;
}

function readHeaderU16(buffer:Uint8Array,offset:number):number{
  if(offset+2>buffer.length){
    throw new RangeError('Native EEX extension table is truncated');
  }
  return buffer[offset]!|(buffer[offset+1]!<<8);
}

/** Original 0x481280 byte-for-byte `_memcmp` result. */
export const nativeMemcmp481280=defineNativeFunction(
  {
    address:'0x00481280',name:'_memcmp',
    evidence:'docs/native-main/pseudocode/00481280.c'
  },
  (first:Uint8Array,second:Uint8Array,sizeValue:number):-1|0|1=>{
    const size=sizeValue>>>0;
    if(size>first.length||size>second.length){
      throw new RangeError('Native memcmp input is truncated');
    }
    for(let index=0;index<size;index++){
      if(first[index]!==second[index]!)return first[index]!<second[index]!?-1:1;
    }
    return 0;
  }
);

export interface NativeDdeTransactionHost {
  transaction(
    data:Uint8Array,count:number,connection:unknown,item:unknown,
    format:number,type:number,timeout:number,result:unknown
  ):number;
}

/** Original 0x47C74E DdeClientTransaction import thunk. */
export const nativeDdeClientTransaction47c74e=defineNativeFunction(
  {
    address:'0x0047C74E',name:'DdeClientTransaction',
    evidence:'docs/native-main/pseudocode/0047c74e.c'
  },
  (
    data:Uint8Array,count:number,connection:unknown,item:unknown,
    format:number,type:number,timeout:number,result:unknown,
    host:NativeDdeTransactionHost
  ):number=>host.transaction(
    data,count>>>0,connection,item,format>>>0,type>>>0,
    timeout>>>0,result
  )|0
);

/**
 * Original 0x410273 EEX header and extension-table installation.
 *
 * The previous buffer at +0x20 is released before validation. Header types
 * above one, type-one subtype above two, or a non-EEX magic are rejected.
 * Type-zero/subtype-zero selects the fixed 0x10 body offset; otherwise the
 * extension chain advances to its zero terminator and sends type-one DDE
 * strings before storing the final body offset at +0x30.
 */
export const nativeInstallScriptHeader410273=defineNativeFunction(
  {
    address:'0x00410273',name:'FUN_00410273',
    evidence:
      'docs/native-main/pseudocode/00410273.c; exact 0x47C74E DDE argument ' +
      'order and 0x4865F0 entry-table access'
  },
  (
    state:NativeScriptHeaderState,buffer:Uint8Array,
    host:NativeScriptHeaderHost,bufferHandle:unknown=buffer.buffer
  ):0|1=>{
    if(state.bufferHandle!==undefined&&state.bufferHandle!==0){
      host.free(state.bufferHandle);
    }
    writeQueueI32(state,0x34,0);
    if(
      nativeMemcmp481280(
        buffer.subarray(0,4),Uint8Array.of(0x45,0x45,0x58,0),4
      )!==0
    )return 0;
    const kind=buffer[4]??0xff;
    if(kind>=2)return 0;
    if(kind===1&&(buffer[5]??0xff)>2)return 0;
    writeQueueI32(state,0x30,6);
    if(kind<2&&(buffer[5]??0xff)===0){
      writeQueueI32(state,0x30,0x10);
    }else{
      let offset=6;
      while(true){
        const tag=readHeaderU16(buffer,offset);
        const length=readHeaderU16(buffer,offset+2);
        const dataOffset=offset+4;
        if(dataOffset+length>buffer.length){
          throw new RangeError('Native EEX extension payload is truncated');
        }
        offset=dataOffset+length;
        if(tag===0)break;
        if(tag===1){
          const connection=host.ddeConnection();
          if(connection!==undefined&&connection!==0){
            const end=buffer.indexOf(0,dataOffset);
            const stop=end<0||end>dataOffset+length
              ?dataOffset+length
              :end+1;
            nativeDdeClientTransaction47c74e(
              buffer.subarray(dataOffset,stop),stop-dataOffset,
              connection,0,0,0x4050,0xffffffff,0,
              {
                transaction:(...args)=>host.ddeTransaction(...args)
              }
            );
          }
          writeQueueI32(state,0x34,1);
        }
      }
      writeQueueI32(state,0x30,offset);
    }
    state.bufferHandle=bufferHandle;
    const entry=host.entryDword(
      buffer,
      readQueueI32(state,0x30),
      readQueueI32(state,4)
    )>>>0;
    writeQueueI32(
      state,0x0c,
      (entry+readQueueI32(state,8))>>>0
    );
    writeQueueI32(state,0x28,1);
    return 1;
  }
);

export function nativeCurrentEexFileName(common:Uint8Array):string{
  const selector=common[7]??0;
  const high=Math.trunc(selector/0x14);
  const low=Math.trunc((selector%0x14)/2);
  return `${selector&1?'S':'R'}_${high}${low}.EEX`;
}

export interface NativeScriptFileHost extends NativeScriptHeaderHost {
  openFile(name:string):{
    handle:unknown;
    bytes:Uint8Array;
  }|undefined;
  allocate(size:number):{
    handle:unknown;
    bytes:Uint8Array;
  };
  readFile(
    file:unknown,destination:Uint8Array,offset:number,size:number
  ):number;
  closeFile(handle:unknown):void;
  showMessage(format:Uint8Array,...args:Uint8Array[]):void;
}

/**
 * Exact native format strings at 0x0048B3C4/0x0048B3DC. The selected EEX
 * filename is passed as the `%s` argument to 0x00474BD7.
 */
export const NATIVE_EEX_READ_FAILURE=Uint8Array.of(
  0xb6,0xc1,0xc8,0xa1,0xbe,0xe7,0xb1,0xbe,0xd7,0xca,0xc1,0xcf,
  0x22,0x25,0x73,0x22,0xca,0xa7,0xb0,0xdc,0xa1,0xa3,0
);

export const NATIVE_EEX_OUT_OF_MEMORY=Uint8Array.of(
  0xc4,0xda,0xb4,0xe6,0xb2,0xbb,0xd7,0xe3,0xa1,0xa3,0
);

function nativeAsciiBytes(value:string):Uint8Array{
  return Uint8Array.from(value,character=>character.charCodeAt(0)&0xff);
}

/**
 * Original 0x417ED2 current EEX file loader.
 *
 * The common byte +7 selects R_/S_ plus a two-digit scenario candidate.
 * File-open, allocation, full-read, parse, close and error-message side
 * effects retain the native success/failure order.
 */
export const nativeLoadCurrentEex417ed2=defineNativeFunction(
  {
    address:'0x00417ED2',name:'FUN_00417ed2',
    evidence:
      'docs/native-main/pseudocode/00417ed2.c; exact failure format strings ' +
      'at 0x0048B3C4/0x0048B3DC and 0x00486EF0'
  },
  (
    state:NativeScriptHeaderState,common:Uint8Array,
    host:NativeScriptFileHost
  ):0|1=>{
    const fileName=nativeCurrentEexFileName(common);
    const opened=host.openFile(fileName);
    if(!opened){
      host.showMessage(
        NATIVE_EEX_READ_FAILURE,nativeAsciiBytes(fileName)
      );
      return 0;
    }
    const size=opened.bytes.length;
    const allocation=host.allocate(size);
    if(!allocation.handle){
      host.showMessage(NATIVE_EEX_OUT_OF_MEMORY);
      host.closeFile(opened.handle);
      return 0;
    }
    const read=host.readFile(
      opened.handle,allocation.bytes,0,size
    )>>>0;
    host.closeFile(opened.handle);
    if(
      read===size
      &&nativeInstallScriptHeader410273(
        state,allocation.bytes,host,allocation.handle
      )!==0
    ){
      return 1;
    }
    host.free(allocation.handle);
    host.showMessage(
      NATIVE_EEX_READ_FAILURE,nativeAsciiBytes(fileName)
    );
    return 0;
  }
);

/**
 * Original 0x4180C1 script-queue advance wrapper.
 *
 * A successful branch selection advances with mode one and mode zero. Each
 * result equal to four runs the same global increment, EEX reload, virtual
 * reset and two interpreter cleanup callbacks in the original order.
 */
export const nativeAdvanceScriptQueue4180c1=defineNativeFunction(
  {
    address:'0x004180C1',name:'FUN_004180c1',
    evidence:
      'docs/native-main/pseudocode/004180c1.c; vtable 0x00486610 and ' +
      '0x00492F90 live state snapshot'
  },
  (
    state:NativeScriptQueueState,advanceHost:NativeScriptQueueHost,
    resetHost:NativeScriptQueueResetHost
  ):number=>{
    let result=0;
    const complete=():void=>{
      resetHost.call('418e30',0x004b0770);
      resetHost.call('417ed2');
      resetHost.call('virtual:0');
      resetHost.call('417966',state);
      resetHost.call('417980',state);
    };
    if(nativeSelectEexBranch(state,advanceHost)!==0){
      result=nativeAdvanceScriptRows41084e(
        state,1,0,advanceHost
      );
      if(result===4)complete();
    }
    if(readQueueI32(state,0x28)===0){
      result=nativeAdvanceScriptRows41084e(
        state,1,0,advanceHost
      );
      if(result===4)complete();
    }
    return result;
  }
);
