import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import createEngineModule from '../dist/caocao_core.js';

const u16 = (value) => {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
};
const u32 = (value) => {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes;
};
const branch = (body) => {
  const payload = Buffer.concat([u16(0), u16(body.length), body]);
  return Buffer.concat([u16(payload.length), payload]);
};
const story = (body) => {
  const segment = Buffer.concat([u16(1), branch(body)]);
  return Buffer.concat([
    Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
    u32(14),
    segment,
  ]);
};

const engine = await createEngineModule();
const gbk = new TextDecoder('gbk');
const activateTopMenuCommand = (root, command) => {
  engine._cc_engine_key_down(0x79);
  for (let index = 0; index < root; index += 1) {
    engine._cc_engine_key_down(0x27);
  }
  const itemCount = engine._cc_engine_top_menu_item_count(root);
  let found = false;
  for (let attempt = 0; attempt < itemCount; attempt += 1) {
    const hovered = engine._cc_engine_top_menu_hovered_item();
    if (engine._cc_engine_top_menu_item_command(root, hovered) === command &&
        engine._cc_engine_top_menu_item_state(root, hovered) === 0) {
      found = true;
      break;
    }
    engine._cc_engine_key_down(0x28);
  }
  assert.equal(found, true, `top-menu command ${command} must be enabled`);
  engine._cc_engine_key_down(0x0d);
};
const loadBlob = async (name, loader) => {
  const bytes = await readFile(
    new URL(`../public/assets/native-scene/${name}`, import.meta.url),
  );
  const pointer = engine._malloc(bytes.length);
  engine.HEAPU8.set(bytes, pointer);
  assert.equal(loader(pointer, bytes.length), 1,
    engine.UTF8ToString(engine._cc_engine_story_error()));
  engine._free(pointer);
  return bytes;
};
await loadBlob('battle-data.bin', (pointer, size) =>
  engine._cc_engine_story_load_battle_data(pointer, size));
await loadBlob('combat-data.bin', (pointer, size) =>
  engine._cc_engine_story_load_combat_data(pointer, size));
const terrain = await readFile(
  new URL('../public/assets/native-scene/S_00-terrain.bin', import.meta.url),
);
const terrainWidth = terrain[0] | (terrain[1] << 8);
const terrainHeight = terrain[2] | (terrain[3] << 8);
const terrainPointer = engine._malloc(terrainWidth * terrainHeight);
engine.HEAPU8.set(terrain.subarray(4), terrainPointer);
assert.equal(engine._cc_engine_story_load_battle_terrain(
  terrainPointer,
  terrainWidth * terrainHeight,
  terrainWidth,
  terrainHeight,
), 1);
engine._free(terrainPointer);

