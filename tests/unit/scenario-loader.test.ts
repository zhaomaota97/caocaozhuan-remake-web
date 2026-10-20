import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {loadNativeScenarioState} from '../../src/native/state/scenario';

describe('native scenario loading',()=>{
  it('loads S_01 from the captured native unit and terrain records',async()=>{
    const state=await loadNativeScenarioState(1);
    expect(state.mapId).toBe(1);
    expect(state.width).toBe(20);
    expect(state.height).toBe(20);
    expect(state.terrain).toHaveLength(400);
    expect(state.units).toHaveLength(29);
    expect(state.units.find(unit=>unit.unitId===0)).toMatchObject({
      slot:0,classId:0,hp:102,mp:30,x:19,y:9
    });
    expect(state.units.find(unit=>unit.slot===35)).toMatchObject({
      unitId:134,side:'enemy',classId:39
    });
  });

  it('loads every captured scenario S_01 through S_57',async()=>{
    for(let scenario=1;scenario<=57;scenario++){
      const state=await loadNativeScenarioState(scenario);
      const suffix=String(scenario).padStart(2,'0');
      const document=JSON.parse(readFileSync(
        `data/scenarios/native-units/S_${suffix}.json`,'utf8'
      ));
      expect(state.units.length,`S_${suffix}`).toBe(document.units.length);
      expect(state.terrain.length,`S_${suffix}`)
        .toBe(state.width*state.height);
      expect(state.occupancy.length,`S_${suffix}`)
        .toBe(state.width*state.height);
      for(const unit of document.units){
        expect(state.units.find(row=>row.slot===unit.slot),`S_${suffix} slot ${unit.slot}`)
          .toMatchObject({
            unitId:unit.unitId,classId:unit.classId,hp:unit.hp,mp:unit.mp,
            x:unit.position[0],y:unit.position[1],actorFlags:unit.actorFlags
          });
      }
    }
  });
});
