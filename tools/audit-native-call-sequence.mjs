import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const sourceRoot=join(root,'src/native');
const callsPath=join(root,'docs/native-main/calls.tsv');
const outputPath=join(root,'analysis/native-call-sequence-audit.json');
const symbolicCallAddresses=new Map([
  ['MoveToXY','40ebd7'],
  // NativeTextStateHost.drawGlyph is the browser raster/blit adapter for the
  // registered 0x40F548 glyph renderer; every occurrence is a host sink.
  ['drawGlyph','40f548'],
  ['nativeDialogDword04','455da8'],
  ['nativeDialogDword08','455dcf'],
  ['nativeSetRecordDword00_455d93','455d93'],
  ['nativeFindMenuListItem','463fda']
]);
// Manually reviewed in native-call-sequence-candidate-triage-20261107.md.
const typedEquivalentTargets=new Set([
  '403340','403360','4065a0','4065d0','406610','406650','4066e0',
  '4032b0','4032d0',
  '407126','407157','407188','4071b9','4071ea','40721b','40724a','42a910',
  '40b922','40e090','40ebd7','40ec84','40ecbc','40ecf4','40ed0a',
  '40ed36','410950','418c90','41e5c2','41e5db','41e5f6','41e68f',
  '41fb35','41fc89','425c48','42c4e0','42c557','43e320','43f8be',
  '44a1d4','44fa1f','44fa7e','45f670','4746ad','47d239','47eac4',
  '47fa40','47fad0','47fb32','47fc5a','4813c0',
  '40be60','40faa0','4183f7','418cd0','418dd0','4192c5','425ad0',
  '4268aa','4268bc','426aa8','42a990','42f699','443aed','455e44',
  '455e6b','472c90','477adc','479a01','480b30','47fd13','44f8f0'
  ,'45f710','41c2b0','47fa9e','454003','463cfb','480fe0','40e1d0',
  '480b90','451a93','451aa4','42c56b'
  ,'44c38b','426abd','426bb6','426a3c','4297a8','43b490','43b470',
  '47fc7d','44f7b0','47963c','479694','471fde','40b540','428a69',
  '4075a7','4289f8','41a0a4','4729c0','47fca0','4811a0','4306aa',
  '441744','47c883','47d308','402544','4036c0','483e20','4819e0'
  ,'40b8b0','475f45','42f7f0'
  ,'43e4d6','43e69f','45b850','45b870','45b890','45b8b0','45b8d0',
  '45b8f0','4066c0','418da0','43f6cd','43f70e','43fcc9'
  ,'480ff0','461c70','47cae3'
  // Compiler stack-probe used by 0x45137C's 0x1000-byte local surface.
  ,'481160'
]);

function files(directory,suffix){
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const path=join(directory,entry.name);
    return entry.isDirectory()
      ?files(path,suffix)
      :entry.name.endsWith(suffix)?[path]:[];
  });
}

function balanced(text,openIndex,open,close){
  let depth=0,quote=null;
  for(let index=openIndex;index<text.length;index++){
    const character=text[index];
    if(quote){
      if(character===quote)quote=null;
      continue;
    }
    const code=character.charCodeAt(0);
    if(code===34||code===39||code===96){
      quote=character;
      continue;
    }
    if(character===open)depth++;
    else if(character===close&&--depth===0){
      return text.slice(openIndex+1,index);
    }
  }
  return undefined;
}

function normalize(address){
  return address.toLowerCase().replace(/^0x/,'').padStart(6,'0').slice(-6);
}

