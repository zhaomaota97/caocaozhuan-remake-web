import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const runtime=resolve(root,'public/assets/native-extracted/runtime-game');
const baseUrl=process.argv.find(value=>value.startsWith('--url='))
  ?.slice('--url='.length)??'http://127.0.0.1:5175';
const firstSlot=Number(
  process.argv.find(value=>value.startsWith('--first='))
    ?.slice('--first='.length)??0
);
const lastSlot=Number(
  process.argv.find(value=>value.startsWith('--last='))
    ?.slice('--last='.length)??9
);
if(!Number.isInteger(firstSlot)||!Number.isInteger(lastSlot)
  ||firstSlot<0||lastSlot>9||firstSlot>lastSlot){
  throw new Error('save slot range must satisfy 0 <= first <= last <= 9');
}

const failures=[];
for(let slot=firstSlot;slot<=lastSlot;slot++){
  const prefix=`Sv${String(slot).padStart(2,'0')}`;
  const paths=['s','d','e'].map(kind=>
    resolve(runtime,`${prefix}${kind}.e5s`)
  );
  console.log(`\\n${prefix}:`);
  const result=spawnSync(process.execPath,[
    resolve(root,'tools/verify-native-save-web.mjs'),
    ...paths,baseUrl
  ],{cwd:root,encoding:'utf8'});
  process.stdout.write(result.stdout??'');
  process.stderr.write(result.stderr??'');
  if(result.status!==0)failures.push(slot);
}
console.log(JSON.stringify({
  scope:'all captured native save slots',
  firstSlot,lastSlot,checked:lastSlot-firstSlot+1,failures
},null,2));
if(failures.length)process.exitCode=1;
