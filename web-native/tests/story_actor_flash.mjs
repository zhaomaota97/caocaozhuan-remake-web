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

  const result = await page.evaluate(async (bytes) => {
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
    for (let step = 0; step < 30000 && engine._cc_engine_story_scene_mode() !== 3; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }

    let slot = -1;
    for (let index = 0; index < 0x23; index += 1) {
      if (engine._cc_engine_story_battle_actor_status(index) === 2) {
        slot = index;
        break;
      }
    }
    if (slot < 0) throw new Error('No live player actor');
    const unit = engine._cc_engine_story_battle_actor_unit(slot);
    const actorX = engine._cc_engine_story_battle_actor_x(slot);
    const actorY = engine._cc_engine_story_battle_actor_y(slot);
    const started = engine._cc_engine_story_battle_test_execute_actor_flash_92(unit);
    const base = time;
    const sample = (offset) => {
      time = base + offset;
      engine._cc_engine_update(time);
      return {
        offset,
        active: engine._cc_engine_story_script_actor_flash_active(),
        slot: engine._cc_engine_story_script_actor_flash_slot(),
        visible: engine._cc_engine_story_script_actor_flash_visible(),
        elapsed: engine._cc_engine_story_script_actor_flash_elapsed_ms(),
      };
    };
    const renderHidden = (offset) => {
      time = base + offset;
      engine._cc_engine_update(time);
      window.caocaoWebTarget.render();
      return document.querySelector('#game-window').dataset.battleScriptActorFlashHidden ?? '';
    };
    const renderedEveryOtherPass = [0, 500, 1000, 1500, 2000, 2500]
      .map(renderHidden);
    return {
      started,
      unit,
      slot,
      actorX,
      actorY,
      battleWidth: engine._cc_engine_story_battle_width(),
      battleHeight: engine._cc_engine_story_battle_height(),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      cameraY: engine._cc_engine_story_battle_camera_y(),
      duration: engine._cc_engine_story_script_actor_flash_duration_ms(),
      renderHidden: renderedEveryOtherPass,
      samples: [0, 499, 500, 999, 1000, 1499, 1500, 1999, 2000, 2499, 2500, 2999, 3000]
        .map(sample),
    };
  }, [...s00]);

  assert.equal(result.started, 1);
  assert.equal(result.duration, 3000);
  assert.equal(result.samples[0].active, 1);
  assert.equal(result.samples[0].slot, result.slot);
  assert.deepEqual(
    result.samples.slice(0, -1).map(({ visible }) => visible),
    [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
  );
  assert.equal(result.samples.at(-1).active, 0);
  assert.equal(result.samples.at(-1).slot, -1);
  assert.equal(result.samples.at(-1).visible, 1);
  assert.deepEqual(
    result.renderHidden,
    ['', String(result.slot), '', String(result.slot), '', String(result.slot)],
  );

  const columns = Math.trunc(640 / 48);
  const rows = Math.trunc(400 / 48);
  const expectedX = Math.max(0, Math.min(
    result.battleWidth - columns,
    result.actorX - Math.trunc(columns / 2),
  )) * 48;
  const expectedY = Math.max(0, Math.min(
    result.battleHeight - rows,
    result.actorY - Math.trunc(rows / 2),
  )) * 48;
  assert.equal(result.cameraX, expectedX);
  assert.equal(result.cameraY, expectedY);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native opcode 92 three-pass actor flash and camera centering');
} finally {
  await browser.close();
}
