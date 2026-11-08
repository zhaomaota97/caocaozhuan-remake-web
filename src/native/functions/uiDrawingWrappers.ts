import {defineNativeFunction} from '../registry';
import {
  nativeSetRecordDwords00_04_08,type NativeLeafRecord
} from './recordLeaves';

export interface NativeProgressTextRecord extends NativeLeafRecord {}

/**
 * Original 0x4613F3 progress-text control configuration. Current and maximum
 * values plus draw flags occupy +0/+4/+8; text flags and the two gradient
 * colors occupy +0x0C/+0x10/+0x14/+0x18/+0x1C.
 */
export const nativeInitializeProgressText=defineNativeFunction(
  {
    address:'0x004613F3',name:'FUN_004613f3',
    evidence:'docs/native-main/pseudocode/004613f3.c'
  },
  (
    record:NativeProgressTextRecord,current:number,maximum:number,
    flags:number,textFlags:number
  ):NativeProgressTextRecord=>{
    nativeSetRecordDwords00_04_08(record,current,maximum,flags);
    if(record.bytes.length<0x20){
      throw new RangeError('Native progress-text record is truncated');
    }
    const data=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    data.setUint32(0x0c,textFlags,true);
    data.setUint32(0x10,0x80,true);
    data.setUint32(0x14,0x2ff00ff,true);
    data.setUint32(0x18,0,true);
    data.setUint32(0x1c,0x2ffff00,true);
    return record;
  }
);

export interface NativeSystemDrawingHost {
  systemColor(index:number):number;
  drawBackground(
    drawContext:unknown,window:unknown,color:number,
    mode:number,rect:unknown
  ):void;
  drawFrame(
    drawContext:unknown,window:unknown,background:number,
    foreground:number,mode:number,rect:unknown
  ):void;
  drawFrameExtra(
    drawContext:unknown,window:unknown,background:number,
    foreground:number,mode:number,extra:unknown,rect:unknown
  ):void;
  drawPanel(
    context:unknown,color:number,mode:number,rect:unknown
  ):void;
}

/** Original 0x47128B system-background drawing wrapper. */
export const nativeDrawSystemBackground=defineNativeFunction(
  {
    address:'0x0047128B',name:'FUN_0047128b',
    evidence:'docs/native-main/pseudocode/0047128b.c'
  },
  (
    drawContext:unknown,window:unknown,mode:number,rect:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    host.drawBackground(
      drawContext,window,host.systemColor(0x0f),mode,rect
    );
  }
);

/** Original 0x47158B system frame drawing wrapper. */
export const nativeDrawSystemFrame=defineNativeFunction(
  {
    address:'0x0047158B',name:'FUN_0047158b',
    evidence:'docs/native-main/pseudocode/0047158b.c'
  },
  (
    drawContext:unknown,window:unknown,mode:number,rect:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    const foreground=host.systemColor(8);
    const background=host.systemColor(0x0f);
    host.drawFrame(
      drawContext,window,background,foreground,mode,rect
    );
  }
);

export interface NativeChildFramePositionRecord {
  bytes:Uint8Array;
}

export interface NativeChildFramePositionHost extends NativeSystemDrawingHost {
  clientToScreen(window:unknown,x:number,y:number):{x:number;y:number};
  screenToClient(window:unknown,x:number,y:number):{x:number;y:number};
}

/**
 * Original 0x4705FA child frame placement. The child origin is converted to
 * screen and back into parent-client coordinates before adding +0x18/+0x1C.
 */
export const nativeDrawPositionedChildFrame=defineNativeFunction(
  {
    address:'0x004705FA',
    name:'FUN_004705fa',
    evidence:'docs/native-main/pseudocode/004705fa.c'
  },
  (
    record:NativeChildFramePositionRecord,drawContext:unknown,window:unknown,
    host:NativeChildFramePositionHost
  ):void=>{
    if(record.bytes.length<0x20){
      throw new RangeError('Native child-frame position record is truncated');
    }
    const view=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    const parent=view.getUint32(4,true);
    const screen=host.clientToScreen(window,0,0);
    const client=host.screenToClient(parent,screen.x,screen.y);
    const rect={
      left:client.x+view.getInt32(0x18,true),
      top:client.y+view.getInt32(0x1c,true)
    };
    nativeDrawSystemFrame(drawContext,window,1,rect,host);
  }
);

