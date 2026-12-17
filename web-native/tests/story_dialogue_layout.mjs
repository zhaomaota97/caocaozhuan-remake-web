import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();

async function loadAsset(path, load) {
  const bytes = await readFile(new URL(path, import.meta.url));
  const pointer = engine._malloc(bytes.length);
  engine.HEAPU8.set(bytes, pointer);
  try {
    assert.equal(
      load(pointer, bytes),
      1,
      engine.UTF8ToString(engine._cc_engine_story_error()),
    );
  } finally {
    engine._free(pointer);
  }
}

await loadAsset(
  "../public/assets/native-scene/Pmap_0030.bin",
  (pointer, bytes) => engine._cc_engine_story_load_pmap(pointer, bytes.length),
);
await loadAsset(
  "../public/assets/native-scene/battle-data.bin",
  (pointer, bytes) => engine._cc_engine_story_load_battle_data(pointer, bytes.length),
);
await loadAsset(
  "../public/assets/native-scene/combat-data.bin",
  (pointer, bytes) => engine._cc_engine_story_load_combat_data(pointer, bytes.length),
);
engine._cc_engine_story_set_battle_map(20, 20);

const terrain = await readFile(new URL(
  "../public/assets/native-scene/S_00-terrain.bin", import.meta.url,
));
const terrainWidth = terrain[0] | (terrain[1] << 8);
const terrainHeight = terrain[2] | (terrain[3] << 8);
const terrainLength = terrainWidth * terrainHeight;
const terrainPointer = engine._malloc(terrainLength);
engine.HEAPU8.set(terrain.subarray(4, 4 + terrainLength), terrainPointer);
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

await loadAsset(
  "../public/assets/native-scene/R_00.eex",
  (pointer, bytes) => engine._cc_engine_story_load(pointer, bytes.length),
);

engine._cc_engine_reset(1000);
engine._cc_engine_media_finished(0, 2000);
engine._cc_engine_update(5000);
engine._cc_engine_media_finished(1, 6000);
engine._cc_engine_set_pointer(
  engine._cc_engine_menu_button_x(0) + 1,
  engine._cc_engine_menu_button_y(0) + 1,
);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();

let now = 12400;
for (let step = 0; step < 5000 && !engine._cc_engine_story_complete(); step += 1) {
  now += 50;
  engine._cc_engine_update(now);
  if (engine._cc_engine_story_dialogue_visible()) {
    engine._cc_engine_story_advance();
  }
  if (engine._cc_engine_story_choice_visible()) {
    now += 15 * 50;
    engine._cc_engine_update(now);
    engine._cc_engine_set_pointer(220, 204);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_update(now + 100);
    now += 100;
  }
}

assert.equal(engine._cc_engine_story_complete(), 1);
const upperEffect = Array.from(
  { length: engine._cc_engine_story_map_effect_count() },
  (_, index) => index,
).find((index) =>
  engine._cc_engine_story_map_effect_active(index) === 1 &&
  engine._cc_engine_story_map_effect_identity(index) === 0x1000 &&
  engine._cc_engine_story_map_effect_screen_y(index) > ((440 - 0x28) >> 1)
);
assert.notEqual(
  upperEffect,
  undefined,
  "the native R_00 projection must exercise a speaker below the midpoint",
);

const textPointer = engine._malloc(2);
engine.HEAPU8[textPointer] = 0x41;
engine.HEAPU8[textPointer + 1] = 0;
engine._cc_engine_story_test_begin_dialogue(textPointer, 0, 0, 0);
engine._free(textPointer);
assert.equal(engine._cc_engine_story_dialogue_character_active(), 1);
assert.equal(engine._cc_engine_story_dialogue_y(), 0x38,
  "0x42D5F1 moves the panel above a speaker below the viewport midpoint");

console.log("PASS: native dialogue panel follows the speaker screen-Y anchor");
