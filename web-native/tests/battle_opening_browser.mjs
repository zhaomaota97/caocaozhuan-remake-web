import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'dist');
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget?.scene);

  const result = await page.evaluate(async () => {
    const { engine, scene } = window.caocaoWebTarget;
    await scene.ensureSceneBackground(0, 0);
    const text = Uint8Array.from([
      0xbf, 0xaa, 0xca, 0xbc, 0xd7, 0xf7, 0xd5, 0xbd,
    ]);
    const pointer = engine._malloc(text.length);
    engine.HEAPU8.set(text, pointer);
    const fakeEngine = {
      HEAPU8: engine.HEAPU8,
      _cc_engine_story_battle_opening_active: () => 1,
      _cc_engine_story_battle_opening_text: () => pointer,
      _cc_engine_story_battle_opening_text_size: () => text.length,
    };
    const target = document.createElement('canvas');
    target.width = 640;
    target.height = 400;
    const context = target.getContext('2d');
    const drawn = scene.drawBattleOpeningBanner(context, fakeEngine, 0, 0);
    const pixels = context.getImageData(0, 0, 640, 400).data;
    const colors = new Set();
    let covered = 0;
    let textPixels = 0;
    let textLeft = 640;
    let textTop = 400;
    let textRight = -1;
    let textBottom = -1;
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset + 3] === 0) continue;
      covered += 1;
      const color = `${pixels[offset]},${pixels[offset + 1]},${pixels[offset + 2]}`;
      colors.add(color);
      if (color !== '0,0,0') {
        const pixel = offset / 4;
        const x = pixel % 640;
        const y = Math.trunc(pixel / 640);
        textPixels += 1;
        textLeft = Math.min(textLeft, x);
        textTop = Math.min(textTop, y);
        textRight = Math.max(textRight, x);
        textBottom = Math.max(textBottom, y);
      }
    }
    const image = target.toDataURL('image/png');
    engine._free(pointer);
    return {
      drawn,
      covered,
      colors: [...colors],
      textPixels,
      textBounds: [textLeft, textTop, textRight, textBottom],
      image,
    };
  });

  assert.equal(result.drawn, true);
  assert.ok(result.covered > 100000, `unexpected overlay coverage: ${result.covered}`);
  // The 0x15 and 0x12 passes both start at the rectangle's final offset, so
  // the later opaque glyph mask covers the former. At least one text layer in
  // addition to the 0x1F hatch must still survive.
  assert.ok(result.colors.length >= 2, `expected hatch and text: ${result.colors}`);
  assert.ok(result.textPixels > 1000, `missing native text glyphs: ${result.textPixels}`);
  const [left, top, right, bottom] = result.textBounds;
  assert.ok(right - left + 1 > 100, `opening text is too narrow: ${result.textBounds}`);
  assert.ok(bottom - top + 1 > 30, `opening text is too short: ${result.textBounds}`);
  const image = Buffer.from(result.image.split(',')[1], 'base64');
  await writeFile(path.join(outputDirectory, 'battle-opening-browser.png'), image);
  assert.deepEqual(pageErrors, []);
  console.log(
    `PASS: Canvas opcode 90 opening banner (${result.covered} pixels, ${result.textPixels} text pixels, ${image.length} bytes)`,
  );
} finally {
  await browser.close();
}
