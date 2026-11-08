import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const ROOT=resolve(import.meta.dirname,'..');
const nativeDirectory=resolve(
  ROOT,process.argv[2]??'analysis/live-startup-20261030-182452'
);
const baseUrl=process.argv[3]??'http://127.0.0.1:5175';
const sourceSlot=Number(process.env.NATIVE_TARGET_SLOT??0);
const currentHp=Number(process.env.NATIVE_TARGET_HP??252);
const currentMp=Number(process.env.NATIVE_TARGET_MP??60);
const currentStatus=Number(process.env.NATIVE_TARGET_STATUS??60);
const cameraX=Number(process.env.NATIVE_TARGET_CAMERA_X??0);
const cameraY=Number(process.env.NATIVE_TARGET_CAMERA_Y??0);
const frameY=Number(process.env.NATIVE_TARGET_CLIENT_Y??344);
const matchAllRawFrames=process.env.NATIVE_TARGET_MATCH_ALL==='1';
const reportPath=resolve(
  ROOT,process.env.NATIVE_TARGET_ANIMATION_REPORT
    ??'analysis/native-target-resource-animation-validation.json'
);
const palette=readFileSync(
  resolve(nativeDirectory,'target-panel-runtime-palette.bin')
);
const backgroundPath=resolve(
  nativeDirectory,'target-panel-before-dark-00.bin'
);
const background=existsSync(backgroundPath)
  ?readFileSync(backgroundPath):undefined;
