import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'..');
const baseUrl=process.argv.find(value=>value.startsWith('--url='))
  ?.slice('--url='.length)??'http://127.0.0.1:5175';
const fixture=resolve(
  root,
  process.argv.find(value=>value.startsWith('--native='))
    ?.slice('--native='.length)
    ??'analysis/native-unit-placement-success/S_33.json'
);
const skipPlacementCalls=process.argv.includes('--skip-placement-calls');
const native=JSON.parse(await readFile(fixture,'utf8'));
if(!native.placement)throw new Error(
  'Native unit-placement fixture is missing its placement transaction'
);

const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:880}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
let web;
try{
  await page.goto(`${baseUrl}/?scenario=${native.scenario}&skipStory=1`);
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:45_000}
  );
  web=await page.evaluate(async(request)=>{
    const port=window.nativePort,session=port.session,memory=port.state.memory;
    const slot=request.slot,address=0x004b2c50+slot*0x24;
    const beforeOccupancy=[...port.state.occupancy];
    memory.writeU8(address+0x0c,3);
    await session.placeNativeActor(
      request.unitId,request.x,request.y,request.direction,request.frame
    );
    const actors=[];
    for(let index=0;index<115;index++){
      const offset=0x004b2c50-memory.base+index*0x24;
      actors.push(Array.from(memory.bytes.subarray(offset,offset+0x24)));
    }
    return {
      actors,occupancy:[...port.state.occupancy],beforeOccupancy,
      configs:port.state.nativeScenarioConfigRecords.map(
        record=>Array.from(record.bytes)
      ),
      palette:[...port.renderer.nativeScenePalette],
      placement:session.actorPlacementTrace.at(-1),
      placements:[...session.actorPlacementTrace]
    };
  },{
    slot:native.placement.slot,unitId:native.placement.unitId,
    x:native.placement.x,y:native.placement.y,
    direction:native.placement.direction,frame:native.placement.resourceFrame
  });
}finally{
  await page.close();
  await browser.close();
}

const placementSlot=native.placement.slot;
const expectedActor=native.placement.actor;
const actualActor=web.actors[placementSlot];
const actorMismatches=Buffer.compare(
  Buffer.from(expectedActor),Buffer.from(actualActor)
)?[{slot:placementSlot,expected:expectedActor,actual:actualActor}]:[];

const occupancyMismatches=[];
const beforeOccupancy=native.placement.beforeOccupancy;
for(let index=0;index<beforeOccupancy.length;index++){
  const expectedChanged=beforeOccupancy[index]!==native.occupancy[index];
  const actualChanged=web.beforeOccupancy[index]!==web.occupancy[index];
  if(expectedChanged||actualChanged){
    if(native.occupancy[index]!==web.occupancy[index]){
      occupancyMismatches.push({
        offset:index,before:beforeOccupancy[index],
        expected:native.occupancy[index],actual:web.occupancy[index]
      });
    }
  }
}

const nativeState=Buffer.from(native.stateHex,'hex');
const configMismatches=[];
for(let slot=0;slot<0x73;slot++){
  // 0x4591A1 consumes/writes the 12-byte actor-config prefix. The remaining
  // 0x34 bytes in this runtime window are scenario state owned by prior EEX
  // commands, outside the placement transaction replayed by this verifier.
  const expected=Array.from(nativeState.subarray(
    0x2044+slot*0x40,0x2044+slot*0x40+0x0c
  ));
  const actual=web.configs[slot].slice(0,0x0c);
  if(Buffer.compare(Buffer.from(expected),Buffer.from(actual))){
    configMismatches.push({slot,expected,actual});
  }
}

const expectedPlacement={
  unitId:native.placement.unitId,x:native.placement.x,
  y:native.placement.y,direction:native.placement.direction,
  result:native.placement.result,afterStatus:native.placement.afterStatus
};
const actualPlacement={
  unitId:web.placement.unitId,x:web.placement.x,
  y:web.placement.y,direction:web.placement.direction,
  result:web.placement.result,afterStatus:web.placement.afterStatus
};
const placementMismatches=[];
for(const key of Object.keys(expectedPlacement)){
  if(JSON.stringify(expectedPlacement[key])!==JSON.stringify(
    actualPlacement[key]
  )){
    placementMismatches.push({
      key,expected:expectedPlacement[key],actual:actualPlacement[key]
    });
  }
}