/** Original 0x471981 system frame drawing wrapper with extra state. */
export const nativeDrawSystemFrameExtra=defineNativeFunction(
  {
    address:'0x00471981',name:'FUN_00471981',
    evidence:'docs/native-main/pseudocode/00471981.c'
  },
  (
    drawContext:unknown,window:unknown,mode:number,
    extra:unknown,rect:unknown,host:NativeSystemDrawingHost
  ):void=>{
    const foreground=host.systemColor(8);
    const background=host.systemColor(0x0f);
    host.drawFrameExtra(
      drawContext,window,background,foreground,mode,extra,rect
    );
  }
);

/** Original 0x471FDE system-window panel wrapper. */
export const nativeDrawSystemPanel=defineNativeFunction(
  {
    address:'0x00471FDE',name:'FUN_00471fde',
    evidence:'docs/native-main/pseudocode/00471fde.c'
  },
  (
    context:unknown,mode:number,rect:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    host.drawPanel(context,host.systemColor(0x0f),mode,rect);
  }
);

export interface NativeTemporarySurfaceState {
  surface:unknown;
  mainWindow:unknown;
}

export interface NativeTemporarySurfaceHost {
  setParent(window:unknown,parent:unknown):void;
  selectSurface(index:number):void;
  setMode(mode:number):void;
  drawPanel(x:number,y:number):void;
}

export interface NativeControlFrameState {
  class8Initialized:boolean;
  class1Initialized:boolean;
}

export interface NativeControlFrameHost {
  beginControlDrawing(drawContext:unknown):void;
  rootWindow(window:unknown):unknown;
  clientPointInRoot(window:unknown,root:unknown):{x:number;y:number};
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  systemColor(index:number):number;
  initializeClass8():void;
  initializeClass1():void;
  drawClass8(
    drawContext:unknown,color:number,rect:unknown,origin:unknown,flags:number
  ):number;
  drawClass1(
    drawContext:unknown,color:number,rect:unknown,origin:unknown,flags:number
  ):number;
  fillRect(
    drawContext:unknown,color:number,
    rect:{left:number;top:number;right:number;bottom:number}
  ):void;
}

/**
 * Original 0x4710C8 themed control background. Window ownership, client
 * conversion and opaque fallback drawing remain host sinks; root traversal,
 * one-time class setup and the button-face/non-face branch stay native.
 */
export const nativeDrawControlBackground=defineNativeFunction(
  {
    address:'0x004710C8',
    name:'FUN_004710c8',
    evidence:'docs/native-main/pseudocode/004710c8.c'
  },
  (
    state:NativeControlFrameState,drawContext:unknown,window:unknown,
    color:number,rect:unknown|undefined,flags:number,
    origin:{x:number;y:number}|undefined,host:NativeControlFrameHost
  ):number=>{
    host.beginControlDrawing(drawContext);
    const root=host.rootWindow(window);
    const point=origin??host.clientPointInRoot(window,root);
    const target=rect===undefined?host.clientRect(window):rect as {
      left:number;top:number;right:number;bottom:number;
    };
    if(!state.class8Initialized){
      state.class8Initialized=true;
      host.initializeClass8();
    }
    if(!state.class1Initialized){
      state.class1Initialized=true;
      host.initializeClass1();
    }
    if((color>>>0)===(host.systemColor(0x0f)>>>0)){
      return host.drawClass8(drawContext,color,target,point,flags)>>>0;
    }
    const result=host.drawClass1(drawContext,color,target,point,flags)>>>0;
    if(result===0)host.fillRect(drawContext,color,target);
    return 1;
  }
);

/** Original 0x47109E button-face background wrapper over 0x4710C8. */
export const nativeDrawSystemControlBackground=defineNativeFunction(
  {
    address:'0x0047109E',name:'FUN_0047109e',
    evidence:'docs/native-main/pseudocode/0047109e.c'
  },
  (
    state:NativeControlFrameState,drawContext:unknown,window:unknown,
    rect:unknown|undefined,flags:number,
    origin:{x:number;y:number}|undefined,host:NativeControlFrameHost
  ):void=>{
    nativeDrawControlBackground(
      state,drawContext,window,host.systemColor(0x0f),rect,flags,origin,host
    );
  }
);

