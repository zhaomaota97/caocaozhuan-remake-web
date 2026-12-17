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

  await page.evaluate(async (bytes) => {
    const { engine } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now);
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
    for (let step = 0; step < 60000; step += 1) {
      if (engine._cc_engine_story_dialogue_visible() === 0 &&
          engine._cc_engine_story_player_command_ready() === 1) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
  }, [...s00]);

  const opened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_key_down(0x79);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x27);
    const itemX = engine._cc_engine_top_menu_item_x(2, 0) + 8;
    const itemY = engine._cc_engine_top_menu_item_y(2, 0) + 8;
    engine._cc_engine_set_pointer(itemX, itemY);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    const command = engine._cc_engine_take_command();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      command,
      resource: engine._cc_engine_native_dialog_resource(),
      x: engine._cc_engine_native_dialog_x(),
      y: engine._cc_engine_native_dialog_y(),
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      clientHeight: engine._cc_engine_native_dialog_client_height(),
      friendly: engine._cc_engine_roster_overview_friendly(),
      rows: engine._cc_engine_roster_overview_row_count(),
      datasetRows: canvas.dataset.rosterOverviewRows,
      datasetFriendly: canvas.dataset.rosterOverviewFriendly,
      closeButton: engine._cc_engine_native_dialog_has_close_button(),
    };
  });

  assert.deepEqual(opened, {
    command: 105,
    resource: 186,
    x: 21,
    y: 67,
    width: 597,
    height: 305,
    clientWidth: 581,
    clientHeight: 266,
    friendly: 1,
    rows: opened.rows,
    datasetRows: String(opened.rows),
    datasetFriendly: '1',
    closeButton: 1,
  });
  assert.ok(opened.rows > 0, 'friendly roster must include live battle actors');

  const selected = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_control_x(1026) + 10;
    const y = engine._cc_engine_native_dialog_control_y(1026) + 25;
    engine._cc_engine_set_pointer(x, y);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      hovered: engine._cc_engine_roster_overview_hovered_row(),
      selected: engine._cc_engine_roster_overview_selected_row(),
      datasetSelected: canvas.dataset.rosterOverviewSelected,
    };
  });
  assert.deepEqual(selected, { hovered: 0, selected: 0, datasetSelected: '0' });

  const enemy = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_control_x(1043) + 3;
    const y = engine._cc_engine_native_dialog_control_y(1043) + 3;
    engine._cc_engine_set_pointer(x, y);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      friendly: engine._cc_engine_roster_overview_friendly(),
      friendlyState: engine._cc_engine_native_dialog_control_state(1033),
      enemyState: engine._cc_engine_native_dialog_control_state(1043),
      selected: engine._cc_engine_roster_overview_selected_row(),
      rows: engine._cc_engine_roster_overview_row_count(),
      datasetFriendly: canvas.dataset.rosterOverviewFriendly,
    };
  });
  assert.deepEqual(enemy, {
    friendly: 0,
    friendlyState: 0,
    enemyState: 1,
    selected: -1,
    rows: enemy.rows,
    datasetFriendly: '0',
  });
  assert.ok(enemy.rows > 0, 'enemy roster must include live battle actors');

  const sorted = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_control_x(1026) + 196 + 10;
    const y = engine._cc_engine_native_dialog_control_y(1026) + 10;
    engine._cc_engine_set_pointer(x, y);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const rows = engine._cc_engine_roster_overview_row_count();
    const hp = [];
    for (let row = 0; row < rows; row += 1) {
      const slot = engine._cc_engine_roster_overview_row_slot(row);
      hp.push(engine._cc_engine_story_battle_actor_hp(slot) >>> 0);
    }
    return {
      column: engine._cc_engine_roster_overview_sort_column(),
      datasetColumn: document.querySelector('#game-window').dataset.rosterOverviewSortColumn,
      hp,
    };
  });
  assert.equal(sorted.column, 4);
  assert.equal(sorted.datasetColumn, '4');
  for (let index = 1; index < sorted.hp.length; index += 1) {
    assert.ok(
      sorted.hp[index - 1] >= sorted.hp[index],
      `native HP sort is descending: ${JSON.stringify(sorted.hp)}`,
    );
  }

  const closed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_confirm_x();
    const y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 4, y + 4);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      visible: engine._cc_engine_native_dialog_visible(),
      resource: engine._cc_engine_native_dialog_resource(),
    };
  });
  assert.deepEqual(closed, { visible: 0, resource: 0 });
  assert.deepEqual(pageErrors, []);
  console.log('roster overview browser checks passed');
} finally {
  await browser.close();
}
