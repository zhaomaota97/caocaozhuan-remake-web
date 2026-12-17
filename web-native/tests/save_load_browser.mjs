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

async function point(page, clientX, clientY) {
  return page.evaluate(([x, y]) => {
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const { engine } = window.caocaoWebTarget;
    return {
      x: bounds.left + (
        x + engine._cc_engine_client_origin_x()
      ) * bounds.width / canvas.width,
      y: bounds.top + (
        y + engine._cc_engine_client_origin_y()
      ) * bounds.height / canvas.height,
    };
  }, [clientX, clientY]);
}

async function clickMenuButton(page, index) {
  const button = await page.evaluate((buttonIndex) => {
    const { engine } = window.caocaoWebTarget;
    return {
      x: engine._cc_engine_menu_button_x(buttonIndex) +
        engine._cc_engine_menu_button_width(buttonIndex) / 2,
      y: engine._cc_engine_menu_button_y(buttonIndex) +
        engine._cc_engine_menu_button_height(buttonIndex) / 2,
    };
  }, index);
  const screen = await point(page, button.x, button.y);
  await page.mouse.click(screen.x, screen.y);
}

async function dialogueState(page) {
  return page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    if (engine._cc_engine_story_dialogue_visible() === 0) return null;
    return {
      speaker: engine.UTF8ToString(engine._cc_engine_story_dialogue_speaker()),
      text: engine.UTF8ToString(engine._cc_engine_story_dialogue_text()),
    };
  });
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
  await page.waitForFunction(() => {
    const { engine } = window.caocaoWebTarget;
    return engine._cc_engine_story_dialogue_visible() === 1;
  });
  const savedDialogue = await dialogueState(page);
  assert.ok(savedDialogue?.text);

  await page.keyboard.press('F10');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '0',
  );
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuHoveredItem === '1',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '338',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '340',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.saveResult === 'saved:0',
  );
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '339',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '0',
  );

  const sameSessionRoundTrip = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    if (engine._cc_engine_story_save_state() === 0) {
      return { result: 0, error: engine.UTF8ToString(engine._cc_engine_story_error()) };
    }
    const source = engine._cc_engine_story_save_state_data();
    const size = engine._cc_engine_story_save_state_size();
    const bytes = engine.HEAPU8.slice(source, source + size);
    const pointer = engine._malloc(bytes.length);
    try {
      engine.HEAPU8.set(bytes, pointer);
      const result = engine._cc_engine_story_load_state(pointer, bytes.length);
      return {
        result,
        error: result === 0
          ? engine.UTF8ToString(engine._cc_engine_story_error())
          : '',
        size: bytes.length,
      };
    } finally {
      engine._free(pointer);
    }
  });
  assert.deepEqual(sameSessionRoundTrip, {
    result: 1,
    error: '',
    size: sameSessionRoundTrip.size,
  });

  const changedDialogue = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    for (let index = 0; index < 8; index += 1) {
      engine._cc_engine_story_advance();
      engine._cc_engine_update(performance.now() + (index + 1) * 500);
    }
    if (engine._cc_engine_story_dialogue_visible() === 0) return null;
    return {
      speaker: engine.UTF8ToString(engine._cc_engine_story_dialogue_speaker()),
      text: engine.UTF8ToString(engine._cc_engine_story_dialogue_text()),
    };
  });
  assert.notDeepEqual(changedDialogue, savedDialogue);

  await page.reload({ waitUntil: 'networkidle' });
  await finishStartup(page);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.saveSlots?.startsWith('1'),
  );
  await clickMenuButton(page, 1);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '337',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '340',
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('#game-window');
      return canvas?.dataset.saveResult === 'loaded:0' || Boolean(canvas?.dataset.saveError);
    },
  );
  const loadResult = await page.evaluate(() => ({
    result: document.querySelector('#game-window')?.dataset.saveResult ?? '',
    error: document.querySelector('#game-window')?.dataset.saveError ?? '',
  }));
  assert.equal(loadResult.error, '');
  assert.equal(loadResult.result, 'loaded:0');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.stage === 'opening_scene',
  );
  assert.deepEqual(await dialogueState(page), savedDialogue);
  assert.equal(await page.evaluate(
    () => document.querySelector('#game-window')?.dataset.saveError ?? '',
  ), '');
  assert.deepEqual(pageErrors, []);
  console.log('PASS: save survives reload and restores the native story runtime state');
  await context.close();
} finally {
  await browser.close();
}
