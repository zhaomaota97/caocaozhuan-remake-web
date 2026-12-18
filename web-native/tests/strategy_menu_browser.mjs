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
    for (let step = 0; step < 60000; step += 1) {
      if (engine._cc_engine_story_dialogue_visible() === 0 &&
          engine._cc_engine_story_player_command_ready() === 1) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(() => {
    const dataset = document.querySelector('#game-window').dataset;
    return dataset.battleActionMenuReady === '1' && dataset.battleMapReady === '1';
  });
}

async function clientPoint(page, x, y) {
  return page.evaluate(([clientX, clientY]) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left +
        (clientX + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top +
        (clientY + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, [x, y]);
}

async function battleCellPoint(page, x, y) {
  return clientPoint(
    page,
    x * 48 - await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_camera_x()) + 24,
    40 + y * 48 - await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_camera_y()) + 24,
  );
}

async function selectStrategyActor(page) {
  const strategySource = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    let slot = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < engine._cc_engine_story_battle_actor_count(); index += 1) {
      if (index >= 0x23 ||
          engine._cc_engine_story_battle_actor_status(index) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(index);
      const y = engine._cc_engine_story_battle_actor_y(index);
      for (let target = 0x23;
           target < engine._cc_engine_story_battle_actor_count(); target += 1) {
        if (engine._cc_engine_story_battle_actor_status(target) !== 2) continue;
        const distance = Math.abs(x - engine._cc_engine_story_battle_actor_x(target)) +
          Math.abs(y - engine._cc_engine_story_battle_actor_y(target));
        if (distance < bestDistance) {
          bestDistance = distance;
          slot = index;
        }
      }
    }
    if (slot < 0) return null;
    // Native class 24 learns three effects by level 5. Class 13's former
    // apparent rows came from reading effect metadata instead of the class
    // column at +0x11.
    if (engine._cc_engine_story_battle_test_set_actor_class_level(slot, 24, 5) === 0) {
      return null;
    }
    engine._cc_engine_story_battle_test_set_actor_mp(slot, 999);
    render();
    return { slot, classId: 24, level: 5, learned: 3 };
  });
  assert.ok(strategySource, 'unable to prepare a native strategy actor');

  const candidates = await page.evaluate((strategySourceSlot) => {
    const { engine } = window.caocaoWebTarget;
    const result = [];
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      if (engine._cc_engine_story_battle_actor_selection(slot) === 1) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      if (x >= engine._cc_engine_story_battle_width() ||
          y >= engine._cc_engine_story_battle_height()) continue;
      result.push({
        slot,
        strategySource: slot === strategySourceSlot,
        x: x * 48 - engine._cc_engine_story_battle_camera_x() + 24,
        y: y * 48 - engine._cc_engine_story_battle_camera_y() + 64,
      });
    }
    return result;
  }, strategySource.slot);
  assert.ok(candidates.length > 0);
  const attempts = [];

  for (const candidate of candidates) {
    const point = await clientPoint(page, candidate.x, candidate.y);
    await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(60);
    const firstPhase = await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_phase());
    if (firstPhase === 1) {
      await page.mouse.click(point.x, point.y);
      await page.waitForTimeout(80);
    }
    const state = await page.evaluate((slot) => {
      const { engine, render } = window.caocaoWebTarget;
      render();
      return {
        classId: engine._cc_engine_story_battle_actor_class(slot),
        level: engine._cc_engine_story_battle_actor_level(slot),
        mp: engine._cc_engine_story_battle_actor_mp(slot),
        phase: engine._cc_engine_story_battle_phase(),
        menu: engine._cc_engine_story_battle_action_menu_visible(),
        strategyEnabled: engine._cc_engine_story_battle_action_menu_enabled(0x508),
      };
    }, candidate.slot);
    attempts.push({ slot: candidate.slot, firstPhase, ...state });
    if (state.phase === 3 && state.menu === 1 && state.strategyEnabled === 1) {
      return {
        ...candidate,
        point,
        strategyEnabled: state.strategyEnabled,
        source: strategySource,
      };
    }
    await page.mouse.click(point.x, point.y, { button: 'right' });
    await page.waitForTimeout(40);
  }
  return { failed: attempts };
}

