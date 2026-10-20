import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const functionsPath=resolve(root,'docs/native-main/functions.tsv');
const callsPath=resolve(root,'docs/native-main/calls.tsv');
const outputPath=resolve(root,'data/native/function-index.json');

function rows(path){
  const [header,...lines]=readFileSync(path,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const columns=header.split('\t');
  return lines.map(line=>{
    const values=line.split('\t');
    return Object.fromEntries(columns.map((column,index)=>[column,values[index]??'']));
  });
}

const calls=new Map();
for(const row of rows(callsPath)){
  const caller=`0x${row.caller.toLowerCase()}`;
  const callee=`0x${row.callee.toLowerCase()}`;
  const current=calls.get(caller)??[];
  current.push(callee);
  calls.set(caller,current);
}

const entries=rows(functionsPath).map(row=>{
  const address=`0x${row.address.toLowerCase()}`;
  return {
    address,
    name:row.name,
    bytes:Number(row.bytes),
    external:row.external==='true',
    thunk:row.thunk==='true',
    decompileStatus:row.decompile_status,
    callees:[...new Set(calls.get(address)??[])]
  };
}).sort((a,b)=>a.address.localeCompare(b.address));

mkdirSync(dirname(outputPath),{recursive:true});
writeFileSync(outputPath,JSON.stringify({source:'docs/native-main/functions.tsv',count:entries.length,functions:entries},null,2));
console.log(`Indexed ${entries.length} native functions.`);

