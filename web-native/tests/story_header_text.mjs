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
const stringOpcode = (opcode, bytes) => Buffer.concat([
  u16(opcode), u16(5), Buffer.from(bytes), Buffer.from([0]),
]);

const engine = await createEngineModule();
const title = [0x81, 0x40, 0x0a, 0x26, 0x81, 0x41];
const locationSource = [0x81, 0x42, 0x0a, 0x26, 0x81, 0x43];
const bytes = story(Buffer.concat([
  stringOpcode(24, title),
  stringOpcode(23, locationSource),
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
const menuX = engine._cc_engine_menu_button_x(0) + 1;
const menuY = engine._cc_engine_menu_button_y(0) + 1;
engine._cc_engine_set_pointer(menuX, menuY);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();

assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

// 0x413B07 copies the left-header text directly into DAT_004A1128.
assert.equal(engine._cc_engine_story_header_title_active(), 1);
assert.deepEqual(
  Buffer.from(engine.HEAPU8.slice(
    engine._cc_engine_story_header_title(),
    engine._cc_engine_story_header_title() +
      engine._cc_engine_story_header_title_size(),
  )),
  Buffer.from(title),
);

// 0x413AB4 runs 0x4179A5, whose 0A 26 pair terminates the right-header copy.
assert.equal(engine._cc_engine_story_header_location_active(), 1);
assert.deepEqual(
  Buffer.from(engine.HEAPU8.slice(
    engine._cc_engine_story_header_location(),
    engine._cc_engine_story_header_location() +
      engine._cc_engine_story_header_location_size(),
  )),
  Buffer.from([0x81, 0x42]),
);

assert.equal(engine._cc_engine_story_save_state(), 1);
const statePointer = engine._cc_engine_story_save_state_data();
const state = engine.HEAPU8.slice(
  statePointer,
  statePointer + engine._cc_engine_story_save_state_size(),
);
assert.equal(
  engine._cc_engine_story_load_state(statePointer, state.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
assert.equal(engine._cc_engine_story_header_title_active(), 1);
assert.equal(engine._cc_engine_story_header_title_size(), title.length);
assert.equal(engine._cc_engine_story_header_location_active(), 1);
assert.equal(engine._cc_engine_story_header_location_size(), 2);

console.log('PASS: native story header opcodes 23/24 and save state');
