import {defineNativeFunction} from '../registry';
import {nativeClampDifference} from '../script/scenarioConfigCommand';
import effectRuntime from '../../../data/mappings/effects-runtime.json';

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

export interface NativeEffectPresentationInput {
  state:Uint8Array;
  battleRecords:readonly {bytes:Uint8Array}[];
  dependencies:{
    fallbackPresentation(state:Uint8Array):void;
    screenDimensions():{width:number;height:number};
    prepareTargetOrigin(state:Uint8Array):void;
    targetScreenPosition(
      state:Uint8Array,position:number
    ):{x:number;y:number};
    setScreenPosition(x:number,y:number):void;
    wait(frames:number):void;
    present():void;
    handleSpecialEffect(state:Uint8Array):void;
    loadEffectResource(code:number):number;
    highlightEffectTargets(state:Uint8Array):boolean;
    applyEffectTargets(state:Uint8Array):void;
    finishEffectRequest():void;
    beginEffectFrame():void;
    updateTargetPresentation(targetSlot:number):void;
  };
}

const EFFECT_DISPATCH_CODES=new Map<number,number>(
  effectRuntime.map(row=>[row.effectId,row.dispatchCode&255])
);

function readWord(record:{bytes:Uint8Array},offset:number):number{
  const low=readByte(record.bytes,offset),high=readByte(record.bytes,offset+1);
  return low|(high<<8);
}

function writeDwordZero(bytes:Uint8Array,offset:number):void{
  for(let index=0;index<4;index++)bytes[offset+index]=0;
}

/**
 * Original 0x4214BF effect presentation preparation. Native control flow,
 * effect-code remapping, target-coordinate copy, frame formula and call order
 * are preserved; rendering/resource I/O remains a host boundary.
 */
export const nativePrepareEffectPresentation=defineNativeFunction(
  {
    address:'0x004214BF',
    name:'FUN_004214bf',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004214bf.c'
  },
  (input:NativeEffectPresentationInput):void=>{
    const state=input.state,deps=input.dependencies;
    const effectId=state[0],firstTarget=state[0x0d];
    if(effectId===undefined||firstTarget===undefined){
      throw new RangeError('Native effect presentation state is truncated');
    }
    let code=EFFECT_DISPATCH_CODES.get(effectId);
    if(code===undefined)throw new RangeError(`Missing native effect dispatch code ${effectId}`);
    if(effectId!==0x40)deps.fallbackPresentation(state);
    const firstBattle=input.battleRecords[firstTarget];
    if(!firstBattle)throw new RangeError(`Missing native battle record ${firstTarget}`);
    state[0x2cb]=readByte(firstBattle.bytes,6);
    state[0x2cc]=readByte(firstBattle.bytes,7);
    const positionFlag=(
      state[0x4b0]|(state[0x4b1]<<8)|(state[0x4b2]<<16)|(state[0x4b3]<<24)
    )>>>0;
    if(positionFlag!==0){
      let x:number,y:number;
      if(effectId===0x42||effectId===0x43){
        const dimensions=deps.screenDimensions();
        x=Math.trunc(dimensions.width/2);
        y=Math.trunc(dimensions.height/2)+0x38;
      }else{
        deps.prepareTargetOrigin(state);
        ({x,y}=deps.targetScreenPosition(state,readWord(firstBattle,0)));
        x+=0x18;y+=0x18;
      }
      nativeCommitScreenPosition(x,y,{
        setScreenPosition:deps.setScreenPosition,
        wait:deps.wait,
        present:deps.present
      });
      writeDwordZero(state,0x4b0);
    }
    if(code>99&&code!==0xff){
      if(effectId===3)code=1;
      else if(effectId===8)code=3;
      else if(effectId===0x0d)code=5;
      else if(effectId===0x12)code=7;
      else if(effectId===0x26){deps.handleSpecialEffect(state);code=0xff;}
      else if(effectId===0x40)code=0x16;
      else if(effectId===0x41)code=0x39;
      else if(effectId===0x42)code=0xff;
      else if(effectId===0x43)code=10;
    }
    if(code!==0xff){
      deps.prepareTargetOrigin(state);
      deps.loadEffectResource(code);
      if(deps.highlightEffectTargets(state))deps.applyEffectTargets(state);
      deps.finishEffectRequest();
    }
    deps.beginEffectFrame();
    let count=0;
    while(count<0x74&&state[0x0d+count]!==0xff){
      const targetSlot=state[0x0d+count];
      if(targetSlot===undefined)throw new RangeError('Native presentation target is missing');
      deps.updateTargetPresentation(targetSlot);
      count++;
    }
    deps.wait(Math.min(0x14,5+count*5));
    deps.present();
  }
);
