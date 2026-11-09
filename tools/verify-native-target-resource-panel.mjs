import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const ROOT=resolve(import.meta.dirname,'..');
const [nativeArgument,baseUrlArgument,reportArgument]=process.argv.slice(2);
const nativeDirectory=resolve(
  ROOT,nativeArgument??'analysis/live-startup-20261030-162152'
);
const baseUrl=baseUrlArgument??'http://127.0.0.1:5175';
const reportPath=resolve(
  ROOT,reportArgument??'analysis/target-resource-panel-web-validation.json'
);
const sourceSlot=Number(process.env.NATIVE_TARGET_SLOT??0);
const currentHp=Number(process.env.NATIVE_TARGET_HP??252);
const currentMp=Number(process.env.NATIVE_TARGET_MP??60);
const currentStatus=Number(process.env.NATIVE_TARGET_STATUS??60);
const frameCellY=Number(process.env.NATIVE_TARGET_FRAME_CELL_Y??6);
const frameY=Number(process.env.NATIVE_TARGET_CLIENT_Y??344);
const cameraX=Number(process.env.NATIVE_TARGET_CAMERA_X??0);
const cameraY=Number(process.env.NATIVE_TARGET_CAMERA_Y??0);
const frameIndex=String(process.env.NATIVE_TARGET_FRAME_INDEX??0).padStart(2,'0');
const compareFrameIndex=process.env.NATIVE_TARGET_COMPARE_INDEX;
const controlledOnly=compareFrameIndex!==undefined;
const indexedFrame=readFileSync(
  resolve(nativeDirectory,`target-panel-indexed-${frameIndex}.bin`)
);
const compareFrame=controlledOnly
  ?readFileSync(resolve(
    nativeDirectory,
    `target-panel-indexed-${String(compareFrameIndex).padStart(2,'0')}.bin`
  ))
  :undefined;
const targetResources=JSON.parse(readFileSync(
  resolve(ROOT,'data/mappings/native-target-resource-icons.json'),'utf8'
));
const palette=readFileSync(
  resolve(nativeDirectory,'target-panel-runtime-palette.bin')
);
const save=readFileSync(
  resolve(ROOT,'../sanguozhi/analysis/runtime-game/Sv08s.e5s')
);
const common=readFileSync(
  resolve(ROOT,'../sanguozhi/analysis/runtime-game/Sv08d.e5s')
);
const events=readFileSync(
  resolve(ROOT,'../sanguozhi/analysis/runtime-game/Sv08e.e5s')
);
const darkDirectory=resolve(
  ROOT,process.env.NATIVE_TARGET_DARK_DIR??'analysis/live-startup-20261030-164756'
);
let hasDarkOracle=true;
let beforeDark;
let afterDark;
try{
  beforeDark=readFileSync(
    resolve(darkDirectory,'target-panel-before-dark-00.bin')
  );
  afterDark=readFileSync(
    resolve(darkDirectory,'target-panel-after-dark-00.bin')
  );
}catch{
  hasDarkOracle=false;
  beforeDark=readFileSync(
    resolve(nativeDirectory,'target-panel-indexed-00.bin')
  );
  afterDark=beforeDark;
}
const scenePalette=JSON.parse(readFileSync(
  resolve(ROOT,'data/mappings/scene-palettes.json'),'utf8'
)).scenes['31'];
if(indexedFrame.length!==192*144)throw new Error(
  `expected a 192x144 indexed frame, got ${indexedFrame.length}`
);
if(palette.length!==0x400)throw new Error(
  `expected a 1024-byte runtime palette, got ${palette.length}`
);
if(beforeDark.length!==192*144||afterDark.length!==192*144)throw new Error(
  'pre/post-dark native frames must both be 192x144'
);