const expectedPlacements=(native.actorPlacements??[]).map(row=>({
  unitId:row.unitId,x:row.x,y:row.y,direction:row.direction,result:row.result
}));
const actualPlacements=web.placements.map(row=>({
  unitId:row.unitId,x:row.x,y:row.y,direction:row.direction,result:row.result
}));
const placementTraceMismatches=[];
for(let index=0;index<Math.max(
  expectedPlacements.length,actualPlacements.length
);index++){
  if(JSON.stringify(expectedPlacements[index])!==JSON.stringify(
    actualPlacements[index]
  ))placementTraceMismatches.push({
    index,expected:expectedPlacements[index],actual:actualPlacements[index]
  });
}

const expectedCalls=(native.placementCalls??[]).map(
  call=>Array.isArray(call)?call[0]:call
);
const actualCalls=web.placement.calls??[];
const placementCallMismatches=[];
for(let index=0;!skipPlacementCalls&&index<Math.max(
  expectedCalls.length,actualCalls.length
);index++){
  if(expectedCalls[index]!==actualCalls[index])placementCallMismatches.push({
    index,expected:expectedCalls[index],actual:actualCalls[index]
  });
}

function fnv1a(bytes){
  let hash=0x811c9dc5;
  for(const value of bytes)hash=Math.imul(hash^value,0x01000193)>>>0;
  return hash;
}
const expectedInputSlices=(native.placementSurfaces??[]).map((row,index)=>({
  slice:(index+1)*4,hash:fnv1a(row.bytes??[]),nonzero:row.nonzero??0
}));
const actualInputSlices=(web.placement.slices??[]).map(row=>({
  slice:row.slice,hash:row.inputHash,nonzero:null
}));
const placementInputMismatches=[];
for(let index=0;index<Math.max(
  expectedInputSlices.length,actualInputSlices.length
);index++){
  const expected=expectedInputSlices[index],actual=actualInputSlices[index];
  if(!expected||!actual||expected.slice!==actual.slice
    ||expected.hash!==actual.hash){
    placementInputMismatches.push({index,expected,actual});
  }
}

const nativeOutputSurfaces=native.placementOutputs?.length
  ?native.placementOutputs:native.placementSurfaces??[];
const expectedSlices=nativeOutputSurfaces.map((row,index)=>({
  slice:(index+1)*4,hash:fnv1a(row.bytes??[]),
  nonzero:row.nonzero??0
}));
const actualSlices=(web.placement.slices??[]).map(row=>({
  slice:row.slice,hash:row.hash,nonzero:row.nonzero
}));
const placementSurfaceMismatches=[];
for(let index=0;index<Math.max(
  expectedSlices.length,actualSlices.length
);index++){
  if(JSON.stringify(expectedSlices[index])!==JSON.stringify(
    actualSlices[index]
  ))placementSurfaceMismatches.push({
    index,expected:expectedSlices[index],actual:actualSlices[index]
  });
}

const expectedRgbaSlices=nativeOutputSurfaces.map((row,index)=>{
  const rgba=new Uint8Array(0x900*4);
  for(let pixel=0;pixel<0x900;pixel++){
    const color=row.bytes?.[pixel]??0;
    if(color===0)continue;
    const target=pixel*4;
    rgba[target]=(web.palette[color*3+1]??0)*16;
    rgba[target+1]=(web.palette[color*3+2]??0)*16;
    rgba[target+2]=(web.palette[color*3]??0)*16;
    rgba[target+3]=255;
  }
  let hash=0x811c9dc5,nonzero=0;
  for(const value of rgba)hash=Math.imul(hash^value,0x01000193)>>>0;
  for(let pixel=3;pixel<rgba.length;pixel+=4){
    if(rgba[pixel]!==0)nonzero++;
  }
  return {slice:(index+1)*4,rgbaHash:hash,rgbaNonzero:nonzero};
});
const actualRgbaSlices=(web.placement.slices??[]).map(row=>({
  slice:row.slice,rgbaHash:row.rgbaHash,rgbaNonzero:row.rgbaNonzero
}));
const placementRgbaMismatches=[];
for(let index=0;index<Math.max(
  expectedRgbaSlices.length,actualRgbaSlices.length
);index++){
  if(JSON.stringify(expectedRgbaSlices[index])!==JSON.stringify(
    actualRgbaSlices[index]
  ))placementRgbaMismatches.push({
    index,expected:expectedRgbaSlices[index],actual:actualRgbaSlices[index]
  });
}

