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
  const savedActor = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const count = engine._cc_engine_story_battle_actor_count();
    for (let slot = 0; slot < count; slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const pointer = engine._cc_engine_story_battle_actor_bytes(slot);
      const u32 = (offset) => engine.HEAPU8[pointer + offset] |
        (engine.HEAPU8[pointer + offset + 1] << 8) |
        (engine.HEAPU8[pointer + offset + 2] << 16) |
        (engine.HEAPU8[pointer + offset + 3] << 24);
      return {
        slot,
        hp: u32(0x10) >>> 0,
        mp: u32(0x14) >>> 0,
        x: engine.HEAPU8[pointer + 6],
        y: engine.HEAPU8[pointer + 7],
      };
    }
    throw new Error('No active battle actor for save persistence test');
  });
  await clickNativePoint(page, 10, -6);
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
    () => {
      const canvas = document.querySelector('#game-window');
      return window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 339
        || Boolean(canvas.dataset.nativeStorageError);
    },
  );
  assert.equal(
    await page.evaluate(
      () => document.querySelector('#game-window').dataset.nativeStorageError,
    ),
    undefined,
  );
  assert.equal(
    await page.evaluate(
      () => document.querySelector('#game-window').dataset.nativeStorageRequest,
    ),
    '1:0',
  );
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine.UTF8ToString(
      window.caocaoWebTarget.engine._cc_engine_native_dialog_message(),
    )),
    '保存完毕。',
  );
  const storedActor = await page.evaluate(({ slot }) => new Promise((resolve, reject) => {
    const request = indexedDB.open('caocaozhuan-native-save', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const store = request.result.transaction('partitions').objectStore('partitions');
      const get = store.get(0);
      get.onerror = () => reject(get.error);
      get.onsuccess = () => {
        const actor = 0x515 + slot * 0x1a;
        const { engine } = window.caocaoWebTarget;
        const pointer = engine._cc_engine_story_battle_actor_bytes(slot);
        resolve({
          d: get.result.data.length,
          s: get.result.battle.length,
          e: get.result.events.length,
          hp: get.result.battle[actor + 2] | (get.result.battle[actor + 3] << 8),
          mp: get.result.battle[actor + 4] | (get.result.battle[actor + 5] << 8),
          x: get.result.battle[actor + 8],
          y: get.result.battle[actor + 9],
          engineHp: engine.HEAPU8[pointer + 0x10],
          engineMp: engine.HEAPU8[pointer + 0x14],
          engineX: engine.HEAPU8[pointer + 6],
          engineY: engine.HEAPU8[pointer + 7],
        });
      };
    };
  }), savedActor);
  assert.deepEqual(
    [storedActor.d, storedActor.s, storedActor.e],
    [21724, 5891, 10330],
  );
  assert.deepEqual(
    [storedActor.hp, storedActor.mp, storedActor.x, storedActor.y],
    [storedActor.engineHp, storedActor.engineMp, storedActor.engineX, storedActor.engineY],
  );
  const expectedActor = await page.evaluate(({ slot }) => new Promise((resolve, reject) => {
    const request = indexedDB.open('caocaozhuan-native-save', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const transaction = request.result.transaction('partitions', 'readwrite');
      const store = transaction.objectStore('partitions');
      const get = store.get(0);
      get.onerror = () => reject(get.error);
      get.onsuccess = () => {
        const record = get.result;
        const actor = 0x515 + slot * 0x1a;
        const { engine } = window.caocaoWebTarget;
        const width = engine._cc_engine_story_battle_width();
        const height = engine._cc_engine_story_battle_height();
        const occupancy = 0x10c3;
        const oldIndex = record.battle[actor + 9] * width + record.battle[actor + 8];
        let newX = -1;
        let newY = -1;
        for (let y = 0; y < height && newX < 0; y += 1) {
          for (let x = 0; x < width; x += 1) {
            if (record.battle[occupancy + y * width + x] === 0xff) {
              newX = x;
              newY = y;
              break;
            }
          }
        }
        if (newX < 0) throw new Error('No empty cell for save restore test');
        record.battle[actor + 2] = 0x41;
        record.battle[actor + 3] = 0x01;
        record.battle[actor + 4] = 77;
        record.battle[actor + 5] = 0;
        record.battle[actor + 8] = newX;
        record.battle[actor + 9] = newY;
        record.battle[occupancy + newY * width + newX] =
          record.battle[occupancy + oldIndex];
        record.battle[occupancy + oldIndex] = 0xff;
        store.put(record);
        transaction.oncomplete = () => resolve({
          slot, hp: 321, mp: 77, x: newX, y: newY,
        });
        transaction.onerror = () => reject(transaction.error);
      };
    };
  }), savedActor);

  const okPoint = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_x() +
        engine._cc_engine_native_dialog_confirm_button_x() +
        engine._cc_engine_native_dialog_confirm_button_width() / 2,
      engine._cc_engine_native_dialog_y() +
        engine._cc_engine_native_dialog_confirm_button_y() +
        engine._cc_engine_native_dialog_confirm_button_height() / 2,
    ];
  });
  await clickNativePoint(page, okPoint[0], okPoint[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 0,
  );

  await clickNativePoint(page, 10, -6);
  const loadCommand = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_top_menu_popup_item_x(0, 0) +
        engine._cc_engine_top_menu_popup_item_width(0, 0) / 2,
      engine._cc_engine_top_menu_popup_item_y(0, 0) +
        engine._cc_engine_top_menu_popup_item_height(0, 0) / 2,
    ];
  });
  await clickNativePoint(page, loadCommand[0], loadCommand[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 337,
  );
  await clickDialogOffset(page, 26, 61);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 340,
  );
  const loadYesPoint = await confirmButtonPoint(page, 0);
  await clickNativePoint(page, loadYesPoint.x, loadYesPoint.y);
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    return canvas.dataset.nativeStorageRequest === '2:0'
      || Boolean(canvas.dataset.nativeStorageError);
  });
  assert.equal(
    await page.evaluate(
      () => document.querySelector('#game-window').dataset.nativeStorageError,
    ),
    undefined,
  );
  assert.equal(
    await page.evaluate(
      () => document.querySelector('#game-window').dataset.nativeStorageRequest,
    ),
    '2:0',
  );
  const restoredActor = await page.evaluate(({ slot }) => {
    const { engine } = window.caocaoWebTarget;
    const pointer = engine._cc_engine_story_battle_actor_bytes(slot);
    const u32 = (offset) => engine.HEAPU8[pointer + offset] |
      (engine.HEAPU8[pointer + offset + 1] << 8) |
      (engine.HEAPU8[pointer + offset + 2] << 16) |
      (engine.HEAPU8[pointer + offset + 3] << 24);
    return {
      slot,
      hp: u32(0x10) >>> 0,
      mp: u32(0x14) >>> 0,
      x: engine.HEAPU8[pointer + 6],
      y: engine.HEAPU8[pointer + 7],
    };
  }, expectedActor);
  assert.deepEqual(restoredActor, expectedActor);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native save/load partitions, actor restore and resource-339 lifecycle');
} finally {
  await browser.close();
}
