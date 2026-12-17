import assert from 'node:assert/strict';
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
const story = (body) => Buffer.concat([
  Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
  u32(14),
  u16(1),
  branch(body),
]);

const engine = await createEngineModule();
const bytes = story(Buffer.concat([
  u16(86), u16(0x47), u16(0xab),
  u16(87), u16(0x22), u16(0xcd),
  u16(0),
]));
const pointer = engine._malloc(bytes.length);
engine.HEAPU8.set(bytes, pointer);
assert.equal(
  engine._cc_engine_story_load(pointer, bytes.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(pointer);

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
assert.equal(engine._cc_engine_story_config_byte(0x11), 0xab);
assert.equal(engine._cc_engine_story_config_byte(0x04), 0xcd);
assert.equal(engine._cc_engine_story_test_execute_runtime_option_40(0x1234), 1);
assert.equal(engine._cc_engine_story_test_execute_scene_mode_15(2), 1);
assert.equal(engine._cc_engine_story_scenario_runtime_option_203c(), 0x1234);
assert.equal(engine._cc_engine_story_svcmn_e5s_byte(2), 1);

assert.equal(engine._cc_engine_story_save_state(), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
const statePointer = engine._cc_engine_story_save_state_data();
const state = engine.HEAPU8.slice(
  statePointer,
  statePointer + engine._cc_engine_story_save_state_size(),
);
assert.equal(engine._cc_engine_story_test_execute_runtime_option_40(0), 1);
assert.equal(engine._cc_engine_story_test_execute_scene_mode_15(0), 1);
assert.equal(engine._cc_engine_story_load_state(statePointer, state.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
assert.equal(engine._cc_engine_story_config_byte(0x11), 0xab);
assert.equal(engine._cc_engine_story_config_byte(0x04), 0xcd);
assert.equal(engine._cc_engine_story_scenario_runtime_option_203c(), 0x1234);
assert.equal(engine._cc_engine_story_svcmn_e5s_byte(0), 0);
assert.equal(engine._cc_engine_story_svcmn_e5s_byte(2), 1);

console.log('PASS: native story config opcodes 86/87');
