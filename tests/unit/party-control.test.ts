import {describe,expect,it} from 'vitest';
import {
  nativeProjectScenarioPartyIdentities
} from '../../src/native/state/partyControl';

describe('scenario party identity projection',()=>{
  it('projects only low-12-bit selected identities onto friendly view roles',()=>{
    const units=[
      {unitId:0,side:'ally' as const},
      {unitId:3,side:'ally' as const},
      {unitId:32,side:'ally' as const},
      {unitId:0x1003,side:'ally' as const},
      {unitId:210,side:'ally' as const},
      {unitId:35,side:'enemy' as const}
    ];
    nativeProjectScenarioPartyIdentities(units,[0,3,0xffff,32]);
    expect(units.map(unit=>unit.side)).toEqual([
      'player','player','ally','player','ally','enemy'
    ]);
  });

  it('does not apply identities after the native sentinel',()=>{
    const units=[
      {unitId:3,side:'ally' as const},
      {unitId:32,side:'player' as const}
    ];
    nativeProjectScenarioPartyIdentities(units,[0xffff,3]);
    expect(units.map(unit=>unit.side)).toEqual(['ally','ally']);
  });

  it('matches selected identities through a live actor-id resolver',()=>{
    const units=[
      {unitId:999,side:'ally' as const,liveId:0},
      {unitId:998,side:'player' as const,liveId:3},
      {unitId:997,side:'ally' as const,liveId:32}
    ];
    nativeProjectScenarioPartyIdentities(
      units,[0,3],unit=>unit.liveId
    );
    expect(units.map(unit=>unit.side)).toEqual(['player','player','ally']);
  });

  it('uses the live affiliation resolver instead of cached enemy sides',()=>{
    const units=[
      {unitId:0,side:'player' as const},
      {unitId:3,side:'enemy' as const}
    ];
    nativeProjectScenarioPartyIdentities(
      units,[0,0xffff],
      unit=>unit.unitId,
      unit=>unit.unitId===999
    );
    expect(units.map(unit=>unit.side)).toEqual(['player','ally']);
  });
});
