import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  makeBattlePhaseFont,
  makeRawGlyphTextMask,
} from '../web/native-scene.js';

const asset = JSON.parse(await readFile(new URL(
  '../public/assets/native-scene/map-data/native-battle-condition-gdi-glyphs-64.json',
  import.meta.url,
)));
const font = {
  ...makeBattlePhaseFont(asset),
  cropTop: asset.verticalOffset,
  outputHeight: asset.dib.height - asset.verticalOffset,
};

const rows = new Map([
  ['title', Uint8Array.from([
    0xca, 0xa4, 0xc0, 0xfb, 0xcc, 0xf5, 0xbc, 0xfe,
  ])],
  ['body', Uint8Array.from([
    0x20, 0x20, 0xbc, 0xdf, 0xc3, 0xf0, 0xcb, 0xf9,
    0xd3, 0xd0, 0xb5, 0xd0, 0xbe, 0xfc, 0xa3, 0xa1,
  ])],
  ['limit', Uint8Array.from([
    0xcf, 0xde, 0xd6, 0xc6, 0xbb, 0xd8, 0xba, 0xcf, 0xca, 0xfd,
    0x20, 0x32, 0x30,
  ])],
]);

function summarize(mask) {
  const rowBytes = Math.ceil(mask.width / 8);
  let ink = 0;
  let left = mask.width;
  let right = -1;
  let top = mask.height;
  let bottom = -1;
  for (let y = 0; y < mask.height; y += 1) {
    for (let x = 0; x < mask.width; x += 1) {
      if ((mask.mask[y * rowBytes + (x >> 3)] & (0x80 >> (x & 7))) === 0) continue;
      ink += 1;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { width: mask.width, height: mask.height, ink, left, right, top, bottom };
}

assert.deepEqual(summarize(makeRawGlyphTextMask(rows.get('title'), font)), {
  width: 256, height: 55, ink: 4364, left: 5, right: 253, top: 2, bottom: 54,
});
assert.deepEqual(summarize(makeRawGlyphTextMask(rows.get('body'), font)), {
  width: 512, height: 55, ink: 5916, left: 66, right: 473, top: 2, bottom: 54,
});
assert.deepEqual(summarize(makeRawGlyphTextMask(rows.get('limit'), font)), {
  width: 416, height: 55, ink: 6629, left: 7, right: 414, top: 2, bottom: 54,
});
console.log('PASS: captured native victory-condition GDI glyph geometry');
