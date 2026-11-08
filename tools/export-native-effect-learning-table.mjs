import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const source=resolve(
  root,'public/assets/native-extracted/Data/resource_0005.bin'
);
const recordSize=0x46;
const rowCount=0x44;
const bytes=readFileSync(source);
const required=recordSize*rowCount;
if(bytes.length<required){
  throw new Error(
    `${source} is ${bytes.length} bytes; native table requires ${required}`
  );
}
const table=bytes.subarray(0,required);
const output=resolve(
  root,'data/mappings/native-effect-learning-table.json'
);
writeFileSync(output,JSON.stringify({
  source:'public/assets/native-extracted/Data/resource_0005.bin',
  nativeAddress:'0x004af4c0',
  loader:'0x0041b84f',
  recordSize,
  rowCount,
  bytesBase64:table.toString('base64')
},null,2)+'\n');
console.log(`Exported ${rowCount} native command records (${required} bytes).`);
