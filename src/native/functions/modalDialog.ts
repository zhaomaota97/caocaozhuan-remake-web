import {defineNativeFunction} from '../registry';
import {nativeRestoreMenuOwnerActivation,type NativeMenuOwnerNode}
  from './menuOwner';
import {
  nativeBindWindowController,type NativeWindowControllerRegistry,
  type NativeWindowSubclassHost
} from './windowSubclass';
import {
  nativeCenterWindow,nativeChangeToolbarBitmap,nativeDestroyToolbarControlInner,
  type NativeCenterWindowHost,type NativeControlLifecycleGlobal,
  type NativeControlLifecycleHost,type NativeToolbarArrayHost,
  type NativeToolbarArrayState
} from './toolbarControl';
import {
  nativeCopyMessageBlock,type NativeUnitInfoMessageHost
} from './unitInfo';
import {
  nativeOpenMenuDialog,type NativeMenuDialogOpenHost
} from './menuDialog';
import {nativeSetRecordDword08} from './recordLeaves';
import {
  nativeDrawSystemBackground,type NativeSystemDrawingHost
} from './uiDrawingWrappers';
import {
  nativeReadSvcmnByte,type NativeDataInitializationHost
} from './dataInitialization';
import {
  nativeConstructor479c45,type NativeItemCompositeLifecycleHost,
  type NativeItemObjectRecord
} from './itemObjectState';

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

/** Original 0x47008D bounded selector dialog entry. */
export const nativeOpenSelectorDialog=defineNativeFunction(
  {
    address:'0x0047008D',
    name:'FUN_0047008d',
    evidence:'docs/native-main/pseudocode/0047008d.c'
  },
  (
    controller:NativeModalRecord,
    parent:unknown,
    selector:number,
    host:NativeMenuDialogOpenHost
  ):void=>{
    if((selector&0xff)<0x44){
      writeU8(controller,0x2024,selector);
      nativeOpenMenuDialog(0x11d,parent,host);
    }
  }
);

/** Original 0x4700C4 bounded indexed dialog entry. */
export const nativeOpenIndexedDialog=defineNativeFunction(
  {
    address:'0x004700C4',
    name:'FUN_004700c4',
    evidence:'docs/native-main/pseudocode/004700c4.c'
  },
  (
    controller:NativeModalRecord,
    parent:unknown,
    index:number,
    first:number,
    second:number,
    host:NativeMenuDialogOpenHost
  ):void=>{
    if(index<0x68){
      writeU32(controller,0x24,index);
      writeU8(controller,0x28,first);
      writeU8(controller,0x29,second);
      nativeOpenMenuDialog(0xa7,parent,host);
    }
  }
);

/** Original 0x4701FB resource-0x14E parameterized dialog entry. */
export const nativeOpenParameterizedDialog=defineNativeFunction(
  {
    address:'0x004701FB',
    name:'FUN_004701fb',
    evidence:'docs/native-main/pseudocode/004701fb.c'
  },
  (
    controller:NativeModalRecord,
    first:number,
    second:number,
    parent:unknown,
    host:NativeMenuDialogOpenHost
  ):number=>{
    writeU32(controller,0xc,first);
    writeU32(controller,0x10,second);
    writeU32(controller,0x14,0);
    nativeSetRecordDword08(controller,0);
    const result=nativeOpenMenuDialog(0x14e,parent,host);
    writeU32(controller,4,result);
    return readU32(controller,4);
  }
);

/** Original 0x4705D4 dialog background draw over the rectangle at +0x18. */
export const nativeDrawDialogBackground=defineNativeFunction(
  {
    address:'0x004705D4',
    name:'FUN_004705d4',
    evidence:'docs/native-main/pseudocode/004705d4.c'
  },
  (
    controller:NativeModalRecord,
    drawContext:unknown,
    window:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    if(0x18+0x10>controller.bytes.length){
      throw new RangeError('Native modal rectangle is truncated');
    }
    nativeDrawSystemBackground(
      drawContext,window,1,
      controller.bytes.subarray(0x18,0x28),host
    );
  }
);

/** Original 0x470664 read SVCMN.E5S at the dialog index plus three. */
export const nativeReadDialogSvcmnByte=defineNativeFunction(
  {
    address:'0x00470664',
    name:'FUN_00470664',
    evidence:'docs/native-main/pseudocode/00470664.c'
  },
  (
    controller:NativeModalRecord,
    host:Pick<NativeDataInitializationHost,'loadSvcmn'|'writeSvcmn'>
  ):number=>nativeReadSvcmnByte(
    (readU32(controller,0x10)+3)|0,host
  )
);