const targetResourcePositions={
  kind0:[16,40],kind1:[16,64],kind2:[16,88],
  item0:[24,120],item1:[112,120]
};
let resourceMaskPixels=0,resourceMaskMismatches=0;
for(const asset of targetResources.resources){
  const selector='kind' in asset?`kind${asset.kind}`
    :'itemSlot' in asset?`item${asset.itemSlot}`:undefined;
  if(!selector||!targetResourcePositions[selector])continue;
  const [left,top]=targetResourcePositions[selector];
  const raw=Buffer.from(asset.base64,'base64');
  for(let y=0;y<asset.height;y++){
    for(let x=0;x<asset.width;x++){
      const index=raw[y*asset.width+x];
      if(index===0)continue;
      resourceMaskPixels+=1;
      if(index!==indexedFrame[(top+y)*192+left+x]){
        resourceMaskMismatches+=1;
      }
    }
  }
}
let barPatternPixels=0,barPatternMismatches=0;
const resourceBank=readFileSync(resolve(
  ROOT,targetResources.capture,'resource-bank-palette-target-panel.bin'
));
let resourceBankPatternPixels=0,resourceBankPatternMismatches=0;
for(const kind of [0,1,2,3]){
  const asset=targetResources.resources.find(row=>row.barKind===kind);
  if(!asset)throw new Error(`native bar tile ${kind} is missing`);
  const raw=Buffer.from(asset.base64,'base64');
  const source=resourceBank.subarray(asset.offset,asset.offset+raw.length);
  for(let index=0;index<raw.length;index++){
    resourceBankPatternPixels+=1;
    if(raw[index]!==source[index])resourceBankPatternMismatches+=1;
  }
  if(kind===3)continue;
  const top=48+kind*24;
  for(let y=0;y<8;y++){
    for(let x=0;x<32;x++){
      barPatternPixels+=1;
      if(raw[y*8+x%8]!==indexedFrame[(top+y)*192+48+x]){
        barPatternMismatches+=1;
      }
    }
  }
}

const paletteColorIndex=color=>{
  let dominant=0,maximum=0;
  for(let channel=0;channel<3;channel++){
    if(color[channel]>maximum){maximum=color[channel];dominant=channel;}
  }
  let result=0,bestMaximum=65535,bestTotal=65535;
  for(let index=10;index<246;index++){
    let differenceMaximum=0,total=0,candidateMaximum=0,candidateDominant=0;
    for(let channel=0;channel<3;channel++){
      const value=scenePalette[index*3+channel];
      const difference=Math.abs(color[channel]-value);
      differenceMaximum=Math.max(differenceMaximum,difference);
      total+=difference;
      if(value>candidateMaximum){
        candidateMaximum=value;candidateDominant=channel;
      }
    }
    if(
      differenceMaximum<=bestMaximum&&total<=bestTotal
      &&dominant===candidateDominant
    ){
      result=index;bestMaximum=differenceMaximum;bestTotal=total;
    }
  }
  return result;
};
const paletteLookup=new Uint8Array(4096);
for(let red=0;red<16;red++){
  for(let green=0;green<16;green++){
    for(let blue=0;blue<16;blue++){
      paletteLookup[red*256+green*16+blue]=paletteColorIndex([
        red,green,blue
      ]);
    }
  }
}
const darken=index=>index===0?0:paletteLookup[
  Math.max(0,scenePalette[index*3]-4)*256
  +Math.max(0,scenePalette[index*3+1]-4)*16
  +Math.max(0,scenePalette[index*3+2]-4)
];
const observedDarkening=new Map();
for(let pixel=0;pixel<beforeDark.length;pixel++){
  const input=beforeDark[pixel],output=afterDark[pixel];
  if(input===0)continue;
  if(!observedDarkening.has(input))observedDarkening.set(input,new Set());
  observedDarkening.get(input).add(output);
}
let deterministicColors=0,predictedColors=0;
for(const [input,outputs] of observedDarkening){
  if(outputs.size===1)deterministicColors+=1;
  if(outputs.size===1&&outputs.values().next().value===darken(input)){
    predictedColors+=1;
  }
}

