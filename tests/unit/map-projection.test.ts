import {expect,it} from 'vitest';
import {
  nativeBuildProjectionTable427b5c,nativeMapCellWord4270d3,
  nativeProjectMapPosition4272c5
} from '../../src/native/functions/mapProjection';

function projectionHost(dimensions:Record<number,number>,word=0x1234){
  return {
    allocate:()=>0,
    dimension:(kind:number)=>dimensions[kind]??0,
    mapWord:(_pointer:number)=>word
  };
}

it('bounds and reads the 0x4270D3 packed map index',()=>{
  expect(nativeMapCellWord4270d3(
    4,3,2,{limit:0x100000,basePointer:0x1000,mode:4},
    projectionHost({2:5,4:4,6:3})
  )).toBe(0x1234);
  expect(nativeMapCellWord4270d3(
    5,3,2,{limit:0x100000,basePointer:0x1000,mode:4},
    projectionHost({2:5,4:4,6:3})
  )).toBe(0xf000);
});

it('applies the 0x4272C5 isometric coordinate formula',()=>{
  const first={x:10,y:99};
  const second={x:99,y:20};
  nativeProjectMapPosition4272c5(
    first,second,3,{originX:1,originY:2},
    projectionHost({8:10})
  );
  expect(first.x).toBe(-56);
  expect(second.y).toBe(88);
  expect(first.y).toBe(99);
  expect(second.x).toBe(99);
});

it('builds the first rows of the 0x427B5C projection table',()=>{
  const table=new Int16Array(10000);
  nativeBuildProjectionTable427b5c(table);
  expect([...table.slice(0,8)]).toEqual([0,1,3,6,10,15,21,28]);
  expect([...table.slice(100,108)]).toEqual([2,4,7,11,16,22,29,37]);
  expect([...table.slice(200,204)]).toEqual([5,8,12,17]);
});
