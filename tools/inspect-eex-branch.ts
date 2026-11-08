import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram
} from '../src/native/script/eex';

const [file,segmentValue,branchValue]=process.argv.slice(2);
if(!file||segmentValue===undefined||branchValue===undefined){
  throw new Error(
    'usage: vite-node tools/inspect-eex-branch.ts <file.eex> <segment> <branch>'
  );
}
const data=new Uint8Array(readFileSync(resolve(file)));
const segment=Number(segmentValue),branch=Number(branchValue);
const all=branchValue==='all';
const selected=all
  ?parseEexBranches(data).filter(row=>row.segment===segment)
  :parseEexBranches(data).filter(
    row=>row.segment===segment&&row.branch===branch
  );
if(!selected.length)throw new Error(`Missing EEX branch ${segment}/${branch}`);
const summary=process.argv.includes('--summary');
const predicatesOnly=process.argv.includes('--predicates-only');
const render=(command:any):any=>{
  if(!summary)return command;
  return {
    offset:command.offset,
    opcode:command.opcode,
    parameters:command.parameters.map((parameter:any)=>
      typeof parameter.value==='number'
        ?parameter.value
        :`bytes:${parameter.value.length}`
    ),
    condition:command.condition?render(command.condition):undefined,
    body:command.body?.map(render)
  };
};
const inspect=(row:(typeof selected)[number])=>{
  const program=parseEexBranchProgram(data,row);
  return summary?{
    segment:row.segment,branch:row.branch,
    predicates:program.predicates.map(render),
    body:predicatesOnly?undefined:program.body.map(render)
  }:{
    segment:row.segment,branch:row.branch,
    predicates:program.predicates,
    body:predicatesOnly?undefined:program.body
  };
};
const output=selected.map(inspect);
console.log(JSON.stringify(all?output:output[0],null,2));
