import {chromium} from '@playwright/test';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const slot=Number(process.argv[2]??9);
const scriptName=process.argv[3]??'R_02';
const output=resolve(process.argv[4]??`analysis/campaign-slot${slot}-standalone.png`);
const nonMaximized=process.argv.includes('--nonmax');
const baseUrl=process.env.WEB_BASE_URL??'http://127.0.0.1:5175';
const script=Array.from(readFileSync(
  `public/assets/native-extracted/runtime-game/${scriptName}.eex`
));
const id=String(slot).padStart(2,'0');
const d=Array.from(readFileSync(
  `public/assets/native-extracted/runtime-game/Sv${id}d.e5s`
));
const e=Array.from(readFileSync(
  `public/assets/native-extracted/runtime-game/Sv${id}e.e5s`
));

const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:974,height:881}});
  await page.goto(`${baseUrl}/?skipStory=1`,{
    waitUntil:'domcontentloaded'
  });
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:120_000}
  );
  const state=await page.evaluate(async({slot,d,e,script,nonMaximized})=>{
    const port=window.nativePort;
    port.dialogue.setSkipPresentation(true);
    const dump=(address,length)=>{
      const offset=address-port.state.memory.base;
      const bytes=port.state.memory.bytes.subarray(offset,offset+length);
      let binary='';
      for(let index=0;index<bytes.length;index+=0x8000){
        binary+=String.fromCharCode(...bytes.subarray(index,index+0x8000));
      }
      return btoa(binary);
    };
    const route=await port.session.loadNativeCampaignSave(
      Uint8Array.from(d),Uint8Array.from(e),Uint8Array.from(script),slot
    );
    const nativeRuntimeDump=()=>({
      runtimeConfig:dump(0x004ac63c,0x100),
      loadedActors:dump(0x004b2c50,0x73*0x24),
      battleGlobals:dump(0x004b3d08,0x930),
      scenarioObjects:dump(0x0049cf68,0x2000),
      characterTable:dump(0x004a1b68,0x9000),
      storyObject:dump(0x00492f90,0x3e91),
      commonRecord:dump(0x004b0770,0x2a8),
      storyActors:dump(0x004b2b98,8*0x0c),
      mapView:dump(0x004b4250,0x60),
      sceneOrigin:dump(0x0049ceb4,4)
    });
    const loadedRuntime=nativeRuntimeDump();
    const effectTableDump=()=>port.session.nativeEffectTable.map((record)=>{
      const bytes=record.bytes;
      const word=(offset)=>bytes[offset]|(bytes[offset+1]<<8);
      return{
        active:word(0x28),identity:word(0x3a),
        x:word(4),y:word(6),depth:word(8),facing:word(0x2e)
      };
    });
    const loadedEffectTable=effectTableDump();
    const resumed=await port.session.resumeNativeCampaignSave();
    if(nonMaximized){
      port.renderer.nativeWindowMaximized=false;
      port.renderer.syncNativeWindowSize();
    }
    port.renderer.draw();
    const mapContext=port.renderer.campaignMap?.getContext('2d');
    return{
      route,resumed,
      openingComplete:port.session.openingComplete,
      unsupported:[...port.session.lastUnsupported],
      branch:port.session.nativeCampaignBranchState(),
      queue:port.session.nativeCampaignQueueState(),
      map:{
        id:port.state.mapId,width:port.state.width,height:port.state.height,
        hudName:port.renderer.hudMapName
      },
      contextState:{
        globalAlpha:port.renderer.context.globalAlpha,
        globalCompositeOperation:port.renderer.context.globalCompositeOperation,
        filter:port.renderer.context.filter
      },
      camera:port.renderer.nativeViewMetrics(),
      campaignMap:port.renderer.nativeCampaignMapState?.(),
      campaignObjects:port.renderer.nativeCampaignObjectState?.(),
      campaignMapPng:port.renderer.campaignMap?.toDataURL('image/png'),
      campaignObjectsPng:port.renderer.campaignObjects?.toDataURL('image/png'),
      paletteSamples:port.renderer.campaignPalette
        ?[197,227,239].map(index=>
          Array.from(port.renderer.campaignPalette.slice(index*3,index*3+3))
        ):undefined,
      mapSamples:mapContext
        ?[[10,60],[320,60],[400,260]].map(([x,y])=>
          Array.from(mapContext.getImageData(x,y,1,1).data)
        ):undefined,
      loadedRuntime,
      resumedRuntime:nativeRuntimeDump(),
      loadedEffectTable,
      effectTable:effectTableDump(),
      canvasPng:port.renderer.canvas.toDataURL('image/png')
    };
  },{slot,d,e,script,nonMaximized});
  mkdirSync(resolve(output,'..'),{recursive:true});
  writeFileSync(
    output,Buffer.from(state.canvasPng.split(',')[1],'base64')
  );
  if(state.campaignMapPng)writeFileSync(
    output.replace(/\.png$/,'-map.png'),
    Buffer.from(state.campaignMapPng.split(',')[1],'base64')
  );
  if(state.campaignObjectsPng)writeFileSync(
    output.replace(/\.png$/,'-objects.png'),
    Buffer.from(state.campaignObjectsPng.split(',')[1],'base64')
  );
  delete state.canvasPng;
  delete state.campaignMapPng;
  delete state.campaignObjectsPng;
  writeFileSync(output.replace(/\.png$/,'.json'),
    JSON.stringify(state,null,2)+'\n');
  console.log(output);
}finally{
  await browser.close();
}