async function actionMenuPoint(page, control) {
  return page.evaluate((id) => {
    const { engine } = window.caocaoWebTarget;
    const top = id === 0x508 ? 23 : id === 0x50b ? 69 : 2;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_story_battle_action_menu_x() + 43;
    const y = engine._cc_engine_story_battle_action_menu_y() + 3 + top + 10;
    return {
      x: bounds.left +
        (x + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top +
        (y + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, control);
}

async function strategyRowPoint(page, row) {
  return page.evaluate((rowIndex) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_story_battle_strategy_menu_x() + 3 +
      engine._cc_engine_story_battle_strategy_menu_list_x() + 24;
    const y = engine._cc_engine_story_battle_strategy_menu_y() + 3 +
      engine._cc_engine_story_battle_strategy_menu_list_y() + 18 +
      rowIndex * 17 + 8;
    return {
      x: bounds.left +
        (x + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top +
        (y + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, row);
}

async function strategyCancelPoint(page) {
  return page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_story_battle_strategy_menu_x() + 3 +
      engine._cc_engine_story_battle_strategy_menu_cancel_x() + 24;
    const y = engine._cc_engine_story_battle_strategy_menu_y() + 3 +
      engine._cc_engine_story_battle_strategy_menu_cancel_y() + 10;
    return {
      x: bounds.left +
        (x + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top +
        (y + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  });
}

async function strategyDetailConfirmPoint(page) {
  return page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_story_battle_strategy_detail_x() + 3 + 189 + 34;
    const y = engine._cc_engine_story_battle_strategy_detail_y() + 3 + 191 + 10;
    return {
      x: bounds.left +
        (x + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top +
        (y + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  });
}

async function expectedStrategyDetailClientPoint(page, screenX, screenY) {
  return page.evaluate(([pointerX, pointerY]) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const width = 269;
    const height = 222;
    const screenWidth = Math.trunc(window.innerWidth);
    const screenHeight = Math.trunc(window.innerHeight);
    const cursorX = Math.trunc(pointerX);
    const cursorY = Math.trunc(pointerY);
    let originX = cursorX;
    if (screenWidth / 2 < cursorX) originX -= width;
    const scaledY = Math.trunc(
      (cursorY * height + Math.trunc(screenHeight / 2)) / screenHeight,
    );
    let originY = cursorY - scaledY;
    originY = Math.max(0, Math.min(originY, screenHeight - height));
    const clientScreenX = Math.trunc(bounds.left) +
      engine._cc_engine_client_origin_x();
    const clientScreenY = Math.trunc(bounds.top) +
      engine._cc_engine_client_origin_y();
    return { x: originX - clientScreenX, y: originY - clientScreenY };
  }, [screenX, screenY]);
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const actor = await selectStrategyActor(page);
  assert.ok(actor.slot !== undefined, JSON.stringify(actor));
  assert.equal(actor.strategyEnabled, 1);
  const strategyPoint = await actionMenuPoint(page, 0x508);
  await page.mouse.click(strategyPoint.x, strategyPoint.y);
  await page.waitForTimeout(80);

  const opened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    return {
      actionMenu: engine._cc_engine_story_battle_action_menu_visible(),
      visible: engine._cc_engine_story_battle_strategy_menu_visible(),
      count: engine._cc_engine_story_battle_strategy_menu_count(),
      selected: engine._cc_engine_story_battle_strategy_menu_selected_row(),
      hovered: engine._cc_engine_story_battle_strategy_menu_hovered_row(),
      listHeight: engine._cc_engine_story_battle_strategy_menu_list_height(),
      dataset: canvas.dataset.battleStrategyMenu,
      rowDataset: canvas.dataset.battleStrategyRows,
      effectIds: Array.from(
        { length: engine._cc_engine_story_battle_strategy_menu_count() },
        (_, index) => engine._cc_engine_story_battle_strategy_menu_effect_id(index),
      ),
    };
  });
  assert.equal(opened.actionMenu, 0);
  assert.equal(opened.visible, 1);
  assert.equal(opened.dataset, '1');
  assert.ok(opened.count > 0);
  assert.equal(opened.rowDataset, String(opened.count));
  assert.equal(opened.selected, -1);
  assert.equal(opened.hovered, -1);
  assert.equal(new Set(opened.effectIds).size, opened.effectIds.length);
  assert.deepEqual(opened.effectIds, [...opened.effectIds].sort((a, b) => a - b));
  const expectedRows = Math.max(5, Math.min(opened.count, Math.floor(400 / 17)));
  assert.equal(opened.listHeight, 240 + expectedRows * 17 + 18 - 238);

  const secondRow = await strategyRowPoint(page, 1);
  await page.mouse.click(secondRow.x, secondRow.y, { button: 'right' });
  await page.waitForTimeout(50);
  const detail = await page.evaluate((expectedEffectId) => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    return {
      expectedEffectId,
      strategy: engine._cc_engine_story_battle_strategy_menu_visible(),
      visible: engine._cc_engine_story_battle_strategy_detail_visible(),
      effectId: engine._cc_engine_story_battle_strategy_detail_effect_id(),
      x: engine._cc_engine_story_battle_strategy_detail_x(),
      y: engine._cc_engine_story_battle_strategy_detail_y(),
      dataset: canvas.dataset.battleStrategyDetail,
      datasetEffect: canvas.dataset.battleStrategyDetailEffect,
      secondary: canvas.dataset.secondaryAction,
    };
  }, opened.effectIds[1]);
  assert.equal(detail.strategy, 0);
  assert.equal(detail.visible, 1);
  assert.equal(detail.effectId, detail.expectedEffectId);
  assert.equal(detail.dataset, '1');
  assert.equal(detail.datasetEffect, String(detail.expectedEffectId));
  assert.equal(detail.secondary, 'detail');
  // 0x46F9BA positions this popup from physical desktop coordinates and the
  // actual cursor, rather than from the 640x440 battlefield client.
  assert.deepEqual(
    { x: detail.x, y: detail.y },
    await expectedStrategyDetailClientPoint(page, secondRow.x, secondRow.y),
    JSON.stringify({ detail, secondRow }),
  );
  const confirm = await strategyDetailConfirmPoint(page);
  await page.mouse.move(confirm.x, confirm.y);
  await page.waitForTimeout(30);
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_detail_confirm_hovered()),
    1,
  );
  await page.mouse.click(confirm.x, confirm.y);
  await page.waitForTimeout(50);
  const restoredByConfirm = await page.evaluate(() => ({
    strategy: window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_menu_visible(),
    detail: window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_detail_visible(),
    count: window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_menu_count(),
  }));
  assert.deepEqual(restoredByConfirm, {
    strategy: 1,
    detail: 0,
    count: opened.count,
  });

  await page.mouse.click(secondRow.x, secondRow.y, { button: 'right' });
  await page.waitForTimeout(40);
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_detail_visible()),
    1,
  );
  await page.mouse.click(secondRow.x, secondRow.y, { button: 'right' });
  await page.waitForTimeout(40);
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_menu_visible()),
    1,
  );

  await page.mouse.move(secondRow.x, secondRow.y);
  await page.waitForTimeout(50);
  assert.equal(
    await page.evaluate(() => {
      const { engine, render } = window.caocaoWebTarget;
      render();
      return engine._cc_engine_story_battle_strategy_menu_hovered_row();
    }),
    1,
  );
  await page.mouse.down();
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_menu_pressed_row()),
    1,
  );
  await page.mouse.up();
  await page.waitForTimeout(40);
  const targeting = await page.evaluate((expectedEffectId) => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    let targetCells = 0;
    let moveCells = 0;
    let attackCells = 0;
    for (let index = 0; index < width * height; index += 1) {
      if (engine._cc_engine_story_battle_strategy_target_cell(index) !== 0) targetCells += 1;
      if (engine._cc_engine_story_battle_move_cell(index) !== 0) moveCells += 1;
      if (engine._cc_engine_story_battle_attack_cell(index) !== 0) attackCells += 1;
    }
    return {
      expectedEffectId,
      strategy: engine._cc_engine_story_battle_strategy_menu_visible(),
      actionMenu: engine._cc_engine_story_battle_action_menu_visible(),
      active: engine._cc_engine_story_battle_strategy_target_active(),
      effectId: engine._cc_engine_story_battle_strategy_target_effect_id(),
      relation: engine._cc_engine_story_battle_strategy_target_relation(),
      shape: engine._cc_engine_story_battle_strategy_target_shape(),
      cursor: engine._cc_engine_story_cursor_mode(),
      targetCells,
      moveCells,
      attackCells,
      selected: engine._cc_engine_story_battle_strategy_menu_selected_row(),
      dataset: canvas.dataset.battleStrategyTarget,
      datasetEffect: canvas.dataset.battleStrategyTargetEffect,
      datasetRelation: canvas.dataset.battleStrategyTargetRelation,
    };
  }, opened.effectIds[1]);
  assert.equal(targeting.strategy, 0);
  assert.equal(targeting.actionMenu, 0);
  assert.equal(targeting.active, 1);
  assert.equal(targeting.effectId, targeting.expectedEffectId);
  assert.ok(targeting.relation === 0 || targeting.relation === 1, JSON.stringify(targeting));
  assert.equal(targeting.cursor, targeting.shape, JSON.stringify(targeting));
  assert.ok(targeting.targetCells > 0, JSON.stringify(targeting));
  assert.equal(targeting.moveCells, 0, JSON.stringify(targeting));
  assert.equal(targeting.attackCells, 0, JSON.stringify(targeting));
  assert.equal(targeting.selected, 1);
  assert.equal(targeting.dataset, '1');
  assert.equal(targeting.datasetEffect, String(targeting.expectedEffectId));
  assert.equal(targeting.datasetRelation, String(targeting.relation));

  const invalidCell = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const cameraX = engine._cc_engine_story_battle_camera_x();
    const cameraY = engine._cc_engine_story_battle_camera_y();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (engine._cc_engine_story_battle_strategy_target_cell(y * width + x) !== 0) continue;
        const clientX = x * 48 - cameraX + 24;
        const clientY = 40 + y * 48 - cameraY + 24;
        if (clientX >= 0 && clientX < 640 && clientY >= 40 && clientY < 440) {
          return { x, y };
        }
      }
    }
    return null;
  });
  assert.ok(invalidCell, JSON.stringify(targeting));
  const beforeInvalidSerial = await page.evaluate(() =>
    window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_invalid_serial());
  const invalidPoint = await battleCellPoint(page, invalidCell.x, invalidCell.y);
  await page.mouse.click(invalidPoint.x, invalidPoint.y);
  await page.waitForTimeout(60);
  const invalid = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    const pointer = engine._cc_engine_story_battle_notice_text();
    const size = engine._cc_engine_story_battle_notice_text_size();
    return {
      serial: engine._cc_engine_story_battle_strategy_invalid_serial(),
      id: engine._cc_engine_story_battle_strategy_invalid_sound_id(),
      reason: engine._cc_engine_story_battle_strategy_invalid_reason(),
      notice: engine._cc_engine_story_battle_notice_active(),
      noticeSize: size,
      noticeBytes: Array.from(engine.HEAPU8.slice(pointer, pointer + size)),
      target: engine._cc_engine_story_battle_strategy_target_active(),
      datasetReason: canvas.dataset.battleStrategyInvalidReason,
      datasetSound: canvas.dataset.lastBattleStrategyInvalidSound,
    };
  });
  assert.equal(invalid.serial, beforeInvalidSerial + 1, JSON.stringify(invalid));
  assert.equal(invalid.id, 2, JSON.stringify(invalid));
  assert.equal(invalid.reason, 1, JSON.stringify(invalid));
  assert.equal(invalid.notice, 1, JSON.stringify(invalid));
  assert.equal(invalid.noticeSize, 14, JSON.stringify(invalid));
  assert.deepEqual(invalid.noticeBytes, [
    0xb2, 0xbb, 0xd4, 0xda, 0xb7, 0xb6, 0xce, 0xa7,
    0xd6, 0xae, 0xc4, 0xda, 0xa1, 0xa3,
  ]);
  assert.equal(invalid.target, 1, JSON.stringify(invalid));
  assert.equal(invalid.datasetReason, '1', JSON.stringify(invalid));
  assert.ok(
    invalid.datasetSound === undefined || invalid.datasetSound === '2:assets/audio/native/se02.wav',
    JSON.stringify(invalid),
  );

  await page.mouse.move(secondRow.x, secondRow.y);
  await page.waitForTimeout(30);
  const targetHover = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      slot: engine._cc_engine_story_battle_hover_slot(),
      tooltip: document.querySelector('#game-window').dataset.battleUnitTooltip,
    };
  });
  assert.equal(targetHover.slot, -1, JSON.stringify(targetHover));
  assert.equal(targetHover.tooltip, undefined, JSON.stringify(targetHover));

  await page.mouse.click(secondRow.x, secondRow.y, { button: 'right' });
  await page.waitForTimeout(50);
  const restoredFromTarget = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      strategy: engine._cc_engine_story_battle_strategy_menu_visible(),
      actionMenu: engine._cc_engine_story_battle_action_menu_visible(),
      active: engine._cc_engine_story_battle_strategy_target_active(),
      cursor: engine._cc_engine_story_cursor_mode(),
    };
  });
  assert.deepEqual(restoredFromTarget, {
    strategy: 0,
    actionMenu: 1,
    active: 0,
    cursor: 12,
  });

  await page.waitForTimeout(550);
  await page.mouse.click(strategyPoint.x, strategyPoint.y);
  await page.waitForTimeout(60);
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_menu_visible()),
    1,
  );

  const cancel = await strategyCancelPoint(page);
  await page.mouse.move(cancel.x, cancel.y);
  await page.waitForTimeout(50);
  const cancelDebug = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      menuX: engine._cc_engine_story_battle_strategy_menu_x(),
      menuY: engine._cc_engine_story_battle_strategy_menu_y(),
      cancelX: engine._cc_engine_story_battle_strategy_menu_cancel_x(),
      cancelY: engine._cc_engine_story_battle_strategy_menu_cancel_y(),
      width: engine._cc_engine_story_battle_strategy_menu_width(),
      height: engine._cc_engine_story_battle_strategy_menu_height(),
      originX: engine._cc_engine_client_origin_x(),
      originY: engine._cc_engine_client_origin_y(),
    };
  });
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_strategy_menu_cancel_hovered()),
    1,
    JSON.stringify({ actor, opened, cancel, cancelDebug }),
  );
  await page.mouse.click(cancel.x, cancel.y);
  await page.waitForTimeout(60);
  const cancelled = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      strategy: engine._cc_engine_story_battle_strategy_menu_visible(),
      actionMenu: engine._cc_engine_story_battle_action_menu_visible(),
      selected: engine._cc_engine_story_battle_strategy_menu_selected_row(),
    };
  });
  assert.deepEqual(cancelled, { strategy: 0, actionMenu: 1, selected: -1 });

  // Re-enter targeting and execute a real legal target. This covers the shared
  // core result ABI rather than only the menu presentation state.
  await page.waitForTimeout(550);
  await page.mouse.click(strategyPoint.x, strategyPoint.y);
  await page.waitForTimeout(60);
  const resultRow = opened.effectIds.findIndex((effectId) => effectId <= 0x13);
  assert.ok(resultRow >= 0, JSON.stringify(opened.effectIds));
  const resultRowPoint = await strategyRowPoint(page, resultRow);
  await page.mouse.click(resultRowPoint.x, resultRowPoint.y);
  await page.waitForTimeout(40);

  const beforeResult = await page.evaluate(({ effectId }) => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const actorSlot = engine._cc_engine_story_battle_strategy_menu_actor_slot();
    const actorAffiliation = actorSlot;
    const relation = engine._cc_engine_story_battle_strategy_target_relation();
    const terrainEligible = (marker) => {
      if (effectId > 0x13) return true;
      if (effectId <= 4) {
        return [0, 1, 2, 8, 0x10, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18]
          .includes(marker);
      }
      if (effectId <= 9) return marker >= 7 && (marker <= 10 || marker === 13);
      if (effectId <= 14) return [0, 1, 3, 4, 7, 8, 9, 10, 13].includes(marker);
      return marker === 3 || marker === 4;
    };
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        if (engine._cc_engine_story_battle_strategy_target_cell(index) === 0) continue;
        const targetSlot = engine._cc_engine_story_battle_occupancy(index);
        if (targetSlot < 0 || targetSlot === 0xff || targetSlot === actorSlot) continue;
        if (engine._cc_engine_story_battle_actor_status(targetSlot) !== 2) continue;
        if (engine._cc_engine_story_battle_actor_hp(targetSlot) === 0) continue;
        const targetAffiliation = targetSlot;
        const sameSide = (actorAffiliation < 0x23) === (targetAffiliation < 0x23);
        if (relation === 0 && sameSide) continue;
        if (relation === 1 && !sameSide) continue;
        if (!terrainEligible(engine._cc_engine_story_battle_actor_terrain(targetSlot))) {
          continue;
        }
        return {
          x,
          y,
          actorSlot,
          targetSlot,
          serial: engine._cc_engine_story_battle_strategy_result_serial(),
          invalidSerial: engine._cc_engine_story_battle_strategy_invalid_serial(),
          actorMp: engine._cc_engine_story_battle_actor_mp(actorSlot),
          targetHp: engine._cc_engine_story_battle_actor_hp(targetSlot),
        };
      }
    }
    return null;
  }, { effectId: opened.effectIds[resultRow] });
  assert.ok(beforeResult, JSON.stringify({ actor, opened, resultRow }));

  await page.evaluate(({ actorSlot, targetSlot, effectId }) => {
    const { engine } = window.caocaoWebTarget;
    const actorMaxHp = engine._cc_engine_story_battle_actor_max_hp(actorSlot);
    const actorMaxMp = engine._cc_engine_story_battle_actor_max_mp(actorSlot);
    const targetMaxHp = engine._cc_engine_story_battle_actor_max_hp(targetSlot);
    engine._cc_engine_story_battle_test_set_actor_hp(actorSlot, Math.max(1, actorMaxHp - 1));
    engine._cc_engine_story_battle_test_set_actor_mp(actorSlot, Math.max(999, actorMaxMp));
    engine._cc_engine_story_battle_test_set_actor_hp(targetSlot, Math.max(1, targetMaxHp - 1));
    engine._cc_engine_story_battle_test_set_actor_agility(actorSlot, 400);
    engine._cc_engine_story_battle_test_set_actor_agility(targetSlot, 0);
    if (effectId === 0x39) {
      const bytes = Uint8Array.from(
        { length: 0x24 },
        (_, offset) => engine._cc_engine_story_battle_test_actor_byte(targetSlot, offset),
      );
      bytes[5] = 1;
      bytes[0x0d] &= ~0x80;
      bytes[0x1e] |= 2;
      const pointer = engine._malloc(bytes.length);
      engine.HEAPU8.set(bytes, pointer);
      engine._cc_engine_story_battle_test_set_actor_bytes(targetSlot, pointer, bytes.length);
      engine._free(pointer);
    }
  }, { ...beforeResult, effectId: opened.effectIds[resultRow] });

  const resultPoint = await battleCellPoint(page, beforeResult.x, beforeResult.y);
  await page.mouse.click(resultPoint.x, resultPoint.y);
  await page.waitForTimeout(80);
  const result = await page.evaluate(({ actorSlot, targetSlot }) => {
    const { engine } = window.caocaoWebTarget;
    const count = engine._cc_engine_story_battle_strategy_result_target_count();
    return {
      serial: engine._cc_engine_story_battle_strategy_result_serial(),
      count,
      slots: Array.from(
        { length: count },
        (_, index) => engine._cc_engine_story_battle_strategy_result_target_slot(index),
      ),
      hpDeltas: Array.from(
        { length: count },
        (_, index) => engine._cc_engine_story_battle_strategy_result_hp_delta(index),
      ),
      mpDeltas: Array.from(
        { length: count },
        (_, index) => engine._cc_engine_story_battle_strategy_result_mp_delta(index),
      ),
      actorMp: engine._cc_engine_story_battle_actor_mp(actorSlot),
      targetHp: engine._cc_engine_story_battle_actor_hp(targetSlot),
      targeting: engine._cc_engine_story_battle_strategy_target_active(),
      invalidSerial: engine._cc_engine_story_battle_strategy_invalid_serial(),
      invalidReason: engine._cc_engine_story_battle_strategy_invalid_reason(),
    };
  }, beforeResult);
  assert.equal(result.serial, beforeResult.serial + 1, JSON.stringify(result));
  assert.ok(result.count > 0, JSON.stringify(result));
  assert.ok(result.slots.includes(beforeResult.targetSlot), JSON.stringify(result));
  assert.ok(result.actorMp <= beforeResult.actorMp, JSON.stringify(result));
  assert.equal(result.targeting, 0, JSON.stringify(result));
  assert.equal(result.invalidSerial, beforeResult.invalidSerial, JSON.stringify(result));
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native strategy menu, target selection and shared-core result settlement');
} finally {
  await browser.close();
}
