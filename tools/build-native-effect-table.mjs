import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const effectsPath=resolve(root,'data/mappings/effects.csv');
const learningPath=resolve(root,'data/mappings/effect-learning-runtime.json');
const outputPath=resolve(root,'data/rules/native-effect-table.json');

const [header,...lines]=readFileSync(effectsPath,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/);
const columns=header.split(',');
const runtimeColumn=columns.indexOf('runtime_hex');
if(runtimeColumn<0)throw new Error('effects.csv is missing runtime_hex');

const effects=lines.map(line=>{
  const cells=line.split(',');
  const effectId=Number(cells[0]);
  const runtime=Buffer.from(cells[runtimeColumn],'hex');
  if(!Number.isInteger(effectId)||runtime.length!==70){
    throw new Error(`Invalid native effect record ${effectId}`);
  }
  return {
    effectId,
    runtimeHex:runtime.toString('hex'),
    relation:runtime[0x0b],
    targetShape:runtime[0x0c],
    effectShape:runtime[0x0d],
    cost:runtime[0x0e]
  };
});

const learningRows=JSON.parse(readFileSync(learningPath,'utf8').replace(/^\uFEFF/,''));
const classEffects=learningRows
  .filter(row=>row.learnable==='True'&&row.loaded_by_41b84f==='True'&&Number(row.required_level)>0)
  .map(row=>({
    classId:Number(row.class_id),
    effectId:Number(row.effect_id),
    requiredLevel:Number(row.required_level)
  }))
  .sort((a,b)=>a.classId-b.classId||a.effectId-b.effectId||a.requiredLevel-b.requiredLevel);

writeFileSync(outputPath,JSON.stringify({
  source:{
    effects:'data/mappings/effects.csv',
    learning:'data/mappings/effect-learning-runtime.json',
    recordStride:70
  },
  effects,
  classEffects
},null,2));
console.log(`Indexed ${effects.length} effects and ${classEffects.length} class-level entries.`);