export interface NativeBackgroundResetHost extends NativeControlFrameHost {
  resetClip():void;
}

/** Original 0x4712B1 transparent background and clip reset wrapper. */
export const nativeDrawTransparentControlBackground=defineNativeFunction(
  {
    address:'0x004712B1',
    name:'FUN_004712b1',
    evidence:'docs/native-main/pseudocode/004712b1.c'
  },
  (
    state:NativeControlFrameState,drawContext:unknown,window:unknown,
    color:number,flags:number,origin:{x:number;y:number}|undefined,
    host:NativeBackgroundResetHost
  ):void=>{
    const result=nativeDrawControlBackground(
      state,drawContext,window,color,undefined,flags,origin,host
    );
    if(result!==0)host.resetClip();
  }
);

export interface NativeSystemControlPaintHost
  extends NativeBackgroundResetHost, NativeControlTextHost {
  className(window:unknown):string;
  windowStyle(window:unknown):number;
  sendMessage(window:unknown,message:number,wParam:number,lParam:number):number;
  legacyTextShadowEnabled():boolean;
  drawButton(
    drawContext:unknown,window:unknown,background:number,foreground:number,
    mode:number,rect:unknown
  ):void;
  drawStaticIcon(
    drawContext:unknown,window:unknown,style:number,rect:unknown
  ):void;
}

/** Original 0x4715BA Button/Static system-control paint dispatcher. */
export const nativePaintSystemControl=defineNativeFunction(
  {
    address:'0x004715BA',
    name:'FUN_004715ba',
    evidence:'docs/native-main/pseudocode/004715ba.c'
  },
  (
    state:NativeControlFrameState,drawContext:unknown,window:unknown,
    background:number,foreground:number,mode:number,rect:unknown|undefined,
    origin:{x:number;y:number}|undefined,host:NativeSystemControlPaintHost
  ):void=>{
    const className=host.className(window).toUpperCase();
    if(className==='BUTTON'){
      host.drawButton(
        drawContext,window,background,foreground,mode,rect
      );
      return;
    }
    if(className!=='STATIC')return;
    const style=host.windowStyle(window)>>>0;
    const kind=style&0x1f;
    let textOn=host.isEnabled(window)?0:1;
    if(kind===7||kind===8||kind===9||kind===0x12){
      textOn=0;
    }else{
      textOn=1;
    }
    if(kind===0x0e){
      if(host.sendMessage(window,0x173,0,0)===0)textOn=1;
    }else if(kind===0x0f){
      if(host.sendMessage(window,0x173,3,0)===0)textOn=1;
    }
    if(!textOn)return;
    if(nativeDrawControlBackground(
      state,drawContext,window,background,undefined,mode,origin,host
    )===0)return;
    if(kind===3){
      host.drawStaticIcon(drawContext,window,style,rect);
    }else if(
      kind!==4&&kind!==5&&kind!==6&&kind!==0x0e&&kind!==0x0f
    ){
      let flags=0;
      const alignment=style&0xf;
      if(alignment===0)flags=0x10;
      else if(alignment===1)flags=0x11;
      else if(alignment===2)flags=0x12;
      const shadow=host.legacyTextShadowEnabled()
        ?Number((background>>>0)===(host.systemColor(0x0f)>>>0))
        :0;
      nativeDrawControlText(
        drawContext,window,flags,foreground,undefined,undefined,shadow,host
      );
    }
    host.resetClip();
  }
);

export interface NativeOwnerDrawTabItem {
  kind:number;
  itemIndex:number;
  imageIndex:number;
  window:unknown;
  drawContext:unknown;
  background:number;
  rect:{left:number;top:number;right:number;bottom:number};
}

export interface NativeOwnerDrawTabHost extends NativeControlFrameHost {
  itemText(itemIndex:number):string;
  textExtent(text:string):{width:number;height:number};
  itemRect(itemIndex:number):{
    left:number;top:number;right:number;bottom:number;
  };
  drawItemIcon(
    drawContext:unknown,window:unknown,itemIndex:number,
    x:number,y:number,width:number,height:number,enabled:boolean
  ):void;
  isEnabled(window:unknown):boolean;
  legacyTextShadowEnabled():boolean;
  renderText(
    drawContext:unknown,text:string,length:number,flags:number,color:number,
    rect:{left:number;top:number;right:number;bottom:number},shadow:number
  ):void;
}

