import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const compareCaption = (path) => page.evaluate(async (assetPath) => {
    const canvas = document.querySelector('#game-window');
    const target = window.caocaoWebTarget;
    target.render();
    const context = canvas.getContext('2d');
    const actual = context.getImageData(0, 0, canvas.width, 27).data;
    const image = new Image();
    image.src = new URL(assetPath, location.href).href;
    await image.decode();
    const expectedCanvas = document.createElement('canvas');
    expectedCanvas.width = canvas.width;
    expectedCanvas.height = 27;
    const expectedContext = expectedCanvas.getContext('2d');
    expectedContext.drawImage(
      image,
      0, 0, 646, 27,
      0, 0, canvas.width, 27,
    );
    const expected = expectedContext.getImageData(0, 0, canvas.width, 27).data;
    let differingChannels = 0;
    for (let y = 0; y < 27; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        // The global-speed control is the one intentional non-native addition.
        if (x >= canvas.width - 166 && x < canvas.width - 116) continue;
        const offset = (y * canvas.width + x) * 4;
        for (let channel = 0; channel < 4; channel += 1) {
          if (actual[offset + channel] !== expected[offset + channel]) {
            differingChannels += 1;
          }
        }
      }
    }
    return {
      differingChannels,
      width: canvas.width,
      imageWidth: image.naturalWidth,
      imageHeight: image.naturalHeight,
    };
  }, path);

  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const active = await compareCaption(
    'assets/native/native-window-caption-active.png',
  );
  assert.equal(active.width, 646);
  assert.deepEqual([active.imageWidth, active.imageHeight], [646, 28]);
  assert.equal(active.differingChannels, 0, 'active caption must be native');

  const canvasBox = await page.locator('#game-window').boundingBox();
  assert.ok(canvasBox);
  await page.mouse.move(canvasBox.x + 100, canvasBox.y + 12);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.windowChromeHovered === '1',
  );
  assert.equal(
    await page.locator('#game-window').evaluate((canvas) => canvas.style.cursor),
    'default',
    'native title-bar hover must keep the arrow cursor',
  );

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const inactive = await compareCaption(
    'assets/native/native-window-caption-inactive.png',
  );
  assert.equal(inactive.differingChannels, 0, 'inactive caption must be native');
  assert.deepEqual(errors, []);
  console.log('PASS: native active/inactive window captions render through Canvas');
} finally {
  await browser.close();
}
