import {expect,it} from 'vitest';
import audit from '../../data/mappings/native-tab-state-message-audit.json';

it('keeps unreachable individual tab disabled states out of the port',()=>{
  expect(audit.sha256)
    .toBe('199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0');
  expect(audit.messages.insertItemA.count).toBeGreaterThan(0);
  expect(audit.messages.setCurSel.count).toBeGreaterThan(0);
  expect(audit.messages.setItemA.count).toBe(0);
  expect(audit.messages.setItemW.count).toBe(0);
  expect(audit.conclusion).toBe(
    'individual tab disabled state is unreachable'
  );
});
