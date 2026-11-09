import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const nativeThirdWave=readFileSync(
  'analysis/logo12-decoded.png'
).toString('base64');
const nativeGameOver=readFileSync(
  'analysis/logo7-decoded.png'
).toString('base64');
const nativeExit=readFileSync(
  'analysis/logo6-decoded.png'
).toString('base64');

test('parameterless startup ignores persisted debug chrome',async({page})=>{
  test.setTimeout(90_000);
  await page.addInitScript(()=>{
    localStorage.setItem('native-port:debug:enabled','1');
  });
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded',timeout:90_000});
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const inspector=document.querySelector<HTMLElement>('#inspector');
    return {
      ready:Boolean(port),
      debugEnabled:port?.debug?.enabled,
      inspectorHidden:inspector?.hidden,
      debugChrome:document.body.classList.contains('debug-chrome')
    };
  }),{timeout:60_000}).toEqual({
    ready:true,debugEnabled:false,inspectorHidden:true,debugChrome:false
  });
});

test('pointer audio unlock runs before native propagation is stopped',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded',timeout:90_000});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.audio
  )),{timeout:60_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    let resumes=0;
    const original=port.audio.resume.bind(port.audio);
    port.audio.resume=()=>{resumes++;};
    window.addEventListener(
      'pointerdown',event=>event.stopImmediatePropagation(),
      {capture:true,once:true}
    );
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    canvas.dispatchEvent(new PointerEvent('pointerdown',{
      bubbles:true,cancelable:true,button:0
    }));
    port.audio.resume=original;
    return resumes;
  })).toBe(1);
});

