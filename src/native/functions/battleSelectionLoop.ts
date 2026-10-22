import {
  nativeEffectRelation,nativeRecordByte0c,nativeRecordByte0e
} from './accessors';
import {
  nativeShowSelectedActorTriplet
} from './battleActorUtility';
import {nativeUnitFlagMask} from './accessors';

export interface NativeBattleSelectionActor {
  bytes:Uint8Array;
}

export interface NativeBattleSelectionState {
  bytes:Uint8Array;
}

function readU8(record:{bytes:Uint8Array},offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError('Native battle selection state is truncated');
  return value;
}

function writeU8(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset>=record.bytes.length){
    throw new RangeError('Native battle selection state is truncated');
  }
  record.bytes[offset]=value&255;
}

function readU32(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native battle selection state is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native battle selection state is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

export interface NativeBattleSelectionLoopHost {
  beginFrame():void;
  advanceSecondPhase(value:number):void;
  setMode(mode:number):void;
  refresh():void;
  prepareEnemySlot(slot:number):void;
  finishEnemySlot(slot:number):void;
  finishEnemySetup():void;
  preparePhase(first:boolean):void;
  runtimeFlags():number;
  actor(slot:number):NativeBattleSelectionActor|undefined;
  prepareSelection(actor:NativeBattleSelectionActor):void;
  sendSelectionClick():void;
  completeSelection():void;
  updateActiveUnit(actor:NativeBattleSelectionActor):void;
  selectionObject():unknown;
  copyObjectSlot(object:unknown,index:number,bytes:Uint8Array):void;
}

/**
 * Original 0x44E851 two-pass battle-unit scan. Pass zero scans slots 0..0x22
 * and pass one scans 0x23..0x72; each pass visits unit relations 0..0x72.
 */
export const runBattleSelectionLoop=(
  state:NativeBattleSelectionState,
  host:NativeBattleSelectionLoopHost
):void=>{
    writeU32(state,0x504,0);
    for(let pass=0;pass<2;pass++){
      if(readU8(state,1)!==0)return;
      host.beginFrame();
      if(pass===1){
        host.advanceSecondPhase((readU8(state,2)+1)&255);
        writeU8(state,0x10,2);
        host.refresh();
        if(readU8(state,1)!==0)return;
        for(let slot=0x23;slot<0x73;slot++)host.prepareEnemySlot(slot);
        host.finishEnemySetup();
        for(let slot=0x23;slot<0x73;slot++)host.finishEnemySlot(slot);
      }else{
        writeU8(state,0x10,1);
        host.refresh();
        if(readU8(state,1)!==0)return;
      }

      host.preparePhase(pass===0);
      const first=pass===0?0:0x23;
      const limit=pass===0?0x23:0x73;
      for(let relation=0;relation<0x73;relation++){
        if(readU8(state,1)!==0)break;
        host.beginFrame();
        for(let slot=first;slot<limit;slot++){
          if(readU8(state,1)!==0)break;
          const actor=host.actor(slot);
          if(!actor
            ||nativeRecordByte0c(actor)!==2
            ||nativeEffectRelation(actor)!==relation
            ||nativeRecordByte0e(actor)===7
            ||nativeUnitFlagMask(actor,4)
            ||nativeUnitFlagMask(actor,2)){
            continue;
          }
          if((host.runtimeFlags()&4)===0){
            host.prepareSelection(actor);
            host.sendSelectionClick();
            if(nativeUnitFlagMask(actor,2)){
              nativeShowSelectedActorTriplet(actor,{
                runtimePaused:()=>readU8(state,1)!==0,
                selectedActorObject:()=>host.selectionObject(),
                copyObjectSlot:(object,index,bytes)=>
                  host.copyObjectSlot(object,index,bytes),
                refreshOverlay:()=>undefined
              });
            }
          }
          host.completeSelection();
          if(readU8(state,1)===0&&nativeUnitFlagMask(actor,2)){
            host.updateActiveUnit(actor);
            host.refresh();
          }
          break;
        }
        if(readU32(state,0x504)!==0){
          host.preparePhase(pass===0);
          writeU32(state,0x504,0);
          relation=-1;
        }
      }
    }
};
