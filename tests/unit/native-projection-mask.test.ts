import masks from '../fixtures/native-projection-mask.json';
import {expect,it} from 'vitest';
import {nativeClipProjectionMask42789d}
  from '../../src/native/functions/mapProjection';

function fnv1a(table:Int16Array):number{
  let value=0x811c9dc5;
  for(let index=0;index<table.length;index++){
    const word=(table[index]??0)&0xffff;
    value=Math.imul((value^(word&255))>>>0,0x01000193)>>>0;
    value=Math.imul((value^(word>>>8))>>>0,0x01000193)>>>0;
  }
  return value>>>0;
}

it('matches every native 0x42789D clipped projection-mask case',()=>{
  expect(masks.caseCount).toBe(128);
  for(const row of masks.cases){
    const table=new Int16Array(10000);
    const result=nativeClipProjectionMask42789d(
      table,row.x,row.y,row.width,row.height
    )>>>0;
    let first=-1,last=-1,nonzero=0;
    for(let index=0;index<table.length;index++){
      if((table[index]??0)!==0){
        if(first<0)first=index;
        last=index;nonzero++;
      }
    }
    expect({result,first,last,nonzero,tableHash:fnv1a(table)})
      .toEqual({
        result:row.result,first:row.first,last:row.last,
        nonzero:row.nonzero,tableHash:row.tableHash
      });
  }
});
