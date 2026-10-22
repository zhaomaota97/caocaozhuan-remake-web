import {defineNativeFunction} from '../registry';

export interface NativeSettingsPoint {
  x:number;
  y:number;
}

export interface NativeSettingsRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

/** Original 0x45DF3C two-row settings hit test. */
export const nativeHitTestSettingsRows=defineNativeFunction(
  {
    address:'0x0045DF3C',
    name:'FUN_0045df3c',
    evidence:'docs/native-main/pseudocode/0045df3c.c'
  },
  (
    point:NativeSettingsPoint,rectangles:readonly NativeSettingsRect[]
  ):number=>{
    for(let index=0;index<2;index++){
      const rect=rectangles[index];
      if(rect&&point.x>=rect.left&&point.x<rect.right
        &&point.y>=rect.top&&point.y<rect.bottom)return index;
    }
    return 0xff;
  }
);

export interface NativeSettingsMouseHost {
  getCapture():unknown;
  settingsWindow():unknown;
  setCapture(window:unknown):void;
  releaseCapture():void;
  updateBold():void;
  render():void;
}

/** Original 0x45DFA6 settings row mouse-down capture. */
export const nativePressSettingsRow=defineNativeFunction(
  {
    address:'0x0045DFA6',
    name:'FUN_0045dfa6',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045dfa6.c'
  },
  (
    record:{bytes:Uint8Array},point:NativeSettingsPoint,
    rectangles:readonly NativeSettingsRect[],host:NativeSettingsMouseHost
  ):number=>{
    if(record.bytes.length<=0x104){
      throw new RangeError('Native settings mouse state is truncated');
    }
    const row=nativeHitTestSettingsRows(point,rectangles);
    if(row<2){
      host.setCapture(host.settingsWindow());
      record.bytes[0x104]=row;
      host.updateBold();
      host.render();
    }
    return row;
  }
);

/** Original 0x45E002 settings hover/capture update. */
export const nativeUpdateSettingsHover=defineNativeFunction(
  {
    address:'0x0045E002',
    name:'FUN_0045e002',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e002.c'
  },
  (
    record:{bytes:Uint8Array},point:NativeSettingsPoint,
    rectangles:readonly NativeSettingsRect[],host:NativeSettingsMouseHost
  ):number=>{
    if(record.bytes.length<=0x104){
      throw new RangeError('Native settings hover state is truncated');
    }
    const row=host.getCapture()===host.settingsWindow()
      ?nativeHitTestSettingsRows(point,rectangles):0xff;
    if(record.bytes[0x104]!==row){
      record.bytes[0x104]=row;
      host.render();
    }
    return row;
  }
);

export interface NativeSettingsReleaseHost extends NativeSettingsMouseHost {
  currentSpeed():number;
  setCurrentSpeed(speed:number):void;
  setSecondarySpeed(speed:number):void;
  speedValue(row:number):number;
  applySpeed(speed:number):void;
  refreshList():void;
}

/** Original 0x45E063 settings mouse-up selection and speed cycling. */
export const nativeReleaseSettingsRow=defineNativeFunction(
  {
    address:'0x0045E063',
    name:'FUN_0045e063',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e063.c'
  },
  (
    record:{bytes:Uint8Array},point:NativeSettingsPoint,
    rectangles:readonly NativeSettingsRect[],
    host:NativeSettingsReleaseHost
  ):number=>{
    if(record.bytes.length<=0x104){
      throw new RangeError('Native settings release state is truncated');
    }
    let row=0xff;
    if(host.getCapture()===host.settingsWindow()){
      row=nativeHitTestSettingsRows(point,rectangles);
      host.releaseCapture();
    }
    if(row<2){
      record.bytes[0x104]=0xff;
      if(row===1){
        const current=host.currentSpeed();
        if(current>1&&current<6){
          let next=current+1;
          if(next>5)next=2;
          host.setCurrentSpeed(next);
          host.setSecondarySpeed(next);
        }
      }
      const speed=host.speedValue(row);
      host.setCurrentSpeed(speed);
      host.applySpeed(speed);
      host.refreshList();
      host.render();
    }else if(record.bytes[0x104]<2){
      record.bytes[0x104]=0xff;
      host.render();
    }
    return row;
  }
);

