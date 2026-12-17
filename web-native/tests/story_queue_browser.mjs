import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  const storyRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    const match = request.url().match(/\/assets\/native-scene\/([^/]+\.eex)$/i);
    if (match) storyRequests.push(match[1].toLowerCase());
  });

  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const boundary = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const started = performance.now();
    engine._cc_engine_media_finished(0, started);
    engine._cc_engine_update(started + 3100);
    engine._cc_engine_media_finished(1, started);
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();

    let time = started;
    for (let step = 0; step < 30000 && !engine._cc_engine_story_choice_visible(); step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    if (engine._cc_engine_story_choice_visible() !== 1) {
      throw new Error('new-game story never reached the native choice dialog');
    }
    time += 15 * 50;
    engine._cc_engine_update(time);
    engine._cc_engine_set_pointer(220, 204);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    time += 100;
    engine._cc_engine_update(time);

    for (let step = 0; step < 30000 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    return {
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.deepEqual(boundary, { selector: 1, asset: 'S_00.EEX' });

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_00.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 1;
  }, null, { timeout: 15000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    return window.caocaoWebTarget.engine._cc_engine_story_scene_mode() === 3 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 15000 });

  const loaded = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return {
      queuedSelector: engine._cc_engine_queued_story_selector(),
      storySelector: engine._cc_engine_story_selector(),
      sceneMode: engine._cc_engine_story_scene_mode(),
      mapId: scene.battleMapId,
      pmapId: engine._cc_engine_story_pmap_resource(),
      mapReady: canvas.dataset.battleMapReady,
      storyQueueError: canvas.dataset.storyQueueError,
      battleResourceError: canvas.dataset.battleResourceError,
    };
  });
  assert.deepEqual(loaded, {
    queuedSelector: -1,
    storySelector: 1,
    sceneMode: 3,
    mapId: 0,
    pmapId: 0,
    mapReady: '1',
    storyQueueError: undefined,
    battleResourceError: undefined,
  });
  assert.deepEqual(storyRequests, ['r_00.eex', 's_00.eex']);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: browser automatically loaded queued S_00 story, targets and map');
} finally {
  await browser.close();
}
