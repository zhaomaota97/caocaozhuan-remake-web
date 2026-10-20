import {describe,expect,it} from 'vitest';
import {
  nativeEexScenarioConfigCommand
} from '../../src/native/script/scenarioConfigCommand';

describe('native opcode 58 scenario config command',()=>{
  it('preserves money set/add/subtract clamps',()=>{
    const state={money:500_000,byte6:0,byte12:50};
    expect(nativeEexScenarioConfigCommand(0,0,1_500_000,state)).toEqual({
      status:1,state:{money:999_999,byte6:0,byte12:50}
    });
    expect(nativeEexScenarioConfigCommand(0,1,600_000,state)).toEqual({
      status:1,state:{money:999_999,byte6:0,byte12:50}
    });
    expect(nativeEexScenarioConfigCommand(0,2,600_000,state)).toEqual({
      status:1,state:{money:0,byte6:0,byte12:50}
    });
    expect(nativeEexScenarioConfigCommand(0,3,1,state)).toEqual({
      status:5,state
    });
  });

  it('preserves config byte and gauge presentation order',()=>{
    const state={money:0,byte6:0,byte12:98};
    expect(nativeEexScenarioConfigCommand(1,7,0x1ff,state)).toEqual({
      status:1,state:{money:0,byte6:0xff,byte12:98}
    });
    expect(nativeEexScenarioConfigCommand(2,0,100,state)).toEqual({
      status:1,state:{money:0,byte6:0,byte12:100}
    });
    expect(nativeEexScenarioConfigCommand(2,1,10,state)).toEqual({
      status:1,state:{money:0,byte6:0,byte12:100},
      gauge:{direction:'increase',steps:[98,98,98,98,98],final:100}
    });
    const decreasing={money:0,byte6:0,byte12:12};
    expect(nativeEexScenarioConfigCommand(2,2,20,decreasing)).toEqual({
      status:1,state:{money:0,byte6:0,byte12:0},
      gauge:{direction:'decrease',steps:[12,10,8,6,4],final:0}
    });
  });

  it('preserves parameter-read failures and unsupported modes as no-ops',()=>{
    const state={money:1,byte6:2,byte12:3};
    expect(nativeEexScenarioConfigCommand(0x8000,0,1,state)).toEqual({status:5,state});
    expect(nativeEexScenarioConfigCommand(0,1,0x80000000,state)).toEqual({status:5,state});
    expect(nativeEexScenarioConfigCommand(9,9,9,state)).toEqual({status:1,state});
  });
});
