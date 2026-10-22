import {expect,test} from '@playwright/test';

test('new native port loads S00 from addressable actor memory',async({page})=>{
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
  expect(errors).toEqual([]);
  await page.screenshot({path:'test-results/s00-native-port.png'});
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
    return {started,result,entries};
  });
  expect(strategyResources.started).toBe(true);
  expect(strategyResources.result.supported).toBe(true);
  expect(strategyResources.entries[0]).toBe(4);
  expect(strategyResources.entries.every((entry:number)=>entry<=57)).toBe(true);

  const afterTurn=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    await port.session.endTurn();
    const player=port.state.units.find((unit:any)=>unit.unitId===0);
    const enemy=port.state.units.find((unit:any)=>unit.side==='enemy');
    return {
      playerHp:player.hp,playerMaxHp:player.maxHp,playerActed:player.acted,
      enemyHp:enemy.hp,enemyMaxHp:enemy.maxHp,enemyActed:enemy.acted,
      currentTurn:port.session.currentTurn,currentSide:port.session.currentSide
    };
  });
  expect(afterTurn.playerHp).toBe(afterTurn.playerMaxHp);
  expect(afterTurn.enemyHp).toBe(afterTurn.enemyMaxHp);
  expect(afterTurn.playerActed).toBe(false);
  expect(afterTurn.enemyActed).toBe(false);
  expect(afterTurn.currentTurn).toBe(2);
  expect(afterTurn.currentSide).toBe('player');
});

test('battle popup scroll indexes drive the native canvas rows',async({page})=>{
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
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await page.evaluate(()=>{
    const list=document.querySelector<HTMLElement>('#strategy-list')!;
    list.scrollTop=160;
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
  await page.mouse.click(point.x,point.y);
  await page.locator('#action-menu button[data-command="1289"]').click();
  await expect(page.locator('#item-menu')).toBeVisible();
  await page.evaluate(()=>{
    const list=document.querySelector<HTMLElement>('#item-list')!;
    list.scrollTop=80;
    list.dispatchEvent(new Event('scroll'));
  });
  expect(await page.evaluate(()=>(window as any).nativePort
    .renderer.nativeItemMenuBounds())).toMatchObject({
      scroll:2,firstVisibleRow:{name:'恢复用桃',stock:255}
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
  })).toEqual([240,240,240,255]);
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
  await expect(page.locator('#inspector')).toBeHidden();
  const displayBox=(await page.locator('#battle').boundingBox())!;
  const logicalSize=await page.evaluate(()=>({
    width:(window as any).nativePort.renderer.canvas.width,
    height:(window as any).nativePort.renderer.canvas.height
  }));
  expect(logicalSize.width).toBe(968);
  expect(logicalSize.height).toBe(832);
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
  const windowControls=page.locator('.native-window-controls button');
  await windowControls.nth(1).click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  )).toMatchObject({width:640,height:440});
  await windowControls.nth(1).click();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  )).toMatchObject({width:968,height:logicalSize.height});
  await windowControls.nth(0).click();
  await expect(page.locator('.battle-stage')).toBeHidden();
  await windowControls.nth(0).click();
  await expect(page.locator('.battle-stage')).toBeVisible();
  expect(await page.evaluate(()=>({
    map:(window as any).nativePort.renderer.hudMapName,
    turn:(window as any).nativePort.renderer.hudTurnName
  }))).toMatchObject({
    map:'颍川之战',turn:expect.stringMatching(/^回合数 {4}1\/20$/)
  });
  expect(await page.evaluate(()=>{
    const canvas=(window as any).nativePort.renderer.canvas as HTMLCanvasElement;
    return [...canvas.getContext('2d')!.getImageData(40,35,1,1).data];
  })).toEqual([0,0,224,255]);
  const toolbar=await page.evaluate(()=>(
    window as any
  ).nativePort.renderer.toolbarImage?.naturalWidth??0);
  expect(toolbar).toBe(288);
  expect(await page.evaluate(()=>[
    4,29,54,79,112,137,162,187,220,245,270,295
  ].map(x=>(window as any).nativePort.renderer.toolbarCommandAt(x,4)))).toEqual([
    104,101,102,107,105,40147,40150,40151,109,106,108,110
  ]);
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  await page.mouse.move(
    canvasBox.x+4*canvasBox.width/logicalSize.width,
    canvasBox.y+4*canvasBox.height/logicalSize.height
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
    canvasBox.x+270*canvasBox.width/logicalSize.width,
    canvasBox.y+4*canvasBox.height/logicalSize.height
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
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.cancelSelection();
    port.session.currentSide='player';
    port.session.battleStarted=true;
    cao.hidden=false;cao.hp=Math.max(1,cao.hp);
    cao.acted=false;
    port.session.debugSelectSlot(0);
    port.renderer.onTile(cao.x,cao.y);
  });
  await expect(page.locator('#action-menu')).toBeVisible();
  expect(await page.locator('#action-menu').boundingBox()).toMatchObject({
    width:89,height:122
  });
  expect(await page.evaluate(()=>{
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
  })).toEqual({
    width:89,height:122,placementMatches:true,
    placementActual:{x:400,y:0},placementExpected:{x:400,y:0},
    framePixel:[255,255,255,255],
    iconWidths:[16,16,16,16],controlsMatch:true,strategy:true,wait:true
  });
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
    return {
      bounds:port.renderer.nativeStrategyMenuBounds(),
      name:port.session.selected?.name,
      mp:port.session.selected?.mp
    };
  });
  expect(strategyMenuState.bounds).toMatchObject({
    x:400,y:13,width:248,height:135,rowCount:1,mp:30,
    columns:['策略名','效果','MP'],
    columnWidths:[95,104,38],
    firstRow:{name:'旋风',effectText:'攻击(风)',cost:6}
  });
  expect(strategyMenuState.bounds.unitName).toBe(strategyMenuState.name);
  expect(strategyMenuState.mp).toBe(30);
  await expect(page.locator('#action-menu')).toBeHidden();
  expect(await page.locator('#strategy-menu').boundingBox()).toMatchObject({
    width:248,height:135
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeStrategyMenuBounds()
  )).toMatchObject({width:248,height:135});
  await page.screenshot({path:'test-results/s00-strategy-menu.png'});
  await page.locator('#strategy-menu-cancel').click();
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.debugSelectSlot(0);
    document.querySelector<HTMLButtonElement>('#unit-info')!.click();
  });
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  expect(await page.locator('#unit-info-dialog').boundingBox()).toMatchObject({
    width:295,height:350
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()
  )).toMatchObject({width:295,height:350,tab:0});
  await page.screenshot({path:'test-results/s00-unit-info.png'});
});