const paletteRgba=(indices)=>{
  const rgba=new Uint8Array(0x900*4);
  for(let pixel=0;pixel<0x900;pixel++){
    const color=indices?.[pixel]??0;
    if(color===0)continue;
    const target=pixel*4;
    rgba[target]=(web.palette[color*3+1]??0)*16;
    rgba[target+1]=(web.palette[color*3+2]??0)*16;
    rgba[target+2]=(web.palette[color*3]??0)*16;
    rgba[target+3]=255;
  }
  return rgba;
};
const rgbaHash=(rgba)=>{
  let hash=0x811c9dc5;
  for(const value of rgba)hash=Math.imul(hash^value,0x01000193)>>>0;
  return hash;
};
const expectedComposites=[];
if(native.placementTiles?.length&&native.placementOutputs?.length){
  for(let index=0;index<Math.min(
    native.placementTiles.length,native.placementOutputs.length
  );index++){
    const background=paletteRgba(native.placementTiles[index].bytes);
    const unit=paletteRgba(native.placementOutputs[index].bytes);
    const composed=background.slice();
    for(let pixel=0;pixel<0x900;pixel++){
      if((native.placementOutputs[index].bytes?.[pixel]??0)===0)continue;
      const target=pixel*4;
      composed.set(unit.subarray(target,target+4),target);
    }
    expectedComposites.push({
      slice:(index+1)*4,
      backgroundHash:rgbaHash(background),
      composedHash:rgbaHash(composed)
    });
  }
}
const actualComposites=(web.placement.slices??[]).map(row=>({
  slice:row.slice,backgroundHash:row.backgroundHash,
  composedHash:row.composedHash,expectedComposedHash:row.expectedComposedHash
}));
const placementCompositeMismatches=[];
for(let index=0;index<Math.max(
  expectedComposites.length,actualComposites.length
);index++){
  if(!expectedComposites.length)break;
  if(JSON.stringify(expectedComposites[index])!==JSON.stringify(
    actualComposites[index]&&{
      slice:actualComposites[index].slice,
      backgroundHash:actualComposites[index].backgroundHash,
      composedHash:actualComposites[index].composedHash
    }
  ))placementCompositeMismatches.push({
    index,expected:expectedComposites[index],actual:actualComposites[index]
  });
}
const placementHostCompositeMismatches=[];
for(const row of web.placement.slices??[]){
  if(row.composedHash!==row.expectedComposedHash){
    placementHostCompositeMismatches.push({
      slice:row.slice,expected:row.expectedComposedHash,
      actual:row.composedHash
    });
  }
}

const report={
  baseUrl,fixture,
  actorMismatchCount:actorMismatches.length,
  occupancyMismatchCount:occupancyMismatches.length,
  configMismatchCount:configMismatches.length,
  placementMismatches,
  placementTraceMismatches,
  placementCallMismatches,
  placementSurfaceMismatches,
  placementInputMismatches,
  placementRgbaMismatches,
  placementCompositeMismatches,
  placementHostCompositeMismatches,
  actorMismatches:actorMismatches.slice(0,8),
  occupancyMismatches:occupancyMismatches.slice(0,16),
  configMismatches:configMismatches.slice(0,8),errors
};
const failures=report.actorMismatchCount
  ||report.occupancyMismatchCount
  ||report.configMismatchCount
  ||report.placementMismatches.length
  ||report.placementTraceMismatches.length
  ||report.placementCallMismatches.length
  ||report.placementSurfaceMismatches.length
  ||report.placementInputMismatches.length
  ||report.placementRgbaMismatches.length
  ||report.placementCompositeMismatches.length
  ||report.placementHostCompositeMismatches.length
  ||errors.length;
await mkdir(resolve(root,'analysis'),{recursive:true});
const output=resolve(
  root,`analysis/native-unit-placement-web-${Date.now()}.json`
);
await writeFile(output,`${JSON.stringify(report,null,2)}\n`,'utf8');
console.log(
  `actors=${report.actorMismatchCount} `
  +`occupancy=${report.occupancyMismatchCount} `
  +`configs=${report.configMismatchCount} `
  +`placement=${report.placementMismatches.length} `
  +`placementTrace=${report.placementTraceMismatches.length} `
  +`placementCalls=${report.placementCallMismatches.length} `
  +`placementSlices=${report.placementSurfaceMismatches.length} `
  +`placementInputs=${report.placementInputMismatches.length} `
  +`placementRgba=${report.placementRgbaMismatches.length} `
  +`placementComposite=${report.placementCompositeMismatches.length} `
  +`hostComposite=${report.placementHostCompositeMismatches.length} `
  +`errors=${errors.length} evidence=${output}`
);
if(failures)process.exitCode=1;
