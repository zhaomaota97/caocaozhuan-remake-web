import {expect,test} from '@playwright/test';

test('native startup materializes the 0x4A1100 default identity object',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.state?.memory
  )),{timeout:30_000}).toBe(true);

  const record=await page.evaluate(()=>{
    const memory=(window as any).nativePort.state.memory;
    return{
      word:memory.readU16(0x004a1100),
      byte4:memory.readU8(0x004a1104)
    };
  });

  // 0x4267D6 -> 0x4267E5 -> 0x42AA80(0x4A1100) writes the roster/identity
  // tag and its zero terminator before generic identity lookup is reachable.
  expect(record).toEqual({word:0x3000,byte4:0});
});

test('direct S_01 loading materializes the same default identity object',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.state?.memory
  )),{timeout:30_000}).toBe(true);

  const record=await page.evaluate(()=>{
    const memory=(window as any).nativePort.state.memory;
    return{
      word:memory.readU16(0x004a1100),
      byte4:memory.readU8(0x004a1104)
    };
  });

  expect(record).toEqual({word:0x3000,byte4:0});
});
