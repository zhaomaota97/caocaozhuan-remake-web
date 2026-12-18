import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 700 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.caocaoWebTarget?.engine));

  const pointAtClient = (clientX, clientY) => page.evaluate(
    ({ clientX, clientY }) => {
      const canvas = document.querySelector('#game-window');
      const bounds = canvas.getBoundingClientRect();
      const { engine } = window.caocaoWebTarget;
      return {
        x: bounds.left + (
          clientX + engine._cc_engine_client_origin_x()
        ) * bounds.width / canvas.width,
        y: bounds.top + (
          clientY + engine._cc_engine_client_origin_y()
        ) * bounds.height / canvas.height,
      };
    },
    { clientX, clientY },
  );

  const editorRoot = await pointAtClient(178, -10);
  await page.mouse.click(editorRoot.x, editorRoot.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '4',
  );
  const editorItem = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      count: engine._cc_engine_top_menu_item_count(4),
      command: engine._cc_engine_top_menu_item_command(4, 0),
      width: engine._cc_engine_top_menu_popup_width(4),
    };
  });
  assert.equal(editorItem.count, 1);
  assert.equal(editorItem.command, 40152);
  assert.equal(editorItem.width, 210);

  const editorMenuItem = await pointAtClient(170, 10);
  await page.mouse.click(editorMenuItem.x, editorMenuItem.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '40152',
  );

  const initial = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      rowCount: engine._cc_engine_editor_row_count(),
      selected: engine._cc_engine_editor_selected_row(),
      range: engine._cc_engine_story_class_attack_range(0),
    };
  });
  assert.equal(initial.rowCount, 0x35);
  assert.equal(initial.selected, 0);

  const rowPoint = (row) => page.evaluate(({ row }) => {
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const { engine } = window.caocaoWebTarget;
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_client_x() + 8 + 20;
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_client_y() + 8 + 20 +
      (row - engine._cc_engine_editor_scroll_row()) * 24 + 12;
    return {
      x: bounds.left + x * bounds.width / canvas.width,
      y: bounds.top + y * bounds.height / canvas.height,
    };
  }, { row });
  const secondRow = await rowPoint(2);
  await page.mouse.click(secondRow.x, secondRow.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.editorSelectedRow === '2',
  );
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.editorSelectedClassName,
  );
  assert.equal(await page.evaluate(
    () => document.querySelector('#game-window').dataset.editorSelectedClassName,
  ), 'b0d4cdf5');

  const controlPoint = (controlId) => page.evaluate(({ controlId }) => {
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const { engine } = window.caocaoWebTarget;
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_control_x(controlId) +
      engine._cc_engine_native_dialog_control_width(controlId) / 2;
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_control_y(controlId) +
      engine._cc_engine_native_dialog_control_height(controlId) / 2;
    return {
      x: bounds.left + x * bounds.width / canvas.width,
      y: bounds.top + y * bounds.height / canvas.height,
    };
  }, { controlId });

  const before = await page.evaluate(() => (
    window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(2)
  ));
  const increase = await controlPoint(4102);
  await page.mouse.click(increase.x, increase.y);
  const changedRange = Math.min(20, before + 1);
  assert.equal(await page.evaluate(() => (
    window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(2)
  )), changedRange);

  const reset = await controlPoint(4103);
  await page.mouse.click(reset.x, reset.y);
  assert.equal(await page.evaluate(() => (
    window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(2)
  )), before);

  await page.mouse.click(increase.x, increase.y);
  assert.equal(await page.evaluate(() => (
    window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(2)
  )), changedRange);

  const savedState = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    if (engine._cc_engine_story_save_state() !== 1) return [];
    const pointer = engine._cc_engine_story_save_state_data();
    const size = engine._cc_engine_story_save_state_size();
    return Array.from(engine.HEAPU8.slice(pointer, pointer + size));
  });
  assert.ok(savedState.length > 0);

  const confirm = await controlPoint(2);
  await page.mouse.click(confirm.x, confirm.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '0',
  );

  assert.equal(await page.evaluate((bytes) => {
    const { engine } = window.caocaoWebTarget;
    const pointer = engine._malloc(bytes.length);
    engine.HEAPU8.set(bytes, pointer);
    const loaded = engine._cc_engine_story_load_state(pointer, bytes.length);
    engine._free(pointer);
    return loaded;
  }, savedState), 1);
  assert.equal(await page.evaluate(() => (
    window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(2)
  )), changedRange);

  await page.evaluate(() => {
    window.caocaoWebTarget.engine._cc_engine_story_reset_class_attack_ranges();
  });
  assert.equal(await page.evaluate(() => (
    window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(2)
  )), before);

  assert.deepEqual(errors, []);
  console.log('PASS: editor menu, shared range updates, save-state persistence, reset, and close flow');
} finally {
  await browser.close();
}
