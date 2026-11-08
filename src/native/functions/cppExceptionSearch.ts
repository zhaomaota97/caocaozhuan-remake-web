import {defineNativeFunction} from '../registry';
import {
  nativeCompareStrings481330,
  nativeIsCppException482430,
  nativeDispatchSeh480d10,
  nativeFindExceptionRegion480e70,
  nativeTerminateHandler482770,
  nativeUnexpectedHandler482800,
  nativeUnwindCallback482670,
  type NativeExceptionRecord,
  type NativeExceptionTableEntry
} from './crtSupportLeaves';

export interface NativeCppCatchType {
  /** Native type-descriptor address used for pointer equality. */
  pointer?:number;
  /** Bytes beginning at native type descriptor +8. */
  name?:Uint8Array;
  /** Byte +8 in the native type descriptor; zero selects this catch. */
  namePresent:boolean;
}

export interface NativeCppCatchDescriptor {
  /** Native catch descriptor byte +0. */
  flags?:number;
  typeDescriptor?:NativeCppCatchType;
}

export interface NativeCppCatchRegionData {
  /** Native region +0xC: number of sixteen-byte catch descriptors. */
  catchCount:number;
  descriptors:readonly NativeCppCatchDescriptor[];
}

export interface NativeCppCatchRegion extends NativeExceptionTableEntry {
  data?:NativeCppCatchRegionData;
}

export interface NativeCppCatchRegionState {
  entries:NativeCppCatchRegion[];
}

