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
const output=resolve(values.get('out')??'analysis/s00-entry-state.json');
const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
await page.addInitScript(()=>{
  let port;
  Object.defineProperty(window,'nativePort',{
    configurable:true,
    get(){return port;},
    set(value){
      port=value;
      const session=value?.session;
      if(!session||session.__s00EntryCaptureInstalled)return;
      session.__s00EntryCaptureInstalled=true;
      const createHost=session.eexEventHost.bind(session);
      session.eexEventHost=()=>{
        const host=createHost();
        const capture=()=>{
          if(window.__s00EntryState
            ||session.scriptTransitionTrace.length!==1)return;
          const memory=value.state.memory;
          const players=value.state.units.filter(unit=>
            [32,3,33].includes(unit.unitId)
          ).map(unit=>{
            const address=0x004b2c50+unit.slot*0x24;
            return{slot:unit.slot,unitId:unit.unitId,
              x:memory.readU8(address+6),y:memory.readU8(address+7)};
          }).sort((first,second)=>first.slot-second.slot);
          const expectedDeployment=[
            {slot:15,unitId:32,x:11,y:5},
            {slot:16,unitId:3,x:10,y:5},
            {slot:17,unitId:33,x:12,y:5}
          ];
          if(JSON.stringify(players)!==JSON.stringify(expectedDeployment))return;
          const activeActors=value.state.units.filter(unit=>
            memory.readU8(0x004b2c50+unit.slot*0x24+0x0c)===2
            &&memory.readU32(0x004b2c50+unit.slot*0x24+0x10)>0
          );
          const read=(address,size)=>Array.from(
            memory.bytes.subarray(address-memory.base,address-memory.base+size)
          );
          window.__s00EntryState={
            characters:read(0x004a1b68,512*0x48),
            common:read(0x004b0770,0x2a8),
            actors:read(0x004b2c50,115*0x24),
            activeActorSlots:activeActors.map(unit=>unit.slot)
          };
        };
        for(const name of ['showActor','showActorByIndex','moveActor']){
          const original=host[name].bind(host);
          host[name]=async (...args)=>{
            const result=await original(...args);
            capture();
            return result;
          };
        }
        return host;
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
const state=await page.evaluate(()=>{
  const memory=window.nativePort.state.memory;
  const read=(address,size)=>Array.from(
    memory.bytes.subarray(address-memory.base,address-memory.base+size)
  );
  return{
    entry:window.__s00EntryState,
    final:{
      characters:read(0x004a1b68,512*0x48),
      common:read(0x004b0770,0x2a8),
      actors:read(0x004b2c50,115*0x24)
    },
    trace:window.nativePort.session.scriptTransitionTrace,
    unsupported:window.nativePort.session.lastUnsupported
  };
});
if(!state.entry)throw new Error('S00 entry snapshot was not reached');
await mkdir(dirname(output),{recursive:true});
await writeFile(output,JSON.stringify({...state,errors},null,2)+'\n');
console.log(output);
await browser.close();