test('native mouse input separates hover, left press and right cancel',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1');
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
    sounds:(window as any).__mouseSounds
  }))).toEqual({selected:false,sounds:['cancel']});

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
    sounds:['cancel','select']
  });
  await page.mouse.up({button:'left'});
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await page.locator('#strategy-menu-cancel').click();

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.session.cancelSelection();
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    port.state.memory.writeU8(0x004b2c50+cao.slot*0x24+0x0c,2);
  });
  const unitPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    return port.renderer.tileClientPoint(cao.x,cao.y);
  });
  await page.mouse.move(unitPoint.x,unitPoint.y);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.hoveredUnit?.slot
  )).toBe(0);
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeHoveredTerrain()
  )).toMatchObject({
    slot:0,
    x:expect.any(Number),
    y:expect.any(Number),
    terrain:expect.any(Number),
    name:expect.any(String),
    tooltip:{visible:true,text:expect.any(String)}
  });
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
  await page.mouse.click(unitPoint.x,unitPoint.y,{button:'right'});
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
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
  const clickCommand=async(x:number)=>{
    const metrics=await page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeViewMetrics()
    );
    await page.mouse.click(
      metrics.rect.left+(x+6)*metrics.rect.width/metrics.width,
      metrics.rect.top+4*metrics.rect.height/metrics.height
    );
  };
  const clickCanvas=async(x:number,y:number)=>{
    const metrics=await page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeViewMetrics()
    );
    await page.mouse.click(
      metrics.rect.left+x*metrics.rect.width/metrics.width,
      metrics.rect.top+y*metrics.rect.height/metrics.height
    );
  };
  const state=()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
  );
  await clickCommand(0);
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
  await clickCommand(106);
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
    columns:[
      '\u6b66\u5c06\u540d','\u90e8\u961f\u5c5e\u6027','Lv','Exp',
      'HP','MP','\u653b\u51fb','\u7cbe\u795e',
      '\u9632\u5fa1','\u7206\u53d1','\u58eb\u6c14'
    ]
  });
  expect(roster.firstRosterRow).toMatchObject({
    level:expect.any(Number),
    hp:expect.any(Number),
    maxHp:expect.any(Number),
    attack:expect.any(Number)
  });
  expect(roster).toMatchObject({rosterFriendly:true});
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
    rosterFriendly:false,listScroll:0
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
    const measure=(text:string)=>
      renderer.measureNativeDialogText(text,template).width;
    const widths=[
      measure('武将名')+12,measure('部队属性')+12,measure('Lv')+12
    ];
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+list[0]+1
        +widths[0]+widths[1]+widths[2]/2,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+list[1]+1+10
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
  expect(await state()).toMatchObject({listScroll:1});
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
  await clickCommand(156);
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
  await clickCommand(131);
  const weapons=await state();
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
  await clickCanvas(
    itemOriginX+itemGeometry.origin[0]+itemTab[0]+itemTab[2]/2,
    itemOriginY+itemGeometry.origin[1]+itemTab[1]+itemTab[3]/2
  );
  expect(await state()).toMatchObject({
    itemTab:1,
    columns:[
      '\u540d\u79f0','\u5e93\u5b58','\u529f\u6548','\u6548\u679c'
    ]
  });
  await page.evaluate(
    ()=>(window as any).nativePort.renderer.hideNativeToolbarDialog()
  );
  await clickCommand(181);
  const treasure=await state();
  expect(treasure).toMatchObject({
    templateId:333,
    rowCount:50,
    treasurePage:0,
    firstTreasureEntry:{
      number:1,
      name:'\u96cc\u96c4\u53cc\u5251',
      discovered:true,
      effectText:'\u653b\u51fb\u529b +16'
    }
  });
  const treasureCard=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(333);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    const [clientWidth]=template.nativeClientPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+8+(clientWidth-16)/6,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+8+31
    };
  });
  await clickCanvas(treasureCard.x,treasureCard.y);
  expect(await state()).toMatchObject({
    treasureSelectedItemId:21
  });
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
  await clickCommand(239);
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
  await clickCommand(289);
  expect(await page.evaluate(()=>{
    const selected=(window as any).nativePort.session.selected;
    return selected&&{
      side:selected.side,acted:selected.acted,hidden:selected.hidden
    };
  })).toMatchObject({acted:false,hidden:false});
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
    {timeout:30_000}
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
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;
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
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;
    const emitted:number[]=[];
    await port.renderer.playAttack(
      attacker,2,defender,0,0,0,(id:number)=>emitted.push(id)
    );
    return emitted;
  });
  expect(sounds).toEqual([0x22,0x1e]);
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
    deadUnit.hidden=false;deadUnit.hp=0;
    activeRetreat.hidden=false;activeRetreat.hp=Math.max(1,activeRetreat.hp);
    zeroHpRetreat.hidden=false;zeroHpRetreat.hp=0;
    for(const target of [deadUnit,activeRetreat,zeroHpRetreat]){
      port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    }
    const sessionModes:number[]=[];
    const original=port.renderer.playUnitRemoval;
    port.renderer.playUnitRemoval=async(_unit:any,mode:number)=>{
      sessionModes.push(mode);
    };
    await port.session.presentNativeUnitRetirement(deadUnit,0,0);
    await port.session.presentNativeUnitRetirement(activeRetreat,1,0);
    await port.session.presentNativeUnitRetirement(zeroHpRetreat,0,1);
    port.renderer.playUnitRemoval=original;
    return {
      death,retreat,sessionModes,
      statusClasses:[deadUnit,activeRetreat,zeroHpRetreat].map(target=>
        port.state.memory.readU8(0x004b2c50+target.slot*0x24+0x0c)
      )
    };
  });
  expect(result).toEqual({
    death:[0x16],retreat:[6,0x11],sessionModes:[0,1,2],
    statusClasses:[3,3,3]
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
    origin.x=9;origin.y=10;origin.hidden=false;
    target.x=10;target.y=10;target.hidden=false;target.hp=Math.max(1,target.hp);
    target.classId=36;
    port.state.memory.writeU8(0x004b2c50+origin.slot*0x24+0x1e,1);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x0c,2);
    port.state.occupancy[10*port.state.width+10]=target.slot;
    return port.session.executeNativeAuxiliaryPresentation(origin.slot);
  });
  expect(result).toMatchObject({supported:true,count:1});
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
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;
    defender.classId=0;
    port.session.currentSide='player';
    port.session.debugSelectSlot(attacker.slot);
    port.session.beginAttackSelection();
    const pairs:number[][]=[];
    port.renderer.playAttack=async(source:any,_direction:number,target:any)=>{
      pairs.push([source.slot,target?.slot??-1]);
    };
    await port.session.executeAttack(defender);
    return pairs;
  });
  expect(exchanges).toEqual([[0,35],[35,0]]);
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
    port.renderer.playMeffClip=async(entry:number)=>{
      meff=entry;return true;
    };
    const outcome=await port.session.executeNativeStrategy(10,target.slot);
    return {supported:outcome.supported,meff};
  });
  expect(result).toEqual({supported:true,meff:4});
});

