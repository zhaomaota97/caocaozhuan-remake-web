import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {selectEexBranchModel,parseEexBranchProgram,parseEexBranches} from '../../src/native/script/eex';
import {dialogueParameter} from '../../src/native/script/dialogue';
import {nativeEexAppearance,nativeEexMoveTarget,runEexProgram,type EexEventHost} from '../../src/native/script/runner';
import {
  nativeActorEffectWrite,nativeEexAreaEffectHandler,nativeEexScenarioPresentationHandler,
  nativeEexBattleCleanupHandler,nativeEexBattleStateTwoHandler,
  nativeEexControlEightHandler,nativeEexControlTwoHandler,
  nativeEexDefeatStateHandler,nativeEexMapEffectHandler,nativeEexTerminateScriptHandler,
  nativeEexHealAllHandler,nativeSelectAreaEffectActors,type NativeEexActor
} from '../../src/native/script/handlers';
import {nullEexHost} from '../helpers/nullEexHost';

const script=readFileSync('public/assets/native-extracted/runtime-game/S_00.eex');

describe('native EEX opcode 81 restore-all',()=>{
  it('restores only live status-class-2 actors in native order',()=>{
    const active={bytes:new Uint8Array(0x24)};
    const inactive={bytes:new Uint8Array(0x24)};
    active.bytes[0x0c]=2;
    active.bytes[0x0d]=6;
    active.bytes[0x1e]=0x1e;
    new DataView(active.bytes.buffer).setUint32(0x10,0,true);
    inactive.bytes[0x0c]=3;
    inactive.bytes[0x0d]=6;
    inactive.bytes[0x1e]=0x1e;
    new DataView(inactive.bytes.buffer).setUint32(0x10,42,true);
    const calls:string[]=[];
    expect(nativeEexHealAllHandler({
      actor:slot=>slot===0?active:inactive,
      maximumHp:()=>100,
      call:(address,...args)=>{
        calls.push(`${address}:${args.join(',')}`);
        return 0;
      }
    })).toBe(true);
    expect(new DataView(active.bytes.buffer).getUint32(0x10,true)).toBe(100);
    expect([active.bytes[0x0d],active.bytes[0x1e]]).toEqual([0,0]);
    expect(new DataView(inactive.bytes.buffer).getUint32(0x10,true)).toBe(42);
    expect([inactive.bytes[0x0d],inactive.bytes[0x1e]]).toEqual([6,0x1e]);
    expect(calls).toEqual(['453b13:4932176','44a88a:4930824']);
  });
});

