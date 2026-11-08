import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import pattern from '../../data/mappings/native-system-face-pattern.json';

it('keeps the live native 48x48 system-face brush bytes exact',()=>{
  const bytes=Buffer.from(pattern.indicesBase64,'base64');
  expect(bytes).toHaveLength(pattern.width*pattern.height);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(pattern.sha256);
  expect([...new Set(bytes)].sort()).toEqual([20,21,22]);
});

it('maps the captured brush indices to the measured native shades',()=>{
  expect(pattern.shadeByIndex).toEqual({'20':255,'21':255,'22':240});
  expect(pattern.evidence).toContain(
    'docs/native-main/pseudocode/004710c8.c'
  );
  expect(pattern.evidence).toContain(
    'docs/native-main/pseudocode/004719b4.c'
  );
});
