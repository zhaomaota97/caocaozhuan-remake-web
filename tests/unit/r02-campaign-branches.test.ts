import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parseEexBranches,parseEexBranchProgram} from '../../src/native/script/eex';

const data=new Uint8Array(readFileSync(
  'public/assets/native-extracted/runtime-game/R_02.EEX'
));

describe('R_02 campaign branch',()=>{
  it('separates the saved deferred branch from the selected party branch',()=>{
    const branch=parseEexBranches(data).find(
      row=>row.segment===3&&row.branch===6
    );
    expect(branch).toBeDefined();
    const program=parseEexBranchProgram(data,branch!);
    expect(program.body.map(command=>command.opcode)).toEqual([20,0]);

    const selectedBranch=parseEexBranches(data).find(
      row=>row.segment===3&&row.branch===0
    );
    expect(selectedBranch).toBeDefined();
    const selectedProgram=parseEexBranchProgram(data,selectedBranch!);
    const partyCommand=selectedProgram.body.find(
      command=>command.opcode===6
    );
    expect(partyCommand?.parameters.map(parameter=>parameter.value))
      .toEqual([0,0,...Array(10).fill(0xffff)]);
  });
});