function collectCallTargets(text){
  const calls=[],identifiers=[];
  const callExpressionPattern=/\.call\s*\(\s*([^)]*)/g;
  let expression;
  while((expression=callExpressionPattern.exec(text))!==null){
    const argument=expression[1];
    const addressPattern=/[']([0-9a-fA-F]{5,8})[']/g;
    let address;
    while((address=addressPattern.exec(argument))!==null){
      calls.push(normalize(address[1]));
    }
    const symbolicPattern=/[']([A-Za-z_$][\w$]*)[']/g;
    let symbolic;
    while((symbolic=symbolicPattern.exec(argument))!==null){
      const mapped=symbolicCallAddresses.get(symbolic[1]);
      if(mapped)calls.push(mapped);
    }
  }
  const identifierPattern=/\b([A-Za-z_$][\w$]*)\s*\(/g;
  let identifier;
  while((identifier=identifierPattern.exec(text))!==null){
    identifiers.push(identifier[1]);
    const symbolic=symbolicCallAddresses.get(identifier[1]);
    if(symbolic)calls.push(symbolic);
    const suffix=/([0-9a-fA-F]{5,8})$/.exec(identifier[1]);
    if(suffix)calls.push(normalize(suffix[1]));
  }
  return {calls,identifiers};
}

function loadFunctionBodies(text){
  const bodies=new Map();
  const pattern=/\bfunction\s*\*?\s+([A-Za-z_$][\w$]*)\s*\(/g;
  let match;
  while((match=pattern.exec(text))!==null){
    const open=text.indexOf('(',match.index);
    const parameters=balanced(text,open,'(',')');
    if(parameters===undefined)continue;
    const brace=text.indexOf('{',open+parameters.length+2);
    if(brace<0)continue;
    const body=balanced(text,brace,'{','}');
    if(body===undefined)continue;
    bodies.set(match[1],collectCallTargets(body));
  }
  return bodies;
}

function loadNativeCalls(){
  const calls=new Map();
  for(const line of readFileSync(callsPath,'utf8').split(/\r?\n/)){
    const [caller,target]=line.trim().split(/\s+/);
    if(!caller||!target)continue;
    const key=normalize(caller);
    const targetKey=normalize(target);
    if(targetKey.startsWith('0000'))continue;
    if(!calls.has(key))calls.set(key,[]);
    calls.get(key).push(targetKey);
  }
  return calls;
}

function loadRegisteredFunctions(){
  const rows=[];
  for(const file of files(sourceRoot,'.ts')){
    const text=readFileSync(file,'utf8');
    const localBodies=loadFunctionBodies(text);
    const marker='defineNativeFunction(';
    let cursor=0;
    while(true){
      const markerIndex=text.indexOf(marker,cursor);
      if(markerIndex<0)break;
      const open=markerIndex+marker.length-1;
      const argumentsText=balanced(text,open,'(',')');
      if(argumentsText===undefined)break;
      const addressMatch=/address\s*:\s*[']0x([0-9a-fA-F]+)[']/.exec(
        argumentsText
      );
      if(addressMatch){
        const collected=collectCallTargets(argumentsText);
        const calls=collected.calls;
        const identifiers=collected.identifiers;
        const declarationStart=Math.max(0,markerIndex-160);
        const declaration=/export\s+const\s+([A-Za-z_$][\w$]*)/.exec(
          text.slice(declarationStart,markerIndex)
        );
        const expandedCalls=[...calls];
        const expandedIdentifiers=[...identifiers];
        const pending=[...identifiers],seenHelpers=new Set();
        while(pending.length>0){
          const helperName=pending.pop();
          if(!helperName||seenHelpers.has(helperName))continue;
          seenHelpers.add(helperName);
          const helper=localBodies.get(helperName);
          if(!helper)continue;
          expandedCalls.push(...helper.calls);
          expandedIdentifiers.push(...helper.identifiers);
          pending.push(...helper.identifiers);
        }
        rows.push({
          address:normalize(addressMatch[1]),
          file:file.slice(root.length+1).split('\\').join('/'),
          name:declaration?declaration[1]:undefined,
          calls:expandedCalls,identifiers:expandedIdentifiers
        });
      }
      cursor=open+argumentsText.length+2;
    }
  }
  return rows;
}

const nativeCalls=loadNativeCalls();
const registered=loadRegisteredFunctions();
const registeredByName=new Map(registered
  .filter(row=>row.name)
  .map(row=>[row.name,row.address]));
for(const file of files(sourceRoot,'.ts')){
  const text=readFileSync(file,'utf8');
  const aliasPattern=
    /export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*[^;\n]*[']0x([0-9a-fA-F]{5,8})[']/g;
  let alias;
  while((alias=aliasPattern.exec(text))!==null){
    registeredByName.set(alias[1],normalize(alias[2]));
  }
  const definitionAliasPattern=
    /export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*defineNativeFunction\([\s\S]*?address\s*:\s*[']0x([0-9a-fA-F]{5,8})[']/g;
  while((alias=definitionAliasPattern.exec(text))!==null){
    registeredByName.set(alias[1],normalize(alias[2]));
  }
}
for(const row of registered){
  for(const identifier of row.identifiers){
    const target=registeredByName.get(identifier);
    if(target)row.calls.push(target);
  }
}
const seen=new Set();
const duplicateRegistrations=[];
const compared=[];
const missing=[];
const omissionRows=[];
for(const row of registered){
  if(seen.has(row.address))duplicateRegistrations.push(row);
  seen.add(row.address);
  const expected=nativeCalls.get(row.address);
  if(!expected||expected.length===0)continue;
  const actual=new Set(row.calls);
  const allOmitted=[...new Set(expected)].filter(target=>!actual.has(target));
  const omitted=allOmitted.filter(target=>!typedEquivalentTargets.has(target));
  const classifiedOmitted=allOmitted.filter(
    target=>typedEquivalentTargets.has(target)
  );
  compared.push({...row,expected:[...new Set(expected)],actual:[...actual]});
  if(allOmitted.length>0){
    const uniqueExpected=[...new Set(expected)];
    const matched=[...actual].filter(target=>uniqueExpected.includes(target));
    const omissionRow={
      ...row,calls:[...actual],expected:uniqueExpected,matched,
      coverageRatio:matched.length/uniqueExpected.length,
      omitted,classifiedOmitted,allOmitted
    };
    omissionRows.push(omissionRow);
    if(omitted.length>0){
      missing.push(omissionRow);
    }
  }
}

const candidates=missing.filter(row=>
  row.calls.length>0&&row.coverageRatio>=0.75&&row.omitted.length<=8
).sort((left,right)=>
  right.coverageRatio-left.coverageRatio
  ||left.omitted.length-right.omitted.length
  ||left.address.localeCompare(right.address)
);
const coverageBands={
  high:missing.filter(row=>row.coverageRatio>=0.75).length,
  medium:missing.filter(row=>
    row.coverageRatio>=0.4&&row.coverageRatio<0.75
  ).length,
  low:missing.filter(row=>row.coverageRatio<0.4).length,
  mediumEdges:missing.filter(row=>
    row.coverageRatio>=0.4&&row.coverageRatio<0.75
  ).reduce((sum,row)=>sum+row.omitted.length,0),
  lowEdges:missing.filter(row=>row.coverageRatio<0.4)
    .reduce((sum,row)=>sum+row.omitted.length,0)
};
const report={
  generated:new Date().toISOString().slice(0,10),
  scope:
    'Set-level comparison of direct native call targets from calls.tsv with '+
    'string-dispatched host.call targets inside defineNativeFunction bodies. '+
    'This catches omitted calls but does not prove branch order.',
  registeredFunctions:registered.length,
  functionsWithNativeCalls:compared.length,
  nativeCallEdges:compared.reduce((sum,row)=>sum+row.expected.length,0),
  matchedEdges:compared.reduce((sum,row)=>sum+row.actual.filter(
    target=>row.expected.includes(target)
  ).length,0),
  functionsWithOmissions:omissionRows.length,
  omittedFunctions:omissionRows.reduce((sum,row)=>sum+row.allOmitted.length,0),
  unclassifiedFunctions:missing.length,
  unclassifiedEdges:missing.reduce((sum,row)=>sum+row.omitted.length,0),
  classifiedEquivalentEdges:compared.reduce((sum,row)=>
    sum+[...new Set(nativeCalls.get(row.address)??[])].filter(
      target=>typedEquivalentTargets.has(target)&&!row.actual.includes(target)
    ).length,0),
  candidateFunctions:candidates.length,
  coverageBands,
  duplicateRegistrations:duplicateRegistrations.map(row=>({
    address:row.address,file:row.file
  })),
  rows:candidates,
  allRows:omissionRows.sort((left,right)=>
    right.allOmitted.length-left.allOmitted.length
    ||left.address.localeCompare(right.address)
  )
};

mkdirSync(dirname(outputPath),{recursive:true});
writeFileSync(outputPath,JSON.stringify(report,null,2)+String.fromCharCode(10));
console.log(
  'Native call-sequence audit: '+report.functionsWithNativeCalls+
  ' functions, '+report.matchedEdges+'/'+report.nativeCallEdges+
  ' direct targets retained, '+report.functionsWithOmissions+
  ' functions with omissions, '+report.candidateFunctions+
  ' high-coverage candidate functions.'
);
for(const row of report.rows.slice(0,40)){
  console.log(
    row.address+' '+row.file+': missing '+row.omitted.join(',')
  );
}
