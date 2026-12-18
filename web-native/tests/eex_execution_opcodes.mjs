import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import createEngineModule from '../dist/caocao_core.js';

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

engine._cc_engine_story_set_battle_map(20, 20);
assert.equal(engine._cc_engine_story_eex_test_set_state(0, 0xffffffff, 0, 3), 1);

const place = (slot, unit, x, y, status, hp) => {
  assert.equal(
    engine._cc_engine_story_eex_test_place_actor(
      slot, unit, x, y, status, hp, 3,
    ),
    1,
    'place actor ' + slot,
  );
};
const actorByte = (slot, offset) =>
  engine._cc_engine_story_battle_test_actor_byte(slot, offset);

place(0, 146, 2, 2, 2, 10);
assert.equal(engine._cc_engine_story_battle_actor_visibility_state(0), 1);
assert.equal(engine._cc_engine_story_test_execute_unit_visibility_27(146, 0), 1);
assert.equal(engine._cc_engine_story_battle_actor_visibility_state(0), 0);
assert.equal(actorByte(0, 0x20), 0);
assert.equal(engine._cc_engine_story_test_execute_unit_visibility_27(146, 1), 1);
assert.equal(engine._cc_engine_story_battle_actor_visibility_state(0), 1);

assert.equal(engine._cc_engine_story_battle_turn_limit(), 0);
assert.equal(engine._cc_engine_story_test_execute_turn_limit_93(0, 1), 1);
assert.equal(engine._cc_engine_story_battle_turn_limit(), 0);
assert.equal(engine._cc_engine_story_test_execute_turn_limit_93(0, 5), 1);
assert.equal(engine._cc_engine_story_battle_turn_limit(), 5);
assert.equal(engine._cc_engine_story_test_execute_turn_limit_93(1, 3), 1);
assert.equal(engine._cc_engine_story_battle_turn_limit(), 8);
assert.equal(engine._cc_engine_story_test_execute_turn_limit_93(2, 20), 1);
assert.equal(engine._cc_engine_story_battle_turn_limit(), 8);

assert.equal(engine._cc_engine_story_test_execute_cursor_31(10, 8), 1);
assert.equal(engine._cc_engine_story_battle_camera_x(), 192);
assert.equal(engine._cc_engine_story_battle_camera_y(), 192);

assert.equal(engine._cc_engine_story_test_execute_character_byte_53(146, 0x5a), 1);
assert.equal(engine._cc_engine_story_character_byte(146, 0x02), 0x5a);

assert.equal(
  engine._cc_engine_story_test_execute_character_stat_56(146, 0, 0, 0x1234),
  1,
);
assert.equal(engine._cc_engine_story_character_byte(146, 0x15), 0xff);
assert.equal(
  engine._cc_engine_story_test_execute_character_stat_56(146, 0, 0, 10),
  1,
);
assert.equal(
  engine._cc_engine_story_test_execute_character_stat_56(146, 0, 1, 5),
  1,
);
assert.equal(engine._cc_engine_story_character_byte(146, 0x15), 15);
assert.equal(
  engine._cc_engine_story_test_execute_character_stat_56(146, 0, 2, 20),
  1,
);
assert.equal(engine._cc_engine_story_character_byte(146, 0x15), 0);
assert.equal(
  engine._cc_engine_story_test_execute_character_stat_56(
    146, 5, 0, 0xffffffff,
  ),
  1,
);
assert.equal(engine._cc_engine_story_character_byte(146, 0x1c), 0xf4);
assert.equal(engine._cc_engine_story_character_byte(146, 0x1d), 0x01);

assert.equal(engine._cc_engine_story_test_set_scenario_config_byte(7, 10), 1);
assert.equal(engine._cc_engine_story_eex_test_evaluate(55, 1, 5, 2), 1);
assert.equal(engine._cc_engine_story_eex_test_evaluate(55, 1, 6, 1), 1);
assert.equal(engine._cc_engine_story_test_set_scenario_config_byte(0x12, 77), 1);
assert.equal(engine._cc_engine_story_eex_test_evaluate(55, 2, 77, 2), 1);

const characterByte2a = engine._cc_engine_story_character_byte(146, 0x2a);
assert.equal(
  engine._cc_engine_story_eex_test_evaluate(60, 146, characterByte2a, 0),
  1,
);
assert.equal(
  engine._cc_engine_story_eex_test_evaluate(60, 146, characterByte2a, 1),
  0,
);
assert.equal(engine._cc_engine_story_eex_test_evaluate(60, 146, 0x100, 0), 0);
assert.equal(engine._cc_engine_story_eex_test_evaluate(94, 1, 2, 0, 0), 1);
assert.equal(engine._cc_engine_story_eex_test_evaluate(94, 2, 2, 0, 0), 0);
assert.equal(engine._cc_engine_story_eex_test_evaluate(94, 0x200, 1, 0, 0), 0);
assert.equal(
  engine._cc_engine_story_eex_test_evaluate(4, 0xffff, 0, 0, 0),
  1,
);

