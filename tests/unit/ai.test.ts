import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,expect,it,vi} from 'vitest';
import {
  collectNativeAdjacentCandidates,nativeAiActionOrder,nativeAiCandidates,
  nativeAggregateAiCellScore,nativeAiClassFiltered,nativeAiOrdinaryAttackScore,nativeAiPhaseOrder,
  nativeActorClassByte5Empty,nativeActorClassFiltered,nativeActorLowHealth,nativeActorMovementType,
  nativeAiTerrainScore,nativeAiTwoHandedWeaponGroup,nativeAiWeaponPathGroup,
  nativeAppendAiPositionCandidate,
  nativeConsumeAiActionResult,nativeRangeCells,nativeRangeTargetSlots,
  nativeShapeTargetSlots,nativeWeaponClassOrder,nativeCompareWeaponClassOrder,
  nativeAiWeaponGroup,nativeSetAiOrderByte,nativeTargetRelation,
  nativeScanAiCandidateCardinals,nativeScanAiCandidateCell,
  nativeScanAiCandidateDiagonals,nativeScanAiCandidateMap,
  selectNativeAiCandidate,type NativeTurnActor,
  nativeInitializeAiRangeMaps,nativeSelectAiPathTarget,
  nativeExecuteAiPath,nativeExecuteAiTargetAction,
  nativeDispatchAiStatusMessage,nativeProbeAiTerrainCell,
  nativeSettleAiTargetPosition,nativeResolveAiBehaviorValue,
  nativeProbeAdjacentActorOccupancy,nativeUpdateAiActionCounters43c975,
  nativeRunAiActorTurn43ad1c,NATIVE_WEAPON_CLASS_ORDER
} from '../../src/native/functions/ai';
import {NativeGameRng} from '../../src/native/functions/rng';

const base={currentHp:100,maxHp:100,predictedDamage:0,attackerMode:0,targetFlags:0,targetIdentity:10,leaderMatch:false,covered:false,sameSide:false,candidateRisk:false};

