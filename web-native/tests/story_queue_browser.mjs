import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const scenarioLinks = JSON.parse(await readFile(
  new URL('../../data/mappings/scenario-resource-links.json', import.meta.url),
));
const s01Link = scenarioLinks.find((entry) => entry.script === 'S_01.eex');
const s02Link = scenarioLinks.find((entry) => entry.script === 'S_02.eex');
const s03Link = scenarioLinks.find((entry) => entry.script === 'S_03.eex');
const s04Link = scenarioLinks.find((entry) => entry.script === 'S_04.eex');
const s05Link = scenarioLinks.find((entry) => entry.script === 'S_05.eex');
assert.ok(s01Link);
assert.ok(s02Link);
assert.ok(s03Link);
assert.ok(s04Link);
assert.ok(s05Link);
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  const storyRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    const match = request.url().match(/\/assets\/native-scene\/([^/]+\.eex)$/i);
    if (match) storyRequests.push(match[1].toLowerCase());
  });

  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    window.__battleEntryEvents = [];
    let signature = null;
    const record = () => {
      const { engine, scene } = window.caocaoWebTarget;
      const event = {
        active: canvas.dataset.battleEntryTransition,
        title: canvas.dataset.battleEntryTitle,
        error: canvas.dataset.battleEntryTitleError,
        selector: engine._cc_engine_story_selector(),
        pmapId: engine._cc_engine_story_pmap_resource(),
        mapId: scene.battleMapId,
        width: scene.battleEntryTitle?.width,
        height: scene.battleEntryTitle?.height,
      };
      const next = JSON.stringify(event);
      if (next === signature) return;
      signature = next;
      window.__battleEntryEvents.push(event);
    };
    new MutationObserver(record).observe(canvas, {
      attributes: true,
      attributeFilter: [
        'data-battle-entry-transition',
        'data-battle-entry-title',
        'data-battle-entry-title-error',
      ],
    });
    record();

    const engine = window.caocaoWebTarget.engine;
    window.__caocaoSetFlag = (index, value) => {
      if (engine._cc_engine_story_test_set_flag(index, value) !== 1 ||
          engine._cc_engine_story_flag(index) !== value) {
        throw new Error(`could not set story flag ${index} to ${value}`);
      }
    };
    window.__caocaoConfirmParty = () => {
      const required = engine._cc_engine_story_party_selection_required();
      const candidateCount = engine._cc_engine_story_party_candidate_count();
      for (let index = 0;
           index < candidateCount &&
           engine._cc_engine_story_party_selected_count() < required;
           index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      const limit = engine._cc_engine_story_party_selection_limit();
      for (let index = 0;
           index < candidateCount &&
           engine._cc_engine_story_party_confirm_enabled() === 0 &&
           engine._cc_engine_story_party_selected_count() < limit;
           index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      if (engine._cc_engine_story_party_confirm_enabled() !== 1 ||
          engine._cc_engine_story_party_confirm() !== 1) {
        throw new Error('party selection could not be confirmed');
      }
    };

    window.__caocaoDriveStory = (mode, label) => {
      let time = window.__caocaoStoryTestTime ?? performance.now();
      for (let step = 0; step < 200000; step += 1) {
        const unsupported = engine._cc_engine_story_unsupported_opcode();
        if (unsupported >= 0 && unsupported !== 0xffff) {
          throw new Error(`${label} unsupported opcode ${unsupported} at step ${step}`);
        }
        if (engine._cc_engine_queued_story_selector() >= 0) {
          window.__caocaoStoryTestTime = time;
          return { step, state: 'queue' };
        }
        if (mode === 'player' && engine._cc_engine_story_player_command_ready() === 1) {
          window.__caocaoStoryTestTime = time;
          return { step, state: 'player' };
        }
        if (engine._cc_engine_story_choice_visible() === 1) {
          time += 15 * 50;
          engine._cc_engine_update(time);
          const panelX = (engine._cc_engine_client_width() >> 1) - 0xd8;
          const panelY = (engine._cc_engine_client_height() >> 1) - 0x30;
          const textX = ((panelX + 0x70) >> 3) << 3;
          engine._cc_engine_set_pointer(textX + 4, panelY + 0x1e);
          engine._cc_engine_pointer_down();
          engine._cc_engine_pointer_up();
        } else if (engine._cc_engine_story_party_selection_pending() === 1) {
          window.__caocaoConfirmParty();
        } else if (engine._cc_engine_story_victory_reward_visible() === 1) {
          time += engine._cc_engine_story_victory_reward_duration_ms() + 100;
        } else if (engine._cc_engine_story_ui_media_mode() >= 0) {
          engine._cc_engine_media_finished(
            engine._cc_engine_story_ui_media_mode() + 2,
            time,
          );
        } else if (engine._cc_engine_story_dialogue_visible() === 1) {
          engine._cc_engine_story_advance();
        }
        time += 50;
        engine._cc_engine_update(time);
      }
      const liveByAffiliation = {};
      const playerSlots = [];
      for (let slot = 0; slot < 0x23; slot += 1) {
        playerSlots.push({
          slot,
          status: engine._cc_engine_story_battle_actor_status(slot),
          unit: engine._cc_engine_story_battle_actor_unit(slot),
          affiliation: engine._cc_engine_story_battle_actor_affiliation(slot),
          x: engine._cc_engine_story_battle_actor_x(slot),
          y: engine._cc_engine_story_battle_actor_y(slot),
        });
      }
      for (let slot = 0;
           slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
        if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
        const affiliation = engine._cc_engine_story_battle_actor_affiliation(slot);
        (liveByAffiliation[affiliation] ??= []).push({
          slot,
          unit: engine._cc_engine_story_battle_actor_unit(slot),
          x: engine._cc_engine_story_battle_actor_x(slot),
          y: engine._cc_engine_story_battle_actor_y(slot),
        });
      }
      throw new Error(`${label} did not reach ${mode}: ${JSON.stringify({
        unsupported: engine._cc_engine_story_unsupported_opcode(),
        complete: engine._cc_engine_story_complete(),
        outcome: engine._cc_engine_story_battle_outcome(),
        outcomeResolved: engine._cc_engine_story_battle_outcome_resolved(),
        victoryTarget: [
          engine._cc_engine_story_battle_victory_target_active(),
          engine._cc_engine_story_battle_victory_target_unit(),
        ],
        defeatTarget: [
          engine._cc_engine_story_battle_defeat_target_active(),
          engine._cc_engine_story_battle_defeat_target_unit(),
        ],
        lastOpcode: engine._cc_engine_story_last_executed_opcode(),
        recentOpcodes: Array.from({ length: 16 }, (_, index) =>
          engine._cc_engine_story_recent_executed_opcode(index)),
        flags100to101: [
          engine._cc_engine_story_flag(100),
          engine._cc_engine_story_flag(101),
        ],
        flags0to15: Array.from({ length: 16 }, (_, index) =>
          engine._cc_engine_story_flag(index)),
        enemyOutcomePredicate: engine._cc_engine_story_eex_test_evaluate(
          66, 0, 0, 0, 0, 0, 0, 0, 0),
        defeatOutcomePredicate: engine._cc_engine_story_eex_test_evaluate(
          67, 0, 0, 0, 0, 0, 0, 0, 0),
        battleStateByte: engine._cc_engine_story_battle_test_state_byte(),
        scriptedRemoval: engine._cc_engine_story_battle_test_scripted_removal_active(),
        hostileGroupCount: engine._cc_engine_story_battle_test_group_count(5),
        removalDiagnostics: window.__caocaoRemovalDiagnostics,
        scriptStatus: engine._cc_engine_story_script_status(),
        sceneMode: engine._cc_engine_story_scene_mode(),
        round: engine._cc_engine_story_battle_round(),
        phase: engine._cc_engine_story_battle_phase(),
        ai: engine._cc_engine_story_battle_ai_active(),
        ready: engine._cc_engine_story_player_command_ready(),
        dialogue: engine._cc_engine_story_dialogue_visible(),
        choice: engine._cc_engine_story_choice_visible(),
        reward: engine._cc_engine_story_victory_reward_visible(),
        rewardSerial: engine._cc_engine_story_victory_reward_serial(),
        condition: engine._cc_engine_story_battle_condition_visible(),
        queued: engine._cc_engine_queued_story_selector(),
        queuedAsset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
        selector: engine._cc_engine_story_selector(),
        liveByAffiliation,
        playerSlots: playerSlots.filter((actor) => actor.status !== 0),
      })}`);
    };

    window.__caocaoRemoveHostiles = (label) => {
      let time = window.__caocaoStoryTestTime;
      const removed = [];
      window.__caocaoRemovalDiagnostics = {
        label,
        battleStateBefore:
          engine._cc_engine_story_battle_test_state_byte(),
        scriptedBefore:
          engine._cc_engine_story_battle_test_scripted_removal_active(),
      };
      const victoryTargetActive =
        engine._cc_engine_story_battle_victory_target_active() === 1;
      const victoryTargetUnit = engine._cc_engine_story_battle_victory_target_unit();
      const targetPresent = victoryTargetActive && Array.from(
        { length: engine._cc_engine_story_battle_actor_count() },
        (_, slot) => slot,
      ).some((slot) =>
        engine._cc_engine_story_battle_actor_status(slot) === 2 &&
        engine._cc_engine_story_battle_actor_unit(slot) === victoryTargetUnit,
      );
      for (let slot = 0;
           slot < engine._cc_engine_story_battle_actor_count();
           slot += 1) {
        if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
        const matchesVictoryTarget = targetPresent &&
          engine._cc_engine_story_battle_actor_unit(slot) === victoryTargetUnit;
        // 0x43FC1A normalizes actor +0x05 into factions 0..3. Native setup
        // assigns 0/1 to the player/allied slots and 2/3 to hostile slots;
        // action mode is not an affiliation marker (0x45B700 can leave a live
        // player actor in mode 0 or 3).
        const matchesHostileFaction =
          engine._cc_engine_story_battle_actor_affiliation(slot) >= 2;
        if (!matchesVictoryTarget && !matchesHostileFaction) continue;
        if (engine._cc_engine_story_battle_test_begin_removal(slot, 0, 0) !== 1) {
          throw new Error(`${label} could not begin removal for hostile slot ${slot}`);
        }
        for (let step = 0; step < 3000 &&
             engine._cc_engine_story_battle_actor_status(slot) === 2; step += 1) {
          time += 50;
          engine._cc_engine_update(time);
        }
        if (engine._cc_engine_story_battle_actor_status(slot) !== 3) {
          throw new Error(`${label} hostile slot ${slot} did not finish removal`);
        }
        removed.push(slot);
      }
      if (removed.length === 0) throw new Error(`${label} had no hostile actor to remove`);
      window.__caocaoStoryTestTime = time;
      return removed;
    };

    window.__caocaoBattleState = (label) => {
      const width = engine._cc_engine_story_battle_width();
      const height = engine._cc_engine_story_battle_height();
      const occupied = new Map();
      const live = [];
      for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
        if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
        const x = engine._cc_engine_story_battle_actor_x(slot);
        const y = engine._cc_engine_story_battle_actor_y(slot);
        if (x < 0 || y < 0 || x >= width || y >= height) {
          throw new Error(`${label} live actor ${slot} is outside the map at ${x},${y}`);
        }
        const cell = `${x},${y}`;
        if (occupied.has(cell)) {
          throw new Error(
            `${label} live actors ${occupied.get(cell)} and ${slot} overlap at ${cell}`,
          );
        }
        occupied.set(cell, slot);
        if (engine._cc_engine_story_battle_occupancy(y * width + x) !== slot) {
          throw new Error(`${label} occupancy mismatch for live actor ${slot} at ${cell}: ${JSON.stringify({
            opening: engine._cc_engine_story_scenario_opening_active(),
            openingStage: engine._cc_engine_story_scenario_opening_stage(),
            complete: engine._cc_engine_story_complete(),
            ai: engine._cc_engine_story_battle_ai_active(),
            phase: engine._cc_engine_story_battle_phase(),
            state: engine._cc_engine_story_battle_test_state_byte(),
            motion: engine._cc_engine_story_motion_active(),
            motionOffset: engine._cc_engine_story_motion_path_offset(),
            motionSize: engine._cc_engine_story_motion_path_size(),
            occupancy: engine._cc_engine_story_battle_occupancy(y * width + x),
            lastOpcode: engine._cc_engine_story_last_executed_opcode(),
            recentOpcodes: Array.from({ length: 16 }, (_, index) =>
              engine._cc_engine_story_recent_executed_opcode(index)),
          })}`);
        }
        live.push({
          slot,
          x,
          y,
          unit: engine._cc_engine_story_battle_actor_unit(slot),
          affiliation: engine._cc_engine_story_battle_actor_affiliation(slot),
          action: engine._cc_engine_story_battle_actor_action(slot),
        });
      }
      return {
        ready: engine._cc_engine_story_player_command_ready(),
        flags100to101: [
          engine._cc_engine_story_flag(100),
          engine._cc_engine_story_flag(101),
        ],
        unsupported: engine._cc_engine_story_unsupported_opcode(),
        scriptStatus: engine._cc_engine_story_script_status(),
        lastOpcode: engine._cc_engine_story_last_executed_opcode(),
        recentOpcodes: Array.from({ length: 16 }, (_, index) =>
          engine._cc_engine_story_recent_executed_opcode(index)),
        complete: engine._cc_engine_story_complete(),
        opening: engine._cc_engine_story_scenario_opening_active(),
        dialogue: engine._cc_engine_story_dialogue_visible(),
        choice: engine._cc_engine_story_choice_visible(),
        queued: engine._cc_engine_queued_story_selector(),
        queuedAsset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
        selector: engine._cc_engine_story_selector(),
        motion: engine._cc_engine_story_motion_active(),
        battleAi: engine._cc_engine_story_battle_ai_active(),
        sceneMode: engine._cc_engine_story_scene_mode(),
        pmapId: engine._cc_engine_story_pmap_resource(),
        round: engine._cc_engine_story_battle_round(),
        turnSide: engine._cc_engine_story_battle_turn_side(),
        width,
        height,
        live,
      };
    };
  });

  const boundary = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const started = performance.now();
    engine._cc_engine_media_finished(0, started);
    engine._cc_engine_update(started + 3100);
    engine._cc_engine_media_finished(1, started);
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();

    let time = started;
    for (let step = 0; step < 30000 && !engine._cc_engine_story_choice_visible(); step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    if (engine._cc_engine_story_choice_visible() !== 1) {
      throw new Error('new-game story never reached the native choice dialog');
    }
    time += 15 * 50;
    engine._cc_engine_update(time);
    engine._cc_engine_set_pointer(220, 204);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    time += 100;
    engine._cc_engine_update(time);

    for (let step = 0; step < 30000 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    return {
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.deepEqual(boundary, { selector: 1, asset: 'S_00.EEX' });

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_00.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 1;
  }, null, { timeout: 15000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    return window.caocaoWebTarget.engine._cc_engine_story_scene_mode() === 3 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 15000 });

  const loaded = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return {
      queuedSelector: engine._cc_engine_queued_story_selector(),
      storySelector: engine._cc_engine_story_selector(),
      sceneMode: engine._cc_engine_story_scene_mode(),
      mapId: scene.battleMapId,
      pmapId: engine._cc_engine_story_pmap_resource(),
      mapReady: canvas.dataset.battleMapReady,
      storyQueueError: canvas.dataset.storyQueueError,
      battleResourceError: canvas.dataset.battleResourceError,
    };
  });
  assert.deepEqual(loaded, {
    queuedSelector: -1,
    storySelector: 1,
    sceneMode: 3,
    mapId: 0,
    pmapId: 0,
    mapReady: '1',
    storyQueueError: undefined,
    battleResourceError: undefined,
  });

  const victory = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let time = performance.now();
    for (let step = 0; step < 60000; step += 1) {
      if (
        engine._cc_engine_story_dialogue_visible() === 0 &&
        engine._cc_engine_story_player_command_ready() === 1
      ) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
      if (step === 59999) throw new Error('S_00 never reached player commands');
    }
    const removed = [];
    for (const slot of [35, 36]) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) {
        throw new Error(`S_00 commander slot ${slot} is not live`);
      }
      if (engine._cc_engine_story_battle_test_begin_removal(slot, 0, 0) !== 1) {
        throw new Error(`unable to begin removal for S_00 commander slot ${slot}`);
      }
      for (let step = 0; step < 3000 &&
           engine._cc_engine_story_battle_actor_status(slot) === 2; step += 1) {
        time += 50;
        engine._cc_engine_update(time);
      }
      if (engine._cc_engine_story_battle_actor_status(slot) !== 3) {
        throw new Error(`S_00 commander slot ${slot} did not finish removal`);
      }
      removed.push(slot);
    }
    for (let step = 0; step < 20000 &&
         engine._cc_engine_story_victory_reward_serial() === 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    const rewardSerial = engine._cc_engine_story_victory_reward_serial();
    if (rewardSerial === 0) throw new Error('S_00 victory reward never started');
    if (engine._cc_engine_story_victory_reward_visible()) {
      time += engine._cc_engine_story_victory_reward_duration_ms() + 100;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 20000 &&
         engine._cc_engine_queued_story_selector() < 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.__caocaoStoryTestTime = time;
    return {
      removed,
      rewardSerial,
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.deepEqual(victory, {
    removed: [35, 36],
    rewardSerial: 1,
    selector: 2,
    asset: 'R_01.EEX',
  });

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'R_01.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 2;
  }, null, { timeout: 5000 });

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let time = window.__caocaoStoryTestTime;
    engine._cc_engine_media_finished(3, time);
    for (let step = 0; step < 80000; step += 1) {
      if (engine._cc_engine_queued_story_selector() >= 0) {
        window.__caocaoStoryTestTime = time;
        return;
      }
      if (engine._cc_engine_story_choice_visible()) {
        time += 15 * 50;
        engine._cc_engine_update(time);
        engine._cc_engine_set_pointer(220, 204);
        engine._cc_engine_pointer_down();
        engine._cc_engine_pointer_up();
        time += 100;
        engine._cc_engine_update(time);
      } else if (engine._cc_engine_story_dialogue_visible()) {
        engine._cc_engine_story_advance();
      }
      time += 50;
      engine._cc_engine_update(time);
    }
    throw new Error('R_01 never queued S_01');
  });

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_01.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 3 &&
      engine._cc_engine_story_pmap_resource() === 1 &&
      scene.battleMapId === 1 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 5000 });

  const transition = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return {
      storySelector: engine._cc_engine_story_selector(),
      pmapId: engine._cc_engine_story_pmap_resource(),
      mapId: scene.battleMapId,
      storyQueueError: canvas.dataset.storyQueueError,
      battleResourceError: canvas.dataset.battleResourceError,
    };
  });
  assert.deepEqual(transition, {
    storySelector: 3,
    pmapId: 1,
    mapId: 1,
    storyQueueError: undefined,
    battleResourceError: undefined,
  });

  const s01Entry = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let time = window.__caocaoStoryTestTime ?? performance.now();

    const confirmParty = () => {
      const required = engine._cc_engine_story_party_selection_required();
      const candidateCount = engine._cc_engine_story_party_candidate_count();
      for (let index = 0;
           index < candidateCount &&
           engine._cc_engine_story_party_selected_count() < required;
           index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      const limit = engine._cc_engine_story_party_selection_limit();
      for (let index = 0;
           index < candidateCount &&
           engine._cc_engine_story_party_confirm_enabled() === 0 &&
           engine._cc_engine_story_party_selected_count() < limit;
           index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      if (engine._cc_engine_story_party_confirm_enabled() !== 1 ||
          engine._cc_engine_story_party_confirm() !== 1) {
        throw new Error('S_01 party selection could not be confirmed');
      }
    };

    for (let step = 0; step < 200000; step += 1) {
      const unsupported = engine._cc_engine_story_unsupported_opcode();
      if (unsupported >= 0 && unsupported !== 0xffff) {
        throw new Error(`S_01 unsupported opcode ${unsupported} at step ${step}`);
      }
      if (engine._cc_engine_story_player_command_ready() === 1) {
        window.__caocaoStoryTestTime = time;
        break;
      }
      if (engine._cc_engine_story_choice_visible() === 1) {
        time += 15 * 50;
        engine._cc_engine_update(time);
        engine._cc_engine_set_pointer(220, 204);
        engine._cc_engine_pointer_down();
        engine._cc_engine_pointer_up();
        time += 100;
        engine._cc_engine_update(time);
      } else if (engine._cc_engine_story_party_selection_pending() === 1) {
        confirmParty();
        time += 100;
        engine._cc_engine_update(time);
      } else if (engine._cc_engine_story_dialogue_visible() === 1) {
        engine._cc_engine_story_advance();
        time += 50;
        engine._cc_engine_update(time);
      } else {
        time += 50;
        engine._cc_engine_update(time);
      }
      if (step === 199999) {
        throw new Error(JSON.stringify({
          unsupported: engine._cc_engine_story_unsupported_opcode(),
          dialogue: engine._cc_engine_story_dialogue_visible(),
          choice: engine._cc_engine_story_choice_visible(),
          party: engine._cc_engine_story_party_selection_pending(),
          ready: engine._cc_engine_story_player_command_ready(),
          sceneMode: engine._cc_engine_story_scene_mode(),
          round: engine._cc_engine_story_battle_round(),
          phase: engine._cc_engine_story_battle_phase(),
        }));
      }
    }

    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const occupied = new Map();
    const live = [];
    const actorCount = engine._cc_engine_story_battle_actor_count();
    for (let slot = 0; slot < actorCount; slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      if (x < 0 || y < 0 || x >= width || y >= height) {
        throw new Error(`S_01 live actor ${slot} is outside the map at ${x},${y}`);
      }
      const cell = `${x},${y}`;
      if (occupied.has(cell)) {
        throw new Error(
          `S_01 live actors ${occupied.get(cell)} and ${slot} overlap at ${cell}`,
        );
      }
      occupied.set(cell, slot);
      if (engine._cc_engine_story_battle_occupancy(y * width + x) !== slot) {
        throw new Error(`S_01 occupancy mismatch for live actor ${slot} at ${cell}`);
      }
      live.push({
        slot,
        x,
        y,
        unit: engine._cc_engine_story_battle_actor_unit(slot),
        affiliation: engine._cc_engine_story_battle_actor_affiliation(slot),
      });
    }
    if (live.length === 0) throw new Error('S_01 reached player control with no live actors');

    return {
      ready: engine._cc_engine_story_player_command_ready(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
      sceneMode: engine._cc_engine_story_scene_mode(),
      pmapId: engine._cc_engine_story_pmap_resource(),
      round: engine._cc_engine_story_battle_round(),
      turnSide: engine._cc_engine_story_battle_turn_side(),
      width,
      height,
      live,
    };
  });
  assert.equal(s01Entry.ready, 1);
  assert.equal(s01Entry.unsupported, -1);
  assert.equal(s01Entry.sceneMode, 3);
  assert.equal(s01Entry.pmapId, 1);
  assert.equal(s01Entry.width, s01Link.width);
  assert.equal(s01Entry.height, s01Link.height);
  assert.ok(s01Entry.round >= 1);
  assert.equal(s01Entry.turnSide, 0);
  assert.ok(
    s01Entry.live.some((actor) => actor.affiliation === 1),
    JSON.stringify(s01Entry.live),
  );
  assert.ok(s01Entry.live.some((actor) => actor.affiliation === 2));

  const s01Victory = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let time = window.__caocaoStoryTestTime;
    const removed = [];
    for (let slot = 0x23; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2 ||
          engine._cc_engine_story_battle_actor_affiliation(slot) !== 2) continue;
      if (engine._cc_engine_story_battle_test_begin_removal(slot, 0, 0) !== 1) {
        throw new Error(`S_01 could not begin removal for hostile slot ${slot}`);
      }
      for (let step = 0; step < 3000 &&
           engine._cc_engine_story_battle_actor_status(slot) === 2; step += 1) {
        time += 50;
        engine._cc_engine_update(time);
      }
      if (engine._cc_engine_story_battle_actor_status(slot) !== 3) {
        throw new Error(`S_01 hostile slot ${slot} did not finish removal`);
      }
      removed.push(slot);
    }
    if (removed.length === 0) throw new Error('S_01 had no hostile actor to remove');

    for (let step = 0; step < 100000; step += 1) {
      const unsupported = engine._cc_engine_story_unsupported_opcode();
      if (unsupported >= 0 && unsupported !== 0xffff) {
        throw new Error(`S_01 victory unsupported opcode ${unsupported} at step ${step}`);
      }
      if (engine._cc_engine_queued_story_selector() >= 0) break;
      if (engine._cc_engine_story_choice_visible() === 1) {
        time += 15 * 50;
        engine._cc_engine_update(time);
        engine._cc_engine_set_pointer(220, 204);
        engine._cc_engine_pointer_down();
        engine._cc_engine_pointer_up();
      } else if (engine._cc_engine_story_party_selection_pending() === 1) {
        throw new Error('S_01 victory unexpectedly required party selection');
      } else if (engine._cc_engine_story_victory_reward_visible() === 1) {
        time += engine._cc_engine_story_victory_reward_duration_ms() + 100;
        engine._cc_engine_update(time);
      } else if (engine._cc_engine_story_ui_media_mode() >= 0) {
        engine._cc_engine_media_finished(
          engine._cc_engine_story_ui_media_mode() + 2,
          time,
        );
      } else if (engine._cc_engine_story_dialogue_visible() === 1) {
        engine._cc_engine_story_advance();
      }
      time += 50;
      engine._cc_engine_update(time);
      if (step === 99999) {
        throw new Error(JSON.stringify({
          unsupported: engine._cc_engine_story_unsupported_opcode(),
          dialogue: engine._cc_engine_story_dialogue_visible(),
          reward: engine._cc_engine_story_victory_reward_visible(),
          media: engine._cc_engine_story_ui_media_mode(),
          queued: engine._cc_engine_queued_story_selector(),
          sceneMode: engine._cc_engine_story_scene_mode(),
        }));
      }
    }
    window.__caocaoStoryTestTime = time;
    return {
      removed,
      rewardSerial: engine._cc_engine_story_victory_reward_serial(),
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.ok(s01Victory.removed.length > 0);
  assert.ok(s01Victory.rewardSerial > 0);
  assert.equal(s01Victory.selector, 4);
  assert.equal(s01Victory.asset, 'R_02.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'R_02.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 4;
  }, null, { timeout: 15000 });

  const r02Transition = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let time = window.__caocaoStoryTestTime;
    for (let step = 0; step < 100000; step += 1) {
      const unsupported = engine._cc_engine_story_unsupported_opcode();
      if (unsupported >= 0 && unsupported !== 0xffff) {
        throw new Error(`R_02 unsupported opcode ${unsupported} at step ${step}`);
      }
      if (engine._cc_engine_queued_story_selector() >= 0) break;
      if (engine._cc_engine_story_choice_visible() === 1) {
        time += 15 * 50;
        engine._cc_engine_update(time);
        engine._cc_engine_set_pointer(220, 204);
        engine._cc_engine_pointer_down();
        engine._cc_engine_pointer_up();
      } else if (engine._cc_engine_story_ui_media_mode() >= 0) {
        engine._cc_engine_media_finished(
          engine._cc_engine_story_ui_media_mode() + 2,
          time,
        );
      } else if (engine._cc_engine_story_dialogue_visible() === 1) {
        engine._cc_engine_story_advance();
      }
      time += 50;
      engine._cc_engine_update(time);
      if (step === 99999) {
        throw new Error(JSON.stringify({
          unsupported: engine._cc_engine_story_unsupported_opcode(),
          dialogue: engine._cc_engine_story_dialogue_visible(),
          choice: engine._cc_engine_story_choice_visible(),
          media: engine._cc_engine_story_ui_media_mode(),
          queued: engine._cc_engine_queued_story_selector(),
        }));
      }
    }
    window.__caocaoStoryTestTime = time;
    return {
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.equal(r02Transition.selector, 5);
  assert.equal(r02Transition.asset, 'S_02.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_02.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 5 &&
      engine._cc_engine_story_pmap_resource() === 2 &&
      scene.battleMapId === 2 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 15000 });
  const s02Entry = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let time = window.__caocaoStoryTestTime;

    const confirmParty = () => {
      const required = engine._cc_engine_story_party_selection_required();
      const candidateCount = engine._cc_engine_story_party_candidate_count();
      for (let index = 0;
           index < candidateCount &&
           engine._cc_engine_story_party_selected_count() < required;
           index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      const limit = engine._cc_engine_story_party_selection_limit();
      for (let index = 0;
           index < candidateCount &&
           engine._cc_engine_story_party_confirm_enabled() === 0 &&
           engine._cc_engine_story_party_selected_count() < limit;
           index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      if (engine._cc_engine_story_party_confirm_enabled() !== 1 ||
          engine._cc_engine_story_party_confirm() !== 1) {
        throw new Error('S_02 party selection could not be confirmed');
      }
    };

    for (let step = 0; step < 200000; step += 1) {
      const unsupported = engine._cc_engine_story_unsupported_opcode();
      if (unsupported >= 0 && unsupported !== 0xffff) {
        throw new Error(`S_02 unsupported opcode ${unsupported} at step ${step}`);
      }
      if (engine._cc_engine_story_player_command_ready() === 1) {
        window.__caocaoStoryTestTime = time;
        break;
      }
      if (engine._cc_engine_story_choice_visible() === 1) {
        time += 15 * 50;
        engine._cc_engine_update(time);
        engine._cc_engine_set_pointer(220, 204);
        engine._cc_engine_pointer_down();
        engine._cc_engine_pointer_up();
      } else if (engine._cc_engine_story_party_selection_pending() === 1) {
        confirmParty();
      } else if (engine._cc_engine_story_ui_media_mode() >= 0) {
        engine._cc_engine_media_finished(
          engine._cc_engine_story_ui_media_mode() + 2,
          time,
        );
      } else if (engine._cc_engine_story_dialogue_visible() === 1) {
        engine._cc_engine_story_advance();
      }
      time += 50;
      engine._cc_engine_update(time);
      if (step === 199999) {
        throw new Error(JSON.stringify({
          unsupported: engine._cc_engine_story_unsupported_opcode(),
          dialogue: engine._cc_engine_story_dialogue_visible(),
          choice: engine._cc_engine_story_choice_visible(),
          party: engine._cc_engine_story_party_selection_pending(),
          ready: engine._cc_engine_story_player_command_ready(),
          media: engine._cc_engine_story_ui_media_mode(),
          sceneMode: engine._cc_engine_story_scene_mode(),
          round: engine._cc_engine_story_battle_round(),
          phase: engine._cc_engine_story_battle_phase(),
        }));
      }
    }

    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const occupied = new Map();
    const live = [];
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      if (x < 0 || y < 0 || x >= width || y >= height) {
        throw new Error(`S_02 live actor ${slot} is outside the map at ${x},${y}`);
      }
      const cell = `${x},${y}`;
      if (occupied.has(cell)) {
        throw new Error(
          `S_02 live actors ${occupied.get(cell)} and ${slot} overlap at ${cell}`,
        );
      }
      occupied.set(cell, slot);
      if (engine._cc_engine_story_battle_occupancy(y * width + x) !== slot) {
        throw new Error(`S_02 occupancy mismatch for live actor ${slot} at ${cell}`);
      }
      live.push({
        slot,
        x,
        y,
        unit: engine._cc_engine_story_battle_actor_unit(slot),
        affiliation: engine._cc_engine_story_battle_actor_affiliation(slot),
      });
    }
    return {
      ready: engine._cc_engine_story_player_command_ready(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
      sceneMode: engine._cc_engine_story_scene_mode(),
      pmapId: engine._cc_engine_story_pmap_resource(),
      round: engine._cc_engine_story_battle_round(),
      turnSide: engine._cc_engine_story_battle_turn_side(),
      width,
      height,
      live,
    };
  });
  assert.equal(s02Entry.ready, 1);
  assert.equal(s02Entry.unsupported, -1);
  assert.equal(s02Entry.sceneMode, 3);
  assert.equal(s02Entry.pmapId, 2);
  assert.equal(s02Entry.width, s02Link.width);
  assert.equal(s02Entry.height, s02Link.height);
  assert.equal(s02Entry.turnSide, 0);
  assert.ok(s02Entry.round >= 1);
  assert.ok(s02Entry.live.some((actor) => actor.affiliation === 1));
  assert.ok(s02Entry.live.some((actor) => actor.affiliation === 2));

  const s02Victory = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const removed = window.__caocaoRemoveHostiles('S_02');
    window.__caocaoDriveStory('queue', 'S_02 victory');
    return {
      removed,
      rewardSerial: engine._cc_engine_story_victory_reward_serial(),
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.ok(s02Victory.removed.length > 0);
  assert.ok(s02Victory.rewardSerial > 0);
  assert.equal(s02Victory.selector, 6);
  assert.equal(s02Victory.asset, 'R_03.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'R_03.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 6;
  }, null, { timeout: 15000 });

  const r03Transition = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    window.__caocaoDriveStory('queue', 'R_03');
    return {
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.equal(r03Transition.selector, 7);
  assert.equal(r03Transition.asset, 'S_03.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_03.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 7 &&
      engine._cc_engine_story_pmap_resource() === 3 &&
      scene.battleMapId === 3 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 15000 });

  const s03Entry = await page.evaluate(() => {
    window.__caocaoDriveStory('player', 'S_03');
    return window.__caocaoBattleState('S_03');
  });
  assert.equal(s03Entry.ready, 1);
  assert.equal(s03Entry.unsupported, -1);
  assert.equal(s03Entry.sceneMode, 3);
  assert.equal(s03Entry.pmapId, 3);
  assert.equal(s03Entry.width, s03Link.width);
  assert.equal(s03Entry.height, s03Link.height);
  assert.equal(s03Entry.turnSide, 0);
  assert.ok(s03Entry.round >= 1);
  assert.ok(s03Entry.live.some((actor) =>
    actor.slot === 0 &&
    actor.unit === 0 &&
    actor.affiliation === 0 &&
    actor.x === 0 &&
    actor.y === 6));
  assert.ok(s03Entry.live.some((actor) => actor.affiliation === 2));

  const s03Victory = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    // Direct actor removal bypasses the native event path that persists these
    // chapter flags. Supply the exact S_03 victory-branch state as a fixture;
    // the production resolver still evaluates opcode 66 and flag group 5.
    window.__caocaoSetFlag(100, 1);
    window.__caocaoSetFlag(101, 1);
    const removed = window.__caocaoRemoveHostiles('S_03');
    window.__caocaoDriveStory('queue', 'S_03 victory');
    return {
      removed,
      rewardSerial: engine._cc_engine_story_victory_reward_serial(),
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.ok(s03Victory.removed.length > 0);
  assert.ok(s03Victory.rewardSerial > 0);
  assert.equal(s03Victory.selector, 8);
  assert.equal(s03Victory.asset, 'R_04.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'R_04.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 8;
  }, null, { timeout: 15000 });

  const r04Transition = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    window.__caocaoDriveStory('queue', 'R_04');
    return {
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.equal(r04Transition.selector, 9);
  assert.equal(r04Transition.asset, 'S_04.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_04.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 9 &&
      engine._cc_engine_story_pmap_resource() === 4 &&
      scene.battleMapId === 4 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 15000 });

  const s04Entry = await page.evaluate(() => {
    window.__caocaoDriveStory('player', 'S_04');
    return window.__caocaoBattleState('S_04');
  });
  assert.equal(s04Entry.ready, 1);
  assert.equal(s04Entry.unsupported, -1);
  assert.equal(s04Entry.sceneMode, 3);
  assert.equal(s04Entry.pmapId, 4);
  assert.equal(s04Entry.width, s04Link.width);
  assert.equal(s04Entry.height, s04Link.height);
  assert.equal(s04Entry.turnSide, 0);
  assert.ok(s04Entry.round >= 1);
  assert.ok(s04Entry.live.some((actor) => actor.affiliation < 2));
  assert.ok(s04Entry.live.some((actor) => actor.affiliation === 2));

  const s04Victory = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const removed = window.__caocaoRemoveHostiles('S_04');
    window.__caocaoDriveStory('queue', 'S_04 victory');
    return {
      removed,
      rewardSerial: engine._cc_engine_story_victory_reward_serial(),
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.ok(s04Victory.removed.length > 0);
  assert.ok(s04Victory.rewardSerial > 0);
  assert.equal(s04Victory.selector, 10);
  assert.equal(s04Victory.asset, 'R_05.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'R_05.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 10;
  }, null, { timeout: 15000 });

  const r05Transition = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    window.__caocaoDriveStory('queue', 'R_05');
    return {
      selector: engine._cc_engine_queued_story_selector(),
      asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
    };
  });
  assert.equal(r05Transition.selector, 11);
  assert.equal(r05Transition.asset, 'S_05.EEX');

  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    const { engine, scene } = window.caocaoWebTarget;
    return canvas.dataset.storyAsset === 'S_05.eex' &&
      engine._cc_engine_queued_story_selector() === -1 &&
      engine._cc_engine_story_selector() === 11 &&
      engine._cc_engine_story_pmap_resource() === 5 &&
      scene.battleMapId === 5 &&
      canvas.dataset.battleMapReady === '1';
  }, null, { timeout: 15000 });

  const s05Entry = await page.evaluate(() => {
    window.__caocaoDriveStory('player', 'S_05');
    return window.__caocaoBattleState('S_05');
  });
  assert.equal(s05Entry.ready, 1);
  assert.equal(s05Entry.unsupported, -1);
  assert.equal(s05Entry.sceneMode, 3);
  assert.equal(s05Entry.pmapId, 5);
  assert.equal(s05Entry.width, s05Link.width);
  assert.equal(s05Entry.height, s05Link.height);
  assert.equal(s05Entry.turnSide, 0);
  assert.ok(s05Entry.round >= 1);
  assert.ok(s05Entry.live.some((actor) => actor.affiliation < 2));
  assert.ok(s05Entry.live.some((actor) => actor.affiliation === 2));

  for (let nextScenario = 6; nextScenario <= 57; nextScenario += 1) {
    const currentScenario = nextScenario - 1;
    const currentLabel = `S_${String(currentScenario).padStart(2, '0')}`;
    const nextLabel = `S_${String(nextScenario).padStart(2, '0')}`;
    const rAsset = `R_${String(nextScenario).padStart(2, '0')}.EEX`;
    const sAsset = `${nextLabel}.EEX`;
    const rSelector = nextScenario * 2;
    const sSelector = rSelector + 1;
    const sLink = scenarioLinks.find(
      (entry) => entry.script === `${nextLabel}.eex`,
    );
    assert.ok(sLink, `${nextLabel} scenario link is missing`);
    if (process.env.CAOCAO_STORY_PROGRESS === '1') {
      console.log(`campaign check: ${nextLabel}`);
    }

    const pendingTransition = await page.evaluate(() => {
      const canvas = document.querySelector('#game-window');
      const { engine } = window.caocaoWebTarget;
      return {
        selector: engine._cc_engine_queued_story_selector(),
        asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
        storySelector: engine._cc_engine_story_selector(),
        storyAsset: canvas.dataset.storyAsset,
      };
    });
    if (pendingTransition.selector >= 0) {
      assert.equal(pendingTransition.selector, rSelector);
      assert.equal(pendingTransition.asset, rAsset);
    } else if (pendingTransition.storySelector !== rSelector ||
               pendingTransition.storyAsset?.toLowerCase() !== rAsset.toLowerCase()) {
      const victory = await page.evaluate(({
        currentScenario, currentLabel, rAsset, rSelector,
      }) => {
        const { engine } = window.caocaoWebTarget;
        if ([5, 21, 24].includes(currentScenario)) {
          window.__caocaoSetFlag(100, 1);
          window.__caocaoSetFlag(101, 1);
        } else if (currentScenario === 29) {
          window.__caocaoSetFlag(30, 1);
        }
        const removed = window.__caocaoRemoveHostiles(currentLabel);
        window.__caocaoDriveStory('queue', `${currentLabel} victory`);
        return {
          removed,
          selector: engine._cc_engine_queued_story_selector(),
          asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
          expectedSelector: rSelector,
          expectedAsset: rAsset,
        };
      }, { currentScenario, currentLabel, rAsset, rSelector });
      assert.ok(victory.removed.length > 0);
      assert.equal(victory.selector, victory.expectedSelector);
      assert.equal(victory.asset, victory.expectedAsset);
    }

    try {
      await page.waitForFunction(({ rAsset, rSelector }) => {
        const canvas = document.querySelector('#game-window');
        const { engine } = window.caocaoWebTarget;
        return canvas.dataset.storyAsset?.toLowerCase() === rAsset.toLowerCase() &&
          engine._cc_engine_queued_story_selector() === -1 &&
          engine._cc_engine_story_selector() === rSelector;
      }, { rAsset, rSelector }, { timeout: 15000 });
    } catch (error) {
      const state = await page.evaluate(() => {
        const canvas = document.querySelector('#game-window');
        const { engine } = window.caocaoWebTarget;
        return {
          asset: canvas.dataset.storyAsset,
          queueError: canvas.dataset.storyQueueError,
          selector: engine._cc_engine_story_selector(),
          queued: engine._cc_engine_queued_story_selector(),
          unsupported: engine._cc_engine_story_unsupported_opcode(),
        };
      });
      throw new Error(`${rAsset} did not load: ${JSON.stringify(state)}`, {
        cause: error,
      });
    }

    const storyTransition = await page.evaluate(({ sAsset, sSelector }) => {
      const { engine } = window.caocaoWebTarget;
      window.__caocaoDriveStory('queue', sAsset);
      return {
        selector: engine._cc_engine_queued_story_selector(),
        asset: engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
        expectedSelector: sSelector,
        expectedAsset: sAsset,
      };
    }, { sAsset, sSelector });
    assert.equal(storyTransition.selector, storyTransition.expectedSelector);
    assert.equal(storyTransition.asset, storyTransition.expectedAsset);

    await page.waitForFunction(({ sAsset, sSelector, nextScenario }) => {
      const canvas = document.querySelector('#game-window');
      const { engine, scene } = window.caocaoWebTarget;
      return canvas.dataset.storyAsset?.toLowerCase() === sAsset.toLowerCase() &&
        engine._cc_engine_queued_story_selector() === -1 &&
        engine._cc_engine_story_selector() === sSelector &&
        engine._cc_engine_story_pmap_resource() === nextScenario &&
        scene.battleMapId === nextScenario &&
        canvas.dataset.battleMapReady === '1';
    }, { sAsset, sSelector, nextScenario }, { timeout: 15000 });

    const entry = await page.evaluate(({ nextLabel }) => {
      window.__caocaoDriveStory('player', nextLabel);
      return window.__caocaoBattleState(nextLabel);
    }, { nextLabel });
    assert.equal(entry.unsupported, -1);
    assert.equal(entry.sceneMode, 3);
    assert.equal(entry.pmapId, nextScenario);
    assert.equal(entry.width, sLink.width);
    assert.equal(entry.height, sLink.height);
    assert.equal(entry.turnSide, 0);
    assert.ok(entry.round >= 1);
    const playerControlled = entry.live.some((actor) => actor.affiliation < 2);
    const hostilePresent = entry.live.some((actor) => actor.affiliation >= 2);
    if (entry.ready === 1 && hostilePresent) {
      assert.ok(
        playerControlled,
        `${nextLabel} has no player-side actor: ${JSON.stringify(entry.live)}`,
      );
    } else {
      // Several authored scenarios hand directly to the following R/S record
      // before revealing their battle actors. Match that native queue behavior
      // instead of requiring every S record to be an immediately playable map.
      assert.equal(entry.queued, sSelector + 1);
      assert.equal(entry.queuedAsset, `R_${String(nextScenario + 1).padStart(2, '0')}.EEX`);
      assert.ok(
        playerControlled,
        `${nextLabel} direct transition has no player-side actor: ${JSON.stringify(entry)}`,
      );
    }
  }

  const battleEntryEvents = await page.evaluate(() => window.__battleEntryEvents);
  for (let mapId = 0; mapId <= 57; mapId += 1) {
    const selector = mapId === 0 ? 1 : mapId * 2 + 1;
    const active = battleEntryEvents.find((event) =>
      event.selector === selector &&
      event.active === '1' &&
      event.title === '1');
    assert.ok(active, `missing battle-entry overlay for story selector ${selector}`);
    assert.deepEqual(
      {
        pmapId: active.pmapId,
        width: active.width,
        height: active.height,
        error: active.error,
      },
      { pmapId: mapId, width: 640, height: 440, error: undefined },
    );
    assert.ok(battleEntryEvents.some((event) =>
      event.selector === selector &&
      event.active === undefined &&
      event.title === undefined));
  }

  const expectedStoryRequests = ['r_00.eex', 's_00.eex'];
  for (let scenario = 1; scenario <= 57; scenario += 1) {
    const suffix = String(scenario).padStart(2, '0');
    expectedStoryRequests.push(`r_${suffix}.eex`, `s_${suffix}.eex`);
  }
  assert.deepEqual(storyRequests, expectedStoryRequests);
  assert.deepEqual(pageErrors, []);
  console.log(
    'PASS: browser switched S_00 through S_57 across all queued R/S handoffs ' +
    'with persistent party state and intact battle occupancy',
  );
} finally {
  await browser.close();
}
