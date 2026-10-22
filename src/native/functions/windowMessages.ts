import {defineNativeFunction} from '../registry';

export interface NativeMessageWaitState {
  bytes:Uint8Array;
}

function writeMessageWaitDword(
  state:NativeMessageWaitState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native message-wait state is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

function readMessageWaitDword(
  state:NativeMessageWaitState,offset:number
):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native message-wait state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getInt32(offset,true);
}

export interface NativeMessageWaitHost {
  dispatchMessage():void;
}

/**
 * Original 0x47C4A5 wait setter. A nonzero target with a nonzero +8 state
 * pumps messages until the +0x14 completion field becomes nonzero.
 */
export const nativeSetMessageWaitTarget=defineNativeFunction(
  {
    address:'0x0047C4A5',
    name:'FUN_0047c4a5',
    evidence:'docs/native-main/pseudocode/0047c4a5.c'
  },
  (
    state:NativeMessageWaitState,value:number,host:NativeMessageWaitHost
  ):void=>{
    writeMessageWaitDword(state,0x10,value);
    if(readMessageWaitDword(state,8)!==0&&value!==0){
      while(readMessageWaitDword(state,0x14)===0)host.dispatchMessage();
    }
  }
);

export interface NativeKeyQueue {
  buffer:Uint16Array;
  writeIndex:number;
  count:number;
}

/** Original 0x47F220 bounded native keyboard FIFO write. */
export const nativeEnqueueWindowKey=defineNativeFunction(
  {
    address:'0x0047F220',name:'FUN_0047f220',
    evidence:'docs/native-main/pseudocode/0047f220.c'
  },
  (queue:NativeKeyQueue,value:number):void=>{
    if(queue.buffer.length<0x10)throw new RangeError('Native key queue is truncated');
    if(queue.count>=0x10)return;
    queue.buffer[queue.writeIndex]=value&0xffff;
    queue.writeIndex=(queue.writeIndex+1)&0x0f;
    queue.count++;
  }
);

export interface NativeCommandEnqueueHost {
  enqueue(value:number):void;
}

/** Original 0x47F210 command enqueue adapter. */
export const nativeEnqueueWindowCommand=defineNativeFunction(
  {
    address:'0x0047F210',name:'FUN_0047f210',
    evidence:'docs/native-main/pseudocode/0047f210.c'
  },
  (value:number,host:NativeCommandEnqueueHost):void=>{
    host.enqueue(value&0xff);
  }
);

export interface NativeChildListRefreshState {
  control:unknown;
}

export interface NativeChildListRefreshHost {
  sendMessage(
    control:unknown,message:number,wParam:number,lParam:number
  ):unknown;
}

/**
 * Original 0x46403F list refresh. The embedded control at +0x10 receives
 * LVM_UPDATE with all message arguments zero.
 */
export const nativeRefreshChildList=defineNativeFunction(
  {
    address:'0x0046403F',name:'FUN_0046403f',
    evidence:'docs/native-main/pseudocode/0046403f.c'
  },
  (
    state:NativeChildListRefreshState,host:NativeChildListRefreshHost
  ):void=>{
    host.sendMessage(state.control,0x102a,0,0);
  }
);

const NATIVE_VIRTUAL_KEYS=new Map<number,number>([
  [0x21,0x4900],[0x22,0x5100],[0x23,0x4f00],[0x24,0x4700],
  [0x25,0x4b00],[0x26,0x4800],[0x27,0x4d00],[0x28,0x5000],
  [0x2d,0x5200],[0x2e,0x5300]
]);

/** Original 0x47F24B virtual-key translation and enqueue. */
export const nativeTranslateWindowKey=defineNativeFunction(
  {
    address:'0x0047F24B',name:'FUN_0047f24b',
    evidence:'docs/native-main/pseudocode/0047f24b.c'
  },
  (key:number,host:NativeCommandEnqueueHost):void=>{
    const value=key&0xffff;
    let translated=0;
    if(value<0x70||value>0x79){
      translated=NATIVE_VIRTUAL_KEYS.get(value)??0;
    }else{
      translated=(value&0x0f)+0x3b00;
    }
    if(translated!==0)host.enqueue(translated&0xffff);
  }
);

export interface NativeMessagePumpHost {
  pumpOne():void;
}

/** Original 0x47EAC4 peek/translate/dispatch gate. */
export const nativePumpWindowMessages=defineNativeFunction(
  {
    address:'0x0047EAC4',name:'FUN_0047eac4',status:'partial',
    evidence:'docs/native-main/pseudocode/0047eac4.c'
  },
  (host:NativeMessagePumpHost):void=>{
    host.pumpOne();
  }
);

/** Original 0x47EA6A non-blocking native input availability check. */
export const nativeWindowInputPending=defineNativeFunction(
  {
    address:'0x0047EA6A',name:'FUN_0047ea6a',status:'partial',
    evidence:'docs/native-main/pseudocode/0047ea6a.c'
  },
  (queue:NativeKeyQueue,host:NativeMessagePumpHost):boolean=>{
    nativePumpWindowMessages(host);
    return queue.count!==0;
  }
);

