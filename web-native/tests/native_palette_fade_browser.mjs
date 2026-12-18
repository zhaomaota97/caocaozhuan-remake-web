import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:5175/', { waitUntil: 'networkidle' });
  const result = await page.evaluate(async () => {
    const {
      applyNativePaletteFade,
      createNativePaletteIndexContext,
      registerNativeIndexedCanvas,
    } = await import('/native-palette-index.js');

    const palette = new Uint8Array(768);
    palette[10 * 3] = 30;
    palette[10 * 3 + 1] = 80;
    palette[10 * 3 + 2] = 160;
    palette[249 * 3] = 0;
    palette[249 * 3 + 1] = 255;
    palette[249 * 3 + 2] = 0;

    const source = document.createElement('canvas');
    source.width = 2;
    source.height = 1;
    const sourceContext = source.getContext('2d');
    const sourceImage = sourceContext.createImageData(2, 1);
    sourceImage.data.set([
      80, 160, 30, 255,
      255, 0, 0, 255,
    ]);
    sourceContext.putImageData(sourceImage, 0, 0);
    registerNativeIndexedCanvas(
      source,
      Uint8Array.of(10, 249),
      2,
      1,
      Uint8ClampedArray.of(255, 255),
    );

    const visible = document.createElement('canvas');
    visible.width = 2;
    visible.height = 1;
    const visibleContext = visible.getContext('2d', { willReadFrequently: true });
    visibleContext.drawImage(source, 0, 0);

    const recorder = createNativePaletteIndexContext(visibleContext, palette);
    recorder.context.drawImage(source, 0, 0);
    applyNativePaletteFade(
      visibleContext, recorder.indices(), 0, 0, 2, 1, 50,
    );
    return Array.from(visibleContext.getImageData(0, 0, 2, 1).data);
  });

  assert.deepEqual(result.slice(0, 4), [40, 80, 15, 255]);
  assert.deepEqual(result.slice(4, 8), [255, 0, 0, 255]);

  await page.goto('http://127.0.0.1:5175/?scenario=0&skipStory=1', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction(
    () => Boolean(window.caocaoWebTarget) &&
      window.caocaoWebTarget.engine._cc_engine_story_scene_ready() === 1 &&
      window.caocaoWebTarget.engine._cc_engine_story_scene_mode() === 3 &&
      document.querySelector('#game-window')?.dataset.stage === 'opening_scene',
    null,
    { timeout: 30000 },
  );
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    if (engine._cc_engine_story_test_execute_fade_in_28() !== 1) {
      throw new Error('native fade-in transaction failed');
    }
  });
  await page.waitForTimeout(120);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_story_palette_fade_active() === 0,
    null,
    { timeout: 5000 },
  );
  assert.deepEqual(pageErrors, []);
  console.log('PASS: browser palette fade preserves fixed Windows palette entries');
} finally {
  await browser.close();
}
