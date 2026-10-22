import {defineNativeFunction} from '../registry';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';
import type {NativeRectValue} from './toolbarControl';

export interface NativeWindowSizeHost {
  isWindow(window:unknown):boolean;
  windowRect(window:unknown):NativeRectValue;
}

/** Original 0x470431 window-size query with a zero-size fallback. */
export const nativeQueryWindowSize=defineNativeFunction(
  {
    address:'0x00470431',name:'FUN_00470431',
    evidence:'docs/native-main/pseudocode/00470431.c'
  },
  (
    state:{window:unknown},output:{width:number;height:number},
    host:NativeWindowSizeHost
  )=>{
    let width=0,height=0;
    if(host.isWindow(state.window)){
      const rect=host.windowRect(state.window);
      width=rect.right-rect.left;
      height=rect.bottom-rect.top;
    }
    output.width=width;
    output.height=height;
    return output;
  }
);

export interface NativeCdAudioPositionHost {
  getPlayingPosition(
    device:number,digits:Uint8Array
  ):boolean;
}

/** Original 0x47454C CD-audio primary-position digit query. */
export const nativeCdAudioPosition=defineNativeFunction(
  {
    address:'0x0047454C',name:'FUN_0047454C',
    evidence:'docs/native-main/pseudocode/0047454c.c'
  },
  (
    state:{bytes:Uint8Array},host:NativeCdAudioPositionHost
  ):number=>{
    if(state.bytes.length<0x20){
      throw new RangeError('Native CD-audio state is truncated');
    }
    const device=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(4,true);
    const digits=state.bytes.subarray(0x1c,0x20);
    return host.getPlayingPosition(device,digits)
      ?digits[0]!
      :0xffffffff;
  }
);

export interface NativeConfirmMessageHost {
  mainWindow():unknown;
  titleAt(address:number):string;
  showMessageBox(
    window:unknown,text:string,title:string,flags:number
  ):number;
}

/** Original 0x474C11 formatted confirmation MessageBox return test. */
export const nativeShowConfirmMessage=defineNativeFunction(
  {
    address:'0x00474C11',name:'FUN_00474c11',
    evidence:'docs/native-main/pseudocode/00474c11.c'
  },
  (
    format:Uint8Array,args:readonly NativeFormatArgument[],
    host:NativeConfirmMessageHost
  ):boolean=>{
    const bytes=nativeFormatTextVarargs(format,args);
    const text=new TextDecoder('gbk').decode(bytes);
    return host.showMessageBox(
      host.mainWindow(),text,host.titleAt(0x0048e8ac),0x2035
    )===4;
  }
);

export interface NativeControlRedrawHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  redrawWindow(window:unknown,flags:number):void;
}

const unitInfoPageControls=[0x560,0x564,0x565] as const;

/** Original 0x47963C three page-control redraws. */
export const nativeRedrawUnitInfoPages=defineNativeFunction(
  {
    address:'0x0047963C',name:'FUN_0047963c',
    evidence:'docs/native-main/pseudocode/0047963c.c'
  },
  (dialog:unknown,host:NativeControlRedrawHost):void=>{
    for(const controlId of unitInfoPageControls){
      host.redrawWindow(host.dialogItem(dialog,controlId),1);
    }
  }
);

/** Original 0x47993A selection-window command one. */
export const nativeRequestSelectionWindowCommand=defineNativeFunction(
  {
    address:'0x0047993A',name:'FUN_0047993a',
    evidence:'docs/native-main/pseudocode/0047993a.c'
  },
  (
    state:{window:unknown},
    host:{sendMessage(
      window:unknown,message:number,wParam:number,lParam:number
    ):number}
  ):void=>{
    host.sendMessage(state.window,0x111,1,0);
  }
);

export interface NativeSelectionWindowState {
  window?:unknown;
  selectedSlot:number;
}

export interface NativeSelectionWindowHost {
  isWindow(window:unknown):boolean;
  createDialog(
    instance:unknown,resource:number,parent:unknown,
    procedure:number,parameter:number
  ):unknown;
  showWindow(window:unknown,command:number):void;
}

/** Original 0x479B59 selection-window creation and initial hide. */
export const nativeCreateSelectionWindow=defineNativeFunction(
  {
    address:'0x00479B59',name:'FUN_00479b59',
    evidence:'docs/native-main/pseudocode/00479b59.c'
  },
  (
    state:NativeSelectionWindowState,host:NativeSelectionWindowHost
  ):0|1=>{
    state.selectedSlot=0;
    if(!host.isWindow(state.window)){
      state.window=host.createDialog(
        0,0xa6,0,0x00479164,0
      );
      if(!state.window)return 0;
    }
    host.showWindow(state.window,0);
    return 1;
  }
);
