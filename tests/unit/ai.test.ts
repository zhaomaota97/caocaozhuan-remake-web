import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  collectNativeAdjacentCandidates,nativeAiActionOrder,nativeAiCandidates,
  nativeAggregateAiCellScore,nativeAiClassFiltered,nativeAiOrdinaryAttackScore,nativeAiPhaseOrder,
  nativeActorClassByte5Empty,nativeActorClassFiltered,nativeActorLowHealth,nativeActorMovementType,
  nativeAiTerrainScore,nativeAiTwoHandedWeaponGroup,nativeAiWeaponPathGroup,
  nativeConsumeAiActionResult,nativeRangeCells,nativeRangeTargetSlots,
  nativeShapeTargetSlots,nativeWeaponClassOrder,nativeCompareWeaponClassOrder,
  nativeAiWeaponGroup,nativeSetAiOrderByte,nativeTargetRelation,
  selectNativeAiCandidate,type NativeTurnActor
} from '../../src/native/functions/ai';

const base={currentHp:100,maxHp:100,predictedDamage:0,attackerMode:0,targetFlags:0,targetIdentity:10,leaderMatch:false,covered:false,sameSide:false,candidateRisk:false};

describe('native AI target selection',()=>{
  it('uses native class, movement and low-health predicates',()=>{
    expect(nativeActorMovementType(12)).toBe(4);
    expect(nativeActorClassFiltered(24)).toBe(true);
    expect(nativeActorClassFiltered(9)).toBe(false);
    expect(nativeActorClassFiltered(3)).toBe(false);
    expect(nativeActorLowHealth({unitId:10,hp:40,maxHp:100,classByte2b:0,movementType:0})).toBe(true);
    expect(nativeActorLowHealth({unitId:10,hp:41,maxHp:100,classByte2b:0,movementType:0})).toBe(false);
    expect(nativeActorLowHealth({unitId:200,hp:20,maxHp:100,classByte2b:0,movementType:0})).toBe(true);
    expect(nativeActorLowHealth({unitId:200,hp:21,maxHp:100,classByte2b:0,movementType:0})).toBe(false);
    expect(nativeActorLowHealth({unitId:200,hp:1,maxHp:100,classByte2b:1,movementType:0})).toBe(false);
    expect(nativeActorLowHealth({unitId:200,hp:1,maxHp:100,classByte2b:0,movementType:50})).toBe(false);
    expect(nativeActorClassByte5Empty(0)).toBe(true);
    expect(nativeActorClassByte5Empty(1)).toBe(false);
    expect([6,7,8,9,10,11,12,15,18].map(nativeAiWeaponGroup))
      .toEqual([true,true,true,true,true,true,true,true,false]);
    expect([6,12,15,30].map(nativeAiTwoHandedWeaponGroup))
      .toEqual([true,true,false,false]);
    expect([0,3,21,27,30,40,41,44].map(nativeAiWeaponPathGroup))
      .toEqual([true,true,true,true,true,true,true,true]);
    expect(nativeAiWeaponPathGroup(6)).toBe(false);
    expect([0,1,6,39].map(nativeWeaponClassOrder)).toEqual([78,79,60,72]);
    const characters=[
      {bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2b?39:0)},
      {bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2b?0:0)}
    ];
    expect(nativeCompareWeaponClassOrder(0,1,characters)).toBe(6);
    expect(nativeCompareWeaponClassOrder(1,0,characters)).toBe(-6);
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

  it('preserves native occupancy and adaptation terrain rewards',()=>{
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
      .toEqual([35,37]);
    expect(nativeShapeTargetSlots(0,{x:5,y:5},0,1,false,occupants,20,20))
      .toEqual([3]);
    expect(nativeShapeTargetSlots(0,{x:5,y:5},0,2,false,occupants,20,20))
      .toEqual([35,3,37]);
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
    const order=nativeAiActionOrder(actors);
    expect(actors.map(actor=>actor.aiOrderByte)).toEqual([0,1,2,3,4]);
    expect([...order.entries()]).toEqual([
      [10,0],[3,1],[2,2],[1,3],[0,4]
    ]);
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
      actor(1,10,3),actor(2,200,2),actor(3,201,2,1),actor(4,202,3)
    ]);
    expect(order.get(1)).toBe(0);
    expect(order.get(2)).toBe(1);
    expect(order.get(3)).toBe(2);
    expect(order.get(4)).toBe(3);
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
    const order=nativeAiActionOrder(actors);
    expect([...order.keys()]).toEqual([2]);
    expect(nativeAiPhaseOrder(actors,0,order)).toEqual([2]);
    expect(nativeAiPhaseOrder(actors,1,order)).toEqual([]);
  });
});
