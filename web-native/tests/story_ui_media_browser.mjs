import assert from "node:assert/strict";
import { chromium } from "playwright";

const targetUrl = process.env.CAOCAO_WEB_URL ?? "http://127.0.0.1:5175/";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    window.__caocaoCreatedVideos = [];
    const createElement = Document.prototype.createElement;
    Document.prototype.createElement = function (name, ...args) {
      const element = createElement.call(this, name, ...args);
      if (String(name).toLowerCase() === "video") {
        window.__caocaoCreatedVideos.push(element);
      }
      return element;
    };
  });
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.caocaoWebTarget);

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_reset(1000);
    engine._cc_engine_media_finished(0, 2000);
    engine._cc_engine_update(5000);
    engine._cc_engine_media_finished(1, 6000);
    const finish = engine._cc_engine_media_finished.bind(engine);
    window.__caocaoFinishedMedia = [];
    engine._cc_engine_media_finished = (media, now) => {
      window.__caocaoFinishedMedia.push(media);
      return finish(media, now);
    };
  });
  assert.equal(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_stage(),
  ), 3);

  for (const mode of [0, 1, 2, 3]) {
    const previousCount = await page.evaluate(
      () => window.__caocaoCreatedVideos.length,
    );
    assert.equal(await page.evaluate((mode) => {
      const { engine, render } = window.caocaoWebTarget;
      const result = engine._cc_engine_story_test_request_ui_media(mode);
      render();
      return result;
    }, mode), 1);
    await page.waitForFunction(
      (count) => window.__caocaoCreatedVideos.length > count,
      previousCount,
    );
    await page.evaluate(() => {
      const video = window.__caocaoCreatedVideos.at(-1);
      video.dispatchEvent(new Event("ended"));
    });
    await page.waitForFunction(
      (expected) => window.__caocaoFinishedMedia.includes(expected),
      mode + 2,
    );
  }

  assert.deepEqual(
    await page.evaluate(() => window.__caocaoFinishedMedia),
    [2, 3, 4, 5],
  );
  assert.deepEqual(pageErrors, []);
  console.log("PASS: story AVI playback reports native completion ids 2-5");
} finally {
  await browser.close();
}
