import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(() => {
    window.__caocaoNextFrame = null;
    window.__caocaoTestNow = performance.now();
    window.requestAnimationFrame = (callback) => {
      window.__caocaoNextFrame = callback;
      return 1;
    };
  });
  await page.waitForTimeout(50);

  const boundary = await page.evaluate(async (bytes) => {
    const { engine } = window.caocaoWebTarget;
    let time = performance.now();
    engine._cc_engine_media_finished(0, time);
    engine._cc_engine_update(time + 3100);
    engine._cc_engine_media_finished(1, time);
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();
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
    for (let step = 0; step < 60000; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
      if (
        engine._cc_engine_story_dialogue_visible() === 0 &&
        engine._cc_engine_story_player_command_ready() === 1
      ) break;
    }
    return {
      sceneMode: engine._cc_engine_story_scene_mode(),
      aiActive: engine._cc_engine_story_battle_ai_active(),
      ready: engine._cc_engine_story_player_command_ready(),
      opening: engine._cc_engine_story_scenario_opening_active(),
      openingStage: engine._cc_engine_story_scenario_opening_stage(),
    };
  }, [...s00]);
  assert.deepEqual(
    [boundary.sceneMode, boundary.aiActive, boundary.ready, boundary.opening, boundary.openingStage],
    [3, 0, 1, 0, 7],
  );

  await page.evaluate(() => {
    window.__caocaoStepFrame = (delta) => {
      const callback = window.__caocaoNextFrame;
      if (!callback) throw new Error('captured browser frame is missing');
      window.__caocaoNextFrame = null;
      window.__caocaoTestNow += delta;
      callback(window.__caocaoTestNow);
    };
    window.__caocaoStepFrame(16);
  });
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.battleEntryTitle === '1',
  );
  const entry = await page.evaluate(() => {
    const { scene } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const width = scene.battleEntryTitle?.width;
    const height = scene.battleEntryTitle?.height;
    window.__caocaoStepFrame(1000);
    const held = canvas.dataset.battleEntryTransition === '1';
    window.__caocaoStepFrame(1200);
    const cleared = canvas.dataset.battleEntryTransition !== '1';
    return {
      held,
      cleared,
      width,
      height,
    };
  });
  assert.deepEqual(entry, { held: true, cleared: true, width: 640, height: 440 });

  const phase = await page.evaluate(() => {
    const { engine, scene } = window.caocaoWebTarget;
    const frame = (delta) => {
      window.__caocaoStepFrame(delta);
    };
    const transition = () => scene.battlePhaseTransition;
    const spread = () => {
      const value = transition();
      if (!value || value.revealed.size === 0) return null;
      const columns = [...value.revealed];
      return [Math.min(...columns), Math.max(...columns), columns.length];
    };
    const drain = (limit = 100) => {
      for (let index = 0; index < limit && transition(); index += 1) frame(100);
      return transition() === null;
    };

    frame(16);
    if (engine._cc_engine_story_battle_test_begin_friendly_turn() !== 1) {
      throw new Error('unable to begin the friendly phase fixture');
    }
    frame(16);
    frame(16);
    const friendlyFirst = spread();
    for (let index = 1; index < 13; index += 1) frame(16);
    const friendlyRevealed = transition() && {
      spread: spread(),
      showPhaseText: transition().showPhaseText,
      showTurnText: transition().showTurnText,
      side: transition().side,
      phaseTextSize: transition().phaseTextSize,
      clientHeight: transition().clientHeight,
    };
    frame(16);
    const friendlyTurnText = transition() && {
      showPhaseText: transition().showPhaseText,
      showTurnText: transition().showTurnText,
    };
    frame(16);
    frame(16);
    const friendlyClearing = transition()?.clearing === true;
    for (let index = 0; index < 13; index += 1) frame(16);
    const friendlyEnded = transition() === null;

    for (let index = 0; index < 10000 && engine._cc_engine_story_battle_ai_active(); index += 1) {
      frame(50);
    }
    const friendlyAiEnded = engine._cc_engine_story_battle_ai_active() === 0;
    drain();

    if (engine._cc_engine_story_battle_test_begin_enemy_turn() !== 1) {
      throw new Error('unable to begin the enemy phase fixture');
    }
    frame(16);
    frame(16);
    const enemyFirst = spread();
    const aiSlotBeforeHold = engine._cc_engine_story_battle_ai_slot();
    for (let index = 1; index < 13; index += 1) frame(16);
    const cameraBeforeWheel = [
      engine._cc_engine_story_battle_camera_x(),
      engine._cc_engine_story_battle_camera_y(),
    ];
    document.querySelector('#game-window').dispatchEvent(new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 480,
    }));
    frame(16);
    const cameraAfterWheel = [
      engine._cc_engine_story_battle_camera_x(),
      engine._cc_engine_story_battle_camera_y(),
    ];
    const aiSlotAfterHold = engine._cc_engine_story_battle_ai_slot();
    const enemyRevealed = transition() && {
      spread: spread(),
      showPhaseText: transition().showPhaseText,
      side: transition().side,
    };
    frame(16);
    const enemyClearing = transition()?.clearing === true;
    for (let index = 0; index < 13; index += 1) frame(16);
    const enemyEnded = transition() === null;

    return {
      friendlyFirst,
      friendlyRevealed,
      friendlyTurnText,
      friendlyClearing,
      friendlyEnded,
      friendlyAiEnded,
      enemyFirst,
      enemyRevealed,
      enemyClearing,
      enemyEnded,
      aiSlotBeforeHold,
      aiSlotAfterHold,
      cameraBeforeWheel,
      cameraAfterWheel,
      clientHeight: engine._cc_engine_client_height(),
    };
  });

  assert.deepEqual(phase.friendlyFirst, [0, 0, 1]);
  const {
    clientHeight: friendlyRevealedClientHeight,
    ...friendlyRevealedGeometry
  } = phase.friendlyRevealed;
  assert.deepEqual(friendlyRevealedGeometry, {
    spread: [0, 12, 13],
    showPhaseText: true,
    showTurnText: false,
    side: 0,
    phaseTextSize: 64,
  });
  assert.equal(friendlyRevealedClientHeight, phase.clientHeight);
  assert.deepEqual(phase.friendlyTurnText, { showPhaseText: true, showTurnText: true });
  assert.equal(phase.friendlyClearing, true);
  assert.equal(phase.friendlyEnded, true);
  assert.equal(phase.friendlyAiEnded, true);
  assert.deepEqual(phase.enemyFirst, [12, 12, 1]);
  assert.deepEqual(phase.enemyRevealed, {
    spread: [0, 12, 13],
    showPhaseText: true,
    side: 1,
  });
  assert.equal(phase.enemyClearing, true);
  assert.equal(phase.enemyEnded, true);
  assert.equal(phase.aiSlotBeforeHold, -1);
  assert.equal(phase.aiSlotAfterHold, -1);
  assert.deepEqual(phase.cameraBeforeWheel, phase.cameraAfterWheel);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native directional battle phase transitions and input isolation');
} finally {
  await browser.close();
}
