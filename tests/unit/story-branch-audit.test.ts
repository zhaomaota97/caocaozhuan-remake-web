import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native story branch execution audit',()=>{
  it('executes every captured R_00 through R_58 branch',async()=>{
    const unsupported=new Set<number>();
    let bodies=0;
    for(let story=0;story<=58;story++){
      const suffix=String(story).padStart(2,'0');
      const data=readFileSync(
        `public/assets/native-extracted/runtime-game/R_${suffix}.eex`
      );
      for(const branch of parseEexBranches(data)){
        bodies++;
        let result;
        try{
          result=await runEexProgram(
            parseEexBranchProgram(data,branch).body,nullEexHost()
          );
        }catch(error){
          throw new Error(
            `R_${suffix} segment ${branch.segment} branch ${branch.branch} `+
            `payload=0x${branch.payloadOffset.toString(16)} size=${branch.size}: ${String(error)}`
          );
        }
        for(const opcode of result.unsupported)unsupported.add(opcode);
      }
    }
    expect(bodies).toBeGreaterThan(0);
    expect([...unsupported].sort((a,b)=>a-b)).toEqual([]);
  });
});
