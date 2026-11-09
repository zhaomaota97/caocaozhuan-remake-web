import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const capture='analysis/live-startup-20261028-053519';
const regions=[
  {name:'loadedActors',address:0x004b2c50,size:0x73*0x24,
    file:'load-slot3-snapshot-loaded-actors.bin'},
  {name:'characterTable',address:0x004a1b68,size:0x9000,
    file:'load-slot3-snapshot-character-table.bin'},
  {name:'sceneOrigin',address:0x0049ceb4,size:4,
    file:'load-slot3-snapshot-scene-origin.bin'}
] as const;

test('slot 3 load restores the captured native data tables',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session
  )),{timeout:60_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCharacterSourcesInitialized
  ),{timeout:60_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(path:string)=>new Uint8Array(
      await (await fetch(path)).arrayBuffer()
    );
    const [common,event,script]=await Promise.all([
      read('/assets/native-extracted/runtime-game/Sv03d.e5s'),
      read('/assets/native-extracted/runtime-game/Sv03e.e5s'),
      read('/assets/native-extracted/runtime-game/R_45.eex')
    ]);
    await (window as any).nativePort.session.loadNativeCampaignSave(
      common,event,script,3
    );
  });
  const effectMirror=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const offset=0x0049cf68-memory.base;
    return{
      session:Array.from(Uint8Array.from(
        port.session.nativeEffectTable.flatMap((record:any)=>
          Array.from(record.bytes.subarray(0,0x40))
        )
      )),
      memory:Array.from(memory.bytes.slice(offset,offset+0x80*0x40))
    };
  });
  expect(effectMirror.memory).toEqual(effectMirror.session);
  const expected=Object.fromEntries(regions.map(region=>[
    region.name,readFileSync(resolve(capture,region.file)).toString('base64')
  ]));
  const comparisons=await page.evaluate(input=>{
    const memory=(window as any).nativePort.state.memory;
    const decode=(base64:string)=>{
      const binary=atob(base64);
      const bytes=new Uint8Array(binary.length);
      for(let index=0;index<binary.length;index++){
        bytes[index]=binary.charCodeAt(index);
      }
      return bytes;
    };
    return input.regions.map(region=>{
      const native=decode(input.expected[region.name]);
      const offset=region.address-memory.base;
      const web=memory.bytes.subarray(offset,offset+native.length);
      const differences:Array<{offset:number;native:number;web:number}>=[];
      for(let index=0;index<native.length;index++){
        if(native[index]!==web[index])differences.push({
          offset:index,native:native[index]!,web:web[index]??-1
        });
      }
      return{
        name:region.name,length:native.length,differenceCount:differences.length,
        firstDifferences:differences.slice(0,32)
      };
    });
  },{regions,expected});
  // The remaining captured regions contain story/runtime state that advances
  // after this direct-load boundary. This test pins the 0x41AD06 data tables
  // that must be exact immediately after the partition overlay.
  for(const comparison of comparisons){
    expect(comparison,comparison.name).toMatchObject({
      differenceCount:0,firstDifferences:[]
    });
  }
  expect(errors).toEqual([]);
});