export interface NativeWindowInputValue {
  value:number;
  prefix:number;
}

/**
 * Original 0x47EA7B blocking queue read. The host message pump is the only
 * browser-specific boundary; queue count and read-index arithmetic are native.
 */
export const nativeReadWindowInput=defineNativeFunction(
  {
    address:'0x0047EA7B',name:'FUN_0047ea7b',status:'partial',
    evidence:'docs/native-main/pseudocode/0047ea7b.c'
  },
  (queue:NativeKeyQueue,readIndex:number,host:NativeMessagePumpHost):NativeWindowInputValue=>{
    while(queue.count===0)nativePumpWindowMessages(host);
    const value=queue.buffer[readIndex&0x0f];
    if(value===undefined)throw new RangeError('Native key queue read is out of range');
    queue.count--;
    return {value,prefix:0};
  }
);

export interface NativePaintHookState {
  paintHook:((visible:boolean)=>void)|undefined;
}

/** Original 0x47EABA root-window paint callback assignment. */
export const nativeSetWindowPaintHook=defineNativeFunction(
  {
    address:'0x0047EABA',name:'FUN_0047eaba',
    evidence:'docs/native-main/pseudocode/0047eaba.c'
  },
  (
    state:NativePaintHookState,hook:((visible:boolean)=>void)|undefined
  ):void=>{
    state.paintHook=hook;
  }
);

export interface NativeGraphicsCleanupState {
  surfaces:ArrayLike<unknown>;
  palette:unknown|undefined;
}

export interface NativeGraphicsCleanupHost {
  releaseSurface(index:number):void;
  clearSurface(index:number):void;
  restoreMapMode():void;
  restoreObject(kind:'a'|'b'):void;
  deleteObject(kind:'surface'|'backing'|'palette'):void;
  deleteDeviceContext():void;
}

/** Original 0x47D107 graphics and palette teardown. */
export const nativeCleanupWindowGraphics=defineNativeFunction(
  {
    address:'0x0047D107',name:'FUN_0047d107',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0047d107.c'
  },
  (
    state:NativeGraphicsCleanupState,host:NativeGraphicsCleanupHost
  ):void=>{
    if(state.surfaces.length>0&&state.surfaces[0]){
      for(let index=0;index<state.surfaces.length;index++){
        host.releaseSurface(index);
        host.clearSurface(index);
      }
      host.restoreMapMode();
      host.restoreObject('a');
      host.restoreObject('b');
      host.deleteObject('surface');
      host.deleteDeviceContext();
      host.deleteObject('backing');
    }
    if(state.palette){
      host.deleteObject('palette');
      state.palette=undefined;
    }
  }
);

export interface NativeRootWindowProcState {
  keyboard:NativeKeyQueue;
  quitCode:number;
  menuActive:boolean;
  mouseFlags:number;
  paintHook:((visible:boolean)=>void)|undefined;
  palette:unknown|undefined;
  paletteSyncEnabled:boolean;
  surfaces:ArrayLike<unknown>;
}

