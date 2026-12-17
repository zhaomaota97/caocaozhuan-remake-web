import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
  });
  await page.waitForFunction(() => window.caocaoWebTarget.engine._cc_engine_stage() === 3);

  const state = await page.evaluate(async (bytes) => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_menu_button_x(0) + 1;
    const y = engine._cc_engine_menu_button_y(0) + 1;
    engine._cc_engine_set_pointer(x, y);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();

    let time = performance.now();
    for (let index = 0; index < 30000 && !engine._cc_engine_story_choice_visible(); index += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    if (engine._cc_engine_story_choice_visible()) {
      time += 15 * 50;
      engine._cc_engine_update(time);
      engine._cc_engine_set_pointer(220, 204);
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      time += 100;
      engine._cc_engine_update(time);
    }
    for (let index = 0; index < 30000 && engine._cc_engine_queued_story_selector() < 0; index += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }

    const source = Uint8Array.from(bytes);
    const pointer = engine._malloc(source.length);
    engine.HEAPU8.set(source, pointer);
    assertLoad(engine._cc_engine_story_load_queued(pointer, source.length));
    engine._free(pointer);

    for (let index = 0; index < 30000 && engine._cc_engine_story_scene_mode() !== 3; index += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    render();
    await new Promise((resolve) => setTimeout(resolve, 300));
    render();
    return {
      sceneMode: engine._cc_engine_story_scene_mode(),
      mapReady: document.querySelector('#game-window').dataset.battleMapReady,
      battleActors: document.querySelector('#game-window').dataset.battleActors,
      error: document.querySelector('#game-window').dataset.battleResourceError,
    };

    function assertLoad(result) {
      if (result === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
  }, [...s00]);
  assert.equal(state.sceneMode, 3);
  assert.equal(state.mapReady, '1');
  assert.ok(Number(state.battleActors) > 0);
  assert.equal(state.error, undefined);
  assert.deepEqual(pageErrors, []);
  await page.locator('#game-window').screenshot({ path: new URL('../dist/browser-battle.png', import.meta.url).pathname.slice(1) });
  console.log(`PASS: native S00 battle rendered ${state.battleActors} UNIT_MOV actors`);
} finally {
  await browser.close();
}
