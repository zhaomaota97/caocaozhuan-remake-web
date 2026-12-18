import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import {
  nativeBattleUnitMovementResource,
} from '../web/native-scene.js';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.stack ?? error.message));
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

  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.battleEntryTransition === '1',
    null,
    { timeout: 10000 },
  );
  await page.waitForFunction(
    () => !document.querySelector('#game-window').dataset.battleEntryTransition,
    null,
    { timeout: 10000 },
  );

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
      surfaceWidth: engine._cc_engine_client_width(),
      surfaceHeight: engine._cc_engine_client_height(),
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
    x: Math.trunc((opened.surfaceWidth - opened.width) / 2),
    y: Math.trunc((opened.surfaceHeight - opened.height) / 2),
    width: 597,
    height: 305,
    surfaceWidth: opened.surfaceWidth,
    surfaceHeight: opened.surfaceHeight,
    clientWidth: 581,
    clientHeight: 266,
    friendly: 1,
    rows: opened.rows,
    datasetRows: String(opened.rows),
    datasetFriendly: '1',
    closeButton: 1,
  });
  assert.ok(opened.rows > 0, 'friendly roster must include live battle actors');

  const rosterCaptionDifferences = await page.evaluate(async () => {
    const { engine, render } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const compare = async (path, focused) => {
      engine._cc_engine_set_focus(focused);
      render();
      const image = new Image();
      image.src = new URL(path, location.href).href;
      await image.decode();
      const expected = document.createElement('canvas');
      expected.width = image.naturalWidth;
      expected.height = image.naturalHeight;
      const expectedContext = expected.getContext('2d');
      expectedContext.drawImage(image, 0, 0);
      const wanted = expectedContext.getImageData(
        0, 0, expected.width, expected.height,
      ).data;
      const actual = context.getImageData(
        engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_x(),
        engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_y(),
        expected.width,
        expected.height,
      ).data;
      let difference = 0;
      for (let index = 0; index < wanted.length; index += 1) {
        if (wanted[index] !== actual[index]) difference += 1;
      }
      return difference;
    };
    const active = await compare(
      'assets/native-scene/native-dialog/roster-caption-active.png', 1,
    );
    const inactive = await compare(
      'assets/native-scene/native-dialog/roster-caption-inactive.png', 0,
    );
    engine._cc_engine_set_focus(1);
    render();
    return { active, inactive };
  });
  assert.deepEqual(
    rosterCaptionDifferences,
    { active: 0, inactive: 0 },
    'roster captions must match native active and inactive pixels',
  );

  const rosterRadioDifferences = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/environment-settings-client.png',
      location.href,
    ).href;
    await image.decode();
    const compare = (controlId, sourceX) => {
      const expected = document.createElement('canvas');
      expected.width = 13;
      expected.height = 13;
      expected.getContext('2d').drawImage(
        image, sourceX, 185, 13, 13, 0, 0, 13, 13,
      );
      const wanted = expected.getContext('2d').getImageData(0, 0, 13, 13).data;
      const actual = context.getImageData(
        engine._cc_engine_client_origin_x() +
          engine._cc_engine_native_dialog_control_x(controlId) + 1,
        engine._cc_engine_client_origin_y() +
          engine._cc_engine_native_dialog_control_y(controlId),
        13,
        13,
      ).data;
      let difference = 0;
      for (let index = 0; index < wanted.length; index += 1) {
        if (wanted[index] !== actual[index]) difference += 1;
      }
      return difference;
    };
    return {
      friendly: compare(1033, 104),
      enemy: compare(1043, 44),
    };
  });
  assert.deepEqual(
    rosterRadioDifferences,
    { friendly: 0, enemy: 0 },
    'roster radio faces must use the native classic control pixels',
  );

  const rosterButtonDifference = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/roster-overview-button-68x20.png',
      location.href,
    ).href;
    await image.decode();
    const expected = document.createElement('canvas');
    expected.width = 68;
    expected.height = 20;
    expected.getContext('2d').drawImage(image, 0, 0);
    const wanted = expected.getContext('2d').getImageData(0, 0, 68, 20).data;
    const actual = context.getImageData(
      engine._cc_engine_client_origin_x() +
        engine._cc_engine_native_dialog_client_x() + 507,
      engine._cc_engine_client_origin_y() +
        engine._cc_engine_native_dialog_client_y() + 240,
      68,
      20,
    ).data;
    let difference = 0;
    for (let index = 0; index < wanted.length; index += 1) {
      if (wanted[index] !== actual[index]) difference += 1;
    }
    return difference;
  });
  assert.equal(
    rosterButtonDifference,
    0,
    'roster confirm button must use its native captured pixels',
  );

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

  const unitInfoOpened = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const x = engine._cc_engine_native_dialog_control_x(1026) + 10;
    const y = engine._cc_engine_native_dialog_control_y(1026) + 25;
    engine._cc_engine_set_pointer(x, y);
    const rect = canvas.getBoundingClientRect();
    const windowX = x + engine._cc_engine_client_origin_x();
    const windowY = y + engine._cc_engine_client_origin_y();
    const clientX = rect.left + windowX * rect.width / canvas.width;
    const clientY = rect.top + windowY * rect.height / canvas.height;
    canvas.dispatchEvent(new MouseEvent('dblclick', {
      bubbles: true,
      button: 0,
      clientX,
      clientY,
    }));
    return {
      resource: engine._cc_engine_native_dialog_resource(),
      row: engine._cc_engine_unit_info_roster_row(),
      unitId: engine._cc_engine_unit_info_unit_id(),
      actorSlot: engine._cc_engine_unit_info_actor_slot(),
      page: engine._cc_engine_unit_info_page(),
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      datasetResource: canvas.dataset.nativeDialogResource,
      datasetPage: canvas.dataset.unitInfoPage,
      datasetPageResource: canvas.dataset.unitInfoPageResource,
      datasetGaugeMaximums: canvas.dataset.unitInfoGaugeMaximums,
      datasetAbilityValues: canvas.dataset.unitInfoAbilityValues,
      datasetEquipmentEffects: canvas.dataset.unitInfoEquipmentEffects,
      datasetEquipmentLabels: canvas.dataset.unitInfoEquipmentLabels,
      datasetEquipmentLevels: canvas.dataset.unitInfoEquipmentLevels,
      datasetClassRankBytes: canvas.dataset.unitInfoClassRankBytes,
      expectedClassRankBytes: (() => {
        const slot = engine._cc_engine_unit_info_actor_slot();
        const classId = engine._cc_engine_story_battle_actor_class(slot) & 0xff;
        return [2, 4, 3, 5, 6]
          .map((offset) => engine._cc_engine_story_class_growth_byte(classId, offset))
          .join(',');
      })(),
      expectedEquipmentLevels: [0, 1].map((index) => {
        const infoUnitId = engine._cc_engine_unit_info_unit_id();
        const itemId = engine._cc_engine_story_character_byte(
          infoUnitId, 0x2e + index * 3,
        ) & 0xff;
        const level = engine._cc_engine_story_character_byte(
          infoUnitId, 0x2f + index * 3,
        ) & 0xff;
        return itemId === 0xff ? '' : String(level);
      }).join('|'),
      expectedEquipmentLabels: [0, 1, 2].map((index) => {
        const infoUnitId = engine._cc_engine_unit_info_unit_id();
        const itemId = engine._cc_engine_story_character_byte(
          infoUnitId, 0x2e + index * 3,
        ) & 0xff;
        const item = window.caocaoWebTarget.scene.nativeDialogs.itemCatalog.entries
          .find((entry) => entry.id === itemId);
        const name = itemId === 0xff ? '\u65e0' : item?.name || '\u65e0';
        return ['\u6b66\u5668', '\u62a4\u5177', '\u8f85\u52a9'][index] + '\u2236 ' + name;
      }).join('|'),
      expectedGaugeMaximums: [0, 1, 2, 3, 4]
        .map((attribute) => engine._cc_engine_story_class_ability_gauge_max(
          engine._cc_engine_unit_info_unit_id(),
          engine._cc_engine_story_battle_actor_class(
            engine._cc_engine_unit_info_actor_slot(),
          ) & 0xff,
          attribute,
        ))
        .join(','),
    };
  });
  if (pageErrors.length > 0) {
    throw new Error(`Browser errors before unit info assertion:\n${pageErrors.join('\n')}`);
  }
  assert.deepEqual(unitInfoOpened, {
    resource: 166,
    row: 0,
    unitId: unitInfoOpened.unitId,
    actorSlot: unitInfoOpened.actorSlot,
    page: 0,
    width: 285,
    height: 340,
    datasetResource: '166',
    datasetPage: '0',
    datasetPageResource: '178',
    datasetGaugeMaximums: unitInfoOpened.expectedGaugeMaximums,
    datasetAbilityValues: unitInfoOpened.expectedGaugeMaximums,
    datasetEquipmentEffects: unitInfoOpened.datasetEquipmentEffects,
    datasetEquipmentLabels: unitInfoOpened.expectedEquipmentLabels,
    datasetEquipmentLevels: unitInfoOpened.expectedEquipmentLevels,
    datasetClassRankBytes: unitInfoOpened.expectedClassRankBytes,
    expectedClassRankBytes: unitInfoOpened.expectedClassRankBytes,
    expectedEquipmentLevels: unitInfoOpened.expectedEquipmentLevels,
    expectedEquipmentLabels: unitInfoOpened.expectedEquipmentLabels,
    expectedGaugeMaximums: unitInfoOpened.expectedGaugeMaximums,
  });
  assert.match(
    unitInfoOpened.datasetEquipmentEffects.split('|')[0],
    /^(攻击力|防御力|精神力) \+\d+$/,
    'equipment text must use the native 0x462005 effect string',
  );
  assert.ok(unitInfoOpened.unitId >= 0, 'unit info must select a live unit');
  assert.ok(unitInfoOpened.actorSlot >= 0, 'unit info must select a live actor');

  const unitInfoCaptionDifference = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/unit-info-caption-active-285x26.png',
      location.href,
    ).href;
    await image.decode();
    const expected = document.createElement('canvas');
    expected.width = image.naturalWidth;
    expected.height = image.naturalHeight;
    const expectedContext = expected.getContext('2d');
    expectedContext.drawImage(image, 0, 0);
    const wanted = expectedContext.getImageData(
      0, 0, expected.width, expected.height,
    ).data;
    const actual = context.getImageData(
      engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_x(),
      engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_y(),
      expected.width,
      expected.height,
    ).data;
    let difference = 0;
    for (let index = 0; index < wanted.length; index += 1) {
      if (wanted[index] !== actual[index]) difference += 1;
    }
    return difference;
  });
  assert.equal(
    unitInfoCaptionDifference,
    0,
    'unit-info caption must match the native active caption pixels',
  );

  const unitInfoButtonDifferences = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/unit-info-button-strip-233x20.png',
      location.href,
    ).href;
    await image.decode();
    const compare = (sourceX, x, width) => {
      const expected = document.createElement('canvas');
      expected.width = width;
      expected.height = 20;
      expected.getContext('2d').drawImage(
        image, sourceX, 0, width, 20, 0, 0, width, 20,
      );
      const wanted = expected.getContext('2d').getImageData(
        0, 0, width, 20,
      ).data;
      const actual = context.getImageData(
        engine._cc_engine_client_origin_x() +
          engine._cc_engine_native_dialog_client_x() + x,
        engine._cc_engine_client_origin_y() +
          engine._cc_engine_native_dialog_client_y() + 284,
        width,
        20,
      ).data;
      let difference = 0;
      for (let index = 0; index < wanted.length; index += 1) {
        if (wanted[index] !== actual[index]) difference += 1;
      }
      return difference;
    };
    return {
      previous: compare(0, 6, 60),
      next: compare(60, 66, 60),
      confirm: compare(165, 171, 68),
    };
  });
  assert.deepEqual(
    unitInfoButtonDifferences,
    { previous: 0, next: 0, confirm: 0 },
    'unit-info navigation and confirm buttons must use native captured pixels',
  );

  const unitInfoPages = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const originX = engine._cc_engine_native_dialog_control_x(1029);
    const originY = engine._cc_engine_native_dialog_control_y(1029);
    const tabOffsets = [[10, 27], [60, 27], [110, 27], [30, 10], [100, 10]];
    return tabOffsets.map(([x, y]) => {
      engine._cc_engine_set_pointer(originX + x, originY + y);
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      render();
      return {
        page: engine._cc_engine_unit_info_page(),
        datasetPage: canvas.dataset.unitInfoPage,
        datasetResource: canvas.dataset.unitInfoPageResource,
      };
    });
  });
  assert.deepEqual(unitInfoPages, [
    { page: 0, datasetPage: '0', datasetResource: '178' },
    { page: 1, datasetPage: '1', datasetResource: '179' },
    { page: 2, datasetPage: '2', datasetResource: '200' },
    { page: 3, datasetPage: '3', datasetResource: '205' },
    { page: 4, datasetPage: '4', datasetResource: '284' },
  ]);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.scene.partySetup.ready());

  const unitInfoClassPage = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    render();
    const slot = engine._cc_engine_unit_info_actor_slot();
    const classId = engine._cc_engine_story_battle_actor_class(slot) & 0xff;
    const rankLabels = ['\u5730\u4e0b', 'C', 'B', 'A', 'S'];
    return {
      page: engine._cc_engine_unit_info_page(),
      move: canvas.dataset.unitInfoClassMove,
      movementResource: canvas.dataset.unitInfoMovementResource,
      actorSlot: slot,
      actorCategory: engine._cc_engine_story_battle_actor_native_byte(slot, 5),
      unitId: engine._cc_engine_unit_info_unit_id(),
      characterRecord: Array.from({ length: 0x48 }, (_, offset) =>
        engine._cc_engine_story_character_byte(
          engine._cc_engine_unit_info_unit_id(), offset,
        ) & 0xff),
      expectedMove: String(engine._cc_engine_story_class_movement(classId)),
      ranks: canvas.dataset.unitInfoClassRanks,
      expectedRanks: [2, 4, 3, 5, 6]
        .map((offset) => rankLabels[
          engine._cc_engine_story_class_growth_byte(classId, offset)
        ])
        .join('|'),
    };
  });
  assert.deepEqual(unitInfoClassPage, {
    page: 4,
    move: unitInfoClassPage.expectedMove,
    movementResource: String(nativeBattleUnitMovementResource(
      Uint8Array.from(unitInfoClassPage.characterRecord),
      unitInfoClassPage.actorSlot,
      unitInfoClassPage.actorCategory,
      true,
    )),
    actorSlot: unitInfoClassPage.actorSlot,
    actorCategory: unitInfoClassPage.actorCategory,
    unitId: unitInfoClassPage.unitId,
    characterRecord: unitInfoClassPage.characterRecord,
    expectedMove: unitInfoClassPage.expectedMove,
    ranks: unitInfoClassPage.expectedRanks,
    expectedRanks: unitInfoClassPage.expectedRanks,
  });

  const unitInfoItemHover = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const tabX = engine._cc_engine_native_dialog_control_x(1029);
    const tabY = engine._cc_engine_native_dialog_control_y(1029);
    engine._cc_engine_set_pointer(tabX + 60, tabY + 27);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    const pageX = tabX + 2;
    const pageY = tabY + 38;
    const sample = (x, y) => {
      engine._cc_engine_set_pointer(pageX + x, pageY + y);
      render();
      return {
        item: engine._cc_engine_unit_info_hovered_item(),
        dataset: canvas.dataset.unitInfoHoveredItem,
      };
    };
    return {
      page: engine._cc_engine_unit_info_page(),
      item0: sample(20, 20),
      item1: sample(20, 120),
      item2: sample(20, 190),
      outside: sample(135, 20),
    };
  });
  assert.deepEqual(unitInfoItemHover, {
    page: 1,
    item0: { item: 0, dataset: '0' },
    item1: { item: 1, dataset: '1' },
    item2: { item: 2, dataset: '2' },
    outside: { item: -1, dataset: '-1' },
  });

  const unitInfoItemDetail = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const unitId = engine._cc_engine_unit_info_unit_id();
    const itemY = [20, 120, 190];
    const itemSlot = [0, 1, 2].find((slot) =>
      (engine._cc_engine_story_character_byte(unitId, 0x2e + slot * 3) & 0xff) < 0x68,
    );
    if (itemSlot === undefined) throw new Error('unit has no equipment item');
    const itemId = engine._cc_engine_story_character_byte(
      unitId, 0x2e + itemSlot * 3,
    ) & 0xff;
    const level = engine._cc_engine_story_character_byte(
      unitId, 0x2f + itemSlot * 3,
    ) & 0xff;
    const experience = engine._cc_engine_story_character_byte(
      unitId, 0x30 + itemSlot * 3,
    ) & 0xff;
    const tabX = engine._cc_engine_native_dialog_control_x(1029);
    const tabY = engine._cc_engine_native_dialog_control_y(1029);
    engine._cc_engine_set_pointer(
      tabX + 2 + 20, tabY + 38 + itemY[itemSlot],
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const opened = {
      resource: engine._cc_engine_native_dialog_resource(),
      open: engine._cc_engine_unit_info_item_detail_open(),
      itemId: engine._cc_engine_unit_info_item_detail_item_id(),
      level: engine._cc_engine_unit_info_item_detail_level(),
      experience: engine._cc_engine_unit_info_item_detail_experience(),
      datasetOpen: canvas.dataset.unitInfoItemDetailOpen,
      datasetItemId: canvas.dataset.unitInfoItemDetailItemId,
      datasetLevel: canvas.dataset.unitInfoItemDetailLevel,
      datasetExperience: canvas.dataset.unitInfoItemDetailExperience,
      datasetAmount: canvas.dataset.unitInfoItemDetailAmount,
      datasetExperienceGauge: canvas.dataset.unitInfoItemDetailExperienceGauge,
    };
    const dialogX = engine._cc_engine_native_dialog_x();
    const dialogY = engine._cc_engine_native_dialog_y();
    const dialogWidth = engine._cc_engine_native_dialog_width();
    const clientY = engine._cc_engine_native_dialog_client_y();
    engine._cc_engine_set_pointer(
      dialogX + dialogWidth - 20 + 8,
      dialogY + 4 + (clientY - dialogY - 14) / 2 + 7,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const parentCloseIgnored = {
      resource: engine._cc_engine_native_dialog_resource(),
      open: engine._cc_engine_unit_info_item_detail_open(),
      page: engine._cc_engine_unit_info_page(),
    };
    const dismiss = engine._cc_engine_native_item_detail_dismiss();
    render();
    return {
      itemId,
      level,
      experience,
      opened,
      parentCloseIgnored,
      closed: {
        dismiss,
        resource: engine._cc_engine_native_dialog_resource(),
        open: engine._cc_engine_unit_info_item_detail_open(),
        page: engine._cc_engine_unit_info_page(),
        datasetOpen: canvas.dataset.unitInfoItemDetailOpen,
      },
    };
  });
  assert.deepEqual(unitInfoItemDetail, {
    itemId: unitInfoItemDetail.itemId,
    level: unitInfoItemDetail.level,
    experience: unitInfoItemDetail.experience,
    opened: {
      resource: 166,
      open: 1,
      itemId: unitInfoItemDetail.itemId,
      level: unitInfoItemDetail.level,
      experience: unitInfoItemDetail.experience,
      datasetOpen: '1',
      datasetItemId: String(unitInfoItemDetail.itemId),
      datasetLevel: String(unitInfoItemDetail.level),
      datasetExperience: String(unitInfoItemDetail.experience),
      datasetAmount: String(unitInfoItemDetail.level),
      datasetExperienceGauge: '1',
    },
    parentCloseIgnored: {
      resource: 166,
      open: 1,
      page: 1,
    },
    closed: {
      dismiss: 1,
      resource: 166,
      open: 0,
      page: 1,
      datasetOpen: '0',
    },
  });

  const unitInfoStrategies = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const tabX = engine._cc_engine_native_dialog_control_x(1029);
    const tabY = engine._cc_engine_native_dialog_control_y(1029);
    engine._cc_engine_set_pointer(tabX + 110, tabY + 27);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const slot = engine._cc_engine_unit_info_actor_slot();
    return {
      page: engine._cc_engine_unit_info_page(),
      count: engine._cc_engine_unit_info_strategy_count(slot),
      datasetCount: canvas.dataset.unitInfoStrategyCount,
      firstEffectId: engine._cc_engine_unit_info_strategy_effect_id(slot, 0),
    };
  });
  assert.equal(unitInfoStrategies.page, 2);
  assert.equal(unitInfoStrategies.datasetCount, String(unitInfoStrategies.count));
  assert.ok(unitInfoStrategies.count >= 0);
  assert.equal(
    unitInfoStrategies.firstEffectId >= 0,
    unitInfoStrategies.count > 0,
  );

  const unitInfoStrategyScroll = await page.evaluate(() => {
    const { engine, render, scene } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const slot = engine._cc_engine_unit_info_actor_slot();
    const count = engine._cc_engine_unit_info_strategy_count(slot);
    const visible = Number(canvas.dataset.unitInfoStrategyVisibleRows);
    const maximum = Math.max(0, count - visible);
    for (let index = 0; index < count + 20; index += 1) {
      scene.scrollUnitInfoPage(1);
    }
    render();
    const afterDown = {
      scroll: scene.nativeDialogs.unitInfo.pageScroll.get(200),
      dataset: canvas.dataset.unitInfoStrategyScroll,
    };
    for (let index = 0; index < count + 20; index += 1) {
      scene.scrollUnitInfoPage(-1);
    }
    render();
    return {
      count,
      visible,
      maximum,
      afterDown,
      afterUp: {
        scroll: scene.nativeDialogs.unitInfo.pageScroll.get(200),
        dataset: canvas.dataset.unitInfoStrategyScroll,
      },
    };
  });
  assert.equal(unitInfoStrategyScroll.visible, 12);
  assert.equal(unitInfoStrategyScroll.maximum,
    Math.max(0, unitInfoStrategyScroll.count - 12));
  assert.deepEqual(unitInfoStrategyScroll.afterDown, {
    scroll: unitInfoStrategyScroll.maximum,
    dataset: String(unitInfoStrategyScroll.maximum),
  });
  assert.deepEqual(unitInfoStrategyScroll.afterUp, {
    scroll: 0,
    dataset: '0',
  });

  const unitInfoNavigation = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const click = (controlId) => {
      const x = engine._cc_engine_native_dialog_control_x(controlId) + 4;
      const y = engine._cc_engine_native_dialog_control_y(controlId) + 4;
      engine._cc_engine_set_pointer(x, y);
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      render();
    };
    const tabX = engine._cc_engine_native_dialog_control_x(1029);
    const tabY = engine._cc_engine_native_dialog_control_y(1029);
    engine._cc_engine_set_pointer(tabX + 10, tabY + 27);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    const rows = engine._cc_engine_roster_overview_row_count();
    const before = {
      row: engine._cc_engine_unit_info_roster_row(),
      unitId: engine._cc_engine_unit_info_unit_id(),
      nextState: engine._cc_engine_native_dialog_control_state(1028),
      previousState: engine._cc_engine_native_dialog_control_state(1027),
    };
    click(1028);
    const afterNext = {
      row: engine._cc_engine_unit_info_roster_row(),
      unitId: engine._cc_engine_unit_info_unit_id(),
      nextState: engine._cc_engine_native_dialog_control_state(1028),
      previousState: engine._cc_engine_native_dialog_control_state(1027),
    };
    click(1027);
    const afterPrevious = {
      row: engine._cc_engine_unit_info_roster_row(),
      unitId: engine._cc_engine_unit_info_unit_id(),
      previousState: engine._cc_engine_native_dialog_control_state(1027),
    };
    return { rows, before, afterNext, afterPrevious };
  });
  assert.ok(unitInfoNavigation.rows > 1, 'unit-info navigation needs another roster row');
  assert.deepEqual(unitInfoNavigation.before, {
    row: 0,
    unitId: unitInfoOpened.unitId,
    nextState: 1,
    previousState: 0,
  });
  assert.deepEqual(unitInfoNavigation.afterNext, {
    row: 1,
    unitId: unitInfoNavigation.afterNext.unitId,
    nextState: 1,
    previousState: 1,
  });
  assert.notEqual(
    unitInfoNavigation.afterNext.unitId,
    unitInfoOpened.unitId,
    'next must select the following roster unit',
  );
  assert.deepEqual(unitInfoNavigation.afterPrevious, {
    row: 0,
    unitId: unitInfoOpened.unitId,
    previousState: 0,
  });

  const unitInfoClosed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_confirm_x();
    const y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 4, y + 4);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      resource: engine._cc_engine_native_dialog_resource(),
      page: engine._cc_engine_unit_info_page(),
    };
  });
  assert.deepEqual(unitInfoClosed, { resource: 186, page: 0 });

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