/**
 * Original 0x472000 ODT_TAB item paint callback. The native routine rejects
 * every CtlType except 0x65 (ODT_TAB), obtains the label through
 * TCM_GETITEMA and obtains its rectangle through TCM_GETITEMRECT.
 */
export const nativePaintOwnerDrawTabItem=defineNativeFunction(
  {
    address:'0x00472000',
    name:'FUN_00472000',
    evidence:'docs/native-main/pseudocode/00472000.c'
  },
  (
    state:NativeControlFrameState,control:NativeOwnerDrawTabItem,
    drawFlags:number,origin:{x:number;y:number}|undefined,
    host:NativeOwnerDrawTabHost
  ):number=>{
    if(control.kind!==0x65)return 0;
    let textFlags=0x25;
    if(nativeDrawControlBackground(
      state,control.drawContext,control.window,control.background,
      control.rect,drawFlags,origin,host
    )===0){
      host.fillRect(
        control.drawContext,control.background,control.rect
      );
    }
    const text=host.itemText(control.itemIndex);
    const extent=host.textExtent(text);
    const lineHeight=Math.max(0x10,extent.height);
    const itemHeight=lineHeight+2;
    const itemWidth=extent.width+0x12+Math.trunc((itemHeight-extent.height)/2);
    const bounds=host.itemRect(control.itemIndex);
    const x=Math.trunc((control.rect.left+control.rect.right-itemWidth)/2);
    const y=control.rect.top+Math.trunc(
      (bounds.bottom-bounds.top-itemHeight+1)/2
    );
    const target={
      left:x,top:y,
      right:Math.trunc((control.rect.left+control.rect.right+1+itemWidth)/2),
      bottom:control.rect.top+itemHeight+Math.trunc(
        (bounds.bottom-bounds.top-itemHeight)/2
      )
    };
    if(control.imageIndex>=0){
      host.drawItemIcon(
        control.drawContext,control.window,control.imageIndex,
        target.left,target.top,target.right-target.left,
        target.bottom-target.top,host.isEnabled(control.window)
      );
      textFlags=0x26;
    }
    const shadow=host.legacyTextShadowEnabled()
      ?1
      :Number((host.systemColor(8)>>>0)===(host.systemColor(0x10)>>>0));
    host.renderText(
      control.drawContext,text,-1,textFlags,host.systemColor(8),
      target,shadow
    );
    return 1;
  }
);

export interface NativeControlTextHost {
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  windowTextBytes(window:unknown):{text:string;bytes:Uint8Array};
  isEnabled(window:unknown):boolean;
  systemColor(index:number):number;
  drawText(
    drawContext:unknown,text:string,length:number,flags:number,color:number,
    rect:{left:number;top:number;right:number;bottom:number},
    parameters:unknown,shadow:number
  ):void;
}

export interface NativeControlTextRenderHost {
  deviceCapsVerticalResolution():number;
  createControlFont(height:number):unknown;
  selectFont(font:unknown):unknown;
  systemColor(index:number):number;
  textExtent(
    drawContext:unknown,text:string,length:number
  ):{width:number;height:number};
  restoreFont(previous:unknown):void;
  deleteFont(font:unknown):void;
  setBackgroundMode(mode:number):void;
  textColor():number;
  setTextColor(color:number):void;
  drawCoreText(
    drawContext:unknown,text:string,length:number,rect:NativeTextRect,flags:number,
    parameters:unknown
  ):void;
}

export interface NativeCoreTextHost {
  setBackgroundMode(mode:number):void;
  textColor():number;
  setTextColor(color:number):void;
  drawText(
    drawContext:unknown,text:string,length:number,rect:NativeTextRect,flags:number,
    parameters:unknown
  ):void;
}

export interface NativeTextRect {
  left:number;top:number;right:number;bottom:number;
}

export interface NativeTextRectDrawHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x41ECF8 rectangle-offset text draw wrapper. All four rectangle
 * coordinates advance by the supplied offset before color mode 4 is selected
 * and 0x41E9B4 receives the half-size/height pair.
 */
