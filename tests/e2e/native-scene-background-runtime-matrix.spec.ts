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
    const rows:any[]=[];
    const run=async(order:'forward'|'reverse')=>{
      const ordered=order==='forward'?combinations:[...combinations].reverse();
      for(const combination of ordered){
        const previousScene=renderer.scenePalette
          ?[...renderer.scenePalette]:Array(768).fill(0);
        const info=await renderer.loadNativeSceneBackground(
          combination.mode,combination.value
        );
        const name=String(combination.resourceIndex).padStart(4,'0');
        const palette=new Uint8Array(await(await fetch(
          `/assets/native-extracted/Pmpalet/resource_${name}.bin`
        )).arrayBuffer());
        const nativePalette=renderer.campaignPalette as Uint8Array;
        const scenePalette=renderer.scenePalette as number[];
        const expectedScene=Array.from({length:768},(_,index)=>{
          const source=Math.trunc(index/3)*3+[1,2,0][index%3]!;
          return source<palette.length?palette[source]!>>4:previousScene[index]??0;
        });
        rows.push({
          order,combination,
          palettePrefixExact:Array.from(
            nativePalette.subarray(0,palette.length)
          ).every((value,index)=>value===palette[index]),
          scenePaletteExact:expectedScene.every(
            (value,index)=>value===scenePalette[index]
          ),
          info:info?{
            backgroundIndex:info.backgroundIndex,paletteIndex:info.paletteIndex,
            width:info.width,height:info.height,layout:info.layout
          }:undefined
        });
      }
    };
    await run('forward');
    await run('reverse');
    return rows;
  },combinations);
  expect(results).toHaveLength(combinations.length*2);
  expect(results.filter(({combination,info,palettePrefixExact,scenePaletteExact})=>
    !info
    ||info.backgroundIndex!==combination.resourceIndex
    ||info.paletteIndex!==combination.resourceIndex
    ||info.width!==640||info.height!==400
    ||info.layout!==combination.layout
    ||!palettePrefixExact||!scenePaletteExact
  )).toEqual([]);
});
