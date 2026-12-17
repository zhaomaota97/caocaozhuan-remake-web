import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const lethal = process.env.CAOCAO_LETHAL === '1';
const forceCombo = process.env.CAOCAO_FORCE_COMBO === '1';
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
      if (
        engine._cc_engine_story_dialogue_visible() === 0 &&
        engine._cc_engine_story_player_command_ready() === 1
      ) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(
    () => {
      const { engine, scene } = window.caocaoWebTarget;
      const canvas = document.querySelector('#game-window');
      return engine._cc_engine_story_player_command_ready() === 1 &&
        scene.actionMenu !== null &&
        canvas.dataset.battleEntryTransition !== '1';
    },
  );
}

async function battlePoint(page, x, y) {
  return page.evaluate(([worldX, worldY]) => {
    const { engine } = window.caocaoWebTarget;
    const clientX = worldX * 48 - engine._cc_engine_story_battle_camera_x() + 24;
    const clientY = worldY * 48 - engine._cc_engine_story_battle_camera_y() + 64;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (clientX + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top + (clientY + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, [x, y]);
}

async function selectFirstPlayerActor(page) {
  const target = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (slot >= 0x23 || engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      if (x >= engine._cc_engine_story_battle_width() ||
          y >= engine._cc_engine_story_battle_height()) continue;
      return { slot, x, y };
    }
    return null;
  });
  assert.ok(target);
  const point = await battlePoint(page, target.x, target.y);
  await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(100);
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_selected_slot()),
    target.slot,
  );
  return target;
}

