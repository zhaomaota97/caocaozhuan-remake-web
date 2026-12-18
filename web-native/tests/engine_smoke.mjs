import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();
const keyboardSelectTopMenuCommand = (root, command) => {
  let found = false;
  for (let attempt = 0; attempt < engine._cc_engine_top_menu_item_count(root); attempt += 1) {
    const hovered = engine._cc_engine_top_menu_hovered_item();
    if (engine._cc_engine_top_menu_item_command(root, hovered) === command &&
        engine._cc_engine_top_menu_item_state(root, hovered) === 0) {
      found = true;
      break;
    }
    engine._cc_engine_key_down(0x28);
  }
  assert.equal(found, true, `keyboard navigation must reach top-menu command ${command}`);
};
const pmapBytes = await readFile(
  new URL("../public/assets/native-scene/Pmap_0030.bin", import.meta.url),
);
const pmapPointer = engine._malloc(pmapBytes.length);
engine.HEAPU8.set(pmapBytes, pmapPointer);
assert.equal(
  engine._cc_engine_story_load_pmap(pmapPointer, pmapBytes.length),
  1,
  "native PMAP 30 must be resident before the R_00 object paths run",
);
engine._free(pmapPointer);
const effectEngine = engine;
assert.equal(effectEngine._cc_engine_story_scene_mode(), 0);
assert.equal(effectEngine._cc_engine_story_map_effect_count(), 0x80);
assert.equal(
  effectEngine._cc_engine_story_battle_test_execute_map_scene_48(
    0x20, 5, 6, 2, 0x13,
  ),
  1,
);
const mapEffectSlot = Array.from(
  { length: effectEngine._cc_engine_story_map_effect_count() },
  (_, index) => index,
).find((index) => effectEngine._cc_engine_story_map_effect_active(index) === 1);
assert.notEqual(mapEffectSlot, undefined);
assert.deepEqual(
  [
    effectEngine._cc_engine_story_map_effect_identity(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_x(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_y(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_facing(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_subtype(mapEffectSlot),
  ],
  [0x1020, 5, 6, 2, 0],
  'opcode 48 creates the native effect object and normalizes its subtype',
);
assert.equal(
  effectEngine._cc_engine_story_battle_test_execute_map_scene_48(
    0x20, 8, 9, 3, 1,
  ),
  1,
  '0x80 duplicate identity is a successful native result',
);
assert.equal(
  effectEngine._cc_engine_story_battle_test_execute_map_scene_48(
    0x21, 5, 6, 2, 1,
  ),
  1,
);
const singleFrameEffect = Array.from(
  { length: effectEngine._cc_engine_story_map_effect_count() },
  (_, index) => index,
).find(
  (index) => effectEngine._cc_engine_story_map_effect_active(index) === 1 &&
    effectEngine._cc_engine_story_map_effect_identity(index) === 0x1021,
);
assert.equal(
  effectEngine._cc_engine_story_map_effect_frame(singleFrameEffect),
  3,
  'effect subtype 1 initializes from the native 0x48B920 frame table',
);
assert.equal(
  effectEngine._cc_engine_story_test_execute_map_scene_52(0x20, 3),
  1,
);
assert.deepEqual(
  [
    effectEngine._cc_engine_story_map_effect_active(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_x(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_y(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_subtype(mapEffectSlot),
    effectEngine._cc_engine_story_map_effect_frame(mapEffectSlot),
  ],
  [1, 5, 6, 3, 5],
  'opcode 52 resets an existing map object and replaces its native subtype',
);
assert.equal(
  effectEngine._cc_engine_story_test_execute_map_scene_52(0x20, 0xffff),
  1,
);
assert.equal(effectEngine._cc_engine_story_map_effect_subtype(mapEffectSlot), 3);
assert.equal(
  effectEngine._cc_engine_story_test_execute_map_scene_52(0x22, 0),
  1,
  'opcode 52 ignores a missing identity without surfacing an interpreter error',
);
assert.equal(effectEngine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(
  effectEngine._cc_engine_story_battle_test_execute_effect_49(
    0, 0x20, 0, 0, 0, 0, 0,
  ),
  1,
);
assert.equal(effectEngine._cc_engine_story_map_effect_active(mapEffectSlot), 0);
assert.equal(effectEngine._cc_engine_story_map_effect_active(singleFrameEffect), 1);
assert.equal(effectEngine._cc_engine_story_test_execute_effect_reset_47(), 1);
assert.equal(effectEngine._cc_engine_story_map_effect_active(singleFrameEffect), 0);
assert.equal(effectEngine._cc_engine_story_map_effect_path_status(), -1);
assert.equal(effectEngine._cc_engine_story_unsupported_opcode(), -1);
effectEngine._cc_engine_reset(0);
const battleDataBytes = await readFile(
  new URL("../public/assets/native-scene/battle-data.bin", import.meta.url),
);
const battleDataPointer = engine._malloc(battleDataBytes.length);
engine.HEAPU8.set(battleDataBytes, battleDataPointer);
assert.equal(
  engine._cc_engine_story_load_battle_data(battleDataPointer, battleDataBytes.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(battleDataPointer);
const combatDataBytes = await readFile(
  new URL('../public/assets/native-scene/combat-data.bin', import.meta.url),
);
const combatDataPointer = engine._malloc(combatDataBytes.length);
engine.HEAPU8.set(combatDataBytes, combatDataPointer);
assert.equal(
  engine._cc_engine_story_load_combat_data(combatDataPointer, combatDataBytes.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(combatDataPointer);
const equipmentProbe = 0xf0;
const savedEquipment = [0x2e, 0x2f, 0x30].map((offset) =>
  engine._cc_engine_story_character_byte(equipmentProbe, offset));
assert.equal(engine._cc_engine_story_test_set_character_byte(
  equipmentProbe, 0x2e, 0x12), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(
  equipmentProbe, 0x2f, 2), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(
  equipmentProbe, 0x30, 0xff), 1);
assert.equal(engine._cc_engine_story_test_execute_character_equipment_62(
  equipmentProbe, 1, 0, 0xffff, 0, 0xffff), 1);
assert.deepEqual(
  [0x2e, 0x2f, 0x30].map((offset) =>
    engine._cc_engine_story_character_byte(equipmentProbe, offset)),
  [0xff, 0xff, 0xff],
  'opcode 62 item value 1 clears the requested native equipment slot',
);
for (const [index, offset] of [0x2e, 0x2f, 0x30].entries()) {
  assert.equal(engine._cc_engine_story_test_set_character_byte(
    equipmentProbe, offset, savedEquipment[index]), 1);
}
engine._cc_engine_story_set_battle_map(20, 20);
const battleTerrain = await readFile(
  new URL('../public/assets/native-scene/S_00-terrain.bin', import.meta.url),
);
const terrainWidth = battleTerrain[0] | (battleTerrain[1] << 8);
const terrainHeight = battleTerrain[2] | (battleTerrain[3] << 8);
const terrainLength = terrainWidth * terrainHeight;
const terrainPointer = engine._malloc(terrainLength);
engine.HEAPU8.set(battleTerrain.subarray(4), terrainPointer);
assert.equal(
  engine._cc_engine_story_load_battle_terrain(
    terrainPointer,
    terrainLength,
    terrainWidth,
    terrainHeight,
  ),
  1,
);
engine._free(terrainPointer);
const terrainRules = JSON.parse(await readFile(
  new URL('../../data/rules/terrain-movement.json', import.meta.url),
));
const storyBytes = await readFile(
  new URL("../public/assets/native-scene/R_00.eex", import.meta.url),
);
const storyPointer = engine._malloc(storyBytes.length);
engine.HEAPU8.set(storyBytes, storyPointer);
assert.equal(
  engine._cc_engine_story_load(storyPointer, storyBytes.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(storyPointer);
assert.equal(engine._cc_engine_story_loaded(), 1);
engine._cc_engine_reset(1000);

assert.equal(engine._cc_engine_stage(), 0, "PRESS.AVI owns the first stage");
assert.equal(engine._cc_engine_client_width(), 640);
assert.equal(engine._cc_engine_client_height(), 440);
assert.equal(engine._cc_engine_window_width(), 646);
assert.equal(engine._cc_engine_window_height(), 489);
assert.equal(engine._cc_engine_menu_count(), 4);
assert.equal(engine._cc_engine_top_menu_count(), 5);
assert.equal(engine._cc_engine_top_menu_root_state(0), 1,
  "startup 0x4759BC keeps APPMENU roots disabled");
assert.equal(engine._cc_engine_key_down(0x79), 0);

engine._cc_engine_media_finished(0, 2000);
assert.equal(engine._cc_engine_stage(), 1, "PRESS completion selects LOGO.E5[12]");
engine._cc_engine_update(4999);
assert.equal(engine._cc_engine_stage(), 1, "third-wave still holds for 3000 ms");
engine._cc_engine_update(5000);
assert.equal(engine._cc_engine_stage(), 2, "LOGO.AVI follows the 3000 ms hold");

engine._cc_engine_media_finished(1, 6000);
const storyStartTime = 6000;
assert.equal(engine._cc_engine_stage(), 3, "LOGO completion opens the application menu");
assert.equal(engine._cc_engine_menu_visible(), 1);
assert.equal(engine._cc_engine_take_audio(), 1);
assert.equal(engine._cc_engine_audio_type(), 1);
assert.equal(engine._cc_engine_audio_id(), 18);
assert.equal(engine._cc_engine_audio_loop(), 1);
assert.equal(engine.UTF8ToString(engine._cc_engine_audio_asset()), "assets/audio/bgm/18-AudioTrack 18.mp3");

const firstX = engine._cc_engine_menu_button_x(0) + 1;
const firstY = engine._cc_engine_menu_button_y(0) + 1;
engine._cc_engine_set_pointer(firstX, firstY);
assert.equal(engine._cc_engine_hovered_menu(), 0);
engine._cc_engine_pointer_down();
assert.equal(engine._cc_engine_pressed_menu(), 0);
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_take_command(), 1027);
assert.equal(engine._cc_engine_stage(), 4);
assert.equal(engine._cc_engine_menu_visible(), 0);
assert.equal(engine._cc_engine_top_menu_root_state(0), 0);
assert.equal(engine._cc_engine_top_menu_root_state(1), 0);
assert.equal(engine._cc_engine_top_menu_root_state(2), 0);
assert.equal(engine._cc_engine_story_started(), 1);
assert.equal(engine._cc_engine_story_scene_ready(), 1);
assert.equal(engine._cc_engine_story_map_resource(), 70);
assert.equal(engine._cc_engine_story_palette_resource(), 70);
assert.equal(engine._cc_engine_story_pmap_resource(), 30);
assert.equal(engine._cc_engine_story_gauge(), 50);
assert.equal(engine._cc_engine_story_dialogue_visible(), 0);
assert.equal(engine._cc_engine_story_actor_count(), 0);
assert.equal(
  engine._cc_engine_story_palette_fade_active(),
  1,
  'opcode 28 starts the native palette transaction before map effects continue',
);
assert.equal(engine._cc_engine_story_palette_brightness(), 0);
for (let tick = 1; tick <= 10; tick += 1) {
  engine._cc_engine_update(storyStartTime + tick * 20);
  assert.equal(engine._cc_engine_story_palette_brightness(), tick * 10);
}
assert.equal(engine._cc_engine_story_palette_fade_active(), 0);
assert.deepEqual(
  [
    engine._cc_engine_story_map_effect_identity(0),
    engine._cc_engine_story_map_effect_x(0),
    engine._cc_engine_story_map_effect_y(0),
    engine._cc_engine_story_map_effect_screen_x(0),
    engine._cc_engine_story_map_effect_screen_y(0),
    engine._cc_engine_story_map_effect_frame(0),
  ],
  [4277, 40, 5, 592, -36, 0],
);
assert.equal(engine._cc_engine_story_save_state(), 1);
const storyMapMotionState = engine.HEAPU8.slice(
  engine._cc_engine_story_save_state_data(),
  engine._cc_engine_story_save_state_data() +
    engine._cc_engine_story_save_state_size(),
);
const storyMapMotionStatePointer = engine._malloc(storyMapMotionState.length);
engine.HEAPU8.set(storyMapMotionState, storyMapMotionStatePointer);
const storyMapMotionLoadResult = engine._cc_engine_story_load_state(
  storyMapMotionStatePointer,
  storyMapMotionState.length,
);
assert.equal(
  storyMapMotionLoadResult,
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(storyMapMotionStatePointer);
assert.deepEqual(
  [
    engine._cc_engine_story_map_effect_identity(0),
    engine._cc_engine_story_map_effect_x(0),
    engine._cc_engine_story_map_effect_y(0),
    engine._cc_engine_story_map_effect_screen_x(0),
    engine._cc_engine_story_map_effect_screen_y(0),
  ],
  [4277, 40, 5, 592, -36],
);
const activeStoryMapEffectCount = () => Array.from(
  { length: engine._cc_engine_story_map_effect_count() },
  (_, index) => index,
).filter(
  (index) => engine._cc_engine_story_map_effect_active(index) === 1,
).length;
const storyMapEffectIndex = (identity) => Array.from(
  { length: engine._cc_engine_story_map_effect_count() },
  (_, index) => index,
).find(
  (index) => engine._cc_engine_story_map_effect_active(index) === 1 &&
    engine._cc_engine_story_map_effect_identity(index) === identity,
);

const storyPhaseStartTime = storyStartTime + 200;
engine._cc_engine_update(storyPhaseStartTime + 49);
assert.equal(engine._cc_engine_story_map_effect_y(0), 5,
  "motion waits for the 50 ms tick");
for (let tick = 1; tick <= 128; tick += 1) {
  engine._cc_engine_update(storyPhaseStartTime + tick * 50);
  if (tick <= 4) {
    assert.equal(
      engine._cc_engine_story_map_effect_frame(0),
      [1, 0, 2, 0][tick - 1],
      'subtype zero follows the native 0,1,0,2 movement sequence',
    );
  }
  if (tick === 11) {
    assert.equal(activeStoryMapEffectCount(), 3);
    assert.equal(engine._cc_engine_story_dialogue_visible(), 0);
    assert.deepEqual(
      [
        engine._cc_engine_story_map_effect_x(0),
        engine._cc_engine_story_map_effect_y(0),
      ],
      [40, 15],
    );
  }
  if (tick === 20) {
    const third = storyMapEffectIndex(4253);
    assert.notEqual(third, undefined);
    assert.deepEqual(
      [
        engine._cc_engine_story_map_effect_x(third),
        engine._cc_engine_story_map_effect_y(third),
      ],
      [54, 86],
      "the concurrent native path advances one terrain step per tick",
    );
  }
  if (tick === 44) {
    assert.equal(activeStoryMapEffectCount(), 4);
  }
  // 0x42D5F1 blocks the EEX interpreter while its page wait is active. Stop
  // advancing once the scenario reaches the first dialogue instead of running
  // its recovered 10/15/20-tick waits to exhaustion.
  if (engine._cc_engine_story_dialogue_visible()) break;
}
assert.equal(engine._cc_engine_story_dialogue_visible(), 1);
assert.equal(engine._cc_engine_story_actor_count(), 0);
const storyTextDecoder = new TextDecoder("gbk");
const dialogueSpeaker = () => {
  const pointer = engine._cc_engine_story_dialogue_speaker();
  const size = engine._cc_engine_story_dialogue_speaker_size();
  return storyTextDecoder.decode(engine.HEAPU8.subarray(pointer, pointer + size));
};
assert.equal(dialogueSpeaker(), "士兵", "0x41EEC0 resolves named staff records");
assert.equal(engine._cc_engine_story_dialogue_portrait(), 180);
assert.equal(engine._cc_engine_story_dialogue_pane_right(), 1);
assert.equal(engine._cc_engine_story_dialogue_x(), 192);
assert.equal(engine._cc_engine_story_dialogue_y(), 328,
  "0x42D5F1 keeps the first R_00 panel on the native lower anchor");
// The first click completes the paced page; the second advances to the next
// native dialogue line, matching the 0x42D5F1 click gate.
engine._cc_engine_story_advance();
engine._cc_engine_story_advance();
assert.equal(dialogueSpeaker(), "曹操", "0x407757 strips source-name digits");
assert.equal(engine._cc_engine_story_dialogue_portrait(), 0);
assert.equal(engine._cc_engine_story_dialogue_pane_right(), 0,
  "character zero forces the native left pane");
assert.equal(engine._cc_engine_story_dialogue_x(), 16,
  "0x42D5F1 anchors the left-owned dialogue panel at +0x10");
assert.equal(engine._cc_engine_story_dialogue_y(), 328,
  "the speaker screen-Y branch does not change the lower anchor here");
assert.deepEqual(
  Array.from({ length: 4 }, (_, index) => [
    engine._cc_engine_story_map_effect_identity(index),
    engine._cc_engine_story_map_effect_x(index),
    engine._cc_engine_story_map_effect_y(index),
    engine._cc_engine_story_map_effect_screen_x(index),
    engine._cc_engine_story_map_effect_screen_y(index),
    engine._cc_engine_story_map_effect_facing(index),
  ]),
  [
    [4277, 40, 45, 272, 124, 2],
    [4096, 40, 35, 352, 84, 2],
    [4253, 54, 65, 224, 260, 0],
    [4278, 40, 25, 432, 44, 2],
  ],
);
const dialogueStart = engine._cc_engine_story_dialogue_text();
const dialogueLength = engine._cc_engine_story_dialogue_text_size();
assert.equal(
  new TextDecoder("gbk").decode(
    engine.HEAPU8.subarray(dialogueStart, dialogueStart + dialogueLength),
  ),
  "我知道！",
);

assert.equal(engine._cc_engine_take_audio(), 1);
assert.equal(engine._cc_engine_audio_type(), 3, "resource-193 click emits UI sound zero");
assert.equal(engine._cc_engine_audio_id(), 0);
assert.equal(engine._cc_engine_take_audio(), 1);
assert.equal(engine._cc_engine_audio_type(), 2, "new game stops startup track 0x12");

let storyTime = storyPhaseStartTime + 128 * 50;
for (let index = 0; index < 5000 && !engine._cc_engine_story_choice_visible(); index += 1) {
  storyTime += 50;
  engine._cc_engine_update(storyTime);
  if (engine._cc_engine_story_dialogue_visible()) {
    engine._cc_engine_story_advance();
  }
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
}
assert.equal(engine._cc_engine_story_choice_visible(), 1);
assert.equal(engine._cc_engine_story_choice_count(), 2);
assert.equal(engine._cc_engine_story_choice_reveal_stage(), 15);
const choiceDecoder = new TextDecoder("gbk");
const choiceLines = Array.from({ length: 2 }, (_, index) => {
  const pointer = engine._cc_engine_story_choice_text(index);
  const size = engine._cc_engine_story_choice_text_size(index);
  return choiceDecoder.decode(engine.HEAPU8.subarray(pointer, pointer + size));
});
assert.match(choiceLines[0], /^1\./);
assert.match(choiceLines[1], /^2\./);

engine._cc_engine_set_pointer(220, 224);
assert.equal(engine._cc_engine_story_choice_hovered(), -1);
storyTime += 15 * 50;
engine._cc_engine_update(storyTime);
assert.equal(engine._cc_engine_story_choice_reveal_stage(), 0);
engine._cc_engine_set_pointer(215, 204);
assert.equal(engine._cc_engine_story_choice_hovered(), -1);
engine._cc_engine_set_pointer(216, 204);
assert.equal(engine._cc_engine_story_choice_hovered(), 0);
engine._cc_engine_set_pointer(220, 224);
assert.equal(engine._cc_engine_story_choice_hovered(), 1);
engine._cc_engine_set_pointer(220, 204);
assert.equal(engine._cc_engine_story_choice_hovered(), 0);
engine._cc_engine_pointer_down();
assert.equal(engine._cc_engine_story_choice_pressed(), 0);
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_story_choice_visible(), 1, "choice waits two native ticks");
engine._cc_engine_update(storyTime + 100);
assert.equal(engine._cc_engine_story_choice_visible(), 0);
assert.equal(engine._cc_engine_story_selected_choice(), 0);
assert.equal(engine._cc_engine_story_gauge(), 60);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

const postChoiceDialogue = [];
let lastPostChoiceDialogueKey = null;
for (let index = 0; index < 30000 && !engine._cc_engine_story_complete(); index += 1) {
  storyTime += 50;
  engine._cc_engine_update(storyTime);
  if (engine._cc_engine_story_dialogue_visible()) {
    const pointer = engine._cc_engine_story_dialogue_text();
    const size = engine._cc_engine_story_dialogue_text_size();
    const decoded = choiceDecoder.decode(
      engine.HEAPU8.subarray(pointer, pointer + size),
    );
    // Paging keeps the same dialogue record visible across several frames.
    // Record the message when it first appears, not its per-page input steps.
    const dialogueKey =
      `${engine._cc_engine_story_dialogue_serial()}:${engine._cc_engine_story_dialogue_index()}`;
    if (dialogueKey !== lastPostChoiceDialogueKey) {
      postChoiceDialogue.push(decoded);
      lastPostChoiceDialogueKey = dialogueKey;
    }
    engine._cc_engine_story_advance();
  }
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
}
assert.equal(engine._cc_engine_story_complete(), 1);
assert.equal(postChoiceDialogue.length, 9);
assert.deepEqual(
  Array.from({ length: 4 }, (_, index) => [
    engine._cc_engine_story_map_effect_identity(index),
    engine._cc_engine_story_map_effect_x(index),
    engine._cc_engine_story_map_effect_y(index),
  ]),
  [
    [0xffff, 0, 0],
    [0xffff, 0, 0],
    [0xffff, 0, 0],
    [0xffff, 0, 0],
  ],
  "R_00 ends with native opcode 47, which clears all map-effect records",
);

engine._cc_engine_update(storyTime + 50);
assert.equal(engine._cc_engine_story_selector(), 1);
assert.equal(engine._cc_engine_queued_story_selector(), 1);
assert.equal(engine._cc_engine_story_gauge(), 60, "R_00 retains its final gauge value");
assert.equal(engine.UTF8ToString(engine._cc_engine_queued_story_asset()), "S_00.EEX");
const s00Bytes = await readFile(
  new URL("../public/assets/native-scene/S_00.eex", import.meta.url),
);
const s00Pointer = engine._malloc(s00Bytes.length);
engine.HEAPU8.set(s00Bytes, s00Pointer);
assert.equal(
  engine._cc_engine_story_load_queued(s00Pointer, s00Bytes.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(s00Pointer);
assert.equal(engine._cc_engine_queued_story_selector(), -1);
assert.equal(engine._cc_engine_story_selector(), 1);
assert.equal(engine._cc_engine_story_loaded(), 1);
assert.equal(engine._cc_engine_story_started(), 1);
assert.equal(engine._cc_engine_story_gauge(), 60, "common gauge survives the R_00 -> S_00 queue");
assert.equal(engine._cc_engine_story_party_identity(0), 0);
assert.equal(engine._cc_engine_story_party_identity(1), 0xffff);
assert.equal(engine._cc_engine_story_party_selection_pending(), 0);
assert.equal(engine._cc_engine_story_scenario_record_unit(0), 0);
assert.equal(engine._cc_engine_story_scenario_record_unit(15), 32);
assert.equal(engine._cc_engine_story_scenario_record_unit(16), 3);
assert.equal(engine._cc_engine_story_scenario_record_unit(18), 210);
assert.equal(engine._cc_engine_story_battle_actor_count(), 115);
const battleActor = (slot) => [
  engine._cc_engine_story_battle_actor_unit(slot),
  engine._cc_engine_story_battle_actor_status(slot),
  engine._cc_engine_story_battle_actor_x(slot),
  engine._cc_engine_story_battle_actor_y(slot),
  engine._cc_engine_story_battle_actor_direction(slot),
  engine._cc_engine_story_battle_actor_class(slot),
  engine._cc_engine_story_battle_actor_level(slot),
  engine._cc_engine_story_battle_actor_hp(slot),
  engine._cc_engine_story_battle_actor_mp(slot),
  engine._cc_engine_story_battle_actor_resource(slot),
];
assert.deepEqual(battleActor(0), [0, 1, 255, 255, 1, 0, 1, 102, 30, 108]);
assert.deepEqual(battleActor(15), [32, 1, 255, 255, 3, 0, 7, 130, 36, 144]);
assert.deepEqual(battleActor(16), [3, 1, 255, 255, 3, 9, 7, 137, 18, 125]);
assert.deepEqual(battleActor(18), [210, 2, 10, 17, 0, 3, 1, 110, 10, 1]);
assert.deepEqual(battleActor(24), [334, 2, 12, 16, 0, 24, 1, 90, 40, 64]);
assert.deepEqual(battleActor(35), [146, 2, 9, 11, 2, 30, 5, 92, 48, 83]);
assert.deepEqual(battleActor(37), [474, 2, 6, 16, 1, 40, 1, 90, 5, 102]);
const occupied = new Set();
for (let slot = 0; slot < 115; slot += 1) {
  if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
  const x = engine._cc_engine_story_battle_actor_x(slot);
  const y = engine._cc_engine_story_battle_actor_y(slot);
  assert.equal(engine._cc_engine_story_battle_occupancy(y * 20 + x), slot);
  assert.equal(occupied.has(`${x},${y}`), false, `duplicate battle cell ${x},${y}`);
  occupied.add(`${x},${y}`);
}
const expectedUnits = JSON.parse(await readFile(
  new URL("../../data/scenarios/native-units/S_00.json", import.meta.url),
));
for (const expected of expectedUnits.units) {
  assert.deepEqual(
    battleActor(expected.slot),
    [
      expected.unitId,
      expected.type,
      expected.position[0],
      expected.position[1],
      expected.facing,
      expected.classId,
      expected.level,
      expected.hp,
      expected.mp,
      expected.art,
    ],
    `S00 slot ${expected.slot} unit ${expected.unitId}`,
  );
  assert.equal(engine._cc_engine_story_battle_actor_max_hp(expected.slot), expected.maxHp);
  assert.equal(engine._cc_engine_story_battle_actor_max_mp(expected.slot), expected.maxMp);
  assert.deepEqual(
    [
      engine._cc_engine_story_battle_actor_attack(expected.slot),
      engine._cc_engine_story_battle_actor_defense(expected.slot),
      engine._cc_engine_story_battle_actor_agility(expected.slot),
      engine._cc_engine_story_battle_actor_luck(expected.slot),
      engine._cc_engine_story_battle_actor_spirit(expected.slot),
    ],
    [
      expected.combat.attack,
      expected.combat.defense,
      expected.combat.agility,
      expected.combat.luck,
      expected.combat.spirit,
    ],
    `S00 slot ${expected.slot} native combat attributes`,
  );
  if (expected.position[0] < terrainWidth && expected.position[1] < terrainHeight) {
    const movementType = expected.classId < 0x27
      ? Math.trunc(expected.classId / 3)
      : expected.classId < 0x35 ? expected.classId - 0x1a : 27;
    if (movementType < terrainRules.length) {
      const terrainIndex = expected.position[1] * terrainWidth + expected.position[0];
      const terrain = battleTerrain[4 + terrainIndex];
      const nativeAdaptation = terrainRules[movementType].adaptation[terrain];
      assert.equal(
        engine._cc_engine_story_battle_actor_terrain_adaptation(expected.slot),
        nativeAdaptation === 0xff ? 0 : nativeAdaptation,
        `S00 slot ${expected.slot} terrain adaptation`,
      );
    }
  }
  assert.deepEqual(
    Array.from({ length: 3 }, (_, index) =>
      engine._cc_engine_story_battle_actor_equipment(expected.slot, index)),
    expected.equipment.map((slot) => slot[0]),
  );
  assert.deepEqual(
    Array.from({ length: 3 }, (_, index) =>
      engine._cc_engine_story_battle_actor_equipment_experience(expected.slot, index)),
    Array.from({ length: 3 }, (_, index) =>
      engine._cc_engine_story_battle_test_actor_equipment_experience(expected.slot, index)),
  );
}
assert.equal(engine._cc_engine_story_effect_count(), 3);
assert.deepEqual(
  Array.from({ length: 3 }, (_, index) => [
    engine._cc_engine_story_effect_actor(index),
    engine._cc_engine_story_effect_kind(index),
    engine._cc_engine_story_effect_value(index),
  ]),
  [[234, 7, 80], [235, 7, 80], [334, 7, 80]],
);
for (let tick = 0; tick < 128 && !engine._cc_engine_story_dialogue_visible(); tick += 1) {
  storyTime += 20;
  engine._cc_engine_update(storyTime);
}
assert.equal(engine._cc_engine_story_dialogue_visible(), 1);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
for (let index = 0; index < 30000 &&
     engine._cc_engine_story_unsupported_opcode() < 0 &&
     !engine._cc_engine_story_complete(); index += 1) {
  if (engine._cc_engine_story_dialogue_visible()) {
    engine._cc_engine_story_advance();
  }
  storyTime += 50;
  engine._cc_engine_update(storyTime);
}
assert.deepEqual(
  Array.from({ length: 4 }, (_, index) => [
    engine._cc_engine_story_action_unit(index),
    engine._cc_engine_story_action_value(index),
  ]),
  [[474, 6], [474, 0], [235, 3], [235, 4]],
);
assert.equal(engine._cc_engine_story_retirement_count(), 2);
assert.deepEqual(
  Array.from({ length: 2 }, (_, index) =>
    engine._cc_engine_story_retirement_actor(index)),
  [235, 334],
);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
assert.equal(engine._cc_engine_story_complete(), 1);
// The native opening continues through the S_00 1/1 branch before the first
// player command boundary, so the full branch contributes one more portrait
// orientation than the old truncated smoke path.
assert.equal(engine._cc_engine_story_orientation_count(), 8);
assert.equal(engine._cc_engine_story_action_count(), 13);
assert.deepEqual(
  Array.from({ length: 9 }, (_, index) => [
    engine._cc_engine_story_action_unit(index + 4),
    engine._cc_engine_story_action_value(index + 4),
  ]),
  [[477, 6], [477, 0], [334, 3], [334, 4], [234, 9],
   [147, 7], [147, 0], [210, 6], [210, 0]],
);
assert.equal(engine._cc_engine_story_retirement_count(), 2);
const terrainCell = Array.from({ length: terrainLength }, (_, index) => index)
  .find((index) => battleTerrain[4 + index] !== 0x1a);
assert.notEqual(terrainCell, undefined);
const terrainCellX = terrainCell % terrainWidth;
const terrainCellY = Math.trunc(terrainCell / terrainWidth);
const terrainBefore = engine._cc_engine_story_battle_terrain(terrainCell);
const terrainSoundSerial = engine._cc_engine_story_battle_terrain_sound_serial();
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_33(
    terrainCellX, terrainCellY, 0, 0, 0,
  ),
  1,
  'opcode 33 terrain replacement executes',
);
assert.equal(engine._cc_engine_story_battle_terrain(terrainCell), 0x1a);
assert.equal(
  engine._cc_engine_story_battle_terrain_sound_serial(),
  terrainSoundSerial + 1,
);
assert.equal(engine._cc_engine_story_battle_terrain_sound_id(), 0x13);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_33(
    terrainCellX, terrainCellY, 1, 0, 0,
  ),
  1,
  'opcode 33 exact restore executes',
);
assert.equal(engine._cc_engine_story_battle_terrain(terrainCell), terrainBefore);
const mismatchedTerrainCell = Array.from({ length: terrainLength }, (_, index) => index)
  .find((index) => index !== terrainCell && battleTerrain[4 + index] !== 0x1b);
assert.notEqual(mismatchedTerrainCell, undefined);
const mismatchedTerrainCellX = mismatchedTerrainCell % terrainWidth;
const mismatchedTerrainCellY = Math.trunc(mismatchedTerrainCell / terrainWidth);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_33(
    mismatchedTerrainCellX, mismatchedTerrainCellY, 0, 2, 1,
  ),
  1,
);
assert.equal(
  engine._cc_engine_story_battle_terrain(mismatchedTerrainCell),
  0x1b,
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_33(
    mismatchedTerrainCellX, mismatchedTerrainCellY, 1, 0, 0,
  ),
  1,
);
assert.equal(
  engine._cc_engine_story_battle_terrain(mismatchedTerrainCell),
  0x1b,
  'restore token zero must not consume a token-two overlay',
);
const generalTerrainCell = Array.from({ length: terrainLength }, (_, index) => index)
  .find((index) => index !== terrainCell && index !== mismatchedTerrainCell &&
    battleTerrain[4 + index] !== 0x1b);
assert.notEqual(generalTerrainCell, undefined);
const generalTerrainX = generalTerrainCell % terrainWidth;
const generalTerrainY = Math.trunc(generalTerrainCell / terrainWidth);
const generalTerrainBefore =
  engine._cc_engine_story_battle_terrain(generalTerrainCell);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_88(
    1, 0, 0x30, generalTerrainX, generalTerrainY, 1, 1,
  ),
  1,
  'opcode 88 overlay creation executes',
);
assert.equal(
  engine._cc_engine_story_battle_terrain(generalTerrainCell),
  0x1b,
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_88(
    1, 1, 0, generalTerrainX, generalTerrainY, 0, 1,
  ),
  1,
);
assert.equal(
  engine._cc_engine_story_battle_terrain(generalTerrainCell),
  generalTerrainBefore,
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_88(
    5, 0, 0x21, generalTerrainX, generalTerrainY, 0, 1,
  ),
  1,
);
assert.equal(
  engine._cc_engine_story_battle_terrain(generalTerrainCell),
  0x21,
  'tokens four and above retain the supplied replacement terrain',
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_88(
    4, 1, 0, generalTerrainX, generalTerrainY, 0, 1,
  ),
  1,
);
assert.equal(
  engine._cc_engine_story_battle_terrain(generalTerrainCell),
  0x21,
  'opcode 88 restore requires an exact token match',
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_terrain_88(
    5, 1, 0, generalTerrainX, generalTerrainY, 0, 1,
  ),
  1,
);
assert.equal(
  engine._cc_engine_story_battle_terrain(generalTerrainCell),
  generalTerrainBefore,
);
const presentationBytesBefore = Array.from({ length: 115 }, (_, slot) =>
  Uint8Array.from({ length: 0x24 }, (_, offset) =>
    engine._cc_engine_story_battle_test_actor_byte(slot, offset)));
assert.equal(
  engine._cc_engine_story_battle_test_execute_scenario_presentation_78(
    0, 210, 0, 0, 0, 0, 0, 3, 334, 0, 0,
  ),
  1,
);
assert.equal(engine._cc_engine_story_battle_actor_action(18), 0,
  'opcode 78 mode zero applies DAT_0048E380[3]');
assert.equal(
  engine._cc_engine_story_battle_test_actor_byte(18, 8),
  presentationBytesBefore[24][4],
  'opcode 78 mode three mirrors source actor byte +04',
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_scenario_presentation_78(
    0, 210, 0, 0, 0, 0, 0, 4, 0, 5, 6,
  ),
  1,
);
assert.deepEqual(
  [8, 9, 10].map((offset) =>
    engine._cc_engine_story_battle_test_actor_byte(18, offset)),
  [0xff, 5, 6],
  'opcode 78 mode four writes the native destination pair and cache marker',
);
assert.equal(
  engine._cc_engine_story_battle_test_execute_scenario_presentation_78(
    1, 0, 10, 17, 10, 17, 6, 0, 0, 0, 0,
  ),
  1,
);
assert.equal(engine._cc_engine_story_battle_actor_action(18), 3,
  'opcode 78 area mode scans occupied cells and applies the selected mode');
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

const freeBattleCells = [];
for (let y = 0; y < terrainHeight; y += 1) {
  for (let x = 0; x < terrainWidth; x += 1) {
    if (engine._cc_engine_story_battle_occupancy(y * terrainWidth + x) === 0xff) {
      freeBattleCells.push([x, y]);
    }
  }
}
assert.ok(freeBattleCells.length >= 2);
const [firstReserveX, firstReserveY] = freeBattleCells[0];
const [secondReserveX, secondReserveY] = freeBattleCells[1];
const reserveSlot = 0;
const reserveUnit = engine._cc_engine_story_battle_actor_unit(reserveSlot);
const reserveFlags = engine._cc_engine_story_battle_actor_flags(reserveSlot);
const move85Pointer = engine._malloc(0x24);
const markActorStatusThree = () => {
  const statusThreeBytes = Uint8Array.from(
    { length: 0x24 },
    (_, offset) => engine._cc_engine_story_battle_test_actor_byte(
      reserveSlot, offset,
    ),
  );
  statusThreeBytes[0x0c] = 3;
  engine.HEAPU8.set(statusThreeBytes, move85Pointer);
  assert.equal(
    engine._cc_engine_story_battle_test_set_actor_bytes(
      reserveSlot, move85Pointer, 0x24,
    ),
    1,
  );
};
markActorStatusThree();
assert.equal(engine._cc_engine_story_battle_actor_status(reserveSlot), 3);
assert.equal(
  engine._cc_engine_story_battle_test_execute_actor_move_85(
    0, reserveUnit, 0, firstReserveX, firstReserveY, 0xffff,
  ),
  1,
  'opcode 85 mode zero resolves a status-three unit by unit id',
);
assert.equal(engine._cc_engine_story_battle_actor_status(reserveSlot), 2);
assert.deepEqual(
  [
    engine._cc_engine_story_battle_actor_x(reserveSlot),
    engine._cc_engine_story_battle_actor_y(reserveSlot),
    engine._cc_engine_story_battle_actor_direction(reserveSlot),
  ],
  [firstReserveX, firstReserveY, 2],
);
assert.equal(
  engine._cc_engine_story_battle_actor_flags(reserveSlot),
  (reserveFlags & 0x83) | 0x40,
  'opcode 85 replaces the native direction bits and defaults 0xffff to south',
);
assert.equal(
  engine._cc_engine_story_battle_occupancy(
    firstReserveY * terrainWidth + firstReserveX,
  ),
  reserveSlot,
);
markActorStatusThree();
assert.equal(
  engine._cc_engine_story_battle_test_execute_actor_move_85(
    1, 0, reserveSlot, secondReserveX, secondReserveY, 1,
  ),
  1,
  'opcode 85 mode one resolves an active slot',
);
assert.equal(
  engine._cc_engine_story_battle_occupancy(
    firstReserveY * terrainWidth + firstReserveX,
  ),
  0xff,
);
assert.equal(
  engine._cc_engine_story_battle_occupancy(
    secondReserveY * terrainWidth + secondReserveX,
  ),
  reserveSlot,
);
assert.deepEqual(
  [
    engine._cc_engine_story_battle_actor_x(reserveSlot),
    engine._cc_engine_story_battle_actor_y(reserveSlot),
    engine._cc_engine_story_battle_actor_direction(reserveSlot),
  ],
  [secondReserveX, secondReserveY, 1],
);
assert.equal(
  engine._cc_engine_story_battle_actor_flags(reserveSlot),
  (reserveFlags & 0x83) | 0x08,
);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
engine._free(move85Pointer);

const presentationPointer = engine._malloc(0x24);
for (let slot = 0; slot < 115; slot += 1) {
  engine.HEAPU8.set(presentationBytesBefore[slot], presentationPointer);
  assert.equal(
    engine._cc_engine_story_battle_test_set_actor_bytes(
      slot, presentationPointer, 0x24,
    ),
    1,
  );
}
engine._free(presentationPointer);
const scenarioTextPointer = engine._cc_engine_story_scenario_text();
const scenarioTextSize = engine._cc_engine_story_scenario_text_size();
const scenarioText = choiceDecoder.decode(
  engine.HEAPU8.subarray(scenarioTextPointer, scenarioTextPointer + scenarioTextSize),
);
assert.match(scenarioText, /胜利条件/);
assert.match(scenarioText, /击毙张宝和张梁/);
assert.match(scenarioText, /回合数超过20/);

assert.equal(engine._cc_engine_top_menu_open_root(), -1);
assert.deepEqual(
  Array.from(
    engine.HEAPU8.subarray(
      engine._cc_engine_top_menu_label(0),
      engine._cc_engine_top_menu_label(0) + engine._cc_engine_top_menu_label_size(0),
    ),
  ),
  [0xce, 0xc4, 0xbc, 0xfe],
);
assert.equal(engine._cc_engine_top_menu_item_count(0), 4);
assert.equal(engine._cc_engine_top_menu_item_command(0, 0), 102);
assert.equal(engine._cc_engine_top_menu_item_command(0, 1), 101);
assert.equal(engine._cc_engine_top_menu_item_state(0, 2), 3);
assert.equal(engine._cc_engine_top_menu_popup_width(0), 140);
assert.equal(engine._cc_engine_key_down(0x79), 1, "F10 opens APPMENU");
assert.equal(engine._cc_engine_top_menu_open_root(), 0);
assert.equal(engine._cc_engine_top_menu_hovered_item(), 0);
engine._cc_engine_key_down(0x28);
assert.equal(engine._cc_engine_top_menu_hovered_item(), 1);
engine._cc_engine_key_down(0x26);
assert.equal(engine._cc_engine_top_menu_hovered_item(), 0);
engine._cc_engine_key_down(0x27);
assert.equal(engine._cc_engine_top_menu_open_root(), 1);
engine._cc_engine_key_down(0x27);
assert.equal(engine._cc_engine_top_menu_open_root(), 2);
keyboardSelectTopMenuCommand(2, 40073);
assert.equal(engine._cc_engine_top_menu_hovered_item(), 7,
  "keyboard skips disabled rows and the separator");
assert.equal(engine._cc_engine_key_down(0x0d), 1);
assert.equal(engine._cc_engine_take_command(), 40073);
assert.equal(engine._cc_engine_top_menu_open_root(), -1);
assert.equal(engine._cc_engine_native_dialog_visible(), 1);
assert.equal(engine._cc_engine_native_dialog_resource(), 348);
assert.equal(engine._cc_engine_native_dialog_width(), 315);
assert.equal(engine._cc_engine_native_dialog_height(), 146);
assert.equal(engine._cc_engine_native_dialog_client_width(), 299);
assert.equal(engine._cc_engine_native_dialog_client_height(), 107);
assert.equal(engine._cc_engine_key_down(0x1b), 1);
assert.equal(engine._cc_engine_native_dialog_visible(), 0);
engine._cc_engine_key_down(0x79);
engine._cc_engine_key_down(0x27);
engine._cc_engine_key_down(0x27);
keyboardSelectTopMenuCommand(2, 40073);
engine._cc_engine_key_down(0x0d);
assert.equal(engine._cc_engine_native_dialog_visible(), 1);
assert.equal(engine._cc_engine_take_command(), 40073);
const dialogConfirm = {
  x: engine._cc_engine_native_dialog_confirm_x(),
  y: engine._cc_engine_native_dialog_confirm_y(),
  width: engine._cc_engine_native_dialog_confirm_width(),
  height: engine._cc_engine_native_dialog_confirm_height(),
};
assert.deepEqual(
  [dialogConfirm.width, dialogConfirm.height],
  [65, 21],
);
engine._cc_engine_set_pointer(
  dialogConfirm.x + 2,
  dialogConfirm.y + 2,
);
assert.equal(engine._cc_engine_native_dialog_hovered_control(), 2);
engine._cc_engine_pointer_down();
assert.equal(engine._cc_engine_native_dialog_pressed_control(), 2);
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_take_command(), 2);
assert.equal(engine._cc_engine_native_dialog_visible(), 0);
engine._cc_engine_key_down(0x79);
engine._cc_engine_key_down(0x27);
engine._cc_engine_key_down(0x0d);
assert.equal(engine._cc_engine_take_command(), 107);
assert.equal(engine._cc_engine_native_dialog_resource(), 107);
assert.equal(engine._cc_engine_native_dialog_width(), 261);
assert.equal(engine._cc_engine_native_dialog_height(), 368);
assert.equal(engine._cc_engine_native_dialog_client_width(), 245);
assert.equal(engine._cc_engine_native_dialog_client_height(), 329);
assert.equal(engine._cc_engine_native_dialog_control_state(1036), 1);
assert.equal(engine._cc_engine_native_dialog_control_state(1043), 1);
assert.equal(engine._cc_engine_native_dialog_control_state(1044), 1);
assert.equal(engine._cc_engine_environment_keep_dialogue_open_enabled(), 1);
assert.equal(engine._cc_engine_environment_message_speed(), 1);
assert.equal(engine._cc_engine_environment_movement_speed(), 1);
const musicCheckboxX = engine._cc_engine_native_dialog_control_x(1036);
const musicCheckboxY = engine._cc_engine_native_dialog_control_y(1036);
engine._cc_engine_set_pointer(musicCheckboxX + 2, musicCheckboxY + 2);
assert.equal(engine._cc_engine_native_dialog_hovered_control(), 1036);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_native_dialog_control_state(1036), 0);
engine._cc_engine_set_pointer(
  engine._cc_engine_native_dialog_cancel_x() + 2,
  engine._cc_engine_native_dialog_cancel_y() + 2,
);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_take_command(), 2);
assert.equal(engine._cc_engine_native_dialog_visible(), 0);
engine._cc_engine_key_down(0x79);
engine._cc_engine_key_down(0x27);
engine._cc_engine_key_down(0x0d);
assert.equal(engine._cc_engine_take_command(), 107);
assert.equal(engine._cc_engine_native_dialog_control_state(1036), 1,
  "Cancel discards the environment-settings draft");
engine._cc_engine_set_pointer(
  engine._cc_engine_native_dialog_control_x(1036) + 2,
  engine._cc_engine_native_dialog_control_y(1036) + 2,
);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
engine._cc_engine_set_pointer(
  engine._cc_engine_native_dialog_control_x(1040) + 2,
  engine._cc_engine_native_dialog_control_y(1040) + 2,
);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_native_dialog_control_state(1040), 1);
engine._cc_engine_key_down(0x0d);
assert.equal(engine._cc_engine_take_command(), 1);
assert.equal(engine._cc_engine_native_dialog_visible(), 0);
assert.equal(engine._cc_engine_environment_music_enabled(), 0);
assert.equal(engine._cc_engine_environment_movement_speed(), 2,
  'Confirm propagates the native slow movement setting into shared gameplay');
assert.equal(engine._cc_engine_environment_message_speed(), 1);
assert.equal(engine._cc_engine_environment_keep_dialogue_open_enabled(), 1);
engine._cc_engine_key_down(0x79);
engine._cc_engine_key_down(0x27);
engine._cc_engine_key_down(0x0d);
assert.equal(engine._cc_engine_take_command(), 107);
assert.equal(engine._cc_engine_native_dialog_control_state(1036), 0,
  "Confirm persists the environment-settings draft");
assert.equal(engine._cc_engine_native_dialog_control_state(1040), 1);
const comboX = engine._cc_engine_native_dialog_control_x(1488);
const comboY = engine._cc_engine_native_dialog_control_y(1488);
const comboHeight = engine._cc_engine_native_dialog_control_height(1488);
engine._cc_engine_set_pointer(comboX + 2, comboY + 2);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_environment_combo_open(), 1);
engine._cc_engine_set_pointer(comboX + 4, comboY + comboHeight + 1 + 24 + 1);
assert.equal(engine._cc_engine_environment_combo_hovered_option(), 2);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_environment_combo_open(), 0);
assert.equal(engine._cc_engine_native_dialog_control_state(1488), 2);
engine._cc_engine_key_down(0x1b);
engine._cc_engine_key_down(0x79);
engine._cc_engine_key_down(0x1b);
assert.equal(engine._cc_engine_top_menu_open_root(), -1, "Escape closes APPMENU");
engine._cc_engine_set_pointer(20, -10);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_top_menu_open_root(), 0);
engine._cc_engine_set_pointer(20, 10);
assert.equal(engine._cc_engine_top_menu_hovered_item(), 0);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_take_command(), 0,
  "native load dialog consumes the APPMENU command");
assert.equal(engine._cc_engine_native_dialog_visible(), 1);
assert.equal(engine._cc_engine_native_dialog_resource(), 337);
assert.equal(engine._cc_engine_top_menu_open_root(), -1);
engine._cc_engine_key_down(0x1b);
assert.equal(engine._cc_engine_native_dialog_visible(), 0,
  "Escape closes the native load dialog");

engine._cc_engine_set_pointer(50, -10);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_top_menu_open_root(), 1);
engine._cc_engine_set_pointer(50, 30);
assert.equal(engine._cc_engine_top_menu_hovered_item(), 1);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_take_command(), 0);
assert.equal(engine._cc_engine_top_menu_open_root(), 1);
engine._cc_engine_set_pointer(300, 200);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_top_menu_open_root(), -1);
console.log("PASS: native APPMENU roots, popup geometry and command dispatch");

