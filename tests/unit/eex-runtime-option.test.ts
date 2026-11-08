import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native EEX runtime option opcode 40',()=>{
  it('dispatches every opcode with a recovered native handler',()=>{
    const handlers=JSON.parse(readFileSync(
      'data/native/eex-handler-semantics.json','utf8'
    )) as {opcode:number;pseudocode_exists:boolean}[];
    const source=readFileSync('src/native/script/runner.ts','utf8');
    const cases=new Set(
      [...source.matchAll(/case\s+(\d+)\s*:/g)].map(match=>Number(match[1]))
    );
    const conditionOpcodes=new Set([
      3,4,5,7,19,37,38,45,46,54,55,56,60,63,64,65,66,67,94
    ]);
    const missing=handlers
      .filter(row=>row.pseudocode_exists&&!cases.has(row.opcode)
        &&!conditionOpcodes.has(row.opcode))
      .map(row=>row.opcode);
    expect(missing).toEqual([]);
  });

  it('writes tag 0x36 through the runtime-option host',async()=>{
    const host=nullEexHost();
    let value:number|undefined;
    host.setRuntimeOption=next=>{value=next;};
    const result=await runEexProgram([
      {offset:0,opcode:40,parameters:[{tag:0x36,value:7}]},
      {offset:8,opcode:0,parameters:[]}
    ],host);
    expect(result).toEqual({unsupported:[],completed:true});
    expect(value).toBe(7);
  });

  it('rejects the native 0x8000 sentinel',async()=>{
    const host=nullEexHost();
    let called=false;
    host.setRuntimeOption=()=>{called=true;};
    const result=await runEexProgram([
      {offset:0,opcode:40,parameters:[{tag:0x36,value:0x8000}]},
      {offset:8,opcode:0,parameters:[]}
    ],host);
    expect(result.unsupported).toEqual([40]);
    expect(called).toBe(false);
  });
});
