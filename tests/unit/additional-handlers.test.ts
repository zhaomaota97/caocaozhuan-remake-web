import {describe,expect,it} from 'vitest';
import {
  nativeEexAlternateTextHandler,nativeEexClearBattleFlagHandler,nativeEexCursorHandler,
  nativeEexFlushPresentationHandler,nativeEexModeNineHandler,nativeEexUnitVisibilityHandler,
  nativeSelectBattleCleanupActors
} from '../../src/native/script/additionalHandlers';

describe('additional native EEX handlers',()=>{
  it('preserves text, cursor and mode parameter failures',()=>{
    expect(nativeEexAlternateTextHandler(Uint8Array.from([1,2]))).toEqual({
      status:1,text:Uint8Array.from([1,2])
    });
    expect(nativeEexAlternateTextHandler(0x80000000)).toEqual({status:5});
    expect(nativeEexCursorHandler(3,7)).toEqual({status:1,command:{x:3,y:7}});
    expect(nativeEexCursorHandler(0x80000000,7)).toEqual({status:5});
    expect(nativeEexModeNineHandler(0x1234)).toEqual({status:9,configByte4:0x34});
    expect(nativeEexModeNineHandler(0x8000)).toEqual({status:5});
    expect(nativeEexFlushPresentationHandler()).toBe(1);
  });

  it('resolves native actor visibility only through a live identity',()=>{
    const actors=[
      {slot:0,unitId:17,statusClass:0},
      {slot:1,unitId:0x1236,statusClass:2}
    ];
    expect(nativeEexUnitVisibilityHandler(0x1236,1,true,actors)).toEqual({
      status:1,command:{unitId:0x1236,visible:true}
    });
    expect(nativeEexUnitVisibilityHandler(0x1236,0,true,actors)).toEqual({
      status:1,command:{unitId:0x1236,visible:false}
    });
    expect(nativeEexUnitVisibilityHandler(0x2222,1,true,actors)).toEqual({status:1});
    expect(nativeEexUnitVisibilityHandler(0x1236,1,false,actors)).toEqual({status:1});
    expect(nativeEexUnitVisibilityHandler(0x1236,1,true,[])).toEqual({status:1});
  });

  it('selects cleanup actors and clears the native flag conditionally',()=>{
    expect(nativeSelectBattleCleanupActors([
      {slot:0,statusClass:2,state10:0},
      {slot:1,statusClass:1,state10:0},
      {slot:2,statusClass:2,state10:1},
      {slot:3,statusClass:2,state10:0}
    ])).toEqual([0,3]);
    expect(nativeEexClearBattleFlagHandler(true)).toEqual({status:1,clear:true});
    expect(nativeEexClearBattleFlagHandler(false)).toEqual({status:1,clear:false});
  });
});