const emptyStory = story(Buffer.from(u16(0)));
const emptyPointer = engine._malloc(emptyStory.length);
engine.HEAPU8.set(emptyStory, emptyPointer);
assert.equal(engine._cc_engine_story_load(emptyPointer, emptyStory.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(emptyPointer);

engine._cc_engine_reset(0);
engine._cc_engine_media_finished(0, 0);
engine._cc_engine_update(3000);
engine._cc_engine_media_finished(1, 3000);
const menuX = engine._cc_engine_menu_button_x(0) + 1;
const menuY = engine._cc_engine_menu_button_y(0) + 1;
engine._cc_engine_set_pointer(menuX, menuY);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();

let now = 3000;
for (let step = 0; step < 50 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
  now += 50;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_queued_story_selector(), 1);
assert.equal(engine.UTF8ToString(engine._cc_engine_queued_story_asset()), 'S_00.EEX');

const s00 = await readFile(
  new URL('../public/assets/native-scene/S_00.eex', import.meta.url),
);
const s00Pointer = engine._malloc(s00.length);
engine.HEAPU8.set(s00, s00Pointer);
assert.equal(engine._cc_engine_story_load_queued(s00Pointer, s00.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(s00Pointer);
await loadBlob('Sv00e.e5s', (pointer, size) =>
  engine._cc_engine_story_load_scenario_targets(pointer, size));
assert.equal(engine._cc_engine_story_battle_victory_target_active(), 0);
assert.equal(engine._cc_engine_story_battle_defeat_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_defeat_target_unit(), 0);

for (let step = 0; step < 30000 && engine._cc_engine_story_player_command_ready() === 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
}
assert.equal(engine._cc_engine_story_player_command_ready(), 1);
assert.equal(engine._cc_engine_story_battle_actor_unit(35), 146);
assert.equal(engine._cc_engine_story_battle_actor_unit(36), 147);

for (const slot of [35, 36]) {
  assert.equal(engine._cc_engine_story_battle_test_begin_removal(slot, 0, 0), 1);
  for (let step = 0; step < 2000 &&
       engine._cc_engine_story_battle_actor_status(slot) === 2; step += 1) {
    now += 50;
    engine._cc_engine_update(now);
  }
  assert.equal(engine._cc_engine_story_battle_actor_status(slot), 3);
}

for (let step = 0; step < 5000 &&
     engine._cc_engine_story_victory_reward_serial() === 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
}
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_player_command_ready(), 0);
assert.equal(engine._cc_engine_story_victory_reward_serial(), 1);
assert.equal(engine._cc_engine_story_victory_reward_money(), 800);
assert.equal(engine._cc_engine_story_victory_reward_visible(), 1);
assert.equal(engine._cc_engine_story_player_command_ready(), 0);
const rewardDuration = engine._cc_engine_story_victory_reward_duration_ms();
now += rewardDuration + 100;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_victory_reward_visible(), 0);
assert.equal(engine._cc_engine_story_selector(), 2);
assert.equal(engine._cc_engine_queued_story_selector(), 2);
assert.equal(engine.UTF8ToString(engine._cc_engine_queued_story_asset()), 'R_01.EEX');

const r01 = await readFile(
  new URL('../public/assets/native-scene/R_01.eex', import.meta.url),
);
const r01Pointer = engine._malloc(r01.length);
engine.HEAPU8.set(r01, r01Pointer);
assert.equal(engine._cc_engine_story_load_queued(r01Pointer, r01.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(r01Pointer);
assert.equal(engine._cc_engine_queued_story_selector(), -1);
assert.equal(engine._cc_engine_story_selector(), 2);
assert.equal(engine._cc_engine_story_loaded(), 1);
assert.equal(engine._cc_engine_story_started(), 1);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(
  engine.UTF8ToString(engine._cc_engine_active_video_asset()),
  'assets/video/Open.webm',
);
assert.equal(engine._cc_engine_active_video_width(), 320);
assert.equal(engine._cc_engine_active_video_height(), 240);

now += 50;
engine._cc_engine_media_finished(3, now);
engine._cc_engine_update(now);
assert.equal(engine.UTF8ToString(engine._cc_engine_active_video_asset()), '');
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_chapter_banner_active(), 1);
assert.equal(engine._cc_engine_story_chapter_banner_phase(), 0);
assert.equal(
  engine.UTF8ToString(engine._cc_engine_story_chapter_banner_label()),
  '序章',
);
assert.equal(
  gbk.decode(engine.HEAPU8.subarray(
    engine._cc_engine_story_chapter_banner_text(),
    engine._cc_engine_story_chapter_banner_text() +
      engine._cc_engine_story_chapter_banner_text_size(),
  )),
  '霸王诞生',
);

now += 500;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_chapter_banner_phase(), 1);

now += 900;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_chapter_banner_active(), 0);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_dialogue_visible(), 1);

for (let step = 0; step < 20000 &&
     engine._cc_engine_story_unsupported_opcode() < 0 &&
     engine._cc_engine_story_choice_visible() === 0 &&
     engine._cc_engine_queued_story_selector() < 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_queued_story_selector(), 3);

const s01 = await readFile(
  new URL('../public/assets/native-scene/S_01.eex', import.meta.url),
);
const s01Pointer = engine._malloc(s01.length);
engine.HEAPU8.set(s01, s01Pointer);
assert.equal(engine._cc_engine_story_load_queued(s01Pointer, s01.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(s01Pointer);
assert.equal(engine._cc_engine_story_pmap_resource(), 1);
await loadBlob('Sv01e.e5s', (pointer, size) =>
  engine._cc_engine_story_load_scenario_targets(pointer, size));
assert.equal(engine._cc_engine_story_battle_victory_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_victory_target_unit(), 67);
assert.equal(engine._cc_engine_story_battle_defeat_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_defeat_target_unit(), 0);

for (let step = 0; step < 50000 &&
     engine._cc_engine_story_unsupported_opcode() < 0 &&
     engine._cc_engine_story_battle_condition_visible() === 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_battle_condition_visible(), 1);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 1);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 1);
