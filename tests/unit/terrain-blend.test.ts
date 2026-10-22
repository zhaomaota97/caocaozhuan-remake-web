import {expect,it} from 'vitest';
import {
  nativeBlendTerrainEdges,type NativeTerrainBlendTables
} from '../../src/native/functions/terrainBlend';

function tables():NativeTerrainBlendTables{
  const palette=new Uint8Array(20*3);
  palette.set([1,2,3],3);
  palette.set([4,5,6],6);
  palette.set([2,3,4],16*3);
  palette.set([1,2,3],17*3);
  const colorIndices=new Uint8Array(0x1000).fill(0xff);
  colorIndices[2*0x100+3*0x10+4]=16;
  colorIndices[1*0x100+2*0x10+3]=17;
  return{palette,colorIndices};
}

it('preserves 0x430A76 vertical blend and output-index diagonal correction',()=>{
  const destination=new Uint8Array(8);
  nativeBlendTerrainEdges(
    Uint8Array.from([1,2]),destination,1,2,tables()
  );
  expect([...destination]).toEqual([
    1,1,16,17,
    2,2,2,2
  ]);
});

it('preserves zero-cell edge conditions without inventing a blend',()=>{
  const destination=new Uint8Array(8);
  nativeBlendTerrainEdges(
    Uint8Array.from([0,1]),destination,2,1,tables()
  );
  expect([...destination]).toEqual([
    0,0,1,1,
    0,0,1,1
  ]);
});
