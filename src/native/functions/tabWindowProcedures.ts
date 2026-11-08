import {defineNativeFunction} from '../registry';
import {
  nativeConfigBit10Clear,type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeDrawSystemFrameExtra,type NativeSystemDrawingHost
} from './uiDrawingWrappers';

export interface NativeTabWindowState extends NativeIndexedRecord {
  images:[unknown,unknown,unknown,unknown];
}

export interface NativeTabWindowProcHost extends NativeSystemDrawingHost {
  getDlgItem(dialog:unknown,id:number):unknown;
  moveWindow(
    window:unknown,x:number,y:number,width:number,height:number,
    repaint:number
  ):void;
  deleteObject(object:unknown):void;
  setClassLongA(window:unknown,index:number,value:unknown):void;
  loadImage(resource:number):unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):unknown;
  selectTab(
    image:unknown,index:number,tab:number,image2:unknown,lParam:number
  ):void;
}

function tabWindowProc(
  state:NativeTabWindowState,index:0|1|2|3,
  dialog:unknown,wParam:unknown,message:number,lParam:number,
  drawContext:unknown,drawWindow:unknown,
  resource:number,host:NativeTabWindowProcHost
):0{
  if(message<6){
    if(message===5){
      const child=host.getDlgItem(dialog,0x56b);
      host.moveWindow(child,1,1,0x30,0x30,0);
    }else if(message===2){
      host.deleteObject(state.images[index]);
    }
  }else if(message===0x110){
    const cursorWindow=host.getDlgItem(dialog,0x56b);
    host.setClassLongA(cursorWindow,-0xc,0x00497ff0);
    const image=host.loadImage(resource);
    state.images[index]=image;
    const imageWindow=host.getDlgItem(dialog,0x56b);
    host.sendMessage(imageWindow,0xf7,0,image);
  }else if(message===0x111){
    const image=state.images[index];
    host.selectTab(image,wParam as number,index,image,lParam&0xffff);
  }else if(
    message===0x135&&nativeConfigBit10Clear(state,index)
  ){
    nativeDrawSystemFrameExtra(
      drawContext,drawWindow,1,undefined,undefined,host
    );
  }
  return 0;
}

/** Original 0x4195AF tab page zero procedure. */
export const nativeTabWindowProc4195af=defineNativeFunction(
  {
    address:'0x004195AF',name:'FUN_004195af',
    evidence:'docs/native-main/pseudocode/004195af.c'
  },
  (
    state:NativeTabWindowState,dialog:unknown,wParam:unknown,
    message:number,lParam:number,drawContext:unknown,drawWindow:unknown,
    host:NativeTabWindowProcHost
  ):0=>tabWindowProc(
    state,0,dialog,wParam,message,lParam,drawContext,drawWindow,0x156,host
  )
);

/** Original 0x4199CB tab page one procedure. */
export const nativeTabWindowProc4199cb=defineNativeFunction(
  {
    address:'0x004199CB',name:'FUN_004199cb',
    evidence:'docs/native-main/pseudocode/004199cb.c'
  },
  (
    state:NativeTabWindowState,dialog:unknown,wParam:unknown,
    message:number,lParam:number,drawContext:unknown,drawWindow:unknown,
    host:NativeTabWindowProcHost
  ):0=>tabWindowProc(
    state,1,dialog,wParam,message,lParam,drawContext,drawWindow,0x157,host
  )
);

/** Original 0x419AE8 tab page two procedure. */
export const nativeTabWindowProc419ae8=defineNativeFunction(
  {
    address:'0x00419AE8',name:'FUN_00419ae8',
    evidence:'docs/native-main/pseudocode/00419ae8.c'
  },
  (
    state:NativeTabWindowState,dialog:unknown,wParam:unknown,
    message:number,lParam:number,drawContext:unknown,drawWindow:unknown,
    host:NativeTabWindowProcHost
  ):0=>tabWindowProc(
    state,2,dialog,wParam,message,lParam,drawContext,drawWindow,0x158,host
  )
);

/** Original 0x419C05 tab page three procedure. */
export const nativeTabWindowProc419c05=defineNativeFunction(
  {
    address:'0x00419C05',name:'FUN_00419c05',
    evidence:'docs/native-main/pseudocode/00419c05.c'
  },
  (
    state:NativeTabWindowState,dialog:unknown,wParam:unknown,
    message:number,lParam:number,drawContext:unknown,drawWindow:unknown,
    host:NativeTabWindowProcHost
  ):0=>tabWindowProc(
    state,3,dialog,wParam,message,lParam,drawContext,drawWindow,0x155,host
  )
);
