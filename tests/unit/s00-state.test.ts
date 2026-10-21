import {describe,expect,it} from 'vitest';
import {loadS00State,S00_ACTOR_BASE} from '../../src/native/state/s00';

describe('S00 native state',()=>{
  it('loads all 26 records at the native 0x24-byte slots',()=>{
    const state=loadS00State();
    expect(state.mapId).toBe(0);
    expect(state.units).toHaveLength(26);
    expect(state.units.find(unit=>unit.slot===0)?.unitId).toBe(0);
    expect(state.memory.readU8(S00_ACTOR_BASE+6)).toBe(7);
    expect(state.memory.readU8(S00_ACTOR_BASE+7)).toBe(0);
    expect(state.memory.readU8(S00_ACTOR_BASE+4)).toBe(0);
    expect(state.memory.readU8(S00_ACTOR_BASE+37*0x24+4)).toBe(37);
    expect(state.memory.readU32(S00_ACTOR_BASE+0x10)).toBe(102);
    expect(state.memory.readU32(S00_ACTOR_BASE+0x14)).toBe(30);
    expect(state.memory.readU32(S00_ACTOR_BASE+37*0x24+0x10)).toBe(90);
    expect(state.memory.readU8(S00_ACTOR_BASE+15)).toBe(1);
    expect(state.units.find(unit=>unit.unitId===480)).toMatchObject({direction:2});
    expect(state.units.filter(unit=>!unit.hidden)).toHaveLength(19);
  });
});

