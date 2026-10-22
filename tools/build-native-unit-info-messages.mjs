import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const sourcePath=join(root,'data/mappings/imsg.csv');
const outputPath=join(root,'data/mappings/native-unit-info-messages.json');
const blockBase=0x1c2;
const unitCount=0xae;
const entries=[];

for(const line of readFileSync(sourcePath,'utf8').split(/\r?\n/)){
  if(!line)continue;
  const first=line.indexOf(',');
  const last=line.lastIndexOf(',');
  if(first<0||last<=first)throw new Error(`Malformed IMSG row: ${line}`);
  const index=Number(line.slice(0,first));
  if(!Number.isInteger(index))continue;
  if(index<blockBase||index>=blockBase+unitCount)continue;
  entries.push({
    index,
    unitId:index-blockBase,
    text:line.slice(first+1,last),
    gbkHex:line.slice(last+1)
  });
}

writeFileSync(outputPath,JSON.stringify({
  source:'data/mappings/imsg.csv',
  nativeAddress:'0x0040BFE8',
  blockBase,
  blockSize:200,
  unitCount,
  entries
},null,2)+'\n');
console.log(`Exported ${entries.length}/${unitCount} native unit-info messages.`);
