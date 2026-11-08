import {readdirSync,readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  parseEexBranchProgram,parseEexBranches,
  type EexCommand
} from '../../src/native/script/eex';
import {readFileSync as readText} from 'node:fs';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

function collectOpcode(
  command:EexCommand,result:Set<number>,
  locations:Map<number,string[]>,location:string
):void{
  result.add(command.opcode);
  const rows=locations.get(command.opcode)??[];
  if(rows.length<5)rows.push(`${location}:0x${command.offset.toString(16)}`);
  locations.set(command.opcode,rows);
  if(command.condition){
    collectOpcode(command.condition,result,locations,location);
  }
  for(const nested of command.body??[]){
    collectOpcode(nested,result,locations,location);
  }
}

function collectBodyOpcode(
  command:EexCommand,result:Set<number>
):void{
  result.add(command.opcode);
  for(const nested of command.body??[]){
    collectBodyOpcode(nested,result);
  }
}

describe('EEX opcode corpus coverage',()=>{
  it('parses every captured branch body and matches the static usage ledger',()=>{
    const parsed=JSON.parse(readFileSync(
      'docs/reverse-engineering/eex-opcode-usage.json','utf8'
    )) as {
      sourceFiles:number;
      bodies:number;
      rows:{opcode:number;occurrences:number;files:number}[];
    };
    const directory='public/assets/native-extracted/runtime-game';
    const files=readdirSync(directory)
      .filter(name=>/^[RS]_\d+\.eex$/.test(name))
      .sort();
    const opcodes=new Set<number>();
    const bodyOpcodes=new Set<number>();
    const locations=new Map<number,string[]>();
    let bodies=0;
    for(const file of files){
      const data=readFileSync(`${directory}/${file}`);
      for(const branch of parseEexBranches(data)){
        bodies++;
        const program=parseEexBranchProgram(data,branch);
        const location=`${file}:${branch.segment}/${branch.branch}`;
        for(const command of program.body){
          collectOpcode(command,opcodes,locations,location);
          collectBodyOpcode(command,bodyOpcodes);
        }
      }
    }
    const expectedUsed=parsed.rows
      .filter(row=>row.occurrences>0)
      .map(row=>row.opcode)
      .sort((a,b)=>a-b);
    const actual={
      files:files.length,
      bodies,
      opcodes:[...opcodes].filter(opcode=>opcode!==0).sort((a,b)=>a-b)
    };
    const extra=actual.opcodes.filter(opcode=>!expectedUsed.includes(opcode));
    expect(locations.get(74)).toEqual(['S_00.eex:0/0:0x23']);
    const s00=readFileSync(`${directory}/S_00.eex`);
    const branch=parseEexBranches(s00).find(
      row=>row.segment===0&&row.branch===0
    )!;
    const partyCommand=parseEexBranchProgram(s00,branch).body.find(
      command=>command.opcode===74
    )!;
    expect(partyCommand.parameters.map(parameter=>parameter.value)).toEqual([
      1,65535,65535,65535,65535,65535,
      65535,65535,65535,65535,65535
    ]);
    // 0x413D13 case 3 is reached from this exact S_00 branch command. It is
    // the first battlefield transition; selecting S_00.EEX and completing
    // R_00 are earlier campaign states and must not establish map mode 3.
    const sceneCommand=parseEexBranchProgram(s00,branch).body.find(
      command=>command.opcode===39
    )!;
    expect(sceneCommand.offset).toBe(0x1800);
    expect(sceneCommand.parameters.map(parameter=>parameter.value)).toEqual([
      3,65535,65535,65535,0
    ]);
    expect(actual,JSON.stringify(Object.fromEntries(
      extra.map(opcode=>[opcode,locations.get(opcode)])
    ))).toEqual({
      files:parsed.sourceFiles,
      bodies:parsed.bodies,
      opcodes:expectedUsed
    });
    expect(parsed.rows.filter(row=>row.occurrences===0)
      .map(row=>row.opcode)).toEqual([
        0,4,7,12,40,45,46,56,60,64,66,67,82,86,87,94
      ]);

    const runner=readText('src/native/script/runner.ts','utf8');
    const dispatched=new Set(
      [...runner.matchAll(/case\s+(\d+)\s*:/g)].map(match=>Number(match[1]))
    );
    expect([...bodyOpcodes].filter(opcode=>
      opcode!==0&&opcode!==1&&!dispatched.has(opcode)
    )).toEqual([]);
  });

  it('executes every branch body on both predicate paths without an unsupported action',async()=>{
    const directory='public/assets/native-extracted/runtime-game';
    const files=readdirSync(directory)
      .filter(name=>/^[RS]_\d+\.eex$/.test(name))
      .sort();
    const failures:Array<{
      file:string;branch:number;predicateResult:boolean;unsupported:number[];
    }>=[];
    let bodies=0;
    let runs=0;
    for(const file of files){
      const data=readFileSync(`${directory}/${file}`);
      for(const branch of parseEexBranches(data)){
        bodies++;
        const program=parseEexBranchProgram(data,branch);
        for(const predicateResult of [true,false]){
          const result=await runEexProgram(program.body,{
            ...nullEexHost(),evaluate:()=>predicateResult
          });
          runs++;
          if(result.unsupported.length){
            failures.push({
              file,branch:branch.branch,predicateResult,
              unsupported:result.unsupported
            });
          }
        }
      }
    }
    expect(bodies).toBe(2320);
    expect(runs).toBe(4640);
    expect(failures).toEqual([]);
  });
});