export const nativeDrawOffsetTextRect41ecf8=defineNativeFunction(
  {
    address:'0x0041ECF8',name:'FUN_0041ecf8',
    evidence:
      'docs/native-main/pseudocode/0041ecf8.c; ' +
      '0x41E9B4 text bitmap generation remains a host call'
  },
  (
    rect:NativeTextRect,offset:number,size:number,color:number,
    text:unknown,textLength:number,host:NativeTextRectDrawHost
  ):void=>{
    rect.left=(rect.left+offset)|0;
    rect.top=(rect.top+offset)|0;
    rect.right=(rect.right+offset)|0;
    rect.bottom=(rect.bottom+offset)|0;
    host.call('47d239',4,color&0xff,0);
    host.call(
      '41e9b4',rect,Math.trunc(size/2),size,text,
      textLength,0,0
    );
  }
);

export interface NativeTextBitmapHost {
  mainWindow:unknown;
  strlen(text:unknown):number;
  getDC(window:unknown):unknown;
  createCompatibleDC(dc:unknown):unknown;
  createFont(height:number,width:number):unknown;
  selectObject(dc:unknown,object:unknown):unknown;
  measureText(
    dc:unknown,text:unknown,length:number
  ):{width:number;height:number};
  allocate(size:number):{handle:unknown;bytes:Uint8Array}|undefined;
  free(handle:unknown):void;
  createDibSection(
    dc:unknown,info:Uint8Array,width:number,height:number
  ):{bitmap:unknown;bits:Uint8Array}|undefined;
  setBackgroundColor(dc:unknown,color:number):void;
  setTextColor(dc:unknown,color:number):void;
  textOut(dc:unknown,x:number,y:number,text:unknown,length:number):void;
  deleteObject(object:unknown):void;
  deleteDC(dc:unknown):void;
  releaseDC(window:unknown,dc:unknown):void;
  showError():void;
  call(address:string,...args:unknown[]):number;
}

function reverseBitmapRows(
  pixels:Uint8Array,rowBytes:number,height:number
):void{
  for(let top=0,bottom=height-1;top<bottom;top++,bottom--){
    for(let column=0;column<rowBytes;column++){
      const a=top*rowBytes+column,b=bottom*rowBytes+column;
      const value=pixels[a]!;
      pixels[a]=pixels[b]!;
      pixels[b]=value;
    }
  }
}

/**
 * Original 0x41E9B4 text-to-monochrome-DIB renderer. It measures with the
 * native 16-pixel SimSun font, creates a 1-bit white-on-black bitmap,
 * rasterizes the text, reverses bottom-up rows, and blits the transparent
 * mask with the selected horizontal/vertical alignment.
 */