const aiBefore = Array.from({ length: 115 }, (_, slot) => ({
  slot,
  status: engine._cc_engine_story_battle_actor_status(slot),
  x: engine._cc_engine_story_battle_actor_x(slot),
  y: engine._cc_engine_story_battle_actor_y(slot),
  hp: engine._cc_engine_story_battle_actor_hp(slot),
}));
assert.equal(engine._cc_engine_story_battle_test_begin_enemy_turn(), 1);
const aiSlots = [];
const aiSides = [];
for (let index = 0; index < 50000 && engine._cc_engine_story_battle_ai_active(); index += 1) {
  storyTime += 50;
  engine._cc_engine_update(storyTime);
  const slot = engine._cc_engine_story_battle_ai_slot();
  if (slot >= 0 && !aiSlots.includes(slot)) {
    aiSlots.push(slot);
    aiSides.push({
      slot,
      side: engine._cc_engine_story_battle_turn_side(),
    });
  }
}
for (const { slot, side } of aiSides) {
  assert.equal(
    side,
    slot >= 0x23 ? 1 : 0,
    `AI slot ${slot} reported the wrong turn side`,
  );
}
assert.equal(engine._cc_engine_story_battle_ai_active(), 0);
assert.equal(
  engine._cc_engine_story_battle_turn_side(),
  0,
  "the player-command state must report the friendly turn side",
);
// The opening side passes are initial deployments and do not advance the
// native round counter. The first explicit enemy turn ends at round one.
assert.equal(engine._cc_engine_story_battle_round(), 1);
assert.ok(aiSlots.length > 0, "enemy AI selected no actors");
const aiCells = new Set();
let aiMoved = 0;
let aiDamagedAllies = 0;
for (const before of aiBefore) {
  if (before.status !== 2) continue;
  const x = engine._cc_engine_story_battle_actor_x(before.slot);
  const y = engine._cc_engine_story_battle_actor_y(before.slot);
  if (x >= terrainWidth || y >= terrainHeight) continue;
  const cell = `${x},${y}`;
  assert.equal(aiCells.has(cell), false, `enemy AI overlap at ${cell}`);
  aiCells.add(cell);
  assert.equal(
    engine._cc_engine_story_battle_occupancy(y * terrainWidth + x),
    before.slot,
    `stale enemy occupancy for slot ${before.slot}`,
  );
  if (x !== before.x || y !== before.y) aiMoved += 1;
  if (before.slot < 0x23 &&
      engine._cc_engine_story_battle_actor_hp(before.slot) < before.hp) {
    aiDamagedAllies += 1;
  }
}
assert.ok(aiMoved > 0, "enemy AI completed without moving any actor");
console.log(`PASS: enemy AI selected ${aiSlots.length}, moved ${aiMoved}, damaged ${aiDamagedAllies}`);

