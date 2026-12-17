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
const itemGrant = (item, quantity, parameter = 0xffff, target = 0xffff) =>
  Buffer.concat([
    u16(61),
    u16(0x17), u16(item),
    u16(0x49), u16(quantity),
    u16(0x26), u16(parameter),
    u16(0x02), u16(target),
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

const nativeAveragePartyLevel = () => {
  const levels = [];
  for (let record = 0; record < 0x1a; ++record) {
    if (engine._cc_engine_story_character_byte(record, 0x2a) !== 0) continue;
    levels.push(engine._cc_engine_story_character_byte(record, 0x2c) & 0xff);
  }
  let temporary = 0;
  for (let pass = 0; pass < levels.length; ++pass) {
    for (let index = 0; index + 1 < levels.length; ++index) {
      if (levels[index] >= levels[index + 1]) continue;
      temporary = levels[index];
      levels[index] = levels[index + 1];
      levels[index + 1] = temporary;
    }
  }
  let total = temporary;
  for (let index = 0; index < levels.length && index < 0x0f; ++index) {
    total += levels[index];
  }
  return levels.length === 0 ? 1 : Math.max(1, Math.floor(total / levels.length)) & 0xff;
};
const defaultDualQuantity = Math.min(9, (nativeAveragePartyLevel() >> 2) + 1);

const bytes = story(Buffer.concat([
  itemGrant(0, 2),
  itemGrant(25, 12),
  itemGrant(59, 4),
  itemGrant(87, 0xffff),
  itemGrant(21, 0xffff),
  itemGrant(0xffff, 1),
  u16(0),
]));
const storyPointer = engine._malloc(bytes.length);
engine.HEAPU8.set(bytes, storyPointer);
assert.equal(
  engine._cc_engine_story_load(storyPointer, bytes.length),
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
assert.equal(engine._cc_engine_story_inventory_item_id(0), 0);
assert.equal(engine._cc_engine_story_inventory_item_value(0), 2);
assert.equal(engine._cc_engine_story_inventory_item_remaining(0), 0);
assert.equal(engine._cc_engine_story_inventory_item_id(1), 25);
assert.equal(engine._cc_engine_story_inventory_item_value(1), 9);
assert.equal(engine._cc_engine_story_inventory_item_remaining(1), 0xff);
assert.equal(engine._cc_engine_story_inventory_item_id(2), 59);
assert.equal(engine._cc_engine_story_inventory_item_value(2), 0xff);
assert.equal(engine._cc_engine_story_inventory_item_remaining(2), 0xff);
assert.equal(engine._cc_engine_story_inventory_item_id(3), 21);
assert.equal(engine._cc_engine_story_inventory_item_value(3), defaultDualQuantity);
assert.equal(
  engine._cc_engine_story_inventory_item_remaining(3),
  defaultDualQuantity >= 9 ? 0xff : 0,
);
assert.equal(engine._cc_engine_story_inventory_item_id(4), 0xff);
assert.equal(engine._cc_engine_story_consumable_stock(87), 1);
assert.equal(engine._cc_engine_story_item_discovered(24), 1);
assert.equal(engine._cc_engine_story_item_discovered(28), 1);

assert.equal(engine._cc_engine_story_save_state(), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
const statePointer = engine._cc_engine_story_save_state_data();
const state = engine.HEAPU8.slice(
  statePointer,
  statePointer + engine._cc_engine_story_save_state_size(),
);
assert.equal(engine._cc_engine_story_load_state(statePointer, state.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
assert.equal(engine._cc_engine_story_inventory_item_id(1), 25);
assert.equal(engine._cc_engine_story_inventory_item_value(1), 9);
assert.equal(engine._cc_engine_story_consumable_stock(87), 1);
assert.equal(engine._cc_engine_story_item_discovered(28), 1);

console.log('PASS: native opcode 61 item-grant inventory semantics');
