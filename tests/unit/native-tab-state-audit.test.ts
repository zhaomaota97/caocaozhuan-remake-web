import {expect,it} from 'vitest';
import audit from '../../data/mappings/native-tab-state-message-audit.json';

it('keeps individual tab disabled state outside the shipped native path',()=>{
  expect(audit.messages.insertItemA).toMatchObject({
    message:0x1307,count:3
  });
  expect(audit.messages.setCurSel).toMatchObject({
    message:0x130c,count:5
  });
  expect(audit.messages.setItemA.count).toBe(0);
  expect(audit.messages.setItemW.count).toBe(0);
  expect(audit.conclusion).toBe(
    'individual tab disabled state is unreachable'
  );
});
