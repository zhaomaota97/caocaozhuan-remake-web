import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect,test} from '@playwright/test';

const root=resolve(import.meta.dirname,'../..');
const scenarios=JSON.parse(readFileSync(
  resolve(root,'tests/fixtures/eex-branch-predicates.json'),'utf8'
)) as Array<{
  scenario:number;file:string;predicates:Array<{
    branch:number;offset:number;opcode:number;parameters:unknown[];
    required?:number[];forbidden?:number[];
  }>;
}>;

test('all shipped scenario branch predicates reach a native Web bridge',async({
  browser
})=>{
  test.setTimeout(600_000);
  const failures:any[]=[];
  let evaluated=0;
  let nextScenario=0;
  const runWorker=async()=>{
    const page=await browser.newPage();
    try{
      while(nextScenario<scenarios.length){
        const scenario=scenarios[nextScenario++]!;
        await page.goto(`/?scenario=${scenario.scenario}&skipStory=1`,{
          waitUntil:'domcontentloaded'
        });
        await expect.poll(async()=>{
          const opening=await page.evaluate(()=>Boolean(
            (window as any).nativePort?.session?.openingComplete
          ));
          if(!opening){
            const next=page.locator('#dialogue-next');
            if(await next.isVisible().catch(()=>false)){
              await next.click({timeout:2_000}).catch(()=>{});
            }
          }
          return opening;
        },{timeout:45_000}).toBe(true);
        const rows=await page.evaluate(predicates=>{
          const port=(window as any).nativePort;
          const memory=port.state.memory;
          const host=port.session.eexEventHost();
          return predicates.map((predicate:any)=>{
            const flagOffset=0x004ae4c0-memory.base;
            const savedFlag=memory.bytes[flagOffset];
            try{
              return {
                branch:predicate.branch,offset:predicate.offset,
                opcode:predicate.opcode,
                result:Boolean(host.evaluate(predicate))
              };
            }catch(error){
              return {
                branch:predicate.branch,offset:predicate.offset,
                opcode:predicate.opcode,error:String(error)
              };
            }finally{
              if(savedFlag!==undefined)memory.bytes[flagOffset]=savedFlag;
            }
          });
        },scenario.predicates);
        evaluated+=rows.length;
        failures.push(...rows
          .filter((row:any)=>row.error)
          .map((row:any)=>({scenario:scenario.scenario,file:scenario.file,...row}))
        );
      }
    }finally{
      await page.close();
    }
  };
  await Promise.all(Array.from({length:4},runWorker));
  expect(evaluated).toBeGreaterThan(3_000);
  expect(failures).toEqual([]);
});
