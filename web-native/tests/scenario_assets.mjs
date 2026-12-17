import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const root = new URL('../public/assets/native-scene/', import.meta.url);
const expected = [];
for (let scenario = 0; scenario <= 58; scenario += 1) {
  const suffix = String(scenario).padStart(2, '0');
  expected.push(`R_${suffix}.eex`);
  if (scenario <= 57) expected.push(`S_${suffix}.eex`);
}

assert.equal(expected.length, 117);
await Promise.all(expected.map((name) => access(new URL(name, root))));
console.log('PASS: all 117 native campaign EEX programs are packaged');
