import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(
  new URL('../public/assets/native-scene/S_00.eex', import.meta.url),
);
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage();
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
    for (let step = 0; step < 60000; step += 1) {
      if (engine._cc_engine_story_dialogue_visible() === 0 &&
          engine._cc_engine_story_player_command_ready() === 1) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(() => {
    const dataset = document.querySelector('#game-window').dataset;
    return dataset.battleActionMenuReady === '1' && dataset.battleMapReady === '1';
  }).catch(async (error) => {
    const dataset = await page.evaluate(() => ({ ...document.querySelector('#game-window').dataset }));
    console.error(JSON.stringify(dataset, null, 2));
    throw error;
  });

  const selected = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const slot = Array.from(
      { length: engine._cc_engine_story_battle_actor_count() },
      (_, index) => index,
    ).find((index) =>
      index < 0x23 &&
      engine._cc_engine_story_battle_actor_status(index) === 2 &&
      engine._cc_engine_story_battle_actor_selection(index) !== 1);
    if (slot === undefined) return null;
    for (let item = 87; item < 104; item += 1) {
      engine._cc_engine_story_battle_test_set_consumable_stock(item, 255);
    }
    engine._cc_engine_story_battle_test_set_actor_hp(slot, 1);
    const x = engine._cc_engine_story_battle_actor_x(slot);
    const y = engine._cc_engine_story_battle_actor_y(slot);
    engine._cc_engine_set_pointer(
      x * 48 - engine._cc_engine_story_battle_camera_x() + 24,
      y * 48 - engine._cc_engine_story_battle_camera_y() + 64,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    let phase = engine._cc_engine_story_battle_phase();
    if (phase === 1) {
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      phase = engine._cc_engine_story_battle_phase();
    }
    render();
    return {
      slot,
      x,
      y,
      phase,
      menu: engine._cc_engine_story_battle_action_menu_visible(),
      itemEnabled: engine._cc_engine_story_battle_action_menu_enabled(0x509),
    };
  });
  assert.ok(selected, 'no selectable player actor');
  assert.equal(selected.phase, 3);
  assert.equal(selected.menu, 1);
  assert.equal(selected.itemEnabled, 1);

  const opened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_set_pointer(
      engine._cc_engine_story_battle_action_menu_x() + 3 + 40,
      engine._cc_engine_story_battle_action_menu_y() + 3 + 44 + 10,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      actionHover: engine._cc_engine_story_battle_action_menu_hovered(),
      actionPressed: engine._cc_engine_story_battle_action_menu_pressed(),
      visible: engine._cc_engine_story_battle_item_menu_visible(),
      x: engine._cc_engine_story_battle_item_menu_x(),
      y: engine._cc_engine_story_battle_item_menu_y(),
      width: engine._cc_engine_story_battle_item_menu_width(),
      height: engine._cc_engine_story_battle_item_menu_height(),
      rows: engine._cc_engine_story_battle_item_menu_count(),
      firstItem: engine._cc_engine_story_battle_item_menu_item(0),
      listWidth: engine._cc_engine_story_battle_item_menu_list_width(),
      listHeight: engine._cc_engine_story_battle_item_menu_list_height(),
      dataset: document.querySelector('#game-window').dataset.battleItemMenu,
    };
  });
  assert.deepEqual(opened, {
    actionHover: -1,
    actionPressed: -1,
    visible: 1,
    x: 16,
    y: 56,
    width: 261,
    height: 278,
    rows: 17,
    firstItem: 87,
    listWidth: 241,
    listHeight: 309,
    dataset: '1',
  });

  const keyboard = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const result = {};
    engine._cc_engine_key_down(0x28);
    result.down = engine._cc_engine_story_battle_item_menu_selected_row();
    engine._cc_engine_key_down(0x23);
    result.end = engine._cc_engine_story_battle_item_menu_selected_row();
    engine._cc_engine_key_down(0x24);
    result.home = engine._cc_engine_story_battle_item_menu_selected_row();
    render();
    return result;
  });
  assert.deepEqual(keyboard, { down: 0, end: 16, home: 0 });

  const beforeCancel = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_key_down(0x0d);
    const target = engine._cc_engine_story_battle_item_menu_target_active();
    engine._cc_engine_story_pointer_secondary();
    render();
    return {
      target,
      restored: engine._cc_engine_story_battle_item_menu_visible(),
      stock: engine._cc_engine_story_consumable_stock(87),
    };
  });
  assert.equal(beforeCancel.target, 1);
  assert.equal(beforeCancel.restored, 1);
  assert.equal(beforeCancel.stock, 255);

  const applied = await page.evaluate((actorSlot) => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_key_down(0x0d);
    const x = engine._cc_engine_story_battle_actor_x(actorSlot);
    const y = engine._cc_engine_story_battle_actor_y(actorSlot);
    engine._cc_engine_set_pointer(
      x * 48 - engine._cc_engine_story_battle_camera_x() + 24,
      y * 48 - engine._cc_engine_story_battle_camera_y() + 64,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      target: engine._cc_engine_story_battle_item_menu_target_active(),
      serial: engine._cc_engine_story_battle_item_menu_result_serial(),
      targetSlot: engine._cc_engine_story_battle_item_menu_result_target(),
      hpDelta: engine._cc_engine_story_battle_item_menu_result_hp_delta(),
      stock: engine._cc_engine_story_consumable_stock(87),
    };
  }, selected.slot);
  assert.equal(applied.target, 0);
  assert.equal(applied.serial, 1);
  assert.equal(applied.targetSlot, selected.slot);
  assert.ok(applied.hpDelta > 0);
  assert.equal(applied.stock, 254);
  console.log('item menu browser checks passed');
} finally {
  await browser.close();
}