/** Original 0x47024B conditional write of dialog value +0x14. */
export const nativeSetValidatedDialogValue=defineNativeFunction(
  {
    address:'0x0047024B',
    name:'FUN_0047024b',
    evidence:'docs/native-main/pseudocode/0047024b.c'
  },
  (
    controller:NativeModalRecord,
    value:number,
    host:Pick<NativeDataInitializationHost,'loadSvcmn'|'writeSvcmn'>
  ):void=>{
    if(nativeReadDialogSvcmnByte(controller,host)!==0){
      writeU32(controller,0x14,value);
    }
  }
);

export interface NativeDialogDispatchHost {
  invoke(
    controller:unknown,slot:number,...args:number[]
  ):number;
}

/** Original 0x470686 virtual dialog-message dispatch order. */
export const nativeDispatchDialogMessage=defineNativeFunction(
  {
    address:'0x00470686',
    name:'FUN_00470686',
    evidence:'docs/native-main/pseudocode/00470686.c'
  },
  (
    controller:unknown,
    message:number,
    wParam:number,
    lParam:number,
    host:NativeDialogDispatchHost
  ):number=>{
    if(message===5&&(wParam===2||wParam===0)){
      host.invoke(controller,0x2c,lParam&0xffff,lParam>>>0x10);
    }else if(message===0x115){
      host.invoke(controller,0x30,wParam&0xffff,wParam>>>0x10);
    }else if(message===0x214){
      return host.invoke(controller,0x28,wParam,lParam);
    }
    return host.invoke(controller,4,message,wParam,lParam);
  }
);

export interface NativeFixedDialogHost extends NativeMenuDialogOpenHost {
  parentWindow():unknown;
}

/** Original 0x471080 resource-0x14D fixed-parent dialog open. */
export const nativeOpenFixedDialog471080=defineNativeFunction(
  {
    address:'0x00471080',
    name:'FUN_00471080',
    evidence:'docs/native-main/pseudocode/00471080.c'
  },
  (_controller:unknown,host:NativeFixedDialogHost):void=>{
    nativeOpenMenuDialog(0x14d,host.parentWindow(),host);
  }
);

export interface NativeFixedDialogParameterHost {
  dialogBox(
    instance:unknown,resource:number,parent:unknown,
    procedure:number,parameter:NativeModalRecord
  ):number;
}

/**
 * Original 0x479F5F fixed resource-0xBA modal entry. The controller parent
 * handle is stored at +0x50 before DialogBoxParamA dispatches 0x47AE9C.
 */
export const nativeOpenDialogResourceBa=defineNativeFunction(
  {
    address:'0x00479F5F',
    name:'FUN_00479f5f',
    evidence:'docs/native-main/pseudocode/00479f5f.c'
  },
  (
    record:NativeModalRecord,instance:unknown,parent:unknown,
    host:NativeFixedDialogParameterHost
  ):number=>{
    writeU32(record,0x50,Number(parent)>>>0);
    return host.dialogBox(instance,0xba,parent,0x0047ae9c,record);
  }
);

export interface NativeDialogPositionHost {
  setWindowPosition(
    window:number,x:number,y:number,width:number,height:number,
    flags:number
  ):void;
}

/** Original 0x4703F5 dialog relative-position write and window placement. */
export const nativeSetDialogPosition=defineNativeFunction(
  {
    address:'0x004703F5',
    name:'FUN_004703f5',
    evidence:'docs/native-main/pseudocode/004703f5.c'
  },
  (
    record:NativeModalRecord,x:number,y:number,
    host:NativeDialogPositionHost
  ):void=>{
    writeU32(record,0x18,x);
    writeU32(record,0x1c,y);
    host.setWindowPosition(readU32(record,4),x|0,y|0,0,0,5);
  }
);

export interface NativeFixedDialogBaHost
  extends NativeItemCompositeLifecycleHost,NativeToolbarArrayHost,
    NativeFixedDialogParameterHost,NativeControlLifecycleHost {}

/**
 * Original 0x47AF8A fixed resource-0xBA dialog lifetime. A 0x5C-byte local
 * toolbar-derived control is constructed, passed to the modal procedure, then
 * destroyed by 0x475830 in the C++ cleanup scope.
 */
