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

const legacyState = (() => {
  const view = new DataView(state.buffer, state.byteOffset, state.byteLength);
  const titleLength = view.getUint16(14, true);
  const battleNameLength = view.getUint16(16, true);
  const rawSizeOffset = 18 + titleLength + battleNameLength;
  const rawSize = view.getUint32(rawSizeOffset, true);
  let cursor = rawSizeOffset + 4 + rawSize;
  cursor += 7 + 4 + 5 * 4 + 4 + 512 * 4;
  const frameCount = view.getUint32(cursor, true);
  cursor += 4;
  const chunks = [state.subarray(0, cursor)];
  for (let index = 0; index < frameCount; index += 1) {
    chunks.push(state.subarray(cursor, cursor + 8));
    cursor += 10;
  }
  // v2 ends where the 756-byte v3/v4 inventory tail begins. v5 adds 105 bytes
  // for story portraits, v6 adds 17 bytes for story text, and v7 adds 15 bytes
  // for portrait dismissal, all of which must be omitted from this v2 fixture.
  chunks.push(state.subarray(cursor, state.length - 893));
  const output = Buffer.concat(chunks);
  output.writeUInt16LE(2, 4);
  return output;
})();
const v2Pointer = engine._malloc(legacyState.length);
engine.HEAPU8.set(legacyState, v2Pointer);
assert.equal(engine._cc_engine_story_load_state(v2Pointer, legacyState.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(v2Pointer);
assert.equal(engine._cc_engine_story_money(), 0);
assert.equal(engine._cc_engine_story_inventory_item_id(0), 0xff);

console.log('PASS: native opcode 89 victory reward state and legacy save round-trip');