export const nativeRenderTextBitmap41e9b4=defineNativeFunction(
  {
    address:'0x0041E9B4',name:'FUN_0041e9b4',
    evidence:
      'docs/native-main/pseudocode/0041e9b4.c; ' +
      'GDI font, DIB and text rasterization remain host calls'
  },
  (
    rect:NativeTextRect,widthHalf:number,height:number,
    text:unknown,textLength:number,centerHorizontal:number,
    topLeft:number,host:NativeTextBitmapHost
  ):void=>{
    let length=textLength;
    if(length<1)length=host.strlen(text);
    const screenDC=host.getDC(host.mainWindow);
    const memoryDC=host.createCompatibleDC(screenDC);
    const font=host.createFont(-height,widthHalf);
    const previousFont=host.selectObject(memoryDC,font);
    const metrics=host.measureText(memoryDC,text,length);
    const bitmapWidth=Math.trunc((metrics.width+0x1f)/0x20)*0x20;
    const bitmapHeight=metrics.height;
    const rowBytes=Math.trunc(bitmapWidth/8);
    const imageSize=(rowBytes*bitmapHeight)>>>0;
    const allocation=host.allocate(0x30);
    if(!allocation){
      host.selectObject(memoryDC,previousFont);
      host.deleteObject(font);
      host.deleteDC(memoryDC);
      host.releaseDC(host.mainWindow,screenDC);
      host.showError();
      return;
    }
    const info=allocation.bytes;
    const header=new DataView(info.buffer,info.byteOffset,info.byteLength);
    header.setUint32(0,0x28,true);
    header.setUint32(4,bitmapWidth,true);
    header.setUint32(8,bitmapHeight,true);
    header.setUint16(0x0c,1,true);
    header.setUint16(0x0e,1,true);
    header.setUint32(0x10,0,true);
    header.setUint32(0x14,imageSize,true);
    for(const offset of [0x18,0x1c,0x20,0x24]){
      header.setUint32(offset,0,true);
    }
    info[0x28]=0xff;
    info[0x29]=0xff;
    info[0x2a]=0xff;
    info[0x2b]=0;
    if(info.length>=0x30)info.fill(0,0x2c,0x30);

    const section=host.createDibSection(
      screenDC,info,bitmapWidth,bitmapHeight
    );
    if(section){
      host.selectObject(memoryDC,section.bitmap);
      section.bits.fill(0,0,imageSize);
      host.setBackgroundColor(memoryDC,0xffffff);
      host.setTextColor(memoryDC,0);
      host.textOut(memoryDC,0,0,text,length);
      reverseBitmapRows(section.bits,rowBytes,bitmapHeight);
      let x=rect.left;
      let y=rect.top;
      if(topLeft===0){
        if(centerHorizontal!==0){
          x=Math.trunc((rect.left+rect.right-metrics.width)/2);
        }
        y=Math.trunc((rect.top+rect.bottom-metrics.height)/2);
      }
      host.call(
        '47e382',x,y,bitmapWidth,bitmapHeight,section.bits
      );
    }
    host.free(allocation.handle);
    host.selectObject(memoryDC,previousFont);
    host.deleteObject(font);
    host.deleteDC(memoryDC);
    if(section)host.deleteObject(section.bitmap);
    host.releaseDC(host.mainWindow,screenDC);
  }
);

export interface NativeButtonPaintState {
  pressed:boolean;
  contentRect:NativeTextRect;
  textFlags:number;
}

/**
 * Original 0x4719B4 button geometry/state selection. Theme painting and text
 * rasterization remain host sinks; the button-state arithmetic is native.
 */
export const nativeResolveButtonPaint=defineNativeFunction(
  {
    address:'0x004719B4',
    name:'FUN_004719b4',
    evidence:'docs/native-main/pseudocode/004719b4.c'
  },
  (
    style:number,buttonState:number,enabled:boolean,rect:NativeTextRect
  ):NativeButtonPaintState=>{
    const kind=style&0xf;
    const pressed=(buttonState&4)===4;
    const offset=pressed&&(kind===0||kind===1)?1:0;
    const contentRect={
      left:rect.left+2+offset,top:rect.top+2+offset,
      right:rect.right-2+offset,bottom:rect.bottom-2+offset
    };
    let flags=1;
    const stateGroup=style&0x2f00;
    if(stateGroup!==0x100){
      if(stateGroup===0x200)flags|=2;
      else if(stateGroup===0x300)flags|=1;
      if(stateGroup===0x400)flags|=0x20;
      else if(stateGroup===0x800)flags|=0x28;
      else if(kind===7)flags|=0x20;
      else flags|=0x24;
    }
    if(!enabled)flags|=0x100;
    return {pressed,contentRect,textFlags:flags};
  }
);

/** Original 0x47130C transparent-background text and shadow pass. */
export const nativeDrawTextWithShadow=defineNativeFunction(
  {
    address:'0x0047130C',
    name:'FUN_0047130c',
    evidence:'docs/native-main/pseudocode/0047130c.c'
  },
  (
    drawContext:unknown,text:string,length:number,rect:NativeTextRect,
    flags:number,color:number,shadowColor:number,
    parameters:unknown,host:NativeCoreTextHost
  ):void=>{
    host.setBackgroundMode(1);
    const previous=host.textColor();
    if((shadowColor>>>0)!==0xffffffff){
      host.setTextColor(shadowColor);
      host.drawText(drawContext,text,length,{
        left:rect.left+1,top:rect.top+1,
        right:rect.right+1,bottom:rect.bottom+1
      },flags,parameters);
    }
    host.setTextColor(color);
    host.drawText(drawContext,text,length,rect,flags,parameters);
    host.setTextColor(previous);
  }
);

