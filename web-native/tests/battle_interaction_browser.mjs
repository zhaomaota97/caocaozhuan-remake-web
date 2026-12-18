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

  const dialogueTails = await page.evaluate(() => {
    const { engine, render, scene } = window.caocaoWebTarget;
    let liveUnit = 0xffff;
    for (let index = 0; index < engine._cc_engine_story_battle_actor_count(); index += 1) {
      if (engine._cc_engine_story_battle_actor_status(index) === 2) {
        liveUnit = engine._cc_engine_story_battle_actor_unit(index);
        break;
      }
    }
    if (liveUnit === 0xffff) throw new Error('expected a live battle actor');
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const pointer = engine._malloc(2);
    engine.HEAPU8.set([0x41, 0], pointer);
    const samples = [];
    for (const unit of [0, liveUnit]) {
      engine._cc_engine_story_test_begin_dialogue(pointer, unit, 0, 0);
      render();
      const paneRight = engine._cc_engine_story_dialogue_pane_right() !== 0;
      const panelX = engine._cc_engine_client_origin_x() +
        engine._cc_engine_story_dialogue_x();
      const panelY = engine._cc_engine_client_origin_y() +
        engine._cc_engine_story_dialogue_y();
      const tile = paneRight ? scene.tailRight : scene.tailLeft;
      const pixels = tile.getContext('2d').getImageData(0, 0, 16, 16).data;
      for (let offset = 0; offset < pixels.length; offset += 4) {
        if (pixels[offset + 3] === 0) continue;
        const index = offset / 4;
        samples.push({
          paneRight,
          expected: Array.from(pixels.slice(offset, offset + 3)),
          actual: Array.from(context.getImageData(
            panelX + (paneRight ? 336 : 80) + index % 16,
            panelY + 60 + Math.trunc(index / 16),
            1,
            1,
          ).data.slice(0, 3)),
        });
        break;
      }
      for (let step = 0; step < 2 && engine._cc_engine_story_dialogue_visible(); step += 1) {
        engine._cc_engine_story_advance();
      }
      render();
    }
    engine._free(pointer);
    return samples;
  });
  assert.equal(dialogueTails.length, 2);
  assert.deepEqual(
    dialogueTails.map((sample) => sample.paneRight),
    [false, true],
    'unit zero forces the left pane and a nonzero record toggles to the right pane',
  );
  for (const sample of dialogueTails) {
    assert.deepEqual(sample.actual, sample.expected);
  }

  const battleText = await page.evaluate(() => {
    const { engine, render, scene } = window.caocaoWebTarget;
    let slot = -1;
    let unit = 0xffff;
    for (let index = 0; index < engine._cc_engine_story_battle_actor_count(); index += 1) {
      if (engine._cc_engine_story_battle_actor_status(index) !== 2) continue;
      slot = index;
      unit = engine._cc_engine_story_battle_actor_unit(index);
      break;
    }
    if (slot < 0) throw new Error('expected a live battle actor');
    const pointer = engine._malloc(3);
    engine.HEAPU8.set([0x41, 0x42, 0], pointer);
    engine._cc_engine_story_test_begin_battle_message(pointer, unit, unit);
    engine._free(pointer);
    render();

    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const unitX = engine._cc_engine_story_battle_actor_x(slot);
    const unitY = engine._cc_engine_story_battle_actor_y(slot);
    const columns = engine._cc_engine_story_battle_width() & 0xff;
    const rows = engine._cc_engine_story_battle_height() & 0xff;
    const halfRows = Math.trunc(rows / 2) & 0xff;
    const worldWidth = engine._cc_engine_story_battle_width() * 0x30;
    const cameraY = engine._cc_engine_story_battle_camera_y();
    const cameraX = engine._cc_engine_story_battle_camera_x();
    const deltaX = (unitX - (Math.trunc(cameraX / 0x30) & 0xff)) & 0xff;
    const deltaY = (unitY - (Math.trunc(cameraY / 0x30) & 0xff)) & 0xff;
    let panelX;
    let panelY;
    let captureX;
    let captureY;
    let orientation;
    if (deltaX < 2 || columns - 2 <= deltaX) {
      if (deltaX < 2) {
        captureX = (deltaX + 1) * 0x30;
        panelX = captureX + 0x10;
        orientation = 3;
      } else {
        panelX = deltaX * 0x30 - 0x1c0;
        captureX = deltaX * 0x30 - 0x10;
        orientation = 1;
      }
      panelY = deltaY < halfRows
        ? deltaY * 0x30 + 8
        : (deltaY + 1) * 0x30 - 0x68;
      captureY = deltaY * 0x30 + 0x10;
    } else {
      if (deltaX * 0x30 < 200) {
        panelX = (deltaX - 1) * 0x30 + 8;
      } else if ((deltaX + 1) * 0x30 + 200 < worldWidth) {
        panelX = deltaX * 0x30 - 0xb8;
      } else {
        panelX = (columns - 1) * 0x30 - 0x1b8;
      }
      captureX = deltaX * 0x30 + 0x10;
      if (deltaY < halfRows) {
        captureY = (deltaY + 1) * 0x30;
        panelY = captureY + 0x10;
        orientation = 0;
      } else {
        panelY = deltaY * 0x30 - 0x70;
        captureY = deltaY * 0x30 - 0x10;
        orientation = 2;
      }
    }
    const expected = {
      panelX,
      panelY: panelY + engine._cc_engine_story_battle_view_top(),
      captureX,
      captureY: captureY + engine._cc_engine_story_battle_view_top(),
      orientation,
    };
    const panel = canvas.dataset.storyDialoguePanel.split(',').map(Number);
    const layout = {
      panelX: panel[0],
      panelY: panel[1],
      captureX: Number(canvas.dataset.storyDialoguePointer.split(',')[0]),
      captureY: Number(canvas.dataset.storyDialoguePointer.split(',')[1]),
      orientation: Number(canvas.dataset.storyDialoguePointer.split(',')[2]),
    };
    const palette = new Uint8Array(scene.palette);
    const expectedSurface = [
      palette[0x12 * 3 + 1] & 0xf0,
      palette[0x12 * 3 + 2] & 0xf0,
      palette[0x12 * 3] & 0xf0,
    ];
    const pixels = context.getImageData(
      clientX + layout.panelX, clientY + layout.panelY, 432, 96,
    ).data;
    let surfacePixels = 0;
    let blackPixels = 0;
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset] === expectedSurface[0] &&
          pixels[offset + 1] === expectedSurface[1] &&
          pixels[offset + 2] === expectedSurface[2]) surfacePixels += 1;
      if (pixels[offset] === 0 && pixels[offset + 1] === 0 &&
          pixels[offset + 2] === 0) blackPixels += 1;
    }

    const tile = layout.orientation === 0 || layout.orientation === 2
      ? scene.battleTextPointerVertical
      : scene.battleTextPointerHorizontal;
    const tilePixels = tile.getContext('2d').getImageData(0, 0, 16, 16).data;
    let pointerPixel = null;
    for (let pixel = 0; pixel < 16 * 16; pixel += 1) {
      const x = pixel % 16;
      const y = Math.trunc(pixel / 16);
      const sourceX = layout.orientation === 1 ? 15 - x : x;
      const sourceY = layout.orientation === 0 ? 15 - y : y;
      const sourceOffset = (sourceY * 16 + sourceX) * 4;
      if (tilePixels[sourceOffset + 3] === 0) continue;
      pointerPixel = {
        expected: Array.from(tilePixels.slice(sourceOffset, sourceOffset + 3)),
        actual: Array.from(context.getImageData(
          clientX + layout.captureX + x,
          clientY + layout.captureY + y,
          1,
          1,
        ).data.slice(0, 3)),
      };
      break;
    }
    const state = {
      battleText: engine._cc_engine_story_dialogue_battle_text(),
      characterActive: engine._cc_engine_story_dialogue_character_active(),
      paneRight: engine._cc_engine_story_dialogue_pane_right(),
      unitId: unit,
      layout: canvas.dataset.storyDialogueLayout,
      actual: layout,
      expected,
      unit: { x: unitX, y: unitY },
      camera: { x: cameraX, y: cameraY },
      surfacePixels,
      expectedSurface,
      actualSurface: Array.from(context.getImageData(
        clientX + layout.panelX +
          (engine._cc_engine_story_dialogue_pane_right() ? 0 : 0x50) + 0x110,
        clientY + layout.panelY + 0x22,
        1,
        1,
      ).data.slice(0, 3)),
      blackPixels,
      pointerPixel,
      textOrigin: canvas.dataset.storyDialogueTextOrigin,
      nameOrigin: canvas.dataset.storyDialogueNameOrigin,
    };
    for (let step = 0; step < 8 && engine._cc_engine_story_dialogue_visible(); step += 1) {
      engine._cc_engine_story_advance();
    }
    render();
    state.visibleAfterClose = engine._cc_engine_story_dialogue_visible();
    return state;
  });
  assert.equal(battleText.battleText, 1);
  assert.equal(battleText.characterActive, 1);
  assert.equal(battleText.layout, 'battle-text');
  assert.deepEqual(battleText.actual, battleText.expected);
  assert.ok(
    battleText.actual.panelX >= 0 && battleText.actual.panelY >= 56 &&
      battleText.actual.panelX + 432 <=
        await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_view_width()) &&
      battleText.actual.panelY + 96 <= 601,
    `0x42CB6D panel must lie inside the resized battlefield ${JSON.stringify(battleText)}`,
  );
  assert.equal(
    battleText.actualSurface.join(','),
    battleText.expectedSurface.join(','),
    `0x42CB6D fills the text interior with native palette index 0x12 ${JSON.stringify(battleText)}`,
  );
  assert.ok(battleText.surfacePixels > 17000);
  assert.ok(battleText.blackPixels > 20);
  assert.ok(battleText.pointerPixel);
  assert.deepEqual(battleText.pointerPixel.actual, battleText.pointerPixel.expected);
  assert.match(battleText.textOrigin, /,\d+$/);
  assert.match(battleText.nameOrigin, /,\d+$/);
  assert.equal(battleText.visibleAfterClose, 0);

  const oppositeTail = await page.evaluate((initialPaneRight) => {
    const { engine, render, scene } = window.caocaoWebTarget;
    const targetPaneRight = initialPaneRight === 0 ? 1 : 0;
    const canvas = document.querySelector('#game-window');
    const pointer = engine._malloc(3);
    engine.HEAPU8.set([0x41, 0x42, 0], pointer);
    for (let index = 0; index < engine._cc_engine_story_battle_actor_count(); index += 1) {
      if (engine._cc_engine_story_battle_actor_status(index) !== 2) continue;
      const unit = engine._cc_engine_story_battle_actor_unit(index);
      engine._cc_engine_story_test_begin_battle_message(pointer, unit, unit);
      render();
      const panel = canvas.dataset.storyDialoguePanel?.split(',').map(Number);
      const viewTop = engine._cc_engine_story_battle_view_top();
      const viewWidth = engine._cc_engine_story_battle_view_width();
      const viewHeight = engine._cc_engine_story_battle_view_height();
      const visible = panel && panel[0] >= 0 && panel[1] >= 0 &&
        panel[0] + 432 <= viewWidth && panel[1] + 96 <= viewTop + viewHeight;
      if (engine._cc_engine_story_dialogue_pane_right() === targetPaneRight && visible) break;
    }
    engine._free(pointer);
    render();

    const paneRight = engine._cc_engine_story_dialogue_pane_right() !== 0;
    const horizontal = paneRight ? 0 : 0x50;
    const panel = canvas.dataset.storyDialoguePanel.split(',').map(Number);
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const tile = horizontal === 0 ? scene.tailRight : scene.tailLeft;
    const context = canvas.getContext('2d');
    const tilePixels = tile.getContext('2d').getImageData(0, 0, 16, 16).data;
    let pixel = null;
    for (let offset = 0; offset < tilePixels.length; offset += 4) {
      if (tilePixels[offset + 3] === 0) continue;
      const index = offset / 4;
      pixel = {
        expected: Array.from(tilePixels.slice(offset, offset + 3)),
        actual: Array.from(context.getImageData(
          clientX + panel[0] + horizontal + 0x150 + index % 16,
          clientY + panel[1] + 0x3c + Math.trunc(index / 16),
          1,
          1,
        ).data.slice(0, 3)),
      };
      break;
    }
    for (let step = 0; step < 8 && engine._cc_engine_story_dialogue_visible(); step += 1) {
      engine._cc_engine_story_advance();
    }
    render();
    return { paneRight: Number(paneRight), horizontal, pixel };
  }, battleText.paneRight);
  assert.equal(oppositeTail.paneRight, battleText.paneRight === 0 ? 1 : 0);
  assert.equal(oppositeTail.horizontal, oppositeTail.paneRight ? 0 : 0x50);
  assert.ok(oppositeTail.pixel);
  assert.deepEqual(oppositeTail.pixel.actual, oppositeTail.pixel.expected);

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
      const viewWidth = engine._cc_engine_story_battle_view_width();
      const viewHeight = engine._cc_engine_story_battle_view_height();
      const maxCameraX = Math.max(0, engine._cc_engine_story_battle_width() * 48 - viewWidth);
      const maxCameraY = Math.max(0, engine._cc_engine_story_battle_height() * 48 - viewHeight);
      const targetCameraX = Math.max(0, Math.min(maxCameraX, (worldX - 6) * 48));
      const targetCameraY = Math.max(0, Math.min(maxCameraY, (worldY - 4) * 48));
      for (let step = 0; step < 100 && engine._cc_engine_story_battle_camera_x() > targetCameraX; step += 1) {
        engine._cc_engine_story_scroll_battlefield(-1, 0);
      }
      for (let step = 0; step < 100 && engine._cc_engine_story_battle_camera_x() < targetCameraX; step += 1) {
        engine._cc_engine_story_scroll_battlefield(1, 0);
      }
      for (let step = 0; step < 100 && engine._cc_engine_story_battle_camera_y() > targetCameraY; step += 1) {
        engine._cc_engine_story_scroll_battlefield(0, -1);
      }
      for (let step = 0; step < 100 && engine._cc_engine_story_battle_camera_y() < targetCameraY; step += 1) {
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
        engine._cc_engine_client_origin_y() +
        engine._cc_engine_story_battle_view_top() + 24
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
    const viewWidth = engine._cc_engine_story_battle_view_width();
    const viewHeight = engine._cc_engine_story_battle_view_height();
    const viewTop = engine._cc_engine_story_battle_view_top();
    for (let index = 0; index < width * height; index += 1) {
      if (engine._cc_engine_story_battle_move_cell(index) === 0) continue;
      const x = index % width;
      const y = Math.trunc(index / width);
      if (x === originX && y === originY) continue;
      const viewX = x * 48 - engine._cc_engine_story_battle_camera_x();
      const viewY = y * 48 - engine._cc_engine_story_battle_camera_y();
      if (viewX < 0 || viewX >= viewWidth || viewY < 0 || viewY >= viewHeight) continue;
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
          engine._cc_engine_client_origin_y() + viewTop + 24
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
