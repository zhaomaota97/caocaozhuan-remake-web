import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const functionsPath=resolve(root,'docs/native-main/functions.tsv');
const callsPath=resolve(root,'docs/native-main/calls.tsv');
const discoveredPath=resolve(root,'data/native/discovered-functions.json');
const correctionsPath=resolve(root,'data/native/function-boundary-corrections.json');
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

const ghidraRows=rows(functionsPath);
const entries=ghidraRows.map(row=>{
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
});

const discovered=JSON.parse(readFileSync(discoveredPath,'utf8'));
for(const entry of discovered.functions){
  if(entries.some(current=>current.address===entry.address)){
    throw new Error(`Discovered function ${entry.address} already exists in the Ghidra export.`);
  }
  entries.push({
    address:entry.address,
    name:entry.name,
    bytes:entry.bytes,
    external:false,
    thunk:entry.thunk,
    decompileStatus:entry.decompileStatus,
    callees:entry.callees,
    source:'rizin-supplement',
    incomingCalls:entry.incomingCalls,
    evidence:entry.evidence
  });
}

const boundaryCorrections=JSON.parse(readFileSync(correctionsPath,'utf8')).corrections;
for(const correction of boundaryCorrections){
  const entry=entries.find(current=>current.address===correction.address);
  if(!entry)throw new Error(`Boundary correction target ${correction.address} is absent.`);
  if(entry.bytes!==correction.originalBytes){
    throw new Error(`Boundary correction size mismatch for ${correction.address}.`);
  }
  entry.originalGhidraBytes=entry.bytes;
  entry.bytes=correction.correctedBytes;
  entry.boundaryEvidence=correction.evidence;
}

entries.sort((a,b)=>a.address.localeCompare(b.address));

mkdirSync(dirname(outputPath),{recursive:true});
writeFileSync(outputPath,JSON.stringify({
  source:'docs/native-main/functions.tsv plus data/native/native supplements',
  count:entries.length,
  ghidraCount:ghidraRows.length,
  discoveredCount:discovered.functions.length,
  boundaryCorrectionCount:boundaryCorrections.length,
  functions:entries
},null,2));
console.log(`Indexed ${entries.length} native functions (${discovered.functions.length} discovered, ${boundaryCorrections.length} boundary corrections).`);

