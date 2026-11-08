import {readdirSync,readFileSync} from 'node:fs';
import {
  parseEexBranchProgram,parseEexBranches,type EexCommand
} from '../src/native/script/eex';

const opcode=Number(process.argv[2]);
if(!Number.isInteger(opcode)||opcode<0){
  throw new Error('usage: vite-node tools/find-native-eex-opcode.ts <opcode>');
}

const directory='public/assets/native-extracted/runtime-game';
const files=readdirSync(directory)
  .filter(name=>/^[RS]_\d+\.eex$/.test(name)).sort();

function collect(
  command:EexCommand,locations:string[],file:string,
  segment:number,branch:number
):void{
  if(command.opcode===opcode){
    locations.push(
      `${file}:${segment}/${branch}:0x${command.offset.toString(16)}`
    );
  }
  if(command.condition){
    collect(command.condition,locations,file,segment,branch);
  }
  for(const nested of command.body??[]){
    collect(nested,locations,file,segment,branch);
  }
}

const locations:string[]=[];
for(const file of files){
  const data=readFileSync(`${directory}/${file}`);
  for(const branch of parseEexBranches(data)){
    const program=parseEexBranchProgram(data,branch);
    for(const command of program.body){
      collect(command,locations,file,branch.segment,branch.branch);
    }
  }
}

console.log(JSON.stringify({opcode,locations},null,2));
