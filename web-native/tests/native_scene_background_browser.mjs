import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const cases = [
  { sceneMode: 0, sceneByte: 3, resourceIndex: 3, copyMode: 'linear' },
  { sceneMode: 1, sceneByte: 0, resourceIndex: 0x72, copyMode: 'linear' },
  { sceneMode: 2, sceneByte: 0, resourceIndex: 0x28, copyMode: 'tiled' },
  { sceneMode: 2, sceneByte: 4, resourceIndex: 0x2c, copyMode: 'tiled' },
  { sceneMode: 1, sceneByte: 0, resourceIndex: 0x72, copyMode: 'linear' },
];

const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const match = request.url().match(/\/native-scene\/(Mmap|Pmpalet)_(\d{4})\.bin$/);
    if (match) requests.push(`${match[1]}_${match[2]}`);
  });

  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.caocaoWebTarget?.scene));

  for (const entry of cases) {
    const state = await page.evaluate(async (requested) => {
      const { scene } = window.caocaoWebTarget;
      await scene.ensureSceneBackground(requested.sceneMode, requested.sceneByte);
      const selection = scene.backgroundSelection;
      const suffix = String(selection.resourceIndex).padStart(4, '0');
      const source = new Uint8Array(await (await fetch(
        `/assets/native-scene/Mmap_${suffix}.bin`,
      )).arrayBuffer());
      const canvas = scene.background;
      const context = canvas.getContext('2d');
      const palette = Array.from(scene.palette);
      const points = [[0, 0], [123, 77], [639, 399]];
      const samples = points.map(([x, y]) => {
        const sourceIndex = selection.copyMode === 'linear'
          ? y * 640 + x
          : (Math.trunc(y / 8) * 80 + Math.trunc(x / 8)) * 64 +
            (y % 8) * 8 + x % 8;
        const colorIndex = source[sourceIndex];
        return {
          actual: Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3)),
          expected: [
            palette[colorIndex * 3 + 1] & 0xf0,
            palette[colorIndex * 3 + 2] & 0xf0,
            palette[colorIndex * 3] & 0xf0,
          ],
          sourceIndex: colorIndex,
        };
      });
      return {
        selection,
        samples,
        width: canvas.width,
        height: canvas.height,
        nativePalette: Array.from(scene.nativeScenePalette),
        activePalette: palette,
      };
    }, entry);

    assert.deepEqual(state.selection, entry);
    assert.equal(state.width, 640);
    assert.equal(state.height, 400);
    for (const sample of state.samples) {
      assert.deepEqual(
        sample.actual,
        sample.expected,
        `mode ${entry.sceneMode} resource ${entry.resourceIndex} pixel mismatch`,
      );
    }
    assert.equal(
      state.activePalette.length,
      state.nativePalette.length,
      'native and display palettes must have the same size',
    );
  }

  const raced = await page.evaluate(async () => {
    const { scene } = window.caocaoWebTarget;
    await Promise.all([
      scene.ensureSceneBackground(0, 5),
      scene.ensureSceneBackground(2, 6),
    ]);
    return scene.backgroundSelection;
  });
  assert.deepEqual(raced, {
    sceneMode: 2,
    sceneByte: 6,
    resourceIndex: 0x2e,
    copyMode: 'tiled',
  });

  const canceled = await page.evaluate(async () => {
    const { scene } = window.caocaoWebTarget;
    const stale = scene.ensureSceneBackground(0, 7);
    await scene.ensureSceneBackground(3, 0);
    await stale;
    return scene.backgroundSelection;
  });
  assert.deepEqual(canceled, raced, 'battle transition must cancel a pending story background');

  for (const entry of cases) {
    const suffix = String(entry.resourceIndex).padStart(4, '0');
    assert.ok(requests.includes(`Mmap_${suffix}`), `missing MMAP ${suffix}`);
    assert.ok(requests.includes(`Pmpalet_${suffix}`), `missing PMPALET ${suffix}`);
  }
  assert.deepEqual(errors, []);
  console.log('PASS: native scene backgrounds select exact resources, layouts and palettes');
} finally {
  await browser.close();
}
