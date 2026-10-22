import {defineNativeFunction} from '../registry';

export interface NativeStatusBarRatioHost {
  maximum(kind:0|1):number;
}

/**
 * Original 0x45111C status-bar ratio. Kinds zero and one query their
 * respective native maximum accessors; kind two maps 0xFF to full scale.
 */
export const nativeStatusBarRatio=defineNativeFunction(
  {
    address:'0x0045111C',
    name:'FUN_0045111c',
    evidence:'docs/native-main/pseudocode/0045111c.c'
  },
  (kind:number,value:number,host:NativeStatusBarRatioHost):number=>{
    let maximum:number;
    let current=value>>>0;
    if(kind===0||kind===1){
      maximum=host.maximum(kind);
    }else{
      maximum=100;
      if(kind===2&&(current&0xff)===0xff)current=100;
    }
    if(maximum===0)throw new RangeError('Native status-bar maximum is zero');
    const percentage=Math.trunc((current*100)/maximum);
    return Math.trunc((percentage*0x80)/100);
  }
);

export interface NativeStatusBarPaintHost extends NativeStatusBarRatioHost {
  beginDrawing():void;
  clearGauge(x:number,y:number,width:number,height:number):void;
  drawIcon(resourceOffset:number,x:number,y:number):void;
  drawBar(left:number,top:number,right:number,bottom:number):void;
  endDrawing():void;
  moveText(x:number,y:number):void;
  drawMaximum(kind:0|1,actor:unknown):void;
  drawValueText():void;
}

const NATIVE_STATUS_ICON_OFFSETS=[0x80,0x40,0x140] as const;

/**
 * Original 0x45119F single status-bar painter. The 128x8 gauge and icon are
 * drawn first, the ratio is computed after resource selection, and text is
 * drawn only after the final end-drawing call.
 */
export const nativePaintStatusBar=defineNativeFunction(
  {
    address:'0x0045119F',
    name:'FUN_0045119f',
    evidence:'docs/native-main/pseudocode/0045119f.c'
  },
  (
    kind:number,x:number,y:number,actor:unknown,value:number,
    host:NativeStatusBarPaintHost
  ):void=>{
    const gaugeY=y+8;
    host.beginDrawing();
    host.clearGauge(x,gaugeY,0x80,8);
    host.drawIcon(NATIVE_STATUS_ICON_OFFSETS[kind]??0,8,8);
    const ratio=nativeStatusBarRatio(kind,value,host);
    if(ratio!==0)host.drawBar(x,gaugeY,x-1+ratio,gaugeY+7);
    host.endDrawing();
    host.moveText((x>>3)+3,y);
    if(kind===0||kind===1)host.drawMaximum(kind,actor);
    host.drawValueText();
  }
);

/**
 * Original 0x450ED5 paired status-bar painter. Kinds 3/4 swap bar values,
 * while resource offsets remain tied to the first 0/1 slot.
 */
export const nativePaintDualStatusBars=defineNativeFunction(
  {
    address:'0x00450ED5',
    name:'FUN_00450ed5',
    evidence:'docs/native-main/pseudocode/00450ed5.c'
  },
  (
    kind:number,x:number,y:number,actor:unknown,
    firstValue:number,secondValue:number,variant:number,
    host:NativeStatusBarPaintHost
  ):void=>{
    const swapped=variant===3||variant===4;
    const gaugeY=y+8;
    host.beginDrawing();
    host.clearGauge(x,gaugeY,0x80,8);
    host.drawIcon(swapped?0x100:0,8,8);
    const first=swapped?secondValue:firstValue;
    const firstRatio=nativeStatusBarRatio(kind,first,host);
    if(firstRatio!==0)host.drawBar(x,gaugeY,x-1+firstRatio,gaugeY+7);
    host.drawIcon(kind===0?0x80:0x40,8,8);
    const second=swapped?firstValue:secondValue;
    const secondRatio=nativeStatusBarRatio(kind,second,host);
    if(secondRatio!==0)host.drawBar(x,gaugeY,x-1+secondRatio,gaugeY+7);
    host.endDrawing();
    if(kind===0||kind===1){
      host.moveText((x>>3)+3,y);
      host.drawMaximum(kind,actor);
      host.drawValueText();
    }
  }
);
