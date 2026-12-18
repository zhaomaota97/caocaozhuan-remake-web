import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(String(error)));

async function openBattle() {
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
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(
    () => document.querySelector('#game-window').dataset.battleActionMenuReady === '1',
  );
}

try {
  await openBattle();
  const result = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let slot = -1;
    for (let index = 0; index < 0x23; index += 1) {
      if (engine._cc_engine_story_battle_actor_status(index) === 2) {
        slot = index;
        break;
      }
    }
    if (slot < 0) throw new Error('No active player actor');
    if (!engine._cc_engine_story_battle_test_set_actor_unit(slot, 0)) {
      throw new Error('Could not select native unit record 0');
    }

    const clearEquipment = () => {
      for (let index = 0; index < 3; index += 1) {
        if (!engine._cc_engine_story_battle_test_set_actor_equipment(slot, index, 0xff)) {
          throw new Error(`Could not clear equipment ${index}`);
        }
      }
    };
    const settle = () => engine._cc_engine_story_battle_test_settle_side(slot, slot + 1);
    const itemByte = (item, offset) =>
      engine._cc_engine_story_battle_test_equipment_item_byte(item, offset);
    const findAccessory = (category) => {
      for (let item = 0; item < 0x68; item += 1) {
        const value = (itemByte(item, 4) | (itemByte(item, 5) << 8)) >>> 0;
        if (itemByte(item, 1) === category && value > 0) return { item, value };
      }
      return null;
    };
    const makeEffectItem = (item, effect, value) => {
      const set = (offset, byte) => {
        if (!engine._cc_engine_story_battle_test_set_equipment_item_byte(
          item, offset, byte)) {
          throw new Error(`Could not synthesize item ${item}:${offset}`);
        }
      };
      set(1, 1);
      set(2, effect);
      set(3, value);
      set(4, 10);
      return { item, category: 1, value };
    };

    clearEquipment();
    const maxHp = engine._cc_engine_story_battle_actor_max_hp(slot);
    const maxMp = engine._cc_engine_story_battle_actor_max_mp(slot);
    engine._cc_engine_story_battle_test_set_actor_hp(slot, 5);
    if (!engine._cc_engine_story_battle_test_set_actor_terrain(slot, 0x12)) {
      throw new Error('Could not set recovery terrain');
    }
    const serialBeforeTerrain = engine._cc_engine_story_battle_stat_settlement_serial();
    const settled = settle();
    const terrainExpected = Math.min(maxHp - 5, Math.floor(maxHp * 25 / 100));
    const terrain = {
      settled,
      expected: terrainExpected,
      gain: engine._cc_engine_story_battle_stat_settlement_hp_gain(),
      hp: engine._cc_engine_story_battle_actor_hp(slot),
      serialDelta: engine._cc_engine_story_battle_stat_settlement_serial() - serialBeforeTerrain,
      snapshotSlot: engine._cc_engine_story_battle_stat_settlement_slot(),
      snapshotSerial: engine._cc_engine_story_battle_stat_settlement_serial(),
      panel: (() => {
        window.caocaoWebTarget.render();
        const canvas = document.querySelector('#game-window');
        return [canvas.dataset.battleStatSettlement,
          canvas.dataset.battleStatSettlementSlot];
      })(),
    };

    clearEquipment();
    engine._cc_engine_story_battle_test_set_actor_terrain(slot, 0);
    engine._cc_engine_story_battle_test_set_actor_hp(slot, maxHp - 1);
    const hpAccessory = findAccessory(0x12);
    if (!hpAccessory) throw new Error('No HP accessory in native item table');
    engine._cc_engine_story_battle_test_set_actor_equipment(slot, 2, hpAccessory.item);
    settle();
    const hpEquipment = {
      item: hpAccessory.item,
      value: hpAccessory.value,
      expected: 1,
      gain: engine._cc_engine_story_battle_stat_settlement_hp_gain(),
      hp: engine._cc_engine_story_battle_actor_hp(slot),
    };

    clearEquipment();
    engine._cc_engine_story_battle_test_set_actor_mp(slot, 1);
    const mpAccessory = findAccessory(0x13);
    if (!mpAccessory) throw new Error('No MP accessory in native item table');
    engine._cc_engine_story_battle_test_set_actor_equipment(slot, 2, mpAccessory.item);
    settle();
    const mpExpected = Math.min(maxMp - 1, mpAccessory.value);
    const mpEquipment = {
      item: mpAccessory.item,
      value: mpAccessory.value,
      expected: mpExpected,
      gain: engine._cc_engine_story_battle_stat_settlement_mp_gain(),
      mp: engine._cc_engine_story_battle_actor_mp(slot),
    };

    clearEquipment();
    if (!engine._cc_engine_story_battle_test_set_actor_render_mode(slot, 0)) {
      throw new Error('Could not set actor render mode');
    }
    const unitEffect = makeEffectItem(0x60, 0x15, 30);
    engine._cc_engine_story_battle_test_set_actor_equipment(slot, 0, unitEffect.item);
    const initialLevel = engine._cc_engine_story_battle_actor_level(slot);
    const statOffsets = [0x15, 0x16, 0x17, 0x18, 0x19, 0x1c, 0x20];
    const readStats = () => statOffsets.map((offset) =>
      engine._cc_engine_story_battle_test_actor_character_byte(slot, offset));
    const initialStats = readStats();
    let unitGain = 0;
    let lastUnitSettlement = null;
    for (let index = 0; index < 200; index += 1) {
      settle();
      const settlement = {
        unitGain: engine._cc_engine_story_battle_stat_settlement_unit_experience(),
        unitExperienceBefore:
          engine._cc_engine_story_battle_stat_settlement_unit_experience_before(),
        levelBefore: engine._cc_engine_story_battle_stat_settlement_level_before(),
        maxHpBefore: engine._cc_engine_story_battle_stat_settlement_max_hp_before(),
        maxMpBefore: engine._cc_engine_story_battle_stat_settlement_max_mp_before(),
      };
      unitGain += settlement.unitGain;
      lastUnitSettlement = settlement;
      if (engine._cc_engine_story_battle_actor_level(slot) > initialLevel) break;
    }
    window.caocaoWebTarget.render();
    const unitPanel = {
      status: document.querySelector('#game-window')
        .dataset.battleResourcePanelStatus,
      level: document.querySelector('#game-window')
        .dataset.battleResourcePanelLevel,
      maxHp: document.querySelector('#game-window')
        .dataset.battleResourcePanelMaxHp,
      maxMp: document.querySelector('#game-window')
        .dataset.battleResourcePanelMaxMp,
    };
    const unitGrowth = {
      item: unitEffect.item,
      gain: unitGain,
      initialLevel,
      level: engine._cc_engine_story_battle_actor_level(slot),
      experience: engine._cc_engine_story_battle_test_actor_experience(slot),
      initialStats,
      finalStats: readStats(),
      lastSettlement: lastUnitSettlement,
      panel: unitPanel,
      settlementSerial: engine._cc_engine_story_battle_stat_settlement_serial(),
    };

    clearEquipment();
    const equipment0Effect = makeEffectItem(0x61, 0x16, 50);
    const equipment1Effect = makeEffectItem(0x62, 0x17, 50);
    engine._cc_engine_story_battle_test_set_actor_equipment(slot, 0, equipment0Effect.item);
    engine._cc_engine_story_battle_test_set_actor_equipment(slot, 1, equipment1Effect.item);
    const initialEquipmentLevels = [
      engine._cc_engine_story_battle_test_actor_equipment_level(slot, 0),
      engine._cc_engine_story_battle_test_actor_equipment_level(slot, 1),
    ];
    let equipment0Gain = 0;
    let equipment1Gain = 0;
    let lastEquipmentSettlement = null;
    for (let index = 0; index < 200; index += 1) {
      settle();
      const settlement = {
        growth: [
          engine._cc_engine_story_battle_stat_settlement_equipment0_experience(),
          engine._cc_engine_story_battle_stat_settlement_equipment1_experience(),
        ],
        experienceBefore: [
          engine._cc_engine_story_battle_stat_settlement_equipment0_experience_before(),
          engine._cc_engine_story_battle_stat_settlement_equipment1_experience_before(),
        ],
      };
      equipment0Gain += settlement.growth[0];
      equipment1Gain += settlement.growth[1];
      lastEquipmentSettlement = settlement;
      const levels = [
        engine._cc_engine_story_battle_test_actor_equipment_level(slot, 0),
        engine._cc_engine_story_battle_test_actor_equipment_level(slot, 1),
      ];
      if (levels.every((level, item) => level > initialEquipmentLevels[item])) break;
    }
    window.caocaoWebTarget.render();
    const equipmentPanel = {
      experience: [
        document.querySelector('#game-window')
          .dataset.battleResourcePanelItemExperience0,
        document.querySelector('#game-window')
          .dataset.battleResourcePanelItemExperience1,
      ],
      phase: document.querySelector('#game-window')
        .dataset.battleResourcePanelPhase,
      itemFrame: document.querySelector('#game-window')
        .dataset.battleResourcePanelItemFrame,
      settlement: document.querySelector('#game-window')
        .dataset.battleStatSettlement,
    };
    const equipmentGrowth = {
      effects: [equipment0Effect, equipment1Effect],
      gains: [equipment0Gain, equipment1Gain],
      initialLevels: initialEquipmentLevels,
      levels: [
        engine._cc_engine_story_battle_test_actor_equipment_level(slot, 0),
        engine._cc_engine_story_battle_test_actor_equipment_level(slot, 1),
      ],
      experience: [
        engine._cc_engine_story_battle_test_actor_equipment_experience(slot, 0),
        engine._cc_engine_story_battle_test_actor_equipment_experience(slot, 1),
      ],
      lastSettlement: lastEquipmentSettlement,
      panel: equipmentPanel,
    };

    return {
      slot, maxHp, maxMp, terrain, hpEquipment, mpEquipment,
      unitGrowth, equipmentGrowth,
      serial: engine._cc_engine_story_battle_stat_settlement_serial(),
    };
  });

  const panelTimeline = await page.evaluate(async (slot) => {
    const { engine } = window.caocaoWebTarget;
    for (let index = 0; index < 3; index += 1) {
      engine._cc_engine_story_battle_test_set_actor_equipment(slot, index, 0xff);
    }
    engine._cc_engine_story_battle_test_set_actor_render_mode(slot, 0);
    engine._cc_engine_story_battle_test_set_actor_hp(slot, 5);
    engine._cc_engine_story_battle_test_set_actor_terrain(slot, 0x12);
    const serialBefore = engine._cc_engine_story_battle_stat_settlement_serial();
    engine._cc_engine_story_battle_test_settle_side(slot, slot + 1);
    const serialAfter = engine._cc_engine_story_battle_stat_settlement_serial();
    window.caocaoWebTarget.render();
    const canvas = document.querySelector('#game-window');
    const initial = {
      branch: canvas.dataset.battleResourcePanelBranch,
      phase: canvas.dataset.battleResourcePanelInitialPhase,
      status: canvas.dataset.battleResourcePanelStatus,
      experience: engine._cc_engine_story_battle_actor_experience(slot),
      layout: {
        header: canvas.dataset.battleResourcePanelHeaderOffsetY,
        firstBar: canvas.dataset.battleResourcePanelFirstBarOffsetY,
        secondBar: canvas.dataset.battleResourcePanelSecondBarOffsetY,
        thirdBar: canvas.dataset.battleResourcePanelThirdBarOffsetY,
        items: canvas.dataset.battleResourcePanelItemOffsetY,
      },
    };
    const renderAtTick = (tick) => {
      window.caocaoWebTarget.scene.battleTargetPanelStarted =
        window.caocaoWebTarget.playback.now() - tick * 50;
      window.caocaoWebTarget.render();
    };
    renderAtTick(1);
    const rolled = {
      phase: canvas.dataset.battleResourcePanelPhase,
      valueFrame: canvas.dataset.battleResourcePanelValueFrame,
    };
    renderAtTick(6);
    const held = {
      phase: canvas.dataset.battleResourcePanelPhase,
      valueFrame: canvas.dataset.battleResourcePanelValueFrame,
    };
    engine._cc_engine_story_battle_test_set_actor_render_mode(slot, 1);
    engine._cc_engine_story_battle_test_set_actor_hp(slot, 5);
    engine._cc_engine_story_battle_test_set_actor_terrain(slot, 0x12);
    engine._cc_engine_story_battle_test_settle_side(slot, slot + 1);
    window.caocaoWebTarget.render();
    const compact = {
      branch: canvas.dataset.battleResourcePanelBranch,
      phase: canvas.dataset.battleResourcePanelPhase,
      cell: canvas.dataset.battleResourcePanelCell,
      layout: {
        header: canvas.dataset.battleResourcePanelHeaderOffsetY,
        firstBar: canvas.dataset.battleResourcePanelFirstBarOffsetY,
        secondBar: canvas.dataset.battleResourcePanelSecondBarOffsetY,
        thirdBar: canvas.dataset.battleResourcePanelThirdBarOffsetY,
        items: canvas.dataset.battleResourcePanelItemOffsetY,
      },
    };
    return {
      serialBefore, serialAfter, initial, rolled, held, compact,
      datasets: { ...document.querySelector('#game-window').dataset },
    };
  }, result.slot);

  assert.equal(result.terrain.settled, 1);
  assert.equal(result.terrain.gain, result.terrain.expected);
  assert.equal(result.terrain.hp, 5 + result.terrain.expected);
  assert.equal(result.terrain.serialDelta, 1);
  assert.equal(result.terrain.snapshotSlot, result.slot);
  assert.deepEqual(result.terrain.panel,
    [String(result.terrain.snapshotSerial), String(result.slot)]);
  assert.equal(result.hpEquipment.gain, result.hpEquipment.expected);
  assert.equal(result.hpEquipment.hp, result.maxHp);
  assert.equal(result.mpEquipment.gain, result.mpEquipment.expected);
  assert.equal(result.mpEquipment.mp, 1 + result.mpEquipment.expected);
  assert.ok(result.unitGrowth.gain > 0);
  assert.ok(result.unitGrowth.level >= result.unitGrowth.initialLevel);
  assert.ok(result.unitGrowth.finalStats.some((value, index) =>
    value !== result.unitGrowth.initialStats[index]));
  assert.ok(result.unitGrowth.lastSettlement.unitExperienceBefore < 100);
  assert.ok(
    result.unitGrowth.lastSettlement.unitExperienceBefore +
      result.unitGrowth.lastSettlement.unitGain >= 100,
  );
  assert.equal(
    result.unitGrowth.panel.status,
    String(result.unitGrowth.lastSettlement.unitExperienceBefore),
  );
  assert.equal(
    result.unitGrowth.panel.level,
    String(result.unitGrowth.lastSettlement.levelBefore),
  );
  assert.equal(
    result.unitGrowth.panel.maxHp,
    String(result.unitGrowth.lastSettlement.maxHpBefore),
  );
  assert.equal(
    result.unitGrowth.panel.maxMp,
    String(result.unitGrowth.lastSettlement.maxMpBefore),
  );
  assert.ok(result.equipmentGrowth.gains.every((gain) => gain > 0));
  assert.ok(result.equipmentGrowth.levels.every((level) => level >= 1));
  assert.ok(result.equipmentGrowth.lastSettlement.experienceBefore.every(
    (experience) => experience < 100,
  ));
  assert.ok(result.equipmentGrowth.lastSettlement.experienceBefore.every(
    (experience, index) =>
      experience + result.equipmentGrowth.lastSettlement.growth[index] >= 100,
  ));
  assert.deepEqual(
    result.equipmentGrowth.panel.experience,
    result.equipmentGrowth.lastSettlement.experienceBefore.map(String),
  );
  assert.ok(result.serial > 0);
  assert.equal(panelTimeline.initial.branch, 'detail');
  assert.equal(panelTimeline.initial.phase, 'static');
  assert.equal(panelTimeline.initial.status, String(panelTimeline.initial.experience));
  assert.deepEqual(panelTimeline.initial.layout, {
    header: '0', firstBar: '32', secondBar: '56', thirdBar: '80', items: '112',
  });
  assert.equal(panelTimeline.rolled.phase, 'values');
  assert.ok(Number(panelTimeline.rolled.valueFrame) >= 0);
  assert.ok(['detail-hold', 'items', 'final-hold'].includes(panelTimeline.held.phase));
  assert.equal(panelTimeline.held.valueFrame, '4');
  assert.equal(panelTimeline.compact.branch, 'compact');
  assert.equal(panelTimeline.compact.phase, 'static');
  assert.match(panelTimeline.compact.cell, /^\d+,\d+$/);
  assert.deepEqual(panelTimeline.compact.layout, {
    header: '8', firstBar: '40', secondBar: '64', thirdBar: '-1', items: '-1',
  });
  assert.deepEqual(pageErrors, []);
  console.log(`PASS: native stat settlement ${JSON.stringify({
    ...result, panelTimeline,
  })}`);
} finally {
  await browser.close();
}
