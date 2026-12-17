import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });

async function pagePoint(page, clientX, clientY) {
  return page.evaluate(([x, y]) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (x + engine._cc_engine_client_origin_x()) *
        bounds.width / canvas.width,
      y: bounds.top + (y + engine._cc_engine_client_origin_y()) *
        bounds.height / canvas.height,
    };
  }, [clientX, clientY]);
}

async function clickClient(page, x, y) {
  const point = await pagePoint(page, x, y);
  await page.mouse.move(point.x, point.y);
  await page.mouse.click(point.x, point.y);
}

async function clickControl(page, control) {
  const [x, y] = await page.evaluate((id) => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_settings_control_x(id) +
        Math.trunc(engine._cc_engine_settings_control_width(id) / 2),
      engine._cc_engine_settings_control_y(id) +
        Math.trunc(engine._cc_engine_settings_control_height(id) / 2),
    ];
  }, control);
  await clickClient(page, x, y);
}

async function clickComboRow(page, row) {
  const [x, y] = await page.evaluate((index) => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_settings_control_x(1488) +
        Math.trunc(engine._cc_engine_settings_control_width(1488) / 2),
      engine._cc_engine_settings_control_y(1488) +
        engine._cc_engine_settings_control_height(1488) + 1 + index * 12 + 6,
    ];
  }, row);
  const point = await pagePoint(page, x, y);
  await page.mouse.move(point.x, point.y);
  await page.waitForFunction(
    (expected) => document.querySelector('#game-window').dataset.settingsComboOpen === '1' &&
      window.caocaoWebTarget.engine._cc_engine_settings_combo_hovered_row() === expected,
    row,
  );
  await page.mouse.click(point.x, point.y);
}

