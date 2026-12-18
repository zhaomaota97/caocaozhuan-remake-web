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
  .filter((entry) => !process.env.CAOCAO_SCENARIO_ONLY ||
    entry.script.toLowerCase() === process.env.CAOCAO_SCENARIO_ONLY.toLowerCase())
  .sort((left, right) => left.script.localeCompare(right.script));

function startApplicationAndStory(entry) {
  engine._cc_engine_reset(1000);
  engine._cc_engine_media_finished(0, 2000);
  engine._cc_engine_update(5000);
  engine._cc_engine_media_finished(1, 6000);
  // Native direct-scenario entry does not run the campaign party-selection
  // handoff; install the E-partition default Cao-only identity list after the
  // application reset and immediately before its story start boundary.
  if (engine._cc_engine_prepare_direct_scenario(entry.map_id) !== 1) {
    throw new Error(`failed to prepare direct scenario ${entry.map_id}`);
  }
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

  startApplicationAndStory(entry);
  let time = 6000;
  for (let step = 0; step < 200000; step += 1) {
    const unsupported = engine._cc_engine_story_unsupported_opcode();
    if (unsupported >= 0 && unsupported !== 0xffff) {
      throw new Error(`unsupported opcode ${unsupported} at step ${step}`);
    }
    if (engine._cc_engine_story_player_command_ready() === 1) {
      const width = engine._cc_engine_story_battle_width();
      const height = engine._cc_engine_story_battle_height();
      const occupied = new Map();
      for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
        if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
        const x = engine._cc_engine_story_battle_actor_x(slot);
        const y = engine._cc_engine_story_battle_actor_y(slot);
        if (x < 0 || y < 0 || x >= width || y >= height) {
          throw new Error(`live actor ${slot} has invalid cell ${x},${y}`);
        }
        const cell = `${x},${y}`;
        if (occupied.has(cell)) {
          throw new Error(`live actors ${occupied.get(cell)} and ${slot} overlap at ${cell}`);
        }
        occupied.set(cell, slot);
        if (engine._cc_engine_story_battle_occupancy(y * width + x) !== slot) {
          throw new Error(`live actor ${slot} is missing from occupancy at ${cell}`);
        }
      }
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
    const actorState = [];
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      const status = engine._cc_engine_story_battle_actor_status(slot);
      if (status === 0) continue;
      actorState.push({
        slot,
        status,
        unit: engine._cc_engine_story_battle_actor_unit(slot),
        affiliation: engine._cc_engine_story_battle_actor_affiliation(slot),
        x: engine._cc_engine_story_battle_actor_x(slot),
        y: engine._cc_engine_story_battle_actor_y(slot),
        hp: engine._cc_engine_story_battle_actor_hp(slot),
      });
    }
    const records = [];
    for (let index = 0; index < 0x72; index += 1) {
      const unit = engine._cc_engine_story_scenario_record_unit(index);
      if (unit === 0xffffffff || unit === 0xffff) continue;
      records.push({
        index,
        unit,
        x: engine._cc_engine_story_scenario_record_coordinate(index, 0),
        y: engine._cc_engine_story_scenario_record_coordinate(index, 1),
      });
    }
    failures.push(
      `${entry.script}: ${error.message}; ` +
      `scene=${engine._cc_engine_story_scene_mode()} ` +
      `phase=${engine._cc_engine_story_battle_phase()} ` +
      `complete=${engine._cc_engine_story_complete()} ` +
      `actors=${JSON.stringify(actorState)} ` +
      `records=${JSON.stringify(records)}`,
    );
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  throw new Error(`${failures.length}/${scenarios.length} scenarios failed`);
}
console.log(`PASS: ${passed.length} native scenarios reached the first player command`);
