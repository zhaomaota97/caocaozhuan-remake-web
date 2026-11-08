import {defineNativeFunction} from '../registry';
import {
  nativeIsExecutable483e60,nativeIsReadable483e20,
  nativeIsWritable483e40,nativeLockedIndirectJump480bd0,
  nativeRelativeThrowInfo4826f0,nativeUnexpectedHandler482800
} from './crtSupportLeaves';

export interface NativeCppExceptionCopyRecord {
  /** EXCEPTION_RECORD.ExceptionInformation, native +0x18. */
  informationPointer:number;
}

export interface NativeCppExceptionCopyHost {
  isBadReadPointer(pointer:number,size:number):boolean;
  isBadWritePointer(pointer:number,size:number):boolean;
  isBadCodePointer(pointer:number):boolean;
  readByte(pointer:number):number;
  readI32(pointer:number):number;
  writeI32(pointer:number,value:number):void;
  memmove(destination:number,source:number,size:number):void;
  indirectCall(target:number,argument?:number):void;
  restoreExceptionList():void;
  call(address:string,...args:unknown[]):number;
  abort():never;
}

function unexpectedCppException(
  host:NativeCppExceptionCopyHost
):never{
  return nativeUnexpectedHandler482800({},host);
}

/**
 * Original 0x482460 C++ exception object copy and transfer helper.
 *
 * The handler descriptor must expose a type descriptor with a nonzero byte at
 * +8 and a nonzero frame offset. Stable exception pointers are copied directly;
 * volatile pointers are resolved through the target's relative throw-info
 * table. A target +0x18 cleanup address transfers control after the copy.
 */
export const nativeCopyCppException482460=defineNativeFunction(
  {
    address:'0x00482460',
    name:'FUN_00482460',
    evidence:
      'docs/native-main/pseudocode/00482460.c; original disassembly ' +
      'Ekd5.exe:0x00482460'
  },
  (
    record:NativeCppExceptionCopyRecord,
    frameBase:number,
    handlerAddress:number,
    targetAddress:number,
    host:NativeCppExceptionCopyHost
  ):void=>{
    const typePointer=host.readI32((handlerAddress+4)>>>0)>>>0;
    const frameOffset=host.readI32((handlerAddress+8)>>>0)>>>0;
    if(
      typePointer===0
      ||host.readByte((typePointer+8)>>>0)===0
      ||frameOffset===0
    )return;

    const destination=(frameBase+0xc+frameOffset)>>>0;
    const readable=()=>nativeIsReadable483e20(
      record.informationPointer,1,host
    );
    const writable=()=>nativeIsWritable483e40(destination,1,host);
    const throwInfo=()=>[
      host.readI32((targetAddress+8)>>>0),
      host.readI32((targetAddress+0xc)>>>0)
    ] as const;
    const targetFlags=host.readByte(targetAddress);
    const size=host.readI32((targetAddress+0x14)>>>0)>>>0;
    const cleanup=host.readI32((targetAddress+0x18)>>>0)>>>0;

    if((targetFlags&1)===0&&cleanup===0){
      if(!readable()||!writable())return unexpectedCppException(host);
      const source=nativeRelativeThrowInfo4826f0(
        record.informationPointer,throwInfo(),host
      )>>>0;
      host.memmove(destination,source,size);
      return;
    }

    if((targetFlags&1)!==0){
      if(!readable()||!writable())return unexpectedCppException(host);
      host.memmove(destination,record.informationPointer,size);
      if(size!==4)return;
      const value=host.readI32(destination)>>>0;
      if(value===0)return;
      const adjusted=nativeRelativeThrowInfo4826f0(
        value,throwInfo(),host
      )>>>0;
      host.writeI32(destination,adjusted);
      return;
    }

    if(
      !readable()
      ||!writable()
      ||!nativeIsExecutable483e60(cleanup,host)
    ){
      return unexpectedCppException(host);
    }
    const source=nativeRelativeThrowInfo4826f0(
      record.informationPointer,throwInfo(),host
    )>>>0;
    host.memmove(destination,source,size);
    nativeLockedIndirectJump480bd0(destination,cleanup,host);
  }
);