engine._cc_engine_set_focus(0);
engine._cc_engine_set_pointer(firstX, firstY);
assert.equal(engine._cc_engine_hovered_menu(), -1);

const firstRetirement = Array.from(
  { length: engine._cc_engine_story_battle_actor_count() },
  (_, slot) => slot,
).find((slot) => engine._cc_engine_story_battle_actor_status(slot) === 2 &&
  engine._cc_engine_story_battle_actor_hp(slot) > 0);
assert.notEqual(firstRetirement, undefined);
const firstRetirementUnit =
  engine._cc_engine_story_battle_actor_unit(firstRetirement);
const phaseBeforeSingle = engine._cc_engine_story_battle_phase();
assert.equal(
  engine._cc_engine_story_battle_test_execute_effect_49(
    0, firstRetirementUnit, 0, 0, 0, 0, 0,
  ),
  1,
);
assert.equal(engine._cc_engine_story_battle_phase(), 7);
assert.equal(engine._cc_engine_story_battle_removal_mode(), 1);
assert.equal(engine._cc_engine_story_battle_removal_frame_count(), 13);
assert.notEqual(
  engine._cc_engine_story_battle_test_actor_byte(firstRetirement, 0x0d) & 0x80,
  0,
);
for (let index = 0; index < 10000 &&
     engine._cc_engine_story_battle_actor_status(firstRetirement) === 2; index += 1) {
  storyTime += 50;
  engine._cc_engine_update(storyTime);
}
assert.equal(engine._cc_engine_story_battle_actor_status(firstRetirement), 3);
assert.equal(
  engine._cc_engine_story_battle_test_actor_byte(firstRetirement, 0x0d) & 0x80,
  0,
);
assert.equal(engine._cc_engine_story_battle_phase(), phaseBeforeSingle);

