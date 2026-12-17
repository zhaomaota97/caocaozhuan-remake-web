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
const bytes = story(Buffer.concat([u16(90), u16(0)]));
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
assert.equal(engine._cc_engine_story_battle_opening_active(), 1);
assert.equal(engine._cc_engine_story_battle_opening_elapsed_ms(), 0);
assert.equal(engine._cc_engine_story_battle_opening_duration_ms(), 1000);
assert.equal(engine._cc_engine_story_battle_opening_text_size(), 8);
assert.deepEqual(
  Buffer.from(engine.HEAPU8.slice(
    engine._cc_engine_story_battle_opening_text(),
    engine._cc_engine_story_battle_opening_text() + 8,
  )),
  Buffer.from([0xbf, 0xaa, 0xca, 0xbc, 0xd7, 0xf7, 0xd5, 0xbd]),
);

engine._cc_engine_update(3500);
assert.equal(engine._cc_engine_story_battle_opening_active(), 1);
assert.ok(engine._cc_engine_story_battle_opening_elapsed_ms() > 0);
assert.ok(engine._cc_engine_story_battle_opening_elapsed_ms() < 1000);
engine._cc_engine_update(4500);
assert.equal(engine._cc_engine_story_battle_opening_active(), 0);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

console.log('PASS: native opcode 90 battlefield-opening presentation');
