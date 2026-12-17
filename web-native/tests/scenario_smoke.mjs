import { readFile } from 'node:fs/promises';
import createEngineModule from '../dist/caocao_core.js';

const asset = (name) => new URL(`../public/assets/native-scene/${name}`, import.meta.url);
const engine = await createEngineModule();

async function loadBlob(path, loader) {
  const bytes = await readFile(path);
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

await loadBlob(asset('battle-data.bin'), engine._cc_engine_story_load_battle_data);
await loadBlob(asset('combat-data.bin'), engine._cc_engine_story_load_combat_data);
await loadBlob(
  asset('effect-learning.bin'),
  engine._cc_engine_story_load_effect_learning,
);

const links = JSON.parse(await readFile(
  new URL('../../data/mappings/scenario-resource-links.json', import.meta.url),
));
const terrainIndex = JSON.parse(
  new TextDecoder().decode(await readFile(
    new URL('../public/assets/native-scene/map-data/native-terrain-index.json', import.meta.url),
  )).replace(/^\uFEFF/, ''),
);
const scenarios = links
  .filter((entry) => /^S_\d\d\.eex$/i.test(entry.script))
  .sort((left, right) => left.script.localeCompare(right.script));

function startApplicationAndStory() {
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
  if (engine._cc_engine_take_command() !== 1027) {
    throw new Error('new-game command was not emitted');
  }
}

function chooseFirstOption() {
  engine._cc_engine_set_pointer(220, 204);
  engine._cc_engine_pointer_down();
  engine._cc_engine_pointer_up();
}

function confirmPartySelection() {
  const required = engine._cc_engine_story_party_selection_required();
  for (
    let index = 0;
    index < engine._cc_engine_story_party_candidate_count() &&
      engine._cc_engine_story_party_selected_count() < required;
    index += 1
  ) {
    if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
      engine._cc_engine_story_party_toggle(index);
    }
  }
  if (!engine._cc_engine_story_party_confirm_enabled()) {
    throw new Error('party selection cannot be confirmed');
  }
  engine._cc_engine_story_party_confirm();
}

async function runScenario(entry) {
  const map = terrainIndex[String(entry.map_id)];
  if (!map) throw new Error(`missing terrain index for map ${entry.map_id}`);
  const bytes = await readFile(asset(entry.script));
  const pointer = engine._malloc(bytes.length);
  try {
    engine.HEAPU8.set(bytes, pointer);
    if (engine._cc_engine_story_load(pointer, bytes.length) !== 1) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
  } finally {
    engine._free(pointer);
  }

  engine._cc_engine_story_set_battle_map(map.width, map.height);
  const terrain = Uint8Array.from(map.terrain.value);
  const terrainPointer = engine._malloc(terrain.length);
  try {
    engine.HEAPU8.set(terrain, terrainPointer);
    if (engine._cc_engine_story_load_battle_terrain(
      terrainPointer,
      terrain.length,
      map.width,
      map.height,
    ) !== 1) {
      throw new Error('terrain load failed');
    }
  } finally {
    engine._free(terrainPointer);
  }

  startApplicationAndStory();
  let time = 6000;
  for (let step = 0; step < 200000; step += 1) {
    const unsupported = engine._cc_engine_story_unsupported_opcode();
    if (unsupported >= 0 && unsupported !== 0xffff) {
      throw new Error(`unsupported opcode ${unsupported} at step ${step}`);
    }
    if (engine._cc_engine_story_player_command_ready() === 1) {
      return {
        step,
        sceneMode: engine._cc_engine_story_scene_mode(),
        actors: engine._cc_engine_story_battle_actor_count(),
      };
    }
    if (engine._cc_engine_story_choice_visible()) {
      time += 15 * 50;
      engine._cc_engine_update(time);
      chooseFirstOption();
      time += 100;
      engine._cc_engine_update(time);
      continue;
    }
    if (engine._cc_engine_story_party_selection_pending()) {
      confirmPartySelection();
      time += 100;
      engine._cc_engine_update(time);
      continue;
    }
    if (engine._cc_engine_story_dialogue_visible()) {
      engine._cc_engine_story_advance();
    }
    time += 50;
    engine._cc_engine_update(time);
  }
  throw new Error('scenario did not reach the first player command');
}

const failures = [];
const passed = [];
for (const entry of scenarios) {
  try {
    const state = await runScenario(entry);
    passed.push(`${entry.script} step=${state.step} actors=${state.actors}`);
  } catch (error) {
    failures.push(`${entry.script}: ${error.message}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  throw new Error(`${failures.length}/${scenarios.length} scenarios failed`);
}
console.log(`PASS: ${passed.length} native scenarios reached the first player command`);
