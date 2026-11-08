import {readdirSync,readFileSync} from 'node:fs';
import {
  parseEexBranchProgram,parseEexBranches,type EexCommand
} from '../src/native/script/eex';

const directory='public/assets/native-extracted/runtime-game';
const files=readdirSync(directory)
  .filter(name=>/^[RS]_\d+\.eex$/.test(name)).sort();

interface Row {
  file:string;
  segment:number;
  branch:number;
  offset:number;
  values:number[];
  mode:number;
}

function collect(
  command:EexCommand,file:string,segment:number,branch:number,rows:Row[]
):void{
  if(command.opcode===76){
    const values=command.parameters.map(parameter=>
      typeof parameter.value==='number'?parameter.value:0x8000
    );
    const modeValue=(values[0]??0xffff)&0xffff;
    rows.push({
      file,segment,branch,offset:command.offset,values,
      mode:modeValue===0xffff?0:modeValue
    });
  }
  if(command.condition){
    collect(command.condition,file,segment,branch,rows);
  }
  for(const nested of command.body??[]){
    collect(nested,file,segment,branch,rows);
  }
}

const rows:Row[]=[];
for(const file of files){
  const data=readFileSync(`${directory}/${file}`);
  for(const branch of parseEexBranches(data)){
    const program=parseEexBranchProgram(data,branch);
    for(const command of program.body){
      collect(command,file,branch.segment,branch.branch,rows);
    }
  }
}

const byMode=Object.fromEntries(
  [...new Set(rows.map(row=>row.mode))].sort((a,b)=>a-b)
    .map(mode=>[String(mode),rows.filter(row=>row.mode===mode).length])
);
const modeOne=rows.filter(row=>row.mode===1);
const modeOneByFile=Object.fromEntries(
  [...new Set(modeOne.map(row=>row.file))].sort()
    .map(file=>[file,modeOne.filter(row=>row.file===file).length])
);
console.log(JSON.stringify({
  total:rows.length,
  byMode,
  modeOneByFile,
  modeOne:process.argv.includes('--all')?modeOne:undefined
},null,2));
