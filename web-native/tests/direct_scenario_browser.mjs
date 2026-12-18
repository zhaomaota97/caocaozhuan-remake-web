import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 900, height: 760 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  // The title is intentionally short-lived. Waiting for network-idle here can
  // consume the whole native hold window and make the assertion itself observe
  // the post-title battlefield rather than the advertised entry sequence.
  await page.goto(`${targetUrl}?scenario=3`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.caocaoWebTarget, null, { timeout: 30000 });
  await page.waitForFunction(
    () => Boolean(window.caocaoWebTarget?.scene.battleEntryTitle),
    null,
    { timeout: 10000 },
  );

  const initial = await page.evaluate(() => {
    const { engine, scene } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    return {
      stage: canvas.dataset.stage,
      asset: canvas.dataset.storyAsset,
      title: Boolean(scene.battleEntryTitle),
      selector: engine._cc_engine_story_selector(),
      sceneMode: engine._cc_engine_story_scene_mode(),
      map: engine._cc_engine_story_pmap_resource(),
      partyIdentity: engine._cc_engine_story_party_identity(0),
      startupError: canvas.dataset.startupError ?? null,
    };
  });

  assert.deepEqual(initial, {
    stage: 'opening_scene',
    asset: 'S_03.eex',
    title: true,
    selector: 7,
    sceneMode: 3,
    map: 3,
    partyIdentity: 0,
    startupError: null,
  });

  await page.waitForFunction(
    () => window.caocaoWebTarget?.scene.battleEntryTitle === null,
    null,
    { timeout: 10000 },
  );
  const afterTitle = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      map: engine._cc_engine_story_pmap_resource(),
      actors: engine._cc_engine_story_battle_actor_count(),
      partyIdentity: engine._cc_engine_story_party_identity(0),
    };
  });
  assert.equal(afterTitle.map, 3);
  assert.ok(afterTitle.actors > 0);
  assert.equal(afterTitle.partyIdentity, 0);

  await page.goto(`${targetUrl}?scenario=0&skipStory=1`, {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.directStorySkipped === '1',
    null,
    { timeout: 30000 },
  );
  const skippedOpening = await page.evaluate(() => {
    const { engine, scene } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    return {
      asset: canvas.dataset.storyAsset,
      skipped: canvas.dataset.directStorySkipped,
      selector: engine._cc_engine_story_selector(),
      queuedSelector: engine._cc_engine_queued_story_selector(),
      map: engine._cc_engine_story_pmap_resource(),
      ready: engine._cc_engine_story_player_command_ready(),
      title: scene.battleEntryTitle,
      startupError: canvas.dataset.startupError ?? null,
    };
  });
  assert.deepEqual(skippedOpening, {
    asset: 'S_00.eex',
    skipped: '1',
    selector: 1,
    queuedSelector: -1,
    map: 0,
    ready: 1,
    title: null,
    startupError: null,
  });
  assert.deepEqual(pageErrors, []);
  console.log(
    'PASS: direct scenario installs default party, native map and title overlay; ' +
    'skipStory stops at S_00 player command',
  );
} finally {
  await browser.close();
}
