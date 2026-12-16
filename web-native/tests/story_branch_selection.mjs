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
const setGaugeBody = (value) => Buffer.concat([
  u16(58), u16(40), u16(0), u16(52), u16(0), u16(4), u32(value), u16(0),
]);
const branch = (body) => {
  const payload = Buffer.concat([u16(0), u16(body.length), body]);
  return Buffer.concat([u16(payload.length), payload]);
};
const segment = Buffer.concat([u16(2), branch(setGaugeBody(10)), branch(setGaugeBody(20))]);
const story = Buffer.concat([
  Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
  u32(14),
  segment,
]);

const engine = await createEngineModule();
const pointer = engine._malloc(story.length);
engine.HEAPU8.set(story, pointer);
assert.equal(
  engine._cc_engine_story_load(pointer, story.length),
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
assert.equal(engine._cc_engine_story_gauge(), 20);
assert.equal(engine._cc_engine_story_complete(), 1);
console.log('PASS: EEX branch selection uses the last matching candidate');
