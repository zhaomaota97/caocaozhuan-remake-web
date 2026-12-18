import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import createEngineModule from '../dist/caocao_core.js';

const engine = await createEngineModule();
const asset = (name) => new URL(`../public/assets/native-scene/${name}`, import.meta.url);

async function loadBlob(url, loader) {
  const bytes = await readFile(url);
  const pointer = engine._malloc(bytes.length);
  try {
    engine.HEAPU8.set(bytes, pointer);
    const result = loader(pointer, bytes.length);
    if (result !== 1) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
  } finally {
    engine._free(pointer);
  }
}

function place(slot, unit, x, y) {
  assert.equal(
    engine._cc_engine_story_eex_test_place_actor(slot, unit, x, y, 2, 100, 3),
    1,
  );
}

function strategyRows(slot) {
  const count = engine._cc_engine_unit_info_strategy_count(slot);
  return Array.from(
    {length: count},
    (_, index) => engine._cc_engine_unit_info_strategy_effect_id(slot, index),
  );
}

await loadBlob(asset('battle-data.bin'), engine._cc_engine_story_load_battle_data);
await loadBlob(
  asset('effect-learning.bin'),
  engine._cc_engine_story_load_effect_learning,
);

engine._cc_engine_story_set_battle_map(8, 8);
place(0, 0x100, 2, 3);
place(1, 0x101, 2, 2);
place(2, 0x102, 5, 5);
assert.equal(engine._cc_engine_story_battle_test_set_actor_class_level(0, 0, 10), 1);
assert.equal(engine._cc_engine_story_battle_test_set_actor_class_level(1, 24, 5), 1);
assert.equal(engine._cc_engine_story_battle_test_set_actor_class_level(2, 46, 99), 1);

// 0x465A40 without the strategy-imitation item only grants the selected unit's class table.
assert.deepEqual(strategyRows(0), [10, 39, 63]);

// 0x407A09 accepts item 78 in the auxiliary slot. The cardinal neighbour's
// class-24 table is unioned, while the distant class-46 record is ignored.
assert.equal(
  engine._cc_engine_story_battle_test_set_actor_equipment(0, 2, 78),
  1,
);
assert.deepEqual(strategyRows(0), [0, 10, 15, 39, 61, 63]);
assert.equal(engine._cc_engine_unit_info_strategy_effect_id(0, 6), -1);

// 0x4783C1 passes 0x1C2 + unitId to 0x40BFE8 only below the native 0xAE
// lookup bound; larger records must not borrow another character's biography.
assert.equal(engine._cc_engine_unit_info_biography_message_id(0), -1);
place(3, 0x10, 6, 6);
assert.equal(engine._cc_engine_unit_info_biography_message_id(3), 0x1d2);
assert.equal(engine._cc_engine_unit_info_biography_message_id(-1), -1);

console.log('unit information strategy and history lookups match native rules');
