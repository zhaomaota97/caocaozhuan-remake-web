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
  await page.mouse.move(pagePosition.x, pagePosition.y);
  await page.mouse.click(pagePosition.x, pagePosition.y);
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);
  assert.equal(
    await page.evaluate(
      () => window.caocaoWebTarget.engine._cc_engine_story_unsupported_opcode(),
    ),
    -1,
  );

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
    { item: 1, resource: 325, close: [447, 331] },
    { item: 2, resource: 335, close: [559, 397] },
    { item: 3, resource: 333, close: [508, 15] },
    { item: 4, resource: 339, close: null },
    { item: 7, resource: 348, close: [148, 116] },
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
    if (dialog.resource === 325) {
      const weapons = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const categories = Array.from(
          { length: engine._cc_engine_story_item_count() },
          (_, item) => engine._cc_engine_story_item_category(item),
        );
        return {
          itemCount: categories.length,
          weaponCount: categories.filter((category) => category < 63).length,
          itemTabsCount: categories.filter((category) => category >= 63).length,
          tab: engine._cc_engine_native_dialog_tab(),
          rows: engine._cc_engine_native_dialog_list_count(),
          datasetTab: document.querySelector('#game-window').dataset.nativeDialogTab,
        };
      });
      assert.equal(weapons.itemCount, 104);
      assert.equal(weapons.weaponCount, 87);
      assert.equal(weapons.itemTabsCount, 17);
      assert.equal(weapons.tab, 0);
      assert.equal(weapons.rows, 87);
      assert.equal(weapons.datasetTab, '0');

      await clickDialogOffset(page, 100, 42);
      await page.waitForFunction(
        () => window.caocaoWebTarget.engine._cc_engine_native_dialog_tab() === 1,
      );
      await clickDialogOffset(page, 70, 79);
      await page.waitForFunction(
        () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_selected_row() === 0,
      );
      const itemPoint = await page.evaluate(() => {
        const { engine } = window.caocaoWebTarget;
        return [
          engine._cc_engine_native_dialog_x() + 70,
          engine._cc_engine_native_dialog_y() + 79,
        ];
      });
      const itemPagePoint = await pagePoint(page, itemPoint[0], itemPoint[1]);
      await page.mouse.move(itemPagePoint.x, itemPagePoint.y);
      await page.mouse.wheel(0, 100);
      const items = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const canvas = document.querySelector('#game-window');
        return {
          tab: engine._cc_engine_native_dialog_tab(),
          rows: engine._cc_engine_native_dialog_list_count(),
          scroll: engine._cc_engine_native_dialog_list_scroll_row(),
          firstItem: Number(canvas.dataset.nativeDialogFirstItem),
          datasetTab: canvas.dataset.nativeDialogTab,
          datasetRows: Number(canvas.dataset.nativeDialogRowCount),
        };
      });
      assert.equal(items.tab, 1);
      assert.equal(items.rows, 17);
      assert.ok(items.scroll > 0);
      assert.ok(items.firstItem >= 87);
      assert.equal(items.datasetTab, '1');
      assert.equal(items.datasetRows, 17);
    }
    if (dialog.resource === 335) {
      const terrain = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const canvas = document.querySelector('#game-window');
        return {
          rows: engine._cc_engine_native_dialog_list_count(),
          visibleRows: engine._cc_engine_native_dialog_list_visible_rows(),
          adaptation: engine._cc_engine_story_terrain_adaptation(0, 0),
          cost: engine._cc_engine_story_terrain_cost(0, 0),
          firstTerrain: Number(canvas.dataset.nativeDialogFirstTerrain),
          datasetRows: Number(canvas.dataset.nativeDialogTerrainRows),
        };
      });
      assert.equal(terrain.rows, 28);
      assert.equal(terrain.visibleRows, 6);
      assert.equal(terrain.adaptation, 10);
      assert.equal(terrain.cost, 1);
      assert.equal(terrain.firstTerrain, 0);
      assert.equal(terrain.datasetRows, 28);

      const terrainPoint = await page.evaluate(() => {
        const { engine } = window.caocaoWebTarget;
        return [
          engine._cc_engine_native_dialog_x() + 100,
          engine._cc_engine_native_dialog_y() + 100,
        ];
      });
      const terrainPagePoint = await pagePoint(page, terrainPoint[0], terrainPoint[1]);
      await page.mouse.move(terrainPagePoint.x, terrainPagePoint.y);
      await page.mouse.wheel(0, 100);
      await page.waitForFunction(
        () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_scroll_row() > 0,
      );
      const scrolled = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const canvas = document.querySelector('#game-window');
        return {
          scroll: engine._cc_engine_native_dialog_list_scroll_row(),
          firstTerrain: Number(canvas.dataset.nativeDialogFirstTerrain),
        };
      });
      assert.ok(scrolled.scroll > 0);
      assert.ok(scrolled.firstTerrain > 0);
    }
    if (dialog.resource === 333) {
      const treasure = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const canvas = document.querySelector('#game-window');
        return {
          rows: engine._cc_engine_native_dialog_list_count(),
          visibleRows: engine._cc_engine_native_dialog_list_visible_rows(),
          width: engine._cc_engine_native_dialog_width(),
          height: engine._cc_engine_native_dialog_height(),
          firstTreasure: Number(canvas.dataset.nativeDialogFirstTreasure),
          datasetRows: Number(canvas.dataset.nativeDialogTreasureRows),
        };
      });
      assert.equal(treasure.rows, 50);
      assert.equal(treasure.visibleRows, 6);
      assert.equal(treasure.width, 526);
      assert.equal(treasure.height, 435);
      assert.equal(treasure.firstTreasure, 0);
      assert.equal(treasure.datasetRows, 50);

      await clickDialogOffset(page, 50, 50);
      await page.waitForFunction(
        () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_selected_row() === 0,
      );
      const treasurePoint = await page.evaluate(() => {
        const { engine } = window.caocaoWebTarget;
        return [
          engine._cc_engine_native_dialog_x() + 100,
          engine._cc_engine_native_dialog_y() + 100,
        ];
      });
      const treasurePagePoint = await pagePoint(page, treasurePoint[0], treasurePoint[1]);
      await page.mouse.move(treasurePagePoint.x, treasurePagePoint.y);
      await page.mouse.wheel(0, 100);
      await page.waitForFunction(
        () => window.caocaoWebTarget.engine._cc_engine_native_dialog_list_scroll_row() > 0,
      );
      const scrolledTreasure = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const canvas = document.querySelector('#game-window');
        return {
          scroll: engine._cc_engine_native_dialog_list_scroll_row(),
          firstTreasure: Number(canvas.dataset.nativeDialogFirstTreasure),
        };
      });
      assert.ok(scrolledTreasure.scroll > 0);
      assert.ok(scrolledTreasure.firstTreasure >= 3);
    }
    if (dialog.resource === 339) {
      const confirm = await page.evaluate(() => {
        const { engine, render } = window.caocaoWebTarget;
        render();
        const canvas = document.querySelector('#game-window');
        return {
          width: engine._cc_engine_native_dialog_width(),
          height: engine._cc_engine_native_dialog_height(),
          message: canvas.dataset.nativeDialogMessage,
          button: canvas.dataset.nativeDialogConfirmButton,
          suspended: engine._cc_engine_presentation_suspended(),
          mode: engine._cc_engine_main_window_mode(),
          datasetSuspended: canvas.dataset.presentationSuspended,
        };
      });
      assert.equal(confirm.width, 171);
      assert.equal(confirm.height, 125);
      assert.equal(confirm.message, '现在无法显示');
      assert.equal(confirm.button, '48,85');
      assert.equal(confirm.suspended, 1);
      assert.equal(confirm.mode, 0);
      assert.equal(confirm.datasetSuspended, '1');
      const frozenBefore = await page.evaluate(() =>
        window.caocaoWebTarget.engine._cc_engine_story_battle_camera_x());
      await page.waitForTimeout(250);
      const frozenAfter = await page.evaluate(() => ({
        cameraX: window.caocaoWebTarget.engine._cc_engine_story_battle_camera_x(),
        suspended: window.caocaoWebTarget.engine._cc_engine_presentation_suspended(),
      }));
      assert.equal(frozenAfter.suspended, 1);
      assert.equal(frozenAfter.cameraX, frozenBefore);
      await clickDialogOffset(page, 48 + 37, 85 + 10);
    } else {
      await clickDialogOffset(page, dialog.close[0], dialog.close[1]);
    }
    await page.waitForFunction(
      () => window.caocaoWebTarget.engine._cc_engine_native_dialog_resource() === 0,
    );
    if (dialog.resource === 339) {
      const resumed = await page.evaluate(() => ({
        suspended: window.caocaoWebTarget.engine._cc_engine_presentation_suspended(),
        mode: window.caocaoWebTarget.engine._cc_engine_main_window_mode(),
      }));
      assert.equal(resumed.suspended, 0);
      assert.equal(resumed.mode, 3);
    }
  }

  const speedRoot = await pagePoint(page, 138, -6);
  await page.mouse.click(speedRoot.x, speedRoot.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.topMenuRoot === '3',
  );
  const speedItem = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_top_menu_popup_item_x(3, 1) +
        engine._cc_engine_top_menu_popup_item_width(3, 1) / 2,
      engine._cc_engine_top_menu_popup_item_y(3, 1) +
        engine._cc_engine_top_menu_popup_item_height(3, 1) / 2,
    ];
  });
  const speedPoint = await pagePoint(page, speedItem[0], speedItem[1]);
  await page.mouse.click(speedPoint.x, speedPoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.speed === '2',
  );
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_speed_multiplier()),
    2,
  );

  const editorRoot = await pagePoint(page, 180, -6);
  await page.mouse.click(editorRoot.x, editorRoot.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.topMenuRoot === '4',
  );
  const editorItem = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_top_menu_popup_item_x(4, 0) +
        engine._cc_engine_top_menu_popup_item_width(4, 0) / 2,
      engine._cc_engine_top_menu_popup_item_y(4, 0) +
        engine._cc_engine_top_menu_popup_item_height(4, 0) / 2,
    ];
  });
  const editorItemPoint = await pagePoint(page, editorItem[0], editorItem[1]);
  await page.mouse.click(editorItemPoint.x, editorItemPoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_class_editor_visible() === 1,
  );

  const editorInitial = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      selected: engine._cc_engine_class_editor_selected_class(),
      range: engine._cc_engine_story_class_attack_range(0),
      count: engine._cc_engine_class_editor_class_count(),
      dataset: document.querySelector('#game-window').dataset.classEditor,
    };
  });
  assert.equal(editorInitial.dataset, '1');
  assert.equal(editorInitial.selected, 0);
  assert.equal(editorInitial.count, 53);

  const editorButtonPoint = async (x, y) => {
    const point = await page.evaluate(([localX, localY]) => {
      const { engine } = window.caocaoWebTarget;
      return [
        engine._cc_engine_class_editor_x() + localX,
        engine._cc_engine_class_editor_y() + localY,
      ];
    }, [x, y]);
    return pagePoint(page, point[0], point[1]);
  };
  const plusPoint = await editorButtonPoint(394 + 16, 171 + 12);
  await page.mouse.click(plusPoint.x, plusPoint.y);
  await page.waitForFunction(
    (range) => window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(0) ===
      range,
    Math.min(31, editorInitial.range + 1),
  );

  const restorePoint = await editorButtonPoint(292 + 72, 217 + 14);
  await page.mouse.click(restorePoint.x, restorePoint.y);
  await page.waitForFunction(
    (range) => window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(0) ===
      range,
    editorInitial.range,
  );

  await page.mouse.click(plusPoint.x, plusPoint.y);
  await page.waitForFunction(
    (range) => window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(0) ===
      range,
    Math.min(31, editorInitial.range + 1),
  );
  const restoreAllPoint = await editorButtonPoint(292 + 72, 251 + 14);
  await page.mouse.click(restoreAllPoint.x, restoreAllPoint.y);
  await page.waitForFunction(
    (range) => window.caocaoWebTarget.engine._cc_engine_story_class_attack_range(0) ===
      range,
    editorInitial.range,
  );
  assert.equal(
    await page.evaluate(
      () => window.caocaoWebTarget.engine._cc_engine_story_set_class_attack_range(0, 32),
    ),
    0,
  );

  const closePoint = await editorButtonPoint(492 + 48, 376 + 14);
  await page.mouse.click(closePoint.x, closePoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_class_editor_visible() === 0,
  );
  assert.deepEqual(pageErrors, []);
  console.log(
    `top-menu dialogs verified: roster=${roster.rows}/${enemyRows} ` +
    `resources=${dialogs.map((dialog) => dialog.resource).join(',')} ` +
    `speed=2x classEditor=${editorInitial.count}`,
  );
} finally {
  await browser.close();
}
