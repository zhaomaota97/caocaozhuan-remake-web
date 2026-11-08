import {describe,expect,it} from 'vitest';
import {
  nativeEexActorActionHandler,nativeEexActorCoordinateHandler,
  nativeEexActorRectangleHandler,nativeEexActorTextHandler,
  nativeEexActorValueAltHandler,nativeEexActorValueHandler,
  nativeEexActorClassHandler,nativeEexConfigByte04Handler,
  nativeEexConfigByte11Handler,nativeEexConfigByteEqualsHandler,
  nativeEexConfigTextHandler,nativeEexFlashActorHandler,nativeEexOrientationHandler,
  nativeEexUiParameterHandler,nativeEexUnitPairHandler,
  nativeEexActorStatHandler,nativeEexCharacterByteCompareHandler,
  nativeEexCharacterByteHandler,nativeEexCharacterFlagHandler,
  nativeEexCharacterValueAltHandler,nativeEexCharacterValueHandler,
  nativeEexConfigCompareHandler,nativeEexActorRelationHandler,
  nativeEexConfigModePredicateHandler,nativeEexMapEffectCommandHandler,
  nativeEexMapObjectHandler,nativeEexResetActorTableHandler,
  nativeEexRuntimeOptionHandler,nativeEexSceneModeHandler
} from '../../src/native/script/eexAdvancedHandlers';

