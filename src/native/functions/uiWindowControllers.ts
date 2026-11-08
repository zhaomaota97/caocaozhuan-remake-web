import {defineNativeFunction} from '../registry';

export interface NativeUiControllerRunHost {
  moduleHandle:unknown;
  mainWindow:unknown;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x461CB0 item-dialog constructor/run/destructor wrapper.
 */
export const nativeRunItemDialog461cb0=defineNativeFunction(
  {
    address:'0x00461CB0',name:'FUN_00461cb0',
    evidence:
      'docs/native-main/pseudocode/00461cb0.c; stack controller construction, ' +
      'dialog presentation and teardown remain host adapters'
  },
  (host:NativeUiControllerRunHost):void=>{
    const record=new Uint8Array(0x76c);
    host.call('46bfa5',record);
    host.call(
      '46c030',record,host.moduleHandle,host.mainWindow
    );
    host.call('472600',record);
  }
);

/**
 * Original 0x461D18 information-dialog selector.
 */
export const nativeRunUiDialog461d18=defineNativeFunction(
  {
    address:'0x00461D18',name:'FUN_00461d18',
    evidence:
      'docs/native-main/pseudocode/00461d18.c; both dialog resource branches ' +
      'remain host presentation adapters'
  },
  (kindValue:number,host:NativeUiControllerRunHost):void=>{
    if(kindValue===0){
      const record=new Uint8Array(0x288);
      host.call('46a917',record);
      host.call(
        '46a9cd',record,host.moduleHandle,host.mainWindow
      );
      host.call('4726d0',record);
    }else if(kindValue===1){
      const record=new Uint8Array(0x784);
      host.call('4728c0',record);
      host.call(
        '46b799',record,host.moduleHandle,host.mainWindow
      );
      host.call('472750',record);
    }
  }
);

export interface NativeImageControlWindowHost {
  window:unknown;
  imageControl:unknown;
  beginPaint(window:unknown):unknown;
  endPaint(window:unknown,paint:unknown):void;
  dispatchBase(
    message:number,wParam:unknown,lParam:unknown,current:number
  ):number;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x4632B1 image-control WM_PAINT override.
 */
export const nativeImageControlWindowProc4632b1=defineNativeFunction(
  {
    address:'0x004632B1',name:'FUN_004632b1',
    evidence:
      'docs/native-main/pseudocode/004632b1.c; Win32 painting and base-window ' +
      'dispatch remain host adapters'
  },
  (
    message:number,wParam:unknown,lParam:unknown,
    currentReturnValue:number,host:NativeImageControlWindowHost
  ):number=>{
    if(message===0x0f){
      const paint=host.beginPaint(host.window);
      host.call(
        '40a1c2',host.imageControl,paint,0,0,0,1
      );
      host.endPaint(host.window,paint);
      return 0;
    }
    return host.dispatchBase(
      message,wParam,lParam,currentReturnValue
    );
  }
);

export interface NativeImageControlPaintHost {
  window:unknown;
  imageControl:unknown;
  invalidateRect(window:unknown,erase:boolean):void;
  beginPaint(window:unknown):unknown;
  endPaint(window:unknown,paint:unknown):void;
  isWindowEnabled(window:unknown):boolean;
  drawDisabledIcon(
    dc:unknown,icon:unknown,width:number,height:number,flags:number
  ):void;
  destroyIcon(icon:unknown):void;
  systemColor(index:number):unknown;
  createSolidBrush(color:unknown):unknown;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  fillRect(dc:unknown,rect:unknown,brush:unknown):void;
  deleteObject(object:unknown):void;
  dispatchBase(
    message:number,wParam:unknown,lParam:unknown,current:number
  ):number;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x463442 image-control paint, disabled-icon and erase background
 * overrides.
 */
export const nativeImageControlWindowProc463442=defineNativeFunction(
  {
    address:'0x00463442',name:'FUN_00463442',
    evidence:
      'docs/native-main/pseudocode/00463442.c; GDI painting, icon state and ' +
      'base-window dispatch remain host adapters'
  },
  (
    message:number,wParam:unknown,lParam:unknown,currentReturnValue:number,
    host:NativeImageControlPaintHost
  ):number=>{
    if(message===0x0a){
      host.invalidateRect(host.window,true);
    }else if(message===0x0f){
      const paint=host.beginPaint(host.window);
      if(host.imageControl){
        if(!host.isWindowEnabled(host.window)){
          const icon=host.call('40b80c',host.imageControl);
          const height=Number(host.call('40b7bc',host.imageControl));
          const width=Number(host.call('40b78d',host.imageControl));
          host.drawDisabledIcon(
            paint,icon,width,height,0x23
          );
          host.destroyIcon(icon);
        }else{
          host.call('40b75f',host.imageControl,paint,0,0);
        }
      }
      host.endPaint(host.window,paint);
      return 0;
    }else if(message===0x14){
      if(
        host.call(
          '47109e',wParam,host.window,0,1,0
        )===0
      ){
        const brush=host.createSolidBrush(host.systemColor(0x0f));
        host.fillRect(
          wParam,host.clientRect(host.window),brush
        );
        host.deleteObject(brush);
      }
      return 0;
    }
    return host.dispatchBase(
      message,wParam,lParam,currentReturnValue
    );
  }
);

export interface NativeListItemWindowHost {
  window:unknown;
  height:number;
  items:readonly {value:number}[];
  parentWindow(window:unknown):unknown;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  setWindowPosition(
    window:unknown,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  dispatchBase(
    message:number,wParam:unknown,lParam:unknown,current:number
  ):number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x463691 list/window resize, click and settings-change procedure.
 */
export const nativeListItemWindowProc463691=defineNativeFunction(
  {
    address:'0x00463691',name:'FUN_00463691',
    evidence:
      'docs/native-main/pseudocode/00463691.c; list-view messages, window ' +
      'resize and MFC command updates remain host adapters'
  },
  (
    message:number,wParam:number,lParam:number,currentReturnValue:number,
    host:NativeListItemWindowHost
  ):number=>{
    if(message===0x05){
      if(host.height>0){
        const parent=host.parentWindow(host.window);
        const rect=host.clientRect(parent);
        const width=rect.right-rect.left;
        if(
          (wParam&0xffff)!==width
          ||(wParam>>>16)!==(host.height-2)>>>0
        ){
          host.setWindowPosition(
            host.window,0,0,width,host.height,6
          );
        }
        return 0;
      }
    }else if(message===0x201){
      const result=host.dispatchBase(
        0x201,wParam,lParam,currentReturnValue
      );
      for(const item of host.items){
        if(
          item.value!==0
          &&host.sendMessage(host.window,0x40b,item.value,0)!==0
        ){
          host.call('OnUpdateCharBold',0x004b69b0,0);
          break;
        }
      }
      return result;
    }else if(message===0x311){
      host.call('47257e',host.window);
    }
    return host.dispatchBase(
      message,wParam,lParam,currentReturnValue
    );
  }
);

export interface NativeRichEditHitState {
  window:unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
}

/**
 * Original 0x4638F9 rich-edit line hit test.
 */
export const nativeHitTestRichEdit4638f9=defineNativeFunction(
  {
    address:'0x004638F9',name:'FUN_004638f9',
    evidence:
      'docs/native-main/pseudocode/004638f9.c; rich-edit message and text-format ' +
      'side effects remain host adapters'
  },
  (
    state:NativeRichEditHitState,coordinates:{x:number;y:number}
  ):number=>{
    const selection={mask:0};
    state.sendMessage(
      state.window,0x1206,0,selection
    );
    if((selection.mask&1)===1)return 0xffffffff;
    let lineStart=0;
    const count=state.sendMessage(state.window,0x1200,0,0);
    const line={mask:1,width:0};
    for(let lineIndex=0;lineIndex<count;lineIndex++){
      state.sendMessage(
        state.window,0x1203,lineIndex,line
      );
      if(
        lineStart<=coordinates.x
        &&coordinates.x<lineStart+line.width
      ){
        coordinates.x=lineStart+Math.trunc(line.width/2);
        return lineIndex;
      }
      lineStart+=line.width;
    }
    return 0xffffffff;
  }
);

export interface NativeRichEditMouseHost
  extends NativeRichEditHitState {
  onUpdateCharBold():void;
  eraseBackground(dc:unknown):number;
  dispatchBase(
    message:number,wParam:unknown,lParam:unknown,current:number
  ):number;
}

/**
 * Original 0x463811 rich-edit child hit-test procedure.
 */
export const nativeRichEditMouseProc463811=defineNativeFunction(
  {
    address:'0x00463811',name:'FUN_00463811',
    evidence:
      'docs/native-main/pseudocode/00463811.c; rich-edit messages and MFC ' +
      'command updates remain host adapters'
  },
  (
    message:number,wParam:unknown,lParamValue:number,currentReturnValue:number,
    host:NativeRichEditMouseHost
  ):number=>{
    let result=0;
    if(message<0x21){
      if(message===0x20)return 0;
      if(message===0x14)result=host.eraseBackground(wParam);
    }else if(message>=0x200&&message<0x204){
      const coordinates={
        x:lParamValue&0xffff,
        y:(lParamValue>>>16)&0xffff
      };
      const item=nativeHitTestRichEdit4638f9(host,coordinates);
      lParamValue=(
        (coordinates.x&0xffff)|((coordinates.y&0xffff)<<16)
      )>>>0;
      if(item>=0){
        if(message===0x201)host.onUpdateCharBold();
      }
    }
    if(result===0){
      result=host.dispatchBase(
        message,wParam,lParamValue,currentReturnValue
      );
    }
    return result;
  }
);

export interface NativeRichEditParagraphState {
  window:unknown;
}

export interface NativeRichEditParagraphHost {
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
}

/**
 * Original 0x4639D7 paragraph-format update for every rich-edit line.
 */
export const nativeFormatRichEditParagraphs4639d7=defineNativeFunction(
  {
    address:'0x004639D7',name:'FUN_004639d7',
    evidence:
      'docs/native-main/pseudocode/004639d7.c; RichEdit paragraph messages ' +
      'remain host adapters'
  },
  (
    state:NativeRichEditParagraphState,host:NativeRichEditParagraphHost
  ):void=>{
    const count=host.sendMessage(
      state.window,0x1200,0,0
    );
    const format={mask:4};
    for(let line=0;line<count;line++){
      host.sendMessage(
        state.window,0x1203,line,format
      );
      format.mask=(format.mask&~0x4000)|0x8000;
      host.sendMessage(
        state.window,0x1204,line,format
      );
    }
  }
);

export interface NativeRichEditDrawItem {
  code:number;
  item:number;
  hdc:unknown;
  rect:{left:number;top:number;right:number;bottom:number};
}

export interface NativeRichEditDrawItemHost {
  window:unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  systemColor(index:number):unknown;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x463A66 rich-edit owner-draw callback.
 */
export const nativeDrawRichEditItem463a66=defineNativeFunction(
  {
    address:'0x00463A66',name:'FUN_00463a66',
    evidence:
      'docs/native-main/pseudocode/00463a66.c; RichEdit format messages, ' +
      'system colors and DrawTextEx remain host adapters'
  },
  (
    draw:NativeRichEditDrawItem,host:NativeRichEditDrawItemHost
  ):0|1=>{
    if(draw.code!==100)return 0;
    const format={
      mask:6,
      text:new Uint8Array(0x20),
      capacity:0x20,
      colorFlags:0
    };
    host.sendMessage(
      host.window,0x1203,draw.item,format
    );
    let textId:number;
    switch(format.colorFlags&3){
      case 1:textId=0x18126;break;
      case 2:textId=0x18125;break;
      default:textId=0x18124;break;
    }
    const drawParameters={
      cbSize:0x14,
      iTabLength:1,
      iLeftMargin:5,
      iRightMargin:5
    };
    host.call(
      '47109e',draw.hdc,host.window,draw.rect,1,0
    );
    const selected=host.call('40b0b8',0x00492e20)!==0;
    host.call(
      '471411',draw.hdc,format.text,-1,textId,
      host.systemColor(8),draw.rect,drawParameters,
      selected?1:0
    );
    return 1;
  }
);

export interface NativeListCursorState {
  listWindow:unknown;
}

export interface NativeListCursorHost {
  cursorPosition():{x:number;y:number};
  windowFromPoint(point:{x:number;y:number}):unknown;
  screenToClient(
    window:unknown,point:{x:number;y:number}
  ):boolean;
  listRect():{
    left:number;top:number;right:number;bottom:number;
  };
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  capturedReturnValue:number;
}

/**
 * Original 0x4644A6 list cursor hit and item-index request.
 *
 * The successful native branch returns `[ebp-0x24]` without assigning it in
 * the reconstructed instruction stream. A live captured value is therefore
 * required; failure branches return -1.
 */
export const nativeHitTestListCursor4644a6=defineNativeFunction(
  {
    address:'0x004644A6',name:'FUN_004644a6',
    evidence:
      'docs/native-main/pseudocode/004644a6.c; successful return is native ' +
      'stack-residual [ebp-0x24] and requires live capture'
  },
  (state:NativeListCursorState,host:NativeListCursorHost):number=>{
    const point=host.cursorPosition();
    if(host.windowFromPoint(point)!==state.listWindow)return -1;
    if(!host.screenToClient(state.listWindow,point))return -1;
    const rect=host.listRect();
    if(point.y<rect.top)return -1;
    host.sendMessage(
      state.listWindow,0x1012,0,{
        x:point.x,y:point.y
      }
    );
    return host.capturedReturnValue|0;
  }
);

export interface NativeListRowVisualState {
  bytes:Uint8Array;
  listWindow:unknown;
}

export interface NativeListRowVisualHost {
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  queryColumn(item:number):number;
  setTextColor(hdc:unknown,color:number):void;
  call(address:string,...args:unknown[]):number;
}

function readVisualDword(
  state:NativeListRowVisualState,offset:number
):number{
  if(state.bytes.length<offset+4){
    throw new RangeError('Native list-row visual state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getUint32(offset,true);
}

function writeVisualDword(
  state:NativeListRowVisualState,offset:number,value:number
):void{
  if(state.bytes.length<offset+4){
    throw new RangeError('Native list-row visual state is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/**
 * Original 0x464599 list-row text color selection.
 */
export const nativeSetListRowColor464599=defineNativeFunction(
  {
    address:'0x00464599',name:'FUN_00464599',
    evidence:
      'docs/native-main/pseudocode/00464599.c; list-view state, device text ' +
      'color and row paint calls remain host adapters'
  },
  (
    state:NativeListRowVisualState,
    draw:{item:number;hdc:unknown},host:NativeListRowVisualHost
  ):void=>{
    const item=draw.item;
    const selected=host.sendMessage(
      state.listWindow,0x102c,item,2
    )===2;
    const valid=host.queryColumn(item)!==0;
    if(selected){
      if(!valid){
        host.setTextColor(draw.hdc,0x1000018);
        writeVisualDword(state,0x3c,0x1000014);
      }else{
        host.setTextColor(draw.hdc,0xffffff);
        writeVisualDword(state,0x3c,readVisualDword(state,0x38));
      }
    }else{
      const parity=item&1;
      if(!valid){
        host.setTextColor(draw.hdc,0x1000018);
      }else{
        host.setTextColor(
          draw.hdc,readVisualDword(state,0x30+parity*4)
        );
      }
      writeVisualDword(
        state,0x3c,readVisualDword(state,0x28+parity*4)
      );
    }
    host.call(
      '4646af',state,draw.hdc,item,readVisualDword(state,0x3c)
    );
  }
);

export interface NativeListRowPaintState {
  bytes:Uint8Array;
  listWindow:unknown;
}

export interface NativeListRowPaintHost {
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  visibleRect(state:NativeListRowPaintState):{
    left:number;top:number;right:number;bottom:number;
  };
  firstVisibleIndex():number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4649AF visible list-row repaint loop.
 */
export const nativePaintListRows4649af=defineNativeFunction(
  {
    address:'0x004649AF',name:'FUN_004649af',
    evidence:
      'docs/native-main/pseudocode/004649af.c; list geometry and row paint ' +
      'remain host adapters'
  },
  (
    state:NativeListRowPaintState,dc:unknown,
    host:NativeListRowPaintHost
  ):void=>{
    const client=host.clientRect(state.listWindow);
    const visible=host.visibleRect(state);
    const rowHeight=visible.bottom-visible.top;
    if(rowHeight<=0)throw new RangeError('Native list row height is zero');
    const first=host.firstVisibleIndex()|0;
    const end=first+Math.trunc(
      ((client.bottom-visible.top-1+rowHeight)/rowHeight)
    );
    for(let item=first;item<end;item++){
      const parity=item&1;
      host.call(
        '4646af',state,dc,item,
        readVisualDword(state,0x28+parity*4)
      );
    }
  }
);

export interface NativeSaveListDialogState {
  listWindow:unknown;
  imageList:unknown;
  embeddedState:unknown;
}

export interface NativeSaveListDialogHost {
  notification(lParam:unknown):{
    hwndFrom:unknown;
    code:number;
    item:number;
  };
  getDlgCode(lParam:unknown):number;
  dialogItem(
    window:unknown,controlId:number
  ):unknown;
  controllerCallback(offset:number,...args:unknown[]):number;
  onItemSelected(item:number):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x464A97 save-list dialog window procedure.
 */
export const nativeSaveListDialogProc464a97=defineNativeFunction(
  {
    address:'0x00464A97',name:'FUN_00464a97',
    evidence:
      'docs/native-main/pseudocode/00464a97.c; Win32 dialog messages, list ' +
      'notifications and controller callbacks remain host adapters'
  },
  (
    state:NativeSaveListDialogState,window:unknown,message:number,
    wParam:unknown,lParamValue:unknown,
    host:NativeSaveListDialogHost
  ):number=>{
    if(message<0x2c){
      if(message===0x2b){
        return host.getDlgCode(lParamValue);
      }
      if(message===2){
        host.controllerCallback(0x44);
      }
    }else if(message<0x111){
      if(message===0x110){
        host.call('472880',state,window);
        host.call(
          '4728a0',state,host.dialogItem(window,Number(lParamValue))
        );
        host.call('464a44',state);
        host.sendMessage(
          state.listWindow,0x1001,0,0x1000013
        );
        host.call('46280a',state,state.listWindow);
        host.controllerCallback(0x28);
        host.call('4639d7',state.embeddedState);
        return wParam===state.listWindow?1:0;
      }
      if(message===0x4e){
        const notification=host.notification(lParamValue);
        if(notification.hwndFrom===state.listWindow){
          if(notification.code===-0x6c){
            host.controllerCallback(0x3c,notification.item);
          }else if(notification.code===-0x65){
            const selected=host.sendMessage(
              state.listWindow,0x102c,notification.item,1
            );
            if(selected===1){
              host.controllerCallback(0x30,notification.item);
            }
          }else if(notification.code===-8){
            host.controllerCallback(0x40);
          }
          return 1;
        }
      }
    }else if(message<0x310){
      if(message===0x30f){
        host.call('47252b',state.imageList);
      }else if(message===0x135){
        host.call(
          '471981',wParam,lParamValue,1,0,0
        );
      }else if(message===0x136){
        host.call('47128b',wParam,lParamValue,1,0);
      }else if(message===0x138){
        host.call('47158b',wParam,lParamValue,1,0);
      }
    }else if(message===0x311){
      host.call('47257e',state.imageList);
    }
    return 0;
  }
);

export interface NativeRichEditTabsState {
  firstWindow:unknown;
  secondWindow:unknown;
  tabController:unknown;
}

export interface NativeRichEditTabsHost {
  rebindParent(first:unknown,second:unknown):void;
  dialogItem(window:unknown,controlId:number):unknown;
  bindWindow(controller:unknown,window:unknown):void;
  call(address:string,...args:unknown[]):number;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
}

/**
 * Original 0x46823A rich-edit tab control binding.
 */
export const nativeBindRichEditTabs46823a=defineNativeFunction(
  {
    address:'0x0046823A',name:'FUN_0046823a',
    evidence:
      'docs/native-main/pseudocode/0046823a.c; dialog controls and tab messages ' +
      'remain host adapters'
  },
  (
    state:NativeRichEditTabsState,host:NativeRichEditTabsHost
  ):void=>{
    host.rebindParent(state.firstWindow,state.secondWindow);
    const tab=host.dialogItem(state.firstWindow,0x405);
    host.bindWindow(state.tabController,tab);
    const pair={
      first:host.dialogItem(state.firstWindow,0x5b1),
      second:host.dialogItem(state.firstWindow,0x3eb)
    };
    host.call('472281',tab,0x00486ca0,pair);
    host.sendMessage(tab,0x130c,0,0);
  }
);

export interface NativeListInteractionState {
  listWindow:unknown;
  captureWindow:unknown;
}

export interface NativeListInteractionHost {
  controllerCallback(offset:number,...args:unknown[]):number;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  setCapture(window:unknown):void;
  releaseCapture():void;
  getCapture():unknown;
  pointEnabled():boolean;
  setFocus(window:unknown):void;
  dispatchBase(
    message:number,wParam:unknown,lParam:unknown
  ):number;
  rootWindow(window:unknown):unknown;
  activeWindow():unknown;
  getWindowStyle(window:unknown):number;
  call(address:string,...args:unknown[]):number;
}

function listItemState():{item:number;state:number;mask:number}{
  return{item:0,state:3,mask:3};
}

/**
 * Original 0x464E90 list mouse activation.
 */
export const nativeActivateListMouse464e90=defineNativeFunction(
  {
    address:'0x00464E90',name:'FUN_00464e90',
    evidence:
      'docs/native-main/pseudocode/00464e90.c; list hit callbacks, item-state ' +
      'messages and capture remain host adapters'
  },
  (
    state:NativeListInteractionState,target:unknown,
    hitInfo:number,message:number,host:NativeListInteractionHost
  ):0|1=>{
    if(
      (hitInfo&0xffff)===0xffff
      ||host.call('463ecd',state)===0
    )return 0;
    if(target!==state.listWindow){
      host.controllerCallback(0x40);
      if(message===0x205)host.controllerCallback(0x38,-1);
      return 0;
    }
    const item=host.controllerCallback(0x10);
    if(item>=0){
      if(host.sendMessage(state.listWindow,0x102c,item,2)!==2){
        host.sendMessage(
          state.listWindow,0x102b,item,listItemState()
        );
      }
      host.setCapture(state.listWindow);
      return 1;
    }
    host.controllerCallback(0x40);
    if(message===0x205)host.controllerCallback(0x38,-1);
    return 0;
  }
);

export interface NativeListParentEventHost
  extends NativeListInteractionHost {
  nestedCallback(lParam:unknown):number;
  notificationCode(lParam:unknown):number;
  lParamValue(lParam:unknown):number;
}

/**
 * Original 0x465053 parent-list event procedure.
 */
export const nativeListParentProc465053=defineNativeFunction(
  {
    address:'0x00465053',name:'FUN_00465053',
    evidence:
      'docs/native-main/pseudocode/00465053.c; controller callbacks, focus and ' +
      'base message dispatch remain host adapters'
  },
  (
    state:NativeListInteractionState,message:number,wParam:number,
    lParam:unknown,host:NativeListParentEventHost
  ):number=>{
    let result=0;
    if(message<0x21){
      if(message===0x20){
        const value=host.lParamValue(lParam);
        result=host.controllerCallback(
          0x48,wParam,value&0xffff,(value>>>16)&0xffff
        );
      }else if(message===0x14){
        result=host.controllerCallback(8,wParam);
      }
    }else if(message<0x4f){
      if(message===0x4e){
        const code=host.notificationCode(lParam);
        if(
          code===-0x134||code===-0x132||code===-0x131
        )return 1;
      }else if(
        message===0x2b
        &&host.lParamValue(lParam)===100
      ){
        result=host.nestedCallback(lParam);
      }
    }else{
      switch(message){
        case 0x200:{
          const value=host.lParamValue(lParam);
          result=host.controllerCallback(
            0x4c,wParam,value&0xffff,(value>>>16)&0xffff
          );
          break;
        }
        case 0x201:
        case 0x204:
          if(host.call('463ecd',state)!==0){
            host.setFocus(state.listWindow);
          }
          return 0;
        case 0x202:
        case 0x205:
          host.controllerCallback(0x50,message,wParam,lParam);
          break;
      }
    }
    if(result!==0)return 1;
    return host.dispatchBase(message,wParam,lParam);
  }
);

/**
 * Original 0x4651F7 list row-separator draw wrapper.
 */
export const nativePaintListSeparators4651f7=defineNativeFunction(
  {
    address:'0x004651F7',name:'FUN_004651f7',
    evidence:
      'docs/native-main/pseudocode/004651f7.c; GDI separator state remains a ' +
      'host adapter'
  },
  (
    state:NativeListRowPaintState,dc:unknown,
    host:NativeListRowPaintHost
  ):1=>{
    host.call('40b540',0x00492e08,dc,1);
    nativePaintListRows4649af(state,dc,host);
    return 1;
  }
);

/**
 * Original 0x465225 captured-list mouse move.
 */
export const nativeListCapturedMove465225=defineNativeFunction(
  {
    address:'0x00465225',name:'FUN_00465225',
    evidence:
      'docs/native-main/pseudocode/00465225.c; list selection, item-state and ' +
      'capture operations remain host adapters'
  },
  (
    state:NativeListInteractionState,host:NativeListInteractionHost
  ):0|1=>{
    if(host.getCapture()!==state.listWindow)return 0;
    const item=host.controllerCallback(0x10);
    if(item<0){
      host.releaseCapture();
      host.controllerCallback(0x40);
      return 0;
    }
    if(host.sendMessage(state.listWindow,0x102c,item,2)!==2){
      host.sendMessage(
        state.listWindow,0x102b,item,listItemState()
      );
    }
    return 1;
  }
);

/**
 * Original 0x4652B9 active-window/root-window list routing.
 */
export const nativeRouteListMouse4652b9=defineNativeFunction(
  {
    address:'0x004652B9',name:'FUN_004652b9',
    evidence:
      'docs/native-main/pseudocode/004652b9.c; Win32 capture/focus routing and ' +
      'controller callbacks remain host adapters'
  },
  (
    state:NativeListInteractionState,message:number,
    wParam:unknown,lParam:unknown,host:NativeListInteractionHost
  ):void=>{
    const root=host.rootWindow(state.listWindow);
    if(
      host.activeWindow()===root
      &&host.call('463ecd',state)!==0
    ){
      const item=host.controllerCallback(0x10);
      host.call('463e67',state);
      if(message===0x202){
        if(host.controllerCallback(0x20,item)!==0){
          host.controllerCallback(0x34,item);
        }
      }else if(message===0x205){
        host.controllerCallback(0x38,item);
      }
      host.call('463e95',state);
    }else{
      host.sendMessage(root,message,Number(wParam),lParam);
    }
  }
);

export interface NativeListPopupState {
  window:unknown;
}

export interface NativeListPopupHost {
  call(address:string,...args:unknown[]):number;
  destroyPopup(popup:unknown):void;
}

/** Original 0x465839 list popup constructor/dispatch/destructor wrapper. */
export const nativeOpenListPopup465839=defineNativeFunction(
  {
    address:'0x00465839',name:'FUN_00465839',
    evidence:
      'docs/native-main/pseudocode/00465839.c; temporary MFC window and item ' +
      'resource presentation remain host adapters'
  },
  (
    state:NativeListPopupState,itemValue:number,
    host:NativeListPopupHost
  ):void=>{
    host.call('481160');
    if(itemValue<0)return;
    const popup=new Uint8Array(0x204c);
    host.call('472960',popup);
    const record=host.call('463f9c',state,itemValue);
    host.call(
      '47008d',popup,state.window,Number(record)&0xff
    );
    host.destroyPopup(popup);
  }
);

export interface NativeListSelectionActionState {
  window:unknown;
  listWindow:unknown;
}

export interface NativeListConfirmHost
  extends NativeListInteractionHost {
  endDialog(window:unknown,result:number):void;
}

/**
 * Original 0x466340 selected-item confirmation.
 */
export const nativeConfirmListSelection466340=defineNativeFunction(
  {
    address:'0x00466340',name:'FUN_00466340',
    evidence:
      'docs/native-main/pseudocode/00466340.c; selection validation and dialog ' +
      'termination remain host adapters'
  },
  (
    state:NativeListSelectionActionState,itemValue:number,
    host:NativeListConfirmHost
  ):void=>{
    if(itemValue<0)return;
    if(host.controllerCallback(0x20,itemValue)===0)return;
    host.call('465392');
    const result=host.call('463f9c',state,itemValue);
    host.endDialog(state.window,result);
  }
);

export interface NativeListSelectionRatioState {
  window:unknown;
  scrollSource:unknown;
  remaining:number;
}

export interface NativeListSelectionRatioHost
  extends NativeListInteractionHost {
  endDialog(window:unknown,result:number):void;
  redrawWindow(window:unknown,flags:number):void;
  dialogItem(window:unknown,controlId:number):unknown;
}

/**
 * Original 0x466388 selected-item remaining-count refresh.
 */
export const nativeRefreshListSelection466388=defineNativeFunction(
  {
    address:'0x00466388',name:'FUN_00466388',
    evidence:
      'docs/native-main/pseudocode/00466388.c; dialog control and redraw ' +
      'operations remain host adapters'
  },
  (
    state:NativeListSelectionRatioState,itemValue:number,
    host:NativeListSelectionRatioHost
  ):void=>{
    let adjustment=0;
    if(
      itemValue>=0
      &&host.controllerCallback(0x20,itemValue)!==0
    ){
      adjustment=host.call('466446',state,itemValue);
    }
    const maximum=host.call('472840',state.scrollSource);
    state.remaining=maximum-adjustment;
    const control=host.dialogItem(state.window,0x564);
    host.redrawWindow(control,1);
  }
);

/**
 * Original 0x4670B5 list/dialog selected-item text color extension.
 */
export interface NativeListItemRecordHost
  extends NativeListInteractionHost {
  itemRecordBytes(record:number):Uint8Array;
  setTextColor(hdc:unknown,color:number):void;
}

export const nativePaintSelectedListItem4670b5=defineNativeFunction(
  {
    address:'0x004670B5',name:'FUN_004670b5',
    evidence:
      'docs/native-main/pseudocode/004670b5.c; row paint, list selection and ' +
      'item record callbacks remain host adapters'
  },
  (
    state:NativeListInteractionState,draw:{item:number;hdc:unknown},
    host:NativeListItemRecordHost
  ):void=>{
    host.call('464599',state,draw);
    const selected=host.sendMessage(
      state.listWindow,0x102c,draw.item,2
    );
    const record=host.call('463f9c',state,draw.item);
    if(
      selected!==2
      &&host.controllerCallback(0x20,draw.item)!==0
    ){
      const bytes=host.itemRecordBytes(record);
      if(bytes[1]===0xc8){
        host.setTextColor(draw.hdc,0xff0000);
      }
    }
  }
);

/**
 * Original 0x467721 selected-item detail dispatch.
 */
export const nativeOpenSelectedListItem467721=defineNativeFunction(
  {
    address:'0x00467721',name:'FUN_00467721',
    evidence:
      'docs/native-main/pseudocode/00467721.c; selected record resolution and ' +
      'detail dispatch remain host adapters'
  },
  (
    state:NativeListInteractionState,itemValue:number,
    host:NativeListItemRecordHost
  ):void=>{
    if(itemValue<0)return;
    const record=host.call('463f9c',state,itemValue);
    const bytes=host.itemRecordBytes(record);
    if(bytes.length<4){
      throw new RangeError('Native selected item record is truncated');
    }
    host.call(
      '40bef7',state.listWindow,bytes[0],bytes[2],bytes[3]
    );
  }
);

export interface NativeItemDialogActionState {
  dialogWindow:unknown;
  detailViewModel:unknown;
  ownerState:unknown;
}

export interface NativeItemDialogActionHost {
  itemRecordBytes(record:number):Uint8Array;
  endDialog(window:unknown,result:number):void;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x467EF5 selected-item record confirm. */
export const nativeConfirmItemRecord467ef5=defineNativeFunction(
  {
    address:'0x00467EF5',name:'FUN_00467ef5',
    evidence:'docs/native-main/pseudocode/00467ef5.c'
  },
  (
    state:NativeItemDialogActionState,itemValue:number,
    host:NativeItemDialogActionHost
  ):void=>{
    if(itemValue<0)return;
    host.call('465392');
    const record=host.call('463f9c',state,itemValue);
    host.endDialog(
      state.dialogWindow,host.itemRecordBytes(record)[0]??0
    );
  }
);

/** Original 0x4683EF item-record detail selection callback. */
export const nativeSelectItemDetail4683ef=defineNativeFunction(
  {
    address:'0x004683EF',name:'FUN_004683ef',
    evidence:'docs/native-main/pseudocode/004683ef.c'
  },
  (
    state:NativeItemDialogActionState,itemValue:number,
    host:NativeItemDialogActionHost
  ):void=>{
    const record=itemValue<0
      ?Uint8Array.of(0xff,0,0,1,0,0,0,0)
      :host.itemRecordBytes(host.call('463f9c',state,itemValue));
    host.call('468ebe',state.detailViewModel,record);
  }
);

/** Original 0x468BD1 selected-item quantity action. */
export const nativeChangeSelectedItemQuantity468bd1=defineNativeFunction(
  {
    address:'0x00468BD1',name:'FUN_00468bd1',
    evidence:'docs/native-main/pseudocode/00468bd1.c'
  },
  (
    state:NativeItemDialogActionState,itemValue:number,
    host:NativeItemDialogActionHost
  ):void=>{
    if(itemValue<0)return;
    host.call('465392');
    const record=host.call('463f9c',state,itemValue);
    host.call('4688eb',state,record);
  }
);

/** Original 0x468D7E owned-item consumption/removal commit. */
export const nativeConsumeOwnedItem468d7e=defineNativeFunction(
  {
    address:'0x00468D7E',name:'FUN_00468d7e',
    evidence:
      'docs/native-main/pseudocode/00468d7e.c; owner view, item-state and ' +
      'roster removal remain host adapters'
  },
  (
    state:NativeItemDialogActionState,recordValue:number,
    host:NativeItemDialogActionHost
  ):0|1=>{
    const record=host.itemRecordBytes(recordValue);
    if(record.length<4)throw new RangeError(
      'Native owned-item record is truncated'
    );
    if(host.call('407907',state.ownerState,record[0])===0)return 0;
    const resource=host.call(
      '40c6ea',0x004a1140+record[0]!*0x19
    )&0xff;
    if(host.call('468cdc',state,resource)===0)return 0;
    host.call(
      '407d78',state.ownerState,resource,record[0],
      record[2],record[3]
    );
    host.call('46942a',state,resource);
    host.call('479a01',host.call('409500',state.ownerState));
    return 1;
  }
);

export interface NativeItemColumnDialogState {
  modeByte:number;
  listWindow:unknown;
  windowA:unknown;
  windowB:unknown;
  primaryState:unknown;
  secondaryState:unknown;
  ownerView:unknown;
  field1c:number;
}

export interface NativeItemColumnDialogHost {
  configureColumns(
    state:NativeItemColumnDialogState,count:number,
    columns:readonly number[]
  ):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  call(address:string,...args:unknown[]):number;
}

function initializeItemColumns(
  state:NativeItemColumnDialogState,count:number,
  columns:readonly number[],host:NativeItemColumnDialogHost
):void{
  if((state.modeByte&0xff)===0){
    host.configureColumns(state,count,columns);
    host.call('4676ef',state);
  }else{
    host.sendMessage(state.listWindow,0x1009,0,0);
  }
}

/** Original 0x467E57 item-dialog three-column layout A. */
export const nativeLayoutItemColumns467e57=defineNativeFunction(
  {
    address:'0x00467E57',name:'FUN_00467e57',
    evidence:
      'docs/native-main/pseudocode/00467e57.c; column controls, selection and ' +
      'list-view geometry remain host adapters'
  },
  (state:NativeItemColumnDialogState,host:NativeItemColumnDialogHost):void=>{
    initializeItemColumns(state,3,[0,4,0xb,3],host);
    host.call('466a73',state,state.secondaryState);
    state.field1c=0;
    host.call('465ff9',state.ownerView,state.windowA,state.windowB);
  }
);

export interface NativeItemColumnLoopHost
  extends NativeItemColumnDialogHost {
  columnGroup(state:NativeItemColumnDialogState,rowOffset:number):unknown;
}

/** Original 0x467F2E item-dialog seven-column layout with three scans. */
export const nativeLayoutItemColumns467f2e=defineNativeFunction(
  {
    address:'0x00467F2E',name:'FUN_00467f2e',
    evidence:
      'docs/native-main/pseudocode/00467f2e.c; column-group records and list ' +
      'geometry remain host adapters'
  },
  (state:NativeItemColumnDialogState,host:NativeItemColumnLoopHost):void=>{
    initializeItemColumns(state,7,[0,0xc,3,5,1,2,0xa,7],host);
    host.call('4668e1',state,state.primaryState,0xff,0,1);
    host.call('464d2b',state,0,0);
    let rowOffset=0;
    for(let column=0;column<3;column++){
      rowOffset+=host.call(
        '466d5d',state,host.columnGroup(state,rowOffset),column,0
      );
    }
    host.call('4640cd',state);
  }
);

/** Original 0x468028 item-dialog four-column layout. */
export const nativeLayoutItemColumns468028=defineNativeFunction(
  {
    address:'0x00468028',name:'FUN_00468028',
    evidence:
      'docs/native-main/pseudocode/00468028.c; column controls, list geometry ' +
      'and width fit remain host adapters'
  },
  (state:NativeItemColumnDialogState,host:NativeItemColumnDialogHost):void=>{
    initializeItemColumns(state,4,[0,0xb,4,5,4],host);
    host.call('466a73',state,state.primaryState);
    state.field1c=0;
    host.call('4640cd',state);
  }
);

/** Original 0x46878A item-dialog seven-column layout. */
export const nativeLayoutItemColumns46878a=defineNativeFunction(
  {
    address:'0x0046878A',name:'FUN_0046878a',
    evidence:
      'docs/native-main/pseudocode/0046878a.c; column controls, selection and ' +
      'width fit remain host adapters'
  },
  (state:NativeItemColumnDialogState,host:NativeItemColumnDialogHost):void=>{
    initializeItemColumns(state,7,[0,3,8,5,0xb,7,6,7],host);
    host.call(
      '466b2d',state,state.secondaryState,0xff,0,1
    );
    host.call('464d2b',state,0,0);
    host.call('4640cd',state);
  }
);

/** Original 0x468B3E item-dialog five-column layout. */
export const nativeLayoutItemColumns468b3e=defineNativeFunction(
  {
    address:'0x00468B3E',name:'FUN_00468b3e',
    evidence:
      'docs/native-main/pseudocode/00468b3e.c; column controls and list width ' +
      'fit remain host adapters'
  },
  (state:NativeItemColumnDialogState,host:NativeItemColumnDialogHost):void=>{
    initializeItemColumns(state,5,[0,4,5,0xb,6,5],host);
    host.call('466c87',state,state.primaryState);
    host.call('464d2b',state,0,0);
    host.call('4640cd',state);
  }
);

export interface NativeItemSelectionHandlerState {
  detailViewModel:unknown;
}

export interface NativeItemSelectionHandlerHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x468834 selected-item quantity/removal coordinator.
 */
export const nativeHandleSelectedItem468834=defineNativeFunction(
  {
    address:'0x00468834',name:'FUN_00468834',
    evidence:
      'docs/native-main/pseudocode/00468834.c; selected record and owned-item ' +
      'controllers remain host adapters'
  },
  (
    state:NativeItemSelectionHandlerState,itemValue:number,
    host:NativeItemSelectionHandlerHost
  ):void=>{
    if(itemValue<0)return;
    const record=host.call('463f9c',state,itemValue);
    if(host.call('4684cc',state,record)!==0){
      host.call('468d7e',state.detailViewModel,record);
    }
  }
);

export interface NativeItemQuantityState {
  dialogWindow:unknown;
  listWindow:unknown;
  inventoryState:unknown;
  ownerView:unknown;
}

export interface NativeItemQuantityHost {
  itemRecordBytes(record:number):Uint8Array;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  setDlgItemInt(
    window:unknown,controlId:number,value:number,signed:boolean
  ):void;
  call(address:string,...args:unknown[]):number;
}

function itemTableAddress(itemId:number):number{
  return (0x004a1140+itemId*0x19)>>>0;
}

function markVisibleItemRows(
  state:NativeItemQuantityState,oldAmount:number,newAmount:number,
  host:NativeItemQuantityHost
):void{
  const count=host.call('41c3c0',state);
  for(let item=0;item<count;item++){
    const record=host.call('463f9c',state,item);
    const id=host.itemRecordBytes(record)[0]??0;
    const amount=host.call('40e070',itemTableAddress(id));
    if(amount<=oldAmount&&newAmount<amount){
      host.sendMessage(state.listWindow,0x1015,item,item);
    }
  }
}

/**
 * Original 0x4684CC selected-item quantity adjustment.
 */
export const nativeAdjustItemQuantity4684cc=defineNativeFunction(
  {
    address:'0x004684CC',name:'FUN_004684cc',
    evidence:
      'docs/native-main/pseudocode/004684cc.c; inventory config, item table, ' +
      'dialog text and list messages remain host adapters'
  },
  (
    state:NativeItemQuantityState,recordValue:number,
    host:NativeItemQuantityHost
  ):0|1=>{
    const record=host.itemRecordBytes(recordValue);
    if(record.length<4)throw new RangeError(
      'Native item quantity record is truncated'
    );
    if(
      (new DataView(
        record.buffer,record.byteOffset,record.byteLength
      ).getUint32(4,true)|0)===0
    )return 0;

    host.call('465392');
    const id=record[0]!;
    const unitAmount=host.call('40e070',itemTableAddress(id));
    host.call('40e1d0',state.inventoryState);
    const rawAmount=host.call(
      '40c6ea',itemTableAddress(id)
    );
    const owner=host.call('472f30',state.ownerView);
    const capped=host.call('4065f0',owner,rawAmount);
    if(
      (capped&0xff)!==0xff
      &&host.call('40d6e0',state.inventoryState)>199
    ){
      host.call('463e67',state);
      const ownerIndex=host.call('40d28f',state.inventoryState)&0xff;
      const unitId=host.call(
        '45f670',0x004aeb68+ownerIndex*0x28
      );
      host.call(
        '46d9a4',state.dialogWindow,unitId,0x0048e720,0
      );
      host.call('463e95',state);
      return 0;
    }

    const limit=host.call('40e070',itemTableAddress(id));
    const namePointer=host.call('45f710',itemTableAddress(id));
    const text=new Uint8Array(0x40);
    host.call(
      'wsprintfA',text,0x00486d48,namePointer,limit
    );
    host.call('463e67',state);
    const ownerIndex=host.call('40d28f',state.inventoryState)&0xff;
    const displayName=host.call(
      '41a170',0x004aeb68+ownerIndex*0x28
    );
    const accepted=host.call(
      '46d9a4',state.dialogWindow,displayName,text,1
    );
    if(accepted===0){
      host.call('463e95',state);
      return 0;
    }
    const oldAmount=host.call('40e1d0',state.inventoryState);
    host.call('40dc23',state.inventoryState,unitAmount);
    const newAmount=host.call('40e1d0',state.inventoryState);
    host.setDlgItemInt(
      state.dialogWindow,0x475,newAmount,false
    );
    markVisibleItemRows(
      state,oldAmount,newAmount,host
    );
    host.call('464060',state,recordValue);
    host.call('463e95',state);
    return 1;
  }
);

/**
 * Shared 0x4688EB quantity calculation. This is not a separate native
 * function; it preserves the three reads before the modal prompt so the host
 * can display the same maximum that the native controller will accept.
 */
export interface NativeItemPurchaseQuote {
  itemId:number;
  unitAmount:number;
  currentMoney:number;
  held:number;
  available:number;
}

export function nativeItemPurchaseQuote4688eb(
  state:NativeItemQuantityState,recordValue:number,
  host:NativeItemQuantityHost
):NativeItemPurchaseQuote{
  const record=host.itemRecordBytes(recordValue);
  const itemId=record[0]??0;
  const unitAmount=host.call('40e070',itemTableAddress(itemId));
  const currentMoney=host.call('40e1d0',state.inventoryState);
  const held=host.call(
    '40db3e',state.inventoryState,itemId
  )&0xff;
  let available=(99-held)&0xff;
  if(
    currentMoney<=unitAmount*available
    &&unitAmount*available-currentMoney!==0
    &&unitAmount!==0
  ){
    available=Math.trunc(currentMoney/unitAmount)&0xff;
  }
  return {itemId,unitAmount,currentMoney,held,available};
}

/**
 * Original 0x4688EB selected-item quantity prompt and maximum clamp.
 */
export const nativePromptItemQuantity4688eb=defineNativeFunction(
  {
    address:'0x004688EB',name:'FUN_004688eb',
    evidence:
      'docs/native-main/pseudocode/004688eb.c; inventory limits, numeric ' +
      'dialog controller and list messages remain host adapters'
  },
  (
    state:NativeItemQuantityState,recordValue:number,
    host:NativeItemQuantityHost
  ):0|1=>{
    const quote=nativeItemPurchaseQuote4688eb(state,recordValue,host);
    const {itemId:id,unitAmount:amount,held,available}=quote;
    const dialogState=new Uint8Array(0x50);
    host.call('472e50',dialogState);
    host.call('463e67',state);
    const requested=host.call(
      '46dd57',dialogState,state.dialogWindow,id,available,1
    );
    host.call('463e95',state);
    if(requested<1){
      host.call('472ef0',dialogState);
      return 0;
    }
    const nextHeld=host.call(
      '40db3e',state.inventoryState,id
    )&0xff;
    host.call(
      '40dafb',state.inventoryState,id,
      (nextHeld+requested)&0xff
    );
    const oldAmount=host.call('40e1d0',state.inventoryState);
    host.call(
      '40dc23',state.inventoryState,amount*requested
    );
    const newAmount=host.call('40e1d0',state.inventoryState);
    host.setDlgItemInt(
      state.dialogWindow,0x475,newAmount,false
    );
    markVisibleItemRows(
      state,oldAmount,newAmount,host
    );
    host.call('464060',state,recordValue);
    host.call('472ef0',dialogState);
    return 1;
  }
);
