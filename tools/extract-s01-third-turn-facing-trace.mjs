import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const args=process.argv.slice(2);
const values=new Map();
for(let index=0;index<args.length;index++){
  const key=args[index];
  if(!key?.startsWith('--'))continue;
  values.set(key.slice(2),args[++index]??'');
}

const capture=resolve(values.get('capture')??
  'analysis/live-startup-20261108-064710');
const output=resolve(values.get('out')??
  'analysis/live-s01-third-turn-facing-trace.json');
const lines=readFileSync(resolve(capture,'events.jsonl'),'utf8')
  .split(/\r?\n/).filter(Boolean);
const events=[];
for(const line of lines){
  let row;
  try{row=JSON.parse(line);}catch{continue;}
  const payload=row.payload??row;
  if(payload.event==='native-ai-facing'
    &&payload.sourceSlot===17
    &&[42,43,44,255].includes(payload.targetSlot)){
    events.push(payload);
  }
}

const actorRecords=new Uint8Array(readFileSync(resolve(capture,
  'post-player-followup-2-command-109-actor-records.bin'
)));
const offset=17*0x24;
const slot17={
  unitId:actorRecords[offset]|(actorRecords[offset+1]<<8),
  x:actorRecords[offset+6],y:actorRecords[offset+7],
  status:actorRecords[offset+0x0c],flags:actorRecords[offset+0x0d],
  direction:actorRecords[offset+0x0f],
  hp:new DataView(actorRecords.buffer,actorRecords.byteOffset+offset+0x10,4)
    .getUint32(0,true)
};

const result={capture,slot17,events};
writeFileSync(output,`${JSON.stringify(result,null,2)}\n`,'utf8');
console.log(output);
