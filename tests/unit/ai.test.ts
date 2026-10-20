import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {collectNativeAdjacentCandidates,nativeAiCandidates,nativeAiClassFiltered,nativeAiOrdinaryAttackScore,nativeTargetRelation,selectNativeAiCandidate} from '../../src/native/functions/ai';

const base={currentHp:100,maxHp:100,predictedDamage:0,attackerMode:0,targetFlags:0,targetIdentity:10,leaderMatch:false,covered:false,sameSide:false,candidateRisk:false};

describe('native AI target selection',()=>{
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
});
