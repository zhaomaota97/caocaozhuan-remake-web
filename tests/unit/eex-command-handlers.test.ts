import {describe,expect,it} from 'vitest';
import {
  nativeEexActorSelectionHandler,nativeEexFlagHandler,nativeEexMusicHandler,
  nativeEexScriptModeHandler,nativeEexSoundHandler,nativeEexTerrainHandler,
  nativeEexWaitHandler
} from '../../src/native/script/eexCommandHandlers';
import {
  nativeEexActorEffectHandler,nativeEexAreaEffectHandler83
} from '../../src/native/script/handlers';

describe('native discrete EEX command handlers',()=>{
  it('preserves wait, flags and script mode reads',()=>{
    expect(nativeEexWaitHandler(12)).toEqual({status:1,ticks:24});
    expect(nativeEexWaitHandler(0x80000000)).toEqual({status:5});
    expect(nativeEexFlagHandler(7,1)).toEqual({status:1,index:7,value:1});
    expect(nativeEexFlagHandler(7,0)).toEqual({status:1,index:7,value:0});
    expect(nativeEexFlagHandler(0x80000000,1)).toEqual({status:5});
    const common={bytes:new Uint8Array(8)};
    const runtimeMode={bytes:Uint8Array.of(0)};
    let refreshes=0;
    expect(nativeEexScriptModeHandler(
      3,common,runtimeMode,()=>{refreshes++;}
    )).toEqual({status:1,mode:3});
    expect(new DataView(common.bytes.buffer).getUint16(2,true)).toBe(3);
    expect(refreshes).toBe(0);
    nativeEexScriptModeHandler(
      0,common,{bytes:Uint8Array.of(2)},()=>{refreshes++;}
    );
    expect(refreshes).toBe(1);
    expect(nativeEexScriptModeHandler(
      0x8000,common,runtimeMode,()=>{}
    )).toEqual({status:5});
  });

  it('preserves terrain, sound, music and actor selection semantics',()=>{
    expect(nativeEexTerrainHandler([4,3,1,0xffff,9],true)).toEqual({
      status:1,
      command:{x:4,y:3,variant:1,modeA:0,modeB:9}
    });
    expect(nativeEexTerrainHandler([4,3,0x8000,0,0],true)).toEqual({status:5});
    expect(nativeEexTerrainHandler([4,3,1,0xffff,9],false)).toEqual({status:1});
    expect(nativeEexSoundHandler(9,1)).toEqual({status:1,id:9,mode:1});
    expect(nativeEexSoundHandler(0x8000,1)).toEqual({status:5});
    expect(nativeEexMusicHandler(255)).toEqual({status:1,track:0});
    expect(nativeEexMusicHandler(20)).toEqual({status:1,track:22});
    expect(nativeEexMusicHandler(0x8000)).toEqual({status:5});
    expect(nativeEexActorSelectionHandler(32)).toEqual({
      status:1,dismissUnitId:32
    });
    expect(nativeEexActorSelectionHandler(0x200)).toEqual({status:0});
    expect(nativeEexActorSelectionHandler(0x8000)).toEqual({status:5});
  });

  it('preserves opcode 49/83 single and area retirement parameters',()=>{
    expect(nativeEexActorEffectHandler(
      0,32,0,0,0,0,0xffff,true,[32],0
    )).toEqual({kind:'single',actorId:32,param1:1,param2:0});
    expect(nativeEexActorEffectHandler(
      1,32,2,3,4,5,2,true,[32],0
    )).toEqual({
      kind:'area',left:2,top:3,right:4,bottom:5,
      directionFilter:2,param1:1,param2:0
    });
    expect(nativeEexActorEffectHandler(
      0,0xb5,0,0,0,0,0xffff,false,[32],0
    )).toEqual({kind:'clearEffect',identity:0x10b5});
    expect(nativeEexAreaEffectHandler83(
      0,32,0,0,0,0,0xffff,1,true,[32],0
    )).toEqual({kind:'single',actorId:32,param1:0,param2:1});
    expect(nativeEexAreaEffectHandler83(
      2,32,2,3,4,5,0xffff,1,true,[32],0
    )).toEqual({
      kind:'area',left:2,top:3,right:4,bottom:5,
      directionFilter:6,param1:1,param2:0
    });
  });
});
