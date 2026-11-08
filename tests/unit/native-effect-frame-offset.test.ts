import offsets from '../fixtures/native-effect-frame-offset.json';
import {expect,it} from 'vitest';
import {nativeMapRecordOffset}
  from '../../src/native/functions/miscNativeFunctions';

it('matches every native 0x42B010 PMAPOBJ frame offset',()=>{
  expect(offsets.caseCount).toBe(256);
  for(const row of offsets.cases){
    const bytes=new Uint8Array(0x40);
    const view=new DataView(bytes.buffer);
    view.setInt32(0x10,row.resourceBase,true);
    view.setUint16(0x2a,row.row,true);
    view.setUint16(0x2e,row.frame,true);
    expect(nativeMapRecordOffset({bytes})>>>0,`case ${row.caseIndex}`)
      .toBe(row.result);
  }
});
