import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  expandNativeScenarioPrefix,nativeCapturedSourceNameCache,
  resetNativeCharacterTable
} from '../../src/native/state/scenarioExpansion';

describe('native scenario prefix expansion',()=>{
  it('runs 0x44CC85 against every captured S_00-S_57 prefix',async()=>{
    const mismatches:unknown[]=[];
    for(let scenario=0;scenario<=57;scenario++){
      const suffix=String(scenario).padStart(2,'0');
      const expected=JSON.parse(readFileSync(
        scenario===0
          ?'data/scenarios/S_00-units-native.json'
          :`data/scenarios/native-units/S_${suffix}.json`,
        'utf8'
      ));
      const state=await expandNativeScenarioPrefix(scenario);
      const expectedUnits=expected.units.map((unit:any)=>({
        slot:unit.nativeBattleSlot??unit.slot,
        unitId:unit.unitId??unit.unitId16,
        position:unit.nativePlacement?.position??unit.position??unit.coordinateBytes,
        classId:unit.nativePlacement?.classId
          ??unit.classId??unit.controlledNativeExpansion?.classId,
        level:unit.nativePlacement?.level
          ??unit.level??unit.controlledNativeExpansion?.level,
        hp:unit.nativePlacement?.hp??unit.hp??unit.controlledNativeExpansion?.hp,
        mp:unit.nativePlacement?.mp??unit.mp??unit.controlledNativeExpansion?.mp,
        equipment:(unit.nativePlacement?.equipment
          ??unit.controlledNativeExpansion?.equipment??unit.equipment)
          .map((row:number[])=>row[0])
      }));
      for(const unit of expectedUnits){
        const actor=state.battleRecords[unit.slot]!.bytes;
        const character=state.memory.readBytes(
          0x004a1b68+unit.unitId*0x48,0x48
        );
        const actual:Record<string,unknown>={
          unitId:new DataView(actor.buffer,actor.byteOffset,actor.byteLength)
            .getUint32(0,true),
          position:[actor[6],actor[7]],
          classId:character[0x2b],
          level:character[0x2c],
          hp:new DataView(actor.buffer,actor.byteOffset,actor.byteLength)
            .getUint32(0x10,true),
          mp:new DataView(actor.buffer,actor.byteOffset,actor.byteLength)
            .getUint32(0x14,true),
          equipment:[character[0x2e],character[0x31],character[0x34]]
        };
        const expectedValue:Record<string,unknown>={
          unitId:unit.unitId,
          position:unit.position,
          classId:unit.classId,
          level:unit.level,
          hp:unit.hp,
          mp:unit.mp,
          equipment:unit.equipment
        };
        if(JSON.stringify(actual)!==JSON.stringify(expectedValue)){
          mismatches.push({scenario:suffix,slot:unit.slot,actual,expectedValue});
        }
      }
      if(scenario>0&&expected.occupancy){
        const mismatch=expected.occupancy.findIndex(
          (value:number,index:number)=>state.occupancy[index]!==value
        );
        if(mismatch!==-1){
          mismatches.push({
            scenario:suffix,occupancyIndex:mismatch,
            actual:state.occupancy[mismatch],
            expectedValue:expected.occupancy[mismatch]
          });
        }
      }
    }
    expect(mismatches).toEqual([]);
  },120000);

  it('resets the clean character name cache at native +0x37',async()=>{
    const state=await expandNativeScenarioPrefix(0);
    state.memory.writeHex(
      0x004a1b68,
      'ff'.repeat(0x48)
    );
    resetNativeCharacterTable(state.memory);
    const character=state.memory.readBytes(0x004a1b68,0x48);
    expect([...character.slice(0x34,0x3b)])
      .toEqual([0xff,0xff,0xff,0xb2,0xdc,0xb2,0xd9]);
    expect([character[0x27],character[0x2d]]).toEqual([0,0]);
  });

  it('formats story names from immutable DATA source names',()=>{
    expect([...nativeCapturedSourceNameCache(127).subarray(0,5)])
      .toEqual([182,173,215,191,0]);
    expect([...nativeCapturedSourceNameCache(181).subarray(0,5)])
      .toEqual([202,191,177,248,0]);
  });
});