export interface NativeCppHandlerSearchHost {
  dispatchException(code:number,context:unknown):number;
  restoreExceptionList():void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4820A0 C++ catch-region search and transfer.
 *
 * The optional global SEH handler runs before region search. Matching regions
 * consider their final catch descriptor: a null type descriptor, or one whose
 * +8 name byte is zero, transfers through 0x482250 with target pointer zero.
 */
export const nativeSearchCppCatch4820a0=defineNativeFunction(
  {
    address:'0x004820A0',
    name:'FUN_004820a0',
    evidence:
      'docs/native-main/pseudocode/004820a0.c; original disassembly ' +
      'Ekd5.exe:0x004820a0; calls 0x480D10, 0x480E70 and 0x482250'
  },
  (
    record:NativeExceptionRecord,
    registration:unknown,
    context:unknown,
    dispatcher:unknown,
    table:NativeCppCatchRegionState,
    pc:number,
    scanLevel:number,
    scanValue:unknown,
    state:{customSehHandler:boolean},
    host:NativeCppHandlerSearchHost
  ):void=>{
    if(state.customSehHandler){
      const handled=nativeDispatchSeh480d10(
        record,registration,context,dispatcher,table,scanLevel,scanValue,host
      );
      if(handled!==0)return;
    }

    const bounds={start:0,end:0};
    nativeFindExceptionRegion480e70(
      table,scanLevel,pc,bounds
    );
    while(bounds.start<bounds.end){
      const region=table.entries[bounds.start];
      if(!region)throw new RangeError(
        `Missing native catch region ${bounds.start}`
      );
      if(
        region.tryStart<=pc
        &&pc<=region.tryEnd
        &&region.data
        &&region.data.catchCount>0
      ){
        const descriptor=
          region.data.descriptors[region.data.catchCount-1];
        if(!descriptor)throw new RangeError(
          'Native catch descriptor array is truncated'
        );
        if(
          !descriptor.typeDescriptor
          ||!descriptor.typeDescriptor.namePresent
        ){
          host.call(
            '482250',record,registration,context,dispatcher,table,
            descriptor,undefined,region,scanLevel,scanValue
          );
        }
      }
      bounds.start++;
    }
  }
);

export interface NativeCppThrownType {
  /** Native pointer passed as the target of 0x482250. */
  pointer:number;
  /** Native descriptor byte +0. */
  flags:number;
  /** Native descriptor dword +4, used for pointer equality. */
  typePointer:number;
  /** Bytes beginning at type descriptor +8. */
  name:Uint8Array;
}

export interface NativeCppThrownInfo {
  /** Dword at ExceptionInformation[2]. */
  objectFlags:number;
  types:readonly NativeCppThrownType[];
}

export interface NativeCppDispatcherState
  extends NativeCppCatchRegionState {
  /** Native dispatcher dword +4. */
  maxState:number;
  currentException?:{
    record:NativeExceptionRecord;
    frame:unknown;
    readable:boolean;
  };
  unwindCallback?:()=>void;
  terminateCallback?:()=>void;
  customSehHandler:boolean;
}

export interface NativeCppDispatcherHost extends NativeCppHandlerSearchHost {
  isBadReadPointer(pointer:number,size:number):boolean;
  readThrownInfo(pointer:number):NativeCppThrownInfo;
  indirectJump(target:()=>void,argument:unknown):void;
  abort():never;
}

function cppCatchMatches(
  descriptor:NativeCppCatchDescriptor,
  thrown:NativeCppThrownType,
  objectFlags:number
):boolean{
  const catchType=descriptor.typeDescriptor;
  if(catchType&&catchType.namePresent){
    if(
      catchType.pointer===undefined
      ||(
        catchType.pointer!==thrown.typePointer
        &&nativeCompareStrings481330(
          catchType.name??Uint8Array.of(0),thrown.name
        )!==0
      )
    )return false;
  }
  const flags=descriptor.flags??0;
  if((thrown.flags&2)!==0&&(flags&8)===0)return false;
  if((objectFlags&1)!==0&&(flags&1)===0)return false;
  if((objectFlags&2)!==0&&(flags&2)===0)return false;
  return true;
}

/**
 * Original 0x481DF0 C++ exception dispatcher.
 *
 * A rethrow record (information[2] zero) is replaced by the current exception
 * and its establisher frame. Matching catch regions call 0x482250 with the
 * first compatible thrown type. The captured flag then selects unwind or the
 * ordinary 0x4820A0 search.
 */
export const nativeDispatchCppException481df0=defineNativeFunction(
  {
    address:'0x00481DF0',
    name:'FUN_00481df0',
    evidence:
      'docs/native-main/pseudocode/00481df0.c; original disassembly ' +
      'Ekd5.exe:0x00481df0'
  },
  (
    record:NativeExceptionRecord,
    registration:{stateLevel:number},
    third:unknown,
    fourth:unknown,
    dispatcher:NativeCppDispatcherState,
    handlerFlag:number,
    scanLevel:number,
    extra:unknown,
    state:NativeCppDispatcherState,
    host:NativeCppDispatcherHost
  ):void=>{
    const level=registration.stateLevel|0;
    if(level<-1||dispatcher.maxState<=level){
      return nativeUnexpectedHandler482800({},host);
    }

    let activeRecord=record;
    let activeThird=third;
    if(nativeIsCppException482430(record)===1){
      const current=state.currentException;
      if(!current)return;
      activeRecord=current.record;
      activeThird=current.frame;
      if(
        !current.readable
        ||host.isBadReadPointer(
          activeRecord.information[2]??0,1
        )
      ){
        return nativeUnexpectedHandler482800({},host);
      }
      if(nativeIsCppException482430(activeRecord)===1){
        return nativeUnexpectedHandler482800({},host);
      }
    }

    if(
      activeRecord.code===0xe06d7363
      &&activeRecord.numberParameters===3
      &&activeRecord.information[0]===0x19930520
      &&(activeRecord.information[2]??0)!==0
    ){
      const bounds={start:0,end:0};
      nativeFindExceptionRegion480e70(
        dispatcher,scanLevel,level,bounds
      );
      const thrown=host.readThrownInfo(activeRecord.information[2]!);
      while(bounds.start<bounds.end){
        const region=dispatcher.entries[bounds.start];
        if(!region)throw new RangeError(
          `Missing native C++ catch region ${bounds.start}`
        );
        if(
          region.tryStart<=level&&level<=region.tryEnd
          &&region.data&&region.data.catchCount>0
        ){
          for(
            let index=0;
            index<region.data.catchCount;
            index++
          ){
            const descriptor=region.data.descriptors[index];
            if(!descriptor)throw new RangeError(
              'Native C++ catch descriptor array is truncated'
            );
            const match=thrown.types.find(candidate=>
              cppCatchMatches(
                descriptor,candidate,thrown.objectFlags
              )
            );
            if(match){
              host.call(
                '482250',activeRecord,registration,activeThird,fourth,
                dispatcher,descriptor,match.pointer,region,scanLevel,extra
              );
              break;
            }
          }
        }
        bounds.start++;
      }
      if(handlerFlag===0)return;
      nativeUnwindCallback482670(
        {callback:state.unwindCallback,argument:activeRecord},host
      );
      return;
    }

    if(handlerFlag!==0){
      nativeTerminateHandler482770(
        {callback:state.terminateCallback},host
      );
      return;
    }
    nativeSearchCppCatch4820a0(
      activeRecord,registration,activeThird,fourth,dispatcher,
      level,scanLevel,extra,state,host
    );
  }
);
