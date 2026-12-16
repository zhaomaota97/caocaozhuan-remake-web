import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'dist');
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:5175/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    return canvas?.dataset.stage === 'press_video' && window.caocaoWebTarget;
  });

  const canvas = page.locator('#game-window');
  const box = await canvas.boundingBox();
  assert.ok(box);
  await canvas.screenshot({ path: path.join(outputDirectory, 'browser-press.png') });

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
  });
  await page.waitForFunction(() => document.querySelector('#game-window')?.dataset.stage === 'third_wave_still');
  await page.screenshot({ path: path.join(outputDirectory, 'browser-third-wave.png') });

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_update(performance.now() + 3100);
  });
  await page.waitForFunction(() => document.querySelector('#game-window')?.dataset.stage === 'logo_video');
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(1, performance.now());
  });
  await page.waitForFunction(() => document.querySelector('#game-window')?.dataset.stage === 'application_menu');
  await canvas.screenshot({ path: path.join(outputDirectory, 'browser-smoke.png') });

  const firstButtonX = 321;
  const firstButtonY = 232;
  await page.mouse.click(
    box.x + (firstButtonX / 646) * box.width,
    box.y + (firstButtonY / 489) * box.height,
  );
  await page.waitForFunction(() => {
    const element = document.querySelector('#game-window');
    return element?.dataset.command === '1027' && element?.dataset.stage === 'opening_scene';
  });

  const painted = await page.evaluate(() => {
    const element = document.querySelector('#game-window');
    const context = element.getContext('2d');
    const pixels = context.getImageData(0, 0, element.width, element.height).data;
    let nonBlack = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index] !== 0 || pixels[index + 1] !== 0 || pixels[index + 2] !== 0) {
        nonBlack += 1;
      }
    }
    return nonBlack;
  });

  assert.ok(painted > 250000, `expected a painted game window, got ${painted} non-black pixels`);
  assert.deepEqual(pageErrors, []);
  console.log(`PASS: browser startup transaction rendered ${painted} pixels and dispatched command 1027`);
} finally {
  await browser.close();
}