const areaActors = Array.from(
  { length: engine._cc_engine_story_battle_actor_count() },
  (_, slot) => slot,
).filter((slot) => engine._cc_engine_story_battle_actor_status(slot) === 2);
for (let index = 0; index < 1000 &&
     engine._cc_engine_story_dialogue_visible(); index += 1) {
  engine._cc_engine_story_advance();
}
assert.equal(engine._cc_engine_story_dialogue_visible(), 0,
  'native dialogue remains modal until the player acknowledges every page');
assert.ok(areaActors.length >= 2);
const areaLeft = Math.min(...areaActors.map((slot) =>
  engine._cc_engine_story_battle_actor_x(slot)));
const areaTop = Math.min(...areaActors.map((slot) =>
  engine._cc_engine_story_battle_actor_y(slot)));
const areaRight = Math.max(...areaActors.map((slot) =>
  engine._cc_engine_story_battle_actor_x(slot)));
const areaBottom = Math.max(...areaActors.map((slot) =>
  engine._cc_engine_story_battle_actor_y(slot)));
const phaseBeforeArea = engine._cc_engine_story_battle_phase();
assert.equal(
  engine._cc_engine_story_battle_test_execute_effect_49(
    1, 0xffff, areaLeft, areaTop, areaRight, areaBottom, 6,
  ),
  1,
);
assert.equal(engine._cc_engine_story_battle_phase(), 7);
for (let index = 0; index < 100000 && areaActors.some((slot) =>
  engine._cc_engine_story_battle_actor_status(slot) === 2); index += 1) {
  storyTime += 50;
  engine._cc_engine_update(storyTime);
}
assert.ok(areaActors.every((slot) =>
  engine._cc_engine_story_battle_actor_status(slot) === 3),
  JSON.stringify(areaActors.map((slot) => [
    slot,
    engine._cc_engine_story_battle_actor_status(slot),
    engine._cc_engine_story_battle_actor_x(slot),
    engine._cc_engine_story_battle_actor_y(slot),
    engine._cc_engine_story_battle_occupancy(
      engine._cc_engine_story_battle_actor_y(slot) *
        engine._cc_engine_story_battle_width() +
      engine._cc_engine_story_battle_actor_x(slot),
    ),
  ])));
