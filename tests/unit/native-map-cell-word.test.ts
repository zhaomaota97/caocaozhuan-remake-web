import cells from '../fixtures/native-map-cell-word.json';
import {expect,it} from 'vitest';
import {nativeMapCellWord4270d3}
  from '../../src/native/functions/mapProjection';

it('matches every native 0x4270D3 unsigned map-cell lookup',()=>{
  expect(cells.caseCount).toBe(256);
  for(const row of cells.cases){
    const map=new Uint8Array(0x4000);
    const view=new DataView(map.buffer);
    view.setUint16(2,row.width,true);
    view.setUint16(4,row.height,true);
    view.setUint16(6,row.layers,true);
    for(let index=0;index<row.layers*row.width*row.height;index++){
      view.setUint16(0x10+index*2,(0x1000+index*7)&0xffff,true);
    }
    const result=nativeMapCellWord4270d3(
      row.x,row.y,row.z,
      {limit:map.length,basePointer:0,mode:4},
      {
        allocate:()=>0,
        dimension:kind=>kind===2?row.width:kind===4?row.height
          :kind===6?row.layers:0,
        mapWord:pointer=>view.getUint16(pointer,true)
      }
    );
    expect(result,`case ${row.caseIndex}`).toBe(row.result);
  }
});
