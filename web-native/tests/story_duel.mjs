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
const word = (tag, value) => Buffer.concat([u16(tag), u16(value)]);
const text = (tag, bytes) => Buffer.concat([
  u16(tag), Buffer.from(bytes), Buffer.from([0]),
]);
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
const bytes = story(Buffer.concat([
  u16(104), word(2, 1), word(2, 2),
  u16(96), word(38, 0), text(5, [0xb0, 0xb1]), word(76, 0),
  u16(98), word(38, 1),
  u16(99), word(38, 1), text(5, [0xb2]), word(38, 0),
  u16(100), word(38, 1), word(76, 7),
  u16(101), word(38, 1), word(77, 3), word(38, 0),
  u16(102), word(38, 1), word(78, 5), word(38, 0),
  u16(97),
  u16(95),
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
const start = 3000;
const openingTicks = 0x7d;
const flushTicks = 0x32;
const closeTicks = 0x1e;
const tickMs = 50;

assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_selected(), -1);
assert.equal(engine._cc_engine_story_duel_phase(), 1);
assert.equal(engine._cc_engine_story_duel_remaining_ms(), openingTicks * tickMs);
assert.equal(engine._cc_engine_story_duel_unit(0), 1);
assert.equal(engine._cc_engine_story_duel_unit(1), 2);

engine._cc_engine_update(start + openingTicks * tickMs - 1);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_selected(), -1);
assert.equal(engine._cc_engine_story_duel_phase(), 1);
assert.equal(engine._cc_engine_story_duel_remaining_ms(), 1);

const openedAt = start + openingTicks * tickMs;
engine._cc_engine_update(openedAt);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_selected(), 0);
assert.equal(engine._cc_engine_story_duel_phase(), 2);
assert.equal(engine._cc_engine_story_duel_pose(1), 0);
assert.equal(engine._cc_engine_story_duel_step(1), 0);
assert.equal(engine._cc_engine_story_duel_control(1), 0);
assert.equal(engine._cc_engine_story_duel_text_elapsed_ms(0), -1);
assert.equal(engine._cc_engine_story_duel_text_duration_ms(0), 1350);
assert.equal(engine._cc_engine_story_duel_text_visible_length(0), 0);
assert.equal(engine._cc_engine_story_duel_text_paragraph_start(0), 0);
assert.deepEqual(
  readBytes(
    engine,
    engine._cc_engine_story_duel_text(0),
    engine._cc_engine_story_duel_text_size(0),
  ),
  Buffer.from([0xb0, 0xb1]),
);
assert.deepEqual(
  readBytes(
    engine,
    engine._cc_engine_story_duel_text(1),
    engine._cc_engine_story_duel_text_size(1),
  ),
  Buffer.alloc(0),
);

const textRevealAt = openedAt + (0x10 + 5) * tickMs;
engine._cc_engine_update(textRevealAt - 1);
assert.equal(engine._cc_engine_story_duel_text_elapsed_ms(0), -1);
assert.equal(engine._cc_engine_story_duel_text_visible_length(0), 0);
engine._cc_engine_update(textRevealAt);
assert.equal(engine._cc_engine_story_duel_text_elapsed_ms(0), 0);
assert.equal(engine._cc_engine_story_duel_text_visible_length(0), 0);
engine._cc_engine_update(textRevealAt + tickMs);
assert.equal(engine._cc_engine_story_duel_text_visible_length(0), 2);

assert.equal(engine._cc_engine_story_save_state(), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
const statePointer = engine._cc_engine_story_save_state_data();
const state = engine.HEAPU8.slice(
  statePointer,
  statePointer + engine._cc_engine_story_save_state_size(),
);
assert.equal(engine._cc_engine_story_load_state(statePointer, state.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_selected(), 0);
assert.equal(engine._cc_engine_story_duel_phase(), 2);
assert.equal(engine._cc_engine_story_duel_text_duration_ms(0), 1350);
assert.equal(engine._cc_engine_story_duel_text_visible_length(0), 2);

const firstTextFinishedAt = openedAt + 1350;
engine._cc_engine_update(firstTextFinishedAt);
assert.equal(engine._cc_engine_story_duel_selected(), 1);
assert.equal(engine._cc_engine_story_duel_text_elapsed_ms(1), 0);
assert.equal(engine._cc_engine_story_duel_text_duration_ms(1), tickMs);
assert.equal(engine._cc_engine_story_duel_text_visible_length(1), 0);

const flushedAt = firstTextFinishedAt + tickMs;
engine._cc_engine_update(flushedAt);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_selected(), 1);
assert.equal(engine._cc_engine_story_duel_phase(), 2);
assert.equal(engine._cc_engine_story_duel_remaining_ms(), flushTicks * tickMs);
assert.equal(engine._cc_engine_story_duel_text_visible_length(1), 1);
assert.equal(engine._cc_engine_story_duel_pose(1), 3);
assert.equal(engine._cc_engine_story_duel_step(1), 7);
assert.equal(engine._cc_engine_story_duel_control(1), 5);

const closingAt = flushedAt + flushTicks * tickMs;
engine._cc_engine_update(closingAt - 1);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_phase(), 2);
engine._cc_engine_update(closingAt);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_phase(), 3);
assert.equal(engine._cc_engine_story_duel_remaining_ms(), closeTicks * tickMs);

engine._cc_engine_update(closingAt + closeTicks * tickMs - 1);
assert.equal(engine._cc_engine_story_duel_active(), 1);
assert.equal(engine._cc_engine_story_duel_phase(), 3);
assert.equal(engine._cc_engine_story_duel_remaining_ms(), 1);
engine._cc_engine_update(closingAt + closeTicks * tickMs);
assert.equal(engine._cc_engine_story_duel_active(), 0);
assert.equal(engine._cc_engine_story_duel_phase(), 0);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

console.log('PASS: native duel opcodes 104/95-102 timing, state and save round-trip');
