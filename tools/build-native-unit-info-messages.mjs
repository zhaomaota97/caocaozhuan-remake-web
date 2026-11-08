import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const sourcePath=join(root,'data/mappings/imsg.csv');
const outputPath=join(root,'data/mappings/native-unit-info-messages.json');
const unitBlockBase=0x1c2;
const unitCount=0xae;
const classBlockBase=0x15e;
const classCount=0x35;
const magicBlockBase=0x96;
const magicCount=0x44;
const entries=[];

for(const line of readFileSync(sourcePath,'utf8').split(/\r?\n/)){
  if(!line)continue;
  const first=line.indexOf(',');
  const last=line.lastIndexOf(',');
  if(first<0||last<=first)throw new Error(`Malformed IMSG row: ${line}`);
  const index=Number(line.slice(0,first));
  if(!Number.isInteger(index))continue;
  const isUnit=index>=unitBlockBase&&index<unitBlockBase+unitCount;
  const isClass=index>=classBlockBase&&index<classBlockBase+classCount;
  const isMagic=index>=magicBlockBase&&index<magicBlockBase+magicCount;
  if(!isUnit&&!isClass&&!isMagic)continue;
  entries.push({
    index,
    kind:isUnit?'unit':isClass?'class':'magic',
    localId:index-(
      isUnit?unitBlockBase:isClass?classBlockBase:magicBlockBase
    ),
    text:line.slice(first+1,last),
    gbkHex:line.slice(last+1)
  });
}

writeFileSync(outputPath,JSON.stringify({
  source:'data/mappings/imsg.csv',
  nativeAddress:'0x0040BFE8',
  unitBlockBase,
  unitCount,
  classBlockBase,
  classCount,
  magicBlockBase,
  magicCount,
  blockSize:200,
  entries
},null,2)+'\n');
console.log(
  `Exported ${entries.length}/${
    unitCount+classCount+magicCount
  } native message blocks.`
);