export const nativeRunFixedDialogBa=defineNativeFunction(
  {
    address:'0x0047AF8A',
    name:'FUN_0047af8a',
    evidence:'docs/native-main/pseudocode/0047af8a.c'
  },
  (
    instance:unknown,parent:unknown,global:NativeControlLifecycleGlobal,
    toolbar:NativeToolbarArrayState,host:NativeFixedDialogBaHost
  ):void=>{
    const local:NativeItemObjectRecord={bytes:new Uint8Array(0x5c)};
    nativeConstructor479c45(local,global,toolbar,host);
    try{
      nativeOpenDialogResourceBa(local,instance,parent,host);
    }finally{
      const state={
        currentVtable:readU32(local,0),
        window:readU32(local,4),
        oldWindowProc:readU32(local,8),
        controller:local
      };
      nativeDestroyToolbarControlInner(state,global,host);
      writeU32(local,0,state.currentVtable);
      writeU32(local,4,state.window);
      writeU32(local,8,state.oldWindowProc);
    }
  }
);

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

export interface NativeListHeightHost {
  showScrollBar(window:number,show:boolean):void;
  clientRect(window:number):{
    left:number;top:number;right:number;bottom:number;
  };
  rowRect(controller:NativeModalRecord):{
    left:number;top:number;right:number;bottom:number;
  }|undefined;
  windowRect(window:number):{
    left:number;top:number;right:number;bottom:number;
  };
  resizeWindow(
    window:number,x:number,y:number,width:number,height:number,flags:number
  ):void;
}

/** Original 0x4643DF list-view row-height adjustment and resize. */
export const nativeAdjustListHeight=defineNativeFunction(
  {
    address:'0x004643DF',
    name:'FUN_004643df',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004643df.c'
  },
  (
    controller:NativeModalRecord,requestedRows:number,
    host:NativeListHeightHost
  ):number=>{
    const window=readU32(controller,0x10);
    host.showScrollBar(window,false);
    const client=host.clientRect(window);
    const row=host.rowRect(controller);
    if(row===undefined)return 0;
    const rowHeight=row.bottom-row.top;
    const clientHeight=client.bottom-client.top;
    let adjustment:number;
    if(requestedRows<1){
      adjustment=Math.trunc((clientHeight-row.top)/rowHeight)*rowHeight
        -(clientHeight-row.top);
    }else{
      adjustment=requestedRows*rowHeight-(clientHeight-row.top);
    }
    const rect=host.windowRect(window);
    host.resizeWindow(
      window,0,0,rect.right-rect.left,
      rect.bottom-rect.top+adjustment,0xe
    );
    return adjustment;
  }
);

export interface NativeEmbeddedModalInitializeHost
  extends NativeEmbeddedModalHost, NativeCenterWindowHost,
    NativeListHeightHost {
  dialogItem(window:number,control:number):number;
  screenToClient(
    window:number,point:{x:number;y:number}
  ):{x:number;y:number};
  mainWindow():number;
}

/** Original 0x46EEE5 embedded control expansion and parent resize. */
export const nativeInitializeEmbeddedModal=defineNativeFunction(
  {
    address:'0x0046EEE5',
    name:'FUN_0046eee5',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046eee5.c'
  },
  (
    controller:NativeModalRecord,
    host:NativeEmbeddedModalInitializeHost
  ):void=>{
    const window=readU32(controller,4);
    const list=host.dialogItem(window,0x5cf);
    host.dispatchModal(
      readU32(controller,0xc),window,0x110,list,0x5cf
    );
    const adjustment=nativeAdjustListHeight(
      {bytes:controller.bytes.subarray(0xc)},10,host
    );
    const cancel=host.dialogItem(window,2);
    const cancelRect=host.windowRect(cancel);
    const point=host.screenToClient(window,{
      x:cancelRect.left,y:cancelRect.top
    });
    host.resizeWindow(
      cancel,point.x,point.y+adjustment,0,0,0xd
    );
    const dialogRect=host.windowRect(window);
    host.resizeWindow(
      window,0,0,
      dialogRect.right-dialogRect.left,
      dialogRect.bottom-dialogRect.top+adjustment,0xe
    );
    nativeCenterWindow(window,host.mainWindow(),host);
  }
);

function subRecord(
  record:NativeModalRecord,offset:number
):NativeModalRecord{
  if(offset<0||offset>=record.bytes.length){
    throw new RangeError('Native modal sub-record is outside the allocation');
  }
  return {bytes:record.bytes.subarray(offset)};
}

