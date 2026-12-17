import assert from 'node:assert/strict';
import {
  blendNativeIndexedPixels,
  nativePaletteRgb,
} from '../web/native-indexed-blend.js';

const palette = new Uint8Array(768);
for (let index = 0; index < 256; index += 1) {
  for (let channel = 0; channel < 3; channel += 1) {
    palette[index * 3 + channel] = ((index * 7 + channel * 3) & 15) << 4;
  }
}
const lookup = new Uint8Array(4096);
for (let index = 0; index < lookup.length; index += 1) {
  lookup[index] = (index * 13 + 7) & 0xff;
}

const source = Uint8Array.of(0, 1, 2, 3);
const destination = Uint8Array.of(4, 5, 6, 7);

const transparent = blendNativeIndexedPixels({
  width: 2,
  height: 2,
  source,
  destination,
  palette,
  lookup,
  opacity: 0,
  invert: true,
});
assert.equal(transparent[0], destination[0]);
for (let pixel = 1; pixel < 4; pixel += 1) {
  const index = source[pixel];
  assert.equal(transparent[pixel], lookup[
    ((palette[index * 3] >> 4) * 0x100) +
    ((palette[index * 3 + 1] >> 4) * 0x10) +
    (palette[index * 3 + 2] >> 4)
  ]);
}

const copied = blendNativeIndexedPixels({
  width: 2,
  height: 2,
  source,
  destination,
  palette,
  lookup,
  opacity: 16,
  invert: true,
});
assert.deepEqual(copied, destination);

const mixed = blendNativeIndexedPixels({
  width: 2,
  height: 2,
  source,
  destination,
  palette,
  lookup,
  opacity: 7,
  invert: true,
});
for (let pixel = 1; pixel < 4; pixel += 1) {
  const sourceIndex = source[pixel];
  const destinationIndex = destination[pixel];
  const channels = [0, 1, 2].map((channel) => (
    palette[sourceIndex * 3 + channel] >> 4
  ));
  const intensity = Math.trunc(
    (0x2d - channels.reduce((total, value) => total + value, 0)) / 3,
  ) + 1;
  const weight = (7 * Math.max(0, 0x100 - intensity * 0)) >>> 4;
  const sourceWeight = 0x100 - weight;
  const outputChannels = [0, 1, 2].map((channel) => Math.min(15, Math.trunc((
    (palette[destinationIndex * 3 + channel] >> 4) * weight +
    channels[channel] * sourceWeight
  ) / 0x100)));
  assert.equal(mixed[pixel], lookup[
    outputChannels[0] * 0x100 + outputChannels[1] * 0x10 + outputChannels[2]
  ]);
}

assert.deepEqual(
  nativePaletteRgb([0x20, 0xa0, 0x50], 0),
  [0xa0, 0x50, 0x20],
);
assert.deepEqual(nativePaletteRgb(palette, 42), [
  palette[42 * 3 + 1] & 0xf0,
  palette[42 * 3 + 2] & 0xf0,
  palette[42 * 3] & 0xf0,
]);

console.log('PASS: native 0x42FD5A indexed blend and palette conversion');
