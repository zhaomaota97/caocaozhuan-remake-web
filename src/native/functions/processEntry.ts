import {defineNativeFunction} from '../registry';
import {
  nativeAmsgExit4819b0,nativeCleanupCrt4839b0,
  nativeCreateCrtHeap483bc0,nativeInitializeCrtTable482f70,
  nativeRunExitCallbacks481600
} from './crtSupportLeaves';
import {
  nativeCrtExitWrapper481630,
  type NativeCrtProcessExitState
} from './crtMemory';
import {
  nativeInitializeFileHandles4839c0,
  type NativeCrtFileHandleHost,
  type NativeCrtStartupInfo,
  type NativeCrtStartupState
} from './crtStartup';
import {
  nativeConvertEnvironmentStrings483370,
  nativeBuildEnvironmentPointers482fd0,
  type NativeCrtEnvironmentHost,
  type NativeCrtEnvironmentState,
  type NativeEnvironmentStringsHost,
  type NativeEnvironmentStringsState
} from './crtEnvironment';
import {
  nativeInitializeCommandLine4830c0,
  type NativeCommandLineInitializeHost,
  type NativeCommandLineLocaleState,
  type NativeCommandLineState
} from './crtCommandLine';
import {
  nativeStartApplication4755b4,
  type NativeApplicationStartHost
} from './uiLifecycle';

export interface NativeProcessEntryState {
  version:{
    platform:number;
    build:number;
    minor:number;
    major:number;
    combined:number;
  };
  heap:{heap?:unknown};
  fileHandles:NativeCrtStartupState;
  environmentStrings:NativeEnvironmentStringsState;
  environment:NativeCrtEnvironmentState;
  commandLine:NativeCommandLineState;
  commandLineLocale:NativeCommandLineLocaleState;
  crtExit:NativeCrtProcessExitState;
  exitCallbacks:{callback?:()=>void};
  application:{capturedReturnValue:number};
  errorState:{useTable:number};
  exceptionFrame:{token?:unknown};
}

export interface NativeProcessEntryHost
  extends NativeCrtFileHandleHost,NativeEnvironmentStringsHost,
    NativeCrtEnvironmentHost,NativeCommandLineInitializeHost,
    NativeCrtProcessExitStateHost {
  call(address:string,...args:unknown[]):number;
  exitProcess(code:number):never;
  getVersion():number;
  getCommandLineA():Uint8Array|undefined;
  getModuleHandleA():unknown;
  createHeap(flags:number,initial:number,maximum:number):unknown;
  initializeHeapTable():boolean;
  destroyHeap(heap:unknown):void;
  installExceptionFrame(target:number,handler:number):unknown;
  restoreExceptionFrame(token:unknown):void;
}

interface NativeCrtProcessExitStateHost
  extends NativeCrtFileHandleHost {
  dereference(address:number):unknown;
  invoke(callback:unknown):void;
  currentProcess():unknown;
  terminateProcess(process:unknown,code:number):void;
  exitProcess(code:number):void;
}

function commandLineByte(bytes:Uint8Array,offset:number):number{
  const value=bytes[offset];
  if(value===undefined){
    throw new RangeError(
      `Native entry command line is not NUL-terminated at ${offset}`
    );
  }
  return value;
}

function skipExecutableName(
  commandLine:Uint8Array,
  host:{call(address:string,...args:unknown[]):number}
):number{
  let index=0;
  if(commandLineByte(commandLine,index)===0x22){
    while(true){
      const current=index;
      index=current+1;
      const value=commandLineByte(commandLine,index);
      if(value===0x22||value===0)break;
      if(nativeInitializeCrtTable482f70(value,host)!==0)index=current+2;
    }
    if(commandLineByte(commandLine,index)===0x22)index++;
  }else{
    while(commandLineByte(commandLine,index)>0x20)index++;
  }
  while(commandLineByte(commandLine,index)!==0&&
    commandLineByte(commandLine,index)<0x21
  ){
    index++;
  }
  return index;
}

/**
 * Original 0x4817E0 executable process entry.
 *
 * CRT heap and handle initialization precede command-line/environment capture.
 * The two argv passes, environment pointer construction and exit callbacks then
 * run before WinMain receives the skipped-command-line pointer and show mode.
 * Captured platform exception frames remain an explicit host responsibility.
 */
export const nativeProcessEntry4817e0=defineNativeFunction(
  {
    address:'0x004817E0',
    name:'entry',
    evidence:
      'docs/native-main/pseudocode/004817e0.c; original disassembly ' +
      'Ekd5.exe:0x004817e0'
  },
  (
    state:NativeProcessEntryState,
    host:NativeProcessEntryHost
  ):void=>{
    state.exceptionFrame.token=host.installExceptionFrame(
      0x004877a8,0x00482c08
    );
    const version=host.getVersion()>>>0;
    state.version.build=version>>>16;
    state.version.minor=(version>>>8)&0xff;
    state.version.major=version&0xff;
    state.version.platform=(state.version.major*0x100+state.version.minor)>>>0;
    state.version.combined=state.version.platform;

    if(nativeCreateCrtHeap483bc0(state.heap,host)===0){
      nativeAmsgExit4819b0(0x1c,state.errorState,host);
      return;
    }
    nativeInitializeFileHandles4839c0(state.fileHandles,host);
    nativeCleanupCrt4839b0(host);

    const commandLine=host.getCommandLineA();
    state.commandLine.commandLine=commandLine;
    const environment=nativeConvertEnvironmentStrings483370(
      state.environmentStrings,host
    );
    state.environment.block=environment;
    if(!environment||!commandLine){
      nativeCrtExitWrapper481630(-1,state.crtExit,host);
      host.restoreExceptionFrame(state.exceptionFrame.token);
      return;
    }

    nativeInitializeCommandLine4830c0(
      state.commandLine,state.commandLineLocale,host
    );
    nativeBuildEnvironmentPointers482fd0(state.environment,host);
    nativeRunExitCallbacks481600(state.exitCallbacks,host);
    const commandLineOffset=skipExecutableName(commandLine,host);

    const startup=host.getStartupInfoA();
    const showWindow=(startup.flags??0)&1
      ?(startup.showWindow??0)&0xffff
      :0x0a;
    const module=host.getModuleHandleA();
    const result=nativeStartApplication4755b4(
      module,0,
      {
        call:(address,...args)=>host.call(address,...args),
        capturedReturnValue:state.application.capturedReturnValue
      },
      commandLine.subarray(commandLineOffset),showWindow
    );
    nativeCrtExitWrapper481630(result,state.crtExit,host);
    host.restoreExceptionFrame(state.exceptionFrame.token);
  }
);
