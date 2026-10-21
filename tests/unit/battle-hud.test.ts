import {describe,expect,it} from 'vitest';
import {
  NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT,NATIVE_BATTLE_HUD_LAYOUT,
  nativeRefreshBattleHud
} from '../../src/native/functions/battleHud';

describe('native battle HUD',()=>{
  it('preserves the 0x47257E redraw order',()=>{
    const calls:string[]=[];
    nativeRefreshBattleHud({
      target:'main',mainWindow:'main',mapName:'map-name',
      turnName:'turn-name',smallMap:'small-map',
      dependencies:{
        invalidate:(window)=>calls.push(`invalidate:${window}`),
        update:(window)=>calls.push(`update:${window}`)
      }
    });
    expect(calls).toEqual([
      'invalidate:main','update:main',
      'invalidate:map-name','update:map-name',
      'invalidate:turn-name','update:turn-name',
      'invalidate:small-map','update:small-map'
    ]);
  });

  it('only refreshes the target when it is not the main window',()=>{
    const calls:string[]=[];
    nativeRefreshBattleHud({
      target:'turn-name',mainWindow:'main',mapName:'map-name',
      turnName:'turn-name',smallMap:'small-map',
      dependencies:{
        invalidate:(window)=>calls.push(`invalidate:${window}`),
        update:(window)=>calls.push(`update:${window}`)
      }
    });
    expect(calls).toEqual(['invalidate:turn-name','update:turn-name']);
  });

  it('retains the recovered HUD geometry and child-window count',()=>{
    expect(NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT).toBe(21);
    expect(NATIVE_BATTLE_HUD_LAYOUT.mapName).toEqual(
      {x:32,y:34,width:160,height:17}
    );
    expect(NATIVE_BATTLE_HUD_LAYOUT.headerTurnName).toEqual(
      {x:240,y:34,width:176,height:17}
    );
    expect(NATIVE_BATTLE_HUD_LAYOUT.noticeTurnName).toEqual(
      {x:0,y:0,width:436,height:100}
    );
  });
});
