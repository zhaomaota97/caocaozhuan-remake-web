import {readdirSync,readFileSync} from 'node:fs';
import {
  parseEexBranchProgram,parseEexBranches,type EexCommand
} from '../src/native/script/eex';

const directory='public/assets/native-extracted/runtime-game';
const files=readdirSync(directory)
  .filter(name=>/^[RS]_\d+\.eex$/.test(name)).sort();

interface Row {
  file:string;
  offset:number;
  opcode:number;
  tags:number[];
}

function collect(command:EexCommand,file:string,rows:Row[]):void{
  rows.push({
    file,offset:command.offset,opcode:command.opcode,
    tags:command.parameters.map(parameter=>parameter.tag)
  });
  if(command.condition)collect(command.condition,file,rows);
  for(const nested of command.body??[])collect(nested,file,rows);
}

const rows:Row[]=[];
for(const file of files){
  const data=readFileSync(`${directory}/${file}`);
  for(const branch of parseEexBranches(data)){
    const program=parseEexBranchProgram(data,branch);
    for(const command of program.body)collect(command,file,rows);
  }
}

const byOpcode=new Map<number,Map<string,Row[]>>();
for(const row of rows){
  const sequences=byOpcode.get(row.opcode)??new Map<string,Row[]>();
  const key=row.tags.join(',');
  const matches=sequences.get(key)??[];
  matches.push(row);
  sequences.set(key,matches);
  byOpcode.set(row.opcode,sequences);
}

const duplicateTags=rows.filter(row=>
  new Set(row.tags).size!==row.tags.length
);
const varying=[...byOpcode.entries()]
  .filter(([,sequences])=>sequences.size>1)
  .map(([opcode,sequences])=>({
    opcode,
    sequences:[...sequences.entries()]
      .map(([tags,matches])=>({tags,count:matches.length}))
      .sort((a,b)=>b.count-a.count)
  }))
  .sort((a,b)=>a.opcode-b.opcode);

console.log(JSON.stringify({
  files:files.length,
  commands:rows.length,
  duplicateTags:duplicateTags.slice(0,40),
  duplicateTagCount:duplicateTags.length,
  varying
},null,2));
if(varying.length)process.exitCode=1;
