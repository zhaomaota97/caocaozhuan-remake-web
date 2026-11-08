import {describe,expect,it} from 'vitest';
import {
  nativePresentBattlePhaseTransition44ac28
} from '../../src/native/functions/battleHud';

function setDword(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setUint32(0,value,true);
}

function fixture(){
  const view={bytes:new Uint8Array(0x1c)};
  setDword(view.bytes,0x14,0x300);
  setDword(view.bytes,0x18,0x240);
  const state={bytes:new Uint8Array(0x100),view};
  state.bytes[3]=5;
  const events:string[]=[];
  const actors=Array.from({length:0x73},(_,slot)=>({slot}));
  return{
    state,
    events,
    host:{
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        if(address==='451cea'||address==='453b48')return 0;
        if(address==='41ecf8')return 0;
        return 0;
      },
      pumpOne:()=>{events.push('pump');},
      clientRect:()=>({left:0,top:0,right:0x300,bottom:0x240}),
      actorRecord:(slot:number)=>actors[slot]!
    }
  };
}

describe('native 0x44AC28 battle phase transition',()=>{
  it('sweeps both directions and paints the final-turn band',async()=>{
    const test=fixture();
    await nativePresentBattlePhaseTransition44ac28(
      test.state,5,0,0,test.host
    );
    const sweepCalls=test.events.filter(event=>
      event.startsWith('call:453b48:')
    );
    expect(sweepCalls).toHaveLength(32);
    expect(sweepCalls[0]).toBe(
      'call:453b48:[object Object],0,0,1,12'
    );
    expect(sweepCalls[15]).toBe(
      'call:453b48:[object Object],15,0,1,12'
    );
    expect(sweepCalls[16]).toBe(
      'call:453b48:[object Object],0,0,1,12'
    );
    expect(sweepCalls.at(-1)).toBe(
      'call:453b48:[object Object],15,0,1,12'
    );
    expect(test.events).toContain('call:451cea:4b4250,45');
    expect(test.events).toContain('call:406690:[object Object],6');
    expect(test.events.filter(event=>
      event.startsWith('call:406690:')
    )).toHaveLength(0x73);
    expect(test.events).toContain('call:44a88a:[object Object]');
    expect(test.events.filter(event=>
      event.startsWith('call:41ecf8:')
    )).toHaveLength(4);
  });

  it('uses enemy mode and skips the turn label and actor reset',async()=>{
    const test=fixture();
    await nativePresentBattlePhaseTransition44ac28(
      test.state,1,1,1,test.host
    );
    expect(test.events[0]).toBe('call:451cea:4b4250,63');
    expect(test.events).not.toContain('call:406690:[object Object],6');
    expect(test.events.filter(event=>
      event.startsWith('call:41ecf8:')
    )).toHaveLength(2);
  });
});