export interface NativeRootWindowProcHost {
  defWindowProc(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
  cleanupGraphics():void;
  postQuit(code:number):void;
  beginPaint(window:unknown):unknown;
  selectPalette(context:unknown,palette:unknown):void;
  realizePalette(context:unknown):number;
  endPaint(window:unknown,context:unknown):void;
  findSurface(window:unknown):number;
  blitSurface(
    index:number,x:number,y:number,width:number,height:number
  ):void;
  surfaceWidth(index:number):number;
  surfaceHeight(index:number):number;
  invalidate(window:unknown):void;
  restoreMenuResources():void;
  rebuildPalette():void;
  applyPalette(index:number):void;
  getContext(window:unknown):unknown;
  releaseContext(window:unknown,context:unknown):void;
}

/**
 * Original 0x47EF5F root window procedure. It preserves message-range
 * branching, fallthrough to DefWindowProc, immediate-return messages, mouse
 * state bits, palette realization and quota tail behavior.
 */
export const nativeRootWindowProc=defineNativeFunction(
  {
    address:'0x0047EF5F',name:'FUN_0047ef5f',status:'partial',
    evidence:'docs/native-main/pseudocode/0047ef5f.c'
  },
  (
    state:NativeRootWindowProcState,window:unknown,message:number,
    wParam:unknown,lParam:number,host:NativeRootWindowProcHost
  ):number=>{
    if(message<6){
      if(message===5){
        if(wParam===1){
          state.menuActive=true;
        }else if(wParam===0&&state.menuActive){
          state.menuActive=false;
          host.restoreMenuResources();
        }
      }else if(message===2){
        host.cleanupGraphics();
        host.postQuit(state.quitCode);
        return 0;
      }
      return host.defWindowProc(window,message,wParam,lParam);
    }
    if(message<0x10){
      if(message!==0x0f){
        if(message===6){
          state.paintHook?.(wParam!==0);
        }else if(message===7){
          host.invalidate(window);
          return 0;
        }
        return host.defWindowProc(window,message,wParam,lParam);
      }
      const context=host.beginPaint(window);
      if(state.palette){
        host.selectPalette(context,state.palette);
        host.realizePalette(context);
      }
      const index=host.findSurface(window);
      host.blitSurface(
        index,0,0,host.surfaceWidth(index),host.surfaceHeight(index)
      );
      host.endPaint(window,context);
      return 0;
    }
    if(message<0x15){
      if(message!==0x14&&message===0x10){
        state.paintHook?.(false);
      }
      return 0;
    }
    if(message<0x101){
      if(message!==0x100){
        if(message===0x7e)host.rebuildPalette();
        return host.defWindowProc(window,message,wParam,lParam);
      }
      nativeTranslateWindowKey(Number(wParam),{
        enqueue:(value)=>nativeEnqueueWindowKey(state.keyboard,value)
      });
      return 0;
    }
    if(message!==0x102){
      if(message===0x201)state.mouseFlags|=1;
      else if(message===0x202)state.mouseFlags&=~1;
      else if(message===0x204)state.mouseFlags|=2;
      else if(message===0x205)state.mouseFlags&=~2;
      else if(message===0x30f||(message===0x311&&wParam!==window)){
        if(state.paletteSyncEnabled&&state.surfaces.length>0){
          for(let index=0;index<state.surfaces.length;index++){
            host.applyPalette(index);
          }
        }
        const context=host.getContext(window);
        if(state.palette)host.selectPalette(context,state.palette);
        const realized=host.realizePalette(context);
        host.releaseContext(window,context);
        if(realized!==0){
          host.invalidate(window);
          return realized;
        }
        return 0;
      }
      return host.defWindowProc(window,message,wParam,lParam);
    }
    nativeEnqueueWindowCommand(Number(wParam)&0xff,{
      enqueue:(value)=>nativeEnqueueWindowKey(state.keyboard,value)
    });
    return 0;
  }
);

export interface NativeMessagePumpMode2Host extends NativeMessagePumpHost {
  peekMessage():
    |{message:number;wParam:unknown;lParam:number}
    |undefined;
  translateMessage(message:{message:number;wParam:unknown;lParam:number}):void;
  dispatchMessage(message:{message:number;wParam:unknown;lParam:number}):void;
}

/**
 * Original 0x47EAF5 message-pump mode dispatcher. Mode one drains the native
 * key queue; mode two peeks/translates/dispatches until empty while folding
 * mouse press/release messages into the persistent mouse flag dword.
 */
export const nativeDrainWindowMessages=defineNativeFunction(
  {
    address:'0x0047EAF5',name:'FUN_0047eaf5',
    evidence:'docs/native-main/pseudocode/0047eaf5.c'
  },
  (
    mode:number,queue:NativeKeyQueue,mouse:{flags:number},
    host:NativeMessagePumpMode2Host
  ):void=>{
    if(mode===1){
      while(nativeWindowInputPending(queue,host)){
        const readIndex=(queue.writeIndex-queue.count)&0x0f;
        nativeReadWindowInput(queue,readIndex,host);
      }
      return;
    }
    if(mode!==2)return;
    while(true){
      const message=host.peekMessage();
      if(!message)break;
      const forwarded={...message};
      if(message.message===0x201)mouse.flags|=1;
      else if(message.message===0x202)mouse.flags&=~1;
      else if(message.message===0x204)mouse.flags|=2;
      else if(message.message===0x205)mouse.flags&=~2;
      if(
        message.message===0x201||message.message===0x202
        ||message.message===0x204||message.message===0x205
      )forwarded.message=0;
      host.translateMessage(forwarded);
      host.dispatchMessage(forwarded);
    }
  }
);

export interface NativeDrainAndPumpHost extends NativeMessagePumpMode2Host {}

function drainAndPump(
  mode:number,queue:NativeKeyQueue,mouse:{flags:number},
  host:NativeDrainAndPumpHost
):void{
  nativeDrainWindowMessages(mode,queue,mouse,host);
  nativePumpWindowMessages(host);
}

/** Original 0x42C557 mode-two drain followed by one message pump. */
export const nativeDrainMouseMessages=defineNativeFunction(
  {
    address:'0x0042C557',
    name:'FUN_0042c557',
    evidence:'docs/native-main/pseudocode/0042c557.c'
  },
  (
    queue:NativeKeyQueue,mouse:{flags:number},host:NativeDrainAndPumpHost
  ):void=>drainAndPump(2,queue,mouse,host)
);

/** Original 0x42C89C mode-one key drain followed by one message pump. */
export const nativeDrainKeyboardMessages=defineNativeFunction(
  {
    address:'0x0042C89C',
    name:'FUN_0042c89c',
    evidence:'docs/native-main/pseudocode/0042c89c.c'
  },
  (
    queue:NativeKeyQueue,mouse:{flags:number},host:NativeDrainAndPumpHost
  ):void=>drainAndPump(1,queue,mouse,host)
);
