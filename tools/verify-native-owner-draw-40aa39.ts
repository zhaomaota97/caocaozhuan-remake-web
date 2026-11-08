import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  nativeApplyTileColor40aa39,
  type NativeTileObject
} from '../src/native/functions/ownerDraw';

interface NativeRemap {
  source?:string;
  width:number;
  height:number;
  channel0:number;
  channel1:number;
  channel2:number;
  transparent:number;
  mode:number;
}

function comparableRemap(remap:NativeRemap|undefined){
  if(!remap)return undefined;
  const {source:_source,...semantic}=remap;
  return semantic;
}

interface NativeRow {
  id:string;
  depth:number;
  valid:boolean;
  indexed:number;
  color:number;
  mode:number;
  infoBefore:number[];
  infoAfter:number[];
  palette:number[];
  result:number;
  remap:NativeRemap|null;
}

interface NativeDocument {
  rows:NativeRow[];
}

function firstDifference(expected:ArrayLike<number>,actual:ArrayLike<number>){
  const length=Math.max(expected.length,actual.length);
  for(let index=0;index<length;index++){
    if(expected[index]!==actual[index]){
      return {
        index,expected:expected[index],actual:actual[index]
      };
    }
  }
  return undefined;
}

const sourcePath=resolve('analysis/native-owner-draw-40aa39.json');
const document=JSON.parse(
  readFileSync(sourcePath,'utf8')
) as NativeDocument;
const mismatches:unknown[]=[];

for(const row of document.rows){
  const info=Uint8Array.from(row.infoBefore);
  const tile:NativeTileObject={
    bytes:new Uint8Array(0x38),
    info,
    pixels:new Uint8Array(1)
  };
  new DataView(tile.bytes.buffer).setUint32(0x18,row.valid?1:0,true);
  const indexed={
    drawMode:7,shift:0,
    source:new Uint8Array(0x13*4+4),
    sourceBase:0
  };
  indexed.source[0x12*4-2]=row.indexed;
  let remap:NativeRemap|undefined;
  const result=nativeApplyTileColor40aa39(
    tile,row.color,row.mode,indexed,{
      paletteBytes:()=>row.palette,
      depthHost:()=>({
        createDisplayDC:()=>0,
        deviceCaps:(_dc,index)=>index===0x0c?row.depth:0,
        deleteDC:()=>{}
      }),
      remapPixels:(
        _tile,width,height,channel0,channel1,channel2,transparent,mode
      )=>{
        remap={width,height,channel0,channel1,channel2,transparent,mode};
      }
    }
  );
  const infoDifference=firstDifference(row.infoAfter,info);
  if(
    result!==row.result||infoDifference
    ||JSON.stringify(remap)
      !==JSON.stringify(comparableRemap(row.remap??undefined))
  ){
    mismatches.push({
      id:row.id,result:{expected:row.result,actual:result},
      infoDifference,
      remap:{expected:row.remap,actual:remap}
    });
  }
}

const output={
  nativeEvidence:sourcePath,
  cases:document.rows.length,
  comparisonScope:(
    'portable return value, remap width/height/channels/transparent/mode '
    +'and in-place DIB bytes; process-local tile source pointer excluded'
  ),
  mismatches,
  passed:mismatches.length===0
};
const outputPath=resolve('analysis/native-owner-draw-40aa39-web-diff.json');
writeFileSync(outputPath,`${JSON.stringify(output,null,2)}\n`);
console.log(
  `0x40AA39 cases=${output.cases} mismatches=${mismatches.length} evidence=${outputPath}`
);
if(mismatches.length)process.exitCode=1;
