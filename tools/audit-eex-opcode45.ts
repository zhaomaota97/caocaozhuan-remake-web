import {readdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram,type EexCommand
} from '../src/native/script/eex';

interface Opcode45Site {
  file:string;segment:number;branch:number;path:string;offset:number;
  parameters:number[];
}

function visit(
  file:string,segment:number,branch:number,path:string,
  commands:readonly EexCommand[],sites:Opcode45Site[]
):void{
  for(const command of commands){
    if(command.opcode===45){
      sites.push({
        file,segment,branch,path,offset:command.offset,
        parameters:command.parameters.map(parameter=>
          typeof parameter.value==='number'?parameter.value:0
        )
      });
    }
    if(command.condition){
      visit(file,segment,branch,`${path}/condition@${command.offset}`,
        [command.condition],sites);
    }
    if(command.body){
      visit(file,segment,branch,`${path}/body@${command.offset}`,
        command.body,sites);
    }
  }
}

const root=resolve('public/assets/native-extracted/runtime-game');
const files=readdirSync(root)
  .filter(file=>/^[RS]_\d{2}\.eex$/i.test(file))
  .sort((first,second)=>first.localeCompare(second));
const sites:Opcode45Site[]=[];
for(const file of files){
  const data=new Uint8Array(readFileSync(join(root,file)));
  for(const branch of parseEexBranches(data)){
    const program=parseEexBranchProgram(data,branch);
    visit(
      file,branch.segment,branch.branch,`${branch.segment}/${branch.branch}/predicates`,
      program.predicates,sites
    );
    visit(
      file,branch.segment,branch.branch,`${branch.segment}/${branch.branch}`,
      program.body,sites
    );
  }
}
console.log(JSON.stringify({
  files:files.length,sites:sites.length,occurrences:sites
},null,2));
