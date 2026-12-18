import assert from "node:assert/strict";
import { chromium } from "playwright";

const targetUrl = process.env.CAOCAO_WEB_URL ?? "http://127.0.0.1:5175/";
const browser = await chromium.launch({ headless: true });

async function snapshot(page) {
  await page.waitForFunction(
    () => window.caocaoWebTarget?.engine._cc_engine_story_player_command_ready() === 1 &&
      document.querySelector("#game-window")?.dataset.battleMapReady === "1",
  );
  return page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector("#game-window");
    const bounds = canvas.getBoundingClientRect();
    const clientOriginX = engine._cc_engine_client_origin_x();
    const clientOriginY = engine._cc_engine_client_origin_y();
    const viewTop = engine._cc_engine_story_battle_view_top();
    const viewWidth = engine._cc_engine_story_battle_view_width();
    const viewHeight = engine._cc_engine_story_battle_view_height();
    const cameraX = engine._cc_engine_story_battle_camera_x();
    const cameraY = engine._cc_engine_story_battle_camera_y();
    let actor = null;
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      const screenX = x * 48 - cameraX;
      const screenY = y * 48 - cameraY;
      if (screenX < 0 || screenX + 48 > viewWidth ||
          screenY < 0 || screenY + 48 > viewHeight) continue;
      actor = {
        slot,
        x,
        y,
        mouseX: bounds.left +
          (clientOriginX + screenX + 24) * bounds.width / canvas.width,
        mouseY: bounds.top +
          (clientOriginY + viewTop + screenY + 24) * bounds.height / canvas.height,
      };
      break;
    }
    return {
      actor,
      clientWidth: engine._cc_engine_client_width(),
      clientHeight: engine._cc_engine_client_height(),
      autoMaximized: engine._cc_engine_auto_maximized(),
      viewWidth,
      viewHeight,
      viewTop,
      scrollHeight: document.documentElement.scrollHeight,
      overflow: getComputedStyle(document.body).overflow,
      cssWidth: bounds.width,
      cssHeight: bounds.height,
    };
  });
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`${targetUrl}?scenario=0&skipStory=1`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.caocaoWebTarget);

  for (const viewport of [
    { width: 800, height: 650 },
    { width: 1100, height: 700 },
    { width: 500, height: 400 },
  ]) {
    await page.setViewportSize(viewport);
    const state = await snapshot(page);
    const expectedClientWidth = Math.max(640, viewport.width - 6);
    const expectedClientHeight = Math.max(440, viewport.height - 49);
    assert.equal(state.clientWidth, expectedClientWidth);
    assert.equal(state.clientHeight, expectedClientHeight);
    assert.equal(state.autoMaximized, 1);
    assert.equal(state.viewWidth, expectedClientWidth - 16);
    assert.equal(state.viewHeight, expectedClientHeight - 56);
    assert.equal(state.scrollHeight, viewport.height);
    assert.equal(state.overflow, "hidden");
    assert.ok(state.cssWidth <= viewport.width);
    assert.ok(state.cssHeight <= viewport.height);
    assert.ok(state.actor, `no visible actor at ${viewport.width}x${viewport.height}`);

    await page.mouse.move(state.actor.mouseX, state.actor.mouseY);
    await page.waitForTimeout(30);
    const hover = await page.evaluate(() => {
      const engine = window.caocaoWebTarget.engine;
      return [
        engine._cc_engine_story_battle_hover_x(),
        engine._cc_engine_story_battle_hover_y(),
      ];
    });
    assert.deepEqual(
      hover,
      [state.actor.x, state.actor.y],
      `hover must stay cell-aligned at ${viewport.width}x${viewport.height}`,
    );
  }

  assert.deepEqual(pageErrors, []);
  console.log("PASS: battle client, viewport, camera and hover stay aligned across browser resizes");
} finally {
  await browser.close();
}
