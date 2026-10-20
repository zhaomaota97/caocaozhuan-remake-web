import {describe,expect,it} from 'vitest';
import {nativeEexTurnLimitCommand} from '../../src/native/script/turnLimitCommand';

describe('native turn-limit command',()=>{
  it('sets and increments the native turn limit',()=>{
    expect(nativeEexTurnLimitCommand(0,20,3,0)).toEqual({supported:true,limit:20});
    expect(nativeEexTurnLimitCommand(0,4,3,10)).toEqual({supported:false,limit:10});
    expect(nativeEexTurnLimitCommand(1,5,3,10)).toEqual({supported:true,limit:15});
    expect(nativeEexTurnLimitCommand(2,5,3,10)).toEqual({supported:false,limit:10});
  });
});
