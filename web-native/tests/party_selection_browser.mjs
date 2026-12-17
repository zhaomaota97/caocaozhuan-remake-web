import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';

function expectedPortraitIndex(record) {
  const unitId = (record[0] | (record[1] << 8)) & 0x0fff;
  const stored = ((record[4] | (record[5] << 8) |
    (record[6] << 16) | (record[7] << 24)) + 7) >>> 0;
  return unitId === 0 ? 0
    : unitId === 1 ? 0xdf
    : unitId === 0x23 ? 0xd6
    : unitId === 8 ? 0xe2
    : unitId === 4 ? 0xe3
    : stored;
}
const browser = await chromium.launch({
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
});

try {
  const page = await browser.newPage({ viewport: { width: 900, height: 760 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.caocaoWebTarget));
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
  });
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.stage === 'application_menu');
  const startupPartyRequests = await page.evaluate(() =>
    performance.getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((name) => name.includes('/party-setup/')));
  assert.deepEqual(startupPartyRequests, []);

  const clickCanvasPoint = async (x, y) => {
    const canvas = page.locator('#game-window');
    const box = await canvas.boundingBox();
    assert.ok(box);
    const geometry = await page.evaluate(() => {
      const element = document.querySelector('#game-window');
      const { engine } = window.caocaoWebTarget;
      return {
        width: element.width,
        height: element.height,
        clientX: engine._cc_engine_client_origin_x(),
        clientY: engine._cc_engine_client_origin_y(),
      };
    });
    await page.mouse.click(
      box.x + ((geometry.clientX + x) / geometry.width) * box.width,
      box.y + ((geometry.clientY + y) / geometry.height) * box.height,
    );
  };
  const moveCanvasPoint = async (x, y) => {
    const canvas = page.locator('#game-window');
    const box = await canvas.boundingBox();
    assert.ok(box);
    const geometry = await page.evaluate(() => {
      const element = document.querySelector('#game-window');
      const { engine } = window.caocaoWebTarget;
      return {
        width: element.width,
        height: element.height,
        clientX: engine._cc_engine_client_origin_x(),
        clientY: engine._cc_engine_client_origin_y(),
      };
    });
    await page.mouse.move(
      box.x + ((geometry.clientX + x) / geometry.width) * box.width,
      box.y + ((geometry.clientY + y) / geometry.height) * box.height,
    );
  };

  // 0x41C069 first application-menu button enters the shared story scene.
  await clickCanvasPoint(321 - 3, 232 - 49);
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.stage === 'opening_scene');

  const dialogueBefore = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const pointer = engine._cc_engine_story_dialogue_text();
    const size = engine._cc_engine_story_dialogue_text_size();
    return new TextDecoder('gbk').decode(engine.HEAPU8.subarray(pointer, pointer + size));
  });
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const forced = [0, 0, 0, 0, 0];
    const excluded = [0xffff, 0xffff, 0xffff, 0xffff, 0xffff];
    for (let identity = 0; identity < 512; identity += 1) {
      engine._cc_engine_story_party_test_set_character_available(identity, 0);
    }
    for (const identity of [0, 1, 2, 3, 4]) {
      engine._cc_engine_story_party_test_set_character_available(identity, 1);
    }
    if (engine._cc_engine_story_party_test_configure(3, ...forced, ...excluded) !== 1 ||
        engine._cc_engine_story_party_test_select() !== 1) {
      throw new Error('Unable to configure native party setup');
    }
  });
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.partySetup === '1');
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.partySetupAssets === '1');

  const geometry = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      clientWidth: engine._cc_engine_client_width(),
      clientHeight: engine._cc_engine_client_height(),
      windowWidth: engine._cc_engine_window_width(),
      windowHeight: engine._cc_engine_window_height(),
      candidateCount: engine._cc_engine_story_party_candidate_count(),
    };
  });
  assert.equal(geometry.clientWidth, 640);
  assert.equal(geometry.clientHeight, 494, 'resource 236 must grow the client height');
  assert.equal(geometry.windowHeight, 543);
  assert.ok(geometry.candidateCount >= 5);
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.partySetupCount);
  const initialDisplay = await page.evaluate(() => {
    const element = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    const limit = engine._cc_engine_story_party_selection_limit();
    const selected = Array.from({ length: limit }, (_, slot) =>
      engine._cc_engine_story_party_selected_identity(slot));
    return {
      count: element.dataset.partySetupCount,
      visibleSelected: selected.filter((identity) => identity >= 0 && identity < 512).length,
    };
  });
  assert.equal(initialDisplay.count, '出战武将  -  1/ 3');
  assert.equal(initialDisplay.visibleSelected, 1);
  await page.locator('#game-window').screenshot({
    path: path.join(root, 'dist', 'party-selection-browser.png'),
  });

  // Resource-236 owner-draw rows invoke the shared native class/level sorters.
  await moveCanvasPoint(350, 310);
  await page.mouse.down();
  await page.waitForFunction(() => {
    const { engine } = window.caocaoWebTarget;
    return engine._cc_engine_story_party_sort_captured() === 1 &&
      engine._cc_engine_story_party_sort_row() === 1;
  });
  await moveCanvasPoint(61, 78);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_sort_row() === -1);
  await page.mouse.up();
  await page.waitForFunction(() => {
    const { engine } = window.caocaoWebTarget;
    return engine._cc_engine_story_party_sort_captured() === 0 &&
      engine._cc_engine_story_party_sort_selector() === 1;
  });
  await clickCanvasPoint(350, 310);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_sort_selector() === 2);
  await clickCanvasPoint(350, 290);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_sort_selector() === 1);

  // Candidate 0 at resource-236 client (33,46). Hover and click must use the
  // same 56x64/72 grid consumed by 0x45C57A.
  await moveCanvasPoint(61, 78);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_hovered() === 0);
  const portraitState = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const identity = engine._cc_engine_story_party_candidate_identity(0);
    return {
      portrait: document.querySelector('#game-window')?.dataset.partySetupPortrait,
      record: Array.from({ length: 0x48 }, (_, offset) =>
        engine._cc_engine_story_character_byte(identity, offset)),
    };
  });
  assert.equal(
    portraitState.portrait,
    String(expectedPortraitIndex(portraitState.record)),
  );
  assert.equal(await page.evaluate(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selected_count()), 1);
  const removalSoundResponse = page.waitForResponse((response) =>
    response.url().endsWith('/assets/audio/native/se01.wav'));
  await clickCanvasPoint(61, 78);
  assert.equal((await removalSoundResponse).status(), 200);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selected_count() === 0);
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.lastPartySelectionSound
      ?.startsWith('1:'));

  // Clicking outside the modal must not advance the story or reach battlefield input.
  await clickCanvasPoint(2, 2);
  const dialogueAfterOutsideClick = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const pointer = engine._cc_engine_story_dialogue_text();
    const size = engine._cc_engine_story_dialogue_text_size();
    return new TextDecoder('gbk').decode(engine.HEAPU8.subarray(pointer, pointer + size));
  });
  assert.equal(dialogueAfterOutsideClick, dialogueBefore);
  assert.equal(await page.evaluate(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selection_pending()), 1);

  const selectionSoundResponse = page.waitForResponse((response) =>
    response.url().endsWith('/assets/audio/native/se15.wav'));
  await clickCanvasPoint(117, 78);
  assert.equal((await selectionSoundResponse).status(), 200);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selected_count() === 1);
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.lastPartySelectionSound
      ?.startsWith('15:'));
  await clickCanvasPoint(173, 78);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selected_count() === 2);
  assert.equal(await page.evaluate(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_confirm_enabled()), 1);

  // First selected slot is client (25,363). It routes through 0x45C614 and
  // toggles the same candidate as its roster card.
  await clickCanvasPoint(50, 388);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selected_count() === 1);
  await clickCanvasPoint(117, 78);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selected_count() === 2);

  // Confirm rect is (434,462,86,21) in client coordinates.
  await clickCanvasPoint(470, 470);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selection_pending() === 0);
  assert.equal(await page.evaluate(() =>
    document.querySelector('#game-window')?.dataset.partySetup), '0');
  assert.equal(await page.evaluate(() =>
    window.caocaoWebTarget.engine._cc_engine_window_height()), 489);

  // Reopen and verify cancel has native writeback semantics.
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const forced = [0, 0, 0, 0, 0];
    const excluded = [0xffff, 0xffff, 0xffff, 0xffff, 0xffff];
    engine._cc_engine_story_party_test_configure(2, ...forced, ...excluded);
    engine._cc_engine_story_party_test_select();
  });
  await page.waitForFunction(() =>
    document.querySelector('#game-window')?.dataset.partySetup === '1');
  await clickCanvasPoint(470, 470);
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_party_selection_pending() === 0);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: resource-236 browser rendering, hit testing, confirm and cancel');
} finally {
  await browser.close();
}
