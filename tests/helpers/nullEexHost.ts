import type {EexEventHost} from '../../src/native/script/runner';

export function nullEexHost():EexEventHost{
  const actorSetupRecords=Array.from({length:0x73},()=>({
    bytes:new Uint8Array(0x40)
  }));
  for(const record of actorSetupRecords){
    new DataView(record.bytes.buffer).setUint32(0,0xffff,true);
  }
  const preapply69State={
    globals:{bytes:new Uint8Array(0x1a0)},
    preBattle:{bytes:new Uint8Array(2)},
    scenarioConfig:{bytes:new Uint8Array(0x3d0f)}
  };
  return {
    evaluate:()=>true,
    actorIdAtSlot:slot=>slot+100,
    actorStatusClassAtSlot:()=>3,
    actorIdentities:()=>[],
    actorSetupRecords:()=>actorSetupRecords,
    preapply69State:()=>preapply69State,
    preapply70State:()=>({
      records:actorSetupRecords,average:1,levelByte:0
    }),
    actorsForEex:()=>[],
    currentActorSlot:()=>0,
    mapSize:()=>({width:32,height:32}),
    showActor:async()=>{},showActorByIndex:async()=>{},
    applyScenarioPresentation:()=>true,showBattleText:async()=>{},
    applyEffect:()=>{},actorEffect:async()=>{},resetBattlefield:async()=>{},
    prepareMcall:async()=>{},playPreparedMcall:async()=>{},setMusic:async()=>{},
    healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
    leaderLevel:()=>1,presentVictoryReward:()=>{},
    useItem:()=>{},markItemDiscovered:()=>{},
    sceneMode:()=>0,
    resetSceneConfiguration:()=>{},
    setBattleState:()=>{},grantItem:()=>{},dialogue:async()=>{},orient:async()=>{},
    moveActor:async()=>{},placeActor:async()=>{},
    setTerrain:async()=>{},actorAction:async()=>{},
    flashActor:async()=>{},showMessage:async()=>{},beginBattleTransition:async()=>{},
    acceptPreappliedScenarioSetup:()=>true,applyScenarioCommand:()=>true,
    setScenarioText:()=>{},setRenderMode:()=>{},fadeTransition:async()=>{},
    choose:async()=>1,applyTerrainCommand:()=>{},applyCameraCommand:async()=>{},
    applyTurnLimit:()=>true,playScriptSound:()=>true,applyRenderMode:()=>{},
    applyScenarioConfigCommand:()=>true,
    applyPartySelectionCommand:()=>true,
    setActorVisibilityByUnitId:()=>{},flushPresentation:()=>{},setMenuCursor:()=>{},
    cleanupDefeatedActors:()=>{},clearBattleFlag10:()=>{},setScriptMode:()=>{},
    applyLevelGrowthCommand:()=>true,
    selectActor:()=>{},
    dismissStoryActor:async()=>true,
    applyUiParameter:()=>{},setActorClassByUnitId:()=>{},
    setConfigByte:()=>{},setConfigText:()=>{},
    applyPartySetupCommand:()=>true,
    clearInterpreterTable:()=>new Uint32Array(256),
    applyMapSceneCommand:()=>true,
    applyMapObjectCommand:()=>true,
    applySceneOptionCommand:()=>true,
    spawnMapEffect:async()=>{},
    applyNativeEffectTarget:async()=>{},
    clearMapEffect:()=>true,
    createStoryActor:()=>true,moveStoryActor:async()=>true,
    drawStoryActorText:async()=>true,
    effectDispatchTable:(key)=>{
      const record={bytes:new Uint8Array(0x48)};
      new DataView(record.bytes.buffer).setUint16(0x28,0x8000,true);
      new DataView(record.bytes.buffer).setUint16(
        0x3a,((key&0xffff)|0x1000)&0xffff,true
      );
      return {
        table:[record,...Array.from({length:127},()=>({bytes:new Uint8Array(0x48)}))],
        resourceDefinitions:new Uint8Array(0x10000*9),
        commit:()=>{}
      };
    },
    setCharacterByteValue:()=>true,
    applyCharacterFlagCommand:()=>true,
    applyItemSlotCommand:()=>true,
    duelCommand:async()=>{},
    setScriptFlag:()=>{},setEexChoice:()=>{},wait:async()=>{}
  };
}
