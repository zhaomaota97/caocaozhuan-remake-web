import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';

export interface NativeUnitSelectorState {
  initialized:boolean;
  selection:Uint8Array;
  selectionActive:boolean;
  currentActorSlot:number;
}

export interface NativeUnitSelectorHost {
  mainWindow:unknown;
  mapWidth:number;
  actors:readonly NativeRecord[];
  currentSelection():Uint8Array;
  buffer(handle:string,offset:number,size:number):Uint8Array;
  call(address:string,...args:unknown[]):number;
}

export interface NativeUnitSelectorFrame {
  status:'poll'|'complete';
  selection?:Uint8Array;
}

export interface NativeUnitSelectorContinuation {
  /** Advances one native input-message frame without blocking the browser. */
  next():NativeUnitSelectorFrame;
}

function copySelection(destination:Uint8Array,source:Uint8Array):void{
  if(destination.length<2||source.length<2){
    throw new RangeError('Native unit selection is truncated');
  }
  destination[0]=source[0]!;
  destination[1]=source[1]!;
}

function* nativeUnitSelectionSteps(
  state:NativeUnitSelectorState,modeValue:number,statusValue:number,
  host:NativeUnitSelectorHost
):Generator<void,Uint8Array,void>{
    if(state.selection.length<2){
      throw new RangeError('Native unit-selection state is truncated');
    }
    if(!state.initialized){
      state.initialized=true;
      host.call('45f710',state.selection);
      host.call('481100',0x004544ce);
    }
    let restoreSelection=true;
    host.call('453e32',state);
    host.call('453ea8',state);
    copySelection(state.selection,host.currentSelection());
    let previousSlot=host.call('435884',state.selection);
    if(modeValue!==0)previousSlot=0xff;
    host.call('SendMessageA',host.mainWindow,0x202,0,0);

    while(true){
      if(
        host.call('42c56b')===1
        &&host.call('42c56b')===1
        &&!state.selectionActive
        &&state.selection[0]!==0xff
      ){
        break;
      }
      host.call('47eac4');
      host.call('453ea8',state);
      const consumed=host.call('454709',state);
      if(
        consumed===0
        &&host.call('42f7f0',0x004b1b18)!==0
      ){
        host.call('406730',0x004b3d08);
        host.call('453b13',state);
        host.call('42c4cb',4);
      }
      copySelection(state.selection,host.currentSelection());
      const selectedSlot=host.call('435884',state.selection)&0xff;
      if(previousSlot!==selectedSlot){
        host.call('453e32',state);
        previousSlot=selectedSlot;
        if(selectedSlot!==0xff){
          const actor=host.actors[selectedSlot];
          if(!actor){
            throw new RangeError(
              `Native selected actor slot ${selectedSlot} is missing`
            );
          }
          if((host.call('418c90',actor)|0)===2){
            const offset=(
              state.selection[0]!+0x12c0+
              state.selection[1]!*host.mapWidth
            )>>>0;
            const cell=host.buffer('4aeb38',offset,1);
            if((cell[0]??0xff)===0xff){
              host.call('44049e',actor);
            }else{
              const comparison=
                modeValue===3||modeValue===4;
              const currentActor=host.actors[
                state.currentActorSlot&0xff
              ];
              if(!currentActor){
                throw new RangeError(
                  'Native current selection actor is missing'
                );
              }
              const currentFriendly=
                host.call('406710',currentActor)!==0;
              const selectedFriendly=
                host.call('406710',actor)!==0;
              if(comparison===(currentFriendly===selectedFriendly)){
                host.call(
                  '4404bd',actor,modeValue,
                  state.currentActorSlot,statusValue
                );
              }else{
                host.call('44049e',actor);
              }
            }
            if(host.call('IsWindowVisible',0x004b7508)!==0){
              host.call('479795',host.call('45f670',actor));
            }
          }
        }
      }
      const action=host.call('42c56b');
      if(action===2){
        restoreSelection=false;
        break;
      }
      // 0x4541A9 blocks inside this input loop. The browser host resumes the
      // same transaction for the next message packet instead of spinning.
      yield;
    }

    host.call('453e32',state);
    if(!restoreSelection){
      state.selection[0]=0xff;
    }
    return state.selection;
}

/**
 * Browser-resumable form of the original 0x4541A9 input transaction.
 * One `next()` advances one native message-loop iteration.
 */
export function createNativeUnitSelection4541a9(
  state:NativeUnitSelectorState,modeValue:number,statusValue:number,
  host:NativeUnitSelectorHost
):NativeUnitSelectorContinuation{
  const iterator=nativeUnitSelectionSteps(
    state,modeValue&0xff,statusValue&0xff,host
  );
  let completed=false;
  let selection:Uint8Array|undefined;
  return{
    next():NativeUnitSelectorFrame{
      if(completed)return{status:'complete',selection};
      const frame=iterator.next();
      if(frame.done){
        completed=true;
        selection=frame.value;
        return{status:'complete',selection};
      }
      return{status:'poll'};
    }
  };
}

/**
 * Original 0x4541A9 native unit-selection loop.
 *
 * The selection pair at `0x4B4244`, active byte `0x4B4234`, current actor at
 * `0x4B5DD8` and the map viewport `0x4B4250` drive the native click path.
 * Comparison mode, class-2 panel dispatch and roster refresh remain ordered.
 */
export const nativeRunUnitSelection4541a9=defineNativeFunction(
  {
    address:'0x004541A9',name:'FUN_004541a9',
    evidence:
      'docs/native-main/pseudocode/004541a9.c; window input, viewport, cursor, ' +
      'panel presentation and roster controllers remain host adapters'
  },
  (
    state:NativeUnitSelectorState,modeValue:number,statusValue:number,
    host:NativeUnitSelectorHost
  ):Uint8Array=>{
    const continuation=createNativeUnitSelection4541a9(
      state,modeValue,statusValue,host
    );
    let frame=continuation.next();
    while(frame.status==='poll')frame=continuation.next();
    return frame.selection??state.selection;
  }
);

/**
 * Original 0x45418F wrapper selecting in default mode with status 0xFF.
 */
export const nativeSelectUnit45418f=defineNativeFunction(
  {
    address:'0x0045418F',name:'FUN_0045418f',
    evidence:'docs/native-main/pseudocode/0045418f.c'
  },
  (
    state:NativeUnitSelectorState,host:NativeUnitSelectorHost
  ):Uint8Array=>nativeRunUnitSelection4541a9(state,0,0xff,host)
);
