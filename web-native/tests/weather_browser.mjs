import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget?.scene);

  const weather = await page.evaluate(async () => {
    const { scene } = window.caocaoWebTarget;
    await scene.ensureBattleCommonResources();
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 400;
    const context = canvas.getContext('2d');
    context.fillStyle = '#000000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const engine = {
      _cc_engine_story_battle_weather_display_index: () => 2,
      _cc_engine_story_battle_weather_frame: () => 3,
    };
    const drawn = scene.drawBattleWeather(context, engine, 0, 0);
    const pixels = context.getImageData(0, 0, 640, 400).data;
    let colored = 0;
    let minX = 640;
    let minY = 400;
    let maxX = -1;
    let maxY = -1;
    const colors = new Set();
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset] === 0 && pixels[offset + 1] === 0 &&
          pixels[offset + 2] === 0) continue;
      colored += 1;
      const pixel = offset / 4;
      const x = pixel % 640;
      const y = Math.trunc(pixel / 640);
      if (x >= 407 && x < 623 && y >= 4 && y < 54) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        colors.add(`${pixels[offset]},${pixels[offset + 1]},${pixels[offset + 2]}`);
      }
    }
    return {
      drawn,
      ready: canvas.dataset.battleWeatherReady,
      index: canvas.dataset.battleWeatherIndex,
      frame: canvas.dataset.battleWeatherFrame,
      colored,
      bounds: [minX, minY, maxX, maxY],
      colorCount: colors.size,
    };
  });

  assert.equal(weather.drawn, true);
  assert.equal(weather.ready, '1');
  assert.equal(weather.index, '2');
  assert.equal(weather.frame, '3');
  assert.equal(weather.colored, 218 * 54);
  assert.deepEqual(weather.bounds, [407, 4, 622, 53]);
  assert.ok(weather.colorCount > 8, `weather frame has too few colors: ${weather.colorCount}`);

  const meff = await page.evaluate(async () => {
    const { scene } = window.caocaoWebTarget;
    const played = await scene.playBattleMeffClipAtViewportCenter(54);
    return {
      played,
      entry: document.querySelector('#game-window').dataset.battleMeffEntry ?? null,
    };
  });
  assert.equal(meff.played, true);
  assert.equal(meff.entry, null);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native Weather.e5 widget and centred MEFF transition');
} finally {
  await browser.close();
}
