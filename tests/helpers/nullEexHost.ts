import type {EexEventHost} from '../../src/native/script/runner';

export function nullEexHost():EexEventHost{
  return {
    evaluate:()=>true,
    actorIdAtSlot:slot=>slot+100,
    actorStatusClassAtSlot:()=>3,
    actorIdentities:()=>[],
    actorsForEex:()=>[],
    currentActorSlot:()=>0,
    mapSize:()=>({width:32,height:32}),
    showActor:async()=>{},showActorByIndex:async()=>{},showBattleText:async()=>{},
    applyEffect:()=>{},actorEffect:async()=>{},resetBattlefield:async()=>{},
    prepareMcall:async()=>{},playPreparedMcall:async()=>{},setMusic:async()=>{},
    healAll:()=>{},applyVictoryReward:()=>{},finishBattle:async()=>{},
    setBattleState:()=>{},grantItem:()=>{},dialogue:async()=>{},orient:async()=>{},
    moveActor:async()=>{},setTerrain:async()=>{},actorAction:async()=>{},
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
    applyUiParameter:()=>{},setActorStatusByUnitId:()=>{},
    setConfigByte:()=>{},setConfigText:()=>{},
    duelCommand:async()=>{},
    setScriptFlag:()=>{},wait:async()=>{}
  };
}
