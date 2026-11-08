import {defineNativeFunction} from '../registry';
import {
  nativeFindRuntimeTableEntry482f20,
  nativeExit481650,
  nativeLookupCrtTable484de0,
  type NativeCrtTableEntry
} from './crtSupportLeaves';

export type NativeCrtMathHandler=(...args:number[])=>void;

export interface NativeCrtMathTableEntry extends NativeCrtTableEntry {
  /** Native table +0, cleared for entries start..start+count on event 8. */
  exceptionCode:number;
  value:NativeCrtMathHandler|1|0|5;
}

export interface NativeCrtMathErrorState {
  /**
   * Native ten-entry, twelve-byte table at 0x0048F348. Entry +4 is the id used
   * by 0x484DE0 and entry +8 is the handler consumed by this function.
   */
  entries:NativeCrtMathTableEntry[];
  handlers:{
    event2:NativeCrtMathHandler|1|0;
    event15:NativeCrtMathHandler|1|0;
    event21:NativeCrtMathHandler|1|0;
    event22:NativeCrtMathHandler|1|0;
  };
  /** DAT_004BCCD4, preserved and cleared around events 4, 8 and 11. */
  threadState:number;
  /** DAT_0048F3CC, replaced by 0x8c around event 8 and then restored. */
  formatterState:number;
  /** DAT_0048F3C0 and DAT_0048F3C4. */
  clearStart:number;
  clearCount:number;
}

export interface NativeCrtMathErrorHost {
  exit(code:number,quick:number,cleanup:number):never;
}

/**
 * Original 0x484C60 CRT floating-point error dispatcher.
 *
 * Events 4, 8 and 11 come from the bounded native table. Events 2, 15, 21 and
 * 22 use independent global handler slots. After selecting the handler, the
 * native slot is cleared before invocation; event 8 additionally clears the
 * configured table range and temporarily supplies formatter value 0x8c.
 */
export const nativeDispatchMathError484c60=defineNativeFunction(
  {
    address:'0x00484C60',
    name:'FUN_00484c60',
    evidence:
      'docs/native-main/pseudocode/00484c60.c; original disassembly ' +
      'Ekd5.exe:0x00484c60; table bytes 0x0048F348..0x0048F3D0'
  },
  (
    event:number,
    state:NativeCrtMathErrorState,
    host:NativeCrtMathErrorHost
  ):number=>{
    let handler:NativeCrtMathHandler|1|0|5;
    let clearHandler:()=>void;
    let tableEntry:NativeCrtMathTableEntry|undefined;

    if(event===2){
      handler=state.handlers.event2;
      clearHandler=()=>{state.handlers.event2=0;};
    }else if(event===4||event===8||event===11){
      const found=nativeLookupCrtTable484de0(event,state);
      if(!found){
        throw new RangeError(
          `Native math-error table has no entry for event ${event}`
        );
      }
      tableEntry=found as NativeCrtMathTableEntry;
      handler=tableEntry.value;
      clearHandler=()=>{tableEntry!.value=0;};
    }else if(event===15){
      handler=state.handlers.event15;
      clearHandler=()=>{state.handlers.event15=0;};
    }else if(event===21){
      handler=state.handlers.event21;
      clearHandler=()=>{state.handlers.event21=0;};
    }else if(event===22){
      handler=state.handlers.event22;
      clearHandler=()=>{state.handlers.event22=0;};
    }else{
      return 0xffffffff;
    }

    if(handler===1)return 0;
    if(handler===0){
      return nativeExit481650(3,host);
    }
    if(handler===5){
      throw new RangeError(
        'Native 0x484C60 cannot dispatch table sentinel five'
      );
    }

    const tableEvent=event===4||event===8||event===11;
    let savedThread=state.threadState;
    let savedFormatter=state.formatterState;
    if(tableEvent){
      savedThread=state.threadState;
      state.threadState=0;
      if(event===8){
        savedFormatter=state.formatterState;
        state.formatterState=0x8c;
        if(
          state.clearStart<0
          ||state.clearCount<0
          ||state.clearStart+state.clearCount>state.entries.length
        ){
          throw new RangeError('Native math-error clear range is invalid');
        }
        for(
          let index=state.clearStart;
          index<state.clearStart+state.clearCount;
          index++
        ){
          state.entries[index]!.exceptionCode=0;
        }
      }else{
        clearHandler();
      }
    }else{
      clearHandler();
    }

    if(event===8)handler(8,state.formatterState);
    else handler(event);

    if(tableEvent){
      if(event===8)state.formatterState=savedFormatter;
      state.threadState=savedThread;
    }
    return 0;
  }
);

export interface NativeCrtMathExceptionHost {
  unhandledExceptionFilter(code:number):number;
}

const NATIVE_MATH_EXCEPTION_FORMATTERS=new Map<number,number>([
  [0xc000008e,0x83],
  [0xc0000090,0x81],
  [0xc0000091,0x84],
  [0xc0000093,0x85],
  [0xc000008d,0x82],
  [0xc000008f,0x86],
  [0xc0000092,0x8a]
]);

/**
 * Original 0x482DE0 structured-math exception bridge.
 *
 * The table lookup is by exception code. Zero and missing handlers are handed
 * to the platform filter. Handler sentinel 5 clears itself and returns one;
 * sentinel 1 returns -1. All other handlers run once, with event 8 clearing
 * the configured range and supplying the exception-specific formatter id.
 */
export const nativeHandleMathException482de0=defineNativeFunction(
  {
    address:'0x00482DE0',
    name:'fcn.00482de0',
    evidence:
      'original disassembly Ekd5.exe:0x00482de0; table lookup ' +
      '0x482F20 and handlers 0x484C60'
  },
  (
    exceptionCode:number,
    state:NativeCrtMathErrorState,
    host:NativeCrtMathExceptionHost
  ):number=>{
    const entry=nativeFindRuntimeTableEntry482f20(
      exceptionCode,state
    );
    if(!entry)return host.unhandledExceptionFilter(exceptionCode>>>0)|0;
    const handler=entry.value as NativeCrtMathHandler|1|0|5;
    if(handler===0){
      return host.unhandledExceptionFilter(exceptionCode>>>0)|0;
    }
    if(handler===5){
      entry.value=0;
      return 1;
    }
    if(handler===1)return 0xffffffff;

    const savedThread=state.threadState;
    state.threadState=exceptionCode>>>0;
    if(entry.id===8){
      if(
        state.clearStart<0
        ||state.clearCount<0
        ||state.clearStart+state.clearCount>state.entries.length
      ){
        throw new RangeError('Native math-exception clear range is invalid');
      }
      for(
        let index=state.clearStart;
        index<state.clearStart+state.clearCount;
        index++
      ){
        state.entries[index]!.exceptionCode=0;
      }
      const savedFormatter=state.formatterState;
      state.formatterState=
        NATIVE_MATH_EXCEPTION_FORMATTERS.get(entry.exceptionCode)??savedFormatter;
      handler(8,state.formatterState);
      state.formatterState=savedFormatter;
    }else{
      entry.value=0;
      handler(entry.id);
    }
    state.threadState=savedThread;
    return 0xffffffff;
  }
);
