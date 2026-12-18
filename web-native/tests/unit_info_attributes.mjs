import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import createEngineModule from '../dist/caocao_core.js';

const engine = await createEngineModule();
const battleData = await readFile(
  new URL('../public/assets/native-scene/battle-data.bin', import.meta.url),
);
const battleDataPointer = engine._malloc(battleData.length);
try {
  engine.HEAPU8.set(battleData, battleDataPointer);
  assert.equal(
    engine._cc_engine_story_load_battle_data(battleDataPointer, battleData.length),
    1,
    engine.UTF8ToString(engine._cc_engine_story_error()),
  );
} finally {
  engine._free(battleDataPointer);
}
const character = 0xf1;
const item = 0x67;
const characterOffsets = [
  0x15, 0x16, 0x17, 0x18, 0x19,
  0x21, 0x23,
  0x2e, 0x2f, 0x30,
  0x31, 0x32, 0x33,
  0x34, 0x35, 0x36,
];
const savedCharacter = new Map(characterOffsets.map((offset) => [
  offset,
  engine._cc_engine_story_character_byte(character, offset),
]));
const savedItem = new Map(Array.from({ length: 8 }, (_, offset) => [
  offset,
  engine._cc_engine_story_battle_test_equipment_item_byte(item, offset),
]));

const setCharacter = (offset, value) => {
  assert.equal(
    engine._cc_engine_story_test_set_character_byte(character, offset, value),
    1,
  );
};
const setItem = (offset, value) => {
  assert.equal(
    engine._cc_engine_story_battle_test_set_equipment_item_byte(item, offset, value),
    1,
  );
};

try {
  for (const offset of [0x16, 0x17, 0x18, 0x19]) setCharacter(offset, 0);
  for (const offset of [
    0x31, 0x32, 0x33,
    0x34, 0x35, 0x36,
  ]) setCharacter(offset, 0xff);
  setCharacter(0x2e, item);
  setCharacter(0x2f, 3);

  // 0x407C0E reads the primary item value through 0x40C674 and then
  // adds the native secondary effect through 0x41DDB0. A level-three
  // weapon with base 20 and growth 2 therefore contributes 24 + 7.
  for (const [offset, value] of [
    [0, 0], [1, 1], [2, 0x18], [3, 7],
    [4, 20], [5, 0], [6, 2], [7, 0],
  ]) setItem(offset, value);
  setCharacter(0x15, 100);
  assert.equal(
    engine._cc_engine_story_character_gauge_max(character, 0),
    131,
    'gauge maximum must include native primary and secondary equipment values',
  );

  setCharacter(0x15, 255);
  setItem(4, 200);
  setItem(6, 0);
  assert.equal(
    engine._cc_engine_story_character_gauge_max(character, 0),
    400,
    '0x47FA89 clamps the displayed attribute to the native gauge cap',
  );
  assert.equal(engine._cc_engine_story_class_ability_gauge_type(39, 0), 4);
  assert.equal(
    engine._cc_engine_story_class_ability_gauge_max(character, 39, 0),
    400,
    '0x476B85 clamps the 120% class scaling at 400',
  );

  // 0x476B85 reads the class row's display mode and 0x43F54C scales the
  // character's current value by 70%, 100% or 120% before the 400 cap.
  setCharacter(0x15, 100);
  setItem(2, 0x18);
  setItem(3, 7);
  setItem(4, 20);
  setItem(6, 2);
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((attribute) =>
      engine._cc_engine_story_class_ability_gauge_type(3, attribute)),
    [2, 3, 4, 2, 2],
  );
  assert.equal(
    engine._cc_engine_story_class_ability_gauge_max(character, 3, 0),
    91,
  );
  setCharacter(0x16, 100);
  assert.equal(
    engine._cc_engine_story_class_ability_gauge_max(character, 3, 1),
    100,
    'growth type three keeps the native 100% multiplier',
  );
  setCharacter(0x17, 100);
  assert.equal(
    engine._cc_engine_story_class_ability_gauge_max(character, 3, 2),
    120,
    'growth type four applies the native 120% multiplier',
  );
  assert.equal(
    engine._cc_engine_story_class_ability_gauge_type(-1, 0),
    3,
  );
  assert.equal(
    engine._cc_engine_story_class_ability_gauge_max(character, -1, 0),
    0,
  );

  setCharacter(0x18, 255);
  setItem(2, 0x1b);
  setItem(3, 200);
  assert.equal(
    engine._cc_engine_story_character_gauge_max(character, 3),
    300,
    'agility uses the 300-point cap passed by 0x4071B9',
  );

  assert.equal(engine._cc_engine_story_character_gauge_max(-1, 0), -1);
  assert.equal(engine._cc_engine_story_character_gauge_max(0x200, 0), -1);
  assert.equal(engine._cc_engine_story_character_gauge_max(character, 5), -1);

  // 0x40709A doubles the signed character byte and returns the wrapped char.
  setCharacter(0x21, 0x40);
  setCharacter(0x23, 0xff);
  assert.equal(engine._cc_engine_story_character_attribute_rank(character, 0), 0x80);
  assert.equal(engine._cc_engine_story_character_attribute_rank(character, 2), 0xfe);
  assert.equal(engine._cc_engine_story_character_attribute_rank(-1, 0), -1);
  assert.equal(engine._cc_engine_story_character_attribute_rank(character, 5), -1);

  // 0x477B62 reads rank offsets 0,2,1,3,4 and equipment pairs 0..8.
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((attribute) =>
      engine._cc_engine_story_class_attribute_rank_byte(3, attribute)),
    [2, 3, 4, 2, 2],
  );
  assert.equal(engine._cc_engine_story_class_attribute_rank_byte(3, 5), -1);
  assert.equal(engine._cc_engine_story_class_movement(0), 6);
  assert.equal(engine._cc_engine_story_class_equipment_index(0, 0), 0);
  assert.equal(engine._cc_engine_story_class_equipment_index(0, 1), 7);
} finally {
  for (const [offset, value] of savedCharacter) setCharacter(offset, value);
  for (const [offset, value] of savedItem) setItem(offset, value);
}

console.log('unit information ranks and attribute maxima match native controllers');
