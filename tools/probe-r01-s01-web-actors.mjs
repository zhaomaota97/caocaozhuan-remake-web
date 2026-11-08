import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';

const args=process.argv.slice(2);
const values=new Map();
for(let index=0;index<args.length;index++){
  const key=args[index];
  if(!key?.startsWith('--'))continue;
  values.set(key.slice(2),args[++index]??'');
}

const base=values.get('base')??'http://127.0.0.1:5175';
const viewport=values.has('viewport')
  ?(()=>{
    const [width,height]=values.get('viewport').split('x').map(Number);
    return{width,height};
  })()
  :{width:974,height:881};

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport});
const pageErrors=[];
page.on('pageerror',error=>pageErrors.push(error.message));
await page.goto(
  `${base}/?scenario=1&skipStory=1&mute=1`,
  {waitUntil:'domcontentloaded'}
);
await page.waitForFunction(
  ()=>Boolean(window.nativePort?.session?.openingComplete),
  null,
  {timeout:120_000}
);

const result=await page.evaluate(()=>{
  const port=window.nativePort;
  const renderer=port.renderer;
  const phase=renderer.animationPhase();
  const units=port.state.units
    .filter(unit=>!unit.hidden&&unit.hp>0)
    .map(unit=>{
      const record=renderer.unitRecord(unit);
      const bytes=Array.from(record.bytes);
      const flags=bytes[0x0d]??0;
      const status=bytes[0x1e]??0;
      const maximumHp=unit.maxHp;
      const injured=Math.trunc(maximumHp/5)>(unit.hp>>>0)
        ||(flags&0x20)!==0;
      const direction=bytes[0x0f]??0;
      const presentation=direction===0?1:(direction===1||direction===3)?2:0;
      let frame;
      if(injured)frame=9;
      else if((flags&6)!==0)frame=presentation+6;
      else{
        frame=presentation*2;
        if((status&2)===0){
          if((phase&1)!==0)frame++;
        }else if(((phase&255)>>2)!==0){
          frame++;
        }
      }
      return{
        slot:unit.slot,unitId:unit.unitId,art:unit.art,direction:unit.direction,
        x:unit.x,y:unit.y,hp:unit.hp,maxHp:unit.maxHp,
        status:bytes[0x0c],flags,statusFlags:status,
        actionMode:bytes[0x0e],frame,
        mirrored:unit.direction===1,
        record:bytes
      };
    });
  return{
    phase,
    mapId:port.state.mapId,
    camera:{x:renderer.cameraX,y:renderer.cameraY},
    units,
    rendererKeys:Object.keys(renderer).sort()
  };
});
result.pageErrors=pageErrors;
const encoded=JSON.stringify(result,null,2);
if(values.has('out')){
  const output=resolve(values.get('out'));
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,encoded+'\n','utf8');
}
console.log(encoded);
await browser.close();
