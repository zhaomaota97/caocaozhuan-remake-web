import {expect,test} from '@playwright/test';

test('R_01 resumes after native control status two before S_01 sortie',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?skipStory=1&mute=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  ),null,{timeout:60_000});

  const resumed=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(true);
    const read=async(path:string)=>new Uint8Array(
      await(await fetch(path)).arrayBuffer()
    );
    const [d,e,script]=await Promise.all([
      read('/assets/native-extracted/runtime-game/Sv06d.e5s'),
      read('/assets/native-extracted/runtime-game/Sv06e.e5s'),
      read('/assets/native-extracted/runtime-game/R_01.eex')
    ]);
    await port.session.loadNativeCampaignSave(d,e,script,6);
    const traceStart=port.session.eexCommandTrace.length;
    const completed=await port.session.resumeNativeCampaignSave();
    const trace=port.session.eexCommandTrace.slice(traceStart);
    const hudBeforeParty={
      battleStarted:port.session.battleStarted,
      mapName:port.renderer.hudMapName,
      compactToolbar:port.renderer.hudCompactToolbar,
      storyHeaderLabels:port.renderer.hudStoryHeaderLabels
    };
    const partyOpened=port.session.beginNativePartySelection();
    return {
      completed,partyOpened,hudBeforeParty,
      controlTwo:trace.find((row:any)=>row.offset===4756&&row.opcode===30),
      continuedAt4758:trace.some((row:any)=>row.offset===4758&&row.opcode===20),
      partyLimit:port.session.partySelection?.limit,
      candidates:port.session.partySelection?.candidates,
      selectedAtOpen:port.session.partySelection?.selected
    };
  });

  expect(resumed.completed).toBe(true);
  expect(resumed.partyOpened).toBe(true);
  expect(resumed.hudBeforeParty).toMatchObject({
    battleStarted:false,compactToolbar:false,storyHeaderLabels:true
  });
  expect(resumed.hudBeforeParty.mapName).not.toBe('\u988d\u5ddd\u4e4b\u6218');
  expect(resumed.controlTwo).toBeTruthy();
  expect(resumed.continuedAt4758).toBe(true);
  expect(resumed.partyLimit).toBe(7);
  expect(resumed.candidates).toEqual([0,1,5,6,10,11,12]);
  expect(resumed.selectedAtOpen).toEqual([]);
});
