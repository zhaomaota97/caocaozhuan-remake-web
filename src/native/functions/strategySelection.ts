import {defineNativeFunction} from '../registry';
import {
  nativeClearStrategyCursor,type NativeCursorMoveInput
} from './strategyPresentation';

export interface NativeStrategyTargetSelectionInput {
  uiState:Uint8Array;
  actorSlot:number;
  currentTarget:number;
  mode:number;
  effectId:number;
  battleRecords:readonly {bytes:Uint8Array}[];
  globalSelectionFlag:boolean;
  dependencies:{
    createTargetGrid(
      actorSlot:number,position:number,currentTarget:number,sameSide:boolean
    ):number;
    drawSelection(position:number,currentTarget:number,sameSide:boolean):void;
    setGlobalTargetSlot(actorSlot:number):void;
    syncCursor():void;
    cursorMode(actorSlot:number):number;
    effectShape(effectId:number):number;
    pollSelection():number;
    lookupGridTarget(raw:number):number;
    showTargetRejected(sameSide:boolean):void;
    showSelectionFailure():void;
    applyCursorMove(
      uiState:Uint8Array,x:number,y:number,width:number,height:number
    ):void;
    flushCursor():void;
    resetEffectCursor():void;
  };
}

function readByte(bytes:Uint8Array,offset:number):number{
  const value=bytes[offset];
  if(value===undefined)throw new RangeError(`Native selection byte +0x${offset.toString(16)} is missing`);
  return value;
}

/** Original 0x45533D interactive native target selector. */
export const nativeSelectStrategyTarget=defineNativeFunction(
  {
    address:'0x0045533D',
    name:'FUN_0045533d',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045533d.c'
  },
  (input:NativeStrategyTargetSelectionInput):number=>{
    const deps=input.dependencies,ui=input.uiState;
    const actor=input.battleRecords[input.actorSlot&255];
    if(!actor)throw new RangeError(`Missing native battle record ${input.actorSlot&255}`);
    if(readByte(actor.bytes,0x0e)!==7&&!input.globalSelectionFlag){
      throw new RangeError('Native target selector entered outside its modal branch');
    }
    const mode=input.mode&0xff,currentTarget=input.currentTarget&255;
    if(mode<1||mode>4)throw new RangeError(`Unsupported native target selection mode ${mode}`);
    const sameSide=mode===3||mode===4;
    const position=readByte(actor.bytes,6)|(readByte(actor.bytes,7)<<8);
    let selected=deps.createTargetGrid(
      input.actorSlot&255,position,currentTarget,sameSide
    )&255;
    if(currentTarget!==0xff){
      deps.drawSelection(position,currentTarget,sameSide);
    }
    deps.syncCursor();
    deps.setGlobalTargetSlot(input.actorSlot&255);
    let valid=selected!==0xff;
    if(!valid)deps.showTargetRejected(sameSide);
    if(valid){
      ui[0x61]=mode===1?deps.cursorMode(input.actorSlot&255)&255:
        (mode===2||mode===3)?deps.effectShape(input.effectId&255)&255:ui[0x61];
      while(valid){
        const raw=deps.pollSelection();
        if((raw&255)===0xff){
          selected=0xff;valid=false;break;
        }
        const candidate=deps.lookupGridTarget(raw)&255;
        if(candidate===0xff){
          deps.showTargetRejected(sameSide);
          continue;
        }
        selected=candidate;
        const target=input.battleRecords[selected];
        if(!target)throw new RangeError(`Missing native battle record ${selected}`);
        const actorFriendly=readByte(actor.bytes,4)<0x23;
        const targetFriendly=readByte(target.bytes,4)<0x23;
        if((!sameSide&&actorFriendly===targetFriendly)
          ||(sameSide&&actorFriendly!==targetFriendly)){
          deps.showTargetRejected(sameSide);
          selected=0xff;
          valid=false;
        }else valid=false;
      }
    }
    deps.drawSelection(position,0xff,false);
    nativeClearStrategyCursor({
      record:ui,
      applyMove:deps.applyCursorMove,
      flushCursor:deps.flushCursor
    });
    deps.syncCursor();
    if(selected===0xff)deps.showSelectionFailure();
    ui[0x61]=0;
    for(let index=0;index<4;index++)ui[0x1b78+index]=0;
    deps.resetEffectCursor();
    return selected;
  }
);