async function attackMenuPoint(page) {
  return page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const x = engine._cc_engine_story_battle_action_menu_x() + 43;
    const y = engine._cc_engine_story_battle_action_menu_y() + 15;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (x + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top + (y + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  });
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const selected = await selectFirstPlayerActor(page);
  const approach = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const enemies = [];
    for (let target = 0x23; target < engine._cc_engine_story_battle_actor_count(); target += 1) {
      if (engine._cc_engine_story_battle_actor_status(target) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(target);
      const y = engine._cc_engine_story_battle_actor_y(target);
      if (x < width && y < height) enemies.push({ slot: target, x, y });
    }
    let best = null;
    for (let index = 0; index < width * height; index += 1) {
      if (engine._cc_engine_story_battle_move_cell(index) === 0) continue;
      const x = index % width;
      const y = Math.trunc(index / width);
      for (const enemy of enemies) {
        const distance = Math.abs(x - enemy.x) + Math.abs(y - enemy.y);
        if (best === null || distance < best.distance) best = { x, y, enemy, distance };
      }
    }
    return best;
  });
  assert.ok(approach?.enemy, 'no enemy is reachable from the native movement range');
  assert.equal(approach.distance, 1, 'the E2E needs an adjacent native move/target pair');

  const destinationPoint = await battlePoint(page, approach.x, approach.y);
  await page.mouse.click(destinationPoint.x, destinationPoint.y);
  await page.waitForFunction(() => {
    const { engine } = window.caocaoWebTarget;
    return engine._cc_engine_story_battle_phase() === 3 &&
      engine._cc_engine_story_battle_action_menu_visible() === 1;
  }, null, { timeout: 10000 });

  const attackPoint = await attackMenuPoint(page);
  await page.mouse.click(attackPoint.x, attackPoint.y);
  await page.waitForTimeout(100);
  const targeting = await page.evaluate((enemy) => {
    const { engine } = window.caocaoWebTarget;
    let attackCells = 0;
    let moveCells = 0;
    for (let index = 0; index < engine._cc_engine_story_battle_width() *
        engine._cc_engine_story_battle_height(); index += 1) {
      attackCells += engine._cc_engine_story_battle_attack_cell(index) ? 1 : 0;
      moveCells += engine._cc_engine_story_battle_move_cell(index) ? 1 : 0;
    }
    return {
      phase: engine._cc_engine_story_battle_phase(),
      menu: engine._cc_engine_story_battle_action_menu_visible(),
      attackCells,
      moveCells,
      targetCell: engine._cc_engine_story_battle_attack_cell(
        enemy.y * engine._cc_engine_story_battle_width() + enemy.x,
      ),
      hp: engine._cc_engine_story_battle_actor_hp(enemy.slot),
      mp: engine._cc_engine_story_battle_actor_mp(enemy.slot),
    };
  }, approach.enemy);
  assert.deepEqual([targeting.phase, targeting.menu, targeting.moveCells], [4, 0, 0]);
  assert.ok(targeting.attackCells > 0);
  assert.equal(targeting.targetCell, 1);

  const invalidPoint = await battlePoint(page, approach.x, approach.y);
  await page.mouse.click(invalidPoint.x, invalidPoint.y);
  await page.waitForTimeout(50);
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_phase()),
    4,
  );

  const targetPoint = await battlePoint(page, approach.enemy.x, approach.enemy.y);
  if (forceCombo) {
    assert.equal(await page.evaluate(({ slot }) => {
      const { engine } = window.caocaoWebTarget;
      return engine._cc_engine_story_battle_test_set_actor_agility(slot, 10000);
    }, { slot: selected.slot }), 1);
  }
  if (lethal) {
    assert.equal(await page.evaluate(({ slot, hp }) => {
      const { engine } = window.caocaoWebTarget;
      return engine._cc_engine_story_battle_test_set_actor_hp(slot, hp);
    }, { slot: approach.enemy.slot, hp: 1 }), 1);
  }
  const presentationHp = lethal ? 1 : targeting.hp;
  let timelineTime = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    window.__caocaoAttackUpdate = engine._cc_engine_update.bind(engine);
    engine._cc_engine_update = () => {};
    return performance.now();
  });
  await page.mouse.click(targetPoint.x, targetPoint.y);
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_phase()),
    5,
  );
  assert.equal(
    await page.evaluate((enemy) =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_actor_hp(enemy.slot),
    approach.enemy),
    presentationHp,
    'native presentation runs before the HP writeback',
  );

  let impact = null;
  const history = [];
  for (let step = 0; step < 80; step += 1) {
    timelineTime += 50;
    const state = await page.evaluate(({ time, targetSlot }) => {
      const canvas = document.querySelector('#game-window');
      const { engine } = window.caocaoWebTarget;
      window.__caocaoAttackUpdate(time);
      window.caocaoWebTarget.render();
      return {
        hp: engine._cc_engine_story_battle_actor_hp(targetSlot),
        phase: engine._cc_engine_story_battle_phase(),
        iteration: engine._cc_engine_story_battle_attack_iteration(),
        step: engine._cc_engine_story_battle_attack_step(),
        defender: engine._cc_engine_story_battle_attack_defender_visual(),
        attacker: engine._cc_engine_story_battle_attack_attacker_visual(),
        frameReady: canvas.dataset.battleAttackFrameReady,
        panel: canvas.dataset.battleTargetPanel,
        sound: canvas.dataset.lastBattleAttackSound ?? '',
        damage: engine._cc_engine_story_battle_attack_damage(),
        mpDamage: engine._cc_engine_story_battle_attack_mp_damage(),
        defenderFlash: engine._cc_engine_story_battle_attack_defender_flash_count(),
      };
    }, { time: timelineTime, targetSlot: approach.enemy.slot });
    history.push(state);
    if (impact === null && state.step === 13 && state.defender === 2 &&
        (Number(state.frameReady) & 6) === 6) {
      impact = state;
    }
    if (state.phase === 6 && (!forceCombo || state.iteration > 0)) break;
  }
  assert.ok(
    impact,
    `native attack impact frame was not presented: ${JSON.stringify(history)}`,
  );
  assert.equal(impact.hp, presentationHp);
  assert.equal(impact.step, 13);
  assert.equal(impact.frameReady & 6, 6);
  assert.ok(impact.sound.length > 0, 'native attack sound event was not dispatched');
  assert.equal(impact.defenderFlash, impact.damage || impact.mpDamage ? 1 : 0);

  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_phase()),
    6,
  );
  const timelineSteps = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const count = engine._cc_engine_story_battle_attack_frame_count();
    return Array.from(
      { length: count },
      (_, index) => engine._cc_engine_story_battle_attack_frame_step(index),
    );
  });
  assert.deepEqual(
    timelineSteps.filter((step, index) => index === 0 || step !== timelineSteps[index - 1]),
    Array.from({ length: 27 }, (_, index) => index),
  );
  const result = await page.evaluate((enemy) => {
    const { engine } = window.caocaoWebTarget;
    return {
      damage: engine._cc_engine_story_battle_attack_damage(),
      mpDamage: engine._cc_engine_story_battle_attack_mp_damage(),
      visible: engine._cc_engine_story_battle_attack_result_visible(),
      targetSlot: engine._cc_engine_story_battle_attack_target(),
      hp: engine._cc_engine_story_battle_actor_hp(enemy.slot),
      mp: engine._cc_engine_story_battle_actor_mp(enemy.slot),
    };
  }, approach.enemy);
  assert.equal(result.targetSlot, approach.enemy.slot);
  assert.equal(result.visible, 1);
  if (!(forceCombo && lethal)) {
    assert.ok(result.damage > 0 || result.mpDamage > 0);
  }
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_attack_iteration()),
    forceCombo ? 1 : 0,
  );
  if (forceCombo) assert.ok(result.hp < presentationHp);
  else assert.equal(result.hp, presentationHp - result.damage);
  assert.equal(result.mp, targeting.mp - result.mpDamage);

  await page.waitForFunction((targetSlot) => {
    const canvas = document.querySelector('#game-window');
    return canvas.dataset.battleTargetPanel === '1' &&
      canvas.dataset.battleTargetSlot === String(targetSlot);
  }, approach.enemy.slot, { timeout: 2000 });

  const removalKinds = [];
  const attackPairs = [[selected.slot, approach.enemy.slot]];
  const counterDepths = [];
  let removalMode = -1;
  let removalSound = '';
  for (let step = 0; step < 80; step += 1) {
    timelineTime += 50;
    const state = await page.evaluate((time) => {
      const canvas = document.querySelector('#game-window');
      const { engine } = window.caocaoWebTarget;
      window.__caocaoAttackUpdate(time);
      window.caocaoWebTarget.render();
      return {
        phase: engine._cc_engine_story_battle_phase(),
        attackerSlot: engine._cc_engine_story_battle_attack_attacker(),
        targetSlot: engine._cc_engine_story_battle_attack_target(),
        counterDepth: engine._cc_engine_story_battle_attack_counter_depth(),
        removalMode: engine._cc_engine_story_battle_removal_mode(),
        removalKind: engine._cc_engine_story_battle_removal_frame_kind(
          engine._cc_engine_story_battle_removal_frame_offset(),
        ),
        removalSound: canvas.dataset.lastBattleRemovalSound ?? '',
      };
    }, timelineTime);
    if (state.phase === 5 && state.attackerSlot >= 0 && state.targetSlot >= 0) {
      const last = attackPairs[attackPairs.length - 1];
      if (last[0] !== state.attackerSlot || last[1] !== state.targetSlot) {
        attackPairs.push([state.attackerSlot, state.targetSlot]);
        counterDepths.push(state.counterDepth);
      }
    }
    if (state.phase === 7) {
      removalKinds.push(state.removalKind);
      removalMode = state.removalMode;
      removalSound = state.removalSound || removalSound;
    }
    if (state.phase === 0) break;
  }
  const completed = await page.evaluate(({ selectedSlot, targetSlot }) => {
    const { engine } = window.caocaoWebTarget;
    const targetX = engine._cc_engine_story_battle_actor_x(targetSlot);
    const targetY = engine._cc_engine_story_battle_actor_y(targetSlot);
    return {
      phase: engine._cc_engine_story_battle_phase(),
      selected: engine._cc_engine_story_battle_selected_slot(),
      result: engine._cc_engine_story_battle_attack_result_visible(),
      target: engine._cc_engine_story_battle_attack_target(),
      flags: engine._cc_engine_story_battle_actor_flags(selectedSlot),
      targetStatus: engine._cc_engine_story_battle_actor_status(targetSlot),
      targetHp: engine._cc_engine_story_battle_actor_hp(targetSlot),
      occupancy: engine._cc_engine_story_battle_occupancy(
        targetY * engine._cc_engine_story_battle_width() + targetX,
      ),
    };
  }, { selectedSlot: selected.slot, targetSlot: approach.enemy.slot });
  assert.deepEqual(
    [completed.phase, completed.selected, completed.result, completed.target],
    [0, -1, 0, -1],
  );
  assert.notEqual(completed.flags & 2, 0);
  if (lethal) {
    assert.equal(removalMode, 0);
    assert.deepEqual(
      removalKinds.filter((kind, index) => index === 0 || kind !== removalKinds[index - 1]),
      [0, 1, 0, 1],
    );
    assert.match(removalSound, /^16:/);
    assert.equal(completed.targetHp, 0);
    assert.equal(completed.targetStatus, 3);
    assert.equal(completed.occupancy, 0xff);
  } else if (result.hp > 0) {
    assert.deepEqual(counterDepths, [1]);
    assert.deepEqual(attackPairs, [
      [selected.slot, approach.enemy.slot],
      [approach.enemy.slot, selected.slot],
    ]);
  }
  assert.equal(
    await page.locator('#game-window').getAttribute('data-battle-target-panel'),
    null,
  );
  assert.deepEqual(pageErrors, []);
  console.log(
    `PASS: native attack hit slot ${approach.enemy.slot} for ${result.damage} HP / ` +
    `${result.mpDamage} MP${forceCombo ? ' with native two-hit repeat' : ''}` +
    `${!lethal && result.hp > 0 ? ` and native counter ${attackPairs
      .slice(1).map((pair) => pair.join('->')).join(',')}` : ''}` +
    `${lethal ? ' and played native death removal' : ''}`,
  );
} finally {
  await browser.close();
}
