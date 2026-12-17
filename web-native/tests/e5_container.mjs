import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { openE5Container, readE5Resource } from '../web/e5-container.js';

const cases = [
  ['Unit_atk.e5', 0, 49152, 'ebb0082b5c889a0ba7dff490fe4e3bf59f4d06959dcb1ac27af763e58a4ee76c'],
  ['Unit_atk.e5', 38, 49152, '8315c9a3bbe04d8ba331f1083e1260496705e58652d92aa51a9697b0e7ad4fc4'],
  ['Unit_atk.e5', 150, 49152, 'b273acf88e589891a4f9a1c15a84bd8efe20b01cca6a6e5a5fdab05f20660a5d'],
  ['Unit_spc.e5', 0, 11520, '7a33b4180c84359fb7e36ec3b2875862feadd68a3de5a638dce881bc874c935d'],
  ['Unit_spc.e5', 38, 11520, 'a12bc300126b40a6a36fbc58871d256f0f7bad54dc398d92921ab6355e52a10b'],
  ['Unit_spc.e5', 150, 11520, '136cb5792293bbc51751f05fedf7531e9d552ac23698d57ba5a7ea334a601ba1'],
];

const containers = new Map();
for (const [file, index, length, expectedSha256] of cases) {
  if (!containers.has(file)) {
    const bytes = await readFile(new URL(
      `../public/assets/native-scene/runtime-game/${file}`,
      import.meta.url,
    ));
    containers.set(file, openE5Container(bytes));
  }
  const resource = readE5Resource(containers.get(file), index);
  assert.equal(resource.length, length, `${file} resource ${index} length`);
  assert.equal(
    createHash('sha256').update(resource).digest('hex'),
    expectedSha256,
    `${file} resource ${index} payload`,
  );
}

console.log('PASS: native Unit_atk and Unit_spc E5 resources decode byte-exactly');
