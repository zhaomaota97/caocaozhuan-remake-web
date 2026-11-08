import {describe,expect,it} from 'vitest';
import {
  nativePaintSpecialBattleLayer404186
} from '../../src/native/functions/animation';

function setDword(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setUint32(0,value,true);
}

function fixture(arrayIndex=1){
  const bytes=new Uint8Array(0x700);
  bytes[0x10]=5;
  bytes[0x11]=5;
  bytes[0x12]=0xff;
  setDword(bytes,0x84+arrayIndex*4,0);
  setDword(bytes,0x254+arrayIndex*4,0);
  const actor={bytes:new Uint8Array(0x40)};
  actor.bytes[6]=3;
  actor.bytes[7]=4;
  actor.bytes[0x10]=10;
  const unit={bytes:Uint8Array.of(5)};
  const events:string[]=[];
  return{
    state:{bytes},
    actor,
    unit,
    events,
    host:{
      actorRecord:()=>actor,
      unitRecord:()=>unit,
      maximumHp:()=>200,
      cameraX:()=>0x30,
      cameraY:()=>0x60,
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        if(address==='472c90')return 10;
        if(address==='45f670')return 5;
        return address==='47fa40'?{id:'buffer'}:0;
      }
    }
  };
}

describe('native 0x404186 special battle layer',()=>{
  it('projects the actor and preserves the action-0x11 hit branch',()=>{
    const test=fixture();
    setDword(test.state.bytes,0x254+4,0x45);
    nativePaintSpecialBattleLayer404186(test.state,0x11,test.host);
    expect(test.state.bytes[1]).toBe(5);
    expect(test.state.bytes[0x425]).toBe(3);
    expect(test.state.bytes[0x426]).toBe(4);
    expect(test.events).toEqual([
      'call:403d85:[object Object],1',
      'call:403340:4b1b18,4',
      'call:42c4e0:',
      'call:41e5db:',
      'call:4036f9:2,2',
      'call:472c90:[object Object]',
      'call:47fa40:4ae4c8,16384,0,4',
      'call:45137c:96,152,48,48,5,[object Object]',
      'call:41e5f6:',
      'call:403340:4b1b18,2',
      'call:42c4e0:',
      'call:41e5db:',
      'call:44faf1:5,69,69,24',
      'call:47467a:4b69b0,35,1',
      'call:41e5f6:'
    ]);
  });

  it('selects the dead-unit overlay without allocating a frame buffer',()=>{
    const test=fixture();
    test.host.call=(address:string,...args:unknown[])=>{
      test.events.push(`call:${address}:${args.map(String).join(',')}`);
      return address==='472c90'?0:0;
    };
    nativePaintSpecialBattleLayer404186(test.state,0x11,test.host);
    expect(test.events).toContain('call:43eb1f:96,152,5');
    expect(test.events.some(event=>event.startsWith('call:45137c'))).toBe(false);
  });

  it('marks injured actors on action 0x19 using the native max-HP fifth',()=>{
    const test=fixture();
    setDword(test.state.bytes,0x84+4,8);
    nativePaintSpecialBattleLayer404186(test.state,0x19,test.host);
    expect(test.events).toEqual([
      'call:403d85:[object Object],1',
      'call:472c90:[object Object]',
      'call:45f670:[object Object]',
      'call:442718:[object Object],32',
      'call:403340:4b1b18,4',
      'call:42c4e0:',
      'call:41e5db:',
      'call:4036f9:2,2',
      'call:43eb1f:96,152,5',
      'call:41e5f6:'
    ]);
  });

  it('ignores unknown action ids and still restores the selected byte',()=>{
    const test=fixture();
    nativePaintSpecialBattleLayer404186(test.state,0x12,test.host);
    expect(test.events).toEqual([
      'call:403d85:[object Object],1'
    ]);
    expect(test.state.bytes[1]).toBe(5);
  });

  it('returns immediately when the native active-layer byte is nonzero',()=>{
    const test=fixture();
    test.state.bytes[1]=1;
    nativePaintSpecialBattleLayer404186(test.state,0x11,test.host);
    expect(test.events).toEqual([]);
    expect(test.state.bytes[1]).toBe(1);
  });
});
