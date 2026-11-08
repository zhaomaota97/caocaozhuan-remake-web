import {defineNativeFunction} from '../registry';
import {nativeUnitFlagMask} from './accessors';
import {nativeActorBoundedByte05} from './miscNativeFunctions';
import {
  nativePresentationSetDword20,nativePresentationSetDword34,
  type NativeRecord
} from './recordFields';
import {
  nativeTextSetBlue,nativeTextSetGreen,nativeTextSetRed,type NativeTextState
} from './textState';
import {nativeFormatTextVarargs} from './textFormat';
import {nativeFormatObjectUnitName} from './wrapperFunctions';

/** Exact 0x45119F/0x450ED5 format observed at 0x40FAA0. */
const NATIVE_STATUS_DOUBLE=Uint8Array.of(
  0x25,0x34,0x75,0x20,0x2f,0x25,0x34,0x75
);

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

export interface NativeActorNamePaintHost {
  characterRecord(unitId:number):{bytes:Uint8Array};
  drawText(name:Uint8Array):void;
}

/**
 * Original 0x4403AA actor-name paint. Actor byte +5 selects the native color
 * pair; the selected-state bit 2 changes color component 1 only for branch
 * zero. Text state components and draw parameters are reset in native order.
 */
export const nativePaintActorName=defineNativeFunction(
  {
    address:'0x004403AA',
    name:'FUN_004403aa',
    evidence:'docs/native-main/pseudocode/004403aa.c'
  },
  (
    actor:NativeRecord,selected:number,text:NativeTextState,
    host:NativeActorNamePaintHost
  ):void=>{
    let green=0x12,primary=0x1f;
    const kind=nativeActorBoundedByte05({bytes:actor.bytes});
    if(kind===0){
      primary=0x2a;
      if((selected|0)!==0&&nativeUnitFlagMask(actor,2))green=0x18;
    }else if(kind===1){
      primary=0xad;
    }else if(kind===2||kind===3){
      primary=0xac;
    }
    nativeTextSetRed(text,4);
    nativePresentationSetDword34(text,1);
    nativeTextSetGreen(text,green);
    nativePresentationSetDword20(text,primary);
    const name=nativeFormatObjectUnitName(actor,host);
    host.drawText(name);
    nativeTextSetGreen(text,0x12);
    nativePresentationSetDword20(text,0);
    nativePresentationSetDword34(text,0);
  }
);

export interface NativeStatusBarPaintHost extends NativeStatusBarRatioHost {
  beginDrawing():void;
  clearGauge(x:number,y:number,width:number,height:number):void;
  drawIcon(resourceOffset:number,x:number,y:number):void;
  drawBar(left:number,top:number,right:number,bottom:number):void;
  endDrawing():void;
  moveText(x:number,y:number):void;
  drawText(text:Uint8Array):void;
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
    text:NativeTextState,
    host:NativeStatusBarPaintHost
  ):void=>{
    const gaugeY=y+8;
    host.beginDrawing();
    host.clearGauge(x,gaugeY,0x80,8);
    host.drawIcon(NATIVE_STATUS_ICON_OFFSETS[kind]??0,8,8);
    const ratio=nativeStatusBarRatio(kind,value,host);
    if(ratio!==0)host.drawBar(x,gaugeY,x-1+ratio,gaugeY+7);
    host.endDrawing();
    nativeTextSetRed(text,4);
    nativePresentationSetDword34(text,1);
    nativeTextSetBlue(text,0);
    nativeTextSetGreen(text,0x12);
    nativePresentationSetDword20(text,0x1f);
    host.moveText((x>>3)+3,y);
    if(kind===0||kind===1){
      host.drawText(nativeFormatTextVarargs(NATIVE_STATUS_DOUBLE,[
        value>>>0,host.maximum(kind)>>>0
      ]));
    }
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
    firstValue:number,secondValue:number,variant:number,text:NativeTextState,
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
    nativeTextSetRed(text,4);
    nativePresentationSetDword34(text,1);
    nativeTextSetBlue(text,0);
    nativePresentationSetDword20(text,0x1f);
    nativeTextSetGreen(text,0x12);
    if(kind===0||kind===1){
      host.moveText((x>>3)+3,y);
      host.drawText(nativeFormatTextVarargs(NATIVE_STATUS_DOUBLE,[
        firstValue>>>0,host.maximum(kind)>>>0
      ]));
    }
  }
);