test('the scenario selector exposes every captured scenario',async({page})=>{
  await page.goto('/?chrome=1');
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
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(root&&!root.hidden&&choice)choice.click();
      else if(next&&root&&!root.hidden)next.click();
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

test('story dialogue uses the native bottom message box',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?story=0');
  await expect(page.locator('#dialogue')).toBeVisible({timeout:30_000});
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  const dialogueBox=(await page.locator('#dialogue').boundingBox())!;
  expect(Math.abs(dialogueBox.width-canvasBox.width)).toBeLessThan(1);
  expect(Math.abs(dialogueBox.height-80)).toBeLessThan(1);
  expect(Math.abs(
    dialogueBox.y-(canvasBox.y+canvasBox.height-80)
  )).toBeLessThan(1);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const metrics=renderer.nativeViewMetrics();
    return {
      state:renderer.nativeDialogueState(),
      pixel:Array.from(context.getImageData(
        0,metrics.height-80,1,1
      ).data)
    };
  })).toMatchObject({
    state:{text:expect.stringMatching(/\S/)},
    pixel:[255,255,255,255]
  });
  await page.screenshot({path:'test-results/s00-story-dialogue.png'});
});

test('R_01 renders native story portraits, movement and text',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?story=1');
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
      actors:[...port.renderer.storyActors.values()].map((actor:any)=>({
        unitId:actor.unitId,x:actor.x,y:actor.y,width:actor.image.width,height:actor.image.height
      })),
      text:port.renderer.storyTextLines
    };
  });
  expect(state.unsupported).toEqual([]);
  expect(state.actors).toEqual(expect.arrayContaining([
    expect.objectContaining({unitId:147,x:320,y:220,width:64,height:80}),
    expect.objectContaining({unitId:146,x:400,y:170,width:64,height:80}),
    expect.objectContaining({unitId:0,x:336,y:140,width:64,height:80})
  ]));
  expect(state.text).toContain('这也就是乱世的开端。');
  expect(errors).toEqual([]);
});

