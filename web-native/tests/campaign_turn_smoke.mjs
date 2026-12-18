import { readFile } from 'node:fs/promises';
import createEngineModule from '../dist/caocao_core.js';

const asset = (name) => new URL(`../public/assets/native-scene/${name}`, import.meta.url);
const engine = await createEngineModule();
const requestedTurns = Number(process.env.CAOCAO_CAMPAIGN_TURNS ?? 20);
if (!Number.isInteger(requestedTurns) || requestedTurns < 1) {
  throw new Error('CAOCAO_CAMPAIGN_TURNS must be a positive integer');
}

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

function chooseFirstOption(clock) {
  clock.time += 15 * 50;
  engine._cc_engine_update(clock.time);
  engine._cc_engine_set_pointer(220, 204);
  engine._cc_engine_pointer_down();
  engine._cc_engine_pointer_up();
  clock.time += 100;
  engine._cc_engine_update(clock.time);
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

function endPlayerTurnThroughNativeMenu() {
  engine._cc_engine_key_down(0x79);
  engine._cc_engine_key_down(0x27);
  const itemCount = engine._cc_engine_top_menu_item_count(1);
  for (let attempt = 0; attempt < itemCount; attempt += 1) {
    const hovered = engine._cc_engine_top_menu_hovered_item();
    if (engine._cc_engine_top_menu_item_command(1, hovered) === 109) break;
    engine._cc_engine_key_down(0x28);
  }
  engine._cc_engine_key_down(0x0d);
  const command = engine._cc_engine_take_command();
  if (command !== 109) {
    throw new Error(
      `expected end-turn command 109, got ${command}; ` +
      `phase=${engine._cc_engine_story_battle_phase()} ` +
      `ai=${engine._cc_engine_story_battle_ai_active()} ` +
      `ready=${engine._cc_engine_story_player_command_ready()} ` +
      `complete=${engine._cc_engine_story_complete()} ` +
      `scene=${engine._cc_engine_story_scene_mode()} ` +
      `dialogue=${engine._cc_engine_story_dialogue_visible()} ` +
      `choice=${engine._cc_engine_story_choice_visible()} ` +
      `condition=${engine._cc_engine_story_battle_condition_visible()} ` +
      `state109=${engine._cc_engine_top_menu_item_state(1, 2)}`,
    );
  }
}

function stepPendingStoryUi(clock) {
  if (engine._cc_engine_story_choice_visible()) {
    chooseFirstOption(clock);
    return true;
  }
  if (engine._cc_engine_story_party_selection_pending()) {
    confirmPartySelection();
    clock.time += 100;
    engine._cc_engine_update(clock.time);
    return true;
  }
  if (engine._cc_engine_story_dialogue_visible()) {
    engine._cc_engine_story_advance();
  }
  clock.time += 50;
  engine._cc_engine_update(clock.time);
  return false;
}

function waitForPlayerCommand(clock, limit = 200000) {
  for (let step = 0; step < limit; step += 1) {
    const unsupported = engine._cc_engine_story_unsupported_opcode();
    if (unsupported >= 0 && unsupported !== 0xffff) {
      throw new Error(`unsupported opcode ${unsupported} at step ${step}`);
    }
    if (engine._cc_engine_story_player_command_ready() === 1) return step;
    stepPendingStoryUi(clock);
  }
  throw new Error('scenario did not reach a player command');
}

function waitForNextTurn(clock, minimumRound) {
  let sawAi = false;
  for (let step = 0; step < 400000; step += 1) {
    const unsupported = engine._cc_engine_story_unsupported_opcode();
    if (unsupported >= 0 && unsupported !== 0xffff) {
      throw new Error(`unsupported opcode ${unsupported} after end turn at step ${step}`);
    }
    if (engine._cc_engine_story_battle_ai_active() === 1) sawAi = true;
    if (
      engine._cc_engine_story_player_command_ready() === 1 &&
      engine._cc_engine_story_battle_round() >= minimumRound
    ) {
      return { step, sawAi, terminal: 'player' };
    }
    if (engine._cc_engine_story_battle_condition_visible() === 1) {
      return { step, sawAi, terminal: 'condition' };
    }
    if (engine._cc_engine_story_victory_reward_visible() === 1) {
      return { step, sawAi, terminal: 'reward' };
    }
    if (engine._cc_engine_queued_story_selector() >= 0) {
      return { step, sawAi, terminal: 'queued-story' };
    }
    if (engine._cc_engine_story_scene_mode() !== 3) {
      return { step, sawAi, terminal: `scene-${engine._cc_engine_story_scene_mode()}` };
    }
    stepPendingStoryUi(clock);
  }
  const live = { friendly: 0, hostile: 0 };
  const leader = {
    status: engine._cc_engine_story_battle_actor_status(0),
    unit: engine._cc_engine_story_battle_actor_unit(0),
    hp: engine._cc_engine_story_battle_actor_hp(0),
  };
  for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
    if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
    live[slot < 0x23 ? 'friendly' : 'hostile'] += 1;
  }
  // Direct-scenario smoke uses the native default Cao-only identity list and
  // does not perform campaign party selection. Once every deployed friendly
  // has retired, there is no player command to wait for even though a reserve
  // leader can remain status class 1 in the actor table.
  if (!engine._cc_engine_story_battle_ai_active() &&
      engine._cc_engine_story_complete() === 1 && live.friendly === 0) {
    return { step: 400000, sawAi, terminal: 'no-deployed-player' };
  }
  throw new Error(
    `turn ${minimumRound} did not reach a stable boundary: ` +
    JSON.stringify({
      round: engine._cc_engine_story_battle_round(),
      turnLimit: engine._cc_engine_story_battle_turn_limit(),
      live,
      leader,
      phase: engine._cc_engine_story_battle_phase(),
      ai: engine._cc_engine_story_battle_ai_active(),
      ready: engine._cc_engine_story_player_command_ready(),
      complete: engine._cc_engine_story_complete(),
      scene: engine._cc_engine_story_scene_mode(),
      dialogue: engine._cc_engine_story_dialogue_visible(),
      choice: engine._cc_engine_story_choice_visible(),
      condition: engine._cc_engine_story_battle_condition_visible(),
      reward: engine._cc_engine_story_victory_reward_visible(),
      queued: engine._cc_engine_queued_story_selector(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
    }),
  );
}

function assertBattleOccupancy(width, height) {
  const occupied = new Map();
  const actorCount = engine._cc_engine_story_battle_actor_count();
  for (let slot = 0; slot < actorCount; slot += 1) {
    if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
    const x = engine._cc_engine_story_battle_actor_x(slot);
    const y = engine._cc_engine_story_battle_actor_y(slot);
    if (x < 0 || y < 0 || x >= width || y >= height) {
      throw new Error(`live actor ${slot} has out-of-bounds cell ${x},${y}`);
    }
    const cell = `${x},${y}`;
    if (occupied.has(cell)) {
      throw new Error(`live actors ${occupied.get(cell)} and ${slot} overlap at ${cell}`);
    }
    occupied.set(cell, slot);
    const occupancy =
      engine._cc_engine_story_battle_occupancy(y * width + x);
    // The native mover releases its source cell while the first pixel frame is
    // in flight. Actor coordinates intentionally remain on that source cell
    // until the frame completes, so only validate the occupancy plane at a
    // stable boundary. Duplicate live-actor coordinates are still invalid.
    if (occupancy !== slot && engine._cc_engine_story_battle_phase() !== 2) {
      const occupants = [];
      for (
        let candidate = 0;
        candidate < actorCount;
        candidate += 1
      ) {
        if (
          engine._cc_engine_story_battle_actor_status(candidate) === 2 &&
          engine._cc_engine_story_battle_actor_x(candidate) === x &&
          engine._cc_engine_story_battle_actor_y(candidate) === y
        ) {
          occupants.push(candidate);
        }
      }
      throw new Error(
        `occupancy mismatch for live actor ${slot} at ${cell}: ` +
        `cell=${occupancy}, round=${engine._cc_engine_story_battle_round()}, ` +
        `occupants=${occupants.join(',')}, ` +
        `units=${occupants.map((candidate) =>
          engine._cc_engine_story_battle_actor_unit(candidate)).join(',')}, ` +
        `occupantStatus=${occupancy < actorCount
          ? engine._cc_engine_story_battle_actor_status(occupancy)
          : 'none'}, ` +
        `opcode=${engine._cc_engine_story_last_executed_opcode()}, ` +
        `recent=${Array.from(
          { length: 8 },
          (_, index) => engine._cc_engine_story_recent_executed_opcode(index),
        ).join(',')}`,
      );
    }
  }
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
  const clock = { time: 6000 };
  waitForPlayerCommand(clock);
  assertBattleOccupancy(map.width, map.height);
  const turns = [];
  for (let turn = 0; turn < requestedTurns; turn += 1) {
    const beforeRound = engine._cc_engine_story_battle_round();
    endPlayerTurnThroughNativeMenu();
    const result = waitForNextTurn(clock, beforeRound + 1);
    if (!result.sawAi) {
      throw new Error(`turn ${beforeRound} ended without entering the shared AI controller`);
    }
    assertBattleOccupancy(map.width, map.height);
    turns.push({ beforeRound, ...result });
    if (result.terminal !== 'player') break;
  }
  return {
    actorCount: engine._cc_engine_story_battle_actor_count(),
    turns,
  };
}

const failures = [];
const passed = [];
for (const entry of scenarios) {
  try {
    const state = await runScenario(entry);
    passed.push({
      script: entry.script,
      actors: state.actorCount,
      turns: state.turns.map((turn) => `${turn.beforeRound}->${turn.terminal}`),
    });
  } catch (error) {
    failures.push(`${entry.script}: ${error.message}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  throw new Error(`${failures.length}/${scenarios.length} scenarios failed turn smoke`);
}
const completedTurns = passed.reduce((total, result) => total + result.turns.length, 0);
const terminalCounts = passed.reduce((counts, result) => {
  const terminal = result.turns.at(-1)?.split('->').at(-1) ?? 'none';
  counts[terminal] = (counts[terminal] ?? 0) + 1;
  return counts;
}, {});
if (process.env.CAOCAO_CAMPAIGN_VERBOSE === '1') {
  console.log(JSON.stringify({ requestedTurns, scenarios: passed.length, results: passed }, null, 2));
}
console.log(
  `PASS: ${passed.length} native scenarios advanced through up to ` +
  `${requestedTurns} end-turn command(s); ${completedTurns} turn transitions executed; ` +
  `terminals=${JSON.stringify(terminalCounts)}`,
);
