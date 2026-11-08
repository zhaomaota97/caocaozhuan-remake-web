import {describe,expect,it} from 'vitest';
import {
  loadS00State,nativeS00PrincipalUnit,s00CostActors,
  NATIVE_DEFAULT_IDENTITY_RECORD_BASE,
  NATIVE_BATTLE_STATE_SIZE,S00_ACTOR_BASE,
  S00_BATTLE_STATE_BASE
} from '../../src/native/state/s00';
import {nativeWriteBattleStatePrefix} from '../../src/native/save/battleSave';

describe('S00 native state',()=>{
  it('loads all 26 records at the native 0x24-byte slots',()=>{
    const state=loadS00State();
    expect(state.mapId).toBe(0);
    expect(state.memory.readU16(NATIVE_DEFAULT_IDENTITY_RECORD_BASE))
      .toBe(0x3000);
    expect(state.memory.readU8(NATIVE_DEFAULT_IDENTITY_RECORD_BASE+4))
      .toBe(0);
    expect(state.units).toHaveLength(26);
    expect(state.units.find(unit=>unit.slot===0)?.unitId).toBe(0);
    expect([15,16,17].map(slot=>
      state.units.find(unit=>unit.slot===slot)?.side
    )).toEqual(['player','player','player']);
    expect([0,3,32,33,18,35].map(nativeS00PrincipalUnit))
      .toEqual([true,true,true,true,false,false]);
    expect(state.memory.readU8(S00_ACTOR_BASE+6)).toBe(0xff);
    expect(state.memory.readU8(S00_ACTOR_BASE+7)).toBe(0xff);
    expect(state.memory.readU8(S00_ACTOR_BASE+0x0e)).toBe(7);
    expect(state.memory.readU8(S00_ACTOR_BASE+4)).toBe(0);
    expect(state.memory.readU8(S00_ACTOR_BASE+37*0x24+4)).toBe(37);
    expect(state.memory.readU32(S00_ACTOR_BASE+0x10)).toBe(102);
    expect(state.memory.readU32(S00_ACTOR_BASE+0x14)).toBe(30);
    expect(state.memory.readU32(S00_ACTOR_BASE+37*0x24+0x10)).toBe(90);
    expect(state.memory.readU8(S00_ACTOR_BASE+15)).toBe(1);
    expect(state.units.find(unit=>unit.unitId===480)).toMatchObject({direction:2});
    expect(state.units.filter(unit=>!unit.hidden)).toHaveLength(19);
    expect(state.memory.readU8(S00_ACTOR_BASE+0*0x24+0x0c)).toBe(1);
    expect(state.memory.readU8(S00_ACTOR_BASE+18*0x24+0x0c)).toBe(2);
    expect(state.memory.readU8(S00_ACTOR_BASE+25*0x24+0x0c)).toBe(1);
    expect(state.memory.readU8(S00_ACTOR_BASE+43*0x24+0x0c)).toBe(2);
    expect(state.memory.readU16(S00_ACTOR_BASE+1*0x24)).toBe(0xffff);
  });

  it('decodes the serialized fresh battle-state page into runtime fields',()=>{
    const state=loadS00State();
    const offset=S00_BATTLE_STATE_BASE-state.memory.base;
    const page=state.memory.bytes.subarray(
      offset,offset+NATIVE_BATTLE_STATE_SIZE
    );
    expect(Array.from(page.subarray(0,25))).toEqual([
      0,0,0,20,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0
    ]);
    expect(Array.from(page.subarray(25))).toEqual(
      Array.from({length:NATIVE_BATTLE_STATE_SIZE-25},()=>0xff)
    );
    const serialized=new Uint8Array(NATIVE_BATTLE_STATE_SIZE);
    nativeWriteBattleStatePrefix({
      bytes:state.memory.bytes.subarray(offset,offset+0x508)
    },serialized);
    expect(Array.from(serialized.subarray(0,16))).toEqual([
      0,0,0,20,0,0,0,0,0,1,1,0,0,0,0,0
    ]);
    expect(Array.from(serialized.subarray(16))).toEqual(
      Array.from({length:NATIVE_BATTLE_STATE_SIZE-16},()=>0xff)
    );
    // 0x44C188 clears the 0x640-byte marker layer, and 0x456DE6 only
    // repopulates it from active object records. A fresh S00 page has none.
    expect(state.markers).toEqual([]);
    expect(state.terrainOverlay.size).toBe(0);
  });

  it('applies the native scenario presentation modes to actor action bytes',()=>{
    const state=loadS00State();
    expect([18,19,20,23,24,35,36,37,43,48].map(slot=>({
      slot,
      attackMode:state.memory.readU8(S00_ACTOR_BASE+slot*0x24+0x0e)
    }))).toEqual([
      {slot:18,attackMode:1},{slot:19,attackMode:1},
      {slot:20,attackMode:1},{slot:23,attackMode:3},
      {slot:24,attackMode:3},{slot:35,attackMode:2},
      {slot:36,attackMode:2},{slot:37,attackMode:1},
      {slot:43,attackMode:3},{slot:48,attackMode:3}
    ]);
  });

  it('derives AI cost actors from native status, not stale view visibility',()=>{
    const state=loadS00State();
    const inactive=state.units.find(unit=>unit.slot===24)!;
    state.memory.writeU8(S00_ACTOR_BASE+24*0x24+0x0c,3);
    expect(state.memory.readU8(S00_ACTOR_BASE+24*0x24+0x0c)).toBe(3);
    inactive.hidden=false;
    const slots=s00CostActors(state).map(actor=>actor.slot);
    expect(slots).not.toContain(24);
    expect(slots).toContain(39);
    for(const actor of s00CostActors(state)){
      expect(actor.affiliationByte04).toBe(state.memory.readU8(
        S00_ACTOR_BASE+actor.slot*0x24+4
      ));
    }
    const live=state.units.find(unit=>unit.slot===39)!;
    const actorAddress=S00_ACTOR_BASE+live.slot*0x24;
    const unitId=state.memory.readU16(actorAddress);
    const characterAddress=0x004a1b68+unitId*0x48;
    live.hp=0;live.x=99;live.y=99;live.classId=0;live.statusFlags=0;
    live.movementTier=0;live.equipmentSlots=[];
    state.memory.writeU32(actorAddress+0x10,100);
    state.memory.writeU8(actorAddress+0x06,7);
    state.memory.writeU8(actorAddress+0x07,8);
    state.memory.writeU8(actorAddress+0x1e,4);
    state.memory.writeU8(actorAddress+0x1d,5);
    state.memory.writeU8(characterAddress+0x2b,36);
    for(let slot=0;slot<3;slot++){
      state.memory.writeU8(characterAddress+0x2e+slot*3,0xff);
    }
    state.memory.writeU8(characterAddress+0x2e+2*3,64);
    expect(s00CostActors(state).find(actor=>actor.slot===39)).toMatchObject({
      x:7,y:8,classId:36,statusFlags:4,movementTier:5
    });
    expect(s00CostActors(state).find(actor=>actor.slot===39)
      ?.equipmentSlots[2]?.itemId).toBe(64);
  });
});

