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
}

async function pagePoint(page, x, y) {
  return page.evaluate(([clientX, clientY]) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (clientX + engine._cc_engine_client_origin_x()) *
        bounds.width / canvas.width,
      y: bounds.top + (clientY + engine._cc_engine_client_origin_y()) *
        bounds.height / canvas.height,
    };
  }, [x, y]);
}

async function clickNativePoint(page, x, y) {
  const point = await pagePoint(page, x, y);
  await page.mouse.move(point.x, point.y);
  await page.mouse.click(point.x, point.y);
}

async function clickDialogOffset(page, x, y) {
  const point = await page.evaluate(([offsetX, offsetY]) => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_x() + offsetX,
      engine._cc_engine_native_dialog_y() + offsetY,
    ];
  }, [x, y]);
  await clickNativePoint(page, point[0], point[1]);
}

async function confirmButtonPoint(page, which) {
  return page.evaluate((buttonIndex) => {
    const { engine } = window.caocaoWebTarget;
    const width = engine._cc_engine_native_dialog_width();
    const height = engine._cc_engine_native_dialog_height();
    const extraWidth = Math.max(0, width - 198);
    const extraHeight = Math.max(0, height - 125);
    const remaining = Math.max(0, 182 + extraWidth - 150);
    const x = buttonIndex === 0
      ? 8 + Math.trunc(remaining / 3)
      : 8 + 75 + Math.trunc((remaining * 2) / 3);
    return {
      x: engine._cc_engine_native_dialog_x() + x + 37,
      y: engine._cc_engine_native_dialog_y() + 31 + 54 + extraHeight + 10,
    };
  }, which);
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  await clickNativePoint(page, 10, -6);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_top_menu_root() === 0,
  );
  const saveCommand = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_top_menu_popup_item_x(0, 1) +
        engine._cc_engine_top_menu_popup_item_width(0, 1) / 2,
      engine._cc_engine_top_menu_popup_item_y(0, 1) +
        engine._cc_engine_top_menu_popup_item_height(0, 1) / 2,
    ];
  });
  await clickNativePoint(page, saveCommand[0], saveCommand[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 338,
  );

  const saveList = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      rows: engine._cc_engine_native_dialog_list_count(),
      visible: engine._cc_engine_native_dialog_list_visible_rows(),
      description: engine.UTF8ToString(engine._cc_engine_native_save_slot_description(0)),
      dataset: document.querySelector('#game-window').dataset.nativeSaveList,
    };
  });
  assert.equal(saveList.rows, 10);
  assert.equal(saveList.visible, 10);
  assert.ok(saveList.description.length > 0);
  assert.equal(saveList.dataset, '1');

  await clickDialogOffset(page, 26, 61);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 340,
  );
  assert.ok(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_width() > 198,
  ));
  assert.match(
    await page.evaluate(() => window.caocaoWebTarget.engine.UTF8ToString(
      window.caocaoWebTarget.engine._cc_engine_native_dialog_confirm_message(),
    )),
    /No\.01/,
  );

  const noPoint = await confirmButtonPoint(page, 1);
  await clickNativePoint(page, noPoint.x, noPoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 338,
  );
  assert.equal(
    await page.evaluate(
      () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_selected_row(),
    ),
    0,
  );

  await clickDialogOffset(page, 26, 61);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 340,
  );
  const yesPoint = await confirmButtonPoint(page, 0);
  await clickNativePoint(page, yesPoint.x, yesPoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.nativeStorageRequest,
  );
  assert.equal(
    await page.evaluate(
      () => document.querySelector('#game-window').dataset.nativeStorageRequest,
    ),
    '1:0',
  );
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native save/load list and resource-340 confirmation lifecycle');
} finally {
  await browser.close();
}