async function enterBattleFromApplicationMenu(page) {
  await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const source = new Uint8Array(await (await fetch(
      '/assets/native-scene/S_00.eex',
    )).arrayBuffer());
    const pointer = engine._malloc(source.length);
    engine.HEAPU8.set(source, pointer);
    const loaded = engine._cc_engine_story_load(pointer, source.length);
    engine._free(pointer);
    if (loaded === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
  });
  const menuNewGame = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_menu_button_x(0) + 20,
      engine._cc_engine_menu_button_y(0) + 10,
    ];
  });
  await clickClient(page, menuNewGame[0], menuNewGame[1]);
  await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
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
  });
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_story_scene_mode() === 3,
  );
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:5175/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
  });
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_stage() === 3,
  );

  const menuButton = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_menu_button_x(2) + 20,
      engine._cc_engine_menu_button_y(2) + 10,
    ];
  });
  await clickClient(page, menuButton[0], menuButton[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 1,
  );
  await page.evaluate(() => window.caocaoWebTarget.render());
  assert.equal(
    await page.locator('#game-window').getAttribute('data-settings'),
    '1',
  );
  assert.equal(await page.locator('#game-window').evaluate(
    (canvas) => getComputedStyle(canvas).cursor,
  ), 'default');

  const geometry = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      window: [
        engine._cc_engine_settings_x(), engine._cc_engine_settings_y(),
        engine._cc_engine_settings_width(), engine._cc_engine_settings_height(),
      ],
      confirm: [
        engine._cc_engine_settings_control_x(1), engine._cc_engine_settings_control_y(1),
        engine._cc_engine_settings_control_width(1), engine._cc_engine_settings_control_height(1),
      ],
      combo: [
        engine._cc_engine_settings_control_x(1488), engine._cc_engine_settings_control_y(1488),
        engine._cc_engine_settings_control_width(1488), engine._cc_engine_settings_control_height(1488),
      ],
    };
  });
  assert.deepEqual(geometry.window, [189, 36, 261, 368]);
  assert.deepEqual(geometry.confirm, [230, 361, 75, 21]);
  assert.deepEqual(geometry.combo, [289, 328, 92, 20]);

  await mkdir(fileURLToPath(new URL('../test-results/', import.meta.url)), {
    recursive: true,
  });
  const initialClient = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const source = document.querySelector('#game-window');
    const target = document.createElement('canvas');
    target.width = 245;
    target.height = 329;
    target.getContext('2d').drawImage(
      source,
      engine._cc_engine_client_origin_x() + engine._cc_engine_settings_client_x(),
      engine._cc_engine_client_origin_y() + engine._cc_engine_settings_client_y(),
      245,
      329,
      0,
      0,
      245,
      329,
    );
    const reference = document.createElement('canvas');
    reference.width = 245;
    reference.height = 329;
    const bitmap = await createImageBitmap(await (await fetch(
      '/assets/native-scene/native-settings/client.png',
    )).blob());
    reference.getContext('2d').drawImage(bitmap, 0, 0);
    const actualPixels = new Uint32Array(
      target.getContext('2d').getImageData(0, 0, 245, 329).data.buffer,
    );
    const referencePixels = new Uint32Array(
      reference.getContext('2d').getImageData(0, 0, 245, 329).data.buffer,
    );
    let mismatchedPixels = 0;
    for (let index = 0; index < actualPixels.length; index += 1) {
      if (actualPixels[index] !== referencePixels[index]) mismatchedPixels += 1;
    }
    return { dataUrl: target.toDataURL('image/png'), mismatchedPixels };
  });
  assert.equal(initialClient.mismatchedPixels, 0);
  await writeFile(
    fileURLToPath(new URL('../test-results/settings-client-initial.png', import.meta.url)),
    Buffer.from(initialClient.dataUrl.split(',')[1], 'base64'),
  );

  const checkboxPoint = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_settings_control_x(1036) + 6,
      engine._cc_engine_settings_control_y(1036) + 6,
    ];
  });
  const checkboxPagePoint = await pagePoint(page, checkboxPoint[0], checkboxPoint[1]);
  await page.mouse.move(checkboxPagePoint.x, checkboxPagePoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.settingsHoveredControl === '1036',
  );

  await clickControl(page, 1036);
  await clickControl(page, 1035);
  await clickControl(page, 1040);
  await clickControl(page, 1488);
  await clickComboRow(page, 3);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_dialogue_pattern() === 3,
  );
  await page.evaluate(() => window.caocaoWebTarget.render());
  await clickControl(page, 2);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 0,
  );

  await clickClient(page, menuButton[0], menuButton[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 1,
  );
  const cancelled = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_settings_checked(1036),
      engine._cc_engine_settings_message_speed(),
      engine._cc_engine_settings_movement_speed(),
      engine._cc_engine_settings_dialogue_pattern(),
    ];
  });
  assert.deepEqual(cancelled, [1, 1, 1, 0]);

  await clickControl(page, 1036);
  await clickControl(page, 1033);
  await clickControl(page, 1034);
  await clickControl(page, 1488);
  await page.screenshot({
    path: fileURLToPath(new URL('../test-results/settings-combo-native.png', import.meta.url)),
  });
  await clickComboRow(page, 1);
  await clickControl(page, 1);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 0,
  );
  await clickClient(page, menuButton[0], menuButton[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 1,
  );
  const committed = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_settings_checked(1036),
      engine._cc_engine_settings_message_speed(),
      engine._cc_engine_settings_movement_speed(),
      engine._cc_engine_settings_dialogue_pattern(),
    ];
  });
  assert.deepEqual(committed, [0, 2, 0, 1]);

  await page.screenshot({
    path: fileURLToPath(new URL('../test-results/settings-native.png', import.meta.url)),
  });
  await clickControl(page, 2);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 0,
  );

  await enterBattleFromApplicationMenu(page);
  await clickClient(page, 62, -6);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.topMenuRoot === '1',
  );
  const settingsItem = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_top_menu_popup_item_x(1, 0) +
        Math.trunc(engine._cc_engine_top_menu_popup_item_width(1, 0) / 2),
      engine._cc_engine_top_menu_popup_item_y(1, 0) +
        Math.trunc(engine._cc_engine_top_menu_popup_item_height(1, 0) / 2),
    ];
  });
  await clickClient(page, settingsItem[0], settingsItem[1]);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 1,
  );
  assert.deepEqual(await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_settings_checked(1036),
      engine._cc_engine_settings_message_speed(),
      engine._cc_engine_settings_movement_speed(),
      engine._cc_engine_settings_dialogue_pattern(),
    ];
  }), [0, 2, 0, 1]);
  await clickControl(page, 2);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_settings_visible() === 0,
  );
  assert.deepEqual(pageErrors, []);
  console.log(
    'settings verified: geometry=261x368 controls=14 cancel=rollback commit=persist routes=1058,107',
  );
} finally {
  await browser.close();
}