const classBefore = engine._cc_engine_story_character_byte(146, 0x2b);
const statusBeforeClass = engine._cc_engine_story_battle_actor_status(0);
const nextClass = (classBefore + 1) % 0x35;
assert.equal(
  engine._cc_engine_story_test_execute_character_class_82(146, nextClass),
  1,
);
assert.equal(engine._cc_engine_story_character_byte(146, 0x2b), nextClass);
assert.equal(engine._cc_engine_story_battle_actor_class(0), nextClass);
assert.equal(engine._cc_engine_story_battle_actor_status(0), statusBeforeClass);

const levelBefore = engine._cc_engine_story_character_byte(146, 0x2c);
const maxHpBeforeGrowth = engine._cc_engine_story_battle_actor_max_hp(0);
assert.equal(
  engine._cc_engine_story_battle_test_set_actor_hp(0, maxHpBeforeGrowth),
  1,
);
assert.equal(engine._cc_engine_story_test_execute_level_growth_57(146, 1), 1);
assert.equal(engine._cc_engine_story_character_byte(146, 0x2c), levelBefore + 1);
assert.equal(engine._cc_engine_story_battle_actor_level(0), levelBefore + 1);
assert.equal(
  engine._cc_engine_story_battle_actor_hp(0),
  engine._cc_engine_story_battle_actor_max_hp(0),
);

place(0, 146, 3, 3, 2, 0);
place(1, 147, 4, 4, 2, 1);
place(2, 148, 5, 5, 3, 0);
assert.equal(engine._cc_engine_story_test_execute_battle_cleanup_84(), 1);
assert.equal(engine._cc_engine_story_battle_actor_status(0), 3);
assert.equal(actorByte(0, 0x0c), 3);
assert.equal(engine._cc_engine_story_battle_actor_status(1), 2);
assert.equal(engine._cc_engine_story_battle_actor_status(2), 3);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

assert.equal(engine._cc_engine_story_test_execute_runtime_option_40(0x1234), 1);
assert.equal(engine._cc_engine_story_scenario_runtime_option_203c(), 0x1234);
assert.equal(engine._cc_engine_story_config_byte(0x36), 0);

assert.equal(engine._cc_engine_story_test_execute_tick_wait_30(), 1);
assert.equal(engine._cc_engine_story_tick_wait_active(), 1);
engine._cc_engine_story_test_update(1_000);
assert.equal(
  engine._cc_engine_story_tick_wait_active(),
  0,
  'status 2 yields one scheduler pass without a fixed 20 ms deadline',
);

assert.equal(engine._cc_engine_story_test_execute_fade_in_28(), 1);
assert.equal(engine._cc_engine_story_palette_fade_active(), 1);
assert.equal(engine._cc_engine_story_palette_brightness(), 0);
for (let tick = 1; tick <= 10; tick += 1) {
  engine._cc_engine_story_test_update(1_000 + tick);
  assert.equal(
    engine._cc_engine_story_palette_brightness(),
    tick * 10,
    `fade-in frame ${tick} must advance exactly once`,
  );
}
assert.equal(engine._cc_engine_story_palette_fade_active(), 0);

assert.equal(engine._cc_engine_story_test_execute_fade_out_29(), 1);
assert.equal(engine._cc_engine_story_palette_fade_active(), 1);
assert.equal(engine._cc_engine_story_palette_brightness(), 100);
for (let tick = 1; tick <= 10; tick += 1) {
  engine._cc_engine_story_test_update(2_000 + tick);
  assert.equal(
    engine._cc_engine_story_palette_brightness(),
    Math.max(0, 100 - tick * 10),
    `fade-out frame ${tick} must advance exactly once`,
  );
}
assert.equal(engine._cc_engine_story_palette_fade_active(), 0);

assert.equal(engine._cc_engine_story_test_execute_scene_mode_15(2), 1);
assert.equal(engine._cc_engine_story_svcmn_e5s_byte(2), 1);
assert.equal(engine._cc_engine_story_ui_media_mode(), 2);

assert.equal(engine._cc_engine_story_test_execute_control_12(), 1);
assert.equal(engine._cc_engine_story_script_status(), 8);

assert.equal(engine._cc_engine_story_test_execute_mode_nine_17(0x43), 1);
assert.equal(engine._cc_engine_story_script_status(), 9);
assert.equal(engine._cc_engine_story_config_byte(0x04), 0x43);

assert.equal(engine._cc_engine_story_test_execute_scene_refresh_16(), 1);
assert.equal(engine._cc_engine_story_script_status(), 16);
assert.equal(engine._cc_engine_story_battle_session_transition_serial(), 1);

console.log(
  'PASS: native EEX opcodes 4, 12, 15, 16, 17, 27, 31, 40, 53, 55, 56, 57, ' +
  '60, 82, 84, 93, 94 plus fade/tick scheduling',
);
