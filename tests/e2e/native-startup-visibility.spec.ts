import {expect,test} from '@playwright/test';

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
      battleRenderEntries:port.renderer.nativeBattleRenderOrder().length,
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(story).toMatchObject({
    floating:[false,false,false,false],runtimeMode:2,
    startupVisible:false,mainMenuVisible:false,
    dialogue:{unitId:181,speaker:'士兵',layout:{panelX:16,horizontal:80}},
    campaignMap:{width:640,height:400},
    battleRenderEntries:0,
    unsupported:[]
  });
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
