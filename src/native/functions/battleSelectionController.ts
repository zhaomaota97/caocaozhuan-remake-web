import type {NativeRecord} from './recordFields';

export interface NativeBattleSelectionCell {
  x:number;
  y:number;
}

/**
 * Stack-local state retained by the native 0x44E1D3 loop. The original
 * routine blocks in this loop until an actor action, a cancel, or session
 * termination returns. The browser host therefore advances one exact native
 * transaction at a time instead of manufacturing selection decisions.
 */
export interface NativeBattleSelectionCursor {
  mode:number;
  hoverSlot:number;
  actionResult:number;
  terminal:number;
  iteration:number;
}

export interface NativeBattleSelectionControllerState {
  bytes:Uint8Array;
  actors:readonly NativeRecord[];
  view:unknown;
  selectionCursor:NativeBattleSelectionCursor;
}

export interface NativeBattleSelectionControllerHost {
  pumpMessages():void;
  selectedCell():NativeBattleSelectionCell;
  selectedSlot():number;
  activeInputWindow():boolean;
  inputGate():number;
  inputPoll():number;
  isWindowVisible(window:unknown):boolean;
  setActiveWindow(window:unknown):void;
  sendMouseRelease():void;
  runUnitAction(actor:NativeRecord):number;
  actor(slot:number):NativeRecord|undefined;
  unitId(actor:NativeRecord):number;
  relation(actor:NativeRecord):number;
  call(address:string,...args:unknown[]):number;
}

export type NativeBattleSelectionStepResult={
  status:'running'|'returned';
  result:number;
};

function readDword(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length)throw new RangeError(
    'Native battle-selection state is truncated'
  );
  return new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).getUint32(offset,true);
}

function writeDword(bytes:Uint8Array,offset:number,value:number):void{
  if(offset+4>bytes.length)throw new RangeError(
    'Native battle-selection state is truncated'
  );
  new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function requireActor(
  state:NativeBattleSelectionControllerState,slot:number
):NativeRecord{
  const actor=state.actors[slot];
  if(!actor)throw new RangeError(`Native actor slot ${slot} is missing`);
  return actor;
}

/**
 * One iteration of the AutoDLL ASave continuation at 0x44E1D3.
 *
 * 0x44E0D9 jumps through AutoDLL!ASave into this address. The continuation
 * owns the battlefield hover, primary action dispatch, secondary info/cancel
 * path and the exit checks after 0x43DDE3. Message pumping and cursor lookup
 * are host sinks, but every gameplay decision remains in this transaction.
 */
export const nativeStepBattleSelectionController44e1d3=(
  state:NativeBattleSelectionControllerState,
  host:NativeBattleSelectionControllerHost
):NativeBattleSelectionStepResult=>{
    const cursor=state.selectionCursor;
    if(cursor.terminal!==0){
      host.call('45461c',state.view);
      host.call('455719',state.view);
      return {status:'returned',result:cursor.terminal&0xff};
    }

    cursor.iteration=(cursor.iteration+1)>>>0;
    host.pumpMessages();
    host.call('453ea8',state.view);
    const refreshResult=host.call('454709',state.view);
    if(
      host.call('42f7f0',0x004b1b18)!==0
      &&refreshResult===0
      &&state.bytes[1]===0
    ){
      host.call('42c4cb',4);
      host.call('406730',state);
      host.call('453b13',state.view);
    }

    const selectedCell=host.selectedCell();
    const selectedSlot=host.selectedSlot()&0xff;
    if(selectedSlot!==0xff&&selectedSlot!==cursor.hoverSlot){
      if(host.call('453e97',state.view)!==0){
        host.call('453e32',state.view);
        cursor.hoverSlot=0xff;
      }
      if(selectedSlot!==0xff){
        const hovered=requireActor(state,selectedSlot);
        if(host.relation(hovered)===2&&host.inputGate()===0){
          cursor.hoverSlot=selectedSlot;
          host.call('44049e',hovered);
          if(host.isWindowVisible(0x004b7508)){
            host.call(
              '479795',host.call('45f670',hovered)
            );
          }
        }
      }
    }

    if(selectedSlot===0xff){
      const keepHover=(
        readDword(state.bytes,0x500)!==0
        &&selectedCell.y===0xff
        &&host.activeInputWindow()
      );
      if(!keepHover){
        cursor.hoverSlot=0xff;
        if(host.call('453e97',state.view)!==0){
          host.call('453e32',state.view);
          writeDword(state.bytes,0x500,0);
        }
      }
    }

    host.pumpMessages();
    const primary=host.inputPoll();
    if(primary===1&&host.inputGate()===0){
      host.call('449de6',0);
      host.call('47467a',0x004b69b0,0,1);
      if(cursor.hoverSlot!==0xff&&cursor.hoverSlot<0x73){
        const hovered=requireActor(state,cursor.hoverSlot);
        cursor.actionResult=host.runUnitAction(hovered);
        host.sendMouseRelease();
        host.call('45f650',0x004b5df0,host.unitId(hovered));
        host.call('45b5fe',0x004b5df0,cursor.hoverSlot);
        cursor.hoverSlot=0xff;
        host.sendMouseRelease();
      }else if(cursor.hoverSlot===0xff){
        host.call('45576d',state.view,selectedCell,1);
        host.call('47467a',0x004b69b0,1,1);
      }
      host.call('449de6',1);
    }

    let command=host.call('44f9a0',state)&0xff;
    if(command===7){
      host.call('40be20',state,0);
      if(host.call('44e706')!==0)host.call('40be20',0x004b3d08,6);
      writeDword(state.bytes,0x500,1);
    }

    if(host.inputPoll()===2){
      const secondarySlot=host.selectedSlot()&0xff;
      if(secondarySlot!==0xff){
        const targeted=requireActor(state,secondarySlot);
        host.call('479795',host.call('45f670',targeted));
        host.setActiveWindow(0x004b7508);
      }else{
        host.call('40be20',state,6);
      }
    }

    command=host.call('44f9a0',state)&0xff;
    if(command===6){
      if(cursor.hoverSlot!==0xff){
        host.call('453e32',state.view);
        cursor.hoverSlot=0xff;
      }
      host.call('449de6',0);
      host.call('45461c',state.view);
      cursor.terminal=host.call('42f699',0x0048e120,1);
      host.call('40be20',state,0);
      host.call('449de6',1);
    }

    command=host.call('44f9a0',state)&0xff;
    if(command===5)return {status:'returned',result:state.bytes[1]??0};

    if(cursor.actionResult!==0){
      host.call('449de6',0);
      host.call('44cc03',state);
      if(state.bytes[1]===0)host.call('44c601',state);
      if(state.bytes[1]!==0)return {status:'returned',result:state.bytes[1]!};

      let remaining=0;
      for(let slot=0;slot<0x23;slot++){
        const actor=state.actors[slot];
        if(!actor)continue;
        if(host.call('425af0',actor,2)!==0)continue;
        if(host.call('4066e0',actor,8)!==0)continue;
        if(host.relation(actor)!==2)continue;
        if(host.call('425ad0',actor)!==7)continue;
        remaining=(remaining+1)&0xff;
      }
      if(remaining===0){
        host.call('45461c',state.view);
        cursor.terminal=host.call('42f699',0x0048e120,1);
      }
      cursor.actionResult=0;
      host.call('449de6',1);
    }

    return {status:'running',result:state.bytes[1]??0};
};

// 0x44E1D3 is an intra-function ASave jump target, not a separately detected
// function boundary. It remains part of the registered 0x44E0D9 port above.
