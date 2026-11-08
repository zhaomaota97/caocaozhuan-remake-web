import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import extraArgumentAdapters from
  '../data/native/native-call-arity-extra-arguments.mjs';

const root=resolve(import.meta.dirname,'..');
const sourceRoot=join(root,'src/native');
const pseudocodeRoot=join(root,'docs/native-main/pseudocode');

function files(directory,suffix){
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const path=join(directory,entry.name);
    return entry.isDirectory()
      ?files(path,suffix)
      :entry.name.endsWith(suffix)?[path]:[];
  });
}

function splitArguments(text){
  const argumentsList=[];
  let start=0;
  let parentheses=0;
  let brackets=0;
  let braces=0;
  let quote=null;
  let escaped=false;
  let lineComment=false;
  let blockComment=false;
  for(let index=0;index<text.length;index++){
    const character=text[index];
    const next=text[index+1];
    if(lineComment){
      if(character==='\n')lineComment=false;
      continue;
    }
    if(blockComment){
      if(character==='*'&&next==='/'){blockComment=false;index++;}
      continue;
    }
    if(quote){
      if(escaped){escaped=false;continue;}
      if(character==='\\'){escaped=true;continue;}
      if(character===quote)quote=null;
      continue;
    }
    if(character==='/'&&next==='/'){lineComment=true;index++;continue;}
    if(character==='/'&&next==='*'){blockComment=true;index++;continue;}
    if(character==='"'||character==="'"||character==='`'){
      quote=character;
      continue;
    }
    if(character==='(')parentheses++;
    else if(character===')')parentheses--;
    else if(character==='[')brackets++;
    else if(character===']')brackets--;
    else if(character==='{')braces++;
    else if(character==='}')braces--;
    else if(
      character===','
      &&parentheses===0&&brackets===0&&braces===0
    ){
      argumentsList.push(text.slice(start,index).trim());
      start=index+1;
    }
  }
  const tail=text.slice(start).trim();
  if(tail.length>0)argumentsList.push(tail);
  return argumentsList;
}

function balancedBody(text,openParenthesis){
  let depth=0;
  let quote=null;
  let escaped=false;
  let lineComment=false;
  let blockComment=false;
  for(let index=openParenthesis;index<text.length;index++){
    const character=text[index];
    const next=text[index+1];
    if(lineComment){
      if(character==='\n')lineComment=false;
      continue;
    }
    if(blockComment){
      if(character==='*'&&next==='/'){blockComment=false;index++;}
      continue;
    }
    if(quote){
      if(escaped){escaped=false;continue;}
      if(character==='\\'){escaped=true;continue;}
      if(character===quote)quote=null;
      continue;
    }
    if(character==='/'&&next==='/'){lineComment=true;index++;continue;}
    if(character==='/'&&next==='*'){blockComment=true;index++;continue;}
    if(character==='"'||character==="'"||character==='`'){
      quote=character;
      continue;
    }
    if(character==='(')depth++;
    else if(character===')'&&--depth===0){
      return text.slice(openParenthesis+1,index);
    }
  }
  return undefined;
}

function lineAt(text,offset){
  let line=1;
  for(let index=0;index<offset;index++){
    if(text.charCodeAt(index)===10)line++;
  }
  return line;
}

function normalizeAddress(value){
  return value.toLowerCase().replace(/^0x/,'').padStart(6,'0').slice(-6);
}