test('R_28 applies the native party setup command',async({page})=>{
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
  expect(state.visible).toBe(true);
  expect(state.nativeSetup).toEqual({
    candidates:[0],count:1,required:1,selected:1,limit:1
  });
  expect(state.panelHidden).toBe(false);
  await expect(page.locator('#party-setup')).toBeVisible();
  await page.screenshot({path:'test-results/s00-party-setup.png'});
  expect(await page.locator('#party-setup').boundingBox()).toMatchObject({
    width:615,height:494
  });
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativePartySetupBounds()
  )).toMatchObject({width:615,height:494,limit:1});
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
      selected:control(1089),
      cancel:control(2)
    };
  });
  const dialogX=Math.trunc((metrics.width-partyGeometry.window[0])/2);
  const dialogY=Math.trunc((metrics.height-partyGeometry.window[1])/2);
  const selectedCell=canvasPoint(
    dialogX+partyGeometry.origin[0]+partyGeometry.selected[0]+25,
    dialogY+partyGeometry.origin[1]+partyGeometry.selected[1]+20
  );
  await page.mouse.click(selectedCell.x,selectedCell.y);
  await expect.poll(
    ()=>page.evaluate(()=>new DataView(
      (window as any).nativePort.session.partySetupState.bytes.buffer
    ).getUint32(0x108,true))
  ).toBe(0);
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

test('scenario query launches S01 from its native snapshot and EEX opening',async({page})=>{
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
    return {mapId:port.state.mapId,reachable:port.session.debugReachableCells().length};
  });
  expect(scenarioState.mapId).toBe(1);
  expect(scenarioState.reachable).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('S01 opens the native-derived unit information dialog',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?scenario=1&chrome=1');
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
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
  expect(await page.evaluate(()=>{
    const view=(window as any).nativePort.renderer.unitInfoView;
    return {
      statusText:view.statusText,moneyVisible:view.moneyVisible,
      moveText:view.moveText
    };
  })).toEqual({statusText:'\u6b63\u5e38',moneyVisible:true,moveText:'7'});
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
      iconUrl:'/assets/ui/dll/itemicon/0021.png'
    },
    {
      itemId:48,name:'\u62a4\u5177\u2236 \u9f99\u9cde\u94e0',level:9,
      experience:255,effectText:'\u9632\u5fa1\u529b +88',
      iconUrl:'/assets/ui/dll/itemicon/0048.png'
    },
    {
      itemId:77,name:'\u8f85\u52a9\u2236 \u592a\u5e73\u8981\u672f',
      level:255,experience:0,effectText:'\u6bcf\u56de\u5408\u6062\u590dMP',
      iconUrl:'/assets/ui/dll/itemicon/0077.png'
    }
  ]);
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
    first:{name:'\u65cb\u98ce',effectText:'\u653b\u51fb(\u98ce)',cost:6}
  });
  await page.screenshot({path:'test-results/s00-unit-info-strategy.png'});
  const historyTab=await tabPoint(3);
  await page.mouse.click(historyTab.x,historyTab.y);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds().pageResourceId
  )).toBe(205);
  expect(await page.evaluate(()=>{
    const view=(window as any).nativePort.renderer.unitInfoView;
    return {
      biography:view.biography,
      battleSummary:view.battleSummary
    };
  })).toMatchObject({
    biography:expect.stringMatching(/^\u5b57\u5b5f\u5fb7/),
    battleSummary:expect.stringMatching(/^\u51fa\u51fb\u6570\s*\d+  \u64a4\u9000\u6570\s*\d+$/)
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
  await page.mouse.click(nativeClose.x,nativeClose.y);
  await expect(page.locator('#unit-info-dialog')).toBeHidden();
  expect(errors).toEqual([]);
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

test('native movement path updates actor memory and step state',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('原生单位 19 / 26');
  for(let index=0;index<20;index++){
    const done=await page.locator('#status').textContent();
    if(done?.includes('脚本 完成'))break;
    const next=page.locator('#dialogue-next');
    if(await next.isVisible())await next.click();
    await page.waitForTimeout(100);
  }
  await expect(page.locator('#status')).toContainText('脚本 完成');
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.session.debugSelectSlot(0);
    const before={x:port.state.units[0].x,y:port.state.units[0].y};
    const target=port.session.debugReachableCells()
      .filter((cell:any)=>cell.cost>0)
      .sort((a:any,b:any)=>b.cost-a.cost)[0];
    await port.session.clickTile(target.x,target.y);
    const unit=port.state.units[0];
    return {before,after:{x:unit.x,y:unit.y},flags:unit.actorFlags};
  });
  expect(result.after).not.toEqual(result.before);
  expect(result.flags&4).toBe(4);
});

