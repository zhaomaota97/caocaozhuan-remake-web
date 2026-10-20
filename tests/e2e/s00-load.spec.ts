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

test('native ordinary exchange writes back S00 target state',async({page})=>{
  await page.goto('http://127.0.0.1:5174/');
  for(let index=0;index<20;index++){
    const text=await page.locator('#status').textContent();
    if(text?.includes('脚本 完成'))break;
    const next=page.locator('#dialogue-next');
    if(await next.isVisible())await next.click();
    await page.waitForTimeout(100);
  }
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
    return {supported:outcome.supported,hp:defender.hp,actorFlags:attacker.actorFlags,rng:port.session.rng.state};
  });
  expect(result.supported).toBe(true);
  expect(result.hp).toBeLessThanOrEqual(92);
  expect(result.actorFlags&6).toBe(6);
  expect(result.rng).not.toBe(0);
});

