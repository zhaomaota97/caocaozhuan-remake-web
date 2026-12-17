import assert from 'node:assert/strict';
import { nativePmapObjectDirectionBank } from '../web/native-scene.js';

assert.deepEqual(
  Array.from({ length: 4 }, (_, direction) =>
    nativePmapObjectDirectionBank(direction)),
  [
    { secondResource: true, mirrored: false },
    { secondResource: false, mirrored: true },
    { secondResource: false, mirrored: false },
    { secondResource: true, mirrored: true },
  ],
  'PMAPOBJ banks must follow native 0x426C6A expansion order',
);

console.log('PASS: native PMAPOBJ four-direction bank mapping');