test('manual HP and MP items use the native common record and controllers',async({page})=>{
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    port.session.currentSide='player';
    unit.hidden=false;
    port.session.debugSetConsumableStock(87,1);
    port.session.debugSetConsumableStock(91,1);
    port.session.debugSetConsumableStock(92,1);
    port.session.debugSetConsumableStock(98,1);
    port.session.debugSetConsumableStock(103,1);
    port.session.debugSetConsumableStock(97,1);
    unit.hp=Math.max(1,unit.maxHp-5);
    unit.mp=Math.max(0,unit.maxMp-5);
    const beforeMp=unit.mp;
    unit.acted=false;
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
    const hp=port.session.useManualItem(87,unit.slot);
    unit.acted=false;
    port.session.debugSelectSlot(unit.slot);
    const mp=port.session.useManualItem(91,unit.slot);
    unit.acted=false;
    unit.statusFlags=16;
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x1e,16);
    port.session.debugSelectSlot(unit.slot);
    const status=port.session.useManualItem(92,unit.slot);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    const previousStat=port.state.memory.readU8(characterAddress+0x15);
    port.state.memory.writeU8(characterAddress+0x21,5);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x18,0);
    const beforeAttack=unit.attack;
    unit.acted=false;
    port.session.debugSelectSlot(unit.slot);
    const stat=port.session.useManualItem(98,unit.slot);
    const statAfterFruit=port.state.memory.readU8(characterAddress+0x15);
    port.state.memory.writeU8(characterAddress+0x2c,1);
    port.state.memory.writeU8(characterAddress+0x2d,99);
    unit.nativeLevel=1;
    unit.acted=false;
    port.session.debugSelectSlot(unit.slot);
    const experienceItem=port.session.useManualItem(103,unit.slot);
    const experienceLevel=port.state.memory.readU8(characterAddress+0x2c);
    const experienceValue=port.state.memory.readU8(characterAddress+0x2d);
    port.state.memory.writeU8(characterAddress+0x2b,0);
    port.state.memory.writeU8(characterAddress+0x2c,15);
    unit.classId=0;
    unit.nativeLevel=15;
    unit.acted=false;
    port.session.debugSelectSlot(unit.slot);
    const beforePromotionMaxHp=unit.maxHp,beforePromotionMaxMp=unit.maxMp;
    const promotion=port.session.useManualItem(97,unit.slot);
    return {
      hp,mp,status,stat,experienceItem,promotion,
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

test('the battle item menu routes a selected unit through native HP restore',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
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
  await page.mouse.click(setup.x,setup.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="1289"]').click({
    button:'right'
  });
  await expect(page.locator('#action-menu')).toBeHidden();
  await page.mouse.click(setup.x,setup.y);
  await expect(page.locator('#action-menu')).toBeVisible();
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
  await page.mouse.click(setup.x,setup.y);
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

test('the first native strategy executes effect 10 through the controller chain',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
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
  await page.mouse.click(ownerPoint.x,ownerPoint.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  await expect(page.locator('#action-menu button[data-command="1288"]')).toBeEnabled();
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await expect(page.locator('#strategy-list button[data-effect-id="10"]')).toContainText('旋风');
  await page.locator('#strategy-list button[data-effect-id="10"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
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
    ownerMp:24,targetHp:70,ownerActed:true,memoryOwnerMp:24,memoryTargetHp:70
  });
  expect(errors).toEqual([]);
});

test('effect 39 executes the native multi-target controller on an allied slot',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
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
  await page.mouse.click(ownerPoint.x,ownerPoint.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-menu')).toBeVisible();
  await expect(page.locator('#strategy-list button[data-effect-id="39"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="39"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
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
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await page.mouse.click(ownerPoint.x,ownerPoint.y);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="31"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="31"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===37);
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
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
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
  });
  const first=await page.evaluate(()=>(window as any).nativePort.session.executeNativeStrategy(14,37));
  expect(first).toMatchObject({supported:true,effectId:14,hp:90,mp:6});
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.rng.state=0;
    owner.acted=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
  });
  const second=await page.evaluate(()=>(window as any).nativePort.session.executeNativeStrategy(38,37));
  expect(second).toMatchObject({supported:true,effectId:38,hp:49,mp:10});
  expect(errors).toEqual([]);
});

test('random-selection and same-side controllers execute effects 64 and 67',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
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
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    return port.session.executeNativeStrategy(64,37);
  });
  expect(first).toMatchObject({supported:true,effectId:64,hp:90,mp:0});
  const second=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    port.session.rng.state=0;
    owner.acted=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    return port.session.executeNativeStrategy(67,15);
  });
  expect(second).toMatchObject({supported:true,effectId:67,hp:130,mp:0});
  expect(errors).toEqual([]);
});

test('single-target self effects 61 and 63 execute the native 0x423CC0 controller',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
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
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    return port.session.executeNativeStrategy(61,0);
  });
  expect(first).toMatchObject({supported:true,effectId:61,hp:102,mp:27});
  const second=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    owner.acted=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.session.debugSelectSlot(0);
    port.session.actionMode='strategy';
    return port.session.executeNativeStrategy(63,0);
  });
  expect(second).toMatchObject({supported:true,effectId:63,hp:102,mp:22});
  expect(errors).toEqual([]);
});

test('effect 57 executes the native chance-target controller on a valid status target',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    port.session.currentSide='player';
    port.session.rng.state=0;
    owner.classId=46;
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    target.hidden=false;
    target.classByte5=1;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+0x1e,2);
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await page.mouse.click(ownerPoint.x,ownerPoint.y);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="57"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="57"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===15);
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    await port.renderer.focusCell(target.x,target.y);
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
  expect(errors).toEqual([]);
});

