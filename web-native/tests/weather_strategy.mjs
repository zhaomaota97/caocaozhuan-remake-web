import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();
const effect = (id, owner = 0, target = 0) =>
  engine._cc_engine_story_battle_test_execute_strategy_effect(owner, target, id);

assert.equal(engine._cc_engine_story_test_set_scenario_config_byte(0x11, 0), 1);
assert.equal(engine._cc_engine_story_test_set_scenario_config_byte(0x04, 0), 1);
assert.deepEqual(
  [
    engine._cc_engine_story_battle_weather_current_selector(),
    engine._cc_engine_story_battle_weather_display_index(),
    engine._cc_engine_story_battle_weather_effect_serial(),
    engine._cc_engine_story_battle_weather_transition_serial(),
  ],
  [0, 0, 0, 0],
);

// Season zero's 0x3A selector is table index four (display group two).
assert.equal(effect(0x3a), 1);
assert.deepEqual(
  [
    engine._cc_engine_story_battle_weather_current_selector(),
    engine._cc_engine_story_battle_weather_display_index(),
    engine._cc_engine_story_battle_weather_effect_serial(),
    engine._cc_engine_story_battle_weather_transition_serial(),
    engine._cc_engine_story_battle_weather_transition_entry(),
    engine._cc_engine_story_battle_weather_animation_active(),
    engine._cc_engine_story_battle_weather_frame(),
  ],
  [4, 2, 1, 1, 0x34 + 2, 1, 0],
);

// The same-weather branch plays the native MEFF 0x2D clip and does not reset
// the four-frame weather animation timer.
assert.equal(effect(0x3a), 1);
assert.deepEqual(
  [
    engine._cc_engine_story_battle_weather_current_selector(),
    engine._cc_engine_story_battle_weather_display_index(),
    engine._cc_engine_story_battle_weather_effect_serial(),
    engine._cc_engine_story_battle_weather_transition_serial(),
    engine._cc_engine_story_battle_weather_transition_entry(),
  ],
  [4, 2, 2, 2, 0x2d],
);

engine._cc_engine_story_test_update_weather(499);
assert.equal(engine._cc_engine_story_battle_weather_frame(), 0);
engine._cc_engine_story_test_update_weather(500);
assert.equal(engine._cc_engine_story_battle_weather_frame(), 1);
engine._cc_engine_story_test_update_weather(1000);
assert.equal(engine._cc_engine_story_battle_weather_frame(), 2);

// Season two's 0x3C selector resolves to table index one.
assert.equal(engine._cc_engine_story_test_set_scenario_config_byte(0x11, 2), 1);
assert.equal(engine._cc_engine_story_test_set_scenario_config_byte(0x04, 0), 1);
assert.equal(effect(0x3c), 1);
assert.deepEqual(
  [
    engine._cc_engine_story_battle_weather_current_selector(),
    engine._cc_engine_story_battle_weather_display_index(),
    engine._cc_engine_story_battle_weather_transition_entry(),
  ],
  [1, 1, 0x34 + 1],
);

// Verify the packaged WEATHER.E5 bodies as four independent 216x50 frames.
// These are the exact native resources consumed by the widget renderer, not
// approximate recolours or screenshots.
for (let resource = 0; resource < 5; resource += 1) {
  const bytes = await readFile(new URL(
    `../public/assets/native-scene/weather/resource_${String(resource).padStart(4, "0")}.bin`,
    import.meta.url,
  ));
  assert.equal(bytes.length, 4 * 216 * 50);
  assert.equal(new Set(Array.from({ length: 4 }, (_, frame) => createHash("sha256")
    .update(bytes.subarray(frame * 216 * 50, (frame + 1) * 216 * 50))
    .digest("hex"))).size, 4);
}

const meffLayouts = JSON.parse(await readFile(new URL(
  "../public/assets/native-scene/meff-layouts.json",
  import.meta.url,
), "utf8"));
for (const entry of [0x2d, 0x34, 0x35, 0x36, 0x37, 0x38]) {
  const layout = meffLayouts.find((row) => row.entry === entry);
  assert.ok(layout, `missing MEFF layout ${entry}`);
  assert.equal(layout.width, entry === 0x2d ? 64 : 216);
  assert.equal(layout.height, entry === 0x2d ? 64 : 50);
  assert.equal(layout.images, entry === 0x2d ? 1 : 4);
  assert.equal(layout.masks, 0);
  const bytes = await readFile(new URL(
    `../public/assets/native-scene/meff/resource_${String(entry).padStart(4, "0")}.bin`,
    import.meta.url,
  ));
  assert.equal(bytes.length, layout.size);
}

console.log("PASS: native seasonal weather strategy and turn weather state");
