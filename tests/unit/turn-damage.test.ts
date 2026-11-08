import {describe,expect,it} from 'vitest';
import {
  nativeApplyTurnDamage44df61,nativePresentActorRemoval43e69f
}
  from '../../src/native/functions/turnDamage';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';

function actor(unitId:number,state=0x10,hp=100){
  const bytes=new Uint8Array(0x24);
  new DataView(bytes.buffer).setUint32(0,unitId,true);
  new DataView(bytes.buffer).setUint32(0x10,hp,true);
  bytes[0x1e]=state;
  bytes[6]=3;
  bytes[7]=4;
  return {bytes};
}

function view():NativeBattleViewState{
  const bytes=new Uint8Array(0x1b90);
  const data=new DataView(bytes.buffer);
  data.setUint32(0x14,4*0x30,true);
  data.setUint32(0x18,4*0x30,true);
  data.setUint32(0x34,4*0x30,true);
  data.setUint32(0x38,4*0x30,true);
  return {
    bytes,x:0,y:0,width:4,height:4,
    cellWidth:4*0x30,cellHeight:4*0x30
  };
}

describe('native turn damage',()=>{
  it('applies one-tenth max HP and preserves at least one HP',async()=>{
    const records=Array.from({length:0x73},()=>actor(0,0,0));
    const first=actor(10,0x10,40);
    const second=actor(11,0x10,3);
    records[0]=first;records[20]=second;
    const events:string[]=[];
    await nativeApplyTurnDamage44df61(0,{
      battleRecords:records,
      characterRecord:unitId=>({
        bytes:new Uint8Array(0x48)
      }),
      characterMaxHp:()=>50,
      view:view(),mapWidth:10,mapHeight:10,
      showDamage:(slot,damage,remaining)=>{
        events.push(`damage:${slot}:${damage}:${remaining}`);
      },
      removeFromRoster:unitId=>events.push(`remove:${unitId}`)
    });
    expect(new DataView(first.bytes.buffer).getUint32(0x10,true)).toBe(35);
    expect(new DataView(second.bytes.buffer).getUint32(0x10,true)).toBe(1);
    expect(events).toEqual([
      'damage:0:5:35','remove:10',
      'damage:20:2:1','remove:11'
    ]);
  });

  it('scans exactly slots 0x23 through 0x72 in the second-half mode',async()=>{
    const records=Array.from({length:0x73},()=>actor(0,0,0));
    records[34]=actor(7,0x10,100);
    records[35]=actor(8,0x10,100);
    records[0x50]=actor(9,0x10,100);
    records[0x72]=actor(10,0x10,100);
    const removed:number[]=[];
    await nativeApplyTurnDamage44df61(1,{
      battleRecords:records,
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      characterMaxHp:()=>10,
      view:view(),mapWidth:10,mapHeight:10,
      showDamage:()=>{},
      removeFromRoster:unitId=>removed.push(unitId)
    });
    expect(removed).toEqual([8,9,10]);
  });

  it('scans exactly slots 0 through 0x22 in the first-half mode',async()=>{
    const records=Array.from({length:0x73},()=>actor(0,0,0));
    records[0x22]=actor(7,0x10,100);
    records[0x23]=actor(8,0x10,100);
    const removed:number[]=[];
    await nativeApplyTurnDamage44df61(0,{
      battleRecords:records,
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      characterMaxHp:()=>10,
      view:view(),mapWidth:10,mapHeight:10,
      showDamage:()=>{},
      removeFromRoster:unitId=>removed.push(unitId)
    });
    expect(removed).toEqual([7]);
  });

  it('selects, loads and tears down the ordered removal MEFF',async()=>{
    const records=Array.from({length:0x73},()=>actor(0,0,0));
    records[4]=actor(12,0x10,100);
    records[4].bytes[0x18]=9;
    const calls:string[]=[];
    const effectState={id:'effects'};
    await nativePresentActorRemoval43e69f(4,0,2,{
      battleRecords:records,view:view(),mapWidth:10,mapHeight:10,
      effectState,
      showCameraStep:(step)=>{calls.push(`camera:${step.x}:${step.y}`);},
      resource:offset=>{
        calls.push(`resource:${offset}`);
        return new Uint8Array(0x900);
      },
      call:(address,...args)=>{
        calls.push(address==='4014f8'
          ?`${address}:${String(args[2]??'')}`
          :`${address}:`);
        return address==='401e3c'?1:0;
      },
      removeFromRoster:unitId=>calls.push(`remove:${unitId}`)
    });
    expect(calls.filter(call=>!call.startsWith('camera:'))).toEqual([
      'resource:0','4014f8:39','401e3c:','401e5c:',
      '4016ab:','remove:12'
    ]);
    expect(calls.some(call=>call.startsWith('camera:'))).toBe(true);
  });
});
