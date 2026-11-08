import {expect,test} from '@playwright/test';

test('real S00 strategy popup follows the dynamic resource-282 client',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1&mute=1&rngSeed=0');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.battleStarted)
  ),{timeout:60_000}).toBe(true);

  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===15)!;
    return{
      origin:{x:unit.x,y:unit.y},
      point:port.renderer.tileClientPoint(unit.x,unit.y)
    };
  });
  await page.mouse.click(setup.point.x,setup.point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.selected?.slot
  )).toBe(15);
  await page.waitForTimeout(300);
  const target=await page.evaluate(({origin})=>{
    const port=(window as any).nativePort;
    const cell=port.session.debugReachableCells()
      .filter((candidate:any)=>candidate.cost>0&&candidate.y>origin.y)
      .sort((first:any,second:any)=>first.cost-second.cost)[0];
    if(!cell)throw new Error('No safe reachable cell below S00 player');
    return{point:port.renderer.tileClientPoint(cell.x,cell.y)};
  },setup);
  await page.mouse.click(target.point.x,target.point.y);
  await expect(page.locator('#action-menu')).toBeVisible({timeout:30_000});

  const probe=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const selected=port.session.selected;
    if(!selected)throw new Error('S00 actor is not selected');
    const layout=renderer.nativeStrategyMenuLayout(5,selected.x,selected.y);
    if(!layout)throw new Error('Native strategy layout is missing');
    const point={
      x:layout.window.x+24,
      y:layout.window.y+layout.window.height+20
    };
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return{
      point,
      before:Array.from(
        canvas.getContext('2d')!.getImageData(point.x,point.y,1,1).data
      )
    };
  });
  await page.locator('#action-menu button').nth(1).click();
  await expect(page.locator('#strategy-menu')).toBeVisible({timeout:15_000});
  const result=await page.evaluate(probe=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return{
      actionMode:port.session.actionMode,
      bounds:renderer.nativeStrategyMenuBounds(),
      dom:document.querySelector<HTMLElement>('#strategy-menu')!
        .getBoundingClientRect().toJSON(),
      outsideMenuAfter:Array.from(
        canvas.getContext('2d')!.getImageData(
          probe.point.x,probe.point.y,1,1
        ).data
      ),
      rows:[...document.querySelectorAll<HTMLElement>(
        '#strategy-list button[data-effect-id]'
      )].map(button=>({
        id:button.dataset.effectId,text:button.textContent,
        disabled:button.hasAttribute('disabled')
      }))
    };
  },probe);
  expect(result).toMatchObject({
    bounds:{width:248,height:158,rowCount:2},
    dom:{width:248,height:158},
    rows:[
      {id:'10',text:'旋风  6',disabled:false},
      {id:'39',text:'小补给  6',disabled:false}
    ]
  });
  // The dynamic popup must not repaint the map below its 248x158 window with
  // the nominal 242x287 client face.
  expect(result.outsideMenuAfter).toEqual(probe.before);
  await page.screenshot({path:'test-results/s00-strategy-menu-web.png'});
});