assert.equal(engine._cc_engine_story_battle_condition_row_role(0), 0);
assert.equal(engine._cc_engine_story_battle_condition_row_x(0), 0);
assert.equal(engine._cc_engine_story_battle_condition_row_y(0), 0x48);
assert.equal(engine._cc_engine_story_battle_condition_row_height(0), 0x40);
assert.equal(engine._cc_engine_story_battle_turn_limit(), 20);
assert.equal(
  gbk.decode(engine.HEAPU8.subarray(
    engine._cc_engine_story_battle_condition_row_text(0),
    engine._cc_engine_story_battle_condition_row_text(0) +
      engine._cc_engine_story_battle_condition_row_text_size(0),
  )),
  '胜利条件',
);

engine._cc_engine_update(now);
let conditionRemaining = engine._cc_engine_story_battle_condition_remaining_ms();
assert.ok(conditionRemaining > 0 && conditionRemaining <= 400);
now += conditionRemaining - 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 1);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 1);

now += 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 2);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 2);
assert.equal(engine._cc_engine_story_battle_condition_row_role(1), 1);
assert.equal(engine._cc_engine_story_battle_condition_row_x(1), 0);
assert.equal(engine._cc_engine_story_battle_condition_row_y(1), 0x98);
assert.equal(engine._cc_engine_story_battle_condition_row_height(1), 0x40);
assert.equal(
  gbk.decode(engine.HEAPU8.subarray(
    engine._cc_engine_story_battle_condition_row_text(1),
    engine._cc_engine_story_battle_condition_row_text(1) +
      engine._cc_engine_story_battle_condition_row_text_size(1),
  )),
  '  歼灭所有敌军！',
);

assert.equal(
  engine._cc_engine_story_save_state(),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
const conditionStatePointer = engine._cc_engine_story_save_state_data();
const conditionState = engine.HEAPU8.slice(
  conditionStatePointer,
  conditionStatePointer + engine._cc_engine_story_save_state_size(),
);
const conditionStateStorage = engine._malloc(conditionState.length);
engine.HEAPU8.set(conditionState, conditionStateStorage);
assert.equal(
  engine._cc_engine_story_load_state(
    conditionStateStorage,
    conditionState.length,
  ),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(conditionStateStorage);
assert.equal(engine._cc_engine_story_battle_condition_visible(), 1);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 2);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 2);
assert.equal(engine._cc_engine_story_battle_turn_limit(), 20);

conditionRemaining = engine._cc_engine_story_battle_condition_remaining_ms();
assert.equal(conditionRemaining, 400);
now += conditionRemaining - 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 2);
now += 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 3);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 3);
assert.equal(engine._cc_engine_story_battle_condition_row_role(2), 2);
assert.equal(engine._cc_engine_story_battle_condition_row_x(2), 0);
assert.equal(engine._cc_engine_story_battle_condition_row_y(2), 0x118);
assert.equal(engine._cc_engine_story_battle_condition_row_height(2), 0x40);
assert.equal(
  gbk.decode(engine.HEAPU8.subarray(
    engine._cc_engine_story_battle_condition_row_text(2),
    engine._cc_engine_story_battle_condition_row_text(2) +
      engine._cc_engine_story_battle_condition_row_text_size(2),
  )),
  '限制回合数 20',
);

conditionRemaining = engine._cc_engine_story_battle_condition_remaining_ms();
assert.equal(conditionRemaining, 400);
now += conditionRemaining - 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 3);
now += 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 4);
conditionRemaining = engine._cc_engine_story_battle_condition_remaining_ms();
assert.equal(conditionRemaining, 400);
now += conditionRemaining - 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_visible(), 1);
now += 1;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_battle_condition_visible(), 0);