export interface NativeSettingsRowRenderHost {
  rowRect(row:number):NativeSettingsRect;
  lockGraphics():unknown;
  restoreGraphicsLock(state:unknown):void;
  allocateBuffer(width:number,height:number):unknown;
  releaseBuffer(buffer:unknown):void;
  renderPattern(
    row:number,xOffset:number,yOffset:number,destination:unknown
  ):void;
  blit(
    destination:unknown,x:number,y:number,
    width:number,height:number,source:unknown
  ):void;
  setDrawingParameters(value:number,first:number,second:number):void;
  setInk(ink:number):void;
  moveText(x:number,y:number):void;
  drawText(text:Uint8Array):void;
}

/**
 * Original 0x45E158 one-row speed rendering. When requested, two 0x58x0x10
 * buffers are prepared and the primary/secondary surfaces are swapped around
 * the text draw in the exact native order.
 */
export const nativeRenderSettingsRow=defineNativeFunction(
  {
    address:'0x0045E158',
    name:'FUN_0045e158',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e158.c'
  },
  (
    row:number,text:Uint8Array,ink:number,drawBackground:boolean,
    host:NativeSettingsRowRenderHost
  ):void=>{
    let primary:unknown,secondary:unknown;
    let graphicsLock:unknown;
    if(drawBackground){
      graphicsLock=host.lockGraphics();
      primary=host.allocateBuffer(0x58,0x10);
      secondary=host.allocateBuffer(0x58,0x10);
      host.restoreGraphicsLock(graphicsLock);
      if(primary!==undefined&&secondary!==undefined){
        host.renderPattern(row,0,0,primary);
        host.renderPattern(row,2,4,secondary);
        const rect=host.rowRect(row);
        host.blit(undefined,rect.left,rect.top,0x58,0x10,secondary);
      }
    }
    host.setDrawingParameters(0,0x1f,0);
    host.setInk(ink);
    const rect=host.rowRect(row);
    const xWithBias=rect.left+4;
    host.moveText(
      (xWithBias+((xWithBias>>31)&7))>>3,
      rect.top
    );
    host.drawText(text);
    host.setInk(0x12);
    if(drawBackground&&primary!==undefined&&secondary!==undefined){
      host.renderPattern(row,0,0,secondary);
      host.blit(undefined,rect.left,rect.top,0x58,0x10,primary);
      host.blit(undefined,rect.left+2,rect.top+4,0x58,0x10,secondary);
    }
    if(primary!==undefined)host.releaseBuffer(primary);
    if(secondary!==undefined)host.releaseBuffer(secondary);
  }
);

export interface NativeSettingsPageRenderHost extends NativeSettingsRowRenderHost {
  selectSurface(index:number):void;
  beginDrawing():void;
  endDrawing():void;
  blitPage(destination:unknown,x:number,y:number,width:number,height:number):void;
  currentSpeed():number;
  rowSpeedValue(row:number):number;
  rowText(row:number):Uint8Array;
}

/** Original 0x45E3F9 speed-page surface and row-selection renderer. */
export const nativeRenderSettingsPage=defineNativeFunction(
  {
    address:'0x0045E3F9',
    name:'FUN_0045e3f9',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e3f9.c'
  },
  (
    record:{bytes:Uint8Array},host:NativeSettingsPageRenderHost
  ):void=>{
    host.selectSurface(7);
    host.beginDrawing();
    host.blitPage(record.bytes.subarray(0x74),0x12c,0xf4,0x5a,0x2a);
    host.blitPage(record.bytes.subarray(0x74),0x12c,0xf4,0x5a,0x2a);
    const selected=record.bytes[0x104]!;
    const current=host.currentSpeed();
    for(let row=0;row<2;row++){
      const ink=host.rowSpeedValue(row)===current?0x12:0x18;
      if(row===selected){
        nativeRenderSettingsRow(row,host.rowText(row),ink,true,host);
      }else{
        nativeRenderSettingsRow(row,host.rowText(row),0x1f,true,host);
        nativeRenderSettingsRow(row,host.rowText(row),ink,false,host);
      }
    }
    host.endDrawing();
    host.selectSurface(0);
  }
);
