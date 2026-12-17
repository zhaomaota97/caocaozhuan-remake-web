import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 700 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.caocaoWebTarget?.playback));
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.playbackRate === '1',
  );

  const rates = await page.evaluate(() => window.caocaoWebTarget.playback.rates);
  assert.deepEqual(rates, [0.5, 1, 2, 3, 5]);

  const control = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_client_width() - 100 + 21;
    const y = 15;
    return {
      x: bounds.left + x * bounds.width / canvas.width,
      y: bounds.top + y * bounds.height / canvas.height,
    };
  });

  const expected = ['2', '3', '5', '0.5', '1'];
  for (const rate of expected) {
    await page.mouse.move(control.x, control.y);
    assert.equal(
      await page.locator('#game-window').getAttribute('data-playback-control'),
      'hover',
    );
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForFunction(
      (value) => document.querySelector('#game-window')?.dataset.playbackRate === value,
      rate,
    );
  }

  await page.mouse.click(control.x, control.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.playbackRate === '2',
  );
  const clock = await page.evaluate(async () => {
    const { playback } = window.caocaoWebTarget;
    const wallStart = performance.now();
    const gameStart = playback.now();
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      wall: performance.now() - wallStart,
      game: playback.now() - gameStart,
      rate: playback.rate(),
    };
  });
  assert.equal(clock.rate, 2);
  const measuredRatio = clock.game / clock.wall;
  assert.ok(
    measuredRatio > 1.65 && measuredRatio < 2.35,
    `playback clock ratio ${measuredRatio.toFixed(3)} is not 2x`,
  );
  assert.deepEqual(errors, []);
  console.log('PASS: canvas playback control cycles native rates and scales the game clock');
} finally {
  await browser.close();
}
