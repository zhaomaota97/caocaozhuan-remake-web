import {defineNativeFunction} from '../registry';
import {
  NATIVE_CANNOT_ATTACK_ALLY_FORMAT,NATIVE_NO_ALLY_IN_RANGE_FORMAT,
  NATIVE_NO_ENEMY_IN_RANGE_FORMAT,NATIVE_OUTSIDE_RANGE_FORMAT,
  NATIVE_STRATEGY_ENEMY_UNIT_FORMAT
} from './nativeMessages';

export interface NativeStrategyTargetSelectionInput {
  uiState:Uint8Array;
  actorSlot:number;
  currentTarget:number;
  mode:number;
  effectId:number;
  battleRecords:readonly {bytes:Uint8Array}[];
  globalSelectionFlag:boolean;
  globalFallback:number;
  dependencies:{
    call(address:string,...args:unknown[]):unknown;
    clearTargetGrid():void;
    nativeCreateTargetGrid436586(
      actorSlot:number,position:number,currentTarget:number,sameSide:boolean
    ):number;
    prepareCursor(mode:number,origin:number,includeOrigin:boolean):void;
    targetGridCell(position:number):number;
    setGlobalTargetSlot(actorSlot:number):void;
    nativePollTargetSelection4541a9():number;
  };
}

function readByte(bytes:Uint8Array,offset:number):number{
  const value=bytes[offset];
  if(value===undefined)throw new RangeError(`Native selection byte +0x${offset.toString(16)} is missing`);
  return value;
}

export interface NativeStrategyTargetSelectionFrame {
  status:'poll'|'complete';
  selected?:number;
}

export interface NativeStrategyTargetSelectionContinuation {
  /** Starts or resumes the same native 0x45533D frame. */
  next(packedSelection?:number):NativeStrategyTargetSelectionFrame;
}

function* nativeStrategyTargetSelectionSteps(
  input:NativeStrategyTargetSelectionInput
):Generator<void,number,number>{
  const deps=input.dependencies,ui=input.uiState;
  const actor=input.battleRecords[input.actorSlot&255];
  if(!actor)throw new RangeError(`Missing native battle record ${input.actorSlot&255}`);
  const status=Number(deps.call('425ad0',actor))&0xff;
  if(status!==7&&!input.globalSelectionFlag)return input.globalFallback&0xff;
  const mode=input.mode&0xff,currentTarget=input.currentTarget&255;
  const sameSide=mode===3||mode===4;
  const position=readByte(actor.bytes,6)|(readByte(actor.bytes,7)<<8);
  deps.clearTargetGrid();
  let selected=deps.nativeCreateTargetGrid436586(
    input.actorSlot&255,position,currentTarget,sameSide
  )&255;
  if(currentTarget!==0xff){
    deps.prepareCursor(currentTarget,position,sameSide);
  }
  deps.call('453b13',ui);
  deps.setGlobalTargetSlot(input.actorSlot&255);
  let running=true;
  if(selected===0xff){
    deps.call(
      '42f699',
      sameSide?NATIVE_NO_ALLY_IN_RANGE_FORMAT:NATIVE_NO_ENEMY_IN_RANGE_FORMAT,
      2
    );
    running=false;
  }
  if(mode===1){
    ui[0x61]=Number(deps.call('43f917',actor))&0xff;
  }else if(mode===2||mode===3){
    ui[0x61]=Number(deps.call(
      '425b50',0x004af4c0+(input.effectId&0xff)*0x46
    ))&0xff;
  }
  while(running){
    const packed=(yield)>>>0;
    if((packed&0xff)===0xff){
      selected=0xff;
      running=false;
      break;
    }
    if(deps.targetGridCell(packed)===0xff){
      deps.call('47467a',0x004b69b0,2,1);
      deps.call('42f699',NATIVE_OUTSIDE_RANGE_FORMAT,2);
      continue;
    }
    selected=Number(deps.call('435884',packed))&0xff;
    if(selected!==0xff){
      const target=input.battleRecords[selected];
      if(!target)throw new RangeError(`Missing native battle record ${selected}`);
      const actorFriendly=(Number(deps.call('406710',actor))&0xff)
        ===(Number(deps.call('406710',target))&0xff);
      if(!sameSide&&actorFriendly){
        deps.call('47467a',0x004b69b0,2,1);
        deps.call('42f699',NATIVE_CANNOT_ATTACK_ALLY_FORMAT,2);
        selected=0xff;
      }else if(!sameSide||actorFriendly){
        running=false;
      }else{
        deps.call('47467a',0x004b69b0,2,1);
        deps.call('42f699',NATIVE_STRATEGY_ENEMY_UNIT_FORMAT,2);
        selected=0xff;
      }
    }
  }
  deps.call('4539dc',0x004b4250,position,0xff,0);
  deps.call('45461c',ui);
  deps.call('453b13',ui);
  if(selected===0xff){
    deps.call('47467a',0x004b69b0,1,1);
    deps.call('42c600');
  }
  ui[0x61]=0;
  new DataView(ui.buffer,ui.byteOffset,ui.byteLength)
    .setUint32(0x1b78,0,true);
  deps.call('42b81b',0);
  return selected;
}

/** Resumable continuation of the registered 0x45533D selection loop. */
export function createNativeStrategyTargetSelection(
  input:NativeStrategyTargetSelectionInput
):NativeStrategyTargetSelectionContinuation{
  const iterator=nativeStrategyTargetSelectionSteps(input);
  let completed=false;
  let selected=0xff;
  return{
    next(packedSelection=0):NativeStrategyTargetSelectionFrame{
      if(completed)return{status:'complete',selected};
      const frame=iterator.next(packedSelection>>>0);
      if(frame.done){
        completed=true;
        selected=frame.value;
        return{status:'complete',selected};
      }
      return{status:'poll'};
    }
  };
}

/** Original 0x45533D interactive native target selector. */
export const nativeSelectStrategyTarget=defineNativeFunction(
  {
    address:'0x0045533D',
    name:'FUN_0045533d',
    evidence:'docs/native-main/pseudocode/0045533d.c'
  },
  (input:NativeStrategyTargetSelectionInput):number=>{
    const continuation=createNativeStrategyTargetSelection(input);
    let frame=continuation.next();
    while(frame.status==='poll'){
      frame=continuation.next(
        input.dependencies.nativePollTargetSelection4541a9()
      );
    }
    return frame.selected??0xff;
  }
);
