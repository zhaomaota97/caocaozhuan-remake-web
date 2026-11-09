import {describe,expect,it} from 'vitest';
import {S00Session} from '../../src/app/session';
import {NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT} from
  '../../src/native/functions/nativeMessages';
import {
  NATIVE_ACTOR_SIZE,NATIVE_CHARACTER_BASE,S00_ACTOR_BASE
} from '../../src/native/state/s00';

describe('S00Session native turn-limit boundary',()=>{
  it('treats a zero limit as an immediate terminal, not unlimited turns',async()=>{
    const writes:Array<[number,number,number]>=[];
    const messages:unknown[]=[];
    const scanned:number[]=[];
    const retiredSlots:number[]=[];
    let camera:[number,number]|undefined;
    let finished=false;
    const session=Object.create(S00Session.prototype) as any;
    session.turnLimit=0;
    session.nativeBattleTurnIndex=0;
    session.state={
      units:[],
      memory:{
        readU8:(address:number)=>address===S00_ACTOR_BASE+0x0c?2:0,
        writeU8:(address:number,value:number)=>writes.push([address,value,1]),
        writeU32:(address:number,value:number)=>writes.push([address,value,4])
      }
    };
    session.presentNativeCenteredMessage=(format:unknown)=>messages.push(format);
    session.nativeActorUnitIdForSlot=(slot:number)=>{
      scanned.push(slot);
      return slot===12?0:1;
    };
    session.applyNativeActorRetirementState=(slot:number)=>{
      retiredSlots.push(slot);
      return false;
    };
    session.renderer={
      showNativeCameraStep:async(x:number,y:number)=>{camera=[x,y];}
    };
    session.finishNativeBattleTerminalBoundary=()=>{finished=true;};

    expect(await session.applyNativeTurnLimitBoundary()).toBe(true);
    expect(messages).toEqual([NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT]);
    expect(scanned).toEqual(Array.from({length:0x23},(_,slot)=>slot));
    expect(retiredSlots).toEqual([12]);
    expect(writes).toEqual([
      [0x004b3d08+1,3,1],
      [0x004b3d08+0x14,0,4]
    ]);
    expect(camera).toEqual([0,0]);
    expect(finished).toBe(true);
  });

  it('checks the native loop gate before starting either AI side',async()=>{
    let aiPasses=0;
    let boundaries=0;
    const session=Object.create(S00Session.prototype) as any;
    Object.assign(session,{
      busy:false,openingComplete:true,currentSide:'player',
      nativeBattleTurnIndex:0,turnLimit:0,
      state:{memory:{readU8:()=>0}},
      renderer:{clearNativeBattleUnitInformationOverlay:()=>{}},
      runAiSide:async()=>{aiPasses++;},
      applyNativeTurnLimitBoundary:async()=>{boundaries++;return true;}
    });

    expect(await session.endTurn()).toBe(true);
    expect(aiPasses).toBe(0);
    expect(boundaries).toBe(1);
    expect(session.busy).toBe(false);
  });

  it('retires an actor-table slot without a cached unit view',()=>{
    const base=0x00400000;
    const bytes=new Uint8Array(0xc0000);
    const memory={
      base,bytes,
      readU8:(address:number)=>bytes[address-base]??0,
      writeU8:(address:number,value:number)=>{bytes[address-base]=value&255;}
    };
    const actor=S00_ACTOR_BASE+12*NATIVE_ACTOR_SIZE;
    memory.writeU8(actor+0x04,0xff);
    memory.writeU8(actor+0x0c,2);
    const session=Object.create(S00Session.prototype) as any;
    session.state={units:[],memory,width:1,height:1,occupancy:Uint8Array.of(12)};
    session.nativeActorUnitIdForSlot=()=>0;
    session.nativeActorPositionForSlot=()=>({x:0,y:0});

    expect(session.applyNativeActorRetirementState(12,0,0)).toBe(true);
    expect(memory.readU8(actor+0x0c)).toBe(3);
    expect(memory.readU8(actor+0x1e)).toBe(0);
    expect(memory.readU8(NATIVE_CHARACTER_BASE+0x29)).toBe(1);
    expect(session.state.occupancy[0]).toBe(0xff);
  });

  it('does not retire an actor outside native status class two',()=>{
    const base=0x00400000;
    const bytes=new Uint8Array(0xc0000);
    const memory={
      base,bytes,
      readU8:(address:number)=>bytes[address-base]??0,
      writeU8:(address:number,value:number)=>{bytes[address-base]=value&255;}
    };
    const actor=S00_ACTOR_BASE+12*NATIVE_ACTOR_SIZE;
    memory.writeU8(actor+0x0c,1);
    const session=Object.create(S00Session.prototype) as any;
    session.state={units:[],memory,width:1,height:1,occupancy:Uint8Array.of(12)};

    expect(session.applyNativeActorRetirementState(12,1,0)).toBe(false);
    expect(memory.readU8(actor+0x0c)).toBe(1);
    expect(memory.readU8(NATIVE_CHARACTER_BASE+0x29)).toBe(0);
    expect(session.state.occupancy[0]).toBe(12);
  });
});
