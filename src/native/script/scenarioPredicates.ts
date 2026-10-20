import {defineNativeFunction} from '../registry';

export interface NativeScenarioActorCountRow {
  slot:number;
  faction:number;
  statusClass:number;
  x:number;
  y:number;
}

export interface NativeEexUnitCountInput {
  group:number;
  threshold:number;
  operator:number;
  region:boolean;
  left:number;
  top:number;
  right:number;
  bottom:number;
  actors:readonly NativeScenarioActorCountRow[];
}

function factionMatches(group:number,faction:number):boolean{
  if(group>=0&&group<=3)return faction===group;
  if(group===4)return faction===0||faction===1;
  if(group===5)return faction===2||faction===3;
  return group===6||group===0xffff;
}

/** Original 0x41149D unit-count predicate through 0x44C8E6. */
export const nativeEexUnitCountPredicate=defineNativeFunction(
  {
    address:'0x0041149D',
    name:'FUN_0041149d',
    evidence:'docs/reverse-engineering/native-eex-unit-count-validation.json'
  },
  (input:NativeEexUnitCountInput):0|1|5=>{
    if((input.threshold>>>0)===0x80000000)return 5;
    let count=0;
    for(const actor of input.actors){
      if(actor.statusClass!==2)continue;
      if(input.region&&(actor.x<input.left||actor.x>input.right
        ||actor.y<input.top||actor.y>input.bottom))continue;
      if(factionMatches(input.group&0xffff,actor.faction&255))count++;
    }
    const threshold=input.threshold|0;
    if((input.operator&255)===0)return count>=threshold?1:0;
    if((input.operator&255)===1)return count<threshold?1:0;
    return count===threshold?1:0;
  }
);