test('effect 58 executes the native weather controller and updates config memory',async({page})=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const ownerPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    port.session.currentSide='player';
    owner.classId=46;
    owner.nativeLevel=1;
    port.state.memory.writeU8(0x004a1b68+owner.unitId*0x48+0x2c,1);
    owner.acted=false;
    owner.hidden=false;
    owner.mp=30;
    port.state.memory.writeU32(0x004b2c50+0x14,30);
    port.state.memory.writeU8(0x004b3d08+4,0);
    port.state.memory.writeU8(0x004b3d08+0x11,0);
    target.hidden=false;
    await port.renderer.focusCell(owner.x,owner.y);
    return port.renderer.tileClientPoint(owner.x,owner.y);
  });
  await page.mouse.click(ownerPoint.x,ownerPoint.y);
  await page.locator('#action-menu button[data-command="1288"]').click();
  await expect(page.locator('#strategy-list button[data-effect-id="58"]')).toBeEnabled();
  await page.locator('#strategy-list button[data-effect-id="58"]').click();
  const targetPoint=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    target.x=owner.x+1;target.y=owner.y;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+7,target.y);
    await port.renderer.focusCell(target.x,target.y);
    return port.renderer.tileClientPoint(target.x,target.y);
  });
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
  test.setTimeout(60_000);
  await page.goto('/?chrome=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await expect(page.locator('#settings-battle')).toBeEnabled();
  await page.locator('#settings-battle').click();
  await expect(page.locator('#settings-dialog')).toBeHidden();
  await page.screenshot({path:'test-results/s00-settings-dialog.png'});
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
      :rect[1]+rect[3]+option*16+8;
    return {
      x:metrics.rect.left
        +(Math.trunc((metrics.width-template.nativeWindowPixels[0])/2)
          +originX+x)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-template.nativeWindowPixels[1])/2)
          +originY+y)*metrics.rect.height/metrics.height
    };
  },{id,option});
  const clickPoint=async(point:{x:number;y:number})=>{
    await page.mouse.click(point.x,point.y);
  };
  await clickPoint(await settingsPoint(1037));
  await clickPoint(await settingsPoint(1035));
  await clickPoint(await settingsPoint(1040));
  await clickPoint(await settingsPoint(1488));
  await clickPoint(await settingsPoint(1488,3));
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
  await page.goto('/');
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
  await page.goto('/');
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
  await page.goto('/');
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
    attacker.x=9;attacker.y=10;defender.x=9;defender.y=11;attacker.acted=false;
    port.session.debugSelectSlot(attacker.slot);port.session.beginAttackSelection();
    const before={hp:defender.hp,mp:defender.mp};
    let captured={hp:-1,mp:-1};
    const original=port.renderer.showDamageText.bind(port.renderer);
    port.renderer.showDamageText=async(_unit:any,hp:number,mp:number)=>{
      if(captured.hp<0)captured={hp,mp};
    };
    await port.session.executeAttack(defender);
    port.renderer.showDamageText=original;
    return {captured,after:{hp:defender.hp,mp:defender.mp},before};
  });
  expect(result.captured.hp).toBe(result.before.hp-result.after.hp);
  expect(result.captured.mp).toBe(result.before.mp-result.after.mp);
});

test('movement scrolls only at the native viewport edge',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/');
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
    unit.x=5;unit.y=5;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    await port.renderer.animatePath(unit,[1],()=>{});
    const interior={x:port.renderer.cameraX,y:port.renderer.cameraY};
    unit.x=5;unit.y=12;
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

test('idle and attack presentation advance native animation frames',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.actorFlags=0;
    unit.direction=0;
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0d,0);
    port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+0x0f,0);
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
  expect(attackFrames).toBeGreaterThan(2);
});

test('actor mirror bit controls native east-west sprite flipping',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.actorFlags=8;
    unit.direction=1;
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
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((candidate:any)=>candidate.slot===0);
    const address=0x004b2c50+unit.slot*0x24;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    unit.hidden=false;unit.hp=Math.max(1,unit.hp);unit.x=5;unit.y=5;
    port.state.memory.writeU32(address+0x10,unit.hp);
    port.state.memory.writeU8(0x004b3d0d,0);
    port.state.memory.writeU8(address+0x0e,7);
    unit.actorFlags=0;unit.statusFlags=0;
    port.state.memory.writeU8(address+0x0d,0);
    port.state.memory.writeU8(address+0x1e,0);
    port.renderer.refresh();
    const normal=canvas.toDataURL();
    const iconRegion=()=>Array.from(context.getImageData(5*48+4,52+5*48,16,16).data);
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
    return {normal,acted,statusColor,
      iconChanged:beforeIcon.some((value,index)=>value!==afterIcon[index])};
  });
  expect(result.acted).not.toBe(result.normal);
  expect(result.iconChanged).toBe(true);
  expect(result.statusColor).not.toBe(result.normal);
});

test('terrain thirteen composes every native mirror layer',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/');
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
    const palette=rendered.scenePalette as number[]|undefined;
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
  await page.goto('/');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const owner=port.state.units.find((unit:any)=>unit.slot===0);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    port.session.currentSide='player';
    owner.hidden=false;owner.hp=Math.max(1,owner.hp);owner.acted=false;
    owner.x=8;owner.y=9;
    target.hidden=false;target.x=9;target.y=9;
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
        const pixels=context.getImageData(cellX*48,56+cellY*48,48,48).data;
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
    const attackStarted=port.session.beginAttackSelection();
    const attackReach=port.renderer.reach;
    const attackKind=port.renderer.reachKind;
    const attack={cells:attackReach.filter((value:number)=>value!==255&&value!==0).length,
      image:canvas.toDataURL()};
    target.x=12;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    await port.session.clickTile(target.x,target.y);
    const farAttackRejected=port.session.actionMode==='attack'
      &&port.session.selected===owner&&!owner.acted;
    target.x=9;
    port.state.memory.writeU8(0x004b2c50+target.slot*0x24+6,target.x);
    port.session.cancelSelection();
    owner.classId=46;owner.nativeLevel=1;owner.acted=false;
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
        movementBlue},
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
  expect(result.selection.movementBlue.blue).toBeGreaterThan(0);
  expect(result.selection.movementBlue.red).toBe(0);
  expect(result.screenRanges.ally.context0x64).toBe(1);
  expect(result.screenRanges.ally.manual0x68).toBe(0);
  expect(result.screenRanges.enemy.context0x64).toBe(1);
  expect(result.screenRanges.enemy.manual0x68).toBe(0);
  expect(result.screenRanges.ally.cursorCells).toBeGreaterThan(0);
  expect(result.screenRanges.enemy.cursorCells).toBeGreaterThan(0);
  expect(result.sideRangeSignaturesDiffer).toBe(true);
  expect(result.farAttackRejected).toBe(true);
  expect(result.attack.cells).toBe(4);
  expect(result.strategyKind).toBe('strategy');
  expect(result.strategy.cells).toBe(4);
  expect(result.strategy.hasOrigin).toBe(false);
  expect(result.farTargetRejected).toBe(true);
  expect(result.attack.image).not.toBe(result.base);
  expect(result.strategy.image).not.toBe(result.attack.image);
});

