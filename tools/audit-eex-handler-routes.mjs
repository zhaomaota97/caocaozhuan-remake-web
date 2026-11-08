import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';

const source=readFileSync('src/native/script/runner.ts','utf8');
const semantics=JSON.parse(readFileSync(
  'data/rules/eex-handler-semantics.json','utf8'
));
const runtimeModeHandlers=new Set();
for(const row of semantics){
  const address=row.handler?.replace(/^0x/i,'')
    .padStart(8,'0').toLowerCase();
  if(!address||address==='00000000')continue;
  const file=join('docs/native-main/pseudocode',`${address}.c`);
  if(readFileSync(file,'utf8').includes('FUN_0040b922')){
    runtimeModeHandlers.add(address);
  }
}
const runtimeModeHostOwned=new Map([
  [18,'choice presentation owns battle-window visibility'],
  [62,'applyItemSlotCommand reads the live runtime mode'],
  [82,'setActorClassByUnitId reads the live runtime mode']
]);

const functionAddresses=new Map();

function collectFunctions(directory){
  for(const name of readdirSync(directory)){
    const file=join(directory,name);
    if(statSync(file).isDirectory()){
      collectFunctions(file);
      continue;
    }
    if(!file.endsWith('.ts'))continue;
    const text=readFileSync(file,'utf8');
    const pattern=/export const\s+(\w+)\s*=\s*defineNativeFunction\(\s*\{[\s\S]*?address\s*:\s*'0x([0-9A-Fa-f]+)'/g;
    for(const match of text.matchAll(pattern)){
      const addresses=functionAddresses.get(match[1])??[];
      addresses.push(match[2].toLowerCase());
      functionAddresses.set(match[1],addresses);
    }
  }
}

collectFunctions('src/native');

const hostModeMismatches=[];
const hostWindowMismatches=[];
function auditRuntimeModeSources(directory){
  for(const name of readdirSync(directory)){
    const file=join(directory,name);
    if(statSync(file).isDirectory()){
      auditRuntimeModeSources(file);
      continue;
    }
    if(!file.endsWith('.ts'))continue;
    const text=readFileSync(file,'utf8');
    if(/readU8\(0x004b3d08\)\s*===\s*3/i.test(text)
      ||/runtimeModeIsThree\s*:\s*\(\)\s*=>\s*true/.test(text)){
      hostModeMismatches.push(relative(process.cwd(),file));
    }
    if(file.endsWith('session.ts')
      &&/isWindowVisible\s*:\s*\(\)\s*=>\s*false/.test(text)){
      hostWindowMismatches.push(relative(process.cwd(),file));
    }
  }
}
auditRuntimeModeSources('src');

const switchStart=source.indexOf('switch(command.opcode){');
if(switchStart<0)throw new Error('EEX opcode switch is missing');
const bodyStart=switchStart+'switch(command.opcode){'.length;
let bodyDepth=1;
let bodyEnd=bodyStart;
while(bodyEnd<source.length&&bodyDepth){
  if(source[bodyEnd]==='{')bodyDepth++;
  else if(source[bodyEnd]==='}')bodyDepth--;
  bodyEnd++;
}
bodyEnd--;

const cases=[];
let cursor=bodyStart;
while(cursor<bodyEnd){
  const match=/\bcase\s+(\d+)\s*:/.exec(source.slice(cursor,bodyEnd));
  if(!match)break;
  const opcode=Number(match[1]);
  const start=cursor+match.index+match[0].length;
  let nested=0;
  let next=bodyEnd;
  for(let index=start;index<bodyEnd;index++){
    if(source[index]==='{')nested++;
    else if(source[index]==='}')nested--;
    else if(nested===0
      &&/^case\s+\d+\s*:/.test(source.slice(index,bodyEnd))){
      next=index;
      break;
    }
  }
  cases.push({opcode,text:source.slice(start,next)});
  cursor=next;
}

const semanticByOpcode=new Map(semantics.map(row=>[row.opcode,row]));
const mismatches=[];
const runtimeModeMismatches=[];
for(const row of cases){
  const names=[...new Set(
    [...row.text.matchAll(/\bnative[A-Z]\w*/g)].map(match=>match[0])
  )];
  const called=names.flatMap(name=>
    (functionAddresses.get(name)??[]).map(address=>({name,address}))
  );
  const root=semanticByOpcode.get(row.opcode)?.handler?.toLowerCase();
  if(!root||!called.length)continue;
  if(!called.some(entry=>entry.address===root)){
    mismatches.push({opcode:row.opcode,root,called});
  }
  if(called.some(entry=>runtimeModeHandlers.has(entry.address))
    &&!row.text.includes('runtimeModeIsThree')
    &&!runtimeModeHostOwned.has(row.opcode)){
    runtimeModeMismatches.push({opcode:row.opcode,called});
  }
}

console.log(JSON.stringify({
  registeredFunctions:functionAddresses.size,
  runnerCases:cases.length,
  mismatches,runtimeModeMismatches,hostModeMismatches,hostWindowMismatches,
  runtimeModeHostOwned:Object.fromEntries(runtimeModeHostOwned)
},null,2));
if(mismatches.length||runtimeModeMismatches.length||hostModeMismatches.length
  ||hostWindowMismatches.length){
  process.exitCode=1;
}
