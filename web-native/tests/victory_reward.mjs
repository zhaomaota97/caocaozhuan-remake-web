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
const rewardBody = Buffer.concat([
  u16(89),
  u16(4), u32(0),
  u16(23), u16(0),
  u16(73), u16(0),
  u16(23), u16(0xffff),
  u16(73), u16(0xffff),
  u16(23), u16(0xffff),
  u16(73), u16(0xffff),
  u16(38), u16(0),
  u16(0),
]);
const branch = (body) => {
  const payload = Buffer.concat([u16(0), u16(body.length), body]);
  return Buffer.concat([u16(payload.length), payload]);
};
const segment = Buffer.concat([u16(1), branch(rewardBody)]);
const story = Buffer.concat([
  Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
  u32(14),
  segment,
]);

const engine = await createEngineModule();
const battleData = await readFile(
  new URL('../public/assets/native-scene/battle-data.bin', import.meta.url),
);
const battlePointer = engine._malloc(battleData.length);
engine.HEAPU8.set(battleData, battlePointer);
assert.equal(
  engine._cc_engine_story_load_battle_data(battlePointer, battleData.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(battlePointer);
const storyPointer = engine._malloc(story.length);
engine.HEAPU8.set(story, storyPointer);
assert.equal(
  engine._cc_engine_story_load(storyPointer, story.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(storyPointer);

engine._cc_engine_reset(0);
const scenarioData = await readFile(
  new URL('../public/assets/native-scene/Sv01e.e5s', import.meta.url),
);
const scenarioPointer = engine._malloc(scenarioData.length);
engine.HEAPU8.set(scenarioData, scenarioPointer);
assert.equal(
  engine._cc_engine_story_load_scenario_targets(
    scenarioPointer, scenarioData.length,
  ),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(scenarioPointer);
engine._cc_engine_media_finished(0, 0);
engine._cc_engine_update(3000);
engine._cc_engine_media_finished(1, 3000);
const x = engine._cc_engine_menu_button_x(0) + 1;
const y = engine._cc_engine_menu_button_y(0) + 1;
engine._cc_engine_set_pointer(x, y);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();

assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_victory_reward_serial(), 1);
assert.equal(engine._cc_engine_story_victory_reward_money(), 800);
assert.equal(engine._cc_engine_story_money(), 800);
assert.equal(engine._cc_engine_story_victory_reward_item_id(0), 0);
assert.equal(engine._cc_engine_story_victory_reward_item_id(1), 0xff);
assert.equal(engine._cc_engine_story_victory_reward_visible(), 1);
assert.equal(engine._cc_engine_story_victory_reward_duration_ms(), 10360);
assert.equal(engine._cc_engine_story_victory_reward_elapsed_ms(), 0);
assert.equal(engine._cc_engine_story_player_command_ready(), 0);
assert.equal(engine._cc_engine_story_inventory_item_id(0), 0);
assert.equal(engine._cc_engine_story_inventory_item_value(0), 1);
assert.equal(engine._cc_engine_story_inventory_item_remaining(0), 0);
assert.equal(engine._cc_engine_story_item_definition_byte(0, 0x11), 0);
assert.equal(engine._cc_engine_story_item_definition_byte(0, 0x15), 10);

assert.equal(engine._cc_engine_story_save_state(), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
const statePointer = engine._cc_engine_story_save_state_data();
const state = engine.HEAPU8.slice(
  statePointer,
  statePointer + engine._cc_engine_story_save_state_size(),
);
assert.equal(engine._cc_engine_story_load_state(statePointer, state.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
assert.equal(engine._cc_engine_story_money(), 800);
assert.equal(engine._cc_engine_story_inventory_item_id(0), 0);
assert.equal(engine._cc_engine_story_victory_reward_serial(), 1);
assert.equal(engine._cc_engine_story_victory_reward_visible(), 1);
assert.equal(engine._cc_engine_story_battle_victory_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_victory_target_unit(), 67);
assert.equal(engine._cc_engine_story_battle_defeat_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_defeat_target_unit(), 0);

// The public v10 format is a useful compatibility boundary. v11/v12 append
// 2322 bytes for this fixture. v13 appends 13 bytes plus an optional path for
// each of the 128 map-effect slots plus three global wait fields; v14 appends
// the two-byte native 0x48B920 animation cursor for each map-effect slot; v15
// appends the live battle-state byte written by EEX opcodes 14/73; v16 appends
// the two native scenario target records read from E partition +0x3D04; v17
// appends the common word, interpreter row one and one-shot event latch; v18
// appends the portrait flag byte and v19 appends two story-header strings.
const legacyState = state.slice(
  0,
  state.length - (2322 + 128 * 15 + 3 + 1 + 6 + 2 + 4 + 1 + 1 + 10),
);
new DataView(legacyState.buffer, legacyState.byteOffset, legacyState.byteLength)
  .setUint16(4, 10, true);
const v10Pointer = engine._malloc(legacyState.length);
engine.HEAPU8.set(legacyState, v10Pointer);
assert.equal(engine._cc_engine_story_load_state(v10Pointer, legacyState.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(v10Pointer);
assert.equal(engine._cc_engine_story_money(), 800);
assert.equal(engine._cc_engine_story_inventory_item_id(0), 0);
assert.equal(engine._cc_engine_story_victory_reward_serial(), 1);
assert.equal(engine._cc_engine_story_battle_victory_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_victory_target_unit(), 67);
assert.equal(engine._cc_engine_story_battle_defeat_target_active(), 1);
assert.equal(engine._cc_engine_story_battle_defeat_target_unit(), 0);

console.log('PASS: native opcode 89 reward, scenario targets and legacy save round-trip');
