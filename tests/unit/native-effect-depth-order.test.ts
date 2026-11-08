import depthOrder from '../fixtures/native-effect-depth-order.json';
import {expect,it} from 'vitest';
import {nativeSortEffectRecords427c37}
  from '../../src/native/functions/effectRecordOps';
import {nativeBuildProjectionTable427b5c}
  from '../../src/native/functions/mapProjection';
import type {NativeRecord} from '../../src/native/functions/recordFields';

it('matches every native 0x427C37 synthetic depth-order case',()=>{
  expect(depthOrder.caseCount).toBe(128);
  expect(depthOrder.recordCount).toBe(2323);
  const projection=new Int16Array(10000);
  nativeBuildProjectionTable427b5c(projection);
  for(const row of depthOrder.cases){
    for(const input of row.input){
      expect(
        (projection[input.y*100+input.x]??0)&0xffff,
        `case ${row.caseIndex} projection (${input.x},${input.y})`
      ).toBe(input.priority);
    }
    const records=row.input.map((input):NativeRecord=>{
      const bytes=new Uint8Array(0x40);
      const view=new DataView(bytes.buffer);
      view.setUint16(4,input.x,true);
      view.setUint16(6,input.y,true);
      view.setUint16(8,input.depth,true);
      view.setUint16(0x3a,input.identity,true);
      return {bytes};
    });
    nativeSortEffectRecords427c37({records,projection});
    expect(records.map(record=>{
      const view=new DataView(record.bytes.buffer);
      return view.getUint16(0x3a,true);
    })).toEqual(row.order);
  }
});