/** Original 0x481190 optimized NUL-terminated byte-string copy. */
export const nativeCopyColumnLabel=defineNativeFunction(
  {
    address:'0x00481190',
    name:'FUN_00481190',
    evidence:'docs/native-main/pseudocode/00481190.c'
  },
  (destination:Uint8Array,source:Uint8Array):Uint8Array=>{
    let offset=0;
    while(offset<source.length&&source[offset]!==0){
      if(offset>=destination.length){
        throw new RangeError('Native column-label destination is truncated');
      }
      destination[offset]=source[offset]!;
      offset++;
    }
    if(offset>=destination.length){
      throw new RangeError('Native column-label destination is truncated');
    }
    destination[offset]=0;
    return destination;
  }
);

/** Original 0x40BF82 item-description block selection. */
export const nativeBuildItemDescription=defineNativeFunction(
  {
    address:'0x0040BF82',
    name:'FUN_0040bf82',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040bf82.c'
  },
  (
    output:Uint8Array,itemId:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((itemId&255)<0x44){
      nativeCopyMessageBlock(output,(itemId&255)+0x96,host);
    }
  }
);

export interface NativeResultColumnHost {
  sendMessage(
    window:number,message:number,wParam:number,lParam:number
  ):number;
  imageList():number;
  columnLabels(formatAddress:number):readonly Uint8Array[];
  setColumn(
    window:number,index:number,label:Uint8Array,mask:number
  ):void;
  childRect(window:number):{
    left:number;top:number;right:number;bottom:number;
  };
  setItemRect(
    window:number,rect:{
      left:number;top:number;right:number;bottom:number;
    }
  ):void;
  dialogBaseUnits():{x:number;y:number};
  isWindow(window:number):boolean;
  resizeControl(
    window:number,x:number,y:number,width:number,height:number,flags:number
  ):void;
}

/**
 * Original 0x472281 result-list column setup. The two column label pointers
 * begin at 0x486C78; control handles are passed separately for resizing.
 */
export const nativeInitializeResultColumns=defineNativeFunction(
  {
    address:'0x00472281',
    name:'FUN_00472281',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00472281.c'
  },
  (
    list:number,formatAddress:number,
    controls:readonly number[],host:NativeResultColumnHost
  ):void=>{
    host.sendMessage(list,0x132b,0,0x40006);
    host.sendMessage(list,0x1303,0,host.imageList());
    const labels=host.columnLabels(formatAddress);
    for(let index=0;index<2;index++){
      const source=labels[index]??Uint8Array.from([0]);
      const label=nativeCopyColumnLabel(
        new Uint8Array(Math.max(1,source.length+1)),source
      );
      host.setColumn(list,index,label,3);
    }
    const rect=host.childRect(list);
    host.setItemRect(list,rect);
    const units=host.dialogBaseUnits();
    const insetX=Math.trunc(units.x/4)-2;
    const insetY=Math.trunc(units.y/8)-1;
    for(let index=0;index<2;index++){
      const window=controls[index]??0;
      if(window===0||!host.isWindow(window))continue;
      host.resizeControl(
        window,
        rect.left-1+insetX,
        rect.top+insetY,
        rect.right-rect.left-insetX*2+1,
        rect.bottom-rect.top-insetY*2+1,0xc
      );
    }
  }
);

export interface NativeResultListInitializeHost
  extends NativeWindowSubclassHost, NativeCenterWindowHost,
    NativeResultColumnHost {
  currency():number;
  dialogItem(window:number,control:number):number;
  setDlgItemInt(
    window:number,control:number,value:number,signed:boolean
  ):void;
  dispatchModal(
    modal:number,window:number,message:number,wParam:number,lParam:number
  ):number;
  sendToolbarMessage(
    message:number,wParam:number,state:Int32Array
  ):number;
  enableWindow(window:number,enabled:boolean):void;
  showWindow(window:number,command:number):void;
  systemMenu(window:number):unknown;
  enableMenuItem(menu:unknown,command:number,flags:number):void;
  parentWindow(window:number):number;
}

/**
 * Original 0x46F161 result-list initialization. The embedded subclass state
 * at +0x6A8 and nested modal controller at +0x14 retain their native offsets.
 */
