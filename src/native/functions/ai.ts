import {defineNativeFunction} from '../registry';
import {nativeMovementType} from './movement';

export interface NativeAiAttackScoreInput {
  currentHp:number;maxHp:number;predictedDamage:number;attackerMode:number;targetFlags:number;
  targetIdentity:number;leaderMatch:boolean;covered:boolean;sameSide:boolean;candidateRisk:boolean;targetSlot?:number;
}

/** Original 0x43FFED -> 0x43B470 -> 0x4077D0 class filtering. */
export function nativeAiClassFiltered(classId:number):boolean{
  return [8,9,10,11,18,19,20].includes(nativeMovementType(classId));
}

/** Original 0x438A20 ordinary score branch. */
export const nativeAiOrdinaryAttackScore=defineNativeFunction(
  {address:'0x00438A20',name:'FUN_00438A20',evidence:'native-ai-attack-score-validation.json'},
  (input:NativeAiAttackScoreInput):number=>{
    let score=0;
    if(!input.sameSide){
      score=2;
      if(input.predictedDamage>=input.currentHp)score=80;
      else if(Math.floor(input.predictedDamage*10/input.maxHp)!==0)score=16;
      else if(Math.floor(input.currentHp*100/input.maxHp)<41)score=16;
      else if(input.attackerMode===1)score=10;
    }
    if(input.targetFlags&8)score+=8;
    if(score!==0&&input.targetIdentity<174)score+=input.leaderMatch||input.targetSlot===35?8:4;
    if(input.covered&&score<75)return 0;
    if(input.candidateRisk&&score>1)score-=1;
    return Math.max(0,score);
  }
);

export interface NativeAiCandidateUnit {id:string;side:string;hp:number;x:number;y:number;nativeHidden?:boolean;}

/** Original 0x437A04 candidate boundary. */
export function nativeAiCandidates<T extends NativeAiCandidateUnit>(actor:T,units:T[],width:number,height:number,relation:'opposing'|'allied'='opposing'):T[]{
  return units.filter(target=>{
    if(target===actor||target.hp<=0||target.nativeHidden)return false;
    if(target.x<0||target.y<0||target.x>=width||target.y>=height)return false;
    const same=target.side===actor.side;
    return relation==='allied'?same:!same;
  });
}

export function nearestNativeCandidate<T extends NativeAiCandidateUnit>(actor:T,units:T[],width:number,height:number):T|undefined{
  return nativeAiCandidates(actor,units,width,height).sort((a,b)=>
    (Math.abs(a.x-actor.x)+Math.abs(a.y-actor.y))-(Math.abs(b.x-actor.x)+Math.abs(b.y-actor.y))||a.id.localeCompare(b.id))[0];
}

/** Original 0x438965 selector. */
export function selectNativeAiCandidate(candidates:readonly number[],scoreFor:(slot:number)=>number):{score:number;target:number}{
  let score=0,target=255;
  for(const slot of candidates){
    if(slot<0||slot>=115)break;
    const value=scoreFor(slot)&255;
    if(value>score){score=value;target=slot;}
  }
  return {score,target};
}

export interface NativeAiOccupant {slot:number;groupSlot:number;hp:number;x:number;y:number;}

export function collectNativeAdjacentCandidates(origin:{x:number;y:number},shape:number,width:number,height:number,actorGroupSlot:number,occupants:NativeAiOccupant[]):number[]{
  const kind=shape&127;
  if(kind!==0&&kind!==1)throw new Error(`Unverified ordered AI shape ${shape}`);
  const offsets=kind===0?[[0,-1],[1,0],[0,1],[-1,0]]:[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
  const result:number[]=[];
  for(const [dx,dy] of offsets){
    const x=origin.x+dx,y=origin.y+dy;
    if(x<0||y<0||x>=width||y>=height)continue;
    const occupant=occupants.find(row=>row.x===x&&row.y===y);
    if(occupant&&occupant.hp!==0&&(occupant.groupSlot<35)!==(actorGroupSlot<35))result.push(occupant.slot);
  }
  return result;
}

/** Original 0x420422 outer faction predicate. */
export function nativeTargetRelation(actorSlot:number,targetSlot:number,relation:number):boolean{
  const actorFriendly=actorSlot<35,targetFriendly=targetSlot<35;
  if(relation===0)return actorFriendly!==targetFriendly;
  if(relation===1)return actorFriendly===targetFriendly;
  return true;
}

