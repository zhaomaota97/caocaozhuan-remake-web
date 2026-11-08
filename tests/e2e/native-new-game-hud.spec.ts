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
