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
    // S_00 is not player-ready at the first EEX block terminator. Continue the
    // native order through 1/0, the friendly pass, 1/1 appearances and the
    // hostile pass until the battle controller publishes its command state.
    for (let step = 0; step < 60000; step += 1) {
      if (
        engine._cc_engine_story_dialogue_visible() === 0 &&
        engine._cc_engine_story_player_command_ready() === 1
      ) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.battleActionMenuReady === '1',
  );
}

async function pagePoint(page, x, y) {
  return page.evaluate(([clientX, clientY]) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (clientX + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top + (clientY + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, [x, y]);
}

async function openFeatureMenu(page) {
  await page.keyboard.press('F10');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '0',
  );
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '1',
  );
}

async function selectNextUnexecuted(page) {
  await openFeatureMenu(page);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuHoveredItem === '1',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.command === '110',
  );
}

async function endPlayerTurn(page) {
  await openFeatureMenu(page);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuHoveredItem === '2',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.command === '109',
  );
}

async function selectAndWait(page, slot) {
  const target = await page.evaluate((selectedSlot) => {
    const { engine } = window.caocaoWebTarget;
    return {
      x: engine._cc_engine_story_battle_actor_x(selectedSlot),
      y: engine._cc_engine_story_battle_actor_y(selectedSlot),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      cameraY: engine._cc_engine_story_battle_camera_y(),
    };
  }, slot);
  const unit = await pagePoint(
    page,
    target.x * 48 - target.cameraX + 24,
    target.y * 48 - target.cameraY + 64,
  );
  await page.mouse.click(unit.x, unit.y);
  await page.waitForFunction(
    (selectedSlot) =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_selected_slot() === selectedSlot,
    slot,
  );
  // Native selection paints the move field on the first click and enters the
  // actor command menu only on the second click of the selected unit.
  await page.mouse.click(unit.x, unit.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_story_battle_action_menu_visible() === 1,
  );
  const menuX = await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_story_battle_action_menu_x(),
  );
  const menuY = await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_story_battle_action_menu_y(),
  );
  const wait = await pagePoint(page, menuX + 43, menuY + 3 + 69 + 10);
  await page.mouse.click(wait.x, wait.y);
  await page.waitForFunction(
    (selectedSlot) =>
      (window.caocaoWebTarget.engine._cc_engine_story_battle_actor_flags(selectedSlot) & 2) !== 0,
    slot,
  );
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const initial = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const controllable = [];
    const actors = [];
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const flags = engine._cc_engine_story_battle_actor_flags(slot);
      actors.push({
        slot,
        unit: engine._cc_engine_story_battle_actor_unit(slot),
        classId: engine._cc_engine_story_battle_actor_class(slot),
        flags,
        action: engine._cc_engine_story_battle_actor_action(slot),
        renderMode: engine._cc_engine_story_battle_actor_render_mode(slot),
        statusFlags: engine._cc_engine_story_battle_actor_status_flags(slot),
        hp: engine._cc_engine_story_battle_actor_hp(slot),
        x: engine._cc_engine_story_battle_actor_x(slot),
        y: engine._cc_engine_story_battle_actor_y(slot),
      });
      // S_00 starts with the authored government detachment already deployed
      // in slots 0x12..0x18. Principal-character slots remain reserved until
      // later appearances, so gameplay capability cannot be inferred from the
      // Cao Cao roster identities alone.
      if (slot < 0x23) controllable.push(slot);
    }
    return {
      sceneMode: engine._cc_engine_story_scene_mode(),
      complete: engine._cc_engine_story_complete(),
      playerReady: engine._cc_engine_story_player_command_ready(),
      aiActive: engine._cc_engine_story_battle_ai_active(),
      selected: engine._cc_engine_story_battle_selected_slot(),
      state110: engine._cc_engine_top_menu_item_state(1, 1),
      state109: engine._cc_engine_top_menu_item_state(1, 2),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      cameraY: engine._cc_engine_story_battle_camera_y(),
      controllable,
      actors,
    };
  });
  console.log('S00 player boundary', JSON.stringify(initial));
  assert.deepEqual(
    [initial.sceneMode, initial.complete, initial.aiActive, initial.selected],
    [3, 1, 0, -1],
  );
  assert.ok(initial.controllable.length >= 3, JSON.stringify(initial));
  // S00's deployed principals use their scenario presentation action modes,
  // so 0x44E706 has no native action-mode-7 candidate. The next-unit APPMENU
  // command is therefore disabled while end-turn remains available.
  assert.equal(initial.state110, 1);
  assert.equal(initial.state109, 0);

  const firstSlot = initial.controllable[0];
  await selectAndWait(page, firstSlot);
  const acted = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    return {
      selected: engine._cc_engine_story_battle_selected_slot(),
      acted: (engine._cc_engine_story_battle_actor_flags(slot) & 2) !== 0,
      aiActive: engine._cc_engine_story_battle_ai_active(),
      state110: engine._cc_engine_top_menu_item_state(1, 1),
    };
  }, firstSlot);
  assert.equal(acted.selected, -1);
  assert.equal(acted.acted, true);
  assert.equal(acted.aiActive, 0);
  assert.equal(acted.state110, 1);

  await endPlayerTurn(page);
  const ended = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      aiActive: engine._cc_engine_story_battle_ai_active(),
      selected: engine._cc_engine_story_battle_selected_slot(),
      phase: engine._cc_engine_story_battle_phase(),
      state110: engine._cc_engine_top_menu_item_state(1, 1),
      state109: engine._cc_engine_top_menu_item_state(1, 2),
    };
  });
  assert.equal(ended.aiActive, 1);
  assert.equal(ended.selected, -1);
  assert.equal(ended.phase, 0);
  assert.equal(ended.state110, 1);
  assert.equal(ended.state109, 1);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native next-unexecuted-unit and end-turn battle commands');
} finally {
  await browser.close();
}
