import {describe,expect,it} from 'vitest';
import {
  nativeEexBattleTextAltHandler,nativeEexClearInterpreterTableHandler,
  nativeEexClearPresentationHandler,nativeEexConditionalTextHandler,
  nativeEexConsumeEventFlagHandler,nativeEexDwordEqualsHandler,
  nativeEexPositionedTextHandler,nativeEexScenarioTextHandler,
  nativeEexSceneModeRefreshHandler,nativeEexSceneRefreshHandler,
  nativeEexSelectionEqualsHandler,nativeEexStringValidationHandler
} from '../../src/native/script/eexExtendedHandlers';

describe('extended native EEX handlers',()=>{
  it('preserves text parameter reads and conditional visibility',()=>{
    const text=Uint8Array.from([1,2,3]);
    expect(nativeEexStringValidationHandler(text)).toEqual({status:1,text});
    expect(nativeEexPositionedTextHandler(text)).toEqual({status:1,text});
    expect(nativeEexBattleTextAltHandler(text)).toEqual({status:1,text});
    expect(nativeEexScenarioTextHandler(text)).toEqual({status:1,text});
    expect(nativeEexConditionalTextHandler(text,true)).toEqual({status:1,text});
    expect(nativeEexConditionalTextHandler(text,false)).toEqual({status:1});
    for(const handler of [
      nativeEexStringValidationHandler,nativeEexPositionedTextHandler,
      nativeEexBattleTextAltHandler,nativeEexScenarioTextHandler
    ])expect(handler(0x80000000)).toEqual({status:5});
  });

  it('preserves comparisons, event consumption and table reset',()=>{
    expect(nativeEexSelectionEqualsHandler(7,7)).toBe(true);
    expect(nativeEexSelectionEqualsHandler(7,8)).toBe(false);
    expect(nativeEexSelectionEqualsHandler(0x8000,0)).toBe(5);
    expect(nativeEexDwordEqualsHandler(0x12345678,0x12345678)).toBe(true);
    expect(nativeEexDwordEqualsHandler(1,2)).toBe(false);
    expect(nativeEexDwordEqualsHandler(0x80000000,0)).toBe(5);
    expect(nativeEexConsumeEventFlagHandler(1)).toEqual({consumed:true,next:0});
    expect(nativeEexConsumeEventFlagHandler(0)).toEqual({consumed:false,next:0});
    const table=new Uint32Array(256).fill(0xa5a5a5a5);
    expect(nativeEexClearInterpreterTableHandler(table)).toBe(1);
    expect(table.every(value=>value===0)).toBe(true);
    expect(nativeEexSceneRefreshHandler()).toBe(1);
    expect(nativeEexSceneModeRefreshHandler()).toBe(1);
    expect(nativeEexClearPresentationHandler()).toBe(1);
  });
});
