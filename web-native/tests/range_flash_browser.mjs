import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const browser = await chromium.launch({ headless: true });

async function openBattle(page) {
  await page.goto('http://127.0.0.1:5175/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(async (bytes) => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
    const source = Uint8Array.from(bytes);
    const pointer = engine._malloc(source.length);
    engine.HEAPU8.set(source, pointer);
    const loaded = engine._cc_engine_story_load(pointer, source.length);
    engine._free(pointer);
    if (loaded === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();
    let time = performance.now();
    for (let step = 0; step < 30000 && engine._cc_engine_story_scene_mode() !== 3; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      if (engine._cc_engine_story_choice_visible()) {
        engine._cc_engine_set_pointer(220, 204);
        engine._cc_engine_pointer_down();
        engine._cc_engine_pointer_up();
      }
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
    () => window.caocaoWebTarget.engine._cc_engine_story_scene_mode() === 3,
  );
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.battleMapReady === '1',
  );
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const result = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const base = performance.now() + 5000000;
    engine._cc_engine_update(base);
    const applied = engine._cc_engine_story_apply_camera_rectangle(2, 2, 7, 6, 0);

    const readTile = () => {
      const clientX = engine._cc_engine_client_origin_x();
      const clientY = engine._cc_engine_client_origin_y();
      const x = clientX + engine._cc_engine_story_battle_range_flash_left() * 48 -
        engine._cc_engine_story_battle_camera_x();
      const y = clientY + 40 + engine._cc_engine_story_battle_range_flash_top() * 48 -
        engine._cc_engine_story_battle_camera_y();
      return Array.from(context.getImageData(x, y, 48, 48).data);
    };

    const state = () => ({
      active: engine._cc_engine_story_battle_range_flash_active(),
      visible: engine._cc_engine_story_battle_range_flash_visible(),
      phase: engine._cc_engine_story_battle_range_flash_phase(),
    });
    const advance = (offset) => {
      engine._cc_engine_update(base + offset);
      render();
      return state();
    };

    render();
    const initial = state();
    const visiblePixels = readTile();
    const beforeTick = advance(499);
    const hidden = advance(500);
    const hiddenPixels = readTile();
    const phase2 = advance(1000);
    const phase3 = advance(1500);
    const phase4 = advance(2000);
    const phase5 = advance(2500);
    const finished = advance(3000);
    let changed = 0;
    for (let index = 0; index < visiblePixels.length; index += 4) {
      if (visiblePixels[index] !== hiddenPixels[index] ||
          visiblePixels[index + 1] !== hiddenPixels[index + 1] ||
          visiblePixels[index + 2] !== hiddenPixels[index + 2]) changed += 1;
    }
    return {
      applied,
      initial,
      beforeTick,
      hidden,
      phase2,
      phase3,
      phase4,
      phase5,
      finished,
      changed,
      dataset: canvas.dataset.battleRangeFlashPhase,
    };
  });

  assert.equal(result.applied, 1);
  assert.deepEqual(result.initial, { active: 1, visible: 1, phase: 0 });
  assert.deepEqual(result.beforeTick, { active: 1, visible: 1, phase: 0 });
  assert.deepEqual(result.hidden, { active: 1, visible: 0, phase: 1 });
  assert.deepEqual(result.phase2, { active: 1, visible: 1, phase: 2 });
  assert.deepEqual(result.phase3, { active: 1, visible: 0, phase: 3 });
  assert.deepEqual(result.phase4, { active: 1, visible: 1, phase: 4 });
  assert.deepEqual(result.phase5, { active: 1, visible: 0, phase: 5 });
  assert.deepEqual(result.finished, { active: 0, visible: 0, phase: 6 });
  assert.ok(result.changed > 1000, `range flash changed only ${result.changed} pixels`);
  assert.equal(result.dataset, '6');
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native 0x45A0CE six-phase range flash and 500 ms tick cadence');
} finally {
  await browser.close();
}
