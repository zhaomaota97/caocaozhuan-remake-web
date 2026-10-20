import {describe,expect,it} from 'vitest';
import {
  nativeEexTerrainCommand,nativeTerrainOverlayRestore,nativeTerrainOverlaySet
} from '../../src/native/script/terrainCommands';

describe('native terrain overlay commands',()=>{
  it('maps native terrain token values and restore actions',()=>{
    expect(nativeTerrainOverlaySet(17,23,8,0)).toEqual({
      kind:'set',x:17,y:23,token:0,replacement:0x1a
    });
    expect(nativeTerrainOverlaySet(17,23,8,2)).toEqual({
      kind:'set',x:17,y:23,token:2,replacement:0x1b
    });
    expect(nativeTerrainOverlaySet(17,23,17,8)).toEqual({
      kind:'set',x:17,y:23,token:8,replacement:17
    });
    expect(nativeTerrainOverlayRestore(17,23,8)).toEqual({
      kind:'restore',x:17,y:23,token:8
    });
    expect(nativeEexTerrainCommand([8,0,17,17,23,0,1]))
      .toEqual({kind:'set',x:17,y:23,token:8,replacement:17});
    expect(nativeEexTerrainCommand([8,1,16,17,23,0,0]))
      .toEqual({kind:'restore',x:17,y:23,token:8});
  });
});
