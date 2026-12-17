import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const titles = await page.evaluate(async () => {
    const { scene } = window.caocaoWebTarget;
    const results = [];
    for (let mapId = 0; mapId < 58; mapId += 1) {
      const name = scene.battleMapNames[mapId] ??
        `S_${String(mapId).padStart(2, '0')}`;
      const title = await scene.prepareBattleEntryTitle(mapId, name);
      results.push({
        mapId,
        width: title.width,
        height: title.height,
        pixels: title.getContext('2d').getImageData(0, 0, 640, 440)
          .data.some((value, index) => index % 4 !== 3 && value !== 0),
      });
    }
    return results;
  });

  assert.equal(titles.length, 58);
  for (const title of titles) {
    assert.deepEqual(
      [title.width, title.height, title.pixels],
      [640, 440, true],
      `battle-entry title ${title.mapId}`,
    );
  }
  assert.deepEqual(pageErrors, []);
  console.log('PASS: all 58 native battle-entry titles build from native LOGO/Spalet banks');
} finally {
  await browser.close();
}
