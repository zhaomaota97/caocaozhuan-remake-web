import projection from '../fixtures/native-map-projection.json';
import {expect,it} from 'vitest';
import {nativeProjectMapPosition4272c5}
  from '../../src/native/functions/mapProjection';

it('matches every native 0x4272C5 signed projection case',()=>{
  expect(projection.caseCount).toBe(256);
  for(const row of projection.cases){
    const first={x:row.x,y:0};
    const second={x:0,y:row.y};
    nativeProjectMapPosition4272c5(
      first,second,row.depth,
      {originX:row.originX,originY:row.originY},
      {
        allocate:()=>0,dimension:kind=>kind===8?row.resourceWord:0,
        mapWord:()=>row.dimension8&0xffff
      }
    );
    expect({screenX:first.x,screenY:second.y},
      `case ${row.caseIndex}`).toEqual({
      screenX:row.screenX,screenY:row.screenY
    });
  }
});
