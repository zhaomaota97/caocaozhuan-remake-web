import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativeSelectEexBranch,parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {dialogueParameter} from '../../src/native/script/dialogue';

const script=readFileSync('public/assets/native-extracted/runtime-game/S_00.eex');

describe('native EEX container and command reader',()=>{
  it('locates all 20 S00 branches',()=>{
    const branches=parseEexBranches(script);
    expect(branches).toHaveLength(20);
    expect(branches.find(branch=>branch.segment===1&&branch.branch===1)).toMatchObject({
      payloadOffset:7846,size:507
    });
  });

  it('decodes the S00 opening command order from the binary',()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===1)!;
    const program=parseEexBranchProgram(script,branch);
    expect(program.bodyOffset).toBe(7885);
    expect(program.bodySize).toBe(468);
    expect(program.body.map(command=>command.opcode)).toEqual([76,76,76,20,79,79,20,50,50,50,11,0]);
  });

  it('decodes native GBK dialogue and speaker sections',()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===1)!;
    const dialogue=parseEexBranchProgram(script,branch).body.find(command=>command.opcode===20)!;
    expect(dialogueParameter(dialogue.parameters)[0]).toMatchObject({speakerToken:'刘备'});
    expect(dialogueParameter(dialogue.parameters)[0].text).toContain('看起来好像赶上了');
  });

  it('selects the last matching native predicate branch',()=>{
    expect(nativeSelectEexBranch([[1],[2]],2)).toEqual({selected:1,flags:[false,true]});
    expect(nativeSelectEexBranch([[1],[1]],1)).toEqual({selected:1,flags:[true,true]});
    expect(nativeSelectEexBranch([[1],[2]],3)).toEqual({selected:undefined,flags:[false,false]});
  });
});
