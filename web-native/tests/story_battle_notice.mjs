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
const stringArgument = (tag, bytes) => Buffer.concat([
  u16(tag), Buffer.from(bytes), Buffer.from([0]),
]);
const word = (tag, value) => Buffer.concat([u16(tag), u16(value)]);
const readBytes = (engine, pointer, size) =>
  Buffer.from(engine.HEAPU8.slice(pointer, pointer + size));
const startNewGame = (engine) => {
  engine._cc_engine_reset(0);
  engine._cc_engine_media_finished(0, 0);
  engine._cc_engine_update(3000);
  engine._cc_engine_media_finished(1, 3000);
  engine._cc_engine_set_pointer(
    engine._cc_engine_menu_button_x(0) + 1,
    engine._cc_engine_menu_button_y(0) + 1,
  );
  engine._cc_engine_pointer_down();
  engine._cc_engine_pointer_up();
};

const engine = await createEngineModule();
// 0x4179A5 copies two-byte legacy text and terminates at 0A 26.
const noticeSource = [0xbf, 0xaa, 0xca, 0xbc, 0x0a, 0x26, 0x41];
const title = [0x81, 0x40, 0x0a, 0x26, 0x81, 0x41];
const bytes = story(Buffer.concat([
  u16(105), stringArgument(5, noticeSource),
  u16(24), stringArgument(5, title),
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

startNewGame(engine);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_battle_notice_active(), 1);
assert.equal(engine._cc_engine_story_battle_notice_elapsed_ms(), 0);
assert.deepEqual(
  readBytes(
    engine,
    engine._cc_engine_story_battle_notice_text(),
    engine._cc_engine_story_battle_notice_text_size(),
  ),
  Buffer.from([0xbf, 0xaa, 0xca, 0xbc]),
);
assert.equal(engine._cc_engine_story_header_title_active(), 0);

engine._cc_engine_update(3499);
assert.equal(engine._cc_engine_story_battle_notice_active(), 1);
assert.equal(engine._cc_engine_story_battle_notice_elapsed_ms(), 499);
assert.equal(engine._cc_engine_story_save_state(), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
const statePointer = engine._cc_engine_story_save_state_data();
const state = engine.HEAPU8.slice(
  statePointer,
  statePointer + engine._cc_engine_story_save_state_size(),
);
assert.equal(engine._cc_engine_story_load_state(statePointer, state.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
assert.equal(engine._cc_engine_story_battle_notice_active(), 1);
assert.equal(engine._cc_engine_story_battle_notice_elapsed_ms(), 499);

engine._cc_engine_update(3500);
assert.equal(engine._cc_engine_story_battle_notice_active(), 0);
assert.equal(engine._cc_engine_story_battle_notice_elapsed_ms(), 0);
assert.equal(engine._cc_engine_story_header_title_active(), 1);
assert.deepEqual(
  readBytes(
    engine,
    engine._cc_engine_story_header_title(),
    engine._cc_engine_story_header_title_size(),
  ),
  Buffer.from(title),
);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

console.log('PASS: native opcode 105 notice timing, text normalization and continuation');