test('turn two executes the native branch and reveals every staged actor',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?chrome=1');
  await expect(page.locator('#status')).toContainText('19 / 26');

  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);

  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await page.locator('#end-turn').click();
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.battleStarted)),
      {timeout:90_000}
    ).toBe(true);
  }finally{
    await page.evaluate(()=>clearInterval((window as any).__dialogueTimer));
  }

  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    return {
      turn:port.session.currentTurn,
      side:port.session.currentSide,
      shown:port.state.units.filter((unit:any)=>!unit.hidden).length,
      cao:{hidden:cao.hidden,x:cao.x,y:cao.y},
      unsupported:port.session.lastUnsupported,
      southFacingStatus:port.state.units
        .filter((unit:any)=>unit.unitId>=480&&unit.unitId<=485&&(unit.direction===2||unit.direction===3))
        .every((unit:any)=>(unit.statusFlags&8)===8)
    };
  });
  expect(result.turn).toBe(1);
  expect(result.side).toBe('player');
  expect(result.shown).toBe(26);
  expect(result.cao).toEqual({hidden:false,x:10,y:6});
  expect(result.unsupported).toEqual([]);
  expect(result.southFacingStatus).toBe(true);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer.hudTurnName))
    .toMatch(/^\u56de\u5408\u6570 {4}2\/20$/);
  await expect(page.locator('#end-turn')).toBeEnabled();

  const caoPoint=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const cao=port.state.units.find((unit:any)=>unit.slot===0);
    return port.renderer.tileClientPoint(cao.x,cao.y);
  });
  await page.mouse.click(caoPoint.x,caoPoint.y);
  await expect(page.locator('#action-menu')).toBeVisible();
  await expect(page.locator('#action-menu button[data-command="1288"]')).toBeEnabled();
  await expect(page.locator('#action-menu button[data-command="1289"]')).toBeDisabled();
  await page.locator('#action-menu button[data-command="1291"]').click();
  await expect(page.locator('#action-menu')).toBeHidden();
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return port.state.units.find((unit:any)=>unit.slot===0).acted;
  })).toBe(true);

  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    for(const unit of port.state.units){
      if(unit.side!=='player')unit.acted=true;
    }
  });
  await page.locator('#end-turn').click();
  await expect.poll(
    ()=>page.evaluate(()=>Number((window as any).nativePort?.session?.currentTurn)),
    {timeout:10_000}
  ).toBe(2);
  const second=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      side:port.session.currentSide,
      unsupported:port.session.lastUnsupported,
      flag12:port.session.scriptFlags[12],
      reset:port.state.units.filter((unit:any)=>unit.hp>0).every((unit:any)=>!unit.acted)
    };
  });
  expect(second).toEqual({side:'player',unsupported:[],flag12:1,reset:true});
  expect(errors).toEqual([]);
});

