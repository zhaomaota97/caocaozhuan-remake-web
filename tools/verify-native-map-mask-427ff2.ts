import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  nativeRenderMapOverlay
} from '../src/native/functions/bitmapIndexOps';

interface NativeCase {
  id:string;
  words:string;
  tileIndices:string;
  tileIndexCount:number;
  rowStride:number;
  startX:number;
  calls:Array<Array<string|number>>;
}

interface NativeDocument {
  rows:NativeCase[];
}

function u16Values(hex:string):Uint16Array{
  const bytes=Uint8Array.from(
    hex.match(/../g)?.map(value=>Number.parseInt(value,16))??[]
  );
  const values=new Uint16Array(bytes.length/2);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let index=0;index<values.length;index++){
    values[index]=view.getUint16(index*2,true);
  }
  return values;
}

const sourcePath=resolve('analysis/native-map-mask-427ff2.json');
const document=JSON.parse(
  readFileSync(sourcePath,'utf8')
) as NativeDocument;
const mismatches:unknown[]=[];
for(const row of document.rows){
  const words=u16Values(row.words);
  const tileIndices=u16Values(row.tileIndices);
  if(tileIndices.length!==row.tileIndexCount){
    mismatches.push({
      id:row.id,inputError:'tile-index count mismatch',
      expected:row.tileIndexCount,actual:tileIndices.length
    });
    continue;
  }
  const calls:Array<Array<string|number>>=[];
  let lastResourceOffset=0;
  nativeRenderMapOverlay({
    words,tileIndices,rowStride:row.rowStride,startX:row.startX,
    call:(address,...args)=>{
      if(address==='47fa40'){
        lastResourceOffset=Number(args[1])>>>0;
        calls.push([address,lastResourceOffset]);
        return lastResourceOffset;
      }
      if(address==='47e09b'){
        calls.push([
          address,Number(args[0]),Number(args[1]),Number(args[2]),
          Number(args[3]),lastResourceOffset
        ]);
        return 0;
      }
      calls.push([address,...args.map(value=>Number(value))]);
      return 0;
    }
  });
  const expected=JSON.stringify(row.calls);
  const actual=JSON.stringify(calls);
  if(expected!==actual){
    let mismatchIndex=0;
    while(
      mismatchIndex<row.calls.length&&mismatchIndex<calls.length
      &&JSON.stringify(row.calls[mismatchIndex])
        ===JSON.stringify(calls[mismatchIndex])
    )mismatchIndex++;
    mismatches.push({
      id:row.id,mismatchIndex,
      expectedLength:row.calls.length,actualLength:calls.length,
      expected:row.calls.slice(mismatchIndex,mismatchIndex+4),
      actual:calls.slice(mismatchIndex,mismatchIndex+4)
    });
  }
}
const output={
  nativeEvidence:sourcePath,
  cases:document.rows.length,
  comparisonScope:(
    'complete 0x427FF2 leaf-call order and every 8x8 blit coordinate, '
    +'tile resource offset, return skeleton and clip boundary'
  ),
  mismatches,
  passed:mismatches.length===0
};
const outputPath=resolve('analysis/native-map-mask-427ff2-web-diff.json');
writeFileSync(outputPath,`${JSON.stringify(output,null,2)}\n`);
console.log(
  `0x427FF2 cases=${output.cases} mismatches=${mismatches.length} `
  +`evidence=${outputPath}`
);
if(mismatches.length)process.exitCode=1;
