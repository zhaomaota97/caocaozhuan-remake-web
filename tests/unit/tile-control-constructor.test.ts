import {expect,it} from 'vitest';
import {
  nativeInitializeTileControl47b2d0,nativeInitializeTileControl47b350
} from '../../src/native/functions/ownerDraw';

it('constructs 0x47B2D0 and 0x47B350 tile controls',()=>{
  for(const [initialize,vtable,hasField14] of [
    [nativeInitializeTileControl47b2d0,0x004876d0,true],
    [nativeInitializeTileControl47b350,0x004876e0,false]
  ] as const){
    const state={
      currentVtable:0,window:1,oldWindowProc:2,controller:'controller',
      tile:{bytes:new Uint8Array(0x38).fill(0xff)},
      field0c:9,field14:9
    };
    const global={count:0};
    initialize(state,global);
    expect(state.currentVtable).toBe(vtable);
    expect(state.window).toBe(0);
    expect(state.oldWindowProc).toBe(0);
    expect(state.field0c).toBe(0);
    expect(global.count).toBe(1);
    expect(state.tile.bytes.slice(0,28).every(value=>value===0)).toBe(true);
    if(hasField14)expect(state.field14).toBe(0);
  }
});
