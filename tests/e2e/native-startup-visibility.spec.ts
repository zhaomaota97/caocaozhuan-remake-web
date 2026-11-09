import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const nativeR00Trajectories=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-effect-trajectories.json','utf8'
)) as {
  identities:Record<string,Array<{
    x:number;y:number;screenX:number;screenY:number
  }>>;
};

test('startup and initial R00 keep campaign commands hidden',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);

  const menu=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      runtimeMode:port.state.memory.readU8(0x004ac63c),
      startupVisible:port.renderer.nativeStartupPresentationState().visible,
      mainMenuVisible:port.renderer.nativeMainMenuState().visible
    };
  });
  expect(menu).toEqual({
    floating:[false,false,false,false],runtimeMode:0,
    startupVisible:true,mainMenuVisible:true
  });
  await page.screenshot({path:'test-results/startup-menu-clean-web.png'});

  const start=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1027);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(start.x,start.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeDialogueState()
  )),{timeout:20_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeCampaignObjectState()
      ?.drawnPixels??0
  ),{timeout:10_000}).toBeGreaterThan(0);

  const story=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      runtimeMode:port.state.memory.readU8(0x004ac63c),
      startupVisible:port.renderer.nativeStartupPresentationState().visible,
      mainMenuVisible:port.renderer.nativeMainMenuState().visible,
      dialogue:port.renderer.nativeDialogueState(),
      campaignMap:port.renderer.nativeCampaignMapState(),
      campaignObjects:(port.renderer.nativeCampaignObjectState?.().records??[])
        .map((record:any)=>({
          identity:record.identity,x:record.x,y:record.y,
          screenX:record.screenX,screenY:record.screenY
        })).sort((left:any,right:any)=>left.identity-right.identity),
      drawnPixels:port.renderer.nativeCampaignObjectState?.().drawnPixels,
      battleRenderEntries:port.renderer.nativeBattleRenderOrder().length,
      headerPixels:[[280,10],[450,10],[600,10]].map(([x,y])=>
        Array.from(document.querySelector<HTMLCanvasElement>('#battle')!
          .getContext('2d')!.getImageData(x,y,1,1).data)
      ),
      indicatorMagentaPixels:[[322,24],[546,24]].reduce(
        (count,[left,top])=>{
          const data=document.querySelector<HTMLCanvasElement>('#battle')!
            .getContext('2d')!.getImageData(left,top,16,16).data;
          for(let offset=0;offset<data.length;offset+=4){
            if(data[offset]===247&&data[offset+1]===0
              &&data[offset+2]===255)count++;
          }
          return count;
        },0
      ),
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(story).toMatchObject({
    floating:[false,false,false,false],runtimeMode:2,
    startupVisible:false,mainMenuVisible:false,
    dialogue:{unitId:181,speaker:'士兵',layout:{panelX:16,horizontal:80}},
    campaignMap:{width:640,height:400},
    campaignObjects:[
      {identity:4096,x:40,y:35,screenX:352,screenY:84},
      {identity:4253,x:54,y:65,screenX:224,screenY:260},
      {identity:4277,x:40,y:45,screenX:272,screenY:124},
      {identity:4278,x:40,y:25,screenX:432,screenY:44}
    ],
    battleRenderEntries:0,
    headerPixels:[
      [0,0,112,255],[0,0,112,255],[0,0,112,255]
    ],
    indicatorMagentaPixels:0,
    unsupported:[]
  });
  expect(story.drawnPixels).toBeGreaterThan(0);
  const cameraBefore=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{cameraX:renderer.cameraX,cameraY:renderer.cameraY};
  });
  await page.locator('#battle').hover();
  await page.mouse.wheel(0,480);
  await page.waitForTimeout(100);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{cameraX:renderer.cameraX,cameraY:renderer.cameraY};
  })).toEqual(cameraBefore);
  await page.screenshot({path:'test-results/startup-r00-clean-web.png'});
});

test('R00 moving effect records preserve the native observed cell trajectory',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const original=renderer.advanceNativeEffectSequences.bind(renderer);
    const identities=new Set([4277,4096,4253,4278]);
    const rows:Record<string,Array<{
      x:number;y:number;screenX:number;screenY:number
    }>>={4277:[],4096:[],4253:[],4278:[]};
    renderer.advanceNativeEffectSequences=(...args:any[])=>{
      const result=original(...args);
      const state=renderer.nativeCampaignObjectState?.();
      for(const record of state?.records??[]){
        if(!identities.has(record.identity))continue;
        const row={x:record.x,y:record.y,
          screenX:record.screenX,screenY:record.screenY};
        const previous=rows[record.identity]!.at(-1);
        if(previous&&previous.x===row.x&&previous.y===row.y
          &&previous.screenX===row.screenX&&previous.screenY===row.screenY){
          continue;
        }
        rows[record.identity]!.push(row);
      }
      return result;
    };
    (window as any).__nativeR00Trajectories=rows;
  });
  const start=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1027);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(start.x,start.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeDialogueState()
  )),{timeout:20_000}).toBe(true);
  const actual=await page.evaluate(
    ()=>(window as any).__nativeR00Trajectories
  ) as Record<string,Array<{
    x:number;y:number;screenX:number;screenY:number
  }>>;
  for(const identity of ['4277','4096','4253','4278']){
    const cells=(rows:Array<{x:number;y:number}>)=>rows.filter(
      (row,index)=>index===0||row.x!==rows[index-1]!.x
        ||row.y!==rows[index-1]!.y
    ).map(row=>({x:row.x,y:row.y}));
    const nativeCells=cells(nativeR00Trajectories.identities[identity]!);
    const webCells=cells(actual[identity]!);
    // The native draw hook first fires after the object reaches y=6; Web's
    // scheduler can expose the valid y=5 pre-draw tick. Everything from the
    // first observed native cell through the endpoint must remain exact.
    expect(webCells.slice(-nativeCells.length),`identity ${identity}`)
      .toEqual(nativeCells);
  }
});

test('startup main-menu environment settings opens the native dialog',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1058);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    settings:Boolean((window as any).nativePort.renderer.nativeSettingsBounds()),
    menu:(window as any).nativePort.renderer.nativeMainMenuState().visible
  }))).toEqual({settings:true,menu:false});
  await page.screenshot({path:'test-results/startup-settings-native-web.png'});
});

test('0x426BD5 clears the memory-backed native effect object table',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const state=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const base=0x0049cf68-memory.base;
    for(const index of [0,0x7f]){
      const offset=base+index*0x40;
      memory.bytes[offset+0x28]=1;
      memory.bytes[offset+0x29]=0x80;
      memory.bytes[offset+0x2e]=0x34;
      memory.bytes[offset+0x2f]=0x12;
      memory.bytes.set([0x78,0x56,0x34,0x12],offset+0x10);
    }
    port.renderer.clearNativeEffectObjects();
    let active=0;
    const activeFlags:number[]=[];
    for(let index=0;index<0x80;index++){
      const offset=base+index*0x40;
      const flags=memory.bytes[offset+0x28]
        |(memory.bytes[offset+0x29]<<8);
      if(flags!==0){active++;activeFlags.push(flags)}
      if(
        memory.bytes[offset+0x2e]!==0
        ||memory.bytes[offset+0x2f]!==0
        ||memory.readU32(0x0049cf68+index*0x40+0x10)!==0
      )throw new Error(`Native object ${index} retained state`);
    }
    return{active,activeFlags};
  });
  expect(state).toEqual({active:0,activeFlags:[]});
});
