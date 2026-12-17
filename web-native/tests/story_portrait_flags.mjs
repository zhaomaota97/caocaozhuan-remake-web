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
const opcode32 = (value) => Buffer.concat([
  u16(32), u16(0x4a), u16(value),
]);

const engine = await createEngineModule();
const resolve = (identity, stored, phase, flags) => (
  engine._cc_engine_story_test_resolve_portrait(
    identity, stored, phase, flags,
  )
);

// 0x4075A7 exact identity and common +0x11 flag selection.
assert.equal(resolve(0, 900, 0, 0), 0);
assert.equal(resolve(0, 900, 0, 1), 1);
assert.equal(resolve(0, 900, 0, 2), 2);
assert.equal(resolve(0, 900, 0, 3), 3);
assert.equal(resolve(0, 900, 1, 0x21), 1);
assert.equal(resolve(0, 900, 1, 12), 0);
assert.equal(resolve(0, 900, 2, 0), 4);
assert.equal(resolve(0, 900, 2, 1), 5);
assert.equal(resolve(0, 900, 2, 2), 6);
assert.equal(resolve(0, 900, 2, 3), 7);
assert.equal(resolve(1, 20, 0, 4), 0xe0);
assert.equal(resolve(1, 20, 0, 0), 0xdf);
assert.equal(resolve(1, 20, 0, 0x80), 27);
assert.equal(resolve(0x23, 20, 0, 0x10), 0xd6);
assert.equal(resolve(0x23, 20, 0, 0), 27);
assert.equal(resolve(8, 20, 0, 0x20), 0xe2);
assert.equal(resolve(4, 20, 0, 0x40), 0xe3);
assert.equal(resolve(9, 20, 0, 0xff), 27);

// 0x416FD8: normal values merge into the low nibble; 0xFF clears bits 0-4.
const body = Buffer.concat([
  opcode32(0x12), opcode32(0xff), opcode32(0x83), u16(0),
]);
const bytes = story(body);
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
assert.equal(engine._cc_engine_story_portrait_flags(), 0x83);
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
assert.equal(engine._cc_engine_story_portrait_flags(), 0x83);
