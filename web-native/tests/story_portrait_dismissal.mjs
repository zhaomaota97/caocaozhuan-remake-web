import assert from "node:assert/strict";
import createEngineModule from "../dist/caocao_core.js";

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

const unitId = 0x2a;
const portraitBody = Buffer.concat([
  u16(41), u16(2), u16(unitId), u16(4), u32(20), u16(4), u32(30),
  u16(43), u16(2), u16(unitId),
  u16(0),
]);
const bytes = story(portraitBody);

const engine = await createEngineModule();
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
assert.equal(engine._cc_engine_story_portrait_actor_active(0), 1);
assert.equal(engine._cc_engine_story_portrait_actor_unit(0), unitId);
assert.equal(engine._cc_engine_story_portrait_actor_x(0), 20);
assert.equal(engine._cc_engine_story_portrait_actor_y(0), 30 + 0x28);
assert.equal(engine._cc_engine_story_portrait_dismissal_active(), 1);
assert.equal(engine._cc_engine_story_portrait_dismissal_slot(), 0);
assert.equal(engine._cc_engine_story_portrait_dismissal_frame(), 0);
assert.equal(engine._cc_engine_story_complete(), 0);

let now = 3000;
for (let frame = 1; frame < 0x10; frame += 1) {
  now += 20;
  engine._cc_engine_update(now);
  assert.equal(engine._cc_engine_story_portrait_dismissal_active(), 1);
  assert.equal(engine._cc_engine_story_portrait_dismissal_frame(), frame);
  assert.equal(engine._cc_engine_story_portrait_actor_active(0), 1);
  assert.equal(engine._cc_engine_story_complete(), 0);
}

assert.equal(
  engine._cc_engine_story_save_state(),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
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
assert.equal(engine._cc_engine_story_portrait_dismissal_active(), 1);
assert.equal(engine._cc_engine_story_portrait_dismissal_frame(), 0x0f);

now += 20;
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_story_portrait_dismissal_active(), 0);
assert.equal(engine._cc_engine_story_portrait_actor_active(0), 0);
assert.equal(engine._cc_engine_story_complete(), 1);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

console.log("PASS: native opcode 43 story portrait dismissal and save round-trip");
