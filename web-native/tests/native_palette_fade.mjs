import assert from 'node:assert/strict';
import { applyNativePaletteFade } from '../web/native-palette-index.js';

const pixels = new Uint8ClampedArray([
  40, 80, 120, 255,
  40, 80, 120, 255,
  40, 80, 120, 255,
  40, 80, 120, 255,
]);
const indices = new Uint8Array([
  9, 0, 0, 255,
  10, 0, 0, 255,
  245, 0, 0, 255,
  246, 0, 0, 255,
]);
let written = null;
const context = {
  canvas: { width: 4, height: 1 },
  getImageData(x, y, width, height) {
    assert.deepEqual([x, y, width, height], [0, 0, 4, 1]);
    return { data: pixels.slice(), width, height };
  },
  putImageData(image, x, y) {
    assert.deepEqual([x, y], [0, 0]);
    written = image.data;
  },
};

applyNativePaletteFade(context, indices, 0, 0, 4, 1, 50);
assert.deepEqual(Array.from(written.subarray(0, 4)), [40, 80, 120, 255]);
assert.deepEqual(Array.from(written.subarray(4, 8)), [20, 40, 60, 255]);
assert.deepEqual(Array.from(written.subarray(8, 12)), [20, 40, 60, 255]);
assert.deepEqual(Array.from(written.subarray(12, 16)), [40, 80, 120, 255]);

console.log('PASS: palette fade scales only native indexes 10..245');