describe('native AI target selection',()=>{
  it('builds the 0x43A28A range and danger maps',()=>{
    const actor={bytes:new Uint8Array(0x18)};
    actor.bytes[4]=0;
    actor.bytes[0x0e]=0;
    new DataView(actor.bytes.buffer).setUint32(0x10,40,true);
    const actors:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actors[3].bytes[4]=0x23;
    actors[3].bytes[0x0c]=2;
    actors[3].bytes[6]=0;
    actors[3].bytes[7]=1;
    actors[35].bytes[4]=0x23;
    actors[4].bytes[4]=0;
    new DataView(actors[4].bytes.buffer).setUint32(0x10,10,true);
    const character={bytes:new Uint8Array(0x48)};
    new DataView(character.bytes.buffer).setUint32(0x1c,100,true);
    for(const offset of [0x2e,0x31,0x34])character.bytes[offset]=0xff;
    const rangeMap=new Uint8Array(4);
    const dangerMap=new Uint8Array(4);
    const actorMap=new Uint8Array(0x12c0+4).fill(0xff);
    const host={
      width:2,
      height:2,
      actorTable:actors,
      terrain:Uint8Array.from([0,0,0x12,0]),
      occupancy:Uint8Array.from([4,0xff,0xff,0xff]),
      actorMap,
      rangeMap,
      dangerMap,
      candidates:[] as number[],
      characterRecord:()=>character,
      items:[],
      classes:[{id:0,range:0}],
      temporaryFlag:0,
      state4c:9,
      state28:1,
      state20:1,
      state44:1,
      setTemporaryFlag:(value:number)=>{host.temporaryFlag=value;}
    };
    nativeInitializeAiRangeMaps(actor,0,host);
    expect([...rangeMap]).toEqual([0x23,255,255,0x23]);
    expect([...actorMap.slice(0x12c0)]).toEqual([0x23,255,255,0x23]);
    expect(host.candidates).toEqual([4]);
    expect([...dangerMap]).toEqual([0,0,0x32,0]);
    expect(host).toMatchObject({
      temporaryFlag:1,state4c:0,state28:0xff,state20:0xff,state44:0xff
    });
  });

  it('preserves the 0x43A7C9 path-target fallback branches',()=>{
    const actor={bytes:new Uint8Array(0x18)};
    actor.bytes[6]=4;
    actor.bytes[7]=5;
    const actors:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actors[3].bytes[6]=8;
    actors[3].bytes[7]=9;
    const calls:unknown[][]=[];
    let selectCall=0;
    const host={
      actorTable:actors,
      fallbackPosition:new Uint8Array(2),
      state1c:0,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='438308'){
          selectCall++;
          if(selectCall===1)return 0xff;
          if(selectCall===2)return 3;
          if(selectCall===3)return 0xff;
          if(selectCall===4)return 1;
          return 0xff;
        }
        return 0;
      }
    };
    nativeSelectAiPathTarget(actor,6,host);
    const searches=calls.filter(([address])=>address==='438308');
    expect(searches).toHaveLength(5);
    for(const call of searches)expect(call[1]).toBe(actor);
    expect(calls.some(([address])=>address==='437e2e')).toBe(true);
    expect(calls.at(-1)?.[0]).toBe('438308');
    expect(`${host.fallbackPosition[0]},${host.fallbackPosition[1]}`)
      .toBe('0,0');
  });

  it('executes every byte of the 0x43A956 AI path',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[0x0c]=2;
    actor.bytes[6]=0;
    actor.bytes[7]=0;
    const calls:unknown[][]=[];
    const host={
      targetPosition:Uint8Array.of(2,0),
      width:20,
      height:20,
      pathContext:()=>({
        width:3,height:1,costs:[0,1,2],actors:[],
        actorCost:{
          slot:0,x:0,y:0,equipmentSlots:[],
          classId:0,statusFlags:0,movementTier:0
        },items:[]
      }),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    };
    await nativeExecuteAiPath(actor,host);
    expect([actor.bytes[6],actor.bytes[7]]).toEqual([2,0]);
    expect(actor.bytes[0x0d]!&4).toBe(4);
    expect(calls.filter(([address])=>address==='44201b')).toHaveLength(2);
    expect(calls[0]?.[0]).toBe('441488');
    expect(calls.at(-1)?.[0]).toBe('44a88a');

    calls.length=0;
    const blocked={
      ...host,
      pathContext:()=>({
        width:3,height:1,costs:[0,255,2],actors:[],
        actorCost:{
          slot:0,x:0,y:0,equipmentSlots:[],
          classId:0,statusFlags:0,movementTier:0
        },items:[]
      })
    };
    await nativeExecuteAiPath(actor,blocked);
    expect(calls).toEqual([]);
  });

  it('preserves the 0x43AAFB target action and retry branches',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    new DataView(actor.bytes.buffer).setUint32(0,10,true);
    actor.bytes[4]=2;
    actor.bytes[6]=0;
    actor.bytes[7]=0;
    const actors:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    for(const slot of [3,4,5,6])actors[slot].bytes[4]=0x23;
    new DataView(actors[3].bytes.buffer).setUint32(0x10,50,true);
    new DataView(actors[4].bytes.buffer).setUint32(0x10,50,true);
    new DataView(actors[6].bytes.buffer).setUint32(0x10,50,true);
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2e]=0xff;
    character.bytes[0x31]=0xff;
    character.bytes[0x34]=7;
    character.bytes[0x15]=20;
    character.bytes[0x16]=20;
    character.bytes[0x2c]=1;
    new DataView(character.bytes.buffer).setUint32(0x1c,100,true);
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=0x2e;
    const items=[{
      id:7,categoryByte:0x2e,baseValue:0,growthValue:0,
      equipmentEffectCategory:0,secondaryValue:0
    }];
    const occupancy=new Uint8Array(16).fill(0xff);
    occupancy[1]=3;
    occupancy[4]=4;
    const calls:unknown[][]=[];
    const host={
      width:4,
      height:4,
      actorTable:actors,
      occupancy,
      actorMap:new Uint8Array(0x12c0+0x640),
      rangeMap:new Uint8Array(0x640),
      candidates:[] as number[],
      characterRecord:()=>character,
      items,
      classes:[{id:0,range:0}],
      terrain:new Uint8Array(16),
      actorTableRecord:()=>({bytes:new Uint8Array(0x3c)}),
      leaderIdentity:0xffff,
      equipmentTables:{
        itemRecord:()=>item,
        characterRecord:()=>character,
        classGrowth:()=>1
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='441488'&&args[2]===5){
          new DataView(actors[5].bytes.buffer).setUint32(0x10,0,true);
        }
        return 0;
      }
    };
    await nativeExecuteAiTargetAction(actor,host);
    expect(actor.bytes[0x0d]!&2).toBe(2);
    expect(actor.bytes[0x0d]!&4).toBe(4);
    expect(calls.filter(([address])=>address==='441488')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='4064f1')).toHaveLength(1);
    expect(calls.at(-1)?.[0]).toBe('453b13');
    expect(calls.find(([address])=>address==='435829'))
      .toEqual(['435829',2,3]);

    calls.length=0;
    actor.bytes[0x0d]=0;
    occupancy[1]=5;
    occupancy[4]=6;
    new DataView(actors[5].bytes.buffer).setUint32(0x10,50,true);
    await nativeExecuteAiTargetAction(actor,host);
    expect(calls.filter(([address])=>address==='435829')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='4064f1')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='435829')).toEqual([
      ['435829',2,5],
      ['435829',2,6]
    ]);

    // 0x436586 enumerates shape offsets in table order. With equal scores,
    // 0x438965 keeps the first candidate, so the down cell must beat the
    // lower-index left cell rather than being sorted by map index.
    calls.length=0;
    actor.bytes[0x0d]=0;
    actor.bytes[6]=1;
    actor.bytes[7]=1;
    occupancy.fill(0xff);
    occupancy[4]=3;
    occupancy[6]=4;
    new DataView(actors[3].bytes.buffer).setUint32(0x10,50,true);
    new DataView(actors[4].bytes.buffer).setUint32(0x10,50,true);
    await nativeExecuteAiTargetAction(actor,host);
    expect(calls.find(([address])=>address==='435829'))
      .toEqual(['435829',2,4]);
  });

  it('preserves the 0x43C7D6 AI status-message mask branches',()=>{
    const actor={bytes:new Uint8Array(0x24)};
    new DataView(actor.bytes.buffer).setUint32(0,10,true);
    actor.bytes[0x0c]=2;
    actor.bytes[0x1e]=1;
    const calls:unknown[][]=[];
    let messageValue=5;
    const rng=new NativeGameRng(1);
    const bounded=vi.spyOn(rng,'bounded').mockReturnValue(0);
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x25]=5;
    const host={
      auxiliaryContext:(()=>({
        x:1,y:1,sideLeft:true,width:3,height:3,
        occupancy:Uint8Array.of(0xff,0xff,0xff,0xff,0xff,0xff,0xff,2,0xff),
        actors:[{
          slot:2,x:2,y:2,sideLeft:true,statusClass:2,
          movementType:0x0c,art:7
        }]
      })) as any,
      characterRecord:()=>character,
      equipmentSlots:()=>[],
      items:[],
      rng,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    };
    nativeDispatchAiStatusMessage(actor,host);
    expect(calls).toEqual([['45aa5c',10,6,0x9e,1]]);

    host.auxiliaryContext=()=>undefined;
    actor.bytes[0x1e]=0x6;
    character.bytes[0x25]=messageValue;
    calls.length=0;
    nativeDispatchAiStatusMessage(actor,host);
    expect(calls.map(row=>row[3])).toEqual([0x82,0x84]);
    expect(bounded.mock.calls).toEqual([[100],[100]]);

    actor.bytes[0x1e]=0x18;
    messageValue=100;
    character.bytes[0x25]=messageValue;
    calls.length=0;
    bounded.mockClear();
    nativeDispatchAiStatusMessage(actor,host);
    expect(calls.map(row=>row[3])).toEqual([0x88,0x90]);
    expect(bounded.mock.calls).toEqual([[100]]);
  });

  it('probes 0x4401A8 cell occupancy and terrain fallback',()=>{
    const actors:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actors[3].bytes[0x0c]=1;
    actors[4].bytes[0x0c]=2;
    const map=new Uint8Array(0xc84).fill(0xff);
    map[0xc80]=3;
    const calls:unknown[][]=[];
    const host={
      width:2,
      height:2,
      map,
      terrain:new Uint8Array(4),
      actorTable:actors,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='43f7cf'?5:0;
      }
    };
    expect(nativeProbeAiTerrainCell({}, {x:0,y:0},host)).toBe(1);
    expect(calls).toHaveLength(1);
    calls.length=0;
    map[0xc80]=4;
    expect(nativeProbeAiTerrainCell({}, {x:0,y:0},host)).toBe(0);
    expect(calls).toEqual([]);
  });

  it('preserves the 0x440252 pending target-position branch',()=>{
    const actor={bytes:new Uint8Array(0x10)};
    actor.bytes[6]=2;
    actor.bytes[7]=3;
    actor.bytes[8]=0xff;
    actor.bytes[9]=2;
    actor.bytes[10]=3;
    actor.bytes[0x0e]=0;
    const calls:unknown[][]=[];
    const host={
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    };
    expect(nativeSettleAiTargetPosition(actor,host)).toBe(true);
    expect(actor.bytes[0x0e]).toBe(3);
    expect([actor.bytes[9],actor.bytes[10]]).toEqual([2,3]);
    expect(calls).toEqual([]);

    actor.bytes[8]=0;
    expect(nativeSettleAiTargetPosition(actor,host)).toBe(false);
    expect(calls[0]).toEqual(['4402fc',actor.bytes[4],0]);
  });

  it('runs the 0x43AD1C mode-2 and mode-3 AI state transitions',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=35;
    actor.bytes[6]=4;
    actor.bytes[7]=5;
    actor.bytes[8]=0xff;
    actor.bytes[0x0c]=2;
    actor.bytes[0x0e]=2;
    const state={
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,targetKind:0xff,pendingActorTarget:0,
      state1c:0,temporaryFlag:0,specialEnd:false
    };
    const calls:unknown[][]=[];
    let statusSlot=0xff;
    const host={
      state,
      actorRecord:(slot:number)=>({bytes:new Uint8Array(
        slot===0?0x24:0x48
      )}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='43f74f')return 5;
        if(address==='438308'&&(args[3] as number)===8){
          return statusSlot;
        }
        return 0;
      }
    };
    await nativeRunAiActorTurn43ad1c(actor,1,host);
    expect([...state.targetPosition]).toEqual([4,5]);
    expect(calls.map(([address])=>address)).toEqual([
      '43f74f','45f650','43a28a','438308',
      '43a956','440252','43aafb'
    ]);
    expect(calls[3]).toEqual([
      '438308',actor,actor.bytes.subarray(6,8),0,4,0xff,0xff,1
    ]);

    calls.length=0;
    actor.bytes[0x0e]=3;
    statusSlot=7;
    await nativeRunAiActorTurn43ad1c(actor,1,host);
    expect(calls.filter(([address])=>address==='438308')).toHaveLength(2);
    expect(calls.map(([address])=>address)).toEqual([
      '43f74f','45f650','43a28a','438308','438308',
      '43a956','440252','43aafb'
    ]);

    calls.length=0;
    statusSlot=0xff;
    await nativeRunAiActorTurn43ad1c(actor,1,host);
    expect([...state.targetPosition]).toEqual([4,5]);
    expect(calls.map(([address])=>address)).toEqual([
      '43f74f','45f650','43a28a','438308',
      '43a956','440252','43aafb'
    ]);
  });

  it('preserves 0x43AD1C mode zero/one/four and temporary-flag routes',async()=>{
    const makeActor=(mode:number,byte4=35)=>{
      const actor={bytes:new Uint8Array(0x24)};
      actor.bytes[4]=byte4;
      actor.bytes[6]=4;
      actor.bytes[7]=5;
      actor.bytes[8]=0xff;
      actor.bytes[9]=3;
      actor.bytes[10]=7;
      actor.bytes[0x0c]=2;
      actor.bytes[0x0e]=mode;
      return actor;
    };
    const makeState=(temporaryFlag=0)=>({
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,targetKind:0xff,pendingActorTarget:0,
      state1c:0,temporaryFlag,specialEnd:false
    });
    const calls:unknown[][]=[];
    const run=async(
      mode:number,temporaryFlag=0,friendly=false,leaderStatus=3,
      hidden=false
    )=>{
      calls.length=0;
      const actor=makeActor(mode,temporaryFlag?0:35);
      if(hidden)actor.bytes[0x0d]=0x80;
      const state=makeState(temporaryFlag);
      await nativeRunAiActorTurn43ad1c(actor,1,{
        state,
        actorRecord:(slot:number)=>{
          const bytes=new Uint8Array(0x24);
          if(slot===0x4b313c)bytes[0x0c]=leaderStatus;
          return{bytes};
        },
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='43f74f')return 5;
          if(address==='406710')return friendly?1:0;
          if(address==='438308'&&(args[3] as number)===8)return 0xff;
          if(address==='438308'&&(args[3] as number)===2
            &&(args[6] as number)===1)return 1;
          return 0;
        }
      });
      return{calls:calls.map(([address])=>address)};
    };

    expect(await run(0)).toEqual({calls:[
      '43f74f','45f650','43a28a','438308','438178',
      '438308','437e2e','438308','43a956','440252','43aafb'
    ]});
    expect(await run(1)).toEqual({calls:[
      '43f74f','45f650','43a28a','43a7c9','43a956','440252','43aafb'
    ]});
    expect(await run(4)).toEqual({calls:[
      '43f74f','45f650','43a28a','438308','438178',
      '438308','437e2e','438308','43a956','440252'
    ]});
    // `param_1[1]` is actor +0x04. The temporary-flag fixture deliberately
    // leaves +0x04 outside the special 0x23 case, selecting the leader/first
    // unit fallback route in the native pseudocode.
    expect(await run(0,1,false,3)).toEqual({calls:[
      '43f74f','45f650','43a28a','406710','43a7c9',
      '43a956','440252','43aafb'
    ]});
    expect(await run(0,0,false,3,true)).toEqual({calls:[
      '45f650','43a28a','438308','43a956','440252'
    ]});

    calls.length=0;
    const slot35=makeActor(0);
    slot35.bytes[1]=0x23;
    slot35.bytes[4]=34;
    await nativeRunAiActorTurn43ad1c(slot35,1,{
      state:makeState(1),
      actorRecord:(slot:number)=>{
        const bytes=new Uint8Array(0x24);
        if(slot===0)bytes[6]=1;
        return{bytes};
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='43f74f')return 5;
        if(address==='406710')return 0;
        if(address==='438308'&&(args[3] as number)===2
          &&(args[6] as number)===1)return 1;
        return 0;
      }
    });
    expect(calls.map(([address])=>address)).toEqual([
      '43f74f','45f650','43a28a','406710','43a7c9',
      '43a956','440252','43aafb'
    ]);
  });

  it('awaits the asynchronous 0x43DC99 target transaction before returning',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=22;
    actor.bytes[6]=19;actor.bytes[7]=6;
    actor.bytes[8]=0xff;
    actor.bytes[0x0c]=2;
    actor.bytes[0x0e]=2;
    const state={
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:43,targetKind:10,pendingActorTarget:0,
      state1c:0,temporaryFlag:0,specialEnd:false
    };
    let resolveEffect:()=>void=()=>{};
    const effectGate=new Promise<void>(resolve=>{resolveEffect=resolve;});
    const calls:string[]=[];
    let settled=false;
    const run=nativeRunAiActorTurn43ad1c(actor,1,{
      state,
      actorRecord:()=>({bytes:new Uint8Array(0x24)}),
      call:async(address:string,..._args:unknown[])=>{
        calls.push(address);
        if(address==='43f74f')return 5;
        if(address==='438308')return 0xff;
        if(address==='43dc99'){
          await effectGate;
          return 0;
        }
        return 0;
      }
    }).then(()=>{settled=true;});
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(settled).toBe(false);
    expect(calls).toContain('43dc99');
    resolveEffect();
    await run;
    expect(settled).toBe(true);
  });

  it('clears stale 0x43AD1C pending targets before continuing',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=35;
    actor.bytes[8]=3;
    actor.bytes[0x0c]=2;
    const calls:unknown[][]=[];
    const state={
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,targetKind:0xff,pendingActorTarget:0,
      state1c:0,temporaryFlag:0,specialEnd:false
    };
    await nativeRunAiActorTurn43ad1c(actor,1,{
      state,
      actorRecord:()=>({bytes:new Uint8Array(0x24)}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='43f74f'?4:0;
      }
    });
    expect(actor.bytes[8]).toBe(0xff);
    expect(state.pendingActorTarget).toBe(0xff);
    expect(calls.slice(0,3).map(([address])=>address)).toEqual([
      '43f74f','45f650','442669'
    ]);
    expect(calls.some(([address])=>address==='43a28a')).toBe(true);
  });

  it('copies the valid 0x43B490 pending-target coordinate',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=35;
    actor.bytes[6]=4;
    actor.bytes[7]=5;
    actor.bytes[8]=3;
    actor.bytes[0x0c]=2;
    actor.bytes[0x0e]=0;
    const target={bytes:new Uint8Array(0x24)};
    target.bytes[6]=8;
    target.bytes[7]=9;
    target.bytes[0x0c]=2;
    const state={
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,targetKind:0xff,pendingActorTarget:0,
      state1c:0,temporaryFlag:0,specialEnd:false
    };
    const calls:unknown[][]=[];
    await nativeRunAiActorTurn43ad1c(actor,1,{
      state,
      actorRecord:(slot:number)=>slot===3?target:{bytes:new Uint8Array(0x24)},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='43f74f')return 5;
        if(address==='43b490'){
          const pending=args[1] as Uint8Array;
          pending[0]=6;pending[1]=7;
          return pending;
        }
        if(address==='438308'&&(args[3] as number)===8)return 3;
        return 0;
      }
    });
    expect([...state.targetPosition]).toEqual([6,7]);
    expect(calls.map(([address])=>address)).toEqual([
      '43f74f','45f650','43a28a','43b490','438308',
      '438178','438308','43a956','440252','43aafb'
    ]);
  });

  it('covers 0x43AD1C pending-target equality and hidden fallback terminals',async()=>{
    const makeState=()=>({
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,targetKind:0xff,pendingActorTarget:0,
      state1c:0,temporaryFlag:0,specialEnd:false
    });
    const run=async(
      hidden:boolean,routeResult:number
    )=>{
      const actor={bytes:new Uint8Array(0x24)};
      actor.bytes[4]=34;
      actor.bytes[6]=4;actor.bytes[7]=5;
      actor.bytes[8]=3;
      actor.bytes[9]=3;actor.bytes[10]=7;
      actor.bytes[0x0c]=2;
      actor.bytes[0x0e]=0;
      if(hidden)actor.bytes[0x0d]=0x80;
      const target={bytes:new Uint8Array(0x24)};
      target.bytes[6]=8;target.bytes[7]=9;
      target.bytes[0x0c]=2;target.bytes[0x0e]=0;
      const state=makeState();
      const calls:unknown[][]=[];
      await nativeRunAiActorTurn43ad1c(actor,1,{
        state,
        actorRecord:(slot:number)=>slot===3?target:{
          bytes:new Uint8Array(0x24)
        },
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='43f74f')return 5;
          if(address==='43b490'){
            const pending=args[1] as Uint8Array;
            pending[0]=6;pending[1]=7;
            return pending;
          }
          if(address==='438308'&&(args[3] as number)===8)return 3;
          if(address==='438308'&&(args[3] as number)===2
            &&(args[6] as number)===1)return routeResult;
          if(address==='438308'&&(args[3] as number)===2
            &&(args[6] as number)===0)return 0;
          return 0;
        }
      });
      return{state,calls:calls.map(([address])=>address)};
    };

    const visible=await run(false,1);
    expect([...visible.state.targetPosition]).toEqual([6,7]);
    expect(visible.calls).toContain('43b490');
    expect(visible.calls).toContain('438178');

    const hiddenRouted=await run(true,1);
    expect([...hiddenRouted.state.targetPosition]).toEqual([8,9]);
    expect(hiddenRouted.calls.slice(-2)).toEqual(['43a956','440252']);

    const hiddenFallback=await run(true,0);
    expect([...hiddenFallback.state.targetPosition]).toEqual([4,5]);
  });

  it('gates 0x43AD1C on status flag 8, not actor flag 8',async()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=37;
    actor.bytes[8]=0xff;
    actor.bytes[0x0c]=2;
    actor.bytes[0x0d]=8;
    const state={
      targetPosition:new Uint8Array([0xff,0xff]),
      targetSlot:0xff,targetKind:0xff,pendingActorTarget:0,
      state1c:0,temporaryFlag:0,specialEnd:false
    };
    const calls:string[]=[];
    const host={
      state,
      actorRecord:()=>({bytes:new Uint8Array(0x24)}),
      call:(address:string)=>{calls.push(address);return address==='43f74f'?4:0;}
    };

    await nativeRunAiActorTurn43ad1c(actor,1,host);
    expect(calls).toContain('43a28a');

    calls.length=0;
    actor.bytes[0x1e]=8;
    await nativeRunAiActorTurn43ad1c(actor,1,host);
    expect(calls).toEqual(['43f74f','45f650']);
  });

  it('resolves both 0x43C738 AI behavior-value branches',()=>{
    const actor={bytes:new Uint8Array(0x24)};
    new DataView(actor.bytes.buffer).setUint32(0,10,true);
    const character={bytes:new Uint8Array(0x48)};
    const host={
      characterRecord:()=>({
        bytes:(()=>{
          // 0x41DEF0 reads character byte +0x25.
          const bytes=new Uint8Array(0x48);
          bytes[0x25]=20;
          return bytes;
        })()
      }),
      equipmentSlots:()=>[],
      items:[]
    };
    expect(nativeResolveAiBehaviorValue(actor,0,host)).toBe(40);
    expect(nativeResolveAiBehaviorValue(actor,1,host)).toBe(20);
    expect(nativeResolveAiBehaviorValue(actor,1,{
      ...host,
      equipmentSlots:()=>[{slot:0,itemId:0,byte1:0}],
      items:[{
        id:0,categoryByte:11,baseValue:0,
        equipmentEffectCategory:0x14,secondaryValue:0
      }]
    })).toBe(100);
  });

  it('probes all four 0x4402FC adjacent occupancy directions',()=>{
    const actors:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actors[2].bytes[6]=2;
    actors[2].bytes[7]=2;
    const occupancy=new Uint8Array(25).fill(0xff);
    occupancy[1*5+2]=7;
    const host={width:5,height:5,occupancy,actorTable:actors};
    expect(nativeProbeAdjacentActorOccupancy(2,7,host)).toBe(1);
    expect(nativeProbeAdjacentActorOccupancy(2,8,host)).toBe(0);
    expect(nativeProbeAdjacentActorOccupancy(2,0xff,host)).toBe(0);
  });

  it('uses native class, movement and low-health predicates',()=>{
    const battle={bytes:new Uint8Array(0x24)};
    new DataView(battle.bytes.buffer).setUint32(0,10,true);
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2b]=12;
    expect(nativeActorMovementType(
      battle,{characterRecord:()=>character}
    )).toBe(4);
    expect(nativeActorClassFiltered(24)).toBe(true);
    expect(nativeActorClassFiltered(9)).toBe(false);
    expect(nativeActorClassFiltered(3)).toBe(false);
    expect(nativeActorLowHealth({unitId:10,hp:40,maxHp:100,classByte2b:0,movementType:0})).toBe(true);
    expect(nativeActorLowHealth({unitId:10,hp:41,maxHp:100,classByte2b:0,movementType:0})).toBe(false);
    expect(nativeActorLowHealth({unitId:200,hp:20,maxHp:100,classByte2b:0,movementType:0})).toBe(true);
    expect(nativeActorLowHealth({unitId:200,hp:21,maxHp:100,classByte2b:0,movementType:0})).toBe(false);
    expect(nativeActorLowHealth({unitId:200,hp:1,maxHp:100,classByte2b:0x31,movementType:0})).toBe(false);
    expect(nativeActorLowHealth({unitId:200,hp:1,maxHp:100,classByte2b:1,movementType:0})).toBe(true);
    expect(nativeActorLowHealth({unitId:200,hp:1,maxHp:100,classByte2b:0,movementType:50})).toBe(false);
    expect(nativeActorClassByte5Empty(0)).toBe(true);
    expect(nativeActorClassByte5Empty(1)).toBe(false);
    expect([6,7,8,9,10,11,12,15,18].map(nativeAiWeaponGroup))
      .toEqual([true,true,true,false,false,false,true,true,false]);
    expect([6,12,15,30].map(nativeAiTwoHandedWeaponGroup))
      .toEqual([true,true,false,false]);
    expect([0,3,21,27,30,40,41,44].map(nativeAiWeaponPathGroup))
      .toEqual([true,true,true,true,true,true,true,true]);
    expect(nativeAiWeaponPathGroup(6)).toBe(false);
    expect(createHash('sha256').update(
      NATIVE_WEAPON_CLASS_ORDER
    ).digest('hex')).toBe(
      '3611fe0feed150b91bf2b61571a337f1b263b452057ee8f2e349b8654e4d4ca0'
    );
    expect([0,1,6,39].map(nativeWeaponClassOrder)).toEqual([78,79,60,72]);
    const characters=[
      {bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2b?39:0)},
      {bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2b?0:0)}
    ];
    expect(nativeCompareWeaponClassOrder(0,1,characters)).toBe(6);
    expect(nativeCompareWeaponClassOrder(1,0,characters)).toBe(-6);
  });

  it('appends 0x435BF2 candidates by native faction mode',()=>{
    const records=Array.from({length:4},()=>({bytes:new Uint8Array(0x24)}));
    records[1]!.bytes[4]=1;
    records[2]!.bytes[4]=0x23;
    const occupancy=Uint8Array.from([0xff,1,2,0xff,0xff,0xff,0xff,0xff,0xff]);
    const output=new Uint8Array(8);
    const baseInput={
      actor:records[1]!,width:3,height:3,occupancy,battleRecords:records,
      output,outputIndex:2
    };
    expect(nativeAppendAiPositionCandidate({
      ...baseInput,x:1,y:0,mode:0
    })).toBe(2);
    expect(nativeAppendAiPositionCandidate({
      ...baseInput,x:2,y:0,mode:0
    })).toBe(3);
    expect(output[2]).toBe(2);
    expect(nativeAppendAiPositionCandidate({
      ...baseInput,x:1,y:0,mode:1
    })).toBe(3);
    expect(nativeAppendAiPositionCandidate({
      ...baseInput,x:2,y:0,mode:2
    })).toBe(3);
    expect(nativeAppendAiPositionCandidate({
      ...baseInput,x:4,y:0,mode:2
    })).toBe(2);
  });

  it('matches all 256 class-filter and 2880 score cases',()=>{
    const classEvidence=JSON.parse(readFileSync('docs/reverse-engineering/native-ai-class-filter.json','utf8'));
    for(const row of classEvidence.rows)expect(nativeAiClassFiltered(row.classId)).toBe(row.filtered);
    const scoreEvidence=JSON.parse(readFileSync('docs/reverse-engineering/native-ai-attack-score-validation.json','utf8'));
    for(const row of scoreEvidence.rows){
      const input=row.input;
      expect(nativeAiOrdinaryAttackScore({
        currentHp:input.hp,maxHp:100,predictedDamage:input.damage,attackerMode:input.mode,
        targetFlags:input.flag,targetIdentity:input.identity,targetSlot:input.slot,
        leaderMatch:input.identity===10,covered:Boolean(input.filtered),sameSide:Boolean(input.same_side),
        candidateRisk:Boolean(input.risk)
      })).toBe(row.actual);
    }
  });

  it('replaces the base score with the native special-range aggregate',()=>{
    expect(nativeAiOrdinaryAttackScore({
      ...base,targetIdentity:10,targetSlot:0,
      specialRangeScore:20,candidateRisk:true
    })).toBe(19);
  });

  it('matches all 810 native AI cell-score aggregations',()=>{
    const evidence=JSON.parse(readFileSync(
      'tests/fixtures/native-ai-cell-score-validation.json','utf8'
    ));
    for(const row of evidence.rows){
      const input=row.input;
      const result=nativeAggregateAiCellScore({
        baseScore:input.base,attackScore:input.attack,effectScore:input.effect,
        terrainScore:input.terrain,sameCell:input.same,disabled:input.disabled,
        actionMode:input.mode,effectBlocked:input.effect_blocked,occupied:input.occupied,
        excluded:input.excluded,currentMaximum:input.maximum,attackTarget:31,effectTarget:41,
        effectKind:17,currentTarget:99,currentKind:88,currentPosition:[30,31]
      },[4,5]);
      expect({
        score:result.score,maximum:result.maximum,target:result.target,
        kind:result.kind,position:result.position
      },JSON.stringify(input)).toEqual(row.expected);
    }
  });

  it('preserves native terrain and adaptation rewards',()=>{
    expect(nativeAiTerrainScore(18,0)).toBe(8);
    expect(nativeAiTerrainScore(22,255)).toBe(8);
    expect(nativeAiTerrainScore(23,10)).toBe(0);
    expect(nativeAiTerrainScore(23,11)).toBe(1);
    expect(nativeAiTerrainScore(255,255)).toBe(245);
  });

  it('matches all native target-shape geometry and clipping rows',()=>{
    const evidence=JSON.parse(readFileSync(
      'docs/reverse-engineering/native-target-shapes.json','utf8'
    ));
    for(const row of evidence.rows){
      expect(nativeRangeCells(
        {x:row.origin[0],y:row.origin[1]},row.shape,Boolean(row.flags&1),20,32
      ),JSON.stringify(row)).toEqual(row.cells);
    }
  });

  it('converts native range cells to relation-filtered actor slots',()=>{
    const occupants=[
      {slot:35,x:4,y:5,hp:10},{slot:3,x:6,y:5,hp:10},
      {slot:36,x:5,y:4,hp:0},{slot:37,x:5,y:6,hp:10}
    ];
    expect(nativeShapeTargetSlots(0,{x:5,y:5},0,0,false,occupants,20,20))
      .toEqual([37,35]);
    expect(nativeShapeTargetSlots(0,{x:5,y:5},0,1,false,occupants,20,20))
      .toEqual([3]);
    expect(nativeShapeTargetSlots(0,{x:5,y:5},0,2,false,occupants,20,20))
      .toEqual([3,37,35]);
  });

  it('preserves 0x435D06 mode selection and direction walk',()=>{
    const occupants=[
      {slot:0,x:5,y:5,hp:10},{slot:35,x:4,y:5,hp:10},
      {slot:3,x:6,y:5,hp:10},{slot:37,x:5,y:6,hp:10},
      {slot:38,x:5,y:8,hp:10}
    ];
    const base={
      actorSlot:0,origin:{x:5,y:5},relation:0,occupants,width:20,height:20
    };
    expect(nativeRangeTargetSlots({...base,mode:0})).toEqual([]);
    expect(nativeRangeTargetSlots({...base,mode:1})).toEqual([37,35]);
    expect(nativeRangeTargetSlots({...base,mode:2})).toEqual([37,35]);
    expect(nativeRangeTargetSlots({
      ...base,mode:4,relation:1,directionTarget:{x:3,y:5}
    })).toEqual([3]);
    expect(nativeRangeTargetSlots({...base,mode:6})).toEqual([37,35,38]);
  });

  it('consumes attack, effect and special AI result branches',()=>{
    const base={active:true,actorFlag0x80:false,actorFlag0x04:false,actorFlag0x08:false,
      actorFlag0x02:false,
      actionMode:0,resultKind:0xff,resultTarget:35};
    expect(nativeConsumeAiActionResult(base)).toMatchObject({
      processTargets:true,action:'attack',target:35,effectKind:0xff,specialEnd:false
    });
    expect(nativeConsumeAiActionResult({...base,resultKind:0x39,resultTarget:7})).toMatchObject({
      processTargets:true,action:'effect',target:7,effectKind:0x39,specialEnd:true
    });
    expect(nativeConsumeAiActionResult({...base,actorFlag0x04:true}).setActorFlag0x02).toBe(true);
    expect(nativeConsumeAiActionResult({...base,actorFlag0x02:true}).processTargets).toBe(false);
    expect(nativeConsumeAiActionResult({...base,actorFlag0x08:true}).processTargets).toBe(false);
  });

  it('matches 6144 ordered cardinal and diagonal candidate selections',()=>{
    const evidence=JSON.parse(readFileSync('docs/reverse-engineering/native-ai-candidate-selection-validation.json','utf8'));
    for(const row of evidence.rows){
      const input=row.input;
      const occupants=evidence.cardinal.map(([dx,dy]:number[],index:number)=>({
        slot:index+1,groupSlot:input.side_mask&(1<<index)?35:0,hp:input.hp_mask&(1<<index)?1:0,
        x:input.xy[0]+dx,y:input.xy[1]+dy
      }));
      const candidates=collectNativeAdjacentCandidates({x:input.xy[0],y:input.xy[1]},input.shape,8,8,0,occupants);
      expect(candidates).toEqual(row.actual.candidates);
      expect(selectNativeAiCandidate(candidates,slot=>input.scores[slot-1])).toEqual({score:row.actual.score,target:row.actual.target});
    }
  });

  it('keeps native first-candidate order on equal scores and relation boundaries',()=>{
    expect(selectNativeAiCandidate([3,1,2],()=>10)).toEqual({score:10,target:3});
    expect(selectNativeAiCandidate([3,1,2],()=>256)).toEqual({score:0,target:255});
    expect(nativeTargetRelation(0,35,0)).toBe(true);
    expect(nativeTargetRelation(0,1,0)).toBe(false);
    expect(nativeTargetRelation(0,1,1)).toBe(true);
    expect(nativeTargetRelation(60,50,0,0,0x23)).toBe(true);
    expect(nativeTargetRelation(60,50,1,0,0x23)).toBe(false);
    const byAffiliation=[
      {slot:60,x:5,y:5,hp:10,affiliationByte04:0},
      {slot:50,x:5,y:4,hp:10,affiliationByte04:0x23}
    ];
    expect(nativeRangeTargetSlots({
      actorSlot:60,origin:{x:5,y:5},mode:1,relation:0,
      occupants:byAffiliation,width:20,height:20
    })).toEqual([50]);
    const occupancy=Uint8Array.from({length:400},()=>0xff);
    expect(nativeRangeTargetSlots({
      actorSlot:60,origin:{x:5,y:5},mode:1,relation:0,
      occupants:byAffiliation,occupancy,width:20,height:20
    })).toEqual([]);
    occupancy[4*20+5]=50;
    expect(nativeRangeTargetSlots({
      actorSlot:60,origin:{x:5,y:5},mode:1,relation:0,
      occupants:byAffiliation,occupancy,width:20,height:20
    })).toEqual([50]);
    occupancy[4*20+5]=0x80;
    expect(nativeRangeTargetSlots({
      actorSlot:60,origin:{x:5,y:5},mode:1,relation:0,
      occupants:byAffiliation,occupancy,width:20,height:20
    })).toEqual([]);
  });

  it('excludes hidden dead out-of-map and allied candidates',()=>{
    const unit=(id:string,side:string,x:number,y:number,hp=10,nativeHidden=false)=>({id,side,x,y,hp,nativeHidden});
    const actor=unit('slot-35','enemy',5,5);
    const units=[actor,unit('slot-0','player',6,5),unit('slot-1','player',30,5),unit('slot-2','player',4,5,0),unit('slot-3','player',7,5,10,true),unit('slot-36','enemy',4,5)];
    expect(nativeAiCandidates(actor,units,20,20).map(row=>row.id)).toEqual(['slot-0']);
  });

  it('preserves the six native AI action-order passes',()=>{
    const actor=(slot:number,classId:number):NativeTurnActor=>({
      slot,unitId:slot,hp:10,maxHp:10,classId,attackMode:0,actorFlags:0,nativeHidden:false
    });
    const actors=[actor(10,24),actor(3,6),actor(2,9),actor(1,0),actor(0,39)];
    const order=nativeAiActionOrder(actors,false);
    expect(actors.map(actor=>actor.aiOrderByte)).toEqual([0,1,4,3,2]);
    expect([...order.entries()]).toEqual([
      [10,0],[3,1],[0,2],[1,3],[2,4]
    ]);
  });

  it('scans one native side and resets its +0x0B order bytes to FF',()=>{
    const actor=(slot:number):NativeTurnActor=>({
      slot,unitId:slot,hp:10,maxHp:10,classId:0,attackMode:0,
      actorFlags:0,nativeHidden:false,aiOrderByte:0x7f
    });
    const actors=[actor(36),actor(2),actor(35),actor(0)];
    const ally=nativeAiActionOrder(actors,false);
    expect([...ally.keys()].sort((a,b)=>a-b)).toEqual([0,2]);
    expect(actors.filter(row=>row.slot<0x23).every(
      row=>row.aiOrderByte!==0x7f
    )).toBe(true);
    expect(actors.filter(row=>row.slot>=0x23).every(
      row=>row.aiOrderByte===0x7f
    )).toBe(true);

    const enemy=nativeAiActionOrder(actors,true);
    expect([...enemy.keys()].sort((a,b)=>a-b)).toEqual([35,36]);
    expect(actors.filter(row=>row.slot>=0x23).every(
      row=>row.aiOrderByte!==0x7f
    )).toBe(true);
  });

  it('keeps slot-0 type-3 actors in the long-frame pass after slot 15',()=>{
    const rows=[[0,0],[15,0],[16,9],[17,9],[18,3],[19,3],[21,9],[22,9]]
      .map(([slot,classId]):NativeTurnActor=>({
        slot,unitId:0,hp:100,maxHp:100,classId,
        attackMode:1,actorFlags:0,nativeHidden:false
      }));
    const order=nativeAiActionOrder(rows,false);
    expect(order.size).toBe(8);
    expect(rows.map(row=>[row.slot,row.aiOrderByte])).toEqual([
      [0,0],[15,1],[16,2],[17,3],[18,6],[19,7],[21,4],[22,5]
    ]);
  });

  it('uses 0x4351C0 terrain relation, not the occupancy slot, in pass one',()=>{
    const actor=(slot:number,overrides:Partial<NativeTurnActor>={}):NativeTurnActor=>({
      slot,unitId:slot,hp:10,maxHp:10,classId:24,attackMode:0,
      actorFlags:0,nativeHidden:false,...overrides
    });
    const actors=[
      actor(3,{occupancyMarker:18}),
      actor(4,{terrainRelationClass:true})
    ];
    const order=nativeAiActionOrder(actors,false);
    expect([...order.entries()][0]).toEqual([4,0]);
    expect(order.get(3)).toBe(1);
  });

  it('writes the native actor order byte at +0x0B',()=>{
    const actor:NativeTurnActor={
      slot:1,unitId:1,hp:10,maxHp:10,classId:0,attackMode:0,
      actorFlags:0,nativeHidden:false
    };
    expect(nativeSetAiOrderByte(actor,0x1ff)).toBe(0xff);
    expect(actor.aiOrderByte).toBe(0xff);
  });

  it('uses native HP thresholds for the second AI ordering pass',()=>{
    const actor=(slot:number,unitId:number,hp:number,byte2b=0):NativeTurnActor=>({
      slot,unitId,hp,maxHp:10,classId:0,attackMode:0,actorFlags:0,
      nativeHidden:false,nativeUnitByte2b:byte2b
    });
    const order=nativeAiActionOrder([
      actor(1,10,3),actor(2,200,2),actor(3,201,2,0x31),actor(4,202,3)
    ],false);
    expect(order.get(1)).toBe(0);
    expect(order.get(2)).toBe(1);
    expect(order.get(3)).toBe(2);
    expect(order.get(4)).toBe(3);
  });

  it('treats character class 0x31 as ASCII one in the low-health pass',()=>{
    const terrainActor:NativeTurnActor={
      slot:1,unitId:10,hp:20,maxHp:20,classId:0,attackMode:0,
      actorFlags:0,nativeHidden:false,terrainRelationClass:true
    };
    const lowHealthArcher:NativeTurnActor={
      slot:2,unitId:420,hp:1,maxHp:190,classId:0x31,attackMode:1,
      actorFlags:0,nativeHidden:false,nativeUnitByte2b:0x31
    };
    const order=nativeAiActionOrder([terrainActor,lowHealthArcher],false);
    expect(order.get(1)).toBe(0);
    expect(order.get(2)).toBe(1);
  });

  it('separates native player/ally and enemy AI phases with byte filters',()=>{
    const actor=(slot:number,overrides:Partial<NativeTurnActor>={}):NativeTurnActor=>({
      slot,unitId:slot,hp:10,maxHp:10,classId:0,attackMode:0,actorFlags:0,nativeHidden:false,...overrides
    });
    const actors=[
      actor(0),actor(5,{actorFlags:4}),actor(6,{attackMode:7}),actor(7,{hp:0}),
      actor(8,{nativeHidden:true}),actor(9),actor(35),actor(36,{actorFlags:2})
    ];
    const order=new Map(actors.map((row,index)=>[row.slot,index]));
    expect(nativeAiPhaseOrder(actors,0,order)).toEqual([0,9]);
    expect(nativeAiPhaseOrder(actors,1,order)).toEqual([35]);
  });

  it('excludes actors that are not in native status class 2',()=>{
    const actors:NativeTurnActor[]=[
      {slot:1,unitId:1,hp:10,maxHp:10,classId:0,attackMode:0,actorFlags:0,
        nativeHidden:false,statusClass:1},
      {slot:2,unitId:2,hp:10,maxHp:10,classId:0,attackMode:0,actorFlags:0,
        nativeHidden:false,statusClass:2},
      {slot:35,unitId:35,hp:10,maxHp:10,classId:0,attackMode:0,actorFlags:0,
        nativeHidden:false,statusClass:3}
    ];
    const order=nativeAiActionOrder(actors,false);
    expect([...order.keys()]).toEqual([2]);
    expect(nativeAiPhaseOrder(actors,0,order)).toEqual([2]);
    expect(nativeAiPhaseOrder(actors,1,order)).toEqual([]);
  });

  it('preserves 0x437A04/7BFA/7C7A/7CE9 candidate scans',()=>{
    const records=Array.from({length:4},(_,slot)=>{
      const bytes=new Uint8Array(0x24);
      bytes[4]=slot<2?1:36;
      new DataView(bytes.buffer).setUint32(0x10,10,true);
      return {bytes};
    });
    const scan={
      width:3,height:3,
      occupancy:Uint8Array.of(0,2,0,1,0xff,3,0,0xff,0),
      mapLayerA:new Uint8Array(0x2000),
      mapLayerB:new Uint8Array(0x2000),
      battleRecords:records,
      candidates:[] as number[]
    };
    nativeScanAiCandidateCell(1,0,0,0,0,scan);
    expect(scan.candidates).toEqual([2]);
    expect(scan.mapLayerA[0x12c1]).toBe(0);
    expect(scan.mapLayerB[1]).toBe(0);

    scan.candidates.length=0;
    nativeScanAiCandidateDiagonals(
      {x:1,y:1},0,0,0,scan
    );
    expect(scan.candidates).toEqual([]);

    scan.candidates.length=0;
    const position={initialized:false,x:0,y:0};
    nativeScanAiCandidateCardinals(
      {x:1,y:1},1,0,0,scan,position,{initialize:()=>{}}
    );
    expect(scan.candidates).toEqual([1]);

    scan.candidates.length=0;
    nativeScanAiCandidateMap(0,0,0,scan);
    expect(scan.candidates).toEqual([2,3]);
    nativeScanAiCandidateCell(1,1,0,0,1,scan);
    expect(scan.mapLayerB[0xc80+4]).toBe(1);
  });

  it('updates the six 0x43C975 action counters in native order',()=>{
    const bytes=new Uint8Array(0x24);
    new DataView(bytes.buffer).setUint32(0,7,true);
    bytes[0x18]=1;
    bytes[0x19]=4;
    bytes[0x1a]=2;
    bytes[0x1b]=5;
    bytes[0x1c]=3;
    bytes[0x1d]=0;
    const calls:unknown[][]=[];
    nativeUpdateAiActionCounters43c975({bytes},{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='418c90')return 2;
        if(address==='43c738')return args[1]===0?50:60;
        if(address==='47fb32')return args[0]===50?1:0;
        return 0;
      }
    });
    expect([...bytes.slice(0x18,0x1e)]).toEqual([2,4,2,4,3,1]);
    expect(calls.filter(([address])=>address==='45aa5c')).toEqual([
      ['45aa5c',7,1,3,1]
    ]);

    calls.length=0;
    nativeUpdateAiActionCounters43c975({bytes},{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='418c90'?1:0;
      }
    });
    expect(calls).toEqual([['418c90',{bytes}]]);
  });
});
