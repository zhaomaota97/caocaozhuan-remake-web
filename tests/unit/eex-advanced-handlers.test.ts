import {describe,expect,it} from 'vitest';
import {
  nativeEexActorStatusHandler,nativeEexConfigByte04Handler,
  nativeEexConfigByte11Handler,nativeEexConfigByteEqualsHandler,
  nativeEexConfigTextHandler,nativeEexFlashActorHandler,nativeEexUiParameterHandler
} from '../../src/native/script/eexAdvancedHandlers';

describe('advanced native EEX handlers',()=>{
  it('preserves UI/config reads and actor status writes',()=>{
    expect(nativeEexUiParameterHandler(9)).toEqual({status:1,value:9});
    expect(nativeEexUiParameterHandler(0x8000)).toEqual({status:5});
    expect(nativeEexActorStatusHandler(17,3)).toEqual({
      status:1,command:{unitId:17,status:3}
    });
    expect(nativeEexActorStatusHandler(0x8000,3)).toEqual({status:5});
    expect(nativeEexConfigByte11Handler(0x12f)).toEqual({status:1,value:0x2f});
    expect(nativeEexConfigByte04Handler(7)).toEqual({status:1,value:7});
    expect(nativeEexConfigByteEqualsHandler(3,true,3)).toBe(1);
    expect(nativeEexConfigByteEqualsHandler(3,false,3)).toBe(0);
  });

  it('preserves flash and config-text branches',()=>{
    expect(nativeEexFlashActorHandler(17,true)).toEqual({status:1,unitId:17});
    expect(nativeEexFlashActorHandler(17,false)).toEqual({status:0});
    expect(nativeEexFlashActorHandler(0xffff,true)).toEqual({status:0});
    expect(nativeEexFlashActorHandler(0x200,true)).toEqual({status:0});
    expect(nativeEexFlashActorHandler(0x8000,true)).toEqual({status:5});
    const text=Uint8Array.from([1,2]);
    expect(nativeEexConfigTextHandler(4,text)).toEqual({
      status:1,command:{index:4,text}
    });
    expect(nativeEexConfigTextHandler(4,0x80000000)).toEqual({status:5});
  });
});
