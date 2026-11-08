import {describe,expect,it} from 'vitest';
import {
  nativePaintSpecialUnitLayer421f04
} from '../../src/native/functions/animation';

function setDword(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value,true);
}

function fixture(status=0,kind=2){
  const bytes=new Uint8Array(0x400);
  bytes[0x0d]=5;
  bytes[0x0e]=0xff;
  bytes[0x254]=status;
  bytes[0x255]=status;
  const actor={bytes:new Uint8Array(0x40)};
  actor.bytes[0]=5;
  actor.bytes[5]=1;
  actor.bytes[6]=3;
  actor.bytes[7]=4;
  actor.bytes[0x0d]=kind;
  actor.bytes[0x0f]=kind;
  const character={bytes:new Uint8Array(0x40)};
  character.bytes[0]=5;
  character.bytes[0x2b]=0;
  const view={bytes:new Uint8Array(0x40)};
  const events:string[]=[];
  const describe=(argument:unknown):string=>argument instanceof Uint8Array
    ?`u8:${argument.length}`
    :String(argument);
  const host={
    actorRecord:()=>actor,
    unitRecord:()=>character,
    view,
    beginResource:()=>events.push('call:4032b0:'),
    openResource:(name:string)=>events.push('call:41fb35:'+name),
    readResource:(index:number,output:unknown)=>{
      events.push('call:41fc89:'+index+','+describe(output));
      return 0;
    },
    closeResource:()=>events.push('call:4192c5:'),
    endResource:()=>events.push('call:4032d0:'),
    call:(address:string,...args:unknown[])=>{
      events.push(`call:${address}:${args.map(describe).join(',')}`);
      if(address==='45f670')return 5;
      if(address==='41fc89')return 0;
      if(address==='44fa7e')return {x:96,y:152};
      if(address==='44fa1f')return {x:2,y:2};
      return 0;
    }
  };
  return{
    state:{bytes,destination:new Uint8Array(0x5000),view},
    actor,
    host,
    events
  };
}

describe('native 0x421F04 special-unit resource pass',()=>{
  it('loads and draws the idle type-two base entry with signed damage',()=>{
    const test=fixture(0,2);
    setDword(test.state.bytes,0x84,3);
    nativePaintSpecialUnitLayer421f04(test.state,1,test.host);
    expect(test.events).toEqual([
      'call:4032b0:',
      'call:41fb35:UNIT_SPC.E5',
      'call:45f670:[object Object]',
      'call:41fc89:16,u8:20480',
      'call:41e5db:',
      'call:4036f9:3,4',
      'call:45137c:144,248,48,48,5,u8:20480',
      'call:44faf1:5,3,18,24',
      'call:41e5f6:',
      'call:4192c5:',
      'call:4032d0:'
    ]);
  });

  it('uses the selected 0x1B00 entry and negative damage color',()=>{
    const test=fixture(0x40);
    setDword(test.state.bytes,0x84,-7);
    nativePaintSpecialUnitLayer421f04(test.state,1,test.host);
    expect(test.events).toContain(
      'call:45137c:144,248,48,48,5,u8:13568'
    );
    expect(test.events).toContain('call:44faf1:5,7,18,24');
    const loadIndex=test.events.indexOf('call:41fc89:16,u8:20480');
    expect(loadIndex).toBeGreaterThanOrEqual(0);
  });

  it('copies idle type one into 0x1B00 before drawing',()=>{
    const test=fixture(0,1);
    nativePaintSpecialUnitLayer421f04(test.state,1,test.host);
    expect(test.events).toContain(
      'call:41ee53:48,48,u8:15872,u8:13568'
    );
  });

  it('does nothing unless the native action byte is one',()=>{
    const test=fixture();
    nativePaintSpecialUnitLayer421f04(test.state,2,test.host);
    expect(test.events).toEqual([]);
  });

  it('advances past unknown idle types before native cleanup',()=>{
    const test=fixture(0,9);
    nativePaintSpecialUnitLayer421f04(test.state,1,test.host);
    expect(test.events.some(event=>event.startsWith('call:45137c'))).toBe(false);
    expect(test.events.slice(-2)).toEqual([
      'call:4192c5:','call:4032d0:'
    ]);
  });
});
