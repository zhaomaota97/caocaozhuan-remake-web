import {defineNativeFunction} from '../registry';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';

const NATIVE_PROGRESS_DOUBLE=Uint8Array.of(
  0x25,0x33,0x64,0x2f,0x25,0x33,0x64,0x20
);
const NATIVE_PROGRESS_SINGLE=Uint8Array.of(0x25,0x33,0x64,0x20);
const NATIVE_PROGRESS_MAX=Uint8Array.of(0x25,0x73,0x20);
const NATIVE_MAX_TEXT=Uint8Array.of(0x4d,0x41,0x58);

export interface NativeProgressBarRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeProgressBarHost {
  systemColor(index:number):number;
  fillSolid(rect:NativeProgressBarRect,color:number):void;
  createClip(rect:NativeProgressBarRect):unknown;
  selectClip(region:unknown,rect:NativeProgressBarRect):void;
  resetClip(region:unknown):void;
  deleteClip(region:unknown):void;
  beginPattern():void;
  selectPattern(source:Uint8Array,width:number,height:number):void;
  fillPattern(rect:NativeProgressBarRect):void;
  endPattern():void;
  resource(offset:number):Uint8Array;
  drawText(
    text:Uint8Array,rect:NativeProgressBarRect,
    flags:number,color:number
  ):void;
}

function readProgressDword(
  progress:{bytes:Uint8Array},offset:number
):number{
  if(offset+4>progress.bytes.length){
    throw new RangeError('Native progress-bar state is truncated');
  }
  return new DataView(
    progress.bytes.buffer,progress.bytes.byteOffset,
    progress.bytes.byteLength
  ).getInt32(offset,true);
}

/**
 * Original 0x46146F owner-drawn progress bar.
 *
 * Solid backdrop and clipped pattern passes precede the three text color
 * passes. Native mode presets 1..9 override the record's four style fields;
 * any other mode reads +0x10/+0x14/+0x18/+0x1C directly.
 */
export const nativeDrawProgressBar=defineNativeFunction(
  {
    address:'0x0046146F',
    name:'FUN_0046146f',
    evidence:'docs/native-main/pseudocode/0046146f.c'
  },
  (
    progress:{bytes:Uint8Array},bounds:NativeProgressBarRect,
    text:Uint8Array|undefined,mode:number,
    host:NativeProgressBarHost
  ):void=>{
    const kind=mode&0xffffffff;
    let foregroundResource:number;
    let foregroundColor:number;
    let patternResource:number;
    let textColor:number;
    let fallback:Uint8Array|undefined;
    switch(kind){
      case 1:
        foregroundResource=0x80;foregroundColor=0x2ff0000;
        patternResource=0xffffffff;textColor=host.systemColor(0x12);
        break;
      case 2:
      case 4:
        foregroundResource=0x140;foregroundColor=0x2ff0000;
        patternResource=0xffffffff;textColor=host.systemColor(0x12);
        break;
      case 3:
        foregroundResource=0x40;foregroundColor=0x2ff0000;
        patternResource=0xffffffff;textColor=host.systemColor(0x12);
        break;
      case 5:
        foregroundResource=0x140;foregroundColor=0x2ff0000;
        patternResource=0xffffffff;textColor=host.systemColor(0x12);
        if(readProgressDword(progress,0)===0xff&&!text){
          fallback=nativeFormatTextVarargs(NATIVE_PROGRESS_MAX,[NATIVE_MAX_TEXT]);
        }
        break;
      case 6:
        foregroundResource=0xc0;foregroundColor=0x200ffff;
        patternResource=0xffffffff;textColor=host.systemColor(0x12);
        break;
      case 7:
        foregroundResource=0xc0;foregroundColor=0x200ffff;
        patternResource=0;textColor=0x200ffff;
        break;
      case 8:
        foregroundResource=0xc0;foregroundColor=0x200ffff;
        patternResource=0x100;textColor=0x2000080;
        if(!text){
          fallback=nativeFormatTextVarargs(NATIVE_PROGRESS_DOUBLE,[
            readProgressDword(progress,0),
            readProgressDword(progress,4)
          ]);
        }
        break;
      case 9:
        foregroundResource=0x40;foregroundColor=0x2ff0000;
        patternResource=0;textColor=0x200ffff;
        if(!text){
          fallback=nativeFormatTextVarargs(NATIVE_PROGRESS_DOUBLE,[
            readProgressDword(progress,4),
            readProgressDword(progress,8)
          ]);
        }
        break;
      default:
        foregroundResource=readProgressDword(progress,0x10)>>>0;
        foregroundColor=readProgressDword(progress,0x14)>>>0;
        patternResource=readProgressDword(progress,0x18)>>>0;
        textColor=readProgressDword(progress,0x1c)>>>0;
    }
    const original={...bounds};
    host.fillSolid(original,host.systemColor(0x0f));
    const region=host.createClip(original);
    host.selectClip(region,original);
    const backgroundEnd={
      left:original.left,top:original.top,
      right:original.right,bottom:original.bottom
    };
    const denominator=readProgressDword(progress,8);
    if(denominator!==0){
      backgroundEnd.right=Math.trunc(
        (original.left
          +(original.right-original.left)*readProgressDword(progress,4))
        /denominator
      );
    }
    host.beginPattern();
    if((patternResource|0)>=0){
      host.selectPattern(
        host.resource(patternResource),8,8
      );
      host.fillPattern({
        left:original.left,top:original.top,
        right:backgroundEnd.right,bottom:original.bottom
      });
    }
    let foreground:{
      left:number;top:number;right:number;bottom:number;
    };
    const numerator=readProgressDword(progress,0);
    const current=readProgressDword(progress,4);
    if(current===0){
      if(denominator===0){
        foreground={...original};
      }else{
        foreground={
          left:original.left,top:original.top,
          right:Math.trunc(
            (original.left+(original.right-original.left)*numerator)
            /denominator
          ),
          bottom:original.bottom
        };
      }
    }else{
      foreground={
        left:backgroundEnd.left,top:backgroundEnd.top,
        right:Math.trunc(
          (backgroundEnd.left
            +(backgroundEnd.right-backgroundEnd.left)*numerator)
          /current
        ),
        bottom:backgroundEnd.bottom
      };
    }
    if((foregroundResource|0)>=0){
      host.selectPattern(host.resource(foregroundResource),8,8);
      host.fillPattern(foreground);
    }
    if(!text){
      if(current===0){
        text=nativeFormatTextVarargs(NATIVE_PROGRESS_SINGLE,[numerator]);
      }else{
        text=nativeFormatTextVarargs(NATIVE_PROGRESS_DOUBLE,[
          numerator,current
        ]);
      }
    }
    text=fallback??text;
    const textFlags=readProgressDword(progress,0x0c)>>>0;
    host.selectClip(region,{
      left:backgroundEnd.right,top:original.top,
      right:original.right,bottom:original.bottom
    });
    host.drawText(text,original,textFlags,host.systemColor(8));
    host.selectClip(region,{
      left:foreground.right,top:backgroundEnd.top,
      right:backgroundEnd.right,bottom:backgroundEnd.bottom
    });
    host.drawText(text,original,textFlags,textColor);
    host.selectClip(region,foreground);
    host.drawText(text,original,textFlags,foregroundColor);
    host.resetClip(region);
    host.deleteClip(region);
    host.endPattern();
  }
);

