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
const story = (body) => {
  const segment = Buffer.concat([u16(1), branch(body)]);
  return Buffer.concat([
    Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
    u32(14),
    segment,
  ]);
};

const engine = await createEngineModule();
const loadBlob = async (name, loader) => {
  const bytes = await readFile(
    new URL(`../public/assets/native-scene/${name}`, import.meta.url),
  );
  const pointer = engine._malloc(bytes.length);
  engine.HEAPU8.set(bytes, pointer);
  try {
    assert.equal(loader(pointer, bytes.length), 1,
      engine.UTF8ToString(engine._cc_engine_story_error()));
  } finally {
    engine._free(pointer);
  }
  return bytes;
};
const loadStory = async (name) => {
  const bytes = await readFile(
    new URL(`../public/assets/native-scene/${name}`, import.meta.url),
  );
  const pointer = engine._malloc(bytes.length);
  engine.HEAPU8.set(bytes, pointer);
  try {
    assert.equal(engine._cc_engine_story_load_queued(pointer, bytes.length), 1,
      engine.UTF8ToString(engine._cc_engine_story_error()));
  } finally {
    engine._free(pointer);
  }
};
const activateTopMenuCommand = (root, command) => {
  engine._cc_engine_key_down(0x79);
  for (let index = 0; index < root; index += 1) {
    engine._cc_engine_key_down(0x27);
  }
  const count = engine._cc_engine_top_menu_item_count(root);
  let found = false;
  for (let attempt = 0; attempt < count; attempt += 1) {
    const hovered = engine._cc_engine_top_menu_hovered_item();
    if (engine._cc_engine_top_menu_item_command(root, hovered) === command &&
        engine._cc_engine_top_menu_item_state(root, hovered) === 0) {
      found = true;
      break;
    }
    engine._cc_engine_key_down(0x28);
  }
  assert.equal(found, true, `top-menu command ${command} must be enabled`);
  engine._cc_engine_key_down(0x0d);
};

await loadBlob('battle-data.bin', (pointer, size) =>
  engine._cc_engine_story_load_battle_data(pointer, size));
await loadBlob('combat-data.bin', (pointer, size) =>
  engine._cc_engine_story_load_combat_data(pointer, size));
const terrain = await readFile(
  new URL('../public/assets/native-scene/S_00-terrain.bin', import.meta.url),
);
const terrainWidth = terrain[0] | (terrain[1] << 8);
const terrainHeight = terrain[2] | (terrain[3] << 8);
const terrainPointer = engine._malloc(terrainWidth * terrainHeight);
engine.HEAPU8.set(terrain.subarray(4), terrainPointer);
assert.equal(engine._cc_engine_story_load_battle_terrain(
  terrainPointer,
  terrainWidth * terrainHeight,
  terrainWidth,
  terrainHeight,
), 1);
engine._free(terrainPointer);

const emptyStory = story(Buffer.from(u16(0)));
const emptyPointer = engine._malloc(emptyStory.length);
engine.HEAPU8.set(emptyStory, emptyPointer);
assert.equal(engine._cc_engine_story_load(emptyPointer, emptyStory.length), 1,
  engine.UTF8ToString(engine._cc_engine_story_error()));
engine._free(emptyPointer);

engine._cc_engine_reset(0);
engine._cc_engine_media_finished(0, 0);
engine._cc_engine_update(3000);
engine._cc_engine_media_finished(1, 3000);
engine._cc_engine_set_pointer(
  engine._cc_engine_menu_button_x(0) + 1,
  engine._cc_engine_menu_button_y(0) + 1,
);
engine._cc_engine_pointer_down();
engine._cc_engine_pointer_up();

let now = 3000;
for (let step = 0; step < 50 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
  now += 50;
  engine._cc_engine_update(now);
}
assert.equal(engine._cc_engine_queued_story_selector(), 1);
await loadStory('S_00.eex');
for (let step = 0; step < 30000 && engine._cc_engine_story_player_command_ready() === 0; step += 1) {
  if (engine._cc_engine_story_dialogue_visible() !== 0) {
    engine._cc_engine_story_advance();
  }
  now += 50;
  engine._cc_engine_update(now);
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
}
assert.equal(engine._cc_engine_story_player_command_ready(), 1);
assert.equal(engine._cc_engine_story_scene_mode(), 3);
assert.equal(engine._cc_engine_small_map_visible(), 1,
  '0x44D092 opens SmallMap automatically when the battle surfaces are ready');

