import {defineNativeFunction} from '../registry';
import {
  NATIVE_FILE_OPEN_ERROR_FORMAT,nativeMessageTail
} from './nativeMessages';

export interface NativeNamedFileState {
  bytes:Uint8Array;
}

export interface NativeNamedFileHost {
  open(record:NativeNamedFileState,path:unknown,mode:number):number;
  read(
    record:NativeNamedFileState,offset:number,size:number,
    destination:Uint8Array
  ):number;
  pathBytes(path:unknown):Uint8Array;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x41FB86 named-file open. A successful open reads the fixed
 * 0x100-byte header at object +0x10; failure invokes the native zero-mode
 * fatal cleanup path.
 */
export const nativeOpenNamedFile41fb86=defineNativeFunction(
  {
    address:'0x0041FB86',
    name:'FUN_0041fb86',
    evidence:
      'docs/native-main/pseudocode/0041fb86.c; exact open, 0x100-byte header ' +
      'read and zero-mode fatal branch'
  },
  (
    state:NativeNamedFileState,path:unknown,
    host:NativeNamedFileHost
  ):boolean=>{
    if(state.bytes.length<0x110){
      throw new RangeError('Native named-file state is truncated');
    }
    const opened=host.open(state,path,0);
    if(opened!==0){
      host.read(state,0x10,0x100,state.bytes.subarray(4,0x104));
    }else{
      host.call('42f699',nativeMessageTail(
        NATIVE_FILE_OPEN_ERROR_FORMAT,[host.pathBytes(path)]
      ),0);
    }
    return opened!==0;
  }
);

export interface NativeMediaWrapperHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x41F88F media-overlay wrapper. The native overlay object, main
 * window, video selector, four caller values, pacing flag one and reserved
 * zero are forwarded unchanged.
 */
export const nativePlayMediaOverlayWrapper41f88f=defineNativeFunction(
  {
    address:'0x0041F88F',
    name:'FUN_0041f88f',
    evidence:
      'docs/native-main/pseudocode/0041f88f.c; exact eight-value overlay ' +
      'forwarding contract'
  },
  (
    video:number,stop:number,resume:number,returnWithoutClose:number,
    host:NativeMediaWrapperHost
  ):number=>host.call(
    '41f4bd',0x00497a78,0x004b6a68,video&0xffff,
    stop|0,resume|0,returnWithoutClose|0,1,0
  )
);

export interface NativeFixedReadState {
  bytes:Uint8Array;
  stream:unknown;
}

export interface NativeFixedReadHost {
  read(
    stream:unknown,offset:number,size:number,destination:Uint8Array
  ):number;
}

/**
 * Original 0x402805 fixed 20-byte header read. On a full read, the unsigned
 * dword at +0x20 is divided by 50 in place.
 */
export const nativeReadFixedHeader402805=defineNativeFunction(
  {
    address:'0x00402805',
    name:'FUN_00402805',
    evidence:'docs/native-main/pseudocode/00402805.c'
  },
  (
    state:NativeFixedReadState,host:NativeFixedReadHost
  ):boolean=>{
    if(state.bytes.length<0x24){
      throw new RangeError('Native fixed-read state is truncated');
    }
    const count=host.read(
      state.stream,0,0x14,state.bytes.subarray(0x1c,0x30)
    );
    if(count===0x14){
      const view=new DataView(
        state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
      );
      view.setUint32(0x20,Math.trunc(view.getUint32(0x20,true)/0x32),true);
    }
    return count===0x14;
  }
);

export interface NativeThreadStartupState {
  exitCode:number;
}

export interface NativeThreadStartupHost {
  run():number;
}

/**
 * Original 0x402574 thread entry. Startup failure follows the zero-mode
 * cleanup, success follows the mode-two cleanup, and the thread exits with
 * the native dword at state +0.
 */
export const nativeRunThreadStartup402574=defineNativeFunction(
  {
    address:'0x00402574',
    name:'FUN_00402574',
    evidence:
      'docs/native-main/pseudocode/00402574.c; exact table-run cleanup and ' +
      'ExitThread code order'
  },
  (
    state:NativeThreadStartupState,
    host:NativeThreadStartupHost&{
      call(address:string,...args:unknown[]):number;
      exitThread(code:number):never;
    }
  ):never=>{
    if(host.run()===0)host.call('4025ae',state,0);
    else host.call('4036a0',state,2);
    return host.exitThread(state.exitCode|0);
  }
);

export const NATIVE_APPLICATION_ERROR_TITLE=
  '\u300c\u4e09\u56fd\u5fd7\u00b7\u66f9\u64cd\u4f20\u300d';

export interface NativeErrorDialogHost {
  showError(message:string,title:string,flags:number):void;
  call(address:string,...args:unknown[]):void;
}

/**
 * Original 0x419529 formatted execution-error dialog. The single `%s`
 * argument is the caller-supplied message; title and flags are the captured
 * native constants.
 */
export const nativeShowExecutionError419529=defineNativeFunction(
  {
    address:'0x00419529',
    name:'FUN_00419529',
    evidence:
      'docs/native-main/pseudocode/00419529.c; exact %s formatting, 0x2030 ' +
      'flags and 0x474BA7 follow-up'
  },
  (message:string,host:NativeErrorDialogHost):void=>{
    host.showError(message,NATIVE_APPLICATION_ERROR_TITLE,0x2030);
    host.call('474ba7');
  }
);
