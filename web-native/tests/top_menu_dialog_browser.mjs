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

async function openIntelligenceItem(page, item) {
  const rootPoint = await pagePoint(page, 100, -6);
  await page.mouse.click(rootPoint.x, rootPoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.topMenuRoot === '2',
  );
  const itemPoint = await page.evaluate((index) => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_top_menu_popup_item_x(2, index) +
        engine._cc_engine_top_menu_popup_item_width(2, index) / 2,
      engine._cc_engine_top_menu_popup_item_y(2, index) +
        engine._cc_engine_top_menu_popup_item_height(2, index) / 2,
    ];
  }, item);
  const itemPagePoint = await pagePoint(page, itemPoint[0], itemPoint[1]);
  await page.mouse.move(itemPagePoint.x, itemPagePoint.y);
  await page.waitForFunction(
    (index) => document.querySelector('#game-window').dataset.topMenuHoveredItem ===
      String(index),
    item,
  );
  await page.mouse.click(itemPagePoint.x, itemPagePoint.y);
}

async function clickDialogOffset(page, x, y) {
  const point = await page.evaluate(([offsetX, offsetY]) => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_x() + offsetX,
      engine._cc_engine_native_dialog_y() + offsetY,
    ];
  }, [x, y]);
  const pagePosition = await pagePoint(page, point[0], point[1]);
  await page.mouse.click(pagePosition.x, pagePosition.y);
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const rootPoint = await pagePoint(page, 100, -6);
  await page.mouse.click(rootPoint.x, rootPoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.topMenuRoot === '2',
  );

  const itemPoint = await pagePoint(page, 342, 8);
  await page.mouse.move(itemPoint.x, itemPoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.topMenuHoveredItem === '0',
  );
  await page.mouse.click(itemPoint.x, itemPoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 186,
  );

  const roster = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      rows: engine._cc_engine_native_dialog_list_count(),
      friendly: engine._cc_engine_native_dialog_roster_friendly(),
      visibleRows: engine._cc_engine_native_dialog_list_visible_rows(),
      scroll: engine._cc_engine_native_dialog_list_scroll_row(),
      dataset: document.querySelector('#game-window').dataset.nativeDialog,
    };
  });
  assert.equal(roster.dataset, '186');
  assert.equal(roster.friendly, 1);
  assert.ok(roster.rows > 0);
  assert.equal(roster.visibleRows, Math.min(roster.rows, 15));

  const enemyPoint = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_x() + 110,
      engine._cc_engine_native_dialog_y() + 284,
    ];
  });
  const enemyPagePoint = await pagePoint(page, enemyPoint[0], enemyPoint[1]);
  await page.mouse.click(enemyPagePoint.x, enemyPagePoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_roster_friendly() === 0,
  );

  const enemyRows = await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_count(),
  );
  assert.ok(enemyRows > 0);
  if (enemyRows > 15) {
    const listPoint = await page.evaluate(() => {
      const { engine } = window.caocaoWebTarget;
      return [
        engine._cc_engine_native_dialog_x() + 100,
        engine._cc_engine_native_dialog_y() + 80,
      ];
    });
    const listPagePoint = await pagePoint(page, listPoint[0], listPoint[1]);
    await page.mouse.move(listPagePoint.x, listPagePoint.y);
    await page.mouse.wheel(0, 100);
    await page.waitForFunction(
      () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_scroll_row() > 0,
    );
  }

  const confirmPoint = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_x() + 549,
      engine._cc_engine_native_dialog_y() + 281,
    ];
  });
  const confirmPagePoint = await pagePoint(page, confirmPoint[0], confirmPoint[1]);
  await page.mouse.click(confirmPagePoint.x, confirmPagePoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 0,
  );

  const dialogs = [
    { item: 1, resource: 325, close: [438, 300] },
    { item: 2, resource: 335, close: [551, 366] },
    { item: 3, resource: 333, close: [259, 123] },
    { item: 4, resource: 345, close: [140, 67] },
    { item: 7, resource: 348, close: [140, 85] },
  ];
  for (const dialog of dialogs) {
    await openIntelligenceItem(page, dialog.item);
    await page.waitForFunction(
      (resource) => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() ===
        resource,
      dialog.resource,
    );
    const drawn = await page.evaluate(() => {
      window.caocaoWebTarget.render();
      return document.querySelector('#game-window').dataset.nativeDialog;
    });
    assert.equal(drawn, String(dialog.resource));
    await clickDialogOffset(page, dialog.close[0], dialog.close[1]);
    await page.waitForFunction(
      () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 0,
    );
  }
  assert.deepEqual(pageErrors, []);
  console.log(
    `top-menu dialogs verified: roster=${roster.rows}/${enemyRows} ` +
    `resources=${dialogs.map((dialog) => dialog.resource).join(',')}`,
  );
} finally {
  await browser.close();
}
