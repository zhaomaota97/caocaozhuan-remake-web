import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const s00 = await readFile(new URL("../public/assets/native-scene/S_00.eex", import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? "http://127.0.0.1:5175/";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.caocaoWebTarget);

  await page.evaluate(async (bytes) => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();

    let time = performance.now();
    for (let step = 0; step < 30000 && !engine._cc_engine_story_choice_visible(); step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    if (engine._cc_engine_story_choice_visible()) {
      time += 15 * 50;
      engine._cc_engine_update(time);
      engine._cc_engine_set_pointer(220, 204);
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      time += 100;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 30000 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }

    const source = Uint8Array.from(bytes);
    const pointer = engine._malloc(source.length);
    engine.HEAPU8.set(source, pointer);
    const loaded = engine._cc_engine_story_load_queued(pointer, source.length);
    engine._free(pointer);
    if (loaded === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    for (let step = 0; step < 30000 && engine._cc_engine_story_scene_mode() !== 3; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 30000 && engine._cc_engine_story_dialogue_visible(); step += 1) {
      engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 60000; step += 1) {
      if (
        engine._cc_engine_story_dialogue_visible() === 0 &&
        engine._cc_engine_story_player_command_ready() === 1
      ) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    render();
  }, [...s00]);

  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_pmap_resource()),
    0,
    'native 0x413D13 normalizes the S_00 map sentinel to map zero',
  );
  await page.waitForFunction(() => window.caocaoWebTarget.scene.battleMap !== null);
  await page.waitForFunction(
    () => !window.caocaoWebTarget.scene.battleEntryTitlePending &&
      !window.caocaoWebTarget.scene.battleEntryTitle,
    null,
    { timeout: 5000 },
  );
  await page.evaluate(() => window.caocaoWebTarget.render());
  assert.equal(
    await page.locator('#game-window').getAttribute('data-battle-map-ready'),
    '1',
  );

  const target = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    let slot = -1;
    let worldX = -1;
    let worldY = -1;
    for (let index = 0; index < engine._cc_engine_story_battle_actor_count(); index += 1) {
      if (engine._cc_engine_story_battle_actor_status(index) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(index);
      const y = engine._cc_engine_story_battle_actor_y(index);
      if (x >= engine._cc_engine_story_battle_width() ||
          y >= engine._cc_engine_story_battle_height()) continue;
      slot = index;
      worldX = x;
      worldY = y;
      break;
    }
    if (slot >= 0) {
      const maxCameraX = Math.max(0, engine._cc_engine_story_battle_width() * 48 - 640);
      const maxCameraY = Math.max(0, engine._cc_engine_story_battle_height() * 48 - 400);
      const targetCameraX = Math.max(0, Math.min(maxCameraX, (worldX - 6) * 48));
      const targetCameraY = Math.max(0, Math.min(maxCameraY, (worldY - 4) * 48));
      while (engine._cc_engine_story_battle_camera_x() > targetCameraX) {
        engine._cc_engine_story_scroll_battlefield(-1, 0);
      }
      while (engine._cc_engine_story_battle_camera_x() < targetCameraX) {
        engine._cc_engine_story_scroll_battlefield(1, 0);
      }
      while (engine._cc_engine_story_battle_camera_y() > targetCameraY) {
        engine._cc_engine_story_scroll_battlefield(0, -1);
      }
      while (engine._cc_engine_story_battle_camera_y() < targetCameraY) {
        engine._cc_engine_story_scroll_battlefield(0, 1);
      }
    }
    const canvas = document.querySelector("#game-window");
    const bounds = canvas.getBoundingClientRect();
    const point = (x, y) => ({
      x: bounds.left + (
        x * 48 - engine._cc_engine_story_battle_camera_x() +
        engine._cc_engine_client_origin_x() + 24
      ) * bounds.width / canvas.width,
      y: bounds.top + (
        y * 48 - engine._cc_engine_story_battle_camera_y() +
        engine._cc_engine_client_origin_y() + 40 + 24
      ) * bounds.height / canvas.height,
    });
    return { slot, worldX, worldY, point: point(worldX, worldY) };
  });
  assert.notEqual(target.slot, -1);

  await page.mouse.move(target.point.x, target.point.y);
  await page.waitForTimeout(100);
  const hovered = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [engine._cc_engine_story_battle_hover_x(), engine._cc_engine_story_battle_hover_y()];
  });
  assert.deepEqual(hovered, [target.worldX, target.worldY]);

  const beforeSelection = await page.evaluate(() => {
    const canvas = document.querySelector("#game-window");
    return Array.from(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data);
  });
  await page.mouse.click(target.point.x, target.point.y);
  await page.waitForTimeout(100);

  const selected = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    let moveCells = 0;
    let attackCells = 0;
    for (let index = 0; index < width * height; index += 1) {
      moveCells += engine._cc_engine_story_battle_move_cell(index) !== 0 ? 1 : 0;
      attackCells += engine._cc_engine_story_battle_attack_cell(index) !== 0 ? 1 : 0;
    }
    const canvas = document.querySelector("#game-window");
    const after = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    return {
      slot: engine._cc_engine_story_battle_selected_slot(),
      phase: engine._cc_engine_story_battle_phase(),
      moveCells,
      attackCells,
      after: Array.from(after),
    };
  });
  assert.equal(selected.slot, target.slot);
  assert.equal(selected.phase, 1);
  assert.ok(selected.moveCells > 0);
  assert.ok(selected.attackCells > 0);
  let changedPixels = 0;
  for (let index = 0; index < selected.after.length; index += 4) {
    if (
      beforeSelection[index] !== selected.after[index] ||
      beforeSelection[index + 1] !== selected.after[index + 1] ||
      beforeSelection[index + 2] !== selected.after[index + 2]
    ) changedPixels += 1;
  }
  assert.ok(changedPixels > 1000, `range overlays changed only ${changedPixels} pixels`);

  const destination = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const originX = engine._cc_engine_story_battle_actor_x(slot);
    const originY = engine._cc_engine_story_battle_actor_y(slot);
    let result = null;
    let bestDistance = -1;
    for (let index = 0; index < width * height; index += 1) {
      if (engine._cc_engine_story_battle_move_cell(index) === 0) continue;
      const x = index % width;
      const y = Math.trunc(index / width);
      if (x === originX && y === originY) continue;
      const viewX = x * 48 - engine._cc_engine_story_battle_camera_x();
      const viewY = y * 48 - engine._cc_engine_story_battle_camera_y();
      if (viewX < 0 || viewX >= 640 || viewY < 0 || viewY >= 400) continue;
      const distance = Math.abs(x - originX) + Math.abs(y - originY);
      if (distance <= bestDistance) continue;
      bestDistance = distance;
      const canvas = document.querySelector("#game-window");
      const bounds = canvas.getBoundingClientRect();
      result = {
        worldX: x,
        worldY: y,
        viewX,
        viewY,
        x: bounds.left + (
          viewX +
          engine._cc_engine_client_origin_x() + 24
        ) * bounds.width / canvas.width,
        y: bounds.top + (
          viewY +
          engine._cc_engine_client_origin_y() + 40 + 24
        ) * bounds.height / canvas.height,
      };
    }
    return result;
  }, target.slot);
  assert.ok(destination);
  await page.mouse.click(destination.x, destination.y);
  await page.waitForTimeout(10);
  const moving = await page.evaluate((slot) => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      phase: engine._cc_engine_story_battle_phase(),
      selectedSlot: engine._cc_engine_story_battle_selected_slot(),
      x: engine._cc_engine_story_battle_actor_x(slot),
      y: engine._cc_engine_story_battle_actor_y(slot),
      hoverX: engine._cc_engine_story_battle_hover_x(),
      hoverY: engine._cc_engine_story_battle_hover_y(),
      drawX: engine._cc_engine_story_battle_actor_draw_x(slot),
      drawY: engine._cc_engine_story_battle_actor_draw_y(slot),
    };
  }, target.slot);
  assert.equal(moving.phase, 2);
  assert.equal(moving.selectedSlot, target.slot);
  assert.deepEqual([moving.x, moving.y], [target.worldX, target.worldY]);

  await page.mouse.click(destination.x, destination.y, { button: "right" });
  await page.waitForTimeout(100);
  const cancelled = await page.evaluate((slot) => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      phase: engine._cc_engine_story_battle_phase(),
      selectedSlot: engine._cc_engine_story_battle_selected_slot(),
      x: engine._cc_engine_story_battle_actor_x(slot),
      y: engine._cc_engine_story_battle_actor_y(slot),
      cursor: document.querySelector("#game-window").style.cursor,
    };
  }, target.slot);
  assert.equal(cancelled.phase, 0);
  assert.equal(cancelled.selectedSlot, -1);
  assert.deepEqual([cancelled.x, cancelled.y], [target.worldX, target.worldY]);
  assert.notEqual(cancelled.cursor, "pointer");
  assert.deepEqual(pageErrors, []);
  console.log(`PASS: battle hover, ${selected.moveCells} move cells, ${selected.attackCells} attack cells and movement cancellation`);
} finally {
  await browser.close();
}
