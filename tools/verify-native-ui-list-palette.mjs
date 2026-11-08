import {readFile,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';


const root=resolve(import.meta.dirname,'..');
const directory=join(root,'public','assets','native-extracted','Pmpalet');
const labels=[
  'normalEvenBackground','normalOddBackground','normalEvenText',
  'normalOddText','selectedBackground','selectedUnavailableBackground',
  'unavailableText'
];
const wanted=[0x13,0x15,0x1e,0,0xaa,0x14,0x18];
const expected=[
  'e0e0e0','c0c0c0','202020','000000','901060','d0d0d0','909090'
];
const files=(await readdir(directory))
  .filter(name=>/^resource_\d+\.bin$/.test(name))
  .sort();
const variants=new Map();
for(const name of files){
  const bytes=await readFile(join(directory,name));
  if(bytes.length<0xaa*3+3){
    throw new Error(`${name} is too short for UI palette index 0xaa`);
  }
  const values=wanted.map(index=>{
    if(index===0)return '000000';
    // DAT_00497770 stores the high nibble of each PMPALET byte. 0x40AA39
    // later expands that nibble with `value << 4`, which is equivalent to
    // preserving the resource byte's high nibble here.
    const red=bytes[index*3]&0xf0;
    const green=bytes[index*3+1]&0xf0;
    const blue=bytes[index*3+2]&0xf0;
    return [red,green,blue]
      .map(value=>value.toString(16).padStart(2,'0')).join('');
  });
  const key=values.join(',');
  variants.set(key,(variants.get(key)??0)+1);
}
if(variants.size!==1){
  throw new Error(`UI list palette differs across resources: ${JSON.stringify([...variants])}`);
}
const actual=[...variants.keys()][0].split(',');
if(actual.join(',')!==expected.join(',')){
  throw new Error(`Unexpected UI list palette ${actual.join(',')}, expected ${expected.join(',')}`);
}
console.log(JSON.stringify({
  resources:files.length,
  paletteExpandedColors:Object.fromEntries(
    labels.map((label,index)=>[label,`#${actual[index]}`])
  ),
  finalTileBoundary:
    '0x4646AF/0x46A1A3 feed these values to the 0x40A83B/0x40AA39/0x40AD27 48x48 brush path; palette colors are not final row pixels',
  evidence:'0x463BAD, 0x464599, 0x40AA39; live DAT_00497770; PMPALET.E5'
},null,2));
