import {defineNativeFunction} from '../registry';
import {nativeClampDifference} from '../script/scenarioConfigCommand';

function readByte(record:Uint8Array,offset:number):number{
  const value=record[offset];
  if(value===undefined)throw new RangeError(`Native presentation byte +0x${offset.toString(16)} is missing`);
  return value;
}

export interface NativeCursorMoveInput {
  record:Uint8Array;
  applyMove(
    record:Uint8Array,x:number,y:number,width:number,height:number
  ):void;
  flushCursor():void;
}

/**
 * Original 0x45461C cursor clear and optional move. The native size selector
 * and 0xFF coordinate checks are preserved; 0x453B48 and 0x476882 are explicit
 * host presentation boundaries.
 */
export const nativeClearStrategyCursor=defineNativeFunction(
  {
    address:'0x0045461C',
    name:'FUN_0045461c',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045461c.c'
  },
  (input:NativeCursorMoveInput):void=>{
    const record=input.record;
    let x=readByte(record,0x54),y=readByte(record,0x55);
    record[0x54]=0xff;
    record[0x55]=0xff;
    const mode=readByte(record,0x61);
    let width=1,height=1;
    if(mode!==0&&mode<3){
      x=nativeClampDifference(x,1);
      y=nativeClampDifference(y,1);
      width=3;
      height=3;
    }else if(mode===3){
      x=nativeClampDifference(x,2);
      y=nativeClampDifference(y,2);
      width=5;
      height=5;
    }
    if(x!==0xff&&y!==0xff)input.applyMove(record,x,y,width,height);
    input.flushCursor();
  }
);

export interface NativeScreenPositionDependencies {
  setScreenPosition(x:number,y:number):void;
  wait(frameCount:number):void;
  present():void;
}

/** Original 0x421879 screen-position commit, wait and present sequence. */
export const nativeCommitScreenPosition=defineNativeFunction(
  {
    address:'0x00421879',
    name:'FUN_00421879',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00421879.c'
  },
  (x:number,y:number,deps:NativeScreenPositionDependencies):void=>{
    deps.setScreenPosition(x|0,y|0);
    deps.wait(4);
    deps.present();
  }
);
