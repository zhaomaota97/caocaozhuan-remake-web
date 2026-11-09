import {readFileSync,writeFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';

const nativeDir='analysis/live-startup-20261107-081144';
const nativeTurnTwoDir='analysis/live-startup-20261107-131927';
const nativeTurnThreeDir='analysis/live-startup-20261108-060727';
const nativeTurnFourDir='analysis/live-startup-20261108-070816';
const nativeTurnFiveDir='analysis/live-startup-20261108-102149';
const nativeTurnSixDir='analysis/live-startup-20261108-193657';
const nativeTurnSevenDir='analysis/live-startup-20261108-202343';
const nativeTurnEightDir='analysis/live-startup-20261108-204910';
const nativeTurnNineDir='analysis/live-startup-20261108-211342';
const nativeTurnTenDir='analysis/live-startup-20261108-225817';
const nativeTurnElevenTwelveDir='analysis/live-startup-20261109-001445';
const nativeTurnThirteenDir='analysis/live-startup-20261109-073328';
const nativeTurnTwentyDir='analysis/live-startup-20261109-080827';
const nativeTurn17RngCalls=JSON.parse(readFileSync(
  'tests/fixtures/native-r01-turn17-rng-calls.json','utf8'
)) as {
  startRng:number;endRng:number;
  draws:Array<{before:number;after:number;bound:number;site:string}>;
};
const battleMapNames=JSON.parse(readFileSync(
  'data/rules/battle-map-names.json','utf8'
)) as string[];

interface NativeTurnSnapshot {
  rng:number;stateTurnByte:number;currentTurn:number;
  characters:number[];common:number[];actors:number[];
  state:number[];mapView:number[];unsupported:number[];
  hud:{battleStarted:boolean;mapName:string;compactToolbar:boolean;
    storyHeaderLabels:boolean};
}

test('fixed-seed R_01 twenty turns match native character, common and actor tables',async({page})=>{
  test.setTimeout(1_200_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1280,height:672});
  await page.goto('/?skipStory=1&mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);

  const result=await page.evaluate(async():Promise<{
    endTurnResult:boolean;firstTurn:NativeTurnSnapshot;
    secondEndTurnResult:boolean;secondTurn:NativeTurnSnapshot;
    thirdEndTurnResult:boolean;thirdTurn:NativeTurnSnapshot;
    fourthEndTurnResult:boolean;fourthTurn:NativeTurnSnapshot;
    fifthEndTurnResult:boolean;fifthTurn:NativeTurnSnapshot;
    sixthEndTurnResult:boolean;sixthTurn:NativeTurnSnapshot;
    seventhEndTurnResult:boolean;seventhTurn:NativeTurnSnapshot;
    eighthEndTurnResult:boolean;eighthTurn:NativeTurnSnapshot;
    ninthEndTurnResult:boolean;ninthTurn:NativeTurnSnapshot;
    ninthAiTrace:unknown;tenthEndTurnResult:boolean;
    tenthTurn:NativeTurnSnapshot;tenthAiTrace:unknown;
    eleventhEndTurnResult:boolean;eleventhTurn:NativeTurnSnapshot;
    twelfthEndTurnResult:boolean;twelfthTurn:NativeTurnSnapshot;
    thirteenthEndTurnResult:boolean;thirteenthTurn:NativeTurnSnapshot;
    extendedTurns:NativeTurnSnapshot[];
    extendedAiTraces:unknown[];
    terminalEndTurnResult:boolean;terminalRepeatSnapshot:NativeTurnSnapshot;
  }>=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(true);
    const rngDrawTrace:Array<{
      turn:number;before:number;after:number;result:number;stack:string
    }>=[];
    const rng=port.session.rng;
    const drawRng=rng.draw.bind(rng);
    rng.draw=()=>{
      const before=rng.state>>>0;
      const result=drawRng();
      rngDrawTrace.push({
        turn:port.session.currentTurn,before,after:rng.state>>>0,result,
        stack:String(new Error().stack??'')
      });
      return result;
    };
    const read=async(path:string)=>new Uint8Array(
      await(await fetch(path)).arrayBuffer()
    );
    const [d,e,script]=await Promise.all([
      read('/assets/native-extracted/runtime-game/Sv06d.e5s'),
      read('/assets/native-extracted/runtime-game/Sv06e.e5s'),
      read('/assets/native-extracted/runtime-game/R_01.eex')
    ]);
    await port.session.loadNativeCampaignSave(d,e,script,6);
    await port.session.resumeNativeCampaignSave();
    if(!port.session.beginNativePartySelection()){
      throw new Error('Native sortie command did not open party selection');
    }
    const delay=(milliseconds:number)=>new Promise(resolve=>
      setTimeout(resolve,milliseconds)
    );
    for(let step=0;step<20000&&!port.session.nativePartySetupVisible
      &&port.session.busy;step++)await delay(10);
    if(!port.session.nativePartySetupVisible){
      throw new Error('Native party setup did not become visible');
    }
    const party=port.session.partySetupState;
    if(!party)throw new Error('Native party setup state is missing');
    const view=new DataView(
      party.bytes.buffer,party.bytes.byteOffset,party.bytes.byteLength
    );
    const targetCount=Math.min(
      view.getInt32(0x10c,true),party.candidates.length
    );
    for(let position=0;position<30;position++){
      if(view.getUint32(0x108,true)>=targetCount)break;
      const candidate=party.bytes[0x0a+position];
      if(candidate===undefined||candidate>=30)continue;
      if(view.getUint32(0x8c+candidate*4,true)!==0)continue;
      port.session.clickPartySetupCandidateAt(
        (position%7)*0x38+36,Math.floor(position/7)*0x48+40
      );
    }
    if(!port.session.partySetupCanConfirm()){
      throw new Error('Native party setup did not reach its required count');
    }
    port.session.confirmPartySetup();
    for(let step=0;step<30000
      &&!(port.session.battleStarted&&!port.session.busy);step++){
      await delay(10);
    }
    if(!port.session.battleStarted)throw new Error('S_01 battle did not start');
    port.session.currentSide='player';
    port.session.battleStarted=true;
    port.session.openingComplete=true;
    port.session.rng.state=987654321;
    const endTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const memory=port.state.memory;
    const bytes=(address:number,size:number):number[]=>Array.from(
      memory.bytes.subarray(
        address-memory.base,address-memory.base+size
      ) as Uint8Array
    );
    const captureTurn=():NativeTurnSnapshot=>({
      rng:port.session.rng.state>>>0,
      stateTurnByte:memory.readU8(0x004b3d0a),
      currentTurn:port.session.currentTurn,
      characters:bytes(0x004a1b68,0x200*0x48),
      common:bytes(0x004b0770,0x2a8),
      actors:bytes(0x004b2c50,0x73*0x24),
      state:bytes(0x004b3d08,1266),
      mapView:bytes(0x004b4250,84),
      unsupported:[...port.session.lastUnsupported],
      hud:{
        battleStarted:port.session.battleStarted,
        mapName:port.renderer.hudMapName,
        compactToolbar:port.renderer.hudCompactToolbar,
        storyHeaderLabels:port.renderer.hudStoryHeaderLabels
      }
    });
    const firstTurn=captureTurn();
    const secondEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const secondTurn=captureTurn();
    const thirdEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const thirdTurn=captureTurn();
    const fourthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const fourthTurn=captureTurn();
    const fifthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const fifthTurn=captureTurn();
    const sixthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const sixthTurn=captureTurn();
    const seventhEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const seventhTurn=captureTurn();
    const eighthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const eighthTurn=captureTurn();
    const ninthTraceStart={
      inlineAttacks:port.session.nativeAiInlineAttackTrace.length,
      inlineEffects:port.session.nativeAiInlineEffectTrace.length,
      targetScores:port.session.nativeAiTargetScoreTrace.length,
      effectWrites:port.session.nativeAiEffectStateWrites.length,
      mouseGates:port.session.nativeAiMouseGateTrace.length,
      combat:port.session.nativeCombatTrace.length,
      planning:port.session.nativeAiPlanningTrace.length
    };
    const ninthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const ninthAiTrace={
      inlineAttacks:[...port.session.nativeAiInlineAttackTrace],
      inlineEffects:[...port.session.nativeAiInlineEffectTrace],
      targetScores:[...port.session.nativeAiTargetScoreTrace],
      movementScores:[...port.session.lastAiMovementScores],
      effectWrites:[...port.session.nativeAiEffectStateWrites],
      deferredLeaves:[...port.session.nativeAiDeferredLeaves],
      unsupportedLeaves:[...port.session.nativeAiUnsupportedLeaves],
      lastAction:port.session.lastAiAction,
      lastTargetScores:port.session.lastAiTargetScores,
      turn: {
        inlineAttacks:port.session.nativeAiInlineAttackTrace.slice(
          ninthTraceStart.inlineAttacks
        ),
        inlineEffects:port.session.nativeAiInlineEffectTrace.slice(
          ninthTraceStart.inlineEffects
        ),
        targetScores:port.session.nativeAiTargetScoreTrace.slice(
          ninthTraceStart.targetScores
        ),
        effectWrites:port.session.nativeAiEffectStateWrites.slice(
          ninthTraceStart.effectWrites
        ),
        mouseGates:port.session.nativeAiMouseGateTrace.slice(
          ninthTraceStart.mouseGates
        ),
        combat:port.session.nativeCombatTrace.slice(
          ninthTraceStart.combat
        ),
        planning:port.session.nativeAiPlanningTrace.slice(
          ninthTraceStart.planning
        )
      }
    };
    const ninthTurn=captureTurn();
    const tenthTraceStart={
      inlineAttacks:port.session.nativeAiInlineAttackTrace.length,
      inlineEffects:port.session.nativeAiInlineEffectTrace.length,
      targetScores:port.session.nativeAiTargetScoreTrace.length,
      effectWrites:port.session.nativeAiEffectStateWrites.length,
      mouseGates:port.session.nativeAiMouseGateTrace.length,
      combat:port.session.nativeCombatTrace.length,
      planning:port.session.nativeAiPlanningTrace.length
    };
    const tenthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const tenthTurn=captureTurn();
    const tenthAiTrace={
      inlineAttacks:port.session.nativeAiInlineAttackTrace.slice(
        tenthTraceStart.inlineAttacks
      ),
      inlineEffects:port.session.nativeAiInlineEffectTrace.slice(
        tenthTraceStart.inlineEffects
      ),
      targetScores:port.session.nativeAiTargetScoreTrace.slice(
        tenthTraceStart.targetScores
      ),
      movementScores:[...port.session.lastAiMovementScores],
      effectWrites:port.session.nativeAiEffectStateWrites.slice(
        tenthTraceStart.effectWrites
      ),
      deferredLeaves:[...port.session.nativeAiDeferredLeaves],
      unsupportedLeaves:[...port.session.nativeAiUnsupportedLeaves],
      lastAction:port.session.lastAiAction,
      lastTargetScores:port.session.lastAiTargetScores,
      turn:{
        inlineAttacks:port.session.nativeAiInlineAttackTrace.slice(
          tenthTraceStart.inlineAttacks
        ),
        inlineEffects:port.session.nativeAiInlineEffectTrace.slice(
          tenthTraceStart.inlineEffects
        ),
        targetScores:port.session.nativeAiTargetScoreTrace.slice(
          tenthTraceStart.targetScores
        ),
        effectWrites:port.session.nativeAiEffectStateWrites.slice(
          tenthTraceStart.effectWrites
        ),
        mouseGates:port.session.nativeAiMouseGateTrace.slice(
          tenthTraceStart.mouseGates
        ),
        combat:port.session.nativeCombatTrace.slice(
          tenthTraceStart.combat
        ),
        planning:port.session.nativeAiPlanningTrace.slice(
          tenthTraceStart.planning
        )
      }
    };
    const eleventhEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const eleventhTurn=captureTurn();
    const twelfthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const twelfthTurn=captureTurn();
    const thirteenthEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const thirteenthTurn=captureTurn();
    const extendedTurns:NativeTurnSnapshot[]=[];
    const extendedAiTraces:unknown[]=[];
    for(let turn=14;turn<=20;turn++){
      const rngDrawStart=rngDrawTrace.length;
      const traceStart={
        inlineAttacks:port.session.nativeAiInlineAttackTrace.length,
        inlineEffects:port.session.nativeAiInlineEffectTrace.length,
        targetScores:port.session.nativeAiTargetScoreTrace.length,
        effectWrites:port.session.nativeAiEffectStateWrites.length,
        mouseGates:port.session.nativeAiMouseGateTrace.length,
        combat:port.session.nativeCombatTrace.length,
        planning:port.session.nativeAiPlanningTrace.length
      };
      const ended=await port.session.endTurn();
      if(!ended)break;
      for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
      extendedTurns.push(captureTurn());
      extendedAiTraces.push({
        turn,
        inlineAttacks:port.session.nativeAiInlineAttackTrace.slice(
          traceStart.inlineAttacks),
        inlineEffects:port.session.nativeAiInlineEffectTrace.slice(
          traceStart.inlineEffects),
        targetScores:port.session.nativeAiTargetScoreTrace.slice(
          traceStart.targetScores),
        effectWrites:port.session.nativeAiEffectStateWrites.slice(
          traceStart.effectWrites),
        mouseGates:port.session.nativeAiMouseGateTrace.slice(
          traceStart.mouseGates),
        combat:port.session.nativeCombatTrace.slice(traceStart.combat),
        planning:port.session.nativeAiPlanningTrace.slice(
          traceStart.planning),
        movementScores:[...port.session.lastAiMovementScores],
        lastAction:port.session.lastAiAction,
        lastTargetScores:port.session.lastAiTargetScores,
        rngDraws:rngDrawTrace.slice(rngDrawStart)
      });
    }
    // Native 0x44EEC5 has already written state +0x01 = 3 when the turn limit
    // is reached. A further command must be rejected rather than starting a
    // second player pass against the retired session.
    const terminalEndTurnResult=await port.session.endTurn();
    for(let step=0;step<30000&&port.session.busy;step++)await delay(10);
    const terminalRepeatSnapshot=captureTurn();
    return{
      endTurnResult,firstTurn,secondEndTurnResult,secondTurn,
      thirdEndTurnResult,thirdTurn,fourthEndTurnResult,fourthTurn,
      fifthEndTurnResult,fifthTurn,sixthEndTurnResult,
      sixthTurn,seventhEndTurnResult,seventhTurn,eighthEndTurnResult,
      eighthTurn,ninthEndTurnResult,ninthTurn,ninthAiTrace,
      tenthEndTurnResult,tenthTurn,tenthAiTrace,
      eleventhEndTurnResult,eleventhTurn,
      twelfthEndTurnResult,twelfthTurn,
      thirteenthEndTurnResult,thirteenthTurn,extendedTurns,extendedAiTraces,
      terminalEndTurnResult,terminalRepeatSnapshot
    };
  });

  const outputPath=process.env.R01_TWENTY_TURN_OUTPUT
    ??process.env.R01_THIRTEEN_TURN_OUTPUT
    ??process.env.R01_TEN_TURN_OUTPUT
    ??process.env.R01_NINE_TURN_OUTPUT;
  if(outputPath)writeFileSync(outputPath,JSON.stringify(result));

  expect(result.endTurnResult).toBe(true);
  expect(result.firstTurn.rng).toBe(587509361);
  expect(result.firstTurn.unsupported).toEqual([]);
  expect(result.firstTurn.hud).toEqual({
    battleStarted:true,mapName:battleMapNames[1],
    compactToolbar:true,storyHeaderLabels:false
  });
  expect(Buffer.from(result.firstTurn.characters)).toEqual(readFileSync(
    `${nativeDir}/post-player-command-109-characters.bin`
  ));
  expect(Buffer.from(result.firstTurn.common)).toEqual(readFileSync(
    `${nativeDir}/post-player-command-109-common.bin`
  ));
  expect(Buffer.from(result.firstTurn.actors)).toEqual(readFileSync(
    `${nativeDir}/post-player-command-109-actor-records.bin`
  ));
  expect(result.secondEndTurnResult).toBe(true);
  expect(result.secondTurn).toMatchObject({
    rng:588577131,stateTurnByte:2,currentTurn:2,unsupported:[]
  });
  expect(Buffer.from(result.secondTurn.characters)).toEqual(readFileSync(
    `${nativeTurnTwoDir}/post-player-followup-command-109-characters.bin`
  ));
  expect(Buffer.from(result.secondTurn.common)).toEqual(readFileSync(
    `${nativeTurnTwoDir}/post-player-followup-command-109-common.bin`
  ));
  expect(Buffer.from(result.secondTurn.actors)).toEqual(readFileSync(
    `${nativeTurnTwoDir}/post-player-followup-command-109-actor-records.bin`
  ));
  const nativeState=[...readFileSync(
    `${nativeTurnTwoDir}/post-player-followup-command-109-state.bin`
  )];
  const comparableState=(state:number[])=>{
    const copy=[...state];
    // +5 is the 0x406730 animation phase and +18 is the four-frame weather
    // phase. Both advance with display cadence rather than gameplay state.
    copy[5]=0;copy[24]=0;
    return copy;
  };
  expect(comparableState(result.secondTurn.state)).toEqual(
    comparableState(nativeState)
  );
  const nativeMapView=[...readFileSync(
    `${nativeTurnTwoDir}/post-player-followup-command-109-map-view.bin`
  )];
  // Camera dwords are gameplay state; the remaining map-view bytes contain
  // host desktop/work-area and transient presentation fields.
  expect(result.secondTurn.mapView.slice(4,12)).toEqual(
    nativeMapView.slice(4,12)
  );
  expect(result.thirdEndTurnResult).toBe(true);
  expect(result.thirdTurn).toMatchObject({
    rng:3234693653,stateTurnByte:3,currentTurn:3,unsupported:[]
  });
  expect(Buffer.from(result.thirdTurn.characters)).toEqual(readFileSync(
    `${nativeTurnThreeDir}/post-player-followup-2-command-109-characters.bin`
  ));
  expect(Buffer.from(result.thirdTurn.common)).toEqual(readFileSync(
    `${nativeTurnThreeDir}/post-player-followup-2-command-109-common.bin`
  ));
  expect(Buffer.from(result.thirdTurn.actors)).toEqual(readFileSync(
    `${nativeTurnThreeDir}/post-player-followup-2-command-109-actor-records.bin`
  ));
  const nativeThirdState=[...readFileSync(
    `${nativeTurnThreeDir}/post-player-followup-2-command-109-state.bin`
  )];
  expect(comparableState(result.thirdTurn.state)).toEqual(
    comparableState(nativeThirdState)
  );
  const nativeThirdMapView=[...readFileSync(
    `${nativeTurnThreeDir}/post-player-followup-2-command-109-map-view.bin`
  )];
  expect(result.thirdTurn.mapView.slice(4,12)).toEqual(
    nativeThirdMapView.slice(4,12)
  );
  expect(result.fourthEndTurnResult).toBe(true);
  expect(result.fourthTurn).toMatchObject({
    rng:129175155,stateTurnByte:4,currentTurn:4,unsupported:[]
  });
  expect(Buffer.from(result.fourthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnFourDir}/post-player-followup-3-command-109-characters.bin`
  ));
  expect(Buffer.from(result.fourthTurn.common)).toEqual(readFileSync(
    `${nativeTurnFourDir}/post-player-followup-3-command-109-common.bin`
  ));
  expect(Buffer.from(result.fourthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnFourDir}/post-player-followup-3-command-109-actor-records.bin`
  ));
  const nativeFourthState=[...readFileSync(
    `${nativeTurnFourDir}/post-player-followup-3-command-109-state.bin`
  )];
  expect(comparableState(result.fourthTurn.state)).toEqual(
    comparableState(nativeFourthState)
  );
  const nativeFourthMapView=[...readFileSync(
    `${nativeTurnFourDir}/post-player-followup-3-command-109-map-view.bin`
  )];
  expect(result.fourthTurn.mapView.slice(4,12)).toEqual(
    nativeFourthMapView.slice(4,12)
  );
  expect(result.fifthEndTurnResult).toBe(true);
  expect(result.fifthTurn).toMatchObject({
    rng:1196232886,stateTurnByte:5,currentTurn:5,unsupported:[]
  });
  expect(Buffer.from(result.fifthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnFiveDir}/post-player-followup-4-command-109-characters.bin`
  ));
  expect(Buffer.from(result.fifthTurn.common)).toEqual(readFileSync(
    `${nativeTurnFiveDir}/post-player-followup-4-command-109-common.bin`
  ));
  expect(Buffer.from(result.fifthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnFiveDir}/post-player-followup-4-command-109-actor-records.bin`
  ));
  const nativeFifthState=[...readFileSync(
    `${nativeTurnFiveDir}/post-player-followup-4-command-109-state.bin`
  )];
  expect(comparableState(result.fifthTurn.state)).toEqual(
    comparableState(nativeFifthState)
  );
  const nativeFifthMapView=[...readFileSync(
    `${nativeTurnFiveDir}/post-player-followup-4-command-109-map-view.bin`
  )];
  expect(result.fifthTurn.mapView.slice(4,12)).toEqual(
    nativeFifthMapView.slice(4,12)
  );
  expect(result.sixthEndTurnResult).toBe(true);
  expect(result.sixthTurn).toMatchObject({
    rng:10606773,stateTurnByte:6,currentTurn:6,unsupported:[]
  });
  expect(Buffer.from(result.sixthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnSixDir}/post-player-followup-5-command-109-characters.bin`
  ));
  expect(Buffer.from(result.sixthTurn.common)).toEqual(readFileSync(
    `${nativeTurnSixDir}/post-player-followup-5-command-109-common.bin`
  ));
  expect(Buffer.from(result.sixthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnSixDir}/post-player-followup-5-command-109-actor-records.bin`
  ));
  const nativeSixthState=[...readFileSync(
    `${nativeTurnSixDir}/post-player-followup-5-command-109-state.bin`
  )];
  expect(comparableState(result.sixthTurn.state)).toEqual(
    comparableState(nativeSixthState)
  );
  const nativeSixthMapView=[...readFileSync(
    `${nativeTurnSixDir}/post-player-followup-5-command-109-map-view.bin`
  )];
  expect(result.sixthTurn.mapView.slice(4,12)).toEqual(
    nativeSixthMapView.slice(4,12)
  );
  expect(result.seventhEndTurnResult).toBe(true);
  expect(result.seventhTurn).toMatchObject({
    rng:1862748578,stateTurnByte:7,currentTurn:7,unsupported:[]
  });
  expect(Buffer.from(result.seventhTurn.characters)).toEqual(readFileSync(
    `${nativeTurnSevenDir}/post-player-followup-6-command-109-characters.bin`
  ));
  expect(Buffer.from(result.seventhTurn.common)).toEqual(readFileSync(
    `${nativeTurnSevenDir}/post-player-followup-6-command-109-common.bin`
  ));
  expect(Buffer.from(result.seventhTurn.actors)).toEqual(readFileSync(
    `${nativeTurnSevenDir}/post-player-followup-6-command-109-actor-records.bin`
  ));
  const nativeSeventhState=[...readFileSync(
    `${nativeTurnSevenDir}/post-player-followup-6-command-109-state.bin`
  )];
  expect(comparableState(result.seventhTurn.state)).toEqual(
    comparableState(nativeSeventhState)
  );
  const nativeSeventhMapView=[...readFileSync(
    `${nativeTurnSevenDir}/post-player-followup-6-command-109-map-view.bin`
  )];
  expect(result.seventhTurn.mapView.slice(4,12)).toEqual(
    nativeSeventhMapView.slice(4,12)
  );
  expect(result.eighthEndTurnResult).toBe(true);
  expect(result.eighthTurn).toMatchObject({
    rng:2588520780,stateTurnByte:8,currentTurn:8,unsupported:[]
  });
  expect(Buffer.from(result.eighthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnEightDir}/post-player-followup-7-command-109-characters.bin`
  ));
  expect(Buffer.from(result.eighthTurn.common)).toEqual(readFileSync(
    `${nativeTurnEightDir}/post-player-followup-7-command-109-common.bin`
  ));
  expect(Buffer.from(result.eighthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnEightDir}/post-player-followup-7-command-109-actor-records.bin`
  ));
  const nativeEighthState=[...readFileSync(
    `${nativeTurnEightDir}/post-player-followup-7-command-109-state.bin`
  )];
  expect(comparableState(result.eighthTurn.state)).toEqual(
    comparableState(nativeEighthState)
  );
  const nativeEighthMapView=[...readFileSync(
    `${nativeTurnEightDir}/post-player-followup-7-command-109-map-view.bin`
  )];
  expect(result.eighthTurn.mapView.slice(4,12)).toEqual(
    nativeEighthMapView.slice(4,12)
  );
  expect(result.ninthEndTurnResult).toBe(true);
  expect(result.ninthTurn).toMatchObject({
    rng:3765667860,stateTurnByte:9,currentTurn:9,unsupported:[]
  });
  expect(Buffer.from(result.ninthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnNineDir}/post-player-followup-8-command-109-characters.bin`
  ));
  expect(Buffer.from(result.ninthTurn.common)).toEqual(readFileSync(
    `${nativeTurnNineDir}/post-player-followup-8-command-109-common.bin`
  ));
  expect(Buffer.from(result.ninthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnNineDir}/post-player-followup-8-command-109-actor-records.bin`
  ));
  const nativeNinthState=[...readFileSync(
    `${nativeTurnNineDir}/post-player-followup-8-command-109-state.bin`
  )];
  expect(comparableState(result.ninthTurn.state)).toEqual(
    comparableState(nativeNinthState)
  );
  const nativeNinthMapView=[...readFileSync(
    `${nativeTurnNineDir}/post-player-followup-8-command-109-map-view.bin`
  )];
  expect(result.ninthTurn.mapView.slice(4,12)).toEqual(
    nativeNinthMapView.slice(4,12)
  );
  expect(result.tenthEndTurnResult).toBe(true);
  expect(result.tenthTurn).toMatchObject({
    rng:242288207,stateTurnByte:10,currentTurn:10,unsupported:[]
  });
  expect(Buffer.from(result.tenthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnTenDir}/post-player-followup-9-command-109-characters.bin`
  ));
  expect(Buffer.from(result.tenthTurn.common)).toEqual(readFileSync(
    `${nativeTurnTenDir}/post-player-followup-9-command-109-common.bin`
  ));
  expect(Buffer.from(result.tenthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnTenDir}/post-player-followup-9-command-109-actor-records.bin`
  ));
  const nativeTenthState=[...readFileSync(
    `${nativeTurnTenDir}/post-player-followup-9-command-109-state.bin`
  )];
  expect(comparableState(result.tenthTurn.state)).toEqual(
    comparableState(nativeTenthState)
  );
  const nativeTenthMapView=[...readFileSync(
    `${nativeTurnTenDir}/post-player-followup-9-command-109-map-view.bin`
  )];
  expect(result.tenthTurn.mapView.slice(4,12)).toEqual(
    nativeTenthMapView.slice(4,12)
  );
  expect(result.eleventhEndTurnResult).toBe(true);
  expect(result.eleventhTurn).toMatchObject({
    rng:1145498986,stateTurnByte:11,currentTurn:11,unsupported:[]
  });
  expect(Buffer.from(result.eleventhTurn.characters)).toEqual(readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-10-command-109-characters.bin`
  ));
  expect(Buffer.from(result.eleventhTurn.common)).toEqual(readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-10-command-109-common.bin`
  ));
  expect(Buffer.from(result.eleventhTurn.actors)).toEqual(readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-10-command-109-actor-records.bin`
  ));
  const nativeEleventhState=[...readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-10-command-109-state.bin`
  )];
  expect(comparableState(result.eleventhTurn.state)).toEqual(
    comparableState(nativeEleventhState)
  );
  const nativeEleventhMapView=[...readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-10-command-109-map-view.bin`
  )];
  expect(result.eleventhTurn.mapView.slice(4,12)).toEqual(
    nativeEleventhMapView.slice(4,12)
  );
  expect(result.twelfthEndTurnResult).toBe(true);
  expect(result.twelfthTurn).toMatchObject({
    rng:2464548805,stateTurnByte:12,currentTurn:12,unsupported:[]
  });
  expect(Buffer.from(result.twelfthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-11-command-109-characters.bin`
  ));
  expect(Buffer.from(result.twelfthTurn.common)).toEqual(readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-11-command-109-common.bin`
  ));
  expect(Buffer.from(result.twelfthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-11-command-109-actor-records.bin`
  ));
  const nativeTwelfthState=[...readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-11-command-109-state.bin`
  )];
  expect(comparableState(result.twelfthTurn.state)).toEqual(
    comparableState(nativeTwelfthState)
  );
  const nativeTwelfthMapView=[...readFileSync(
    `${nativeTurnElevenTwelveDir}/post-player-followup-11-command-109-map-view.bin`
  )];
  expect(result.twelfthTurn.mapView.slice(4,12)).toEqual(
    nativeTwelfthMapView.slice(4,12)
  );
  expect(result.thirteenthEndTurnResult).toBe(true);
  expect(result.thirteenthTurn).toMatchObject({
    rng:2652438124,stateTurnByte:13,currentTurn:13,unsupported:[]
  });
  expect(Buffer.from(result.thirteenthTurn.characters)).toEqual(readFileSync(
    `${nativeTurnThirteenDir}/post-player-followup-12-command-109-characters.bin`
  ));
  expect(Buffer.from(result.thirteenthTurn.common)).toEqual(readFileSync(
    `${nativeTurnThirteenDir}/post-player-followup-12-command-109-common.bin`
  ));
  expect(Buffer.from(result.thirteenthTurn.actors)).toEqual(readFileSync(
    `${nativeTurnThirteenDir}/post-player-followup-12-command-109-actor-records.bin`
  ));
  const nativeThirteenthState=[...readFileSync(
    `${nativeTurnThirteenDir}/post-player-followup-12-command-109-state.bin`
  )];
  expect(comparableState(result.thirteenthTurn.state)).toEqual(
    comparableState(nativeThirteenthState)
  );
  const nativeThirteenthMapView=[...readFileSync(
    `${nativeTurnThirteenDir}/post-player-followup-12-command-109-map-view.bin`
  )];
  expect(result.thirteenthTurn.mapView.slice(4,12)).toEqual(
    nativeThirteenthMapView.slice(4,12)
  );
  expect(result.extendedTurns).toHaveLength(7);
  expect(result.terminalEndTurnResult).toBe(false);
  expect(result.terminalRepeatSnapshot).toMatchObject({
    rng:result.extendedTurns.at(-1)!.rng,
    stateTurnByte:20,currentTurn:20,unsupported:[]
  });
  const extendedAiTraces=result.extendedAiTraces as Array<{
    turn:number;rngDraws:Array<{before:number;after:number}>;
  }>;
  const turn17Trace=extendedAiTraces.find(row=>row.turn===17)!;
  expect(turn17Trace.rngDraws.map(row=>[row.before,row.after])).toEqual(
    nativeTurn17RngCalls.draws.map(row=>[row.before,row.after])
  );
  expect(turn17Trace.rngDraws[0]!.before).toBe(nativeTurn17RngCalls.startRng);
  expect(turn17Trace.rngDraws.at(-1)!.after).toBe(nativeTurn17RngCalls.endRng);
  const extendedRngs=[2947893142,2673137075,3205942437,
    1000619015,2719341728,1938630933,3161339127];
  for(let index=0;index<7;index++){
    const turn=14+index;
    const prefix=`post-player-followup-${turn-1}-command-109`;
    const snapshot=result.extendedTurns[index]!;
    expect(snapshot).toMatchObject({
      rng:extendedRngs[index],stateTurnByte:turn,
      currentTurn:turn,unsupported:[]
    });
    expect(Buffer.from(snapshot.characters),`turn ${turn} characters`)
      .toEqual(readFileSync(
        `${nativeTurnTwentyDir}/${prefix}-characters.bin`
      ));
    expect(Buffer.from(snapshot.common),`turn ${turn} common`)
      .toEqual(readFileSync(
        `${nativeTurnTwentyDir}/${prefix}-common.bin`
      ));
    expect(Buffer.from(snapshot.actors),`turn ${turn} actors`)
      .toEqual(readFileSync(
        `${nativeTurnTwentyDir}/${prefix}-actor-records.bin`
      ));
    const nativeState=[...readFileSync(
      `${nativeTurnTwentyDir}/${prefix}-state.bin`
    )];
    expect(comparableState(snapshot.state),`turn ${turn} state`)
      .toEqual(comparableState(nativeState));
    const nativeMapView=[...readFileSync(
      `${nativeTurnTwentyDir}/${prefix}-map-view.bin`
    )];
    expect(snapshot.mapView.slice(4,12),`turn ${turn} camera`)
      .toEqual(nativeMapView.slice(4,12));
  }
  expect(errors).toEqual([]);
});
