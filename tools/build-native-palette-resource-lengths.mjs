import {readFileSync,writeFileSync} from 'node:fs';

const root='public/assets/native-extracted/runtime-game';
const output='data/mappings/native-palette-resource-lengths.json';

function resourceLengths(file){
  const bytes=readFileSync(`${root}/${file}`);
  if(bytes.subarray(0,4).toString('ascii')!=='Ls12'){
    throw new Error(`${file} is not an Ls12 container`);
  }
  const lengths=[];
  for(let offset=0x110;offset+12<=bytes.length;offset+=12){
    const compressed=bytes.readUInt32BE(offset);
    const decoded=bytes.readUInt32BE(offset+4);
    const dataOffset=bytes.readUInt32BE(offset+8);
    if(compressed===0||dataOffset<0x110||dataOffset+compressed>bytes.length)break;
    lengths.push(decoded);
  }
  return lengths;
}

const document={
  source:'public/assets/native-extracted/runtime-game/{Pmpalet,Spalet}.e5 Ls12 index',
  scope:'native decoded resource lengths; short resources retain the preceding 768-byte runtime palette tail',
  pmpalet:resourceLengths('Pmpalet.e5'),
  spalet:resourceLengths('Spalet.e5')
};
writeFileSync(output,`${JSON.stringify(document,null,2)}\n`);
console.log(output);