const baseline=readFileSync(
  resolve(nativeDirectory,'target-panel-indexed-00.bin')
);
const frameFiles=readdirSync(nativeDirectory).filter(name=>
  /^target-panel-indexed-\d{2}\.bin$/.test(name)&&name!=='target-panel-indexed-00.bin'
).sort();
const nativeFrames=frameFiles.map(name=>({
  index:Number(name.match(/(\d{2})\.bin$/)?.[1]),
  indexed:readFileSync(resolve(nativeDirectory,name))
}));
const save=readFileSync(
  resolve(ROOT,'../sanguozhi/analysis/runtime-game/Sv08s.e5s')
);
const common=readFileSync(
  resolve(ROOT,'../sanguozhi/analysis/runtime-game/Sv08d.e5s')
);
const events=readFileSync(
  resolve(ROOT,'../sanguozhi/analysis/runtime-game/Sv08e.e5s')
);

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
    port.renderer.battlefieldRangeView.bytes[0x54]=12;
    port.renderer.battlefieldRangeView.bytes[0x55]=7;
    port.renderer.cameraX=input.cameraX;
    port.renderer.cameraY=input.cameraY;
    new DataView(port.renderer.battlefieldRangeView.bytes.buffer)
      .setUint32(0x04,input.cameraX,true);
    new DataView(port.renderer.battlefieldRangeView.bytes.buffer)
      .setUint32(0x08,input.cameraY,true);
    port.state.memory.writeU8(0x004b3d0d,0);
    port.renderer.draw();
    const unit=port.state.units.find(row=>row.slot===input.sourceSlot);
    if(!unit)throw new Error(
      `slot ${input.sourceSlot} is missing after native save load`
    );

    const captured=[];
    const seen=new Set();
    let backgroundBeforeDark;
    const originalDraw=port.renderer.draw.bind(port.renderer);
    port.renderer.draw=()=>{
      originalDraw();
      const overlay=port.renderer.nativeTargetResourceOverlay;
      if(!overlay)return;
      if(input.background&&!backgroundBeforeDark&&overlay.phase==='static'){
        const diagnosticPalette=decode(input.palette);
        const expectedBackground=decode(input.background);
        let different=0,minX=192,minY=144,maxX=-1,maxY=-1;
        for(let y=0;y<144;y++)for(let x=0;x<192;x++){
          const pixel=y*192+x,offset=pixel*4;
          const expected=expectedBackground[pixel]*4;
          if(
            overlay.preDarkFrame.data[offset]===diagnosticPalette[expected+2]
            &&overlay.preDarkFrame.data[offset+1]===diagnosticPalette[expected+1]
            &&overlay.preDarkFrame.data[offset+2]===diagnosticPalette[expected]
          )continue;
          different++;minX=Math.min(minX,x);minY=Math.min(minY,y);
          maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
        }
        backgroundBeforeDark={
          different,bounds:different?[minX,minY,maxX+1,maxY+1]:null
        };
      }
      if(overlay.phase==='static')return;
      const key=overlay.phase==='static'
        ?'static'
        :overlay.phase==='values'
          ?`values:${overlay.frameIndex}`
          :`items:${overlay.itemFrameOffset}`;
      if(seen.has(key))return;
      seen.add(key);
      captured.push({
        key,phase:overlay.phase,frameIndex:overlay.frameIndex,
        itemFrameOffset:overlay.itemFrameOffset,
        animationPhaseOverride:overlay.animationPhaseOverride,
        effectiveAnimationPhase:port.renderer.animationPhase(),
        pixels:new Uint8ClampedArray(
          port.renderer.context.getImageData(432,input.frameY,192,144).data
        )
      });
    };
    try{
      await port.renderer.showNativeTargetResource(unit,{
        branch:'detail',hpChange:20,mpChange:8,statusChange:8,
        itemGrowth0:4,itemGrowth1:4,finalFlag:1,zeroMode:0,
        currentHp:input.currentHp,currentMp:input.currentMp,
        currentStatus:input.currentStatus,
        frameCellX:9,frameCellY:6
      });
    }finally{
      port.renderer.draw=originalDraw;
      port.renderer.draw();
    }

    const runtimePalette=decode(input.palette);
    const expected=[];
    const baselineIndexed=decode(input.baseline);
    const baselinePixels=new Uint8ClampedArray(192*144*4);
    for(let pixel=0;pixel<192*144;pixel++){
      const source=baselineIndexed[pixel]*4;
      const target=pixel*4;
      baselinePixels[target]=runtimePalette[source+2];
      baselinePixels[target+1]=runtimePalette[source+1];
      baselinePixels[target+2]=runtimePalette[source];
      baselinePixels[target+3]=255;
    }
    for(const frame of input.nativeFrames){
      const indexed=decode(frame.indexed);
      const pixels=new Uint8ClampedArray(192*144*4);
      for(let pixel=0;pixel<192*144;pixel++){
        const source=indexed[pixel]*4;
        const target=pixel*4;
        pixels[target]=runtimePalette[source+2];
        pixels[target+1]=runtimePalette[source+1];
        pixels[target+2]=runtimePalette[source];
        pixels[target+3]=255;
      }
      expected.push({index:frame.index,pixels});
    }
    const controlledMask=new Uint8Array(192*144);
    if(input.matchAllRawFrames){
      for(const frame of expected)for(let pixel=0;pixel<192*144;pixel++){
        const offset=pixel*4;
        if(
          frame.pixels[offset]!==baselinePixels[offset]
          ||frame.pixels[offset+1]!==baselinePixels[offset+1]
          ||frame.pixels[offset+2]!==baselinePixels[offset+2]
        )controlledMask[pixel]=1;
      }
    }
    const unique=[];
    const hashes=new Set();
    for(const frame of captured){
      let hash=2166136261;
      for(let index=0;index<frame.pixels.length;index+=97){
        hash=Math.imul(hash^frame.pixels[index],16777619);
      }
      const key=`${frame.key}:${hash>>>0}`;
      if(hashes.has(key))continue;
      hashes.add(key);
      unique.push(frame);
    }
    const matches=[];
    const used=new Set();
    for(const web of unique){
      const phaseIndex=Number(web.key.split(':')[1]);
      const expectedIndex=web.phase==='values'?phaseIndex+1
        :phaseIndex+5;
      let best;
      const candidates=input.matchAllRawFrames
        ?expected
        :expected.filter(row=>row.index===expectedIndex);
      for(const native of candidates){
        let different=0,totalDelta=0,sceneDifferent=0,sceneDelta=0;
        let panelDifferent=0,panelDelta=0;
        let minX=Infinity,minY=Infinity,maxX=-1,maxY=-1;
        for(let pixel=0;pixel<192*144;pixel++){
          if(input.matchAllRawFrames){
            if(!controlledMask[pixel])continue;
          }
          const offset=pixel*4;
          const x=pixel%192,y=Math.trunc(pixel/192);
          const delta=Math.abs(web.pixels[offset]-native.pixels[offset])
            +Math.abs(web.pixels[offset+1]-native.pixels[offset+1])
            +Math.abs(web.pixels[offset+2]-native.pixels[offset+2]);
          if(delta!==0){
            different+=1;totalDelta+=delta;
            const panelControlled=input.matchAllRawFrames||(web.phase==='values'
              ?x>=48&&x<192&&y>=40&&y<112
              :((x>=48&&x<192&&y>=112&&y<144)
                ||(x>=112&&x<128&&y>=120&&y<136)));
            if(panelControlled){
              panelDifferent+=1;panelDelta+=delta;
            }else{
              sceneDifferent+=1;sceneDelta+=delta;
              minX=Math.min(minX,x);minY=Math.min(minY,y);
              maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
            }
          }
        }
        if(!best||different<best.different
          ||(different===best.different&&totalDelta<best.totalDelta)){
          best={
            nativeIndex:native.index,different,totalDelta,
            panelDifferent,panelDelta,sceneDifferent,sceneDelta,
            sceneBounds:sceneDifferent===0
              ?null:[minX,minY,maxX+1,maxY+1]
          };
        }
      }
      if(best)used.add(best.nativeIndex);
      matches.push({webKey:web.key,...best});
    }
    const webImages={};
    for(const frame of unique){
      const canvas=document.createElement('canvas');
      canvas.width=192;
      canvas.height=144;
      canvas.getContext('2d').putImageData(
        new ImageData(frame.pixels,192,144),0,0
      );
      webImages[frame.key.replace(':','-')]=canvas.toDataURL('image/png');
    }
    return {
      captured:unique.map(frame=>({
        key:frame.key,phase:frame.phase,frameIndex:frame.frameIndex,
        itemFrameOffset:frame.itemFrameOffset,
        animationPhaseOverride:frame.animationPhaseOverride,
        effectiveAnimationPhase:frame.effectiveAnimationPhase
      })),
      matches,
      matchedNativeFrames:[...used].sort((a,b)=>a-b),
      backgroundBeforeDark,
      webImages
    };
  },{
    save:save.toString('base64'),common:common.toString('base64'),
    events:events.toString('base64'),palette:palette.toString('base64'),
    background:background?.toString('base64'),
    baseline:baseline.toString('base64'),
    sourceSlot,currentHp,currentMp,currentStatus,cameraX,cameraY,
    frameY,matchAllRawFrames,
    nativeFrames:nativeFrames.map(frame=>({
      index:frame.index,indexed:frame.indexed.toString('base64')
    }))
  });
  for(const [key,image] of Object.entries(evaluation.webImages)){
    writeFileSync(
      resolve(ROOT,`analysis/target-animation-web-${key}.png`),
      Buffer.from(image.split(',')[1],'base64')
    );
  }
  delete evaluation.webImages;
  const failures=[];
  if(!matchAllRawFrames&&evaluation.backgroundBeforeDark?.different!==0){
    failures.push('background before 0x430480 differs from the native frame');
  }
  if(evaluation.captured.length!==9){
    failures.push(`captured ${evaluation.captured.length} unique Web frames`);
  }
  if(evaluation.matches.some(row=>
    row.panelDifferent!==0||row.panelDelta!==0
  )){
    failures.push('one or more panel-controlled animation pixels differ');
  }
  const firstFrame=evaluation.matches.find(row=>row.webKey==='values:0');
  const stableFrames=evaluation.matches.filter(
    row=>row.webKey!=='values:0'
  );
  if(!matchAllRawFrames&&(
    !firstFrame
    ||firstFrame.different!==98
    ||firstFrame.sceneDifferent!==98
    ||JSON.stringify(firstFrame.sceneBounds)!=='[16,43,40,48]'
  )){
    failures.push('first-frame scene transient no longer matches its captured bounds');
  }
  if(!matchAllRawFrames&&(
    stableFrames.length!==8||stableFrames.some(row=>row.different!==0)
  )){
    failures.push('one or more stable full 192x144 animation frames differ');
  }
  if(!matchAllRawFrames
    &&evaluation.matchedNativeFrames.join(',')!=='1,2,3,4,5,6,7,8,9'){
    failures.push('Web animation did not cover every native dynamic frame');
  }
  const output={
    scope:'0x450036 panel-controlled value and item frames',
    nativeDirectory:nativeDirectory.slice(ROOT.length+1),
    evaluation,failures
  };
  output.fullFrameResidual=matchAllRawFrames?{
    status:'panel-controlled-only-second-actor-oracle',
    panelControlledPixels:evaluation.matches.reduce(
      (sum,row)=>sum+row.panelDifferent,0
    ),
    matchedNativeFrames:evaluation.matchedNativeFrames
  }:{
    status:'eight-stable-frames-exact-one-documented-transient',
    exactStableFrames:stableFrames.filter(row=>row.different===0).length,
    stableFrameCount:stableFrames.length,
    pixels:evaluation.matches.reduce((sum,row)=>sum+row.different,0),
    panelControlledPixels:evaluation.matches.reduce(
      (sum,row)=>sum+row.panelDifferent,0
    ),
    scenePixels:evaluation.matches.reduce(
      (sum,row)=>sum+row.sceneDifferent,0
    ),
    totalDelta:evaluation.matches.reduce(
      (sum,row)=>sum+row.totalDelta,0
    ),
    sceneBounds:evaluation.matches.find(row=>row.sceneBounds)?.sceneBounds,
    boundary:
      'Eight stable dynamic frames are exact across all 27,648 pixels. '
      +'Native frame 1 contains a 24x5 external background transient at '
      +'(16,43)-(40,48), outside the panel-controlled mask; all controlled '
      +'pixels match and the scene transient remains an explicit boundary.'
  };
  writeFileSync(
    reportPath,
    JSON.stringify(output,null,2)+'\n'
  );
  console.log(JSON.stringify(output,null,2));
  if(failures.length)process.exitCode=1;
}finally{
  await browser.close();
}
