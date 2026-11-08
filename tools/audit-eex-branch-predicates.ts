import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram
} from '../src/native/script/eex';

const root=resolve(import.meta.dirname,'..');
const folder=resolve(
  root,'public/assets/native-extracted/runtime-game'
);
const counts=new Map<number,number>();
const locations=new Map<number,string[]>();
const scenarios:Array<{
  scenario:number;file:string;predicates:Array<{
    file:string;branch:number;offset:number;opcode:number;
    parameters:unknown[];required?:number[];forbidden?:number[];
  }>;
}>=[];
for(const name of readdirSync(folder).filter(name=>name.endsWith('.eex'))){
  const data=new Uint8Array(readFileSync(resolve(folder,name)));
  const branchPredicates:Array<{
    file:string;branch:number;offset:number;opcode:number;
    parameters:unknown[];required?:number[];forbidden?:number[];
  }>=[];
  for(const branch of parseEexBranches(data)){
    if(branch.segment!==1)continue;
    const program=parseEexBranchProgram(data,branch);
    for(const predicate of program.predicates){
      if(predicate.opcode===0)continue;
      branchPredicates.push({
        file:name,branch:branch.branch,offset:predicate.offset,
        opcode:predicate.opcode,parameters:predicate.parameters,
        required:predicate.required,forbidden:predicate.forbidden
      });
      counts.set(predicate.opcode,(counts.get(predicate.opcode)??0)+1);
      const rows=locations.get(predicate.opcode)??[];
      rows.push(`${name}:${branch.segment}/${branch.branch}`);
      locations.set(predicate.opcode,rows);
    }
  }
  const match=/^S_(\d+)\.eex$/.exec(name);
  if(match&&branchPredicates.length){
    scenarios.push({
      scenario:Number(match[1]),file:name,predicates:branchPredicates
    });
  }
}
if(process.argv.includes('--write-fixture')){
  const fixture=resolve(root,'tests/fixtures/eex-branch-predicates.json');
  writeFileSync(fixture,`${JSON.stringify(scenarios,null,2)}\n`);
  console.log(`fixture=${fixture} scenarios=${scenarios.length} predicates=${
    scenarios.reduce((total,row)=>total+row.predicates.length,0)
  }`);
  process.exit(0);
}
console.log(JSON.stringify({
  predicateOpcodeCounts:Object.fromEntries(
    [...counts.entries()].sort((first,second)=>first[0]-second[0])
  ),
  locations:Object.fromEntries(
    [...locations.entries()].sort((first,second)=>first[0]-second[0])
  )
},null,2));
