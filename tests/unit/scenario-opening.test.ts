import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native scenario opening bodies',()=>{
  it('executes every opening and confirms S_01-S_06 handler coverage',async()=>{
    const unsupported:string[]=[];
    for(let scenario=0;scenario<=57;scenario++){
      const suffix=String(scenario).padStart(2,'0');
      const data=readFileSync(`public/assets/native-extracted/runtime-game/S_${suffix}.eex`);
      const branch=parseEexBranches(data).find(row=>row.segment===0&&row.branch===0)!;
      const result=await runEexProgram(parseEexBranchProgram(data,branch).body,nullEexHost());
      if(result.unsupported.length)unsupported.push(`S_${suffix}:${result.unsupported.join(',')}`);
    }
    expect(unsupported.filter(row=>/^S_0[1-6]:/.test(row))).toEqual([]);
    expect(unsupported.length).toBeGreaterThan(0);
  });
});
