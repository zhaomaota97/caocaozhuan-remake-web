import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const s00 = await readFile(new URL("../public/assets/native-scene/S_00.eex", import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? (`http:${"/".repeat(2)}127.0.0.1:5175/`);
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const battleState = await page.evaluate(async (bytes) => {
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
    return {
      scene: engine._cc_engine_story_scene_mode(),
      dialogue: engine._cc_engine_story_dialogue_visible(),
      ai: engine._cc_engine_story_battle_ai_active(),
      width: engine._cc_engine_story_battle_width(),
      height: engine._cc_engine_story_battle_height(),
    };
  }, [...s00]);
  assert.equal(battleState.scene, 3);
  assert.equal(battleState.dialogue, 0);
  assert.equal(battleState.ai, 0);
  assert.ok(battleState.width >= 14 && battleState.height >= 10);
  await page.waitForFunction(
    () => window.caocaoWebTarget.scene.battleMap !== null &&
      document.querySelector("#game-window")?.dataset.battleEntryTransition !== "1",
    undefined,
    { timeout: 5000 },
  );
  await page.evaluate(() => window.caocaoWebTarget.render());
  assert.equal(
    await page.locator('#game-window').getAttribute('data-battle-map-ready'),
    '1',
  );

  const center = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_set_pointer(320, 240);
    render();
    const canvas = document.querySelector("#game-window");
    return {
      mode: engine._cc_engine_story_cursor_mode(),
      datasetMode: Number(canvas.dataset.cursorMode),
      css: canvas.style.cursor,
      hoverX: engine._cc_engine_story_battle_hover_x(),
      hoverY: engine._cc_engine_story_battle_hover_y(),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      cameraY: engine._cc_engine_story_battle_camera_y(),
    };
  });
  assert.equal(center.mode, 0);
  assert.equal(center.datasetMode, 0);
  assert.match(center.css, /native-cursors\/cursor-007b\.png/);
  assert.equal(center.hoverX, Math.floor((320 + center.cameraX) / 48));
  assert.equal(center.hoverY, Math.floor((200 + center.cameraY) / 48));

  const unitPoint = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const active = [];
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      if (x >= 2 && x <= 18 && y >= 1 && y <= 18) active.push({ slot, x, y });
    }
    const actor = active[0];
    if (!actor) throw new Error("Expected an interior active unit");
    const viewWidth = engine._cc_engine_story_battle_view_width();
    const viewHeight = engine._cc_engine_story_battle_view_height();
    const maxCameraX = Math.max(0, engine._cc_engine_story_battle_width() * 48 - viewWidth);
    const maxCameraY = Math.max(0, engine._cc_engine_story_battle_height() * 48 - viewHeight);
    const targetX = Math.max(0, Math.min(maxCameraX, (actor.x - 6) * 48));
    const targetY = Math.max(0, Math.min(maxCameraY, (actor.y - 4) * 48));
    for (let step = 0; step < 40 && engine._cc_engine_story_battle_camera_x() > targetX; step += 1) {
      engine._cc_engine_story_scroll_battlefield(-1, 0);
    }
    for (let step = 0; step < 40 && engine._cc_engine_story_battle_camera_x() < targetX; step += 1) {
      engine._cc_engine_story_scroll_battlefield(1, 0);
    }
    for (let step = 0; step < 40 && engine._cc_engine_story_battle_camera_y() > targetY; step += 1) {
      engine._cc_engine_story_scroll_battlefield(0, -1);
    }
    for (let step = 0; step < 40 && engine._cc_engine_story_battle_camera_y() < targetY; step += 1) {
      engine._cc_engine_story_scroll_battlefield(0, 1);
    }
    const clientX = actor.x * 48 - engine._cc_engine_story_battle_camera_x() + 24;
    const clientY = engine._cc_engine_story_battle_view_top() +
      actor.y * 48 - engine._cc_engine_story_battle_camera_y() + 24;
    engine._cc_engine_set_pointer(clientX, clientY);
    return {
      ...actor,
      mode: engine._cc_engine_story_cursor_mode(),
      hoverX: engine._cc_engine_story_battle_hover_x(),
      hoverY: engine._cc_engine_story_battle_hover_y(),
      hoverSlot: engine._cc_engine_story_battle_hover_slot(),
    };
  });
  assert.equal(unitPoint.mode, 0, "unit hover must not change the native cursor mode");
  assert.deepEqual([unitPoint.hoverX, unitPoint.hoverY], [unitPoint.x, unitPoint.y]);
  assert.equal(unitPoint.hoverSlot, unitPoint.slot);
  const unitPanel = await page.evaluate((actor) => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const cameraX = engine._cc_engine_story_battle_camera_x();
    const cameraY = engine._cc_engine_story_battle_camera_y();
    const relativeX = (actor.x - Math.trunc(cameraX / 48)) & 0xff;
    const relativeY = (actor.y - Math.trunc(cameraY / 48)) & 0xff;
    const viewWidth = engine._cc_engine_story_battle_view_width();
    const viewHeight = engine._cc_engine_story_battle_view_height();
    const halfWidth = Math.trunc(viewWidth / 0x60) & 0xff;
    const halfHeight = Math.trunc(viewHeight / 0x60) & 0xff;
    // The hover panel is the native two-cell default info panel.
    const frameHeight = 2;
    return {
      hoverSlot: document.querySelector("#game-window").dataset.battleHoverPanel,
      cell: document.querySelector("#game-window").dataset.battleResourcePanelCell,
      expectedCell: `${
        (relativeX + (relativeX < halfWidth ? 1 : -4)) & 0xff
      },${(relativeY + (relativeY < halfHeight ? 0 : -(frameHeight - 1))) & 0xff}`,
    };
  }, unitPoint);
  assert.equal(unitPanel.hoverSlot, String(unitPoint.slot));
  assert.equal(unitPanel.cell, unitPanel.expectedCell);

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    for (let step = 0; step < 40 && engine._cc_engine_story_battle_camera_x() > 0; step += 1) {
      engine._cc_engine_story_scroll_battlefield(-1, 0);
    }
    for (let step = 0; step < 40 && engine._cc_engine_story_battle_camera_y() > 0; step += 1) {
      engine._cc_engine_story_scroll_battlefield(0, -1);
    }
    engine._cc_engine_set_pointer(320, 240);
  });
  const rightEdge = await page.evaluate(() => {
    const canvas = document.querySelector("#game-window");
    const engine = window.caocaoWebTarget.engine;
    const bounds = canvas.getBoundingClientRect();
    const edgeX = engine._cc_engine_story_battle_view_width() - 8;
    return {
      x: bounds.left + (engine._cc_engine_client_origin_x() + edgeX) * bounds.width / canvas.width,
      y: bounds.top + (engine._cc_engine_client_origin_y() + 240) * bounds.height / canvas.height,
      edgeX,
    };
  });
  await page.mouse.move(rightEdge.x, rightEdge.y);
  await page.waitForTimeout(35);
  const edgeFirst = await page.evaluate(() => {
    const engine = window.caocaoWebTarget.engine;
    return {
      mode: engine._cc_engine_story_cursor_mode(),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      hoverX: engine._cc_engine_story_battle_hover_x(),
    };
  });
  assert.equal(edgeFirst.mode, 2);
  assert.equal(edgeFirst.cameraX, 48);
  assert.equal(edgeFirst.hoverX, Math.floor((rightEdge.edgeX + edgeFirst.cameraX) / 48));

  await page.waitForTimeout(240);
  const edgeRepeated = await page.evaluate(() => {
    const engine = window.caocaoWebTarget.engine;
    return {
      mode: engine._cc_engine_story_cursor_mode(),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      hoverX: engine._cc_engine_story_battle_hover_x(),
    };
  });
  assert.equal(edgeRepeated.mode, 2);
  assert.ok(edgeRepeated.cameraX >= 144, `edge timer stopped at ${edgeRepeated.cameraX}`);
  assert.equal(edgeRepeated.cameraX % 48, 0);
  assert.equal(edgeRepeated.hoverX, Math.floor((rightEdge.edgeX + edgeRepeated.cameraX) / 48));

  await page.mouse.move(rightEdge.x - 300, rightEdge.y);
  const directions = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const viewWidth = engine._cc_engine_story_battle_view_width();
    const viewHeight = engine._cc_engine_story_battle_view_height();
    const viewTop = engine._cc_engine_story_battle_view_top();
    const sample = () => ({
      mode: engine._cc_engine_story_cursor_mode(),
      cameraX: engine._cc_engine_story_battle_camera_x(),
      cameraY: engine._cc_engine_story_battle_camera_y(),
      hoverX: engine._cc_engine_story_battle_hover_x(),
      hoverY: engine._cc_engine_story_battle_hover_y(),
    });
    engine._cc_engine_set_pointer(320, 240);
    engine._cc_engine_set_pointer(4, 240);
    const left = sample();
    engine._cc_engine_set_pointer(320, 240);
    engine._cc_engine_story_scroll_battlefield(0, 1);
    engine._cc_engine_set_pointer(320, viewTop + 4);
    const top = sample();
    engine._cc_engine_set_pointer(320, 240);
    engine._cc_engine_story_scroll_battlefield(0, 1);
    engine._cc_engine_set_pointer(320, viewTop + viewHeight - 4);
    const bottom = sample();
    engine._cc_engine_set_pointer(320, 240);
    engine._cc_engine_story_scroll_battlefield(-1, -1);
    engine._cc_engine_set_pointer(viewWidth - 4, viewTop + viewHeight - 4);
    const bottomRight = sample();
    render();
    return { left, top, bottom, bottomRight, viewTop };
  });
  assert.equal(directions.left.mode, 6);
  assert.equal(directions.left.hoverX, Math.floor((4 + directions.left.cameraX) / 48));
  assert.equal(directions.top.mode, 4);
  assert.equal(
    directions.top.hoverY,
    Math.floor((4 + directions.top.cameraY) / 48),
  );
  assert.equal(directions.bottom.mode, 8);
  assert.equal(
    directions.bottom.hoverY,
    Math.floor(
      (await page.evaluate(
        () => window.caocaoWebTarget.engine._cc_engine_story_battle_view_height(),
      ) - 4 + directions.bottom.cameraY) / 48,
    ),
  );
  assert.equal(directions.bottomRight.mode, 9);
  assert.equal(
    directions.bottomRight.hoverX,
    Math.floor((await page.evaluate(
      () => window.caocaoWebTarget.engine._cc_engine_story_battle_view_width(),
    ) - 4 + directions.bottomRight.cameraX) / 48),
  );
  assert.equal(
    directions.bottomRight.hoverY,
    Math.floor((await page.evaluate(
      () => window.caocaoWebTarget.engine._cc_engine_story_battle_view_height(),
    ) - 4 + directions.bottomRight.cameraY) / 48),
  );

  const wheelPoint = { x: rightEdge.x - 300, y: rightEdge.y };
  await page.mouse.move(wheelPoint.x, wheelPoint.y);
  const beforeWheel = await page.evaluate(() => {
    const engine = window.caocaoWebTarget.engine;
    return {
      cameraY: engine._cc_engine_story_battle_camera_y(),
      maxY: Math.max(
        0,
        engine._cc_engine_story_battle_height() * 48 -
          engine._cc_engine_story_battle_view_height(),
      ),
    };
  });
  if (beforeWheel.cameraY === beforeWheel.maxY) {
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_scroll_battlefield(0, -1));
  }
  const wheelBefore = await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_story_battle_camera_y(),
  );
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(40);
  const wheelAfter = await page.evaluate(() => {
    const engine = window.caocaoWebTarget.engine;
    return {
      cameraY: engine._cc_engine_story_battle_camera_y(),
      hoverY: engine._cc_engine_story_battle_hover_y(),
      viewTop: engine._cc_engine_story_battle_view_top(),
    };
  });
  assert.equal(wheelAfter.cameraY, wheelBefore + 48);
  assert.equal(
    wheelAfter.hoverY,
    Math.floor((240 - wheelAfter.viewTop + wheelAfter.cameraY) / 48),
  );

  await page.keyboard.press("F10");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuOpenRoot === "0",
  );
  const modalGuard = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const before = engine._cc_engine_story_battle_camera_x();
    const scrolled = engine._cc_engine_story_scroll_battlefield(1, 0);
    return {
      open: engine._cc_engine_top_menu_open_root(),
      before,
      after: engine._cc_engine_story_battle_camera_x(),
      scrolled,
    };
  });
  assert.ok(modalGuard.open >= 0);
  assert.equal(modalGuard.scrolled, 0);
  assert.equal(modalGuard.after, modalGuard.before);

  const pageGeometry = await page.evaluate(() => ({
    viewport: window.innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    bodyOverflow: getComputedStyle(document.body).overflow,
  }));
  assert.equal(pageGeometry.scrollHeight, pageGeometry.viewport);
  assert.equal(pageGeometry.bodyOverflow, "hidden");
  assert.deepEqual(pageErrors, []);
  console.log("PASS: native cursors, edge repeat, hover-camera alignment and wheel guards");
} finally {
  await browser.close();
}