test('clean startup reveals only after the native startup surface paints',async({page})=>{
  test.setTimeout(45_000);
  await page.route('**/src/app/main.ts*',async route=>{
    await new Promise(resolve=>setTimeout(resolve,350));
    await route.continue();
  });
  await page.goto('/',{waitUntil:'commit'});
  await expect(page.locator('html')).toHaveClass(/native-booting/);
  expect(await page.evaluate(()=>getComputedStyle(document.body).visibility))
    .toBe('hidden');
  await expect(page.locator('html')).not.toHaveClass(/native-booting/,
    {timeout:30_000});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeStartupVideoFrame
  )),{timeout:5_000}).toBe(true);
  const firstVideo=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const frame=renderer.nativeStartupVideoFrame;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return{
      width:frame.width,height:frame.height,
      left:Math.trunc((canvas.width-frame.width)/2),
      top:Math.trunc((canvas.height-frame.height)/2),
      canvas:[canvas.width,canvas.height],
      muted:frame.video.muted,
      audioTracks:frame.video.captureStream().getAudioTracks().length
    };
  });
  expect(firstVideo).toEqual({
    width:512,height:384,left:64,top:28,canvas:[640,440],
    muted:false,audioTracks:1
  });
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeMainMenuState().visible)).toBe(false);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleStartupState().presentationRequests.map((request:any)=>{
      if(request.kind==='video')return `video:${request.mode}`;
      if(request.kind==='blit')return `blit:${request.source}`;
      if(request.kind==='fade')return `fade:${request.direction}`;
      return `delay:${request.milliseconds}`;
    }))).toEqual([
      'video:3','fade:clear','blit:logo12','fade:in','delay:3000',
      'fade:out','video:0','fade:clear','blit:logo0','blit:logo1',
      'blit:logo2','blit:logo3','fade:in'
    ]);
  // PRESS.AVI is followed by static LOGO.E5 entry 12 (第三波), not a
  // second video and not the main menu.
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const presentation=renderer.nativeStartupPresentationState();
    return{
      video:presentation.video,
      still:presentation.still,
      menuVisible:renderer.nativeMainMenuState().visible
    };
  }),{timeout:20_000}).toEqual({
    video:false,
    still:[{source:'logo12',x:0,y:0,width:640,height:480}],
    menuVisible:false
  });
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort.renderer.nativeStartupVideoFrame
      ?.video.currentSrc.includes('/Logo.webm'))
  ),{timeout:20_000}).toBe(true);
  const logoVideo=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const frame=renderer.nativeStartupVideoFrame;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return{
      width:frame.width,height:frame.height,
      left:Math.trunc((canvas.width-frame.width)/2),
      top:Math.trunc((canvas.height-frame.height)/2),
      menuVisible:renderer.nativeMainMenuState().visible,
      muted:frame.video.muted,
      audioTracks:frame.video.captureStream().getAudioTracks().length
    };
  });
  expect(logoVideo).toEqual({
    width:320,height:240,left:160,top:100,menuVisible:false,
    muted:false,audioTracks:1
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeMainMenuState().visible),{timeout:20_000}).toBe(true);
  expect(await page.evaluate(()=>{
    const state=(window as any).nativePort.renderer
      .nativeStartupPresentationState();
    return{paletteLevel:state.paletteLevel,fades:state.fades};
  })).toEqual({
    paletteLevel:10,
    fades:[
      {direction:'clear',levels:[0]},
      {direction:'in',levels:[0,1,2,3,4,5,6,7,8,9]},
      {direction:'out',levels:[10,9,8,7,6,5,4,3,2,1,0]},
      {direction:'clear',levels:[0]},
      {direction:'in',levels:[0,1,2,3,4,5,6,7,8,9]}
    ]
  });
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const raw=renderer.nativeBattleLogoIndexedImages.get('logo0').palette;
    const sample=Array.from({length:236},(_,offset)=>offset+10).find(index=>
      (raw[index*3]??0)!==0||(raw[index*3+1]??0)!==0
      ||(raw[index*3+2]??0)!==0
    )!;
    const shaded=raw.slice();
    for(let index=10;index<0xf6;index++){
      for(let channel=0;channel<3;channel++){
        const offset=index*3+channel;
        shaded[offset]=Math.trunc(raw[offset]*50/100);
      }
    }
    const display=renderer.nativeLogoDisplayPalette(shaded);
    const sourceOffset=sample*3;
    const expected=Array.from({length:3},(_,channel)=>Math.trunc(
      raw[Math.trunc(sourceOffset/3)*3+[1,2,0][channel]!]*50/100
    )*0x10);
    const actual=Array.from(display.subarray(sourceOffset,sourceOffset+3));
    return{
      rawIsFourBit:Math.max(...raw.subarray(30,0x2e2))<=15,
      matches:actual.every((value,index)=>value===expected[index])
    };
  })).toEqual({rawIsFourBit:true,matches:true});
  await expect.poll(()=>page.evaluate(()=>{
    const music=(window as any).nativePort.audio.music as HTMLAudioElement|undefined;
    return music?.dataset.track;
  })).toBe('18');
  expect(await page.evaluate(()=>{
    const music=(window as any).nativePort.audio.music as HTMLAudioElement;
    return music.paused;
  })).toBe(false);
  expect(await page.evaluate(()=>
    [...document.querySelectorAll<HTMLElement>(
      '.native-window-titlebar,.native-window-titlebar *'
    )].every(element=>getComputedStyle(element).userSelect==='none')
    &&document.querySelector<HTMLImageElement>('.native-window-icon')!
      .draggable===false
  )).toBe(true);
  const titlebarBox=(await page.locator('.native-window-titlebar').boundingBox())!;
  await page.mouse.move(titlebarBox.x+2,titlebarBox.y+titlebarBox.height/2);
  await page.mouse.down();
  await page.mouse.move(
    titlebarBox.x+Math.min(260,titlebarBox.width-80),
    titlebarBox.y+titlebarBox.height/2,
    {steps:8}
  );
  await page.mouse.up();
  expect(await page.evaluate(()=>{
    const selection=window.getSelection();
    return{
      collapsed:selection?.isCollapsed??true,
      text:selection?.toString()??'',
      activeTag:document.activeElement?.tagName??''
    };
  })).toEqual({collapsed:true,text:'',activeTag:'BODY'});
  expect(await page.evaluate(()=>
    [...document.querySelectorAll<HTMLElement>(
      '.native-window-titlebar,.native-window-titlebar *,'+
      '.native-menu-bar,.native-menu-bar *,'+
      '.native-small-map-caption,.native-small-map-caption *'
    )].every(element=>getComputedStyle(element).userSelect==='none')
  )).toBe(true);
  const menubarBox=(await page.locator('.native-menu-bar').boundingBox())!;
  await page.evaluate(()=>window.getSelection()?.removeAllRanges());
  await page.mouse.move(menubarBox.x+2,menubarBox.y+menubarBox.height/2);
  await page.mouse.down();
  await page.mouse.move(menubarBox.x+Math.min(160,menubarBox.width-2),
    menubarBox.y+menubarBox.height/2,{steps:8});
  await page.mouse.up();
  expect(await page.evaluate(()=>{
    const selection=window.getSelection();
    return{text:selection?.toString()??'',collapsed:selection?.isCollapsed??true};
  })).toEqual({text:'',collapsed:true});
  const minimapCaptionBox=await page.evaluate(()=>{
    (window as any).nativePort.renderer.setNativeSmallMapVisible(true);
    const windowElement=document.querySelector<HTMLElement>(
      '#native-small-map-window'
    )!;
    windowElement.hidden=false;
    windowElement.style.left='0';
    windowElement.style.top='0';
    const caption=document.querySelector<HTMLElement>(
      '.native-small-map-caption'
    )!;
    const rect=caption.getBoundingClientRect();
    return{x:rect.x,y:rect.y,width:rect.width,height:rect.height};
  });
  expect(await page.locator('.native-small-map-icon').evaluate(element=>(
    element as HTMLImageElement
  ).draggable)).toBe(false);
  expect(await page.locator('.native-small-map-caption>span').evaluate(element=>
    getComputedStyle(element).pointerEvents
  )).toBe('none');
  await page.evaluate(()=>window.getSelection()?.removeAllRanges());
  await page.mouse.move(minimapCaptionBox.x+2,
    minimapCaptionBox.y+minimapCaptionBox.height/2);
  await page.mouse.down();
  await page.mouse.move(minimapCaptionBox.x+Math.min(
    90,minimapCaptionBox.width-2
  ),minimapCaptionBox.y+minimapCaptionBox.height/2,{steps:8});
  await page.mouse.up();
  expect(await page.evaluate(()=>{
    const selection=window.getSelection();
    return{text:selection?.toString()??'',collapsed:selection?.isCollapsed??true};
  })).toEqual({text:'',collapsed:true});
  await page.evaluate(()=>{
    (window as any).nativePort.renderer.setNativeSmallMapVisible(true);
    const windowElement=document.querySelector<HTMLElement>(
      '#native-small-map-window'
    )!;
    windowElement.hidden=false;
    windowElement.style.left='0';
    windowElement.style.top='0';
  });
  const minimapClose=page.locator('.native-small-map-caption button');
  const minimapCloseBox=(await minimapClose.boundingBox())!;
  await page.mouse.move(minimapCloseBox.x+minimapCloseBox.width/2,
    minimapCloseBox.y+minimapCloseBox.height/2);
  expect(await minimapClose.evaluate(element=>
    getComputedStyle(element).backgroundColor
  )).toBe('rgb(229, 229, 229)');
  const minimize=page.locator('.native-window-controls button').first();
  const minimizeBox=(await minimize.boundingBox())!;
  await page.mouse.move(
    minimizeBox.x+minimizeBox.width/2,
    minimizeBox.y+minimizeBox.height/2
  );
  expect(await minimize.evaluate(element=>
    getComputedStyle(element).backgroundColor
  )).toBe('rgb(229, 229, 229)');
  await expect(page.locator('.native-window-frame')).toBeVisible();
  await expect(page.locator('#inspector')).toBeHidden();
  await expect(page.locator('#debug-tools')).toBeHidden();
});

