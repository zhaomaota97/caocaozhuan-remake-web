import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const result = await page.evaluate(async (bytes) => {
    const { engine } = window.caocaoWebTarget;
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

    const battleWidth = engine._cc_engine_story_battle_width();
    const battleHeight = engine._cc_engine_story_battle_height();
    const x0 = 1;
    const y0 = 1;
    const x1 = Math.min(battleWidth - 1, x0 + 8);
    const y1 = Math.min(battleHeight - 1, y0 + 6);
    if (x1 - x0 <= 2 || y1 - y0 <= 2) throw new Error('battle map is too small for rectangle flash');

    const started = engine._cc_engine_story_battle_test_execute_rectangle_flash_91(
      x0, y0, x1, y1, 1,
    );
    const base = time;
    const updateAndRender = (offset) => {
      time = base + offset;
      engine._cc_engine_update(time);
      window.caocaoWebTarget.render();
    };
    const sample = (offset) => {
      updateAndRender(offset);
      const canvas = document.querySelector('#game-window');
      return {
        offset,
        active: engine._cc_engine_story_script_rectangle_flash_active(),
        x0: engine._cc_engine_story_script_rectangle_flash_x0(),
        y0: engine._cc_engine_story_script_rectangle_flash_y0(),
        x1: engine._cc_engine_story_script_rectangle_flash_x1(),
        y1: engine._cc_engine_story_script_rectangle_flash_y1(),
        visible: engine._cc_engine_story_script_rectangle_flash_visible(),
        datasetBounds: canvas.dataset.battleScriptRectangleFlash ?? '',
        datasetVisible: canvas.dataset.battleScriptRectangleFlashVisible ?? '',
      };
    };

    const visibleState = sample(0);
    const visibleCanvas = document.querySelector('#game-window');
    const context = visibleCanvas.getContext('2d');
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const cameraX = engine._cc_engine_story_battle_camera_x();
    const cameraY = engine._cc_engine_story_battle_camera_y();
    const width = (x1 - x0 + 1) * 48;
    const height = (y1 - y0 + 1) * 48;
    const left = clientX + x0 * 48 - cameraX;
    const top = clientY + 40 + y0 * 48 - cameraY;
    const palette = window.caocaoWebTarget.scene.palette;
    const expected = [
      palette[0x28 * 3 + 1] & 0xf0,
      palette[0x28 * 3 + 2] & 0xf0,
      palette[0x28 * 3] & 0xf0,
    ];
    const countExpected = () => {
      const pixels = context.getImageData(left, top, width, height).data;
      let count = 0;
      for (let offset = 0; offset < pixels.length; offset += 4) {
        if (pixels[offset] === expected[0] && pixels[offset + 1] === expected[1] &&
            pixels[offset + 2] === expected[2] && pixels[offset + 3] === 255) {
          count += 1;
        }
      }
      return count;
    };
    const visiblePixels = countExpected();
    const hiddenState = sample(500);
    const hiddenPixels = countExpected();

    return {
      started,
      battleWidth,
      battleHeight,
      x0,
      y0,
      x1,
      y1,
      cameraX,
      cameraY,
      canvasWidth: visibleCanvas.width,
      canvasHeight: visibleCanvas.height,
      sampleRect: { left, top, width, height },
      expected,
      visibleState,
      hiddenState,
      visiblePixels,
      hiddenPixels,
      samples: [0, 499, 500, 999, 1000, 1499, 1500, 1999, 2000, 2499, 2500, 2999, 3000]
        .map(sample),
    };
  }, [...s00]);

  assert.equal(result.started, 1);
  assert.equal(result.visibleState.datasetBounds, [result.x0, result.y0, result.x1, result.y1].join(','));
  assert.equal(result.visibleState.datasetVisible, '1');
  assert.equal(result.hiddenState.datasetVisible, '0');
  assert.ok(
    result.visiblePixels > result.hiddenPixels + 1000,
    `expected visible checker pixels, got visible=${result.visiblePixels} hidden=${result.hiddenPixels} ` +
      JSON.stringify({ camera: [result.cameraX, result.cameraY], rect: result.sampleRect,
        expected: result.expected, canvas: [result.canvasWidth, result.canvasHeight] }),
  );
  assert.deepEqual(
    result.samples.slice(0, -1).map(({ visible }) => visible),
    [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
  );
  assert.equal(result.samples.at(-1).active, 0);
  assert.equal(result.samples.at(-1).datasetBounds, '');
  assert.equal(result.samples.at(-1).datasetVisible, '');

  const centerX = result.x0 + Math.ceil((result.x1 - result.x0) / 2);
  const centerY = result.y0 + Math.ceil((result.y1 - result.y0) / 2);
  const expectedX = Math.max(0, Math.min(result.battleWidth - 13, centerX - 6)) * 48;
  const expectedY = Math.max(0, Math.min(result.battleHeight - 8, centerY - 4)) * 48;
  assert.equal(result.cameraX, expectedX);
  assert.equal(result.cameraY, expectedY);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native opcode 91 rectangle flash, camera centering, and checker rendering');
} finally {
  await browser.close();
}
