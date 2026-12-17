import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const targetUrl = process.env.CAOCAO_WEB_URL ?? "http://127.0.0.1:5175/";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.caocaoWebTarget);

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now);
    window.caocaoWebTarget.render();
  });
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.stage === "application_menu",
  );

  const canvas = page.locator("#game-window");
  const box = await canvas.boundingBox();
  assert.ok(box);
  const point = (clientX, clientY) => page.evaluate(({ clientX, clientY }) => {
    const element = document.querySelector("#game-window");
    const bounds = element.getBoundingClientRect();
    const { engine } = window.caocaoWebTarget;
    return {
      x: bounds.left + (
        clientX + engine._cc_engine_client_origin_x()
      ) * bounds.width / element.width,
      y: bounds.top + (
        clientY + engine._cc_engine_client_origin_y()
      ) * bounds.height / element.height,
    };
  }, { clientX, clientY });

  const root = await point(20, -10);
  await page.mouse.click(root.x, root.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuOpenRoot === "0",
  );

  const item = await point(20, 10);
  await page.mouse.move(item.x, item.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuHoveredItem === "0",
  );
  await canvas.screenshot({
    path: path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "dist",
      "appmenu-open.png",
    ),
  });

  await page.mouse.click(item.x, item.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.command === "102",
  );
  await page.evaluate(() => window.caocaoWebTarget.render());
  assert.equal(
    await canvas.getAttribute("data-top-menu-open-root"),
    "-1",
  );
  assert.deepEqual(pageErrors, []);
  console.log("PASS: browser APPMENU layout, hover and native command id 102");
} finally {
  await browser.close();
}