let smallMapItem = -1;
for (let index = 0; index < engine._cc_engine_top_menu_item_count(2); index += 1) {
  if (engine._cc_engine_top_menu_item_command(2, index) === 108) {
    smallMapItem = index;
    break;
  }
}
assert.notEqual(smallMapItem, -1);
assert.equal(engine._cc_engine_top_menu_item_state(2, smallMapItem), 0);
activateTopMenuCommand(2, 108);
assert.equal(engine._cc_engine_small_map_visible(), 0);
engine._cc_engine_update(now);
assert.equal(engine._cc_engine_small_map_visible(), 0,
  'the native one-shot flag must not reopen a manually closed SmallMap');

activateTopMenuCommand(2, 108);
assert.equal(engine._cc_engine_small_map_visible(), 1);

const mapWidth = engine._cc_engine_story_battle_width();
const mapHeight = engine._cc_engine_story_battle_height();
assert.equal(engine._cc_engine_small_map_client_width(), mapWidth * 6);
assert.equal(engine._cc_engine_small_map_client_height(), mapHeight * 6);
assert.equal(engine._cc_engine_small_map_window_width(), mapWidth * 6 + 6);
assert.equal(engine._cc_engine_small_map_window_height(), mapHeight * 6 + 29);
assert.equal(engine._cc_engine_window_width(),
  engine._cc_engine_small_map_window_x() +
  engine._cc_engine_small_map_window_width());

const clientX = engine._cc_engine_small_map_client_x();
const clientY = engine._cc_engine_small_map_client_y();
let viewportX = engine._cc_engine_small_map_viewport_x() - clientX;
let viewportY = engine._cc_engine_small_map_viewport_y() - clientY;
const viewportWidth = engine._cc_engine_small_map_viewport_width();
const viewportHeight = engine._cc_engine_small_map_viewport_height();
const maxViewportX = engine._cc_engine_small_map_client_width() - viewportWidth;
const maxViewportY = engine._cc_engine_small_map_client_height() - viewportHeight;
const cameraX = engine._cc_engine_story_battle_camera_x();
const cameraY = engine._cc_engine_story_battle_camera_y();
const directionX = viewportX < maxViewportX ? 1 : -1;
const directionY = viewportY < maxViewportY ? 1 : -1;
const pointerX = clientX + viewportX + Math.trunc(viewportWidth / 2);
const pointerY = clientY + viewportY + Math.trunc(viewportHeight / 2);
engine._cc_engine_set_small_map_pointer(pointerX, pointerY);
engine._cc_engine_pointer_down();
assert.equal(engine._cc_engine_small_map_dragging(), 1);
engine._cc_engine_set_small_map_pointer(
  pointerX + directionX * 6,
  pointerY + directionY * 6,
);
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_small_map_dragging(), 0);
assert.equal(
  engine._cc_engine_story_battle_camera_x(),
  cameraX + directionX * 48,
);
assert.equal(
  engine._cc_engine_story_battle_camera_y(),
  cameraY + directionY * 48,
);

const closeX = engine._cc_engine_small_map_close_x() + 2;
const closeY = engine._cc_engine_small_map_close_y() + 2;
engine._cc_engine_set_small_map_pointer(closeX, closeY);
engine._cc_engine_pointer_down();
assert.equal(engine._cc_engine_small_map_close_pressed(), 1);
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_small_map_visible(), 0);
engine._cc_engine_update(now + 50);
assert.equal(engine._cc_engine_small_map_visible(), 0,
  'closing the SmallMap window keeps it closed for the current battle');
assert.equal(engine._cc_engine_window_width(), 646);

console.log('PASS: native SmallMap state, geometry, drag mapping and close behavior');
