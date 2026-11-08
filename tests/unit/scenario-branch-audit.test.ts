import {readdirSync,readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native scenario branch execution audit',()=>{
  it('executes every captured scenario branch without unsupported opcodes',async()=>{
    const directory='public/assets/native-extracted/runtime-game';
    const unsupported=new Set<number>();
    let bodies=0;
    for(const file of readdirSync(directory).filter(name=>/^S_\d+\.eex$/.test(name))){
      const data=readFileSync(`${directory}/${file}`);
      for(const branch of parseEexBranches(data)){
        bodies++;
        const result=await runEexProgram(
          parseEexBranchProgram(data,branch).body,nullEexHost()
        );
        for(const opcode of result.unsupported)unsupported.add(opcode);
      }
    }
    expect(bodies).toBe(1709);
    expect([...unsupported].sort((a,b)=>a-b)).toEqual([]);
  });
});
