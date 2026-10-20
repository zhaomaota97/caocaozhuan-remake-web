import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativeSelectEexBranch,parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {dialogueParameter} from '../../src/native/script/dialogue';
import {nativeEexAppearance,nativeEexMoveTarget,runEexProgram,type EexEventHost} from '../../src/native/script/runner';
import {
  nativeActorEffectWrite,nativeEexAreaEffectHandler,nativeEexSingleEffectHandler,
  nativeEexBattleCleanupHandler,nativeEexBattleStateTwoHandler,
  nativeEexControlEightHandler,nativeEexControlTwoHandler,
  nativeEexDefeatStateHandler,nativeEexMapEffectHandler,nativeEexTerminateScriptHandler,
  nativeSelectAreaEffectActors,type NativeEexActor
} from '../../src/native/script/handlers';
import {nullEexHost} from '../helpers/nullEexHost';

const script=readFileSync('public/assets/native-extracted/runtime-game/S_00.eex');

describe('native EEX container and command reader',()=>{
  it('preserves the native conditional battle-state and termination returns',()=>{
    expect(nativeEexBattleStateTwoHandler(false)).toEqual({status:1});
    expect(nativeEexBattleStateTwoHandler(true)).toEqual({status:1,state:2});
    expect(nativeEexDefeatStateHandler(false)).toEqual({status:1});
    expect(nativeEexDefeatStateHandler(true)).toEqual({status:1,state:3});
    expect(nativeEexBattleCleanupHandler(false)).toEqual({status:1,cleanup:false});
    expect(nativeEexBattleCleanupHandler(true)).toEqual({status:1,cleanup:true});
    expect(nativeEexTerminateScriptHandler()).toBe(7);
    expect(nativeEexControlEightHandler()).toBe(8);
    expect(nativeEexControlTwoHandler()).toBe(2);
  });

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
      actorIdAtSlot:slot=>slot+100,
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async id=>{events.push(`show:${id}`);},
      showActorByIndex:async index=>{events.push(`show-index:${index}`);},
      showBattleText:async(_anchor,speaker,text)=>{events.push(`battle-text:${speaker}:${text}`);},
      applyEffect:()=>{},actorEffect:async()=>{},resetBattlefield:async()=>{},
      prepareMcall:async()=>{},playPreparedMcall:async()=>{},
      setMusic:async()=>{},healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
      setBattleState:()=>{},grantItem:()=>{},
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

  it('preserves opcode 76 primary-table appearance semantics',async()=>{
    expect(nativeEexAppearance(0,32,true)).toEqual({kind:'actor-id',value:32});
    expect(nativeEexAppearance(1,3,true)).toEqual({kind:'actor-index',value:3});
    expect(nativeEexAppearance(1,65535,true)).toEqual({kind:'none',value:0});
    expect(nativeEexAppearance(0,32,false)).toEqual({kind:'none',value:0});

    const events:string[]=[];
    const host:EexEventHost={
      evaluate:()=>true,
      actorIdAtSlot:slot=>slot+100,
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async id=>{events.push(`id:${id}`);},
      showActorByIndex:async index=>{events.push(`slot:${index}`);},
      showBattleText:async()=>{},applyEffect:()=>{},actorEffect:async()=>{},
      resetBattlefield:async()=>{},prepareMcall:async()=>{},playPreparedMcall:async()=>{},
      setMusic:async()=>{},healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
      setBattleState:()=>{},grantItem:()=>{},
      dialogue:async()=>{},orient:async()=>{},moveActor:async()=>{},setTerrain:async()=>{},
      actorAction:async()=>{},flashActor:async()=>{},showMessage:async()=>{},
      beginBattleTransition:async()=>{},setScriptFlag:()=>{},wait:async()=>{}
    };
    await runEexProgram([
      {offset:0,opcode:76,parameters:[{tag:64,value:1},{tag:2,value:3},{tag:4,value:0}]},
      {offset:10,opcode:76,parameters:[{tag:64,value:1},{tag:2,value:65535},{tag:4,value:0}]},
      {offset:20,opcode:0,parameters:[]}
    ],host);
    expect(events).toEqual(['slot:3']);
  });

  it('resolves opcode 50 battle-slot targets through the native branch',()=>{
    const ids=[11,12,13];
    expect(nativeEexMoveTarget(0,42,0,true,ids)).toEqual({kind:'actor-id',actorId:42});
    expect(nativeEexMoveTarget(0xffff,42,0,true,ids)).toEqual({kind:'actor-id',actorId:42});
    expect(nativeEexMoveTarget(1,0,2,true,ids)).toEqual({kind:'actor-id',actorId:13,slot:2});
    expect(nativeEexMoveTarget(1,0,15,true,ids)).toEqual({kind:'none',actorId:0});
    expect(nativeEexMoveTarget(2,2,0,true,ids)).toEqual({kind:'none',actorId:0});
  });

  it('treats a native opcode-50 unresolved target as a completed no-op',async()=>{
    const host:EexEventHost={
      evaluate:()=>true,actorIdAtSlot:()=>undefined,actorsForEex:()=>[],
      currentActorSlot:()=>0,mapSize:()=>({width:20,height:20}),
      showActor:async()=>{},showActorByIndex:async()=>{},showBattleText:async()=>{},
      applyEffect:()=>{},actorEffect:async()=>{},resetBattlefield:async()=>{},
      prepareMcall:async()=>{},playPreparedMcall:async()=>{},setMusic:async()=>{},
      healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
      setBattleState:()=>{},grantItem:()=>{},dialogue:async()=>{},orient:async()=>{},
      moveActor:async()=>{throw new Error('unresolved target must not move');},
      setTerrain:async()=>{},actorAction:async()=>{},flashActor:async()=>{},
      showMessage:async()=>{},beginBattleTransition:async()=>{},setScriptFlag:()=>{},
      wait:async()=>{}
    };
    const result=await runEexProgram([
      {offset:0,opcode:50,parameters:[
        {tag:64,value:1},{tag:2,value:0},{tag:4,value:2},
        {tag:4,value:10},{tag:4,value:11},{tag:43,value:3}
      ]},
      {offset:20,opcode:0,parameters:[]}
    ],host);
    expect(result).toEqual({unsupported:[],completed:true});
  });

  it('walks opcode 77/78 status targets in native order and writes status fields',()=>{
    const actors:NativeEexActor[]=[
      {slot:1,unitId:10,x:1,y:1,direction:2,statusFlags:0,nativeModifiers:[0,0,0,0,0,0]},
      {slot:2,unitId:11,x:2,y:1,direction:0,statusFlags:0,nativeModifiers:[0,0,0,0,0,0]},
      {slot:3,unitId:12,x:1,y:2,direction:3,statusFlags:0,nativeModifiers:[0,0,0,0,0,0]}
    ];
    expect(nativeSelectAreaEffectActors(actors,{
      left:0,top:0,right:19,bottom:19,directionFilter:5,effectKind:6,value:8
    },20,20).map(actor=>actor.unitId)).toEqual([10,12]);
    expect(nativeActorEffectWrite(actors[0],6,8)).toEqual({
      statusFlags:8,nativeModifiers:[0,0,0,0,0,0]
    });
    expect(nativeActorEffectWrite({...actors[0],statusFlags:8},6,0x88).statusFlags).toBe(0);

    expect(nativeEexAreaEffectHandler(
      2,65535,0,0,0,19,19,5,65535,65535,8,0,0,true,[],0
    )).toEqual({
      kind:'area',request:{left:0,top:0,right:19,bottom:19,directionFilter:5,effectKind:6,value:8}
    });
    expect(nativeEexAreaEffectHandler(
      1,65535,2,0,0,0,0,65535,65535,65535,8,0,0,true,[],0
    )).toEqual({kind:'noop'});
    expect(nativeEexSingleEffectHandler(
      65535,480,0,0,0,0,65535,1,65535,0,0,true,[]
    )).toEqual({kind:'single',actorId:480,effectKind:1,value:65535});
  });

  it('executes every native opcode-77 effect in parameter order',()=>{
    expect(nativeEexAreaEffectHandler(
      2,65535,0,0,0,27,27,0,1,0,0xffff,0,0,true,[],0
    )).toEqual({
      kind:'area',
      request:{
        left:0,top:0,right:27,bottom:27,directionFilter:0,
        effectKind:0,value:1
      }
    });
    expect(nativeEexAreaEffectHandler(
      2,65535,0,0,0,27,27,0xffff,1,1,2,3,4,true,[],0
    )).toEqual({
      kind:'effects',
      effects:[
        {kind:'area',request:{
          left:0,top:0,right:27,bottom:27,directionFilter:6,
          effectKind:3,value:1
        }},
        {kind:'area',request:{
          left:0,top:0,right:27,bottom:27,directionFilter:6,
          effectKind:6,value:2
        }},
        {kind:'area',request:{
          left:0,top:0,right:27,bottom:27,directionFilter:6,
          effectKind:7,value:3
        }},
        {kind:'area',request:{
          left:0,top:0,right:27,bottom:27,directionFilter:6,
          effectKind:8,value:4
        }}
      ]
    });
  });

  it('preserves opcode 107 MCALL prepare and replay branches',()=>{
    expect(nativeEexMapEffectHandler(10,8,105,0)).toEqual({kind:'prepare-mcall',index:5});
    expect(nativeEexMapEffectHandler(10,8,109,1)).toEqual({
      kind:'play-mcall',x:10,y:8,focus:true
    });
    expect(nativeEexMapEffectHandler(10,8,99,0)).toEqual({kind:'none'});
  });

  it('executes the full native S00 turn-two branch without stale cursor reads',async()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===2)!;
    const program=parseEexBranchProgram(script,branch);
    const flags=new Map<number,number>();
    let battle=false;
    const host:EexEventHost={
      evaluate:condition=>condition.opcode===2,
      actorIdAtSlot:slot=>slot,
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async()=>{},
      showActorByIndex:async()=>{},
      showBattleText:async()=>{},applyEffect:()=>{},actorEffect:async()=>{},
      resetBattlefield:async()=>{},prepareMcall:async()=>{},playPreparedMcall:async()=>{},
      setMusic:async()=>{},healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
      setBattleState:()=>{},grantItem:()=>{},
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
    expect(result.unsupported).toEqual([]);
  });

  it('executes the complete S00 victory branch through reward and end handlers',async()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===9)!;
    const program=parseEexBranchProgram(script,branch);
    const flags=new Map<number,number>();
    let money=0,ended=false;
    const host:EexEventHost={
      evaluate:condition=>condition.opcode===2,
      actorIdAtSlot:slot=>slot,
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async()=>{},showActorByIndex:async()=>{},showBattleText:async()=>{},
      applyEffect:()=>{},actorEffect:async()=>{},resetBattlefield:async()=>{},
      prepareMcall:async()=>{},playPreparedMcall:async()=>{},setMusic:async()=>{},
      healAll:()=>{},applyVictoryReward:reward=>{money+=reward.amount;},finishBattle:async()=>{ended=true;},
      setBattleState:()=>{},
      grantItem:()=>{},
      dialogue:async()=>{},orient:async()=>{},moveActor:async()=>{},setTerrain:async()=>{},
      actorAction:async()=>{},flashActor:async()=>{},showMessage:async()=>{},
      beginBattleTransition:async()=>{},setScriptFlag:(index,value)=>{flags.set(index,value);},wait:async()=>{}
    };
    const result=await runEexProgram(program.body,host);
    expect(result).toEqual({unsupported:[],completed:true,status:7});
    expect(money).toBe(800);
    expect(ended).toBe(true);
    expect([flags.get(0),flags.get(100),flags.get(600)]).toEqual([1,1,1]);
  });

  it('executes the S00 defeat branch with battle-state writeback',async()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===17)!;
    const program=parseEexBranchProgram(script,branch);
    const flags=new Map<number,number>();
    const messages:string[]=[];
    let battleState=0,ended=false;
    const host:EexEventHost={
      evaluate:condition=>condition.opcode===2,
      actorIdAtSlot:slot=>slot,
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async()=>{},showActorByIndex:async()=>{},showBattleText:async()=>{},
      applyEffect:()=>{},actorEffect:async()=>{},resetBattlefield:async()=>{},
      prepareMcall:async()=>{},playPreparedMcall:async()=>{},setMusic:async()=>{},
      healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{ended=true;},
      setBattleState:state=>{battleState=state;},
      grantItem:()=>{},
      dialogue:async()=>{},orient:async()=>{},moveActor:async()=>{},setTerrain:async()=>{},
      actorAction:async()=>{},flashActor:async()=>{},showMessage:async text=>{messages.push(text);},
      beginBattleTransition:async()=>{},setScriptFlag:(index,value)=>{flags.set(index,value);},wait:async()=>{}
    };
    const result=await runEexProgram(program.body,host);
    expect(result).toEqual({unsupported:[],completed:true,status:7});
    expect(battleState).toBe(3);
    expect(ended).toBe(true);
    expect(flags.get(1)).toBe(1);
    expect(messages[0]).toContain('曹操败在黄巾军手下');
  });

  it('stops and propagates native interpreter control statuses',async()=>{
    const events:string[]=[];
    const host:EexEventHost={
      ...nullEexHost(),
      wait:async ticks=>{events.push(`wait:${ticks}`);}
    };
    expect(await runEexProgram([
      {offset:0,opcode:12,parameters:[]},
      {offset:2,opcode:9,parameters:[{tag:4,value:5}]},
      {offset:6,opcode:0,parameters:[]}
    ],host)).toEqual({unsupported:[],completed:true,status:8});
    expect(events).toEqual([]);

    expect(await runEexProgram([
      {offset:0,opcode:1,parameters:[],condition:{offset:2,opcode:2,parameters:[]},
        body:[{offset:4,opcode:30,parameters:[]},{offset:6,opcode:0,parameters:[]}]},
      {offset:8,opcode:9,parameters:[{tag:4,value:5}]},
      {offset:12,opcode:0,parameters:[]}
    ],host)).toEqual({unsupported:[],completed:true,status:2});
    expect(events).toEqual([]);
  });
});
