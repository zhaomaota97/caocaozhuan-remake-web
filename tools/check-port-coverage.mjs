import {readFileSync,readdirSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const index=JSON.parse(readFileSync(join(root,'data/native/function-index.json'),'utf8'));
const known=new Map(index.functions.map(entry=>[entry.address,entry]));

function files(dir){
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=join(dir,entry.name);
    return entry.isDirectory()?files(path):entry.name.endsWith('.ts')?[path]:[];
  });
}

const found=new Map();
const unwind=JSON.parse(readFileSync(
  join(root,'data/native/seh-unwind-arguments.json'),'utf8'
));
for(const entry of unwind.entries){
  const address=entry.address.toLowerCase();
  if(!known.has(address))throw new Error(`Unknown native address ${address} in unwind table`);
  found.set(address,'data/native/seh-unwind-arguments.json');
}
for(const file of files(join(root,'src/native'))){
  const text=readFileSync(file,'utf8');
  const addresses=[
    ...[...text.matchAll(/address\s*:\s*['"]0x([0-9a-fA-F]{8})['"]/g)]
      .map(match=>match[1]),
    ...[...text.matchAll(/\b(?:byteGetter|wordGetter|dwordGetter|byteSetter|wordSetter|dwordSetter|noOp)\(\s*['"]0x([0-9a-fA-F]{8})['"]/g)]
      .map(match=>match[1]),
    ...[...text.matchAll(/\b(?:defineThunk|defineCallbackThunk|definePartialThunk)\(\s*['"]0x([0-9a-fA-F]{8})['"]/g)]
      .map(match=>match[1])
  ];
  for(const match of addresses){
    const address=`0x${match.toLowerCase()}`;
    if(!known.has(address))throw new Error(`Unknown native address ${address} in ${file}`);
    if(found.has(address))throw new Error(`Duplicate port for ${address}: ${found.get(address)} and ${file}`);
    found.set(address,file.slice(root.length+1).replaceAll('\\','/'));
  }
}

const entries=[...found.entries()].map(([address,file])=>({address,file,name:known.get(address).name})).sort((a,b)=>a.address.localeCompare(b.address));
const output=join(root,'data/native/port-coverage.json');
mkdirSync(dirname(output),{recursive:true});
writeFileSync(output,JSON.stringify({nativeFunctionCount:index.count,portedCount:entries.length,entries},null,2));
console.log(`Port coverage ${entries.length}/${index.count}.`);

