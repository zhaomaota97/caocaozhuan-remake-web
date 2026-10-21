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

export interface NativeSortTargetsInput {
  state:Uint8Array;
  battleRecords:readonly {bytes:Uint8Array}[];
}

function targetPosition(battleRecords:readonly {bytes:Uint8Array}[],slot:number):number{
  const record=battleRecords[slot];
  if(!record)throw new RangeError(`Missing native battle record ${slot}`);
  const x=readByte(record.bytes,6),y=readByte(record.bytes,7);
  return x|(y<<8);
}

/**
 * Original 0x425452 insertion sort. Targets are ordered by native Y then X,
 * swapping target ids, masks, result dwords and tertiary-score dwords together.
 */
export const nativeSortEffectTargets=defineNativeFunction(
  {
    address:'0x00425452',
    name:'FUN_00425452',
    evidence:'docs/native-main/pseudocode/00425452.c'
  },
  (input:NativeSortTargetsInput):void=>{
    const state=input.state;
    for(let outer=1;;outer++){
      if(state[0x0d+outer]===0xff)return;
      if(state[0x0d+outer]===undefined){
        throw new RangeError('Native sorted target list is truncated');
      }
      for(let index=outer;index>0;index--){
        const previousSlot=state[0x0c+index];
        const currentSlot=state[0x0d+index];
        if(previousSlot===undefined||currentSlot===undefined){
          throw new RangeError('Native sorted target slot is missing');
        }
        const previous=targetPosition(input.battleRecords,previousSlot);
        const current=targetPosition(input.battleRecords,currentSlot);
        const previousY=previous>>>8,currentY=current>>>8;
        if(previousY<=currentY&&(
          currentY!==previousY||(previous&255)<=(current&255)
        ))break;
        state[0x0c+index]=currentSlot;
        state[0x0d+index]=previousSlot;
        swapBytes(state,0x254+index,0x255+index);
        swapDwords(state,0x80+index*4,0x84+index*4);
        swapDwords(state,0x2d4+index*4,0x2d8+index*4);
      }
    }
  }
);

function swapBytes(bytes:Uint8Array,left:number,right:number):void{
  const first=bytes[left],second=bytes[right];
  if(first===undefined||second===undefined){
    throw new RangeError('Native target swap byte is missing');
  }
  bytes[left]=second;
  bytes[right]=first;
}

function swapDwords(bytes:Uint8Array,left:number,right:number):void{
  const read=(offset:number)=>(
    bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24)
  )>>>0;
  const write=(offset:number,value:number)=>{
    for(let index=0;index<4;index++)bytes[offset+index]=value>>>(index*8);
  };
  if(left+4>bytes.length||right+4>bytes.length){
    throw new RangeError('Native target swap dword is missing');
  }
  const first=read(left);
  write(left,read(right));
  write(right,first);
}

export interface NativeEffectRequestDependencies {
  setState(object:unknown,mode:number):void;
  advance(object:unknown,value:number):void;
}

/** Original 0x40269B effect request state/advance pair. */
export const nativeCommitEffectRequest=defineNativeFunction(
  {
    address:'0x0040269B',
    name:'FUN_0040269b',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040269b.c'
  },
  (object:unknown,deps:NativeEffectRequestDependencies):void=>{
    deps.setState(object,3);
    deps.advance(object,1);
  }
);

export interface NativeEffectClipDependencies {
  selectResource(filename:string):number;
}

/**
 * Original 0x4217FF MCALL filename selector. The native EAX value returned by
 * the resource-view call is preserved as this function's return value.
 */
export const nativeSelectEffectClip=defineNativeFunction(
  {
    address:'0x004217FF',
    name:'FUN_004217ff',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004217ff.c'
  },
  (code:number,deps:NativeEffectClipDependencies):number=>{
    const suffix=String((code&255)%100).padStart(2,'0');
    return deps.selectResource(`MCALL_${suffix}_E5`)>>>0;
  }
);