test('third-wave static frame retains the native Logo.e5 pixels and colors',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeBattleLogoImages?.has('logo12')
  )),{timeout:40_000}).toBe(true);
  const result=await page.evaluate(async(nativeBase64:string)=>{
    const renderer=(window as any).nativePort.renderer;
    const webImage=renderer.nativeBattleLogoImages.get('logo12');
    const webCanvas=document.createElement('canvas');
    webCanvas.width=640;
    webCanvas.height=480;
    const webContext=webCanvas.getContext('2d')!;
    webContext.drawImage(webImage,0,0);
    const actual=webContext.getImageData(0,0,640,480).data;

    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=640;
    nativeCanvas.height=480;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(nativeImage,0,0);
    const expected=nativeContext.getImageData(0,0,640,480).data;
    let differentPixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(
        actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2]
      )differentPixels++;
    }
    return{
      size:[webImage.width,webImage.height],differentPixels,
      sequence:(window as any).nativePort.renderer
        .nativeBattleStartupState().presentationRequests.filter(
          (request:any)=>request.kind==='blit'
        )
    };
  },nativeThirdWave);
  expect(result.size).toEqual([640,480]);
  expect(result.differentPixels).toBe(0);
  expect(result.sequence).toContainEqual(
    {kind:'blit',source:'logo12',x:0,y:0,width:640,height:480}
  );
});