describe('native EEX container and command reader',()=>{
  it('routes opcode 15 scene options through the native writer and reset',async()=>{
    const options:number[]=[];
    const result=await runEexProgram([
      {offset:0,opcode:15,parameters:[{tag:0x12,value:1}]},
      {offset:3,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      applySceneOptionCommand:value=>{
        options.push(value);
        return true;
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(options).toEqual([1]);
  });

  it('routes opcode 47 to the native presentation-table clear host',async()=>{
    const events:string[]=[];
    const result=await runEexProgram([
      {offset:0,opcode:47,parameters:[]},
      {offset:2,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      clearPresentation:()=>events.push('clear'),
      flushPresentation:()=>events.push('flush')
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(events).toEqual(['clear','flush']);
  });

  it('routes opcode 43 to native story-portrait dismissal',async()=>{
    const events:number[]=[];
    const result=await runEexProgram([
      {offset:0,opcode:43,parameters:[{tag:2,value:32}]},
      {offset:4,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      dismissStoryActor:async unitId=>{
        events.push(unitId);
        return true;
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(events).toEqual([32]);
  });

  it('routes opcode 48 through native 0x42909D outside mode 3',async()=>{
    const spawned:number[][]=[];
    const result=await runEexProgram([
      {
        offset:0,opcode:48,parameters:[
          {tag:2,value:18},{tag:4,value:33},{tag:4,value:34},
          {tag:0x2b,value:3},{tag:0x0d,value:17}
        ]
      },
      {offset:8,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>false,
      spawnMapEffect:async(...values)=>{
        spawned.push(values);
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(spawned).toEqual([[18,33,34,0,3,17]]);
  });

  it('routes opcode 48 to 0x4570EE in runtime mode 3',async()=>{
    const scenes:number[][]=[];
    const spawned:number[][]=[];
    const result=await runEexProgram([
      {
        offset:0,opcode:48,parameters:[
          {tag:2,value:18},{tag:4,value:33},{tag:4,value:34},
          {tag:0x2b,value:3},{tag:0x0d,value:17}
        ]
      },
      {offset:8,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>true,
      applyMapSceneCommand:command=>{
        scenes.push([
          command.mode,command.x,command.y,command.first,command.second
        ]);
        return true;
      },
      spawnMapEffect:async(...values)=>{
        spawned.push(values);
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(scenes).toEqual([[18,33,34,3,17]]);
    expect(spawned).toEqual([]);
  });

  it('routes opcode 49 to 0x428B22 outside mode 3',async()=>{
    const cleared:number[]=[];
    const retired:number[][]=[];
    const command={
      offset:0,opcode:49,parameters:[
        {tag:2,value:0xffff},{tag:2,value:0xb5},
        {tag:4,value:0},{tag:4,value:0},{tag:4,value:0},
        {tag:4,value:0},{tag:3,value:0xffff}
      ]
    };
    const story=await runEexProgram([command,{offset:8,opcode:0,parameters:[]}],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>false,
      clearMapEffect:identity=>{
        cleared.push(identity);
        return true;
      },
      retireUnit:async(...values)=>{retired.push(values);}
    });
    expect(story).toEqual({unsupported:[],completed:true});
    expect(cleared).toEqual([0x10b5]);
    expect(retired).toEqual([]);

    const battle=await runEexProgram([command,{offset:8,opcode:0,parameters:[]}],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>true,
      clearMapEffect:identity=>{
        cleared.push(identity);
        return true;
      },
      retireUnit:async(...values)=>{retired.push(values);}
    });
    expect(battle).toEqual({unsupported:[],completed:true});
    expect(cleared).toEqual([0x10b5]);
    expect(retired).toEqual([[0xb5,1,0]]);
  });

  it('uses the live runtime mode for opcode 57 target resolution',async()=>{
    const command={
      offset:0,opcode:57,parameters:[
        {tag:2,value:0x400},{tag:4,value:3}
      ]
    };
    const storyCalls:Array<[number,number,boolean]>=[];
    const story=await runEexProgram([command,{offset:8,opcode:0,parameters:[]}],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>false,
      actorIdAtSlot:()=>42,
      currentActorSlot:()=>4,
      applyLevelGrowthCommand:(...values)=>{
        storyCalls.push(values);
        return true;
      }
    });
    expect(story).toEqual({unsupported:[],completed:true});
    expect(storyCalls).toEqual([[0x400,3,false]]);

    const battleCalls:Array<[number,number,boolean]>=[];
    const battle=await runEexProgram([command,{offset:8,opcode:0,parameters:[]}],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>true,
      actorIdAtSlot:()=>42,
      currentActorSlot:()=>4,
      applyLevelGrowthCommand:(...values)=>{
        battleCalls.push(values);
        return true;
      }
    });
    expect(battle).toEqual({unsupported:[],completed:true});
    expect(battleCalls).toEqual([[42,3,true]]);
  });

  it('preserves the native conditional battle-state and termination returns',()=>{
    expect(nativeEexBattleStateTwoHandler(false)).toEqual({status:1});
    expect(nativeEexBattleStateTwoHandler(true)).toEqual({status:1,state:2});
    expect(nativeEexDefeatStateHandler(false)).toEqual({status:1});
    expect(nativeEexDefeatStateHandler(true)).toEqual({status:1,state:3});
    expect(nativeEexBattleCleanupHandler(false)).toEqual({status:1,cleanup:false});
    expect(nativeEexBattleCleanupHandler(true)).toEqual({status:1,cleanup:true});
    expect(nativeEexTerminateScriptHandler(
      {bytes:new Uint8Array(0x20)}, {bytes:Uint8Array.of(2)},()=>{}
    )).toBe(7);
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
    expect(selectEexBranchModel([[1],[2]],2)).toEqual({selected:1,flags:[false,true]});
    expect(selectEexBranchModel([[1],[1]],1)).toEqual({selected:1,flags:[true,true]});
    expect(selectEexBranchModel([[1],[2]],3)).toEqual({selected:undefined,flags:[false,false]});
  });

  it('executes nested conditional bodies through recovered control flow',async()=>{
    const events:string[]=[];
    const host:EexEventHost={
      runtimeModeIsThree:()=>true,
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
    expect(events).toEqual(['show:32','wait:4','terrain:13:5:0','flash:146']);
  });

  it('routes opcodes 23 and 24 to the native header surfaces',async()=>{
    const events:string[]=[];
    const host:EexEventHost={
      ...nullEexHost(),
      showMessage:async text=>{events.push(`message:${text}`);},
      setStoryHeaderText:(surface,text)=>events.push(
        `header:${surface}:${text}`
      ),
      flushPresentation:()=>events.push('flush')
    };
    const result=await runEexProgram([
      {
        offset:0,opcode:23,
        parameters:[{tag:5,value:Uint8Array.of(0x4c,0x4f,0x43)}]
      },
      {
        offset:8,opcode:24,
        parameters:[{tag:5,value:Uint8Array.of(0x54,0x49,0x54,0x4c,0x45)}]
      },
      {offset:16,opcode:0,parameters:[]}
    ],host);
    expect(result).toEqual({unsupported:[],completed:true});
    expect(events).toEqual([
      'header:turn:LOC','flush','header:map:TITLE','flush'
    ]);
  });

  it('preserves opcode 76 primary-table appearance semantics',async()=>{
    expect(nativeEexAppearance(0,32,65535,true))
      .toEqual({kind:'actor-id',value:32});
    expect(nativeEexAppearance(1,65535,3,true))
      .toEqual({kind:'actor-index',value:3});
    expect(nativeEexAppearance(1,3,65535,true))
      .toEqual({kind:'none',value:0});
    const appearanceRecord={bytes:Uint8Array.from([
      0,0,0,0,12,8,0,0,8,0,0,0
    ])};
    const appearance=nativeEexAppearance(1,65535,3,true,{
      statusClassAtSlot:()=>1,recordAtSlot:()=>appearanceRecord
    });
    expect(appearance).toMatchObject({
      kind:'actor-index',value:3,
      modeOne:{x:12,y:8,presentationFlag:8}
    });
    expect(appearance.modeOne?.calls.map(call=>call.address)).toEqual([
      '442b03','47467a','45503f','43fcc9','44a88a','403340','42c4e0'
    ]);
    expect(appearance.modeOne?.calls[5]).toEqual({
      address:'403340',timerAddress:0x004b1b18,ticks:4,waitTicks:4
    });
    expect(()=>nativeEexAppearance(1,65535,3,true,{
      statusClassAtSlot:()=>1,
      recordAtSlot:()=>({bytes:new Uint8Array(8)})
    })).toThrow(RangeError);
    expect(nativeEexAppearance(1,65535,3,true,{
      statusClassAtSlot:()=>2,recordAtSlot:()=>appearanceRecord
    })).toEqual({kind:'none',value:0});
    expect(nativeEexAppearance(0,32,0,false))
      .toEqual({kind:'none',value:0});
    let predicateRead=false;
    expect(nativeEexAppearance(0x8000,32,0,()=>{
      predicateRead=true;return true;
    }))
      .toEqual({kind:'none',value:0,status:5});
    expect(predicateRead).toBe(false);
    expect(nativeEexAppearance(0,0x8000,0,true))
      .toEqual({kind:'none',value:0,status:5});
    expect(nativeEexAppearance(1,3,0x80000000,true))
      .toEqual({kind:'none',value:0,status:5});

    const events:string[]=[];
    const host:EexEventHost={
      runtimeModeIsThree:()=>true,
      evaluate:()=>true,
      actorIdAtSlot:slot=>slot+100,
      actorStatusClassAtSlot:slot=>slot===3?1:2,
      actorSetupRecords:()=>Array.from({length:15},(_,slot)=>({
        bytes:Uint8Array.from([
          0,0,0,0,10+slot,6,0,0,8,0,0,0
        ])
      })),
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async id=>{events.push(`id:${id}`);},
      showActorByIndex:async(index,placement)=>{
        events.push(`slot:${index}:${placement?.x}:${placement?.y}:${placement?.presentationFlag}`);
      },
      showBattleText:async()=>{},applyEffect:()=>{},actorEffect:async()=>{},
      resetBattlefield:async()=>{},prepareMcall:async()=>{},playPreparedMcall:async()=>{},
      setMusic:async()=>{},healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
      setBattleState:()=>{},grantItem:()=>{},
      dialogue:async()=>{},orient:async()=>{},moveActor:async()=>{},setTerrain:async()=>{},
      actorAction:async()=>{},flashActor:async()=>{},showMessage:async()=>{},
      beginBattleTransition:async()=>{},setScriptFlag:()=>{},wait:async()=>{}
    };
    await runEexProgram([
      {offset:0,opcode:76,parameters:[{tag:64,value:1},{tag:2,value:65535},{tag:4,value:3}]},
      {offset:10,opcode:76,parameters:[{tag:64,value:1},{tag:2,value:65535},{tag:4,value:65535}]},
      {offset:20,opcode:0,parameters:[]}
    ],host);
    expect(events).toEqual(['slot:3:13:6:8']);
  });

  it('reads opcode 76 by native tags and preserves absent-parameter sentinels',async()=>{
    const events:string[]=[];
    const host:EexEventHost={
      ...nullEexHost(),
      runtimeModeIsThree:()=>true,
      evaluate:()=>true,
      actorStatusClassAtSlot:()=>1,
      actorSetupRecords:()=>Array.from({length:15},(_,slot)=>({
        bytes:Uint8Array.from([0,0,0,0,slot,9,0,0,0,0,0,0])
      })),
      showActorByIndex:async(index,placement)=>{
        events.push(`${index}:${placement?.x}:${placement?.y}`);
      }
    };
    const reordered=await runEexProgram([
      {offset:0,opcode:76,parameters:[
        {tag:4,value:2},{tag:64,value:1},{tag:2,value:65535}
      ]},
      {offset:10,opcode:0,parameters:[]}
    ],host);
    expect(reordered).toEqual({unsupported:[],completed:true});
    expect(events).toEqual(['2:2:9']);

    const missing=await runEexProgram([
      {offset:0,opcode:76,parameters:[{tag:64,value:1}]},
      {offset:8,opcode:0,parameters:[]}
    ],host);
    expect(missing).toEqual({unsupported:[76],completed:true});
  });

  it('resolves opcode 50 battle-slot targets through the native branch',()=>{
    const ids=[11,12,13];
    const statusClass=()=>2;
    expect(nativeEexMoveTarget(
      0,42,0,33,34,2,true,0,ids,statusClass
    )).toEqual({status:1,action:{
      kind:'actor',actorId:42,x:33,y:34,direction:2
    }});
    expect(nativeEexMoveTarget(
      0xffff,42,0,33,34,2,true,0,ids,statusClass
    )).toEqual({status:1,action:{
      kind:'actor',actorId:42,x:33,y:34,direction:2
    }});
    expect(nativeEexMoveTarget(
      1,0,2,33,34,2,true,0,ids,statusClass
    )).toEqual({status:1,action:{
      kind:'actor',actorId:13,x:33,y:34,direction:2,slot:2
    }});
    expect(nativeEexMoveTarget(
      1,0,15,33,34,2,true,0,ids,statusClass
    )).toEqual({status:0,action:{kind:'none'}});
    expect(nativeEexMoveTarget(
      2,2,0,33,34,2,true,0,ids,statusClass
    )).toEqual({status:0,action:{kind:'none'}});
    expect(nativeEexMoveTarget(
      1,18,3,33,34,2,false,50,ids,statusClass
    )).toEqual({status:1,action:{
      kind:'map-effect',identity:0x1012,x:33,y:34,
      direction:2,resetScene:true
    }});
    expect(nativeEexMoveTarget(
      1,18,3,33,34,2,false,0,ids,statusClass
    )).toEqual({status:2,action:{
      kind:'map-effect',identity:0x1012,x:33,y:34,
      direction:2,resetScene:false
    }});
    expect(nativeEexMoveTarget(
      0x8000,18,3,33,34,2,true,0,ids,statusClass
    )).toEqual({status:5,action:{kind:'none'}});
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
      runtimeModeIsThree:()=>true,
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

  it('routes opcode 85 to 0x4591A1 instead of the opcode-50 move leaf',async()=>{
    const placements:number[][]=[];
    const host:EexEventHost={
      ...nullEexHost(),
      runtimeModeIsThree:()=>true,
      moveActor:async()=>{throw new Error('opcode 85 is not 0x459487');},
      placeActor:async(unitId,x,y,direction)=>{
        placements.push([unitId,x,y,direction]);
      }
    };
    const result=await runEexProgram([
      {offset:0,opcode:85,parameters:[
        {tag:64,value:0xffff},{tag:2,value:18},{tag:4,value:0},
        {tag:4,value:14},{tag:4,value:13},{tag:43,value:1}
      ]},
      {offset:32,opcode:0,parameters:[]}
    ],host);
    expect(result).toEqual({unsupported:[],completed:true});
    expect(placements).toEqual([[18,14,13,1]]);
  });

  it('routes opcode 50 map effects to the native target object path',async()=>{
    const targets:number[][]=[];
    const waits:number[]=[];
    const result=await runEexProgram([
      {
        offset:0,opcode:50,parameters:[
          {tag:0x40,value:1},{tag:2,value:18},{tag:4,value:3},
          {tag:4,value:33},{tag:4,value:34},{tag:0x2b,value:2}
        ]
      },
      {offset:10,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>false,
      applyNativeEffectTarget:async(...values)=>{
        targets.push(values);
      },
      waitMapEffectTarget:async identity=>{waits.push(identity)}
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(targets).toEqual([[0x1012,33,34,2]]);
    expect(waits).toEqual([0x1012]);
  });

  it('uses the interpreter word after opcode-50 parameters for 0x418C00',async()=>{
    const traces:Array<{offset:number;followingOpcode:number;status:number}>=[];
    const resets:number[]=[];
    const waits:number[]=[];
    const command={offset:0,opcode:50,parameters:[
      {tag:0x40,value:1},{tag:2,value:18},{tag:4,value:3},
      {tag:4,value:33},{tag:4,value:34},{tag:0x2b,value:2}
    ]};
    const result=await runEexProgram([
      command,
      {...command,offset:24},
      {offset:48,opcode:9,parameters:[{tag:4,value:3}]},
      {offset:56,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>false,
      applyNativeEffectTarget:async()=>{},
      waitMapEffectTarget:async identity=>{waits.push(identity)},
      resetSceneConfiguration:()=>{resets.push(1)},
      traceMoveTarget:(offset,_values,_runtimeModeThree,followingOpcode,move)=>{
        traces.push({offset,followingOpcode,status:move.status});
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(traces).toEqual([
      {offset:0,followingOpcode:50,status:1},
      {offset:24,followingOpcode:9,status:2}
    ]);
    expect(resets).toHaveLength(1);
    expect(waits).toEqual([0x1012]);
  });

  it('reports opcode 50 map effects without a native target host',async()=>{
    const result=await runEexProgram([
      {
        offset:0,opcode:50,parameters:[
          {tag:0x40,value:1},{tag:2,value:18},{tag:4,value:3},
          {tag:4,value:33},{tag:4,value:34},{tag:0x2b,value:2}
        ]
      },
      {offset:10,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      runtimeModeIsThree:()=>false,
      applyNativeEffectTarget:undefined
    });
    expect(result).toEqual({unsupported:[50],completed:true});
  });

  it('walks opcode 77/78 status targets in native order and writes status fields',()=>{
    const actors:NativeEexActor[]=[
      {slot:1,unitId:10,x:1,y:1,direction:2,hp:90,mp:30,statusFlags:0,nativeModifiers:[0,0,0,0,0,0]},
      {slot:2,unitId:11,x:2,y:1,direction:0,hp:90,mp:30,statusFlags:0,nativeModifiers:[0,0,0,0,0,0]},
      {slot:3,unitId:12,x:1,y:2,direction:3,hp:90,mp:30,statusFlags:0,nativeModifiers:[0,0,0,0,0,0]}
    ];
    expect(nativeSelectAreaEffectActors(actors,{
      left:0,top:0,right:19,bottom:19,directionFilter:5,effectKind:6,value:8
    },20,20).map(actor=>actor.unitId)).toEqual([10,12]);
    expect(nativeActorEffectWrite(actors[0],6,8)).toEqual({
      statusFlags:8,nativeModifiers:[0,0,0,0,0,0]
    });
    expect(nativeActorEffectWrite({...actors[0],statusFlags:8},6,0x88).statusFlags).toBe(0);
    expect(nativeActorEffectWrite(actors[0],7,80)).toMatchObject({hp:10});
    expect(nativeActorEffectWrite(actors[0],7,100)).toMatchObject({hp:1});
    expect(nativeActorEffectWrite(actors[0],8,12)).toMatchObject({mp:18});

    expect(nativeEexAreaEffectHandler(
      2,65535,0,0,0,19,19,5,65535,65535,8,0,0,true,[],0
    )).toEqual({
      status:1,
      action:{kind:'area',request:{
        left:0,top:0,right:19,bottom:19,
        directionFilter:5,effectKind:6,value:8
      }}
    });
    expect(nativeEexAreaEffectHandler(
      1,65535,2,0,0,0,0,65535,65535,65535,8,0,0,true,[],0
    )).toEqual({status:1,action:{kind:'noop'}});
    expect(nativeEexScenarioPresentationHandler(
      65535,480,0,0,0,0,1,1,65535,0,0,true
    )).toEqual({status:1,action:{kind:'single',unitId:480,mode:1,
      parameter3:65535,parameter4:0,parameter5:0}});
    expect(nativeEexScenarioPresentationHandler(
      65535,480,0,0,0,0,3,1,65535,0,0,true
    )).toEqual({status:1,action:{kind:'single',unitId:480,mode:1,
      parameter3:65535,parameter4:0,parameter5:0}});
    const bySelectionClass:NativeEexActor[]=[
      {...actors[0],direction:0,selectionClass:2},
      {...actors[1],direction:2,selectionClass:1}
    ];
    expect(nativeSelectAreaEffectActors(bySelectionClass,{
      left:0,top:0,right:19,bottom:19,
      directionFilter:2,effectKind:6,value:8
    },20,20).map(actor=>actor.unitId)).toEqual([10]);
    const occupancy=Uint8Array.from({length:400},()=>0xff);
    occupancy[1*20+1]=2;
    expect(nativeSelectAreaEffectActors(actors,{
      left:1,top:1,right:1,bottom:1,
      directionFilter:6,effectKind:6,value:8
    },20,20,occupancy).map(actor=>actor.unitId)).toEqual([11]);
    const emptyOccupancy=Uint8Array.from({length:400},()=>0xff);
    expect(nativeSelectAreaEffectActors(actors,{
      left:1,top:1,right:1,bottom:1,
      directionFilter:6,effectKind:6,value:8
    },20,20,emptyOccupancy)).toEqual([]);
    emptyOccupancy[1*20+1]=0x80;
    expect(nativeSelectAreaEffectActors(actors,{
      left:1,top:1,right:1,bottom:1,
      directionFilter:6,effectKind:6,value:8
    },20,20,emptyOccupancy)).toEqual([]);
  });

  it('executes every native opcode-77 effect in parameter order',()=>{
    expect(nativeEexAreaEffectHandler(
      2,65535,0,0,0,27,27,0,1,0,0xffff,0,0,true,[],0
    )).toEqual({
      status:1,
      action:{kind:'area',request:{
        left:0,top:0,right:27,bottom:27,directionFilter:0,
        effectKind:1,value:0
      }}
    });
    expect(nativeEexAreaEffectHandler(
      2,65535,0,0,0,27,27,0xffff,1,1,2,3,4,true,[],0
    )).toEqual({
      status:1,
      action:{kind:'effects',effects:[
        {kind:'area',request:{
          left:0,top:0,right:27,bottom:27,directionFilter:6,
          effectKind:1,value:3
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
      ]}
    });
    expect(nativeEexAreaEffectHandler(
      2,0x8000,0,0,0,27,27,0,1,0,0xffff,0,0,true,[],0
    )).toEqual({status:5,action:{kind:'none'}});
  });

  it('preserves opcode 107 MCALL prepare and replay branches',()=>{
    expect(nativeEexMapEffectHandler(10,8,105,0)).toEqual({kind:'prepare-mcall',index:5});
    expect(nativeEexMapEffectHandler(10,8,109,1)).toEqual({
      kind:'play-mcall',x:10,y:8,focus:true
    });
    expect(nativeEexMapEffectHandler(10,8,99,0)).toEqual({kind:'none'});
  });

  it('stops the S00 battle branch at the native scene transition',async()=>{
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===2)!;
    const program=parseEexBranchProgram(script,branch);
    const flags=new Map<number,number>();
    let battle=false;
    const host:EexEventHost={
      runtimeModeIsThree:()=>true,
      evaluate:condition=>condition.opcode===2,
      actorIdAtSlot:slot=>slot,
      actorStatusClassAtSlot:()=>1,
      actorSetupRecords:()=>Array.from({length:15},()=>({
        bytes:Uint8Array.from([0,0,0,0,1,1,0,0,0,0,0,0])
      })),
      actorsForEex:()=>[],
      currentActorSlot:()=>0,
      mapSize:()=>({width:20,height:20}),
      showActor:async()=>{},
      showActorByIndex:async()=>{},
      applyScenarioPresentation:()=>true,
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
    // 0x41590D returns to the scene dispatcher at opcode 16. The following
    // flag write belongs to the completed battlefield and is not replayed
    // against the newly initialized session.
    expect(flags.get(13)).toBeUndefined();
    expect(result).toEqual({unsupported:[],completed:true,status:16});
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
      runtimeModeIsThree:()=>true,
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

    expect(await runEexProgram([
      {offset:0,opcode:30,parameters:[]},
      {offset:2,opcode:9,parameters:[{tag:4,value:5}]},
      {offset:6,opcode:0,parameters:[]}
    ],host)).toEqual({
      unsupported:[],completed:true,status:2,nextIndex:1
    });
    expect(events).toEqual([]);

    expect(await runEexProgram([
      {offset:0,opcode:30,parameters:[]},
      {offset:2,opcode:9,parameters:[{tag:4,value:5}]},
      {offset:6,opcode:0,parameters:[]}
    ],host,{continueAfterStatusTwo:true})).toEqual({
      unsupported:[],completed:true
    });
    expect(events).toEqual(['wait:10']);

    let scriptMode:number|undefined;
    expect(await runEexProgram([
      {offset:0,opcode:8,parameters:[{tag:4,value:0x8000}]},
      {offset:4,opcode:0,parameters:[]}
    ],{
      ...host,
      setScriptMode:value=>{scriptMode=value;}
    })).toEqual({unsupported:[8],completed:true});
    expect(scriptMode).toBeUndefined();

    let duelCommands=0;
    expect(await runEexProgram([
      {offset:0,opcode:96,parameters:[{tag:4,value:0x8000}]},
      {offset:4,opcode:98,parameters:[{tag:4,value:0x8000}]},
      {offset:8,opcode:99,parameters:[{tag:4,value:0x8000}]},
      {offset:12,opcode:100,parameters:[{tag:4,value:0x8000}]},
      {offset:16,opcode:101,parameters:[{tag:4,value:0x8000}]},
      {offset:20,opcode:102,parameters:[{tag:4,value:0x8000}]},
      {offset:24,opcode:104,parameters:[{tag:4,value:0x8000}]},
      {offset:28,opcode:0,parameters:[]}
    ],{
      ...host,
      duelCommand:async()=>{duelCommands++;}
    })).toEqual({
      unsupported:[96,98,99,100,101,102,104],completed:true
    });
    expect(duelCommands).toBe(0);

    const sentinel=0x8000;
    expect(await runEexProgram([
      {offset:0,opcode:6,parameters:[{tag:4,value:sentinel}]},
      {offset:4,opcode:9,parameters:[{tag:4,value:0x80000000}]},
      {offset:8,opcode:11,parameters:[{tag:4,value:0x80000000}]},
      {offset:12,opcode:22,parameters:[{tag:4,value:0x80000000}]},
      {offset:16,opcode:26,parameters:[{tag:5,value:0x80000000}]},
      {offset:20,opcode:27,parameters:[{tag:4,value:sentinel}]},
      {offset:24,opcode:31,parameters:[{tag:4,value:0x80000000}]},
      {offset:28,opcode:33,parameters:[{tag:4,value:0x80000000}]},
      {offset:32,opcode:34,parameters:[{tag:4,value:sentinel}]},
      {offset:36,opcode:36,parameters:[{tag:4,value:sentinel}]},
      {offset:40,opcode:43,parameters:[{tag:4,value:sentinel}]},
      {offset:44,opcode:44,parameters:[{tag:4,value:0x80000000}]},
      {offset:48,opcode:48,parameters:[{tag:4,value:sentinel}]},
      {offset:52,opcode:53,parameters:[{tag:4,value:sentinel}]},
      {offset:56,opcode:105,parameters:[{tag:4,value:0x80000000}]},
      {offset:60,opcode:59,parameters:[{tag:4,value:sentinel}]},
      {offset:64,opcode:62,parameters:[{tag:4,value:sentinel}]},
      {offset:68,opcode:80,parameters:[{tag:4,value:sentinel}]},
      {offset:72,opcode:82,parameters:[{tag:4,value:sentinel}]},
      {offset:76,opcode:85,parameters:[{tag:4,value:sentinel}]},
      {offset:80,opcode:86,parameters:[{tag:4,value:sentinel}]},
      {offset:84,opcode:87,parameters:[{tag:4,value:sentinel}]},
      {offset:88,opcode:92,parameters:[{tag:4,value:sentinel}]},
      {offset:92,opcode:103,parameters:[{tag:4,value:sentinel}]},
      {offset:96,opcode:76,parameters:[{tag:4,value:sentinel}]},
      {offset:100,opcode:57,parameters:[{tag:4,value:sentinel}]},
      {offset:104,opcode:0,parameters:[]}
    ],host)).toEqual({
      unsupported:[
        6,9,11,22,26,27,31,33,34,36,43,44,48,53,105,
        59,62,80,82,85,86,87,92,103,76,57
      ],
      completed:true
    });
  });
});