// The objective text must survive a save made after the opening presentation
// closes, because the APPMENU command can reopen it later in the same battle.
assert.equal(
  engine._cc_engine_story_save_state(),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
const inactiveConditionPointer = engine._cc_engine_story_save_state_data();
const inactiveConditionSize = engine._cc_engine_story_save_state_size();
const inactiveConditionState = engine.HEAPU8.slice(
  inactiveConditionPointer,
  inactiveConditionPointer + inactiveConditionSize,
);
const inactiveConditionStorage = engine._malloc(inactiveConditionState.length);
engine.HEAPU8.set(inactiveConditionState, inactiveConditionStorage);
assert.equal(
  engine._cc_engine_story_load_state(
    inactiveConditionStorage,
    inactiveConditionSize,
  ),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(inactiveConditionStorage);
assert.equal(engine._cc_engine_story_battle_condition_visible(), 0);

for (let step = 0; step < 50000 &&
     engine._cc_engine_story_unsupported_opcode() < 0 &&
     engine._cc_engine_story_player_command_ready() === 0 &&
     engine._cc_engine_queued_story_selector() < 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.ok(
  engine._cc_engine_story_player_command_ready() !== 0 ||
    engine._cc_engine_queued_story_selector() >= 0,
  JSON.stringify({
    choiceVisible: engine._cc_engine_story_choice_visible(),
    conditionVisible: engine._cc_engine_story_battle_condition_visible(),
    complete: engine._cc_engine_story_complete(),
    sceneMode: engine._cc_engine_story_scene_mode(),
    battlePhase: engine._cc_engine_story_battle_phase(),
    outcome: engine._cc_engine_story_battle_outcome(),
    outcomeResolved: engine._cc_engine_story_battle_outcome_resolved(),
    dialogueVisible: engine._cc_engine_story_dialogue_visible(),
    textWait: engine._cc_engine_story_text_wait_active(),
    playerCommandReady: engine._cc_engine_story_player_command_ready(),
    queuedSelector: engine._cc_engine_queued_story_selector(),
  }),
);

// Once the battle controller is accepting player commands, APPMENU
// "victory conditions" reopens the same native state machine. It must not
// consume or advance the EEX script.
activateTopMenuCommand(2, 106);
assert.equal(engine._cc_engine_take_command(), 0);
assert.equal(engine._cc_engine_story_battle_condition_visible(), 1);
assert.equal(engine._cc_engine_story_battle_condition_phase(), 1);
assert.equal(engine._cc_engine_story_battle_condition_row_count(), 1);
for (let step = 0; step < 16 &&
     engine._cc_engine_story_battle_condition_visible() !== 0; step += 1) {
  now += 400;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_story_battle_condition_visible(), 0);
assert.equal(engine._cc_engine_story_player_command_ready(), 1);

const enemySlots = [];
for (let slot = 0x23; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
  if (engine._cc_engine_story_battle_actor_status(slot) === 2) {
    enemySlots.push(slot);
  }
}
assert.ok(enemySlots.length > 0, 'S_01 must expose live hostile actor rows');
for (const slot of enemySlots) {
  if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
  assert.equal(engine._cc_engine_story_battle_test_begin_removal(slot, 0, 0), 1);
  for (let step = 0; step < 3000 &&
       engine._cc_engine_story_battle_actor_status(slot) === 2; step += 1) {
    now += 50;
    engine._cc_engine_update(now);
  }
  assert.equal(engine._cc_engine_story_battle_actor_status(slot), 3);
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
}

for (let step = 0; step < 50000 &&
     engine._cc_engine_story_unsupported_opcode() < 0 &&
     engine._cc_engine_queued_story_selector() < 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(
  engine._cc_engine_queued_story_selector(), 4,
  JSON.stringify({
    conditionVisible: engine._cc_engine_story_battle_condition_visible(),
    complete: engine._cc_engine_story_complete(),
    sceneMode: engine._cc_engine_story_scene_mode(),
    battlePhase: engine._cc_engine_story_battle_phase(),
    outcome: engine._cc_engine_story_battle_outcome(),
    outcomeResolved: engine._cc_engine_story_battle_outcome_resolved(),
    victoryRewardVisible: engine._cc_engine_story_victory_reward_visible(),
    playerCommandReady: engine._cc_engine_story_player_command_ready(),
    dialogueVisible: engine._cc_engine_story_dialogue_visible(),
    choiceVisible: engine._cc_engine_story_choice_visible(),
    queuedSelector: engine._cc_engine_queued_story_selector(),
  }),
);
assert.equal(
  engine.UTF8ToString(engine._cc_engine_queued_story_asset()),
  'R_02.EEX',
);

console.log('PASS: S_00 and S_01 native victory targets, opcode 66 and R_02 handoff');
