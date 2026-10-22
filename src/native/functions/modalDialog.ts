import {defineNativeFunction} from '../registry';
import {nativeRestoreMenuOwnerActivation,type NativeMenuOwnerNode}
  from './menuOwner';

export interface NativeModalRecord {
  bytes:Uint8Array;
}

function readU8(record:NativeModalRecord,offset:number):number{
  if(offset>=record.bytes.length){
    throw new RangeError('Native modal record is truncated');
  }
  return record.bytes[offset]!;
}

function writeU8(
  record:NativeModalRecord,offset:number,value:number
):void{
  if(offset>=record.bytes.length){
    throw new RangeError('Native modal record is truncated');
  }
  record.bytes[offset]=value&255;
}

function readU32(record:NativeModalRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native modal record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeModalRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native modal record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

export interface NativeModalPanelHost {
  isWindowVisible(window:number):boolean;
  updateCharBold():void;
  showWindow(window:number,command:number):void;
}

/** Original 0x46EDBA result-panel visibility selection. */
export const nativeSelectModalResultPanel=defineNativeFunction(
  {
    address:'0x0046EDBA',
    name:'FUN_0046edba',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046edba.c'
  },
  (
    controller:NativeModalRecord,mode:number,host:NativeModalPanelHost
  ):void=>{
    if(mode===0){
      const hidden=readU32(controller,0x78);
      if(host.isWindowVisible(hidden))host.updateCharBold();
      host.showWindow(hidden,0);
      host.showWindow(readU32(controller,0x28),5);
    }else if(mode===1){
      const hidden=readU32(controller,0x28);
      if(host.isWindowVisible(hidden))host.updateCharBold();
      host.showWindow(hidden,0);
      host.showWindow(readU32(controller,0x78),5);
    }
  }
);

export interface NativeModalOpenHost {
  openDialog(
    controller:NativeModalRecord,resource:number,parent:unknown
  ):number;
}

/** Original 0x46EE76 resource-0x14F menu result dialog. */
export const nativeOpenMenuResultDialog=defineNativeFunction(
  {
    address:'0x0046EE76',
    name:'FUN_0046ee76',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046ee76.c'
  },
  (
    controller:NativeModalRecord,parent:unknown,host:NativeModalOpenHost
  ):number=>host.openDialog(controller,0x14f,parent)
);

export interface NativeEmbeddedModalHost {
  dispatchModal(
    modal:number,window:number,message:number,wParam:number,lParam:number
  ):number;
  base(message:number,wParam:number,lParam:number):number;
}

/** Original 0x46EE94 nested modal dispatch at controller +0x0C. */
export const nativeForwardEmbeddedModalMessage=defineNativeFunction(
  {
    address:'0x0046EE94',
    name:'FUN_0046ee94',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046ee94.c'
  },
  (
    controller:NativeModalRecord,message:number,wParam:number,lParam:number,
    host:NativeEmbeddedModalHost
  ):number=>{
    if(host.dispatchModal(
      readU32(controller,0xc),readU32(controller,4),
      message,wParam,lParam
    )!==0)return 1;
    return host.base(message,wParam,lParam);
  }
);

export interface NativeModalCloseHost extends NativeEmbeddedModalHost {
  endDialog(window:number,result:number):void;
}

/** Original 0x46F2E7 WM_COMMAND result close followed by base dispatch. */
export const nativeCloseModalOnCommand=defineNativeFunction(
  {
    address:'0x0046F2E7',
    name:'FUN_0046f2e7',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f2e7.c'
  },
  (
    controller:NativeModalRecord,message:number,wParam:number,lParam:number,
    host:NativeModalCloseHost
  ):void=>{
    if(message===0x111)host.endDialog(readU32(controller,4),wParam&0xffff);
    host.base(message,wParam,lParam);
  }
);

/** Original 0x46F982 generic dialog-controller initialization. */
export const nativeInitializeModalDialog=defineNativeFunction(
  {
    address:'0x0046F982',
    name:'FUN_0046f982',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f982.c'
  },
  (
    controller:NativeModalRecord,parent:unknown,parameter2:number,
    parameter3:number,resource:number,parameter5:number,
    host:NativeModalOpenHost
  ):number=>{
    writeU32(controller,0xc,parameter5);
    writeU32(controller,0x10,parameter2);
    writeU32(controller,0x14,parameter3);
    return host.openDialog(controller,resource,parent);
  }
);

export interface NativeModalCursorPositionHost {
  updateCharBold():void;
  cursorPosition():{x:number;y:number};
  windowRect(window:number):{
    left:number;top:number;right:number;bottom:number;
  };
  screenMetric(index:number):number;
  setWindowPosition(
    window:number,x:number,y:number,flags:number
  ):void;
}

/** Original 0x46F9BA cursor-half, MulDiv and vertical-clamp placement. */
export const nativePositionModalNearCursor=defineNativeFunction(
  {
    address:'0x0046F9BA',
    name:'FUN_0046f9ba',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f9ba.c'
  },
  (
    controller:NativeMenuOwnerNode,
    global:{registry?:import('./windowSubclass').NativeWindowControllerRegistry},
    host:NativeModalCursorPositionHost&import('./menuOwner').NativeMenuOwnerActivationHost
  ):void=>{
    host.updateCharBold();
    nativeRestoreMenuOwnerActivation(controller,global,host);
    const cursor=host.cursorPosition();
    const window=readU32(controller,4);
    const rect=host.windowRect(window);
    const width=rect.right-rect.left;
    const height=rect.bottom-rect.top;
    const screenWidth=host.screenMetric(0);
    if(screenWidth/2<cursor.x)cursor.x-=width;
    const screenHeight=host.screenMetric(1);
    const proportional=Math.trunc(cursor.y*height/screenHeight);
    cursor.y-=proportional;
    const maximum=screenHeight-height;
    if(cursor.y<0)cursor.y=0;
    else if(maximum<cursor.y)cursor.y=maximum;
    host.setWindowPosition(window,cursor.x,cursor.y,0xd);
  }
);

export interface NativeItemDialogInitializeHost extends NativeModalOpenHost {
  itemSubtype(itemId:number):number;
}

/** Original 0x46F034 item detail controller setup and resource-0x149 open. */
export const nativeInitializeItemDialog=defineNativeFunction(
  {
    address:'0x0046F034',
    name:'FUN_0046f034',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f034.c'
  },
  (
    controller:NativeModalRecord,itemId:number,parameter2:number,
    parameter3:number,parent:unknown,host:NativeItemDialogInitializeHost
  ):number=>{
    writeU8(controller,0xc,itemId);
    if(host.itemSubtype(itemId)<2){
      writeU8(controller,0xe,parameter2);
      writeU8(controller,0xf,parameter3);
    }else{
      writeU8(controller,0xe,0xff);
      writeU8(controller,0xf,0xff);
    }
    writeU8(controller,0xd,200);
    writeU32(controller,0x10,1);
    return host.openDialog(controller,0x149,parent);
  }
);

export interface NativeItemDialogMessageHost extends NativeModalCloseHost {
  commitItemSelection(
    selected:number,parameter2:number,parameter3:number
  ):void;
  initializeImageList(lParam:number,index:number):void;
}

/** Original 0x46F0AC item-dialog command and selection-result branches. */
export const nativeDispatchItemDialogMessage=defineNativeFunction(
  {
    address:'0x0046F0AC',
    name:'FUN_0046f0ac',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f0ac.c'
  },
  (
    controller:NativeModalRecord,message:number,wParam:number,lParam:number,
    host:NativeItemDialogMessageHost
  ):number=>{
    if(host.dispatchModal(
      readU32(controller,0x14),readU32(controller,4),
      message,wParam,lParam
    )!==0)return 1;
    if(message===0x2b){
      host.initializeImageList(lParam,1);
    }else if(message===0x405){
      if((lParam|0)<200){
        host.commitItemSelection(
          readU8(controller,0xc),readU8(controller,0xe),readU8(controller,0xf)
        );
      }
      host.endDialog(readU32(controller,4),lParam);
    }
    return host.base(message,wParam,lParam);
  }
);
