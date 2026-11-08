import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';

const values=new Map();
const args=process.argv.slice(2);
for(let index=0;index<args.length;index+=2){
  values.set(args[index]?.replace(/^--/,''),args[index+1]??'');
}
const scenario=Number(values.get('scenario')??0);
const base=values.get('base')??'http://127.0.0.1:5175';
const output=resolve(values.get('out')??`analysis/scenario-${scenario}-web.png`);
const newGame=values.get('new-game')==='1';
const viewportText=values.get('viewport')??'974x881';
const [width,height]=viewportText.split('x').map(Number);
const camera=values.get('camera')?.split(',').map(Number);
const region=values.get('refresh-region')?.split(',').map(Number);
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width,height}});
  const query=newGame
    ?`newGame=1&skipStory=1`:`scenario=${scenario}&skipStory=1`;
  await page.goto(`${base}/?${query}`,{
    waitUntil:'domcontentloaded'
  });
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.state),null,{timeout:120_000}
  );
  const deadline=Date.now()+120_000;
  while(Date.now()<deadline){
    if(await page.evaluate(()=>Boolean(
      window.nativePort?.session?.openingComplete
    )))break;
    const next=page.locator('#dialogue-next');
    if(await next.isVisible().catch(()=>false)){
      await next.click({timeout:2000}).catch(()=>{});
    }
    await page.waitForTimeout(50);
  }
  const state=await page.evaluate(({camera,region})=>{
    const port=window.nativePort;
    if(camera?.length===2){
      port.state.memory.writeU32(0x004b4254,camera[0]);
      port.state.memory.writeU32(0x004b4258,camera[1]);
      port.renderer.syncNativeViewCamera();
    }
    port.renderer.draw();
    if(region?.length===4){
      port.renderer.refreshNativeBattlefieldCells(
        region[0],region[1],region[2],region[3]
      );
    }
    const canvas=port.renderer.canvas;
    const metrics=port.renderer.nativeViewMetrics();
    return{
      openingComplete:Boolean(port.session?.openingComplete),
      side:port.session?.currentSide,
      camera:[metrics.cameraX,metrics.cameraY],
      size:[canvas.width,canvas.height],
      actorActionCommands:port.session.eexCommandTrace.filter(
        row=>row.opcode===80
      ),
      units:port.state.units.map(row=>({
        slot:row.slot,unitId:row.unitId,x:row.x,y:row.y,art:row.art
      })),
      canvasPng:canvas.toDataURL('image/png')
    };
  },{camera,region});
  await mkdir(dirname(output),{recursive:true});
  await writeFile(
    output,Buffer.from(state.canvasPng.split(',')[1],'base64')
  );
  delete state.canvasPng;
  await writeFile(output.replace(/\.png$/,'.json'),
    JSON.stringify(state,null,2)+'\n');
  console.log(output);
  if(!state.openingComplete)process.exitCode=1;
}finally{
  await browser.close();
}