assert.equal(engine._cc_engine_story_battle_phase(), phaseBeforeArea);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

const rosterProbe = 0xf2;
assert.equal(engine._cc_engine_story_test_set_character_byte(
  rosterProbe, 0x2a, 0), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(
  rosterProbe, 0x2e, 2), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(
  rosterProbe, 0x2f, 1), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(
  rosterProbe, 0x30, 0), 1);
for (const offset of [0x31, 0x32, 0x33, 0x34, 0x35, 0x36]) {
  assert.equal(engine._cc_engine_story_test_set_character_byte(
    rosterProbe, offset, 0xff), 1);
}
let firstFreeInventory = 0;
while (firstFreeInventory < 200 &&
       engine._cc_engine_story_inventory_item_id(firstFreeInventory) !== 0xff) {
  firstFreeInventory += 1;
}
assert.ok(firstFreeInventory < 200);
assert.equal(engine._cc_engine_story_scene_mode(), 3);
assert.equal(engine._cc_engine_story_test_execute_character_roster_59(
  rosterProbe, 0xff, 0), 1);
assert.equal(
  engine._cc_engine_story_character_byte(rosterProbe, 0x2a),
  0,
  'opcode 59 skips 0x40C28C while 0x40B922 reports battle mode',
);
assert.equal(engine._cc_engine_story_inventory_item_id(firstFreeInventory), 0xff);
assert.equal(engine._cc_engine_story_test_set_scene_mode(0), 1);
assert.equal(engine._cc_engine_story_test_execute_character_roster_59(
  rosterProbe, 0xff, 0), 1);