const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({
    viewport:{width:1280,height:900},deviceScaleFactor:1
  });
  await page.goto(`${baseUrl}/?scenario=0&skipStory=1`);
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:60_000}
  );
  const evaluation=await page.evaluate(async input=>{
    const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
    const port=window.nativePort;
    port.session.initializeNativeCharacterSources();
    port.session.setNativeCommonData(decode(input.common),true);
    port.session.readNativeCharacterData(decode(input.common));
    await port.session.loadNativeBattleSave(decode(input.save));
    port.session.loadNativeScenarioObject(decode(input.events));
    // The native pre-dark capture still has its battlefield range-view hover at
    // cell (12,7), producing the visible cell cursor inside the 4x3 frame.
    port.renderer.battlefieldRangeView.bytes[0x54]=12;
    port.renderer.battlefieldRangeView.bytes[0x55]=7;
    port.renderer.cameraX=input.cameraX;
    port.renderer.cameraY=input.cameraY;
    new DataView(port.renderer.battlefieldRangeView.bytes.buffer)
      .setUint32(0x04,input.cameraX,true);
    new DataView(port.renderer.battlefieldRangeView.bytes.buffer)
      .setUint32(0x08,input.cameraY,true);
    // The indexed oracle was captured on the native even idle phase.
    port.state.memory.writeU8(0x004b3d0d,0);
    port.renderer.draw();
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    const backgroundPixels=port.renderer.context.getImageData(
      432,input.frameY,192,144
    ).data;
    const recoveredBackground=port.renderer.nativeExactCanvasRegion(
      432,input.frameY,192,144,port.renderer.nativeScenePalette
    );
    port.renderer.darkenNativeTargetFrame(432,input.frameY,192,144);
    const darkenedBackgroundPixels=port.renderer.context.getImageData(
      432,input.frameY,192,144
    ).data;
    port.renderer.draw();
    const unit=port.state.units.find(row=>row.slot===input.sourceSlot);
    if(!unit)throw new Error(
      `slot ${input.sourceSlot} is missing after the native save load`
    );
    const renderer=port.renderer;
    void renderer.showNativeTargetResource(unit,{
      branch:'detail',hpChange:0,mpChange:0,statusChange:0,
      itemGrowth0:1,itemGrowth1:0,finalFlag:0,zeroMode:0,
      currentHp:input.currentHp,currentMp:input.currentMp,
      currentStatus:input.currentStatus,
      frameCellX:9,frameCellY:input.frameCellY
    });
    const width=192,height=144;
    const nativeIndexed=decode(input.frame);
    const runtimePalette=decode(input.palette);
    const nativePixels=new Uint8ClampedArray(width*height*4);
    for(let pixel=0;pixel<width*height;pixel++){
      const paletteOffset=nativeIndexed[pixel]*4;
      const output=pixel*4;
      nativePixels[output]=runtimePalette[paletteOffset+2];
      nativePixels[output+1]=runtimePalette[paletteOffset+1];
      nativePixels[output+2]=runtimePalette[paletteOffset];
      nativePixels[output+3]=255;
    }
    const controlledMask=new Uint8Array(width*height);
    if(input.controlledOnly){
      const compareIndexed=decode(input.compareFrame);
      for(let pixel=0;pixel<width*height;pixel++){
        if(nativeIndexed[pixel]!==compareIndexed[pixel])controlledMask[pixel]=1;
      }
    }
    const webPixels=renderer.context.getImageData(
      432,input.frameY,width,height
    ).data;
    const isRed=(pixels,offset)=>pixels[offset]>120
      &&pixels[offset+1]<80&&pixels[offset+2]<80;
    const isWhite=(pixels,offset)=>pixels[offset]>200
      &&pixels[offset+1]>200&&pixels[offset+2]>200;
    const bbox=(pixels,predicate,left,top,regionWidth,regionHeight)=>{
      let minX=width,minY=height,maxX=-1,maxY=-1,count=0;
      for(let y=top;y<top+regionHeight;y++){
        for(let x=left;x<left+regionWidth;x++){
          const offset=(y*width+x)*4;
          if(!predicate(pixels,offset))continue;
          count+=1;minX=Math.min(minX,x);minY=Math.min(minY,y);
          maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
        }
      }
      return count?{left:minX,top:minY,right:maxX,bottom:maxY,count}:null;
    };
    const regions={
      name:{left:0,top:0,width:48,height:32,predicate:isRed},
      header:{left:64,top:0,width:128,height:32,predicate:isWhite},
      hpValue:{left:48,top:36,width:128,height:24,predicate:isWhite}
    };
    const bounds={};
    for(const [name,region] of Object.entries(regions)){
      bounds[name]={
        native:bbox(
          nativePixels,region.predicate,region.left,region.top,
          region.width,region.height
        ),
        web:bbox(
          webPixels,region.predicate,region.left,region.top,
          region.width,region.height
        )
      };
    }
    const colorPeak=(pixels,predicate)=>{
      let rowSum=0,count=0;
      for(let y=32;y<116;y++){
        for(let x=48;x<176;x++){
          const offset=(y*width+x)*4;
          if(predicate(pixels[offset],pixels[offset+1],pixels[offset+2])){
            count+=1;
            rowSum+=y;
          }
        }
      }
      return {row:count?Math.round(rowSum/count):-1,count};
    };
    let different=0,totalDelta=0,controlledPixels=0;
    for(let pixel=0;pixel<width*height;pixel++){
      if(input.controlledOnly&&!controlledMask[pixel])continue;
      controlledPixels+=1;
      const offset=pixel*4;
      const delta=Math.abs(nativePixels[offset]-webPixels[offset])
        +Math.abs(nativePixels[offset+1]-webPixels[offset+1])
        +Math.abs(nativePixels[offset+2]-webPixels[offset+2]);
      if(delta!==0){different+=1;totalDelta+=delta;}
    }
    const nativeBackground=decode(input.beforeDark);
    const nativeDarkenedBackground=decode(input.afterDark);
    const frameUnitCandidates=port.state.units
      .filter(candidate=>candidate.x===9&&candidate.y===8)
      .flatMap(candidate=>{
        const image=renderer.unitImage(candidate);
        if(!image)return [];
        const scratch=document.createElement('canvas');
        scratch.width=48;scratch.height=48;
        const context=scratch.getContext('2d',{willReadFrequently:true});
        if(!context)return [];
        const scores=[];
        for(let frame=0;frame<10;frame++)for(const mirrored of [false,true]){
          context.clearRect(0,0,48,48);
          context.save();
          if(mirrored){context.translate(48,0);context.scale(-1,1);}
          context.drawImage(image,frame*48,0,48,48,0,0,48,48);
          context.restore();
          const pixels=context.getImageData(0,0,48,48).data;
          let matching=0,ink=0;
          for(let y=0;y<48;y++){
            const py=56+candidate.y*48+y-input.frameY;
            if(py<0||py>=height)continue;
            for(let x=0;x<48;x++){
              const px=candidate.x*48+x-432;
              if(px<0||px>=width)continue;
              const offset=(y*48+x)*4;
              if(pixels[offset+3]!==255)continue;
              ink+=1;
              const nativeIndex=nativeBackground[py*width+px];
              if(pixels[offset]===runtimePalette[nativeIndex*4+2]
                  &&pixels[offset+1]===runtimePalette[nativeIndex*4+1]
                  &&pixels[offset+2]===runtimePalette[nativeIndex*4])matching+=1;
            }
          }
          scores.push({frame,mirrored,matching,ink,
            ratio:ink?matching/ink:0});
        }
        scores.sort((left,right)=>right.matching-left.matching);
        return [{slot:candidate.slot,unitId:candidate.unitId,art:candidate.art,
          direction:candidate.direction,top:scores.slice(0,8)}];
      });
    const allMovementCandidates=[];
    for(const [art,source] of renderer.rawMovementImages){
      if(!source||source.length<10*48*48)continue;
      for(const unitTop of [40,56])
      for(let frame=0;frame<10;frame++)for(const mirrored of [false,true]){
        let matching=0,ink=0;
        for(let y=0;y<48;y++){
          const py=unitTop+8*48+y-input.frameY;
          if(py<0||py>=height)continue;
          for(let x=0;x<48;x++){
            const px=9*48+x-432;
            if(px<0||px>=width)continue;
            const sourceX=mirrored?47-x:x;
            const value=source[frame*48*48+y*48+sourceX];
            if(!value)continue;
            ink+=1;
            if(value===nativeBackground[py*width+px])matching+=1;
          }
        }
        if(ink)allMovementCandidates.push({art,unitTop,frame,mirrored,matching,ink,
          ratio:matching/ink});
      }
    }
    allMovementCandidates.sort((left,right)=>right.ratio-left.ratio);
    const map=renderer.nativeBattleMapIndices;
    const cameraCorrelation=(()=>{
      if(!map)return undefined;
      const candidates=[];
      const compare=(cameraX,cameraY)=>{
        let matching=0,sampled=0;
        for(let py=0;py<height;py++){
          const mapY=input.frameY+py-56+cameraY;
          if(mapY<0||mapY>=map.height)continue;
          for(let px=0;px<width;px++){
            const mapX=432+px+cameraX;
            if(mapX<0||mapX>=map.width)continue;
            sampled+=1;
            if(map.indices[mapY*map.width+mapX]===nativeBackground[py*width+px]){matching+=1;}
          }
        }
        return {cameraX,cameraY,matching,sampled};
      };
      for(let cameraY=0;cameraY<map.height;cameraY+=48){
        for(let cameraX=0;cameraX<map.width;cameraX+=48){candidates.push(compare(cameraX,cameraY));}
      }
      candidates.sort((left,right)=>right.matching-left.matching);
      return {current:compare(renderer.cameraX,renderer.cameraY),best:candidates[0],top:candidates.slice(0,10),map:{width:map.width,height:map.height}};
    })();
    const backgroundMapTranslation=(()=>{
      if(!map)return undefined;
      const compare=(offsetX,offsetY)=>{
        let matching=0,sampled=0;
        for(let py=0;py<height;py++){
          const mapY=input.frameY+py+offsetY;
          if(mapY<0||mapY>=map.height)continue;
          for(let px=0;px<width;px++){
            const mapX=432+px+offsetX;
            if(mapX<0||mapX>=map.width)continue;
            sampled+=1;
            if(map.indices[mapY*map.width+mapX]===nativeBackground[py*width+px])matching+=1;
          }
        }
        return {offsetX,offsetY,matching,sampled};
      };
      const yCandidates=[];
      for(let offsetY=-96;offsetY<=96;offsetY++)yCandidates.push(compare(0,offsetY));
      yCandidates.sort((left,right)=>right.matching-left.matching);
      const bestY=yCandidates[0].offsetY;
      const xCandidates=[];
      for(let offsetX=-96;offsetX<=96;offsetX++)xCandidates.push(compare(offsetX,bestY));
      xCandidates.sort((left,right)=>right.matching-left.matching);
      return {
        zero:compare(0,0),best:xCandidates[0],
        topY:yCandidates.slice(0,10),topX:xCandidates.slice(0,10)
      };
    })();
    const backgroundPaletteDiagnostic=(()=>{
      if(!map)return undefined;
      const mapPalette=renderer.mapPalette;
      const scenePalette=renderer.scenePalette;
      const runtime=decode(input.palette);
      let inMap=0,mapPaletteMatches=0,scenePaletteMatches=0,runtimeMatches=0;
      const samples=[];
      for(let py=0;py<height;py++){
        const mapY=input.frameY+py-56+renderer.cameraY;
        if(mapY<0||mapY>=map.height)continue;
        for(let px=0;px<width;px++){
          const mapX=432+px+renderer.cameraX;
          if(mapX<0||mapX>=map.width)continue;
          inMap+=1;
          const mapIndex=map.indices[mapY*map.width+mapX];
          const offset=(py*width+px)*4;
          const pixel=[
            backgroundPixels[offset],backgroundPixels[offset+1],
            backgroundPixels[offset+2],backgroundPixels[offset+3]
          ];
          const mapColor=mapPalette
            ?[mapPalette[mapIndex*3],mapPalette[mapIndex*3+1],
              mapPalette[mapIndex*3+2]]:undefined;
          const sceneColor=scenePalette
            ?[scenePalette[mapIndex*3]*16,scenePalette[mapIndex*3+1]*16,
              scenePalette[mapIndex*3+2]*16]:undefined;
          const runtimeColor=[
            runtime[mapIndex*4+2],runtime[mapIndex*4+1],
            runtime[mapIndex*4]
          ];
          if(mapColor&&pixel.slice(0,3).every(
            (value,index)=>value===mapColor[index]
          ))mapPaletteMatches+=1;
          if(sceneColor&&pixel.slice(0,3).every(
            (value,index)=>value===sceneColor[index]
          ))scenePaletteMatches+=1;
          if(pixel.slice(0,3).every(
            (value,index)=>value===runtimeColor[index]
          ))runtimeMatches+=1;
          if(samples.length<8&&mapIndex!==nativeBackground[py*width+px]){
            samples.push({x:432+px,y:input.frameY+py,mapIndex,pixel,mapColor,
              sceneColor,runtimeColor,nativeIndex:nativeBackground[py*width+px]});
          }
        }
      }
      return {inMap,mapPaletteMatches,scenePaletteMatches,runtimeMatches,samples};
    })();
    let backgroundDifferent=0,backgroundDelta=0;
    let backgroundIndexDifferent=0;
    let darkenedBackgroundDifferent=0,darkenedBackgroundDelta=0;
    for(let pixel=0;pixel<width*height;pixel++){
      const paletteOffset=nativeBackground[pixel]*4;
      const webOffset=pixel*4;
      const delta=Math.abs(runtimePalette[paletteOffset+2]-backgroundPixels[webOffset])
        +Math.abs(runtimePalette[paletteOffset+1]-backgroundPixels[webOffset+1])
        +Math.abs(runtimePalette[paletteOffset]-backgroundPixels[webOffset+2]);
      if(delta!==0){backgroundDifferent+=1;backgroundDelta+=delta;}
      if(recoveredBackground.indices[pixel]!==nativeBackground[pixel]){
        backgroundIndexDifferent+=1;
      }
      const darkPaletteOffset=nativeDarkenedBackground[pixel]*4;
      const darkDelta=Math.abs(
        runtimePalette[darkPaletteOffset+2]-darkenedBackgroundPixels[webOffset]
      )+Math.abs(
        runtimePalette[darkPaletteOffset+1]-darkenedBackgroundPixels[webOffset+1]
      )+Math.abs(
        runtimePalette[darkPaletteOffset]-darkenedBackgroundPixels[webOffset+2]
      );
      if(darkDelta!==0){
        darkenedBackgroundDifferent+=1;
        darkenedBackgroundDelta+=darkDelta;
      }
    }
    const diffSummary=(left,right,mask)=>{
      let minX=width,minY=height,maxX=-1,maxY=-1,count=0;
      const rows=new Map();
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        if(mask&&!mask[y*width+x])continue;
        const offset=(y*width+x)*4;
        if(left[offset]===right[offset]&&left[offset+1]===right[offset+1]
            &&left[offset+2]===right[offset+2])continue;
        count+=1;minX=Math.min(minX,x);minY=Math.min(minY,y);
        maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
        rows.set(y,(rows.get(y)??0)+1);
      }
      return {count,bounds:count?{left:minX,top:minY,right:maxX,bottom:maxY}:null,
        rows:[...rows].sort((a,b)=>b[1]-a[1]).slice(0,12)};
    };
    const backgroundRgb=new Uint8ClampedArray(width*height*4);
    for(let pixel=0;pixel<width*height;pixel++){
      const paletteOffset=nativeBackground[pixel]*4,output=pixel*4;
      backgroundRgb[output]=runtimePalette[paletteOffset+2];
      backgroundRgb[output+1]=runtimePalette[paletteOffset+1];
      backgroundRgb[output+2]=runtimePalette[paletteOffset];
      backgroundRgb[output+3]=255;
    }
    const backgroundDiffSummary=diffSummary(backgroundRgb,backgroundPixels);
    const panelDiffSummary=diffSummary(
      nativePixels,webPixels,input.controlledOnly?controlledMask:undefined
    );
    const report={
      unit:{
        unitId:unit.unitId,name:unit.name,formattedName:renderer.nativeUnitName(unit),
        level:unit.nativeLevel,
        hp:unit.hp,mp:unit.mp,maxHp:unit.maxHp,maxMp:unit.maxMp
      },
      frameUnits:port.state.units.filter(candidate=>
        candidate.x>=8&&candidate.x<=12&&candidate.y>=5&&candidate.y<=10
      ).map(candidate=>({
        slot:candidate.slot,unitId:candidate.unitId,x:candidate.x,y:candidate.y,
        art:candidate.art,direction:candidate.direction,hp:candidate.hp,
        maxHp:candidate.maxHp,status:candidate.status,
        hidden:candidate.hidden
      })),
      frameUnitCandidates,
      allMovementCandidates:allMovementCandidates.slice(0,20),
      bounds,
      bars:{
        native:{
          hp:colorPeak(
            nativePixels,(red,green,blue)=>green>150&&red<100&&blue<100
          ),
          mp:colorPeak(
            nativePixels,(red,green,blue)=>red>150&&green>150&&blue<100
          ),
          status:colorPeak(
            nativePixels,(red,green,blue)=>red>60&&blue>60
              &&red>green+10&&blue>green+10
          )
        },
        web:{
          hp:colorPeak(
            webPixels,(red,green,blue)=>green>150&&red<100&&blue<100
          ),
          mp:colorPeak(
            webPixels,(red,green,blue)=>red>150&&green>150&&blue<100
          ),
          status:colorPeak(
            webPixels,(red,green,blue)=>red>60&&blue>60
              &&red>green+10&&blue>green+10
          )
        }
      },
      hasDarkOracle:input.hasDarkOracle,
      controlledOnly:input.controlledOnly,controlledPixels,
      background:{width,height,different:backgroundDifferent,
        total:width*height,totalDelta:backgroundDelta,
        indexDifferent:backgroundIndexDifferent,
        knownPixels:recoveredBackground.knownPixels,
        mapPixels:recoveredBackground.mapPixels,
        recoveredPixels:recoveredBackground.recoveredPixels,
        recoveredSample:recoveredBackground.recoveredSample,
        difference:backgroundDiffSummary},
      backgroundAfterDark:{
        width,height,different:darkenedBackgroundDifferent,
        total:width*height,totalDelta:darkenedBackgroundDelta
      },
      backgroundCorrelation:cameraCorrelation,
      backgroundMapTranslation,
      backgroundPaletteDiagnostic,
      pixels:{width,height,different,total:width*height,totalDelta,
        difference:panelDiffSummary}
    };
    const imageCanvas=document.createElement('canvas');
    imageCanvas.width=width;
    imageCanvas.height=height;
    imageCanvas.getContext('2d')?.putImageData(
      new ImageData(webPixels,width,height),0,0
    );
    const backgroundImageCanvas=document.createElement('canvas');
    backgroundImageCanvas.width=width;
    backgroundImageCanvas.height=height;
    backgroundImageCanvas.getContext('2d')?.putImageData(
      new ImageData(new Uint8ClampedArray(backgroundPixels),width,height),0,0
    );
    return {report,webImage:imageCanvas.toDataURL('image/png'),
      backgroundImage:backgroundImageCanvas.toDataURL('image/png'),
      fullImage:port.renderer.canvas.toDataURL('image/png')};
  },{
    frame:indexedFrame.toString('base64'),
    beforeDark:beforeDark.toString('base64'),
    afterDark:afterDark.toString('base64'),
    palette:palette.toString('base64'),
    save:save.toString('base64'),common:common.toString('base64'),
    events:events.toString('base64'),sourceSlot,currentHp,currentMp,
    currentStatus,frameCellY,frameY,cameraX,cameraY,hasDarkOracle,
    controlledOnly,
    compareFrame:compareFrame?.toString('base64')
  });
  const webImagePath=resolve(ROOT,'analysis/target-resource-panel-web-static.png');
  writeFileSync(
    webImagePath,Buffer.from(evaluation.webImage.split(',')[1], 'base64')
  );
  writeFileSync(
    resolve(ROOT,'analysis/target-resource-panel-web-background.png'),
    Buffer.from(evaluation.backgroundImage.split(',')[1], 'base64')
  );
  if(process.env.NATIVE_TARGET_DEBUG_FULL==='1'){
    writeFileSync(
      resolve(ROOT,'analysis/target-resource-panel-web-full.png'),
      Buffer.from(evaluation.fullImage.split(',')[1],'base64')
    );
  }
  delete evaluation.fullImage;
  const report=evaluation.report;
  report.webImage='analysis/target-resource-panel-web-static.png';
  const failures=[];
  for(const [name,row] of Object.entries(report.bounds)){
    if(report.controlledOnly&&name!=='name')continue;
    if(!row.native||!row.web){failures.push(`${name} mask is missing`);continue;}
    for(const edge of ['left','top','right','bottom']){
      if(Math.abs(row.native[edge]-row.web[edge])>1){
        failures.push(`${name}.${edge} differs by more than one pixel`);
      }
    }
  }
  for(const kind of ['hp','mp','status']){
    const native=report.bars.native[kind],web=report.bars.web[kind];
    if(Math.abs(native.row-web.row)>1){
      failures.push(`${kind} bar row differs by more than one pixel`);
    }
  }
  if(report.hasDarkOracle&&(
    report.background.different!==0||report.background.totalDelta!==0
  )){
    failures.push('pre-dark battlefield frame is not pixel-identical');
  }
  if(report.hasDarkOracle&&(
    report.backgroundAfterDark.different!==0
    ||report.backgroundAfterDark.totalDelta!==0
  ))failures.push('0x430480 darkened battlefield frame is not pixel-identical');
  if(resourceMaskMismatches!==0){
    failures.push(
      `${resourceMaskMismatches}/${resourceMaskPixels} icon mask indices differ`
    );
  }
  if(barPatternMismatches!==0){
    failures.push(
      `${barPatternMismatches}/${barPatternPixels} bar pattern indices differ`
    );
  }
  if(resourceBankPatternMismatches!==0){
    failures.push(
      `${resourceBankPatternMismatches}/${resourceBankPatternPixels} `
      +'exported bar patterns differ from the native bank'
    );
  }
  if(report.pixels.different!==0||report.pixels.totalDelta!==0){
    failures.push(
      `static panel regression: ${report.pixels.different} pixels, `
      +`${report.pixels.totalDelta} channel delta`
    );
  }
  const output={scope:'0x450036 static detail panel geometry',report};
  output.resourceOracle={
    resourceMaskPixels,resourceMaskMismatches,
    barPatternPixels,barPatternMismatches,
    resourceBankPatternPixels,resourceBankPatternMismatches
  };
  output.darkening={
    source:'analysis/live-startup-20261030-164756',
    inputColors:observedDarkening.size,
    deterministicColors,predictedColors
  };
  if(failures.length)output.failures=failures;
  if(report.hasDarkOracle&&(
    deterministicColors!==observedDarkening.size
    ||predictedColors!==observedDarkening.size
  )){
    failures.push('0x430480 darkening remap is not fully reproduced');
    output.failures=failures;
  }
  writeFileSync(reportPath,JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify(output,null,2));
  if(failures.length)process.exitCode=1;
}finally{
  await browser.close();
}
