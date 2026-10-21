import {defineNativeFunction} from '../registry';

export type NativeBattleHudWindow=
  'main'|'map-name'|'turn-name'|'small-map';

export interface NativeBattleHudRefreshInput {
  target:NativeBattleHudWindow;
  mainWindow:NativeBattleHudWindow;
  mapName:NativeBattleHudWindow;
  turnName:NativeBattleHudWindow;
  smallMap:NativeBattleHudWindow;
  dependencies:{
    invalidate(window:NativeBattleHudWindow):void;
    update(window:NativeBattleHudWindow):void;
  };
}

/**
 * Original 0x47257E redraw pump. It always invalidates and updates the target
 * first, then repeats the pair for map name, turn name and small map when the
 * target is the main battle window.
 */
export const nativeRefreshBattleHud=defineNativeFunction(
  {
    address:'0x0047257E',
    name:'FUN_0047257e',
    evidence:'docs/native-main/pseudocode/0047257e.c'
  },
  (input:NativeBattleHudRefreshInput):void=>{
    const {dependencies}=input;
    dependencies.invalidate(input.target);
    dependencies.update(input.target);
    if(input.target!==input.mainWindow)return;
    dependencies.invalidate(input.mapName);
    dependencies.update(input.mapName);
    dependencies.invalidate(input.turnName);
    dependencies.update(input.turnName);
    dependencies.invalidate(input.smallMap);
    dependencies.update(input.smallMap);
  }
);

/**
 * Rectangles recovered from the 0x4867F0 child-window table and the dynamic
 * HexMapName/HexTurnName evidence. Weather and small-map origins remain an
 * explicit unsupported boundary because their table entries are not readable
 * from the current fixtures.
 */
export const NATIVE_BATTLE_HUD_LAYOUT={
  mapName:{x:32,y:34,width:160,height:17},
  headerTurnName:{x:240,y:34,width:176,height:17},
  noticeTurnName:{x:0,y:0,width:436,height:100},
  weather:{width:216,height:50},
  smallMap:{width:288,height:240}
} as const;

export const NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT=0x15;
