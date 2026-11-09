import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const audit=JSON.parse(readFileSync(
  'analysis/eex-scene-render-entry-audit.json','utf8'
)) as {rows:Array<{
  mode:number;value:number;resourceIndex:number;layout:'linear'|'tiled';
}>};

test('all shipped opcode-39 scene resources load through the production background host',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const combinations=[...new Map(audit.rows.map(row=>[
    `${row.mode}:${row.value}`,{
      mode:row.mode,value:row.value,resourceIndex:row.resourceIndex,
      layout:row.layout
    }
  ])).values()];
  const results=await page.evaluate(async combinations=>{
    const renderer=(window as any).nativePort.renderer;
    const rows=[];
    for(const combination of combinations){
      const info=await renderer.loadNativeSceneBackground(
        combination.mode,combination.value
      );
      rows.push({
        combination,
        info:info?{
          backgroundIndex:info.backgroundIndex,paletteIndex:info.paletteIndex,
          width:info.width,height:info.height,layout:info.layout
        }:undefined
      });
    }
    return rows;
  },combinations);
  expect(results).toHaveLength(combinations.length);
  expect(results.filter(({combination,info})=>
    !info
    ||info.backgroundIndex!==combination.resourceIndex
    ||info.paletteIndex!==combination.resourceIndex
    ||info.width!==640||info.height!==400
    ||info.layout!==combination.layout
  )).toEqual([]);
});
