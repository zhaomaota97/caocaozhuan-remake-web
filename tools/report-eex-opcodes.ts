import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram,type EexCommand
} from '../src/native/script/eex';

const [fileArg,...wantedArgs]=process.argv.slice(2);
if(!fileArg){
  throw new Error('usage: vite-node tools/report-eex-opcodes.ts <script.eex> [opcode...]');
}
const wanted=new Set(wantedArgs.map(Number).filter(Number.isFinite));
const bytes=readFileSync(resolve(fileArg));

function visit(commands:readonly EexCommand[],trace:string[]):void{
  for(const command of commands){
    if(wanted.size===0||wanted.has(command.opcode)){
      console.log(JSON.stringify({
        branch:trace.join('/'),offset:command.offset,opcode:command.opcode,
        parameters:command.parameters.map(parameter=>
          parameter.value instanceof Uint8Array
            ?Array.from(parameter.value)
            :parameter.value
        )
      }));
    }
    if(command.condition)visit([command.condition],trace);
    if(command.body)visit(command.body,trace);
  }
}

for(const branch of parseEexBranches(bytes)){
  visit(
    parseEexBranchProgram(bytes,branch).body,
    [String(branch.segment),String(branch.branch)]
  );
}