export interface NativeSimpleProgressBarHost {
  runtimeModeIsThree():boolean;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x476715 simple 200-unit progress painter. The native percentage
 * math always produces a two-pixel-per-unit bar, then selects the <16 and
 * <85 card resources before repainting the background and foreground halves.
 */
export const nativeDrawSimpleProgressBar=defineNativeFunction(
  {
    address:'0x00476715',
    name:'FUN_00476715',
    evidence:
      'docs/native-main/pseudocode/00476715.c; ' +
      'indexed card resources are supplied by the host'
  },
  (valueValue:number,host:NativeSimpleProgressBarHost):void=>{
    if(host.runtimeModeIsThree())return;
    const value=valueValue&0xff;
    let end=Math.trunc(Math.trunc(value*100/100)*200/100);
    if(end===0)end=1;
    host.call('47cae3',4);
    host.call('41e5db');
    host.call('47d1ca',7);
    host.call('47d1f1',4,0x1f,0);
    const leftResource=host.call(
      '47fa40',0x004aeb50,value<0x10?0x40:0,0,4
    );
    host.call('47d38d',8,8,leftResource);
    host.call('47dbc3',0,0,end-1,7,2);
    const rightResource=host.call(
      '47fa40',0x004aeb50,value<0x55?0xc0:0x40,0,4
    );
    host.call('47d38d',8,8,rightResource);
    host.call('47dbc3',end,0,199,7,2);
    host.call('47d1f1',4,0x1f,0);
    host.call('41e5f6');
    host.call('47cae3',0);
    host.call('475fc7',0x004b6a98,2);
  }
);

export interface NativeProgressControlState {
  bytes:Uint8Array;
}

export interface NativeProgressControlHost extends NativeProgressBarHost {
  rootWindow(state:NativeProgressControlState):unknown;
  dialogItem(window:unknown,id:number):unknown;
  clientRect(window:unknown):NativeProgressBarRect;
  progressRecord(state:NativeProgressControlState):{bytes:Uint8Array};
}

/** Original 0x4663F9 child-control progress-bar paint dispatch. */
export const nativePaintProgressControl=defineNativeFunction(
  {
    address:'0x004663F9',
    name:'FUN_004663f9',
    evidence:'docs/native-main/pseudocode/004663f9.c'
  },
  (
    state:NativeProgressControlState,
    drawContext:unknown,window:unknown,
    host:NativeProgressControlHost
  ):0=>{
    if(window===host.dialogItem(host.rootWindow(state),0x564)){
      nativeDrawProgressBar(
        host.progressRecord(state),host.clientRect(window),
        undefined,9,host
      );
    }
    return 0;
  }
);
