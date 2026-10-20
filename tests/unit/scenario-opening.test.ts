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
      '01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16',
      '17','18','19','20','21','22','23','24','25','26','27','28','29','30','31',
      '32','33','34','35','36','37','38','39','40','41','42','43','44','45','46','47','48','49',
      '50','51','52','53','54','55','56','57'
    ]);
  });
});
