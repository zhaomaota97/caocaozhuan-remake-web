import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const sourcePath=join(root,'src/native/functions/recordFields.ts');
const pseudocodeRoot=join(root,'docs/native-main/pseudocode');
const outputPath=join(root,'analysis/native-field-accessor-audit.json');
const source=readFileSync(sourcePath,'utf8');

const declaration=
  /export\s+const\s+(\w+)\s*=\s*(byte|word|dword)(Getter|Setter)\(\s*'0x([0-9a-fA-F]+)'\s*,\s*'([^']+)'\s*,\s*(0x[0-9a-fA-F]+)\s*\)/g;
const widths={byte:1,word:2,dword:4};
const parseOffset=(value)=>value.startsWith('0x')
  ?Number.parseInt(value,16):Number.parseInt(value,10);
const rows=[];
let match;
while((match=declaration.exec(source))!==null){
  const [name,kind,access,address,evidence,offsetText]=match.slice(1);
  const offset=Number.parseInt(offsetText,16);
  const file=address.toLowerCase().padStart(8,'0')+'.c';
  let text='';
  try{text=readFileSync(join(pseudocodeRoot,file),'utf8');}catch{}
  const cast=/undefined([124])|unsigned\s+char|char|ushort|uint|int/g;
  const observedCast=cast.exec(text)?.[0];
  const castWidth=observedCast?.startsWith('undefined')
    ?Number(observedCast.at(-1))
    :observedCast==='ushort'?2
      :observedCast==='uint'||observedCast==='int'?4
        :observedCast?1:undefined;
  const accessPattern=/\(\s*(?:(?:\(int\)\s*)?(?:param_1|this))\s*\+\s*(0x[0-9a-fA-F]+|\d+)\s*\)/;
  const observedOffsetText=accessPattern.exec(text)?.[1];
  const directAccess=/(?:return\s+\*param_1|\*\s*\(\s*(?:undefined[124]|char|ushort|uint|int|[A-Za-z_]\w*)\s*\*\s*\)\s*(?:this|param_1)\b)/.test(text);
  const observedOffset=observedOffsetText
    ?parseOffset(observedOffsetText):directAccess?0:undefined;
  rows.push({
    address:`0x${address.toUpperCase().padStart(8,'0')}`,
    evidence,name,kind,access,offset,
    width:widths[kind],pseudocode:file,
    observedOffset,observedCast,observedWidth:castWidth,
    status:!text?'missing-pseudocode'
      :observedOffset===undefined||castWidth===undefined?'unresolved'
      :observedOffset===offset&&castWidth===widths[kind]
        ?'match':'mismatch'
  });
}

const report={
  generated:new Date().toISOString().slice(0,10),
  scope:
    'Field factory address, access width and byte offset compared directly '+
    'with the corresponding native pseudocode function.',
  accessors:rows.length,
  matches:rows.filter(row=>row.status==='match').length,
  mismatches:rows.filter(row=>row.status==='mismatch').length,
  unresolved:rows.filter(row=>row.status==='unresolved').length,
  missingPseudocode:rows.filter(row=>row.status==='missing-pseudocode').length,
  rows
};
mkdirSync(dirname(outputPath),{recursive:true});
writeFileSync(outputPath,JSON.stringify(report,null,2)+String.fromCharCode(10));
console.log(
  'Native field accessor audit: '+report.matches+' match, '+
  report.mismatches+' mismatch, '+report.unresolved+' unresolved, '+
  report.missingPseudocode+' missing pseudocode.'
);
for(const row of rows.filter(row=>row.status==='mismatch')){
  console.log(
    row.name+' '+row.address+' expected '+row.access+':'+row.offset+
    ' observed '+row.observedOffset+'/'+row.observedWidth
  );
}
