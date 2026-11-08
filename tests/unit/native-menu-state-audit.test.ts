import {expect,it} from 'vitest';
import audit from '../../data/mappings/native-menu-state-message-audit.json';

it('keeps checked APPMENU state outside the shipped native path',()=>{
  expect(audit.imports).toEqual([
    {dll:'USER32.dll',name:'CheckMenuItem'}
  ]);
  expect(audit.appMenuStates).toEqual([0,1,3]);
  expect(audit.conclusion).toBe(
    'checked APPMENU items are unreachable'
  );
});