export const nativeInitializeResultList=defineNativeFunction(
  {
    address:'0x0046F161',
    name:'FUN_0046f161',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f161.c'
  },
  (
    controller:NativeModalRecord,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeResultListInitializeHost
  ):void=>{
    const window=readU32(controller,4);
    host.setDlgItemInt(window,0x475,host.currency(),false);
    const list=host.dialogItem(window,0x56e);
    const subclass=subRecord(controller,0x6a8);
    const state={
      window:readU32(subclass,8),
      oldWindowProc:readU32(subclass,4),
      controller:subclass
    };
    nativeBindWindowController(global,state,list,host);
    writeU32(subclass,8,state.window);
    writeU32(subclass,4,state.oldWindowProc);
    const controls=[
      host.dialogItem(window,0x5b1),
      host.dialogItem(window,0x3eb)
    ] as const;
    nativeInitializeResultColumns(list,0x00486c78,controls,host);
    host.sendMessage(list,0x130c,0,0);
    host.enableWindow(list,false);
    host.showWindow(controls[1],0);
    host.showWindow(controls[0],5);
    const modal=readU32(controller,0x14);
    host.dispatchModal(modal,window,0x110,controls[0],0x5b1);
    nativeChangeToolbarBitmap(
      {send:host.sendToolbarMessage},0,readU32(controller,0xc)
    );
    host.enableWindow(host.dialogItem(window,2),false);
    host.enableMenuItem(host.systemMenu(window),0xf060,1);
    nativeCenterWindow(window,host.parentWindow(window),host);
  }
);

export interface NativeResultPanelMessageHost extends NativeModalPanelHost {
  dispatchModal(
    modal:number,window:number,message:number,
    wParam:number,lParam:unknown
  ):number;
  sendMessage(
    window:number,message:number,wParam:number,lParam:number
  ):number;
  base(message:number,wParam:number,lParam:unknown):number;
}

/**
 * Original 0x46EBC7 nested-owner dispatch and list selection-panel switch.
 * Notification code -0x227 maps to native list message 0x130B.
 */
export const nativeDispatchResultPanelMessage=defineNativeFunction(
  {
    address:'0x0046EBC7',
    name:'FUN_0046ebc7',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046ebc7.c'
  },
  (
    controller:NativeModalRecord,message:number,wParam:number,lParam:unknown,
    host:NativeResultPanelMessageHost
  ):number=>{
    const window=readU32(controller,4);
    if(host.dispatchModal(
      readU32(controller,0x18),window,message,wParam,lParam
    )!==0)return 1;
    if(host.dispatchModal(
      readU32(controller,0x68),window,message,wParam,lParam
    )!==0)return 1;
    if(message===0x4e){
      const notification=lParam as {
        hwndFrom:number;idFrom:number;code:number;
      };
      if(notification.code===-0x227){
        const selected=host.sendMessage(notification.hwndFrom,0x130b,0,0);
        nativeSelectModalResultPanel(controller,selected&255,host);
      }
    }
    return host.base(message,wParam,lParam);
  }
);

export interface NativeDualPanelInitializeHost
  extends NativeCenterWindowHost, NativeWindowSubclassHost,
    NativeModalPanelHost {
  mainWindow():number;
  dialogItem(window:number,control:number):number;
  dispatchModal(
    modal:number,window:number,message:number,wParam:number,lParam:number
  ):number;
  resultColumnLabel(index:number):Uint8Array;
  setColumn(
    window:number,index:number,label:Uint8Array,mask:number
  ):void;
  sendMessage(
    window:number,message:number,wParam:number,lParam:number
  ):number;
}

/** Original 0x46EC96 dual result-panel dialog initialization. */
export const nativeInitializeDualPanelDialog=defineNativeFunction(
  {
    address:'0x0046EC96',
    name:'FUN_0046ec96',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046ec96.c'
  },
  (
    controller:NativeModalRecord,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeDualPanelInitializeHost
  ):void=>{
    const window=readU32(controller,4);
    nativeCenterWindow(window,host.mainWindow(),host);
    const previous=host.dialogItem(window,0x402);
    host.dispatchModal(
      readU32(controller,0x18),window,0x110,previous,0x402
    );
    const next=host.dialogItem(window,0x403);
    host.dispatchModal(
      readU32(controller,0x68),window,0x110,next,0x403
    );
    const list=host.dialogItem(window,0x405);
    const subclass=subRecord(controller,0xc);
    const state={
      window:readU32(subclass,8),
      oldWindowProc:readU32(subclass,4),
      controller:subclass
    };
    nativeBindWindowController(global,state,list,host);
    writeU32(subclass,8,state.window);
    writeU32(subclass,4,state.oldWindowProc);
    for(let index=0;index<2;index++){
      host.setColumn(list,index,host.resultColumnLabel(index),1);
    }
    host.sendMessage(list,0x130c,0,0);
    nativeSelectModalResultPanel(controller,0,host);
  }
);
