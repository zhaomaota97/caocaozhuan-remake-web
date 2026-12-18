import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

async function openBattle(page) {
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(async (bytes) => {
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
    for (let step = 0; step < 30000 && engine._cc_engine_story_dialogue_visible(); step += 1) {
      engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.battleActionMenuReady === '1',
  );
}

async function runRemoval(page, slot, parameter1, parameter2) {
  return page.evaluate(async ({ targetSlot, first, second }) => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    const update = window.__caocaoRemovalUpdate ?? engine._cc_engine_update.bind(engine);
    window.__caocaoRemovalUpdate = update;
    engine._cc_engine_update = () => {};
    let time = window.__caocaoRemovalTime ?? performance.now();
    let soundSerial = engine._cc_engine_story_battle_removal_sound_serial();
    const cameraBefore = {
      x: engine._cc_engine_story_battle_camera_x(),
      y: engine._cc_engine_story_battle_camera_y(),
    };
    const target = {
      x: engine._cc_engine_story_battle_actor_x(targetSlot),
      y: engine._cc_engine_story_battle_actor_y(targetSlot),
    };
    const map = {
      width: engine._cc_engine_story_battle_width(),
      height: engine._cc_engine_story_battle_height(),
    };
    if (engine._cc_engine_story_battle_test_begin_removal(
      targetSlot, first, second,
    ) !== 1) throw new Error('removal did not start');
    const cameraImmediate = {
      x: engine._cc_engine_story_battle_camera_x(),
      y: engine._cc_engine_story_battle_camera_y(),
    };
    const mode = engine._cc_engine_story_battle_removal_mode();
    const count = engine._cc_engine_story_battle_removal_frame_count();
    const kinds = [];
    const heights = [];
    for (let index = 0; index < count; index += 1) {
      kinds.push(engine._cc_engine_story_battle_removal_frame_kind(index));
      heights.push(engine._cc_engine_story_battle_removal_frame_height(index));
    }
    const sounds = [];
    if (engine._cc_engine_story_battle_removal_sound_serial() > soundSerial) {
      soundSerial = engine._cc_engine_story_battle_removal_sound_serial();
      sounds.push(engine._cc_engine_story_battle_removal_sound_id());
    }
    let ready = 0;
    let nextRemovalSlot = -1;
    const cameraSteps = [];
    let cameraX = cameraImmediate.x;
    let cameraY = cameraImmediate.y;
    for (let tick = 0; tick < 160; tick += 1) {
      time += 50;
      update(time);
      window.caocaoWebTarget.render();
      const nextCameraX = engine._cc_engine_story_battle_camera_x();
      const nextCameraY = engine._cc_engine_story_battle_camera_y();
      if (nextCameraX !== cameraX || nextCameraY !== cameraY) {
        cameraSteps.push({ x: nextCameraX, y: nextCameraY });
        cameraX = nextCameraX;
        cameraY = nextCameraY;
      }
      ready ||= Number(canvas.dataset.battleRemovalReady ?? 0);
      const activeRemovalSlot = engine._cc_engine_story_battle_removal_slot();
      const serial = engine._cc_engine_story_battle_removal_sound_serial();
      if (serial > soundSerial) {
        soundSerial = serial;
        if (activeRemovalSlot === targetSlot) {
          sounds.push(engine._cc_engine_story_battle_removal_sound_id());
        }
      }
      if (engine._cc_engine_story_battle_phase() === 0 ||
          (activeRemovalSlot >= 0 && activeRemovalSlot !== targetSlot)) {
        nextRemovalSlot = activeRemovalSlot;
        break;
      }
    }
    window.__caocaoRemovalTime = time;
    return {
      mode,
      count,
      kinds,
      heights,
      sounds,
      ready,
      nextRemovalSlot,
      cameraBefore,
      cameraImmediate,
      cameraSteps,
      cameraFinal: { x: cameraX, y: cameraY },
      target,
      map,
      phase: engine._cc_engine_story_battle_phase(),
      status: engine._cc_engine_story_battle_actor_status(targetSlot),
      hp: engine._cc_engine_story_battle_actor_hp(targetSlot),
    };
  }, { targetSlot: slot, first: parameter1, second: parameter2 });
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);
  const enemies = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const result = [];
    for (let slot = 0x23; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) === 2) result.push(slot);
    }
    return result;
  });
  assert.ok(enemies.length >= 2);

  const retreat = await runRemoval(page, enemies[0], 1, 0);
  assert.equal(retreat.mode, 1);
  assert.equal(retreat.count, 13);
  assert.deepEqual(retreat.kinds, [2, ...Array(12).fill(3)]);
  assert.deepEqual(retreat.heights, [48, 48, 44, 40, 36, 32, 28, 24, 20, 16, 12, 8, 4]);
  assert.deepEqual(retreat.sounds, [6, 17]);
  assert.ok(retreat.ready > 0);
  assert.deepEqual(retreat.cameraImmediate, retreat.cameraBefore);
  assert.equal(retreat.phase, 0);
  assert.equal(retreat.status, 3);

  const dissolve = await runRemoval(page, enemies[1], 0, 1);
  assert.equal(dissolve.mode, 2);
  assert.equal(dissolve.count, 52);
  assert.deepEqual(dissolve.kinds, [
    ...Array(10).fill(null).flatMap(() => [0, 1]),
    ...Array(16).fill(4),
    ...Array(16).fill(5),
  ]);
  assert.deepEqual(dissolve.sounds, [22], JSON.stringify(dissolve));
  assert.ok(dissolve.ready > 0);
  assert.deepEqual(dissolve.cameraImmediate, dissolve.cameraBefore);
  const columns = Math.trunc(640 / 48);
  const rows = Math.trunc(400 / 48);
  const expectedCamera = {
    x: Math.max(0, Math.min(
      dissolve.map.width - columns,
      dissolve.target.x - Math.trunc(columns / 2),
    )) * 48,
    y: Math.max(0, Math.min(
      dissolve.map.height - rows,
      dissolve.target.y - Math.trunc(rows / 2),
    )) * 48,
  };
  assert.ok(dissolve.cameraSteps.length > 0, JSON.stringify(dissolve));
  assert.deepEqual(dissolve.cameraFinal, expectedCamera, JSON.stringify(dissolve));
  for (let index = 1; index < dissolve.cameraSteps.length; index += 1) {
    const previous = dissolve.cameraSteps[index - 1];
    const current = dissolve.cameraSteps[index];
    assert.ok(Math.abs(current.x - previous.x) <= 4 * 48);
    assert.ok(Math.abs(current.y - previous.y) <= 4 * 48);
  }
  assert.ok(
    dissolve.phase === 0 ||
      (dissolve.phase === 7 && dissolve.nextRemovalSlot >= 0 &&
       dissolve.nextRemovalSlot !== enemies[1]),
    JSON.stringify(dissolve),
  );
  assert.equal(dissolve.status, 3);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native active-retreat and zero-HP removal timelines and sounds');
} finally {
  await browser.close();
}
