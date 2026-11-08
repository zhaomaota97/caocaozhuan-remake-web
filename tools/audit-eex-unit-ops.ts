import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram,type EexCommand
} from '../src/native/script/eex';

const [file,...rawOpcodes]=process.argv.slice(2);
if(!file)throw new Error(
  'usage: vite-node tools/audit-eex-unit-ops.ts <file.eex> [opcode...]'
);
const data=new Uint8Array(readFileSync(resolve(file)));
const opcodes=new Set(rawOpcodes.length
  ?rawOpcodes.map(value=>Number(value))
  :[41,42,44,53,57,59,61,62,76,79,80,82,92]);
const rows:Array<{
  segment:number;branch:number;path:string;offset:number;opcode:number;
  values:Array<number|{bytes:number}>;
  conditions:Array<{opcode:number;values:Array<number|{bytes:number}>}>;
}>= [];

function walk(
  commands:readonly EexCommand[],segment:number,branch:number,path:string,
  conditions:Array<{opcode:number;values:Array<number|{bytes:number}>}> = []
){
  for(let index=0;index<commands.length;index++){
    const command=commands[index]!;
    const commandPath=`${path}/${index}`;
    if(opcodes.has(command.opcode)){
      rows.push({
        segment,branch,path:commandPath,offset:command.offset,
        opcode:command.opcode,
        values:command.parameters.map(parameter=>
          parameter.value instanceof Uint8Array
            ?{bytes:parameter.value.length}
            :parameter.value
        ),conditions
      });
    }
    if(command.body){
      const condition=command.condition?{
        opcode:command.condition.opcode,
        values:command.condition.parameters.map(parameter=>
          parameter.value instanceof Uint8Array
            ?{bytes:parameter.value.length}
            :parameter.value
        )
      }:undefined;
      walk(command.body,segment,branch,commandPath,
        condition?[...conditions,condition]:conditions);
    }
  }
}

for(const branch of parseEexBranches(data)){
  walk(parseEexBranchProgram(data,branch).body,branch.segment,branch.branch,'');
}
console.log(JSON.stringify(rows,null,2));
