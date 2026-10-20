import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativeSelectEexBranch,parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {dialogueParameter} from '../../src/native/script/dialogue';
import {runEexProgram,type EexEventHost} from '../../src/native/script/runner';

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
    const program=parseEexBranchProgram(script,branch);
    expect(program.bodyOffset).toBe(7885);
    expect(program.bodySize).toBe(468);
    expect(program.body.map(command=>command.opcode)).toEqual([76,76,76,20,79,79,20,50,50,50,11,0]);
  });

  it('parses recursive S00 condition blocks byte-for-byte',()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===2)!;
    const program=parseEexBranchProgram(script,branch);
    expect(program.bodySize).toBe(3807);
    expect(program.body[0]).toMatchObject({opcode:1,condition:{opcode:2}});
    expect(program.body[0].body?.length).toBeGreaterThan(1);
  });

  it('parses every S00 branch with the recovered recursive format',()=>{
    const branches=parseEexBranches(script);
    const parsed=branches.map(branch=>parseEexBranchProgram(script,branch));
    expect(parsed).toHaveLength(20);
    expect(parsed.every(program=>program.body.length>0)).toBe(true);
  });

  it('decodes native GBK dialogue and speaker sections',()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===1)!;
    const dialogue=parseEexBranchProgram(script,branch).body.find(command=>command.opcode===20)!;
    expect(dialogueParameter(dialogue.parameters)[0]).toMatchObject({speakerToken:'刘备'});
    expect(dialogueParameter(dialogue.parameters)[0].text).toContain('看起来好像赶上了');
  });

  it('selects the last matching native predicate branch',()=>{
    expect(nativeSelectEexBranch([[1],[2]],2)).toEqual({selected:1,flags:[false,true]});
    expect(nativeSelectEexBranch([[1],[1]],1)).toEqual({selected:1,flags:[true,true]});
    expect(nativeSelectEexBranch([[1],[2]],3)).toEqual({selected:undefined,flags:[false,false]});
  });

  it('executes nested conditional bodies through recovered control flow',async()=>{
    const events:string[]=[];
    const host:EexEventHost={
      evaluate:condition=>condition.opcode===2,
      showActor:async id=>{events.push(`show:${id}`);},
      dialogue:async line=>{events.push(`text:${line.text}`);},
      orient:async()=>{},
      moveActor:async(id,x,y)=>{events.push(`move:${id}:${x}:${y}`);},
      setTerrain:async(x,y,variant)=>{events.push(`terrain:${x}:${y}:${variant}`);},
      actorAction:async(id,action)=>{events.push(`action:${id}:${action}`);},
      flashActor:async id=>{events.push(`flash:${id}`);},
      showMessage:async text=>{events.push(`message:${text}`);},
      beginBattleTransition:async()=>{events.push('battle');},
      setScriptFlag:(index,value)=>{events.push(`flag:${index}:${value}`);},
      wait:async ticks=>{events.push(`wait:${ticks}`);}
    };
    const result=await runEexProgram([
      {offset:0,opcode:1,parameters:[],condition:{offset:2,opcode:2,parameters:[{tag:5,value:new Uint8Array([65])}]},
        body:[{offset:5,opcode:76,parameters:[{tag:64,value:0},{tag:2,value:32},{tag:4,value:0}]},
          {offset:12,opcode:9,parameters:[{tag:4,value:2}]},
          {offset:16,opcode:33,parameters:[{tag:4,value:13},{tag:4,value:5},{tag:16,value:0},{tag:38,value:0},{tag:38,value:0}]},
          {offset:26,opcode:92,parameters:[{tag:2,value:146}]},
          {offset:30,opcode:0,parameters:[]}]},
      {offset:18,opcode:0,parameters:[]}
    ],host);
    expect(result).toEqual({unsupported:[],completed:true});
    expect(events).toEqual(['show:32','wait:2','terrain:13:5:0','flash:146']);
  });

  it('executes the full native S00 turn-two branch without stale cursor reads',async()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===2)!;
    const program=parseEexBranchProgram(script,branch);
    const flags=new Map<number,number>();
    let battle=false;
    const host:EexEventHost={
      evaluate:condition=>condition.opcode===2,
      showActor:async()=>{},
      dialogue:async()=>{},
      orient:async()=>{},
      moveActor:async()=>{},
      setTerrain:async()=>{},
      actorAction:async()=>{},
      flashActor:async()=>{},
      showMessage:async()=>{},
      beginBattleTransition:async()=>{battle=true;},
      setScriptFlag:(index,value)=>{flags.set(index,value);},
      wait:async()=>{}
    };
    const result=await runEexProgram(program.body,host);
    expect(result.completed).toBe(true);
    expect(battle).toBe(true);
    expect(flags.get(12)).toBe(1);
    expect(flags.get(13)).toBe(1);
    expect(result.unsupported).toEqual(expect.arrayContaining([21,49,77,78,90,107]));
  });
});