/** Original 0x4714E4 control text and disabled-color/shadow selection. */
export const nativeDrawControlText=defineNativeFunction(
  {
    address:'0x004714E4',
    name:'FUN_004714e4',
    evidence:'docs/native-main/pseudocode/004714e4.c'
  },
  (
    drawContext:unknown,window:unknown,flags:number,color:number,
    rect:unknown|undefined,parameters:unknown,shadow:number,
    host:NativeControlTextHost
  ):void=>{
    const target=rect===undefined?host.clientRect(window):rect as {
      left:number;top:number;right:number;bottom:number;
    };
    const decoded=host.windowTextBytes(window);
    if(!host.isEnabled(window)){
      color=host.systemColor(0x10);
      shadow=1;
    }
    host.drawText(
      drawContext,decoded.text,decoded.bytes.length,
      flags,color,target,parameters,shadow
    );
  }
);

/** Original 0x471411 nine-point control text render and width result. */
export const nativeRenderControlText=defineNativeFunction(
  {
    address:'0x00471411',
    name:'FUN_00471411',
    evidence:'docs/native-main/pseudocode/00471411.c'
  },
  (
    drawContext:unknown,text:string,length:number,flags:number,color:number,
    rect:unknown,parameters:unknown,shadow:number,host:NativeControlTextRenderHost
  ):number=>{
    const points=host.deviceCapsVerticalResolution();
    const height=Math.round(9*points/0x48);
    const font=host.createControlFont(height);
    const previous=host.selectFont(font);
    const shadowColor=shadow!==0?host.systemColor(0x14):0xffffffff;
    nativeDrawTextWithShadow(
      drawContext,text,length,rect as NativeTextRect,flags,color,
      shadowColor,parameters,{
        setBackgroundMode:host.setBackgroundMode,
        textColor:host.textColor,
        setTextColor:host.setTextColor,
        drawText:host.drawCoreText
      }
    );
    const extent=host.textExtent(drawContext,text,length);
    host.restoreFont(previous);
    host.deleteFont(font);
    return extent.width;
  }
);

export interface NativeButtonIconHost {
  iconSize():{width:number;height:number};
  drawIcon(
    drawContext:unknown,x:number,y:number,enabled:boolean
  ):void;
  drawDisabledIcon(
    drawContext:unknown,x:number,y:number,width:number,height:number
  ):void;
}

/** Original 0x472403 left/right button icon placement and DrawState state. */
export const nativeDrawButtonIcon=defineNativeFunction(
  {
    address:'0x00472403',
    name:'FUN_00472403',
    evidence:'docs/native-main/pseudocode/00472403.c'
  },
  (
    drawContext:unknown,rect:{left:number;top:number;right:number;bottom:number},
    enabled:boolean,flags:number,host:NativeButtonIconHost
  ):void=>{
    const size=host.iconSize();
    const y=Math.trunc((rect.bottom+rect.top-size.height)/2);
    const left=rect.left+1+Math.trunc(
      (rect.bottom-rect.top-size.height)/2
    );
    const right=(
      rect.right-Math.trunc((rect.bottom-rect.top-size.height)/2)
      -size.width-1
    );
    if(enabled){
      host.drawIcon(drawContext,left,y,true);
      if((flags&2)!==0)host.drawIcon(drawContext,right,y,true);
    }else{
      host.drawDisabledIcon(drawContext,left,y,size.width,size.width);
      if((flags&2)!==0){
        host.drawDisabledIcon(
          drawContext,right,y,size.height,size.height
        );
      }
    }
  }
);

/**
 * Original 0x47252B temporary surface-21 repair pass. The surface returns to
 * the main window and surface zero even when the intermediate draw is host
 * owned.
 */
export const nativeRefreshTemporarySurface=defineNativeFunction(
  {
    address:'0x0047252B',name:'FUN_0047252b',
    evidence:'docs/native-main/pseudocode/0047252b.c'
  },
  (
    state:NativeTemporarySurfaceState,window:unknown,
    host:NativeTemporarySurfaceHost
  ):void=>{
    host.setParent(state.surface,window);
    host.selectSurface(0x15);
    host.setMode(7);
    host.drawPanel(0,0);
    host.setParent(state.surface,state.mainWindow);
    host.selectSurface(0);
  }
);
