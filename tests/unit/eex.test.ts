import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parseEexBranches,parseEexCommands} from '../../src/native/script/eex';
import {dialogueParameter} from '../../src/native/script/dialogue';

const script=readFileSync('public/assets/native-extracted/runtime-game/S_00.eex');

describe('native EEX container and command reader',()=>{
  it('locates all 20 S00 branches',()=>{
    const branches=parseEexBranches(script);
    expect(branches).toHaveLength(20);
    expect(branches.find(branch=>branch.segment===1&&branch.branch===1)).toMatchObject({
      payloadOffset:7846,size:507
    });
  });

  it('decodes the S00 opening command order from the binary',()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===1)!;
    const header=parseEexCommands(script,branch.payloadOffset,branch.payloadOffset+branch.size);
    const body=parseEexCommands(script,header.at(-1)!.offset+4,branch.payloadOffset+branch.size);
    expect(body.map(command=>command.opcode)).toEqual([76,76,76,20,79,79,20,50,50,50,11,0]);
  });

  it('decodes native GBK dialogue and speaker sections',()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===1)!;
    const header=parseEexCommands(script,branch.payloadOffset,branch.payloadOffset+branch.size);
    const body=parseEexCommands(script,header.at(-1)!.offset+4,branch.payloadOffset+branch.size);
    const dialogue=body.find(command=>command.opcode===20)!;
    expect(dialogueParameter(dialogue.parameters)[0]).toMatchObject({speakerToken:'刘备'});
    expect(dialogueParameter(dialogue.parameters)[0].text).toContain('看起来好像赶上了');
  });
});
