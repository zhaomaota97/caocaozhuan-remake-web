import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

async function finishStartup(page) {
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now);
    render();
  });
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.stage === 'application_menu',
  );
}

async function clickMenuButton(page, index) {
  const point = await clientPoint(page,
    await page.evaluate((buttonIndex) => {
      const { engine } = window.caocaoWebTarget;
      return engine._cc_engine_menu_button_x(buttonIndex) +
        engine._cc_engine_menu_button_width(buttonIndex) / 2;
    }, index),
    await page.evaluate((buttonIndex) => {
      const { engine } = window.caocaoWebTarget;
      return engine._cc_engine_menu_button_y(buttonIndex) +
        engine._cc_engine_menu_button_height(buttonIndex) / 2;
    }, index),
  );
  await page.mouse.click(point.x, point.y);
}

async function clientPoint(page, x, y) {
  return page.evaluate(([clientX, clientY]) => {
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const { engine } = window.caocaoWebTarget;
    return {
      x: bounds.left + (clientX + engine._cc_engine_client_origin_x()) *
        bounds.width / canvas.width,
      y: bounds.top + (clientY + engine._cc_engine_client_origin_y()) *
        bounds.height / canvas.height,
    };
  }, [x, y]);
}

async function rowColors(page, row) {
  return page.evaluate((rowIndex) => {
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const x = Number(canvas.dataset.nativeDialogX) + 12;
    const y = Number(canvas.dataset.nativeDialogY) + 54 + rowIndex * 14;
    const pixels = context.getImageData(x, y, 338, 14).data;
    const colors = new Set();
    for (let offset = 0; offset < pixels.length; offset += 4) {
      colors.add(`${pixels[offset]},${pixels[offset + 1]},${pixels[offset + 2]}`);
    }
    return [...colors];
  }, row);
}

try {
  const context = await browser.newContext({ viewport: { width: 800, height: 650 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await finishStartup(page);
  await clickMenuButton(page, 0);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.stage === 'opening_scene',
  );

  await page.keyboard.press('F10');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '0',
  );
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '338',
  );

  const saveGeometry = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return {
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      clientHeight: engine._cc_engine_native_dialog_client_height(),
      selected: Number(canvas.dataset.saveDialogSelectedRow),
    };
  });
  assert.deepEqual(saveGeometry, {
    width: 362,
    height: 229,
    clientWidth: 356,
    clientHeight: 200,
    selected: 0,
  });

  const saveSelected = await rowColors(page, 0);
  const saveNormal = await rowColors(page, 1);
  for (const color of ['189,56,37', '174,52,34', '160,48,32']) {
    assert.ok(saveSelected.includes(color), `missing save selected shade ${color}`);
    assert.ok(!saveNormal.includes(color), `normal row contains selected shade ${color}`);
  }

  await page.reload({ waitUntil: 'networkidle' });
  await finishStartup(page);
  await clickMenuButton(page, 0);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.stage === 'opening_scene',
  );
  const root = await clientPoint(page, 20, -10);
  await page.mouse.click(root.x, root.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '0',
  );
  const loadItem = await clientPoint(page, 20, 10);
  await page.mouse.click(loadItem.x, loadItem.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '337',
  );
  const loadSelected = await rowColors(page, 0);
  for (const color of ['18,113,170', '17,104,157', '16,96,144']) {
    assert.ok(loadSelected.includes(color), `missing load selected shade ${color}`);
  }

  assert.deepEqual(pageErrors, []);
  console.log('PASS: native save/load geometry, surfaces and selected-state palettes match');
  await context.close();
} finally {
  await browser.close();
}