assert.equal(engine._cc_engine_story_character_byte(rosterProbe, 0x2a), 0xff);
assert.deepEqual(
  [
    engine._cc_engine_story_inventory_item_id(firstFreeInventory),
    engine._cc_engine_story_inventory_item_value(firstFreeInventory),
    engine._cc_engine_story_inventory_item_remaining(firstFreeInventory),
  ],
  [2, 1, 0],
  'opcode 59 removal returns the equipped item triplet to free inventory',
);
assert.equal(engine._cc_engine_story_test_execute_character_roster_59(
  rosterProbe, 0, 0), 1);
assert.equal(engine._cc_engine_story_character_byte(rosterProbe, 0x2a), 0);
assert.ok(engine._cc_engine_story_character_byte(rosterProbe, 0x2c) >= 1);
assert.ok(engine._cc_engine_story_character_byte(rosterProbe, 0x2c) <= 50);
assert.equal(engine._cc_engine_story_test_set_scene_mode(3), 1);
assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);

const pagedDialogueText = 'ABCDEFGH\nIJKLMNOP\nQRSTUVWX\nYELLOW\nSECOND\nTHIRD';
const pagedDialogueBytes = new TextEncoder().encode(pagedDialogueText);
const pagedDialoguePointer = engine._malloc(pagedDialogueBytes.length + 1);
engine.HEAPU8.set(pagedDialogueBytes, pagedDialoguePointer);
engine.HEAPU8[pagedDialoguePointer + pagedDialogueBytes.length] = 0;
engine._cc_engine_story_test_begin_dialogue(pagedDialoguePointer, 0, 1, 0);
engine._free(pagedDialoguePointer);
storyTime += 50;
engine._cc_engine_update(storyTime);
assert.equal(engine._cc_engine_story_dialogue_text_visible_length(), 1);
assert.equal(engine._cc_engine_story_save_state(), 1);
const pagedSavePointer = engine._cc_engine_story_save_state_data();
const pagedSaveSize = engine._cc_engine_story_save_state_size();
engine._cc_engine_story_advance();
assert.ok(engine._cc_engine_story_dialogue_text_visible_length() > 1);
assert.equal(engine._cc_engine_story_load_state(pagedSavePointer, pagedSaveSize), 1);
assert.deepEqual(
  [
    engine._cc_engine_story_dialogue_visible(),
    engine._cc_engine_story_dialogue_text_paragraph_start(),
    engine._cc_engine_story_dialogue_text_visible_length(),
    engine._cc_engine_story_dialogue_text_complete(),
  ],
  [1, 0, 1, 0],
);

console.log("PASS: shared C++ startup transaction, media timing, audio and menu input");
