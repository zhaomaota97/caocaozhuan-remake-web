import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const s00 = await readFile(new URL("../public/assets/native-scene/S_00.eex", import.meta.url));
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("http://127.0.0.1:5175/", { waitUntil: "networkidle" });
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
    render();
  }, [...s00]);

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
    return {
      cell: [engine._cc_engine_story_battle_hover_x(), engine._cc_engine_story_battle_hover_y()],
      infoVisible: engine._cc_engine_story_battle_unit_information_visible(),
      infoSlot: engine._cc_engine_story_battle_unit_information_slot(),
      infoX: engine._cc_engine_story_battle_unit_information_x(),
      infoY: engine._cc_engine_story_battle_unit_information_y(),
      infoNameSize: engine._cc_engine_story_battle_unit_information_name_size(),
      adaptation: engine._cc_engine_story_battle_unit_information_adaptation(),
      dataset: document.querySelector("#game-window").dataset.battleUnitInfo,
    };
  });
  assert.deepEqual(hovered.cell, [target.worldX, target.worldY]);
  assert.equal(hovered.infoVisible, 1);
  assert.equal(hovered.infoSlot, target.slot);
  assert.ok(hovered.infoX >= 0 && hovered.infoY >= 0);
  assert.ok(hovered.infoNameSize > 0);
  assert.ok(hovered.adaptation >= 0 && hovered.adaptation <= 0xff);
  assert.equal(hovered.dataset, "1");
  if (process.env.CC_CAPTURE_PATH) {
    await page.screenshot({ path: process.env.CC_CAPTURE_PATH, fullPage: true });
  }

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
    for (let index = 0; index < width * height; index += 1) {
      if (engine._cc_engine_story_battle_move_cell(index) === 0) continue;
      const x = index % width;
      const y = Math.trunc(index / width);
      if (x === originX && y === originY) continue;
      const viewX = x * 48 - engine._cc_engine_story_battle_camera_x();
      const viewY = y * 48 - engine._cc_engine_story_battle_camera_y();
      if (viewX < 0 || viewX >= 640 || viewY < 0 || viewY >= 400) continue;
      const canvas = document.querySelector("#game-window");
      const bounds = canvas.getBoundingClientRect();
      return {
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
    return null;
  }, target.slot);
  assert.ok(destination);
  await page.mouse.click(destination.x, destination.y);
  await page.waitForTimeout(120);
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

  const emptyPoint = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (engine._cc_engine_story_battle_occupancy(y * width + x) !== 0xff) continue;
        const viewX = x * 48 - engine._cc_engine_story_battle_camera_x();
        const viewY = y * 48 - engine._cc_engine_story_battle_camera_y();
        if (viewX < 0 || viewX >= 640 || viewY < 0 || viewY >= 400) continue;
        const canvas = document.querySelector("#game-window");
        const bounds = canvas.getBoundingClientRect();
        return {
          x: bounds.left + (
            viewX + engine._cc_engine_client_origin_x() + 24
          ) * bounds.width / canvas.width,
          y: bounds.top + (
            viewY + engine._cc_engine_client_origin_y() + 40 + 24
          ) * bounds.height / canvas.height,
        };
      }
    }
    return null;
  });
  assert.ok(emptyPoint);
  await page.mouse.move(emptyPoint.x, emptyPoint.y);
  await page.waitForTimeout(100);
  const cleared = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      visible: engine._cc_engine_story_battle_unit_information_visible(),
      dataset: document.querySelector("#game-window").dataset.battleUnitInfo,
    };
  });
  assert.equal(cleared.visible, 0);
  assert.equal(cleared.dataset, "0");
  assert.deepEqual(pageErrors, []);
  console.log(`PASS: battle hover row, ${selected.moveCells} move cells, ${selected.attackCells} attack cells and movement cancellation`);
} finally {
  await browser.close();
}
