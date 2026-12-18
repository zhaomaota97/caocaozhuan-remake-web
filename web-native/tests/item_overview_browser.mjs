import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(
  new URL('../public/assets/native-scene/S_00.eex', import.meta.url),
);
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

async function openBattle(page) {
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
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.battleActionMenuReady === '1',
  );
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const seeded = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    let actorSlot = -1;
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) === 2) {
        actorSlot = slot;
        break;
      }
    }
    if (actorSlot < 0) throw new Error('expected a live battle actor');
    const identityA = 0;
    const identityB = 1;

    for (let identity = 0; identity < 0xae; identity += 1) {
      engine._cc_engine_story_test_set_character_byte(identity, 0x2a, 1);
      for (let slot = 0; slot < 3; slot += 1) {
        const offset = 0x2e + slot * 3;
        engine._cc_engine_story_test_set_character_byte(identity, offset, 0xff);
        engine._cc_engine_story_test_set_character_byte(identity, offset + 1, 0);
        engine._cc_engine_story_test_set_character_byte(identity, offset + 2, 0);
      }
    }
    for (const identity of [identityA, identityB]) {
      engine._cc_engine_story_test_set_character_byte(identity, 0x2a, 0);
    }

    const equip = (identity, slot, item, level, experience) => {
      const offset = 0x2e + slot * 3;
      engine._cc_engine_story_test_set_character_byte(identity, offset, item);
      engine._cc_engine_story_test_set_character_byte(identity, offset + 1, level);
      engine._cc_engine_story_test_set_character_byte(identity, offset + 2, experience);
    };
    equip(identityA, 0, 0, 4, 10);
    equip(identityB, 0, 1, 5, 20);
    equip(identityA, 1, 2, 6, 30);
    equip(identityB, 1, 53, 5, 25);
    equip(identityA, 2, 40, 8, 0xff);
    equip(identityB, 2, 3, 7, 40);

    for (let item = 87; item <= 103; item += 1) {
      engine._cc_engine_story_battle_test_set_consumable_stock(item, 0);
    }
    engine._cc_engine_story_battle_test_set_consumable_stock(87, 2);
    engine._cc_engine_story_battle_test_set_consumable_stock(89, 5);
    engine._cc_engine_story_battle_test_set_consumable_stock(103, 1);

    engine._cc_engine_key_down(0x79);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x28);
    engine._cc_engine_key_down(0x0d);
    engine._cc_engine_take_command();
    render();

    const rows = [];
    for (let row = 0; row < engine._cc_engine_item_overview_row_count(); row += 1) {
      rows.push({
        item: engine._cc_engine_item_overview_row_item(row),
        owner: engine._cc_engine_item_overview_row_owner(row),
        level: engine._cc_engine_item_overview_row_level(row),
        experience: engine._cc_engine_item_overview_row_experience(row),
      });
    }
    const canvas = document.querySelector('#game-window');
    return {
      identityA,
      identityB,
      resource: engine._cc_engine_native_dialog_resource(),
      tab: engine._cc_engine_item_overview_tab(),
      rows,
      datasetRows: canvas.dataset.itemOverviewRows,
      columns: canvas.dataset.itemOverviewColumns,
      activeListControl: canvas.dataset.itemOverviewListControl,
      activeListWidth: canvas.dataset.itemOverviewListWidth,
      firstEffect: canvas.dataset.itemOverviewFirstEffect,
      firstPrice: canvas.dataset.itemOverviewFirstPrice,
      firstSpecial: canvas.dataset.itemOverviewFirstSpecial,
      levels: canvas.dataset.itemOverviewLevels,
      experiences: canvas.dataset.itemOverviewExperiences,
      attributes: canvas.dataset.itemOverviewAttributes,
      weaponListWidth: engine._cc_engine_native_dialog_control_width(1457),
      itemListWidth: engine._cc_engine_native_dialog_control_width(1003),
    };
  });

  assert.deepEqual(seeded.rows, [
    { item: 0, owner: seeded.identityA, level: 4, experience: 10 },
    { item: 1, owner: seeded.identityB, level: 5, experience: 20 },
    { item: 2, owner: seeded.identityA, level: 6, experience: 30 },
    { item: 53, owner: seeded.identityB, level: 5, experience: 25 },
    { item: 40, owner: seeded.identityA, level: 8, experience: 0xff },
    { item: 3, owner: seeded.identityB, level: 7, experience: 40 },
  ]);
  assert.deepEqual({
    resource: seeded.resource,
    tab: seeded.tab,
    datasetRows: seeded.datasetRows,
    columns: seeded.columns,
    activeListControl: seeded.activeListControl,
    activeListWidth: seeded.activeListWidth,
    firstEffect: seeded.firstEffect,
    firstPrice: seeded.firstPrice,
    firstSpecial: seeded.firstSpecial,
    levels: seeded.levels,
    experiences: seeded.experiences,
    attributes: seeded.attributes,
    weaponListWidth: seeded.weaponListWidth,
    itemListWidth: seeded.itemListWidth,
  }, {
    resource: 325,
    tab: 0,
    datasetRows: '6',
    columns: '0,12,3,5,1,2,10',
    activeListControl: '1457',
    activeListWidth: '461',
    firstEffect: '+40',
    firstPrice: '500',
    firstSpecial: '无',
    levels: '4,5,6,--,8,7',
    experiences: '10,20,30,--,MAX,40',
    attributes: '\u5251,\u5251,\u5251,\u8f85\u52a9,\u94e0\u7532,\u67aa',
    weaponListWidth: 461,
    itemListWidth: 380,
  });

  const okButtonPixels = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_client_x() + 401;
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_client_y() + 290;
    const assetX = engine._cc_engine_native_dialog_client_x() -
      engine._cc_engine_native_dialog_x() + 401;
    const assetY = engine._cc_engine_native_dialog_client_y() -
      engine._cc_engine_native_dialog_y() + 290;
    const width = 75;
    const height = 21;
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/325.png', location.href,
    ).href;
    await image.decode();
    const expected = document.createElement('canvas');
    expected.width = width;
    expected.height = height;
    expected.getContext('2d').drawImage(
      image, assetX, assetY, width, height, 0, 0, width, height,
    );
    const wanted = expected.getContext('2d').getImageData(
      0, 0, width, height,
    ).data;
    const actual = context.getImageData(x, y, width, height).data;
    let difference = 0;
    for (let index = 0; index < wanted.length; index += 1) {
      if (wanted[index] !== actual[index]) difference += 1;
    }
    return difference;
  });
  assert.equal(
    okButtonPixels,
    0,
    'item overview default button must match the native capture',
  );

  const tabPixels = (index) => page.evaluate(async (selected) => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const image = new Image();
    image.src = new URL(
      `assets/native-scene/native-dialog/item-overview-tabs-selected-${selected}.png`,
      location.href,
    ).href;
    await image.decode();
    const expected = document.createElement('canvas');
    expected.width = 120;
    expected.height = 21;
    expected.getContext('2d').drawImage(image, 0, 0);
    const wanted = expected.getContext('2d').getImageData(0, 0, 120, 21).data;
    const actual = context.getImageData(
      engine._cc_engine_client_origin_x() +
        engine._cc_engine_native_dialog_client_x() + 2,
      engine._cc_engine_client_origin_y() +
        engine._cc_engine_native_dialog_client_y() + 2,
      120,
      21,
    ).data;
    let difference = 0;
    for (let channel = 0; channel < wanted.length; channel += 1) {
      if (wanted[channel] !== actual[channel]) difference += 1;
    }
    return difference;
  }, index);

  assert.equal(
    await tabPixels(0),
    0,
    'item overview tabs must use the native owner-draw pixels',
  );

  const selected = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1457);
    const listY = engine._cc_engine_native_dialog_control_y(1457);
    engine._cc_engine_set_pointer(listX + 20, listY + 18 + 16 + 8);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      selected: engine._cc_engine_item_overview_selected_row(),
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
    };
  });
  assert.deepEqual(selected, { selected: 1, detailOpen: 0 });

  const detailOpened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1457);
    const listY = engine._cc_engine_native_dialog_control_y(1457);
    engine._cc_engine_set_pointer(listX + 20, listY + 18 + 32 + 8);
    engine._cc_engine_native_dialog_pointer_secondary();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      resource: engine._cc_engine_native_dialog_resource(),
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
      selected: engine._cc_engine_item_overview_selected_row(),
      item: engine._cc_engine_item_overview_item_detail_item_id(),
      level: engine._cc_engine_item_overview_item_detail_level(),
      experience: engine._cc_engine_item_overview_item_detail_experience(),
      dataset: canvas.dataset.itemOverviewItemDetailOpen,
      category: canvas.dataset.itemOverviewItemDetailCategory,
      price: canvas.dataset.itemOverviewItemDetailPrice,
      effect: canvas.dataset.itemOverviewItemDetailEffect,
      additional: canvas.dataset.itemOverviewItemDetailAdditional,
      description: canvas.dataset.itemOverviewItemDetailDescription,
      amount: canvas.dataset.itemOverviewItemDetailAmount,
      experienceGauge: canvas.dataset.itemOverviewItemDetailExperienceGauge,
    };
  });
  assert.deepEqual(detailOpened, {
    resource: 325,
    detailOpen: 1,
    selected: 2,
    item: 2,
    level: 6,
    experience: 30,
    dataset: '1',
    category: '\u5251',
    price: '3000',
    effect: '\u653b\u51fb\u529b +130',
    additional: '--',
    description: '\u5a01\u529b\u6700\u5927\u7684\u5251\u3002',
    amount: '6',
    experienceGauge: '1',
  });

  const parentBlocked = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const before = engine._cc_engine_item_overview_tab();
    const tabX = engine._cc_engine_native_dialog_control_x(1029);
    const tabY = engine._cc_engine_native_dialog_control_y(1029);
    engine._cc_engine_set_pointer(tabX + 64 + 10, tabY + 10);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      before,
      after: engine._cc_engine_item_overview_tab(),
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
    };
  });
  assert.deepEqual(parentBlocked, { before: 0, after: 0, detailOpen: 1 });

  const dragged = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const beforeX = engine._cc_engine_native_item_detail_origin_x();
    const beforeY = engine._cc_engine_native_item_detail_origin_y();
    engine._cc_engine_set_pointer(beforeX + 30, beforeY + 30);
    engine._cc_engine_pointer_down();
    engine._cc_engine_set_pointer(beforeX + 45, beforeY + 38);
    engine._cc_engine_pointer_up();
    return {
      dx: engine._cc_engine_native_item_detail_origin_x() - beforeX,
      dy: engine._cc_engine_native_item_detail_origin_y() - beforeY,
      dragging: engine._cc_engine_native_item_detail_dragging(),
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
    };
  });
  assert.deepEqual(dragged, { dx: 15, dy: 8, dragging: 0, detailOpen: 1 });

  const detailClosed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_confirm_x();
    const y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 5, y + 5);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      visible: engine._cc_engine_native_dialog_visible(),
      resource: engine._cc_engine_native_dialog_resource(),
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
      selected: engine._cc_engine_item_overview_selected_row(),
    };
  });
  assert.deepEqual(detailClosed, {
    visible: 1,
    resource: 325,
    detailOpen: 0,
    selected: 2,
  });

  const reopened = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1457);
    const listY = engine._cc_engine_native_dialog_control_y(1457);
    engine._cc_engine_set_pointer(listX + 20, listY + 18 + 32 + 8);
    engine._cc_engine_native_dialog_pointer_secondary();
    engine._cc_engine_native_dialog_pointer_secondary();
    return {
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
      resource: engine._cc_engine_native_dialog_resource(),
      selected: engine._cc_engine_item_overview_selected_row(),
    };
  });
  assert.deepEqual(reopened, { detailOpen: 0, resource: 325, selected: 2 });

  const consumables = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_key_down(0x27);
    render();
    const rows = [];
    for (let row = 0; row < engine._cc_engine_item_overview_row_count(); row += 1) {
      rows.push({
        item: engine._cc_engine_item_overview_row_item(row),
        owner: engine._cc_engine_item_overview_row_owner(row),
        level: engine._cc_engine_item_overview_row_level(row),
        experience: engine._cc_engine_item_overview_row_experience(row),
      });
    }
    const canvas = document.querySelector('#game-window');
    return {
      tab: engine._cc_engine_item_overview_tab(),
      selected: engine._cc_engine_item_overview_selected_row(),
      rows,
      columns: canvas.dataset.itemOverviewColumns,
      listControl: canvas.dataset.itemOverviewListControl,
      listWidth: canvas.dataset.itemOverviewListWidth,
      firstEffect: canvas.dataset.itemOverviewFirstEffect,
      effects: canvas.dataset.itemOverviewEffects,
    };
  });
  assert.deepEqual(consumables, {
    tab: 1,
    selected: -1,
    rows: [
      { item: 87, owner: -1, level: 0, experience: 0 },
      { item: 89, owner: -1, level: 0, experience: 0 },
      { item: 103, owner: -1, level: 0, experience: 0 },
    ],
    columns: '0,11,4,5',
    listControl: '1003',
    listWidth: '380',
    firstEffect: '+30',
    effects: '+30,ALL,--',
  });

  const listTabState = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1003);
    const listY = engine._cc_engine_native_dialog_control_y(1003);
    engine._cc_engine_set_pointer(listX + 400, listY + 18 + 8);
    engine._cc_engine_native_dialog_pointer_secondary();
    const outsideActiveList = {
      selected: engine._cc_engine_item_overview_selected_row(),
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
    };

    engine._cc_engine_key_down(0x25);
    render();
    const weapons = {
      tab: engine._cc_engine_item_overview_tab(),
      selected: engine._cc_engine_item_overview_selected_row(),
      listControl: document.querySelector('#game-window').dataset.itemOverviewListControl,
      listWidth: document.querySelector('#game-window').dataset.itemOverviewListWidth,
    };

    engine._cc_engine_key_down(0x27);
    render();
    const items = {
      tab: engine._cc_engine_item_overview_tab(),
      selected: engine._cc_engine_item_overview_selected_row(),
      listControl: document.querySelector('#game-window').dataset.itemOverviewListControl,
      listWidth: document.querySelector('#game-window').dataset.itemOverviewListWidth,
    };
    return { outsideActiveList, weapons, items };
  });
  assert.deepEqual(listTabState, {
    outsideActiveList: { selected: -1, detailOpen: 0 },
    weapons: {
      tab: 0,
      selected: 2,
      listControl: '1457',
      listWidth: '461',
    },
    items: {
      tab: 1,
      selected: -1,
      listControl: '1003',
      listWidth: '380',
    },
  });

  assert.equal(
    await tabPixels(1),
    0,
    'item overview tab selection must use the native owner-draw pixels',
  );

  const itemDetail = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1003);
    const listY = engine._cc_engine_native_dialog_control_y(1003);
    engine._cc_engine_set_pointer(listX + 20, listY + 18 + 8);
    engine._cc_engine_native_dialog_pointer_secondary();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      detailOpen: engine._cc_engine_item_overview_item_detail_open(),
      item: engine._cc_engine_item_overview_item_detail_item_id(),
      level: engine._cc_engine_item_overview_item_detail_level(),
      experience: engine._cc_engine_item_overview_item_detail_experience(),
      datasetItem: canvas.dataset.itemOverviewItemDetailItemId,
      datasetLevel: canvas.dataset.itemOverviewItemDetailLevel,
      datasetExperience: canvas.dataset.itemOverviewItemDetailExperience,
      category: canvas.dataset.itemOverviewItemDetailCategory,
      price: canvas.dataset.itemOverviewItemDetailPrice,
      effect: canvas.dataset.itemOverviewItemDetailEffect,
      additional: canvas.dataset.itemOverviewItemDetailAdditional,
      description: canvas.dataset.itemOverviewItemDetailDescription,
      amount: canvas.dataset.itemOverviewItemDetailAmount,
      experienceGauge: canvas.dataset.itemOverviewItemDetailExperienceGauge,
    };
  });
  assert.deepEqual(itemDetail, {
    detailOpen: 1,
    item: 87,
    level: 0,
    experience: 0,
    datasetItem: '87',
    datasetLevel: '0',
    datasetExperience: '0',
    category: '\u9053\u5177',
    price: '100',
    effect: '\u6062\u590dHP +30',
    additional: '--',
    description: '\u53ef\u4ee5\u6062\u590dHP\u7684\u795e\u5947\u8c46\u5b50\u3002\u6548\u679c\u4e0d\u7b97\u592a\u9ad8\uff0c\u53ef\u4ee5\u7528\u6bd4\u8f83\u4fbf\u5b9c\u7684\u4ef7\u683c\u8d2d\u5f97\u3002',
    amount: '--',
    experienceGauge: '0',
  });

  const closed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    let x = engine._cc_engine_native_dialog_confirm_x();
    let y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 5, y + 5);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    x = engine._cc_engine_native_dialog_confirm_x();
    y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 5, y + 5);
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
  console.log('item overview browser checks passed');
} finally {
  await browser.close();
}
