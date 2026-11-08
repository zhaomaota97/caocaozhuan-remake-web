import {
  existsSync,readFileSync,readdirSync,writeFileSync,mkdirSync
} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const sourceRoot=join(root,'src/native');
const outputPath=join(root,'analysis/native-function-metadata-audit.json');

function files(directory){
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const path=join(directory,entry.name);
    return entry.isDirectory()?files(path):entry.name.endsWith('.ts')?[path]:[];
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
    if(code===34||code===39||code===96){quote=character;continue;}
    if(character===open)depth++;
    else if(character===close&&--depth===0){
      return text.slice(openIndex+1,index);
    }
  }
  return undefined;
}

const normalize=address=>address.toLowerCase().padStart(8,'0').slice(-8);
const rows=[];
for(const file of files(sourceRoot)){
  const text=readFileSync(file,'utf8');
  const marker='defineNativeFunction(';
  let cursor=0;
  while(true){
    const markerIndex=text.indexOf(marker,cursor);
    if(markerIndex<0)break;
    const open=markerIndex+marker.length-1;
    const argumentsText=balanced(text,open,'(',')');
    if(argumentsText===undefined)break;
    const addressMatch=/address\s*:\s*[']0x([0-9a-fA-F]+)[']/.exec(argumentsText);
    if(addressMatch){
      const address=normalize(addressMatch[1]);
      const evidence=[...argumentsText.matchAll(
        /docs\/native-main\/pseudocode\/([0-9a-fA-F]{8})\.c/g
      )].map(match=>normalize(match[1]));
      const declarationStart=Math.max(0,markerIndex-180);
      const declaration=/export\s+const\s+([A-Za-z_$][\w$]*)/.exec(
        text.slice(declarationStart,markerIndex)
      );
      rows.push({
        address:`0x${address.toUpperCase()}`,name:declaration?.[1],
        file:file.slice(root.length+1).split('\\').join('/'),
        evidence:evidence.map(value=>`0x${value.toUpperCase()}`),
        pseudocodeFileExists:existsSync(join(
          root,'docs/native-main/pseudocode',`${address}.c`
        )),
        status:evidence.length===0?'no-explicit-pseudocode'
          :evidence.includes(address)?'match':'address-evidence-mismatch'
      });
    }
    cursor=open+argumentsText.length+2;
  }
}
const report={
  generated:new Date().toISOString().slice(0,10),
  scope:'Registered address compared with explicit pseudocode evidence paths in the same defineNativeFunction metadata.',
  registrations:rows.length,
  withExplicitPseudocode:rows.filter(row=>row.evidence.length>0).length,
  matching:rows.filter(row=>row.status==='match').length,
  mismatches:rows.filter(row=>row.status==='address-evidence-mismatch').length,
  noExplicitPseudocode:rows.filter(row=>row.status==='no-explicit-pseudocode').length,
  noExplicitButFileExists:rows.filter(row=>
    row.status==='no-explicit-pseudocode'&&row.pseudocodeFileExists
  ).length,
  explicitEvidenceFileMissing:rows.filter(row=>
    row.status==='match'&&!row.pseudocodeFileExists
  ).length,
  rows
};
mkdirSync(dirname(outputPath),{recursive:true});
writeFileSync(outputPath,JSON.stringify(report,null,2)+String.fromCharCode(10));
console.log(
  'Native function metadata audit: '+report.matching+' match, '+
  report.mismatches+' mismatch, '+report.noExplicitPseudocode+
  ' without explicit pseudocode evidence.'
);
for(const row of rows.filter(row=>row.status==='address-evidence-mismatch')){
  console.log(row.address+' '+row.name+' '+row.file+' evidence '+row.evidence.join(','));
}
