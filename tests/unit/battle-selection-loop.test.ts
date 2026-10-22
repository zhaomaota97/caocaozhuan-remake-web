import {expect,it} from 'vitest';
import {nativeAiPhaseOrder} from '../../src/native/functions/ai';

function actor(slot:number,relation:number){
  const bytes=new Uint8Array(0x24);
  new DataView(bytes.buffer).setUint32(0,0x1200+slot,true);
  bytes[6]=slot;bytes[7]=slot+1;
  bytes[0xb]=relation;bytes[0xc]=2;bytes[0xd]=0;bytes[0xe]=0;
  return {bytes};
}

it('runs both 0x44E851 unit passes and selected-actor update branches',()=>{
  const player=actor(0,0);
  const enemy=actor(0x23,0);
  const actors=new Map([[0,player],[0x23,enemy]]);
  const state={bytes:new Uint8Array(0x508)};
  const calls:string[]=[];
  let current:typeof player|undefined;
  const host={
    beginFrame:()=>calls.push('frame'),
    advanceSecondPhase:(value:number)=>calls.push(`advance:${value}`),
    setMode:(mode:number)=>calls.push(`mode:${mode}`),
    refresh:()=>calls.push('refresh'),
    prepareEnemySlot:(slot:number)=>calls.push(`enemy-prepare:${slot}`),
    finishEnemySlot:(slot:number)=>calls.push(`enemy-finish:${slot}`),
    finishEnemySetup:()=>calls.push('enemy-setup'),
    preparePhase:(first:boolean)=>calls.push(`phase:${first}`),
    runtimeFlags:()=>0,
    actor:(slot:number)=>actors.get(slot),
    prepareSelection:(value:typeof player)=>{
      current=value;calls.push('prepare-selection');
    },
    sendSelectionClick:()=>{
      current!.bytes[0xd]|=2;
      calls.push('click');
    },
    completeSelection:()=>calls.push('complete-selection'),
    updateActiveUnit:(value:typeof player)=>
      calls.push(`active:${value.bytes[6]}`),
    selectionObject:()=>'selection',
    copyObjectSlot:(object:unknown,index:number,bytes:Uint8Array)=>{
      calls.push(`object:${String(object)}:${index}:${bytes[4]}:${bytes[5]}`);
    }
  };
  expect(nativeAiPhaseOrder([],0,new Map(),{
    state,host
  })).toEqual([]);
  expect(calls.filter(call=>call==='frame')).toHaveLength(232);
  expect(calls.filter(call=>call==='prepare-selection')).toHaveLength(2);
  expect(calls.filter(call=>call==='click')).toHaveLength(2);
  expect(calls.filter(call=>call==='complete-selection')).toHaveLength(2);
  expect(calls.filter(call=>call==='refresh')).toHaveLength(4);
  expect(calls.filter(call=>call==='phase:true')).toHaveLength(1);
  expect(calls.filter(call=>call==='phase:false')).toHaveLength(1);
  expect(calls).toContain('object:selection:3:0:1');
  expect(calls).toContain('object:selection:3:35:36');
  expect(calls).toContain('active:0');
  expect(calls).toContain('active:35');
  expect(state.bytes[0x10]).toBe(2);
});

it('returns before scanning when the stop byte is set',()=>{
  const state={bytes:new Uint8Array(0x508)};
  state.bytes[1]=1;
  const calls:string[]=[];
  nativeAiPhaseOrder([],0,new Map(),{state,host:{
    beginFrame:()=>calls.push('frame')
  } as any});
  expect(calls).toEqual([]);
});
