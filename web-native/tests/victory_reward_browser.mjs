import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const u16 = (value) => {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
};
const u32 = (value) => {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes;
};
const rewardBody = Buffer.concat([
  u16(89),
  u16(4), u32(0),
  u16(23), u16(0), u16(73), u16(1),
  u16(23), u16(1), u16(73), u16(1),
  u16(23), u16(2), u16(73), u16(1),
  u16(38), u16(0), u16(0),
]);
const payload = Buffer.concat([u16(0), u16(rewardBody.length), rewardBody]);
const branch = Buffer.concat([u16(payload.length), payload]);
const segment = Buffer.concat([u16(1), branch]);
const syntheticStory = Buffer.concat([
  Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
  u32(14),
  segment,
]);

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/assets/native-scene/R_00.eex', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/octet-stream',
      body: syntheticStory,
    }));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now);
  });
  await page.waitForFunction(() => window.caocaoWebTarget.engine._cc_engine_stage() === 3);

  await page.evaluate(async () => {
    const { engine, scene } = window.caocaoWebTarget;
    await scene.ensureBattleResources(0);
    const x = engine._cc_engine_menu_button_x(0) + 1;
    const y = engine._cc_engine_menu_button_y(0) + 1;
    engine._cc_engine_set_pointer(x, y);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();
  });
  await page.waitForFunction(() =>
    window.caocaoWebTarget.engine._cc_engine_story_victory_reward_visible() === 1);

  const early = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_update(now + 6000);
    render();
    const canvas = document.querySelector('#game-window');
    return {
      visible: engine._cc_engine_story_victory_reward_visible(),
      money: engine._cc_engine_story_money(),
      amount: engine._cc_engine_story_victory_reward_money(),
      duration: engine._cc_engine_story_victory_reward_duration_ms(),
      state: canvas.dataset.battleVictoryReward,
      items: canvas.dataset.battleVictoryRewardItems,
      cardBackdrop: canvas.dataset.battleVictoryRewardDuration,
    };
  });
  assert.equal(early.visible, 1);
  assert.equal(early.money, 800);
  assert.equal(early.amount, 800);
  assert.equal(early.duration, 12360);
  assert.equal(early.state, '1');
  assert.equal(early.items, '0,1,2');

  const pixels = await page.evaluate(() => {
    const { engine, render, scene } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_update(now + 6400);
    render();
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const top = clientY + 40 + 152;
    const cardPixel = Array.from(
      context.getImageData(clientX + 210, top + 20, 1, 1).data.slice(0, 3),
    );
    const tile = scene.panelTile.getContext('2d')
      .getImageData(10, 20, 1, 1).data;
    const icon = scene.getBattleRewardItemIcon(0);
    const iconPixels = icon.getContext('2d').getImageData(0, 0, 32, 32).data;
    let iconMatches = 0;
    let opaqueIconPixels = 0;
    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        const offset = (y * 32 + x) * 4;
        if (iconPixels[offset + 3] === 0) continue;
        opaqueIconPixels += 1;
        const actual = context.getImageData(
          clientX + 216 + x, clientY + 40 + 152 + 8 + y, 1, 1,
        ).data;
        if (
          actual[0] === iconPixels[offset] &&
          actual[1] === iconPixels[offset + 1] &&
          actual[2] === iconPixels[offset + 2]
        ) iconMatches += 1;
      }
    }
    return {
      cardPixel,
      tilePixel: Array.from(tile.slice(0, 3)),
      iconMatches,
      opaqueIconPixels,
    };
  });
  assert.deepEqual(pixels.cardPixel, pixels.tilePixel);
  assert.ok(pixels.opaqueIconPixels > 0);
  assert.equal(
    pixels.iconMatches, pixels.opaqueIconPixels,
    `reward icon mismatch: ${pixels.iconMatches}/${pixels.opaqueIconPixels}`,
  );
  assert.deepEqual(errors, []);
  console.log('PASS: native victory banner, track and three Item.e5 reward cards render');
} finally {
  await browser.close();
}
