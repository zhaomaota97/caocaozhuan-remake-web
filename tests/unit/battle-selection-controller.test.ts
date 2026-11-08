import {describe,expect,it} from 'vitest';
import {
  nativeStepBattleSelectionController44e1d3,
  type NativeBattleSelectionControllerHost,
  type NativeBattleSelectionControllerState
} from '../../src/native/functions/battleSelectionController';

function fixture(inputs:number[]=[]){
  const actors=Array.from(
    {length:0x73},(_,slot)=>{
      const bytes=new Uint8Array(0x24);
      bytes[0]=slot;
      bytes[0x0c]=slot<0x23?2:1;
      bytes[0x0e]=7;
      return {bytes};
    }
  );
  const state:NativeBattleSelectionControllerState={
    bytes:new Uint8Array(0x524),
    actors,
    view:'view',
    selectionCursor:{
      mode:0,hoverSlot:0xff,actionResult:0,terminal:0,iteration:0
    }
  };
  const calls:unknown[][]=[];
  let selectedSlot=inputs.length===0?0xff:0;
  let pollIndex=0;
  let actionResult=0;
  const host:NativeBattleSelectionControllerHost={
    pumpMessages:()=>calls.push(['pump']),
    selectedCell:()=>({x:3,y:4}),
    selectedSlot:()=>selectedSlot,
    activeInputWindow:()=>true,
    inputGate:()=>0,
    inputPoll:()=>inputs[pollIndex++]??0,
    isWindowVisible:()=>true,
    setActiveWindow:window=>calls.push(['active',window]),
    sendMouseRelease:()=>calls.push(['mouse-up']),
    runUnitAction:actor=>{
      calls.push(['43dde3',actor]);
      return actionResult;
    },
    actor:slot=>actors[slot],
    unitId:actor=>actor.bytes[0]??0,
    relation:actor=>actor.bytes[0x0c]??0,
    call:(address,...args)=>{
      calls.push([address,...args]);
      if(address==='40be20'&&args[0]===state){
        state.bytes[1]=Number(args[1])&0xff;
      }
      if(address==='42f699')return 7;
      return address==='44f9a0'?(state.bytes[1]??0):0;
    }
  };
  return {
    state,host,calls,
    setSelectedSlot:(slot:number)=>{selectedSlot=slot;},
    setActionResult:(value:number)=>{actionResult=value;}
  };
}

describe('native battle selection controller',()=>{
  it('refreshes and dispatches the hovered actor without owning the decision',()=>{
    const test=fixture([1]);
    const result=nativeStepBattleSelectionController44e1d3(
      test.state,test.host
    );
    expect(result.status).toBe('running');
    expect(test.calls).toContainEqual(['44049e',test.state.actors[0]]);
    expect(test.calls).toContainEqual(['43dde3',test.state.actors[0]]);
    expect(test.calls.filter(([address])=>address==='mouse-up')).toHaveLength(2);
    expect(test.state.selectionCursor.hoverSlot).toBe(0xff);
    const dispatch=test.calls.findIndex(([address])=>address==='43dde3');
    expect(test.calls.slice(dispatch,dispatch+8).map(([address])=>address))
      .toEqual([
        '43dde3','mouse-up','45f650','45b5fe','mouse-up','449de6',
        '44f9a0','44f9a0'
      ]);
  });

  it('uses the native empty-cell primary path',()=>{
    const test=fixture([1]);
    test.setSelectedSlot(0xff);
    nativeStepBattleSelectionController44e1d3(test.state,test.host);
    expect(test.calls).toContainEqual([
      '45576d','view',{x:3,y:4},1
    ]);
    expect(test.calls).toContainEqual(['47467a',0x004b69b0,1,1]);
  });

  it('returns immediately on native command state five',()=>{
    const test=fixture();
    test.state.bytes[1]=5;
    expect(nativeStepBattleSelectionController44e1d3(
      test.state,test.host
    )).toEqual({status:'returned',result:5});
  });

  it('clears state seven, rotates the unit and sets the +0x500 flag',()=>{
    const test=fixture();
    test.state.bytes[1]=7;
    expect(nativeStepBattleSelectionController44e1d3(
      test.state,test.host
    )).toEqual({status:'running',result:0});
    const clear=test.calls.findIndex(([address])=>address==='40be20');
    const rotate=test.calls.findIndex(([address])=>address==='44e706');
    expect(clear).toBeGreaterThanOrEqual(0);
    expect(rotate).toBeGreaterThan(clear);
    expect(test.state.bytes[1]).toBe(0);
    expect(new DataView(
      test.state.bytes.buffer,test.state.bytes.byteOffset
    ).getUint32(0x500,true)).toBe(1);
  });

  it('runs the post-action player scan and closes an exhausted side',()=>{
    const test=fixture([1]);
    test.setActionResult(1);
    nativeStepBattleSelectionController44e1d3(test.state,test.host);
    expect(test.calls).toContainEqual(['44cc03',test.state]);
    expect(test.calls).toContainEqual(['44c601',test.state]);
    expect(test.calls.filter(([address])=>address==='425af0').length)
      .toBeGreaterThanOrEqual(0x23);
    expect(test.state.selectionCursor.terminal).toBe(7);
    expect(test.state.selectionCursor.actionResult).toBe(0);
    expect(test.calls).toContainEqual(['42f699',0x0048e120,1]);
  });

  it('preserves the native terminal stack pair from command state six',()=>{
    const test=fixture();
    test.state.bytes[1]=6;
    nativeStepBattleSelectionController44e1d3(test.state,test.host);
    expect(test.calls).toContainEqual(['42f699',0x0048e120,1]);
    expect(test.state.selectionCursor.terminal).toBe(7);
  });

  it('preserves the terminal cleanup on the next iteration',()=>{
    const test=fixture();
    test.state.selectionCursor.terminal=7;
    expect(nativeStepBattleSelectionController44e1d3(
      test.state,test.host
    )).toEqual({status:'returned',result:7});
    expect(test.calls).toEqual([
      ['45461c','view'],['455719','view']
    ]);
  });
});
