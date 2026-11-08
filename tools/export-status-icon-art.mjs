import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const mappingPath=resolve(root,'data/mappings/status-icon-art.json');
const raw=readFileSync(resolve(root,'..','sanguozhi','Mark.e5'));
const mapping=JSON.parse(readFileSync(mappingPath,'utf8'));

if(raw.length!==0x1c7e0)throw new Error(`Unexpected Mark.e5 size ${raw.length}`);

mapping.rows=mapping.rows.map(row=>{
  const indices=raw.subarray(row.offset,row.offset+row.width*row.height);
  if(indices.length!==row.width*row.height){
    throw new Error(`Status icon 0x${row.offset.toString(16)} is truncated`);
  }
  return {
    ...row,
    sha256:createHash('sha256').update(indices).digest('hex'),
    indicesBase64:Buffer.from(indices).toString('base64')
  };
});

writeFileSync(mappingPath,`${JSON.stringify(mapping,null,2)}\n`);
console.log(`Exported ${mapping.rows.length} raw MARK status-index sprites`);
