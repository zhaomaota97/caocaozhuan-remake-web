import {expect,test} from '@playwright/test';

test('new native port loads S00 from addressable actor memory',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:5174/');
  await expect(page.locator('#status')).toContainText('原生单位 19 / 26');
  await expect(page.locator('#status')).toContainText('已注册函数');
  expect(errors).toEqual([]);
  await page.screenshot({path:'test-results/s00-native-port.png'});
});

test('native movement path updates actor memory and step state',async({page})=>{
  await page.goto('http://127.0.0.1:5174/');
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