test('third-wave display surface equals the native indexed frame',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/');
  await page.waitForFunction(()=>{
    const renderer=(window as any).nativePort?.renderer;
    const presentation=renderer?.nativeStartupPresentationState?.();
    return presentation?.paletteLevel===10
      &&presentation.still?.some((blit:any)=>blit.source==='logo12');
  },undefined,{timeout:40_000});
  const result=await page.evaluate(async(nativeBase64:string)=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const actual=canvas.getContext('2d')!.getImageData(0,0,640,440).data;
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=640;
    nativeCanvas.height=480;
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
    return{differentPixels};
  },nativeThirdWave);
  expect(result.differentPixels).toBe(0);
});

test('mute query hard-mutes startup video and blocks gesture unmute',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/?mute=1');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.renderer
      ?.nativeStartupPresentationState?.().video
  ),undefined,{timeout:30_000});
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const frame=renderer.nativeStartupVideoFrame;
    return{
      muted:frame.video.muted,
      audioMuted:renderer.nativeStartupPresentationState().audioMuted
    };
  })).toEqual({muted:true,audioMuted:true});
  await page.locator('#battle').click({position:{x:320,y:220}});
  await expect.poll(()=>page.evaluate(()=>({
    audioMuted:(window as any).nativePort.renderer
      .nativeStartupPresentationState().audioMuted,
    skip:(window as any).nativePort.renderer
      .nativeStartupPresentationState().videoSkip
  })),{timeout:10_000}).toMatchObject({
    audioMuted:true,
    skip:{mode:3,skipEnabled:true,skipped:true}
  });
});

test('startup LOGO ignores clicks because its native pacing gate is zero',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/');
  await page.waitForFunction(()=>{
    const renderer=(window as any).nativePort?.renderer;
    return Boolean(renderer?.nativeStartupVideoFrame?.video.currentSrc
      .includes('/Logo.webm'));
  },undefined,{timeout:45_000});
  expect(await page.evaluate(()=>({
    video:Boolean((window as any).nativePort.renderer
      .nativeStartupPresentationState().video),
    skipEnabled:(window as any).nativePort.renderer
      .nativeStartupPresentationState().videoSkip?.skipEnabled
  }))).toEqual({video:true,skipEnabled:false});
  await page.locator('#battle').click({position:{x:320,y:220}});
  await page.waitForTimeout(250);
  expect(await page.evaluate(()=>({
    video:Boolean((window as any).nativePort.renderer
      .nativeStartupPresentationState().video),
    skipped:(window as any).nativePort.renderer
      .nativeStartupPresentationState().videoSkip?.skipped
  }))).toEqual({video:true,skipped:false});
});

test('post-battle GAME OVER uses native LOGO entry 7 and retry prompt',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.renderer
  ),undefined,{timeout:30_000});
  await page.evaluate(async()=>{
    await (window as any).nativePort.renderer
      .showNativeBattleGameOverPrompt(()=>{},()=>{});
  });
  const result=await page.evaluate(async(nativeBase64:string)=>{
    const renderer=(window as any).nativePort.renderer;
    const image=renderer.nativeBattleLogoImages.get('logo7') as HTMLCanvasElement;
    const actual=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!.getImageData(0,0x28,640,400).data;
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=640;nativeCanvas.height=400;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(nativeImage,0,0);
    const expected=nativeContext.getImageData(0,0,640,400).data;
    let differentPixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2])differentPixels++;
    }
    return{
      size:[image.width,image.height],differentPixels,
      state:renderer.nativeBattleGameOverState()
    };
  },nativeGameOver);
  expect(result.size).toEqual([640,400]);
  expect(result.differentPixels).toBe(0);
  expect(result.state).toMatchObject({
    visible:true,promptScheduled:true,confirm:undefined
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleGameOverState())).toMatchObject({
      visible:true,promptScheduled:false,
      confirm:{message:'\u518d\u73a9\u4e00\u6b21\u5417\uff1f',resourceId:340}
    });
  const trace=await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleGameOverState().trace);
  expect(trace.calls.slice(0,6)).toEqual([
    '4032b0','418d60','42c410','474619','474652','47467a'
  ]);
  expect(trace.calls).toContain('41fb35');
  expect(trace.calls).toContain('42f699');
  expect(trace.calls).not.toContain('4032d0');
});