test('killing both S00 bosses executes the native victory branch',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?chrome=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    (window as any).__dialogueTimer=setInterval(()=>{
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const attacker=port.state.units.find((unit:any)=>unit.slot===0);
    const bao=port.state.units.find((unit:any)=>unit.unitId===146);
    const liang=port.state.units.find((unit:any)=>unit.unitId===147);
    attacker.hidden=false;bao.hidden=false;liang.hidden=false;
    attacker.x=9;attacker.y=10;bao.x=9;bao.y=11;liang.x=8;liang.y=10;
    for(const unit of [attacker,bao,liang]){
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+6,unit.x);
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+7,unit.y);
    }
    for(const boss of [bao,liang]){boss.hp=1;boss.statusFlags|=8;}
    port.session.debugSelectSlot(0);
    port.session.beginAttackSelection();
    await port.session.executeAttack(bao);
    attacker.acted=false;
    port.session.debugSelectSlot(0);
    port.session.beginAttackSelection();
    await port.session.executeAttack(liang);
  });
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.battleEnded)),
      {timeout:90_000}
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
      item76:port.session.inventory.get(76),
      bossFlags:[port.session.scriptFlags[50],port.session.scriptFlags[51]]
    };
  });
  expect(result.money).toBe(800);
  expect(result.unsupported).toEqual([]);
  expect(result.flags).toEqual([1,1,1]);
  expect(result.caoHp).toBeGreaterThan(0);
  expect(result.item76).toBe(1);
  expect(result.bossFlags).toEqual([1,1]);
  await expect(page.locator('#end-turn')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('allied AI attack resolves S00 victory before the enemy phase',async({page})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?chrome=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const ally=port.state.units.find((unit:any)=>
      unit.side==='ally'&&unit.hp>0&&!unit.hidden
    );
    const bao=port.state.units.find((unit:any)=>unit.unitId===146);
    const liang=port.state.units.find((unit:any)=>unit.unitId===147);
    if(!ally||!bao||!liang)throw new Error('Missing AI victory fixture unit');
    ally.hidden=false;bao.hidden=false;liang.hidden=false;
    ally.x=9;ally.y=10;bao.x=9;bao.y=11;liang.x=12;liang.y=12;
    port.state.memory.writeU8(0x004b2c50+ally.slot*0x24+0x0c,2);
    for(const unit of [ally,bao,liang]){
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+6,unit.x);
      port.state.memory.writeU8(0x004b2c50+unit.slot*0x24+7,unit.y);
    }
    bao.hp=1;bao.statusFlags|=8;
    liang.hp=0;
    for(const unit of port.state.units){
      if(unit.side==='player')unit.acted=true;
    }
    (window as any).__dialogueTimer=setInterval(()=>{
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await page.locator('#end-turn').click();
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.battleEnded)),
      {timeout:90_000}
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
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?chrome=1');
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean((window as any).nativePort?.session?.openingComplete));
    const next=page.locator('#dialogue-next');
    if(!complete&&await next.isVisible())await next.click();
    return complete;
  },{timeout:30_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.units.find((unit:any)=>unit.slot===0).hp=0;
    (window as any).__dialogueTimer=setInterval(()=>{
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      const root=document.querySelector<HTMLElement>('#dialogue');
      if(next&&root&&!root.hidden)next.click();
    },30);
  });
  await page.locator('#end-turn').click();
  try{
    await expect.poll(
      ()=>page.evaluate(()=>Boolean((window as any).nativePort?.session?.battleEnded)),
      {timeout:30_000}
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
  await page.goto('/?chrome=1');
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
    unit.hp=77;unit.mp=13;unit.x=10;unit.y=6;unit.nativeSaveStateByte=0x31;
    port.state.memory.writeU8(characterAddress+0x15,88);
    port.state.memory.writeU8(characterAddress+0x21,33);
    port.state.memory.writeU8(characterAddress+0x2c,17);
    port.state.memory.writeU8(characterAddress+0x2d,42);
    port.session.debugSetConsumableStock(87,7);
    port.session.applyNativeSettings({
      sound:false,music:true,movementSpeed:2,messageSpeed:0
    });
  });
  await page.locator('#save-battle').click();
  await expect(page.locator('#save-dialog')).toBeVisible();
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
    width:372,height:248
  });
  const saveBounds=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeSaveDialogBounds()
  );
  expect(saveBounds).toMatchObject({width:372,height:248,rowCount:10});
  expect(saveBounds.labels.slice(0,4)).toEqual([
    ' - \u988d\u5ddd\u4e4b\u6218 - (\u7b2c 2\u56de\u5408)',
    '\u5218\u5907\u5efa\u7acb\u7684\u56fd\u5bb6 - \u6210\u90fd\u5165\u4fb5\u6218 - (\u7b2c 1\u56de\u5408)',
    '\u590f\u4faf\u6e0a\u7684\u9057\u7269  \u6c49\u4e2d  \u66f9\u64cd\u519b\u4e3b\u8425',
    '\u6700\u540e\u7684\u6c34\u6218 - \u6fe1\u987b\u53e3\u4e4b\u6218 - \u6218\u6597\u7ed3\u675f'
  ]);
  await page.screenshot({path:'test-results/s00-save-dialog.png'});
  await expect(page.locator('#save-dialog-title')).toHaveText('保存进度');
  await expect(page.locator('#save-slot-list button')).toHaveCount(10);
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  await expect(page.locator('#save-confirm')).toHaveCount(0);
  await expect(page.locator('#save-dialog')).toBeHidden();
  expect(await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeConfirmState()
  )).toEqual({
    title:'\u4fdd\u5b58',
    message:'\u8fdb\u5ea6No. 1:  - \u988d\u5ddd\u4e4b\u6218 - (\u7b2c 2\u56de\u5408)\uff0c\n\u53ef\u4ee5\u4fdd\u5b58\u5417\uff1f',
    resourceId:340
  });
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
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    const characterAddress=0x004a1b68+unit.unitId*0x48;
    const bundle=JSON.parse(localStorage.getItem('native-port:Sv00')!);
    const sBytes=Uint8Array.from(atob(bundle.s),char=>char.charCodeAt(0));
    const sActor=port.saveTools.readNativeBattleStatePartition(sBytes).actors[0];
    return {
      hp:unit.hp,mp:unit.mp,x:unit.x,y:unit.y,state:unit.nativeSaveStateByte,
      stock87:port.session.consumableStockCount(87),
      settings:port.session.nativeSettings(),
      character:{
        stat:port.state.memory.readU8(characterAddress+0x15),
        rank:port.state.memory.readU8(characterAddress+0x21),
        level:port.state.memory.readU8(characterAddress+0x2c),
        experience:port.state.memory.readU8(characterAddress+0x2d),
        modelLevel:unit.nativeLevel
      },
      sActor:{hp:sActor.hp,mp:sActor.mp,x:sActor.x,y:sActor.y,state:sActor.stateByte},
      lengths:[atob(bundle.s).length,atob(bundle.d).length,atob(bundle.e).length]
    };
  });
  expect(result).toEqual({
    hp:77,mp:13,x:10,y:6,state:0x31,stock87:7,
    settings:{sound:false,music:true,movementSpeed:2,messageSpeed:0},
    character:{stat:88,rank:33,level:17,experience:42,modelLevel:17},
    sActor:{hp:77,mp:13,x:10,y:6,state:0x31},lengths:[5891,21724,10330]
  });
});

