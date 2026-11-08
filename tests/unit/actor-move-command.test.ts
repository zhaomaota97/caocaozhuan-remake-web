import {describe,expect,it} from 'vitest';
import {
  nativeActorTransitionEligibility4573c1,nativeEexActorMoveCommand,
  nativePresentScriptedActorMove
} from '../../src/native/script/actorMoveCommand';

function characterRecord(classByte:number){
  const bytes=new Uint8Array(0x2c);
  bytes[0x2b]=classByte;
  return {bytes};
}

describe('native scripted actor move command',()=>{
  const context={
    battleStateIsThree:true,
    actorIdAtSlot:(slot:number)=>[0,91][slot],
    statusClassAtSlot:(slot:number)=>slot===1?3:2
  };

  it('resolves direct and current-slot targets',()=>{
    expect(nativeEexActorMoveCommand(0,71,0,23,17,3,context)).toEqual({
      status:1,command:{unitId:71,x:23,y:17,direction:3}
    });
    expect(nativeEexActorMoveCommand(1,65535,1,12,8,2,context)).toEqual({
      status:1,command:{unitId:91,x:12,y:8,direction:2}
    });
    expect(nativeEexActorMoveCommand(0,71,0,1,1,65535,context)).toEqual({
      status:1,command:{unitId:71,x:1,y:1,direction:2}
    });
  });

  it('preserves no-op, class-filter, and parameter-read branches',()=>{
    expect(nativeEexActorMoveCommand(2,71,0,1,1,0,context)).toEqual({status:1});
    expect(nativeEexActorMoveCommand(1,0,0,1,1,0,context)).toEqual({status:1});
    expect(nativeEexActorMoveCommand(0,71,0,1,1,0,{
      ...context,battleStateIsThree:false
    })).toEqual({status:1});
    expect(nativeEexActorMoveCommand(0x8000,71,0,1,1,0,context)).toEqual({status:5});
    expect(nativeEexActorMoveCommand(0,71,0,0x80000000,1,0,context)).toEqual({status:5});
  });

  it('preserves the short 0x4570EE move-presentation branch',async()=>{
    const battleRecords:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    new DataView(battleRecords[2].bytes.buffer).setUint32(0,10,true);
    battleRecords[2].bytes[0x0c]=1;
    const configRecords:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x20)}));
    const configView=new DataView(configRecords[0].bytes.buffer);
    configView.setUint32(0,10,true);
    configView.setUint32(4,5|(6<<8),true);
    configView.setUint32(8,8,true);
    const calls:unknown[][]=[];
    const waits:number[]=[];
    const host={
      configRecords,
      battleRecords,
      view:{bytes:new Uint8Array(0x20)},
      frame:{depth:0},
      beginPresentation:()=>{},
      endPresentation:()=>{},
      waitTicks:(ticks:number)=>{waits.push(ticks);},
      characterRecord:()=>characterRecord(0x20),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='442b03'){
          battleRecords[2].bytes[6]=5;
          battleRecords[2].bytes[7]=6;
        }
        return 0;
      }
    };

    expect(await nativePresentScriptedActorMove(10,host)).toBe(1);
    expect(calls.map(([address])=>address)).toEqual([
      '442b03','45503f','47467a','45503f','43fcc9',
      '44a88a','403340','42c4e0'
    ]);
    expect(calls[2]).toEqual(['47467a',0x004b69b0,0x0f,1]);
    expect(waits).toEqual([4]);
  });

  it('runs all twelve 0x4570EE transition slices',async()=>{
    const battleRecords:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    new DataView(battleRecords[2].bytes.buffer).setUint32(0,10,true);
    battleRecords[2].bytes[0x0c]=1;
    battleRecords[2].bytes[4]=2;
    const configRecords:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x20)}));
    new DataView(configRecords[0].bytes.buffer).setUint32(0,10,true);
    new DataView(configRecords[0].bytes.buffer).setUint32(4,5|(6<<8),true);
    const calls:unknown[][]=[];
    let presentations=0;
    let begins=0,ends=0;
    let allocation=0x5000;
    const waits:number[]=[];
    const host={
      configRecords,
      battleRecords,
      view:{bytes:new Uint8Array(0x20)},
      frame:{depth:0},
      beginPresentation:()=>{presentations++;begins++;},
      endPresentation:()=>{presentations--;ends++;},
      waitTicks:(ticks:number)=>{waits.push(ticks);},
      characterRecord:()=>characterRecord(0x31),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='442b03'){
          battleRecords[2].bytes[6]=5;
          battleRecords[2].bytes[7]=6;
        }
        if(address==='43e572')return 0x6000;
        if(address==='47fa40')return allocation++;
        return 0;
      }
    };

    expect(await nativePresentScriptedActorMove(10,host)).toBe(1);
    expect(calls.filter(([address])=>address==='40e090')).toHaveLength(12);
    expect(calls.filter(([address])=>address==='47fcfd')).toHaveLength(12);
    expect(calls.filter(([address])=>address==='45137c')).toHaveLength(12);
    expect(calls.filter(([address])=>address==='47467a'))
      .toEqual([['47467a',0x004b69b0,0x2a,1]]);
    expect(calls.some(([address])=>address==='41e5db')).toBe(false);
    expect(calls.some(([address])=>address==='41e5f6')).toBe(false);
    expect(presentations).toBe(0);
    expect(begins).toBe(13);
    expect(ends).toBe(13);
    expect(host.frame.depth).toBe(0);
    expect(waits).toEqual([1,1,1,1,1,1,1,1,1,1,1,1,4]);
    expect(calls.some(([address,...args])=>
      address==='403340'&&args[1]===4
    )).toBe(true);
  });

  it('selects 0x4573C1 transition mode by actor type and class byte',()=>{
    const host={
      characterRecord:()=>characterRecord(0x31)
    };
    expect(nativeActorTransitionEligibility4573c1(
      {bytes:Uint8Array.from([0xa3,0,0,0])},host
    )).toBe(1);
    expect(nativeActorTransitionEligibility4573c1(
      {bytes:Uint8Array.from([10,0,0,0])},host
    )).toBe(1);
    expect(nativeActorTransitionEligibility4573c1(
      {bytes:Uint8Array.from([10,0,0,0])},{
        characterRecord:()=>characterRecord(0x30)
      }
    )).toBe(0);
  });
});
