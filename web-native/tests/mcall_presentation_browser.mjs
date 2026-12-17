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

  const prepare = await page.evaluate(async (bytes) => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();

    let time = performance.now();
    for (let step = 0; step < 30000 && !engine._cc_engine_story_choice_visible(); step += 1) {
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
    for (let step = 0; step < 30000 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }

    const source = Uint8Array.from(bytes);
    const pointer = engine._malloc(source.length);
    engine.HEAPU8.set(source, pointer);
    const loaded = engine._cc_engine_story_load_queued(pointer, source.length);
    engine._free(pointer);
    if (loaded === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));

    for (let step = 0; step < 60000 && engine._cc_engine_story_player_command_ready() === 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    const executed = engine._cc_engine_story_test_execute_mcall_107(10, 8, 105, 0);
    return {
      executed,
      serial: engine._cc_engine_story_mcall_request_serial(),
      kind: engine._cc_engine_story_mcall_request_kind(),
      index: engine._cc_engine_story_mcall_request_index(),
      sceneMode: engine._cc_engine_story_scene_mode(),
      dialogue: engine._cc_engine_story_dialogue_visible(),
      playerReady: engine._cc_engine_story_player_command_ready(),
      aiActive: engine._cc_engine_story_battle_ai_active(),
      battlePhase: engine._cc_engine_story_battle_phase(),
      opening: engine._cc_engine_story_scenario_opening_active(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
    };
  }, [...s00]);

  assert.equal(prepare.sceneMode, 3);
  assert.equal(prepare.executed, 1);
  assert.equal(prepare.serial, 1, JSON.stringify(prepare));
  assert.equal(prepare.kind, 1);
  assert.equal(prepare.index, 5);

  await page.waitForFunction(
    (serial) => document.querySelector('#game-window')?.dataset.mcallAcknowledgedSerial === String(serial),
    prepare.serial,
    { timeout: 10000 },
  );
  assert.equal(await page.evaluate(() =>
    window.caocaoWebTarget.engine._cc_engine_story_test_execute_mcall_107(10, 8, 109, 1)), 1);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.mcallRequestKind === '2',
    undefined,
    { timeout: 10000 },
  );
  const replaySerial = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    return Number(canvas.dataset.mcallRequestSerial);
  });

  const playback = await page.evaluate((serial) => new Promise((resolve, reject) => {
    const canvas = document.querySelector('#game-window');
    const frames = new Set();
    let visiblePixels = 0;
    let renderedFrames = 0;
    const deadline = performance.now() + 12000;
    const poll = () => {
      const data = canvas.dataset;
      if (data.mcallRequestSerial === String(serial) && data.battleMcallActive === '1') {
        if (data.battleMcallFrame !== undefined) frames.add(Number(data.battleMcallFrame));
        visiblePixels = Math.max(visiblePixels, Number(data.battleMcallPixels ?? 0));
        renderedFrames = Math.max(renderedFrames, Number(data.battleMcallFrames ?? 0));
      }
      if (data.mcallPresentationError) {
        reject(new Error(data.mcallPresentationError));
        return;
      }
      if (data.mcallAcknowledgedSerial === String(serial)) {
        resolve({ frames: [...frames], visiblePixels, renderedFrames });
        return;
      }
      if (performance.now() >= deadline) {
        reject(new Error('Timed out waiting for MCALL playback'));
        return;
      }
      requestAnimationFrame(poll);
    };
    poll();
  }), replaySerial);

  assert.ok(playback.frames.length >= 2, `expected advancing MCALL frames: ${playback.frames}`);
  assert.ok(Math.max(...playback.frames) >= 10, `MCALL stopped too early: ${playback.frames}`);
  assert.equal(playback.renderedFrames, 30, 'MCALL did not render every native timeline frame');
  assert.ok(playback.visiblePixels > 0, 'MCALL drew no visible pixels');

  const after = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_update(now + 1000);
    return {
      kind: engine._cc_engine_story_mcall_request_kind(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
      acknowledged: document.querySelector('#game-window').dataset.mcallAcknowledgedSerial,
    };
  });
  assert.equal(after.kind, 0);
  assert.notEqual(after.unsupported, 107);
  assert.equal(after.acknowledged, String(replaySerial));
  assert.deepEqual(pageErrors, []);
  console.log(`PASS: native MCALL 05 blocking playback (${playback.frames.length} observed frames)`);
} finally {
  await browser.close();
}
