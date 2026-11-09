import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const audit=JSON.parse(readFileSync(
  'analysis/eex-scene-render-entry-audit.json','utf8'
)) as {rows:Array<{
  mode:number;value:number;resourceIndex:number;layout:'linear'|'tiled';
}>};
const systemPalette=JSON.parse(readFileSync(
  'data/mappings/native-windows-system-palette.json','utf8'
)) as {entries:Array<{index:number;r:number;g:number;b:number}>};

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
  const results=await page.evaluate(async({combinations,systemEntries})=>{
    const renderer=(window as any).nativePort.renderer;
    const rows:any[]=[];
    const run=async(order:string,ordered:typeof combinations)=>{
      for(const combination of ordered){
        const previousNative=renderer.nativeScenePalette
          ?[...renderer.nativeScenePalette]:Array(768).fill(0);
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
          return source<palette.length?palette[source]!>>4:
            (previousNative[source]??0)>>4;
        });
        for(const entry of systemEntries){
          expectedScene[entry.index*3]=entry.r/0x10;
          expectedScene[entry.index*3+1]=entry.g/0x10;
          expectedScene[entry.index*3+2]=entry.b/0x10;
        }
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
    await run('forward',combinations);
    await run('reverse',[...combinations].reverse());
    let seed=0x9e3779b9;
    for(let shuffle=0;shuffle<3;shuffle++){
      const ordered=[...combinations];
      for(let index=ordered.length-1;index>0;index--){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const target=seed%(index+1);
        [ordered[index],ordered[target]]=[ordered[target]!,ordered[index]!];
      }
      await run(`shuffle-${shuffle+1}`,ordered);
    }
    return rows;
  },{combinations,systemEntries:systemPalette.entries});
  expect(results).toHaveLength(combinations.length*5);
  expect(results.filter(({combination,info,palettePrefixExact,scenePaletteExact})=>
    !info
    ||info.backgroundIndex!==combination.resourceIndex
    ||info.paletteIndex!==combination.resourceIndex
    ||info.width!==640||info.height!==400
    ||info.layout!==combination.layout
    ||!palettePrefixExact||!scenePaletteExact
  )).toEqual([]);
});

test('scene palette replacement invalidates every indexed display cache',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.map
    &&(window as any).nativePort?.renderer?.scenePalette
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const maps=[
      'specialFlashImages','attackFlashImages','statusUnitImages',
      'nativeStatusIconImages','terrainClippedUnitImages',
      'terrainClippedAttackImages','hitareaFrames','effareaFrames',
      'nativeTerrainIndexCache','nativeStoryActorIndexCache',
      'rangeHatches','rangeHatchMasks',
      'partySetupSlotImages','partySetupMovementFrames','nativeProgressPatterns',
      'nativeStretchedProgressPatterns','nativeGateFrames','nativeGateIndexFrames'
    ] as const;
    const stale=document.createElement('canvas');
    for(const name of maps){
      if(renderer[name] instanceof WeakMap)renderer[name].set(stale,stale);
      else renderer[name].set(1,stale);
    }
    renderer.partySetupPanelCanvases=stale;
    await renderer.loadNativeSceneBackground(0,0);
    return{
      sizes:Object.fromEntries(maps.map(name=>[name,
        renderer[name] instanceof WeakMap
          ?renderer[name].has(stale)?1:0:renderer[name].size
      ])),
      partySetupPanelCanvases:renderer.partySetupPanelCanvases
    };
  });
  expect(result).toEqual({
    sizes:Object.fromEntries([
      'specialFlashImages','attackFlashImages','statusUnitImages',
      'nativeStatusIconImages','terrainClippedUnitImages',
      'terrainClippedAttackImages','hitareaFrames','effareaFrames',
      'nativeTerrainIndexCache','nativeStoryActorIndexCache',
      'rangeHatches','rangeHatchMasks',
      'partySetupSlotImages','partySetupMovementFrames','nativeProgressPatterns',
      'nativeStretchedProgressPatterns','nativeGateFrames','nativeGateIndexFrames'
    ].map(name=>[name,0])),
    partySetupPanelCanvases:undefined
  });
});
