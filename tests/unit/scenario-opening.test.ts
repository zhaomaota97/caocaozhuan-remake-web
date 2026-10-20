import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native scenario opening bodies',()=>{
  it('executes every opening and preserves the supported-scenario baseline',async()=>{
    const unsupported:string[]=[];
    const completed:string[]=[];
    for(let scenario=0;scenario<=57;scenario++){
      const suffix=String(scenario).padStart(2,'0');
      const data=readFileSync(`public/assets/native-extracted/runtime-game/S_${suffix}.eex`);
      const branch=parseEexBranches(data).find(row=>row.segment===0&&row.branch===0)!;
      const result=await runEexProgram(parseEexBranchProgram(data,branch).body,nullEexHost());
      if(result.unsupported.length)unsupported.push(`S_${suffix}:${result.unsupported.join(',')}`);
      else completed.push(suffix);
    }
    expect(unsupported.filter(row=>/^S_0[1-6]:/.test(row))).toEqual([]);
    expect(unsupported.length).toBeGreaterThan(0);
    expect(completed).toEqual([
      '01','02','03','04','05','06','08','12','14','19','21','26','32','35','46','48','54','55','56'
    ]);
  });
});
