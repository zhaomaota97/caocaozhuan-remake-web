import {expect,test} from '@playwright/test';

test('no actionable unit presents the native resource-339 notice',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?arena=1&skipStory=1&debug=1&mute=1');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.openingComplete)
  ),{timeout:45_000}).toBe(true);

  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    for(let slot=0;slot<0x23;slot++){
      memory.writeU8(0x004b2c50+slot*0x24+0x0e,0);
    }
    return{
      selected:port.session.nativeNextActionableUnitSlot(),
      confirm:port.renderer.nativeConfirmState()
    };
  });

  expect(result.selected).toBeUndefined();
  expect(result.confirm).toEqual({
    title:'',
    message:'\u6ca1\u6709\u53ef\u4ee5\u884c\u52a8\u7684\u90e8\u961f\u3002',
    resourceId:339
  });
});
