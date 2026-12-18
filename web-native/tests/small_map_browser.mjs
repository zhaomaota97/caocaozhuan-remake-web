import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  await page.goto(`${targetUrl}?scenario=0&skipStory=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget &&
    window.caocaoWebTarget.engine._cc_engine_story_player_command_ready() === 1 &&
    document.querySelector('#game-window').dataset.battleMapReady === '1');

  const state = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      visible: engine._cc_engine_small_map_visible(),
      width: engine._cc_engine_small_map_window_width(),
      height: engine._cc_engine_small_map_window_height(),
      clientWidth: engine._cc_engine_small_map_client_width(),
      clientHeight: engine._cc_engine_small_map_client_height(),
      mapWidth: engine._cc_engine_story_battle_width(),
      mapHeight: engine._cc_engine_story_battle_height(),
    };
  });
  assert.equal(state.visible, 1,
    '0x44D092 automatically shows SmallMap when the battle surfaces are ready');
  assert.equal(state.clientWidth, state.mapWidth * 6);
  assert.equal(state.clientHeight, state.mapHeight * 6);
  assert.equal(state.width, state.clientWidth + 6);
  assert.equal(state.height, state.clientHeight + 29);

  await page.waitForFunction(() =>
    document.querySelector('#game-window').dataset.smallMapReady === '1');
  const rendered = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const { engine } = window.caocaoWebTarget;
    const x = engine._cc_engine_small_map_client_x();
    const y = engine._cc_engine_small_map_client_y();
    const width = engine._cc_engine_small_map_client_width();
    const height = engine._cc_engine_small_map_client_height();
    const pixels = context.getImageData(x, y, width, height).data;
    let nonBlack = 0;
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset] || pixels[offset + 1] || pixels[offset + 2]) nonBlack += 1;
    }
    return {
      nonBlack,
      pixels: width * height,
      visible: canvas.dataset.smallMapVisible,
      window: canvas.dataset.smallMapWindow,
      viewport: canvas.dataset.smallMapViewport,
      width: canvas.width,
      expectedWidth: engine._cc_engine_window_width(),
    };
  });
  assert.equal(rendered.visible, '1');
  assert.equal(rendered.window, `${state.width}x${state.height}`);
  assert.ok(rendered.nonBlack > rendered.pixels / 4, 'SmallMap image must render');
  assert.match(rendered.viewport, /^[0-9-]+,[0-9-]+,80,50$/);
  assert.equal(rendered.width, rendered.expectedWidth);

  await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_small_map_close_x() + 2;
    const y = engine._cc_engine_small_map_close_y() + 2;
    engine._cc_engine_set_small_map_pointer(x, y);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
  });
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_small_map_visible()),
    0,
  );
  assert.equal(
    await page.locator('#game-window').evaluate((canvas) => ({
      actual: canvas.width,
      expected: window.caocaoWebTarget.engine._cc_engine_window_width(),
    })).then(({ actual, expected }) => actual === expected),
    true,
  );
} finally {
  await browser.close();
}

console.log('PASS: browser SmallMap popup renders and closes with native geometry');
