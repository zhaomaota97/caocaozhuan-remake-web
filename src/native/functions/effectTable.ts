import effectTable from '../../../data/rules/native-effect-table.json';
import effectRuntime from '../../../data/mappings/effects-runtime.json';
import {defineNativeFunction} from '../registry';

export interface NativeEffectRecord {
  effectId:number;
  runtimeHex:string;
  relation:number;
  targetShape:number;
  effectShape:number;
  cost:number;
}

export interface NativeEffectBytesRecord {
  bytes:Uint8Array;
}

/** Original 0x40DDAF 70-byte DATA effect record loader. */
export const nativeReadEffectRecord=defineNativeFunction(
  {
    address:'0x0040DDAF',
    name:'FUN_0040ddaf',
    evidence:'docs/native-main/pseudocode/0040ddaf.c'
  },
  (record:NativeEffectBytesRecord,input:Uint8Array):number=>{
    if(record.bytes.length<70)throw new RangeError('Native effect record is truncated');
    if(input.length<70)throw new RangeError('Native effect input is truncated');
    record.bytes.set(input.subarray(0,10),0);
    record.bytes[10]=0;
    record.bytes[0x0f]=input[11];
    record.bytes[0x0b]=input[12];
    record.bytes[0x0c]=input[13];
    record.bytes[0x0d]=input[14];
    record.bytes[0x0e]=input[15];
    record.bytes[0x10]=input[16];
    record.bytes.set(input.subarray(17,17+53),0x11);
    return 70;
  }
);

export interface NativeEffectLearningLoadHost {
  loadDataEntry(entry:number):Uint8Array|undefined;
  effectRecord(index:number):NativeEffectBytesRecord;
}

/** Original 0x41B84F DATA.E5 effect-learning table loader. */
export const nativeLoadEffectLearningTable=defineNativeFunction(
  {
    address:'0x0041B84F',
    name:'FUN_0041b84f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041b84f.c'
  },
  (host:NativeEffectLearningLoadHost):0|1=>{
    const input=host.loadDataEntry(5);
    if(!input)return 0;
    if(input.length<68*70)throw new RangeError('Native DATA effect payload is truncated');
    for(let index=0;index<68;index++){
      nativeReadEffectRecord(
        host.effectRecord(index),
        input.subarray(index*70,index*70+70)
      );
    }
    return 1;
  }
);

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

/** Restore the native 70-byte effect definition from DATA.E5 entry 5. */
export function nativeEffectDefinition(effectId:number):NativeEffectBytesRecord|undefined{
  const effect=nativeEffectRecord(effectId);
  if(!effect)return undefined;
  const bytes=new Uint8Array(70);
  for(let index=0;index<bytes.length;index++){
    bytes[index]=Number.parseInt(effect.runtimeHex.slice(index*2,index*2+2),16);
  }
  return {bytes};
}

export function loadNativeEffectRecords(inputs:readonly Uint8Array[]):NativeEffectBytesRecord[]{
  return inputs.map(input=>{
    const record={bytes:new Uint8Array(70)};
    nativeReadEffectRecord(record,input);
    return record;
  });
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

export type NativeLearnedStrategy=NativeEffectRecord&{
  name:string;
  definition:NativeEffectBytesRecord;
};

/** Resolve a class/level strategy list against the native 70-byte definitions. */
export function nativeLearnedStrategies(
  classId:number,level:number
):NativeLearnedStrategy[]{
  return nativeLearnedEffects(classId,level).flatMap(effect=>{
    const definition=nativeEffectDefinition(effect.effectId);
    if(!definition)return [];
    const runtime=effectRuntime.find(row=>row.effectId===effect.effectId);
    return [{
      ...effect,
      name:runtime?.name??`策略 ${effect.effectId}`,
      definition
    }];
  });
}
