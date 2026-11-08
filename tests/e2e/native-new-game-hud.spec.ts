import {expect,test} from '@playwright/test';

test('R_00 new-game story keeps battle header text blank',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);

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

  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return renderer.nativeDialogueState()?.text??'';
  }),{timeout:20_000}).not.toBe('');

  const state=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      hud:port.renderer.nativeBattleHeaderState(),
      startupVisible:port.renderer.nativeStartupPresentationState().visible,
      storyPhase:port.session.newGameStoryPhase
    };
  });
  expect(state.storyPhase).toBe(true);
  expect(state.startupVisible).toBe(false);
  expect(state.hud).toMatchObject({
    active:true,battlefieldActive:false,storyHeaderLabels:false,
    textVisible:false
  });
  const frame=await page.locator('.native-window-frame').boundingBox();
  expect(frame).toMatchObject({width:646,height:489});
  await page.screenshot({path:'test-results/r00-story-header-fixed.png'});
  await page.locator('.native-window-frame').screenshot({
    path:'test-results/r00-story-window-web.png'
  });
});

test('R_00 uses native limit-one sortie semantics and continues into S_00',async({page})=>{
  test.setTimeout(150_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);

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

  let commands:any;
  const commandDeadline=Date.now()+90_000;
  while(Date.now()<commandDeadline){
    const state=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      return{
        dialogue:port.renderer.nativeDialogueState(),
        choices:document.querySelectorAll('#dialogue-choices button').length,
        commandVisible:port.renderer.nativeFloatingCommandsState().windows
          .every((window:any)=>window.visible),
        partyVisible:port.session.nativePartySetupVisible,
        unsupported:[...port.session.lastUnsupported]
      };
    });
    if(state.commandVisible){
      commands=state;
      break;
    }
    if(state.partyVisible)throw new Error('Party setup appeared before 出兵 was selected');
    if(state.choices>0){
      await page.locator('#dialogue-choices button').first().click();
    }else if(state.dialogue){
      await page.locator('#dialogue-next').click();
    }
    await page.waitForTimeout(100);
  }
  expect(commands).toMatchObject({commandVisible:true,partyVisible:false});
  expect(commands.unsupported).toEqual([]);

  const commandState=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    const state=renderer.nativeFloatingCommandsState();
    return{
      windows:state.windows.map((window:any)=>({
        index:window.index,resourceId:window.resourceId,
        x:window.x,y:window.y,width:window.width,height:window.height
      })),
      points:state.windows.map((window:any)=>({
        index:window.index,
        x:metrics.rect.left+(window.x+window.width/2)
          *metrics.rect.width/metrics.width,
        y:metrics.rect.top+(window.y+window.height/2)
          *metrics.rect.height/metrics.height
      }))
    };
  });
  expect(commandState.windows.map((window:any)=>[
    window.index,window.resourceId,window.width,window.height
  ])).toEqual([
    [0,342,50,50],[1,343,50,50],[2,344,50,50],[3,341,50,50]
  ]);
  const sortie=commandState.points.find((point:any)=>point.index===3);
  await page.mouse.click(sortie.x,sortie.y);
  await page.waitForTimeout(3_000);
  await page.screenshot({path:'test-results/r00-sortie-commands-during-dialogue.png'});
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      dialogue:port.renderer.nativeDialogueState(),
      partyVisible:port.session.nativePartySetupVisible,
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      commandBorders:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>Array.from(
          document.querySelector<HTMLCanvasElement>('#battle')!
            .getContext('2d')!.getImageData(window.x+1,window.y+1,1,1).data
        )),
      partyLimit:port.session.nativePartyLimit,
      memoryLimit:port.state.memory.readU8(0x004b09ec),
      forced:Array.from({length:5},(_,index)=>
        port.state.memory.readU32(0x004b09f0+index*4)),
      excluded:Array.from({length:5},(_,index)=>
        port.state.memory.readU32(0x004b0a04+index*4)),
      lastCommand:port.session.lastEexCommand,
      unsupported:[...port.session.lastUnsupported]
    };
  }),{timeout:15_000}).toMatchObject({
    dialogue:{unitId:181,choices:0},
    partyVisible:false,floating:[true,true,true,true],
    commandBorders:[
      [240,240,240,255],[240,240,240,255],
      [240,240,240,255],[240,240,240,255]
    ],
    partyLimit:1,memoryLimit:1,
    forced:[0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff],
    excluded:[0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff],
    lastCommand:{opcode:20},unsupported:[]
  });

  const battleEntryDeadline=Date.now()+90_000;
  while(Date.now()<battleEntryDeadline){
    const state=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      return{
        battleStarted:port.session.battleStarted,
        dialogue:port.renderer.nativeDialogueState(),
        choices:document.querySelectorAll('#dialogue-choices button').length
      };
    });
    if(state.battleStarted)break;
    if(state.choices>0){
      await page.locator('#dialogue-choices button').first().click();
    }else if(state.dialogue){
      await page.locator('#dialogue-next').click();
    }
    await page.waitForTimeout(100);
  }
  const battle=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      openingComplete:port.session.openingComplete,
      battleStarted:port.session.battleStarted,
      battleEnded:port.session.battleEnded,
      maximized:port.renderer.nativeWindowMaximized,
      canvasWidth:document.querySelector<HTMLCanvasElement>('#battle')!.width,
      canvasHeight:document.querySelector<HTMLCanvasElement>('#battle')!.height,
      busy:port.session.busy,
      dialogue:port.renderer.nativeDialogueState(),
      pendingScript:Boolean(port.session.pendingCampaignScript),
      pendingProgram:port.session.nativeCampaignBranchState().pendingProgram,
      branchState:port.session.nativeCampaignBranchState(),
      lastCommand:port.session.lastEexCommand,
      mapId:port.state.mapId,
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      unsupported:[...port.session.lastUnsupported]
    };
  });
  await page.screenshot({path:'test-results/r00-sortie-continuation-web.png'});
  expect(battle).toMatchObject({
    openingComplete:true,battleStarted:true,battleEnded:false,
    mapId:0,maximized:true,floating:[false,false,false,false],
    unsupported:[]
  });
  expect(battle.canvasWidth).toBeGreaterThan(640);
  expect(battle.canvasHeight).toBeGreaterThan(440);
  await page.screenshot({path:'test-results/r00-sortie-battle-web.png'});

  const selectedPlayer=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>
      candidate.slot===15&&!candidate.hidden&&candidate.hp>0
    );
    if(!unit)throw new Error('S00 player slot 15 is missing');
    return{
      slot:unit.slot,
      point:port.renderer.tileClientPoint(unit.x,unit.y)
    };
  });
  await page.mouse.click(selectedPlayer.point.x,selectedPlayer.point.y);
  await page.waitForTimeout(500);
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      selected:port.session.selected?.slot,
      rangeVisible:port.renderer.nativeRangeOverlayVisible(),
      movementCells:port.renderer.influence.filter(
        (value:number)=>value!==255
      ).length,
      attackCells:port.renderer.reach.filter(
        (value:number)=>value!==255
      ).length,
      menuVisible:!document.querySelector<HTMLElement>('#action-menu')!.hidden,
      actionMenuReady:port.session.actionMenuReady
    };
  }),{timeout:15_000}).toMatchObject({
    selected:selectedPlayer.slot,rangeVisible:true,menuVisible:false,
    actionMenuReady:false
  });
  const selectedRanges=await page.evaluate(()=>({
    movementCells:(window as any).nativePort.renderer.influence.filter(
      (value:number)=>value!==255
    ).length,
    attackCells:(window as any).nativePort.renderer.reach.filter(
      (value:number)=>value!==255
    ).length
  }));
  expect(selectedRanges.movementCells).toBeGreaterThan(0);
  expect(selectedRanges.attackCells).toBeGreaterThan(0);
  await page.screenshot({path:'test-results/r00-s00-unit-selected-web.png'});
  expect(errors).toEqual([]);
});