describe('advanced native EEX handlers',()=>{
  it('preserves UI/config reads and actor class writes',()=>{
    expect(nativeEexUiParameterHandler(9)).toEqual({status:1,value:9});
    expect(nativeEexUiParameterHandler(0x8000)).toEqual({status:5});
    expect(nativeEexActorClassHandler(17,3)).toEqual({
      status:1,command:{unitId:17,classId:3}
    });
    expect(nativeEexActorClassHandler(0x8000,3)).toEqual({status:5});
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

  it('preserves actor coordinate, value and text commands',()=>{
    expect(nativeEexActorCoordinateHandler(17,3,4,true)).toEqual({
      status:1,command:{unitId:17,x:3,y:4}
    });
    expect(nativeEexActorCoordinateHandler(17,3,4,false)).toEqual({status:0});
    expect(nativeEexActorRectangleHandler(17,3,4,5,6,true)).toEqual({
      status:1,command:{unitId:17,x:3,y:4,width:5,height:6}
    });
    expect(nativeEexActorValueHandler(17,2,3)).toEqual({
      status:1,command:{unitId:17,first:2,second:3}
    });
    expect(nativeEexActorValueAltHandler(17,2,3)).toEqual({
      status:1,command:{unitId:17,first:2,second:3}
    });
    expect(nativeEexActorValueHandler(0x200,2,3)).toEqual({status:0});
    expect(nativeEexActorTextHandler(
      Uint8Array.from([0xb2,0xdc,0x0a,0x26,0x42]),2,3,4
    )).toEqual({
      status:1,command:{text:Uint8Array.from([0xb2,0xdc]),unitId:0,first:2,second:3,third:4}
    });
  });

  it('preserves orientation, action and unit-pair commands',()=>{
    expect(nativeEexOrientationHandler([1,2,3,0xffff,0xffff,0xffff])).toEqual({
      status:1,
      command:{dialogId:1,actorId:2,mode:3,flags:[0,1,1]}
    });
    expect(nativeEexActorActionHandler(17,3,0xffff,2)).toEqual({
      status:1,command:{unitId:17,action:3,waitBefore:true,waitAfter:false}
    });
    expect(nativeEexActorActionHandler(17,0xffff,1,1)).toEqual({status:1});
    expect(nativeEexUnitPairHandler(1,2)).toBe(1);
    expect(nativeEexUnitPairHandler(1,1)).toBe(0);
    expect(nativeEexUnitPairHandler(0x200,1)).toBe(0);
    expect(nativeEexUnitPairHandler(0x8000,1)).toBe(5);
  });

  it('preserves remaining config and character command branches',()=>{
    expect(nativeEexConfigCompareHandler(0,10,0,10)).toBe(1);
    expect(nativeEexConfigCompareHandler(0,10,0,9)).toBe(0);
    expect(nativeEexConfigCompareHandler(0,10,1,9)).toBe(1);
    expect(nativeEexConfigCompareHandler(0,10,2,10)).toBe(1);
    expect(nativeEexActorStatHandler(17,2,1,5)).toEqual({
      status:1,command:{unitId:17,attribute:2,operation:1,value:5}
    });
    expect(nativeEexActorStatHandler(17,7,1,5)).toEqual({status:0});
    expect(nativeEexCharacterFlagHandler(17,2,3,false)).toEqual({
      status:1,command:{unitId:17,field:2,value:3}
    });
    expect(nativeEexCharacterFlagHandler(17,2,3,true)).toEqual({status:1});
    expect(nativeEexCharacterFlagHandler(0xffff,2,3,false)).toEqual({status:1});
    expect(nativeEexCharacterByteCompareHandler(17,3,0,3)).toBe(1);
    expect(nativeEexCharacterByteCompareHandler(17,3,1,3)).toBe(0);
    const effectTable=Array.from({length:128},()=>({bytes:new Uint8Array(0x40)}));
    effectTable[0].bytes[0x28]=0;effectTable[0].bytes[0x29]=0x80;
    effectTable[0].bytes[0x3a]=0x11;effectTable[0].bytes[0x3b]=0x10;
    let commits=0;
    expect(nativeEexCharacterValueHandler(
      17,2,3,effectTable,new Uint8Array(19*9),()=>{commits++;}
    )).toEqual({status:1,dispatchResult:0});
    expect(commits).toBe(1);
    expect(nativeEexCharacterValueAltHandler(
      17,2,effectTable,new Uint8Array(19*9),()=>{commits++;}
    )).toEqual({status:1,dispatchResult:0});
    expect(commits).toBe(2);
    expect(nativeEexCharacterByteHandler(17,0x123)).toEqual({
      status:1,unitId:17,value:0x23
    });
  });

  it('preserves scene, relation and table-reset commands',()=>{
    expect(nativeEexConfigModePredicateHandler(3,true,3)).toBe(1);
    expect(nativeEexConfigModePredicateHandler(3,false,3)).toBe(0);
    expect(nativeEexActorRelationHandler(1,2,0,true)).toBe(0);
    expect(nativeEexActorRelationHandler(1,35,0,true)).toBe(1);
    expect(nativeEexSceneModeHandler(7)).toEqual({status:1,mode:7});
    expect(nativeEexRuntimeOptionHandler(9)).toEqual({status:1,value:9});
    const scriptFlags=new Uint8Array(300).fill(1);
    const actorIds=new Int32Array(0x73).fill(7);
    const actorFlags=new Uint16Array(0x73).fill(4);
    expect(nativeEexResetActorTableHandler(
      scriptFlags,actorIds,actorFlags,[3,5,0xffff]
    )).toBe(1);
    expect(scriptFlags.subarray(0,256)).toEqual(new Uint8Array(256));
    expect([...actorIds.slice(0,4)]).toEqual([3,5,-1,-1]);
    expect(actorFlags.every(value=>value===0)).toBe(true);
    expect(nativeEexMapObjectHandler([2,3,4,5,0xffff])).toEqual({
      status:1,command:{index:2,x:3,y:4,mode:5,flag:0}
    });
    expect(nativeEexMapObjectHandler([2,3,4,5,0])).toEqual({
      status:1,command:{index:2,x:3,y:4,mode:5,flag:0}
    });
    expect(nativeEexMapObjectHandler([2,3,4,5,1])).toEqual({
      status:1,command:{index:2,x:3,y:4,mode:5,flag:1}
    });
    expect(nativeEexMapEffectCommandHandler([1,2,3,4,5,0xffff,7])).toEqual({
      status:1,command:{first:1,second:2,third:3,x:4,y:5,from:0,to:7}
    });
  });
});