function parsePseudocode(){
  const signatures=new Map();
  for(const file of files(pseudocodeRoot,'.c')){
    const text=readFileSync(file,'utf8');
    const definition=/\bFUN_([0-9a-fA-F]{8})\s*\(/g;
    let match;
    while((match=definition.exec(text))!==null){
      const prefix=text.slice(Math.max(0,text.lastIndexOf('\n',match.index)+1),match.index);
      if(!/__(?:cdecl|thiscall|fastcall|stdcall)\b/.test(prefix))continue;
      const open=match.index+match[0].lastIndexOf('(');
      const body=balancedBody(text,open);
      if(body===undefined)continue;
      const convention=/__(cdecl|thiscall|fastcall|stdcall)\b/.exec(prefix)[1];
      const declaredArguments=splitArguments(body).length;
      signatures.set(normalizeAddress(match[1]),{
        address:`0x00${match[1].toUpperCase()}`,
        convention,
        declaredArguments,
        arguments:declaredArguments,
        evidence:file.slice(root.length+1).replaceAll('\\','/')
      });
      break;
    }
  }
  return signatures;
}

function parseTypeScriptCalls(){
  const calls=[];
  for(const file of files(sourceRoot,'.ts')){
    const text=readFileSync(file,'utf8');
    const call=/\bhost\.call\s*\(/g;
    let match;
    while((match=call.exec(text))!==null){
      const open=match.index+match[0].lastIndexOf('(');
      const body=balancedBody(text,open);
      if(body===undefined)continue;
      const argumentsList=splitArguments(body);
      const first=argumentsList[0]??'';
      const literal=/^['"]([0-9a-fA-F]+)['"]$/.exec(first);
      if(!literal)continue;
      calls.push({
        address:normalizeAddress(literal[1]),
        arguments:argumentsList.length-1,
        file:file.slice(root.length+1).replaceAll('\\','/'),
        line:lineAt(text,match.index)
      });
    }
  }
  return calls;
}

const signatures=parsePseudocode();
const overridePath=join(
  root,'data/native/native-call-arity-overrides.json'
);
let overrides=[];
try{
  overrides=JSON.parse(readFileSync(overridePath,'utf8')).overrides??[];
}catch{
  overrides=[];
}
for(const override of overrides){
  const signature=signatures.get(normalizeAddress(override.address));
  if(!signature)throw new Error(
    `Call-arity override ${override.address} has no pseudocode signature`
  );
  if(signature.arguments!==override.declaredArguments){
    throw new Error(
      `Call-arity override ${override.address} expected `+
      `${override.declaredArguments} declared arguments, `+
      `found ${signature.arguments}`
    );
  }
  signature.arguments=override.effectiveArguments;
  signature.override=override.reason;
}
const calls=parseTypeScriptCalls();
const adapterPath=join(
  root,'data/native/native-call-arity-adapters.json'
);
const adapterContracts=[
  ...(JSON.parse(readFileSync(adapterPath,'utf8')).contracts??[]),
  ...(extraArgumentAdapters.contracts??[])
];
const adapterByAddress=new Map();
for(const contract of adapterContracts){
  for(const address of contract.addresses){
    const normalized=normalizeAddress(address);
    const signature=signatures.get(normalized);
    if(!signature)throw new Error(
      `Call-arity adapter ${contract.id} address ${address} has no `+
      'pseudocode signature'
    );
    if(signature.convention!==contract.callingConvention)throw new Error(
      `Call-arity adapter ${contract.id} convention `+
      `${contract.callingConvention} does not match ${address} `+
      `${signature.convention}`
    );
    if(adapterByAddress.has(normalized))throw new Error(
      `Call-arity adapter address ${address} is claimed more than once`
    );
    adapterByAddress.set(normalized,contract);
  }
}
const mismatches=[];
for(const call of calls){
  const signature=signatures.get(call.address);
  if(!signature||signature.arguments===call.arguments)continue;
  const adapter=adapterByAddress.get(call.address);
  const suppliedExtra=Math.max(0,call.arguments-signature.arguments);
  const omitted=signature.arguments-call.arguments;
  if(adapter){
    if(
      omitted>=0
      &&(adapter.omittedArguments?.length??0)!==omitted
    )throw new Error(
      `Call-arity adapter ${adapter.id} omits `+
      `${adapter.omittedArguments?.length??0} arguments, but ${call.address} `+
      `${call.file}:${call.line} omits ${omitted}`
    );
    if(
      suppliedExtra>0
      &&(adapter.extraArguments?.length??0)!==suppliedExtra
    )throw new Error(
      `Call-arity adapter ${adapter.id} supplies `+
      `${adapter.extraArguments?.length??0} extra arguments, but `+
      `${call.address} ${call.file}:${call.line} supplies ${suppliedExtra}`
    );
  }
  mismatches.push({
    ...call,expected:signature.arguments,
    delta:call.arguments-signature.arguments,
    callingConvention:signature.convention,evidence:signature.evidence,
    adapterContract:adapter?.id??null
  });
}
const unclassified=mismatches.filter(row=>row.adapterContract===null);
if(unclassified.length>0){
  const first=unclassified[0];
  throw new Error(
    `Unclassified native call arity mismatch: ${first.address} `+
    `${first.file}:${first.line} expected ${first.expected}, `+
    `got ${first.arguments}`
  );
}

const byCallingConvention={};
const byDelta={};
const byAdapterContract={};
for(const row of mismatches){
  byCallingConvention[row.callingConvention]=
    (byCallingConvention[row.callingConvention]??0)+1;
  const key=`${row.callingConvention}:${row.delta}`;
  byDelta[key]=(byDelta[key]??0)+1;
  byAdapterContract[row.adapterContract]=
    (byAdapterContract[row.adapterContract]??0)+1;
}
const report={
  generated:`${new Date().toISOString().slice(0,10)}`,
  scope:
    'Static arity comparison for string-dispatched host.call sites against '+
    'recovered Ghidra signatures; implicit this, fastcall EDX carry and '+
    'host-adapter arguments are matched against explicit adapter contracts.',
  sourceCalls:calls.length,
  signatures:signatures.size,
  overrides:overrides.length,
  adapterContracts:adapterContracts.length,
  mismatches:mismatches.length,
  unclassifiedMismatches:unclassified.length,
  byCallingConvention,
  byDelta,
  byAdapterContract,
  rows:mismatches
};
const output=resolve(
  argument('--output',join(root,'data/native/native-call-arity-audit.json'))
);
mkdirSync(dirname(output),{recursive:true});
writeFileSync(output,`${JSON.stringify(report,null,2)}\n`);
console.log(
  `Native call arity audit: ${report.sourceCalls} calls, `+
  `${report.signatures} signatures, ${report.mismatches} adapter-contracted `+
  `mismatches, ${report.unclassifiedMismatches} unclassified.`
);
for(const row of mismatches.slice(0,30)){
  console.log(
    `${row.address} ${row.file}:${row.line} expected ${row.expected}, got ${row.arguments}`
  );
}

function argument(name,fallback){
  const index=process.argv.indexOf(name);
  return index>=0&&process.argv[index+1]?process.argv[index+1]:fallback;
}
