import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const base=process.env.NATIVE_PORT_BASE??'http://127.0.0.1:5175';
const output=resolve('analysis/s00-equipment-write-trace.json');
const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
await page.addInitScript(()=>{
  let port;
  Object.defineProperty(window,'nativePort',{
    configurable:true,
    get(){return port;},
    set(value){
      port=value;
      const session=value?.session;
      if(!session||session.__equipmentWriteTraceInstalled)return;
      session.__equipmentWriteTraceInstalled=true;
      const trace=[];
      window.__equipmentWriteTrace=trace;
      const memory=value.state.memory;
      const character=(unitId)=>{
        const start=0x004a1b68+unitId*0x48-memory.base;
        return Array.from(memory.bytes.subarray(start,start+0x48));
      };
      const item=session.applyNativeItemSlotCommand.bind(session);
      session.applyNativeItemSlotCommand=(command)=>{
        const before=character(command.unitId);
        const result=item(command);
        trace.push({
          kind:'item-slot-command',unitId:command.unitId,
          slots:command.slots.map(slot=>({...slot})),
          equipmentBefore:before.slice(0x2e,0x37),
          equipmentAfter:character(command.unitId).slice(0x2e,0x37)
        });
        return result;
      };
      const xp=session.applyNativeEquipmentExperience.bind(session);
      session.applyNativeEquipmentExperience=(unit,slot,gain)=>{
        const before=character(unit.unitId);
        const result=xp(unit,slot,gain);
        trace.push({
          kind:'equipment-experience',unitId:unit.unitId,slot,gain,
          equipmentBefore:before.slice(0x2e,0x37),
          equipmentAfter:character(unit.unitId).slice(0x2e,0x37)
        });
        return result;
      };
    }
  });
});
await page.goto(`${base}/?newGame=1&skipStory=1&mute=1&rngSeed=0`,{
  waitUntil:'domcontentloaded',timeout:120_000
});
await page.waitForFunction(()=>Boolean(
  window.nativePort?.session?.openingComplete
),null,{timeout:120_000});
const trace=await page.evaluate(()=>window.__equipmentWriteTrace??[]);
await mkdir(resolve('analysis'),{recursive:true});
await writeFile(output,JSON.stringify(trace,null,2)+'\n');
console.log(output);
await browser.close();
