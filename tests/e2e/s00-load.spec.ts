import {expect,test,type Page} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

const actionMenuGlyphData=JSON.parse(readFileSync(
  'data/mappings/native-action-menu-glyphs.json','utf8'
)) as {occurrences:Array<{
  state:'enabled'|'disabled';label:string;index:number;maskHex:string;
}>};
const nativeSystemFacePattern=JSON.parse(readFileSync(
  'data/mappings/native-system-face-pattern.json','utf8'
)) as {
  width:number;height:number;indicesBase64:string;
  shadeByIndex:Record<string,number>;
};
const nativeSystemFacePatternBytes=Buffer.from(
  nativeSystemFacePattern.indicesBase64,'base64'
);
const nativeSaveNoticeClient=readFileSync(
  'analysis/native-save-notice-20261103.png'
).toString('base64');
const nativeSaveDialogEdgeClient=readFileSync(
  'analysis/live-startup-20261103-195923/window-50-2.png'
).toString('base64');
const nativeStartupClient=readFileSync(
  'tests/fixtures/native-startup-client.png'
).toString('base64');
const nativeLoadDialogClient=readFileSync(
  'analysis/native-load-dialog-20261103.png'
).toString('base64');
const nativeChoicePanelFixture=JSON.parse(readFileSync(
  'tests/fixtures/native-choice-panel/manifest.json','utf8'
)) as {
  characterIndex:number;choiceTextBytes:number[];
  characterBytes:number[];commonBytes:number[];
  destinationPalette:number[];destinationLookup:number[];
  scenePaletteIndex:number;sceneLayout:'linear'|'tiled';
};
const nativeItemAnimationFixture=JSON.parse(readFileSync(
  'docs/reverse-engineering/native-item-animation.json','utf8'
)) as {capture:{
  inputs:{item:number[];target:number[];palette:number[]};
  buffers:{item:number;target:number};
  calls:{sinks:Array<{
    kind:string;frame?:number;outputHash?:number;
  }>};
}};
const nativeChoicePanelChoices=new TextDecoder('gbk').decode(
  Uint8Array.from(nativeChoicePanelFixture.choiceTextBytes)
).split('\n').map(line=>line.replace(/^\d+\./,''));
const nativeScenePalettes=JSON.parse(readFileSync(
  'data/mappings/scene-palettes.json','utf8'
)) as {scenes:Record<string,number[]>};
const nativePaletteLengths=JSON.parse(readFileSync(
  'data/mappings/native-palette-resource-lengths.json','utf8'
)) as {spalet:number[];pmpalet:number[]};
const nativeWindowsSystemPalette=JSON.parse(readFileSync(
  'data/mappings/native-windows-system-palette.json','utf8'
)) as {entries:Array<{index:number;r:number;g:number;b:number}>};
async function waitForNativeOpening(page:Page,timeout=120_000){
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    if(port?.session?.openingComplete)return true;
    if(port?.renderer?.nativeSmallMapState?.().visible){
      port.renderer.setNativeSmallMapVisible(false);
    }
    const state=port?.renderer?.nativeDialogueState?.();
    if(!state)return false;
    if(state.choices){
      document.querySelector<HTMLButtonElement>(
        '#dialogue-choices button'
      )?.click();
    }else{
      const canvas=document.querySelector<HTMLCanvasElement>('#battle');
      if(canvas){
        const rect=canvas.getBoundingClientRect();
        canvas.dispatchEvent(new PointerEvent('pointerdown',{
          bubbles:true,button:0,
          clientX:rect.left+rect.width/2,
          clientY:rect.top+rect.height/2
        }));
      }
    }
    return false;
  }),{timeout}).toBe(true);
}

test('AI preview pacing preserves two native ticks per 0x42C646 frame',async({page})=>{
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer
  )),{timeout:30_000}).toBe(true);
  const timing=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.nativePreviewPacingEnabled=true;
    let started=performance.now();
    await renderer.paceNativePreviewFrames(4);
    const elapsed=performance.now()-started;
    started=performance.now();
    const pending=renderer.paceNativePreviewFrames(20);
    await new Promise(resolve=>setTimeout(resolve,80));
    document.querySelector<HTMLCanvasElement>('#battle')!.dispatchEvent(
      new PointerEvent('pointerdown',{bubbles:true,button:0,buttons:1})
    );
    await pending;
    return {elapsed,interrupted:performance.now()-started};
  });
  expect(timing.elapsed).toBeGreaterThanOrEqual(150);
  expect(timing.elapsed).toBeLessThan(550);
  expect(timing.interrupted).toBeLessThan(1_000);
});
function nativeSystemFacePixel(x:number,y:number):number[]{
  const sourceX=((x%nativeSystemFacePattern.width)
    +nativeSystemFacePattern.width)%nativeSystemFacePattern.width;
  const sourceY=((y%nativeSystemFacePattern.height)
    +nativeSystemFacePattern.height)%nativeSystemFacePattern.height;
  const index=nativeSystemFacePatternBytes[
    sourceY*nativeSystemFacePattern.width+sourceX
  ]!;
  const shade=nativeSystemFacePattern.shadeByIndex[String(index)]!;
  return [shade,shade,shade,255];
}
const shopComboOwnerDraw=JSON.parse(readFileSync(
  'docs/reverse-engineering/native-live-ui-states-20261025/'
  +'shop-combo-owner-draw/manifest.json','utf8'
)) as {rows:Array<{
  itemIndex:number;nameText:string;className:string;classId:number;level:number;
  separatorX:number;nameBounds:number[];classBounds:number[];
  classColor:number;
}>};
const nativeShopComboRows=JSON.parse(readFileSync(
  'tests/fixtures/native-shop-combo-rows.json','utf8'
)) as {rows:Array<{
  itemIndex:number;nameText:string;className:string;classId:number;level:number;
  width:number;height:number;rgbaBase64:string;sha256:string;
}>};

async function activateNativeTestActor(page:any,slot:number){
  await page.evaluate((actorSlot:number)=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===actorSlot);
    if(!unit)throw new Error(`Missing native test actor ${actorSlot}`);
    unit.hidden=false;
    unit.hp=Math.max(1,unit.hp);
    const memory=port.state.memory;
    if(unit.x<0||unit.x>=port.state.width
      ||unit.y<0||unit.y>=port.state.height){
      let index=port.state.occupancy.findIndex(
        (occupant:number,cell:number)=>occupant===0xff
          &&port.state.terrain[cell]!==0
      );
      if(index<0)index=port.state.occupancy.findIndex(
        (occupant:number)=>occupant===0xff
      );
      if(index<0)throw new Error('No free native test cell');
      unit.x=index%port.state.width;
      unit.y=Math.trunc(index/port.state.width);
      unit.direction=2;
      memory.writeU8(0x004b2c50+actorSlot*0x24+6,unit.x);
      memory.writeU8(0x004b2c50+actorSlot*0x24+7,unit.y);
      memory.writeU8(0x004b2c50+actorSlot*0x24+0x0f,unit.direction);
    }
    const cell=unit.y*port.state.width+unit.x;
    port.state.occupancy[cell]=actorSlot;
    memory.writeU8(0x004b2c50+actorSlot*0x24+0x0c,2);
  },slot);
}

async function selectUnitAndOpenActionMenu(
  page:any,point:{x:number;y:number}
){
  await page.mouse.move(point.x,point.y);
  await page.waitForTimeout(50);
  await page.mouse.click(point.x,point.y);
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.waitForTimeout(500);
  await page.mouse.move(point.x,point.y);
  await page.mouse.click(point.x,point.y);
  await expect(page.locator('#action-menu')).toBeVisible();
}

test('new native port loads S00 from addressable actor memory',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('原生单位 19 / 26');
  await expect(page.locator('#status')).toContainText('已注册函数');
  expect(await page.evaluate(()=>(window as any).nativePort.renderer.nativeHudControls.size))
    .toBe(21);
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.renderer.nativeHudClassRecords.length)).toBe(17);
  expect(await page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return {
      width:canvas.width,height:canvas.height,
      cssWidth:canvas.style.width,cssHeight:canvas.style.height
    };
  })).toEqual({
    width:970,height:834,cssWidth:'970px',cssHeight:'834px'
  });
  expect(errors).toEqual([]);
  await page.screenshot({path:'test-results/s00-native-port.png'});
});

test('native client size follows each scenario without CSS scaling',async({page})=>{
  test.setTimeout(60_000);
  const capture=()=>page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const port=(window as any).nativePort;
    return {
      mapWidth:port.state.width,
      width:canvas.width,
      height:canvas.height,
      cssWidth:canvas.style.width,
      cssHeight:canvas.style.height
    };
  });

  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const narrow=await capture();
  await page.goto('/?scenario=6&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  const wide=await capture();

  expect(narrow.mapWidth).toBe(20);
  expect(wide.mapWidth).toBe(28);
  expect(wide.width).toBeGreaterThan(narrow.width);
  expect(narrow.cssWidth).toBe(`${narrow.width}px`);
  expect(wide.cssWidth).toBe(`${wide.width}px`);
  expect(narrow.cssHeight).toBe(`${narrow.height}px`);
  expect(wide.cssHeight).toBe(`${wide.height}px`);
});

test('the page never scrolls vertically outside the native game surface',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await page.mouse.move(900,800);
  await page.mouse.wheel(0,1200);
  const layout=await page.evaluate(()=>{
    const html=getComputedStyle(document.documentElement);
    const body=getComputedStyle(document.body);
    const shell=getComputedStyle(document.querySelector<HTMLElement>('.shell')!);
    return {
      windowHeight:window.innerHeight,
      scrollY:window.scrollY,
      htmlOverflowY:html.overflowY,
      bodyOverflowY:body.overflowY,
      shellOverflowY:shell.overflowY,
      shellHeight:Number.parseFloat(shell.height)
    };
  });
  expect(layout.scrollY).toBe(0);
  expect(layout.htmlOverflowY).toBe('hidden');
  expect(layout.bodyOverflowY).toBe('hidden');
  expect(layout.shellOverflowY).toBe('hidden');
  expect(layout.shellHeight).toBeLessThanOrEqual(layout.windowHeight);
});

test('maximized native window clamps horizontal origin and fits vertical host chrome',async({page})=>{
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  const nativeSize=await page.evaluate(()=>{
    const frame=document.querySelector<HTMLElement>(
      '.native-window-frame'
    )!.getBoundingClientRect();
    const canvas=document.querySelector<HTMLCanvasElement>(
      '#battle'
    )!.getBoundingClientRect();
    return {
      frame:{x:frame.x,y:frame.y,width:frame.width,height:frame.height},
      canvas:{width:canvas.width,height:canvas.height}
    };
  });
  expect(nativeSize).toEqual({
    frame:{x:0,y:0,width:976,height:881},
    canvas:{width:970,height:832}
  });

  await page.setViewportSize({width:968,height:832});
  await page.evaluate(()=>(window as any).nativePort.renderer.draw());
  const constrained=await page.evaluate(()=>{
    const frame=document.querySelector<HTMLElement>(
      '.native-window-frame'
    )!.getBoundingClientRect();
    const canvas=document.querySelector<HTMLCanvasElement>(
      '#battle'
    )!.getBoundingClientRect();
    return {
      viewportHeight:window.innerHeight,
      documentHeight:document.documentElement.scrollHeight,
      frame:{x:frame.x,y:frame.y,width:frame.width,height:frame.height},
      canvas:{width:canvas.width,height:canvas.height}
    };
  });
  expect(constrained.documentHeight).toBeLessThanOrEqual(
    constrained.viewportHeight
  );
  expect(constrained.frame.y).toBe(0);
  expect(constrained.frame.height).toBe(constrained.viewportHeight);
  expect(constrained.canvas.height).toBe(
    constrained.viewportHeight-49
  );

  await page.setViewportSize({width:1180,height:780});
  await page.evaluate(()=>(window as any).nativePort.renderer.draw());
  const expanded=await page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const frame=document.querySelector<HTMLElement>(
      '.native-window-frame'
    )!.getBoundingClientRect();
    return {
      width:canvas.width,height:canvas.height,
      frameWidth:frame.width,frameHeight:frame.height
    };
  });
  await page.setViewportSize({width:900,height:650});
  await page.evaluate(()=>(window as any).nativePort.renderer.draw());
  const resized=await page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const frame=document.querySelector<HTMLElement>(
      '.native-window-frame'
    )!.getBoundingClientRect();
    return {
      width:canvas.width,height:canvas.height,
      frameWidth:frame.width,frameHeight:frame.height,
      viewportWidth:innerWidth,viewportHeight:innerHeight
    };
  });
  expect(resized.width).toBeLessThan(expanded.width);
  expect(resized.height).toBeLessThan(expanded.height);
  expect(resized.frameWidth).toBeLessThanOrEqual(resized.viewportWidth);
  expect(resized.frameHeight).toBeLessThanOrEqual(resized.viewportHeight);
});

test('title-bar double click follows native maximize and restore activation',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect(page.locator('html')).not.toHaveClass(/native-booting/,
    {timeout:30_000});
  await expect(page.locator('.native-window-titlebar')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>({
    maximized:(window as any).nativePort.renderer.nativeWindowMaximized,
    minimized:(window as any).nativePort.renderer.nativeWindowMinimized,
    canvas:[document.querySelector<HTMLCanvasElement>('#battle')!.width,
      document.querySelector<HTMLCanvasElement>('#battle')!.height]
  }))).toEqual({maximized:true,minimized:false,canvas:[970,832]});

  const titlebar=(await page.locator('.native-window-titlebar').boundingBox())!;
  await page.mouse.dblclick(titlebar.x+120,titlebar.y+titlebar.height/2);
  await expect.poll(()=>page.evaluate(()=>({
    maximized:(window as any).nativePort.renderer.nativeWindowMaximized,
    minimized:(window as any).nativePort.renderer.nativeWindowMinimized,
    canvas:[document.querySelector<HTMLCanvasElement>('#battle')!.width,
      document.querySelector<HTMLCanvasElement>('#battle')!.height]
  }))).toEqual({maximized:false,minimized:false,canvas:[640,440]});

  await page.waitForTimeout(500);
  const restoredTitlebar=(
    await page.locator('.native-window-titlebar').boundingBox()
  )!;
  await page.mouse.dblclick(restoredTitlebar.x+120,
    restoredTitlebar.y+restoredTitlebar.height/2);
  await expect.poll(()=>page.evaluate(()=>({
    maximized:(window as any).nativePort.renderer.nativeWindowMaximized,
    minimized:(window as any).nativePort.renderer.nativeWindowMinimized,
    canvas:[document.querySelector<HTMLCanvasElement>('#battle')!.width,
      document.querySelector<HTMLCanvasElement>('#battle')!.height]
  }))).toEqual({maximized:true,minimized:false,canvas:[970,832]});

  const icon=(await page.locator('.native-window-icon').boundingBox())!;
  await page.mouse.dblclick(icon.x+icon.width/2,icon.y+icon.height/2);
  await expect.poll(()=>page.evaluate(()=>({
    maximized:(window as any).nativePort.renderer.nativeWindowMaximized,
    confirm:(window as any).nativePort.renderer.nativeConfirmState()?.message
  }))).toEqual({
    maximized:true,
    confirm:'\u662f\u5426\u7ed3\u675f\u6e38\u620f\uff1f'
  });
});

test('minimize and restore preserve the native battle view swap',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1&mute=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await page.waitForFunction(()=>{
    const memory=(window as any).nativePort.state.memory;
    return memory.readU32(0x004b4250+0x14)>0;
  });
  const state=()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    return{
      minimized:port.renderer.nativeWindowMinimized,
      view:[
        memory.readU32(0x004b4250+0x14),
        memory.readU32(0x004b4250+0x18),
        memory.readU32(0x004b4250+0x1c),
        memory.readU32(0x004b4250+0x20)
      ]
    };
  });
  const initial=await state();
  await page.locator(
    '.native-window-controls button[data-window-control="minimize"]'
  ).click();
  await expect.poll(state).toEqual({
    minimized:true,
    view:[initial.view[0]!,initial.view[1]!,initial.view[0]!,initial.view[1]!]
  });
  await page.locator(
    '.native-window-controls button[data-window-control="minimize"]'
  ).click();
  // 0x47BD9D restores +0x14/+0x18 from the saved +0x1C/+0x20 pair; it does
  // not clear the saved pair itself.
  await expect.poll(state).toEqual({
    minimized:false,
    view:[initial.view[0]!,initial.view[1]!,initial.view[0]!,initial.view[1]!]
  });
});

test('title-bar speed control cycles native playback rates',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&mute=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  const controls=page.locator('.native-window-controls button');
  await expect(controls).toHaveCount(4);
  expect(await controls.evaluateAll(buttons=>buttons.map(
    button=>button.getAttribute('data-window-control')
  ))).toEqual(['speed','minimize','maximize','close']);
  const speed=page.locator(
    '.native-window-controls button[data-window-control="speed"]'
  );
  await expect(speed).toHaveText('1x');
  for(const expected of ['2x','3x','5x','0.5x','1x']){
    await speed.click();
    await expect(speed).toHaveText(expected);
    await expect(speed).toHaveAttribute('data-speed',expected.slice(0,-1));
  }
  const measureTwoTicks=()=>page.evaluate(async()=>{
    const started=performance.now();
    await (window as any).nativePort.renderer.paceStoryText(2);
    return performance.now()-started;
  });
  const normalWait=await measureTwoTicks();
  await speed.click();
  await speed.click();
  await speed.click();
  await expect(speed).toHaveText('5x');
  const fastWait=await measureTwoTicks();
  expect(fastWait).toBeLessThan(normalWait*0.7);
  await speed.click();
  await speed.click();
  await expect(speed).toHaveText('1x');
});

test('native window chrome cannot acquire a browser text selection',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  const title=await page.locator('.native-window-titlebar strong').boundingBox();
  const root=await page.locator('.native-menu-root>button').first().boundingBox();
  expect(title).not.toBeNull();
  expect(root).not.toBeNull();
  for(const box of [title!,root!]){
    await page.mouse.move(box.x+1,box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(
      box.x+Math.max(1,box.width-1),box.y+box.height/2,
      {steps:8}
    );
    await page.mouse.up();
  }
  expect(await page.evaluate(()=>({
    selection:window.getSelection()?.toString()??'',
    frameUserSelect:getComputedStyle(document.querySelector<HTMLElement>(
      '.native-window-frame'
    )!).userSelect
  }))).toEqual({selection:'',frameUserSelect:'none'});
});

test('inactive battle window consumes the native activation click below its toolbar',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect(page.locator('html')).not.toHaveClass(/native-booting/,
    {timeout:30_000});
  const canvas=(await page.locator('#battle').boundingBox())!;
  await page.evaluate(()=>{
    window.dispatchEvent(new Event('blur'));
    (window as any).nativePointerBubbles=0;
    window.addEventListener('pointerdown',()=>{
      (window as any).nativePointerBubbles++;
    });
  });

  await page.mouse.click(canvas.x+320,canvas.y+200);
  expect(await page.evaluate(()=>({
    active:(window as any).nativePort.renderer.nativeWindowActive,
    bubbles:(window as any).nativePointerBubbles
  }))).toEqual({active:true,bubbles:0});

  await page.mouse.click(canvas.x+320,canvas.y+200);
  expect(await page.evaluate(()=>(window as any).nativePointerBubbles)).toBe(1);

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    (window as any).__nativeDocumentHasFocus=document.hasFocus;
    Object.defineProperty(document,'hasFocus',{
      configurable:true,value:()=>false
    });
    window.dispatchEvent(new Event('blur'));
    port.renderer.refreshNativePointerHover();
  });
  await page.mouse.click(canvas.x+320,canvas.y+20);
  expect(await page.evaluate(()=>(window as any).nativePointerBubbles)).toBe(2);
});

test('minimize hides the native small map and restore only reopens a suppressed map',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect(page.locator('html')).not.toHaveClass(/native-booting/,
    {timeout:30_000});
  await page.evaluate(()=>{
    (window as any).nativePort.renderer.setNativeSmallMapVisible(true);
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeSmallMapState())).toMatchObject({
      visible:true,suppressedByMinimize:false
    });

  const minimize=page.locator(
    '.native-window-controls button[data-window-control="minimize"]'
  );
  await minimize.click();
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeSmallMapState())).toMatchObject({
      visible:false,suppressedByMinimize:true
    });
  await expect(page.locator('#native-small-map-window')).toBeHidden();

  await minimize.click();
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeSmallMapState())).toMatchObject({
      visible:true,suppressedByMinimize:false
    });
  await expect(page.locator('#native-small-map-window')).toBeVisible();

  await page.locator(
    '#native-small-map-window .native-small-map-caption button'
  ).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeSmallMapState().visible)).toBe(false);
  await minimize.click();
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeSmallMapState())).toMatchObject({
      visible:false,suppressedByMinimize:false
    });
  await minimize.click();
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeSmallMapState())).toMatchObject({
      visible:false,suppressedByMinimize:false
    });
  await expect(page.locator('#native-small-map-window')).toBeHidden();
});

test('exiting the native application menu advances one weather frame without root-switch draws',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect(page.locator('html')).not.toHaveClass(/native-booting/,
    {timeout:30_000});
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.stopNativeWeatherTimer();
    port.state.memory.writeU32(0x004b3d08+0x14,1);
    // Stop 0x449C9F before freezing the frame. Leaving the 500 ms timer live
    // lets it advance between renderer.draw() and the element screenshot, which
    // made the otherwise exact weather fixture intermittently compare frames.
    port.session.stopNativeWeatherTimer();
    port.state.memory.writeU8(0x004b3d08+0x18,1);
  });
  const roots=page.locator('.native-menu-root>button');
  await roots.first().click();
  const titlebar=(await page.locator('.native-window-titlebar').boundingBox())!;
  await page.mouse.click(titlebar.x+120,titlebar.y+titlebar.height/2);
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.state.memory.readU8(0x004b3d08+0x18))).toBe(2);

  await roots.first().click();
  await roots.nth(1).hover();
  await expect(roots.nth(1)).toHaveAttribute('aria-expanded','true');
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.state.memory.readU8(0x004b3d08+0x18))).toBe(2);
  await roots.nth(1).click();
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.state.memory.readU8(0x004b3d08+0x18))).toBe(3);
});

test('resizing the host work area keeps the native unit-info modal centered',async({page})=>{
  test.setTimeout(90_000);
  const capture=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const canvasRect=canvas.getBoundingClientRect();
    const dialogRect=document.querySelector<HTMLElement>(
      '#unit-info-dialog'
    )!.getBoundingClientRect();
    const bounds=renderer.nativeUnitInfoBounds();
    return {
      canvas:{x:canvasRect.x,y:canvasRect.y,width:canvas.width,height:canvas.height},
      dialog:{x:dialogRect.x,y:dialogRect.y,width:dialogRect.width,height:dialogRect.height},
      bounds,
      expected:{
        x:canvasRect.x+Math.trunc((canvas.width-bounds.width)/2),
        y:canvasRect.y+Math.trunc((canvas.height-bounds.height)/2)
      },
      scroll:{x:scrollX,y:scrollY,height:document.documentElement.scrollHeight}
    };
  });

  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>{
    (window as any).nativePort.session.debugSelectSlot(0);
    // The inspection sidebar is host-only and hidden when the native work
    // area is narrow. Invoke the same command button through the DOM rather
    // than requiring browser-only chrome to remain visible.
    document.querySelector<HTMLButtonElement>('#unit-info')!.click();
  });
  await expect(page.locator('#unit-info-dialog')).toBeVisible();

  const initial=await capture();
  expect(initial.bounds).toMatchObject({width:285,height:340});
  expect(initial.dialog).toEqual({
    ...initial.expected,width:285,height:340
  });

  for(const viewport of [{width:1180,height:780},{width:900,height:650}]){
    await page.setViewportSize(viewport);
    await expect.poll(async()=>{
      const current=await capture();
      return current.dialog.x===current.expected.x
        &&current.dialog.y===current.expected.y
        &&current.dialog.width===285
        &&current.dialog.height===340
        &&current.scroll.y===0;
    }).toBe(true);
    const resized=await capture();
    expect(resized.dialog).toEqual({
      ...resized.expected,width:285,height:340
    });
    expect(resized.scroll.height).toBeLessThanOrEqual(viewport.height);
  }
});

test('hover resolves the cell under the current pointer without a stale sample',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.cameraX=96;
    port.renderer.cameraY=192;
    port.renderer.draw();
  });
  for(const cell of [[5,6],[8,10],[11,8],[7,13]]){
    const point=await page.evaluate(
      ([x,y])=>(window as any).nativePort.renderer.tileClientPoint(x,y),
      cell
    );
    await page.mouse.move(point.x,point.y);
    await expect.poll(()=>page.evaluate(()=>({
      cell:(window as any).nativePort.renderer.nativeBattlefieldCursorCell(),
      cameraX:(window as any).nativePort.renderer.cameraX,
      cameraY:(window as any).nativePort.renderer.cameraY
    }))).toEqual({
      cell:{
        x:cell[0]!-Math.trunc(96/48),
        y:cell[1]!-Math.trunc(192/48)
      },
      cameraX:96,cameraY:192
    });
  }
});

test('native client resize keeps hover coordinates mapped to the same world cell',async({page})=>{
  await page.setViewportSize({width:1180,height:780});
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.cameraX=96;
    renderer.cameraY=192;
    renderer.draw();
  });
  const before=await page.evaluate(
    ()=>(window as any).nativePort.renderer.tileClientPoint(8,10)
  );
  await page.mouse.move(before.x,before.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeBattlefieldCursorCell()
  )).toEqual({x:6,y:6});

  await page.setViewportSize({width:900,height:650});
  const resizedCell=await page.evaluate(pointer=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    const pixelX=(pointer.x-metrics.rect.left)*metrics.width/metrics.rect.width;
    const pixelY=(pointer.y-metrics.rect.top)*metrics.height/metrics.rect.height;
    return{
      x:Math.floor(pixelX/48),
      y:Math.floor((pixelY-metrics.battlefieldTop)/48)
    };
  },before);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeBattlefieldCursorCell()
  )).toEqual(resizedCell);
  const after=await page.evaluate(
    ()=>(window as any).nativePort.renderer.tileClientPoint(8,10)
  );
  await page.mouse.move(after.x,after.y);
  await expect.poll(()=>page.evaluate(()=>({
    cursor:(window as any).nativePort.renderer.nativeBattlefieldCursorCell(),
    cell:(window as any).nativePort.renderer.tileClientPoint(8,10)
  }))).toEqual({cursor:{x:6,y:6},cell:after});
});

test('edge scrolling keeps one hover cell in range view, globals and cache',async({page})=>{
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.cameraX=96;
    port.renderer.cameraY=192;
    port.renderer.draw();
    const metrics=port.renderer.nativeViewMetrics();
    const rect=document.querySelector<HTMLCanvasElement>('#battle')!
      .getBoundingClientRect();
    return{
      x:rect.left+metrics.width/2,
      y:rect.top+metrics.battlefieldTop+40,
      cameraY:port.renderer.cameraY
    };
  });
  await page.mouse.move(point.x,point.y);
  const sampleHover=()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const memory=port.state.memory;
    const view=renderer.nativeBattlefieldCursorCell();
    const global={
      x:memory.readU8(0x004b4248),y:memory.readU8(0x004b4249)
    };
    const cache=renderer.battleHoverCellState.cache;
    return{
      cameraY:renderer.cameraY,
      cameraX:renderer.cameraX,
      view,
      global,
      cache:{x:cache[0],y:cache[1]}
    };
  });
  await expect.poll(async()=>{
    const sample=await sampleHover();
    return sample.cameraY<point.cameraY
    &&sample.global.x===sample.cache.x&&sample.global.y===sample.cache.y
    &&sample.view.x===sample.global.x-Math.trunc(sample.cameraX/48)
    &&sample.view.y===sample.global.y-Math.trunc(sample.cameraY/48);
  }).toBe(true);
  const sample=await sampleHover();
  expect(sample.global).toEqual(sample.cache);
  expect(sample.view).toEqual({
    x:sample.global.x-Math.trunc(sample.cameraX/48),
    y:sample.global.y-Math.trunc(sample.cameraY/48)
  });
  await page.mouse.move(1,1);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.edgeScrollInterval===undefined
  )).toBe(true);
});

test('leaving battlefield for native window chrome clears hover and edge scrolling',async({page})=>{
  await page.setViewportSize({width:974,height:881});
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const edgePoint=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.cameraX=96;
    renderer.cameraY=192;
    renderer.syncNativeBattlefieldCameraFields();
    renderer.draw();
    const metrics=renderer.nativeViewMetrics();
    return{
      x:metrics.rect.left+metrics.rect.width/2,
      y:metrics.rect.top+(metrics.battlefieldTop+8)
        *metrics.rect.height/metrics.height
    };
  });
  await page.mouse.move(edgePoint.x,edgePoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{
      inside:renderer.pointerInsideBattlefield,
      edgeActive:renderer.edgeScrollInterval!==undefined
    };
  })).toEqual({inside:true,edgeActive:true});

  const titlebar=await page.locator('.native-window-titlebar').first()
    .boundingBox();
  if(!titlebar)throw new Error('Native titlebar is unavailable');
  await page.mouse.move(
    titlebar.x+titlebar.width/2,titlebar.y+titlebar.height/2
  );
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    return{
      inside:renderer.pointerInsideBattlefield,
      valid:renderer.pointerPositionValid,
      edgeActive:renderer.edgeScrollInterval!==undefined,
      cursor:renderer.nativeBattlefieldCursorCell(),
      global:[
        port.state.memory.readU8(0x004b4248),
        port.state.memory.readU8(0x004b4249)
      ],
      hovered:renderer.nativeHoveredTerrain()??null,
      unitInfo:renderer.nativeBattleUnitInformationState()??null
    };
  })).toEqual({
    inside:false,valid:false,edgeActive:false,
    cursor:{x:0xff,y:0xff},global:[0xff,0xff],
    hovered:null,unitInfo:null
  });
});

test('stationary overlay insertion invalidates native battlefield hover',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.cameraX=96;
    renderer.cameraY=192;
    renderer.syncNativeBattlefieldCameraFields();
    renderer.draw();
    return renderer.tileClientPoint(8,10);
  });
  await page.mouse.move(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{
      inside:renderer.pointerInsideBattlefield,
      cursor:renderer.nativeBattlefieldCursorCell()
    };
  })).toEqual({inside:true,cursor:{x:6,y:6}});

  await page.evaluate(({x,y})=>{
    const blocker=document.createElement('div');
    blocker.id='stationary-native-pointer-blocker';
    Object.assign(blocker.style,{
      position:'fixed',left:`${x}px`,top:`${y}px`,
      width:'8px',height:'8px',zIndex:'9999'
    });
    document.body.append(blocker);
    (window as any).nativePort.renderer.refreshNativePointerHover();
  },point);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    return{
      inside:renderer.pointerInsideBattlefield,
      valid:renderer.pointerPositionValid,
      cursor:renderer.nativeBattlefieldCursorCell(),
      global:[
        port.state.memory.readU8(0x004b4248),
        port.state.memory.readU8(0x004b4249)
      ]
    };
  })).toEqual({
    inside:false,valid:false,cursor:{x:0xff,y:0xff},global:[0xff,0xff]
  });
  await page.evaluate(()=>{
    document.querySelector('#stationary-native-pointer-blocker')?.remove();
  });
});

test('native window focus transition invalidates and restores battlefield hover',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.cameraX=96;
    renderer.cameraY=192;
    renderer.syncNativeBattlefieldCameraFields();
    renderer.draw();
    return renderer.tileClientPoint(8,10);
  });
  await page.mouse.move(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    inside:(window as any).nativePort.renderer.pointerInsideBattlefield,
    cursor:(window as any).nativePort.renderer.nativeBattlefieldCursorCell()
  }))).toEqual({inside:true,cursor:{x:6,y:6}});

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    (window as any).__nativeDocumentHasFocus=document.hasFocus;
    Object.defineProperty(document,'hasFocus',{
      configurable:true,value:()=>false
    });
    window.dispatchEvent(new Event('blur'));
    port.renderer.refreshNativePointerHover();
  });
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    return{
      inside:renderer.pointerInsideBattlefield,
      valid:renderer.pointerPositionValid,
      focused:document.hasFocus(),
      cursor:renderer.nativeBattlefieldCursorCell(),
      global:[
        port.state.memory.readU8(0x004b4248),
        port.state.memory.readU8(0x004b4249)
      ]
    };
  })).toEqual({
    inside:false,valid:false,focused:false,
    cursor:{x:0xff,y:0xff},global:[0xff,0xff]
  });

  await page.evaluate(()=>{
    Object.defineProperty(document,'hasFocus',{
      configurable:true,value:(window as any).__nativeDocumentHasFocus
    });
    window.dispatchEvent(new Event('focus'));
  });
  await expect.poll(()=>page.evaluate(()=>({
    inside:(window as any).nativePort.renderer.pointerInsideBattlefield,
    cursor:(window as any).nativePort.renderer.nativeBattlefieldCursorCell()
  }))).toEqual({inside:true,cursor:{x:6,y:6}});
});

test('right-button down reaches the native mouse state before context cancel',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const state=await page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const rect=canvas.getBoundingClientRect();
    const renderer=(window as any).nativePort.renderer;
    const read=()=>({
      left:new DataView(
        renderer.edgeScrollMouseState.bytes.buffer
      ).getInt32(0x28,true),
      right:new DataView(
        renderer.edgeScrollMouseState.bytes.buffer
      ).getInt32(0x30,true)
    });
    const point={clientX:rect.left+rect.width/2,clientY:rect.top+180};
    canvas.dispatchEvent(new PointerEvent('pointerdown',{
      bubbles:true,cancelable:true,button:2,buttons:2,
      pointerId:2,pointerType:'mouse',...point
    }));
    const pressed=read();
    canvas.dispatchEvent(new PointerEvent('pointerup',{
      bubbles:true,cancelable:true,button:2,buttons:0,
      pointerId:2,pointerType:'mouse',...point
    }));
    return {pressed,released:read()};
  });
  expect(state).toEqual({
    pressed:{left:0,right:2},released:{left:0,right:0}
  });
});

test('every visible battlefield cell maps pointer coordinates to one native cursor cell',async({page})=>{
  await page.setViewportSize({width:900,height:650});
  await page.goto('/?scenario=0&skipStory=1');
  await waitForNativeOpening(page);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    renderer.cameraX=96;
    renderer.cameraY=96;
    renderer.syncNativeBattlefieldCameraFields();
    renderer.draw();
    const metrics=renderer.nativeViewMetrics();
    const rect=metrics.rect;
    const firstX=Math.trunc(renderer.cameraX/48);
    const firstY=Math.trunc(renderer.cameraY/48);
    const columns=Math.floor(metrics.battlefieldWidth/48);
    const rows=Math.floor(metrics.battlefieldHeight/48);
    const mismatches:Array<{
      world:[number,number];expected:[number,number];
      view:[number,number];global:[number,number];cache:[number,number];
    }>=[];
    for(let row=0;row<rows;row++){
      for(let column=0;column<columns;column++){
        const worldX=firstX+column,worldY=firstY+row;
        const nativeX=column*48+24;
        const nativeY=metrics.battlefieldTop+row*48+24;
        canvas.dispatchEvent(new PointerEvent('pointermove',{
          bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',
          clientX:rect.left+nativeX*rect.width/metrics.width,
          clientY:rect.top+nativeY*rect.height/metrics.height
        }));
        const view=renderer.nativeBattlefieldCursorCell();
        const memory=port.state.memory;
        const global=[
          memory.readU8(0x004b4248),memory.readU8(0x004b4249)
        ] as [number,number];
        const cache=renderer.battleHoverCellState.cache;
        // Edge-band cells may commit one native camera step during the same
        // pointer frame. The stable invariant is therefore the post-frame
        // relation between global cursor, camera and viewport-local view.
        const expected=[
          global[0]-Math.trunc(renderer.cameraX/48),
          global[1]-Math.trunc(renderer.cameraY/48)
        ] as [number,number];
        if(
          view.x!==expected[0]||view.y!==expected[1]
          ||cache[0]!==global[0]||cache[1]!==global[1]
        )mismatches.push({
          world:[worldX,worldY],expected,view:[view.x,view.y],
          global,cache:[cache[0],cache[1]]
        });
      }
    }
    return{checked:columns*rows,mismatches};
  });
  expect(result).toEqual({checked:198,mismatches:[]});
});

test('battle phase overlay owns the wheel and keeps its text fixed',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await waitForNativeOpening(page);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    renderer.cameraX=96;
    renderer.cameraY=96;
    renderer.syncNativeBattlefieldCameraFields();
    renderer.beginNativeBattlePhaseTransition(0x28,18,11);
    for(let column=0;column<18;column++){
      renderer.setNativeBattlePhaseColumn(column);
    }
    const textDraws:Array<{x:number;y:number;width:number;height:number}>= [];
    const drawImage=renderer.context.drawImage.bind(renderer.context);
    renderer.context.drawImage=(...args:any[])=>{
      const image=args[0] as CanvasImageSource&{height?:number;width?:number};
      if((image.height??0)===48&&(image.width??0)>48){
        textDraws.push({
          x:Number(args[1]),y:Number(args[2]),
          width:Number(image.width),height:Number(image.height)
        });
      }
      return (drawImage as any)(...args);
    };
    renderer.addNativeBattlePhaseText(
      '我方回合',{left:80,top:120,right:560,bottom:368},48,0x12,0
    );
    renderer.draw();
    const before={
      camera:[renderer.cameraX,renderer.cameraY],
      image:canvas.toDataURL()
    };
    const accepted=!canvas.dispatchEvent(new WheelEvent('wheel',{
      bubbles:true,cancelable:true,deltaY:120
    }));
    const after={
      camera:[renderer.cameraX,renderer.cameraY],
      image:canvas.toDataURL()
    };
    return{
      accepted,before,after,textDraws,
      paletteColors:[0x2a,0x24,0x12].map(
        index=>renderer.nativeMapPaletteColor(index)
      )
    };
  });
  expect(result.accepted).toBe(true);
  expect(result.after).toEqual(result.before);
  expect(result.textDraws.some((draw:any)=>draw.y===220)).toBe(true);
  expect(result.paletteColors).toEqual([
    'rgb(0,0,192)','rgb(144,32,240)','rgb(240,240,240)'
  ]);
});

test('native phase overlay uses the fast message-pump reveal cadence',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await waitForNativeOpening(page);
  const timing=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const renderer=port.renderer;
    let columns=0;
    const begin=renderer.beginNativeBattlePhaseTransition.bind(renderer);
    renderer.beginNativeBattlePhaseTransition=(
      color:number,nextColumns:number,rows:number
    )=>{
      columns=nextColumns;
      return begin(color,nextColumns,rows);
    };
    const nativeRaf=window.requestAnimationFrame.bind(window);
    let frames=0;
    window.requestAnimationFrame=(callback:FrameRequestCallback)=>{
      frames++;
      return nativeRaf(callback);
    };
    const started=performance.now();
    try{
      await session.presentNativeBattleSideReset(1,0);
    }finally{
      renderer.beginNativeBattlePhaseTransition=begin;
      window.requestAnimationFrame=nativeRaf;
    }
    return {columns,frames,elapsed:performance.now()-started};
  });
  // The native 0x47EAC4 pump is non-blocking and visibly sweeps quickly; the
  // Web uses one display frame per column and per message wait iteration.
  expect(timing.columns).toBeGreaterThan(0);
  expect(timing.frames).toBeGreaterThanOrEqual(timing.columns*2);
  expect(timing.elapsed).toBeGreaterThan(500);
  expect(timing.elapsed).toBeLessThan(5_000);
});

test('every native modal surface consumes wheel input without moving the camera',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await waitForNativeOpening(page);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const names=[
      'strategyMenuRows','itemMenuRows','dialogueView','mainMenuView',
      'nativeStartupPresentationStill','nativeStartupPresentationEnabled',
      'nativeBattleGameOverVisible','nativeBattleExitVisible','partySetupView',
      'confirmView','toolbarDialog','unitInfoView','settingsView',
      'nativeBattlePhaseTransition','actionMenuPlacement'
    ] as const;
    const blocked:string[]=[];const moved:string[]=[];
    const reset=()=>{
      for(const name of names){
        if(name==='nativeStartupPresentationEnabled')renderer[name]=false;
        else if(name==='nativeBattleGameOverVisible'||name==='nativeBattleExitVisible'){
          renderer[name]=false;
        }else renderer[name]=undefined;
      }
    };
    for(const name of names){
      reset();
      renderer.cameraX=96;renderer.cameraY=96;
      if(name==='nativeStartupPresentationEnabled')renderer[name]=true;
      else if(name==='nativeBattleGameOverVisible'||name==='nativeBattleExitVisible'){
        renderer[name]=true;
      }else if(name==='nativeBattlePhaseTransition'){
        renderer[name]={
          columns:18,rows:11,hatchColor:0x28,
          revealed:new Set([0]),clearing:false,text:[]
        };
      }else if(name==='actionMenuPlacement'){
        renderer[name]={};
      }else renderer[name]=[];
      const accepted=canvas.dispatchEvent(new WheelEvent('wheel',{
        bubbles:true,cancelable:true,deltaY:120
      }));
      if(!accepted)blocked.push(name);
      if(renderer.cameraX!==96||renderer.cameraY!==96)moved.push(name);
    }
    reset();
    return{blocked,moved};
  });
  expect(result.blocked).toHaveLength(15);
  expect(result.moved).toEqual([]);
});

test('enemy side entry applies native 0x44DF61 turn damage to flagged actors',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    session.automationMode=false;
    session.dialogue.skipsPresentation=()=>false;
    const enemies=port.state.units.filter((unit:any)=>
      unit.slot>=0x23&&unit.slot<0x73&&unit.hp>1&&unit.maxHp>10
    );
    const flagged=enemies[0],untouched=enemies[1];
    if(!flagged||!untouched)throw new Error('Two enemy actors are required');
    const actorAddress=(slot:number)=>0x004b2c50+slot*0x24;
    const setActor=(unit:any,state:number)=>{
      unit.hidden=false;
      unit.hp=unit.maxHp;
      unit.statusFlags=state;
      port.state.memory.writeU32(actorAddress(unit.slot)+0x10,unit.hp);
      port.state.memory.writeU8(actorAddress(unit.slot)+0x1e,state);
    };
    setActor(flagged,0x10);
    setActor(untouched,0);
    flagged.mp=99;
    port.state.memory.writeU32(actorAddress(flagged.slot)+0x14,7);
    const expectedDamage=Math.max(1,Math.trunc(flagged.maxHp/10));
    let cameraSteps=0;
    let damageMp=-1;
    let damageHoldTicks=-1;
    let damageObjectSelector=-1;
    const originalCameraStep=port.renderer.showNativeCameraStep.bind(
      port.renderer
    );
    const originalShowTargetResource=port.renderer.showNativeTargetResource.bind(
      port.renderer
    );
    port.renderer.showNativeCameraStep=async(x:number,y:number)=>{
      cameraSteps++;
      return originalCameraStep(x,y);
    };
    port.renderer.showNativeTargetResource=async(
      unit:any,input:any
    )=>{
      if(unit.slot===flagged.slot){
        damageMp=input.currentMp;
        damageHoldTicks=input.finalFlag!==0?8:4;
        damageObjectSelector=input.objectSelector;
      }
      return originalShowTargetResource(unit,input);
    };
    try{
      await session.applyNativeSideTurnDamage(1);
    }finally{
      port.renderer.showNativeCameraStep=originalCameraStep;
      port.renderer.showNativeTargetResource=originalShowTargetResource;
    }
    return {
      flaggedHp:flagged.hp,
      flaggedMemoryHp:port.state.memory.readU32(actorAddress(flagged.slot)+0x10),
      untouchedHp:untouched.hp,
      untouchedMemoryHp:port.state.memory.readU32(actorAddress(untouched.slot)+0x10),
      expectedDamage,maxHp:flagged.maxHp,
      cameraX:port.renderer.cameraX,
      cameraY:port.renderer.cameraY,
      nativeCameraX:port.state.memory.readU32(0x004b4254),
      nativeCameraY:port.state.memory.readU32(0x004b4258),
      cameraSteps,damageMp,damageHoldTicks,damageObjectSelector
    };
  });
  expect(result.flaggedHp).toBe(result.maxHp-result.expectedDamage);
  expect(result.flaggedMemoryHp).toBe(result.flaggedHp);
  expect(result.untouchedHp).toBeGreaterThan(1);
  expect(result.untouchedMemoryHp).toBe(result.untouchedHp);
  expect(result.cameraX).toBe(result.nativeCameraX);
  expect(result.cameraY).toBe(result.nativeCameraY);
  expect(result.cameraSteps).toBeGreaterThan(0);
  expect(result.damageMp).toBe(7);
  expect(result.damageHoldTicks).toBe(8);
  expect(result.damageObjectSelector).toBe(0xff);
});

test('enemy settlement applies native 0x43CDDD equipment recovery and writeback',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const enemies=port.state.units.filter((unit:any)=>
      unit.slot>=0x23&&unit.slot<0x73
    );
    const target=enemies[0];
    if(!target)throw new Error('Enemy actor is required');
    const actorOffset=(slot:number)=>0x004b2c50+slot*0x24;
    for(const unit of enemies){
      port.state.memory.writeU8(actorOffset(unit.slot)+0x0c,0);
    }
    const characterAddress=0x004a1b68+target.unitId*0x48;
    port.state.memory.writeU8(characterAddress+0x2e,52);
    port.state.memory.writeU8(characterAddress+0x2f,0);
    port.state.memory.writeU8(characterAddress+0x30,0);
    port.state.memory.writeU8(characterAddress+0x31,0xff);
    port.state.memory.writeU8(characterAddress+0x32,0);
    port.state.memory.writeU8(characterAddress+0x33,0);
    port.state.memory.writeU8(characterAddress+0x34,0xff);
    port.state.memory.writeU8(characterAddress+0x35,0);
    port.state.memory.writeU8(characterAddress+0x36,0);
    port.state.memory.writeU8(characterAddress+0x2d,0);
    port.state.memory.writeU32(characterAddress+0x1c,target.maxHp);
    port.state.memory.writeU8(characterAddress+0x20,target.maxMp);
    port.state.memory.writeU8(actorOffset(target.slot)+0x05,0);
    port.state.memory.writeU8(actorOffset(target.slot)+0x0c,2);
    port.state.memory.writeU8(actorOffset(target.slot)+0x1e,0);
    port.state.memory.writeU32(actorOffset(target.slot)+0x10,1);
    port.state.memory.writeU32(actorOffset(target.slot)+0x14,0);
    target.hidden=false;
    target.hp=1;
    target.mp=0;
    target.statusFlags=0;
    session.syncEquippedSlots(target);
    target.equipmentSlots=[];
    session.automationMode=false;
    session.dialogue.skipsPresentation=()=>false;
    await session.applyNativeBattleSettlement(0x23,0x73);
    return {
      hp:target.hp,maxHp:target.maxHp,
      memoryHp:port.state.memory.readU32(actorOffset(target.slot)+0x10),
      memoryMaxHp:port.state.memory.readU32(characterAddress+0x1c),
      equipmentItem:port.state.memory.readU8(characterAddress+0x2e),
      equipmentLevel:port.state.memory.readU8(characterAddress+0x2f),
      equipmentExperience:port.state.memory.readU8(characterAddress+0x30),
      presentation:port.renderer.nativeTargetResourcePresentationState().at(-1)
    };
  });
  expect(result.hp).toBeGreaterThan(1);
  expect(result.hp).toBeLessThanOrEqual(result.maxHp);
  expect(result.memoryHp).toBe(result.hp);
  expect(result.maxHp).toBe(result.memoryMaxHp);
  expect(result.equipmentItem).toBe(52);
  expect(result.presentation.branch).toBe('detail');
  expect(result.presentation.objectSelector).toBe(0xff);
});

test('scenario actor orientation honors setup camera and completion wait flags',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.state?.units?.length
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find((candidate:any)=>
      !candidate.hidden&&candidate.hp>0&&candidate.x>=3&&candidate.y>=3
    )??port.state.units.find((candidate:any)=>
      !candidate.hidden&&candidate.hp>0
    );
    if(!unit)throw new Error('Expected an active S00 actor');
    const camera=()=>({
      x:port.state.memory.readU32(0x004b4254),
      y:port.state.memory.readU32(0x004b4258)
    });
    const before=camera();
    const originalWait=session.waitTicks.bind(session);
    let waits:number[]=[];
    session.waitTicks=(ticks:number)=>{
      waits.push(ticks);return Promise.resolve();
    };
    const direction=(unit.direction+1)&3;
    await session.eexEventHost().orient(
      unit.unitId,0xffff,direction,1,1,0
    );
    const setup={camera:camera(),waits:[...waits]};
    waits=[];
    await session.eexEventHost().orient(
      unit.unitId,0xffff,(direction+1)&3,1,0,1
    );
    session.waitTicks=originalWait;
    return{before,setup,completionWaits:[...waits]};
  });
  expect(result.setup.camera).not.toEqual(result.before);
  expect(result.setup.waits).toEqual([8]);
  expect(result.completionWaits).toEqual([8]);
});

test('overlapping units use the native projection draw order for hover',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004ac63c,3);
    for(const unit of port.state.units){
      unit.hidden=true;
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+0x20,0
      );
    }
    const far=port.state.units.find((unit:any)=>unit.slot===35);
    const near=port.state.units.find((unit:any)=>unit.slot===36);
    if(!far||!near)throw new Error('Expected native S00 overlap units');
    near.x=5;near.y=10;near.hp=Math.max(1,near.hp);near.hidden=false;
    far.x=5;far.y=11;far.hp=Math.max(1,far.hp);far.hidden=false;
    for(const unit of [near,far]){
      const actor=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(actor+0x20,1);
      port.state.memory.writeU8(actor+0x06,unit.x);
      port.state.memory.writeU8(actor+0x07,unit.y);
      port.state.memory.writeU32(actor+0x10,unit.hp);
    }
    near.x=1;near.y=1;far.x=2;far.y=2;
    near.unitId=0x7fe;far.unitId=0x7ff;
    near.name='stale-near';far.name='stale-far';
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.updateHoveredUnitAt(250,590);
    const order=port.renderer.nativeBattleRenderOrder().map(
      ({unit,recordIndex}:any)=>({
        slot:unit.slot,x:port.renderer.unitX(unit),
        y:port.renderer.unitY(unit),recordIndex
      })
    );
    const stableOrder=port.renderer.nativeBattleRenderOrder().map(
      ({unit,recordIndex}:any)=>({
        slot:unit.slot,x:port.renderer.unitX(unit),
        y:port.renderer.unitY(unit),recordIndex
      })
    );
    far.hidden=true;
    port.state.memory.writeU8(0x004b2c50+far.slot*0x24+0x20,0);
    const releasedOrder=port.renderer.nativeBattleRenderOrder().map(
      ({unit}:any)=>unit.slot
    );
    far.hidden=false;
    port.state.memory.writeU8(0x004b2c50+far.slot*0x24+0x20,1);
    const reacquiredOrder=port.renderer.nativeBattleRenderOrder().map(
      ({unit,recordIndex}:any)=>({
        slot:unit.slot,recordIndex
      })
    );
    const reacquiredAgain=port.renderer.nativeBattleRenderOrder().map(
      ({unit,recordIndex}:any)=>({
        slot:unit.slot,recordIndex
      })
    );
    return {
      hover:port.renderer.nativeHoveredTerrain(),
      effectSelection:port.renderer.nativeCampaignEffectSelectionState(),
      order,stableOrder,releasedOrder,reacquiredOrder,reacquiredAgain
    };
  });
  expect(result.order.map(({slot,x,y}:any)=>({slot,x,y}))).toEqual([
    {slot:36,x:5,y:10},
    {slot:35,x:5,y:11}
  ]);
  expect(result.stableOrder).toEqual(result.order);
  expect(result.releasedOrder).not.toContain(35);
  expect(result.reacquiredOrder.map(({slot}:any)=>slot)).toContain(35);
  expect(result.reacquiredAgain).toEqual(result.reacquiredOrder);
  expect(new Set(result.order.map(({recordIndex}:any)=>recordIndex)).size)
    .toBe(2);
  expect(result.hover).toMatchObject({
    slot:35,x:5,y:11,renderIndex:result.order[1].recordIndex,
    label:'\u5f20\u5b9d'
  });
  expect(result.effectSelection.selectedIndex)
    .toBe(result.order[1].recordIndex);
  expect(result.effectSelection.previousIndex)
    .toBe(result.order[1].recordIndex);
  expect(result.effectSelection.tooltip).toMatchObject({
    visible:true,text:'\u5f20\u5b9d'
  });
});

test('pointer click selects the native topmost unit at an overlap',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    for(const unit of port.state.units)unit.hidden=true;
    const controllable=port.state.units.filter((unit:any)=>
      session.nativeManualControllable(unit)
      &&unit.unitId!==0xffff&&unit.hp>0
    );
    const [first,second]=controllable;
    if(!first||!second)throw new Error(
      `Expected two controllable units, found ${controllable.length}`
    );
    for(const unit of [first,second]){
      unit.x=5;unit.y=10;unit.hidden=false;unit.acted=false;
      unit.hp=Math.max(1,unit.hp);
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+0x0c,2);
      port.state.memory.writeU8(address+0x06,unit.x);
      port.state.memory.writeU8(address+0x07,unit.y);
      port.state.memory.writeU32(address+0x10,unit.hp);
    }
    session.currentSide='player';
    session.selected=undefined;
    session.actionMode=undefined;
    session.actionMenuReady=false;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.renderer.draw();
    return port.renderer.tileClientPoint(5,10);
  });
  await page.mouse.move(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    hover:(window as any).nativePort.renderer.nativeHoveredTerrain()?.slot,
    preferred:(window as any).nativePort.renderer.nativeHoveredUnitSlotAtCell(5,10)
  }))).toEqual({hover:expect.any(Number),preferred:expect.any(Number)});
  const hovered=await page.evaluate(()=>
    (window as any).nativePort.renderer.nativeHoveredUnitSlotAtCell(5,10)
  );
  await page.evaluate(slot=>{
    const port=(window as any).nativePort;
    port.state.occupancy[10*port.state.width+5]=slot;
  },hovered);
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.selected?.slot
  )).toBe(hovered);
  const occupancyResult=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const occupied=port.state.occupancy[10*port.state.width+5];
    const other=port.state.units.find((unit:any)=>
      unit.slot!==occupied&&unit.x===5&&unit.y===10
    )?.slot;
    port.session.selected=undefined;
    port.session.actionMode=undefined;
    port.session.actionMenuReady=false;
    await port.session.clickTile(5,10,other);
    return{occupied,selected:port.session.selected?.slot};
  });
  expect(occupancyResult.selected).toBe(occupancyResult.occupied);
  const emptyOccupancyResult=await page.evaluate(async preferred=>{
    const port=(window as any).nativePort;
    const session=port.session;
    port.state.occupancy[10*port.state.width+5]=0xff;
    session.selected=undefined;
    session.actionMode=undefined;
    session.actionMenuReady=false;
    await session.clickTile(5,10,preferred);
    return session.selected?.slot;
  },hovered);
  expect(emptyOccupancyResult).toBeUndefined();
  const highMarkerResult=await page.evaluate(async preferred=>{
    const port=(window as any).nativePort;
    const session=port.session;
    port.state.occupancy[10*port.state.width+5]=0x80;
    session.selected=undefined;
    session.actionMode=undefined;
    session.actionMenuReady=false;
    await session.clickTile(5,10,preferred);
    return session.selected?.slot;
  },hovered);
  expect(highMarkerResult).toBeUndefined();
});

test('click occupancy resolves the actor through its live position',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    for(const unit of port.state.units)unit.hidden=true;
    const unit=port.state.units.find((candidate:any)=>
      session.nativeManualControllable(candidate)
      &&candidate.unitId!==0xffff&&candidate.hp>0
    );
    if(!unit)throw new Error('Missing live-position click actor');
    unit.hidden=false;unit.acted=false;unit.hp=Math.max(1,unit.hp);
    unit.x=0;unit.y=0;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU8(actor+0x06,12);
    port.state.memory.writeU8(actor+0x07,8);
    port.state.memory.writeU32(actor+0x10,unit.hp);
    port.state.occupancy.fill(0xff);
    port.state.occupancy[8*port.state.width+12]=unit.slot;
    session.currentSide='player';
    session.selected=undefined;session.actionMode=undefined;
    session.actionMenuReady=false;
    await session.clickTile(12,8,0xff);
    return{expected:unit.slot,selected:session.selected?.slot};
  });
  expect(result.selected).toBe(result.expected);
});

test('right-click unit information uses native occupancy',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const fixture=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>
      candidate.slot===0
    );
    if(!unit)throw new Error('Missing native right-click fixture');
    for(const candidate of port.state.units)candidate.hidden=true;
    unit.hidden=false;
    unit.hp=Math.max(1,unit.hp);
    unit.x=5;unit.y=10;
    const address=0x004b2c50;
    const liveUnitId=port.state.memory.readU16(address);
    unit.unitId=999;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x06,unit.x);
    port.state.memory.writeU8(address+0x07,unit.y);
    port.state.memory.writeU32(address+0x10,unit.hp);
    port.session.cancelSelection();
    const secondary=port.session.runNativeBattleSelectionSecondaryFrame.bind(
      port.session
    );
    port.session.__nativeSecondaryFrames=0;
    port.session.runNativeBattleSelectionSecondaryFrame=(activate:Function)=>{
      port.session.__nativeSecondaryFrames++;
      return secondary(activate);
    };
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.state.occupancy[10*port.state.width+5]=0xff;
    port.renderer.draw();
    return{
      slot:unit.slot,unitId:liveUnitId,
      point:port.renderer.tileClientPoint(5,10)
    };
  });
  await page.mouse.move(fixture.point.x,fixture.point.y);
  await page.mouse.click(fixture.point.x,fixture.point.y,{button:'right'});
  await expect(page.locator('#unit-info-dialog')).toBeHidden();
  await page.evaluate(slot=>{
    const port=(window as any).nativePort;
    port.state.occupancy[10*port.state.width+5]=slot;
  },fixture.slot);
  await page.mouse.click(fixture.point.x,fixture.point.y,{button:'right'});
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.__nativeSecondaryFrames
  )).toBe(2);
  const refreshed=await page.evaluate(({unitId,slot})=>{
    const port=(window as any).nativePort;
    const actor=0x004b2c50+slot*0x24;
    const previousHp=port.state.memory.readU32(actor+0x10);
    const maximumHp=port.session.nativeMaximumHpForSlot(slot);
    const liveHp=previousHp===1&&maximumHp>1?2:1;
    port.state.memory.writeU32(actor+0x10,liveHp);
    port.session.refreshNativeUnitInfo(unitId);
    return {liveHp,maximumHp};
  },{unitId:fixture.unitId,slot:fixture.slot});
  await page.waitForTimeout(500);
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.nativeUnitInfoHostState()
  )).toEqual({visible:true,refreshUnitId:fixture.unitId});
  expect(await page.evaluate(()=>{
    const labels=[...document.querySelectorAll<HTMLElement>(
      '#unit-info-dialog dt'
    )];
    const index=labels.findIndex(label=>label.textContent==='HP');
    return document.querySelectorAll<HTMLElement>(
      '#unit-info-dialog dd'
    )[index]?.textContent;
  })).toBe(`${refreshed.liveHp} / ${refreshed.maximumHp}`);
});

test('dead live actors leave render order before cached hp sync',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live actor render fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU32(actor+0x10,0);
    port.renderer.draw();
    return {
      cachedHp:unit.hp,
      rendered:port.renderer.nativeBattleRenderOrder().some(
        (entry:any)=>entry.unit===unit
      )
    };
  })).toMatchObject({cachedHp:expect.any(Number),rendered:false});
});

test('live actor coordinates drive the native render order and projection',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live coordinate render fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const liveX=(unit.x+1)%port.state.width;
    const liveY=unit.y;
    port.state.memory.writeU8(actor+0x06,liveX);
    port.state.memory.writeU8(actor+0x07,liveY);
    const entry=port.renderer.nativeBattleRenderOrder().find(
      (candidate:any)=>candidate.unit===unit
    );
    if(!entry)throw new Error('Native render entry is missing');
    const recordX=entry.record.bytes[4]|(entry.record.bytes[5]<<8);
    const recordY=entry.record.bytes[6]|(entry.record.bytes[7]<<8);
    const signedWord=(low:number,high:number)=>{
      const value=low|(high<<8);
      return value&0x8000?value-0x10000:value;
    };
    const firstScreenX=signedWord(
      entry.record.bytes[0x1e],entry.record.bytes[0x1f]
    );
    const nextX=liveX+1<port.state.width?liveX+1:liveX-1;
    port.state.memory.writeU8(actor+0x06,nextX);
    const nextEntry=port.renderer.nativeBattleRenderOrder().find(
      (candidate:any)=>candidate.unit===unit
    );
    if(!nextEntry)throw new Error('Native render entry is missing after move');
    return {
      cachedX:unit.x,cachedY:unit.y,liveX,liveY,
      recordX,recordY,
      firstScreenX,
      nextX,
      nextRecordX:nextEntry.record.bytes[4]|(nextEntry.record.bytes[5]<<8),
      nextScreenX:signedWord(
        nextEntry.record.bytes[0x1e],nextEntry.record.bytes[0x1f]
      )
    };
  });
  expect(result.recordX).toBe(result.liveX);
  expect(result.recordY).toBe(result.liveY);
  expect(result.nextRecordX).toBe(result.nextX);
  expect(result.nextScreenX).not.toBe(result.firstScreenX);
});

test('live actor hidden flag removes a unit before cached hidden sync',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live hidden-flag fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const flags=port.state.memory.readU8(actor+0x0d);
    port.state.memory.writeU8(actor+0x0d,flags|0x80);
    return {
      cachedHidden:unit.hidden,
      rendered:port.renderer.nativeBattleRenderOrder().some(
        (entry:any)=>entry.unit===unit
      )
    };
  })).toEqual({cachedHidden:false,rendered:false});
});

test('live visibility state overrides cached hidden in both directions',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return port.state.memory.readU8(actor+0x0c)===2
        &&port.state.memory.readU32(actor+0x10)>0;
    });
    if(!unit)throw new Error('Missing live visibility fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(
      actor+0x0d,
      port.state.memory.readU8(actor+0x0d)&~0x80
    );
    port.state.memory.writeU8(actor+0x20,1);
    unit.hidden=true;
    const renderedWhenCacheHidden=port.renderer.nativeBattleRenderOrder()
      .some((entry:any)=>entry.unit===unit);
    port.state.memory.writeU8(actor+0x20,0);
    const renderedWhenLiveHidden=port.renderer.nativeBattleRenderOrder()
      .some((entry:any)=>entry.unit===unit);
    const liveId=port.state.memory.readU16(actor);
    port.session.eexEventHost().setActorVisibilityByUnitId(liveId,true);
    const renderedAfterShowCommand=port.renderer.nativeBattleRenderOrder()
      .some((entry:any)=>entry.unit===unit);
    port.session.eexEventHost().setActorVisibilityByUnitId(liveId,false);
    const renderedAfterHideCommand=port.renderer.nativeBattleRenderOrder()
      .some((entry:any)=>entry.unit===unit);
    return {
      renderedWhenCacheHidden,renderedWhenLiveHidden,
      renderedAfterShowCommand,renderedAfterHideCommand
    };
  });
  expect(result).toMatchObject({
    renderedWhenCacheHidden:true,renderedWhenLiveHidden:false,
    renderedAfterShowCommand:true,renderedAfterHideCommand:false
  });
});

test('dialogue speaker fallback resolves the live character name and actor',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>
      candidate.slot===0
    );
    if(!unit)throw new Error('Missing dialogue name fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const unitId=port.state.memory.readU16(actor);
    const character=0x004a1b68+unitId*0x48;
    const name=Uint8Array.from([0x54,0x45,0x53,0x54,0]);
    port.state.memory.bytes.set(name,character+8-port.state.memory.base);
    unit.name='stale-cached-name';
    port.renderer.showNativeDialogueLine('TEST','hello');
    port.state.memory.writeU8(character+8,0);
    return {
      unitId,
      dialogueUnitId:port.renderer.dialogueUnitId,
      liveName:port.renderer.nativeUnitName(unit)
    };
  });
  expect(result.liveName).toBe('');
  expect(result.dialogueUnitId).toBe(result.unitId);
});

test('S00 story dialogue uses live viewport geometry and formatted speaker names',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    // Force a right-pane transition, as the first S00 speaker does.
    renderer.dialogueUnitId=7;
    renderer.dialoguePaneFlag=1;
    renderer.showNativeDialogueLine('弓兵2','可、可恨……。',235);
    const metrics=renderer.nativeViewMetrics();
    return {
      state:renderer.nativeDialogueState(),metrics
    };
  });
  expect(result.state).toMatchObject({
    speaker:'弓兵',unitId:235,
    layout:{panelX:result.metrics.width-0x1c0}
  });
});

test('S00 attacker and post-hit speaker records stay distinct',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const portraits:number[]=[];
    const originalPortrait=renderer.portraitImage.bind(renderer);
    renderer.portraitImage=(index:number)=>{
      portraits.push(index);
      return originalPortrait(index);
    };
    renderer.dialogueUnitId=undefined;
    renderer.dialoguePaneFlag=1;
    renderer.showNativeDialogueLine('黄巾军4','啊！',undefined);
    const attacker=renderer.nativeDialogueState();
    renderer.hideNativeDialogue();
    renderer.showNativeDialogueLine('策士1','啊……。',undefined);
    const target=renderer.nativeDialogueState();
    renderer.portraitImage=originalPortrait;
    return {attacker,target,portraits};
  });
  expect(result.attacker).toMatchObject({speaker:'黄巾军',unitId:477});
  expect(result.target).toMatchObject({speaker:'策士',unitId:334});
  expect(result.portraits).toHaveLength(2);
  expect(result.portraits[0]).not.toBe(result.portraits[1]);
});

test('S00 scripted appearance centers camera and paints movement poses',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const actorIds=[32,3,33];
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===32);
    if(!unit)throw new Error('Missing Liu Bei actor');
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.occupancy.fill(0xff);
    for(const other of port.state.units){
      const address=0x004b2c50+other.slot*0x24;
      if(actorIds.includes(other.unitId)){
        port.state.memory.writeU8(address+0x0c,1);
        other.hidden=true;
      }else{
        port.state.memory.writeU8(address+0x0c,3);
        other.hidden=true;
      }
    }
    renderer.centerCameraOnCell(0,16);
    renderer.syncNativeViewCamera();
    const before=renderer.nativeViewMetrics();
    let cameraSyncs=0;
    const originalSync=renderer.syncNativeViewCamera.bind(renderer);
    renderer.syncNativeViewCamera=()=>{cameraSyncs++;originalSync();};
    for(const actorId of actorIds){
      await port.session.eexEventHost().showActor(actorId);
    }
    port.session.dialogue.setSkipPresentation(false);
    const paths:number[][]=[];
    const animateResults:boolean[]=[];
    const originalAnimate=renderer.animatePath.bind(renderer);
    renderer.animatePath=async(target:any,path:number[],onStep:Function)=>{
      paths.push([...path]);
      const rendered=await originalAnimate(target,path,onStep);
      animateResults.push(rendered);
      return rendered;
    };
    const posePositions=new Set<string>();
    let poseRenderCalls=0;
    let poseState:any;
    const originalClipped=renderer.terrainClippedUnitFrame.bind(renderer);
    renderer.terrainClippedUnitFrame=(
      candidate:any,image:CanvasImageSource,frame:number,mirrored:boolean
    )=>{
      if(candidate===unit)poseRenderCalls++;
      return originalClipped(candidate,image,frame,mirrored);
    };
    const originalDrawUnitAt=renderer.drawUnitAt.bind(renderer);
    renderer.drawUnitAt=(
      target:any,pixelX:number,pixelY:number,frame:number,flip:boolean
    )=>{
      const result=originalDrawUnitAt(target,pixelX,pixelY,frame,flip);
      if(target===unit){
        posePositions.add(`${pixelX},${pixelY}`);
        poseState??={
          status:renderer.nativeActorStatusClass(unit),
          hidden:renderer.unitHidden(unit),
          hp:renderer.unitHp(unit),
          hiddenSet:renderer.hiddenUnits.has(unit),
          campaignMap:Boolean(renderer.campaignMap),
          startupOwned:Boolean(renderer.nativeStartupSurfaceOwned),
          startupVideo:Boolean(renderer.nativeStartupVideoFrame),
          suppression:renderer.nativeDrawSuppressionDepth,
          suspended:renderer.nativePresentationDrawSuspended,
          frameDrawn:renderer.nativePresentationFrameDrawn
          ,image:Boolean(renderer.unitImage(unit))
        };
      }
      return result;
    };
    for(const [actorId,x] of [[32,11],[3,10],[33,12]] as const){
      await port.session.eexEventHost().moveActor(actorId,x,5,2);
    }
    renderer.terrainClippedUnitFrame=originalClipped;
    renderer.drawUnitAt=originalDrawUnitAt;
    renderer.animatePath=originalAnimate;
    renderer.syncNativeViewCamera=originalSync;
    const after=renderer.nativeViewMetrics();
    return {
      cameraSyncs,
      animatingBeforeMove:renderer.animating,
      before:{cameraX:before.cameraX,cameraY:before.cameraY},
      after:{cameraX:after.cameraX,cameraY:after.cameraY},
      paths,animateResults,posePositions:posePositions.size,poseRenderCalls,
      poseState,
      actors:actorIds.map(actorId=>{
        const row=port.state.units.find((candidate:any)=>
          candidate.unitId===actorId
        );
        const address=0x004b2c50+row.slot*0x24;
        return {actorId,status:port.state.memory.readU8(address+0x0c),
          x:port.state.memory.readU8(address+6),y:port.state.memory.readU8(address+7)};
      })
    };
  });
  expect(result.cameraSyncs).toBeGreaterThan(0);
  expect(result.after).not.toEqual(result.before);
  expect(result.paths).toHaveLength(3);
  expect(result.paths.every(path=>path.length>0)).toBe(true);
  expect(result.animateResults).toEqual([true,true,true]);
  expect(result.animatingBeforeMove).toBe(false);
  expect(result.poseState).toMatchObject({
    status:2,hidden:false,hiddenSet:false,campaignMap:false,
    startupOwned:false,startupVideo:false,suppression:0,
    suspended:false,frameDrawn:false,image:true
  });
  expect(result.poseState.hp).toBeGreaterThan(0);
  expect(result.posePositions).toBeGreaterThan(2);
  expect(result.poseRenderCalls).toBeGreaterThan(2);
  expect(result.actors).toEqual([
    {actorId:32,status:2,x:11,y:5},
    {actorId:3,status:2,x:10,y:5},
    {actorId:33,status:2,x:12,y:5}
  ]);
});

test('live actor identity drives the native render record',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live identity render fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const liveId=(unit.unitId^0x155)&0x0fff;
    port.state.memory.writeU16(actor,liveId);
    const entry=port.renderer.nativeBattleRenderOrder().find(
      (candidate:any)=>candidate.unit===unit
    );
    if(!entry)throw new Error('Native identity render entry is missing');
    return {
      cachedId:unit.unitId,liveId,
      identity:entry.record.bytes[0x3a]|(entry.record.bytes[0x3b]<<8)
    };
  });
  expect(result.identity).toBe(0x1000|result.liveId);
});

test('live actor state drives the unit art resource key',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const artKeys=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live art fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const unitId=port.state.memory.readU16(actor);
    const character=0x004a1b68+unitId*0x48;
    const cached=unit.art;
    const originalClass=port.state.memory.readU8(character+0x2b);
    let live=cached;
    for(let classId=0;classId<0x35;classId++){
      port.state.memory.writeU8(character+0x2b,classId);
      live=port.renderer.unitArt(unit);
      if(live!==cached)break;
    }
    port.state.memory.writeU8(character+0x2b,originalClass);
    return {cached,live};
  });
  expect(artKeys.live).not.toBe(artKeys.cached);
});

test('live character class and level drive action presentation inputs',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const values=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live character fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const unitId=port.state.memory.readU16(actor);
    const character=0x004a1b68+unitId*0x48;
    const oldClass=port.state.memory.readU8(character+0x2b);
    const oldLevel=port.state.memory.readU8(character+0x2c);
    port.state.memory.writeU8(character+0x2b,(oldClass+1)&0xff);
    port.state.memory.writeU8(character+0x2c,(oldLevel+1)&0xff);
    const result={
      cachedClass:unit.classId,cachedLevel:unit.nativeLevel,
      liveClass:port.renderer.unitClassId(unit),
      liveLevel:port.renderer.unitLevel(unit)
    };
    port.state.memory.writeU8(character+0x2b,oldClass);
    port.state.memory.writeU8(character+0x2c,oldLevel);
    return result;
  });
  expect(values.liveClass).toBe((values.cachedClass+1)&0xff);
  expect(values.liveLevel).toBe((values.cachedLevel+1)&0xff);
});

test('live character maxima drive animation and gauges',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const values=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>{
      const actor=0x004b2c50+candidate.slot*0x24;
      return !candidate.hidden&&candidate.hp>0
        &&port.state.memory.readU8(actor+0x0c)===2;
    });
    if(!unit)throw new Error('Missing live maxima fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const unitId=port.state.memory.readU16(actor);
    const character=0x004a1b68+unitId*0x48;
    const oldHp=port.state.memory.readU32(character+0x1c);
    const oldMp=port.state.memory.readU8(character+0x20);
    port.state.memory.writeU32(character+0x1c,oldHp+1);
    port.state.memory.writeU8(character+0x20,(oldMp+1)&0xff);
    const result={
      beforeHp:port.renderer.unitMaximumHp(unit),
      beforeMp:port.renderer.unitMaximumMp(unit),
      cachedHp:unit.maxHp,cachedMp:unit.maxMp
    };
    port.state.memory.writeU32(character+0x1c,oldHp);
    port.state.memory.writeU8(character+0x20,oldMp);
    return result;
  });
  expect(values.beforeHp).toBeGreaterThan(0);
  expect(values.beforeMp).toBeGreaterThanOrEqual(0);
  expect(values.beforeHp).not.toBe(values.cachedHp);
});

test('native next-unit slot selection bypasses an overlapping occupancy hit',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const units=port.state.units.filter((candidate:any)=>
      session.nativeManualControllable(candidate)&&candidate.unitId!==0xffff
    );
    const [occupant,target]=units;
    if(!occupant||!target)throw new Error('Missing slot selection fixture');
    for(const unit of [occupant,target]){
      unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=5;unit.y=10;
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+0x0c,2);
      port.state.memory.writeU8(address+0x06,unit.x);
      port.state.memory.writeU8(address+0x07,unit.y);
    }
    port.state.occupancy[10*port.state.width+5]=occupant.slot;
    session.cancelSelection();
    return{
      accepted:session.selectNativeUnitSlot(target.slot),
      target:target.slot,
      selected:session.selected?.slot,
      occupancy:port.state.occupancy[10*port.state.width+5]
    };
  });
  expect(result).toEqual({
    accepted:true,target:result.target,selected:result.target,
    occupancy:expect.any(Number)
  });
});

test('toolbar next-unit command runs the native state-seven transaction',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    if(!unit)throw new Error('Missing native next-unit fixture');
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.acted=false;
    for(let slot=1;slot<0x23;slot++){
      port.state.memory.writeU8(0x004b2c50+slot*0x24+0x0c,1);
    }
    const address=0x004b2c50;
    port.state.memory.writeU8(address+0x05,0);
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x0e,7);
    port.state.memory.writeU8(0x004b3d09,0);
    port.state.memory.writeU32(0x004b4208,0);
    session.cancelSelection();
    const calls:Array<number|undefined>=[];
    const rotate=session.nativeNextActionableUnitSlot.bind(session);
    session.nativeNextActionableUnitSlot=()=>{
      const slot=rotate();calls.push(slot);return slot;
    };
    session.__nativeNextUnitCalls=calls;
    const renderer=port.renderer;
    let first=-1,last=-1;
    for(let x=0;x<renderer.nativeViewMetrics().width;x++){
      if(renderer.toolbarCommandAt(x,4)!==0x6e)continue;
      if(first<0)first=x;
      last=x;
    }
    if(first<0)throw new Error('Missing native next-unit toolbar command');
    const metrics=renderer.nativeViewMetrics();
    return{
      x:metrics.rect.left+((first+last+1)/2)*metrics.rect.width/metrics.width,
      y:metrics.rect.top+4*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(setup.x,setup.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.__nativeNextUnitCalls.length
  )).toBe(1);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      command:port.state.memory.readU8(0x004b3d09),
      selectionFlag:port.state.memory.readU32(0x004b4208),
      selected:port.session.selected?.slot,
      calls:port.session.__nativeNextUnitCalls
    };
  });
  expect(result).toEqual({
    command:0,selectionFlag:1,selected:0,calls:[0]
  });
});

test('left pointerdown materializes the native cell without a prior move event',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.renderer.draw();
    port.session.__selectionFrameInputs=[];
    const step=port.session.stepNativeBattleSelectionFrame.bind(
      port.session
    );
    port.session.stepNativeBattleSelectionFrame=(
      inputPoll:number,...rest:any[]
    )=>{
      port.session.__selectionFrameInputs.push(inputPoll);
      return step(inputPoll,...rest);
    };
    return port.renderer.tileClientPoint(5,10);
  });
  await page.evaluate(({x,y})=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle');
    if(!canvas)throw new Error('Missing battle canvas');
    canvas.dispatchEvent(new PointerEvent('pointerdown',{
      bubbles:true,cancelable:true,clientX:x,clientY:y,
      button:0,buttons:1,pointerId:1,pointerType:'mouse'
    }));
  },point);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeBattlefieldCursorCell()
  )).toEqual({x:5,y:10});
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.__selectionFrameInputs
  )).toEqual(expect.arrayContaining([0,1]));
});

test('battle hover runs 0x44E1D3 and paints the native unit row',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    if(!unit)throw new Error('Missing native hover fixture');
    for(const candidate of port.state.units)candidate.hidden=true;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=5;unit.y=10;
    const address=0x004b2c50;
    port.state.memory.writeU8(address+0x04,0);
    port.state.memory.writeU8(address+0x05,0);
    port.state.memory.writeU8(address+0x06,unit.x);
    port.state.memory.writeU8(address+0x07,unit.y);
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x0e,7);
    port.state.memory.writeU8(0x004b4234,0);
    port.state.occupancy.fill(0xff);
    port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    session.battleStarted=true;session.currentSide='player';
    session.battleEnded=false;session.cancelSelection();
    port.renderer.clearNativeBattleUnitInformationOverlay();
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.renderer.draw();
    return{
      slot:unit.slot,
      unitPoint:port.renderer.tileClientPoint(unit.x,unit.y),
      emptyPoint:port.renderer.tileClientPoint(0,0)
    };
  });
  await page.mouse.move(setup.unitPoint.x,setup.unitPoint.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeBattleUnitInformationState()
  )),{timeout:10_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      selection:port.session.nativeBattleSelectionHostState(),
      overlay:port.renderer.nativeBattleUnitInformationState()
    };
  })).toMatchObject({
    selection:{hoverSlot:setup.slot},
    overlay:{width:192,height:96}
  });
  // 0x44E1D3 updates the native hover actor and information row without
  // committing the actor or entering a movement/attack command. Selection is
  // owned by the primary-button frame, not by the pointer-move frame.
  expect(await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      selected:session.selected?.slot,
      actionMode:session.actionMode,
      reach:session.reach?.length,
      menuHidden:document.querySelector<HTMLElement>('#action-menu')!.hidden
    };
  })).toEqual({
    selected:undefined,actionMode:undefined,reach:undefined,menuHidden:true
  });
  await page.mouse.move(setup.emptyPoint.x,setup.emptyPoint.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeBattleUnitInformationState()
  )),{timeout:10_000}).toBe(false);
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.nativeBattleSelectionHostState()
  )).toMatchObject({hoverSlot:0xff});

  // A committed actor selection has its own 0x43D538 input loop. Hovering a
  // different unit through that range state must still update only the native
  // hover/NamePut row; it must not replace the actor owned by the click path.
  const selectedHover=await page.evaluate(async setup=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const first=port.state.units.find((unit:any)=>unit.slot===setup.slot);
    const second=port.state.units.find((unit:any)=>
      unit.slot!==setup.slot&&unit.hp>0&&unit.unitId!==0xffff
    );
    if(!first||!second)throw new Error('Missing second native hover fixture');
    second.hidden=false;
    second.hp=Math.max(1,second.hp);
    second.acted=false;
    second.x=6;
    second.y=10;
    const address=0x004b2c50+second.slot*0x24;
    port.state.memory.writeU8(address+0x04,0);
    port.state.memory.writeU8(address+0x05,0);
    port.state.memory.writeU8(address+0x06,second.x);
    port.state.memory.writeU8(address+0x07,second.y);
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x0e,7);
    port.state.occupancy.fill(0xff);
    port.state.occupancy[first.y*port.state.width+first.x]=first.slot;
    port.state.occupancy[second.y*port.state.width+second.x]=second.slot;
    port.renderer.draw();
    await session.clickTile(first.x,first.y,first.slot);
    return {
      selected:first.slot,
      hovered:second.slot,
      point:port.renderer.tileClientPoint(second.x,second.y)
    };
  },setup);
  expect(await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      selected:session.selected?.slot,
      actionMode:session.actionMode,
      haveReach:Boolean(session.reach),
      menuHidden:document.querySelector<HTMLElement>('#action-menu')!.hidden
    };
  })).toEqual({
    selected:selectedHover.selected,actionMode:undefined,
    haveReach:true,menuHidden:true
  });
  await page.mouse.move(selectedHover.point.x,selectedHover.point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.hoveredUnit?.slot
  )).toBe(selectedHover.hovered);
  expect(await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      selected:session.selected?.slot,
      actionMode:session.actionMode,
      haveReach:Boolean(session.reach),
      menuHidden:document.querySelector<HTMLElement>('#action-menu')!.hidden
    };
  })).toEqual({
    selected:selectedHover.selected,actionMode:undefined,
    haveReach:true,menuHidden:true
  });
});

test('active non-unit records stay in the native 0x49CF68 render table',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    for(const candidate of port.state.units)candidate.hidden=true;
    const table=port.session.nativeEffectTable;
    const effect=table[127].bytes;
    effect.fill(0);
    effect[0x04]=5;effect[0x06]=10;effect[0x08]=0;
    effect[0x28]=1;effect[0x29]=0x80;
    effect[0x3a]=0x34;effect[0x3b]=0x12;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===35);
    unit.x=5;unit.y=12;unit.hidden=false;
    const nativeActorIndex=table.findIndex((record:any)=>{
      const active=record.bytes[0x28]|(record.bytes[0x29]<<8);
      const identity=record.bytes[0x3a]|(record.bytes[0x3b]<<8);
      return (active&0x8000)!==0
        &&(identity&0x0fff)===(unit.unitId&0xfff);
    });
    const render=(entries:any[])=>entries.map(entry=>({
      recordIndex:entry.recordIndex,
      unitSlot:entry.unit?.slot??null,
      identity:entry.record.bytes[0x3a]|(entry.record.bytes[0x3b]<<8)
    }));
    return {
      nativeActorIndex,
      first:render(port.renderer.nativeBattleRenderOrder()),
      second:render(port.renderer.nativeBattleRenderOrder()),
      unsupportedEffects:port.renderer.nativeUnsupportedEffectRecords()
    };
  });
  expect(result.first).toContainEqual({
    recordIndex:127,unitSlot:null,identity:0x1234
  });
  expect(result.first).toContainEqual(expect.objectContaining({
    unitSlot:35
  }));
  expect(result.nativeActorIndex).toBeGreaterThanOrEqual(0);
  expect(result.first.find((entry:any)=>entry.unitSlot===35)?.recordIndex)
    .toBe(result.nativeActorIndex);
  expect(result.first.find((entry:any)=>entry.unitSlot===35)?.recordIndex)
    .not.toBe(127);
  expect(result.second).toEqual(result.first);
  expect(result.unsupportedEffects).toEqual([{
    recordIndex:127,identity:0x1234,x:5,y:10
  }]);
});

test('active non-unit records bind their native PMAPOBJ source',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    await port.renderer.loadNativeBattleEffectSources();
    // 0x4271C7 consults the battle PMAP before accepting the requested
    // footprint. This test targets PMAPOBJ source binding, so use a controlled
    // empty 20x20 four-layer PMAP rather than the scenario map topology.
    const pmap=new Uint8Array(0x10+20*20*4*2);
    const pmapView=new DataView(pmap.buffer);
    pmapView.setUint16(2,20,true);pmapView.setUint16(4,20,true);
    pmapView.setUint16(6,4,true);
    port.renderer.nativeBattlePmapBytes=pmap;
    for(const candidate of port.state.units)candidate.hidden=true;
    const table=port.session.nativeEffectTable;
    const effect=table[127].bytes;
    effect.fill(0);
    effect[0x04]=12;effect[0x06]=5;effect[0x08]=0;
    effect[0x28]=1;effect[0x29]=0x80;
    effect[0x3a]=0x00;effect[0x3b]=0x10;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===35);
    unit.x=12;unit.y=7;unit.hidden=false;
    const nativeActorIndex=table.findIndex((record:any)=>{
      const active=record.bytes[0x28]|(record.bytes[0x29]<<8);
      const identity=record.bytes[0x3a]|(record.bytes[0x3b]<<8);
      return (active&0x8000)!==0
        &&(identity&0x0fff)===(unit.unitId&0xfff);
    });
    port.state.memory.writeU32(0x004b4254,0);
    port.state.memory.writeU32(0x004b4258,0);
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.syncNativeViewCamera();
    port.renderer.draw();
    const canvas=port.renderer.canvas as HTMLCanvasElement;
    const beforePixels=canvas.getContext('2d')!.getImageData(
      0,0,canvas.width,canvas.height
    ).data.slice();
    port.renderer.refresh();
    const binding=await port.renderer.bindNativeEffectObjectSources();
    const record=binding.records[0];
    const bound=table[record.index].bytes;
    const order=port.renderer.nativeBattleRenderOrder();
    const effectEntry=order.find((item:any)=>!item.unit);
    const effectDrawn=effectEntry
      ?port.renderer.drawNativeEffectRecord(effectEntry)
      :false;
    const afterPixels=canvas.getContext('2d')!.getImageData(
      0,0,canvas.width,canvas.height
    ).data;
    const signedWord=(low:number,high:number)=>{
      const value=low|(high<<8);
      return (value&0x8000)!==0?value-0x10000:value;
    };
    const effectScreenX=signedWord(
      effectEntry?.record.bytes[0x1e]??0,
      effectEntry?.record.bytes[0x1f]??0
    );
    const effectScreenY=signedWord(
      effectEntry?.record.bytes[0x20]??0,
      effectEntry?.record.bytes[0x21]??0
    );
    let changedPixels=0;
    let effectPixels=0;
    let diffMinX=canvas.width,diffMinY=canvas.height;
    let diffMaxX=-1,diffMaxY=-1;
    for(let offset=0;offset<afterPixels.length;offset+=4){
      if(
        afterPixels[offset]!==beforePixels[offset]
        ||afterPixels[offset+1]!==beforePixels[offset+1]
        ||afterPixels[offset+2]!==beforePixels[offset+2]
        ||afterPixels[offset+3]!==beforePixels[offset+3]
      ){
        changedPixels++;
        const pixel=offset/4,x=pixel%canvas.width,y=Math.trunc(pixel/canvas.width);
        if(
          x>=effectScreenX&&x<effectScreenX+0x30
          &&y>=effectScreenY&&y<effectScreenY+0x40
        ){
          effectPixels++;
          diffMinX=Math.min(diffMinX,x);diffMinY=Math.min(diffMinY,y);
          diffMaxX=Math.max(diffMaxX,x);diffMaxY=Math.max(diffMaxY,y);
        }
      }
    }
    return {
      requested:binding.requested,
      resourceCount:binding.resources.size,
      record,
      bound:new DataView(
        bound.buffer,bound.byteOffset,bound.byteLength
      ).getInt32(0x10,true),
      sourceSlotActive:table[127].bytes[0x28]|(table[127].bytes[0x29]<<8),
      actorIndex:order.find((entry:any)=>entry.unit?.slot===35)?.recordIndex,
      nativeActorIndex,
      changedPixels,
      effectPixels,
      effectEntry:effectEntry?{
        recordIndex:effectEntry.recordIndex,
        identity:effectEntry.record.bytes[0x3a]
          |(effectEntry.record.bytes[0x3b]<<8),
        screenX:signedWord(
          effectEntry.record.bytes[0x1e],effectEntry.record.bytes[0x1f]
        ),
        screenY:signedWord(
          effectEntry.record.bytes[0x20],effectEntry.record.bytes[0x21]
        )
      }:undefined,
      diffBounds:{minX:diffMinX,minY:diffMinY,maxX:diffMaxX,maxY:diffMaxY},
      effectDrawn,
      bindingRecords:binding.records,
      effectDescriptor:effectEntry?binding.records.find(
        (row:any)=>row.index===effectEntry.recordIndex
      ):undefined,
      resourceKeys:[...binding.resources.keys()],
      pmap:{
        dimensions:port.renderer.nativeBattlePmapDimensions(),
        values:Array.from({length:4},(_,layer)=>
          Array.from({length:3},(_,dy)=>
            Array.from({length:3},(_,dx)=>
              port.renderer.nativeBattlePmapOccupancyWord(
                12+dx,3+dy,layer
              )
            )
          )
        )
      },
      hasScenePalette:Boolean(port.renderer.scenePalette),
      state:port.renderer.nativeEffectObjectBindingState()
    };
  });
  expect(result.requested).toBe(1);
  expect(result.resourceCount).toBeGreaterThan(0);
    expect(result.record,JSON.stringify(result.pmap)).toMatchObject({
      identity:0x1000,x:12,y:5,depth:0,facing:0
  });
  expect(result.record.index).not.toBe(127);
  expect(result.bound).toBe(result.record.sourcePointer);
  expect(result.sourceSlotActive&0x8000).toBe(0);
  expect(result.actorIndex).toBe(result.nativeActorIndex);
  const effectEntry=result.effectEntry;
  expect(effectEntry).toBeDefined();
  if(!effectEntry)throw new Error('Native non-unit effect render entry is missing');
  expect(result.effectDrawn,JSON.stringify(result)).toBe(true);
  expect(result.effectPixels,JSON.stringify(result)).toBeGreaterThan(0);
  expect(result.diffBounds.minX).toBeGreaterThanOrEqual(
    effectEntry.screenX
  );
  expect(result.diffBounds.minY).toBeGreaterThanOrEqual(
    effectEntry.screenY
  );
  expect(result.diffBounds.maxX).toBeLessThan(
    effectEntry.screenX+0x30
  );
  expect(result.diffBounds.maxY).toBeLessThan(
    effectEntry.screenY+0x40
  );
  expect(result.state).toMatchObject({
    requested:1,resourceCount:result.resourceCount
  });
  expect(result.state.records).toContainEqual(result.record);
});

test('effect availability scans the native 0x68 item-source table',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&mute=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const base=0x004a1140;
    const stride=0x19;
    for(let index=0;index<0x68;index++){
      memory.writeU8(base+index*stride+0x11,0);
      memory.writeU8(base+index*stride+0x15,0);
    }
    const missing=port.session.nativeEffectSourceAvailable(0x40);
    memory.writeU8(base+0x11,2);
    memory.writeU8(base+0x15,0x40);
    const matching=port.session.nativeEffectSourceAvailable(0x40);
    memory.writeU8(base+0x15,0x41);
    const wrongEffect=port.session.nativeEffectSourceAvailable(0x40);
    return {missing,matching,wrongEffect};
  });
  expect(result).toEqual({
    missing:false,matching:true,wrongEffect:false
  });
});

test('native effect source binding exposes unsupported source identities',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    for(const candidate of port.state.units)candidate.hidden=true;
    const effect=port.session.nativeEffectTable[127].bytes;
    // 0x49CF68 is the mode-3 battle render table; this test exercises that
    // controller directly rather than waiting for a story-to-battle transition.
    port.state.memory.writeU8(0x004ac63c,3);
    effect.fill(0);
    effect[0x04]=5;effect[0x06]=10;
    effect[0x28]=1;effect[0x29]=0x80;
    effect[0x3a]=0x34;effect[0x3b]=0x12;
    port.renderer.refresh();
    let error='';
    try{
      await port.renderer.bindNativeEffectObjectSources();
    }catch(caught){
      error=String(caught);
    }
    return {
      error,state:port.renderer.nativeEffectObjectBindingState(),
      unsupported:port.renderer.nativeUnsupportedEffectRecords(),
      sourceFlags:effect[0x28]|(effect[0x29]<<8)
    };
  });
  expect(result.error).toContain('Native effect source binding failed');
  expect(result.error).toContain('0x1234');
  expect(result.state.error).toContain('Native effect source binding failed');
  expect(result.unsupported,JSON.stringify(result)).toContainEqual({
    recordIndex:127,identity:0x1234,x:5,y:10
  });
  expect(result.sourceFlags).toBe(0);
});

test('map reload invalidates scene-bound effect state',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const stale=document.createElement('canvas');
    stale.width=2;stale.height=2;
    renderer.nativeBattlePmapBytes=new Uint8Array([1,2,3]);
    renderer.nativeEffectObjectBinding={stale:true};
    renderer.nativeEffectTargetState={status:0,path:[1]};
    renderer.nativeEffectPathBuffers.set(7,new Uint8Array([1]));
    renderer.nativeEffectPathArena.fill(9);
    renderer.rangeHatches.set(7,stale);
    renderer.rangeHatchMasks.set(7,Uint8Array.of(1));
    renderer.nativeGateFrames.set(0,stale);
    renderer.nativeGateIndexFrames.set(0,stale);
    renderer.weatherFrames.length=0;
    renderer.weatherFrames.push([stale]);
    await renderer.reloadNativeMap();
    return{
      pmap:renderer.nativeBattlePmapBytes,
      binding:renderer.nativeEffectObjectBinding,
      target:renderer.nativeEffectTargetState,
      pathBuffers:renderer.nativeEffectPathBuffers.size,
      arenaClear:renderer.nativeEffectPathArena.every(
        (value:number)=>value===0
      ),
      replayPending:renderer.nativeEffectObjectBindingRefreshPending,
      rangeHatches:renderer.rangeHatches.size,
      rangeHatchMasks:renderer.rangeHatchMasks.size,
      gateFrames:renderer.nativeGateFrames.size,
      gateIndexFrames:renderer.nativeGateIndexFrames.size,
      weather:renderer.weatherFrames.map((frames:HTMLCanvasElement[])=>({
        count:frames.length,
        size:[frames[0]?.width,frames[0]?.height]
      }))
    };
  });
  expect(result).toEqual({
    pmap:undefined,binding:undefined,target:undefined,
    pathBuffers:0,arenaClear:true,replayPending:true,
    rangeHatches:0,rangeHatchMasks:0,gateFrames:0,gateIndexFrames:0,
    weather:Array(5).fill({count:4,size:[216,50]})
  });
});

test('battle map reload rebinds resident non-unit effect sources',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&mute=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    // Isolate the persistent non-unit record from actor render-slot binding.
    for(const unit of port.state.units)unit.hidden=true;
    const index=0x7f;
    const effect=port.session.nativeEffectTable[index].bytes;
    effect.fill(0);
    effect[0x04]=12;
    effect[0x06]=5;
    effect[0x28]=1;
    effect[0x29]=0x80;
    effect[0x3a]=0x00;
    effect[0x3b]=0x10;
    port.state.memory.writeU8(0x004ac63c,3);
    await port.renderer.reloadNativeMap();
    const state=port.renderer.nativeEffectObjectBindingState();
    const bound=state?.records[0];
    const boundBytes=bound
      ?port.session.nativeEffectTable[bound.index].bytes
      :undefined;
    return {
      requested:state?.requested,
      recordCount:state?.records.length,
      resourceCount:state?.resourceCount,
      boundPointer:bound?.sourcePointer,
      boundTablePointer:boundBytes
        ?(boundBytes[0x10]|(boundBytes[0x11]<<8)
          |(boundBytes[0x12]<<16)|(boundBytes[0x13]<<24))>>>0
        :undefined,
      bindingError:state?.error
    };
  });
  expect(result.requested).toBeGreaterThan(0);
  expect(result.recordCount).toBeGreaterThan(0);
  expect(result.resourceCount).toBeGreaterThan(0);
  expect(result.boundTablePointer).toBe(result.boundPointer);
  expect(result.bindingError).toBeUndefined();
});

test('opcode 48 allocates a live native effect object',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1&rngSeed=0');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const freeIndex=port.session.nativeEffectTable.findIndex(
      (record:any)=>
        ((record.bytes[0x28]|(record.bytes[0x29]<<8))&0x8000)===0
    );
    port.state.memory.writeU32(0x004b4254,0);
    port.state.memory.writeU32(0x004b4258,0);
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.syncNativeViewCamera();
    // 0x428EB0 falls back to 0x428DAB for this footprint. Pin the global
    // stream immediately before the registered spawn call.
    port.session.rng.state=0;
    // Subtype 0 maps to class 0: direction 3 selects frame 60, which contains
    // opaque source pixels. Subtype 17 maps to class 19 and selects the
    // legitimately transparent frame 79 in the same captured Meff resource.
    const spawned=await port.renderer.spawnNativeEffectObject(
      18,5,5,0,3,0
    );
    const record=port.session.nativeEffectTable[spawned.index].bytes;
    const active=record[0x28]|(record[0x29]<<8);
    port.renderer.draw();
    const indexed=port.renderer.nativeIndexedUnitRegion(
      0,0,port.renderer.canvas.width,port.renderer.canvas.height
    );
    return {
      freeIndex,
      index:spawned.index,
      identity:spawned.identity,
      allocated:spawned.allocated,
      sourcePointer:spawned.sourcePointer,
      resourceBytes:spawned.resource?.length??0,
      active,
      x:record[0x04]|(record[0x05]<<8),
      y:record[0x06]|(record[0x07]<<8),
      facing:record[0x2e]|(record[0x2f]<<8),
      subtype:record[0x2c]|(record[0x2d]<<8),
      pmapInitialization:
        port.renderer.nativePmapInitializationStateValue(),
      effectPixels:indexed.effectPixels
    };
  });
  expect(result).toMatchObject({
    identity:0x1012,allocated:true,resourceBytes:0x3c000,
    x:0,y:68,facing:3,subtype:0
  });
  expect(result.index).toBe(result.freeIndex);
  expect(result.sourcePointer%0x3c000).toBe(0);
  expect(result.sourcePointer).toBeLessThan(0x10*0x3c000);
  expect(result.active&0x8000).not.toBe(0);
  expect(result.pmapInitialization).toMatchObject({
    sceneByte:0xff,selector:0xff,archiveIndex:0,
    storedSelector:0x28,mapWords:0x4e20,
    calls:[
      '4032b0','41fb35:PMAP.E5','41fc89:0','4192c5',
      '40bc37','4032d0'
    ]
  });
  expect(result.effectPixels,JSON.stringify(result)).toBeGreaterThan(0);
});

test('opcode 48 spawns share the resident PMAPOBJ class cache',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1&rngSeed=0');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    for(const record of port.session.nativeEffectTable){
      record.bytes[0x28]=0;record.bytes[0x29]=0;
    }
    const byType=new Map<number,number>();
    for(let unitId=1;unitId<0x200&&byType.size<2;unitId++){
      const type=port.state.memory.readU8(0x004a1b68+unitId*0x48+2);
      if(!byType.has(type))byType.set(type,unitId);
    }
    const candidates=[...byType.entries()].slice(0,2);
    port.state.memory.writeU32(0x004b4254,0);
    port.state.memory.writeU32(0x004b4258,0);
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.syncNativeViewCamera();
    port.session.rng.state=0;
    const spawned=[];
    for(let index=0;index<candidates.length;index++){
      const [type,unitId]=candidates[index]!;
      const row=await port.renderer.spawnNativeEffectObject(
        unitId,5+index*5,5+index*5,0,3,0
      );
      spawned.push({
        type,unitId,
        index:row.index,sourcePointer:row.sourcePointer,
        resourceBytes:row.resource?.length??0
      });
    }
    return {
      spawned,
      cacheTypes:Array.from(
        port.renderer.nativeEffectObjectCache.cacheTypes
      ).slice(0,2)
    };
  });
  expect(result.spawned).toHaveLength(2);
  expect(result.spawned[0]!.type).not.toBe(result.spawned[1]!.type);
  expect(result.spawned[0]!.sourcePointer).not.toBe(
    result.spawned[1]!.sourcePointer
  );
  expect(result.spawned.every(row=>row.resourceBytes===0x3c000)).toBe(true);
  expect(result.cacheTypes).toEqual(result.spawned.map(row=>row.type));
});

test('effect placement consumes the session global native RNG',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const seed=0x12345678;
    for(const record of port.session.nativeEffectTable){
      record.bytes[0x28]=0;record.bytes[0x29]=0;
    }
    port.session.rng.state=seed;
    const before={
      session:port.session.rng.state,
      renderer:port.renderer.nativeGameRngState()
    };
    // An out-of-range request reaches native 0x428DAB, whose attempted random
    // placement draws from the shared global at 0x48ECD4.
    const spawned=await port.renderer.spawnNativeEffectObject(
      18,0x7fff,0x7fff,0,3,17
    );
    return {
      before,
      after:{
        session:port.session.rng.state,
        renderer:port.renderer.nativeGameRngState()
      },
      spawned:spawned?{
        index:spawned.index,
        x:spawned.x,
        y:spawned.y
      }:undefined
    };
  });
  expect(result.before).toEqual({session:0x12345678,renderer:0x12345678});
  expect(result.after.session).toBe(result.after.renderer);
  expect(result.after.session).not.toBe(result.before.session);
  expect(result.spawned).toBeDefined();
});

test('opcode 50 moves a live effect through the native path arena',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const firstFree=port.session.nativeEffectTable.findIndex(
      (record:any)=>
        ((record.bytes[0x28]|(record.bytes[0x29]<<8))&0x8000)===0
    );
    const spawned=await port.renderer.spawnNativeEffectObject(
      18,0,68,0,3,17
    );
    const targeted=await port.renderer.executeNativeEffectObjectTarget(
      0x1012,8,68,2
    );
    const record=port.session.nativeEffectTable[targeted.recordIndex].bytes;
    const terminator=targeted.path?.indexOf(0xef)??-1;
    const firstState=port.renderer.nativeEffectTargetBindingState();
    const secondFree=port.session.nativeEffectTable.findIndex(
      (record:any)=>
        ((record.bytes[0x28]|(record.bytes[0x29]<<8))&0x8000)===0
    );
    const secondSpawned=await port.renderer.spawnNativeEffectObject(
      19,0,69,0,3,17
    );
    const secondTargeted=await port.renderer.executeNativeEffectObjectTarget(
      0x1013,8,69,2
    );
    const secondRecord=
      port.session.nativeEffectTable[secondTargeted.recordIndex].bytes;
    return {
      firstFree,secondFree,
      spawnedIndex:spawned.index,
      status:targeted.status,
      recordIndex:targeted.recordIndex,
      path:terminator<0?undefined:Array.from(
        targeted.path!.subarray(0,terminator+1)
      ),
      distanceCount:targeted.distances?.filter(
        (value:number)=>value!==0xfefe
      ).length,
      state:port.renderer.nativeEffectTargetBindingState(),
      recordState:record[0x30]|(record[0x31]<<8),
      pathOffset:record[0x3e]|(record[0x3f]<<8),
      pathBit:record[0x3c]|(record[0x3d]<<8),
      word0:record[0x00]|(record[0x01]<<8),
      terrainPointer:new DataView(
        record.buffer,record.byteOffset,record.byteLength
      ).getUint32(0x34,true),
      firstState,
      secondSpawnedIndex:secondSpawned.index,
      secondStatus:secondTargeted.status,
      secondRecordIndex:secondTargeted.recordIndex,
      secondPathOffset:secondRecord[0x3e]|(secondRecord[0x3f]<<8),
      secondPathBit:secondRecord[0x3c]|(secondRecord[0x3d]<<8),
      secondRecallState:port.renderer.nativeEffectTargetBindingState()
    };
  });
  expect(result).toMatchObject({
    status:0,
    path:[1,1,1,1,1,1,1,1,0x12,0xef],
    recordState:2,pathOffset:0,pathBit:0,word0:0,
    terrainPointer:0x48b920,
    firstState:{
      status:0,directionFlags:1,pathBufferBits:[0],
      arenaPath:[1,1,1,1,1,1,1,1,0x12,0xef,0,0,0,0,0,0]
    }
  });
  expect(result.spawnedIndex).toBe(result.firstFree);
  expect(result.recordIndex).toBe(result.firstFree);
  expect(result.distanceCount).toBeGreaterThan(1);
  expect(result.firstState).toMatchObject({
    status:0,recordIndex:result.firstFree,directionFlags:1,pathBufferBits:[0]
  });
  expect(result).toMatchObject({
    secondStatus:0,
    secondPathOffset:0x400,secondPathBit:1,
    secondRecallState:{
      status:0,directionFlags:3,pathBufferBits:[0,1],
      arenaPath:[1,1,1,1,1,1,1,1,0x12,0xef,0,0,0,0,0,0],
      arenaPathBit1:[1,1,1,1,1,1,1,1,0x12,0xef,0,0,0,0,0,0]
    }
  });
  expect(result.secondSpawnedIndex).toBe(result.secondFree);
  expect(result.secondRecordIndex).toBe(result.secondFree);
  expect(result.secondRecallState.recordIndex).toBe(result.secondFree);
});

test('opcode 50 path advances and releases its native bit',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    await port.renderer.loadNativeBattleEffectSources();
    // Keep the registered 0x4271C7 footprint check active, but isolate this
    // path test with the same controlled empty 20x20 four-layer PMAP used by
    // the native path probe. The PMAP reader is covered separately.
    const pmap=new Uint8Array(0x10+20*20*4*2);
    const pmapView=new DataView(pmap.buffer);
    pmapView.setUint16(2,20,true);pmapView.setUint16(4,20,true);
    pmapView.setUint16(6,4,true);
    port.renderer.nativeBattlePmapBytes=pmap;
    const freeIndex=port.session.nativeEffectTable.findIndex(
      (record:any)=>
        ((record.bytes[0x28]|(record.bytes[0x29]<<8))&0x8000)===0
    );
    await port.renderer.focusCell(5,5);
    port.renderer.draw();
    const canvas=port.renderer.canvas as HTMLCanvasElement;
    const context=canvas.getContext('2d')!;
    const baseline=context.getImageData(0,0,canvas.width,canvas.height).data.slice();
    const spawned=await port.renderer.spawnNativeEffectObject(
      18,5,5,0,3,17
    );
    const recordBytes=port.session.nativeEffectTable[spawned.index].bytes;
    const rendered=context.getImageData(0,0,canvas.width,canvas.height).data;
    const signedWord=(low:number,high:number)=>{
      const value=low|(high<<8);
      return (value&0x8000)!==0?value-0x10000:value;
    };
    const effectScreenX=signedWord(recordBytes[0x1e],recordBytes[0x1f]);
    const effectScreenY=signedWord(recordBytes[0x20],recordBytes[0x21]);
    let changedPixels=0,effectPixels=0;
    let diffMinX=canvas.width,diffMinY=canvas.height;
    let diffMaxX=-1,diffMaxY=-1;
    for(let offset=0;offset<rendered.length;offset+=4){
      if(
        rendered[offset]!==baseline[offset]
        ||rendered[offset+1]!==baseline[offset+1]
        ||rendered[offset+2]!==baseline[offset+2]
        ||rendered[offset+3]!==baseline[offset+3]
      ){
        changedPixels++;
        const pixel=offset/4,x=pixel%canvas.width,y=Math.trunc(pixel/canvas.width);
        if(
          x>=effectScreenX&&x<effectScreenX+0x30
          &&y>=effectScreenY&&y<effectScreenY+0x40
        ){
          effectPixels++;
          diffMinX=Math.min(diffMinX,x);diffMinY=Math.min(diffMinY,y);
          diffMaxX=Math.max(diffMaxX,x);diffMaxY=Math.max(diffMaxY,y);
        }
      }
    }
    const spawnedRender={
      changedPixels,
      effectPixels,
      diffBounds:{minX:diffMinX,minY:diffMinY,maxX:diffMaxX,maxY:diffMaxY},
      screenX:effectScreenX,
      screenY:effectScreenY
    };
    const record=port.session.nativeEffectTable[spawned.index].bytes;
    record[0x1e]=0xff;record[0x1f]=0xff;
    record[0x20]=0xfe;record[0x21]=0xff;
    await port.renderer.executeNativeEffectObjectTarget(0x1012,8,8,2);
    const targetTrace=port.renderer.nativeEffectTargetBindingState().trace.at(-1);
    const steps=[];
    for(let index=0;index<8;index++){
      const tick=port.renderer.advanceNativeEffectSequences();
      steps.push({
        tick,
        x:record[0x04]|(record[0x05]<<8),
        y:record[0x06]|(record[0x07]<<8),
        direction:record[0x2e]|(record[0x2f]<<8),
        state:record[0x30]|(record[0x31]<<8),
        pathBit:record[0x3c]|(record[0x3d]<<8),
        pathOffset:record[0x3e]|(record[0x3f]<<8)
      });
    }
    return {
      freeIndex,spawnedRender,steps,targetTrace,
      state:port.renderer.nativeEffectTargetBindingState()
    };
  });
  // Subtype 17 selects the captured class-19 frame 79, which is a legitimate
  // transparent frame. The neighboring opcode-48 test owns nontransparent
  // pixel coverage; this path test must not turn a transparent native frame
  // into a rendering failure.
  expect(result.spawnedRender.changedPixels).toBe(0);
  expect(result.spawnedRender.effectPixels).toBe(0);
  expect(result.targetTrace).toMatchObject({screenX:-1,screenY:-2});
  expect(result.steps.slice(0,6).map((step:any)=>[
    step.x,step.y,step.direction,step.state,step.pathBit,step.pathOffset
  ])).toEqual([
    [6,5,1,2,0,1],
    [7,5,1,2,0,2],
    [8,5,1,2,0,3],
    [8,6,2,2,0,4],
    [8,7,2,2,0,5],
    [8,8,2,2,0,6]
  ]);
  expect(result.steps[6]).toMatchObject({
    tick:[{index:result.freeIndex,status:0xffff,released:true,pathBit:0}],
    state:4,pathBit:0xffff,pathOffset:7
  });
  // 0x429D44 leaves the active word set and only writes state 4/+0x3C FFFF.
  // A following scene pass therefore takes the non-state-two release branch
  // again; it must not produce another 0x42A361 advance or affect unit slots.
  expect(result.steps[7].tick).toEqual([{
    index:result.freeIndex,status:0,released:true,pathBit:0xffff
  }]);
  expect(result.state).toMatchObject({
    directionFlags:0,pathBufferBits:[]
  });
});

test('opcode 50 path follows the native 50ms effect scheduler',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const spawned=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    await port.renderer.loadNativeBattleEffectSources();
    // Native 0x4271C7 must run; use the controlled empty 20x20 four-layer
    // PMAP so the requested footprint and path are valid.
    const pmap=new Uint8Array(0x10+20*20*4*2);
    const pmapView=new DataView(pmap.buffer);
    pmapView.setUint16(2,20,true);pmapView.setUint16(4,20,true);
    pmapView.setUint16(6,4,true);
    port.renderer.nativeBattlePmapBytes=pmap;
    const result=await port.renderer.spawnNativeEffectObject(
      18,5,5,0,3,17
    );
    await port.renderer.executeNativeEffectObjectTarget(0x1012,8,8,2);
    return result.index;
  });
  await expect.poll(()=>page.evaluate(index=>{
    const port=(window as any).nativePort;
    const record=port.session.nativeEffectTable[index].bytes;
    return {
      x:record[0x04]|(record[0x05]<<8),
      y:record[0x06]|(record[0x07]<<8),
      state:record[0x30]|(record[0x31]<<8),
      pathBit:record[0x3c]|(record[0x3d]<<8),
      flags:port.renderer.nativeEffectTargetBindingState()?.directionFlags
    };
  },spawned),{timeout:3000}).toEqual({
    x:8,y:8,state:4,pathBit:0xffff,flags:0
  });
});

test('0x429908 advances its first effect tick before applying the wait',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const calls=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    await renderer.loadNativeBattleEffectSources();
    renderer.configRecord().bytes[8]=3;
    renderer.nativeEffectLastTick=-1;
    renderer.dialogueView=undefined;
    const observed:string[]=[];
    const advance=renderer.advanceNativeEffectSequences.bind(renderer);
    renderer.advanceNativeEffectSequences=()=>{
      observed.push('advance');
      advance();
      return [];
    };
    await renderer.tickNativeEffectSequences(5_000);
    await renderer.tickNativeEffectSequences(5_100);
    await renderer.tickNativeEffectSequences(5_200);
    return observed;
  });
  expect(calls).toEqual(['advance','advance']);
});

test('0x429908 composes and presents the campaign scene on every effective tick',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:30_000});
  const calls=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    await renderer.loadNativeBattleEffectSources();
    renderer.configRecord().bytes[8]=1;
    renderer.nativeEffectLastTick=-1;
    renderer.dialogueView=undefined;
    const original={
      campaignMap:renderer.campaignMap,
      advance:renderer.advanceNativeEffectSequences,
      refresh:renderer.refreshNativeCampaignObjects,
      draw:renderer.draw
    };
    const observed:string[]=[];
    renderer.campaignMap=document.createElement('canvas');
    renderer.advanceNativeEffectSequences=()=>{
      observed.push('advance');
      return [];
    };
    renderer.refreshNativeCampaignObjects=async()=>{
      observed.push('refresh');
      return undefined;
    };
    renderer.draw=()=>{observed.push('draw');};
    try{
      await renderer.tickNativeEffectSequences(5_000);
      await renderer.tickNativeEffectSequences(5_050);
      await renderer.tickNativeEffectSequences(5_100);
    }finally{
      renderer.campaignMap=original.campaignMap;
      renderer.advanceNativeEffectSequences=original.advance;
      renderer.refreshNativeCampaignObjects=original.refresh;
      renderer.draw=original.draw;
    }
    return observed;
  });
  expect(calls).toEqual([
    'advance','refresh','draw',
    'advance','refresh','draw',
    'advance','refresh','draw'
  ]);
});

test('restored effect tables request the first native scene iteration immediately',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    let requests=0;
    const original=renderer.tickNativeEffectSequences.bind(renderer);
    renderer.tickNativeEffectSequences=async()=>{
      requests++;
    };
    try{
      renderer.reloadNativeEffectTable(port.session.nativeEffectTable);
    }finally{
      renderer.tickNativeEffectSequences=original;
    }
    return{requests,lastTick:renderer.nativeEffectLastTick};
  });
  expect(result.requests).toBe(1);
});

test('initial native RNG connection requests exactly one first scene iteration',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const originalRng=renderer.nativeGameRng;
    const originalTick=renderer.tickNativeEffectSequences.bind(renderer);
    let requests=0;
    renderer.tickNativeEffectSequences=async()=>{
      requests++;
    };
    try{
      renderer.nativeGameRng=undefined;
      renderer.setNativeGameRng(port.session.rng);
      renderer.setNativeGameRng(port.session.rng);
    }finally{
      renderer.tickNativeEffectSequences=originalTick;
      renderer.nativeGameRng=originalRng;
    }
    return requests;
  });
  expect(result).toBe(1);
});

test('effect loop wake requests are not dropped while a tick is running',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const calls=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    let release!:()=>void;
    const gate=new Promise<void>(resolve=>{release=resolve;});
    let count=0;
    const original=renderer.tickNativeEffectSequences.bind(renderer);
    renderer.tickNativeEffectSequences=()=>{
      count++;
      return count===1?gate:Promise.resolve();
    };
    renderer.nativeEffectTickTask=undefined;
    renderer.nativeEffectTickRequestPending=false;
    try{
      renderer.requestNativeEffectSequenceTick();
      renderer.requestNativeEffectSequenceTick();
      release();
      await new Promise(resolve=>setTimeout(resolve,10));
    }finally{
      renderer.tickNativeEffectSequences=original;
      renderer.nativeEffectTickRequestPending=false;
    }
    return count;
  });
  expect(calls).toBe(2);
});

test('newer hover frames invalidate stale native cursor reapplies',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const applied=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const callbacks:FrameRequestCallback[]=[];
    const originalRaf=window.requestAnimationFrame;
    const originalCursorSet=renderer.nativeCursor.setMode.bind(
      renderer.nativeCursor
    );
    const originalInside=renderer.pointerInsideBattlefield;
    const modes:number[]=[];
    (window as any).requestAnimationFrame=(callback:FrameRequestCallback)=>{
      callbacks.push(callback);
      return callbacks.length;
    };
    renderer.nativeCursor.setMode=(mode:number)=>modes.push(mode);
    try{
      renderer.pointerInsideBattlefield=true;
      renderer.scheduleNativeCursorModeReapply(1);
      renderer.setNativeCursorMode(0);
      renderer.scheduleNativeCursorModeReapply(1);
      renderer.scheduleNativeCursorModeReapply(0);
      for(const callback of callbacks)callback(performance.now());
    }finally{
      (window as any).requestAnimationFrame=originalRaf;
      renderer.nativeCursor.setMode=originalCursorSet;
      renderer.pointerInsideBattlefield=originalInside;
    }
    return modes;
  });
  expect(applied).toEqual([0,0]);
});

test('battlefield scrolling commits native cells and refreshes hover geometry',async({browser})=>{
  // The native client geometry follows the desktop work area, not merely the
  // browser content viewport. Supply both so the selected S00 unit is not
  // accidentally inside an edge-scroll band before wheel input is tested.
  const context=await browser.newContext({
    baseURL:process.env.PLAYWRIGHT_BASE_URL??'http://127.0.0.1:5175',
    viewport:{width:1600,height:1200},screen:{width:1600,height:1200}
  });
  const page=await context.newPage();
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    const unit=port.state.units.find((row:any)=>
      !row.hidden&&row.hp>0&&row.x===9&&row.y===11
    );
    if(!unit)throw new Error('Expected native S00 hover unit');
    const point=port.renderer.tileClientPoint(unit.x,unit.y);
    (window as any).__hoverClientY=point.y;
    return {
      point,
      metrics:port.renderer.nativeViewMetrics()
    };
  });
  await page.mouse.move(setup.point.x,setup.point.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      cursor:document.querySelector<HTMLElement>('.native-window-frame')!
        .style.getPropertyValue('--native-cursor'),
      camera:[port.renderer.cameraX,port.renderer.cameraY]
    };
  })).toEqual({
    cursor:expect.stringContaining('cursor-007b.png'),
    camera:[0,0]
  });

  await page.mouse.wheel(0,73);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return [port.renderer.cameraX,port.renderer.cameraY];
  })).toEqual([0,48]);
  const geometry=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cursor=port.renderer.nativeBattlefieldCursorCell();
    const metrics=port.renderer.nativeViewMetrics();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const rect=canvas.getBoundingClientRect();
    const pointerY=((window as any).__hoverClientY-rect.top)
      *metrics.height/rect.height;
    return{
      camera:[port.renderer.cameraX,port.renderer.cameraY],
      hoverWorldY:cursor.y+Math.trunc(port.renderer.cameraY/48),
      pointerWorldY:Math.floor(
        (pointerY-metrics.battlefieldTop+port.renderer.cameraY)/48
      )
    };
  });
  expect(geometry.camera).toEqual([0,48]);
  expect(geometry.hoverWorldY).toBe(geometry.pointerWorldY);

  const topEdge=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const rect=canvas.getBoundingClientRect();
    const metrics=port.renderer.nativeViewMetrics();
    const x=rect.left+rect.width/2;
    const y=rect.top+(metrics.battlefieldTop+8)
      *rect.height/metrics.height;
    (window as any).__edgeClientY=y;
    return{x,y};
  });
  await page.mouse.move(topEdge.x,topEdge.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return[port.renderer.cameraX,port.renderer.cameraY];
  })).toEqual([0,0]);
  const edgeGeometry=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cursor=port.renderer.nativeBattlefieldCursorCell();
    const metrics=port.renderer.nativeViewMetrics();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const rect=canvas.getBoundingClientRect();
    const pointerY=((window as any).__edgeClientY-rect.top)
      *metrics.height/rect.height;
    return{
      hoverWorldY:cursor.y+Math.trunc(port.renderer.cameraY/48),
      pointerWorldY:Math.floor(
        (pointerY-metrics.battlefieldTop+port.renderer.cameraY)/48
      )
    };
  });
  expect(edgeGeometry.hoverWorldY).toBe(edgeGeometry.pointerWorldY);
  await page.mouse.move(setup.point.x,setup.point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.edgeScrollInterval===undefined
  )).toBe(true);
  await context.close();
});

test('normal entry shows the native main menu while direct development entry skips it',async({page})=>{
  await page.goto('/');
  await expect.poll(
    ()=>page.evaluate(
      ()=>{
        const port=(window as any).nativePort;
        return {
          menu:port?.renderer?.nativeMainMenuState?.().visible,
          opening:Boolean(port?.session?.openingComplete)
        };
      }
    ),
    {timeout:30_000}
  ).toEqual({menu:true,opening:false});
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
    ),
    {timeout:30_000}
  ).toBe(false);
});

test('new game command starts the native R_00 queue in the current document',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/');
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
    ),
    {timeout:30_000}
  ).toBe(true);
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.toolbarDialogTemplates.has(193)
    ),
    {timeout:30_000}
  ).toBe(true);
  const target=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const rect=template.controls.find(
      (row:any)=>row.id===1027
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+rect[0]+rect[2]/2,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+rect[1]+rect[3]/2,
      width:metrics.rect.width,height:metrics.rect.height,
      logicalWidth:metrics.width,logicalHeight:metrics.height,
      left:metrics.rect.left,top:metrics.rect.top
    };
  });
  const initialUrl=page.url();
  let mainFrameNavigations=0;
  page.on('framenavigated',frame=>{
    if(frame===page.mainFrame())mainFrameNavigations++;
  });
  await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    const audio=(window as any).nativePort.audio;
    const play=session.playUiSelectionSound.bind(session);
    const playEffect=audio.play.bind(audio);
    (window as any).__mainMenuSelectionSounds=0;
    (window as any).__mainMenuEffectIds=[];
    session.playUiSelectionSound=()=>{
      (window as any).__mainMenuSelectionSounds++;
      play();
    };
    audio.play=(id:number,flags:number)=>{
      (window as any).__mainMenuEffectIds.push(id);
      return playEffect(id,flags);
    };
  });
  await page.mouse.click(
    target.left+target.x*target.width/target.logicalWidth,
    target.top+target.y*target.height/target.logicalHeight
  );
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return Boolean(
      port?.session?.busy
      ||port?.renderer?.nativeDialogueState?.()
      ||port?.session?.scriptTransitionTrace?.length
    );
  }),{timeout:30_000}).toBe(true);
  expect(page.url()).toBe(initialUrl);
  expect(new URL(page.url()).searchParams.has('newGame')).toBe(false);
  expect(mainFrameNavigations).toBe(0);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeMainMenuState().visible)).toBe(false);
  expect(await page.evaluate(()=>({
    startup:(window as any).nativePort.renderer
      .nativeStartupPresentationState().visible,
    selectionSounds:(window as any).__mainMenuSelectionSounds,
    effectIds:(window as any).__mainMenuEffectIds,
    effectPrepared:(window as any).nativePort.audio.hasPrepared(0)
  }))).toEqual({
    startup:false,selectionSounds:1,effectIds:expect.arrayContaining([0]),
    effectPrepared:true
  });
});

test('startup load releases the logo surface and restores battle geometry',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:30_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.toolbarDialogTemplates.has(193)
  )),{timeout:30_000}).toBe(true);
  // The completed chapter-LOGO blit remains the backdrop behind main-menu
  // resource 193. Loading a save is what releases that startup surface.
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeStartupPresentationState().visible
  )),{timeout:30_000}).toBe(true);
  const menuTarget=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const rect=template.controls.find(
      (row:any)=>row.id===1028
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left+(Math.trunc((metrics.width-windowWidth)/2)
        +borderX+rect[0]+rect[2]/2)*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(Math.trunc((metrics.height-windowHeight)/2)
        +borderY+rect[1]+rect[3]/2)*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(menuTarget.x,menuTarget.y);
  await expect(page.locator('#save-dialog')).toBeVisible();
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  const confirm=await page.evaluate(()=>
    (window as any).nativePort.renderer.nativeConfirmBounds()
  );
  const accept=confirm.buttons.find((button:any)=>button.id===6);
  const canvas=await page.locator('#battle').boundingBox();
  const metrics=await page.evaluate(()=>
    (window as any).nativePort.renderer.nativeViewMetrics()
  );
  if(!canvas)throw new Error('Battle canvas has no browser bounds');
  await page.mouse.click(
    canvas.x+accept.x*canvas.width/metrics.width,
    canvas.y+accept.y*canvas.height/metrics.height
  );
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      opening:Boolean(port?.session?.openingComplete),
      side:port?.session?.currentSide,
      startup:port?.renderer?.nativeStartupPresentationState?.().visible,
      client:[port?.renderer?.canvas?.width,port?.renderer?.canvas?.height]
    };
  }),{timeout:60_000}).toEqual({
    opening:true,side:'player',startup:false,client:[970,834]
  });
});

test('native load dialog preserves its blue selected row and client pixels',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&chrome=1&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.locator('#load-battle').click();
  await expect(page.locator('#save-dialog')).toBeVisible();
  expect(await page.evaluate(async(nativeBase64:string)=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.saveDialogSelected=0;
    renderer.draw();
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const reference=document.createElement('canvas');
    reference.width=356;reference.height=200;
    const referenceContext=reference.getContext('2d')!;
    referenceContext.drawImage(nativeImage,0,0);
    const expected=referenceContext.getImageData(0,0,356,200).data;
    const actual=renderer.canvas.getContext('2d').getImageData(
      Math.trunc((renderer.canvas.width-362)/2)+3,
      Math.trunc((renderer.canvas.height-229)/2)+29,
      356,200
    ).data;
    let differentPixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(
        actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2]
      )differentPixels++;
    }
    return {differentPixels,width:356,height:200};
  },nativeLoadDialogClient)).toEqual({
    differentPixels:0,width:356,height:200
  });
});

test('new-game checkpoint clears the R_00 story surface before S00 battle',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?newGame=1&skipStory=1&mute=1&rngSeed=0');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const state=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const pixel=renderer.context.getImageData(700,500,1,1).data;
    return {
      campaignMap:Boolean(renderer.campaignMap),
      map:Boolean(renderer.map),
      mapId:port.state.mapId,
      client:[renderer.canvas.width,renderer.canvas.height],
      outsideOldStoryRgb:[pixel[0],pixel[1],pixel[2]],
      trace:port.session.scriptTransitionTrace.map((row:any)=>({
        fileName:row.fileName,completed:row.completed
      })),
      unsupported:port.session.lastUnsupported
    };
  });
  expect(state.campaignMap).toBe(false);
  expect(state.map).toBe(true);
  expect(state.mapId).toBe(0);
  expect(state.client).toEqual([970,834]);
  expect(state.outsideOldStoryRgb.some(channel=>channel!==0)).toBe(true);
  expect(state.trace).toEqual([
    {fileName:'R_00.EEX',completed:true},
    {fileName:'S_00.EEX',completed:true}
  ]);
  expect(state.unsupported).toEqual([]);
  expect(errors).toEqual([]);
});

test('debug query restores scenario selectors and the debug console',async({page})=>{
  await page.goto('/?skipStory=1&debug=1');
  await expect(page.locator('#inspector')).toBeVisible();
  await expect(page.locator('#scenario-select')).toBeVisible();
  await expect(page.locator('#story-select')).toBeVisible();
  await expect(page.locator('#debug-tools')).toBeVisible();
  await expect(page.locator('#debug-tools strong')).toContainText('开发调试');
});

test('debug shortcut restores scenario selectors and the debug console',async({page})=>{
  await page.goto('/?skipStory=1');
  await expect(page.locator('#inspector')).toBeHidden();
  await expect(page.locator('#debug-tools')).toBeHidden();
  await page.keyboard.press('Control+Alt+KeyD');
  await expect(page.locator('#inspector')).toBeVisible();
  await expect(page.locator('#scenario-select')).toBeVisible();
  await expect(page.locator('#debug-tools')).toBeVisible();
  await page.keyboard.press('Control+Alt+KeyD');
  await expect(page.locator('#inspector')).toBeHidden();
  await expect(page.locator('#debug-tools')).toBeHidden();
});

test('test arena exposes only Cao Cao and one immortal enemy with every strategy and item',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?arena=1&debug=1&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const initial=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    port.session.debugSelectSlot(player.slot);
    return {
      visible:port.state.units.filter((unit:any)=>!unit.hidden)
        .map((unit:any)=>({name:unit.name,side:unit.side})),
      strategies:port.session.availableStrategies()
        .map((strategy:any)=>strategy.effectId),
      items:port.session.availableManualItems()
        .map((item:any)=>({id:item.itemId,stock:item.stock})),
      player:{slot:player.slot,x:player.x,y:player.y,hp:player.hp,maxHp:player.maxHp},
      enemy:{slot:enemy.slot,x:enemy.x,y:enemy.y,hp:enemy.hp,maxHp:enemy.maxHp},
      currentTurn:port.session.currentTurn,
      currentSide:port.session.currentSide
    };
  });
  expect(initial.visible).toHaveLength(2);
  expect(initial.visible[0]).toEqual({name:'曹操',side:'player'});
  expect(initial.visible[1].side).toBe('enemy');
  expect(initial.strategies).toEqual(Array.from({length:68},(_,index)=>index));
  expect(initial.items).toHaveLength(17);
  expect(initial.items.every((item:any)=>item.stock===255)).toBe(true);
  expect(initial.player).toMatchObject({x:7,y:7});
  expect(initial.enemy).toMatchObject({x:8,y:7});
  expect(initial.player.hp).toBe(initial.player.maxHp);
  expect(initial.enemy.hp).toBe(initial.enemy.maxHp);
  expect(initial.currentTurn).toBe(1);
  expect(initial.currentSide).toBe('player');

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    port.session.debugSelectSlot(player.slot);
    port.renderer.onTile(player.x,player.y);
  });
  const strategyButton=page.locator('#action-menu button[data-command="1288"]');
  await expect(strategyButton).toBeVisible();
  await strategyButton.click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  const menuState=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      commands:[...document.querySelectorAll<HTMLElement>(
        '#strategy-menu button[data-effect-id]'
      )].map(button=>Number(button.dataset.effectId)),
      bounds:port.renderer.nativeStrategyMenuBounds()
    };
  });
  expect(menuState).toMatchObject({
    commands:Array.from({length:68},(_,index)=>index),
    bounds:{
      rowCount:68,scroll:0,
      firstVisibleRow:{effectId:0},
      selectedRow:-1,selectedRowData:undefined
    }
  });
  await page.keyboard.press('ArrowDown');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyMenuBounds()?.selectedRow
  )).toBe(0);
  await page.keyboard.press('End');
  await expect.poll(()=>page.evaluate(()=>{
    const bounds=(window as any).nativePort.renderer.nativeStrategyMenuBounds();
    return {selectedRow:bounds?.selectedRow,scroll:bounds?.scroll};
  })).toMatchObject({selectedRow:67,scroll:expect.any(Number)});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyMenuBounds()?.scroll
  )).toBeGreaterThan(0);
  await page.keyboard.press('Home');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyMenuBounds()?.selectedRow
  )).toBe(0);
  await page.locator('#strategy-menu-cancel').click();
  await expect(page.locator('#strategy-menu')).toBeHidden();
  await expect(page.locator('#action-menu')).toBeVisible();

  const afterAttack=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    port.session.debugSelectSlot(player.slot);
    port.session.beginAttackSelection();
    await port.session.executeAttack(enemy);
    return {
      playerHp:player.hp,playerMaxHp:player.maxHp,
      enemyHp:enemy.hp,enemyMaxHp:enemy.maxHp
    };
  });
  expect(afterAttack.playerHp).toBe(afterAttack.playerMaxHp);
  expect(afterAttack.enemyHp).toBe(afterAttack.enemyMaxHp);

  const strategyResources=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    const entries:number[]=[];
    const originalMeff=port.renderer.playMeffClip.bind(port.renderer);
    const originalMcall=port.renderer.selectMcall.bind(port.renderer);
    port.renderer.playMeffClip=async(entry:number)=>{
      entries.push(entry);
      return true;
    };
    port.renderer.selectMcall=()=>{
      throw new Error('Strategy presentation must not use MCALL');
    };
    player.acted=false;
    port.session.debugSelectSlot(player.slot);
    const started=port.session.beginStrategySelection(10);
    const result=await port.session.executeNativeStrategy(10,enemy.slot);
    port.renderer.playMeffClip=originalMeff;
    port.renderer.selectMcall=originalMcall;
    return {
      started,result,entries,view61:port.state.memory.readU8(
        0x004b4250+0x61
      ),flags:player.actorFlags,acted:player.acted
    };
  });
  expect(strategyResources.started).toBe(true);
  expect(strategyResources.result.supported).toBe(true);
  expect(strategyResources.entries[0]).toBe(4);
  expect(strategyResources.entries.every((entry:number)=>entry<=57)).toBe(true);
  expect(strategyResources.view61).toBe(0);
  expect(strategyResources.flags&6).toBe(6);
  expect(strategyResources.acted).toBe(true);

  const afterTurn=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const actorOffset=0x004b2c50+player.slot*0x24
      -port.state.memory.base;
    port.renderer.paintDefaultNativeBattleUnitInformation({
      bytes:port.state.memory.bytes.subarray(
        actorOffset,actorOffset+0x24
      )
    });
    port.renderer.draw();
    const unitInformationBefore=Boolean(
      port.renderer.nativeBattleUnitInformationState()
    );
    await port.session.endTurn();
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    return {
      unitInformationBefore,
      playerHp:player.hp,playerMaxHp:player.maxHp,playerActed:player.acted,
      enemyHp:enemy.hp,enemyMaxHp:enemy.maxHp,enemyActed:enemy.acted,
      currentTurn:port.session.currentTurn,currentSide:port.session.currentSide,
      unitInformation:port.renderer.nativeBattleUnitInformationState()
    };
  });
  expect(afterTurn.playerHp).toBe(afterTurn.playerMaxHp);
  expect(afterTurn.enemyHp).toBe(afterTurn.enemyMaxHp);
  expect(afterTurn.playerActed).toBe(false);
  expect(afterTurn.enemyActed).toBe(false);
  expect(afterTurn.currentTurn).toBe(2);
  expect(afterTurn.currentSide).toBe('player');
  expect(afterTurn.unitInformationBefore).toBe(true);
  expect(afterTurn.unitInformation).toBeUndefined();
});

test('S00 end turn preserves the campaign-facing turn after session reset',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  const before=await page.evaluate(()=>({
    hudTurn:(window as any).nativePort.session.nativeHudTurn(),
    header:(window as any).nativePort.renderer
      .nativeBattleHeaderState().turnName
  }));
  expect(before).toEqual({
    hudTurn:1,header:'\u56de\u5408\u6570    1/20'
  });
  const after=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const endTurnResult=await port.session.endTurn();
    return {
      endTurnResult,busy:port.session.busy,
      openingComplete:port.session.openingComplete,
      currentSide:port.session.currentSide,
      commandState:port.state.memory.readU8(0x004b3d08+1),
      hudTurn:port.session.nativeHudTurn(),
      currentTurn:port.session.currentTurn,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      header:port.renderer.nativeBattleHeaderState().turnName,
      info:port.renderer.nativeBattleUnitInformationState()
    };
  });
  expect(after).toMatchObject({
    endTurnResult:true,busy:false,openingComplete:true,currentSide:'player',
    commandState:0,
    hudTurn:2,currentTurn:0,stateTurn:0,
    header:'\u56de\u5408\u6570    2/20',info:undefined
  });
});

test('end-turn control follows the native battle terminal gate',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await waitForNativeOpening(page);
  const button=page.locator('#end-turn');
  await expect(button).toBeEnabled();
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004b3d08+1,3);
    port.session.onChange();
  });
  await expect(button).toBeDisabled();
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004b3d08+1,0);
    port.session.onChange();
  });
  await expect(button).toBeEnabled();
});

test('strategy 0x43F917 ignores the cached attack mode',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    if(!player)throw new Error('Missing strategy target-shape actor');
    const character=0x004a1b68+player.unitId*0x48;
    port.state.memory.writeU8(character+0x2b,0);
    for(let slot=0;slot<3;slot++){
      port.state.memory.writeU8(character+0x2e+slot*3,0xff);
    }
    player.attackMode=0x7e;
    return{
      attackMode:player.attackMode,
      characterClass:port.state.memory.readU8(character+0x2b),
      shape:port.session.nativeStrategyTargetShapeForSlot(player.slot)
    };
  });
  expect(result).toEqual({attackMode:0x7e,characterClass:0,shape:0});
});

test('0x43FF54 ignores the cached actor render-mode byte',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing 0x43FF54 actor');
    const actor=0x004b2c50+unit.slot*0x24;
    unit.classByte5=0x7e;
    port.state.memory.writeU8(actor+0x05,0);
    const empty=port.session.nativeClassByte5EmptyForSlot(unit.slot);
    unit.classByte5=0;
    port.state.memory.writeU8(actor+0x05,3);
    const occupied=port.session.nativeClassByte5EmptyForSlot(unit.slot);
    return{empty,occupied,cached:unit.classByte5};
  });
  expect(result).toEqual({empty:1,occupied:0,cached:0});
});

test('0x406610 ignores the cached character class byte',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing 0x406610 actor');
    const character=0x004a1b68+unit.unitId*0x48+0x2b;
    unit.nativeUnitByte2b=0x7e;
    port.state.memory.writeU8(character,0x2a);
    const first=port.session.nativeCharacterClassForSlot(unit.slot);
    unit.nativeUnitByte2b=0;
    port.state.memory.writeU8(character,0x7e);
    const second=port.session.nativeCharacterClassForSlot(unit.slot);
    return{first,second,cached:unit.nativeUnitByte2b};
  });
  expect(result).toEqual({first:0x2a,second:0x7e,cached:0});
});

test('0x407A09 ignores cached equipment slots',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing 0x407A09 actor');
    const character=0x004a1b68+unit.unitId*0x48;
    for(let slot=0;slot<3;slot++){
      port.state.memory.writeU8(character+0x2e+slot*3,0xff);
    }
    port.state.memory.writeU8(character+0x2e+2*3,81);
    unit.equipmentSlots=[];
    const livePresent=port.session.nativeHasEquipmentCategoryForSlot(
      unit.slot,0x3e
    );
    port.state.memory.writeU8(character+0x2e+2*3,0xff);
    unit.equipmentSlots=[{slot:2,itemId:81,byte1:0,byte2:0}];
    const liveAbsent=port.session.nativeHasEquipmentCategoryForSlot(
      unit.slot,0x3e
    );
    return{livePresent,liveAbsent};
  });
  expect(result).toEqual({livePresent:1,liveAbsent:0});
});

test('0x43C42E uses live actor and maximum HP',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing item-restore actor');
    unit.hp=100;unit.maxHp=100;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU16(actor,0);
    port.state.memory.writeU32(actor+0x10,90);
    port.state.memory.writeU32(0x004a1b68+0x1c,100);
    return{
      gain:port.session.nativeItemRestoreAmountForSlot(63,255,unit.slot),
      cachedHp:unit.hp
    };
  });
  expect(result).toEqual({gain:10,cachedHp:100});
});

test('0x43F6CD and 0x43F70E use live maximum HP and MP',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing clamp actor');
    unit.maxHp=100;unit.maxMp=20;unit.hp=100;unit.mp=20;
    const character=0x004a1b68+unit.unitId*0x48;
    port.state.memory.writeU32(character+0x1c,200);
    port.state.memory.writeU8(character+0x20,80);
    for(let slot=0;slot<3;slot++){
      port.state.memory.writeU8(character+0x2e+slot*3,0xff);
    }
    return{
      hp:port.session.nativeClampHpForSlot(unit.slot,150),
      mp:port.session.nativeClampMpForSlot(unit.slot,70),
      maximumHp:port.session.nativeMaximumHpForSlot(unit.slot),
      maximumMp:port.session.nativeMaximumMpForSlot(unit.slot)
    };
  });
  expect(result).toEqual({hp:150,mp:70,maximumHp:200,maximumMp:80});
});

test('AI turn projection reads the live character class',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing AI class actor');
    unit.classId=0;unit.nativeUnitByte2b=0;
    unit.attackMode=0;unit.hp=1;unit.maxHp=1;
    unit.x=0;unit.y=0;unit.hidden=false;
    const actorAddress=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(actorAddress+0x0e,3);
    port.state.memory.writeU32(actorAddress+0x10,77);
    port.state.memory.writeU8(actorAddress+0x06,9);
    port.state.memory.writeU8(actorAddress+0x07,10);
    port.state.memory.writeU8(actorAddress+0x0c,2);
    port.state.memory.writeU8(actorAddress+0x0d,0x82);
    port.state.memory.writeU8(actorAddress+0x0f,3);
    port.state.memory.writeU32(actorAddress+0x14,88);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    port.state.memory.writeU32(characterAddress+0x1c,200);
    for(let slot=0;slot<3;slot++){
      port.state.memory.writeU8(characterAddress+0x2e+slot*3,0xff);
    }
    port.state.occupancy[10*port.state.width+9]=0;
    port.state.memory.writeU8(characterAddress+0x2b,36);
    const actor=port.session.nativeTurnActors().find(
      (candidate:any)=>candidate.slot===unit.slot
    );
    unit.mp=1;unit.maxMp=1;unit.direction=0;unit.unitId=999;
    unit.acted=false;unit.hidden=false;
    port.session.syncNativeUnitViewFromLiveActor(unit,actor);
    return{
      classId:actor?.classId,
      nativeUnitByte2b:actor?.nativeUnitByte2b,
      attackMode:actor?.attackMode,
      hp:actor?.hp,
      mp:actor?.mp,
      maxHp:actor?.maxHp,
      maxMp:actor?.maxMp,
      direction:actor?.direction,
      occupancyMarker:actor?.occupancyMarker,
      nativeHidden:actor?.nativeHidden,
      cached:0,
      synced:{
        unitId:unit.unitId,mp:unit.mp,maxMp:unit.maxMp,
        expectedMaxMp:port.session.nativeMaximumMpForSlot(unit.slot),
        direction:unit.direction,acted:unit.acted,hidden:unit.hidden
      }
    };
  });
  expect(result).toEqual({
    classId:36,nativeUnitByte2b:36,attackMode:3,hp:77,mp:88,maxHp:200,
    maxMp:expect.any(Number),direction:3,
    occupancyMarker:0,nativeHidden:true,cached:0,
    synced:{
      unitId:0,mp:88,maxMp:expect.any(Number),
      expectedMaxMp:expect.any(Number),direction:3,acted:true,hidden:true
    }
  });
  expect(result.synced.maxMp).toBe(result.synced.expectedMaxMp);
});

test('0x472C90 and 0x472840 ignore cached unit HP and MP',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing live HP/MP actor');
    unit.hp=1;unit.mp=2;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU32(actor+0x10,77);
    port.state.memory.writeU32(actor+0x14,88);
    return{
      hp:port.session.nativeActorHpForSlot(unit.slot),
      mp:port.session.nativeActorMpForSlot(unit.slot),
      cachedHp:unit.hp,cachedMp:unit.mp
    };
  });
  expect(result).toEqual({hp:77,mp:88,cachedHp:1,cachedMp:2});
});

test('0x403360 ignores cached unit coordinates',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing live coordinate actor');
    unit.x=0;unit.y=0;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(actor+6,9);
    port.state.memory.writeU8(actor+7,10);
    return{
      packed:port.session.nativeActorPackedPositionForSlot(unit.slot),
      cached:unit.x|(unit.y<<8)
    };
  });
  expect(result).toEqual({packed:0x0a09,cached:0});
});

test('0x4066E0 ignores cached unit status flags',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing live status actor');
    const actor=0x004b2c50+unit.slot*0x24;
    unit.statusFlags=0;
    port.state.memory.writeU8(actor+0x1e,8);
    const liveSet=port.session.nativeActorStatusMaskForSlot(unit.slot,8);
    unit.statusFlags=8;
    port.state.memory.writeU8(actor+0x1e,0);
    const liveClear=port.session.nativeActorStatusMaskForSlot(unit.slot,8);
    return{liveSet,liveClear,cached:unit.statusFlags};
  });
  expect(result).toEqual({liveSet:8,liveClear:0,cached:8});
});

test('0x40721B uses live equipment for maximum HP',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing maximum-HP actor');
    unit.unitId=999;
    const character=0x004a1b68;
    port.state.memory.writeU32(character+0x1c,100);
    for(let slot=0;slot<3;slot++){
      port.state.memory.writeU8(character+0x2e+slot*3,0xff);
      port.state.memory.writeU8(character+0x2f+slot*3,0);
    }
    port.state.memory.writeU8(character+0x2e+2*3,64);
    unit.equipmentSlots=[];
    const first=(port.session as any).nativeMaximumHpForUnit(unit);
    const second=(port.session as any).nativeMaximumHpForUnit(unit);
    (port.session as any).syncEquippedSlots(unit);
    return{
      first,second,
      liveBase:port.state.memory.readU32(character+0x1c),
      syncedItemId:unit.equipmentSlots[2]?.itemId
    };
  });
  expect(result).toEqual({
    first:115,second:115,liveBase:100,syncedItemId:64
  });
});

test('cost and combat actor projections use live records',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing cost/combat actor');
    const actor=0x004b2c50+unit.slot*0x24;
    const character=0x004a1b68+unit.unitId*0x48;
    unit.x=0;unit.y=0;unit.classId=0;unit.nativeUnitByte2b=0;
    unit.hp=1;unit.mp=2;unit.statusFlags=0;unit.movementTier=0;
    unit.equipmentSlots=[];unit.nativeLevel=0;
    port.state.memory.writeU8(actor+6,9);
    port.state.memory.writeU8(actor+7,10);
    port.state.memory.writeU8(actor+0x0d,6);
    port.state.memory.writeU8(actor+0x1e,4);
    port.state.memory.writeU8(actor+0x1d,5);
    port.state.memory.writeU32(actor+0x10,77);
    port.state.memory.writeU32(actor+0x14,88);
    port.state.memory.writeU8(character+0x2b,36);
    port.state.memory.writeU8(character+0x2c,7);
    for(let slot=0;slot<3;slot++){
      port.state.memory.writeU8(character+0x2e+slot*3,0xff);
    }
    port.state.memory.writeU8(character+0x2e+2*3,64);
    const cost=(port.session as any).costActor(unit);
    const combat=(port.session as any).combatActor(unit);
    const defender=port.state.units.find((candidate:any)=>
      candidate.side==='enemy'
    );
    if(!defender)throw new Error('Missing attack-context defender');
    const defenderActor=0x004b2c50+defender.slot*0x24;
    port.state.memory.writeU8(defenderActor+0x06,11);
    port.state.memory.writeU8(defenderActor+0x07,12);
    const liveUnitId=port.state.memory.readU16(actor);
    unit.unitId=999;defender.unitId=998;defender.x=0;defender.y=0;
    (port.session as any).refreshNativeUnitAttributes(unit);
    const attackContext=(port.session as any).createNativeAttackContext(
      unit,defender,false
    ).bytes;
    return{
      cost:{x:cost.x,y:cost.y,classId:cost.classId,
        statusFlags:cost.statusFlags,movementTier:cost.movementTier,
        itemId:cost.equipmentSlots[2]?.itemId},
      combat:{x:combat.x,y:combat.y,classId:combat.classId,
        hp:combat.hp,mp:combat.mp,actorFlags:combat.actorFlags,
        statusFlags:combat.statusFlags,nativeLevel:combat.nativeLevel,
        itemId:combat.equipmentSlots[2]?.itemId},
      attack:{liveUnitId,actorId:attackContext[0x424],
        x:attackContext[0x425],y:attackContext[0x426]},
      refreshedItem:unit.equipmentSlots[2]?.itemId
    };
  });
  expect(result.cost).toEqual({
    x:9,y:10,classId:36,statusFlags:4,movementTier:5,itemId:64
  });
  expect(result.combat).toMatchObject({
    x:9,y:10,classId:36,hp:77,mp:88,actorFlags:6,
    statusFlags:4,nativeLevel:7,itemId:64
  });
  expect(result.attack).toEqual({liveUnitId:0,actorId:0,x:11,y:12});
  expect(result.refreshedItem).toBe(64);
});

test('range overlays originate from the live actor position',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing range-origin actor');
    unit.x=0;unit.y=0;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(actor+6,9);
    port.state.memory.writeU8(actor+7,10);
    const overlay=(port.session as any).rangeOverlay(unit,1,true);
    return{
      liveOrigin:overlay[10*port.state.width+9],
      cachedOrigin:overlay[0],
      packed:port.session.nativeActorPackedPositionForSlot(unit.slot)
    };
  });
  expect(result).toEqual({liveOrigin:1,cachedOrigin:255,packed:0x0a09});
});

test('AI candidate filtering uses live actor records',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0)!;
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy')!;
    for(const [unit,x,y,hp] of [[player,1,1,1],[enemy,2,2,2]] as any[]){
      unit.x=x;unit.y=y;unit.hp=hp;unit.hidden=false;
      const actor=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(actor+6,x+3);
      port.state.memory.writeU8(actor+7,y+4);
      port.state.memory.writeU32(actor+0x10,hp+70);
      port.state.memory.writeU8(actor+0x0c,2);
      port.state.memory.writeU8(actor+0x0d,0);
    }
    const input=(port.session as any).nativeAiCandidateInputs(player.slot);
    return{
      actor:input.actor,
      enemy:input.candidates.find(
        (candidate:any)=>candidate.id===`slot-${enemy.slot}`
      )
    };
  });
  expect(result.actor).toMatchObject({hp:71,x:4,y:5,nativeHidden:false});
  expect(result.enemy).toMatchObject({hp:72,x:5,y:6,nativeHidden:false});
});

test('battlefield HUD suppresses campaign floating commands',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    renderer.showNativeFloatingCommands();
    const floating=renderer.nativeFloatingCommandsState().windows[0];
    const point={
      x:floating.x+floating.width/2,y:floating.y+floating.height/2
    };
    renderer.setNativeHud('battle','turn',true,1,20,false,true,false);
    renderer.draw();
    const visibleHit=renderer.nativeFloatingCommandAt(point.x,point.y);
    renderer.setNativeHud('battle','turn',true,1,20,false,true,true);
    renderer.draw();
    const battleHit=renderer.nativeFloatingCommandAt(point.x,point.y);
    return{visibleHit,battleHit,point};
  });
  expect(result.visibleHit).toBe(0);
  expect(result.battleHit).toBeUndefined();
});

test('EEX unit predicates use live actor HP and identity',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    if(!unit)throw new Error('Missing EEX live actor');
    unit.unitId=999;unit.hp=0;unit.x=0;unit.y=0;
    const actor=0x004b2c50;
    port.state.memory.writeU16(actor,0);
    port.state.memory.writeU32(actor+0x10,77);
    port.state.memory.writeU8(actor+6,9);
    port.state.memory.writeU8(actor+7,10);
    const host=port.session.eexEventHost();
    return{
      hpCondition:host.evaluate({
        opcode:54,parameters:[{value:0},{value:7},{value:77},{value:2}]
      }),
      slotIdentity:host.actorIdAtSlot(0),
      rosterIdentity:host.actorIdentities?.().find(
        (row:any)=>row.slot===0
      )?.unitId,
      eexActor:host.actorsForEex().find(
        (row:any)=>row.slot===0
      ),
      lookupSlot:(port.session as any).unitByUnitId(0)?.slot,
      staleLookup:(port.session as any).unitByUnitId(999),
      signalActor:(port.session as any).scenarioSignalActors().find(
        (row:any)=>row.slot===0
      )
    };
  });
  expect(result).toEqual({
    hpCondition:true,slotIdentity:0,rosterIdentity:0,
    eexActor:expect.objectContaining({unitId:0,hp:77}),
    lookupSlot:0,staleLookup:undefined,
    signalActor:expect.objectContaining({unitId:0,x:9,y:10})
  });
});

test('test arena completes an enemy turn through native movement and strategy selection',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    ),
    {timeout:30_000}
  ).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const trace:unknown[]=[];
    (window as any).__nativeAiTrace=trace;
    const originalChoose=port.session.chooseAiAction.bind(port.session);
    port.session.chooseAiAction=async(actor:any,candidates:any[])=>{
      const plan=await originalChoose(actor,candidates);
      trace.push({
        kind:'choose',actor:actor.unitId,
        candidates:candidates.map(unit=>unit.unitId),
        action:plan?.kind,effectId:plan?.effectId,
        target:plan?.target?.unitId,
        path:plan?.path?.length??0,
        effectAlreadyExecuted:plan?.effectAlreadyExecuted,
        effectExecutionSupported:plan?.effectExecutionSupported,
        effectExecutionReason:plan?.effectExecutionReason
      });
      return plan;
    };
    const originalMove=port.session.animateNativeMove.bind(port.session);
    port.session.animateNativeMove=async(actor:any,path:number[])=>{
      trace.push({kind:'move',actor:actor.unitId,steps:path.length});
      return originalMove(actor,path);
    };
    const originalAttack=port.session.runNativeAttackRounds.bind(port.session);
    port.session.runNativeAttackRounds=async(actor:any,target:any)=>{
      trace.push({
        kind:'attack',actor:actor.unitId,target:target.unitId,
        actorPosition:{x:actor.x,y:actor.y},
        targetPosition:{x:target.x,y:target.y}
      });
      return originalAttack(actor,target);
    };
  });
  await page.locator('#end-turn').click();
  await expect.poll(()=>page.evaluate(()=>({
    turn:(window as any).nativePort.session.currentTurn,
    side:(window as any).nativePort.session.currentSide,
    trace:(window as any).__nativeAiTrace
  })),{timeout:30_000}).toMatchObject({
    turn:2,side:'player',
    trace:expect.arrayContaining([
      expect.objectContaining({kind:'choose',candidates:[0]})
    ])
  });
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const trace=(window as any).__nativeAiTrace as Array<any>;
    const choice=trace.find(row=>row.kind==='choose');
    const move=trace.find(row=>row.kind==='move');
    const attack=trace.find(row=>row.kind==='attack');
    return {
      choice,
      move,
      attack,
      lastAiAction:port.session.lastAiAction,
      units:port.state.units.filter((unit:any)=>!unit.hidden)
        .map((unit:any)=>({
          side:unit.side,acted:unit.acted,hp:unit.hp,maxHp:unit.maxHp
        })),
      unsupported:port.session.lastUnsupported,
      unsupportedLeaves:[...port.session.nativeAiUnsupportedLeaves],
      deferredLeaves:[...port.session.nativeAiDeferredLeaves],
      inlineEffectTrace:[...port.session.nativeAiInlineEffectTrace],
      effectDiagnostic:port.session.lastAiEffectExecutionDiagnostic
    };
  });
  expect(result.choice).toMatchObject({
    actor:expect.any(Number),path:0,candidates:[0],
    action:'effect',effectId:expect.any(Number),target:0,
    effectAlreadyExecuted:true,effectExecutionSupported:true,
    effectExecutionReason:undefined
  });
  // The support actor is already adjacent, so 0x43AD1C keeps its current cell
  // and executes the strategy without an artificial movement presentation.
  expect(result.move).toBeUndefined();
  expect(result.attack).toBeUndefined();
  expect(result.unsupported).toEqual([]);
  expect(result.unsupportedLeaves).toEqual([]);
  expect(result.deferredLeaves).toEqual([]);
  expect(result.inlineEffectTrace).toEqual([
    [result.choice.effectId,0]
  ]);
  // With target +0x1E bit 0x10 clear, native 0x420422 allows effect 33 and the
  // 0x423549 controller commits resource state. The rejection branch is pinned
  // separately by the target-eligibility unit matrix.
  expect(result.effectDiagnostic).toMatchObject({
    supported:true,effectId:result.choice.effectId,targetSlot:0
  });
  expect(result.lastAiAction).toMatchObject({
    kind:'effect',targetSlot:0,effectId:result.choice.effectId
  });
});

test('0x44049E renders the registered 4x2 battle-unit row',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find(
      (candidate:any)=>candidate.side==='player'&&!candidate.hidden
    );
    const memory=port.state.memory;
    const offset=0x004b2c50-memory.base+unit.slot*0x24;
    port.session.debugSelectSlot(unit.slot);
    port.renderer.paintDefaultNativeBattleUnitInformation({
      bytes:memory.bytes.subarray(offset,offset+0x24)
    });
    return port.renderer.nativeBattleUnitInformationState();
  });
  expect(result).toMatchObject({
    width:4*48,height:2*48
  });
  expect(result.changedPixels).toBeGreaterThan(0);
});

test('enemy AI searches reachable cells through 0x438308 before acting',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find(
      (unit:any)=>unit.side==='player'&&!unit.hidden
    );
    const enemy=port.state.units.find(
      (unit:any)=>unit.side==='enemy'&&!unit.hidden
    );
    if(!player||!enemy)throw new Error('Missing AI movement fixture actor');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    enemy.x=2;enemy.y=10;enemy.acted=false;enemy.mp=99;enemy.attackMode=1;
    player.x=7;player.y=10;
    port.state.occupancy[enemy.y*port.state.width+enemy.x]=enemy.slot;
    port.state.occupancy[player.y*port.state.width+player.x]=player.slot;
    port.state.memory.writeU8(
      0x004b2c50+enemy.slot*0x24+0x0c,2
    );
    port.state.memory.writeU8(
      0x004b2c50+enemy.slot*0x24+0x0d,0
    );
    port.state.memory.writeU8(
      0x004b2c50+enemy.slot*0x24+0x0e,1
    );
    for(const unit of [enemy,player]){
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+6,unit.x
      );
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+7,unit.y
      );
    }
    session.currentSide='enemy';
    const start={x:enemy.x,y:enemy.y};
    let occupancyAtAnimationStart:number[]|undefined;
    const originalMove=session.animateNativeMove.bind(session);
    session.animateNativeMove=async(actor:any,path:number[])=>{
      occupancyAtAnimationStart=[...port.state.occupancy];
      return originalMove(actor,path);
    };
    const plan=await session.chooseAiAction(enemy,[player]);
    session.animateNativeMove=originalMove;
    return{
      plan:plan&&{
        kind:plan.kind,x:plan.x,y:plan.y,
        steps:(plan.presentedPath??plan.path).length,
        start,
        targetSlot:plan.target.slot
      },
      debug:session.lastAiTurnDebug,
      startOccupancy:occupancyAtAnimationStart?.[
        start.y*port.state.width+start.x
      ],
      targetOccupancy:plan?occupancyAtAnimationStart?.[
        plan.y*port.state.width+plan.x
      ]:undefined,
      enemySlot:enemy.slot
    };
  });
  expect(result.plan,JSON.stringify(result)).toBeTruthy();
  expect(result.plan!.steps).toBeGreaterThan(0);
  expect({x:result.plan!.x,y:result.plan!.y}).not.toEqual(result.plan!.start);
  expect(result.plan!.targetSlot).toBeGreaterThanOrEqual(0);
  expect(result.startOccupancy).toBe(result.enemySlot);
  expect(result.targetOccupancy).toBe(0xff);
});

test('enemy movement clears the prior tile and never shares a final cell',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find(
      (unit:any)=>unit.side==='player'&&!unit.hidden
    );
    const enemy=port.state.units.find(
      (unit:any)=>unit.side==='enemy'&&!unit.hidden
    );
    if(!player||!enemy)throw new Error('Missing enemy movement fixture');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    enemy.x=2;enemy.y=10;enemy.acted=false;enemy.mp=99;enemy.attackMode=1;
    player.x=7;player.y=10;
    port.state.occupancy[enemy.y*port.state.width+enemy.x]=enemy.slot;
    port.state.occupancy[player.y*port.state.width+player.x]=player.slot;
    port.state.memory.writeU8(
      0x004b2c50+enemy.slot*0x24+0x0c,2
    );
    port.state.memory.writeU8(
      0x004b2c50+enemy.slot*0x24+0x0d,0
    );
    port.state.memory.writeU8(
      0x004b2c50+enemy.slot*0x24+0x0e,1
    );
    for(const unit of [enemy,player]){
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+6,unit.x
      );
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+7,unit.y
      );
    }
    session.currentSide='enemy';
    const occupiedBefore=[...port.state.occupancy];
    const plan=await session.chooseAiAction(enemy,[player]);
    const directions=plan?.presentedPath??plan?.path??[];
    if(!plan||directions.length===0){
      throw new Error('Enemy movement fixture produced no path');
    }
    if(!plan.presentedPath)await session.animateNativeMove(enemy,plan.path);
    const visible=port.state.units
      .filter((unit:any)=>!unit.hidden&&unit.hp>0)
      .map((unit:any)=>({slot:unit.slot,x:unit.x,y:unit.y}));
    const tileCounts=new Map<string,number>();
    for(const unit of visible){
      const key=`${unit.x},${unit.y}`;
      tileCounts.set(key,(tileCounts.get(key)??0)+1);
    }
    return{
      planned:{x:plan.x,y:plan.y,steps:directions.length},
      enemy:{x:enemy.x,y:enemy.y,slot:enemy.slot},
      visible,
      shared:[...tileCounts].filter(([,count])=>count>1),
      occupancyAtStart:
        port.state.occupancy[10*port.state.width+2],
      occupancyAtEnd:
        port.state.occupancy[plan.y*port.state.width+plan.x],
      changedOccupancy:occupiedBefore.reduce(
        (count:number,value:number,index:number)=>
          count+(value!==port.state.occupancy[index]?1:0),0
      )
    };
  });
  expect(result.enemy).toMatchObject({
    x:result.planned.x,y:result.planned.y
  });
  expect(result.shared).toEqual([]);
  expect(result.occupancyAtStart).toBe(0xff);
  expect(result.occupancyAtEnd).toBe(result.enemy.slot);
  expect(result.changedOccupancy).toBe(2);
  await page.screenshot({path:'test-results/s00-enemy-moved.png'});
});

test('scripted movement starts from live actor coordinates despite stale views',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const enemy=port.state.units.find(
      (unit:any)=>unit.side==='enemy'&&!unit.hidden
    );
    if(!enemy)throw new Error('Missing scripted movement fixture');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    for(const unit of port.state.units){
      if(unit.slot!==enemy.slot){
        port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,0);
      }
    }
    const record=0x004b2c50+enemy.slot*0x24;
    port.state.memory.writeU8(record+0x0c,2);
    port.state.memory.writeU8(record+0x0d,0);
    port.state.memory.writeU8(record+6,2);
    port.state.memory.writeU8(record+7,10);
    const unitId=port.state.memory.readU16(record);
    enemy.x=1;enemy.y=1;enemy.hidden=false;enemy.hp=Math.max(1,enemy.hp);

    const originalAnimate=port.renderer.animatePath.bind(port.renderer);
    const originalSkip=session.dialogue.skipsPresentation.bind(session.dialogue);
    let capturedStart:number[]|undefined;
    port.renderer.animatePath=async(
      unit:any,directions:number[],onStep:any
    )=>{
      capturedStart=[unit.x,unit.y];
      let x=unit.x,y=unit.y;
      for(const direction of directions){
        const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][direction&3]!;
        x+=dx;y+=dy;onStep(x,y,direction);
      }
      return true;
    };
    session.dialogue.skipsPresentation=()=>false;
    try{
      await session.eexEventHost().moveActor(unitId,4,10,1);
    }finally{
      port.renderer.animatePath=originalAnimate;
      session.dialogue.skipsPresentation=originalSkip;
    }
    const finalPosition=[
      port.state.memory.readU8(record+6),port.state.memory.readU8(record+7)
    ];
    return {
      capturedStart,finalPosition,
      cachedPosition:[enemy.x,enemy.y],
      startOccupancy:port.state.occupancy[10*port.state.width+2],
      finalOccupancy:port.state.occupancy[finalPosition[1]*port.state.width+finalPosition[0]]
    };
  });
  expect(result.capturedStart).toEqual([2,10]);
  expect(result.finalPosition).toEqual([4,10]);
  expect(result.cachedPosition).toEqual(result.finalPosition);
  expect(result.startOccupancy).toBe(0xff);
  expect(result.finalOccupancy).not.toBe(0xff);
});

test('action menu gating and attack targeting use live actor state',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find(
      (unit:any)=>unit.side==='player'&&!unit.hidden
    );
    const enemy=port.state.units.find(
      (unit:any)=>unit.side==='enemy'&&!unit.hidden
    );
    if(!player||!enemy)throw new Error('Missing action-menu fixture');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    for(const unit of port.state.units){
      if(unit!==player&&unit!==enemy){
        port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,0);
      }
    }
    const write=(unit:any,x:number,y:number,hp:number,mp:number)=>{
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+0x0c,2);
      port.state.memory.writeU8(address+0x0d,0);
      port.state.memory.writeU8(address+6,x);
      port.state.memory.writeU8(address+7,y);
      port.state.memory.writeU8(address+0x0f,0);
      port.state.memory.writeU32(address+0x10,hp);
      port.state.memory.writeU32(address+0x14,mp);
      port.state.occupancy[y*port.state.width+x]=unit.slot;
    };
    write(player,9,10,Math.max(1,player.maxHp),999);
    write(enemy,10,10,Math.max(1,enemy.maxHp),0);
    player.x=1;player.y=1;player.mp=0;
    enemy.x=20;enemy.y=20;enemy.mp=999;
    session.currentSide='player';
    session.debugSelectSlot(player.slot);
    const actionOrigin={...(session as any).actionOrigin};
    const selectedPosition=session.nativeSelectedActorPosition();
    const strategyGeometry=port.renderer.nativeStrategyPopupGeometry(
      selectedPosition.x,selectedPosition.y
    );

    const targets=(session as any).attackTargetsFor(player)
      .map((unit:any)=>unit.slot);
    let targetInput:any;
    const originalController=session.startNativeTargetController.bind(session);
    session.startNativeTargetController=(input:any)=>{
      targetInput=input;
      return 0xff;
    };
    const attackStarted=session.beginAttackSelection();
    session.startNativeTargetController=originalController;
    session.cancelActionMode();

    const strategy=session.availableStrategies().find((row:any)=>
      row.cost>0&&session.strategyEffectSupported(row.effectId)
    );
    if(!strategy)throw new Error('Missing strategy fixture');
    player.mp=999;
    port.state.memory.writeU32(0x004b2c50+player.slot*0x24+0x14,0);
    session.actionMode=undefined;
    const rejectedByLiveMp=session.beginStrategySelection(strategy.effectId);
    session.cancelActionMode();
    player.mp=0;
    port.state.memory.writeU32(0x004b2c50+player.slot*0x24+0x14,999);
    session.actionMode=undefined;
    session.startNativeTargetController=()=>0xff;
    const acceptedByLiveMp=session.beginStrategySelection(strategy.effectId);
    session.startNativeTargetController=originalController;
    session.cancelActionMode();
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0d,2);
    player.acted=false;
    const strategyRejectedByLiveActed=await session.executeNativeStrategy(
      strategy.effectId,enemy.slot,true,true
    );
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0d,0);
    return {
      targets,attackStarted,targetInput,
      rejectedByLiveMp,acceptedByLiveMp,
      strategyEffectId:strategy.effectId,enemySlot:enemy.slot,selectedPosition,
      strategyGeometry,actionOrigin,strategyRejectedByLiveActed
    };
  });
  expect(result.targets).toContain(result.enemySlot);
  expect(result.attackStarted).toBe(true);
  expect(result.targetInput).toMatchObject({x:9,y:10,kind:'attack'});
  expect(result.selectedPosition).toEqual({x:9,y:10});
  expect(result.actionOrigin).toMatchObject({x:9,y:10,direction:0});
  expect(result.strategyGeometry.actor).toMatchObject({x:9,y:10});
  expect(result.rejectedByLiveMp).toBe(false);
  expect(result.acceptedByLiveMp).toBe(true);
  expect(result.strategyRejectedByLiveActed).toMatchObject({
    supported:false,reason:'No strategy owner'
  });
});

test('S00 termination predicates ignore cached HP',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    ));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const liveId=(unit:any)=>port.state.memory.readU16(
      0x004b2c50+unit.slot*0x24
    );
    const bosses=port.state.units.filter(
      (unit:any)=>[146,147].includes(liveId(unit))
    );
    const leader=port.state.units.find((unit:any)=>liveId(unit)===0);
    if(bosses.length!==2||!leader)throw new Error('Missing S00 termination actors');
    const records=[...bosses,leader].map((unit:any)=>({
      unit,address:0x004b2c50+unit.slot*0x24,
      hp:port.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x10)
    }));
    for(const record of records){
      record.unit.hp=999;
      port.state.memory.writeU32(record.address+0x10,0);
    }
    const victory=(session as any).s00VictoryReady();
    const defeat=(session as any).s00DefeatReady();
    for(const record of records){
      port.state.memory.writeU32(record.address+0x10,record.hp);
      record.unit.hp=record.hp;
    }
    return {victory,defeat,bossSlots:bosses.map((unit:any)=>unit.slot)};
  });
  expect(result.bossSlots).toHaveLength(2);
  expect(result.victory).toBe(true);
  expect(result.defeat).toBe(true);
});

test('AI movement animation starts from the live actor cell',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find(
      (candidate:any)=>candidate.side==='enemy'&&!candidate.hidden
    );
    if(!unit)throw new Error('Missing AI movement fixture');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    const record=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(record+0x0c,2);
    port.state.memory.writeU8(record+0x0d,0);
    port.state.memory.writeU8(record+6,2);
    port.state.memory.writeU8(record+7,10);
    port.state.memory.writeU8(record+0x0f,0);
    unit.x=1;unit.y=1;unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    let captured:number[]|undefined;
    const original=port.renderer.animatePath.bind(port.renderer);
    port.renderer.animatePath=async(
      candidate:any,directions:number[],onStep:any
    )=>{
      captured=[candidate.x,candidate.y];
      let x=candidate.x,y=candidate.y;
      for(const direction of directions){
        const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][direction&3]!;
        x+=dx;y+=dy;onStep(x,y,direction);
      }
      return true;
    };
    try{
      await (session as any).animateNativeMove(unit,[1]);
    }finally{
      port.renderer.animatePath=original;
    }
    return {
      captured,
      final:[
        port.state.memory.readU8(record+6),port.state.memory.readU8(record+7)
      ],
      cached:[unit.x,unit.y],
      startOccupancy:port.state.occupancy[10*port.state.width+2],
      finalOccupancy:port.state.occupancy[10*port.state.width+3]
    };
  });
  expect(result.captured).toEqual([2,10]);
  expect(result.final).toEqual([3,10]);
  expect(result.cached).toEqual(result.final);
  expect(result.startOccupancy).toBe(0xff);
  expect(result.finalOccupancy).not.toBe(0xff);
});

test('manual battlefield movement starts from the live actor cell',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find(
      (candidate:any)=>candidate.side==='player'&&!candidate.hidden
    );
    if(!unit)throw new Error('Missing manual movement fixture');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    for(const candidate of port.state.units){
      if(candidate.slot!==unit.slot){
        port.state.memory.writeU8(
          0x004b2c50+candidate.slot*0x24+0x0c,0
        );
      }
    }
    const record=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(record+0x0c,2);
    port.state.memory.writeU8(record+0x0d,0);
    port.state.memory.writeU8(record+6,9);
    port.state.memory.writeU8(record+7,10);
    port.state.memory.writeU8(record+0x0f,0);
    port.state.memory.writeU32(record+0x10,Math.max(1,unit.maxHp));
    port.state.occupancy[10*port.state.width+9]=unit.slot;
    unit.x=1;unit.y=1;unit.direction=2;unit.hidden=false;
    session.currentSide='player';
    session.debugSelectSlot(unit.slot);
    let captured:number[]|undefined;
    const original=port.renderer.animatePath.bind(port.renderer);
    port.renderer.animatePath=async(
      actor:any,directions:number[],onStep:any
    )=>{
      captured=[actor.x,actor.y];
      let x=actor.x,y=actor.y;
      for(const direction of directions){
        const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][direction&3]!;
        x+=dx;y+=dy;onStep(x,y,direction);
      }
      return true;
    };
    try{
      await session.clickTile(10,10);
    }finally{
      port.renderer.animatePath=original;
    }
    return {
      captured,
      final:[
        port.state.memory.readU8(record+6),port.state.memory.readU8(record+7)
      ],
      cached:[unit.x,unit.y],
      startOccupancy:port.state.occupancy[10*port.state.width+9],
      finalOccupancy:port.state.occupancy[10*port.state.width+10]
    };
  });
  expect(result.captured).toEqual([9,10]);
  expect(result.final).toEqual([10,10]);
  expect(result.cached).toEqual(result.final);
  expect(result.startOccupancy).toBe(0xff);
  expect(result.finalOccupancy).not.toBe(0xff);
});

test('presentation cell drawing uses live actor coordinates',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+6,5);
    port.state.memory.writeU8(address+7,5);
    port.state.memory.writeU32(address+0x10,Math.max(1,unit.maxHp));
    unit.x=1;unit.y=1;unit.hidden=false;
    renderer.cameraX=0;renderer.cameraY=0;
    const context=renderer.context;
    context.fillStyle='#000';context.fillRect(0,0,renderer.canvas.width,renderer.canvas.height);
    renderer.drawNativeUnitCell(unit);
    const count=(x:number,y:number)=>{
      const data=context.getImageData(x,y,48,48).data;
      let painted=0;
      for(let offset=0;offset<data.length;offset+=4){
        if(data[offset]||data[offset+1]||data[offset+2])painted++;
      }
      return painted;
    };
    return {
      live:count(5*48,0x28+5*48),
      stale:count(1*48,0x28+1*48)
    };
  });
  expect(result.live).toBeGreaterThan(0);
  expect(result.stale).toBe(0);
});

test('AI planning ignores stale cached HP and coordinates',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find(
      (unit:any)=>unit.side==='player'&&!unit.hidden
    );
    const enemy=port.state.units.find(
      (unit:any)=>unit.side==='enemy'&&!unit.hidden
    );
    if(!player||!enemy)throw new Error('Missing stale AI planning fixture');
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    const enemyActor=0x004b2c50+enemy.slot*0x24;
    const playerActor=0x004b2c50+player.slot*0x24;
    for(const [unit,actor,x,y,hp,mp] of [
      [enemy,enemyActor,2,10,100,99],
      [player,playerActor,7,10,90,50]
    ] as any[]){
      port.state.memory.writeU8(actor+0x06,x);
      port.state.memory.writeU8(actor+0x07,y);
      port.state.memory.writeU32(actor+0x10,hp);
      port.state.memory.writeU32(actor+0x14,mp);
      port.state.memory.writeU8(actor+0x0c,2);
      port.state.memory.writeU8(actor+0x0d,0);
      port.state.memory.writeU8(actor+0x1e,0);
      port.state.occupancy[y*port.state.width+x]=unit.slot;
    }
    port.state.memory.writeU8(enemyActor+0x0e,1);
    enemy.x=0;enemy.y=0;enemy.hp=0;enemy.mp=0;
    enemy.attackMode=99;enemy.actorFlags=0xff;enemy.statusFlags=4;
    player.hp=0;player.x=0;player.y=0;
    enemy.unitId=999;player.unitId=998;
    session.currentSide='enemy';
    const plan=await session.chooseAiAction(enemy,[player]);
    return{
      plan:plan&&{
        targetSlot:plan.target.slot,
        steps:(plan.presentedPath??plan.path).length
      }
    };
  });
  expect(result.plan,JSON.stringify(result)).toBeTruthy();
  expect(result.plan!.targetSlot).toBeGreaterThanOrEqual(0);
  expect(result.plan!.steps).toBeGreaterThan(0);
});

test('EEX opcode 81 writes live actor HP and clears native status flags',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    const inactive=port.state.units.find((candidate:any)=>
      candidate.slot!==unit?.slot
    );
    if(!unit||!inactive)throw new Error('Missing opcode-81 fixture actors');
    const actor=0x004b2c50+unit.slot*0x24;
    const inactiveActor=0x004b2c50+inactive.slot*0x24;
    unit.hp=0;unit.statusFlags=0;unit.actorFlags=0;
    inactive.hp=42;inactive.statusFlags=0;
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU32(actor+0x10,0);
    port.state.memory.writeU8(actor+0x0d,6);
    port.state.memory.writeU8(actor+0x1e,0x1e);
    port.state.memory.writeU8(inactiveActor+0x0c,3);
    port.state.memory.writeU32(inactiveActor+0x10,42);
    port.state.memory.writeU8(inactiveActor+0x0d,6);
    port.state.memory.writeU8(inactiveActor+0x1e,0x1e);
    (port.session as any).eexEventHost().healAll();
    return{
      active:{
        hp:port.state.memory.readU32(actor+0x10),
        maxHp:port.session.nativeMaximumHpForSlot(unit.slot),
        flags:port.state.memory.readU8(actor+0x0d),
        status:port.state.memory.readU8(actor+0x1e),
        statusClass:port.state.memory.readU8(actor+0x0c)
      },
      inactive:{
        hp:port.state.memory.readU32(inactiveActor+0x10),
        flags:port.state.memory.readU8(inactiveActor+0x0d),
        status:port.state.memory.readU8(inactiveActor+0x1e),
        statusClass:port.state.memory.readU8(inactiveActor+0x0c)
      }
    };
  });
  expect(result.active.hp).toBe(result.active.maxHp);
  expect(result.active.flags&6).toBe(0);
  expect(result.active.status&0x1e).toBe(0);
  expect(result.active.statusClass).toBe(2);
  expect(result.inactive).toEqual({
    hp:42,flags:6,status:0x1e,statusClass:3
  });
});

test('EEX cleanup removes occupancy at the live actor position',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Missing cleanup fixture actor');
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU32(actor+0x10,0);
    port.state.memory.writeU8(actor+0x06,12);
    port.state.memory.writeU8(actor+0x07,8);
    unit.x=0;unit.y=0;unit.hidden=false;
    port.state.occupancy[8*port.state.width+12]=unit.slot;
    (port.session as any).eexEventHost().cleanupDefeatedActors();
    return{
      liveOccupancy:port.state.occupancy[8*port.state.width+12],
      cachedOccupancy:port.state.occupancy[0],
      statusClass:port.state.memory.readU8(actor+0x0c),
      statusFlags:port.state.memory.readU8(actor+0x1e),
      hidden:unit.hidden
    };
  });
  expect(result).toEqual({
    liveOccupancy:255,cachedOccupancy:expect.any(Number),
    statusClass:3,statusFlags:0,hidden:true
  });
});

test('scenario startup occupancy matches every live actor position',async({page})=>{
  test.setTimeout(60_000);
  for(const scenario of [0,1]){
    await page.goto(`/?scenario=${scenario}&skipStory=1`);
    await expect.poll(
      ()=>page.evaluate(()=>Boolean(
        (window as any).nativePort?.session?.openingComplete
      )),
      {timeout:30_000}
    ).toBe(true);
    const result=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      const live=port.state.units.filter(
        (unit:any)=>!unit.hidden&&unit.hp>0
      );
      const mismatches=live.flatMap((unit:any)=>{
        const occupancy=
          port.state.occupancy[unit.y*port.state.width+unit.x];
        return occupancy===unit.slot?[]:[{
          slot:unit.slot,x:unit.x,y:unit.y,occupancy
        }];
      });
      const byCell=new Map<string,number[]>();
      for(const unit of live){
        const key=`${unit.x},${unit.y}`;
        byCell.set(key,[...(byCell.get(key)??[]),unit.slot]);
      }
      return{
        mismatches,
        shared:[...byCell].filter(([,slots])=>slots.length>1),
        live:live.length
      };
    });
    expect(result.live).toBeGreaterThan(0);
    expect(result.mismatches).toEqual([]);
    expect(result.shared).toEqual([]);
  }
});

test('a complete enemy turn preserves actor occupancy and hides status-three actors',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const state=port.state;
    const nativeStatus=(unit:any)=>state.memory.readU8(
      0x004b2c50+unit.slot*0x24+0x0c
    );
    const originalWrite=session.writeActorPosition.bind(session);
    const occupiedStepCoordinates:Array<{
      slot:number;x:number;y:number;occupant:number;
    }>=[];
    const occupancyChangesDuringSteps:Array<{
      slot:number;x:number;y:number;before:number;after:number;
    }>=[];
    session.writeActorPosition=(
      unit:any,x:number,y:number,direction:number
    )=>{
      const index=y*state.width+x;
      const occupant=state.occupancy[index]??0xff;
      if(occupant!==0xff&&occupant!==unit.slot){
        occupiedStepCoordinates.push({
          slot:unit.slot,x,y,occupant
        });
      }
      const before=state.occupancy[index]??0xff;
      const result=originalWrite(unit,x,y,direction);
      const after=state.occupancy[index]??0xff;
      if(before!==after){
        occupancyChangesDuringSteps.push({
          slot:unit.slot,x,y,before,after
        });
      }
      return result;
    };

    // Keep the test on the AI state machine itself instead of running the
    // scenario's death-dialogue branches.
    session.testArena=true;
    session.currentSide='player';
    await session.runAiSide('enemy');

    const live=state.units.filter((unit:any)=>{
      const status=nativeStatus(unit);
      return status!==3&&unit.hp>0&&!unit.hidden;
    });
    const occupancyMismatches=live.flatMap((unit:any)=>{
      const marker=state.occupancy[unit.y*state.width+unit.x]??0xff;
      return marker===unit.slot?[]:[{
        slot:unit.slot,x:unit.x,y:unit.y,marker,status:nativeStatus(unit)
      }];
    });
    const byCell=new Map<string,number[]>();
    for(const unit of live){
      const key=`${unit.x},${unit.y}`;
      byCell.set(key,[...(byCell.get(key)??[]),unit.slot]);
    }

    const absent=state.units.find((unit:any)=>
      unit.slot>=0x23&&unit.slot<0x73
    );
    let absentImageRequested=false;
    if(absent){
      state.memory.writeU8(
        0x004b2c50+absent.slot*0x24+0x0c,3
      );
      absent.hidden=false;
      absent.hp=Math.max(1,absent.hp);
      const originalImage=port.renderer.unitImage.bind(port.renderer);
      port.renderer.unitImage=(unit:any)=>{
        if(unit===absent)absentImageRequested=true;
        return originalImage(unit);
      };
      port.renderer.draw();
      port.renderer.unitImage=originalImage;
    }

    return {
      occupiedStepCoordinates,
      occupancyChangesDuringSteps,
      occupancyMismatches,
      shared:[...byCell].filter(([,slots])=>slots.length>1),
      absentImageRequested,
      liveCount:live.length
    };
  });
  expect(result.liveCount).toBeGreaterThan(0);
  expect(result.occupancyChangesDuringSteps).toEqual([]);
  expect(result.occupancyMismatches).toEqual([]);
  expect(result.shared).toEqual([]);
  expect(result.absentImageRequested).toBe(false);
});

test('EEX opcode 82 writes the character class without changing actor status',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const memory=port.state.memory;
    const unit=port.state.units.find((candidate:any)=>
      candidate.side==='player'&&candidate.hp>0&&!candidate.hidden
    )??port.state.units.find((candidate:any)=>candidate.slot===0);
    if(!unit)throw new Error('Missing class-change fixture actor');
    const actorStatusAddress=0x004b2c50+unit.slot*0x24+0x0c;
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    const statusBefore=memory.readU8(actorStatusAddress);
    const nextClass=(memory.readU8(characterAddress+0x2b)+1)%0x3f;
    session.eexEventHost().setActorClassByUnitId(
      unit.unitId,nextClass
    );
    return {
      statusBefore,
      statusAfter:memory.readU8(actorStatusAddress),
      characterClass:memory.readU8(characterAddress+0x2b),
      unitClass:unit.classId,
      nextClass
    };
  });
  expect(result.statusAfter).toBe(result.statusBefore);
  expect(result.characterClass).toBe(result.nextClass);
  expect(result.unitClass).toBe(result.nextClass);
});

test('movement animation suppresses move and attack range overlays',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const before=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find(
      (candidate:any)=>candidate.unitId===0
    );
    port.session.currentSide='player';
    port.session.debugSelectSlot(unit.slot);
    return{
      visible:port.renderer.nativeRangeOverlayVisible(),
      movementCells:port.renderer.influence.filter(
        (value:number)=>value!==255
      ).length
    };
  });
  expect(before.visible).toBe(true);
  expect(before.movementCells).toBeGreaterThan(0);
  const during=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find(
      (candidate:any)=>candidate.unitId===0
    );
    (window as any).__rangeMoveDone=
      port.renderer.animatePath(unit,[0,0,0,0,0,0],()=>{});
    return{
      animating:port.renderer.animating,
      visible:port.renderer.nativeRangeOverlayVisible()
    };
  });
  expect(during).toEqual({animating:true,visible:false});
  await page.evaluate(()=>(window as any).__rangeMoveDone);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{
      animating:renderer.animating,
      visible:renderer.nativeRangeOverlayVisible()
    };
  })).toEqual({animating:false,visible:true});
});

test('action menu stays closed for the entire movement animation',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const unitPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    if(!player)throw new Error('Expected arena player');
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;
    player.hp=Math.max(1,player.hp);
    player.acted=false;
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0d,0);
    session.cancelSelection();
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await page.mouse.click(unitPoint.x,unitPoint.y);
  await expect(page.locator('#action-menu')).toBeHidden();
  const target=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const target=Array.from(session.reach??[]).findIndex(
      (cost:any,index:number)=>cost!==255
        &&index!==player.y*port.state.width+player.x
    );
    if(target<0)throw new Error('Expected a reachable arena cell');
    const x=target%port.state.width,y=Math.trunc(target/port.state.width);
    return {x,y,point:port.renderer.tileClientPoint(x,y)};
  });
  await page.mouse.click(target.point.x,target.point.y);
  const during=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const menu=document.querySelector<HTMLElement>('#action-menu');
    return{
      animating:port.renderer.animating,
      actionMenuReady:session.actionMenuReady,
      canShow:session.canShowActionMenu(),
      menuVisible:Boolean(menu
        &&getComputedStyle(menu).display!=='none'
        &&menu.getBoundingClientRect().width>0),
      canvasMenuVisible:Boolean(port.renderer.nativeActionMenuBounds()),
      rangeVisible:port.renderer.nativeRangeOverlayVisible()
    };
  });
  expect(during).toEqual({
    animating:true,actionMenuReady:false,canShow:false,
    menuVisible:false,canvasMenuVisible:false,rangeVisible:false
  });
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    return{
      animating:port.renderer.animating,
      actionMenuReady:session.actionMenuReady,
      canShow:session.canShowActionMenu(),
      position:{x:player.x,y:player.y}
    };
  })).toEqual({
    animating:false,actionMenuReady:true,canShow:true,
    position:{x:target.x,y:target.y}
  });
  await expect(page.locator('#action-menu')).toBeVisible();
});

test('live acted flag gates action menu before cached state sync',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find((candidate:any)=>
      candidate.unitId<0x200
      &&port.state.memory.readU8(0x004b2c50+candidate.slot*0x24+0x0c)===2
    );
    if(!unit)throw new Error('Missing acted-flag action fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    session.currentSide='player';
    session.battleStarted=true;
    session.battleEnded=false;
    session.selected=unit;
    session.actionMode=undefined;
    session.actionMenuReady=true;
    unit.acted=false;
    port.state.memory.writeU8(actor+0x0d,0);
    const before=session.canShowActionMenu();
    port.state.memory.writeU8(actor+0x0d,2);
    return {cachedActed:unit.acted,before,after:session.canShowActionMenu()};
  })).toEqual({cachedActed:false,before:true,after:false});
});

test('native action controllers own selection and all four action rows',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    if(!player)throw new Error('Expected arena player');
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    const address=0x004b2c50+player.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1d,4);
    player.movementTier=0;
    player.statusFlags=2;
    session.cancelSelection();
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.selected?.unitId
  )).toBe(0);
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    ready:(window as any).nativePort.session.actionMenuReady,
    menu:(window as any).nativePort.session.canShowActionMenu()
  }))).toEqual({ready:true,menu:true});
  const trace=await page.evaluate(()=>
    (window as any).nativePort.session.nativeActionState()
  );
  expect(trace).toMatchObject({result:1});
  expect(trace.calls).toContain('406710');
  expect(trace.calls).toContain('43f74f');
  expect(trace.actionBudget).toBeGreaterThan(0);
  expect(trace.calls).toContain('4401a8');
  expect(trace.calls).toContain('435884');
  const menuPreparation=await page.evaluate(()=>
    (window as any).nativePort.session.nativeActionMenuPreparationState()
  );
  expect(menuPreparation).toMatchObject({result:1,stopped:true});
  expect(menuPreparation.calls[0]).toBe('41df70');
  expect(menuPreparation.calls).toContain('453e32');
  expect(menuPreparation.calls).toContain('43d538');
  expect(menuPreparation.calls).toContain('435130');
  expect(menuPreparation.menu).toMatchObject({attack:1,item:1,wait:1});
  const attack=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      result:session.beginNativeAttackSelection(),
      trace:session.nativeActionMenuPreparationState(),
      action:session.actionMode
    };
  });
  expect(attack).toMatchObject({
    result:true,action:'attack',
    trace:{result:1,stopped:false,dispatchStopped:true,action:1}
  });
  expect(attack.trace.calls).toContain('45e69a');
  expect(attack.trace.calls).toContain('43dada');
  await page.evaluate(()=>(window as any).nativePort.session.cancelActionMode());
  const strategy=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      result:session.beginNativeStrategyAction(),
      trace:session.nativeActionMenuPreparationState()
    };
  });
  expect(strategy).toMatchObject({
    result:true,
    trace:{result:1,stopped:false,dispatchStopped:true,action:2}
  });
  expect(strategy.trace.calls).toContain('43dc21');
  expect(strategy.trace.calls).toContain('4664cb');
  const item=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      result:session.beginNativeItemAction(),
      trace:session.nativeActionMenuPreparationState()
    };
  });
  expect(item).toMatchObject({
    result:true,
    trace:{result:1,stopped:false,dispatchStopped:true,action:3}
  });
  expect(item.trace.calls).toContain('43dcdc');
  expect(item.trace.calls).toContain('43dd2b');
  const waited=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const result=port.session.waitSelected();
    const unit=port.session.selected;
    return{
      result,trace:port.session.nativeActionMenuPreparationState(),
      flags:unit?.actorFlags,acted:unit?.acted
    };
  });
  expect(waited).toMatchObject({
    result:true,
    trace:{result:1,stopped:false,action:4},
    flags:(waited.flags??0)&6,acted:true
  });
  expect(waited.trace.calls).toContain('45e69a');
  expect(waited.trace.calls).toContain('442718');
});

test('an occupied cell cannot switch actors during native movement selection',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const points=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!player||!enemy)throw new Error('Expected arena actors');
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    enemy.hidden=false;enemy.hp=Math.max(1,enemy.hp);
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0d,0);
    port.state.memory.writeU8(0x004b2c50+enemy.slot*0x24+0x0c,2);
    session.cancelSelection();
    return{
      playerSlot:player.slot,enemySlot:enemy.slot,
      playerPoint:port.renderer.tileClientPoint(player.x,player.y),
      enemyPoint:port.renderer.tileClientPoint(enemy.x,enemy.y)
    };
  });
  await page.mouse.click(points.playerPoint.x,points.playerPoint.y);
  expect(await page.evaluate((playerSlot:number)=>({
    selected:(window as any).nativePort.session.selected?.slot,
    rangeVisible:(window as any).nativePort.renderer.nativeRangeOverlayVisible()
  }),points.playerSlot)).toEqual({selected:points.playerSlot,rangeVisible:true});

  await page.mouse.click(points.enemyPoint.x,points.enemyPoint.y);
  expect(await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return{
      selected:session.selected?.slot,
      enemySlot:session.state.units.find((unit:any)=>unit.side==='enemy')?.slot,
      actionMenuReady:session.actionMenuReady,
      actionMode:session.actionMode,
      rangeVisible:(window as any).nativePort.renderer.nativeRangeOverlayVisible()
    };
  })).toEqual({
    selected:points.playerSlot,enemySlot:points.enemySlot,
    actionMenuReady:false,actionMode:undefined,rangeVisible:true
  });
});

test('movement clears native range overlays before path presentation',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const renderer=port.renderer;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    if(!player)throw new Error('Expected arena player');
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;
    player.hp=Math.max(1,player.hp);
    player.acted=false;
    const actor=0x004b2c50+player.slot*0x24;
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU8(actor+0x0d,0);
    session.cancelSelection();
    if(!session.selectNativeUnitSlot(player.slot)){
      throw new Error('Expected native unit selection');
    }
    const refreshes:Array<{x:number;y:number;status:number;flags:number}>=[];
    const originalRefreshUnitCell=renderer.refreshNativeUnitCell;
    renderer.refreshNativeUnitCell=(record:{bytes:Uint8Array})=>{
      refreshes.push({
        x:record.bytes[6],y:record.bytes[7],
        status:record.bytes[0x0c],flags:record.bytes[0x0d]
      });
    };
    const before=renderer.nativeRangeOverlayVisible();
    const origin=player.y*port.state.width+player.x;
    const targetIndex=session.reach.findIndex(
      (cost:number,index:number)=>
        index!==origin&&cost>0&&cost<255
    );
    if(targetIndex<0)throw new Error('Expected a reachable movement cell');
    const target={
      x:targetIndex%port.state.width,
      y:Math.trunc(targetIndex/port.state.width)
    };
    let signalStarted!:()=>void;
    const started=new Promise<void>(resolve=>{signalStarted=resolve;});
    let releaseMovement!:()=>void;
    const movementGate=new Promise<void>(resolve=>{releaseMovement=resolve;});
    const originalAnimatePath=renderer.animatePath;
    renderer.animatePath=async()=>{
      signalStarted();
      await movementGate;
      return true;
    };
    const movement=session.clickTile(target.x,target.y);
    await started;
    const during={
      rangeVisible:renderer.nativeRangeOverlayVisible(),
      reachUndefined:session.reach===undefined,
      actionMenuReady:session.actionMenuReady,
      menuHidden:document.querySelector<HTMLElement>('#action-menu')!.hidden
    };
    releaseMovement();
    await movement;
    const after={
      rangeVisible:renderer.nativeRangeOverlayVisible(),
      reachUndefined:session.reach===undefined,
      actionMenuReady:session.actionMenuReady,
      flags:player.actorFlags
    };
    renderer.animatePath=originalAnimatePath;
    port.state.memory.writeU8(actor+0x0d,0);
    player.actorFlags=0;
    session.showUnitSelection(player,'ai');
    const aiBefore=renderer.nativeRangeOverlayVisible();
    let aiDuring=aiBefore;
    renderer.animatePath=async()=>{
      aiDuring=renderer.nativeRangeOverlayVisible();
      return true;
    };
    await session.animateNativeMove(player,[]);
    const aiAfter=renderer.nativeRangeOverlayVisible();
    renderer.animatePath=originalAnimatePath;
    port.state.memory.writeU8(actor+0x0d,0x80);
    player.actorFlags=0x80;
    session.showUnitSelection(player,'ai');
    renderer.animatePath=async()=>true;
    await session.animateNativeMove(player,[]);
    const hiddenAi={
      rangeVisible:renderer.nativeRangeOverlayVisible(),
      flags:player.actorFlags
    };
    renderer.animatePath=originalAnimatePath;
    renderer.refreshNativeUnitCell=originalRefreshUnitCell;
    return{
      before,during,after,aiBefore,aiDuring,aiAfter,hiddenAi,refreshes,target
    };
  });
  expect(result.before).toBe(true);
  expect(result.during).toEqual({
    rangeVisible:false,
    reachUndefined:true,
    actionMenuReady:false,
    menuHidden:true
  });
  expect(result.after).toEqual({
    rangeVisible:false,
    reachUndefined:true,
    actionMenuReady:true,
    flags:expect.any(Number)
  });
  expect((result.after.flags&4)).toBe(4);
  expect(result.aiBefore).toBe(true);
  expect(result.aiDuring).toBe(false);
  expect(result.aiAfter).toBe(false);
  expect(result.hiddenAi).toEqual({rangeVisible:false,flags:0x80});
  expect(result.refreshes).toHaveLength(3);
  expect(result.refreshes.every((row:any)=>row.status===2)).toBe(true);
  expect(result.refreshes.map((row:any)=>row.flags)).toEqual([0,4,0x80]);
});

test('the native action menu blocks battlefield clicks as a modal dialog',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!player||!enemy)throw new Error('Expected arena actors');
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    enemy.hidden=false;enemy.hp=Math.max(1,enemy.hp);
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0d,0);
    port.state.memory.writeU8(0x004b2c50+enemy.slot*0x24+0x0c,2);
    session.cancelSelection();
    return{
      playerSlot:player.slot,
      playerPoint:port.renderer.tileClientPoint(player.x,player.y),
      enemyPoint:port.renderer.tileClientPoint(enemy.x,enemy.y)
    };
  });
  await page.mouse.click(setup.playerPoint.x,setup.playerPoint.y);
  const reachable=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find(
      (unit:any)=>unit.slot===session.selected?.slot
    );
    const cells:any[]=[];
    for(let index=0;index<(session.reach?.length??0);index++){
      const cost=session.reach[index];
      if(cost===255||index===player.y*port.state.width+player.x)continue;
      const x=index%port.state.width,y=Math.trunc(index/port.state.width);
      cells.push({x,y,point:port.renderer.tileClientPoint(x,y)});
    }
    if(cells.length<2)throw new Error('Expected two reachable arena cells');
    return cells;
  });
  const target=reachable[0]!;
  await page.mouse.click(target.point.x,target.point.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  expect(await page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeActionMenuBounds()
  ))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find(
      (unit:any)=>unit.slot===port.session.selected?.slot
    );
    return{animating:port.renderer.animating,position:[player.x,player.y]};
  })).toEqual({animating:false,position:[target.x,target.y]});

  const menuRect=await page.locator('#action-menu').boundingBox();
  if(!menuRect)throw new Error('Action menu has no bounding box');
  const alternate=reachable.find(cell=>
    cell.point.x<menuRect.x||cell.point.x>=menuRect.x+menuRect.width
    ||cell.point.y<menuRect.y||cell.point.y>=menuRect.y+menuRect.height
  );
  if(!alternate)throw new Error('Expected reachable cell outside the menu');
  const surfaceBefore=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{
      cursor:renderer.nativeBattlefieldCursorCell(),
      camera:{x:renderer.cameraX,y:renderer.cameraY}
    };
  });
  await page.mouse.move(alternate.point.x,alternate.point.y);
  await page.mouse.wheel(0,120);
  await page.waitForTimeout(250);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{
      cursor:renderer.nativeBattlefieldCursorCell(),
      camera:{x:renderer.cameraX,y:renderer.cameraY}
    };
  })).toEqual(surfaceBefore);
  await page.mouse.click(alternate.point.x,alternate.point.y);
  await page.waitForTimeout(250);
  expect(await page.evaluate(({playerSlot}:{playerSlot:number})=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.slot===playerSlot);
    return{
      selected:session.selected?.slot,
      position:[player.x,player.y],
      actionMode:session.actionMode,
      actionMenuReady:session.actionMenuReady,
      animating:port.renderer.animating,
      menuVisible:!document.querySelector<HTMLElement>('#action-menu')!.hidden
    };
  },{playerSlot:setup.playerSlot})).toEqual({
    selected:setup.playerSlot,position:[target.x,target.y],
    actionMode:undefined,actionMenuReady:true,animating:false,
    menuVisible:true
  });
  await page.locator('#action-menu').click({button:'right'});
  await expect(page.locator('#action-menu')).toBeHidden();
});

test('ordinary attack writeback applies native equipment experience',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const defender=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!attacker||!defender)throw new Error('Expected arena actors');
    const characterAddress=0x004a1b68+defender.unitId*0x48;
    const equipment=characterAddress+0x2e+3;
    port.state.memory.writeU8(equipment,52);
    port.state.memory.writeU8(equipment+1,2);
    port.state.memory.writeU8(equipment+2,99);
    session.syncEquippedSlots(defender);
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=attacker.slot;
    context.bytes[1]=defender.slot;
    context.bytes[0x10]=defender.slot;
    context.bytes[0x11]=0xff;
    context.bytes[0x430]=1;
    await session.writebackNativeAttack(context,attacker,defender);
    return{
      level:port.state.memory.readU8(equipment+1),
      experience:port.state.memory.readU8(equipment+2)
    };
  });
  expect(result).toEqual({level:3,experience:0});
});

test('ordinary attack results apply unit and weapon experience',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const defender=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!attacker||!defender)throw new Error('Expected arena actors');
    const character=0x004a1b68+attacker.unitId*0x48;
    const equipment=character+0x2e;
    port.state.memory.writeU8(character+0x2d,0);
    port.state.memory.writeU8(equipment,52);
    port.state.memory.writeU8(equipment+1,2);
    port.state.memory.writeU8(equipment+2,99);
    session.syncEquippedSlots(attacker);
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=attacker.slot;
    context.bytes[1]=defender.slot;
    new DataView(context.bytes.buffer).setUint32(8,character,true);
    context.bytes[0x10]=defender.slot;
    context.bytes[0x11]=0xff;
    new DataView(context.bytes.buffer).setUint32(0x428,1,true);
    new DataView(context.bytes.buffer).setUint32(0x42c,1,true);
    await session.presentNativeAttackResults(context,attacker);
    return{
      unitExperience:port.state.memory.readU8(character+0x2d),
      weaponLevel:port.state.memory.readU8(equipment+1),
      weaponExperience:port.state.memory.readU8(equipment+2)
    };
  });
  expect(result).toEqual({
    unitExperience:1,weaponLevel:3,weaponExperience:0
  });
});

test('ordinary attack writeback triggers the native counter item branch',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const defender=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!attacker||!defender)throw new Error('Expected arena actors');
    session.debugSetConsumableStock(87,1);
    const actor=0x004b2c50+defender.slot*0x24;
    const character=0x004a1b68+defender.unitId*0x48;
    const accessory=character+0x34;
    port.state.memory.writeU8(accessory,81);
    port.state.memory.writeU8(accessory+1,0);
    port.state.memory.writeU8(accessory+2,0);
    defender.hp=60;
    port.state.memory.writeU32(actor+0x10,60);
    // 0x405889 only reaches the stock-gated 0x41DC43 call when 0x43FF54 is
    // true, which requires actor byte +5 == 0.
    port.state.memory.writeU8(actor+5,0);
    session.syncEquippedSlots(defender);
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=attacker.slot;
    context.bytes[1]=defender.slot;
    context.bytes[0x10]=defender.slot;
    context.bytes[0x11]=0xff;
    new DataView(context.bytes.buffer).setUint32(0x84,20,true);
    session.automationMode=false;
    session.dialogue.skipsPresentation=()=>false;
    const itemPresentation:Array<[number,number,number]>=[];
    port.renderer.playNativeItemAction=async(
      source:any,targetUnit:any,itemId:number
    )=>{
      itemPresentation.push([source.slot,targetUnit.slot,itemId]);
      return true;
    };
    await session.writebackNativeAttack(context,attacker,defender);
    return{
      hp:defender.hp,
      memoryHp:port.state.memory.readU32(actor+0x10),
      stock:session.consumableStockCount(87),
      targetSlot:defender.slot,
      itemPresentation
    };
  });
  expect(result).toMatchObject({hp:70,memoryHp:70,stock:0});
  expect(result.itemPresentation).toEqual([
    [result.targetSlot,result.targetSlot,87]
  ]);
});

test('ordinary attack summary presents its native target-resource growth',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const defender=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!attacker||!defender)throw new Error('Expected arena actors');
    session.automationMode=false;
    session.dialogue.skipsPresentation=()=>false;
    const character=0x004a1b68+attacker.unitId*0x48;
    const equipment=character+0x2e;
    port.state.memory.writeU8(character+0x2d,0);
    port.state.memory.writeU8(equipment,52);
    port.state.memory.writeU8(equipment+1,2);
    port.state.memory.writeU8(equipment+2,99);
    session.syncEquippedSlots(attacker);
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=attacker.slot;
    context.bytes[1]=defender.slot;
    new DataView(context.bytes.buffer).setUint32(8,character,true);
    new DataView(context.bytes.buffer).setUint32(0x428,1,true);
    new DataView(context.bytes.buffer).setUint32(0x42c,1,true);
    await session.presentNativeAttackResults(context,attacker);
    return{
      history:port.renderer.nativeTargetResourcePresentationState(),
      defenderSlot:defender.slot,
      unitExperience:port.state.memory.readU8(character+0x2d),
      weaponLevel:port.state.memory.readU8(equipment+1),
      weaponExperience:port.state.memory.readU8(equipment+2)
    };
  });
  expect(result.unitExperience).toBe(1);
  expect(result.weaponLevel).toBe(3);
  expect(result.weaponExperience).toBe(0);
  expect(result.history).toHaveLength(1);
  expect(result.history[0]).toMatchObject({
    unitId:0,itemFrames:4,finalWait:8,objectSelector:result.defenderSlot
  });
});

test('multi-target attack rewards use each target damage and slot',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const first=port.state.units.find((unit:any)=>unit.side==='enemy');
    const second=port.state.units.find((unit:any)=>
      unit.side==='enemy'&&unit.slot!==first?.slot
    );
    if(!attacker||!first||!second)throw new Error('Expected arena actors');
    attacker.hidden=false;attacker.hp=200;attacker.nativeLevel=20;
    for(const unit of [first,second]){
      unit.hidden=false;unit.hp=100;unit.nativeLevel=1;
      port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x10,100);
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,2);
    }
    first.classByte5=1;
    second.classByte5=0;
    port.state.memory.writeU8(0x004b2c50+first.slot*0x24+5,1);
    port.state.memory.writeU8(0x004b2c50+second.slot*0x24+5,0);
    session.rng.state=68341296;
    session.rng.chance=()=>true;
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=attacker.slot;
    context.bytes[1]=first.slot;
    context.bytes[0x10]=first.slot;
    context.bytes[0x11]=second.slot;
    context.bytes[0x12]=0xff;
    new DataView(context.bytes.buffer).setUint32(0x600,1,true);
    session.generateNativeAttackResults(context,attacker,first);
    const award=(offset:number)=>new DataView(context.bytes.buffer)
      .getUint32(offset,true);
    const damage=(offset:number)=>new DataView(context.bytes.buffer)
      .getUint32(offset,true);
    return{
      firstDamage:damage(0x84),secondDamage:damage(0x88),
      firstArmor:award(0x430),secondArmor:award(0x434)
    };
  });
  expect(result.firstArmor).toBe(0);
  expect(result.secondDamage).toBeGreaterThan(0);
  expect(result.secondArmor).toBeGreaterThan(0);
});

test('multi-target attack presents each native damage panel in target order',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const calls=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const first=port.state.units.find((unit:any)=>unit.side==='enemy');
    const second=port.state.units.find((unit:any)=>
      unit.side==='enemy'&&unit.slot!==first?.slot
    );
    if(!first||!second)throw new Error('Expected two arena enemies');
    const observed:Array<{
      slot:number;hpDamage:number;mpDamage:number;holdTicks:number;
      itemGrowth:number;objectSelector:number;branch:string;
    }>=[];
    const original=port.renderer.showNativeTargetResource.bind(
      port.renderer
    );
    port.renderer.showNativeTargetResource=async(unit:any,input:any)=>{
      observed.push({
        slot:unit.slot,hpDamage:input.hpChange,
        mpDamage:input.mpChange,holdTicks:input.finalFlag!==0?8:4,
        itemGrowth:input.itemGrowth1,
        objectSelector:input.objectSelector,
        branch:input.branch
      });
      return true;
    };
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=42;
    new DataView(context.bytes.buffer).setUint32(0x430,2,true);
    new DataView(context.bytes.buffer).setUint32(0x434,5,true);
    try{
      await session.presentNativeAttackDamagePanels(
        context,first,7,2,[
          {unit:second,hpDamage:9,mpDamage:1,direction:0}
        ]
      );
    }finally{
      port.renderer.showNativeTargetResource=original;
    }
    return{firstSlot:first.slot,secondSlot:second.slot,observed};
  });
  expect(calls.observed).toEqual([
    {
      slot:calls.firstSlot,hpDamage:7,mpDamage:2,holdTicks:8,
      itemGrowth:2,objectSelector:42,branch:expect.any(String)
    },
    {
      slot:calls.secondSlot,hpDamage:9,mpDamage:1,holdTicks:8,
      itemGrowth:5,objectSelector:42,branch:expect.any(String)
    }
  ]);
});

test('compact target resources render the native panel overlay',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    if(!unit)throw new Error('Expected arena slot zero');
    const actorOffset=0x004b2c50+unit.slot*0x24-port.state.memory.base;
    renderer.paintDefaultNativeBattleUnitInformation({
      bytes:port.state.memory.bytes.subarray(
        actorOffset,actorOffset+0x24
      )
    });
    const informationBeforePanel=Boolean(
      renderer.nativeBattleUnitInformationOverlay
    );
    port.state.memory.writeU8(0x004b3d0d,2);
    renderer.animating=true;
    let overlayDraws=0;
    let pendingDuringPanel:number|undefined;
    let livePendingDuringPanel:number|undefined;
    let liveRectDuringPanel:number[]|undefined;
    let overlayBranch:string|undefined;
    let overlayFrameHeight:number|undefined;
    let overlayItems:number|undefined;
    let staticBorder:number[]|undefined;
    let valuesBorder:number[]|undefined;
    let staticHeaderPatch:number[]|undefined;
    let valuesHeaderPatch:number[]|undefined;
    let valuesHeaderWhite=0;
    let informationPresentDuringPanel:boolean|undefined;
    const original=renderer.drawNativeTargetResourceOverlay.bind(renderer);
    renderer.drawNativeTargetResourceOverlay=()=>{
      if(informationPresentDuringPanel===undefined){
        informationPresentDuringPanel=Boolean(
          renderer.nativeBattleUnitInformationOverlay
        );
      }
      overlayDraws++;
      if(pendingDuringPanel===undefined){
        pendingDuringPanel=renderer.nativeBattlefieldRangeViewBytes()[0x50];
        const live=port.state.memory.bytes.subarray(
          0x004b4250-port.state.memory.base,
          0x004b4250-port.state.memory.base+0x70
        );
        livePendingDuringPanel=live[0x50];
        liveRectDuringPanel=[live[0x44],live[0x45],live[0x46],live[0x47]];
      }
      const overlay=renderer.nativeTargetResourceOverlay;
      if(overlay){
        overlayBranch=overlay.branch;
        overlayFrameHeight=overlay.frameHeight;
        overlayItems=overlay.itemFrameOffset;
      }
      original();
      const drawn=renderer.nativeTargetResourceOverlay;
      if(drawn){
        const x=drawn.frameCellX*48;
        const y=renderer.nativeViewMetrics().battlefieldTop
          +drawn.frameCellY*48;
        const border=[
          [x,y],[x+191,y],[x,y+95],[x+191,y+95]
        ].flatMap(([px,py])=>Array.from(renderer.context.getImageData(
          px,py,1,1
        ).data)) as number[];
        const headerPatch=Array.from(renderer.context.getImageData(
          x+180,y+8,8,8
        ).data) as number[];
        if(drawn.phase==='static'){
          staticBorder=border;
          staticHeaderPatch=headerPatch;
        }
        else if(drawn.phase==='values'){
          valuesBorder=border;
          valuesHeaderPatch=headerPatch;
          const header=renderer.context.getImageData(
            x,y,192,32
          ).data;
          for(let offset=0;offset<header.length;offset+=4){
            if(header[offset]>200&&header[offset+1]>200&&header[offset+2]>200){
              valuesHeaderWhite++;
            }
          }
        }
      }
    };
    try{
      await renderer.showNativeTargetResource(unit,{
        branch:'compact',hpChange:3,mpChange:1,statusChange:7,
        itemGrowth0:3,itemGrowth1:4,finalFlag:1,zeroMode:0,
        currentHp:unit.hp,currentMp:unit.mp,currentStatus:0,
        frameCellX:unit.x,frameCellY:unit.y,objectSelector:7
      });
    }finally{
      renderer.drawNativeTargetResourceOverlay=original;
      renderer.animating=false;
    }
    return{
      overlayDraws,
      pendingDuringPanel,
      livePendingDuringPanel,
      liveRectDuringPanel,
      overlayBranch,
      overlayFrameHeight,
      overlayItems,
      staticBorder,valuesBorder,staticHeaderPatch,valuesHeaderPatch,
      valuesHeaderWhite,
      informationBeforePanel,
      informationPresentDuringPanel,
      pendingAfterPanel:renderer.nativeBattlefieldRangeViewBytes()[0x50],
      animationPhase:port.state.memory.readU8(0x004b3d0d),
      history:renderer.nativeTargetResourcePresentationState().at(-1)
    };
  });
  expect(result.overlayDraws).toBeGreaterThan(1);
  expect(result.pendingDuringPanel).toBe(1);
  expect(result.livePendingDuringPanel).toBe(1);
  expect(result.liveRectDuringPanel?.slice(2)).toEqual([4,2]);
  expect(result.overlayBranch).toBe('compact');
  expect(result.overlayFrameHeight).toBe(2);
  expect(result.overlayItems).toBe(0);
  expect(result.valuesBorder).toEqual(result.staticBorder);
  expect(result.valuesHeaderPatch).toEqual(result.staticHeaderPatch);
  expect(result.valuesHeaderWhite).toBeGreaterThan(20);
  expect(result.informationBeforePanel).toBe(true);
  expect(result.informationPresentDuringPanel).toBe(false);
  expect(result.pendingAfterPanel).toBe(0);
  expect(result.animationPhase).toBe(2);
  expect(result.history).toMatchObject({
    branch:'compact',unitId:0,itemFrames:0,finalWait:8,objectSelector:7
  });
});

test('enemy phase clears status masks through the native 0x43C7D6 pass',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:45_000}
  ).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const enemy=port.state.units.find(
      (unit:any)=>unit.side==='enemy'&&!unit.hidden
    );
    const actorAddress=0x004b2c50+enemy.slot*0x24;
    enemy.equipmentSlots[2]={
      slot:2,itemId:76,byte1:0xff,byte2:0xff
    };
    enemy.actorFlags=0x1e;
    enemy.statusFlags=0x1e;
    port.state.memory.writeU8(actorAddress+0x0c,2);
    port.state.memory.writeU8(actorAddress+0x0d,0x1e);
    port.state.memory.writeU8(actorAddress+0x1e,0x1e);
    port.session.rng.state=1;
    port.session.dispatchNativeAiStatusMessages();
    return {
      statusFlags:enemy.statusFlags,
      nativeStatusFlags:port.state.memory.readU8(actorAddress+0x1e)
    };
  })).toEqual({statusFlags:0,nativeStatusFlags:0});
});

test('test arena routes every one of the 68 native strategies',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    ),
    {timeout:30_000}
  ).toBe(true);
  const rows=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    const actorBase=(unit:any)=>0x004b2c50+unit.slot*0x24;
    const reset=(unit:any)=>{
      unit.hidden=false;unit.hp=unit.maxHp;unit.mp=255;
      unit.acted=false;unit.actorFlags=0;unit.statusFlags=0;
      port.state.memory.writeU32(actorBase(unit)+0x10,unit.maxHp);
      port.state.memory.writeU32(actorBase(unit)+0x14,255);
      port.state.memory.writeU8(actorBase(unit)+0x0d,0);
      port.state.memory.writeU8(actorBase(unit)+0x1e,0);
    };
    const originalMeff=port.renderer.playMeffClip.bind(port.renderer);
    const originalDamage=port.renderer.showDamageText.bind(port.renderer);
    port.renderer.playMeffClip=async()=>true;
    port.renderer.showDamageText=async()=>{};
    const results:unknown[]=[];
    try{
      for(let effectId=0;effectId<68;effectId++){
        reset(owner);reset(enemy);
        port.session.cancelSelection();
        port.session.debugSelectSlot(owner.slot);
        const strategy=port.session.availableStrategies()
          .find((row:any)=>row.effectId===effectId);
        if(!strategy){
          results.push({effectId,began:false,reason:'missing strategy'});
          continue;
        }
        const target=strategy.relation===1?owner:enemy;
        const began=port.session.beginStrategySelection(effectId);
        let outcome:any;
        try{
          outcome=began
            ?await port.session.executeNativeStrategy(effectId,target.slot)
            :{supported:false,reason:'begin rejected'};
        }catch(error){
          outcome={supported:false,reason:String(error)};
        }
        results.push({
          effectId,began,supported:outcome.supported,
          reason:outcome.reason,
          ownerHp:owner.hp,ownerMp:owner.mp,
          targetHp:target.hp,targetMp:target.mp,
          unsupported:[...port.session.lastUnsupported]
        });
        port.session.cancelSelection();
      }
    }finally{
      port.renderer.playMeffClip=originalMeff;
      port.renderer.showDamageText=originalDamage;
    }
    return results;
  });
  expect(rows).toHaveLength(68);
  expect(rows.filter((row:any)=>
    row.reason==='Strategy is not learned'
    ||row.reason==='Native strategy controller boundary'
  )).toEqual([]);
  expect(rows.every((row:any)=>Array.isArray(row.unsupported)
    &&row.unsupported.length===0
  )).toBe(true);
});

test('battle popup growth and strategy scroll indexes follow native rows',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&debug=1&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    port.session.debugSelectSlot(player.slot);
    await port.renderer.focusCell(player.x,player.y);
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await page.mouse.click(point.x,point.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await page.evaluate(()=>{
    const list=document.querySelector<HTMLElement>('#strategy-list-rows')!;
    list.scrollTop=170;
    list.dispatchEvent(new Event('scroll'));
  });
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      bounds:port.renderer.nativeStrategyMenuBounds(),
      expected:port.session.availableStrategies()[10]?.name
    };
  })).toMatchObject({
    bounds:{scroll:10,firstVisibleRow:{name:'旋风'}},
    expected:'旋风'
  });
  await page.locator('#strategy-menu-cancel').click();
  await page.evaluate(()=>{
    (window as any).nativePort.session.debugSelectSlot(0);
  });
  await page.mouse.click(point.x,point.y);
  await page.locator('#action-menu button[data-command="1289"]').click();
  await expect(page.locator('#item-menu')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return renderer.itemMenuRows.every((row:any)=>
      !row.iconUrl||renderer.nativeItemIcons.has(row.iconUrl)
    );
  })).toBe(true);
  const captureItemControllerList=async(selected:boolean)=>{
    const image=await page.evaluate((isSelected:boolean)=>{
      const renderer=(window as any).nativePort.renderer;
      const rows=renderer.itemMenuRows;
      const previousRows=rows;
      const previousScroll=renderer.itemMenuScroll;
      const previousSelected=renderer.itemMenuSelectedRow;
      renderer.itemMenuRows=rows.slice(0,3).map(
        (row:any,index:number)=>({...row,stock:3-index})
      );
      renderer.itemMenuScroll=0;
      renderer.itemMenuSelectedRow=isSelected?0:undefined;
      renderer.draw();
      const bounds=renderer.nativeItemMenuBounds();
      const [borderX,borderY]=
        renderer.itemMenuTemplate.nativeClientOriginPixels;
      const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
      const client=document.createElement('canvas');
      client.width=241;client.height=105;
      client.getContext('2d')!.drawImage(
        canvas,bounds.x+borderX,bounds.y+borderY+3,241,105,
        0,0,241,105
      );
      const data=client.toDataURL();
      renderer.itemMenuRows=previousRows;
      renderer.itemMenuScroll=previousScroll;
      renderer.itemMenuSelectedRow=previousSelected;
      renderer.draw();
      return data;
    },selected);
    return image;
  };
  writeFileSync(
    'test-results/native-item-menu-list-normal-web.png',
    Buffer.from(
      (await captureItemControllerList(false)).split(',')[1]!,'base64'
    )
  );
  writeFileSync(
    'test-results/native-item-menu-list-selected-web.png',
    Buffer.from(
      (await captureItemControllerList(true)).split(',')[1]!,'base64'
    )
  );
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    for(const row of renderer.itemMenuRows??[])row.stock=1;
    renderer.draw();
  });
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const list=port.renderer.nativeItemMenuControlLayout().find(
      (control:any)=>control.controlId===1313
    );
    const element=document.querySelector<HTMLElement>('#item-list')!;
    const button=element.querySelector<HTMLElement>('button')!;
    return {
      layout:{left:list.left,top:list.top,width:list.width,height:list.height},
      css:{
        left:element.style.left,top:element.style.top,
        width:element.style.width,height:element.style.height
      },
      rowHeight:getComputedStyle(button).height
    };
  })).toEqual({
    layout:{left:5,top:24,width:237,height:289},
    css:{left:'5px',top:'24px',width:'237px',height:'289px'},
    rowHeight:'17px'
  });
  await page.screenshot({path:'test-results/native-item-menu-web.png'});
  await page.locator('#item-menu').screenshot({
    path:'test-results/native-item-menu-web-crop.png'
  });
  await page.keyboard.press('ArrowDown');
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort
    .renderer.nativeItemMenuSelectionState())).toEqual({selected:0});
  await expect(page.locator('#item-list button').first()).toBeFocused();
  await page.locator('#item-menu').screenshot({
    path:'test-results/native-item-menu-web-selected-crop.png'
  });
  expect(await page.evaluate(()=>{
    const list=document.querySelector<HTMLElement>('#item-list')!;
    const menu=document.querySelector<HTMLElement>('#item-menu')!;
    const last=list.querySelector<HTMLElement>('button:last-child')!;
    return {
      clientHeight:list.clientHeight,scrollHeight:list.scrollHeight,
      scrollTop:list.scrollTop,
      cancelWidth:document.querySelector<HTMLElement>(
        '#item-menu-cancel'
      )!.getBoundingClientRect().width,
      lastButtonOverflowsMenu:
        last.getBoundingClientRect().bottom>menu.getBoundingClientRect().bottom
    };
  })).toEqual({
    clientHeight:289,scrollHeight:289,scrollTop:0,cancelWidth:0,
    lastButtonOverflowsMenu:true
  });
  expect(await page.evaluate(()=>(window as any).nativePort
    .renderer.nativeItemMenuBounds())).toMatchObject({
      scroll:0,rowCount:17,
      firstVisibleRow:{name:'恢复用豆',stock:1}
    });
});

test('native application menus support keyboard and hover switching',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const roots=page.locator('.native-menu-root > button');
  await roots.first().focus();
  await page.keyboard.press('ArrowDown');
  const firstPopup=page.locator(
    '.native-menu-root[data-open="true"] .native-menu-popup'
  );
  await expect(firstPopup).toBeVisible();
  await expect(firstPopup.locator('button').first()).toBeFocused();
  await firstPopup.locator('button').first().hover();
  expect(await page.evaluate(()=>{
    const root=getComputedStyle(document.querySelector<HTMLElement>(
      '.native-menu-root[data-open="true"] > button'
    )!);
    const item=getComputedStyle(document.querySelector<HTMLElement>(
      '.native-menu-root[data-open="true"] .native-menu-popup button'
    )!);
    return {
      rootBackground:root.backgroundColor,rootShadow:root.boxShadow,
      itemBackground:item.backgroundColor,itemShadow:item.boxShadow
    };
  })).toEqual({
    rootBackground:'rgb(243, 243, 243)',rootShadow:'none',
    itemBackground:'rgb(240, 240, 240)',itemShadow:'none'
  });
  await page.keyboard.press('ArrowRight');
  await expect(page.locator(
    '.native-menu-root[data-open="true"] > button'
  )).toHaveText('\u529f\u80fd');
  await expect(page.locator(
    '.native-menu-root[data-open="true"] .native-menu-popup button'
  ).first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.native-menu-root[data-open="true"]')).toHaveCount(0);
  await roots.nth(1).click();
  await roots.nth(2).hover();
  await expect(page.locator(
    '.native-menu-root[data-open="true"] > button'
  )).toHaveText('\u60c5\u62a5');
  expect(await page.evaluate(()=>{
    const root=document.querySelector<HTMLElement>(
      '.native-menu-root[data-open="true"] > button'
    )!.getBoundingClientRect();
    const popup=document.querySelector<HTMLElement>(
      '.native-menu-root[data-open="true"] .native-menu-popup'
    )!.getBoundingClientRect();
    const item=document.querySelector<HTMLElement>(
      '.native-menu-root[data-open="true"] .native-menu-popup button'
    )!.getBoundingClientRect();
    return {
      root:{width:root.width,height:root.height},
      popupWidth:popup.width,
      item:{width:item.width,height:item.height}
    };
  })).toEqual({
    root:{width:38,height:19},
    popupWidth:170,
    item:{width:164,height:22}
  });
  await page.screenshot({path:'test-results/s00-app-menu.png'});
  await page.keyboard.press('Escape');
  await page.keyboard.press('F10');
  await expect(page.locator(
    '.native-menu-root[data-open="true"] > button'
  )).toHaveText('\u6587\u4ef6');
  await page.keyboard.press('Escape');
  await roots.nth(2).click();
  await page.locator(
    '.native-menu-root[data-open="true"] button[data-command="40073"]'
  ).click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
  )).toMatchObject({templateId:348,title:'\u7248\u672c\u60c5\u62a5'});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    const context=renderer.canvas.getContext('2d');
    const x=Math.trunc((metrics.width-315)/2)+250;
    const y=Math.trunc((metrics.height-146)/2)+70;
    return [...context.getImageData(x,y,1,1).data];
  // The runtime command 0x9C89 capture window-35-2.png in
  // analysis/live-startup-20261027-012952 is the live oracle here. Its
  // corresponding client pixel is white; #f0 came from the hidden-resource
  // modal capture, which uses the Windows default before the game installs
  // its runtime surfaces.
  })).toEqual([255,255,255,255]);
});

test('battle shell uses the native toolbar without debug chrome',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect(page).toHaveTitle('\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    'href','/assets/ui/native-confirm-137.png'
  );
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  await expect.poll(
    ()=>page.evaluate(()=>!Boolean((window as any).nativePort?.session?.inTransition)),
    {timeout:10_000}
  ).toBe(true);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSmallMapState()
  )).toMatchObject({
    visible:true,outsideMain:true,
    bounds:{width:126,height:144}
  });
  await expect(page.locator(
    '#native-small-map-window .native-small-map-icon'
  )).toHaveAttribute('src','/assets/ui/native-confirm-137.png');
  await expect(page.locator('#inspector')).toBeHidden();
  const displayBox=(await page.locator('#battle').boundingBox())!;
  const logicalSize=await page.evaluate(()=>({
    width:(window as any).nativePort.renderer.canvas.width,
    height:(window as any).nativePort.renderer.canvas.height
  }));
  expect(logicalSize.width).toBe(970);
  expect(logicalSize.height).toBe(834);
  expect(displayBox.width).toBe(logicalSize.width);
  expect(displayBox.height).toBe(logicalSize.height);
  const frameBox=(await page.locator('.native-window-frame').boundingBox())!;
  expect(frameBox.width).toBe(logicalSize.width+6);
  expect(frameBox.height).toBe(logicalSize.height+49);
  await expect(page.locator('.native-menu-root > button')).toHaveText([
    '\u6587\u4ef6','\u529f\u80fd','\u60c5\u62a5'
  ]);
  await expect(page.locator('.native-window-icon')).toHaveAttribute(
    'src','/assets/ui/native-confirm-137.png'
  );
  expect(await page.locator('.native-menu-root > button').evaluateAll(
    buttons=>buttons.map(button=>(button as HTMLButtonElement).disabled)
  )).toEqual([false,false,false]);
  await page.locator('.native-menu-root > button').first().click();
  await expect(page.locator(
    '.native-menu-root[data-open="true"] .native-menu-popup button'
  )).toHaveText(['\u8bfb\u53d6','\u4fdd\u5b58','\u7ed3\u675f\u6e38\u620f']);
  await page.locator('.native-window-titlebar').click();
  await expect(page.locator('.native-menu-root[data-open="true"]')).toHaveCount(0);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.setNativeApplicationMenuMode(0,false);
    const opening=renderer.nativeToolbarCommandEnabled(101);
    const endGame=renderer.nativeToolbarCommandEnabled(104);
    renderer.setNativeApplicationMenuMode(1,false);
    const turnCommands=[
      renderer.nativeToolbarCommandEnabled(108),
      renderer.nativeToolbarCommandEnabled(109),
      renderer.nativeToolbarCommandEnabled(110)
    ];
    renderer.setNativeApplicationMenuMode(1,true);
    return {opening,endGame,turnCommands};
  })).toEqual({
    opening:false,endGame:true,turnCommands:[false,false,false]
  });
  const maximize=page.locator(
    '.native-window-controls button[data-window-control="maximize"]'
  );
  const minimize=page.locator(
    '.native-window-controls button[data-window-control="minimize"]'
  );
  await maximize.click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  )).toMatchObject({width:640,height:440});
  await maximize.click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  )).toMatchObject({width:970,height:logicalSize.height});
  await minimize.click();
  await expect(page.locator('.battle-stage')).toBeHidden();
  await minimize.click();
  await expect(page.locator('.battle-stage')).toBeVisible();
  expect(await page.evaluate(()=>({
    map:(window as any).nativePort.renderer.hudMapName,
    turn:(window as any).nativePort.renderer.hudTurnName,
    state:(window as any).nativePort.renderer.nativeBattleHeaderState()
  }))).toMatchObject({
    map:'颍川之战',turn:expect.stringMatching(/^回合数 {4}1\/20$/)
  });
  expect(await page.evaluate(()=>{
    const canvas=(window as any).nativePort.renderer.canvas as HTMLCanvasElement;
    return [...canvas.getContext('2d')!.getImageData(40,38,1,1).data];
  })).toEqual([0,0,224,255]);
  const toolbar=await page.evaluate(()=>(
    window as any
  ).nativePort.renderer.toolbarImage?.naturalWidth??0);
  expect(toolbar).toBe(288);
  expect(await page.evaluate(()=>[
    15,46,77,108,147,178,209,240,279,310,341,372
  ].map(x=>(window as any).nativePort.renderer.toolbarCommandAt(x,10)))).toEqual([
    104,101,102,107,105,40147,40150,40151,109,106,108,110
  ]);
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  await page.mouse.move(
    canvasBox.x+15*canvasBox.width/logicalSize.width,
    canvasBox.y+10*canvasBox.height/logicalSize.height
  );
  await expect(page.locator('#battle')).toHaveAttribute(
    'title','\u7ed3\u675f\u6e38\u620f'
  );
  await page.mouse.move(
    canvasBox.x+canvasBox.width/2,
    canvasBox.y+canvasBox.height/2
  );
  await expect(page.locator('#battle')).not.toHaveAttribute('title');
  await page.mouse.click(
    canvasBox.x+341*canvasBox.width/logicalSize.width,
    canvasBox.y+10*canvasBox.height/logicalSize.height
  );
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSmallMapState()
  )).toMatchObject({
    visible:true,width:120,height:120,outsideMain:true,
    bounds:{width:126,height:144}
  });
  await page.screenshot({path:'test-results/s00-small-map.png'});
  await page.locator(
    '#native-small-map-window .native-small-map-caption button'
  ).click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSmallMapState().visible
  )).toBe(false);
  await page.screenshot({path:'test-results/s00-battle-shell.png'});
  await activateNativeTestActor(page,0);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.cancelSelection();
    port.session.currentSide='player';
    port.session.battleStarted=true;
    cao.hp=Math.max(1,cao.hp);
    cao.acted=false;
    port.session.debugSelectSlot(0);
    port.renderer.onTile(cao.x,cao.y);
  });
  await expect(page.locator('#action-menu')).toBeVisible();
  expect(await page.locator('#action-menu').boundingBox()).toMatchObject({
    width:89,height:122
  });
  const actionMenuState=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const metrics=renderer.nativeViewMetrics();
    const selected=(window as any).nativePort.session.selected;
    const gridX=selected.x*0x30-metrics.cameraX;
    const gridY=selected.y*0x30-metrics.cameraY;
    const expectedX=gridX<metrics.battlefieldWidth/2
      ?gridX+0x40:gridX-(bounds.width+0x10);
    const expectedY=Math.min(
      metrics.battlefieldHeight-bounds.height,
      gridY-Math.trunc((bounds.height-0x30)/2)
    );
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const framePixel=Array.from(context.getImageData(
      Math.round(bounds.x),Math.round(bounds.y),1,1
    ).data);
    const [borderX,borderY]=renderer.actionMenuTemplate.nativeClientOriginPixels;
    const [clientWidth,clientHeight]=
      renderer.actionMenuTemplate.nativeClientPixels;
    const clientPixel=(x:number,y:number)=>Array.from(context.getImageData(
      Math.round(bounds.x+borderX+x),
      Math.round(bounds.y+borderY+y),1,1
    ).data);
    const domEnabled=(command:number)=>!document.querySelector<HTMLButtonElement>(
      `#action-menu button[data-command="${command}"]`
    )!.disabled;
    return bounds&&{
      width:bounds.width,height:bounds.height,
      placementMatches:
        bounds.x===expectedX&&bounds.y===Math.max(0,expectedY),
      placementActual:{x:bounds.x,y:bounds.y},
      placementExpected:{x:expectedX,y:Math.max(0,expectedY)},
      framePixel,
      clientEdges:{
        top:clientPixel(20,0),
        left:clientPixel(0,20),
        bottom:clientPixel(20,clientHeight-1),
        right:clientPixel(clientWidth-1,20)
      },
      iconWidths:renderer.actionMenuIcons.map(
        (icon:HTMLImageElement)=>icon.naturalWidth
      ),
      controlsMatch:
        bounds.enabled[0x507]===domEnabled(0x507)
        &&bounds.enabled[0x508]===domEnabled(0x508)
        &&bounds.enabled[0x509]===domEnabled(0x509)
        &&bounds.enabled[0x50b]===domEnabled(0x50b),
      strategy:bounds.enabled[0x508],wait:bounds.enabled[0x50b]
    };
  });
  expect(actionMenuState.placementActual)
    .toEqual(actionMenuState.placementExpected);
  expect(actionMenuState).toMatchObject({
    width:89,height:122,placementMatches:true,
    framePixel:[227,227,227,255],
    clientEdges:{
      top:[255,255,255,255],left:[255,255,255,255],
      bottom:[105,105,105,255],right:[105,105,105,255]
    },
    iconWidths:[16,16,16,16],controlsMatch:true,strategy:true,wait:true
  });
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.actionMenuTemplate;
    const bounds=renderer.nativeActionMenuBounds();
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const context=renderer.canvas.getContext('2d')!;
    return [0x507,0x508,0x509,0x50b].map((id:number)=>{
      const [x,y,width,height]=template.controls.find(
        (control:any)=>control.id===id
      ).nativeRectPixels;
      const pixels=context.getImageData(
        bounds.x+borderX+x,bounds.y+borderY+y,width,height
      ).data;
      const points:number[][]=[];
      for(let row=0;row<height;row++){
        for(let column=0;column<width;column++){
          const offset=(row*width+column)*4;
          const red=pixels[offset]!,green=pixels[offset+1]!
            ,blue=pixels[offset+2]!;
          if(Math.max(red,green,blue)-Math.min(red,green,blue)>24){
            points.push([column,row]);
          }
        }
      }
      return {
        count:points.length,
        bounds:points.length?[
          Math.min(...points.map(point=>point[0]!)),
          Math.max(...points.map(point=>point[0]!)),
          Math.min(...points.map(point=>point[1]!)),
          Math.max(...points.map(point=>point[1]!))
        ]:[]
      };
    });
  })).toEqual([
    {count:0,bounds:[]},
    {count:70,bounds:[3,72,9,17]},
    {count:0,bounds:[]},
    {count:366,bounds:[3,79,2,17]}
  ]);
  expect(await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.actionMenuTemplate;
    const bounds=renderer.nativeActionMenuBounds();
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const context=renderer.canvas.getContext('2d')!;
    const hashes:string[]=[];
    for(const [iconIndex,id] of [0x507,0x508,0x509,0x50b].entries()){
      const [x,y]=template.controls.find(
        (control:any)=>control.id===id
      ).nativeRectPixels;
      const icon=renderer.actionMenuIcons[iconIndex] as HTMLImageElement;
      const maskCanvas=document.createElement('canvas');
      maskCanvas.width=16;maskCanvas.height=16;
      const maskContext=maskCanvas.getContext('2d')!;
      maskContext.drawImage(icon,0,0);
      const mask=maskContext.getImageData(0,0,16,16).data;
      const visible:number[]=[];
      for(let index=0;index<16*16;index++)if(mask[index*4+3])visible.push(index);
      for(const iconX of [3,64]){
        const pixels=context.getImageData(
          bounds.x+borderX+x+iconX,bounds.y+borderY+y+2,16,16
        ).data;
        const selected=new Uint8Array(visible.length*4);
        for(let index=0;index<visible.length;index++){
          const source=visible[index]!*4;
          selected.set(pixels.subarray(source,source+4),index*4);
        }
        const digest=await crypto.subtle.digest('SHA-256',selected);
        hashes.push([...new Uint8Array(digest)]
          .map(value=>value.toString(16).padStart(2,'0')).join(''));
      }
    }
    return hashes;
  })).toEqual([
    '0221d9097eb752b83d07f53191340582b1805c64aacf3af5bce466c57402a39a',
    '1db292e4d92f15cd5c9d9e366f314468052efe825448a47fd05b1ff6f6bd3f5a',
    '29d92c3ccd010e1d284bec8cb3e8bd0b49fad901c3963c85496b8cb955941a91',
    '29d92c3ccd010e1d284bec8cb3e8bd0b49fad901c3963c85496b8cb955941a91',
    'b4d33dedc1c86a0daa76e63910823eeab5b266c5265bcf39758ea47faae4f534',
    'b4d33dedc1c86a0daa76e63910823eeab5b266c5265bcf39758ea47faae4f534',
    '1638c92bebae8a5d9834080551a335ceafaf2f6e5973f3d18b5a1da652907a16',
    '1638c92bebae8a5d9834080551a335ceafaf2f6e5973f3d18b5a1da652907a16'
  ]);
  const actionLabelSpecs=[
    {id:0x507,label:'攻击',state:'disabled'},
    {id:0x508,label:'策略',state:'enabled'},
    {id:0x509,label:'道具',state:'disabled'},
    {id:0x50b,label:'待命',state:'enabled'}
  ].map(spec=>{
    const positions:number[][]=[];
    for(let index=0;index<2;index++){
      const occurrence=actionMenuGlyphData.occurrences.find(row=>
        row.state===spec.state&&row.label===spec.label&&row.index===index
      )!;
      const mask=Uint8Array.from(
        occurrence.maskHex.match(/../g)!.map(value=>parseInt(value,16))
      );
      for(let row=0;row<12;row++){
        for(let column=0;column<12;column++){
          if(mask[row*2+Math.trunc(column/8)]!
            &(1<<(7-column%8)))positions.push([
            28+index*12+column,4+row
          ]);
        }
      }
    }
    return {...spec,positions};
  });
  expect(await page.evaluate(async specs=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.actionMenuTemplate;
    const bounds=renderer.nativeActionMenuBounds();
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const context=renderer.canvas.getContext('2d')!;
    const hashes:string[]=[];
    for(const spec of specs){
      const [x,y,width,height]=template.controls.find(
        (control:any)=>control.id===spec.id
      ).nativeRectPixels;
      const pixels=context.getImageData(
        bounds.x+borderX+x,bounds.y+borderY+y,width,height
      ).data;
      const selected=new Uint8Array(spec.positions.length*4);
      for(let index=0;index<spec.positions.length;index++){
        const [column,row]=spec.positions[index]!;
        const source=(row*width+column)*4;
        selected.set(pixels.subarray(source,source+4),index*4);
      }
      const digest=await crypto.subtle.digest('SHA-256',selected);
      hashes.push([...new Uint8Array(digest)]
        .map(value=>value.toString(16).padStart(2,'0')).join(''));
    }
    return hashes;
  },actionLabelSpecs)).toEqual([
    '8ec190d4089495afcd531f14a0f456e063ac52d0e5741c0b24e7c93c804a152d',
    '9a5283577b2e98f8c2bc49a2c5499520fc2454afd3c574c8df5975c655648ae1',
    '8f064161f6bf77f95371f26b0aef9079e84ff317bd6f4f194831a1a94a818acc',
    '18db79e76140ad9adbdbe6942c1d9f717d790a97bc6b2c98c1f18fa97cfcfed6'
  ]);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const menu=document.querySelector<HTMLElement>('#action-menu')!
      .getBoundingClientRect();
    const metrics=renderer.nativeViewMetrics();
    return renderer.nativeActionMenuControlLayout().map((control:any)=>{
      const button=document.querySelector<HTMLElement>(
        `#action-menu button[data-command="${control.controlId}"]`
      )!.getBoundingClientRect();
      return {
        id:control.controlId,
        dx:button.left-menu.left-control.left*metrics.rect.width/metrics.width,
        dy:button.top-menu.top-control.top*metrics.rect.height/metrics.height
      };
    });
  })).toEqual([
    {id:2,dx:0,dy:0},{id:1287,dx:0,dy:0},{id:1288,dx:0,dy:0},
    {id:1289,dx:0,dy:0},{id:1291,dx:0,dy:0}
  ]);
  const actionClientImage=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const template=renderer.actionMenuTemplate;
    // Match the controlled resource-279 capture: Attack/Strategy/Wait enabled,
    // Item disabled. This is a drawing-oracle crop, not the session's current
    // campaign availability state.
    const placement=renderer.actionMenuPlacement;
    const previousEnabled={...placement.enabled};
    placement.enabled={0x507:false,0x508:true,0x509:true,0x50b:true};
    renderer.draw();
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const [width,height]=template.nativeClientPixels;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const client=document.createElement('canvas');
    client.width=width;
    client.height=height;
    client.getContext('2d')!.drawImage(
      canvas,bounds.x+borderX,bounds.y+borderY,width,height,
      0,0,width,height
    );
    const image=client.toDataURL();
    placement.enabled=previousEnabled;
    renderer.draw();
    return image;
  });
  writeFileSync(
    'test-results/native-action-menu-client-web.png',
    Buffer.from(actionClientImage.split(',')[1]!,'base64')
  );
  const actionPointerImages=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const template=renderer.actionMenuTemplate;
    const placement=renderer.actionMenuPlacement;
    const previousEnabled={...placement.enabled};
    placement.enabled={0x507:false,0x508:true,0x509:true,0x50b:true};
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const [width,height]=template.nativeClientPixels;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const capture=()=>{
      const client=document.createElement('canvas');
      client.width=width;client.height=height;
      client.getContext('2d')!.drawImage(
        canvas,bounds.x+borderX,bounds.y+borderY,width,height,
        0,0,width,height
      );
      return client.toDataURL();
    };
    const images:Record<string,string>={};
    renderer.setNativeActionMenuPointer();
    for(const controlId of [2,1287,1288,1289,1291]){
      renderer.setNativeActionMenuPointer(controlId,false);
      images[`hover-${controlId}`]=capture();
      renderer.setNativeActionMenuPointer(controlId,true);
      images[`pressed-${controlId}`]=capture();
    }
    renderer.setNativeActionMenuPointer();
    placement.enabled=previousEnabled;
    renderer.draw();
    return images;
  });
  for(const [state,image] of Object.entries(actionPointerImages)){
    writeFileSync(
      `test-results/native-action-menu-client-${state}-web.png`,
      Buffer.from(image.split(',')[1]!,'base64')
    );
  }
  const actionItemDisabledImage=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const template=renderer.actionMenuTemplate;
    const placement=renderer.actionMenuPlacement;
    const previousEnabled={...placement.enabled};
    placement.enabled={0x507:true,0x508:true,0x509:false,0x50b:true};
    renderer.setNativeActionMenuPointer();
    renderer.draw();
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const [width,height]=template.nativeClientPixels;
    const client=document.createElement('canvas');
    client.width=width;client.height=height;
    client.getContext('2d')!.drawImage(
      document.querySelector<HTMLCanvasElement>('#battle')!,
      bounds.x+borderX,bounds.y+borderY,width,height,
      0,0,width,height
    );
    const image=client.toDataURL();
    placement.enabled=previousEnabled;
    renderer.draw();
    return image;
  });
  writeFileSync(
    'test-results/native-action-menu-client-item-disabled-web.png',
    Buffer.from(actionItemDisabledImage.split(',')[1]!,'base64')
  );
  await page.screenshot({path:'test-results/s00-action-menu.png'});
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  const strategyMenuOrigin=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const menu=document.querySelector<HTMLElement>('#strategy-menu')!
      .getBoundingClientRect();
    const metrics=port.renderer.nativeViewMetrics();
    const bounds=port.renderer.nativeStrategyMenuBounds();
    return {
      x:menu.left-(metrics.rect.left+bounds.x*metrics.rect.width/metrics.width),
      y:menu.top-(metrics.rect.top+bounds.y*metrics.rect.height/metrics.height)
    };
  });
  expect(strategyMenuOrigin.x).toBeCloseTo(0,0);
  expect(strategyMenuOrigin.y).toBeCloseTo(0,0);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const metrics=port.renderer.nativeViewMetrics();
    const menu=document.querySelector<HTMLElement>('#strategy-menu')!
      .getBoundingClientRect();
    return port.renderer.nativeStrategyMenuControlLayout()
      .filter((control:any)=>control.controlId===1313||control.controlId===2)
      .map((control:any)=>{
        const element=document.querySelector<HTMLElement>(
          `#strategy-menu [data-native-control="${control.controlId}"]`
        )!.getBoundingClientRect();
        return {
          id:control.controlId,
          dx:element.left-menu.left-control.left*metrics.rect.width/metrics.width,
          dy:element.top-menu.top-control.top*metrics.rect.height/metrics.height
        };
      });
  })).toEqual([{id:2,dx:0,dy:0},{id:1313,dx:0,dy:0}]);
  const strategyMenuState=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const bounds=renderer.nativeStrategyMenuBounds();
    return {
      bounds,
      iconUrl:new URL(
        renderer.strategyIcons.get(bounds.firstRow.iconIndex).src
      ).pathname,
      largeIconUrl:new URL(
        renderer.strategyLargeIcons.get(bounds.firstRow.iconIndex).src
      ).pathname,
      name:port.session.selected?.name,
      mp:port.session.selected?.mp,
      geometry:renderer.nativeStrategyPopupGeometry(
        port.session.selected?.x??0,port.session.selected?.y??0
      ),
      camera:{x:renderer.cameraX,y:renderer.cameraY}
    };
  });
  expect(strategyMenuState.bounds.x)
    .toBe(actionMenuState.placementActual.x);
  const menuGeometry=strategyMenuState.geometry;
  const expectedStrategyY=Math.max(0,Math.min(
    menuGeometry.view.height-strategyMenuState.bounds.height,
    menuGeometry.view.originY
      +(menuGeometry.actor.y-Math.trunc(menuGeometry.view.cameraY/0x30))*0x30
      -Math.trunc((strategyMenuState.bounds.height-0x30)/2)
  ));
  expect(strategyMenuState.bounds.y).toBe(expectedStrategyY);
  expect(strategyMenuState.bounds).toMatchObject({
    width:248,height:158,rowCount:1,mp:30,
    columns:['策略名　','效果','MP'],
    columnWidths:[106,92,37],
    firstRow:{name:'旋风',effectText:'攻击(风)',cost:6}
  });
  expect(strategyMenuState.iconUrl)
    .toBe('/assets/ui/dll/mgcicon/0004.png');
  expect(strategyMenuState.largeIconUrl)
    .toBe('/assets/ui/dll/mgcicon/0005.png');
  expect(strategyMenuState.bounds.unitName).toBe(strategyMenuState.name);
  expect(strategyMenuState.mp).toBe(30);
  await expect(page.locator('#action-menu')).toBeHidden();
  expect(await page.locator('#strategy-menu').boundingBox()).toMatchObject({
    width:248,height:158
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyMenuBounds()
  )).toMatchObject({width:248,height:158});
  const strategyClientImage=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.session.selected;
    unit.mp=33;
    port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x14,33);
    port.renderer.strategyMenuMp=33;
    port.renderer.draw();
    const bounds=port.renderer.nativeStrategyMenuBounds();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const client=document.createElement('canvas');
    client.width=bounds.width-6;
    client.height=bounds.height-6;
    client.getContext('2d')!.drawImage(
      canvas,bounds.x+3,bounds.y+3,client.width,client.height,
      0,0,client.width,client.height
    );
    return {mp:bounds.mp,trace:[...port.renderer.strategyMpTrace],
      image:client.toDataURL()};
  });
  expect(strategyClientImage.mp).toBe(33);
  expect(strategyClientImage.trace.length).toBeGreaterThan(0);
  expect(strategyClientImage.trace.every(
    (text:string)=>text.replace(/\s+/g,'')==='33/33'
  )).toBe(true);
  await page.screenshot({path:'test-results/s00-strategy-menu.png'});
  writeFileSync(
    'test-results/native-strategy-menu-client-web.png',
    Buffer.from(strategyClientImage.image.split(',')[1]!,'base64')
  );
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const bounds=port.renderer.nativeStrategyMenuBounds();
    const context=document.querySelector<HTMLCanvasElement>(
      '#battle'
    )!.getContext('2d')!;
    const pixel=(x:number,y:number)=>[...context.getImageData(
      bounds.x+3+x,bounds.y+3+y,1,1
    ).data];
    return {
      clientTopLeft:pixel(0,0),clientTopRight:pixel(241,0),
      mpTopLeft:pixel(75,3),mpTopRight:pixel(160,3),
      mpBottomLeft:pixel(75,14)
    };
  })).toEqual({
    clientTopLeft:[255,255,255,255],clientTopRight:[255,255,255,255],
    mpTopLeft:[160,160,160,255],mpTopRight:[255,255,255,255],
    mpBottomLeft:[255,255,255,255]
  });
  await page.locator('#strategy-menu-cancel').click();
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.debugSelectSlot(0);
    document.querySelector<HTMLButtonElement>('#unit-info')!.click();
  });
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await page.locator('#unit-info-dialog').boundingBox()).toMatchObject({
    width:285,height:340
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()
  )).toMatchObject({width:285,height:340,tab:0});
  expect(await page.evaluate(()=>{
    const view=(window as any).nativePort.renderer.unitInfoView;
    return {money:view.money,moneyVisible:view.moneyVisible};
  })).toEqual({money:10000,moneyVisible:true});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.unitInfoTemplate;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const context=renderer.canvas.getContext('2d');
    const pixel=(px:number,py:number)=>
      [...context.getImageData(px,py,1,1).data];
    return {
      caption:pixel(x+5,y+5),
      frame:pixel(x+1,y+borderY+10),
      client:pixel(x+borderX+3,y+borderY+3)
    };
  })).toEqual({
    caption:[243,243,243,255],
    frame:[0,0,0,255],
    client:[255,255,255,255]
  });
  await page.screenshot({path:'test-results/s00-unit-info.png'});
});

test('opening the native roster dialog does not reorder battle state',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.units.reverse();
    const before=port.state.units.map((unit:any)=>unit.slot);
    port.renderer.onCommand(40147);
    const after=port.state.units.map((unit:any)=>unit.slot);
    return {before,after};
  });
  expect(result.after).toEqual(result.before);
});

test('native small-map drag moves the battlefield camera through 0x460CB1/460EC2/461157',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1920,height:1080});
  await page.goto('/?scenario=6&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const map=page.locator('#native-small-map-window canvas');
  await expect(map).toBeVisible();
  const synced=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.cameraX=48;renderer.cameraY=24;
    renderer.syncNativeBattlefieldCameraFields();
    const memory=(window as any).nativePort.state.memory;
    return{
      camera:{x:renderer.cameraX,y:renderer.cameraY},
      viewport:{...renderer.smallMapViewport},
      cpanes:[0x50c,0x510,0x514,0x518].map(
        offset=>memory.readU32(0x004b3d08+offset)
      )
    };
  });
  expect(synced.cpanes).toEqual([
    synced.viewport.left,synced.viewport.top,
    synced.viewport.right,synced.viewport.bottom
  ]);
  const before=await page.evaluate(()=>({
    x:(window as any).nativePort.renderer.cameraX,
    y:(window as any).nativePort.renderer.cameraY
  }));
  const box=(await map.boundingBox())!;
  const startX=box.x+box.width/2;
  const startY=box.y+box.height/2;
  await page.mouse.move(startX,startY);
  await page.mouse.down();
  expect(await page.evaluate(()=>({
    dragging:(window as any).nativePort.renderer.smallMapDragging,
    active:new DataView(
      (window as any).nativePort.renderer.smallMapDragState.bytes.buffer
    ).getInt32(0,true)
  }))).toEqual({dragging:true,active:1});
  await page.mouse.move(startX+box.width/8,startY+box.height/12,{steps:3});
  const during=await page.evaluate(()=>({
    x:(window as any).nativePort.renderer.cameraX,
    y:(window as any).nativePort.renderer.cameraY,
    dragging:(window as any).nativePort.renderer.smallMapDragging,
    selection:(window as any).nativePort.renderer.smallMapDragSelection
  }));
  expect({x:during.x,y:during.y}).toEqual(before);
  expect(during.selection.left).toBeGreaterThan(0);
  expect(during.selection.top).toBeGreaterThan(0);
  await page.mouse.up();
  const after=await page.evaluate(()=>({
    x:(window as any).nativePort.renderer.cameraX,
    y:(window as any).nativePort.renderer.cameraY,
    dragging:(window as any).nativePort.renderer.smallMapDragging,
    selection:(window as any).nativePort.renderer.smallMapDragSelection
  }));
  expect(after.x).toBeGreaterThan(before.x);
  expect(after.y).toBeGreaterThan(before.y);
  expect(after.dragging).toBe(false);
  expect(after.selection).toBeUndefined();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSmallMapState().visible
  )).toBe(false);
  expect(errors).toEqual([]);
});

test('native mouse input separates hover, left press and right cancel',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await page.bringToFront();
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.cancelSelection();
    port.session.currentSide='player';
    port.session.battleStarted=true;
    cao.hidden=false;cao.hp=Math.max(1,cao.hp);cao.acted=false;
    cao.x=7;cao.y=0;
    cao.attackMode=1;
    port.state.memory.writeU8(0x004b2c50+cao.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+cao.slot*0x24+0x0e,1);
    port.state.memory.writeU8(0x004b2c50+cao.slot*0x24+6,cao.x);
    port.state.memory.writeU8(0x004b2c50+cao.slot*0x24+7,cao.y);
    port.state.occupancy[cao.y*port.state.width+cao.x]=cao.slot;
    port.session.debugSelectSlot(0);
    port.renderer.onTile(cao.x,cao.y);
  });
  const strategyButton=page.locator('#action-menu button[data-command="1288"]');
  await expect(strategyButton).toBeVisible();
  await strategyButton.hover();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.actionMenuPointer
  )).toEqual({controlId:0x508,pressed:false});

  await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    (window as any).__mouseSounds=[];
    session.playUiSelectionSound=()=>{
      (window as any).__mouseSounds.push('select');
    };
    session.playUiCancelSound=()=>{
      (window as any).__mouseSounds.push('cancel');
    };
  });
  await strategyButton.click({button:'right'});
  await expect(page.locator('#action-menu')).toBeHidden();
  expect(await page.evaluate(()=>({
    selected:Boolean((window as any).nativePort.session.selected),
    sounds:(window as any).__mouseSounds,
    actionResult:(window as any).nativePort.debug.actionMenuFrame.bytes[0x28]
  }))).toEqual({selected:false,sounds:['cancel'],actionResult:0xff});
  await page.evaluate(()=>{(window as any).__mouseSounds=[];});

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.debugSelectSlot(0);
    port.renderer.onTile(cao.x,cao.y);
  });
  await expect(strategyButton).toBeVisible();
  const strategyBox=(await strategyButton.boundingBox())!;
  await page.mouse.move(
    strategyBox.x+strategyBox.width/2,
    strategyBox.y+strategyBox.height/2
  );
  await page.mouse.down({button:'left'});
  expect(await page.evaluate(()=>({
    pointer:(window as any).nativePort.renderer.actionMenuPointer,
    sounds:(window as any).__mouseSounds
  }))).toEqual({
    pointer:{controlId:0x508,pressed:true},
    sounds:['select']
  });
  await page.mouse.up({button:'left'});
  await expect(page.locator('#strategy-menu')).toBeVisible();
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.strategyMenuTemplate;
    const layout=renderer.strategyMenuLayout;
    const bounds=renderer.nativeStrategyMenuBounds();
    const list=template.controls.find((control:any)=>control.id===1313)
      .nativeRectPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const x=layout.window.x+borderX+list[0]+list[2]-30;
    const firstY=layout.window.y+borderY+list[1]+16+2;
    const first=bounds.firstVisibleRow;
    return {
      available:Boolean(first?.supported&&first.cost<=bounds.mp),
      rowCount:bounds.rowCount,
      selectedRow:bounds.selectedRow,
      selectedPixel:[...context.getImageData(x,firstY,1,1).data]
    };
  })).toEqual({
    available:true,
    rowCount:1,
    selectedRow:-1,
    selectedPixel:[244,244,244,255]
  });
  await page.keyboard.press('ArrowDown');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyMenuBounds()
      ?.selectedRow
  )).toBe(0);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.strategyMenuTemplate;
    const layout=renderer.strategyMenuLayout;
    const list=template.controls.find((control:any)=>control.id===1313)
      .nativeRectPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=layout.window.x+borderX+list[0]+list[2]-30;
    const firstY=layout.window.y+borderY+list[1]+16+2;
    return [...document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!.getImageData(x,firstY,1,1).data];
  })).toEqual([17,104,157,255]);
  await page.screenshot({path:'test-results/s00-strategy-row-colors.png'});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.strategyMenuTemplate;
    const layout=renderer.strategyMenuLayout;
    const list=template.controls.find((control:any)=>control.id===1313)
      .nativeRectPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    renderer.strategyMenuMp=0;
    renderer.draw();
    const x=layout.window.x+borderX+list[0]+list[2]-30;
    const firstY=layout.window.y+borderY+list[1]+16+2;
    return [...document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!.getImageData(x,firstY,1,1).data];
  })).toEqual([226,226,226,255]);
  await page.screenshot({path:'test-results/s00-strategy-row-unavailable.png'});
  await page.locator('#strategy-menu-cancel').click();
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="2"]').click();
  await expect(page.locator('#action-menu')).toBeHidden();

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    port.state.memory.writeU8(0x004b2c50+cao.slot*0x24+0x0c,2);
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.renderer.draw();
  });
  const unitPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    return port.renderer.tileClientPoint(cao.x,cao.y);
  });
  const emptyPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const rect=canvas.getBoundingClientRect();
    const occupied=new Set(port.state.units
      .filter((unit:any)=>!unit.hidden&&unit.hp>0)
      .map((unit:any)=>`${unit.x},${unit.y}`));
    for(const [dx,dy] of [[2,0],[0,2],[-2,0],[0,-2],[3,0],[0,3]]){
      const x=cao.x+dx,y=cao.y+dy;
      if(x<0||y<0||x>=port.state.width||y>=port.state.height)continue;
      if(occupied.has(`${x},${y}`))continue;
      const point=port.renderer.tileClientPoint(x,y);
      if(
        point.x>=rect.left&&point.x<rect.right
        &&point.y>=rect.top&&point.y<rect.bottom
        &&document.elementFromPoint(point.x,point.y)===canvas
      )return point;
    }
    throw new Error('No empty hover cell');
  });
  const baseHoverImage=await page.evaluate(()=>
    document.querySelector<HTMLCanvasElement>('#battle')!.toDataURL()
  );
  await page.mouse.move(emptyPoint.x,emptyPoint.y);
  expect(await page.evaluate(()=>({
    unit:(window as any).nativePort.renderer.hoveredUnit?.slot,
    label:(window as any).nativePort.renderer.nativeHoveredTerrain(),
    cursor:document.querySelector<HTMLElement>('.native-window-frame')!
      .style.getPropertyValue('--native-cursor')
  }))).toEqual({
    unit:undefined,label:undefined,
    cursor:expect.stringContaining('cursor-007b.png')
  });
  expect(await page.evaluate(()=>
    document.querySelector<HTMLElement>('.native-window-frame')!
      .style.getPropertyValue('--native-cursor')
  )).toContain('cursor-007b.png');
  await expect.poll(()=>page.evaluate(()=>
    document.querySelector<HTMLCanvasElement>('#battle')!.toDataURL()
  )).not.toBe(baseHoverImage);
  const currentUnitPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    return port.renderer.tileClientPoint(cao.x,cao.y);
  });
  await page.mouse.move(currentUnitPoint.x,currentUnitPoint.y);
  expect(await page.evaluate(()=>
    document.querySelector<HTMLElement>('.native-window-frame')!
      .style.getPropertyValue('--native-cursor')
  )).toContain('cursor-007b.png');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.hoveredUnit?.slot
  )).toBe(0);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      selected:port.session.selected?.slot,
      actionMode:port.session.actionMode,
      actionMenuReady:port.session.actionMenuReady,
      reach:port.session.reach===undefined
    };
  })).toEqual({
    selected:undefined,actionMode:undefined,
    actionMenuReady:false,reach:true
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  const hoveredUnit=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      hovered:port.renderer.nativeHoveredTerrain(),
      markerPointer:port.renderer.nativeCampaignEffectSelectionState()
        .markerPointer,
      unitName:port.state.units.find((unit:any)=>unit.slot===0).name
    };
  });
  expect(hoveredUnit.hovered).toMatchObject({
    slot:0,
    x:expect.any(Number),
    y:expect.any(Number),
    terrain:expect.any(Number),
    renderIndex:expect.any(Number),
    name:hoveredUnit.unitName,
    tooltip:{visible:true,text:hoveredUnit.unitName}
  });
  expect(hoveredUnit.markerPointer).toBe(0x004a1b68+0x37);
  const commonWord=await page.evaluate(()=>
    (window as any).nativePort.state.memory.readU16(0x004b0772)
  );
  await page.evaluate(()=>
    (window as any).nativePort.state.memory.writeU16(0x004b0772,0)
  );
  await page.mouse.move(currentUnitPoint.x+1,currentUnitPoint.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nameTooltipState.visible
  ))).toBe(false);
  await page.evaluate(value=>
    (window as any).nativePort.state.memory.writeU16(0x004b0772,value),
  commonWord);
  await page.mouse.move(currentUnitPoint.x,currentUnitPoint.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nameTooltipState.visible
  ))).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    const metrics=port.renderer.nativeViewMetrics();
    const cursor=port.renderer.nativeBattlefieldCursorCell();
    const expected={
      x:cao.x-Math.trunc(metrics.cameraX/48),
      y:cao.y-Math.trunc(metrics.cameraY/48)
    };
    return {
      cursor,expected,
      matches:cursor.x===expected.x&&cursor.y===expected.y
    };
  })).toEqual({
    cursor:{x:expect.any(Number),y:expect.any(Number)},
    expected:{x:expect.any(Number),y:expect.any(Number)},
    matches:true
  });
  await page.locator(
    '.native-window-controls button[data-window-control="maximize"]'
  ).click();
  await page.locator(
    '.native-window-controls button[data-window-control="maximize"]'
  ).click();
  await page.mouse.move(unitPoint.x,unitPoint.y);
  expect(await page.evaluate(()=>
    document.querySelector<HTMLElement>('.native-window-frame')!
      .style.getPropertyValue('--native-cursor')
  )).toContain('cursor-007b.png');
  await page.mouse.click(unitPoint.x,unitPoint.y,{button:'right'});
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  await page.mouse.move(unitPoint.x+2,unitPoint.y+2);
  expect(await page.evaluate(()=>
    document.querySelector<HTMLElement>('.native-window-frame')!
      .style.getPropertyValue('--native-cursor')
  )).toBe('default');
});

test('native action menu controls realign after viewport resize',async({page})=>{
  test.setTimeout(60_000);
  await page.setViewportSize({width:1600,height:1000});
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.acted=false;unit.hidden=false;
    port.session.debugSelectSlot(unit.slot);
    port.renderer.onTile(unit.x,unit.y);
  });
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.setViewportSize({width:1000,height:560});
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const metrics=renderer.nativeViewMetrics();
    const scaleX=metrics.rect.width/metrics.width;
    const scaleY=metrics.rect.height/metrics.height;
    const bounds=renderer.nativeActionMenuBounds();
    const menu=document.querySelector<HTMLElement>('#action-menu')!
      .getBoundingClientRect();
    let maximum=Math.max(
      Math.abs(menu.left-(metrics.rect.left+bounds.x*scaleX)),
      Math.abs(menu.top-(metrics.rect.top+bounds.y*scaleY)),
      Math.abs(menu.width-bounds.width*scaleX),
      Math.abs(menu.height-bounds.height*scaleY)
    );
    for(const control of renderer.nativeActionMenuControlLayout()){
      const button=document.querySelector<HTMLElement>(
        `#action-menu button[data-command="${control.controlId}"]`
      );
      if(!button)continue;
      const rect=button.getBoundingClientRect();
      const delta=Math.max(
        Math.abs(rect.left-(menu.left+control.left*scaleX)),
        Math.abs(rect.top-(menu.top+control.top*scaleY)),
        Math.abs(rect.width-control.width*scaleX),
        Math.abs(rect.height-control.height*scaleY)
      );
      maximum=Math.max(maximum,delta);
    }
    return maximum;
  }),{timeout:5_000}).toBeLessThanOrEqual(1);
});

test('native strategy menu controls realign after viewport resize',async({page})=>{
  test.setTimeout(60_000);
  await page.setViewportSize({width:1600,height:1000});
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.acted=false;unit.hidden=false;
    port.session.debugSelectSlot(unit.slot);
    port.renderer.onTile(unit.x,unit.y);
  });
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await page.setViewportSize({width:1000,height:560});
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const metrics=renderer.nativeViewMetrics();
    const scaleX=metrics.rect.width/metrics.width;
    const scaleY=metrics.rect.height/metrics.height;
    const menu=document.querySelector<HTMLElement>('#strategy-menu')!
      .getBoundingClientRect();
    const layout=renderer.nativeStrategyMenuBounds();
    let maximum=Math.max(
      Math.abs(menu.left-(metrics.rect.left+layout.x*scaleX)),
      Math.abs(menu.top-(metrics.rect.top+layout.y*scaleY)),
      Math.abs(menu.width-layout.width*scaleX),
      Math.abs(menu.height-layout.height*scaleY)
    );
    for(const control of renderer.nativeStrategyMenuControlLayout()){
      const element=document.querySelector<HTMLElement>(
        `#strategy-menu [data-native-control="${control.controlId}"]`
      );
      if(!element)continue;
      const rect=element.getBoundingClientRect();
      maximum=Math.max(
        maximum,
        Math.abs(rect.left-(menu.left+control.left*scaleX)),
        Math.abs(rect.top-(menu.top+control.top*scaleY))
      );
    }
    return maximum;
  }),{timeout:5_000}).toBeLessThanOrEqual(1);
});

test('non-actor battle text keeps the captured native panel layout',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const layout=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,0);
    renderer.autoAdvanceNativeBattleText=true;
    await renderer.showNativeBattleText(unit,'non actor');
    return renderer.battleTextPanelLayout;
  });
  expect(layout).toMatchObject({
    isActor:false,captureX:0x30,captureY:0x40,orientation:0
  });
});

test('battle text routes unit-id sentinels through the 0x42D5F1 free-text panel',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,2);
    renderer.unitId=()=>0xffff;
    renderer.autoAdvanceNativeBattleText=true;
    renderer.battleTextPaneFlag=0;
    renderer.battleTextLastRecord=7;
    await renderer.showNativeBattleText(unit,'sentinel');
    const firstPane=renderer.battleTextPaneFlag;
    const firstRecord=renderer.battleTextLastRecord;
    await renderer.showNativeBattleText(unit,'sentinel again');
    return {
      layout:renderer.battleTextPanelLayout,
      firstPane,firstRecord,
      secondPane:renderer.battleTextPaneFlag,
      secondRecord:renderer.battleTextLastRecord
    };
  });
  expect(result.layout).toMatchObject({
    isActor:false,width:0x150,height:0x90
  });
  expect({
    firstPane:result.firstPane,firstRecord:result.firstRecord,
    secondPane:result.secondPane,secondRecord:result.secondRecord
  }).toEqual({firstPane:1,firstRecord:0,secondPane:1,secondRecord:0});
});

test('active-record battle text uses the non-mode-three 0x42D5F1 panel',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const layouts=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004ac63c,2);
    const character=0x004a1b68+unit.unitId*0x48;
    const key=port.state.memory.readU16(character);
    const effect=renderer.nativeBattleEffectTable[0].bytes;
    effect.fill(0);
    effect[0x29]=0x80;
    effect[0x3a]=key&255;effect[0x3b]=key>>>8;
    effect[0x1e]=100;effect[0x1f]=0;
    effect[0x20]=200;effect[0x21]=0;
    effect[0x2e]=0;
    const traceStart=renderer.nativeMarkEffectDrawHistory().length;
    renderer.autoAdvanceNativeBattleText=true;
    renderer.battleTextPaneFlag=1;
    renderer.battleTextLastRecord=0;
    await renderer.showNativeBattleText(unit,'active record');
    const typeOne={...renderer.battleTextPanelLayout};
    effect[0x2e]=2;
    renderer.battleTextPaneFlag=1;
    renderer.battleTextLastRecord=0;
    await renderer.showNativeBattleText(unit,'active record type three');
    const other={...renderer.battleTextPanelLayout};
    return {
      typeOne,other,
      draws:renderer.nativeMarkEffectDrawHistory().slice(traceStart)
    };
  });
  expect(layouts.typeOne).toMatchObject({
    isActor:true,width:0x1b0,height:0x60,
    effectType:1,effectX:100,effectY:200,effectResourceOffset:0x840
  });
  expect(layouts.other).toMatchObject({
    isActor:true,width:0x1b0,height:0x60,
    effectType:3,effectX:100,effectY:200,effectResourceOffset:0xa80
  });
  expect(layouts.draws).toEqual([
    {effectType:1,resourceOffset:0x840,x:140,y:184,width:24,height:24},
    {effectType:3,resourceOffset:0xa80,x:84,y:184,width:24,height:24}
  ]);
});

test('0x42D5F1 left and right panes use their distinct portrait masks',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const layouts=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const render=(paneFlag:number)=>{
      renderer.dialoguePaneFlag=paneFlag;
      renderer.dialogueUnitId=7;
      renderer.showNativeDialogueLine('',`pane ${paneFlag}`,7);
      return{...renderer.dialoguePanelLayout};
    };
    return{left:render(1),right:render(0)};
  });
  expect(layouts.left).toMatchObject({
    activeCharacter:true,horizontal:0x50,
    portraitX:layouts.left.panelX+0x08,
    pointerX:layouts.left.panelX+0x50
  });
  expect(layouts.right).toMatchObject({
    activeCharacter:true,horizontal:0,
    portraitX:layouts.right.panelX+0x168,
    pointerX:layouts.right.panelX+0x150
  });
});

test('native battle text uses the 0x42CB6D panel and portrait layout',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    void renderer.showNativeBattleText(unit,'唔唔唔……！');
    const state=renderer.nativeBattleTextState();
    const layout=state.layout;
    const context=renderer.canvas.getContext('2d');
    const image=context.getImageData(
      layout.panelX,layout.panelY,layout.width,layout.height
    ).data;
    const pixel=(x:number,y:number)=>
      Array.from(context.getImageData(x,y,1,1).data);
    const colors=new Set<string>();
    let whitePixels=0;
    let blackPixels=0;
    let blueNamePixels=0;
    for(let offset=0;offset<image.length;offset+=4){
      const red=image[offset]!;
      const green=image[offset+1]!;
      const blue=image[offset+2]!;
      colors.add(`${red},${green},${blue}`);
      if(red===240&&green===240&&blue===240)whitePixels++;
      if(red===0&&green===0&&blue===0)blackPixels++;
      if(red===0&&green===0&&blue===240)blueNamePixels++;
    }
    return{
      state,uniqueColors:colors.size,
      whitePixels,blackPixels,blueNamePixels,
      toolbarOpen:renderer.nativeToolbarCommandEnabled(101),
      toolbarClose:renderer.nativeToolbarCommandEnabled(104),
      topEdge:pixel(layout.panelX,layout.panelY-1),
      bottomEdges:[0,1,2].map(edge=>
        pixel(layout.panelX+edge,layout.panelY+layout.height+edge)
      ),
      rightEdges:[0,1,2].map(edge=>
        pixel(layout.panelX+layout.width+edge,layout.panelY+edge)
      )
    };
  });
  expect(result.state).toMatchObject({
    unitId:0,text:'唔唔唔……！',
    layout:{
      isActor:true,width:432,height:96,
      portraitIndex:expect.any(Number),
      captureX:expect.any(Number),captureY:expect.any(Number)
    }
  });
  expect(result.uniqueColors).toBeGreaterThan(1);
  expect(result.whitePixels).toBeGreaterThan(17_000);
  expect(result.blackPixels).toBeGreaterThan(20);
  expect(result.blueNamePixels).toBeGreaterThan(20);
  expect(result.toolbarOpen).toBe(false);
  expect(result.toolbarClose).toBe(true);
  expect(result.topEdge).toEqual([240,240,192,255]);
  expect(result.bottomEdges).toEqual([
    [144,144,96,255],[112,96,64,255],[80,64,32,255]
  ]);
  expect(result.rightEdges).toEqual(result.bottomEdges);
});

test('damage panel completion consumes native cursor and unit-info transients',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    if(!unit)throw new Error('Expected arena slot zero');
    const view=renderer.nativeBattlefieldRangeViewBytes();
    view[0x54]=3;view[0x55]=4;view[0x50]=1;
    const offset=0x004b2c50+unit.slot*0x24
      -port.state.memory.base;
    renderer.paintDefaultNativeBattleUnitInformation({
      bytes:port.state.memory.bytes.subarray(offset,offset+0x24)
    });
    const before={
      cursor:[view[0x54],view[0x55]],
      pending:view[0x50],
      unitInfo:Boolean(renderer.nativeBattleUnitInformationState())
    };
    await renderer.showDamageText(
      unit,1,0,unit.hp,unit.mp,4
    );
    return{
      before,
      after:{
        cursor:[view[0x54],view[0x55]],
        pending:view[0x50],
        unitInfo:Boolean(renderer.nativeBattleUnitInformationState())
      }
    };
  });
  expect(result.before.unitInfo).toBe(true);
  expect(result.after).toEqual({
    cursor:[0xff,0xff],
    pending:0,
    unitInfo:false
  });
});

test('native battle text matches the captured GDI text-cell origin',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.unitId===211);
    unit.x=9;unit.y=12;
    renderer.cameraX=0;renderer.cameraY=0;
    renderer.battleTextPaneFlag=1;
    renderer.battleTextLastRecord=undefined;
    void renderer.showNativeBattleText(unit,'喔喔喔……！');
    const paneLayouts:number[]=[];
    for(let draw=0;draw<5;draw++){
      renderer.draw();
      paneLayouts.push(
        renderer.nativeBattleTextState().layout.horizontal
      );
    }
    const layout=renderer.nativeBattleTextState().layout;
    const image=renderer.canvas.getContext('2d').getImageData(
      layout.panelX,layout.panelY,layout.width,layout.height
    ).data;
    const bounds=(color:[number,number,number],box:[number,number,number,number])=>{
      const [left,top,right,bottom]=box;
      const points:{x:number;y:number}[]=[];
      for(let y=top;y<bottom;y++){
        for(let x=left;x<right;x++){
          const offset=(y*layout.width+x)*4;
          if(
            image[offset]===color[0]
            &&image[offset+1]===color[1]
            &&image[offset+2]===color[2]
          )points.push({x,y});
        }
      }
      return{
        left:Math.min(...points.map(point=>point.x)),
        top:Math.min(...points.map(point=>point.y)),
        right:Math.max(...points.map(point=>point.x)),
        bottom:Math.max(...points.map(point=>point.y))
      };
    };
    const output=document.createElement('canvas');
    output.width=layout.width;output.height=layout.height;
    output.getContext('2d')!.drawImage(
      renderer.canvas,layout.panelX,layout.panelY,layout.width,layout.height,
      0,0,layout.width,layout.height
    );
    return{
      layout,
      paneLayouts,
      name:bounds([0,0,240],[0,0,120,24]),
      text:bounds([0,0,0],[20,22,320,55]),
      url:output.toDataURL('image/png')
    };
  });
  writeFileSync(
    'test-results/native-battle-text-panel-web.png',
    Buffer.from(result.url.split(',')[1]!, 'base64')
  );
  expect(result.layout).toMatchObject({
    horizontal:0,width:432,height:96,portraitIndex:185
  });
  expect(result.paneLayouts).toEqual([0,0,0,0,0]);
  expect(result.name).toEqual({left:16,top:6,right:46,bottom:21});
  expect(result.text).toEqual({left:32,top:31,right:115,bottom:45});
});

test('native action and item menus support keyboard navigation and cancellation',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.acted=false;unit.hidden=false;
    port.session.debugSelectSlot(unit.slot);
    port.renderer.onTile(unit.x,unit.y);
  });
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  expect(await page.evaluate(
    ()=>(document.activeElement as HTMLElement)?.dataset.command
  )).toBeDefined();
  await page.keyboard.press('Escape');
  await expect(page.locator('#action-menu')).toBeHidden();

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.debugSelectSlot(unit.slot);
    port.renderer.onTile(unit.x,unit.y);
  });
  await page.locator('#action-menu button[data-command="1289"]').click();
  await expect(page.locator('#item-menu')).toBeVisible();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.itemMenuRows[0]
  )).toMatchObject({
    itemId:expect.any(Number),name:expect.any(String),
    effect:'\u6062\u590dHP',stock:expect.any(Number),
    iconUrl:expect.stringMatching(/^\/assets\/ui\/dll\/itemicon\//)
  });
  const itemMenuNormalPixel=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.itemMenuTemplate;
    const list=template.controls.find((control:any)=>control.id===1313)
      .nativeRectPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return [...renderer.canvas.getContext('2d').getImageData(
      0x10+borderX+list[0]+list[2]-30,
      0x38+borderY+list[1]+6,1,1
    ).data];
  });
  const firstItem=page.locator('#item-list button[data-item-id]').first();
  await firstItem.hover();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeItemMenuHoverState()
  )).toEqual({hover:0});
  const itemMenuRowPixel=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.itemMenuTemplate;
    const list=template.controls.find((control:any)=>control.id===1313)
      .nativeRectPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return [...renderer.canvas.getContext('2d').getImageData(
      0x10+borderX+list[0]+list[2]-30,
      0x38+borderY+list[1]+3,1,1
    ).data];
  });
  expect(await itemMenuRowPixel()).toEqual(itemMenuNormalPixel);
  await page.screenshot({path:'test-results/s00-item-menu-hover.png'});
  await page.mouse.move(5,5);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeItemMenuHoverState()
  )).toEqual({hover:undefined});
  expect(await itemMenuRowPixel()).toEqual(itemMenuNormalPixel);
  await page.keyboard.press('ArrowDown');
  expect(await page.evaluate(
    ()=>(document.activeElement as HTMLElement)?.dataset.itemId
  )).toBeDefined();
  await page.keyboard.press('Escape');
  await expect(page.locator('#item-menu')).toBeHidden();
});

test('native action menu uses the captured system-face brush',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    ),
    {timeout:30_000}
  ).toBe(true);
  const playerPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await selectUnitAndOpenActionMenu(page,playerPoint);
  const expectedPattern={
    face:nativeSystemFacePixel(40,8),
    gap:nativeSystemFacePixel(40,23)
  };
  expect(await page.evaluate((expected)=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const control=renderer.nativeActionMenuControlLayout()
      .find((row:any)=>row.controlId===0x507);
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    const pixel=(x:number,y:number)=>Array.from(context.getImageData(
      Math.round(bounds.x+x),Math.round(bounds.y+y),1,1
    ).data);
    const face=pixel(control.left+40,control.top+6);
    const gap=pixel(40,23);
    const cancel=renderer.nativeActionMenuControlLayout()
      .find((row:any)=>row.controlId===2);
    return {
      faceMatches:face.every((value:number,index:number)=>
        value===expected.face[index]
      ),
      top:pixel(control.left+40,control.top),
      gapMatches:gap.every((value:number,index:number)=>
        value===expected.gap[index]
      ),
      cancelFocusIsBlack:pixel(cancel.left+3,cancel.top+3)[0]===0
    };
  },expectedPattern)).toEqual({
    faceMatches:true,
    top:[255,255,255,255],
    gapMatches:true,
    cancelFocusIsBlack:false
  });
  const focusedControlHasInk=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const control=renderer.nativeActionMenuControlLayout()
      .find((row:any)=>row.controlId===1287);
    const data=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!.getImageData(
        Math.round(bounds.x+control.left+3),
        Math.round(bounds.y+control.top+3),1,1
      ).data;
    return data[0]!<200;
  });
  await page.evaluate(()=>{
    [...document.querySelectorAll<HTMLButtonElement>('#action-menu button')]
      .find(button=>button.dataset.command==='1287')?.focus();
  });
  await expect.poll(focusedControlHasInk).toBe(true);
  await page.evaluate(()=>{
    (document.activeElement as HTMLElement|undefined)?.blur();
  });
  await expect.poll(focusedControlHasInk).toBe(false);
  const nativeClient=readFileSync(
    'docs/reverse-engineering/native-live-ui-states-20261025/'
      +'action-menu-template/resource-279-live-client-20261028.png'
  ).toString('base64');
  expect(await page.evaluate(async encoded=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.actionMenuPlacement.enabled[1289]=false;
    renderer.refresh();
    const bounds=renderer.nativeActionMenuBounds();
    const template=renderer.actionMenuTemplate;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const [width,height]=template.nativeClientPixels;
    const bytes=Uint8Array.from(atob(encoded),value=>value.charCodeAt(0));
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    const source=document.createElement('canvas');
    source.width=width;source.height=height;
    const sourceContext=source.getContext('2d')!;
    sourceContext.drawImage(image,0,0);
    const expected=sourceContext.getImageData(0,0,width,height).data;
    const actual=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!.getImageData(
        bounds.x+borderX,bounds.y+borderY,width,height
      ).data;
    const mismatches:Array<{x:number;y:number}>=[];
    for(let pixel=0;pixel<width*height;pixel++){
      const offset=pixel*4;
      if(
        expected[offset]!==actual[offset]
        ||expected[offset+1]!==actual[offset+1]
        ||expected[offset+2]!==actual[offset+2]
        ||expected[offset+3]!==actual[offset+3]
      ){
        mismatches.push({
          x:pixel%width,y:Math.floor(pixel/width)
        });
      }
    }
    image.close();
    return mismatches;
  },nativeClient)).toEqual([]);
  await page.evaluate(()=>{
    (window as any).nativePort.renderer.setNativeActionMenuPointer(1288,true);
  });
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const bounds=renderer.nativeActionMenuBounds();
    const control=renderer.nativeActionMenuControlLayout()
      .find((row:any)=>row.controlId===1288);
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    return [
      context.getImageData(
        Math.round(bounds.x+control.left+40),
        Math.round(bounds.y+control.top),1,1
      ).data,
      context.getImageData(
        Math.round(bounds.x+control.left+40),
        Math.round(bounds.y+control.top+1),1,1
      ).data
    ].map(row=>Array.from(row));
  })).toEqual([
    [105,105,105,255],[160,160,160,255]
  ]);
});

test('native Attack command enters target selection without consuming the actor',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const playerPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const unit=port.state.units.find((row:any)=>row.unitId===0);
    unit.acted=false;
    unit.actorFlags=4;
    port.state.memory.writeU8(
      0x004b2c50+unit.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+unit.slot*0x24+0x0c,2
    );
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await selectUnitAndOpenActionMenu(page,playerPoint);
  await page.evaluate(()=>{
    [...document.querySelectorAll<HTMLButtonElement>('#action-menu button')]
      .find(button=>button.dataset.command==='1287')?.click();
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===0);
    return {
      actionMode:port.session.actionMode,
      flags:unit.actorFlags,
      status:port.state.memory.readU8(
        0x004b2c50+unit.slot*0x24+0x0c
      ),
      rangeVisible:port.renderer.nativeRangeOverlayVisible()
    };
  })).toEqual({
    actionMode:'attack',flags:4,status:2,rangeVisible:true
  });
});

test('attack target click validates and commits through native 0x45533D',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const points=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const player=port.state.units.find((row:any)=>row.unitId===0);
    const enemy=port.state.units.find((row:any)=>
      row.side==='enemy'&&!row.hidden&&row.hp>0
    );
    player.acted=false;
    player.actorFlags=4;
    port.state.memory.writeU8(
      0x004b2c50+player.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+player.slot*0x24+0x0c,2
    );
    return {
      player:port.renderer.tileClientPoint(player.x,player.y),
      enemy:port.renderer.tileClientPoint(enemy.x,enemy.y),
      enemySlot:enemy.slot
    };
  });
  await selectUnitAndOpenActionMenu(page,points.player);
  await page.evaluate(()=>{
    [...document.querySelectorAll<HTMLButtonElement>('#action-menu button')]
      .find(button=>button.dataset.command==='1287')?.click();
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.mouse.click(points.player.x,points.player.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeAttackTargetState()
  ),{timeout:30_000}).toMatchObject({
    currentTarget:0,
    validTarget:false,
    selected:0xff,
    invalidSounds:1,active:true
  });
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((row:any)=>row.unitId===0);
    return{
      actionMode:port.session.actionMode,
      acted:player.acted,
      status:port.state.memory.readU8(
        0x004b2c50+player.slot*0x24+0x0c
      ),
      rangeVisible:port.renderer.nativeRangeOverlayVisible()
    };
  })).toEqual({
    actionMode:'attack',acted:false,status:2,rangeVisible:true
  });
  await page.mouse.click(points.enemy.x,points.enemy.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeAttackTargetState()
  ),{timeout:30_000}).toMatchObject({
    currentTarget:points.enemySlot,
    validTarget:true,
    selected:points.enemySlot,
    invalidSounds:1,active:false
  });
  const trace=await page.evaluate(()=>
    (window as any).nativePort.session.nativeAttackTargetState()
  );
  expect(trace.calls).toEqual(expect.arrayContaining([
    '425ad0','43f917','453b13','4539dc','435884','406710',
    '45461c','42b81b'
  ]));
});

test('attack target hover advances 0x4541A9 unit-row presentation',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const points=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const player=port.state.units.find((row:any)=>row.unitId===0);
    const enemy=port.state.units.find((row:any)=>
      row.side==='enemy'&&!row.hidden&&row.hp>0
    );
    player.acted=false;
    player.actorFlags=4;
    port.state.memory.writeU8(
      0x004b2c50+player.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+player.slot*0x24+0x0c,2
    );
    return{
      player:port.renderer.tileClientPoint(player.x,player.y),
      enemy:port.renderer.tileClientPoint(enemy.x,enemy.y)
    };
  });
  await selectUnitAndOpenActionMenu(page,points.player);
  await page.evaluate(()=>{
    [...document.querySelectorAll<HTMLButtonElement>('#action-menu button')]
      .find(button=>button.dataset.command==='1287')?.click();
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.mouse.move(points.enemy.x,points.enemy.y,{steps:3});
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeAttackTargetState()
      .calls.includes('4404bd')
  ),{timeout:30_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const state=(window as any).nativePort.renderer
      .nativeBattleUnitInformationState();
    return state&&state.changedPixels>0;
  })).toBe(true);
});

test('same-side strategy target hover runs mode-three unit-row presentation',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    session.cancelSelection();
    const owner=port.state.units.find((row:any)=>row.unitId===0);
    const ally=port.state.units.find((row:any)=>
      row.side==='player'&&row.slot!==owner.slot
    );
    owner.x=10;owner.y=6;ally.x=10;ally.y=7;
    owner.hidden=false;ally.hidden=false;owner.acted=false;
    port.state.occupancy.fill(0xff);
    for(const unit of [owner,ally]){
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,unit.x);
      port.state.memory.writeU8(address+7,unit.y);
      port.state.memory.writeU8(address+0x0c,2);
      port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    }
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0c,2
    );
    session.debugSelectSlot(owner.slot);
    session.actionMode='strategy';
    session.pendingStrategyEffectId=39;
    session.startNativeTargetController({
      kind:'strategy',owner,x:owner.x,y:owner.y,mode:3,
      effectId:39,targetShape:0,includeOrigin:true
    });
    port.state.memory.writeU8(0x004b4248,owner.x);
    port.state.memory.writeU8(0x004b4249,owner.y);
    session.runNativeBattleSelectionPointerFrame();
    session.resumeNativeTargetController(
      undefined,owner.x+1,owner.y
    );
    port.state.memory.writeU8(0x004b4248,ally.x);
    port.state.memory.writeU8(0x004b4249,ally.y);
    session.runNativeBattleSelectionPointerFrame();
    return{
      trace:session.nativeTargetSelectionState(),
      info:port.renderer.nativeBattleUnitInformationState(),
      allySlot:ally.slot
    };
  });
  expect(result.trace).toMatchObject({
    kind:'strategy',mode:3,currentTarget:result.allySlot,
    active:true,invalidSounds:1
  });
  expect(result.trace.calls).toContain('4404bd');
  expect(result.info.changedPixels).toBeGreaterThan(0);
});

test('opposing strategy target hover runs mode-two unit-row presentation',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    session.cancelSelection();
    const owner=port.state.units.find((row:any)=>row.unitId===0);
    const target=port.state.units.find((row:any)=>
      row.side==='enemy'&&!row.hidden&&row.hp>0
    );
    owner.x=10;owner.y=6;target.x=10;target.y=7;
    owner.hidden=false;target.hidden=false;owner.acted=false;
    port.state.occupancy.fill(0xff);
    for(const unit of [owner,target]){
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,unit.x);
      port.state.memory.writeU8(address+7,unit.y);
      port.state.memory.writeU8(address+0x0c,2);
      port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    }
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,4
    );
    session.debugSelectSlot(owner.slot);
    session.actionMode='strategy';
    session.pendingStrategyEffectId=39;
    session.startNativeTargetController({
      kind:'strategy',owner,x:owner.x,y:owner.y,mode:2,
      effectId:39,targetShape:0,includeOrigin:false
    });
    port.state.memory.writeU8(0x004b4248,owner.x);
    port.state.memory.writeU8(0x004b4249,owner.y);
    session.runNativeBattleSelectionPointerFrame();
    port.state.memory.writeU8(0x004b4248,target.x);
    port.state.memory.writeU8(0x004b4249,target.y);
    session.runNativeBattleSelectionPointerFrame();
    return{
      trace:session.nativeTargetSelectionState(),
      info:port.renderer.nativeBattleUnitInformationState(),
      targetSlot:target.slot
    };
  });
  expect(result.trace).toMatchObject({
    kind:'strategy',mode:2,currentTarget:result.targetSlot,active:true
  });
  expect(result.trace.calls).toContain('4404bd');
  expect(result.info.changedPixels).toBeGreaterThan(0);
});

test('item target hover runs mode-four unit-row presentation',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    session.cancelSelection();
    const owner=port.state.units.find((row:any)=>row.unitId===0);
    const ally=port.state.units.find((row:any)=>
      row.side==='player'&&row.slot!==owner.slot
    );
    owner.x=10;owner.y=6;ally.x=10;ally.y=7;
    owner.hidden=false;ally.hidden=false;owner.acted=false;
    port.state.occupancy.fill(0xff);
    for(const unit of [owner,ally]){
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,unit.x);
      port.state.memory.writeU8(address+7,unit.y);
      port.state.memory.writeU8(address+0x0c,2);
      port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    }
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0c,2
    );
    session.debugSelectSlot(owner.slot);
    session.debugSetConsumableStock(87,1);
    session.actionMode='item';
    session.pendingItemId=87;
    session.startNativeTargetController({
      kind:'item',owner,x:owner.x,y:owner.y,mode:4,
      effectId:87,targetShape:1,includeOrigin:true
    });
    port.state.memory.writeU8(0x004b4248,owner.x);
    port.state.memory.writeU8(0x004b4249,owner.y);
    session.runNativeBattleSelectionPointerFrame();
    port.state.memory.writeU8(0x004b4248,ally.x);
    port.state.memory.writeU8(0x004b4249,ally.y);
    session.runNativeBattleSelectionPointerFrame();
    return{
      trace:session.nativeTargetSelectionState(),
      info:port.renderer.nativeBattleUnitInformationState(),
      allySlot:ally.slot
    };
  });
  expect(result.trace).toMatchObject({
    kind:'item',mode:4,currentTarget:result.allySlot,active:true
  });
  expect(result.trace.calls).toContain('4404bd');
  expect(result.info.changedPixels).toBeGreaterThan(0);
});

test('canceling a resumable target session runs native cleanup once',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const playerPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const player=port.state.units.find((row:any)=>row.unitId===0);
    player.acted=false;player.actorFlags=4;
    port.state.memory.writeU8(
      0x004b2c50+player.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+player.slot*0x24+0x0c,2
    );
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await selectUnitAndOpenActionMenu(page,playerPoint);
  await page.evaluate(()=>{
    [...document.querySelectorAll<HTMLButtonElement>('#action-menu button')]
      .find(button=>button.dataset.command==='1287')?.click();
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.mouse.click(playerPoint.x,playerPoint.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeAttackTargetState()?.active
  )).toBe(true);
  await page.mouse.click(playerPoint.x,playerPoint.y,{button:'right'});
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      active:port.session.nativeAttackTargetState()?.active,
      actionMode:port.session.actionMode
    };
  })).toEqual({active:false,actionMode:undefined});
  expect(await page.evaluate(()=>{
    const trace=(window as any).nativePort.session.nativeAttackTargetState();
    return trace.calls.filter((call:string)=>call==='4539dc').length;
  })).toBe(1);
});

test('native Strategy command opens resource 282 without consuming the actor',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const playerPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const unit=port.state.units.find((row:any)=>row.unitId===0);
    unit.acted=false;
    unit.actorFlags=4;
    port.state.memory.writeU8(
      0x004b2c50+unit.slot*0x24+0x0d,4
    );
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await selectUnitAndOpenActionMenu(page,playerPoint);
  await page.evaluate(()=>{
    [...document.querySelectorAll<HTMLButtonElement>('#action-menu button')]
      .find(button=>button.dataset.command==='1288')?.click();
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===0);
    const fiveRow=port.renderer.nativeStrategyMenuLayout(
      5,unit.x,unit.y
    );
    return {
      resourceId:port.renderer.strategyMenuTemplate.resourceId,
      flags:unit.actorFlags,
      actionMode:port.session.actionMode,
      columnWidths:port.renderer.nativeStrategyMenuBounds().columnWidths,
      nativeFiveRow:{
        width:fiveRow.window.width,height:fiveRow.window.height,
        listWidth:fiveRow.list.width,listHeight:fiveRow.list.height
      }
    };
  })).toEqual({
    resourceId:282,flags:4,actionMode:undefined,
    columnWidths:[106,92,37],
    nativeFiveRow:{width:248,height:158,listWidth:239,listHeight:105}
  });
});

test('strategy target click validates and commits through native 0x45533D',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const points=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const owner=port.state.units.find((row:any)=>row.unitId===0);
    const target=port.state.units.find((row:any)=>
      row.side==='enemy'&&!row.hidden&&row.hp>0
    );
    owner.hidden=false;owner.acted=false;
    target.hidden=false;
    owner.x=10;owner.y=6;target.x=10;target.y=7;
    for(const unit of [owner,target]){
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+6,unit.x
      );
      port.state.memory.writeU8(
        0x004b2c50+unit.slot*0x24+7,unit.y
      );
      port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    }
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,4
    );
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0c,2
    );
    port.session.currentSide='player';
    port.session.automationMode=true;
    port.session.debugSelectSlot(owner.slot);
    port.session.actionMode='strategy';
    port.session.pendingStrategyEffectId=10;
    return{
      owner:port.renderer.tileClientPoint(owner.x,owner.y),
      target:port.renderer.tileClientPoint(target.x,target.y),
      ownerSlot:owner.slot,targetSlot:target.slot
    };
  });
  await page.mouse.click(points.owner.x,points.owner.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeTargetSelectionState()
  ),{timeout:30_000}).toMatchObject({
    kind:'strategy',currentTarget:points.ownerSlot,
    validTarget:false,selected:0xff,invalidSounds:1,active:true
  });
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.actionMode
  )).toBe('strategy');
  await page.mouse.click(points.target.x,points.target.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeTargetSelectionState()
  ),{timeout:30_000}).toMatchObject({
    kind:'strategy',currentTarget:points.targetSlot,validTarget:true,
    selected:points.targetSlot,mode:2,targetShape:0,
    includeOrigin:false,invalidSounds:1,active:false
  });
  const trace=await page.evaluate(()=>
    (window as any).nativePort.session.nativeTargetSelectionState()
  );
  expect(trace.calls).toEqual(expect.arrayContaining([
    '425ad0','453b13','435884','406710','45461c','42b81b'
  ]));
});

test('native menus emit selection sound zero and cancellation sound one',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    ),
    {timeout:30_000}
  ).toBe(true);
  const playerPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    port.session.cancelSelection();
    (window as any).__nativeMenuSounds=[];
    port.session.playUiSelectionSound=()=>{
      (window as any).__nativeMenuSounds.push(0);
    };
    port.session.playUiCancelSound=()=>{
      (window as any).__nativeMenuSounds.push(1);
    };
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await selectUnitAndOpenActionMenu(page,playerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await page.locator('#strategy-list button[data-effect-id]').first().click();
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.actionMode
  )).toBe('strategy');
  await page.mouse.click(playerPoint.x,playerPoint.y,{button:'right'});
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.actionMode
  )).toBeUndefined();
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="2"]').click();
  await expect(page.locator('#action-menu')).toBeHidden();

  await selectUnitAndOpenActionMenu(page,playerPoint);
  await page.locator('#action-menu button[data-command="1289"]').click();
  await expect(page.locator('#item-menu')).toBeVisible();
  await page.locator('#item-list button[data-item-id]').first().click();
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.actionMode
  )).toBe('item');
  await page.mouse.click(playerPoint.x,playerPoint.y,{button:'right'});
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.actionMode
  )).toBeUndefined();
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="2"]').click();
  await expect(page.locator('#action-menu')).toBeHidden();

  await page.locator('#save-battle').click();
  await expect(page.locator('#save-dialog')).toBeVisible();
  expect(await page.evaluate(()=>new DataView(
    (window as any).nativePort.debug.saveListDialog.bytes.buffer
  ).getUint32(0x26c,true))).toBe(1);
  await page.locator('#save-dialog-cancel').click();
  await expect(page.locator('#save-dialog')).toBeHidden();
  expect(await page.evaluate(()=>new DataView(
    (window as any).nativePort.debug.saveListDialog.bytes.buffer
  ).getUint32(0x1c,true))).toBe(0xffffffff);
  await page.locator('#save-battle').click();
  await page.locator('#save-slot-list button[data-save-slot]').first().click();

  expect(await page.evaluate(()=>(window as any).__nativeMenuSounds))
    .toEqual([0,0,1,0,0,0,1,0,1,0]);
});

test('debug mode skips story presentation and preloads critical combat audio',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect(page.locator('#debug-tools')).toBeVisible();
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  await expect(page.locator('#dialogue')).toBeHidden();
  const presentation=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      actors:port.renderer.storyActors.size,
      text:port.renderer.storyTextLines.length
    };
  });
  expect(presentation).toEqual({actors:0,text:0});
  await expect.poll(
    ()=>page.evaluate(()=>[6,16,17,22,30,31,33]
      .every(id=>(window as any).nativePort.audio.hasPrepared(id))),
    {timeout:30_000}
  ).toBe(true);
});

test('battle toolbar commands open their native information surfaces',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  const clickCanvas=async(x:number,y:number)=>{
    const metrics=await page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeViewMetrics()
    );
    await page.mouse.click(
      metrics.rect.left+x*metrics.rect.width/metrics.width,
      metrics.rect.top+y*metrics.rect.height/metrics.height
    );
  };
  const clickToolbarCommand=async(commandId:number)=>{
    const point=await page.evaluate((id:number)=>{
      const renderer=(window as any).nativePort.renderer;
      let first=-1,last=-1;
      for(let x=0;x<640;x++){
        if(renderer.toolbarCommandAt(x,4)!==id)continue;
        if(first<0)first=x;
        last=x;
      }
      if(first<0)throw new Error(`Missing toolbar command ${id}`);
      return {x:(first+last+1)/2,y:4};
    },commandId);
    await clickCanvas(point.x,point.y);
  };
  const state=async()=>{
    await expect.poll(()=>page.evaluate(()=>Boolean(
      (window as any).nativePort.renderer.nativeToolbarDialogState()
    )),{timeout:10_000}).toBe(true);
    return page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
    );
  };
  await clickToolbarCommand(104);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toMatchObject({title:'三国志曹操传',message:'是否结束游戏？'});
  const rejectEndGame=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return renderer.nativeConfirmBounds().buttons.find(
      (button:any)=>button.id===7
    );
  });
  await clickCanvas(rejectEndGame.x,rejectEndGame.y);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toBeUndefined();
  const liveRosterHp=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===3);
    if(!unit)throw new Error('Missing live roster fixture');
    const actor=0x004b2c50+unit.slot*0x24;
    const previous=port.state.memory.readU32(actor+0x10);
    const value=previous===1?2:1;
    port.state.memory.writeU32(actor+0x10,value);
    return value;
  });
  await clickToolbarCommand(105);
  const roster=await state();
  await page.screenshot({path:'test-results/s00-roster-overview.png'});
  const displayMetrics=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    return {
      width:metrics.width,height:metrics.height,
      logicalWidth:renderer.canvas.width,logicalHeight:renderer.canvas.height
    };
  });
  expect(displayMetrics).toMatchObject({
    width:expect.any(Number),height:expect.any(Number)
  });
  expect(displayMetrics.width).toBe(displayMetrics.logicalWidth);
  expect(displayMetrics.height).toBe(displayMetrics.logicalHeight);
  expect(roster).toMatchObject({
    templateId:186,
    rowCount:5,
    columns:[
      '\u6b66\u5c06\u540d','\u90e8\u961f\u5c5e\u6027','Lv','Exp',
      'HP','MP','\u653b\u51fb','\u7cbe\u795e',
      '\u9632\u5fa1','\u7206\u53d1','\u58eb\u6c14'
    ]
  });
  expect(roster.firstRosterRow).toMatchObject({
    unitId:3,
    level:expect.any(Number),
    hp:liveRosterHp,
    maxHp:expect.any(Number),
    attack:expect.any(Number)
  });
  expect(roster).toMatchObject({rosterFriendly:true});
  const rosterHeaderSeparators=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const context=renderer.canvas.getContext('2d');
    const result=[];
    for(let x=list[0];x<list[0]+list[2]-19;x++){
      let matches=0;
      for(let y=list[1]+2;y<list[1]+18;y++){
        const pixel=context.getImageData(
          originX+borderX+x,originY+borderY+y,1,1
        ).data;
        if(pixel[0]===160&&pixel[1]===160&&pixel[2]===160)matches++;
      }
      if(matches===16)result.push(x);
    }
    return result;
  });
  expect(rosterHeaderSeparators).toEqual([
    91,161,189,222,283,344,386,428,470,512,554
  ]);
  const enemyRadio=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const rect=template.controls.find(
      (control:any)=>control.id===1043
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+rect[0]+rect[2]/2,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+rect[1]+rect[3]/2
    };
  });
  await clickCanvas(enemyRadio.x,enemyRadio.y);
  expect(await state()).toMatchObject({
    rosterFriendly:false,rowCount:14,listScroll:0
  });
  await page.screenshot({path:'test-results/s00-roster-enemy.png'});
  const levelHeader=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+175,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+list[1]+2+8
    };
  });
  await clickCanvas(levelHeader.x,levelHeader.y);
  expect(await state()).toMatchObject({rosterSortColumn:2});
  const scrollbar=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+list[0]+list[2]-9,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY
        +list[1]+1+20+list[3]-2-20-8
    };
  });
  await clickCanvas(scrollbar.x,scrollbar.y);
  expect(await state()).toMatchObject({rowCount:14,listScroll:1});
  const rosterRow=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+list[0]+20,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+list[1]+1+20+9
    };
  });
  await clickCanvas(rosterRow.x,rosterRow.y);
  expect(await state()).toMatchObject({rosterSelectedRow:1});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2)
      +borderX+list[0]+list[2]-24;
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2)
      +borderY+list[1]+1+16+1;
    return [...renderer.canvas.getContext('2d').getImageData(x,y,1,1).data];
  })).toEqual([17,104,157,255]);
  await page.screenshot({path:'test-results/s00-roster-selected-row.png'});
  const rosterMetrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  await page.mouse.dblclick(
    rosterMetrics.rect.left+rosterRow.x*rosterMetrics.rect.width/rosterMetrics.width,
    rosterMetrics.rect.top+rosterRow.y*rosterMetrics.rect.height/rosterMetrics.height
  );
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  await page.locator('#unit-info-dialog button').click();
  await page.evaluate(
    ()=>(window as any).nativePort.renderer.hideNativeToolbarDialog()
  );
  await clickToolbarCommand(40150);
  const terrain=await state();
  await page.screenshot({path:'test-results/s00-terrain-overview.png'});
  const terrainMetrics=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    return {
      width:metrics.width,height:metrics.height,
      logicalWidth:renderer.canvas.width,logicalHeight:renderer.canvas.height
    };
  });
  expect(terrainMetrics.width).toBe(terrainMetrics.logicalWidth);
  expect(terrainMetrics.height).toBe(terrainMetrics.logicalHeight);
  expect(terrain).toMatchObject({
    templateId:335,
    columns:[
      '\u5730\u5f62','\u541b\u4e3b','\u6b65\u5175','\u5f13\u5175',
      '\u9a91\u5175','\u5f13\u9a91','\u70ae\u8f66','\u6b66\u672f',
      '\u8d3c\u5175','\u7b56\u58eb','\u98ce\u6c34','\u9053\u58eb',
      '\u9a91\u7b56','\u821e\u5a18'
    ]
  });
  expect(terrain.firstTerrainRow).toMatchObject({
    terrainId:0,
    costs:expect.arrayContaining([expect.any(Number)])
  });
  const terrainPaletteCounts=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(335);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const x=originX+borderX+list[0]+100;
    const y=originY+borderY+list[1]+16;
    const data=renderer.canvas.getContext('2d').getImageData(
      x,y,list[2]-100,list[3]-16
    ).data;
    const colors=[[32,32,32],[112,64,128],[0,0,160],[0,144,0],
      [240,96,0],[0,0,144],[0,240,96],[160,0,0],[128,112,64]];
    return colors.map(color=>{
      let count=0;
      for(let offset=0;offset<data.length;offset+=4){
        if(
          data[offset]===color[0]&&data[offset+1]===color[1]
          &&data[offset+2]===color[2]
        )count++;
      }
      return count;
    });
  });
  expect(terrainPaletteCounts.slice(0,5).every(count=>count>0)).toBe(true);
  expect(terrainPaletteCounts.slice(5)).toEqual([0,0,0,0]);
  const terrainHeaderSeparators=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(335);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const context=renderer.canvas.getContext('2d');
    const result=[];
    for(let x=list[0]+2;x<list[0]+list[2]-19;x++){
      let matches=0;
      for(let y=list[1]+2;y<list[1]+18;y++){
        const pixel=context.getImageData(
          originX+borderX+x,originY+borderY+y,1,1
        ).data;
        if(pixel[0]===160&&pixel[1]===160&&pixel[2]===160)matches++;
      }
      if(matches===16)result.push(x);
    }
    return result;
  });
  expect(terrainHeaderSeparators).toEqual([
    119,153,187,221,255,289,323,357,391,425,459,493,527,561
  ]);
  const terrainHeaderInkCounts=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(335);
    const list=template.controls.find(
      (control:any)=>control.id===1026
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const context=renderer.canvas.getContext('2d');
    const widths=[105,...Array(13).fill(34)];
    let left=list[0]+2;
    return widths.map(width=>{
      let count=0;
      for(let y=0;y<16;y++){
        const row=context.getImageData(
          originX+borderX+left,originY+borderY+list[1]+2+y,width,1
        ).data;
        for(let offset=0;offset<row.length;offset+=4){
          if(row[offset]===0&&row[offset+1]===0&&row[offset+2]===0)count++;
        }
      }
      left+=width;
      return count;
    });
  });
  expect(terrainHeaderInkCounts).toEqual([
    96,95,77,75,97,96,98,84,101,86,77,94,115,123
  ]);
  const currentCanvasBox=(await page.locator('#battle').boundingBox())!;
  await page.mouse.move(
    currentCanvasBox.x+currentCanvasBox.width/2,
    currentCanvasBox.y+currentCanvasBox.height/2
  );
  await page.mouse.wheel(0,100);
  expect(await state()).toMatchObject({listScroll:1});
  await page.evaluate(
    ()=>(window as any).nativePort.renderer.hideNativeToolbarDialog()
  );
  await clickToolbarCommand(40147);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.toolbarDialog?.templateId
  )).toBe(325);
  const weapons=await state();
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return renderer.toolbarDialog?.itemViews?.weapons.every((row:any)=>
      row.iconIndex===undefined||renderer.nativeItemIcons.has(
        `/assets/ui/dll/itemicon/${
          String(row.iconIndex*2).padStart(4,'0')
        }.png`
      )
    )??false;
  })).toBe(true);
  await page.screenshot({path:'test-results/s00-item-overview.png'});
  const itemViewMetrics=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    return {
      width:metrics.width,height:metrics.height,
      logicalWidth:renderer.canvas.width,logicalHeight:renderer.canvas.height
    };
  });
  expect(itemViewMetrics.width).toBe(itemViewMetrics.logicalWidth);
  expect(itemViewMetrics.height).toBe(itemViewMetrics.logicalHeight);
  expect(weapons).toMatchObject({
    templateId:325,
    itemTab:0,
    columns:[
      '\u540d\u79f0','\u5c5e\u6027','\u88c5\u5907',
      '\u6548\u679c','\u5e93\u5b58','\u603b\u6570','\u4ef7\u683c'
    ]
  });
  const itemTabs=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return renderer.nativeItemTabRects(
      renderer.toolbarDialogTemplates.get(325)
    );
  });
  expect(itemTabs.map((tab:any)=>({label:tab.label,rect:tab.rect})))
    .toEqual([
      {label:'\u6b66\u5668\u4e00\u89c8',rect:[4,4,60,18]},
      {label:'\u9053\u5177\u4e00\u89c8',rect:[64,4,60,18]}
    ]);
  const readItemTabRaster=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(325);
    const tabs=renderer.nativeItemTabRects(template);
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const canvas=renderer.canvas as HTMLCanvasElement;
    return tabs.map((tab:any)=>{
      const x=Math.trunc((canvas.width-windowWidth)/2)+borderX+tab.rect[0];
      const y=Math.trunc((canvas.height-windowHeight)/2)+borderY+tab.rect[1];
      const pixels=canvas.getContext('2d')!
        .getImageData(x,y,tab.rect[2],tab.rect[3]).data;
      const points:number[][]=[];
      for(let row=0;row<tab.rect[3];row++){
        for(let column=0;column<tab.rect[2];column++){
          const offset=(row*tab.rect[2]+column)*4;
          if(
            pixels[offset]===0&&pixels[offset+1]===0
            &&pixels[offset+2]===0
          )points.push([column,row]);
        }
      }
      return {
        count:points.length,
        bounds:points.length?[
          Math.min(...points.map(point=>point[0]!)),
          Math.max(...points.map(point=>point[0]!)),
          Math.min(...points.map(point=>point[1]!)),
          Math.max(...points.map(point=>point[1]!))
        ]:[]
      };
    });
  });
  const itemTabRaster=await readItemTabRaster();
  expect(itemTabRaster).toEqual([
    {count:161,bounds:[7,52,1,12]},
    {count:162,bounds:[7,52,3,14]}
  ]);
  const itemTab=itemTabs[1].rect;
  const itemMetrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  const itemGeometry=await page.evaluate(()=>{
    const template=(window as any).nativePort.renderer.toolbarDialogTemplates
      .get(325);
    return {
      window:template.nativeWindowPixels,
      origin:template.nativeClientOriginPixels
    };
  });
  const itemOriginX=Math.trunc(
    (itemMetrics.width-itemGeometry.window[0])/2
  );
  const itemOriginY=Math.trunc(
    (itemMetrics.height-itemGeometry.window[1])/2
  );
  const itemRow=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(325);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    return {
      x:originX+borderX+list[0]+list[2]-24,
      y:originY+borderY+list[1]+1+16+8
    };
  });
  await clickCanvas(itemRow.x,itemRow.y);
  expect(await state()).toMatchObject({itemSelectedRow:0});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(325);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2)
      +borderX+list[0]+list[2]-24;
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2)
      +borderY+list[1]+1+16+1;
    return [...renderer.canvas.getContext('2d').getImageData(x,y,1,1).data];
  })).toEqual([17,104,157,255]);
  await page.screenshot({path:'test-results/s00-item-overview-selected.png'});
  await clickCanvas(
    itemOriginX+itemGeometry.origin[0]+itemTab[0]+itemTab[2]/2,
    itemOriginY+itemGeometry.origin[1]+itemTab[1]+itemTab[3]/2
  );
  expect(await state()).toMatchObject({
    itemTab:1,itemSelectedRow:-1,
    columns:[
      '\u540d\u79f0','\u5e93\u5b58','\u529f\u6548','\u6548\u679c'
    ]
  });
  expect(await page.evaluate(()=>{
    const row=(window as any).nativePort.renderer.toolbarDialog
      .itemViews.items.find((entry:any)=>entry.name==='\u6062\u590d\u7528\u8c46');
    return {
      effectLabel:row.effectLabel,effect:row.effect,iconIndex:row.iconIndex
    };
  })).toEqual({effectLabel:'\u6062\u590dHP',effect:'30',iconIndex:87});
  expect(await readItemTabRaster()).toEqual([
    {count:161,bounds:[7,52,3,14]},
    {count:161,bounds:[7,52,1,12]}
  ]);
  await page.evaluate(
    ()=>(window as any).nativePort.renderer.hideNativeToolbarDialog()
  );
  await clickToolbarCommand(40151);
  const treasure=await state();
  expect(treasure).toMatchObject({
    templateId:333,
    rowCount:50,
    width:526,height:435,clientWidth:510,clientHeight:396,
    treasureGridVisibleRows:6,
    treasurePage:0,
    firstTreasureEntry:{
      number:1,
      name:'\u96cc\u96c4\u53cc\u5251',
      discovered:true,
      effectText:'\u653b\u51fb\u529b +16'
    }
  });
  await page.screenshot({path:'test-results/s00-treasure-catalog.png'});
  const treasureCard=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const dialog=renderer.nativeToolbarDialogState();
    const cardTemplate=renderer.toolbarDialogTemplates.get(334);
    const metrics=renderer.nativeViewMetrics();
    const [borderX,borderY]=renderer.toolbarDialogTemplates
      .get(333).nativeClientOriginPixels;
    const [cardWidth,cardHeight]=cardTemplate.nativeWindowPixels;
    return {
      x:Math.trunc((metrics.width-dialog.width)/2)
        +borderX+cardWidth/2,
      y:Math.trunc((metrics.height-dialog.height)/2)
        +borderY+cardHeight/2
    };
  });
  await clickCanvas(treasureCard.x,treasureCard.y);
  expect(await state()).toMatchObject({
    treasureSelectedItemId:21
  });
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    let detailDraws=0;
    const original=renderer.drawNativeTreasureDetail
      .bind(renderer) as (...args:unknown[])=>void;
    renderer.drawNativeTreasureDetail=(...args:unknown[])=>{
      detailDraws++;
      original(...args);
    };
    renderer.draw();
    renderer.drawNativeTreasureDetail=original;
    const template=renderer.toolbarDialogTemplates.get(167);
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const pixel=[...renderer.canvas.getContext('2d')
      .getImageData(x+windowWidth-20,y+5,1,1).data];
    return {
      template:renderer.toolbarDialogTemplates.has(167),
      selected:renderer.toolbarDialog.treasureSelectedItemId,
      match:renderer.toolbarDialog.treasureEntries.some(
        (entry:any)=>entry.itemId===renderer.toolbarDialog.treasureSelectedItemId
      ),
      detailDraws,pixel
    };
  })).toEqual({
    template:true,selected:21,match:true,detailDraws:1,
    pixel:[255,255,255,255]
  });
  await page.waitForTimeout(100);
  await page.screenshot({path:'test-results/s00-treasure-detail.png'});
  const treasureConfirm=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(167);
    const control=template.controls.find(
      (entry:any)=>entry.id===2
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+control[0]+control[2]/2,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+control[1]+control[3]/2
    };
  });
  await clickCanvas(treasureConfirm.x,treasureConfirm.y);
  expect(await state()).toMatchObject({
    treasureSelectedItemId:undefined
  });
  await page.evaluate(
    ()=>(window as any).nativePort.renderer.hideNativeToolbarDialog()
  );
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeToolbarDialogState()
  )),{timeout:10_000}).toBe(false);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeToolbarCommandEnabled(106)
  )),{timeout:10_000}).toBe(true);
  await clickToolbarCommand(106);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeConfirmState()
  )),{timeout:10_000}).toBe(true);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toMatchObject({
    title:'\u80dc\u5229\u6761\u4ef6',
    message:expect.any(String),
    resourceId:339
  });
  await page.evaluate(
    ()=>(window as any).nativePort.renderer.hideNativeConfirm()
  );
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeConfirmState()
  )),{timeout:10_000}).toBe(false);
});

test('S00 opcode 76 activates native appearance records before manual selection',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const actors=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return port.state.units.map((unit:any)=>({
      slot:unit.slot,
      friendly:port.state.memory.readU8(0x004b2c50+unit.slot*0x24+4)<0x23,
      status:port.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c),
      hp:unit.hp,x:unit.x,y:unit.y,
      occupancy:port.state.occupancy[unit.y*port.state.width+unit.x]
    })).filter((actor:any)=>actor.status===2&&actor.hp>0);
  });
  expect(actors.map((actor:any)=>actor.slot)).toEqual([
    15,16,17,18,19,35,36,37,38,39,40,41,42,43,44,45,46,47,48
  ]);
  expect(actors.slice(0,3)).toEqual([
    {slot:15,friendly:true,status:2,hp:130,x:11,y:5,occupancy:15},
    {slot:16,friendly:true,status:2,hp:137,x:10,y:5,occupancy:16},
    {slot:17,friendly:true,status:2,hp:130,x:12,y:5,occupancy:17}
  ]);
  expect(actors.every((actor:any)=>actor.occupancy===actor.slot)).toBe(true);
  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    // Appearance activation leaves the scenario at its opening boundary; the
    // manual first action menu requires the native player phase.
    port.session.currentSide='player';
    port.session.battleStarted=true;
    const unit=port.state.units.find((row:any)=>row.slot===15);
    // The isolated scenario fixture starts outside the native side-phase
    // transaction, which is what writes action state 7 for manual actors.
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    selected:(window as any).nativePort.session.selected?.slot,
    reach:Boolean((window as any).nativePort.session.reach)
  }))).toEqual({selected:15,reach:true});
  const rangeStyle=await page.evaluate(()=>{
    const port=(window as any).nativePort,renderer=port.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    const palette=renderer.scenePalette as Uint8Array;
    let blue=0,red=0;
    for(let index=0;index<renderer.influence.length;index++){
      if(renderer.influence[index]===255||renderer.reach[index]!==255)continue;
      const x=index%port.state.width,y=Math.floor(index/port.state.width);
      const pixels=context.getImageData(x*48,40+y*48,48,48).data;
      for(let pixel=0;pixel<48*48;pixel++){
        const pixelX=pixel%48,pixelY=Math.floor(pixel/48);
        if((pixelX&1)!==(pixelY&1))continue;
        const offset=pixel*4;
        if(pixels[offset]===(palette[0x5a*3]??0)*16
          &&pixels[offset+1]===(palette[0x5a*3+1]??0)*16
          &&pixels[offset+2]===(palette[0x5a*3+2]??0)*16)blue++;
        if(pixels[offset]===(palette[0x3c*3]??0)*16
          &&pixels[offset+1]===(palette[0x3c*3+1]??0)*16
          &&pixels[offset+2]===(palette[0x3c*3+2]??0)*16)red++;
      }
      if(blue!==0)break;
    }
    return{
      context0x64:renderer.influenceContext0x64,
      manual0x68:renderer.influenceManual0x68,
      actorByte5:port.state.memory.readU8(0x004b2c50+15*0x24+5),
      blue,red
    };
  });
  expect(rangeStyle).toEqual({
    context0x64:0,manual0x68:1,actorByte5:1,blue:expect.any(Number),red:0
  });
  expect(rangeStyle.blue).toBeGreaterThan(0);
  // The isolated scenario fixture starts outside the native side-phase
  // transaction, which is what writes action state 7 for manual actors.
  await page.evaluate(()=>{
    (window as any).nativePort.state.memory.writeU8(
      0x004b2c50+15*0x24+0x0e,7
    );
  });
  await page.waitForTimeout(350);
  // The first selection may commit a camera step. Resolve the unit's current
  // client point again so the second click targets its live cell, not a stale
  // screen coordinate.
  const menuPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===15);
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await page.mouse.click(menuPoint.x,menuPoint.y);
  await expect(page.locator('#action-menu')).toBeVisible();
});

test('opcode 58 gauge changes execute the native five-step presentation',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    memory.writeU8(0x004b0782,20);
    const started=performance.now();
    const applied=await port.session.eexEventHost()
      .applyScenarioConfigCommand(2,1,10);
    return{
      applied,elapsed:performance.now()-started,
      gauge:port.renderer.nativeProgressGaugeState(),
      value:memory.readU8(0x004b0782)
    };
  });
  expect(result.applied).toBe(true);
  expect(result.gauge.frames).toEqual([20,22,24,26,28,30]);
  expect(result.gauge.display).toBeUndefined();
  expect(result.value).toBe(30);
  expect(result.elapsed).toBeGreaterThanOrEqual(600);
});

test('battle entry presents the native LOGO.E5-4 level-name surface',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    await renderer.presentNativeBattleEntryTitle('\u988d\u5ddd\u4e4b\u6218');
    const context=renderer.canvas.getContext('2d');
    const pixels=context.getImageData(0,0,640,440).data;
    let nonWhite=0;
    for(let offset=0;offset<pixels.length;offset+=4){
      if(pixels[offset]!==0xf0||pixels[offset+1]!==0xf0
        ||pixels[offset+2]!==0xf0)nonWhite++;
    }
    return{state:renderer.nativeStartupSurfaceState(),nonWhite};
  });
  expect(result.state).toMatchObject({owned:true,entryTitle:true});
  expect(result.nonWhite).toBeGreaterThan(100_000);
});

test('battle header and baseline surfaces require the native toolbar owner',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    // Reproduce the native child-owner boundary directly: battlefield state is
    // active, but ToolbarWindow32 is absent during the entry transition.
    renderer.setNativeHud(
      '\u988d\u5ddd\u4e4b\u6218','\u56de\u5408\u6570 1/20',
      true,1,20,false,false,true,false,false
    );
    const pixels=renderer.context.getImageData(
      0,0,renderer.canvas.width,0x38
    ).data;
    let nonBlack=0;
    for(let offset=0;offset<pixels.length;offset+=4){
      if(pixels[offset]||pixels[offset+1]||pixels[offset+2])nonBlack++;
    }
    return {state:renderer.nativeBattleHeaderState(),nonBlack};
  });
  expect(result.state).toMatchObject({
    active:true,toolbarActive:false,battlefieldActive:true,textVisible:false
  });
  expect(result.nonBlack).toBe(0);
});

test('direct scenario URLs present the native battle-entry title first',async({page})=>{
  test.setTimeout(60_000);
  await page.addInitScript(()=>{
    (window as any).__directScenarioTitleSeen=false;
    (window as any).__directScenarioTitleSoundStartedAt=0;
    (window as any).__directScenarioTitleSoundDuration=0;
    const soundTimer=window.setInterval(()=>{
      const sound=(window as any).nativePort?.session?.sound;
      if(!sound)return;
      if(sound.currentId===4
        &&!(window as any).__directScenarioTitleSoundStartedAt){
        (window as any).__directScenarioTitleSoundStartedAt=performance.now();
      }else if(sound.currentId!==4
        &&(window as any).__directScenarioTitleSoundStartedAt){
        (window as any).__directScenarioTitleSoundDuration=performance.now()
          -(window as any).__directScenarioTitleSoundStartedAt;
        window.clearInterval(soundTimer);
      }
    },5);
    const timer=window.setInterval(()=>{
      if((window as any).nativePort?.renderer
        ?.nativeBattleEntryTitleState?.().visible){
        (window as any).__directScenarioTitleSeen=true;
        const renderer=(window as any).nativePort.renderer;
        const context=renderer.canvas.getContext('2d');
        (window as any).__directScenarioTitleCanvas={
          client:[renderer.canvas.width,renderer.canvas.height],
          maximized:renderer.nativeWindowMaximized,
          soundId:(window as any).nativePort.session.sound.currentId,
          topRows:[0,1,2,3].map(y=>Array.from(
            context.getImageData(500,y,1,1).data.slice(0,3)
          )),
          weatherShell:[
            [405,3],[406,3],[405,5],[406,5],[407,5],
            [622,5],[623,5],[500,54],[500,55]
          ].map(([x,y])=>Array.from(
            context.getImageData(x!,y!,1,1).data.slice(0,3)
          ))
        };
        window.clearInterval(timer);
      }
    },5);
  });
  await page.goto('/?scenario=0&skipStory=1&mute=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(()=>({
    seen:(window as any).__directScenarioTitleSeen,
    titleCanvas:(window as any).__directScenarioTitleCanvas,
    titleSoundDuration:(window as any).__directScenarioTitleSoundDuration,
    finalMaximized:(window as any).nativePort.renderer.nativeWindowMaximized
  }));
  expect(result).toMatchObject({
    seen:true,
    titleCanvas:{
      client:[640,440],maximized:false,soundId:4,
      topRows:[
        [0xc0,0xc0,0xc0],[0xd9,0xd9,0xd9],
        [0xf6,0xf6,0xf6],[0xc0,0xc0,0xc0]
      ],
      weatherShell:[
        [201,201,201],[192,192,192],[176,176,176],
        [224,224,224],[240,240,240],[252,252,252],
        [243,243,243],[249,249,249],[246,246,246]
      ]
    },
    finalMaximized:true
  });
  expect(result.titleSoundDuration).toBeGreaterThan(1_900);
  expect(result.titleSoundDuration).toBeLessThan(3_000);
});

test('native dialogue choices draw and hit-test the 0x42DE12 rows',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(false);
    (window as any).__choiceResult=port.dialogue.choose(
      '\u63a5\u53d7\u9009\u9879\n\u62d2\u7edd\u9009\u9879',0
    );
  });
  await expect(page.locator('#dialogue-choices button')).toHaveCount(2);
  const geometry=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    const rows=renderer.nativeDialogueChoiceLayout([
      '\u63a5\u53d7\u9009\u9879','\u62d2\u7edd\u9009\u9879'
    ]);
    const buttons=[...document.querySelectorAll<HTMLElement>(
      '#dialogue-choices button'
    )].map(button=>{
      const rect=button.getBoundingClientRect();
      return {
        x:(rect.left-metrics.rect.left)*metrics.width/metrics.rect.width,
        y:(rect.top-metrics.rect.top)*metrics.height/metrics.rect.height,
        width:rect.width*metrics.width/metrics.rect.width,
        height:rect.height*metrics.height/metrics.rect.height
      };
    });
    return {rows,buttons,state:renderer.nativeDialogueState()};
  });
  expect(geometry.state).toMatchObject({
    speaker:'',choices:2,choiceDefault:0
  });
  expect(geometry.rows).toHaveLength(2);
  expect(geometry.buttons[0]).toMatchObject(geometry.rows[0]!);
  expect(geometry.buttons[1]).toMatchObject(geometry.rows[1]!);
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeDialogueState()?.choiceReady
    ),{timeout:3_000,intervals:[25]}
  ).toBe(true);
  const hovered=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const button=document.querySelectorAll<HTMLButtonElement>(
      '#dialogue-choices button'
    )[1]!;
    button.dispatchEvent(new PointerEvent('pointerenter'));
    const row=renderer.nativeDialogueChoiceLayout([
      '\u63a5\u53d7\u9009\u9879','\u62d2\u7edd\u9009\u9879'
    ])[1];
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const image=context.getImageData(row.x,row.y,row.width,row.height).data;
    const background=Array.from(
      renderer.scenePalette.slice(0x3a*3,0x3a*3+3),
      (value:number)=>value*0x10
    );
    const textColor=Array.from(
      renderer.scenePalette.slice(0x12*3,0x12*3+3),
      (value:number)=>value*0x10
    );
    let backgroundPixels=0,textPixels=0;
    for(let offset=0;offset<image.length;offset+=4){
      if(image[offset]===background[0]&&image[offset+1]===background[1]
        &&image[offset+2]===background[2])backgroundPixels++;
      if(image[offset]===textColor[0]&&image[offset+1]===textColor[1]
        &&image[offset+2]===textColor[2])textPixels++;
    }
    const hover=renderer.nativeDialogueState()?.choiceHover;
    button.dispatchEvent(new PointerEvent('pointerleave'));
    return{background,textColor,backgroundPixels,textPixels,hover,
      cleared:renderer.nativeDialogueState()?.choiceHover};
  });
  expect(hovered.hover).toBe(1);
  expect(hovered.backgroundPixels).toBeGreaterThan(4_000);
  expect(hovered.textPixels).toBeGreaterThan(20);
  expect(hovered.cleared).toBe(-1);
  const pressed=await page.evaluate(async()=>{
    const button=document.querySelectorAll<HTMLButtonElement>(
      '#dialogue-choices button'
    )[1]!;
    button.click();
    await Promise.resolve();
    await Promise.resolve();
    const renderer=(window as any).nativePort.renderer;
    const state=renderer.nativeDialogueState();
    const row=renderer.nativeDialogueChoiceLayout([
      '\u63a5\u53d7\u9009\u9879','\u62d2\u7edd\u9009\u9879'
    ])[1];
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const image=context.getImageData(
      row.x,row.y,row.width,row.height
    ).data;
    const color=Array.from(
      renderer.scenePalette.slice(0x28*3,0x28*3+3),
      (value:number)=>value*0x10
    );
    const textColor=Array.from(
      renderer.scenePalette.slice(0x12*3,0x12*3+3),
      (value:number)=>value*0x10
    );
    let pixels=0;
    let textPixels=0;
    for(let offset=0;offset<image.length;offset+=4){
      if(
        image[offset]===color[0]
        &&image[offset+1]===color[1]
        &&image[offset+2]===color[2]
      )pixels++;
      if(
        image[offset]===textColor[0]
        &&image[offset+1]===textColor[1]
        &&image[offset+2]===textColor[2]
      )textPixels++;
    }
    return{state,color,textColor,pixels,textPixels};
  });
  expect(pressed.state).toMatchObject({choicePressed:1});
  expect(pressed.pixels).toBeGreaterThan(4_000);
  expect(pressed.textPixels).toBeGreaterThan(20);
  await expect.poll(
    ()=>page.evaluate(()=>(window as any).__choiceResult)
  ).toBe(2);
  await page.evaluate(fixture=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    memory.bytes.set(fixture.characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(fixture.commonBytes,0x004b0770-memory.base);
    port.renderer.showNativeDialogueChoices(fixture.choices,0);
  },{
    characterBytes:nativeChoicePanelFixture.characterBytes,
    commonBytes:nativeChoicePanelFixture.commonBytes,
    choices:nativeChoicePanelChoices
  });
  const stageCapture=await page.evaluate(async fixture=>{
    const renderer=(window as any).nativePort.renderer;
    if(renderer.dialogueChoiceFadeTimer!==undefined){
      window.clearTimeout(renderer.dialogueChoiceFadeTimer);
      renderer.dialogueChoiceFadeTimer=undefined;
    }
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const images:Record<number,string>={};
    for(let stage=15;stage>=1;stage--){
      renderer.dialogueChoiceFadeFrame=stage;
      renderer.draw();
      images[stage]=canvas.toDataURL('image/png');
    }
    const layout=renderer.nativeDialogueState()!.layout!;
    const hiddenSurface=Array.from(canvas.getContext('2d')!.getImageData(
      layout.panelX+0x72,layout.panelY+0x1c,1,1
    ).data);
    await renderer.loadNativeCampaignMap(
      fixture.scenePaletteIndex,fixture.scenePaletteIndex,fixture.sceneLayout
    );
    const loadedPalette=Array.from(renderer.nativeScenePalette as number[]);
    const loadedLookup=Array.from(renderer.nativePaletteLookup as Uint8Array);
    const paletteLoaded=loadedPalette.length===fixture.destinationPalette.length
      &&loadedPalette.every((value:number,index:number)=>
        value===fixture.destinationPalette[index])
      &&loadedLookup.length===fixture.destinationLookup.length
      &&loadedLookup.every((value:number,index:number)=>
        value===fixture.destinationLookup[index]);
    const exactImages:Record<number,string>={};
    for(let stage=15;stage>=1;stage--){
      renderer.dialogueChoiceFadeFrame=stage;
      renderer.draw();
      exactImages[stage]=canvas.toDataURL('image/png');
    }
    renderer.dialogueChoiceFadeFrame=1;
    renderer.dialogueChoiceInputReady=true;
    renderer.draw();
    return{images,exactImages,hiddenSurface,layout,paletteLoaded,
      transitionFrames:Object.keys(images).length};
  },{
    ...nativeChoicePanelFixture
  });
  expect(stageCapture.transitionFrames).toBe(15);
  expect(stageCapture.hiddenSurface).not.toEqual([240,240,240,255]);
  expect(stageCapture.paletteLoaded).toBe(true);
  for(const [stage,data] of Object.entries(stageCapture.images)){
    writeFileSync(
      `test-results/web-choice-stage-${stage.padStart(2,'0')}.png`,
      Buffer.from(data.split(',')[1]!,'base64')
    );
  }
  const nativeChoiceParity:Array<{stage:number;exactRatio:number}>=[];
  for(let stage=15;stage>=1;stage--){
    const nativeData=readFileSync(
      `tests/fixtures/native-choice-panel/stage-${String(stage).padStart(2,'0')}.png`
    ).toString('base64');
    const parity=await page.evaluate(async input=>{
      const decode=async(data:string)=>{
        const image=new Image();image.src=data.startsWith('data:')
          ?data:`data:image/png;base64,${data}`;
        await image.decode();return image;
      };
      const nativeImage=await decode(input.nativeData);
      const webImage=await decode(input.webData);
      const canvas=document.createElement('canvas');
      canvas.width=432;canvas.height=96;
      const context=canvas.getContext('2d')!;
      context.drawImage(nativeImage,0,0);
      const nativePixels=context.getImageData(0,0,432,96).data;
      context.clearRect(0,0,432,96);
      context.drawImage(
        webImage,input.layout.panelX,input.layout.panelY,
        432,96,0,0,432,96
      );
      const webPixels=context.getImageData(0,0,432,96).data;
      let exact=0;
      for(let index=0;index<nativePixels.length;index+=4){
        if(
          nativePixels[index]===webPixels[index]
          &&nativePixels[index+1]===webPixels[index+1]
          &&nativePixels[index+2]===webPixels[index+2]
        )exact++;
      }
      return exact/(432*96);
    },{
      nativeData,webData:stageCapture.images[stage],
      layout:stageCapture.layout
    });
    nativeChoiceParity.push({stage,exactRatio:parity});
  }
  expect(nativeChoiceParity).toHaveLength(15);
  expect(Math.min(...nativeChoiceParity.map(row=>row.exactRatio)))
    .toBeGreaterThanOrEqual(0.94);
  const nativePaletteParity:Array<{stage:number;exactRatio:number}>=[];
  for(let stage=15;stage>=1;stage--){
    const nativeData=readFileSync(
      `tests/fixtures/native-choice-panel/stage-${String(stage).padStart(2,'0')}.png`
    ).toString('base64');
    const parity=await page.evaluate(async input=>{
      const decode=async(data:string)=>{
        const image=new Image();image.src=data.startsWith('data:')
          ?data:`data:image/png;base64,${data}`;
        await image.decode();return image;
      };
      const nativeImage=await decode(input.nativeData);
      const webImage=await decode(input.webData);
      const canvas=document.createElement('canvas');
      canvas.width=432;canvas.height=96;
      const context=canvas.getContext('2d')!;
      context.drawImage(nativeImage,0,0);
      const nativePixels=context.getImageData(0,0,432,96).data;
      context.clearRect(0,0,432,96);
      context.drawImage(
        webImage,input.layout.panelX,input.layout.panelY,
        432,96,0,0,432,96
      );
      const webPixels=context.getImageData(0,0,432,96).data;
      let exact=0;
      for(let index=0;index<nativePixels.length;index+=4){
        if(
          nativePixels[index]===webPixels[index]
          &&nativePixels[index+1]===webPixels[index+1]
          &&nativePixels[index+2]===webPixels[index+2]
        )exact++;
      }
      return exact/(432*96);
    },{
      nativeData,webData:stageCapture.exactImages[stage],
      layout:stageCapture.layout
    });
    nativePaletteParity.push({stage,exactRatio:parity});
  }
  expect(nativePaletteParity).toHaveLength(15);
  expect(Math.min(...nativePaletteParity.map(row=>row.exactRatio)))
    .toBe(1);
  const choiceStyle=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const state=renderer.nativeDialogueState();
    const layout=state.layout;
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const pixel=(x:number,y:number)=>
      Array.from(context.getImageData(x,y,1,1).data);
    const palette=renderer.scenePalette;
    const normalTextColor=Array.from(
      palette.slice(0x1f*3,0x1f*3+3),(value:number)=>value*0x10
    );
    const firstRow=renderer.nativeDialogueChoiceLayout([
      '接受选项','拒绝选项'
    ])[0];
    const rowImage=context.getImageData(
      firstRow.x,firstRow.y,firstRow.width,firstRow.height
    ).data;
    let normalTextPixels=0;
    for(let offset=0;offset<rowImage.length;offset+=4){
      if(
        rowImage[offset]===normalTextColor[0]
        &&rowImage[offset+1]===normalTextColor[1]
        &&rowImage[offset+2]===normalTextColor[2]
      )normalTextPixels++;
    }
    return{
      state,
      topEdge:pixel(layout.panelX,layout.panelY-1),
      bottomEdges:[0,1,2].map(edge=>
        pixel(layout.panelX,layout.panelY+layout.height+edge)
      ),
      face:pixel(layout.panelX+4,layout.panelY+4),
      selectedTileBase:pixel(layout.panelX+20,layout.panelY+3),
      selectedTileBaseColor:Array.from(
        palette.slice(0x15*3,0x15*3+3),(value:number)=>value*0x10
      ),
      textSurface:pixel(layout.panelX+0x72,layout.panelY+0x1c),
      normalTextPixels
    };
  });
  expect(choiceStyle.state).toMatchObject({
    choices:2,layout:{width:432,height:96,activeCharacter:false}
  });
  expect(choiceStyle.topEdge).toEqual([224,224,224,255]);
  expect(choiceStyle.bottomEdges).toEqual([
    [144,144,144,255],[112,112,112,255],[80,80,80,255]
  ]);
  expect(choiceStyle.face).toEqual([208,208,208,255]);
  expect(choiceStyle.selectedTileBase.slice(0,3))
    .toEqual(choiceStyle.selectedTileBaseColor);
  expect(choiceStyle.textSurface).toEqual([240,240,240,255]);
  expect(choiceStyle.normalTextPixels).toBeGreaterThan(20);
  await page.screenshot({path:'test-results/native-choice-panel.png'});
});

test('new-game R_00 reaches the native choice with captured scene state',async({page})=>{
  test.setTimeout(150_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?newGame=1&mute=1&rngSeed=0');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.renderer
  ));
  const targetChoice=nativeChoicePanelChoices.join('\n');
  await page.evaluate(targetChoice=>{
    const renderer=(window as any).nativePort.renderer;
    const showChoices=renderer.showNativeDialogueChoices.bind(renderer);
    let timer:number|undefined;
    renderer.showNativeDialogueChoices=(options:string[],defaultChoice?:number)=>{
      const result=showChoices(options,defaultChoice);
      if(options.join('\n')===targetChoice){
        (window as any).__newGameChoiceReached={options,defaultChoice};
        if(timer!==undefined)window.clearInterval(timer);
        (window as any).__newGameChoiceTimer=undefined;
      }
      return result;
    };
    timer=window.setInterval(()=>{
      if((window as any).__newGameChoiceReached)return;
      const choice=document.querySelector<HTMLButtonElement>(
        '#dialogue-choices button'
      );
      const canvas=document.querySelector<HTMLCanvasElement>('#battle');
      const state=(window as any).nativePort?.renderer?.nativeDialogueState?.();
      if(state?.choices&&choice){
        choice.click();
      }else if(state&&canvas){
        canvas.dispatchEvent(new PointerEvent('pointerdown',{
          bubbles:true,button:0
        }));
      }
    },30);
    (window as any).__newGameChoiceTimer=timer;
  },targetChoice);
  try{
    await expect.poll(()=>page.evaluate(
      ()=>(window as any).__newGameChoiceReached?.options
    ),{timeout:120_000,intervals:[100]}).toEqual(nativeChoicePanelChoices);
  }finally{
    await page.evaluate(()=>{
      if((window as any).__newGameChoiceTimer!==undefined){
        window.clearInterval((window as any).__newGameChoiceTimer);
      }
    });
  }
  const actual=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    if(renderer.dialogueChoiceFadeTimer!==undefined){
      window.clearTimeout(renderer.dialogueChoiceFadeTimer);
      renderer.dialogueChoiceFadeTimer=undefined;
    }
    const memory=(window as any).nativePort.state.memory;
    const readRange=(address:number,size:number)=>Array.from(
      memory.bytes.subarray(address-memory.base,address-memory.base+size)
    );
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const images:Record<number,string>={};
    for(let stage=15;stage>=1;stage--){
      renderer.dialogueChoiceFadeFrame=stage;
      renderer.draw();
      images[stage]=canvas.toDataURL('image/png');
    }
    const layout=renderer.nativeDialogueState()!.layout!;
    return{
      state:renderer.nativeDialogueState(),
      reached:(window as any).__newGameChoiceReached,
      characterBytes:readRange(0x004a1b68,0x48),
      commonBytes:readRange(0x004b0770,0x2a8),
      palette:Array.from(renderer.nativeScenePalette as number[]),
      lookup:Array.from(renderer.nativePaletteLookup as Uint8Array),
      images,layout
    };
  });
  expect(actual.reached.options).toEqual(nativeChoicePanelChoices);
  expect(actual.state).toMatchObject({choices:2,text:'请选择'});
  console.log('R00 actual character bytes',JSON.stringify(actual.characterBytes));
  console.log('R00 expected character bytes',JSON.stringify(nativeChoicePanelFixture.characterBytes));
  expect(actual.characterBytes).toEqual(nativeChoicePanelFixture.characterBytes);
  expect(actual.commonBytes).toEqual(nativeChoicePanelFixture.commonBytes);
  expect(actual.palette).toEqual(nativeChoicePanelFixture.destinationPalette);
  expect(actual.lookup).toEqual(nativeChoicePanelFixture.destinationLookup);
  const parity:Array<{stage:number;exactRatio:number}>= [];
  for(let stage=15;stage>=1;stage--){
    const nativeData=readFileSync(
      `tests/fixtures/native-choice-panel/stage-${String(stage).padStart(2,'0')}.png`
    ).toString('base64');
    const webData=(actual.images as unknown as Record<string,string>)[
      String(stage)
    ];
    if(!webData)throw new Error(`Missing Web choice stage ${stage}`);
    const exactRatio=await page.evaluate(async input=>{
      const decode=async(data:string)=>{
        const image=new Image();
        image.src=data.startsWith('data:')
          ?data:`data:image/png;base64,${data}`;
        await image.decode();
        return image;
      };
      const nativeImage=await decode(input.nativeData);
      const webImage=await decode(input.webData);
      const canvas=document.createElement('canvas');
      canvas.width=432;canvas.height=96;
      const context=canvas.getContext('2d')!;
      context.drawImage(nativeImage,0,0);
      const nativePixels=context.getImageData(0,0,432,96).data;
      context.clearRect(0,0,432,96);
      context.drawImage(
        webImage,input.layout.panelX,input.layout.panelY,432,96,0,0,432,96
      );
      const webPixels=context.getImageData(0,0,432,96).data;
      let exact=0;
      for(let index=0;index<nativePixels.length;index+=4){
        if(nativePixels[index]===webPixels[index]
          &&nativePixels[index+1]===webPixels[index+1]
          &&nativePixels[index+2]===webPixels[index+2])exact++;
      }
      return exact/(432*96);
    },{
      nativeData,webData,layout:actual.layout
    });
    parity.push({stage,exactRatio});
  }
  expect(parity).toHaveLength(15);
  expect(Math.min(...parity.map(row=>row.exactRatio))).toBe(1);
  expect(errors).toEqual([]);
});

test('native resource 320 numeric dialog accepts exact range input',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?skipStory=1',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const initial=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    (window as any).__nativeNumericResult=renderer.showNativeNumericDialog({
      value:5,min:1,max:99,mode:1,itemId:76
    });
    return renderer.nativeNumericDialogState();
  });
  expect(initial).toEqual({value:5,min:1,max:99,mode:1,itemId:76});
  await page.screenshot({path:'test-results/s00-numeric-dialog.png'});
  await page.keyboard.press('Digit9');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(
    ()=>(window as any).__nativeNumericResult
  )).toEqual({value:60,accepted:true});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeNumericDialogState()
  )).toBeUndefined();
});

test('native resource 346 compact confirmation follows 0x46D9A4',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const initial=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    (window as any).__nativeCompactResult=
      renderer.showNativeCompactConfirm('\u786e\u8ba4\u64cd\u4f5c',1);
    return renderer.nativeCompactConfirmState();
  });
  expect(initial).toEqual({
    text:'\u786e\u8ba4\u64cd\u4f5c',
    mode:1,
    resourceId:346,
    controllerMode:1
  });
  expect(await page.evaluate(()=>{
    const frame=document.querySelector<HTMLElement>('.native-window-frame')!;
    return{
      mode:frame.dataset.nativeCursor,
      cursor:frame.style.getPropertyValue('--native-cursor')
    };
  })).toEqual({
    mode:'custom',
    cursor:expect.stringContaining('cursor-007d.png')
  });
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(346);
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const context=renderer.canvas.getContext('2d');
    const pixel=(px:number,py:number)=>
      [...context.getImageData(px,py,1,1).data];
    return{
      caption:pixel(x+5,y+5),
      frame:pixel(x+1,y+borderY+10),
      client:pixel(x+borderX+3,y+borderY+3)
    };
  })).toEqual({
    caption:[243,243,243,255],
    frame:[0,0,0,255],
    client:[255,255,255,255]
  });
  await page.screenshot({path:'test-results/s00-compact-confirm.png'});
  await page.keyboard.press('Enter');
  expect(await page.evaluate(
    ()=>(window as any).__nativeCompactResult
  )).toEqual({accepted:true,mode:1});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeCompactConfirmState()
  )).toBeUndefined();
  expect(await page.evaluate(()=>document.querySelector<HTMLElement>(
    '.native-window-frame'
  )!.dataset.nativeCursor)).toBe('system');

  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    (window as any).__nativeCompactResult=
      renderer.showNativeCompactConfirm('\u53d6\u6d88\u64cd\u4f5c',2);
  });
  await page.keyboard.press('Escape');
  expect(await page.evaluate(
    ()=>(window as any).__nativeCompactResult
  )).toEqual({accepted:false,mode:2});
});

test('native resource 297 materializes four floating command windows',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeFloatingCommandsState()
      .initialized
  )).toBe(true);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer
      .nativeEffectObjectInitializationState()
  )).toMatchObject({
    rebuildObjects:0,
    suppressionFlag:0,
    calls:expect.arrayContaining([
      '42739b','4281b3','41e405','47650f','476612','42f699','419d22'
    ])
  });
  const state=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.showNativeFloatingCommands(600,300);
    return renderer.nativeFloatingCommandsState();
  });
  expect(state).toMatchObject({
    initialized:true,x:600,y:300,
    flags:{flag14:1,flag18:1,flag1c:1,flag10:0}
  });
  expect(state.windows).toEqual([
    {
      index:0,resourceId:342,procedure:'0x4195AF',visible:true,
      x:550,y:250,width:50,height:50,
      asset:'/assets/native-opening/opening-child-0156.png'
    },
    {
      index:1,resourceId:343,procedure:'0x4199CB',visible:true,
      x:500,y:250,width:50,height:50,
      asset:'/assets/native-opening/opening-child-0157.png'
    },
    {
      index:2,resourceId:344,procedure:'0x419AE8',visible:true,
      x:450,y:250,width:50,height:50,
      asset:'/assets/native-opening/opening-child-0158.png'
    },
    {
      index:3,resourceId:341,procedure:'0x419C05',visible:true,
      x:400,y:250,width:50,height:50,
      asset:'/assets/native-opening/opening-child-0155.png'
    }
  ]);
  await page.screenshot({path:'test-results/s00-floating-commands.png'});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.hideNativeFloatingCommands();
    return renderer.nativeFloatingCommandsState().windows.every(
      (window:any)=>!window.visible
    );
  })).toBe(true);
});

test('native resource 193 main menu exposes the four original commands',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const control=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    (window as any).__nativeMainMenuCommand=0;
    renderer.showNativeMainMenu((command:number)=>{
      (window as any).__nativeMainMenuCommand=command;
    });
    const template=renderer.toolbarDialogTemplates.get(193);
    const rect=template.controls.find(
      (row:any)=>row.id===1058
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      visible:renderer.nativeMainMenuState().visible,
      se04Prepared:(window as any).nativePort.audio.hasPrepared(4),
      ids:template.controls.map((row:any)=>row.id),
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+rect[0]+rect[2]/2,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+rect[1]+rect[3]/2
    };
  });
  expect(control.visible).toBe(true);
  expect(control.se04Prepared).toBe(true);
  expect(control.ids).toEqual([1027,1028,1058,1059]);
  await page.screenshot({path:'test-results/s00-main-menu.png'});
  const mainMenuClient=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [clientWidth,clientHeight]=template.nativeClientPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const output=document.createElement('canvas');
    output.width=clientWidth;output.height=clientHeight;
    output.getContext('2d')!.drawImage(
      renderer.canvas,originX+borderX,originY+borderY,
      clientWidth,clientHeight,0,0,clientWidth,clientHeight
    );
    return {width:clientWidth,height:clientHeight,url:output.toDataURL('image/png')};
  });
  expect(mainMenuClient).toMatchObject({width:203,height:143});
  writeFileSync(
    'test-results/native-main-menu-client-web.png',
    Buffer.from(mainMenuClient.url.split(',')[1]!, 'base64')
  );
  const mainMenuWindow=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const output=document.createElement('canvas');
    output.width=windowWidth;output.height=windowHeight;
    output.getContext('2d')!.drawImage(
      renderer.canvas,originX,originY,windowWidth,windowHeight,
      0,0,windowWidth,windowHeight
    );
    return {width:windowWidth,height:windowHeight,url:output.toDataURL('image/png')};
  });
  expect(mainMenuWindow).toMatchObject({width:209,height:172});
  writeFileSync(
    'test-results/native-main-menu-window-web.png',
    Buffer.from(mainMenuWindow.url.split(',')[1]!, 'base64')
  );
  const mainMenuInactiveWindow=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    renderer.nativeWindowActive=false;
    renderer.draw();
    const output=document.createElement('canvas');
    output.width=windowWidth;output.height=windowHeight;
    output.getContext('2d')!.drawImage(
      renderer.canvas,originX,originY,windowWidth,windowHeight,
      0,0,windowWidth,windowHeight
    );
    renderer.nativeWindowActive=true;
    renderer.draw();
    return {width:windowWidth,height:windowHeight,url:output.toDataURL('image/png')};
  });
  expect(mainMenuInactiveWindow).toMatchObject({width:209,height:172});
  writeFileSync(
    'test-results/native-main-menu-window-inactive-web.png',
    Buffer.from(mainMenuInactiveWindow.url.split(',')[1]!, 'base64')
  );
  const metrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  const controlX=metrics.rect.left
    +control.x*metrics.rect.width/metrics.width;
  const controlY=metrics.rect.top
    +control.y*metrics.rect.height/metrics.height;
  await page.mouse.move(controlX,controlY);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeMainMenuPointerState()
  )).toEqual({hover:1058,pressed:undefined});
  await page.mouse.down();
  expect(await page.evaluate(()=>({
    command:(window as any).__nativeMainMenuCommand,
    pointer:(window as any).nativePort.renderer.nativeMainMenuPointerState()
  }))).toEqual({command:0,pointer:{hover:1058,pressed:1058}});
  await page.mouse.up();
  expect(await page.evaluate(
    ()=>(window as any).__nativeMainMenuCommand
  )).toBe(1058);
  await page.evaluate(()=>{
    (window as any).__nativeMainMenuCommand=0;
  });
  await page.mouse.move(controlX,controlY);
  await page.mouse.down();
  await page.mouse.move(metrics.rect.left+1,metrics.rect.top+1);
  await page.mouse.up();
  expect(await page.evaluate(()=>({
    command:(window as any).__nativeMainMenuCommand,
    pointer:(window as any).nativePort.renderer.nativeMainMenuPointerState()
  }))).toEqual({command:0,pointer:{hover:undefined,pressed:undefined}});
});

test('native shop resources 327, 328 and 329 use their measured clients',async({page})=>{
  test.setTimeout(180_000);
  const expected={
    327:{title:'\u4e70\u8fdb',width:606,height:380,clientWidth:590,clientHeight:341},
    328:{title:'\u88c5\u5907',width:606,height:377,clientWidth:590,clientHeight:338},
    329:{title:'\u5356\u51fa',width:492,height:380,clientWidth:476,clientHeight:341}
  } as const;
  const comboButtonHashes={
    327:'ec1ebf291768f6032fd62adf61d18e735848a2be59d529e6287819eeaeda0af6',
    328:'93c59b7edc13aa66661f90b1771dc3e0741902ee5ca1fd84bd4119fb654a34ee'
  } as const;
  for(const resourceId of [327,328,329] as const){
    await page.goto(`/?scenario=0&skipStory=1&shop=${resourceId}`,{
      waitUntil:'domcontentloaded',timeout:120_000
    });
    await expect.poll(
      ()=>page.evaluate(
        ()=>(window as any).nativePort?.renderer.nativeShopState()
      ),
      {timeout:45_000}
    ).toMatchObject({
      resourceId,...expected[resourceId],rowCount:expect.any(Number),
      nativeDialog:{
        resourceId,
        procedure:resourceId===327?'0x0046CE1C'
          :resourceId===329?'0x0046CEA9':'0x0046CF36',
        initialized:true,
        controllerBound:true,
        closeRequested:false,
        closed:false,
        messages:[0x110]
      }
    });
    if(resourceId!==329){
      expect(await page.evaluate(
        ()=>(window as any).nativePort.renderer.nativeShopState().rowCount
      )).toBeGreaterThan(0);
      expect(await page.evaluate(async()=>{
        const renderer=(window as any).nativePort.renderer;
        const template=renderer.toolbarDialogTemplates.get(
          renderer.nativeShopState().resourceId
        );
        const combo=template.controls.find(
          (control:any)=>control.id===1098
        ).nativeRectPixels;
        const [windowWidth,windowHeight]=template.nativeWindowPixels;
        const [borderX,borderY]=template.nativeClientOriginPixels;
        const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
        const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
        const pixels=renderer.canvas.getContext('2d').getImageData(
          originX+borderX+combo[0]+combo[2]-19,
          originY+borderY+combo[1],19,combo[3]
        ).data;
        const digest=await crypto.subtle.digest('SHA-256',pixels);
        return [...new Uint8Array(digest)]
          .map(value=>value.toString(16).padStart(2,'0')).join('');
      })).toBe(comboButtonHashes[resourceId]);
      expect(await page.evaluate(resourceId=>{
        const renderer=(window as any).nativePort.renderer;
        const template=renderer.toolbarDialogTemplates.get(resourceId);
        const combo=template.controls.find(
          (control:any)=>control.id===1098
        ).nativeRectPixels;
        const field=renderer.nativeShopComboFields.get(resourceId);
        if(!field)return -1;
        const [windowWidth,windowHeight]=template.nativeWindowPixels;
        const [borderX,borderY]=template.nativeClientOriginPixels;
        const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
        const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
        const actual=renderer.canvas.getContext('2d').getImageData(
          originX+borderX+combo[0],originY+borderY+combo[1],
          combo[2],combo[3]
        ).data;
        const source=document.createElement('canvas');
        source.width=field.naturalWidth;
        source.height=field.naturalHeight;
        const sourceContext=source.getContext('2d')!;
        sourceContext.drawImage(field,0,0);
        const expected=sourceContext.getImageData(
          0,0,combo[2],combo[3]
        ).data;
        let mismatches=0;
        for(let y=0;y<combo[3];y++){
          for(let x=0;x<combo[2];x++){
            if(x>=4&&x<120&&y>=4&&y<20)continue;
            const offset=(y*combo[2]+x)*4;
            for(let channel=0;channel<4;channel++){
              if(actual[offset+channel]!==expected[offset+channel]){
                mismatches++;
                break;
              }
            }
          }
        }
        return mismatches;
      },resourceId)).toBe(0);
    }
    await page.screenshot({
      path:`test-results/s00-shop-${resourceId}.png`
    });
  }

  await page.goto('/?scenario=0&skipStory=1&shop=327',{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.renderer.nativeShopState()
    )),
    {timeout:45_000}
  ).toBe(true);
  const shopRowBackground=(row:number)=>page.evaluate(row=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2)
      +borderX+list[0]+list[2]-24;
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2)
      +borderY+list[1]+18+row*16+1;
    return [...renderer.canvas.getContext('2d').getImageData(x,y,1,1).data];
  },row);
  const rowPoint=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)
          +borderX+list[0]+24)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)
          +borderY+list[1]+18+24)*metrics.rect.height/metrics.height
    };
  });
  // 0x46A1A3 supplies DRAWITEMSTRUCT.rcItem phase (0, itemIndex*16) to
  // 0x40AD27. At this sample point the even row lands on brush index 20
  // (white); index 22/#e0 belongs to a different pattern position.
  expect(await shopRowBackground(0)).toEqual([255,255,255,255]);
  expect(await shopRowBackground(1)).toEqual([209,209,209,255]);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().comboEnabled
  )).toBe(true);
  await page.mouse.move(rowPoint.x,rowPoint.y);
  expect(await shopRowBackground(1)).toEqual([17,104,157,255]);
  await page.screenshot({path:'test-results/s00-shop-row-hover.png'});
  const metrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  await page.mouse.move(metrics.rect.left+5,metrics.rect.top+5);
  expect(await shopRowBackground(1)).toEqual([209,209,209,255]);
  await page.mouse.click(rowPoint.x,rowPoint.y);
  expect(await page.evaluate(()=>{
    const state=(window as any).nativePort.renderer.nativeShopState();
    return{
      selectedRow:state.selectedRow,
      nativeSelectedRow:state.nativeDialog.selectedRow
    };
  })).toEqual({selectedRow:1,nativeSelectedRow:1});
  await page.mouse.move(metrics.rect.left+5,metrics.rect.top+5);
  expect(await shopRowBackground(1)).toEqual([209,209,209,255]);
  const comboPoint=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const combo=template.controls.find(
      (control:any)=>control.id===1098
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)
          +borderX+combo[0]+combo[2]/2)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)
          +borderY+combo[1]+combo[3]/2)*metrics.rect.height/metrics.height
    };
  });
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=(window as any).nativePort.renderer;
    renderer.shopView={...renderer.shopView,comboEnabled:false};
    renderer.draw();
  });
  const disabledComboPixels=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const combo=template.controls.find(
      (control:any)=>control.id===1098
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const x=Math.trunc((renderer.canvas.width-windowWidth)/2)+borderX+combo[0];
    const y=Math.trunc((renderer.canvas.height-windowHeight)/2)+borderY+combo[1];
    const context=renderer.canvas.getContext('2d');
    return [[0,0],[1,1],[60,5],[134,5],[140,14]].map(([dx,dy])=>
      [...context.getImageData(x+dx,y+dy,1,1).data]
    );
  });
  expect(disabledComboPixels).toEqual([
    [204,204,204,255],[223,223,223,255],[240,240,240,255],
    [255,255,255,255],[136,136,136,255]
  ]);
  await page.mouse.click(comboPoint.x,comboPoint.y);
  expect(await page.evaluate(()=>{
    const state=(window as any).nativePort.renderer.nativeShopState();
    return{comboOpen:state.comboOpen,comboEnabled:state.comboEnabled};
  })).toEqual({comboOpen:false,comboEnabled:false});
  await page.mouse.click(rowPoint.x,rowPoint.y,{button:'right'});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toBeUndefined();
});

test('shop character detail applies live actor combat modifiers',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    memory.writeU8(0x004ac63c,3);
    const roster=port.session.nativeShopRoster();
    const selected=roster[0];
    const unit=port.state.units.find((candidate:any)=>{
      const address=0x004b2c50+candidate.slot*0x24;
      return (memory.readU16(address)&0xfff)===selected.unitId;
    });
    if(!unit)throw new Error('Missing live shop actor');
    const address=0x004b2c50+unit.slot*0x24;
    memory.writeU8(address+0x0c,2);
    memory.writeU8(address+0x10,77);
    memory.writeU8(address+0x14,13);
    for(const offset of [0x18,0x19,0x1a,0x1b,0x1c]){
      memory.writeU8(address+offset,3);
    }
    return {unitId:selected.unitId,slot:unit.slot};
  });
  await page.locator('[data-shop-resource="327"]').evaluate(
    (button:HTMLButtonElement)=>button.click()
  );
  await expect.poll(()=>page.evaluate(()=>{
    const character=(window as any).nativePort.renderer.shopView?.character;
    return character?{unitId:character.unitId}:undefined;
  }),{timeout:20_000}).toEqual({unitId:setup.unitId});
  const base=await page.evaluate(()=>{
    const character=(window as any).nativePort.renderer.shopView.character;
    return{
      attack:character.attack,spirit:character.spirit,
      defense:character.defense,agility:character.agility,
      luck:character.luck
    };
  });
  await page.evaluate(({slot})=>{
    const port=(window as any).nativePort;
    port.renderer.hideNativeShop();
    const address=0x004b2c50+slot*0x24;
    for(const [offset,value] of [[0x18,4],[0x19,4],[0x1a,3],
      [0x1b,4],[0x1c,4]] as const){
      port.state.memory.writeU8(address+offset,value);
    }
  },{slot:setup.slot});
  await page.locator('[data-shop-resource="327"]').evaluate(
    (button:HTMLButtonElement)=>button.click()
  );
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.shopView?.character
  )),{timeout:20_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const character=(window as any).nativePort.renderer.shopView.character;
    return{
      hp:character.hp,mp:character.mp,
      attack:character.attack,spirit:character.spirit,
      defense:character.defense,agility:character.agility,
      luck:character.luck
    };
  })).toEqual({
    hp:77,mp:13,
    attack:Math.min(400,Math.floor(base.attack*12/10)),
    spirit:base.spirit,
    defense:Math.min(400,Math.floor(base.defense*12/10)),
    agility:Math.min(400,Math.floor(base.agility*12/10)),
    luck:Math.min(400,Math.floor(base.luck*12/10))
  });
});

test('native equipment purchase commits cash and inserts a 200-slot record through 0x4684CC',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const before=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    session.nativeCommonRecord.bytes.fill(
      0xff,0x13,0x13+200*3
    );
    session.money=1000;
    return {
      money:session.money,
      owned:session.nativeOwnedEquipmentRows()
    };
  });
  expect(before).toEqual({money:1000,owned:[]});
  await page.locator('[data-shop-resource="327"]').click();
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort
    .renderer.nativeShopState()?.resourceId),{timeout:15_000}).toBe(327);
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)
          +borderX+list[0]+24)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)
          +borderY+list[1]+18+8)*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    money:(window as any).nativePort.session.money,
    owned:(window as any).nativePort.session.nativeOwnedEquipmentRows()
  })),{timeout:15_000}).toEqual({
    money:500,
    owned:[{tripleIndex:0,itemId:0,level:1,experience:0}]
  });
});

test('native shop and strategy dialogs map Escape to the dialog cancel command',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&strategyDetail=10');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer.nativeStrategyDetailState()
  )),{timeout:45_000}).toBe(true);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyDetailState()
  )).toBeUndefined();

  await page.goto('/?scenario=0&skipStory=1&shop=329');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer.nativeShopState()
  )),{timeout:45_000}).toBe(true);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toBeUndefined();
});

test('native shop list supports keyboard row navigation and scrolling',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&shop=327');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort?.renderer.nativeShopState()
  ),{timeout:45_000}).toMatchObject({resourceId:327});
  const count=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().rowCount
  );
  const scrollPhase=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const list=template.controls.find((control:any)=>control.id===1457)
      .nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const rowHeight=16;
    const firstTop=borderY+list[1]+1+16;
    const dx=79;
    const dy=6;
    const read=(scroll:number)=>{
      renderer.shopView={...renderer.shopView,scroll};
      renderer.draw();
      const x=originX+borderX+list[0]+80;
      const y=originY+firstTop+dy;
      const actual=[...renderer.canvas.getContext('2d')
        .getImageData(x,y,1,1).data];
      const kind=scroll%2===0?'normalEven':'normalOdd';
      const pattern=renderer.nativeListSurfaceImage(kind);
      const source=pattern.getContext('2d').getImageData(
        dx%pattern.width,
        (scroll*rowHeight+dy)%pattern.height,
        1,1
      ).data;
      return {actual,expected:[...source]};
    };
    const initial=read(0);
    const scrolled=read(2);
    renderer.shopView={...renderer.shopView,scroll:0};
    renderer.draw();
    return {initial,scrolled};
  });
  expect(scrollPhase.initial.actual).toEqual(scrollPhase.initial.expected);
  expect(scrollPhase.scrolled.actual).toEqual(scrollPhase.scrolled.expected);
  await page.keyboard.press('End');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({selectedRow:count-1});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().scroll
  )).toBeGreaterThan(0);
  const endPhase=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const state=renderer.nativeShopState();
    const template=renderer.toolbarDialogTemplates.get(state.resourceId);
    const list=template.controls.find((control:any)=>control.id===1457)
      .nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const firstTop=borderY+list[1]+1+16;
    const dx=79,dy=6;
    const x=originX+borderX+list[0]+80;
    const y=originY+firstTop+dy;
    renderer.draw();
    const actual=[...renderer.canvas.getContext('2d')
      .getImageData(x,y,1,1).data];
    const kind=state.scroll%2===0?'normalEven':'normalOdd';
    const pattern=renderer.nativeListSurfaceImage(kind);
    const expected=[...pattern.getContext('2d').getImageData(
      dx%pattern.width,
      (state.scroll*16+dy)%pattern.height,
      1,1
    ).data];
    return {actual,expected,scroll:state.scroll};
  });
  expect(endPhase.scroll).toBeGreaterThan(0);
  expect(endPhase.actual).toEqual(endPhase.expected);
  await page.keyboard.press('Home');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({selectedRow:0,scroll:0});
  await page.keyboard.press('ArrowDown');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().selectedRow
  )).toBe(1);
});

test('native shop ComboBox normal rows match complete owner-draw composites',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&shop=327');
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort
    ?.renderer.nativeShopState()?.resourceId),{timeout:45_000}).toBe(327);
  const points=await page.evaluate((rows)=>{
    const renderer=(window as any).nativePort.renderer;
    const roster=(window as any).nativePort.session.nativeShopRoster();
    const characters=rows.map((row,index)=>{
      const sample=roster.find((entry:any)=>entry.classId===row.classId)
        ??roster[index%roster.length];
      return {
        ...sample,unitId:1000+index,name:row.nameText,className:row.className,
        classId:row.classId,level:row.level
      };
    });
    renderer.shopView={
      ...renderer.shopView,characters,character:characters[0],
      selectedCharacterIndex:0,comboEnabled:true
    };
    renderer.draw();
    const template=renderer.toolbarDialogTemplates.get(327);
    const combo=template.controls.find(
      (control:any)=>control.id===1098
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    return {
      click:{
        x:metrics.rect.left
          +(Math.trunc((metrics.width-windowWidth)/2)+borderX
            +combo[0]+combo[2]/2)*metrics.rect.width/metrics.width,
        y:metrics.rect.top
          +(Math.trunc((metrics.height-windowHeight)/2)+borderY
            +combo[1]+combo[3]/2)*metrics.rect.height/metrics.height
      },
      rowX:originX+borderX+combo[0],
      rowY:originY+borderY+combo[1]+combo[3]+5,
      count:rows.length,width:rows[0].width,height:rows[0].height
    };
  },nativeShopComboRows.rows);
  await page.mouse.click(points.click.x,points.click.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().comboOpen
  )).toBe(true);
  const actual=await page.evaluate(({rowX,rowY,count,width,height})=>{
    const renderer=(window as any).nativePort.renderer;
    const context=renderer.canvas.getContext('2d');
    return Array.from({length:count},(_,index)=>[...context.getImageData(
      rowX,rowY+index*height,width,height
    ).data]);
  },points);
  for(const native of nativeShopComboRows.rows){
    const expected=[...Buffer.from(native.rgbaBase64,'base64')];
    const received=actual[native.itemIndex]!;
    expect(received,`row ${native.itemIndex}`).toEqual(expected);
  }
});

test('native equipment shop lists and equips owned 200-slot records through 0x468D7E',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const owned=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    const common=session.nativeCommonRecord;
    const memory=session.state.memory;
    const base=0x004a1b68;
    const second=0x50;
    const baseOffset=base-memory.base;
    memory.bytes.copyWithin(
      baseOffset+second*0x48,baseOffset,baseOffset+0x48
    );
    memory.writeU16(base+second*0x48,second);
    memory.writeU8(base+second*0x48+0x2a,0);
    common.bytes.fill(0xff,0x13,0x13+200*3);
    common.bytes.set([0,3,10],0x13);
    common.bytes.set([10,2,0],0x16);
    common.bytes.set([87,0,0],0x19);
    return (window as any).nativePort.session.nativeOwnedEquipmentRows();
  });
  expect(owned).toEqual([
    {tripleIndex:0,itemId:0,level:3,experience:10},
    {tripleIndex:1,itemId:10,level:2,experience:0}
  ]);
  await page.locator('[data-shop-resource="328"]').click();
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()?.resourceId
  )).toBe(328);
  const shopCharacters=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    const renderer=(window as any).nativePort.renderer;
    return {
      ids:session.nativeShopRoster().map(
        (entry:any)=>entry.unitId
      ),
      state:renderer.nativeShopState()
    };
  });
  expect(shopCharacters.ids.length).toBeGreaterThan(1);
  expect(shopCharacters.state).toMatchObject({
    characterUnitId:shopCharacters.ids[0],canPrevious:false,canNext:true
  });
  const comboPoints=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(328);
    const combo=template.controls.find(
      (control:any)=>control.id===1098
    ).nativeRectPixels;
    const controls=new Map(template.controls.map(
      (control:any)=>[control.id,control.nativeRectPixels]
    ));
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const point=(x:number,y:number)=>({
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)+borderX+x)
        *metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)+borderY+y)
        *metrics.rect.height/metrics.height
    });
    const previous:any=controls.get(1027);
    return {
      combo:point(combo[0]+combo[2]/2,combo[1]+combo[3]/2),
      secondRow:point(
        combo[0]+combo[2]/2,combo[1]+combo[3]+5+14+7
      ),
      previous:point(
        previous[0]+previous[2]/2,previous[1]+previous[3]/2
      )
    };
  });
  await page.mouse.click(comboPoints.combo.x,comboPoints.combo.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().comboOpen
  )).toBe(true);
  await page.mouse.move(comboPoints.secondRow.x,comboPoints.secondRow.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().comboHover
  )).toBe(1);
  await page.mouse.click(comboPoints.secondRow.x,comboPoints.secondRow.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({
    comboOpen:false,characterUnitId:shopCharacters.ids[1]
  });
  await page.mouse.click(comboPoints.previous.x,comboPoints.previous.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().characterUnitId
  )).toBe(shopCharacters.ids[0]);
  const nextCharacterPoint=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(328);
    const rect=template.controls.find(
      (control:any)=>control.id===1028
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)+borderX+rect[0]+rect[2]/2)
        *metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)+borderY+rect[1]+rect[3]/2)
        *metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(nextCharacterPoint.x,nextCharacterPoint.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({
    resourceId:328,rowCount:2,characterUnitId:shopCharacters.ids[1],
    canPrevious:true
  });
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(328);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)
          +borderX+list[0]+24)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)
          +borderY+list[1]+18+8)*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(unitId=>{
    const memory=(window as any).nativePort.session.state.memory;
    const address=0x004a1b68+unitId*0x48+0x2e;
    return Array.from(memory.bytes.subarray(
      address-memory.base,address-memory.base+3
    ));
  },shopCharacters.ids[1])).toEqual([0,3,10]);
});

test('equipment shop includes reserve records and returns displaced gear through 0x46BC8D',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const reserveCharacterIndex=0xa8;
  const reserveUnitId=await page.evaluate(index=>{
    const session=(window as any).nativePort.session;
    const memory=session.state.memory;
    const base=0x004a1b68;
    const size=0x48;
    const baseOffset=base-memory.base;
    memory.bytes.copyWithin(
      baseOffset+index*size,baseOffset,baseOffset+size
    );
    memory.writeU16(base+index*size,index);
    memory.writeU8(base+index*size+0x2a,0);
    memory.writeBytes(base+index*size+8,Uint8Array.of(
      0xb9,0xd8,0xd3,0xf0,0
    ));
    memory.writeU8(base+index*size+0x2b,3);
    memory.writeU8(base+index*size+0x2c,15);
    for(let slot=0;slot<3;slot++){
      memory.writeU8(base+index*size+0x2e+slot*3,0xff);
      memory.writeU8(base+index*size+0x2f+slot*3,0);
      memory.writeU8(base+index*size+0x30+slot*3,0);
    }
    memory.writeU8(base+index*size+0x2e,0);
    memory.writeU8(base+index*size+0x2f,4);
    memory.writeU8(base+index*size+0x30,7);
    const common=session.nativeCommonRecord;
    common.bytes.fill(0xff,0x13,0x13+200*3);
    common.bytes.set([0,3,10],0x13);
    return index;
  },reserveCharacterIndex);
  await page.locator('[data-shop-resource]').nth(1).click();
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()?.resourceId
  )).toBe(328);
  await expect.poll(()=>page.evaluate(index=>(
    window as any).nativePort.session.nativeShopRoster().some(
      (entry:any)=>entry.characterIndex===index
    ),reserveCharacterIndex)).toBe(true);
  const points=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(328);
    const controls=new Map(template.controls.map(
      (control:any)=>[control.id,control.nativeRectPixels]
    ));
    const combo:any=controls.get(1098);
    const list:any=controls.get(1457);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const point=(x:number,y:number)=>({
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)+borderX+x)
        *metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)+borderY+y)
        *metrics.rect.height/metrics.height
    });
    const nativePoint=(x:number,y:number)=>({
      x:Math.trunc((metrics.width-windowWidth)/2)+borderX+x,
      y:Math.trunc((metrics.height-windowHeight)/2)+borderY+y
    });
    const state=renderer.nativeShopState();
    const lastRow=state.comboCharacters.length-1;
    const firstNameWidth=renderer.measureNativeDialogText(
      '\u6700\u591a\u6b66\u5c06\u6570',template
    ).width;
    return {
      combo:point(combo[0]+combo[2]/2,combo[1]+combo[3]/2),
      reserveRow:point(
        combo[0]+combo[2]/2,
        combo[1]+combo[3]+5+lastRow*14+7
      ),
      itemRow:point(list[0]+24,list[1]+18+8),
      normalSample:{
        canvas:nativePoint(
          combo[0]+combo[2]-8,combo[1]+combo[3]+5+7
        ),
        pattern:{x:combo[0]+combo[2]-8,y:combo[1]+combo[3]+5+7}
      },
      hoverSample:{
        canvas:nativePoint(
          combo[0]+combo[2]-8,combo[1]+combo[3]+5+lastRow*14+7
        ),
        pattern:{
          x:combo[0]+combo[2]-8,
          y:combo[1]+combo[3]+5+lastRow*14+7
        }
      },
      textLayout:{
        firstNameWidth,
        separatorX:5+firstNameWidth+5,
        classX:5+firstNameWidth+5+7
      },
      nameRegion:nativePoint(
        combo[0]+5,combo[1]+combo[3]+5+1
      ),
      reserveTextRegion:nativePoint(
        combo[0],combo[1]+combo[3]+5+lastRow*14
      )
    };
  });
  await page.mouse.click(points.combo.x,points.combo.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().comboOpen
  )).toBe(true);
  expect(await page.evaluate(()=>{
    const state=(window as any).nativePort.renderer.nativeShopState();
    return state.comboClasses.length===state.comboCharacters.length
      &&state.comboClasses.every(Boolean);
  })).toBe(true);
  expect(points.textLayout).toEqual({
    firstNameWidth:60,separatorX:70,classX:77
  });
  const textBounds=await page.evaluate(point=>{
    const renderer=(window as any).nativePort.renderer;
    const pixels=renderer.canvas.getContext('2d').getImageData(
      point.x,point.y,150,14
    ).data;
    const bounds=(test:(r:number,g:number,b:number)=>boolean)=>{
      const points:Array<[number,number]>=[];
      for(let y=0;y<14;y++){
        for(let x=0;x<150;x++){
          const offset=(y*150+x)*4;
          if(test(pixels[offset],pixels[offset+1],pixels[offset+2])){
            points.push([x,y]);
          }
        }
      }
      if(!points.length)return null;
      return [
        Math.min(...points.map(([x])=>x)),
        Math.min(...points.map(([,y])=>y)),
        Math.max(...points.map(([x])=>x)),
        Math.max(...points.map(([,y])=>y))
      ];
    };
    return {
      name:bounds((r,g,b)=>r===0&&g===0&&b===0),
      classText:bounds((r,g,b)=>r===128&&g===0&&b===0)
    };
  },points.reserveTextRegion);
  const nativeText=shopComboOwnerDraw.rows.find(row=>row.classId===3);
  expect(textBounds.name?.slice(0,3)).toEqual(
    nativeText?.nameBounds.slice(0,3)
  );
  expect(textBounds.classText?.slice(0,3)).toEqual(
    nativeText?.classBounds.slice(0,3)
  );
  expect(textBounds.name?.[1]).toBeGreaterThanOrEqual(0);
  expect(textBounds.name?.[3]).toBeLessThan(14);
  expect(textBounds.classText?.[1]).toBeGreaterThanOrEqual(0);
  expect(textBounds.classText?.[3]).toBeLessThan(14);
  expect(await page.evaluate(point=>{
    const renderer=(window as any).nativePort.renderer;
    const pixels=renderer.canvas.getContext('2d').getImageData(
      point.x,point.y,23,12
    ).data;
    let black=0;
    for(let offset=0;offset<pixels.length;offset+=4){
      if(pixels[offset]===0&&pixels[offset+1]===0
        &&pixels[offset+2]===0&&pixels[offset+3]===255)black++;
    }
    return black;
  },points.nameRegion)).toBeGreaterThan(0);
  const normalBackground=await page.evaluate(point=>{
    const renderer=(window as any).nativePort.renderer;
    return [...renderer.canvas.getContext('2d').getImageData(
      point.canvas.x-2,point.canvas.y-2,5,5
    ).data];
  },points.normalSample);
  expect(normalBackground.every((value,index)=>value===[255,255,255,255][index%4]))
    .toBe(true);
  await page.mouse.move(points.reserveRow.x,points.reserveRow.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState().comboHover
  )).toBe((await page.evaluate(()=>(
    window as any).nativePort.renderer.nativeShopState().comboCharacters.length
  ))-1);
  const hoveredSurface=await page.evaluate(({point,kind})=>{
    const renderer=(window as any).nativePort.renderer;
    const pattern=renderer.nativeListSurfaceImage(kind);
    const context=pattern.getContext('2d');
    const actual=renderer.canvas.getContext('2d').getImageData(
      point.canvas.x-2,point.canvas.y-2,5,5
    ).data;
    const source=context.getImageData(0,0,pattern.width,pattern.height).data;
    const matches=[];
    for(let offsetY=0;offsetY<pattern.height;offsetY++){
      for(let offsetX=0;offsetX<pattern.width;offsetX++){
        let equal=true;
        for(let y=0;y<5&&equal;y++){
          for(let x=0;x<5;x++){
            const target=((y*5+x)*4);
            const sourceX=(offsetX+x)%pattern.width;
            const sourceY=(offsetY+y)%pattern.height;
            const base=(sourceY*pattern.width+sourceX)*4;
            for(let channel=0;channel<4;channel++){
              if(actual[target+channel]!==source[base+channel]){
                equal=false;
                break;
              }
            }
            if(!equal)break;
          }
        }
        if(equal)matches.push([offsetX,offsetY]);
      }
    }
    return {matches};
  },{point:points.hoverSample,kind:'selected'});
  expect(hoveredSurface.matches.length).toBeGreaterThan(0);
  await page.mouse.click(points.reserveRow.x,points.reserveRow.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({
    comboOpen:false,characterUnitId:reserveUnitId,canNext:false,
    nativeDialog:{
      equipmentCharacterIndex:reserveUnitId,
      equipmentNotificationCount:1
    }
  });
  await page.mouse.click(points.itemRow.x,points.itemRow.y);
  await expect.poll(()=>page.evaluate(index=>{
    const session=(window as any).nativePort.session;
    const memory=session.state.memory;
    const character=0x004a1b68+index*0x48;
    return {
      equipped:Array.from(
        memory.bytes.subarray(
          character+0x2e-memory.base,character+0x31-memory.base
        )
      ),
      returned:Array.from(
        session.nativeCommonRecord.bytes.subarray(0x13,0x16)
      )
    };
  },reserveUnitId)).toEqual({
    equipped:[0,3,10],returned:[0,4,7]
  });
});

test('native sell shop commits consumable stock and money through 0x46B479',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:45_000}
  ).toBe(true);
  await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    session.debugSetConsumableStock(87,3);
    session.money=0;
  });
  await page.locator('[data-shop-resource="329"]').click();
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeShopState()
    )
  ).toMatchObject({resourceId:329,rowCount:1,money:0});
  const row=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(329);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)
          +borderX+list[0]+24)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-windowHeight)/2)
          +borderY+list[1]+18+8)*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(row.x,row.y);
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeNumericDialogState()
    )
  ).toEqual({value:1,min:1,max:3,mode:0,itemId:87});
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect.poll(
    ()=>page.evaluate(()=>({
      stock:(window as any).nativePort.session.consumableStockCount(87),
      money:(window as any).nativePort.session.money,
      shopMoney:(window as any).nativePort.renderer
        .nativeShopState().money
    }))
  ).toEqual({stock:1,money:60,shopMoney:60});
});

test('native buy shop commits consumable stock and money through 0x4688EB',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:45_000}
  ).toBe(true);
  await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    session.debugSetConsumableStock(87,0);
    session.money=500;
  });
  await page.locator('[data-shop-resource="327"]').click();
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeShopState()
    )
  ).toMatchObject({resourceId:327,rowCount:104,money:500});
  const row=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(327);
    const list=template.controls.find(
      (control:any)=>control.id===1457
    ).nativeRectPixels;
    const view=renderer.shopView;
    const visibleRows=Math.max(1,Math.floor((list[3]-18)/16));
    const scroll=Math.max(0,Math.min(
      view.rows.length-visibleRows,87
    ));
    renderer.shopView={...view,scroll};
    renderer.draw();
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-windowWidth)/2)
          +borderX+list[0]+24)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-template.nativeWindowPixels[1])/2)
          +borderY+list[1]+18+(87-scroll)*16+8)
          *metrics.rect.height/metrics.height,
      quote:(window as any).nativePort.session
        .nativeShopPurchaseQuote(87)
    };
  });
  expect(row.quote).toEqual({
    itemId:87,unitAmount:100,currentMoney:500,held:0,available:5
  });
  await page.mouse.click(row.x,row.y);
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeNumericDialogState()
    )
  ).toEqual({value:1,min:1,max:5,mode:1,itemId:87});
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect.poll(
    ()=>page.evaluate(()=>({
      stock:(window as any).nativePort.session.consumableStockCount(87),
      money:(window as any).nativePort.session.money,
      shopMoney:(window as any).nativePort.renderer
        .nativeShopState().money
    }))
  ).toEqual({stock:2,money:300,shopMoney:300});
});

test('native strategy resource 285 renders effect details and range resources',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1&strategyDetail=10');
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort?.renderer.nativeStrategyDetailState()
    ),
    {timeout:45_000}
  ).toMatchObject({
    effectId:10,name:'\u65cb\u98ce',effectLabel:'\u653b\u51fb(\u98ce)',
    cost:6,width:269,height:222,clientWidth:263,clientHeight:216,
    nativeInitialized:true,hitareaLength:4096,effareaLength:4096,
    description:expect.stringContaining('\u65cb\u98ce'),
    nativeLifecycle:{
      vtable:0x00486fe8,
      imageVtable:0x00486f10,
      registryEntries:1,
      messages:[0x110],
      events:[
        'initializeController','initializeCursor','initialize'
      ],
      controllerBound:true,
      destroyed:false,
      finalized:false
    }
  });
  await expect.poll(
    ()=>page.evaluate(()=>{
      const state=(window as any).nativePort.renderer
        .nativeStrategyDetailState();
      return state&&{
        hitareaLoaded:state.hitareaLoaded,
        effareaLoaded:state.effareaLoaded
      };
    }),
    {timeout:15_000}
  ).toEqual({hitareaLoaded:true,effareaLoaded:true});
  const detailConfirmPoint=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const state=renderer.nativeStrategyDetailState();
    const template=renderer.toolbarDialogTemplates.get(285);
    const rect=template.controls.find(
      (control:any)=>control.id===2
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:metrics.rect.left
        +((state.originX??Math.trunc((metrics.width-windowWidth)/2))
          +borderX+rect[0]+rect[2]/2)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +((state.originY??Math.trunc((metrics.height-windowHeight)/2))
          +borderY+rect[1]+rect[3]/2)*metrics.rect.height/metrics.height
    };
  });
  const confirm=await detailConfirmPoint();
  await page.mouse.click(confirm.x,confirm.y);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyDetailState()
  )).toBeUndefined();

  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:45_000}
  ).toBe(true);
  const owner=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.acted=false;unit.hidden=false;
    await port.renderer.focusCell(unit.x,unit.y);
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await selectUnitAndOpenActionMenu(page,{x:owner.x,y:owner.y});
  await page.locator('#action-menu button[data-command="1288"]').click();
  const strategy=page.locator('#strategy-list button[data-effect-id="10"]');
  await expect(strategy).toBeVisible();
  await strategy.click({button:'right'});
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeStrategyDetailState()
        ?.effectId
    )
  ).toBe(10);
  const secondConfirm=await detailConfirmPoint();
  await page.mouse.click(secondConfirm.x,secondConfirm.y);
  await expect(page.locator('#strategy-menu')).toBeVisible();
});

test('stat fruit applies native base, rank, attribute-state and stock writeback',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session,owner=port.state.units.find(
      (unit:any)=>unit.slot===0
    );
    owner.acted=false;owner.hidden=false;
    session.currentSide='player';
    session.debugSetConsumableStock(98,1);
    session.debugSelectSlot(owner.slot);
    session.automationMode=true;
    const character=0x004a1b68+owner.unitId*0x48;
    const actor=0x004b2c50+owner.slot*0x24;
    port.state.memory.writeU8(character+0x15,10);
    port.state.memory.writeU8(character+0x21,24);
    port.state.memory.writeU8(actor+0x18,0);
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU32(
      actor+0x10,Math.max(1,port.state.memory.readU32(actor+0x10))
    );
    const outcome=await session.useManualItem(98,owner.slot,true);
    return {
      outcome,
      stat:port.state.memory.readU8(character+0x15),
      rank:port.state.memory.readU8(character+0x21),
      state:port.state.memory.readU8(actor+0x18),
      stock:session.consumableStockCount(98),acted:owner.acted
    };
  });
  expect(result.outcome).toMatchObject({
    completed:true,stock:0,hp:117,mp:30
  });
  expect(result).toMatchObject({
    stat:11,rank:25,state:3,stock:0,acted:true
  });
});

test('MCALL strategy effects play through 0x421879 with the native sound gate',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session,renderer=port.renderer;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.side==='enemy');
    owner.acted=false;owner.hidden=false;target.hidden=false;
    session.debugSelectSlot(owner.slot);
    const centers:Array<{x:number;y:number}>=[];const sounds:number[]=[];
    const original=renderer.playPreparedMcallAtClientCenter.bind(renderer);
    renderer.playPreparedMcallAtClientCenter=async(
      x:number,y:number,onSound?:(index:number)=>void
    )=>{
      centers.push({x,y});
      return original(x,y,(index:number)=>{
        sounds.push(index);onSound?.(index);
      });
    };
    const started=session.beginStrategySelection(3);
    const outcome=await session.executeNativeStrategy(
      3,target.slot,true,true
    );
    return {
      started,outcome,centers,sounds,
      trace:session.nativeStrategyMcallTrace,
      history:renderer.nativeMcallPresentationState().at(-1)
    };
  });
  expect(result.started).toBe(true);
  expect(result.outcome).toMatchObject({
    supported:true,effectId:3,targetSlot:35
  });
  expect(result.centers).toEqual([{x:408,y:416}]);
  expect(result.sounds).toEqual([16]);
  expect(result.trace).toEqual([
    {event:'start',filename:'MCALL00.E5',index:0},
    {event:'request-play',x:408,y:416},
    {event:'played',x:408,y:416,prepared:true}
  ]);
  expect(result.history).toMatchObject({
    index:0,coordinateSpace:'client',centerX:408,centerY:416,
    trailingTicks:4
  });
  expect(result.history.frameTicks).toEqual(Array(25).fill(2));
});

test('single-target strategy clears the live 0x45461C cursor state',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session,renderer=port.renderer;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    owner.acted=false;owner.hidden=false;
    session.debugSelectSlot(owner.slot);
    const view=renderer.nativeBattlefieldRangeViewBytes();
    view[0x54]=9;view[0x55]=9;view[0x61]=2;
    port.state.memory.writeU8(0x004b4250+0x54,9);
    port.state.memory.writeU8(0x004b4250+0x55,9);
    port.state.memory.writeU8(0x004b4250+0x61,2);
    const started=session.beginStrategySelection(61);
    const outcome=await session.executeNativeStrategy(
      61,owner.slot,true,true
    );
    return {
      started,outcome,
      view:[view[0x54],view[0x55],view[0x61]],
      memory:[
        port.state.memory.readU8(0x004b4250+0x54),
        port.state.memory.readU8(0x004b4250+0x55),
        port.state.memory.readU8(0x004b4250+0x61)
      ]
    };
  });
  expect(result.started).toBe(true);
  expect(result.outcome).toMatchObject({
    supported:true,effectId:61,targetSlot:0
  });
  expect(result.view).toEqual([0xff,0xff,2]);
  expect(result.memory.slice(0,2)).toEqual([0xff,0xff]);
});

test('weather strategies preserve native transition, default and timer branches',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session,renderer=port.renderer;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.side==='enemy');
    owner.hidden=false;target.hidden=false;
    const weather=()=>port.state.memory.readU8(0x004b3d08+4);
    const resetOwner=()=>{
      owner.acted=false;owner.mp=30;
      port.state.memory.writeU8(
        0x004b2c50+owner.slot*0x24+0x0d,
        (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
      );
      port.state.memory.writeU32(
        0x004b2c50+owner.slot*0x24+0x14,30
      );
      session.debugSelectSlot(owner.slot);
    };
    const entries:number[]=[];const order:string[]=[];
    const originalPlay=renderer.playMeffClipAtViewportCenter.bind(renderer);
    const originalRestart=session.restartNativeWeatherTimer.bind(session);
    renderer.playMeffClipAtViewportCenter=async(
      entry:number,onSound?:(index:number)=>void
    )=>{
      order.push(`play-start:${entry}`);
      entries.push(entry);
      const played=await originalPlay(entry,onSound);
      order.push(`play-end:${entry}`);
      return played;
    };
    session.restartNativeWeatherTimer=(milliseconds=500)=>{
      order.push(`timer:${milliseconds}`);
      return originalRestart(milliseconds);
    };

    resetOwner();
    const firstBefore=weather();
    const firstStarted=session.beginStrategySelection(58);
    const first=await session.executeNativeStrategy(
      58,target.slot,true,true
    );
    const firstAfter=weather();
    const firstOrder=order.slice();

    resetOwner();
    entries.length=0;order.length=0;
    const secondBefore=weather();
    const secondStarted=session.beginStrategySelection(58);
    const second=await session.executeNativeStrategy(
      58,target.slot,true,true
    );
    const secondAfter=weather();
    const secondEntries=entries.slice();
    const secondOrder=order.slice();
    resetOwner();
    entries.length=0;order.length=0;
    port.state.memory.writeU8(0x004b3d08+4,0);
    port.state.memory.writeU8(0x004b3d08+0x11,0);
    const thirdBefore=weather();
    const thirdStarted=session.beginStrategySelection(60);
    const third=await session.executeNativeStrategy(
      60,target.slot,true,true
    );
    const thirdAfter=weather();
    const thirdEntries=entries.slice();
    const thirdOrder=order.slice();
    resetOwner();
    entries.length=0;order.length=0;
    const fourthBefore=weather();
    const fourthStarted=session.beginStrategySelection(59);
    const fourth=await session.executeNativeStrategy(
      59,target.slot,true,true
    );
    return {
      firstBefore,firstAfter,firstStarted,first,
      secondBefore,secondAfter,secondStarted,second,
      thirdBefore,thirdAfter,thirdStarted,third,
      fourthBefore,fourthAfter:weather(),fourthStarted,fourth,
      secondEntries,secondOrder,thirdEntries,thirdOrder,
      firstOrder,fourthEntries:entries.slice(),fourthOrder:order.slice(),
      timer:session.nativeWeatherTimer??null
    };
  });
  expect(result).toMatchObject({
    firstBefore:1,firstAfter:4,firstStarted:true,
    secondBefore:4,secondAfter:4,secondStarted:true
  });
  expect(result.first).toMatchObject({
    supported:true,effectId:58,targetSlot:35,mp:14
  });
  expect(result.second).toMatchObject({
    supported:true,effectId:58,targetSlot:35,mp:14
  });
  expect(result).toMatchObject({
    thirdBefore:0,thirdAfter:3,thirdStarted:true
  });
  expect(result.third).toMatchObject({
    supported:true,effectId:60,targetSlot:35,mp:20
  });
  expect(result).toMatchObject({
    fourthBefore:3,fourthAfter:0,fourthStarted:true
  });
  expect(result.fourth).toMatchObject({
    supported:true,effectId:59,targetSlot:35,mp:14
  });
  expect(result.secondEntries).toEqual([45]);
  expect(result.thirdEntries).toEqual([53]);
  expect(result.firstOrder).toEqual([
    'play-start:53','play-end:53','timer:500'
  ]);
  expect(result.secondOrder).toEqual([
    'play-start:45','play-end:45'
  ]);
  expect(result.thirdOrder).toEqual([
    'play-start:53','play-end:53','timer:500'
  ]);
  expect(result.fourthEntries).toEqual([52]);
  expect(result.fourthOrder).toEqual([
    'play-start:52','play-end:52','timer:500'
  ]);
  expect(result.timer).not.toBeNull();
});

test('debug skip resolves the dialogue already on screen',async({page})=>{
  test.setTimeout(60_000);
  await page.addInitScript(()=>{
    localStorage.setItem('native-port:debug:skip-story','0');
  });
  await page.goto('/?debug=1');
  await expect(page.locator('#dialogue')).toBeVisible({timeout:30_000});
  await page.locator('#debug-tools input[type="checkbox"]').first().check();
  await expect(page.locator('#dialogue')).toBeHidden();
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:45_000}
  ).toBe(true);
});

test('critical attack emits native weapon, critical and hit sounds',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const sounds=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    attacker.hidden=false;defender.hidden=false;
    attacker.x=0;attacker.y=0;defender.x=0;defender.y=0;
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+0x06,9);
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+0x07,10);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+0x06,9);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+0x07,11);
    const emitted:number[]=[];
    await port.renderer.playAttack(
      attacker,2,defender,20,0,1,(id:number)=>emitted.push(id)
    );
    return emitted;
  });
  expect(sounds).toEqual([0x22,0x21,0x24]);
});

test('blocked attack emits the native guard sound',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const sounds=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    attacker.hidden=false;defender.hidden=false;
    attacker.x=0;attacker.y=0;defender.x=0;defender.y=0;
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+0x06,9);
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+0x07,10);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+0x06,9);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+0x07,11);
    const emitted:number[]=[];
    await port.renderer.playAttack(
      attacker,2,defender,0,0,0,(id:number)=>emitted.push(id)
    );
    return emitted;
  });
  expect(sounds).toEqual([0x22,0x1e]);
});

test('native attack-effect frame excludes the idle scene sprite',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Expected arena player');
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const phase=renderer.animationPhase();
    const frames:Array<{hidden:boolean;presentation:boolean;phase:number}>=[];
    const draw=renderer.draw.bind(renderer);
    renderer.draw=()=>{
      draw();
      if(renderer.nativeAttackEffectOverlay){
        frames.push({
          hidden:renderer.hiddenUnits.has(unit),
          presentation:renderer.presentationUnits.has(unit),
          phase:renderer.animationPhase()
        });
      }
    };
    const played=await renderer.playNativeAttackEffectFrame(unit,0x1000);
    renderer.draw=draw;
    return{
      played,frames,
      after:{hidden:renderer.hiddenUnits.has(unit),
        presentation:renderer.presentationUnits.has(unit),
        phase:renderer.animationPhase()},
      initialPhase:phase
    };
  });
  expect(result.played).toBe(true);
  expect(result.frames.length).toBeGreaterThan(0);
  expect(result.frames.every(frame=>frame.hidden&&frame.presentation)).toBe(true);
  expect(result.frames.every(frame=>frame.phase===result.initialPhase)).toBe(true);
  expect(result.after).toEqual({
    hidden:false,presentation:false,phase:result.initialPhase
  });
});

test('native attack timeline excludes idle actors and freezes scene phase',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const defender=port.state.units.find(
      (unit:any)=>unit.unitId!==0&&unit.slot!==attacker?.slot
    );
    if(!attacker||!defender)throw new Error('Expected arena actors');
    for(const [unit,x,y] of [[attacker,5,10],[defender,5,11]] as const){
      unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=x;unit.y=y;
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,x);
      port.state.memory.writeU8(address+7,y);
      port.state.memory.writeU8(address+0x0c,2);
    }
    renderer.cameraX=0;renderer.cameraY=0;
    const frames:any[]=[];
    const draw=renderer.draw.bind(renderer);
    renderer.draw=()=>{
      draw();
      const state=renderer.attackPresentation;
      if(state&&state.step>=2){
        frames.push({
          step:state.step,
          attackerHidden:renderer.hiddenUnits.has(attacker),
          defenderHidden:renderer.hiddenUnits.has(defender),
          attackerPresentation:renderer.presentationUnits.has(attacker),
          defenderPresentation:renderer.presentationUnits.has(defender),
          phase:renderer.animationPhase()
        });
      }
    };
    const initialPhase=renderer.animationPhase();
    await renderer.playAttack(attacker,2,defender,10,0,0);
    renderer.draw=draw;
    return{
      initialPhase,frames,
      after:{attackerHidden:renderer.hiddenUnits.has(attacker),
        defenderHidden:renderer.hiddenUnits.has(defender),
        phase:renderer.animationPhase()}
    };
  });
  expect(result.frames.length).toBeGreaterThan(10);
  expect(result.frames.every(frame=>
    frame.attackerHidden&&frame.defenderHidden
    &&frame.attackerPresentation&&frame.defenderPresentation
    &&frame.phase===result.initialPhase
  )).toBe(true);
  expect(result.after).toEqual({
    attackerHidden:false,defenderHidden:false,
    phase:(result.initialPhase+2)&0xff
  });
});

test('native attack presentation rejects camera scrolling input',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const attacker=port.state.units.find((unit:any)=>unit.unitId===0);
    const defender=port.state.units.find((unit:any)=>
      unit.unitId!==0&&unit.slot!==attacker?.slot
    );
    if(!attacker||!defender)throw new Error('Expected arena actors');
    for(const [unit,x,y] of [[attacker,5,10],[defender,5,11]] as const){
      unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=x;unit.y=y;
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,x);
      port.state.memory.writeU8(address+7,y);
      port.state.memory.writeU8(address+0x0c,2);
      port.state.memory.writeU32(address+0x10,Math.max(1,unit.hp));
    }
    renderer.cameraX=240;renderer.cameraY=240;
    const initial=[renderer.cameraX,renderer.cameraY];
    const playing=renderer.playAttack(attacker,2,defender,10,0,0);
    await new Promise(resolve=>setTimeout(resolve,250));
    const duringAnimating=renderer.animating;
    window.dispatchEvent(new WheelEvent('wheel',{
      deltaY:100,clientX:320,clientY:240,cancelable:true
    }));
    const edgeScrolled=renderer.runNativeBattlefieldEdgeScroll();
    const during=[renderer.cameraX,renderer.cameraY];
    await playing;
    return{initial,during,duringAnimating,edgeScrolled,
      after:[renderer.cameraX,renderer.cameraY],
      animatingAfter:renderer.animating};
  });
  expect(result.duringAnimating).toBe(true);
  expect(result.edgeScrolled).toBe(false);
  expect(result.during).toEqual(result.initial);
  expect(result.after).toEqual(result.initial);
  expect(result.animatingAfter).toBe(false);
});

test('unit action frames use the camera committed by 0x45503F',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===40);
    if(!unit)throw new Error('Expected S00 action actor');
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=12;unit.y=15;
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU8(address+0x0c,2);
    renderer.cameraX=0;renderer.cameraY=0;
    const initialCamera=[renderer.cameraX,renderer.cameraY];
    const frames:any[]=[];
    const order:string[]=[];
    const capture=renderer.captureNativePresentationSurface.bind(renderer);
    renderer.captureNativePresentationSurface=(...args:any[])=>{
      order.push('capture');
      return capture(...args as [number,number,number,number]);
    };
    const restore=renderer.restoreNativePresentationSurface.bind(renderer);
    renderer.restoreNativePresentationSurface=(...args:any[])=>{
      order.push('restore');
      return restore(...args as [ImageData|undefined,number,number]);
    };
    const draw=renderer.drawNativeUnitActionFrame.bind(renderer);
    renderer.drawNativeUnitActionFrame=(
      actionUnit:any,action:number,offset:number,
      x:number,y:number,width:number,height:number,index:number
    )=>{
      order.push('draw');
      const metrics=renderer.nativeViewMetrics();
      frames.push({
        action,offset,x,y,width,height,index,
        camera:[metrics.cameraX,metrics.cameraY],
        expectedX:actionUnit.x*48-metrics.cameraX-(width-48)/2,
        expectedY:metrics.battlefieldTop+actionUnit.y*48-metrics.cameraY-
          (height-48)/2
      });
      return draw(actionUnit,action,offset,x,y,width,height,index);
    };
    await port.session.eexEventHost().actorAction(
      unit.unitId,6,false,false
    );
    renderer.captureNativePresentationSurface=capture;
    renderer.restoreNativePresentationSurface=restore;
    renderer.drawNativeUnitActionFrame=draw;
    return{initialCamera,frames,order};
  });
  expect(result.frames.length).toBeGreaterThan(0);
  expect(result.frames.every((frame:any)=>
    JSON.stringify(frame.camera)!==JSON.stringify(result.initialCamera)
    &&frame.x===frame.expectedX&&frame.y===frame.expectedY)).toBe(true);
  expect(result.order).toEqual([
    'capture','restore','draw','restore','draw','restore','draw','restore','draw'
  ]);
});

test('unit action presentation blocks the idle scene clock',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===40);
    if(!unit)throw new Error('Expected S00 action actor');
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    const initialPhase=renderer.animationPhase();
    const sceneDraws:Array<{
      animating:boolean;locked:boolean;phase:number;index:number;
    }>=[] ;
    let frameCount=0,actionEnded=false;
    const sceneDraw=renderer.draw.bind(renderer);
    renderer.draw=()=>{
      if(frameCount>0&&!actionEnded)sceneDraws.push({
        animating:renderer.animating,
        locked:renderer.nativePresentationDrawSuspended
          &&renderer.nativePresentationFrameDrawn,
        phase:renderer.animationPhase(),
        index:frameCount
      });
      sceneDraw();
    };
    const actionDraw=renderer.drawNativeUnitActionFrame.bind(renderer);
    renderer.drawNativeUnitActionFrame=(
      actionUnit:any,action:number,offset:number,
      x:number,y:number,width:number,height:number,index:number
    )=>{
      frameCount++;
      return actionDraw(
        actionUnit,action,offset,x,y,width,height,index
      );
    };
    await port.session.eexEventHost().actorAction(
      unit.unitId,7,false,false
    );
    actionEnded=true;
    renderer.draw=sceneDraw;
    renderer.drawNativeUnitActionFrame=actionDraw;
    return{frameCount,sceneDraws,initialPhase,
      finalPhase:renderer.animationPhase()};
  });
  expect(result.frameCount).toBe(8);
  expect(result.sceneDraws.every((draw:any)=>
    draw.animating&&draw.locked&&draw.phase===result.initialPhase
  )).toBe(true);
  expect(result.finalPhase).toBe(result.initialPhase);
});

test('S00 archer reaction actions stay in their native cell',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===23);
    if(!unit)throw new Error('Expected S00 archer slot 23');
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU32(address+0x10,Math.max(1,unit.hp));
    const frames:any[]=[];
    let dialogueDraws=0;
    let dialogueActive=false;
    const draw=renderer.drawNativeUnitActionFrame.bind(renderer);
    renderer.drawNativeUnitActionFrame=(
      actionUnit:any,action:number,offset:number,
      x:number,y:number,width:number,height:number,index:number
    )=>{
      if(dialogueActive)dialogueDraws++;
      const metrics=renderer.nativeViewMetrics();
      frames.push({action,x,y,
        expectedX:actionUnit.x*48-metrics.cameraX,
        expectedY:metrics.battlefieldTop+actionUnit.y*48-metrics.cameraY});
      return draw(actionUnit,action,offset,x,y,width,height,index);
    };
    await port.session.eexEventHost().actorAction(
      unit.unitId,3,false,false
    );
    await port.session.eexEventHost().actorAction(
      unit.unitId,4,false,false
    );
    dialogueActive=true;
    renderer.showNativeDialogueLine('弓兵2','可、可恨……。',unit.unitId);
    dialogueActive=false;
    renderer.hideNativeDialogue();
    renderer.drawNativeUnitActionFrame=draw;
    return {frames,dialogueDraws};
  });
  expect(result.frames.map((frame:any)=>frame.action)).toEqual([3,4,4]);
  expect(result.frames.every((frame:any)=>
    frame.x===frame.expectedX&&frame.y===frame.expectedY)).toBe(true);
  expect(result.dialogueDraws).toBe(1);
});

test('death and retreat use distinct native removal modes and sounds',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===35);
    unit.hidden=false;unit.hp=0;
    const death:number[]=[];
    await port.renderer.playUnitRemoval(unit,2,(id:number)=>death.push(id));
    const retreat:number[]=[];
    await port.renderer.playUnitRemoval(unit,1,(id:number)=>retreat.push(id));
    const deadUnit=port.state.units.find((candidate:any)=>candidate.slot===37);
    const activeRetreat=port.state.units.find((candidate:any)=>candidate.slot===38);
    const zeroHpRetreat=port.state.units.find((candidate:any)=>candidate.slot===39);
    const lowerModeActor=port.state.units.find(
      (candidate:any)=>candidate.slot===0
    );
    const ineligibleRetirement=port.state.units.find(
      (candidate:any)=>candidate.slot===36
    );
    deadUnit.hidden=false;deadUnit.hp=0;
    activeRetreat.hidden=false;activeRetreat.hp=Math.max(1,activeRetreat.hp);
    zeroHpRetreat.hidden=false;zeroHpRetreat.hp=0;
    for(const target of [deadUnit,activeRetreat,zeroHpRetreat]){
      port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    }
    port.state.memory.writeU8(0x004b2c50+deadUnit.slot*0x24+6,0);
    port.state.memory.writeU8(0x004b2c50+deadUnit.slot*0x24+7,0);
    port.state.memory.writeU32(0x004b2c50+deadUnit.slot*0x24,5);
    port.state.memory.writeU32(0x004b2c50+deadUnit.slot*0x24+0x20,1);
    port.state.memory.writeU8(0x004b2c50+deadUnit.slot*0x24+5,0);
    port.state.memory.writeU8(
      0x004b2c50+activeRetreat.slot*0x24+6,port.state.width-1
    );
    port.state.memory.writeU8(
      0x004b2c50+activeRetreat.slot*0x24+7,port.state.height-1
    );
    port.state.occupancy[
      (port.state.height-1)*port.state.width+port.state.width-1
    ]=lowerModeActor.slot;
    port.state.memory.writeU8(0x004b2c50+zeroHpRetreat.slot*0x24+6,10);
    port.state.memory.writeU8(0x004b2c50+zeroHpRetreat.slot*0x24+7,5);
    port.state.memory.writeU8(0x004b2c50+activeRetreat.slot*0x24+4,0x10);
    port.state.memory.writeU8(0x004b2c50+lowerModeActor.slot*0x24+0x08,0x10);
    port.state.memory.writeU8(0x004b2c50+lowerModeActor.slot*0x24+0x0e,0);
    const ineligibleActor=0x004b2c50+ineligibleRetirement.slot*0x24;
    port.state.memory.writeU8(ineligibleActor+0x0c,1);
    port.state.memory.writeU8(ineligibleActor+0x0d,0x88);
    const sessionModes:number[]=[];
    const retirementTexts:Array<{slot:number;text:string}>=[];
    let smallMapRefreshes=0;
    let battlefieldRefreshes=0;
    const cameraAtRemoval:Array<{x:number;y:number;visible:boolean}>=[];
    const original=port.renderer.playUnitRemoval;
    port.renderer.playUnitRemoval=async(_unit:any,mode:number)=>{
      sessionModes.push(mode);
      const metrics=port.renderer.nativeViewMetrics();
      const actor=0x004b2c50+_unit.slot*0x24;
      const actorX=port.state.memory.readU8(actor+6);
      const actorY=port.state.memory.readU8(actor+7);
      const viewX=Math.trunc(metrics.cameraX/48);
      const viewY=Math.trunc(metrics.cameraY/48);
      cameraAtRemoval.push({
        x:viewX,y:viewY,
        visible:actorX>=viewX
          &&actorX<viewX+Math.trunc(metrics.battlefieldWidth/48)
          &&actorY>=viewY
          &&actorY<viewY+Math.trunc(metrics.battlefieldHeight/48)
      });
    };
    const originalBattleText=port.renderer.showNativeBattleText;
    port.renderer.showNativeBattleText=async(unit:any,text:string)=>{
      retirementTexts.push({slot:unit.slot,text});
    };
    const originalSmallMapRefresh=port.renderer.refreshNativeSmallMap;
    port.renderer.refreshNativeSmallMap=()=>{smallMapRefreshes++;};
    const originalRefresh=port.renderer.refresh;
    port.renderer.refresh=()=>{battlefieldRefreshes++;};
    await port.session.presentNativeUnitRetirement(deadUnit,0,0);
    await port.session.presentNativeUnitRetirement(activeRetreat,1,0);
    await port.session.presentNativeUnitRetirement(zeroHpRetreat,0,1);
    port.renderer.playUnitRemoval=original;
    port.renderer.showNativeBattleText=originalBattleText;
    port.renderer.refreshNativeSmallMap=originalSmallMapRefresh;
    port.renderer.refresh=originalRefresh;
    return {
      death,retreat,sessionModes,
      statusClasses:[deadUnit,activeRetreat,zeroHpRetreat].map(target=>
        port.state.memory.readU8(0x004b2c50+target.slot*0x24+0x0c)
      ),
      lowerModeReset:[0x08,0x0e].map(relative=>port.state.memory.readU8(
        0x004b2c50+lowerModeActor.slot*0x24+relative
      )),
      cameraVisible:cameraAtRemoval.map(camera=>camera.visible),
      activeRetreatCamera:cameraAtRemoval[1],
      activeRetreatOccupancy:port.state.occupancy[
        (port.state.height-1)*port.state.width+port.state.width-1
      ],
      ineligibleRetirement:await port.session.applyNativeActorRetirementState(
        ineligibleRetirement.slot,1,0,ineligibleRetirement
      ),
      ineligibleState:port.state.memory.readU8(ineligibleActor+0x0c),
      ineligibleFlags:port.state.memory.readU8(ineligibleActor+0x0d),
      retirementTexts,smallMapRefreshes,battlefieldRefreshes
    };
  });
  expect(result).toMatchObject({
    death:[0x16],retreat:[6,0x11],sessionModes:[0,1,2],
    statusClasses:[3,3,3],lowerModeReset:[0xff,1],
    cameraVisible:[true,true,true],activeRetreatOccupancy:0xff,
    ineligibleRetirement:false,ineligibleState:1,ineligibleFlags:0x88,
    smallMapRefreshes:3,battlefieldRefreshes:3
  });
  expect(result.activeRetreatCamera!.y).toBeGreaterThan(0);
  expect(result.retirementTexts).toHaveLength(1);
  expect(result.retirementTexts[0]).toMatchObject({slot:37});
  expect(result.retirementTexts[0]!.text.length).toBeGreaterThan(0);
});

test('visible native roster removes a retired unit and rebases its selection',async({page})=>{
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const row=(unitId:number,battleSlot:number)=>({
      battleSlot,unitId,statusClass:2,classId:0,name:`U${unitId}`,
      className:'',level:1,experience:0,hp:10,maxHp:10,mp:5,maxMp:5,
      attack:1,spirit:1,defense:1,agility:1,luck:1
    });
    for(const slot of [0,1,2]){
      port.state.memory.writeU8(0x004b2c50+slot*0x24+0x0c,2);
    }
    port.state.memory.writeU8(0x004b2c50+1*0x24+0x0c,3);
    port.state.memory.writeU8(0x004ac63c,3);
    renderer.toolbarDialog={
      templateId:186,title:'',headers:[],rows:[],
      rosterRows:[row(1,0),row(2,1),row(3,2)],
      rosterFriendly:true,rosterGroupControls:true,rosterSelectedRow:1
    };
    const changed=renderer.refreshNativeRosterAfterRetirement(2);
    const visible=(renderer as any).nativeRosterRowsForDialog(
      renderer.toolbarDialog
    ).map((entry:any)=>entry.unitId);
    return {
      changed,
      selected:renderer.toolbarDialog.rosterSelectedRow,
      visible,
      liveStatuses:renderer.toolbarDialog.rosterRows.map((entry:any)=>
        entry.statusClass
      )
    };
  });
  expect(result).toEqual({
    changed:true,selected:0,visible:[1,3],liveStatuses:[2,3,2]
  });
});

test('auxiliary presentation selects adjacent native movement type 12 units',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const origin=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===18);
    origin.x=0;origin.y=0;origin.hidden=false;
    target.x=0;target.y=0;target.hidden=false;target.hp=Math.max(1,target.hp);
    target.classId=0;
    target.art=0xfe;
    for(const [unit,x,y] of [[origin,9,10],[target,10,10]] as any[]){
      const actor=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(actor+0x06,x);
      port.state.memory.writeU8(actor+0x07,y);
      port.state.memory.writeU8(actor+0x0d,unit===target?0x80:0);
    }
    const liveUnitId=target.unitId;
    port.state.memory.writeU8(
      0x004a1b68+liveUnitId*0x48+0x2b,36
    );
    target.unitId=0x1ff;
    port.state.memory.writeU8(0x004b2c50+origin.slot*0x24+0x1e,1);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.occupancy[10*port.state.width+10]=target.slot;
    const result=await port.session.executeNativeAuxiliaryPresentation(origin.slot);
    const targetActor=0x004b2c50+target.slot*0x24;
    const liveArt=port.session.nativeUnitArtForActor({bytes:port.state.memory.bytes.subarray(
      targetActor-port.state.memory.base,
      targetActor-port.state.memory.base+0x24
    )});
    return {
      ...result,
      liveArt,presentedArt:result.presentations?.[0]?.art,
      cachedClass:target.classId,cachedArt:target.art,cachedUnitId:target.unitId
    };
  });
  expect(result).toMatchObject({
    supported:true,count:1,cachedClass:0,cachedArt:0xfe,cachedUnitId:0x1ff,
    presentedArt:result.liveArt
  });
  expect(result.presentedArt).not.toBe(0xfe);
});

test('small-map affiliation reads live actor +0x05 instead of the unit mirror',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const target=port.state.units.find((unit:any)=>unit.slot===0);
    for(const unit of port.state.units){
      const actor=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(actor+0x0c,1);
    }
    const actor=0x004b2c50+target.slot*0x24;
    port.state.memory.writeU8(actor+0x06,5);
    port.state.memory.writeU8(actor+0x07,5);
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU8(actor+0x0d,0);
    port.state.memory.writeU8(actor+0x20,1);
    port.state.memory.writeU32(actor+0x10,100);
    target.side='enemy';target.hidden=false;target.hp=100;
    const sample=(affiliation:number)=>{
      port.state.memory.writeU8(actor+0x05,affiliation);
      port.renderer.drawNativeSmallMap();
      const canvas=document.querySelector<HTMLCanvasElement>(
        '#native-small-map-window canvas'
      )!;
      const context=canvas.getContext('2d')!;
      return [...context.getImageData(5*6+2,5*6+2,1,1).data];
    };
    return {cachedSide:target.side,left:sample(0),right:sample(2)};
  });
  expect(result.cachedSide).toBe('enemy');
  expect(result.left).not.toEqual(result.right);
});

test('adjacent defender executes the native counterattack tail',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const exchanges=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    for(const unit of [attacker,defender]){
      unit.hidden=false;unit.hp=Math.max(80,unit.hp);unit.acted=false;
      unit.statusFlags=0;unit.equipmentSlots=[];
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x1e,0);
    }
    attacker.x=0;attacker.y=0;defender.x=0;defender.y=0;
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+0x06,9);
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+0x07,10);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+0x06,9);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+0x07,11);
    defender.classId=0;
    port.session.currentSide='player';
    port.session.debugSelectSlot(attacker.slot);
    const started=port.session.beginAttackSelection();
    const pairs:number[][]=[];
    port.renderer.playAttack=async(source:any,_direction:number,target:any)=>{
      pairs.push([source.slot,target?.slot??-1]);
    };
    await port.session.executeAttack(defender);
    return {
      pairs,
      targetSlotMemory:port.state.memory.readU8(0x004b2c28),
      started
    };
  });
  expect(exchanges,JSON.stringify(exchanges)).toEqual({
    pairs:[[0,35],[35,0]],targetSlotMemory:0,started:true
  });
});

test('strategy effect 10 plays the mapped native Meff clip',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?debug=1');
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:30_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    owner.hidden=false;owner.acted=false;owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+owner.slot*0x24+0x14,30);
    port.session.currentSide='player';
    port.session.debugSelectSlot(owner.slot);
    port.session.actionMode='strategy';
    let meff=-1;
    let meffTarget:{x:number;y:number}|undefined;
    let clientCenter:{x:number;y:number}|undefined;
    const targetActor=0x004b2c50+target.slot*0x24;
    const liveTarget={
      x:port.state.memory.readU8(targetActor+0x06),
      y:port.state.memory.readU8(targetActor+0x07)
    };
    target.x=0;target.y=0;target.unitId=998;owner.unitId=999;
    owner.hp=1;owner.maxHp=1;owner.mp=0;owner.attackMode=99;
    owner.classId=0;owner.nativeStateBytes={
      byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0
    };
    target.hp=1;target.maxHp=1;target.mp=0;target.classId=0;
    target.classByte5=0;target.nativeStateBytes={
      byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0
    };
    port.renderer.playMeffClip=async(entry:number,x:number,y:number)=>{
      meff=entry;meffTarget={x,y};return true;
    };
    port.renderer.playMeffClipAtClientCenter=async(
      entry:number,x:number,y:number
    )=>{
      meff=entry;clientCenter={x,y};return true;
    };
    const outcome=await port.session.executeNativeStrategy(10,target.slot);
    return {supported:outcome.supported,meff,meffTarget,liveTarget,clientCenter};
  });
  expect(result).toMatchObject({
    supported:true,meff:4,meffTarget:result.liveTarget,clientCenter:undefined
  });
});

test('final strategy target effects use the native sound, wait, camera and cursor path',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const target=port.state.units.find((unit:any)=>unit.side==='enemy');
    if(!target)throw new Error('Expected an enemy target');
    target.hidden=false;
    target.x=port.state.width-2;
    target.y=port.state.height-2;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x06,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x07,target.y);
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    const sounds:number[]=[];
    session.sound.playWrapper=(id:number)=>sounds.push(id);
    await session.presentNativeStrategyTargetEffect(target.slot);
    const cursor=port.renderer.nativeBattlefieldCursorCell();
    return{
      sounds,cursor,
      expected:{
        x:target.x-Math.trunc(port.renderer.cameraX/48),
        y:target.y-Math.trunc(port.renderer.cameraY/48)
      }
    };
  });
  expect(result.sounds).toEqual([0x7c]);
  expect(result.cursor).toEqual(result.expected);
});

test('MEFF draws the first native frame before evaluating its sound control',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const order:string[]=[];
    const draw=renderer.drawMcallFrame.bind(renderer);
    renderer.drawMcallFrame=(
      raw:Uint8Array,layout:any,event:any,
      centerX:number,centerY:number
    )=>{
      order.push(`draw:${layout.entry}:${event.image}`);
      return draw(raw,layout,event,centerX,centerY);
    };
    try{
      await renderer.playMeffClip(
        9,10,8,false,(sound:number)=>order.push(`sound:${sound}`)
      );
    }finally{
      renderer.drawMcallFrame=draw;
    }
    return {order,timeline:renderer.meffLayouts.find(
      (row:any)=>row.entry===9
    )?.timeline.length};
  });
  expect(result.timeline).toBeGreaterThan(0);
  expect(result.order[0]).toBe('draw:9:0');
  expect(result.order[1]).toBe('sound:25');
});

test('the scenario selector exposes every captured scenario',async({page})=>{
  await page.goto('/?scenario=0&chrome=1&skipStory=1');
  await expect(page.locator('#scenario-select option')).toHaveCount(58);
  await page.locator('#scenario-select').selectOption('1');
  await expect(page).toHaveURL(/scenario=1/);
  await expect(page.locator('#inspector h1')).toHaveText('S_01');
  await expect(page.locator('#scenario-select')).toHaveValue('1');
});

test('the story selector runs the captured R_00 event through the battle host',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?story=0');
  await expect(page.locator('#inspector h1')).toHaveText('R_00');
  await expect(page.locator('#story-select')).toHaveValue('0');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const canvas=document.querySelector<HTMLCanvasElement>('#battle');
      const state=(window as any).nativePort?.renderer?.nativeDialogueState?.();
      if(state?.choices&&choice)choice.click();
      else if(state&&canvas){
        canvas.dispatchEvent(new PointerEvent('pointerdown',{
          bubbles:true,button:0
        }));
      }
    },30);
  });
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
      {timeout:90_000}
    ).toBe(true);
  }finally{
    await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  }
  const unsupported=await page.evaluate(()=>[
    ...new Set<number>((window as any).nativePort.session.lastUnsupported)
  ].sort((a,b)=>a-b));
  expect(unsupported).toEqual([]);
  expect(errors).toEqual([]);
});

test('story dialogue uses the native 0x42D5F1 speaker panel',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?story=0');
  await expect(page.locator('#dialogue')).toBeVisible({timeout:30_000});
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  const dialogueBox=(await page.locator('#dialogue').boundingBox())!;
  expect(dialogueBox.width).toBeGreaterThan(0);
  const dialogue=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    renderer.dialogueUnitId=157;
    renderer.dialoguePaneFlag=0;
    renderer.showNativeDialogueLine(
      '\u8bb8\u5b50\u5c06','\u8bf7\u7559\u6b65\uff01',181
    );
    const state=renderer.nativeDialogueState();
    const layout=state.layout;
    const image=context.getImageData(
      layout.panelX,layout.panelY,layout.width,layout.height
    ).data;
    let whitePixels=0;
    let blackPixels=0;
    let bluePixels=0;
    for(let offset=0;offset<image.length;offset+=4){
      const red=image[offset]!;
      const green=image[offset+1]!;
      const blue=image[offset+2]!;
      if(red===240&&green===240&&blue===240)whitePixels++;
      if(red===0&&green===0&&blue===0)blackPixels++;
      if(red===0&&green===0&&blue===240)bluePixels++;
    }
    const pixel=(x:number,y:number)=>
      Array.from(context.getImageData(x,y,1,1).data);
    const output=document.createElement('canvas');
    output.width=layout.width;output.height=layout.height;
    output.getContext('2d')!.drawImage(
      context.canvas,layout.panelX,layout.panelY,layout.width,layout.height,
      0,0,layout.width,layout.height
    );
    return {
      state,whitePixels,blackPixels,bluePixels,
      topEdge:pixel(layout.panelX,layout.panelY-1),
      bottomEdge:pixel(layout.panelX,layout.panelY+layout.height),
      url:output.toDataURL('image/png')
    };
  });
  writeFileSync(
    'test-results/native-story-dialogue-panel-web.png',
    Buffer.from(dialogue.url.split(',')[1]!, 'base64')
  );
  expect(dialogue).toMatchObject({
    state:{layout:{
      width:432,height:96,activeCharacter:true,horizontal:expect.any(Number)
    },text:expect.stringMatching(/\S/),unitId:157},
    topEdge:[240,240,192,255],bottomEdge:[144,144,96,255]
  });
  expect(dialogue.whitePixels).toBeGreaterThan(17_000);
  expect(dialogue.blackPixels).toBeGreaterThan(1);
  expect(dialogue.bluePixels).toBeGreaterThan(20);
  await page.screenshot({path:'test-results/s00-story-dialogue.png'});
});

test('free-text messages use the centered 0x42D5F1 panel branch',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?story=0');
  await expect(page.locator('#dialogue')).toBeVisible({timeout:30_000});
  const message=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.showNativeDialogueLine('','测试消息');
    const state=renderer.nativeDialogueState();
    const layout=state.layout;
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const pixel=(x:number,y:number)=>
      Array.from(context.getImageData(x,y,1,1).data);
    const palette=renderer.scenePalette;
    const textColor=Array.from(
      palette.slice(0xac*3,0xac*3+3),(value:number)=>value*0x10
    );
    const image=context.getImageData(
      layout.panelX,layout.panelY,layout.width,layout.height
    ).data;
    let textPixels=0;
    for(let offset=0;offset<image.length;offset+=4){
      if(
        image[offset]===textColor[0]
        &&image[offset+1]===textColor[1]
        &&image[offset+2]===textColor[2]
      )textPixels++;
    }
    return{
      state,
      textPixels,
      topEdge:pixel(layout.panelX,layout.panelY-1),
      bottomEdge:pixel(layout.panelX,layout.panelY+layout.height),
      rightEdge:pixel(layout.panelX+layout.width,layout.panelY)
    };
  });
  expect(message.state).toMatchObject({
    text:'测试消息',unitId:undefined,
    layout:{
      width:336,height:144,horizontal:0,activeCharacter:false
    }
  });
  expect(message.topEdge).toEqual([240,240,192,255]);
  expect(message.bottomEdge).toEqual([144,144,96,255]);
  expect(message.rightEdge).toEqual([144,144,96,255]);
  expect(message.textPixels).toBeGreaterThan(10);
});

test('choice portrait executes the native 15-to-1 dissolve',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const state=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.showNativeDialogueChoices(['接受选项','拒绝选项'],0);
    return renderer.nativeDialogueState();
  });
  expect(state).toMatchObject({choiceFadeFrame:15,choiceReady:false});
  const signature=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const state=renderer.nativeDialogueState();
    const layout=state.layout;
    const data=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!
      .getImageData(layout.panelX+8,layout.panelY+8,64,80).data;
    let hash=2166136261;
    for(let index=0;index<data.length;index++){
      hash=Math.imul(hash^data[index]!,16777619)>>>0;
    }
    return{hash,state};
  });
  const first=await signature();
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeDialogueState()?.choiceReady
    ),{timeout:6_000,intervals:[25]}
  ).toBe(true);
  const last=await signature();
  expect(last.state).toMatchObject({choiceFadeFrame:1,choiceReady:true});
  expect(last.state.choiceFadeFrames).toEqual(
    Array.from({length:15},(_,index)=>15-index)
  );
  expect(first.hash).not.toBe(last.hash);
});

test('short native PMPALET shifts the previous scene palette tail',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const result=await page.evaluate(async(systemEntries)=>{
    const renderer=(window as any).nativePort.renderer;
    const previousNative=Array.from(renderer.nativeScenePalette as number[]);
    const previousScene=Array.from(renderer.scenePalette as number[]);
    const response=await fetch(
      '/assets/native-extracted/Pmpalet/resource_0114.bin'
    );
    const resource=new Uint8Array(await response.arrayBuffer());
    await renderer.loadNativeCampaignMap(114,114,'linear');
    const expectedNative=previousNative.map(value=>value>>4);
    for(let index=0;index<resource.length;index++)expectedNative[index]=resource[index]!>>4;
    const expectedScene=previousScene.slice();
    for(let index=0;index<768;index++){
      const source=Math.trunc(index/3)*3+[1,2,0][index%3]!;
      expectedScene[index]=source<resource.length
        ?resource[source]!>>4:previousNative[source]!>>4;
    }
    for(const entry of systemEntries){
      expectedScene[entry.index*3]=entry.r/0x10;
      expectedScene[entry.index*3+1]=entry.g/0x10;
      expectedScene[entry.index*3+2]=entry.b/0x10;
    }
    return{
      resourceLength:resource.length,
      native:Array.from(renderer.nativeScenePalette as number[]),
      scene:Array.from(renderer.scenePalette as number[]),
      expectedNative,expectedScene
    };
  },nativeWindowsSystemPalette.entries);
  expect(result.resourceLength).toBe(738);
  expect(result.native).toHaveLength(768);
  expect(result.scene).toHaveLength(768);
  expect(result.native).toEqual(result.expectedNative);
  expect(result.scene).toEqual(result.expectedScene);
});

test('short native SPALET shifts the raw and channel-rotated palette tails',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const mapId=31;
  const resourceLength=nativePaletteLengths.spalet[mapId]!;
  const raw=nativeScenePalettes.scenes[String(mapId)]!;
  const result=await page.evaluate(async({mapId,resourceLength,raw,systemEntries})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const previousNative=Array.from(renderer.nativeScenePalette as number[]);
    previousNative.length=768;
    port.state.mapId=mapId;
    await renderer.reloadNativeMap();
    const expectedNative=previousNative.map(value=>value>>4);
    for(let index=0;index<resourceLength;index++)expectedNative[index]=raw[index]!;
    const expectedScene=Array.from({length:768},(_,index)=>{
      const source=Math.trunc(index/3)*3+[1,2,0][index%3]!;
      return expectedNative[source]!;
    });
    for(const entry of systemEntries){
      expectedScene[entry.index*3]=entry.r/0x10;
      expectedScene[entry.index*3+1]=entry.g/0x10;
      expectedScene[entry.index*3+2]=entry.b/0x10;
    }
    return{
      resourceLength,
      native:Array.from(renderer.nativeScenePalette as number[]),
      scene:Array.from(renderer.scenePalette as number[]),
      expectedNative,expectedScene
    };
  },{mapId,resourceLength,raw,systemEntries:nativeWindowsSystemPalette.entries});
  expect(result.resourceLength).toBe(738);
  expect(result.native).toEqual(result.expectedNative);
  expect(result.scene).toEqual(result.expectedScene);
});

test('R_01 renders native story portraits, movement and text',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?story=1&skipMedia=1');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
      else document.querySelector('canvas')?.dispatchEvent(new PointerEvent(
        'pointerdown',{bubbles:true,cancelable:true,button:0,buttons:1}
      ));
    },20);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:45_000}
  ).toBe(true);
  const state=await page.evaluate(()=>{
    clearInterval((window as any).__dialogueTimer);
    const port=(window as any).nativePort;
    return {
      unsupported:port.session.lastUnsupported,
      actors:[...port.renderer.storyActors.values()].map((actor:any)=>({
        unitId:actor.unitId,x:actor.x,y:actor.y,width:actor.image.width,height:actor.image.height
      })),
      text:port.renderer.storyTextLines
    };
  });
  expect(state.unsupported).toEqual([]);
  expect(state.actors).toEqual([
    expect.objectContaining({unitId:0,x:336,y:140,width:64,height:80})
  ]);
  expect(state.text).toContain('这也就是乱世的开端。');
  expect(errors).toEqual([]);
});

test('R_01 story portrait dismissal runs the native 0x433070 surface path',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?story=1&skipMedia=1');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
      else document.querySelector('canvas')?.dispatchEvent(new PointerEvent(
        'pointerdown',{bubbles:true,cancelable:true,button:0,buttons:1}
      ));
    },20);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:45_000}
  ).toBe(true);
  const result=await page.evaluate(async()=>{
    clearInterval((window as any).__dialogueTimer);
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const actor=[...renderer.storyActors.values()][0] as any;
    if(!actor)throw new Error('R_01 story actor is missing');
    const frames:number[]=[];
    const original=renderer.drawNativeIndexedSurfaceRectangle.bind(renderer);
    renderer.drawNativeIndexedSurfaceRectangle=(
      surface:Uint8Array,stride:number,x:number,y:number,
      width:number,height:number
    )=>{
      let hash=2166136261;
      for(let row=0;row<height;row++)for(let column=0;column<width;column++){
        hash=Math.imul(hash^surface[(y+row)*stride+x+column]!,16777619)>>>0;
      }
      frames.push(hash);
      return original(surface,stride,x,y,width,height);
    };
    const started=performance.now();
    const completed=await renderer.dismissStoryActor(actor.unitId);
    const elapsed=performance.now()-started;
    renderer.drawNativeIndexedSurfaceRectangle=original;
    const finalSurface=renderer.context.getImageData(
      actor.x,actor.y,0x40,0x50
    ).data;
    const palette=renderer.scenePalette;
    let finalDifferences=0;
    let firstDifference:any=undefined;
    for(let index=0;index<actor.backgroundIndices.length;index++){
      const offset=index*4,paletteOffset=actor.backgroundIndices[index]*3;
      const expected=[palette[paletteOffset]*16,palette[paletteOffset+1]*16,
        palette[paletteOffset+2]*16];
      if(
        finalSurface[offset]!==expected[0]
        ||finalSurface[offset+1]!==expected[1]
        ||finalSurface[offset+2]!==expected[2]
      ){
        finalDifferences++;
        firstDifference??={
          index,final:Array.from(finalSurface.subarray(offset,offset+3)),
          expected
        };
      }
    }
    return {
      completed,elapsed,frames,distinctFrames:new Set(frames).size,
      actorsAfter:renderer.storyActors.size,finalDifferences,firstDifference,
      recordFirstWord:port.state.memory.readU32(0x004b2b98+actor.slot*0x0c)>>>0,
      unsupported:port.session.lastUnsupported
    };
  });
  expect(result.completed).toBe(true);
  expect(result.elapsed).toBeGreaterThanOrEqual(650);
  expect(result.elapsed).toBeLessThan(3000);
  expect(result.frames).toHaveLength(17);
  expect(result.distinctFrames).toBeGreaterThan(1);
  expect(result.actorsAfter).toBe(0);
  expect(result.firstDifference).toBeUndefined();
  expect(result.finalDifferences).toBe(0);
  expect(result.recordFirstWord).toBe(0xffff);
  expect(result.unsupported).toEqual([]);
  expect(errors).toEqual([]);
});

test('story text follows the native 0x4327EF origin width and color index',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const rows:any[]=[];
    const original=renderer.drawNativeFontText.bind(renderer);
    renderer.drawNativeFontText=(text:string,x:number,y:number,options:any)=>{
      if(text==='ALPHA'||text==='BETA'){
        rows.push({text,x,y,color:options.color,maxWidth:options.maxWidth});
      }
      return original(text,x,y,options);
    };
    try{
      renderer.storyTextLines=['ALPHA','BETA'];
      renderer.draw();
    }finally{
      renderer.drawNativeFontText=original;
      renderer.storyTextLines=[];
      renderer.draw();
    }
    const palette=renderer.scenePalette;
    const expectedColor=`rgb(${(palette[0x12*3]??0)*16},${(palette[0x12*3+1]??0)*16},${(palette[0x12*3+2]??0)*16})`;
    return {rows,expectedColor};
  });
  expect(result.rows).toEqual([
    {text:'ALPHA',x:8,y:376,color:result.expectedColor,maxWidth:632},
    {text:'BETA',x:8,y:400,color:result.expectedColor,maxWidth:632}
  ]);
});

test('story text preserves native 0x4327EF advance clear and row order',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const labels=new Set(['ALPHA','BETA','GAMMA','DELTA','EPSILON','RESET']);
    const drawn:Array<{text:string;y:number}>=[];
    const original=renderer.drawNativeFontText.bind(renderer);
    renderer.drawNativeFontText=(text:string,x:number,y:number,options:any)=>{
      if(labels.has(text))drawn.push({text,y});
      return original(text,x,y,options);
    };
    const rows=()=>({
      lines:[...renderer.storyTextLines],
      rows:[...renderer.storyTextRows],
      cursorY:renderer.storyTextCursorY
    });
    try{
      renderer.clearStoryPresentation();
      await renderer.showStoryText('ALPHA',1,0);
      const first=rows();
      await renderer.showStoryText('BETA',1,1);
      const second=rows();
      await renderer.showStoryText('GAMMA\nDELTA',1,1);
      const wrapped=rows();
      await renderer.showStoryText('EPSILON',1,1);
      const overflow=rows();
      await renderer.showStoryText('RESET',0,1);
      const resetWins=rows();
      return {first,second,wrapped,overflow,resetWins,drawn};
    }finally{
      renderer.drawNativeFontText=original;
      renderer.clearStoryPresentation();
    }
  });
  expect(result.first).toEqual({
    lines:['ALPHA'],rows:[0x170],cursorY:0x170
  });
  expect(result.second).toEqual({
    lines:['ALPHA','BETA'],rows:[0x170,0x188],cursorY:0x188
  });
  expect(result.wrapped).toEqual({
    lines:['ALPHA','BETA','GAMMA','DELTA'],
    rows:[0x170,0x188,0x1a0,0x1b8],cursorY:0x1b8
  });
  expect(result.overflow).toEqual({
    lines:['EPSILON'],rows:[0x170],cursorY:0x170
  });
  expect(result.resetWins).toEqual({
    lines:['RESET'],rows:[0x170],cursorY:0x170
  });
  expect(result.drawn).toEqual([
    {text:'ALPHA',y:376},
    {text:'ALPHA',y:376},{text:'BETA',y:400},
    {text:'ALPHA',y:376},{text:'BETA',y:400},
    {text:'GAMMA',y:424},{text:'DELTA',y:448},
    {text:'EPSILON',y:376},
    {text:'RESET',y:376}
  ]);
});

test('story text history restore keeps the native darkened panel',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const context=renderer.context;
    const region=()=>context.getImageData(0,0x168,0x280,0x50);
    const brightness=(image:ImageData)=>image.data.reduce(
      (sum,value,index)=>index%4===3?sum:sum+value,0
    );
    const differentPixels=(left:ImageData,right:ImageData)=>{
      let count=0;
      for(let offset=0;offset<left.data.length;offset+=4){
        if(
          left.data[offset]!==right.data[offset]
          ||left.data[offset+1]!==right.data[offset+1]
          ||left.data[offset+2]!==right.data[offset+2]
        )count++;
      }
      return count;
    };
    try{
      renderer.clearStoryPresentation();
      const initial=region();
      await renderer.showStoryText('ALPHA',1,0);
      const darkened=region();
      const panelIndices=new Uint8Array(renderer.storyTextPanelIndices);
      const composited=renderer.nativeIndexedUnitRegion(
        0,0x168,0x280,0x50
      );
      let panelMatches=0;
      for(let index=0;index<panelIndices.length;index++){
        if(composited.indices[index]===panelIndices[index])panelMatches++;
      }
      const backdrop=new ImageData(
        new Uint8ClampedArray(renderer.storyTextBackdrop.data),
        renderer.storyTextBackdrop.width,renderer.storyTextBackdrop.height
      );
      await renderer.showStoryText('',0,0);
      const cleared=region();
      const pendingAfterFirst=renderer.storyTextHistoryRestorePending;
      renderer.clearStoryPresentation();
      const restored=region();
      return {
        initialBrightness:brightness(initial),
        darkenedBrightness:brightness(darkened),
        changedPixels:differentPixels(initial,darkened),
        pendingAfterFirst,
        panelIndices:panelIndices.length,
        panelMatches,
        panelKnown:composited.known.reduce((sum:number,value:number)=>sum+value,0),
        panelStoryPixels:composited.storyPixels,
        backdropSize:[backdrop.width,backdrop.height],
        clearedBackdropDifferences:differentPixels(cleared,backdrop),
        restoredBrightness:brightness(restored),
        restoredBackdropDifferences:differentPixels(restored,darkened),
        restoredBackdropPending:renderer.storyTextHistoryRestorePending
      };
    }finally{
      renderer.clearStoryPresentation();
    }
  });
  expect(result.darkenedBrightness).toBeLessThan(result.initialBrightness);
  expect(result.changedPixels).toBeGreaterThan(1000);
  expect(result.pendingAfterFirst).toBe(false);
  expect(result.panelIndices).toBe(0x280*0x50);
  expect(result.panelMatches).toBe(0x280*0x50);
  expect(result.panelKnown).toBeGreaterThanOrEqual(0x280*0x50);
  expect(result.panelStoryPixels).toBeGreaterThanOrEqual(0x280*0x50);
  expect(result.backdropSize).toEqual([0x280,0x50]);
  expect(result.clearedBackdropDifferences).toBe(0);
  expect(result.restoredBrightness).toBeGreaterThan(result.darkenedBrightness);
  expect(result.restoredBackdropDifferences).toBeGreaterThan(1000);
  expect(result.restoredBackdropPending).toBe(true);
});

test('story text pacing stops on the native mouse action gate',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.clearStoryPresentation();
    const started=performance.now();
    const wait=renderer.paceStoryText(20);
    const activeBefore=Boolean(renderer.pendingStoryTextAdvance);
    renderer.context.canvas.dispatchEvent(new PointerEvent('pointerdown',{
      bubbles:true,cancelable:true,button:0,buttons:1,clientX:40,clientY:40
    }));
    await wait;
    return {
      activeBefore,
      activeAfter:Boolean(renderer.pendingStoryTextAdvance),
      elapsed:performance.now()-started
    };
  });
  expect(result.activeBefore).toBe(true);
  expect(result.activeAfter).toBe(false);
  expect(result.elapsed).toBeLessThan(500);
});

test('story text low-pixel mode toggles the native bottom cursor',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.clearStoryPresentation();
    const started=performance.now();
    const wait=renderer.paceLowPixelStoryText();
    const modeStart=renderer.nativeCursor.snapshot().mode;
    await new Promise(resolve=>setTimeout(resolve,180));
    const modeToggled=renderer.nativeCursor.snapshot().mode;
    renderer.context.canvas.dispatchEvent(new PointerEvent('pointerdown',{
      bubbles:true,cancelable:true,button:0,buttons:1,clientX:40,clientY:40
    }));
    await wait;
    return {
      modeStart,
      modeToggled,
      modeAfter:renderer.nativeCursor.snapshot().mode,
      pendingAfter:Boolean(renderer.pendingStoryTextAdvance),
      elapsed:performance.now()-started
    };
  });
  expect(result.modeStart).toBe(10);
  expect(result.modeToggled).toBe(11);
  expect(result.modeAfter).toBe(0);
  expect(result.pendingAfter).toBe(false);
  expect(result.elapsed).toBeLessThan(500);
});

test('story renderer actors match the native story-record table',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?story=1&skipMedia=1');
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  await expect.poll(async()=>{
    const state=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      const records=Array.from({length:8},(_,slot)=>
        port.state.memory.readU32(0x004b2b98+slot*0x0c)>>>0
      ).filter((unitId:number)=>unitId!==0xffff);
      const rendered=[...port.renderer.storyActors.values()]
        .map((actor:any)=>actor.unitId);
      return {records,rendered};
    });
    if(state.rendered.length===0){
      await page.mouse.click(
        canvasBox.x+canvasBox.width/2,
        canvasBox.y+canvasBox.height*0.75
      );
    }
    return state.records.length>0
      &&state.records.every(unitId=>state.rendered.includes(unitId));
  },{timeout:30_000}).toBe(true);
  const storyActors=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const records=Array.from({length:8},(_,slot)=>
      port.state.memory.readU32(0x004b2b98+slot*0x0c)>>>0
    ).filter((unitId:number)=>unitId!==0xffff).sort();
    const rendered=[...port.renderer.storyActors.values()]
      .map((actor:any)=>actor.unitId).sort();
    return{records,rendered};
  });
  expect(storyActors.rendered).toEqual(storyActors.records);
});

test('R_28 stores party setup and the sortie callback opens its chooser',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?story=28');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
    },20);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:45_000}
  ).toBe(true);
  const state=await page.evaluate(()=>{
    clearInterval((window as any).__dialogueTimer);
    const port=(window as any).nativePort;
    return {
      unsupported:port.session.lastUnsupported,
      setup:port.session.partySetup,
      visible:port.session.nativePartySetupVisible,
      nativeSetup:port.session.partySetupState
        ?{
          candidates:[...port.session.partySetupState.candidates],
          count:new DataView(port.session.partySetupState.bytes.buffer).getUint32(4,true),
          required:new DataView(port.session.partySetupState.bytes.buffer).getUint32(0x110,true),
          selected:new DataView(port.session.partySetupState.bytes.buffer).getUint32(0x108,true),
          limit:new DataView(port.session.partySetupState.bytes.buffer).getInt32(0x10c,true)
        }
        :undefined,
      panelHidden:document.querySelector<HTMLElement>('#party-setup')?.hidden
    };
  });
  expect(state.unsupported).toEqual([]);
  expect(state.setup).toEqual({
    mode:1,limit:15,forced:[2,21,0,0,0],
    excluded:[0xffff,0xffff,0xffff,0xffff,0xffff]
  });
  expect(state.visible).toBe(false);
  expect(state.nativeSetup).toBeUndefined();
  expect(state.panelHidden).toBe(true);
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.beginNativePartySelection()
  )).toBe(true);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.session.nativePartySetupVisible
  ))).toBe(true);
  const visibleState=await page.evaluate(()=>{
    const state=(window as any).nativePort.session.partySetupState;
    return{
      nativeSetup:{
        candidates:[...state.candidates],
        count:new DataView(state.bytes.buffer).getUint32(4,true),
        required:new DataView(state.bytes.buffer).getUint32(0x110,true),
        selected:new DataView(state.bytes.buffer).getUint32(0x108,true),
        limit:new DataView(state.bytes.buffer).getInt32(0x10c,true)
      },
      panelHidden:document.querySelector<HTMLElement>('#party-setup')?.hidden
    };
  });
  expect(visibleState.nativeSetup).toEqual({
    candidates:[0],count:1,required:1,selected:1,limit:1
  });
  expect(visibleState.panelHidden).toBe(false);
  const partyPixels=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const template=renderer.partySetupTemplate;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((metrics.width-windowWidth)/2);
    const originY=Math.trunc((metrics.height-windowHeight)/2);
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const pixel=(x:number,y:number)=>[...context.getImageData(
      originX+borderX+x,originY+borderY+y,1,1
    ).data];
    return{
      roster:pixel(13,15),
      selected:pixel(13,327),
      panelSizes:{
        roster:[renderer.partySetupPanelBackgrounds().roster.width,
          renderer.partySetupPanelBackgrounds().roster.height],
        selected:[renderer.partySetupPanelBackgrounds().selected.width,
          renderer.partySetupPanelBackgrounds().selected.height]
      }
    };
  });
  expect(partyPixels.panelSizes).toEqual({
    roster:[400,296],selected:[400,128]
  });
  expect(partyPixels.roster[0]).toBe(0);
  expect(partyPixels.roster[1]).toBe(0);
  expect(partyPixels.roster[2]).toBeGreaterThan(0);
  expect(partyPixels.selected[0]).toBe(0);
  expect(partyPixels.selected[1]).toBe(0);
  expect(partyPixels.selected[2]).toBeGreaterThan(0);
  expect(await page.evaluate(()=>
    (window as any).nativePort.renderer.nativePartySetupLayoutRects()
  )).toEqual({
    portraitFrame:[4,6,402,298],
    countRect:[4,304,169,14],
    selectedFrame:[4,318,402,130]
  });
  const tooltip=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const renderer=port.renderer;
    const state=session.partySetupState;
    const data=new DataView(state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength);
    const required=data.getUint32(0x110,true);
    data.setUint32(0x110,0,true);
    session.hoverPartySetupCandidateAt(10,10);
    const shown=renderer.nativePartySetupTooltipState();
    session.hoverPartySetupCandidateAt(-1,-1);
    const movedAway=renderer.nativePartySetupTooltipState();
    session.leavePartySetupCandidate();
    const hidden=renderer.nativePartySetupTooltipState();
    const savedView=renderer.partySetupView;
    renderer.partySetupTooltip=shown;
    renderer.hideNativePartySetup();
    const closed=renderer.nativePartySetupTooltipState();
    await renderer.showNativePartySetup(savedView);
    const reopened=renderer.nativePartySetupTooltipState();
    data.setUint32(0x110,required,true);
    return {shown,movedAway,hidden,closed,reopened};
  });
  expect(tooltip.shown).toMatchObject({candidate:0,text:expect.any(String)});
  expect(tooltip.shown.gbkByteLength).toBeGreaterThanOrEqual(
    Array.from(tooltip.shown.text).length
  );
  expect(tooltip.shown.cellX).toBe(
    (tooltip.shown.candidateX>>>3)
      +Math.trunc((7-tooltip.shown.gbkByteLength)/2)
  );
  expect(tooltip.shown.drawY).toBeGreaterThan(tooltip.shown.y);
  expect(tooltip.movedAway).toBeUndefined();
  expect(tooltip.hidden).toBeUndefined();
  expect(tooltip.closed).toBeUndefined();
  expect(tooltip.reopened).toBeUndefined();
  await expect(page.locator('#party-setup')).toBeVisible();
  await page.screenshot({path:'test-results/s00-party-setup.png'});
  expect(await page.locator('#party-setup').boundingBox()).toMatchObject({
    width:615,height:494
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativePartySetupBounds()
  )).toMatchObject({width:615,height:494,limit:1});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativePartySetupNameWindowState()
  )).toMatchObject({
    visible:true,
    parentControl:1076,
    frame:[416,18,60,86],
    childRect:[417,19,58,84],
    width:58,
    height:84,
    candidateCount:1,
    surface:'portrait'
  });
  const metrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  expect(metrics.width).toBeGreaterThanOrEqual(615);
  expect(metrics.height).toBeGreaterThanOrEqual(494);
  const canvasPoint=(x:number,y:number)=>({
    x:metrics.rect.left+x*metrics.rect.width/metrics.width,
    y:metrics.rect.top+y*metrics.rect.height/metrics.height
  });
  const partyGeometry=await page.evaluate(()=>{
    const template=(window as any).nativePort.renderer.partySetupTemplate;
    const control=(id:number)=>template.controls.find(
      (entry:any)=>entry.id===id
    ).nativeRectPixels;
    return {
      window:template.nativeWindowPixels,
      origin:template.nativeClientOriginPixels,
      roster:control(1087),
      selected:control(1089),
      cancel:control(2)
    };
  });
  const dialogX=Math.trunc((metrics.width-partyGeometry.window[0])/2);
  const dialogY=Math.trunc((metrics.height-partyGeometry.window[1])/2);
  const hoverCell=canvasPoint(
    dialogX+partyGeometry.origin[0]+partyGeometry.roster[0]+28,
    dialogY+partyGeometry.origin[1]+partyGeometry.roster[1]+32
  );
  const sortRowPoint=canvasPoint(
    dialogX+partyGeometry.origin[0]+partyGeometry.roster[0]+310,
    dialogY+partyGeometry.origin[1]+partyGeometry.roster[1]+270
  );
  await page.mouse.click(sortRowPoint.x,sortRowPoint.y);
  expect(await page.evaluate(()=>({
    selector:(window as any).nativePort.session.partySetupState.sortSelector,
    selected:(window as any).nativePort.session.partySetupState.bytes[0x104],
    captured:(window as any).nativePort.session.partySetupState.sortCaptured
  }))).toEqual({selector:2,selected:0xff,captured:false});
  await page.mouse.move(hoverCell.x,hoverCell.y);
  await expect.poll(
    ()=>page.evaluate(()=>(
      window as any
    ).nativePort.session.partySetupState.bytes[8])
  ).toBe(0);
  const barPixels=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const template=renderer.partySetupTemplate;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((metrics.width-windowWidth)/2);
    const originY=Math.trunc((metrics.height-windowHeight)/2);
    const bar=template.controls.find((control:any)=>control.id===1376)
      .nativeRectPixels;
    const hpValue=template.controls.find((control:any)=>control.id===1022)
      .nativeRectPixels;
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const pixel=(x:number,y:number)=>[...context.getImageData(
      originX+borderX+x,originY+borderY+y,1,1
    ).data];
    const palette=renderer.scenePalette as number[];
    const valuePixels=context.getImageData(
      originX+borderX+hpValue[0],originY+borderY+hpValue[1],
      hpValue[2],hpValue[3]
    ).data;
    const black=[];
    for(let index=0;index<hpValue[2]*hpValue[3];index++){
      if(
        valuePixels[index*4]===0&&valuePixels[index*4+1]===0
        &&valuePixels[index*4+2]===0&&valuePixels[index*4+3]===255
      )black.push([index%hpValue[2],Math.trunc(index/hpValue[2])]);
    }
    return{
      foreground:pixel(bar[0]+1,bar[1]+1),
      background:pixel(bar[0]+bar[2]-2,bar[1]+2),
      valueBounds:[
        Math.min(...black.map(([x])=>x)),Math.min(...black.map(([,y])=>y)),
        Math.max(...black.map(([x])=>x)),Math.max(...black.map(([,y])=>y))
      ],
      valuePixels:black.length,
      expectedForeground:[
        (palette[0x57*3]??0)*16,(palette[0x57*3+1]??0)*16,
        (palette[0x57*3+2]??0)*16,255
      ]
    };
  });
  expect(barPixels.background).toEqual([255,255,255,255]);
  expect(barPixels.foreground).toEqual(barPixels.expectedForeground);
  expect(barPixels.valueBounds).toEqual([10,2,25,9]);
  // The live three-digit dialog glyphs contain 33 solid-black pixels for the
  // R_28 117 HP value. The old threshold counted black face/background pixels
  // that are no longer part of the native static-control surface.
  expect(barPixels.valuePixels).toBeGreaterThan(30);
  await page.mouse.move(
    canvasPoint(
      dialogX+partyGeometry.origin[0]+partyGeometry.roster[0]-4,
      dialogY+partyGeometry.origin[1]+partyGeometry.roster[1]-4
    ).x,
    canvasPoint(
      dialogX+partyGeometry.origin[0]+partyGeometry.roster[0]-4,
      dialogY+partyGeometry.origin[1]+partyGeometry.roster[1]-4
    ).y
  );
  await expect.poll(
    ()=>page.evaluate(()=>(
      window as any
    ).nativePort.session.partySetupState.bytes[8])
  ).toBe(0xff);
  const selectedCell=canvasPoint(
    dialogX+partyGeometry.origin[0]+partyGeometry.selected[0]+25,
    dialogY+partyGeometry.origin[1]+partyGeometry.selected[1]+20
  );
  await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    (window as any).__partySetupSounds=[];
    session.sound.playWrapper=(sound:number)=>{
      (window as any).__partySetupSounds.push(sound);
    };
  });
  await page.mouse.click(selectedCell.x,selectedCell.y);
  await expect.poll(
    ()=>page.evaluate(()=>new DataView(
      (window as any).nativePort.session.partySetupState.bytes.buffer
    ).getUint32(0x108,true))
  ).toBe(0);
  expect(await page.evaluate(()=>(
    window as any
  ).__partySetupSounds as number[])).toContain(1);
  const cancel=canvasPoint(
    dialogX+partyGeometry.origin[0]
      +partyGeometry.cancel[0]+partyGeometry.cancel[2]/2,
    dialogY+partyGeometry.origin[1]
      +partyGeometry.cancel[1]+partyGeometry.cancel[3]/2
  );
  await page.mouse.click(cancel.x,cancel.y);
  await expect(page.locator('#party-setup')).toBeHidden();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.state.memory.readU32(0x0048b350)
  )).toBe(0xffff);
  expect(errors).toEqual([]);
});

test('S00 opcode 74 commits the automatic Cao Cao control identity',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const table=await page.evaluate(()=>{
    const memory=(window as any).nativePort.state.memory;
    return [
      memory.readU32(0x0048b350),
      memory.readU32(0x0048b354)
    ];
  });
  expect(table).toEqual([0,0xffff]);
  expect(await page.evaluate(()=>({
    unsupported:(window as any).nativePort.session.lastUnsupported,
    visible:(window as any).nativePort.session.nativePartySetupVisible,
    preexecuted:(window as any).nativePort.session.preexecutedSetupCommands
  }))).toMatchObject({unsupported:[],visible:false});
  expect(await page.evaluate(()=>
    (window as any).nativePort.session.preexecutedSetupCommands
  )).toContain(74);
});

test('scenario query launches S01 from its native snapshot and EEX opening',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=1');
  await expect(page.locator('#inspector h1')).toHaveText('S_01');
  await expect(page.locator('#status')).toContainText('原生单位 23 / 29');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  expect(await page.evaluate(()=>(window as any).nativePort.session.lastUnsupported)).toEqual([]);
  expect(await page.evaluate(()=>(window as any).nativePort.session.preexecutedSetupCommands))
    .toEqual(expect.arrayContaining([68,69,70,71]));
  const scenarioState=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.debugSelectSlot(0);
    const renderer=port.renderer;
    const disabled=renderer.compactDisabledToolbarImage;
    const expected=document.createElement('canvas');
    expected.width=25;expected.height=25;
    expected.getContext('2d')!.drawImage(
      disabled,25,0,25,25,0,0,25,25
    );
    const expectedPixels=expected.getContext('2d')!.getImageData(
      0,0,25,25
    ).data;
    const actualPixels=renderer.context.getImageData(34,7,25,25).data;
    let disabledPixelsEqual=true;
    for(let index=0;index<expectedPixels.length;index++){
      if(expectedPixels[index]!==actualPixels[index]){
        disabledPixelsEqual=false;
        break;
      }
    }
    // The native S_01 client capture was taken on weather frame 1. Freeze
    // only this timer presentation byte so the HUD oracle compares the exact
    // same resource frame rather than two adjacent animation phases.
    port.session.stopNativeWeatherTimer();
    port.state.memory.writeU8(0x004b3d08+0x18,1);
    renderer.draw();
    return {
      mapId:port.state.mapId,
      reachable:port.session.debugReachableCells().length,
      disabledPixelsEqual,
      toolbar:{
        open:port.renderer.nativeToolbarCommandEnabled(101),
        close:port.renderer.nativeToolbarCommandEnabled(104)
      }
    };
  });
  expect(scenarioState.mapId).toBe(1);
  expect(scenarioState.reachable).toBeGreaterThan(0);
  expect(scenarioState.disabledPixelsEqual).toBe(true);
  expect(scenarioState.toolbar).toEqual({open:false,close:true});
  await page.locator('#battle').screenshot({
    path:'test-results/native-battle-toolbar-web.png'
  });
  const idleToolbar=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    return port.renderer.nativeToolbarCommandEnabled(101);
  });
  expect(idleToolbar).toBe(true);
  await page.locator(
    '.native-window-controls button[data-window-control="maximize"]'
  ).click();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.setNativeHud('X','Y',true,1,20,false,false);
    renderer.setNativeApplicationMenuMode(0,false);
    renderer.draw();
  });
  await page.locator('#battle').screenshot({
    path:'test-results/native-battle-toolbar-full-web.png'
  });
  expect(errors).toEqual([]);
});

test('S01 opens the native-derived unit information dialog',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=1&chrome=1');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const port=(window as any).nativePort;
      if(port?.renderer?.nativeSmallMapState?.().visible){
        port.renderer.setNativeSmallMapVisible(false);
      }
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },15);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:45_000}
  ).toBe(true);
  await page.evaluate(()=>{
    clearInterval((window as any).__dialogueTimer);
    (window as any).nativePort.session.debugSelectSlot(0);
  });
  await expect(page.locator('#unit-info')).toBeEnabled();
  await page.locator('#unit-info').click();
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  await expect(page.locator('#unit-info-dialog h2')).toHaveText('曹操');
  const dialogBackgroundPhase=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.unitInfoTemplate;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=renderer.nativeDialogClientOrigin(template);
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const localX=borderX+2;
    const localY=borderY+295;
    const actual=[...renderer.canvas.getContext('2d')
      .getImageData(originX+localX,originY+localY,1,1).data];
    const pattern=renderer.nativeSystemFacePatternImage();
    const expected=[...pattern.getContext('2d').getImageData(
      (localX-borderX)%pattern.width,
      (localY-borderY)%pattern.height,1,1
    ).data];
    return {actual,expected};
  });
  expect(dialogBackgroundPhase.actual).toEqual(dialogBackgroundPhase.expected);
  const caption=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const [width,height]=renderer.unitInfoTemplate.nativeWindowPixels;
    const originX=Math.trunc((renderer.canvas.width-width)/2);
    const originY=Math.trunc((renderer.canvas.height-height)/2);
    const pixels=renderer.canvas.getContext('2d').getImageData(
      originX,originY,width,26
    ).data;
    const counts:Record<string,number>={};
    for(let offset=0;offset<pixels.length;offset+=4){
      const color=`${pixels[offset]},${pixels[offset+1]},${pixels[offset+2]}`;
      counts[color]=(counts[color]??0)+1;
    }
    return {width,height,counts};
  });
  expect(caption.width).toBe(285);
  expect(caption.height).toBe(340);
  expect(caption.counts['243,243,243']).toBeGreaterThan(6500);
  expect(caption.counts['109,109,109']).toBeGreaterThan(0);
  expect(caption.counts['138,138,138']).toBeGreaterThan(0);
  const fields=await page.evaluate(()=>Object.fromEntries(
    [...document.querySelectorAll<HTMLElement>('#unit-info-dialog dt')].map((term,index)=>[
      term.textContent,
      document.querySelectorAll<HTMLElement>('#unit-info-dialog dd')[index].textContent
    ])
  ));
  expect(fields).toEqual(expect.objectContaining({
    '职业':'霸王','等级':'39','经验':'65','HP':'102 / 317',
    'MP':'30 / 73','战场槽':'0','阵营代码':'0','单位 ID':'0','坐标':'19, 9'
  }));
  await expect(page.locator('#unit-info-dialog img'))
    .toHaveAttribute('src',/^data:image\/png;base64,/);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()
  )).toMatchObject({tab:0,pageResourceId:178});
  await page.locator('#battle').screenshot({
    path:'test-results/s00-unit-info-canvas-0.png'
  });
  const abilityGauge=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const view=renderer.unitInfoView;
    const saved={
      attack:view.attack,spirit:view.spirit,defense:view.defense,
      agility:view.agility,luck:view.luck,types:[...view.gaugeTypes]
    };
    view.attack=295;view.spirit=163;view.defense=304;
    view.agility=188;view.luck=190;
    // Native 0x476B85 mode 3 leaves the maximum in record +0 and explicitly
    // writes zero to +4. 0x46146F then formats one value, as in the captured
    // spirit row ("163"), rather than a "current/maximum" pair. The previous
    // raster fixture incorrectly selected mode 4 for this row and produced a
    // synthetic "163/0" plate that does not exist in the original game.
    view.gaugeTypes=[6,3,6,6,6];
    renderer.draw();
    const template=renderer.unitInfoTemplate;
    const tab=template.controls.find(
      (control:any)=>control.id===1029
    ).nativeRectPixels;
    const display=template.controls.find(
      (control:any)=>control.id===1029
    ).nativeTabDisplayRect;
    const gauge=renderer.unitInfoPageTemplates.get(178).controls.find(
      (control:any)=>control.id===1382
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=renderer.nativeDialogClientOrigin(template);
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const x=originX+borderX+tab[0]+display[0]+gauge[0]+1;
    const y=originY+borderY+tab[1]+display[1]+gauge[1]+1;
    const pixels=renderer.canvas.getContext('2d').getImageData(
      x,y,gauge[2]-2,gauge[3]-2
    ).data;
    const counts:{[color:string]:number}={};
    for(let offset=0;offset<pixels.length;offset+=4){
      const color=`${pixels[offset]},${pixels[offset+1]},${pixels[offset+2]}`;
      counts[color]=(counts[color]??0)+1;
    }
    view.attack=saved.attack;view.spirit=saved.spirit;
    view.defense=saved.defense;view.agility=saved.agility;
    view.luck=saved.luck;view.gaugeTypes=saved.types;
    renderer.draw();
    return {
      maximums:[...view.gaugeMaximums],types:saved.types,counts
    };
  });
  expect(abilityGauge.maximums).toEqual([246,163,254,157,159]);
  expect(abilityGauge.types).toEqual([3,3,3,3,3]);
  // The live slot-1 attack gauge contains 162 pixels of this base brush
  // color; the former >200 threshold encoded an inflated synthetic fill.
  expect(abilityGauge.counts['0,0,224']).toBeGreaterThan(150);
  expect(abilityGauge.counts['0,208,240']).toBeGreaterThan(0);
  expect(abilityGauge.counts['0,112,240']).toBeGreaterThan(0);
  expect(abilityGauge.counts['255,255,0']).toBeGreaterThan(0);
  expect(abilityGauge.counts['128,0,0']).toBeGreaterThan(0);
  expect(abilityGauge.counts['0,0,0']).toBeGreaterThan(0);
  await page.keyboard.press('End');
  expect(await page.evaluate(()=>{
    const bounds=(window as any).nativePort.renderer.nativeUnitInfoBounds();
    return {tab:bounds.tab,pageResourceId:bounds.pageResourceId};
  })).toEqual({tab:4,pageResourceId:284});
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoPageIndex()
  )).toBe(4);
  await page.keyboard.press('Home');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoPageIndex()
  )).toBe(0);
  await page.keyboard.press('ArrowLeft');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoPageIndex()
  )).toBe(0);
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoPageIndex()
  )).toBe(1);
  await page.keyboard.press('ArrowLeft');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoPageIndex()
  )).toBe(0);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoPageIndex()
  )).toBe(0);
  expect(await page.evaluate(()=>{
    const view=(window as any).nativePort.renderer.unitInfoView;
    return {
      statusText:view.statusText,money:view.money,
      moneyVisible:view.moneyVisible,
      moveText:view.moveText
    };
  })).toEqual({
    statusText:'\u6b63\u5e38',money:127725,
    moneyVisible:true,moveText:'7'
  });
  const metrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  const canvasPoint=(x:number,y:number)=>({
    x:metrics.rect.left+x*metrics.rect.width/metrics.width,
    y:metrics.rect.top+y*metrics.rect.height/metrics.height
  });
  const unitInfoTabs=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.unitInfoTemplate;
    return {
      tabs:renderer.nativeUnitInfoTabRects(template),
      window:template.nativeWindowPixels,
      origin:template.nativeClientOriginPixels,
      tabRect:template.controls.find(
        (control:any)=>control.id===1029
      ).nativeRectPixels,
      next:template.controls.find(
        (control:any)=>control.id===1028
      ).nativeRectPixels
    };
  });
  const unitInfoOriginX=Math.trunc(
    (metrics.width-unitInfoTabs.window[0])/2
  );
  const unitInfoOriginY=Math.trunc(
    (metrics.height-unitInfoTabs.window[1])/2
  );
  const tabPoint=async(index:number)=>{
    const current=await page.evaluate(()=>{
      const renderer=(window as any).nativePort.renderer;
      const template=renderer.unitInfoTemplate;
      return {
        tabs:renderer.nativeUnitInfoTabRects(template),
        tabRect:template.controls.find(
          (control:any)=>control.id===1029
        ).nativeRectPixels
      };
    });
    const tab=current.tabs[index];
    return canvasPoint(
      unitInfoOriginX+unitInfoTabs.origin[0]
        +current.tabRect[0]+tab.x+tab.width/2,
      unitInfoOriginY+unitInfoTabs.origin[1]
        +current.tabRect[1]+tab.y+tab.height/2
    );
  };
  const equipmentTab=await tabPoint(1);
  await page.mouse.click(equipmentTab.x,equipmentTab.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds().pageResourceId
  )).toBe(179);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.unitInfoView.equipment
  )).toEqual([
    {
      itemId:21,name:'\u6b66\u5668\u2236 \u96cc\u96c4\u53cc\u5251',level:9,
      experience:255,effectText:'\u653b\u51fb\u529b +88',
      iconUrl:'/assets/ui/dll/itemicon/0043.png'
    },
    {
      itemId:48,name:'\u62a4\u5177\u2236 \u9f99\u9cde\u94e0',level:9,
      experience:255,effectText:'\u9632\u5fa1\u529b +88',
      iconUrl:'/assets/ui/dll/itemicon/0097.png'
    },
    {
      itemId:77,name:'\u8f85\u52a9\u2236 \u592a\u5e73\u8981\u672f',
      level:255,experience:0,effectText:'\u6bcf\u56de\u5408\u6062\u590dMP',
      iconUrl:'/assets/ui/dll/itemicon/0155.png'
    }
  ]);
  const equipmentIconBounds=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const root=renderer.unitInfoTemplate;
    const page=renderer.unitInfoPageTemplates.get(179);
    const [windowWidth,windowHeight]=root.nativeWindowPixels;
    const [borderX,borderY]=renderer.nativeDialogClientOrigin(root);
    const tab=root.controls.find((control:any)=>control.id===1029);
    const display=tab.nativeTabDisplayRect;
    const pageX=Math.trunc((renderer.canvas.width-windowWidth)/2)
      +borderX+tab.nativeRectPixels[0]+display[0];
    const pageY=Math.trunc((renderer.canvas.height-windowHeight)/2)
      +borderY+tab.nativeRectPixels[1]+display[1];
    return [1410,1411,1412].map(id=>{
      const rect=page.controls.find((control:any)=>control.id===id)
        .nativeRectPixels;
      const data=renderer.canvas.getContext('2d').getImageData(
        pageX+rect[0],pageY+rect[1],rect[2]+4,rect[3]+4
      ).data;
      const points:number[][]=[];
      for(let y=0;y<rect[3]+4;y++){
        for(let x=0;x<rect[2]+4;x++){
          const offset=(y*(rect[2]+4)+x)*4;
          const red=data[offset],green=data[offset+1],blue=data[offset+2];
          if(Math.max(red,green,blue)-Math.min(red,green,blue)>8){
            points.push([x,y]);
          }
        }
      }
      return points.length?[
        Math.min(...points.map(point=>point[0])),
        Math.max(...points.map(point=>point[0])),
        Math.min(...points.map(point=>point[1])),
        Math.max(...points.map(point=>point[1]))
      ]:[];
    });
  });
  expect(equipmentIconBounds.every(bounds=>
    bounds.length===4&&bounds[1]!-bounds[0]!>=20&&bounds[3]!-bounds[2]!>=17
  )).toBe(true);
  const equipmentGaugeColors=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const root=renderer.unitInfoTemplate;
    const page=renderer.unitInfoPageTemplates.get(179);
    const [windowWidth,windowHeight]=root.nativeWindowPixels;
    const [borderX,borderY]=renderer.nativeDialogClientOrigin(root);
    const tab=root.controls.find((control:any)=>control.id===1029);
    const display=tab.nativeTabDisplayRect;
    const pageX=Math.trunc((renderer.canvas.width-windowWidth)/2)
      +borderX+tab.nativeRectPixels[0]+display[0];
    const pageY=Math.trunc((renderer.canvas.height-windowHeight)/2)
      +borderY+tab.nativeRectPixels[1]+display[1];
    return [1422,1423].map(id=>{
      const rect=page.controls.find((control:any)=>control.id===id)
        .nativeRectPixels;
      const data=renderer.canvas.getContext('2d').getImageData(
        pageX+rect[0],pageY+rect[1],rect[2],rect[3]
      ).data;
      let blue=0,magenta=0;
      for(let offset=0;offset<data.length;offset+=4){
        if(data[offset]===0&&data[offset+1]===0&&data[offset+2]===255)blue++;
        if(data[offset]===240&&data[offset+1]===0&&data[offset+2]===240)magenta++;
      }
      return {blue,magenta};
    });
  });
  expect(equipmentGaugeColors).toEqual([
    {blue:expect.any(Number),magenta:expect.any(Number)},
    {blue:expect.any(Number),magenta:expect.any(Number)}
  ]);
  expect(equipmentGaugeColors.every(row=>row.blue>0&&row.magenta>0))
    .toBe(true);
  await page.locator('#battle').screenshot({
    path:'test-results/s00-unit-info-canvas-1.png'
  });
  await page.screenshot({path:'test-results/s00-unit-info-equipment.png'});
  const strategyTab=await tabPoint(2);
  await page.mouse.click(strategyTab.x,strategyTab.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds().pageResourceId
  )).toBe(200);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return {
      bounds:renderer.nativeUnitInfoBounds(),
      first:renderer.unitInfoView.strategies[0]
    };
  })).toMatchObject({
    bounds:{pageResourceId:200,pageScroll:0},
    first:{name:'\u706b\u9635',effectText:'\u653b\u51fb(\u706b)',cost:12}
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer
      .nativeUnitInfoStrategyColumnLayout()
  )).toEqual({
    types:[0,2],labels:['\u7b56\u7565\u540d','MP'],widths:[88,27]
  });
  await page.locator('#battle').screenshot({
    path:'test-results/s00-unit-info-canvas-2.png'
  });
  const tabTextRaster=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.unitInfoTemplate;
    const tab=template.controls.find((control:any)=>control.id===1029)
      .nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const canvas=renderer.canvas as HTMLCanvasElement;
    // ImageGrab(window=tab) includes the two-pixel child-window edge.
    const x=Math.trunc((canvas.width-windowWidth)/2)+borderX+tab[0]+2;
    const y=Math.trunc((canvas.height-windowHeight)/2)+borderY+tab[1]+2;
    const pixels=canvas.getContext('2d')!.getImageData(x,y,150,40).data;
    let blackPixels=0;
	  let positionHash=2166136261;
    const topColumns:number[]=[];
    for(let row=0;row<40;row++){
      for(let column=0;column<150;column++){
        const offset=(row*150+column)*4;
        if(
          pixels[offset]===0&&pixels[offset+1]===0
          &&pixels[offset+2]===0
        ){
          blackPixels++;
	          positionHash=(Math.imul(
	            positionHash^(row*150+column),16777619
	          )>>>0);
          if(row<20)topColumns.push(column);
        }
      }
    }
    const selectionRects=template.controls.find(
      (control:any)=>control.id===1029
    ).nativeTabSelectionRects[2] as number[][];
    const itemBlackPixels=selectionRects.map((rect:number[])=>{
      let count=0;
      for(let row=rect[1];row<rect[1]+rect[3];row++){
        for(let column=rect[0];column<rect[0]+rect[2];column++){
          const offset=(row*150+column)*4;
          if(
            pixels[offset]===0&&pixels[offset+1]===0
            &&pixels[offset+2]===0
          )count++;
        }
      }
      return count;
    });
    return {
	      blackPixels,positionHash,
      topWidth:Math.max(...topColumns)-Math.min(...topColumns)+1,
      itemBlackPixels
    };
  });
  await page.screenshot({path:'test-results/s00-unit-info-strategy.png'});
  expect(tabTextRaster).toEqual({
    // Resource-200's live header masks contain 164 + 49 black pixels. The
    // raster crop now matches the native black-pixel count (691 after the
    // surrounding tab labels); remaining non-black chrome is tracked by the
    // same-state native/Web verifier.
	    blackPixels:691,positionHash:1009780975,topWidth:120,
    itemBlackPixels:[88,105,100,184,214]
  });
  const historyTab=await tabPoint(3);
  await page.mouse.click(historyTab.x,historyTab.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds().pageResourceId
  )).toBe(205);
  expect(await page.evaluate(()=>{
    const view=(window as any).nativePort.renderer.unitInfoView;
    return {
      biography:view.biography,
      battleSummary:view.battleSummary,baseStats:[...view.baseStats]
    };
  })).toMatchObject({
    biography:expect.stringMatching(/^\u5b57\u5b5f\u5fb7/),
    battleSummary:expect.stringMatching(/^\u51fa\u9635\u6570\s*\d+  \u64a4\u9000\u6570\s*\d+$/),
    baseStats:[82,92,98,80,84]
  });
  await page.locator('#battle').screenshot({
    path:'test-results/s00-unit-info-canvas-3.png'
  });
  await page.screenshot({path:'test-results/s00-unit-info-history.png'});
  const traitsTab=await tabPoint(4);
  await page.mouse.click(traitsTab.x,traitsTab.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds().pageResourceId
  )).toBe(284);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return {
      movementArt:renderer.unitInfoView.movementArt,
      attackRange:renderer.unitInfoView.attackRange,
      classDescription:renderer.unitInfoView.classDescription,
      classTraits:renderer.unitInfoView.classTraits
    };
  })).toMatchObject({
    movementArt:expect.any(Number),
    attackRange:expect.any(Number),
    classDescription:expect.stringMatching(
      /\u541b\u4e3b\u7c7b\u5175\u79cd/
    ),
    classTraits:{
      className:'\u9738\u738b',weaponType:'\u5251',
      armorType:'\u94e0\u7532',attackRank:'A',spiritRank:'A',
      defenseRank:'A',agilityRank:'A',luckRank:'A',move:7
    }
  });
  await expect.poll(()=>page.evaluate(()=>({
    movement:(window as any).nativePort.renderer.rawMovementImages.size,
    hitarea:(window as any).nativePort.renderer.rawHitareaImages.size
  }))).toMatchObject({movement:expect.any(Number),hitarea:1});
  await page.locator('#battle').screenshot({
    path:'test-results/s00-unit-info-canvas-4.png'
  });
  await page.screenshot({path:'test-results/s00-unit-info-traits.png'});
  const beforeNext=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()
  );
  expect(beforeNext.canNext).toBe(true);
  const nextUnit=canvasPoint(
    unitInfoOriginX+unitInfoTabs.origin[0]
      +unitInfoTabs.next[0]+unitInfoTabs.next[2]/2,
    unitInfoOriginY+unitInfoTabs.origin[1]
      +unitInfoTabs.next[1]+unitInfoTabs.next[3]/2
  );
  await page.mouse.click(nextUnit.x,nextUnit.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds().unitId
  )).not.toBe(beforeNext.unitId);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()
  )).toMatchObject({tab:4,pageResourceId:284});
  const nativeClose=canvasPoint(
    unitInfoOriginX+unitInfoTabs.window[0]-12,
    unitInfoOriginY+19
  );
  const captionCloseSample=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const [width,height]=renderer.unitInfoTemplate.nativeWindowPixels;
    const originX=Math.trunc((renderer.canvas.width-width)/2);
    const originY=Math.trunc((renderer.canvas.height-height)/2);
    const context=renderer.canvas.getContext('2d');
    const glyph=context.getImageData(
      originX+width-32,originY+6,31,19
    ).data;
    let glyphMin=255;
    for(let index=0;index<glyph.length;index+=4){
      glyphMin=Math.min(
        glyphMin,
        Math.floor((glyph[index]+glyph[index+1]+glyph[index+2])/3)
      );
    }
    return {
      face:[...context.getImageData(
        originX+5,originY+5,1,1
      ).data],
      glyphMin
    };
  });
  expect(await captionCloseSample()).toEqual({
    face:[243,243,243,255],glyphMin:138
  });
  await page.mouse.move(nativeClose.x,nativeClose.y);
  await page.mouse.down();
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await captionCloseSample()).toEqual({
    face:[243,243,243,255],glyphMin:176
  });
  await page.mouse.move(nativeClose.x-30,nativeClose.y);
  await page.mouse.up();
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await captionCloseSample()).toEqual({
    face:[243,243,243,255],glyphMin:138
  });
  await page.mouse.click(nativeClose.x,nativeClose.y);
  await expect(page.locator('#unit-info-dialog')).toBeHidden();
  expect(errors).toEqual([]);
});

test('unit information waits for native art before exposing its first frame',async({page})=>{
  test.setTimeout(60_000);
  await page.route('**/assets/native-extracted/Hitarea/**',async route=>{
    await new Promise(resolve=>setTimeout(resolve,1000));
    await route.continue();
  });
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.rawHitareaImages.clear();
    port.renderer.hitareaLoading.clear();
    port.session.debugSelectSlot(0);
  });
  await expect(page.locator('#unit-info')).toBeEnabled();
  await page.locator('#unit-info').click();
  const firstFrame=await page.evaluate(()=>({
    dialogHidden:document.querySelector<HTMLElement>('#unit-info-dialog')!.hidden,
    bounds:(window as any).nativePort.renderer.nativeUnitInfoBounds()
  }));
  expect(firstFrame).toEqual({dialogHidden:true,bounds:undefined});
  const beforeInput=await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return {
      selected:session.selected?.slot,
      actionMode:session.actionMode,
      side:session.currentSide
    };
  });
  const box=(await page.locator('#battle').boundingBox())!;
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  expect(await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return {
      selected:session.selected?.slot,
      actionMode:session.actionMode,
      side:session.currentSide
    };
  })).toEqual(beforeInput);
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()
  )).toMatchObject({tab:0,pageResourceId:178});
  await page.setViewportSize({width:1000,height:560});
  await expect.poll(()=>page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!
      .getBoundingClientRect();
    const dialog=document.querySelector<HTMLElement>('#unit-info-dialog')!
      .getBoundingClientRect();
    return Math.max(
      Math.abs(
        dialog.left+dialog.width/2-(canvas.left+canvas.width/2)
      ),
      Math.abs(
        dialog.top+dialog.height/2-(canvas.top+canvas.height/2)
      )
    );
  }),{timeout:5_000}).toBeLessThanOrEqual(1);
});

test('strategy detail waits for native range resources before opening',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&strategyDetail=10');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort?.renderer
      .nativeStrategyDetailState()?.effectId
  ),{timeout:45_000}).toBe(10);
  let markIntercepted=()=>{};
  let release=()=>{};
  const intercepted=new Promise<void>(resolve=>{markIntercepted=resolve;});
  const held=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/native-extracted/Hitarea/**',async route=>{
    markIntercepted();
    await held;
    await route.continue();
  });
  try{
    await page.evaluate(()=>{
      const renderer=(window as any).nativePort.renderer;
      const view=renderer.strategyDetailView;
      renderer.hideNativeStrategyDetail();
      renderer.rawHitareaImages.clear();
      renderer.hitareaLoading.clear();
      (window as any).__detailLoad=renderer.showNativeStrategyDetail({
        ...view,hitareaBytes:undefined,effareaBytes:undefined
      });
    });
    await intercepted;
    expect(await page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeStrategyDetailState()
    )).toBeUndefined();
  }finally{
    release();
  }
  expect(await page.evaluate(()=>(window as any).__detailLoad)).toBe(true);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyDetailState()?.effectId
  ),{timeout:15_000}).toBe(10);
});

test('shop waits for native portrait and row resources before opening',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&shop=327');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort?.renderer.nativeShopState()?.resourceId
  ),{timeout:45_000}).toBe(327);
  let markIntercepted=()=>{};
  let release=()=>{};
  const intercepted=new Promise<void>(resolve=>{markIntercepted=resolve;});
  const held=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/ui/dll/itemicon/1998.png',async route=>{
    markIntercepted();
    await held;
    await route.fulfill({path:'public/assets/ui/dll/itemicon/0000.png'});
  });
  try{
    await page.evaluate(()=>{
      const renderer=(window as any).nativePort.renderer;
      const view=renderer.shopView;
      renderer.hideNativeShop();
      (window as any).__shopLoad=renderer.showNativeShop({
        ...view,
        rows:view.rows.map((row:any,index:number)=>index===0?{
          ...row,
          iconIndex:999
        }:row)
      });
    });
    await intercepted;
    expect(await page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeShopState()
    )).toBeUndefined();
  }finally{
    release();
  }
  expect(await page.evaluate(()=>(window as any).__shopLoad)).toBe(true);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({resourceId:327});
});

test('stale failed shop resources do not replace a newer modal',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&shop=327');
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort?.renderer.nativeShopState()?.resourceId
  ),{timeout:45_000}).toBe(327);
  let markIntercepted=()=>{};
  let release=()=>{};
  const intercepted=new Promise<void>(resolve=>{markIntercepted=resolve;});
  const held=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/ui/dll/itemicon/1998.png',async route=>{
    markIntercepted();
    await held;
    await route.abort();
  });
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const view=renderer.shopView;
    (window as any).__shopBaseView=view;
    renderer.hideNativeShop();
    (window as any).__oldShopLoad=renderer.showNativeShop({
      ...view,
      rows:view.rows.map((row:any,index:number)=>index===0?
        {...row,iconIndex:999}:row)
    });
  });
  await intercepted;
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return renderer.showNativeShop((window as any).__shopBaseView);
  })).toBe(true);
  await page.evaluate(()=>(window as any).__newerShopReady=true);
  release();
  expect(await page.evaluate(()=>(window as any).__oldShopLoad)).toBe(false);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeShopState()
  )).toMatchObject({resourceId:327});
});

test('toolbar information waits for its native item icons before opening',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    let first=-1,last=-1;
    for(let x=0;x<metrics.width;x++){
      if(renderer.toolbarCommandAt(x,4)!==40147)continue;
      if(first<0)first=x;
      last=x;
    }
    if(first<0)throw new Error('Missing toolbar command 40147');
    return {
      x:metrics.rect.left+((first+last+1)/2)*metrics.rect.width/metrics.width,
      y:metrics.rect.top+4*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.toolbarDialog?.templateId
  )).toBe(325);
  let markIntercepted=()=>{};
  let release=()=>{};
  const intercepted=new Promise<void>(resolve=>{markIntercepted=resolve;});
  const held=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/ui/dll/itemicon/1998.png',async route=>{
    markIntercepted();
    await held;
    await route.fulfill({path:'public/assets/ui/dll/itemicon/0000.png'});
  });
  try{
    await page.evaluate(()=>{
      const renderer=(window as any).nativePort.renderer;
      const view=renderer.toolbarDialog;
      renderer.hideNativeToolbarDialog();
      (window as any).__toolbarLoad=renderer.showNativeToolbarDialog({
        ...view,
        itemViews:{
          ...view.itemViews,
          weapons:view.itemViews.weapons.map((row:any,index:number)=>
            index===0?{...row,iconIndex:999}:row
          )
        }
      });
    });
    await intercepted;
    expect(await page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
    )).toBeUndefined();
  }finally{
    release();
  }
  expect(await page.evaluate(()=>(window as any).__toolbarLoad)).toBe(true);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
  )).toMatchObject({templateId:325});
});

test('battle item menu waits for native icons before opening',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.acted=false;unit.hidden=false;
    port.session.debugSelectSlot(unit.slot);
    port.renderer.onTile(unit.x,unit.y);
    port.renderer.nativeItemIcons.clear();
  });
  await expect(page.locator('#action-menu')).toBeVisible();
  let markIntercepted=()=>{};
  let release=()=>{};
  const intercepted=new Promise<void>(resolve=>{markIntercepted=resolve;});
  const held=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/ui/dll/itemicon/**.png',async route=>{
    markIntercepted();
    await held;
    await route.continue();
  });
  try{
    await page.locator('#action-menu button[data-command="1289"]').click();
    await intercepted;
    expect(await page.evaluate(()=>({
      hidden:document.querySelector<HTMLElement>('#item-menu')!.hidden,
      bounds:(window as any).nativePort.renderer.nativeItemMenuBounds()
    }))).toEqual({hidden:true,bounds:undefined});
  }finally{
    release();
  }
  await expect(page.locator('#item-menu')).toBeVisible();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeItemMenuBounds()
  )).toMatchObject({rowCount:expect.any(Number),scroll:0});
  await page.setViewportSize({width:1000,height:560});
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    const scaleX=metrics.rect.width/metrics.width;
    const scaleY=metrics.rect.height/metrics.height;
    const menu=document.querySelector<HTMLElement>('#item-menu')!
      .getBoundingClientRect();
    let maximum=Math.max(
      Math.abs(menu.left-(metrics.rect.left+0x10*scaleX)),
      Math.abs(menu.top-(metrics.rect.top+0x38*scaleY)),
      Math.abs(menu.width-261*scaleX),
      Math.abs(menu.height-278*scaleY)
    );
    for(const control of renderer.nativeItemMenuControlLayout()){
      const element=document.querySelector<HTMLElement>(
        `#item-menu [data-native-control="${control.controlId}"]`
      );
      if(!element)continue;
      const rect=element.getBoundingClientRect();
      maximum=Math.max(
        maximum,
        Math.abs(rect.left-(menu.left+control.left*scaleX)),
        Math.abs(rect.top-(menu.top+control.top*scaleY))
      );
    }
    return maximum;
  }),{timeout:5_000}).toBeLessThanOrEqual(1);
});

test('party setup stays aligned after viewport resize',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?story=28');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>(
        '#dialogue-choices button'
      );
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
    },20);
  });
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  // R_28 stores the setup command; the native sortie callback opens the
  // chooser separately. This is the same transition pinned by the R_28 test.
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.session.beginNativePartySelection())).toBe(true);
  await expect(page.locator('#party-setup')).toBeVisible({timeout:45_000});
  await page.setViewportSize({width:1000,height:560});
  await expect.poll(()=>page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!
      .getBoundingClientRect();
    const panel=document.querySelector<HTMLElement>('#party-setup')!
      .getBoundingClientRect();
    return Math.max(
      Math.abs(panel.left+panel.width/2-(canvas.left+canvas.width/2)),
      Math.abs(panel.top+panel.height/2-(canvas.top+canvas.height/2))
    );
  }),{timeout:5_000}).toBeLessThanOrEqual(1);
});

test('save dialog controls stay aligned after viewport resize',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&chrome=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);
  await page.locator('#load-battle').click();
  await expect(page.locator('#save-dialog')).toBeVisible();
  await page.setViewportSize({width:1000,height:560});
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    const scaleX=metrics.rect.width/metrics.width;
    const scaleY=metrics.rect.height/metrics.height;
    const dialog=document.querySelector<HTMLElement>('#save-dialog')!
      .getBoundingClientRect();
    let maximum=Math.max(
      Math.abs(dialog.left+dialog.width/2-(metrics.rect.left+metrics.rect.width/2)),
      Math.abs(dialog.top+dialog.height/2-(metrics.rect.top+metrics.rect.height/2))
    );
    for(const control of renderer.nativeSaveDialogControlLayout()){
      if(control.controlId!==1487&&control.controlId!==2)continue;
      const element=document.querySelector<HTMLElement>(
        `#save-dialog [data-native-control="${control.controlId}"]`
      );
      if(!element)continue;
      const rect=element.getBoundingClientRect();
      maximum=Math.max(
        maximum,
        Math.abs(rect.left-(dialog.left+control.left*scaleX)),
        Math.abs(rect.top-(dialog.top+control.top*scaleY))
      );
    }
    return maximum;
  }),{timeout:5_000}).toBeLessThanOrEqual(1);
});

test('S02 launches through the same native scenario host',async({page})=>{
  await page.goto('/?scenario=2');
  await expect(page.locator('#inspector h1')).toHaveText('S_02');
  await expect(page.locator('#status')).toContainText('原生单位 33 / 33');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  expect(await page.evaluate(()=>({
    mapId:(window as any).nativePort.state.mapId,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({mapId:2,unsupported:[]});
});

test('S04 opening executes the native level-growth command',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=4');
  await expect(page.locator('#inspector h1')).toHaveText('S_04');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:150_000}
  ).toBe(true);
  expect(await page.evaluate(()=>({
    mapId:(window as any).nativePort.state.mapId,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({mapId:4,unsupported:[]});
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId<0x200);
    if(!unit)return {unit:false};
    const memory=port.state.memory;
    const character=0x004a1b68+unit.unitId*0x48;
    const actor=0x004b2c50+unit.slot*0x24;
    const characterBefore=memory.bytes.slice(
      character-memory.base,character-memory.base+0x48
    );
    const actorBefore=memory.bytes.slice(
      actor-memory.base,actor-memory.base+0x24
    );
    const hpBefore=unit.hp,actorHpBefore=memory.readU32(actor+0x10);
    const applied=port.session.eexEventHost().applyLevelGrowthCommand(
      unit.unitId,1,false
    );
    const characterAfter=memory.bytes.slice(
      character-memory.base,character-memory.base+0x48
    );
    const actorAfter=memory.bytes.slice(
      actor-memory.base,actor-memory.base+0x24
    );
    return {
      unit:true,applied,
      characterChanged:characterBefore.some(
        (value:number,index:number)=>value!==characterAfter[index]
      ),
      actorUnchanged:actorBefore.every(
        (value:number,index:number)=>value===actorAfter[index]
      ),
      hpUnchanged:unit.hp===hpBefore&&memory.readU32(actor+0x10)===actorHpBefore
    };
  })).toEqual({
    unit:true,applied:true,characterChanged:true,
    actorUnchanged:true,hpUnchanged:true
  });
});

test('S07 opening executes native choices, camera and terrain commands',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=7');
  await expect(page.locator('#inspector h1')).toHaveText('S_07');
  await expect(page.locator('#status')).toContainText('原生单位 19 / 35');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const choice=page.locator('#dialogue-choices button').first();
    const next=page.locator('#dialogue-next');
    if(!complete&&await choice.isVisible())await choice.click();
    else if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:90_000}).toBe(true);
  expect(await page.evaluate(()=>(window as any).nativePort.state.mapId)).toBe(7);
  const unsupported=await page.evaluate(()=>
    (window as any).nativePort.session.lastUnsupported
  );
  expect(unsupported).toEqual([]);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const presented=port.state.units.filter((unit:any)=>{
      const status=port.state.memory.readU8(
        0x004b2c50+unit.slot*0x24+0x0c
      );
      return status===2&&unit.hp>0;
    });
    const cells=new Map<string,number[]>();
    const occupancy=[] as any[];
    for(const unit of presented){
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const value=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(value!==unit.slot)occupancy.push({slot:unit.slot,x:unit.x,y:unit.y,value});
    }
    return {
      duplicates:[...cells.entries()].filter(([,slots])=>slots.length>1),
      occupancy
    };
  })).toEqual({duplicates:[],occupancy:[]});
});

test('S57 opening runs through the same native scenario host',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=57');
  await expect(page.locator('#inspector h1')).toHaveText('S_57');
  await expect(page.locator('#status')).toContainText('原生单位 16 / 34');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const choice=page.locator('#dialogue-choices button').first();
    const next=page.locator('#dialogue-next');
    if(!complete&&await choice.isVisible())await choice.click();
    else if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:90_000}).toBe(true);
  expect(await page.evaluate(()=>({
    mapId:(window as any).nativePort.state.mapId,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({mapId:57,unsupported:[]});
});

test('S13 opening executes the native duel presentation sequence',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=13');
  await expect(page.locator('#inspector h1')).toHaveText('S_13');
  await expect(page.locator('#status')).toContainText('原生单位 28 / 32');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:150_000}
  ).toBe(true);
  expect(await page.evaluate(()=>({
    mapId:(window as any).nativePort.state.mapId,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({mapId:13,unsupported:[]});
});

test('S36 opening executes native text and effect commands',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=36');
  await expect(page.locator('#inspector h1')).toHaveText('S_36');
  await expect(page.locator('#status')).toContainText('原生单位 36 / 39');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>('#dialogue-choices button');
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete)),
    {timeout:150_000}
  ).toBe(true);
  expect(await page.evaluate(()=>({
    mapId:(window as any).nativePort.state.mapId,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({mapId:36,unsupported:[]});
});

test('S01 defeat of all enemies executes the native victory branch',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    for(const unit of port.state.units){
      if(unit.slot<35)continue;
      unit.hp=0;
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,0);
    }
    (window as any).__dialogueTimer=setInterval(()=>{
      const port=(window as any).nativePort;
      if(port?.renderer?.nativeSmallMapState?.().visible){
        port.renderer.setNativeSmallMapVisible(false);
      }
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },30);
    void port.session.endTurn();
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort.session.battleEnded)),
    {timeout:90_000}
  ).toBe(true);
  expect(await page.evaluate(()=>({
    result:(window as any).nativePort.session.battleResult,
    unsupported:(window as any).nativePort.session.lastUnsupported,
    turnEventFlag:(window as any).nativePort.session.scriptFlags[11]
  }))).toEqual({result:'victory',unsupported:[],turnEventFlag:1});
  const eventUnsupported=await page.evaluate(()=>
    (window as any).nativePort.session.scenarioEventUnsupported
  );
  expect(eventUnsupported).not.toContain(38);
  expect(eventUnsupported).not.toContain(46);
});

test('S01 Cao Cao death executes the scenario-object defeat branch',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const leader=port.state.units.find((unit:any)=>unit.slot===0);
    leader.hp=0;
    port.state.memory.writeU8(0x004b2c50+0x0c,4);
    (window as any).__dialogueTimer=setInterval(()=>{
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },30);
    void port.session.endTurn();
  });
  await expect.poll(
    ()=>page.evaluate(()=>Boolean((window as any).nativePort.session.battleEnded)),
    {timeout:90_000}
  ).toBe(true);
  expect(await page.evaluate(()=>({
    result:(window as any).nativePort.session.battleResult,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({result:'defeat',unsupported:[]});
});

test('native mouse movement and attack use the native cost map and action path',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    port.session.currentSide='player';
    port.session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    enemy.hidden=false;enemy.hp=Math.max(1,enemy.hp);enemy.acted=false;
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+enemy.slot*0x24+0x0c,2);
    port.session.debugSelectSlot(player.slot);
    const costs=port.session.debugReachableCells()
      .filter((cell:any)=>cell.cost>0);
    const target=costs
      .filter((cell:any)=>
        Math.abs(cell.x-enemy.x)+Math.abs(cell.y-enemy.y)===1
      )
      .sort((a:any,b:any)=>a.cost-b.cost)[0]??costs[0];
    const unitPoint=port.renderer.tileClientPoint(player.x,player.y);
    const targetPoint=port.renderer.tileClientPoint(target.x,target.y);
    const enemyPoint=port.renderer.tileClientPoint(enemy.x,enemy.y);
    port.session.cancelSelection();
    return {
      target,costs,unitPoint,targetPoint,enemyPoint,
      playerSlot:player.slot
    };
  });
  expect(setup.costs.length).toBeGreaterThan(0);
  expect(setup.target.cost).toBeGreaterThan(0);
  await page.mouse.click(setup.unitPoint.x,setup.unitPoint.y);
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.mouse.click(setup.targetPoint.x,setup.targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const unit=(window as any).nativePort.state.units
      .find((row:any)=>row.unitId===0);
    return {x:unit.x,y:unit.y};
  })).toEqual({x:setup.target.x,y:setup.target.y});
  await expect(page.locator('#action-menu')).toBeVisible();
  const attack=page.locator('#action-menu button[data-command="1287"]');
  if(!await attack.isDisabled()){
    await attack.click();
    await expect(page.locator('#action-menu')).toBeHidden();
    await page.mouse.click(
      setup.enemyPoint.x,setup.enemyPoint.y,{button:'right'}
    );
    await expect(page.locator('#action-menu')).toBeVisible();
    await expect.poll(()=>page.evaluate((slot)=>{
      const port=(window as any).nativePort;
      const player=port.state.units.find((unit:any)=>unit.slot===slot);
      return{
        selected:port.session.selected?.slot,
        x:player.x,y:player.y,acted:player.acted
      };
    },setup.playerSlot)).toEqual({
      selected:setup.playerSlot,
      x:setup.target.x,y:setup.target.y,acted:false
    });
    await attack.click();
    await page.mouse.click(setup.enemyPoint.x,setup.enemyPoint.y);
    await expect.poll(()=>page.evaluate(()=>{
      const port=(window as any).nativePort;
      const player=port.state.units.find((unit:any)=>unit.unitId===0);
      return {
        acted:player.acted,
        unsupported:port.session.lastUnsupported
      };
    })).toEqual({acted:true,unsupported:[]});
  }
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===0);
    return {
      x:unit.x,y:unit.y,flags:unit.actorFlags,
      unsupported:port.session.lastUnsupported
    };
  })).toMatchObject({
    x:setup.target.x,y:setup.target.y,unsupported:[]
  });
});

test('canceling after a native move restores the action origin and occupancy',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1600,height:1200});
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    port.session.currentSide='player';
    port.session.battleStarted=true;
    player.hidden=false;
    player.hp=Math.max(1,player.hp);
    player.acted=false;
    port.session.cancelSelection();
    port.session.debugSelectSlot(player.slot);
    const target=port.session.debugReachableCells()
      .filter((cell:any)=>
        cell.cost>0&&(cell.x!==player.x||cell.y!==player.y)
      )
      .sort((first:any,second:any)=>first.cost-second.cost)[0];
    port.session.cancelSelection();
    return{
      slot:player.slot,
      origin:{x:player.x,y:player.y},
      target,
      unitPoint:port.renderer.tileClientPoint(player.x,player.y),
      targetPoint:port.renderer.tileClientPoint(target.x,target.y)
    };
  });
  await page.mouse.click(setup.unitPoint.x,setup.unitPoint.y);
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.mouse.click(setup.targetPoint.x,setup.targetPoint.y);
  await expect.poll(()=>page.evaluate((slot)=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===slot);
    return{x:unit.x,y:unit.y};
  },setup.slot)).toEqual({x:setup.target.x,y:setup.target.y});
  await expect(page.locator('#action-menu')).toBeVisible();
  expect(await page.evaluate(()=>({
    overlayVisible:(window as any).nativePort.renderer
      .nativeRangeOverlayVisible(),
    reach:(window as any).nativePort.renderer.reach
  }))).toEqual({overlayVisible:false,reach:undefined});
  await page.locator('#action-menu button[data-command="2"]').click();
  await expect(page.locator('#action-menu')).toBeHidden();
  const restored=await page.evaluate(({slot,origin,target})=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===slot);
    return{
      position:{x:unit.x,y:unit.y},
      originOccupancy:port.state.occupancy[
        origin.y*port.state.width+origin.x
      ],
      targetOccupancy:port.state.occupancy[
        target.y*port.state.width+target.x
      ]
    };
  },setup);
  expect(restored.position).toEqual(setup.origin);
  expect(restored.originOccupancy).toBe(setup.slot);
  expect(restored.targetOccupancy).not.toBe(setup.slot);
});

test('native move cancellation restores facing through the 0x43FD34 mirror rule',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    if(!player)throw new Error('Expected arena player');
    const width=port.state.width;
    const origin={x:player.x,y:player.y};
    const moved={x:player.x+1,y:player.y};
    const actor=0x004b2c50+player.slot*0x24;
    port.state.memory.writeU8(actor+0x0c,2);
    const placeMoved=(flags:number)=>{
      port.state.memory.writeU8(actor+6,moved.x);
      port.state.memory.writeU8(actor+7,moved.y);
      port.state.memory.writeU8(actor+0x0d,flags);
      player.x=moved.x;player.y=moved.y;player.actorFlags=flags;
      port.state.occupancy.fill(0xff);
      port.state.occupancy[moved.y*width+moved.x]=player.slot;
    };
    placeMoved(4);
    session.actionOrigin={slot:player.slot,...origin,direction:1};
    session.restoreNativeActionOrigin();
    const restoredDirectionOne={
      position:{x:player.x,y:player.y},
      flags:player.actorFlags,
      originOccupancy:port.state.occupancy[
        origin.y*width+origin.x
      ],
      movedOccupancy:port.state.occupancy[moved.y*width+moved.x]
    };
    placeMoved(8);
    session.actionOrigin={slot:player.slot,...origin,direction:3};
    session.restoreNativeActionOrigin();
    const restoredDirectionThree={
      position:{x:player.x,y:player.y},flags:player.actorFlags
    };
    return{slot:player.slot,origin,restoredDirectionOne,restoredDirectionThree};
  });
  expect(result.restoredDirectionOne.position).toEqual(result.origin);
  expect(result.restoredDirectionOne.originOccupancy).toBe(result.slot);
  expect(result.restoredDirectionOne.movedOccupancy).not.toBe(result.slot);
  expect(result.restoredDirectionOne.flags&8).toBe(8);
  expect(result.restoredDirectionOne.flags&4).toBe(0);
  expect(result.restoredDirectionThree.flags&8).toBe(0);
});

test('equipment experience level-up presents native growth feedback',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0)!;
    const character=0x004a1b68+unit.unitId*0x48;
    if(port.state.memory.readU8(character+0x2e)===0xff){
      port.state.memory.writeU8(character+0x2e,1);
    }
    port.state.memory.writeU8(character+0x2f,8);
    port.state.memory.writeU8(character+0x30,90);
    session.applyNativeEquipmentExperience(unit,0,20);
    return{
      level:port.state.memory.readU8(character+0x2f),
      experience:port.state.memory.readU8(character+0x30),
      growth:port.renderer.nativeEquipmentGrowthState()
    };
  });
  expect(result.level).toBe(9);
  expect(result.growth).toEqual({
    unitIndex:expect.any(Number),slot:0,message:'武器等级上升！',
    iconIndex:expect.any(Number)
  });
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeEquipmentGrowthState()?.iconPainted
  )).toBe(true);
});

test('invalid move targets use the native 0x47467A error feedback',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;
    player.hp=Math.max(1,player.hp);
    player.acted=false;
    session.debugSelectSlot(player.slot);
    const index=session.reach.findIndex((cost:number)=>cost===255);
    const unreachable=index<0?undefined:{
      x:index%port.state.width,y:Math.floor(index/port.state.width)
    };
    if(!unreachable)throw new Error('Expected an unreachable cell');
    let calls=0;
    session.playUiInvalidSound=()=>{calls++;};
    await session.clickTile(unreachable.x,unreachable.y);
    return{
      calls,
      hint:port.renderer.nativeBattleHintState()?.text,
      origin:{x:player.x,y:player.y},
      position:{x:player.x,y:player.y}
    };
  });
  expect(result.calls).toBe(1);
  expect(result.hint).toBe('因为有其他部队，所以不能移动。');
  expect(result.position).toEqual(result.origin);
  await page.mouse.click(500,500);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeBattleHintState()
  )).toBeUndefined();
});

test('the zero-distance selection branch clears ranges before the action menu',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    port.session.currentSide='player';
    port.session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    port.session.cancelSelection();
    return port.renderer.tileClientPoint(player.x,player.y);
  });
  await page.mouse.click(point.x,point.y);
  await expect(page.locator('#action-menu')).toBeHidden();
  expect(await page.evaluate(()=>({
    visible:(window as any).nativePort.renderer.nativeRangeOverlayVisible(),
    reach:(window as any).nativePort.renderer.reach
  }))).toEqual({visible:true,reach:expect.any(Array)});
  await page.mouse.click(point.x,point.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  expect(await page.evaluate(()=>({
    visible:(window as any).nativePort.renderer.nativeRangeOverlayVisible(),
    reach:(window as any).nativePort.renderer.reach
  }))).toEqual({visible:false,reach:undefined});
  const terminalPrompt=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004b3d09,6);
    port.session.stepNativeBattleSelectionFrame(0);
    return {
      terminal:port.session.nativeBattleSelectionHostState().terminal,
      confirm:port.renderer.nativeConfirmState()
    };
  });
  expect(terminalPrompt).toMatchObject({
    terminal:0,
    confirm:{title:'确认',message:'结束所有部队的命令吗？',resourceId:340}
  });
  const canvas=await page.locator('#battle').boundingBox();
  const metrics=await page.evaluate(()=>
    (window as any).nativePort.renderer.nativeViewMetrics()
  );
  if(!canvas)throw new Error('Battle canvas has no browser bounds');
  const clickConfirm=async(id:number)=>{
    const button=await page.evaluate(buttonId=>
      (window as any).nativePort.renderer.nativeConfirmBounds().buttons.find(
        (candidate:any)=>candidate.id===buttonId
      ),id
    );
    if(!button)throw new Error(`Native terminal confirmation button ${id} is missing`);
    await page.locator('#battle').click({position:{
      x:button.x*canvas.width/metrics.width,
      y:button.y*canvas.height/metrics.height
    }});
  };
  await clickConfirm(7);
  await expect.poll(()=>page.evaluate(()=>({
    terminal:(window as any).nativePort.session.nativeBattleSelectionHostState().terminal,
    confirm:(window as any).nativePort.renderer.nativeConfirmState()
  }))).toEqual({terminal:0,confirm:undefined});
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004b3d09,6);
    port.session.stepNativeBattleSelectionFrame(0);
  });
  await clickConfirm(6);
  await expect.poll(()=>page.evaluate(()=>({
    terminal:(window as any).nativePort.session.nativeBattleSelectionHostState().terminal,
    confirm:(window as any).nativePort.renderer.nativeConfirmState()
  }))).toEqual({terminal:1,confirm:undefined});
});

test('acted player units cannot re-enter the movement selection state',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;
    player.hp=Math.max(1,player.hp);
    player.acted=false;
    player.actorFlags=0x80;
    port.state.memory.writeU8(0x004b2c50+player.slot*0x24+0x0d,0);
    session.debugSelectSlot(player.slot);
    if(!session.waitSelected())throw new Error('Wait action failed');
    const address=0x004b2c50+player.slot*0x24;
    const menu=document.querySelector<HTMLElement>('#action-menu');
    const afterWait={
      acted:player.acted,
      actorFlags:player.actorFlags,
      memoryFlags:port.state.memory.readU8(address+0x0d),
      actionMenuReady:session.actionMenuReady,
      actionMenuVisible:Boolean(menu
        &&getComputedStyle(menu).display!=='none'
        &&menu.getBoundingClientRect().width>0),
      rangeVisible:port.renderer.nativeRangeOverlayVisible(),
      reach:port.renderer.reach,
      commandState:port.state.memory.readU8(0x004b3d09)
    };
    let invalid=0;
    session.playUiInvalidSound=()=>{invalid++;};
    const before={x:player.x,y:player.y};
    await session.clickTile(player.x,player.y);
    return{
      afterWait,
      invalid,
      acted:player.acted,
      before,
      after:{x:player.x,y:player.y}
    };
  });
  expect(result).toEqual({
    afterWait:{
      acted:true,
      actorFlags:6,
      memoryFlags:6,
      actionMenuReady:false,
      actionMenuVisible:false,
      rangeVisible:false,
      reach:undefined,
      commandState:0
    },
    invalid:1,
    acted:true,
    before:result.before,
    after:result.before
  });
});

test('only native status-two actors participate in Web selection',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    const address=0x004b2c50+player.slot*0x24;
    port.state.memory.writeU8(address+0x0c,1);
    session.cancelSelection();
    let invalid=0;
    session.playUiInvalidSound=()=>{invalid++;};
    await session.clickTile(player.x,player.y);
    const statusOne={selected:session.selected?.slot,invalid};
    port.state.memory.writeU8(address+0x0c,2);
    await session.clickTile(player.x,player.y);
    return{
      statusOne,
      statusTwoSelected:session.selected?.slot
    };
  });
  expect(result).toEqual({
    statusOne:{selected:undefined,invalid:1},
    statusTwoSelected:0
  });
});

test('actor status color uses native phase gates and palette lookup',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    const hash=()=>{
      renderer.statusUnitImages.clear();
      renderer.actedUnitImages.clear();
      const image=renderer.unitImage(unit) as CanvasImageSource|undefined;
      if(!image)return undefined;
      const width=(image as any).width,height=(image as any).height;
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d')!;
      context.drawImage(image,0,0);
      const pixels=context.getImageData(0,0,width,height).data;
      let value=0x811c9dc5;
      for(const byte of pixels)value=Math.imul((value^byte)>>>0,0x01000193)>>>0;
      return value;
    };
    const sample=(phase:number,status:number,flags:number)=>{
      port.state.memory.writeU8(0x004b3d0d,phase);
      port.state.memory.writeU8(address+0x1e,status);
      port.state.memory.writeU8(address+0x0d,flags);
      port.state.memory.writeU32(address+0x10,10);
      unit.statusFlags=status;unit.actorFlags=flags;unit.hp=10;
      return hash();
    };
    return{
      normal:sample(0,0,0),
      phaseZeroStatus:sample(0,0x10,0),
      phaseOneStatus:sample(1,0x10,0),
      phaseTwoStatus:sample(2,0x10,0),
      phaseThreeStatus:sample(3,0x10,0),
      phaseTwoActedStatus:sample(2,0x10,6)
    };
  });
  expect(typeof result.normal).toBe('number');
  expect(result.phaseZeroStatus).toBe(result.normal);
  expect(result.phaseOneStatus).toBe(result.normal);
  expect(result.phaseTwoStatus).not.toBe(result.normal);
  expect(result.phaseThreeStatus).toBe(result.phaseTwoStatus);
  expect(result.phaseTwoActedStatus).not.toBe(result.phaseTwoStatus);
});

test('manual items reject targets outside native shape-one range',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const ally=port.state.units.find((unit:any)=>
      unit.side==='player'&&unit.slot!==player.slot
    )??port.state.units.find((unit:any)=>unit.slot!==player.slot);
    if(!ally)throw new Error('Expected another player unit');
    ally.side='player';
    session.currentSide='player';
    session.battleStarted=true;
    player.hidden=false;player.hp=Math.max(1,player.hp);player.acted=false;
    player.x=7;player.y=7;
    ally.hidden=false;ally.hp=Math.max(1,ally.hp);ally.acted=false;
    ally.x=10;ally.y=10;
    for(const unit of [player,ally]){
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,unit.x);
      port.state.memory.writeU8(address+7,unit.y);
      port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    }
    session.debugSelectSlot(player.slot);
    session.debugSetConsumableStock(87,1);
    if(!session.beginItemSelection(87))throw new Error('Item selection did not start');
    const rangeCells=(port.renderer.reach as number[]).flatMap(
      (value:number,index:number)=>value===255?[]:[index]
    );
    const farIndex=ally.y*port.state.width+ally.x;
    let invalid=0;
    session.playUiInvalidSound=()=>{invalid++;};
    await session.clickTile(ally.x,ally.y);
    return{
      invalid,
      farIndexInRange:rangeCells.includes(farIndex),
      actionMode:session.actionMode,
      allyHp:ally.hp
    };
  });
  expect(result).toMatchObject({
    invalid:1,farIndexInRange:false,actionMode:'item'
  });
});

test('manual item eligibility and promotion use live actor records',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const unit=port.state.units.find((candidate:any)=>
      candidate.side==='player'&&!candidate.hidden
    );
    if(!unit)throw new Error('Missing manual item actor');
    const record=0x004b2c50+unit.slot*0x24;
    const character=0x004a1b68+port.state.memory.readU16(record)*0x48;
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    port.state.memory.writeU8(record+0x0c,2);
    port.state.memory.writeU8(record+0x0d,2);
    port.state.memory.writeU8(record+6,9);
    port.state.memory.writeU8(record+7,10);
    port.state.memory.writeU32(record+0x10,Math.max(1,unit.maxHp-5));
    port.state.memory.writeU32(record+0x14,unit.maxMp);
    port.state.occupancy[10*port.state.width+9]=unit.slot;
    unit.hidden=false;unit.acted=false;
    session.currentSide='player';session.battleStarted=true;
    session.debugSetConsumableStock(87,1);
    session.debugSelectSlot(unit.slot);
    const rejectedByLiveActed=await session.useManualItem(87,unit.slot,true);

    port.state.memory.writeU8(record+0x0d,0);
    unit.acted=true;
    session.debugSelectSlot(unit.slot);
    const acceptedDespiteCachedActed=await session.useManualItem(
      87,unit.slot,true
    );

    port.state.memory.writeU8(record+0x0d,0);
    port.state.memory.writeU8(character+0x2b,0);
    port.state.memory.writeU8(character+0x2c,15);
    unit.unitId=999;unit.classId=0;unit.nativeLevel=15;
    session.debugSetConsumableStock(97,1);
    session.debugSelectSlot(unit.slot);
    const promotion=await session.useManualItem(97,unit.slot,true);
    return {
      rejectedByLiveActed,acceptedDespiteCachedActed,promotion,
      liveClass:port.state.memory.readU8(character+0x2b),
      cachedClass:unit.classId,
      hints:port.renderer.nativeBattleHintHistoryState()
    };
  });
  expect(result.rejectedByLiveActed.completed).toBe(false);
  expect(result.acceptedDespiteCachedActed.completed).toBe(true);
  expect(result.promotion.completed).toBe(true);
  expect(result.liveClass).toBe(1);
  expect(result.cachedClass).toBe(1);
  expect(result.hints.some((hint:string)=>
    hint.includes('的兵种提升为')&&hint.endsWith('！')
  )).toBe(true);
});

test('target-resource equipment fields read the live character record',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>
      candidate.side==='player'&&!candidate.hidden
    );
    if(!unit)throw new Error('Missing target-resource equipment actor');
    const actor=0x004b2c50+unit.slot*0x24;
    const character=0x004a1b68+port.state.memory.readU16(actor)*0x48;
    port.state.memory.writeU8(character+0x2e,52);
    port.state.memory.writeU8(character+0x2f,2);
    port.state.memory.writeU8(character+0x30,7);
    unit.equipmentSlots=[];
    const renderer=port.renderer;
    const presentation=renderer.showNativeTargetResource(unit,{
      branch:'detail',hpChange:1,mpChange:0,statusChange:0,
      itemGrowth0:0,itemGrowth1:0,finalFlag:0,zeroMode:0,
      currentHp:port.session.nativeActorHpForSlot(unit.slot),
      currentMp:port.session.nativeActorMpForSlot(unit.slot),
      currentStatus:0,frameCellX:0,frameCellY:0
    });
    const overlay=renderer.nativeTargetResourceOverlay;
    const captured={
      itemValue0:overlay?.itemValue0,
      equipment:renderer.unitEquipmentSlots(unit)[0]
    };
    await presentation;
    return captured;
  });
  expect(result.equipment).toMatchObject({itemId:52,byte1:2,byte2:7});
  expect(result.itemValue0).toBe(7);
});

test('manual HP and MP items use the native common record and controllers',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.hidden=false;
    unit.x=10;unit.y=6;
    port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    port.state.memory.writeU8(
      0x004b2c50+unit.slot*0x24+6,unit.x
    );
    port.state.memory.writeU8(
      0x004b2c50+unit.slot*0x24+7,unit.y
    );
    const actorAddress=0x004b2c50+unit.slot*0x24;
    const clearActed=()=>{
      unit.acted=false;
      port.state.memory.writeU8(
        actorAddress+0x0d,
        port.state.memory.readU8(actorAddress+0x0d)&~0x02
      );
    };
    port.session.debugSetConsumableStock(87,1);
    port.session.debugSetConsumableStock(91,1);
    port.session.debugSetConsumableStock(92,1);
    port.session.debugSetConsumableStock(98,1);
    port.session.debugSetConsumableStock(103,1);
    port.session.debugSetConsumableStock(97,1);
    unit.hp=Math.max(1,unit.maxHp-5);
    unit.mp=Math.max(0,unit.maxMp-5);
    const beforeMp=unit.mp;
    clearActed();
    port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x10,unit.hp);
    port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x14,unit.mp);
    const initialMaxHp=unit.maxHp,initialMaxMp=unit.maxMp;
    port.session.debugSelectSlot(unit.slot);
    const before={
      stock87:port.session.consumableStockCount(87),
      selected:port.session.selected?.slot,
      acted:port.session.selected?.acted,
      side:port.session.selected?.side,
      hidden:unit.hidden,
      currentSide:port.session.currentSide,
      openingComplete:port.session.openingComplete
    };
    const hp=await port.session.useManualItem(87,unit.slot);
    clearActed();
    port.session.debugSelectSlot(unit.slot);
    const mp=await port.session.useManualItem(91,unit.slot);
    const mpTrace=port.session.nativeTargetSelectionState();
    clearActed();
    unit.statusFlags=16;
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x1e,16);
    port.session.debugSelectSlot(unit.slot);
    const status=await port.session.useManualItem(92,unit.slot);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    const previousStat=port.state.memory.readU8(characterAddress+0x15);
    port.state.memory.writeU8(characterAddress+0x21,5);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x18,0);
    const beforeAttack=unit.attack;
    clearActed();
    port.session.debugSelectSlot(unit.slot);
    const stat=await port.session.useManualItem(98,unit.slot);
    const statAfterFruit=port.state.memory.readU8(characterAddress+0x15);
    port.state.memory.writeU8(characterAddress+0x2c,1);
    port.state.memory.writeU8(characterAddress+0x2d,99);
    unit.nativeLevel=1;
    clearActed();
    port.session.debugSelectSlot(unit.slot);
    const experienceItem=await port.session.useManualItem(103,unit.slot);
    const experienceLevel=port.state.memory.readU8(characterAddress+0x2c);
    const experienceValue=port.state.memory.readU8(characterAddress+0x2d);
    port.state.memory.writeU8(characterAddress+0x2b,0);
    port.state.memory.writeU8(characterAddress+0x2c,15);
    unit.classId=0;
    unit.nativeLevel=15;
    clearActed();
    port.session.debugSelectSlot(unit.slot);
    const beforePromotionMaxHp=unit.maxHp,beforePromotionMaxMp=unit.maxMp;
    const promotion=await port.session.useManualItem(97,unit.slot);
    return {
      hp,mp,status,stat,experienceItem,promotion,mpTrace,
      before,
      beforeMp,
      initialMaxHp,initialMaxMp,
      beforePromotionMaxHp,beforePromotionMaxMp,
      beforeAttack,
      finalHp:unit.hp,finalMp:unit.mp,maxHp:unit.maxHp,maxMp:unit.maxMp,
      stock87:port.session.consumableStockCount(87),
      stock91:port.session.consumableStockCount(91),
      stock92:port.session.consumableStockCount(92),
      stock98:port.session.consumableStockCount(98),
      stock103:port.session.consumableStockCount(103),
      stock97:port.session.consumableStockCount(97),
      statusFlags:unit.statusFlags,
      statAfterFruit,
      expectedStat:Math.min(255,previousStat+1),
      rankValue:port.state.memory.readU8(characterAddress+0x21),
      stateValue:port.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x18),
      experienceLevel,
      experienceValue,
      attack:unit.attack,
      classId:unit.classId,
      acted:unit.acted
    };
  });
  expect(result.hp,JSON.stringify(result.before)).toEqual({
    completed:true,hp:result.initialMaxHp,mp:result.beforeMp,stock:0
  });
  expect(result.mpTrace).toMatchObject({
    kind:'item',validTarget:true,selected:0
  });
  expect(result.mp).toEqual({completed:true,hp:result.initialMaxHp,mp:result.initialMaxMp,stock:0});
  expect(result.finalHp).toBe(result.maxHp);
  expect(result.finalMp).toBe(result.maxMp);
  expect(result.stock87).toBe(0);
  expect(result.stock91).toBe(0);
  expect(result.status).toEqual({completed:true,hp:result.initialMaxHp,mp:result.initialMaxMp,stock:0});
  expect(result.stat).toEqual({completed:true,hp:result.initialMaxHp,mp:result.initialMaxMp,stock:0});
  expect(result.experienceItem).toEqual({
    completed:true,hp:result.beforePromotionMaxHp,mp:result.beforePromotionMaxMp,stock:0
  });
  expect(result.stock92).toBe(0);
  expect(result.stock98).toBe(0);
  expect(result.stock103).toBe(0);
  expect(result.promotion).toEqual({
    completed:true,hp:result.maxHp,mp:result.maxMp,stock:0
  });
  expect(result.stock97).toBe(0);
  expect(result.classId).toBe(1);
  expect(result.maxHp).toBe(result.beforePromotionMaxHp+10);
  expect(result.maxMp).toBe(result.beforePromotionMaxMp+2);
  expect(result.statusFlags).toBe(0);
  expect(result.statAfterFruit).toBe(result.expectedStat);
  expect(result.rankValue).toBe(6);
  expect(result.stateValue).toBe(3);
  expect(result.experienceLevel).toBe(2);
  expect(result.experienceValue).toBe(99);
  expect(result.attack).toBeGreaterThan(result.beforeAttack);
  expect(result.acted).toBe(true);
});

test('manual item presentation follows animation, camera, resource, then HP commit',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const session=port.session;
    const owner=port.state.units.find((unit:any)=>unit.unitId===0);
    if(!owner)throw new Error('Expected arena player');
    owner.unitId=999;
    session.currentSide='player';
    session.battleStarted=true;
    owner.hidden=false;owner.acted=false;
    owner.hp=1;
    owner.x=0;owner.y=0;
    const actor=0x004b2c50+owner.slot*0x24;
    port.state.memory.writeU32(actor+0x10,1);
    port.state.memory.writeU8(actor+0x06,7);
    port.state.memory.writeU8(actor+0x07,8);
    session.debugSelectSlot(owner.slot);
    session.debugSetConsumableStock(87,1);
    session.automationMode=false;
    session.dialogue.skipsPresentation=()=>false;
    const order:string[]=[];
    port.renderer.playNativeItemAction=async()=>{
      order.push(`animation:${owner.hp}`);
      return true;
    };
    port.renderer.followActor=async(
      sourceX:number,sourceY:number,targetX:number,targetY:number
    )=>{
      order.push(`camera:${sourceX},${sourceY},${targetX},${targetY}:${owner.hp}`);
    };
    port.renderer.showNativeTargetResource=async()=>{
      order.push(`resource:${owner.hp}`);
      return true;
    };
    const completed=await session.useManualItem(87,owner.slot);
    order.push(`commit:${owner.hp}`);
    return{
      completed,order,maxHp:owner.maxHp,
      stock:session.consumableStockCount(87),
      liveUnitId:session.nativeActorUnitIdForSlot(owner.slot)
    };
  });
  expect(result.completed.completed).toBe(true);
  expect(result.order.slice(0,3)).toEqual([
    'animation:1','camera:7,8,7,8:1','resource:1'
  ]);
  expect(Number(result.order[3]?.split(':')[1])).toBeGreaterThan(1);
  expect(result.stock).toBe(0);
  expect(result.liveUnitId).toBe(0);
});

test('the battle item menu routes a selected unit through native HP restore',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const setup=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.hidden=false;
    unit.acted=false;
    unit.hp=Math.max(1,unit.maxHp-5);
    port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x10,unit.hp);
    port.session.debugSetConsumableStock(87,1);
    await port.renderer.focusCell(unit.x,unit.y);
    return {...port.renderer.tileClientPoint(unit.x,unit.y),maxHp:unit.maxHp};
  });
  await selectUnitAndOpenActionMenu(page,{x:setup.x,y:setup.y});
  await page.locator('#action-menu button[data-command="1289"]').click({
    button:'right'
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await activateNativeTestActor(page,0);
  const secondPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    unit.acted=false;
    await port.renderer.focusCell(unit.x,unit.y);
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await selectUnitAndOpenActionMenu(page,secondPoint);
  expect(await page.evaluate(()=>(window as any).nativePort.session.availableStrategies()
    .map((row:any)=>({id:row.effectId,name:row.name,bytes:row.definition.bytes.length}))))
    .toEqual([{id:10,name:'旋风',bytes:70}]);
  await expect(page.locator('#action-menu button[data-command="1288"]')).toBeEnabled();
  await expect(page.locator('#action-menu button[data-command="1289"]')).toBeEnabled();
  await page.locator('#action-menu button[data-command="1289"]').click();
  await expect(page.locator('#item-menu')).toBeVisible();
  const itemMenuOrigin=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const menu=document.querySelector<HTMLElement>('#item-menu')!
      .getBoundingClientRect();
    const metrics=port.renderer.nativeViewMetrics();
    return {
      x:menu.left-(metrics.rect.left+0x10*metrics.rect.width/metrics.width),
      y:menu.top-(metrics.rect.top+0x38*metrics.rect.height/metrics.height)
    };
  });
  expect(itemMenuOrigin.x).toBeCloseTo(0,0);
  expect(itemMenuOrigin.y).toBeCloseTo(0,0);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const metrics=port.renderer.nativeViewMetrics();
    const menu=document.querySelector<HTMLElement>('#item-menu')!
      .getBoundingClientRect();
    return port.renderer.nativeItemMenuControlLayout()
      .filter((control:any)=>control.controlId===1313||control.controlId===2)
      .map((control:any)=>{
        const element=document.querySelector<HTMLElement>(
          `#item-menu [data-native-control="${control.controlId}"]`
        )!.getBoundingClientRect();
        return {
          id:control.controlId,
          dx:element.left-menu.left-control.left*metrics.rect.width/metrics.width,
          dy:element.top-menu.top-control.top*metrics.rect.height/metrics.height
        };
      });
  })).toEqual([{id:2,dx:0,dy:0},{id:1313,dx:0,dy:0}]);
  await page.locator('#item-list button[data-item-id="87"]').click({
    button:'right'
  });
  await expect(page.locator('#item-menu')).toBeHidden();
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="1289"]').click();
  await expect(page.locator('#item-menu')).toBeVisible();
  expect(await page.locator('#item-menu').boundingBox()).toMatchObject({
    width:261,height:278
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeItemMenuBounds()
  )).toMatchObject({x:16,y:56,width:261,height:278,rowCount:1});
  await expect(page.locator('#item-list button[data-item-id="87"]')).toContainText('x1');
  await page.locator('#item-list button[data-item-id="87"]').click();
  await expect(page.locator('#item-menu')).toBeHidden();
  await page.mouse.click(setup.x,setup.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    return {
      hp:unit.hp,maxHp:unit.maxHp,acted:unit.acted,
      stock:port.session.consumableStockCount(87)
    };
  })).toEqual({hp:setup.maxHp,maxHp:setup.maxHp,acted:true,stock:0});
  expect(errors).toEqual([]);
});

test('manual item animation uses ITEM.E5 and native blend stages',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    unit.hidden=false;
    unit.x=5;unit.y=5;
    const actorAddress=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(actorAddress+6,unit.x);
    port.state.memory.writeU8(actorAddress+7,unit.y);
    port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.renderer.draw();
    const presented=await port.renderer.playNativeItemAction(unit,unit,87);
    const directHistory=port.renderer.nativeItemActionPresentationState();
    unit.hp=Math.max(1,unit.maxHp-10);
    unit.acted=false;
    port.state.memory.writeU32(
      0x004b2c50+unit.slot*0x24+0x10,unit.hp
    );
    port.session.debugSelectSlot(unit.slot);
    port.session.debugSetConsumableStock(87,1);
    if(!port.session.beginItemSelection(87))throw new Error(
      'Native item selection did not start'
    );
    await port.session.clickTile(unit.x,unit.y);
    return{
      presented,
      directHistory,
      history:port.renderer.nativeItemActionPresentationState(),
      recoveredPixels:port.renderer.nativeItemActionPresentationState()
        .slice(2).map((row:any)=>row.recoveredPixels),
      exactPixels:port.renderer.nativeItemActionPresentationState()
        .slice(2).map((row:any)=>row.knownPixels+row.mapPixels),
      itemResourceCount:port.renderer.nativeItemIndices.size,
      finalHp:unit.hp,maxHp:unit.maxHp,stock:port.session.consumableStockCount(87)
    };
  });
  expect(result.presented).toBe(true);
  expect(result.itemResourceCount).toBe(1);
  expect(result.directHistory).toHaveLength(18);
  expect(result.history).toHaveLength(18);
  expect(result.directHistory.slice(0,2).map((row:any)=>row.phase)).toEqual([
    'source-raised','source-origin'
  ]);
  expect(result.directHistory[0].y-result.directHistory[1].y).toBe(16);
  expect(result.directHistory.slice(2).map((row:any)=>[row.phase,row.frame])).toEqual(
    Array.from({length:16},(_,frame)=>['target-blend',frame])
  );
  expect(result.directHistory.slice(2).every((row:any)=>
    row.sourceHash===row.itemSourceHash
  )).toBe(true);
  expect(result.recoveredPixels).toEqual(Array.from({length:16},()=>0));
  expect(result.exactPixels).toEqual(Array.from({length:16},()=>1024));
  expect(new Set(result.directHistory.slice(2).map((row:any)=>
    row.outputHash
  )).size).toBeGreaterThan(1);
  expect({hp:result.finalHp,maxHp:result.maxHp,stock:result.stock}).toEqual({
    hp:result.maxHp,maxHp:result.maxHp,stock:0
  });
  expect(errors).toEqual([]);
});

test('item animation matches every native controlled blend buffer',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const fixture=nativeItemAnimationFixture.capture;
  const result=await page.evaluate(async(input)=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    if(!unit)throw new Error('Missing controlled item actor');
    unit.hidden=false;unit.x=2;unit.y=2;
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    renderer.cameraX=0;renderer.cameraY=0;
    const palette=Uint8Array.from(input.palette);
    renderer.nativeScenePalette=Array.from(palette);
    const colorIndex=(color:number[])=>{
      let dominant=0,maximum=0;
      for(let channel=0;channel<3;channel++){
        if(color[channel]!>maximum){
          maximum=color[channel]!;dominant=channel;
        }
      }
      let result=0,bestMaximum=65535,bestTotal=65535;
      for(let index=10;index<246;index++){
        let differenceMaximum=0,total=0;
        let candidateDominant=0,candidateMaximum=0;
        for(let channel=0;channel<3;channel++){
          const value=palette[index*3+channel]??0;
          const difference=Math.abs(color[channel]!-value);
          differenceMaximum=Math.max(differenceMaximum,difference);
          total+=difference;
          if(value>candidateMaximum){
            candidateMaximum=value;candidateDominant=channel;
          }
        }
        if(
          differenceMaximum<=bestMaximum&&total<=bestTotal
          &&dominant===candidateDominant
        ){
          result=index;bestMaximum=differenceMaximum;bestTotal=total;
        }
      }
      return result;
    };
    const lookup=new Uint8Array(4096);
    for(let a=0;a<16;a++)for(let b=0;b<16;b++)for(let c=0;c<16;c++){
      lookup[a*256+b*16+c]=colorIndex([a,b,c]);
    }
    renderer.nativePaletteLookup=lookup;
    const mapPalette=new Uint8Array(768);
    for(let index=0;index<256;index++){
      mapPalette[index*3]=(palette[index*3+1]??0)*16;
      mapPalette[index*3+1]=(palette[index*3+2]??0)*16;
      mapPalette[index*3+2]=(palette[index*3]??0)*16;
    }
    renderer.mapPalette=mapPalette;
    const mapIndices=new Int16Array(960*960);
    const targetX=unit.x*48+8,targetY=56+unit.y*48;
    const mapX=targetX,mapY=targetY-56;
    for(let y=0;y<32;y++){
      for(let x=0;x<32;x++){
        mapIndices[(mapY+y)*960+mapX+x]=input.target[y*32+x]!;
      }
    }
    renderer.nativeBattleMapIndices={
      width:960,height:960,indices:mapIndices
    };
    const image=renderer.context.createImageData(32,32);
    for(let pixel=0;pixel<1024;pixel++){
      const index=input.target[pixel]!;
      if(index===0)continue;
      const offset=pixel*4;
      image.data[offset]=(palette[index*3+1]??0)*16;
      image.data[offset+1]=(palette[index*3+2]??0)*16;
      image.data[offset+2]=(palette[index*3]??0)*16;
      image.data[offset+3]=255;
    }
    renderer.context.putImageData(image,targetX,targetY);
    const originalDraw=renderer.draw.bind(renderer);
    const originalOrder=renderer.nativeBattleRenderOrder.bind(renderer);
    renderer.draw=()=>{};
    renderer.nativeBattleRenderOrder=()=>[];
    try{
      await renderer.playNativeItemAction(unit,unit,87);
    }finally{
      renderer.draw=originalDraw;
      renderer.nativeBattleRenderOrder=originalOrder;
    }
    const history=renderer.nativeItemActionPresentationState().slice(2);
    return history.map((row:any)=>({
      frame:row.frame,
      sourceHash:row.sourceHash,
      destinationHash:row.destinationHash,
      outputHash:row.outputHash,
      knownPixels:row.knownPixels,
      mapPixels:row.mapPixels,
      exactPixels:row.knownPixels+row.mapPixels,
      recoveredPixels:row.recoveredPixels
    }));
  },fixture.inputs);
  const nativeBlends=fixture.calls.sinks.filter(row=>row.kind==='blend');
  expect(result.map((row:any)=>row.frame)).toEqual(
    Array.from({length:16},(_,frame)=>frame)
  );
  expect(result.map((row:any)=>row.sourceHash)).toEqual(
    Array.from({length:16},()=>fixture.buffers.item)
  );
  expect(result.map((row:any)=>[
    row.knownPixels,row.mapPixels,row.recoveredPixels
  ])).toEqual(Array.from({length:16},()=>[0,1024,0]));
  expect(result.map((row:any)=>row.exactPixels)).toEqual(
    Array.from({length:16},()=>1024)
  );
  expect(result.map((row:any)=>row.recoveredPixels)).toEqual(
    Array.from({length:16},()=>0)
  );
  expect(result.map((row:any)=>row.destinationHash)).toEqual(
    Array.from({length:16},()=>fixture.buffers.target)
  );
  expect(result.map((row:any)=>row.outputHash)).toEqual(
    nativeBlends.map(row=>row.outputHash)
  );
  expect(errors).toEqual([]);
});

test('the first native strategy executes effect 10 through the controller chain',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0');
  await waitForNativeOpening(page);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.acted=false;
    owner.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await expect(page.locator('#action-menu button[data-command="1288"]')).toBeEnabled();
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await expect(page.locator('#strategy-list button[data-effect-id="10"]')).toContainText('旋风');
  await page.locator('#strategy-list button[data-effect-id="10"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hp=90;
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU32(0x004b2c50+target.slot*0x24+0x10,target.hp);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=(window as any).nativePort.renderer;
    const original=renderer.playNativeAttackEffectFrame.bind(renderer);
    (window as any).__nativeAttackEffectOffsets=[];
    renderer.playNativeAttackEffectFrame=(unit:any,offset:number)=>{
      (window as any).__nativeAttackEffectOffsets.push(offset);
      return original(unit,offset);
    };
    const originalResource=renderer.showNativeTargetResource.bind(renderer);
    (window as any).__nativeTargetResourceOrder=[];
    renderer.showNativeTargetResource=async(unit:any,input:any)=>{
      const target=port.state.units.find((row:any)=>row.unitId===unit.unitId);
      (window as any).__nativeTargetResourceOrder.push({
        phase:'before',unitId:unit.unitId,
        targetHp:target.hp,
        memoryTargetHp:port.state.memory.readU32(
          0x004b2c50+target.slot*0x24+0x10
        )
      });
      const result=await originalResource(unit,input);
      (window as any).__nativeTargetResourceOrder.push({
        phase:'after',unitId:unit.unitId,
        targetHp:target.hp,
        memoryTargetHp:port.state.memory.readU32(
          0x004b2c50+target.slot*0x24+0x10
        )
      });
      return result;
    };
  });
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return !port.session.busy
      &&port.session.actionMode==='strategy'
      &&!port.renderer.pendingNativePreviewAdvance
      &&!port.renderer.nativeModalLoadPending();
  }),{timeout:30_000}).toBe(true);
  if(await page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeBattleHint
  ))){
    await page.mouse.click(targetPoint.x,targetPoint.y);
    await expect.poll(()=>page.evaluate(()=>Boolean(
      (window as any).nativePort.renderer.nativeBattleHint
    )),{timeout:5_000}).toBe(false);
  }
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    return {
      ownerMp:owner.mp,targetHp:target.hp,ownerActed:owner.acted,
      memoryOwnerMp:port.state.memory.readU32(0x004b2c50+0x14),
      memoryTargetHp:port.state.memory.readU32(0x004b2c50+37*0x24+0x10)
    };
  })).toEqual({
    ownerMp:24,targetHp:67,ownerActed:true,memoryOwnerMp:24,memoryTargetHp:67
  });
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const mode=port.state.memory.readU8(0x004b2c50+0x0f);
    return {
      mode,
      offsets:(window as any).__nativeAttackEffectOffsets
    };
  })).toEqual({mode:2,offsets:[0x1000]});
  expect(await page.evaluate(()=>{
    const history=(window as any).nativePort.renderer
      .nativeTargetResourcePresentationState();
    return history.at(-1);
  })).toMatchObject({
    unitId:474,branch:'compact',
    frames:[
      {hp:87,mp:5},{hp:82,mp:5},{hp:77,mp:5},
      {hp:72,mp:5},{hp:67,mp:5}
    ]
  });
  expect(await page.evaluate(()=>({
    order:(window as any).__nativeTargetResourceOrder
  }))).toEqual({
    order:[
      {phase:'before',unitId:474,targetHp:90,memoryTargetHp:90},
      {phase:'after',unitId:474,targetHp:90,memoryTargetHp:90}
    ]
  });
  expect(errors).toEqual([]);
});

test('counter item 0x57 restores a damaged native accessory carrier',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0');
  await waitForNativeOpening(page);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    port.session.debugSetConsumableStock(87,1);
    owner.acted=false;owner.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="10"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="10"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hp=90;target.hidden=false;
    target.x=owner.x+1;target.y=owner.y;
    const character=0x004a1b68+target.unitId*0x48;
    port.state.memory.writeU8(character+0x34,81);
    port.state.memory.writeU8(character+0x35,0);
    port.state.memory.writeU8(character+0x36,0);
    port.session.syncEquippedSlots(target);
    const address=0x004b2c50+target.slot*0x24;
    port.state.memory.writeU32(address+0x10,target.hp);
    port.state.memory.writeU8(address+5,1);
    port.state.memory.writeU8(address+6,target.x);
    port.state.memory.writeU8(address+7,target.y);
    port.state.occupancy=port.session.nativeSaveOccupancy();
    await port.renderer.focusCell(target.x,target.y);
    port.renderer.targetResourcePresentationHistory.length=0;
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    return {
      hp:target.hp,
      memoryHp:port.state.memory.readU32(0x004b2c50+37*0x24+0x10),
      stock:port.session.consumableStockCount(87),
      ownerActed:owner.acted
    };
  }),{timeout:20_000}).toMatchObject({
    hp:90,memoryHp:90,stock:1,ownerActed:true
  });
  expect(await page.evaluate(()=>({
    history:(window as any).nativePort.renderer
      .nativeTargetResourcePresentationState().slice(-2)
  }))).toMatchObject({
    history:[
      {unitId:474,branch:'compact'},
      {
        unitId:474,branch:'compact',
        frames:[
          {hp:70},{hp:75},{hp:80},{hp:85},{hp:90}
        ]
      }
    ]
  });
  expect(errors).toEqual([]);
});

test('stock-gated counter item 0x57 uses detail panels and consumes stock',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0');
  await waitForNativeOpening(page);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    port.session.debugSetConsumableStock(87,1);
    owner.acted=false;owner.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="10"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="10"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hp=90;target.hidden=false;
    target.x=owner.x+1;target.y=owner.y;
    const character=0x004a1b68+target.unitId*0x48;
    port.state.memory.writeU8(character+0x34,81);
    port.state.memory.writeU8(character+0x35,0);
    port.state.memory.writeU8(character+0x36,0);
    port.session.syncEquippedSlots(target);
    const address=0x004b2c50+target.slot*0x24;
    port.state.memory.writeU32(address+0x10,target.hp);
    port.state.memory.writeU8(address+5,0);
    port.state.memory.writeU8(address+6,target.x);
    port.state.memory.writeU8(address+7,target.y);
    port.state.occupancy=port.session.nativeSaveOccupancy();
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    return {
      hp:target.hp,
      memoryHp:port.state.memory.readU32(0x004b2c50+37*0x24+0x10),
      stock:port.session.consumableStockCount(87),
      ownerActed:owner.acted
    };
  }),{timeout:20_000}).toMatchObject({
    hp:90,memoryHp:90,stock:0,ownerActed:true
  });
  expect(await page.evaluate(()=>({
    history:(window as any).nativePort.renderer
      .nativeTargetResourcePresentationState().slice(-2)
  }))).toMatchObject({
    history:[
      {
        unitId:474,branch:'detail',
        frames:[
          {hp:87},{hp:82},{hp:77},{hp:72},{hp:67}
        ]
      },
      {
        unitId:474,branch:'detail',
        frames:[
          {hp:70},{hp:75},{hp:80},{hp:85},{hp:90}
        ]
      }
    ]
  });
  expect(errors).toEqual([]);
});

test('effect 39 executes the native multi-target controller on an allied slot',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.nativeLevel=6;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,6);
    owner.acted=false;
    owner.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await expect(page.locator('#strategy-list button[data-effect-id="39"]')).toBeEnabled();
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    target.x=owner.x+1;target.y=owner.y;target.hidden=false;
    const ownerRecord=0x004b2c50+owner.slot*0x24;
    const targetRecord=0x004b2c50+target.slot*0x24;
    port.state.memory.writeU8(
      targetRecord+4,port.state.memory.readU8(ownerRecord+4)
    );
    port.state.memory.writeU32(targetRecord+0x10,target.hp);
    port.state.memory.writeU8(targetRecord+0x0c,2);
    port.state.memory.writeU8(targetRecord+6,target.x);
    port.state.memory.writeU8(targetRecord+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
  });
  await page.locator('#strategy-list button[data-effect-id="39"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    target.x=owner.x+1;target.y=owner.y;target.hidden=false;
    port.state.memory.writeU8(
      0x004b2c50+target.slot*0x24+4,
      port.state.memory.readU8(0x004b2c50+owner.slot*0x24+4)
    );
    port.state.memory.writeU32(
      0x004b2c50+target.slot*0x24+0x10,target.hp
    );
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    return {
      ownerMp:owner.mp,targetHp:target.hp,ownerActed:owner.acted,
      memoryOwnerMp:port.state.memory.readU32(0x004b2c50+0x14)
    };
  })).toEqual({ownerMp:24,targetHp:130,ownerActed:true,memoryOwnerMp:24});
  expect(errors).toEqual([]);
});

test('status strategy controllers 31 and 23 preserve native resource and target writes',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0');
  await waitForNativeOpening(page);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="31"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="31"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hp=90;
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU32(0x004b2c50+target.slot*0x24+0x10,target.hp);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      mp:port.state.units.find((unit:any)=>unit.slot===0).mp,
      hp:port.state.units.find((unit:any)=>unit.slot===37).hp,
      acted:port.state.units.find((unit:any)=>unit.slot===0).acted
    };
  })).toEqual({mp:22,hp:86,acted:true});

  const secondOwnerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.rng.state=0;
    owner.acted=false;
    port.session.debugSelectSlot(0);
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await page.mouse.click(secondOwnerPoint.x,secondOwnerPoint.y);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="23"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="23"]').click();
  const secondTargetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.mouse.click(secondTargetPoint.x,secondTargetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      mp:port.state.units.find((unit:any)=>unit.slot===0).mp,
      hp:port.state.units.find((unit:any)=>unit.slot===37).hp,
      acted:port.state.units.find((unit:any)=>unit.slot===0).acted
    };
  })).toEqual({mp:16,hp:86,acted:true});
  expect(errors).toEqual([]);
});

test('scanned and random-target strategy controllers execute effects 14 and 38',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0');
  await waitForNativeOpening(page);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hp=90;
    port.state.memory.writeU32(0x004b2c50+target.slot*0x24+0x10,target.hp);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
  });
  const first=await page.evaluate(()=>(window as any).nativePort.session.executeNativeStrategy(14,37));
  expect(first).toMatchObject({supported:true,effectId:14,hp:79,mp:6});
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.rng.state=0;
    owner.acted=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    for(const unit of port.state.units){
      if(unit.slot!==0&&unit.slot!==37){
        port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,3);
      }
    }
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hp=79;
    port.state.memory.writeU32(0x004b2c50+target.slot*0x24+0x10,target.hp);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
  });
  const second=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const meffs:number[]=[];
    port.renderer.playMeffClip=async(entry:number)=>{
      meffs.push(entry);return true;
    };
    return {
      outcome:await port.session.executeNativeStrategy(38,37),
      rng:port.session.rng.state,meffs
    };
  });
  // 0x423EDC consumes bounded(8) before mode zero reaches 0x43BFAA. With the
  // level-one actor above, that sequence resolves to 48 damage and HP 31.
  expect(second.outcome).toMatchObject({supported:true,effectId:38,hp:31,mp:10});
  expect(second.rng).toBe(2802067423);
  expect(second.meffs.length).toBeGreaterThan(0);
  expect(second.meffs.every(entry=>entry>=0&&entry<0x100)).toBe(true);
  expect(errors).toEqual([]);
});

test('random-selection and same-side controllers execute effects 64 and 67',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0');
  await waitForNativeOpening(page);
  const first=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    port.state.memory.writeU8(0x004b3d08+4,0);
    port.state.memory.writeU8(0x004b3d08+0x11,0);
    port.state.memory.writeU8(0x004a1140+0x11,2);
    port.state.memory.writeU8(0x004a1140+0x15,0x40);
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    for(const unit of port.state.units){
      if(unit.slot!==0&&unit.slot!==37){
        port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,3);
      }
    }
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.hidden=false;target.hp=90;
    const cell=port.state.occupancy.findIndex(
      (occupant:number)=>occupant===0xff
    );
    if(cell<0)throw new Error('No free native random target cell');
    target.x=cell%port.state.width;
    target.y=Math.trunc(cell/port.state.width);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+4,0x23);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+5,0);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.memory.writeU32(0x004b2c50+target.slot*0x24+0x10,target.hp);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    return port.session.executeNativeStrategy(64,37,false,true);
  });
  expect(first).toMatchObject({supported:true,effectId:64,hp:90,mp:0});
  const second=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.rng.state=0;
    owner.acted=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    for(const unit of port.state.units){
      if(unit.slot!==0&&unit.slot!==15){
        port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,3);
      }
    }
    port.state.memory.writeU8(0x004a1140+0x15,0x43);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    target.hp=130;
    target.hidden=false;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+5,0);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x1e,0x1e);
    port.state.memory.writeU32(0x004b2c50+target.slot*0x24+0x10,target.hp);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    const outcome=await port.session.executeNativeStrategy(67,15,false,true);
    return {
      outcome,
      statusFlags:target.statusFlags,
      nativeStatusFlags:port.state.memory.readU8(
        0x004b2c50+target.slot*0x24+0x1e
      )
    };
  });
  expect(second.outcome).toMatchObject({
    supported:true,effectId:67,hp:130,mp:0
  });
  expect([second.statusFlags,second.nativeStatusFlags]).toEqual([0,0]);
  expect(errors).toEqual([]);
});

test('single-target self effects 61 and 63 execute the native 0x423CC0 controller',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const first=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    const outcome=await port.session.executeNativeStrategy(61,0);
    return {
      outcome,
      resource:port.session.nativeStrategyResourceTrace.at(-1)
    };
  });
  expect(first.outcome).toMatchObject({
    supported:true,effectId:61,hp:102,mp:27
  });
  expect(first.resource).toMatchObject({
    effectId:61,success:1,currentMp:30,resultMp:27
  });
  const second=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    owner.acted=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    const outcome=await port.session.executeNativeStrategy(63,0);
    return {
      outcome,
      resource:port.session.nativeStrategyResourceTrace.at(-1)
    };
  });
  expect(second.outcome).toMatchObject({
    supported:true,effectId:63,hp:102,mp:22
  });
  expect(second.resource).toMatchObject({
    effectId:63,success:1,currentMp:30,resultMp:22
  });
  expect(errors).toEqual([]);
});

test('effect 62 executes the native charging controller on live HP and MP',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const actor=0x004b2c50+owner.slot*0x24;
    port.session.currentSide='player';
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x20,100);
    owner.acted=false;
    owner.hidden=false;
    owner.hp=50;owner.mp=10;
    port.state.memory.writeU32(actor+0x10,50);
    port.state.memory.writeU32(actor+0x14,10);
    port.state.memory.writeU8(
      actor+0x0d,
      (port.state.memory.readU8(actor+0x0d)&~2)&0xff
    );
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    const outcome=await port.session.executeNativeStrategy(62,0,false,true);
    return {
      outcome,
      resource:port.session.nativeStrategyResourceTrace.at(-1),
      actorHp:port.state.memory.readU32(actor+0x10),
      actorMp:port.state.memory.readU32(actor+0x14)
    };
  });
  expect(result.resource).toMatchObject({
    effectId:62,success:1,cost:0,currentHp:1,currentMp:34,
    resultHp:1,resultMp:34
  });
  expect(result.outcome).toMatchObject({
    supported:true,effectId:62,targetSlot:0,hp:1,mp:34
  });
  expect({hp:result.actorHp,mp:result.actorMp}).toEqual({hp:1,mp:34});
  expect(errors).toEqual([]);
});

test('effect 66 scans status targets through the native 0x42097A default branch',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>
      Boolean((window as any).nativePort?.session?.openingComplete)
    );
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    const actorBase=(unit:any)=>0x004b2c50+unit.slot*0x24;
    port.session.currentSide='player';
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.hp=100;owner.mp=100;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x20,100);
    port.state.memory.writeU32(actorBase(owner)+0x10,100);
    port.state.memory.writeU32(actorBase(owner)+0x14,100);
    port.state.memory.writeU8(
      actorBase(owner)+0x0d,
      (port.state.memory.readU8(actorBase(owner)+0x0d)&~2)&0xff
    );
    for(const unit of port.state.units){
      port.state.memory.writeU8(actorBase(unit)+0x0c,3);
      port.state.memory.writeU8(actorBase(unit)+0x1e,0);
      unit.statusFlags=0;
    }
    target.hidden=false;
    target.hp=100;
    port.state.memory.writeU32(actorBase(target)+0x10,100);
    port.state.memory.writeU8(actorBase(target)+0x0c,2);
    port.state.memory.writeU8(0x004a1140+0x11,2);
    port.state.memory.writeU8(0x004a1140+0x15,66);
    port.state.memory.writeU8(0x004b3d08+4,3);
    port.state.memory.writeU8(0x004b3d08+0x11,0);
    port.session.rng.state=0;
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    const outcome=await port.session.executeNativeStrategy(66,35,false,true);
    return {
      outcome,
      resource:port.session.nativeStrategyResourceTrace.at(-1),
      targetFlags:port.state.memory.readU8(actorBase(target)+0x1e),
      changed:port.state.units.filter((unit:any)=>
        (port.state.memory.readU8(actorBase(unit)+0x1e)&8)!==0
      ).map((unit:any)=>unit.slot)
    };
  });
  expect(result.resource).toMatchObject({
    effectId:66,success:1,cost:40,currentHp:100,currentMp:100,
    resultHp:100,resultMp:60
  });
  expect(result.outcome.reason).toBeUndefined();
  expect(result.outcome).toMatchObject({
    supported:true,effectId:66,targetSlot:35,hp:100,mp:60
  });
  expect({targetFlags:result.targetFlags,changed:result.changed})
    .toEqual({targetFlags:8,changed:[35]});
  expect(errors).toEqual([]);
});

test('effect 57 executes the native chance-target controller on a valid status target',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    target.hidden=false;
    target.classByte5=1;
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    port.state.memory.writeU8(
      0x004b2c50+target.slot*0x24+4,
      port.state.memory.readU8(0x004b2c50+owner.slot*0x24+4)
    );
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0d,0);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+5,1);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0e,7);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x1e,2);
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="57"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="57"]').click();
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeModalLoadPending()
  )).toBe(false);
  const targetPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      mp:port.state.units.find((unit:any)=>unit.slot===0).mp,
      hp:port.state.units.find((unit:any)=>unit.slot===15).hp,
      acted:port.state.units.find((unit:any)=>unit.slot===0).acted
    };
  })).toEqual({mp:6,hp:130,acted:true});
  expect(await page.evaluate(()=>(window as any).nativePort.session
    .nativeStrategyClickTrace.at(-1))).toMatchObject({
    occupancySlot:15,unitSlot:15,selectionMode:3,
    selectedSlot:15,executed:true
  });
  expect(errors).toEqual([]);
});

test('effect 58 executes the native weather controller and updates config memory',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    port.session.currentSide='player';
    owner.classId=46;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU8(
      0x004b2c50+owner.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+owner.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU8(0x004b2c50+owner.slot*0x24+0x0c,2);
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.state.memory.writeU8(0x004b3d08+4,0);
    port.state.memory.writeU8(0x004b3d08+0x11,0);
    target.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await selectUnitAndOpenActionMenu(page,ownerPoint);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="58"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="58"]').click();
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeModalLoadPending()
  )).toBe(false);
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    const neighbor=[[owner.x-1,owner.y],[owner.x,owner.y-1],
      [owner.x,owner.y+1],[owner.x+1,owner.y]].find(([x,y])=>
      x>=0&&x<port.state.width&&y>=0&&y<port.state.height
      &&port.state.occupancy[y*port.state.width+x]===0xff
    );
    if(!neighbor)throw new Error('No adjacent native strategy target cell');
    target.x=neighbor[0];target.y=neighbor[1];
    target.hidden=false;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.memory.writeU8(
      0x004b2c50+target.slot*0x24+0x0d,
      (port.state.memory.readU8(0x004b2c50+target.slot*0x24+0x0d)&~2)&0xff
    );
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.state.occupancy[target.y*port.state.width+target.x]=target.slot;
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
  const blockingPresentation=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{
      dialogue:Boolean(renderer.dialogueView),
      preview:Boolean(renderer.pendingNativePreviewAdvance),
      story:Boolean(renderer.pendingStoryTextAdvance),
      hint:Boolean(renderer.nativeBattleHint),
      battleText:Boolean(renderer.pendingBattleTextAdvance)
    };
  });
  if(Object.values(blockingPresentation).some(Boolean)){
    // The first click advances the still-owned native presentation. The
    // strategy target click belongs to the following battlefield frame.
    await page.mouse.click(targetPoint.x,targetPoint.y);
    await expect.poll(()=>page.evaluate(()=>{
      const renderer=(window as any).nativePort.renderer;
      return{
        dialogue:Boolean(renderer.dialogueView),
        preview:Boolean(renderer.pendingNativePreviewAdvance),
        story:Boolean(renderer.pendingStoryTextAdvance),
        hint:Boolean(renderer.nativeBattleHint),
        battleText:Boolean(renderer.pendingBattleTextAdvance)
      };
    })).toEqual({
      dialogue:false,preview:false,story:false,hint:false,battleText:false
    });
  }
  await page.mouse.click(targetPoint.x,targetPoint.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      mp:port.state.units.find((unit:any)=>unit.slot===0).mp,
      weather:port.state.memory.readU8(0x004b3d08+4),
      acted:port.state.units.find((unit:any)=>unit.slot===0).acted
    };
  })).toEqual({mp:14,weather:4,acted:true});
  expect(errors).toEqual([]);
});

test('native environment settings write common flags and speeds',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=0&chrome=1&rngSeed=0');
  await waitForNativeOpening(page);
  await expect(page.locator('#settings-battle')).toBeEnabled();
  await page.locator('#settings-battle').click();
  await expect(page.locator('#settings-dialog')).toBeHidden();
  await page.screenshot({path:'test-results/s00-settings-dialog.png'});
  const settingsClient=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const [clientWidth,clientHeight]=template.nativeClientPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const output=document.createElement('canvas');
    output.width=clientWidth;output.height=clientHeight;
    output.getContext('2d')!.drawImage(
      renderer.canvas,originX+borderX,originY+borderY,
      clientWidth,clientHeight,0,0,clientWidth,clientHeight
    );
    return {width:clientWidth,height:clientHeight,url:output.toDataURL('image/png')};
  });
  expect(settingsClient).toMatchObject({width:245,height:329});
  writeFileSync(
    'test-results/native-settings-client-web.png',
    Buffer.from(settingsClient.url.split(',')[1]!, 'base64')
  );
  const settingsWindow=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const output=document.createElement('canvas');
    output.width=windowWidth;output.height=windowHeight;
    output.getContext('2d')!.drawImage(
      renderer.canvas,originX,originY,windowWidth,windowHeight,
      0,0,windowWidth,windowHeight
    );
    return {width:windowWidth,height:windowHeight,url:output.toDataURL('image/png')};
  });
  expect(settingsWindow).toMatchObject({width:261,height:368});
  writeFileSync(
    'test-results/native-settings-window-web.png',
    Buffer.from(settingsWindow.url.split(',')[1]!, 'base64')
  );
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const controls=template.controls;
    const checkbox=controls.find((control:any)=>control.id===1036)
      .nativeRectPixels;
    const radio=controls.find((control:any)=>control.id===1043)
      .nativeRectPixels;
    const ok=controls.find((control:any)=>control.id===1)
      .nativeRectPixels;
    const group=controls.find((control:any)=>
      control.text==='\u8baf\u606f\u663e\u793a\u901f\u5ea6'
    ).nativeRectPixels;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const context=renderer.canvas.getContext('2d');
    const pixel=(x:number,y:number)=>[...context.getImageData(
      originX+borderX+x,originY+borderY+y,1,1
    ).data];
    return {
      checkboxTop:pixel(checkbox[0],checkbox[1]+4),
      checkboxCheck:pixel(checkbox[0]+9,checkbox[1]+7),
      checkboxRight:pixel(checkbox[0]+11,checkbox[1]+6),
      checkboxBottom:pixel(checkbox[0]+6,checkbox[1]+15),
      radioTop:pixel(radio[0]+5,radio[1]),
      radioDot:pixel(radio[0]+6,radio[1]+4),
      defaultButtonEdges:[
        pixel(ok[0],ok[1]+5),
        pixel(ok[0]+ok[2]-1,ok[1]+5),
        pixel(ok[0]+10,ok[1]+ok[3]-1)
      ],
      defaultButtonInterior:[
        pixel(ok[0]+20,ok[1]+3),
        pixel(ok[0]+72,ok[1]+18),
        pixel(ok[0]+73,ok[1]+19)
      ],
      groupEdges:[
        pixel(group[0]+3,group[1]+6),
        pixel(group[0]+group[2]-2,group[1]+10),
        pixel(group[0]+10,group[1]+group[3]-2)
      ]
    };
  })).toEqual({
    checkboxTop:[160,160,160,255],
    checkboxCheck:[0,0,0,255],
    checkboxRight:[227,227,227,255],
    checkboxBottom:[227,227,227,255],
    radioTop:[160,160,160,255],
    radioDot:[0,0,0,255],
    defaultButtonEdges:[
      [100,100,100,255],[100,100,100,255],[100,100,100,255]
    ],
    defaultButtonInterior:[
      [255,255,255,255],[160,160,160,255],[105,105,105,255]
    ],
    groupEdges:[
      [160,160,160,255],[160,160,160,255],[160,160,160,255]
    ]
  });
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const controls=template.controls;
    const group=controls.find((control:any)=>
      control.text==='\u8baf\u606f\u663e\u793a\u901f\u5ea6'
    );
    const radio=controls.find((control:any)=>control.id===1033);
    const canvas=renderer.canvas as HTMLCanvasElement;
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const originX=Math.trunc((canvas.width-windowWidth)/2);
    const originY=Math.trunc((canvas.height-windowHeight)/2);
    const firstDarkRow=(
      rect:number[],xOffset:number,minX:number,maxX:number
    )=>{
      const data=canvas.getContext('2d')!.getImageData(
        originX+borderX+rect[0]+xOffset,originY+borderY+rect[1],
        maxX-minX,rect[3]
      ).data;
      for(let y=0;y<rect[3];y++){
        for(let x=minX;x<maxX;x++){
          if(data[(y*(maxX-minX)+x)*4]<100)return y;
        }
      }
      return -1;
    };
    return {
      groupTop:firstDarkRow(group.nativeRectPixels,8,0,100),
      radioTop:firstDarkRow(radio.nativeRectPixels,17,0,60)
    };
  })).toEqual({groupTop:0,radioTop:0});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsBounds()
  )).toEqual({width:261,height:368});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsState()
  )).toMatchObject({sound:true,music:true,movementSpeed:1});
  const settingsPoint=async(
    id:number,option?:number
  )=>page.evaluate(({id,option})=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const rect=template.controls.find(
      (control:any)=>control.id===id
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [originX,originY]=template.nativeClientOriginPixels;
    const x=rect[0]+rect[2]/2;
    const y=option===undefined
      ?rect[1]+rect[3]/2
      :rect[1]+rect[3]+1+option*12+6;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-template.nativeWindowPixels[0])/2)
          +originX+x)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-template.nativeWindowPixels[1])/2)
          +originY+y)*metrics.rect.height/metrics.height
    };
  },{id,option});
  const checkboxFacePixel=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const rect=template.controls.find((control:any)=>control.id===1036)
      .nativeRectPixels;
    const [originX,originY]=template.nativeClientOriginPixels;
    const windowX=Math.trunc(
      (renderer.canvas.width-template.nativeWindowPixels[0])/2
    );
    const windowY=Math.trunc(
      (renderer.canvas.height-template.nativeWindowPixels[1])/2
    );
    const boxX=windowX+originX+rect[0]+1;
    const boxY=windowY+originY+rect[1]+Math.trunc((rect[3]-13)/2);
    return [...renderer.canvas.getContext('2d').getImageData(
      boxX+2,boxY+3,1,1
    ).data];
  });
  const checkboxCheckPixel=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const rect=template.controls.find((control:any)=>control.id===1036)
      .nativeRectPixels;
    const [originX,originY]=template.nativeClientOriginPixels;
    const windowX=Math.trunc(
      (renderer.canvas.width-template.nativeWindowPixels[0])/2
    );
    const windowY=Math.trunc(
      (renderer.canvas.height-template.nativeWindowPixels[1])/2
    );
    return [...renderer.canvas.getContext('2d').getImageData(
      windowX+originX+rect[0]+9,
      windowY+originY+rect[1]+4+3,1,1
    ).data];
  });
  const comboPixel=(dx:number,dy:number)=>page.evaluate(({dx,dy})=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.settingsTemplate;
    const rect=template.controls.find((control:any)=>control.id===1488)
      .nativeRectPixels;
    const [originX,originY]=template.nativeClientOriginPixels;
    const windowX=Math.trunc(
      (renderer.canvas.width-template.nativeWindowPixels[0])/2
    );
    const windowY=Math.trunc(
      (renderer.canvas.height-template.nativeWindowPixels[1])/2
    );
    return [...renderer.canvas.getContext('2d').getImageData(
      windowX+originX+rect[0]+dx,windowY+originY+rect[1]+dy,1,1
    ).data];
  },{dx,dy});
  expect({
    outer:await comboPixel(0,0),
    inner:await comboPixel(1,1),
    field:await comboPixel(60,5),
    button:await comboPixel(82,5),
    arrow:await comboPixel(77,8),
    buttonEdges:[
      await comboPixel(74,2),
      await comboPixel(88,4),
      await comboPixel(80,16),
      await comboPixel(80,17)
    ]
  }).toEqual({
    outer:[160,160,160,255],inner:[105,105,105,255],
    field:[255,255,255,255],button:[240,240,240,255],
    arrow:[0,0,0,255],
    buttonEdges:[
      [227,227,227,255],[160,160,160,255],
      [160,160,160,255],[105,105,105,255]
    ]
  });
  const clickPoint=async(point:{x:number;y:number})=>{
    await page.mouse.click(point.x,point.y);
  };
  const musicPoint=await settingsPoint(1036);
  expect(await checkboxFacePixel()).toEqual([255,255,255,255]);
  expect(await checkboxCheckPixel()).toEqual([0,0,0,255]);
  await page.mouse.move(musicPoint.x,musicPoint.y);
  await page.mouse.down();
  expect(await checkboxFacePixel()).toEqual([240,240,240,255]);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.
      nativeSettingsControlPointerState()
  )).toEqual({pressedControl:1036});
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsState().music
  )).toBe(true);
  await page.mouse.move(5,5);
  await page.mouse.up();
  expect(await checkboxFacePixel()).toEqual([255,255,255,255]);
  expect(await page.evaluate(()=>({
    pointer:(window as any).nativePort.renderer.
      nativeSettingsControlPointerState(),
    music:(window as any).nativePort.renderer.nativeSettingsState().music
  }))).toEqual({pointer:{pressedControl:undefined},music:true});
  await clickPoint(musicPoint);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsState().music
  )).toBe(false);
  expect(await checkboxCheckPixel()).toEqual([255,255,255,255]);
  await clickPoint(musicPoint);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsState().music
  )).toBe(true);
  expect(await checkboxCheckPixel()).toEqual([0,0,0,255]);
  await clickPoint(await settingsPoint(1037));
  await clickPoint(await settingsPoint(1035));
  await clickPoint(await settingsPoint(1040));
  await clickPoint(await settingsPoint(1488));
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsComboState()
  )).toEqual({open:true,hover:undefined});
  const patternOption=await settingsPoint(1488,3);
  await page.mouse.move(patternOption.x,patternOption.y);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsComboState()
  )).toEqual({open:true,hover:3});
  await page.screenshot({path:'test-results/s00-settings-combo-open.png'});
  await clickPoint(patternOption);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsState()
  )).toMatchObject({
    sound:false,music:true,movementSpeed:2,messageSpeed:0,
    dialoguePattern:3
  });
  await clickPoint(await settingsPoint(1));
  await expect(page.locator('#settings-dialog')).toBeHidden();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSettingsState()
  )).toBeUndefined();
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      settings:port.session.nativeSettings(),
      word:port.state.memory.readU16(0x004b0770),
      dialoguePattern:port.session.nativeEnvironmentSettings().dialoguePattern
    };
  })).toEqual({
    settings:{sound:false,music:true,movementSpeed:2,messageSpeed:0},
    word:0xe800,dialoguePattern:3
  });
});

test('native ordinary exchange writes back S00 target state',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  for(let index=0;index<20;index++){
    const text=await page.locator('#status').textContent();
    if(text?.includes('脚本 完成'))break;
    const next=page.locator('#dialogue-next');
    if(await next.isVisible())await next.click();
    await page.waitForTimeout(100);
  }
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    attacker.hidden=false;defender.hidden=false;
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;defender.hp=defender.maxHp;
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+6,attacker.x);
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+7,attacker.y);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+6,defender.x);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+7,defender.y);
    port.session.debugSelectSlot(0);
    port.session.beginAttackSelection();
    const outcome=await port.session.executeAttack(defender);
    return {
      supported:outcome.supported,reason:'reason' in outcome?outcome.reason:undefined,
      hp:defender.hp,actorFlags:attacker.actorFlags,direction:attacker.direction,
      rng:port.session.rng.state
    };
  });
  expect(result.supported,JSON.stringify(result)).toBe(true);
  expect(result.hp).toBeLessThanOrEqual(92);
  expect(result.actorFlags&6).toBe(6);
  expect(result.direction).toBe(2);
  expect(result.rng).not.toBe(0);
});

test('attack reuses the native actor-target camera without bouncing',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    port.session.currentSide='player';
    attacker.hidden=false;defender.hidden=false;
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;
    attacker.acted=false;
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+6,attacker.x);
    port.state.memory.writeU8(0x004b2c50+attacker.slot*0x24+7,attacker.y);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+6,defender.x);
    port.state.memory.writeU8(0x004b2c50+defender.slot*0x24+7,defender.y);
    port.session.debugSelectSlot(attacker.slot);
    port.session.beginAttackSelection();
    await port.renderer.followActor(
      attacker.x,attacker.y,defender.x,defender.y
    );
    const focus={x:port.renderer.cameraX,y:port.renderer.cameraY};
    const positions:Array<{x:number;y:number}>=[];
    const timer=setInterval(()=>positions.push({
      x:port.renderer.cameraX,y:port.renderer.cameraY
    }),10);
    let primaryCaptured=false;
    const originalDamage=port.renderer.showDamageText.bind(port.renderer);
    port.renderer.showDamageText=async(unit:any,hp:number,mp:number,hpAfter:number,mpAfter:number)=>{
      if(!primaryCaptured){
        primaryCaptured=true;
        clearInterval(timer);
      }
      return originalDamage(unit,hp,mp,hpAfter,mpAfter);
    };
    await port.session.executeAttack(defender);
    clearInterval(timer);
    port.renderer.showDamageText=originalDamage;
    const metrics=port.renderer.nativeViewMetrics();
    return {
      focus,positions,
      map:{width:port.state.width,height:port.state.height},
      viewport:{
        width:metrics.battlefieldWidth,height:metrics.battlefieldHeight
      }
    };
  });
  const focusAxis=(
    source:number,target:number,viewport:number,map:number
  ):number=>{
    const tiles=Math.trunc(viewport/0x30);
    let origin=Math.max(0,source-Math.trunc(tiles/2));
    if(map<origin+tiles)origin=map-tiles;
    while(target-origin<0)origin--;
    while(tiles<=target-origin)origin++;
    return origin*0x30;
  };
  expect(result.focus).toEqual({
    x:focusAxis(9,9,result.viewport.width,result.map.width),
    y:focusAxis(10,11,result.viewport.height,result.map.height)
  });
  expect(result.positions.length).toBeGreaterThan(0);
  expect(new Set(result.positions.map(({x,y})=>`${x},${y}`)))
    .toEqual(new Set([`${result.focus.x},${result.focus.y}`]));
});

test('attack presentation receives actual HP and MP damage fields',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  await activateNativeTestActor(page,35);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    port.session.currentSide='player';
    attacker.hidden=false;defender.hidden=false;
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;attacker.acted=false;
    for(const unit of [attacker,defender]){
      const address=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(address+6,unit.x);
      port.state.memory.writeU8(address+7,unit.y);
      port.state.memory.writeU32(address+0x10,unit.hp);
      port.state.occupancy[unit.y*port.state.width+unit.x]=unit.slot;
    }
    port.session.debugSelectSlot(attacker.slot);
    const selected=port.session.beginAttackSelection();
    const before={hp:defender.hp,mp:defender.mp};
    let captured={hp:-1,mp:-1};
    const original=port.renderer.showDamageText.bind(port.renderer);
    port.renderer.showDamageText=async(_unit:any,hp:number,mp:number)=>{
      if(captured.hp<0)captured={hp,mp};
    };
    await port.session.executeAttack(defender);
    port.renderer.showDamageText=original;
    return {selected,captured,after:{hp:defender.hp,mp:defender.mp},before};
  });
  expect(result.selected).toBe(true);
  expect(result.captured.hp).toBe(result.before.hp-result.after.hp);
  expect(result.captured.mp).toBe(result.before.mp-result.after.mp);
});

test('attack presentation resolves facing and health from live actor records',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  await activateNativeTestActor(page,35);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    const record=(unit:any)=>0x004b2c50+unit.slot*0x24;
    const writeWord=(address:number,value:number)=>{
      port.state.memory.writeU8(address,value&0xff);
      port.state.memory.writeU8(address+1,(value>>>8)&0xff);
      port.state.memory.writeU8(address+2,(value>>>16)&0xff);
      port.state.memory.writeU8(address+3,(value>>>24)&0xff);
    };

    attacker.hidden=false;defender.hidden=false;
    port.state.occupancy.fill(0xff);
    writeWord(record(attacker)+0x10,attacker.maxHp);
    writeWord(record(defender)+0x10,defender.maxHp);
    port.state.memory.writeU8(record(attacker)+6,9);
    port.state.memory.writeU8(record(attacker)+7,10);
    port.state.memory.writeU8(record(attacker)+0x0f,3);
    port.state.memory.writeU8(record(defender)+6,9);
    port.state.memory.writeU8(record(defender)+7,11);
    port.state.memory.writeU8(record(defender)+0x0f,1);
    port.state.occupancy[10*port.state.width+9]=attacker.slot;
    port.state.occupancy[11*port.state.width+9]=defender.slot;
    attacker.x=20;attacker.y=20;attacker.direction=0;attacker.hp=999;attacker.mp=999;
    defender.x=1;defender.y=1;defender.direction=2;defender.hp=999;defender.mp=999;

    const events:{
      direction?:number;follow?:number[];attackerDirection?:number;
      defenderDirection?:number;damage?:{hp:number;mp:number};
    }={};
    const originalFollow=port.renderer.followActor.bind(port.renderer);
    const originalAttack=port.renderer.playAttack.bind(port.renderer);
    const originalDamage=port.renderer.showDamageText.bind(port.renderer);
    const originalChance=port.session.rng.chance.bind(port.session.rng);
    port.renderer.followActor=async(...args:number[])=>{
      if(!events.follow)events.follow=args;
    };
    port.session.rng.chance=()=>false;
    port.renderer.playAttack=async(
      _attacker:any,direction:number,_defender:any
    )=>{
      if(events.direction!==undefined)return;
      events.direction=direction;
      events.attackerDirection=port.state.memory.readU8(record(attacker)+0x0f);
      events.defenderDirection=port.state.memory.readU8(record(defender)+0x0f);
    };
    port.renderer.showDamageText=async(
      _unit:any,_hpDamage:number,_mpDamage:number,currentHp:number,currentMp:number
    )=>{
      if(!events.damage)events.damage={hp:currentHp,mp:currentMp};
    };

    port.session.currentSide='player';
    port.session.automationMode=false;
    port.session.debugSelectSlot(attacker.slot);
    const selected=port.session.beginAttackSelection();
    let supported=false;
    try{
      const outcome=await port.session.executeAttack(defender);
      supported=Boolean(outcome?.supported);
    }finally{
      port.renderer.followActor=originalFollow;
      port.renderer.playAttack=originalAttack;
      port.renderer.showDamageText=originalDamage;
      port.session.rng.chance=originalChance;
    }
    return {
      selected,supported,events,
      defenderDirection:port.state.memory.readU8(record(defender)+0x0f),
      defenderPosition:[
        port.state.memory.readU8(record(defender)+6),
        port.state.memory.readU8(record(defender)+7)
      ],
      expectedDamage:{hp:defender.maxHp,mp:port.state.memory.readU32(record(defender)+0x14)}
    };
  });
  expect(result.selected,JSON.stringify(result)).toBe(true);
  expect(result.supported,JSON.stringify(result)).toBe(true);
  expect(result.events.follow).toEqual([9,10,9,11]);
  expect(result.events.direction).toBe(2);
  expect(result.events.attackerDirection).toBe(2);
  expect(result.events.defenderDirection).toBe(0);
  expect(result.events.damage?.hp).toBe(result.expectedDamage.hp);
  expect(result.events.damage?.mp).toBe(result.expectedDamage.mp);
  expect(result.defenderPosition).toEqual([9,11]);
});

test('attack timeline uses live maximum HP and special art',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  await activateNativeTestActor(page,35);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const defender=port.state.units.find((unit:any)=>unit.slot===35);
    const attackerRecord=0x004b2c50+attacker.slot*0x24;
    const defenderRecord=0x004b2c50+defender.slot*0x24;
    const writeWord=(address:number,value:number)=>{
      port.state.memory.writeU8(address,value&0xff);
      port.state.memory.writeU8(address+1,(value>>>8)&0xff);
      port.state.memory.writeU8(address+2,(value>>>16)&0xff);
      port.state.memory.writeU8(address+3,(value>>>24)&0xff);
    };
    writeWord(attackerRecord+0x10,attacker.maxHp);
    writeWord(defenderRecord+0x10,defender.maxHp);
    port.state.memory.writeU8(attackerRecord+6,9);
    port.state.memory.writeU8(attackerRecord+7,10);
    port.state.memory.writeU8(defenderRecord+6,9);
    port.state.memory.writeU8(defenderRecord+7,11);
    const liveArt=port.renderer.unitArt(defender);
    const staleArt=(liveArt+1)&0xff;
    defender.maxHp=1;
    defender.art=staleArt;
    port.renderer.rawSpecialImages.clear();
    await port.renderer.playAttack(
      attacker,0,defender,Math.max(1,defender.hp-1),0,0
    );
    return {
      liveArt,staleArt,
      loadedArts:Array.from(port.renderer.rawSpecialImages.keys()),
      actorFlags:port.state.memory.readU8(defenderRecord+0x0d)
    };
  });
  expect(result.loadedArts).toContain(result.liveArt);
  expect(result.loadedArts).not.toContain(result.staleArt);
  expect(result.actorFlags&0x20).toBe(0x20);
});

test('movement scrolls only at the native viewport edge',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    unit.hidden=false;
    const record=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(record+6,5);
    port.state.memory.writeU8(record+7,5);
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    await port.renderer.animatePath(unit,[1],()=>{});
    const interior={x:port.renderer.cameraX,y:port.renderer.cameraY};
    port.state.memory.writeU8(record+6,5);
    port.state.memory.writeU8(record+7,12);
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    await port.renderer.animatePath(unit,[2],()=>{});
    return {
      interior,
      edge:{x:port.renderer.cameraX,y:port.renderer.cameraY},
      position:{x:unit.x,y:unit.y},
      viewportHeight:port.renderer.nativeViewMetrics().battlefieldHeight
    };
  });
  expect(result.interior).toEqual({x:0,y:0});
  expect(result.edge).toEqual({
    x:0,
    y:result.position.y+1>=Math.trunc(result.viewportHeight/0x30)
      ?0x30:0
  });
  expect(result.position).toEqual({x:5,y:13});
});

test('movement interpolation applies native unit terrain masks',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    ));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const record=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(record+6,5);
    port.state.memory.writeU8(record+7,5);
    port.state.terrain[5*port.state.width+5]=9;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    const calls:number[]=[];
    let transparent=0;
    const original=port.renderer.terrainClippedUnitFrame.bind(
      port.renderer
    );
    port.renderer.terrainClippedUnitFrame=(
      candidate:any,image:CanvasImageSource,frame:number,mirrored:boolean
    )=>{
      const clipped=original(candidate,image,frame,mirrored);
      if(clipped){
        calls.push(frame);
        const pixels=clipped.getContext('2d')!.getImageData(
          0,0,clipped.width,clipped.height
        ).data;
        for(let offset=3;offset<pixels.length;offset+=4){
          if(pixels[offset]===0)transparent++;
        }
      }
      return clipped;
    };
    await port.renderer.animatePath(unit,[1],()=>{});
    port.renderer.terrainClippedUnitFrame=original;
    return {calls,transparent};
  });
  expect(result.calls.length).toBeGreaterThan(0);
  expect(result.calls.every(frame=>frame>=0&&frame<11)).toBe(true);
  expect(result.transparent).toBeGreaterThan(0);
});

test('timer-driven redraw preserves the interpolated unit pose',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.unitId===0);
    if(!unit)throw new Error('Expected arena player');
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    unit.x=5;unit.y=10;
    const record=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(record+6,5);
    port.state.memory.writeU8(record+7,10);
    port.state.memory.writeU8(record+0x0c,2);
    renderer.cameraX=0;renderer.cameraY=0;
    const done=renderer.animatePath(unit,[0],()=>{});
    await new Promise(resolve=>setTimeout(resolve,12));
    const pose=renderer.nativeUnitPresentationPoses.get(unit);
    if(!pose)throw new Error('Movement pose is missing');
    const context=renderer.context;
    const sample=()=>Array.from(context.getImageData(
      Math.trunc(pose.pixelX-renderer.cameraX),
      0x38+Math.trunc(pose.pixelY-renderer.cameraY),48,48
    ).data);
    const before=sample();
    const frozenPhase=renderer.animationPhase();
    const originalPhase=port.state.memory.readU8(0x004b3d0d);
    port.state.memory.writeU8(0x004b3d0d,(originalPhase+1)&0xff);
    renderer.draw();
    const after=sample();
    const renderedPhase=renderer.animationPhase();
    port.state.memory.writeU8(0x004b3d0d,originalPhase);
    let differentPixels=0;
    for(let offset=0;offset<before.length;offset+=4){
      if(before[offset]!==after[offset]
        ||before[offset+1]!==after[offset+1]
        ||before[offset+2]!==after[offset+2]
        ||before[offset+3]!==after[offset+3])differentPixels++;
    }
    await done;
    return{
      pose:{frame:pose.frame,pixelX:pose.pixelX,pixelY:pose.pixelY},
      differentPixels,frozenPhase,renderedPhase
    };
  });
  expect(result.pose.pixelY).toBeLessThan(10*48);
  expect(result.differentPixels).toBe(0);
  expect(result.renderedPhase).toBe(result.frozenPhase);
});

test('idle and attack presentation advance native animation frames',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.actorFlags=0;
    unit.direction=0;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x0f,0);
    port.renderer.refresh();
  });
  const idleFrames=new Set<string>();
  for(let sample=0;sample<10;sample++){
    idleFrames.add((await page.locator('#battle').screenshot()).toString('base64'));
    await page.waitForTimeout(120);
  }
  expect(idleFrames.size).toBeGreaterThan(1);
  const attackFrames=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const frames:string[]=[];
    const timer=setInterval(()=>{
      frames.push(document.querySelector<HTMLCanvasElement>('#battle')!.toDataURL());
    },80);
    await port.renderer.playAttack(unit,2);
    clearInterval(timer);
    return new Set(frames).size;
  });
  expect(attackFrames).toBeGreaterThan(1);
});

test('actor mirror bit controls native east-west sprite flipping',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.actorFlags=8;
    unit.x=5;unit.y=5;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    unit.direction=1;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU8(0x004b3d0d,0);
    port.state.memory.writeU8(address+0x0d,8);
    port.state.memory.writeU8(address+0x0f,1);
    port.renderer.refresh();
    const east=canvas.toDataURL();
    unit.actorFlags=0;unit.direction=3;
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x0f,3);
    port.renderer.refresh();
    return {east,west:canvas.toDataURL()};
  });
  expect(result.east).not.toBe(result.west);
});

test('actor rendering applies native acted darkening and status icons',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=5;unit.y=5;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU32(address+0x10,unit.hp);
    port.state.memory.writeU8(0x004b3d0d,0);
    port.state.memory.writeU8(address+0x0e,7);
    unit.actorFlags=0;unit.statusFlags=0;
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1e,0);
    port.renderer.refresh();
    const normal=canvas.toDataURL();
    const iconRegion=()=>Array.from(context.getImageData(
      5*48,56+5*48,48,16
    ).data);
    const beforeIcon=iconRegion();
    unit.actorFlags=6;
    port.state.memory.writeU8(address+0x0d,6);
    port.renderer.refresh();
    const acted=canvas.toDataURL();
    unit.actorFlags=0;unit.statusFlags=2;
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1e,2);
    port.renderer.refresh();
    const afterIcon=iconRegion();
    unit.statusFlags=16;
    port.state.memory.writeU8(address+0x1e,16);
    port.state.memory.writeU8(0x004b3d0d,2);
    port.renderer.refresh();
    const statusColor=canvas.toDataURL();
    const mapping=await (await fetch(
      '/data/mappings/status-icon-art.json'
    )).json() as {rows:Array<{
      offset:number;width:number;height:number;indicesBase64:string;
    }>};
    const scenePalettes=await (await fetch(
      '/data/mappings/scene-palettes.json'
    )).json() as {scenes:Record<string,number[]>};
    const iconRows=new Map(mapping.rows.map(row=>[row.offset,row]));
    const paletteEntries=Object.entries(scenePalettes.scenes)
      .sort(([left],[right])=>Number(left)-Number(right));
    const specs:Record<number,Array<[number,number]>>={
      2:[[0x1a4c0,4],[0x1a4c0,28]],
      4:[[0x1a3c0,4],[0x1a3c0,28]],
      6:[[0x1a3c0,28],[0x1a4c0,4]],
      8:[[0x1a2c0,4],[0x1a2c0,28]],
      10:[[0x1a4c0,28],[0x1a2c0,4]],
      12:[[0x1a3c0,28],[0x1a2c0,4]],
      14:[[0x1a4c0,28],[0x1a2c0,4]]
    };
    const drawStatusIcon=port.renderer.drawStatusIcon.bind(port.renderer);
    const matrix:Array<{
      scene:number;mask:number;phase:number;offset:number;x:number;
      different:number;opaque:number;
    }>=[];
    for(const [sceneId,scenePalette] of paletteEntries){
      port.renderer.installNativeScenePalette(scenePalette);
      const palette=port.renderer.nativeScenePalette as number[];
      for(const [mask,directions] of Object.entries(specs)){
        for(let phase=0;phase<2;phase++){
        const direction=directions[phase];
        if(!direction)throw new Error(`Missing icon direction ${mask}:${phase}`);
        const [offset,x]=direction;
        const row=iconRows.get(offset);
        if(!row)throw new Error(`Missing status icon ${offset.toString(16)}`);
        const indices=Uint8Array.from(
          atob(row.indicesBase64),value=>value.charCodeAt(0)
        );
        unit.actorFlags=0;
        unit.statusFlags=Number(mask);
        port.state.memory.writeU8(address+0x0d,0);
        port.state.memory.writeU8(0x004b3d0d,phase);
        port.state.memory.writeU8(address+0x1e,Number(mask));
        context.setTransform(1,0,0,1,0,0);
        context.clearRect(0,0,48,48);
        port.renderer.drawStatusIcon=()=>{};
        port.renderer.drawNativeUnitCell(unit,0,0);
        const baseline=Array.from(context.getImageData(
          0,0,48,16
        ).data);
        port.renderer.drawStatusIcon=drawStatusIcon;
        context.clearRect(0,0,48,48);
        port.renderer.drawNativeUnitCell(unit,0,0);
        const actual=context.getImageData(0,0,48,16).data;
        const expected=Uint8ClampedArray.from(baseline);
        let opaque=0;
        for(let y=0;y<16;y++){
          for(let iconX=0;iconX<16;iconX++){
            const index=indices[y*16+iconX]??0;
            if(index===0)continue;
            opaque++;
            const target=(y*48+x+iconX)*4;
            expected[target]=(palette[index*3+1]??0)*16;
            expected[target+1]=(palette[index*3+2]??0)*16;
            expected[target+2]=(palette[index*3]??0)*16;
            expected[target+3]=255;
          }
        }
        let different=0;
        for(let index=0;index<expected.length;index++){
          if(actual[index]!==expected[index])different++;
        }
          matrix.push({
            scene:Number(sceneId),mask:Number(mask),phase,offset,x,
            different,opaque
          });
        }
      }
    }
    port.renderer.drawStatusIcon=drawStatusIcon;
    return {normal,acted,statusColor,matrix,
      iconChanged:beforeIcon.some((value,index)=>value!==afterIcon[index])};
  });
  expect(result.acted).not.toBe(result.normal);
  expect(result.iconChanged).toBe(true);
  expect(result.statusColor).not.toBe(result.normal);
  expect(result.matrix).toHaveLength(58*14);
  expect(result.matrix.filter(row=>row.different!==0)).toEqual([]);
  expect(result.matrix.every(row=>row.opaque>0)).toBe(true);
});

test('combines every attack bank frame with native terrain masks and facings',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    unit.art=126;unit.hidden=false;unit.hp=1;unit.x=5;unit.y=5;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU32(address+0x10,1);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1e,0);
    const raw=new Uint8Array(await (await fetch(
      '/assets/native-extracted/Unit_atk/resource_0126.bin'
    )).arrayBuffer());
    const terrainOffsets:Record<number,number>={
      9:0x4bc0,10:0x4bc0,2:0x5bc0,1:0x6bc0,7:0x7bc0
    };
    const mismatches:string[]=[];
    let comparedPixels=0,cases=0;
    for(let bank=0;bank<3;bank++){
      for(let direction=0;direction<4;direction++){
        const mirrored=direction===1;
        unit.direction=direction;
        port.state.memory.writeU8(address+0x0f,direction);
        for(let frame=0;frame<4;frame++){
        const image=renderer.attackSpriteImage(126,raw,bank,frame,[]);
        if(!image){
          mismatches.push(`direction:${direction}:bank:${bank}:frame:${frame}:no-source`);
          continue;
        }
        const source=image.getContext('2d')!
          .getImageData(0,0,64,64).data;
        for(const terrain of [1,2,7,9,10]){
          port.state.terrain[unit.y*port.state.width+unit.x]=terrain;
          const blocked=renderer.unitTerrainMaskRows.get(
            `${terrainOffsets[terrain]}:64`
          );
          if(!blocked){
            mismatches.push(`terrain:${terrain}:missing-mask`);
            continue;
          }
          const key=`attack-mask:${direction}:${bank}:${frame}:${terrain}`;
          const output=renderer.terrainClippedAttackFrame(
            unit,image,0,0,mirrored,key
          );
          if(!output){
            mismatches.push(`${direction}:${bank}:${frame}:${terrain}:no-output`);
            continue;
          }
          const actual=output.getContext('2d')!.getImageData(
            0,0,64,64
          ).data;
          let caseMismatches=0;
          for(let y=0;y<64;y++)for(let x=0;x<64;x++){
            const sourceX=mirrored?63-x:x;
            const maskX=mirrored?63-x:x;
            const target=(y*64+x)*4;
            const sourceOffset=(y*64+sourceX)*4;
            const expected=blocked[y*64+maskX]
              ?[0,0,0,0]
              :[source[sourceOffset],source[sourceOffset+1],
                source[sourceOffset+2],source[sourceOffset+3]];
            comparedPixels++;
            if(expected.some((value,channel)=>value!==actual[target+channel])){
              caseMismatches++;
            }
          }
          cases++;
          if(caseMismatches){
            mismatches.push(
              `${direction}:${bank}:${frame}:${terrain}:${caseMismatches}`
            );
          }
        }
      }
      }
    }
    return {cases,comparedPixels,mismatches};
  });
  expect(result.cases).toBe(3*4*4*5);
  expect(result.comparedPixels).toBe(3*4*4*5*64*64);
  expect(result.mismatches).toEqual([]);
});

test('combines every movement and special frame with terrain masks and facings',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    unit.art=126;unit.hidden=false;unit.hp=1;unit.x=5;unit.y=5;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU32(address+0x10,1);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1e,0);
    const raw={} as Record<string,Uint8Array>;
    for(const [kind,folder] of [['mov','Unit_mov'],['spc','Unit_spc']] as const){
      raw[kind]=new Uint8Array(await (await fetch(
        `/assets/native-extracted/${folder}/resource_0126.bin`
      )).arrayBuffer());
    }
    const terrainOffsets:Record<number,number>={
      9:0x27c0,10:0x27c0,2:0x30c0,1:0x39c0,7:0x42c0
    };
    const mismatches:string[]=[];
    let comparedPixels=0,cases=0;
    for(const [kind,frameCount] of [['mov',11],['spc',5]] as const){
      for(let frame=0;frame<frameCount;frame++){
        const image=renderer.indexedSpriteImage(
          renderer.specialFlashImages,`matrix:${kind}:${frame}`,
          raw[kind],frame*48*48,48,48,[],false
        );
        if(!image){
          mismatches.push(`${kind}:${frame}:no-source`);
          continue;
        }
        const source=image.getContext('2d')!.getImageData(0,0,48,48).data;
        for(let direction=0;direction<4;direction++){
          unit.direction=direction;
          port.state.memory.writeU8(address+0x0f,direction);
          for(const mirrored of [false,true]){
            for(const terrain of [1,2,7,9,10]){
              port.state.terrain[unit.y*port.state.width+unit.x]=terrain;
              const blocked=renderer.unitTerrainMaskRows.get(
                `${terrainOffsets[terrain]}:48`
              );
              if(!blocked){
                mismatches.push(`terrain:${terrain}:missing-mask`);
                continue;
              }
              const key=`unit-mask:${kind}:${frame}:${direction}:`
                +`${Number(mirrored)}:${terrain}`;
              const output=renderer.terrainClippedUnitFrame(
                unit,image,0,mirrored,key
              );
              if(!output){
                mismatches.push(`${kind}:${frame}:${direction}:no-output`);
                continue;
              }
              const actual=output.getContext('2d')!.getImageData(
                0,0,48,48
              ).data;
              let caseMismatches=0;
              for(let y=0;y<48;y++)for(let x=0;x<48;x++){
                const sourceX=mirrored?47-x:x;
                const maskX=mirrored?47-x:x;
                const target=(y*48+x)*4;
                const sourceOffset=(y*48+sourceX)*4;
                const expected=blocked[y*48+maskX]
                  ?[0,0,0,0]
                  :[source[sourceOffset],source[sourceOffset+1],
                    source[sourceOffset+2],source[sourceOffset+3]];
                comparedPixels++;
                if(expected.some((value,channel)=>value!==actual[target+channel])){
                  caseMismatches++;
                }
              }
              cases++;
              if(caseMismatches){
                mismatches.push(`${kind}:${frame}:${direction}:`
                  +`${Number(mirrored)}:${terrain}:${caseMismatches}`);
              }
            }
          }
        }
      }
    }
    return {cases,comparedPixels,mismatches};
  });
  expect(result.cases).toBe((11+5)*4*2*5);
  expect(result.comparedPixels).toBe((11+5)*4*2*5*48*48);
  expect(result.mismatches).toEqual([]);
});

test('terrain thirteen composes every native mirror layer',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const rendered=port.renderer;
    const mapping=await (await fetch(
      '/data/mappings/special-terrain-layers.json'
    )).json();
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=5;unit.y=5;
    port.state.terrain[unit.y*port.state.width+unit.x]=mapping.terrain;
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1e,0);
    port.state.memory.writeU32(address+0x10,unit.hp);
    const palette=rendered.nativeScenePalette as number[]|undefined;
    const mismatches:string[]=[];
    let comparedPixels=0;
    const sourceFor=(size:number)=>{
      const source=document.createElement('canvas');
      source.width=size;source.height=size;
      const context=source.getContext('2d')!;
      const pixels=context.createImageData(size,size);
      for(let pixel=0;pixel<size*size;pixel++){
        const target=pixel*4;
        pixels.data[target]=pixel&255;
        pixels.data[target+1]=(pixel>>8)&255;
        pixels.data[target+2]=0xa5;
        pixels.data[target+3]=255;
      }
      context.putImageData(pixels,0,0);
      return {source,pixels:pixels.data};
    };
    for(const size of [48,64]){
      for(let direction=0;direction<4;direction++){
        for(let phase=0;phase<2;phase++){
          for(const mirrored of [false,true]){
            unit.direction=direction;
            port.state.memory.writeU8(address+0x0f,direction);
            port.state.memory.writeU8(0x004b3d0d,phase);
            const row=mapping.rows.find((candidate:any)=>
              candidate.size===size
              &&candidate.direction===direction
              &&candidate.phase===phase
            );
            if(!row||!palette){
              mismatches.push(`${size}:${direction}:${phase}:${Number(mirrored)}:missing`);
              continue;
            }
            const input=sourceFor(size);
            const keySuffix=`terrain13:${size}:${direction}:${phase}:${Number(mirrored)}`;
            const output=size===48
              ?rendered.terrainClippedUnitFrame(
                unit,input.source,0,mirrored
              )
              :rendered.terrainClippedAttackFrame(
                unit,input.source,0,0,mirrored,keySuffix
              );
            if(!output){
              mismatches.push(`${size}:${direction}:${phase}:${Number(mirrored)}:no-output`);
              continue;
            }
            const actual=output.getContext('2d')!
              .getImageData(0,0,size,size).data;
            const layerMirrored=mirrored!==(direction===1);
            let caseMismatches=0;
            for(let y=0;y<size;y++){
              for(let x=0;x<size;x++){
                const inputX=mirrored?size-1-x:x;
                const inputPixel=(y*size+inputX)*4;
                let expected=[
                  input.pixels[inputPixel],
                  input.pixels[inputPixel+1],
                  input.pixels[inputPixel+2],
                  255
                ];
                const maskX=layerMirrored?size-1-x:x;
                if(size===48){
                  const overlayX=layerMirrored?size-1-x:x;
                  const index=row.overlay[y*size+overlayX]??0;
                  if(index!==0){
                    expected=[
                      (palette[index*3+1]??0)*16,
                      (palette[index*3+2]??0)*16,
                      (palette[index*3]??0)*16,
                      255
                    ];
                  }else if(row.blocked[y*size+maskX]){
                    expected=[0,0,0,0];
                  }
                }else if(x>=8&&x<56&&y>=8&&y<56){
                  const overlayX=layerMirrored?47-(x-8):x-8;
                  const index=row.overlay[(y-8)*48+overlayX]??0;
                  if(index!==0){
                    expected=[
                      (palette[index*3+1]??0)*16,
                      (palette[index*3+2]??0)*16,
                      (palette[index*3]??0)*16,
                      255
                    ];
                  }else if(row.blocked[y*size+maskX]){
                    expected=[0,0,0,0];
                  }
                }else if(row.blocked[y*size+maskX]){
                  expected=[0,0,0,0];
                }
                const target=(y*size+x)*4;
                comparedPixels++;
                if(expected.some((value,channel)=>value!==actual[target+channel])){
                  caseMismatches++;
                }
              }
            }
            if(caseMismatches!==0){
              mismatches.push(
                `${size}:${direction}:${phase}:${Number(mirrored)}:${caseMismatches}`
              );
            }
          }
        }
      }
    }
    return {mismatches,comparedPixels};
  });
  expect(result.mismatches).toEqual([]);
  expect(result.comparedPixels).toBe(16*(48*48+64*64));
});

test('attack and strategy selection render native range cells',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&rngSeed=0');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.renderer?.scenePalette)
  )).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    port.session.currentSide='player';
    owner.hidden=false;owner.hp=Math.max(1,owner.hp);owner.acted=false;
    owner.attackMode=1;
    owner.x=8;owner.y=9;
    target.hidden=false;target.x=9;target.y=9;
    port.state.memory.writeU8(0x004b2c50+owner.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+owner.slot*0x24+0x0e,1);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+owner.slot*0x24+5,1);
    port.state.memory.writeU8(0x004b2c50+owner.slot*0x24+6,owner.x);
    port.state.memory.writeU8(0x004b2c50+owner.slot*0x24+7,owner.y);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.renderer.setSelection(undefined);
    const base=canvas.toDataURL();
    port.session.debugSelectSlot(owner.slot);
    const selectionKind=port.renderer.reachKind;
    const selectionInfluence=port.renderer.influence;
    const selectionCursor=port.renderer.reach;
    const selectionContext0x64=port.renderer.influenceContext0x64;
    const selectionManual0x68=port.renderer.influenceManual0x68;
    const movementBlue=(()=>{
      const palette=port.renderer.scenePalette;
      const context=canvas.getContext('2d')!;
      for(let index=0;index<selectionInfluence.length;index++){
        if(selectionInfluence[index]===255||selectionCursor[index]!==255)continue;
        const cellX=index%port.state.width,cellY=Math.floor(index/port.state.width);
        const pixels=context.getImageData(cellX*48,40+cellY*48,48,48).data;
        let blue=0,red=0;
        for(let pixel=0;pixel<48*48;pixel++){
          const pixelX=pixel%48,pixelY=Math.floor(pixel/48);
          if((pixelX&1)!==(pixelY&1))continue;
          const offset=pixel*4;
          if(
            pixels[offset]===(palette[0x5a*3]??0)*16
            &&pixels[offset+1]===(palette[0x5a*3+1]??0)*16
            &&pixels[offset+2]===(palette[0x5a*3+2]??0)*16
          )blue++;
          if(
            pixels[offset]===(palette[0x3c*3]??0)*16
            &&pixels[offset+1]===(palette[0x3c*3+1]??0)*16
            &&pixels[offset+2]===(palette[0x3c*3+2]??0)*16
          )red++;
        }
        if(blue!==0)return {blue,red};
      }
      return {blue:0,red:0};
    })();
    const moveImage=canvas.toDataURL();
    const attackStarted=port.session.beginAttackSelection();
    const attackReach=port.renderer.reach;
    const attackKind=port.renderer.reachKind;
    const attackPalette=port.renderer.scenePalette;
    const attackPixels=(()=>{
      const context=canvas.getContext('2d')!;
      let red=0,green=0;
      for(let index=0;index<attackReach.length;index++){
        if(attackReach[index]===255||attackReach[index]===0)continue;
        const cellX=index%port.state.width,cellY=Math.floor(index/port.state.width);
        const pixels=context.getImageData(cellX*48,40+cellY*48,48,48).data;
        for(let pixel=0;pixel<48*48;pixel++){
          const pixelX=pixel%48,pixelY=Math.floor(pixel/48);
          if((pixelX&1)!==(pixelY&1))continue;
          const offset=pixel*4;
          if(
            pixels[offset]===(attackPalette[0x28*3]??0)*16
            &&pixels[offset+1]===(attackPalette[0x28*3+1]??0)*16
            &&pixels[offset+2]===(attackPalette[0x28*3+2]??0)*16
          )red++;
          if(
            pixels[offset]===(attackPalette[0x3c*3]??0)*16
            &&pixels[offset+1]===(attackPalette[0x3c*3+1]??0)*16
            &&pixels[offset+2]===(attackPalette[0x3c*3+2]??0)*16
          )green++;
        }
      }
      return {red,green};
    })();
    const attack={cells:attackReach.filter((value:number)=>value!==255&&value!==0).length,
      influence:port.renderer.influence,
      context0x64:port.renderer.influenceContext0x64,
      manual0x68:port.renderer.influenceManual0x68,
      pixels:attackPixels,image:canvas.toDataURL()};
    target.x=12;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    await port.session.clickTile(target.x,target.y);
    const farAttackRejected=port.session.actionMode==='attack'
      &&port.session.selected===owner&&!owner.acted;
    target.x=9;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.session.cancelSelection();
    owner.classId=46;owner.nativeLevel=1;owner.acted=false;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2b,46);
    port.session.debugSelectSlot(owner.slot);
    const strategyStarted=port.session.beginStrategySelection(58);
    const strategyReach=port.renderer.reach;
    const strategyKind=port.renderer.reachKind;
    const strategy={cells:strategyReach.filter(
      (value:number)=>value!==255&&value!==0).length,
      hasOrigin:strategyReach[owner.y*port.state.width+owner.x]!==255,
      image:canvas.toDataURL()};
    const mpBefore=owner.mp;
    target.x=12;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    await port.session.clickTile(target.x,target.y);
    const rangedActor=(slot:number,x:number,y:number)=>{
      const unit=port.state.units.find((row:any)=>row.slot===slot);
      unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.acted=false;
      unit.x=x;unit.y=y;
      port.state.memory.writeU8(0x004b2c50+slot*0x24+0x0c,2);
      port.state.memory.writeU8(0x004b2c50+slot*0x24+6,x);
      port.state.memory.writeU8(0x004b2c50+slot*0x24+7,y);
      return unit;
    };
    const inspectRange=(unit:any,controller:'manual'|'ai')=>{
      port.selected=unit;
      port.session.showUnitSelection(unit,controller);
      const influence=(port.renderer.influence as number[]).flatMap(
        (value:number,index:number)=>value===255?[]:[
          `${index%port.state.width-unit.x},${Math.floor(index/port.state.width)-unit.y}:${value}`
        ]
      );
      const cursor=(port.renderer.reach as number[]).flatMap(
        (value:number,index:number)=>value===255||value===0?[]:[
          `${index%port.state.width-unit.x},${Math.floor(index/port.state.width)-unit.y}`
        ]
      );
      return {
        influenceCells:influence.length,cursorCells:cursor.length,
        context0x64:port.renderer.influenceContext0x64,
        manual0x68:port.renderer.influenceManual0x68,
        influenceSignature:influence.sort().join('|'),
        cursorSignature:cursor.sort().join('|')
      };
    };
    const ally=rangedActor(18,3,15);
    const enemy=rangedActor(37,15,15);
    const screenRanges={
      player:inspectRange(owner,'manual'),
      ally:inspectRange(ally,'ai'),
      enemy:inspectRange(enemy,'ai')
    };
    const sideRangeSignaturesDiffer=
      screenRanges.player.influenceSignature!==screenRanges.ally.influenceSignature
      &&screenRanges.ally.influenceSignature!==screenRanges.enemy.influenceSignature
      &&screenRanges.player.influenceSignature!==screenRanges.enemy.influenceSignature
      &&screenRanges.player.cursorSignature!==screenRanges.ally.cursorSignature;
    return {attackStarted,attack,selectionKind,strategyStarted,
      attackKind,strategyKind,
      selection:{influenceCells:selectionInfluence.filter(
        (value:number)=>value!==255).length,
        cursorCells:selectionCursor.filter((value:number)=>value!==255&&value!==0).length,
        influenceHasOrigin:selectionInfluence[owner.y*port.state.width+owner.x]!==255,
        cursorHasOrigin:selectionCursor[owner.y*port.state.width+owner.x]!==255,
        context0x64:selectionContext0x64,manual0x68:selectionManual0x68,
        rangeCursorGate:port.renderer.nativeBattlefieldRangeViewBytes()[0x1b85],
        movementBlue,moveImage},
      farAttackRejected,
      screenRanges,sideRangeSignaturesDiffer,
      farTargetRejected:port.session.actionMode==='strategy'
        &&port.session.selected===owner&&owner.mp===mpBefore,
      strategy,base};
  });
  expect(result.attackStarted).toBe(true);
  expect(result.strategyStarted).toBe(true);
  expect(result.selectionKind).toBe('attack');
  expect(result.attackKind).toBe('attack');
  expect(result.selection.influenceHasOrigin).toBe(true);
  expect(result.selection.cursorHasOrigin).toBe(false);
  expect(result.selection.influenceCells).toBeGreaterThan(result.selection.cursorCells);
  expect(result.selection.context0x64).toBe(0);
  expect(result.selection.manual0x68).toBe(1);
  expect(result.selection.rangeCursorGate).toBe(0);
  expect(result.selection.movementBlue.blue).toBeGreaterThan(0);
  expect(result.selection.movementBlue.red).toBe(0);
  // 0x441488 sets view +0x68 before 0x4539DC for an AI movement preview.
  // The +0x64 branch belongs to the class-7/status-byte-5 selection path.
  expect(result.screenRanges.ally.context0x64).toBe(0);
  expect(result.screenRanges.ally.manual0x68).toBe(1);
  expect(result.screenRanges.enemy.context0x64).toBe(0);
  expect(result.screenRanges.enemy.manual0x68).toBe(1);
  expect(result.screenRanges.ally.cursorCells).toBeGreaterThan(0);
  expect(result.screenRanges.enemy.cursorCells).toBeGreaterThan(0);
  expect(result.sideRangeSignaturesDiffer).toBe(true);
  expect(result.farAttackRejected).toBe(true);
  expect(result.attack.cells).toBe(4);
  expect(result.attack.context0x64).toBe(0);
  expect(result.attack.manual0x68).toBe(0);
  expect(result.attack.pixels.red).toBeGreaterThan(0);
  expect(result.attack.pixels.green).toBe(0);
  expect(result.strategyKind).toBe('strategy');
  expect(result.strategy.cells).toBe(4);
  expect(result.strategy.hasOrigin).toBe(false);
  expect(result.farTargetRejected).toBe(true);
  expect(result.attack.image).not.toBe(result.base);
  expect(result.attack.influence).toBeUndefined();
  const saveCanvas=(name:string,dataUrl:string)=>{
    writeFileSync(
      `test-results/${name}.png`,
      Buffer.from(dataUrl.split(',')[1]!, 'base64')
    );
  };
  saveCanvas('s00-move-range', result.selection.moveImage);
  saveCanvas('s00-attack-range', result.attack.image);
  saveCanvas('s00-strategy-range', result.strategy.image);
});

test('turn two executes the native branch and initializes the followup session',async({page})=>{
  test.setTimeout(240_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const requests:string[]=[];
  page.on('request',request=>requests.push(request.url()));
  await page.goto('/?scenario=0&chrome=1&rngSeed=0');
  await expect(page.locator('#status')).toContainText('19 / 26');

  await waitForNativeOpening(page);

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const trace:unknown[]=[];
    const frames:unknown[]=[];
    const images:Record<number,string>={};
    (window as any).__mcallTrace=trace;
    (window as any).__mcallFrames=frames;
    (window as any).__mcallImages=images;
    const original=port.renderer.playPreparedMcall.bind(port.renderer);
    port.renderer.playPreparedMcall=async(
      x:number,y:number,focus:boolean
    )=>{
      trace.push({
        index:port.renderer.preparedMcall,x,y,focus
      });
      return original(x,y,focus);
    };
    const drawFrame=port.renderer.drawMcallFrame.bind(port.renderer);
    port.renderer.drawMcallFrame=(
      raw:Uint8Array,layout:any,event:any,centerX:number,centerY:number
    )=>{
      frames.push({
        file:layout.file,width:layout.width,height:layout.height,
        image:event.image,x:event.x,y:event.y,strength:event.strength,
        rawBytes:raw.length,centerX,centerY
      });
      const rendered=drawFrame(raw,layout,event,centerX,centerY);
      if(event.image===10||event.image===20){
        images[event.image]=(
          document.querySelector<HTMLCanvasElement>('#battle')!
        ).toDataURL();
      }
      return rendered;
    };
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>(
        '#dialogue-choices button'
      );
      const canvas=document.querySelector<HTMLCanvasElement>('#battle');
      const state=port.renderer.nativeDialogueState();
      if(state?.choices&&choice)choice.click();
      else if(state&&canvas){
        const rect=canvas.getBoundingClientRect();
        canvas.dispatchEvent(new PointerEvent('pointerdown',{
          bubbles:true,button:0,
          clientX:rect.left+rect.width/2,
          clientY:rect.top+rect.height/2
        }));
      }
    },30);
  });
  await page.locator('#end-turn').click();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort?.renderer;
    if(renderer?.nativeSmallMapState?.().visible){
      renderer.setNativeSmallMapVisible(false);
    }
  });
  try{
    await expect.poll(
      ()=>page.evaluate(()=>({
        busy:(window as any).nativePort?.session?.busy,
        side:(window as any).nativePort?.session?.currentSide,
        turn:(window as any).nativePort?.session?.currentTurn
      })),
      {timeout:120_000}
    ).toEqual({busy:false,side:'player',turn:0});
  }finally{
    await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  }

  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    return {
      turn:port.session.currentTurn,
      side:port.session.currentSide,
      shown:port.state.units.filter((unit:any)=>!unit.hidden
        &&port.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c)!==3).length,
      cao:{hidden:cao.hidden,x:cao.x,y:cao.y},
      unsupported:port.session.lastUnsupported,
      mcallTrace:(window as any).__mcallTrace,
      mcallFrames:(window as any).__mcallFrames,
      mcallImages:(window as any).__mcallImages,
      retiredSlotStatus:port.state.memory.readU8(
        0x004b2c50+25*0x24+0x0c
      ),
      collisions:(()=>{
        const occupied=new Set<string>();
        let duplicates=0;
        for(const unit of port.state.units){
          const status=port.state.memory.readU8(
            0x004b2c50+unit.slot*0x24+0x0c
          );
          if(unit.hidden||status!==2)continue;
          const key=`${unit.x},${unit.y}`;
          if(occupied.has(key))duplicates++;
          occupied.add(key);
        }
        return duplicates;
      })()
    };
  });
  expect(result.turn).toBe(0);
  expect(result.side).toBe('player');
  // 0x44D427 resets the completed battle and expands the prepared scenario a
  // second time. The followup trace has 19 status-2 actors; the primary party
  // remains at the scenario's deferred coordinate (0xFF,0xFF).
  expect(result.shown).toBe(19);
  expect(result.cao).toEqual({hidden:true,x:255,y:255});
  expect(result.unsupported).toEqual([]);
  expect(result.mcallTrace).toContainEqual({
    index:5,x:10,y:8,focus:true
  });
  expect(result.mcallFrames).toHaveLength(30);
  expect(result.mcallFrames.map((frame:any)=>frame.image))
    .toEqual(Array.from({length:30},(_,index)=>index));
  expect(result.mcallFrames.every((frame:any)=>
    frame.file==='Mcall05.e5'&&frame.width===300&&frame.height===300
    &&frame.rawBytes>3_000_000
  )).toBe(true);
  expect(new Set(result.mcallFrames.map((frame:any)=>
    `${frame.image}:${frame.x}:${frame.y}:${frame.strength}`
  )).size).toBe(30);
  expect(Object.keys(result.mcallImages).sort()).toEqual(['10','20']);
  expect(requests.filter(url=>(
    /\/assets\/effects\/Mcall\d+\.gif(?:[?#]|$)/i.test(url)
  ))).toEqual([]);
  expect(result.retiredSlotStatus).toBe(1);
  expect(result.collisions).toBe(0);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer.hudTurnName))
    .toMatch(/^\u56de\u5408\u6570 {4}1\/20$/);
  await expect(page.locator('#end-turn')).toBeEnabled();
  expect(errors).toEqual([]);
  for(const frame of [10,20]){
    writeFileSync(
      `test-results/s00-turn-two-mcall05-frame-${frame}.png`,
      Buffer.from(result.mcallImages[frame].split(',')[1]!,'base64')
    );
  }
});

test('S00 phoenix uses the native Mcall05 frame timeline',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await waitForNativeOpening(page,30_000);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    await renderer.prepareMcall(5);
    const raw=renderer.mcallResources.get(5);
    const layout=renderer.mcallLayoutEntries.find(
      (row:any)=>row.file==='Mcall05.e5'
    );
    if(!raw||!layout)throw new Error('Native Mcall05 resource is missing');
    renderer.draw();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    const before=context.getImageData(
      0,0,canvas.width,canvas.height
    ).data;
    const beforeImage=canvas.toDataURL();
    const event=layout.timeline[10];
    renderer.drawMcallFrame(raw,layout,event,10*48+24,40+8*48+24);
    const maskedTrace=renderer.nativeMcallFramePresentationState();
    const after=context.getImageData(
      0,0,canvas.width,canvas.height
    ).data;
    const afterImage=canvas.toDataURL();
    renderer.draw();
    const constantBefore=context.getImageData(
      0,0,canvas.width,canvas.height
    ).data;
    const constantEvent=layout.timeline[20];
    renderer.drawMcallFrame(
      raw,layout,constantEvent,10*48+24,40+8*48+24
    );
    const constantTrace=renderer.nativeMcallFramePresentationState();
    const constantAfter=context.getImageData(
      0,0,canvas.width,canvas.height
    ).data;
    const constantAfterImage=canvas.toDataURL();
    await renderer.playPreparedMcall(10,8,false);
    const timing=renderer.nativeMcallPresentationState().at(-1);
    let changed=0;
    for(let index=0;index<before.length;index+=4){
      if(
        before[index]!==after[index]
        ||before[index+1]!==after[index+1]
        ||before[index+2]!==after[index+2]
      )changed++;
    }
    let constantChanged=0;
    for(let index=0;index<constantBefore.length;index+=4){
      if(
        constantBefore[index]!==constantAfter[index]
        ||constantBefore[index+1]!==constantAfter[index+1]
        ||constantBefore[index+2]!==constantAfter[index+2]
      )constantChanged++;
    }
    return {
      frames:layout.timeline.length,
      width:layout.width,
      height:layout.height,
      event:{
        image:event.image,x:event.x,y:event.y,strength:event.strength
      },
      constantEvent:{
        image:constantEvent.image,opacity:constantEvent.mask_or_blend,
        strength:constantEvent.strength,mode:constantEvent.mask_mode
      },
      resourceBytes:raw.length,
      changed,constantChanged,beforeImage,afterImage,
      constantAfterImage,timing,maskedTrace,constantTrace
    };
  });
  expect(result.frames).toBe(30);
  expect({width:result.width,height:result.height}).toEqual({
    width:300,height:300
  });
  expect(result.event).toMatchObject({
    image:10,x:34,y:17,strength:11
  });
  expect(result.resourceBytes).toBeGreaterThan(3_000_000);
  expect(result.changed).toBeGreaterThan(1000);
  expect(result.constantEvent).toEqual({
    image:20,opacity:16,strength:16,mode:0
  });
  expect(result.constantChanged).toBeGreaterThan(100);
  expect(result.maskedTrace).toMatchObject({frame:10});
  expect(result.constantTrace).toMatchObject({frame:20});
  expect(result.maskedTrace.mapIndexPixels).toBeGreaterThan(0);
  expect(result.constantTrace.mapIndexPixels).toBeGreaterThan(0);
  expect(result.maskedTrace.unitIndexPixels).toBeGreaterThan(0);
  expect(result.constantTrace.unitIndexPixels).toBeGreaterThan(0);
  expect(result.maskedTrace.recoveredPixels).toBe(0);
  expect(result.constantTrace.recoveredPixels).toBe(0);
  expect(result.timing).toMatchObject({
    index:5,x:10,y:8,focus:false,trailingTicks:4
  });
  expect(result.timing.frameTicks).toEqual(Array(30).fill(2));
  writeFileSync(
    'test-results/s00-mcall05-before.png',
    Buffer.from(result.beforeImage.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/s00-mcall05-after.png',
    Buffer.from(result.afterImage.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/s00-mcall05-constant-after.png',
    Buffer.from(result.constantAfterImage.split(',')[1]!,'base64')
  );
  await page.screenshot({path:'test-results/s00-mcall05-native-frame.png'});
});

test('special terrain unit indices compose into the native indexed layer',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await activateNativeTestActor(page,0);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    unit.x=8;unit.y=8;unit.direction=0;
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+6,unit.x);
    port.state.memory.writeU8(address+7,unit.y);
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x0f,0);
    port.state.memory.writeU8(0x004b3d0d,0);
    port.state.terrain[unit.y*port.state.width+unit.x]=13;
    renderer.draw();
    const left=unit.x*48-renderer.cameraX;
    const top=40+unit.y*48-renderer.cameraY;
    const layer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    port.state.memory.writeU8(address+0x1e,0x12);
    port.state.memory.writeU8(0x004b3d0d,2);
    const statusLayer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    port.state.markers=[{kind:0,x:unit.x,y:unit.y}];
    const markerLayer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    renderer.influence=undefined;
    renderer.influenceContext0x64=0;
    renderer.influenceManual0x68=0;
    renderer.reach=Array(port.state.width*port.state.height).fill(255);
    renderer.reach[unit.y*port.state.width+unit.x]=1;
    const rangeLayer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    port.state.terrainOverlay.set(unit.y*port.state.width+unit.x,{
      original:0,replacement:0,appearance:9
    });
    const gateLayer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    port.state.terrainOverlay.set(unit.y*port.state.width+unit.x,{
      original:0,replacement:26
    });
    renderer.nativeFireOverlayFrame=3;
    port.state.memory.writeU8(0x004b3d0d,2);
    const replacementLayer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    const storyImage=renderer.unitImages.get(unit.art);
    if(!storyImage)throw new Error('Story actor test image is missing');
    renderer.storyActors.set(999,{image:storyImage,x:left,y:top});
    const storyLayer=renderer.nativeIndexedUnitRegion(left,top,48,48);
    return {
      known:layer.known.reduce((sum:number,value:number)=>sum+value,0),
      nonzero:layer.indices.reduce((sum:number,value:number)=>sum+(value?1:0),0),
      iconPixels:statusLayer.iconPixels,
      markerPixels:markerLayer.markerPixels,
      rangePixels:rangeLayer.rangePixels,
      gatePixels:gateLayer.gatePixels,
      replacementPixels:replacementLayer.replacementPixels,
      fireFrame:renderer.nativeFireOverlayFrame,
      storyPixels:storyLayer.storyPixels
    };
  });
  expect(result.known).toBeGreaterThan(0);
  expect(result.nonzero).toBeGreaterThan(0);
  expect(result.iconPixels).toBeGreaterThan(0);
  expect(result.markerPixels).toBeGreaterThan(0);
  expect(result.rangePixels).toBeGreaterThan(0);
  expect(result.gatePixels).toBeGreaterThan(0);
  expect(result.replacementPixels).toBeGreaterThan(0);
  expect(result.fireFrame).toBe(2);
  expect(result.storyPixels).toBeGreaterThan(0);
});

test('killing both S00 bosses executes the native victory branch',async({page})=>{
  test.setTimeout(300_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&chrome=1');
  await waitForNativeOpening(page);
  await page.evaluate(()=>{
    // Isolate the victory branch from presentation pacing; animation order is
    // covered by the normal-entry and action-presentation tests.
    (window as any).nativePort.session.automationMode=true;
    (window as any).nativePort.renderer.autoAdvanceNativeBattleText=true;
  });
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
      (window as any).nativePort?.renderer?.pendingBattleTextAdvance?.();
    },30);
  });
  await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const bao=port.state.units.find((unit:any)=>unit.unitId===146);
    const liang=port.state.units.find((unit:any)=>unit.unitId===147);
    attacker.hidden=false;bao.hidden=false;liang.hidden=false;
    const clearAttackerActed=()=>{
      const address=0x004b2c50+attacker.slot*0x24;
      const flags=port.state.memory.readU8(address+0x0d)&~2;
      port.state.memory.writeU8(address+0x0d,flags);
      attacker.actorFlags=flags;
      attacker.acted=false;
    };
    clearAttackerActed();
    attacker.x=9;attacker.y=10;bao.x=9;bao.y=11;liang.x=8;liang.y=10;
    for(const unit of [attacker,bao,liang]){
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+6,unit.x);
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+7,unit.y);
    }
    for(const boss of [bao,liang]){
      boss.hp=1;boss.statusFlags|=8;
      port.state.memory.writeU32(
        0x004b2c50+boss.slot*0x24+0x10,1
      );
      port.state.memory.writeU8(
        0x004b2c50+boss.slot*0x24+0x1e,boss.statusFlags
      );
    }
    port.session.debugSelectSlot(0);
    port.session.beginAttackSelection();
    await port.session.executeAttack(bao);
    clearAttackerActed();
    port.session.debugSelectSlot(0);
    port.session.beginAttackSelection();
    await port.session.executeAttack(liang);
  });
  const attackDiagnostics=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const slotState=(unitId:number)=>{
      const unit=port.state.units.find((row:any)=>row.unitId===unitId);
      return unit?{
        slot:unit.slot,hp:unit.hp,status:port.state.memory.readU8(
          0x004b2c50+unit.slot*0x24+0x0c
        )
      }:undefined;
    };
    return {
      selected:port.session.selected?.slot,
      actionMode:port.session.actionMode,
      bao:slotState(146),liang:slotState(147),
      victoryReady:(port.session as any).s00VictoryReady(),
      battleEnded:port.session.battleEnded,
      unsupported:port.session.lastUnsupported
    };
  });
  expect(attackDiagnostics).toMatchObject({
    actionMode:undefined,battleEnded:true,victoryReady:true
  });
  try{
    await expect.poll(
      ()=>page.evaluate(()=>{
        const session=(window as any).nativePort?.session;
        return Boolean(session?.battleEnded
          &&session.scriptTransitionTrace.some(
            (row:any)=>row.fileName==='R_01.EEX'
          ));
      }),
      {timeout:180_000}
    ).toBe(true);
  }finally{
    await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  }
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      money:port.session.money,
      unsupported:port.session.lastUnsupported,
      flags:[port.session.scriptFlags[0],port.session.scriptFlags[100],port.session.scriptFlags[600]],
      caoHp:port.state.units.find((unit:any)=>unit.slot===0).hp,
      rewardItems:Array.from({length:200},(_,index)=>
        port.session.nativeCommonRecord.bytes[0x13+index*3]
      ).filter(itemId=>itemId!==0xff),
      bossFlags:[port.session.scriptFlags[50],port.session.scriptFlags[51]],
      transition:port.session.scriptTransitionTrace.find(
        (row:any)=>row.fileName==='R_01.EEX'
      ),
      selector:port.state.memory.readU8(0x004b0770+7),
      continuationError:port.session.nativeCampaignContinuationError
    };
  });
  expect(result.money).toBeGreaterThanOrEqual(1000);
  expect(result.unsupported).toEqual([]);
  expect(result.flags).toEqual([1,1,1]);
  expect(result.caoHp).toBeGreaterThan(0);
  expect(result.rewardItems).toContain(76);
  expect(result.bossFlags).toEqual([1,1]);
  expect(result.transition).toMatchObject({
    selector:2,fileName:'R_01.EEX',unsupported:[]
  });
  expect(result.transition.moneyAtLoad).toBeGreaterThanOrEqual(1000);
  expect(result.selector).toBeGreaterThanOrEqual(2);
  expect(result.continuationError).toBeUndefined();
  await expect(page.locator('#end-turn')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('allied AI attack resolves S00 victory before the enemy phase',async({page})=>{
  test.setTimeout(300_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&chrome=1&rngSeed=0&skipStory=1');
  await waitForNativeOpening(page);
  await page.evaluate(()=>{
    (window as any).nativePort.session.automationMode=true;
    (window as any).nativePort.renderer.autoAdvanceNativeBattleText=true;
  });
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    // Slot 20 is a native allied-pass actor in the fixed opening trace.
    // Slot 0 is the manually controlled principal, not an allied-pass actor.
    const ally=port.state.units.find((unit:any)=>unit.slot===20);
    const bao=port.state.units.find((unit:any)=>unit.unitId===146);
    const liang=port.state.units.find((unit:any)=>unit.unitId===147);
    if(!ally||!bao||!liang)throw new Error('Missing AI victory fixture unit');
    ally.hidden=false;bao.hidden=false;liang.hidden=false;
    // This case isolates the ordinary allied attack path. The enemy-phase
    // strategy selection has a separate browser coverage case.
    ally.mp=0;
    ally.acted=false;
    ally.hp=130;
    port.state.memory.writeU32(0x004b2c50+ally.slot*0x24+0x10,ally.hp);
    port.state.terrain.fill(0);
    port.state.occupancy.fill(0xff);
    ally.actorFlags=0;
    ally.x=9;ally.y=10;bao.x=9;bao.y=11;liang.x=12;liang.y=12;
    port.state.occupancy[ally.y*port.state.width+ally.x]=ally.slot;
    port.state.occupancy[bao.y*port.state.width+bao.x]=bao.slot;
    port.state.memory.writeU8(0x004b2c50+ally.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+ally.slot*0x24+0x0d,0);
    for(const unit of [ally,bao,liang]){
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+6,unit.x);
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+7,unit.y);
    }
    bao.hp=1;bao.statusFlags|=8;
    liang.hp=0;
    port.state.memory.writeU32(0x004b2c50+bao.slot*0x24+0x10,bao.hp);
    port.state.memory.writeU32(0x004b2c50+liang.slot*0x24+0x10,liang.hp);
    port.state.memory.writeU8(0x004b2c50+bao.slot*0x24+0x1e,bao.statusFlags);
    port.state.memory.writeU8(0x004b2c50+liang.slot*0x24+0x0c,3);
    for(const unit of port.state.units){
      if(unit.slot===ally.slot||unit.slot===bao.slot)continue;
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,3);
    }
    for(const unit of port.state.units){
      if(unit.side==='player')unit.acted=true;
    }
    (window as any).__dialogueTimer=setInterval(()=>{
      const choice=document.querySelector<HTMLButtonElement>(
        '#dialogue-choices button'
      );
      const canvas=document.querySelector<HTMLCanvasElement>('#battle');
      const state=port.renderer.nativeDialogueState();
      if(state?.choices&&choice)choice.click();
      else if(state&&canvas)canvas.dispatchEvent(
        new PointerEvent('pointerdown',{bubbles:true,button:0})
      );
      port.renderer.pendingBattleTextAdvance?.();
    },30);
  });
  await page.locator('#end-turn').click();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort?.renderer;
    if(renderer?.nativeSmallMapState?.().visible){
      renderer.setNativeSmallMapVisible(false);
    }
  });
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.battleEnded)),
      {timeout:180_000}
    ).toBe(true);
  }finally{
    await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  }
  expect(await page.evaluate(()=>({
    result:(window as any).nativePort.session.battleResult,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }))).toEqual({result:'victory',unsupported:[]});
  expect(errors).toEqual([]);
});

test('Cao Cao death executes the native defeat branch',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=0&chrome=1&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    (window as any).nativePort.session.automationMode=true;
    (window as any).nativePort.renderer.autoAdvanceNativeBattleText=true;
  });
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const leader=port.state.units.find((unit:any)=>unit.slot===0);
    leader.hp=99;
    port.state.memory.writeU32(0x004b2c50+leader.slot*0x24+0x10,0);
    (window as any).__dialogueTimer=setInterval(()=>{
      if(port.renderer.nativeSmallMapState().visible){
        port.renderer.setNativeSmallMapVisible(false);
      }
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
      (window as any).nativePort?.renderer?.pendingBattleTextAdvance?.();
    },30);
  });
  await page.locator('#end-turn').click();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort?.renderer;
    if(renderer?.nativeSmallMapState?.().visible){
      renderer.setNativeSmallMapVisible(false);
    }
  });
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.battleEnded)),
      {timeout:120_000}
    ).toBe(true);
  }finally{
    await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  }
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      result:port.session.battleResult,
      state:port.session.battleState,
      flag:port.session.scriptFlags[1],
      unsupported:port.session.lastUnsupported
    };
  });
  expect(result).toEqual({result:'defeat',state:3,flag:1,unsupported:[]});
  await expect(page.locator('#end-turn')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('browser save and load rewrite native S actors and round-trip E codec',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?scenario=0&chrome=1&skipStory=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    unit.hp=1;unit.mp=2;unit.x=0;unit.y=0;
    unit.nativeSaveStateByte=99;unit.hidden=true;
    (window as any).__saveStateByteCache=unit.nativeSaveStateByte;
    port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x10,77);
    port.state.memory.writeU32(0x004b2c50+unit.slot*0x24+0x14,13);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0c,2);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x20,1);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x06,10);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x07,6);
    port.state.memory.writeU8(characterAddress+0x15,88);
    port.state.memory.writeU8(characterAddress+0x21,33);
    port.state.memory.writeU8(characterAddress+0x2c,17);
    port.state.memory.writeU8(characterAddress+0x2d,42);
    port.state.memory.writeU8(characterAddress+0x2b,1);
    port.state.memory.writeU8(characterAddress+0x2e,3);
    port.state.memory.writeU8(characterAddress+0x2f,2);
    port.state.memory.writeU8(characterAddress+0x30,0);
    port.session.debugSetConsumableStock(87,7);
    port.session.applyNativeSettings({
      sound:false,music:true,movementSpeed:2,messageSpeed:0
    });
  });
  await page.locator('#save-battle').click();
  await expect(page.locator('#save-dialog')).toBeVisible();
  expect(await page.evaluate(async(nativeBase64:string)=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.saveDialogSelected=9;
    renderer.draw();
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const reference=document.createElement('canvas');
    reference.width=356;reference.height=200;
    const referenceContext=reference.getContext('2d')!;
    referenceContext.drawImage(nativeImage,0,0);
    const expected=referenceContext.getImageData(0,0,356,200).data;
    const client=renderer.canvas.getContext('2d').getImageData(
      Math.trunc((renderer.canvas.width-362)/2)+3,
      Math.trunc((renderer.canvas.height-229)/2)+29,
      356,200
    ).data;
    let differentPixels=0;
    for(let offset=0;offset<client.length;offset+=4){
      if(
        client[offset]!==expected[offset]
        ||client[offset+1]!==expected[offset+1]
        ||client[offset+2]!==expected[offset+2]
      )differentPixels++;
    }
    renderer.saveDialogSelected=0xffffffff;
    renderer.draw();
    return {differentPixels,width:356,height:200};
  },nativeSaveDialogEdgeClient)).toEqual({
    differentPixels:0,width:356,height:200
  });
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const metrics=port.renderer.nativeViewMetrics();
    const dialog=document.querySelector<HTMLElement>('#save-dialog')!
      .getBoundingClientRect();
    return port.renderer.nativeSaveDialogControlLayout()
      .filter((control:any)=>control.controlId===1487||control.controlId===2)
      .map((control:any)=>{
        const element=document.querySelector<HTMLElement>(
          `#save-dialog [data-native-control="${control.controlId}"]`
        )!.getBoundingClientRect();
        return {
          id:control.controlId,
          dx:element.left-dialog.left-control.left*metrics.rect.width/metrics.width,
          dy:element.top-dialog.top-control.top*metrics.rect.height/metrics.height
        };
      });
  })).toEqual([{id:2,dx:0,dy:0},{id:1487,dx:0,dy:0}]);
  expect(await page.locator('#save-dialog').boundingBox()).toMatchObject({
    width:362,height:229
  });
  const saveBounds=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSaveDialogBounds()
  );
  expect(saveBounds).toMatchObject({width:362,height:229,rowCount:10});
  expect(await page.evaluate(()=>{
    const controls=(window as any).nativePort.renderer
      .nativeSaveDialogControlLayout().filter((control:any)=>
        control.controlId===1487||control.controlId===2
      ).map((control:any)=>({
        id:control.controlId,left:control.left,top:control.top
      }));
    const row=document.querySelector<HTMLElement>(
      '#save-slot-list button'
    )!;
    return {controls,rowHeight:getComputedStyle(row).height};
  })).toEqual({
    controls:[
      {id:2,left:278,top:202},{id:1487,left:9,top:52}
    ],
    rowHeight:'14px'
  });
  expect(saveBounds.labels.slice(0,4)).toEqual([
    ' - \u988d\u5ddd\u4e4b\u6218 - (\u7b2c 2\u56de\u5408)',
    '\u5218\u5907\u5efa\u7acb\u7684\u56fd\u5bb6 - \u6210\u90fd\u5165\u4fb5\u6218 - (\u7b2c 1\u56de\u5408)',
    '\u590f\u4faf\u6e0a\u7684\u9057\u7269  \u6c49\u4e2d  \u66f9\u64cd\u519b\u4e3b\u8425',
    '\u6700\u540e\u7684\u6c34\u6218 - \u6fe1\u987b\u53e3\u4e4b\u6218 - \u6218\u6597\u7ed3\u675f'
  ]);
  const saveRowPixel=()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.saveDialogTemplates.get(338);
    const [windowWidth,windowHeight]=[362,229];
    const [borderX,borderY]=[3,29];
    const list=template.controls.find((control:any)=>control.id===1487)
      .nativeRectPixels;
    const originX=Math.trunc((renderer.canvas.width-windowWidth)/2);
    const originY=Math.trunc((renderer.canvas.height-windowHeight)/2);
    const x=originX+borderX+list[0]+list[2]-6;
    const y=originY+borderY+list[1]+1+8;
    return [...renderer.canvas.getContext('2d').getImageData(
      x,y,1,1
    ).data];
  });
  expect(await saveRowPixel()).toEqual([244,244,244,255]);
  const firstSaveSlot=page.locator(
    '#save-slot-list button[data-save-slot="0"]'
  );
  await firstSaveSlot.hover();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSaveDialogPointerState()
  )).toEqual({
    hover:0,selected:0xffffffff,buttonPressed:undefined
  });
  expect(await saveRowPixel()).toEqual([174,52,34,255]);
  await page.screenshot({path:'test-results/s00-save-dialog.png'});
  await page.locator('#save-dialog').screenshot({
    path:'test-results/s00-save-dialog-crop.png'
  });
  await page.mouse.move(0,0);
  expect(await saveRowPixel()).toEqual([244,244,244,255]);
  await expect(page.locator('#save-dialog-title')).toHaveText('保存进度');
  await expect(page.locator('#save-slot-list button')).toHaveCount(10);
  await firstSaveSlot.click();
  await expect(page.locator('#save-confirm')).toHaveCount(0);
  await expect(page.locator('#save-dialog')).toBeHidden();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toEqual({
    title:'\u4fdd\u5b58',
    message:'\u8fdb\u5ea6No. 1:  - \u988d\u5ddd\u4e4b\u6218 - (\u7b2c 2\u56de\u5408)\uff0c\n\u53ef\u4ee5\u4fdd\u5b58\u5417\uff1f',
    resourceId:340
  });
  await page.screenshot({path:'test-results/s00-save-confirm.png'});
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  const logicalSize=await page.evaluate(()=>({
    width:(window as any).nativePort.renderer.canvas.width,
    height:(window as any).nativePort.renderer.canvas.height
  }));
  const clickCanvas=async(x:number,y:number)=>{
    await page.mouse.click(
      canvasBox.x+x*canvasBox.width/logicalSize.width,
      canvasBox.y+y*canvasBox.height/logicalSize.height
    );
  };
  let confirmBounds=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmBounds()
  );
  const reject=confirmBounds.buttons.find((button:any)=>button.id===7);
  await clickCanvas(reject.x,reject.y);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toBeUndefined();
  await expect(page.locator('#save-dialog')).toBeVisible();
  expect(await page.evaluate(
    ()=>localStorage.getItem('native-port:Sv00')
  )).toBeNull();
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toBeUndefined();
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  confirmBounds=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmBounds()
  );
  const accept=confirmBounds.buttons.find((button:any)=>button.id===6);
  await clickCanvas(accept.x,accept.y);
  await expect(page.locator('#details')).toContainText('保存完成');
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    unit.hp=1;unit.mp=1;unit.x=1;unit.y=1;
    port.state.memory.writeU8(characterAddress+0x15,1);
    port.state.memory.writeU8(characterAddress+0x21,1);
    port.state.memory.writeU8(characterAddress+0x2c,1);
    port.state.memory.writeU8(characterAddress+0x2d,1);
    port.session.debugSetConsumableStock(87,0);
  });
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toMatchObject({
    title:'\u786e\u8ba4',message:'\u4fdd\u5b58\u5b8c\u6bd5\u3002',resourceId:339
  });
  await page.screenshot({path:'test-results/s00-save-notice.png'});
  expect(await page.evaluate(async(nativeBase64:string)=>{
    const renderer=(window as any).nativePort.renderer;
    const layout=renderer.nativeConfirmLayout();
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=layout.clientWidth;
    nativeCanvas.height=layout.clientHeight;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(nativeImage,0,0);
    const expected=nativeContext.getImageData(
      0,0,layout.clientWidth,layout.clientHeight
    ).data;
    const actual=renderer.canvas.getContext('2d').getImageData(
      layout.originX+layout.borderX,
      layout.originY+layout.borderY,
      layout.clientWidth,layout.clientHeight
    ).data;
    let differentPixels=0;
    for(let index=0;index<actual.length;index+=4){
      if(
        actual[index]!==expected[index]
        ||actual[index+1]!==expected[index+1]
        ||actual[index+2]!==expected[index+2]
        ||actual[index+3]!==expected[index+3]
      )differentPixels++;
    }
    return {
      differentPixels,width:layout.clientWidth,height:layout.clientHeight
    };
  },nativeSaveNoticeClient)).toEqual({
    differentPixels:0,width:119,height:86
  });
  // 0x41B16A leaves the resource-338 list behind the resource-339 notice
  // until the player acknowledges DAT_0048B5F4.
  await expect(page.locator('#save-dialog')).toBeHidden();
  let noticeBounds=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmBounds()
  );
  const noticeAccept=noticeBounds.buttons[0];
  await clickCanvas(noticeAccept.x,noticeAccept.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toBeUndefined();
  await page.locator('#load-battle').click();
  await expect(page.locator('#save-dialog-title')).toHaveText('读取进度');
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  const loadConfirm=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  );
  expect(loadConfirm).toMatchObject({
    title:'\u8bfb\u53d6',
    resourceId:340
  });
  expect(loadConfirm.message).toContain('\u988d\u5ddd\u4e4b\u6218');
  confirmBounds=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmBounds()
  );
  const loadAccept=confirmBounds.buttons.find((button:any)=>button.id===6);
  await clickCanvas(loadAccept.x,loadAccept.y);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return port.state.units.find((row:any)=>row.slot===0).hp;
  }),{timeout:10_000}).toBe(77);
  await expect.poll(()=>page.evaluate(()=>Object.keys(
    (window as any).nativePort.session.scenarioLookup??{}
  ).length),{timeout:10_000}).toBe(2);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    const bundle=JSON.parse(localStorage.getItem('native-port:Sv00')!);
    const sBytes=Uint8Array.from(atob(bundle.s),char=>char.charCodeAt(0));
    const sActor=port.saveTools.readNativeBattleStatePartition(sBytes).actors[0];
    return {
      hp:unit.hp,mp:unit.mp,x:unit.x,y:unit.y,
      state:(window as any).__saveStateByteCache,
      actorMemory:{
        hp:port.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x10),
        mp:port.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x14),
        x:port.state.memory.readU8(0x004b2c50+unit.slot*0x24+6),
        y:port.state.memory.readU8(0x004b2c50+unit.slot*0x24+7),
        status:port.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c)
      },
      stock87:port.session.consumableStockCount(87),
      settings:port.session.nativeSettings(),
      character:{
        stat:port.state.memory.readU8(characterAddress+0x15),
        rank:port.state.memory.readU8(characterAddress+0x21),
        level:port.state.memory.readU8(characterAddress+0x2c),
        experience:port.state.memory.readU8(characterAddress+0x2d),
        modelLevel:unit.nativeLevel,
        modelClass:unit.classId,
        equipment:unit.equipmentSlots[0]
      },
      sActor:{
        hp:sActor.hp,mp:sActor.mp,x:sActor.x,y:sActor.y,state:sActor.stateByte,
        occupancy:port.saveTools.readNativeBattleStatePartition(sBytes)
          .occupancy[6*port.state.width+10]
      },
      lengths:[atob(bundle.s).length,atob(bundle.d).length,atob(bundle.e).length]
    };
  });
  expect(result).toEqual({
    hp:77,mp:13,x:10,y:6,state:99,stock87:7,
    actorMemory:{hp:77,mp:13,x:10,y:6,status:2},
    settings:{sound:false,music:true,movementSpeed:2,messageSpeed:0},
    character:{stat:88,rank:33,level:17,experience:42,modelLevel:17,
      modelClass:1,equipment:{slot:0,itemId:3,byte1:2,byte2:0}},
    sActor:{hp:77,mp:13,x:10,y:6,state:2,occupancy:0},lengths:[5891,21724,10330]
  });
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      scenarioRecords:port.state.nativeScenarioRecords?.length??0,
      scenarioLookup:Object.keys(port.session.scenarioLookup??{}).length
    };
  })).toEqual({scenarioRecords:115,scenarioLookup:2});
});

test('host viewport never scrolls vertically while game surfaces scroll internally',async({page})=>{
  await page.setViewportSize({width:1000,height:560});
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  expect(await page.evaluate(()=>({
    htmlOverflow:getComputedStyle(document.documentElement).overflowY,
    bodyOverflow:getComputedStyle(document.body).overflowY,
    overscroll:getComputedStyle(document.body).overscrollBehaviorY
  }))).toEqual({
    htmlOverflow:'hidden',bodyOverflow:'hidden',overscroll:'none'
  });
  await page.mouse.wheel(0,240);
  expect(await page.evaluate(()=>({
    scrollY:window.scrollY,
    documentScrollTop:document.documentElement.scrollTop,
    bodyScrollTop:document.body.scrollTop
  }))).toEqual({scrollY:0,documentScrollTop:0,bodyScrollTop:0});
});

test('all native cursor modes reach the visible host cursor and reset',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.state));
  await page.bringToFront();
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const frame=document.querySelector<HTMLElement>('.native-window-frame')!;
    const modes=Array.from({length:24},(_,mode)=>{
      renderer.setNativeCursorMode(mode);
      return{
        mode,kind:frame.dataset.nativeCursor,
        css:frame.style.getPropertyValue('--native-cursor')
      };
    });
    renderer.setNativeCursorMode(12);
    return{
      modes,
      reset:{
        kind:frame.dataset.nativeCursor,
        css:frame.style.getPropertyValue('--native-cursor')
      }
    };
  });
  expect(result.modes.slice(0,12).map((row:any)=>row.kind))
    .toEqual(Array.from({length:12},()=> 'custom'));
  expect(result.modes.slice(0,12).map((row:any)=>
    row.css.replaceAll(String.fromCharCode(34),'')
  )).toEqual([
    'url(/assets/native-cursors/cursor-007b.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-007f.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0079.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0078.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-007a.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0075.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0076.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0074.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0073.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-0077.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-007d.png) 0 0, auto',
    'url(/assets/native-cursors/cursor-007e.png) 0 0, auto'
  ]);
  expect(result.modes.slice(12).map((row:any)=>row.kind))
    .toEqual(Array.from({length:12},()=> 'system'));
  expect(result.modes.slice(12).map((row:any)=>row.css)).toEqual([
    'default','text','wait','crosshair','n-resize','nwse-resize',
    'nesw-resize','ew-resize','ns-resize','move','not-allowed','progress'
  ]);
  expect(result.reset).toEqual({kind:'system',css:'default'});
});

test('production load executes the native 0x42B95E startup transaction',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await page.waitForFunction(()=>{
    const trace=(window as any).nativePort?.renderer
      ?.nativeBattleStartupState?.();
    return trace?.completed===true;
  });
  const result=await page.evaluate(()=>{
    const trace=(window as any).nativePort.renderer.nativeBattleStartupState();
    const bytes=Uint8Array.from(trace.cursorBytes);
    const view=new DataView(bytes.buffer);
    return {
      calls:trace.calls,
      screen:trace.screen,
      cursorMode:trace.cursorMode,
      cursorClient:[view.getInt32(0x18,true),view.getInt32(0x1c,true)],
      blits:trace.presentationBlits,
      nested:trace.nestedHostCalls,
      drawSuppressionMaximum:trace.drawSuppressionMaximum,
      drawSuppressionDepth:trace.drawSuppressionDepth,
      error:trace.error
    };
  });
  expect(result.error).toBeUndefined();
  expect(result.calls.map((call:any)=>call.address)).toEqual([
    '4759bc','40be00','47ec82','47b4f7','48044d','42c89c',
    '42bac8','41e050','41e68f','42ba29','42c858',
    '42b81b','42bc2b','47fb05','475967','4759bc','42bf54',
    '42bc5f','42bf1e','42bd60'
  ]);
  expect(result.calls[1].arguments).toEqual([0x004ac63c,0]);
  expect(result.calls[2].arguments).toEqual([
    result.screen[0],result.screen[1]-0x28,1
  ]);
  expect(result.cursorMode).toBe(0x0c);
  expect(result.cursorClient).toEqual([320,240]);
  expect(result.blits).toEqual([
    {x:0,y:0,width:640,height:480},
    {x:0,y:40,width:640,height:400},
    {x:188,y:340,width:64,height:64},
    {x:288,y:340,width:64,height:64},
    {x:388,y:340,width:64,height:64}
  ]);
  expect(result.nested).toEqual(expect.arrayContaining([
    '47f975','4032b0','403320','418f5c','419184','41fb35',
    '41fc89','47e09b'
  ]));
  expect(result.drawSuppressionMaximum).toBeGreaterThan(0);
  expect(result.drawSuppressionDepth).toBe(0);
});

test('native startup video and chapter LOGO preserve native sequence and pixels',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/');
  await page.waitForFunction(()=>{
    const renderer=(window as any).nativePort?.renderer;
    const state=renderer?.nativeStartupPresentationState?.();
    // The startup transaction keeps the chapter LOGO surface underneath the
    // application menu. Wait for the menu transaction to finish before hiding
    // it, otherwise its later asynchronous open can overwrite this comparison.
    return state?.still?.some((blit:any)=>blit.source==='logo0')
      &&renderer?.nativeMainMenuState?.().visible;
  },undefined,{timeout:40_000});
  const result=await page.evaluate(async(nativeBase64:string)=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    renderer.hideNativeMainMenu();
    renderer.refresh();
    await new Promise<void>(resolve=>requestAnimationFrame(()=>
      requestAnimationFrame(()=>resolve())
    ));
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const data=canvas.getContext('2d')!
      .getImageData(0,40,640,400).data;
    let hash=2166136261;
    for(let index=0;index<data.length;index++){
      if((index&3)===3)continue;
      hash=Math.imul(hash^data[index]!,16777619)>>>0;
    }
    const actual=canvas.getContext('2d')!.getImageData(0,0,640,440).data;
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=640;nativeCanvas.height=440;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(nativeImage,0,0);
    const expected=nativeContext.getImageData(0,0,640,440).data;
    let differentPixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(
        actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2]
      )differentPixels++;
    }
    const trace=renderer.nativeBattleStartupState();
    return{
      hash:`0x${hash.toString(16)}`,
      client:[canvas.width,canvas.height],
      differentPixels,
      presentation:renderer.nativeStartupPresentationState(),
      requests:trace.presentationRequests
    };
  },nativeStartupClient);
  expect(result.hash).toBe('0x55b21135');
  expect(result.client).toEqual([640,440]);
  expect(result.differentPixels).toBe(0);
  expect(result.presentation).toMatchObject({
    visible:true,video:false,
    still:[
      {source:'logo0',x:0,y:40,width:640,height:400},
      {source:'logo1',x:188,y:340,width:64,height:64},
      {source:'logo2',x:288,y:340,width:64,height:64},
      {source:'logo3',x:388,y:340,width:64,height:64}
    ]
  });
  expect(result.requests).toEqual([
    {kind:'video',mode:3,arguments:[3,0,0,0,20]},
    {kind:'fade',direction:'clear'},
    {kind:'blit',source:'logo12',x:0,y:0,width:640,height:480},
    {kind:'fade',direction:'in'},
    {kind:'delay',milliseconds:3000},
    {kind:'fade',direction:'out'},
    {kind:'video',mode:0,arguments:[0,0,1,0,0]},
    {kind:'fade',direction:'clear'},
    {kind:'blit',source:'logo0',x:0,y:40,width:640,height:400},
    {kind:'blit',source:'logo1',x:188,y:340,width:64,height:64},
    {kind:'blit',source:'logo2',x:288,y:340,width:64,height:64},
    {kind:'blit',source:'logo3',x:388,y:340,width:64,height:64},
    {kind:'fade',direction:'in'}
  ]);
});

test('native video input stops a skippable startup AVI',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.renderer
      ?.nativeStartupPresentationState?.().video
  ),undefined,{timeout:30_000});
  await page.locator('#battle').click({position:{x:8,y:8}});
  await page.waitForTimeout(200);
  expect(await page.evaluate(()=>({
    video:Boolean((window as any).nativePort.renderer
      .nativeStartupPresentationState().video),
    skipped:(window as any).nativePort.renderer
      .nativeStartupPresentationState().videoSkip?.skipped
  }))).toEqual({video:true,skipped:false});
  await page.locator('#battle').click({position:{x:320,y:220}});
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort?.renderer
      ?.nativeStartupPresentationState?.().videoSkip
  ),{timeout:10_000}).toMatchObject({
    mode:3,skipEnabled:true,skipped:true
  });
});

test('non-skippable AVI owns input and restores audio on browser gesture',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    (window as any).__nativeUserActivation=false;
    Object.defineProperty(navigator,'userActivation',{
      configurable:true,
      get:()=>({hasBeenActive:(window as any).__nativeUserActivation})
    });
    const originalPlay=HTMLMediaElement.prototype.play;
    let playCalls=0;
    HTMLMediaElement.prototype.play=function(){
      playCalls++;
      if(playCalls===1){
        return Promise.reject(new DOMException(
          'Autoplay policy blocked audible media','NotAllowedError'
        ));
      }
      return originalPlay.call(this);
    };
    const renderer=(window as any).nativePort.renderer;
    renderer.nativeMediaPresentationEnabled=true;
    void renderer.playNativeMedia(1,[1,0,0,0,0]);
  });
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer
      .nativeStartupPresentationState().video
  )),{timeout:15_000}).toBe(true);
  expect(await page.evaluate(()=>({
    muted:(window as any).nativePort.renderer
      .nativeStartupPresentationState().audioMuted
  }))).toEqual({muted:true});
  await page.evaluate(()=>{(window as any).__nativeUserActivation=true;});
  await page.locator('#battle').click({position:{x:320,y:220}});
  await expect.poll(()=>page.evaluate(()=>({
    muted:(window as any).nativePort.renderer
      .nativeStartupPresentationState().audioMuted,
    video:Boolean((window as any).nativePort.renderer
      .nativeStartupPresentationState().video)
  })),{timeout:5_000}).toEqual({muted:false,video:true});
});

test('scene option teardown routes native END.AVI through the media host',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const applied=await port.session.applyNativeSceneOption(2);
    return{
      applied,
      trace:port.session.nativeSceneOptionState()
    };
  });
  expect(result).toEqual({
    applied:true,
    trace:{
      value:2,mediaModes:[2],
      rendererMedia:{
        mode:2,started:false,audioMuted:true,
        arguments:[2,0,0,0,0],skipEnabled:false,skipped:false
      }
    }
  });
});

test('opcode 34 UI teardown routes native OPEN.AVI through the media host',async({page})=>{
  await page.goto('/?arena=1&skipStory=1&debug=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    await port.session.applyNativeUiParameter(1);
    return{
      value:port.session.nativeUiParameter,
      trace:port.session.nativeUiParameterState()
    };
  });
  expect(result).toEqual({
    value:1,
    trace:{
      value:1,mediaModes:[1],
      rendererMedia:{
        mode:1,started:false,audioMuted:true,
        arguments:[1,0,0,0,0],skipEnabled:false,skipped:false
      }
    }
  });
});

