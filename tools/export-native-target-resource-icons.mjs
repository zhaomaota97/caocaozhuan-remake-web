import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';

const source='tests/fixtures/native-target-resource-panel/resource-bank-palette.bin';
const output='data/mappings/native-target-resource-icons.json';
const bank=readFileSync(source);
const resources=[
  {barKind:3,paletteBase:0x10,offset:0x00,width:8,height:8},
  {barKind:0,paletteBase:0x50,offset:0x80,width:8,height:8},
  {barKind:1,paletteBase:0x40,offset:0x40,width:8,height:8},
  {barKind:2,paletteBase:0x70,offset:0x140,width:8,height:8},
  {kind:0,paletteBase:0x20,offset:0x180,width:24,height:24},
  {kind:1,paletteBase:0x10,offset:0x3c0,width:24,height:24},
  {kind:2,paletteBase:0x50,offset:0x600,width:24,height:24},
  {itemSlot:0,paletteBase:0x40,offset:0x1a9c0,width:16,height:16},
  {itemSlot:1,paletteBase:0x50,offset:0x1aac0,width:16,height:16}
].map(row=>{
  const size=row.width*row.height;
  const bytes=bank.subarray(row.offset,row.offset+size);
  if(bytes.length!==size)throw new Error(`truncated resource 0x${row.offset.toString(16)}`);
  return {...row,bytes:size,base64:bytes.toString('base64')};
});
const document={
  source:'Ekd5.exe live DAT_004AEB50 bank captured at 0x450036',
  capture:'analysis/live-startup-20261030-143625',
  sourceSha256:createHash('sha256').update(bank).digest('hex'),
  encoding:'eight-bit row-major palette indices',
  colorRule:'byte is the native display-palette index; paletteBase records the ramp anchor',
  paletteEvidence:
    'analysis/live-startup-20261030-155846/target-panel-runtime-palette.bin',
  resources
};
writeFileSync(output,JSON.stringify(document,null,2)+'\n');
console.log(`Exported ${resources.length} native target-resource masks`);
