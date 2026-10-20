import effectTable from '../../../data/rules/native-effect-table.json';

export interface NativeEffectRecord {
  effectId:number;
  relation:number;
  targetShape:number;
  effectShape:number;
  cost:number;
}

interface NativeClassEffectEntry {
  classId:number;
  effectId:number;
  requiredLevel:number;
}

const effects=new Map<number,NativeEffectRecord>(
  (effectTable.effects as NativeEffectRecord[]).map(row=>[row.effectId,row])
);
const classEffects=new Map<number,NativeClassEffectEntry[]>();
for(const row of effectTable.classEffects as NativeClassEffectEntry[]){
  const entries=classEffects.get(row.classId)??[];
  entries.push(row);
  classEffects.set(row.classId,entries);
}

export function nativeEffectRecord(effectId:number):NativeEffectRecord|undefined{
  return effects.get(effectId&255);
}

/**
 * DATA effect learning records retain their native effect-id order. This
 * resolves the class/level table only; the active battle effect-source list
 * remains a separate controller input.
 */
export function nativeLearnedEffects(classId:number,level:number):NativeEffectRecord[]{
  const entries=classEffects.get(classId&255)??[];
  const result:NativeEffectRecord[]=[];
  for(const entry of entries){
    if(entry.requiredLevel>level)continue;
    const effect=effects.get(entry.effectId);
    if(effect)result.push(effect);
  }
  return result;
}
