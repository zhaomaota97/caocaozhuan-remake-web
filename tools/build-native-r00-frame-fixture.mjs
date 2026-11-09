#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const source=process.argv[2]
  ??'analysis/live-startup-20261110-023828/events.jsonl';
const output=process.argv[3]
  ??'tests/fixtures/native-r00-effect-sequence-frames.json';

const rows=readFileSync(resolve(root,source),'utf8').trim().split(/\r?\n/)
  .map(line=>JSON.parse(line))
  .map(row=>row.payload??row);
const frames=rows.filter(row=>row.event==='native-effect-sequence-frame');
if(frames.length<2)throw new Error('No native effect frame trace found');

const word=(bytes,offset)=>bytes[offset]|(bytes[offset+1]<<8);
const snapshot=bytes=>({
  flags:word(bytes,0x28),
  x:word(bytes,0x04),y:word(bytes,0x06),
  state:word(bytes,0x30),pathBit:word(bytes,0x3c),
  pathOffset:word(bytes,0x3e)
});
const changed=(before,after)=>before.some((value,index)=>value!==after[index]);

// The first 0x429C95 observation precedes the first scene tick and contains
// only empty records; the fixture starts at the first observable R00 frame.
const paletteStates=[];
const paletteStateIndexes=new Map();
const paletteStateIndex=(scenePalette,displayPalette)=>{
  const key=`${scenePalette.join(',')}|${displayPalette.join(',')}`;
  let index=paletteStateIndexes.get(key);
  if(index===undefined){
    index=paletteStates.length;
    paletteStateIndexes.set(key,index);
    paletteStates.push({scenePalette,displayPalette});
  }
  return index;
};
const fixture={
  source,
  event:'native-effect-sequence-frame',
  paletteStates,
  frames:frames.slice(1).map(frame=>({
    observedAt:frame.observedAt,caller:frame.caller,
    phase:frame.phase,
    paletteState:paletteStateIndex(frame.scenePalette,frame.displayPalette),
    records:Array.from({length:4},(_,index)=>index)
      .filter(index=>changed(frame.before[index],frame.after[index]))
      .map(index=>({
        index,
        identity:word(frame.before[index],0x3a),
        beforeBytes:frame.before[index],
        afterBytes:frame.after[index],
        before:snapshot(frame.before[index]),
        after:snapshot(frame.after[index])
      }))
  }))
};
for(const palette of paletteStates){
  if(palette.scenePalette?.length!==0x300
    ||palette.displayPalette?.length!==0x400){
    throw new Error('Incomplete native effect frame state');
  }
}
if(fixture.frames.some(frame=>frame.records.length===0)){
  throw new Error('Empty native effect frame');
}
writeFileSync(resolve(root,output),`${JSON.stringify(fixture,null,2)}\n`);
console.log(`${output}: ${fixture.frames.length} frames with palette state`);