test('retry acceptance clears GAME OVER and presents the chapter logo frame',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.renderer),
    undefined,{timeout:30_000});
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.hideNativeStartupPresentation();
    port.renderer.hideNativeMainMenu();
    port.renderer.nativeStartupPresentationEnabled=false;
    port.session.nativeBattleTerminalHandler();
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleGameOverState().confirm?.message),{timeout:8_000})
    .toBe('\u518d\u73a9\u4e00\u6b21\u5417\uff1f');
  // Confirm-button hit geometry is covered by the existing native dialog
  // pointer tests; this case isolates the post-battle accept transition.
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const accept=renderer.confirmView.onAccept;
    renderer.hideNativeConfirm();
    accept();
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeMainMenuState().visible)).toBe(true);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleGameOverState())).toMatchObject({
      visible:false,promptScheduled:false,confirm:undefined,
      trace:{result:1}
    });
  const trace=await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleGameOverState().trace);
  const cleanupStart=trace.calls.lastIndexOf('41e5c2');
  expect(cleanupStart).toBeGreaterThanOrEqual(0);
  expect(trace.calls.slice(cleanupStart,cleanupStart+3)).toEqual([
    '41e5c2','41e68f','4032d0'
  ]);
  expect(trace.calls.slice(-3)).toEqual(['42c858','4759bc','42bd60']);
  expect(trace.chapterCalls).toContain('47e09b');
  expect((await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeStartupPresentationState().still)).map((entry:any)=>[
      entry.source,entry.x,entry.y,entry.width,entry.height
    ])).toEqual([
      ['logo0',0,40,640,400],
      ['logo1',188,340,64,64],
      ['logo2',288,340,64,64],
      ['logo3',388,340,64,64]
    ]);
});

test('rejected retry presents the native KOEI exit surface before teardown',async({page})=>{
  test.setTimeout(45_000);
  await page.goto('/');
  await page.waitForFunction(()=>Boolean((window as any).nativePort?.renderer),
    undefined,{timeout:30_000});
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.hideNativeStartupPresentation();
    port.renderer.hideNativeMainMenu();
    port.renderer.nativeStartupPresentationEnabled=false;
    port.session.nativeBattleTerminalHandler();
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleGameOverState().confirm?.message),{timeout:8_000})
    .toBe('\u518d\u73a9\u4e00\u6b21\u5417\uff1f');
  await page.evaluate(()=>{
    (window as any).nativeCloseCalled=false;
    window.close=()=>{(window as any).nativeCloseCalled=true;};
    const renderer=(window as any).nativePort.renderer;
    const cancel=renderer.confirmView.onCancel;
    renderer.hideNativeConfirm();
    cancel();
  });
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleExitState().visible)).toBe(true);
  await expect.poll(()=>page.evaluate(()=>(window as any).nativeCloseCalled),
    {timeout:12_000}).toBe(true);
  const result=await page.evaluate(async(nativeBase64:string)=>{
    const renderer=(window as any).nativePort.renderer;
    const image=renderer.nativeBattleLogoImages.get('logo6') as HTMLCanvasElement;
    const actual=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!.getImageData(0,0x28,640,400).data;
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=640;nativeCanvas.height=400;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(nativeImage,0,0);
    const expected=nativeContext.getImageData(0,0,640,400).data;
    let differentPixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2])differentPixels++;
    }
    return{
      size:[image.width,image.height],differentPixels,
      gameOver:renderer.nativeBattleGameOverState(),
      exit:renderer.nativeBattleExitState(),
      mainMenu:renderer.nativeMainMenuState().visible
    };
  },nativeExit);
  expect(result.size).toEqual([640,400]);
  expect(result.differentPixels).toBe(0);
  expect(result.gameOver).toMatchObject({
    visible:false,exitVisible:true,promptScheduled:false,confirm:undefined
  });
  const exitStart=result.gameOver.trace.calls.indexOf('475e67');
  expect(exitStart).toBeGreaterThan(0);
  expect(result.gameOver.trace.calls.slice(exitStart,exitStart+3)).toEqual([
    '475e67','476176','4759bc'
  ]);
  expect(result.gameOver.trace.calls).toContain('42b6b2');
  expect(result.gameOver.trace.calls).toContain('4032b0');
  expect(result.exit).toEqual({
    visible:true,fadeStep:10,fadeSteps:[0,1,2,3,4,5,6,7,8,9]
  });
  expect(result.mainMenu).toBe(false);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeBattleExitState().visible)).toBe(true);
});
