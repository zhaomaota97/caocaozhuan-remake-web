import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 700 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.caocaoWebTarget?.playback));
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.playbackRate === '1',
  );

  const rates = await page.evaluate(() => window.caocaoWebTarget.playback.rates);
  assert.deepEqual(rates, [0.5, 1, 2, 3, 5]);

  const control = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = canvas.width - 164 + 23;
    const y = 18;
    return {
      x: bounds.left + x * bounds.width / canvas.width,
      y: bounds.top + y * bounds.height / canvas.height,
    };
  });

  const expected = ['2', '3', '5', '0.5', '1'];
  for (const rate of expected) {
    await page.mouse.move(control.x, control.y);
    assert.equal(
      await page.locator('#game-window').getAttribute('data-playback-control'),
      'hover',
    );
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForFunction(
      (value) => document.querySelector('#game-window')?.dataset.playbackRate === value,
      rate,
    );
  }

  await page.mouse.click(control.x, control.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.playbackRate === '2',
  );
  const clock = await page.evaluate(async () => {
    const { playback } = window.caocaoWebTarget;
    const wallStart = performance.now();
    const gameStart = playback.now();
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      wall: performance.now() - wallStart,
      game: playback.now() - gameStart,
      rate: playback.rate(),
    };
  });
  assert.equal(clock.rate, 2);
  const measuredRatio = clock.game / clock.wall;
  assert.ok(
    measuredRatio > 1.65 && measuredRatio < 2.35,
    `playback clock ratio ${measuredRatio.toFixed(3)} is not 2x`,
  );

  const pointAtClient = (clientX, clientY) => page.evaluate(
    ({ clientX, clientY }) => {
      const canvas = document.querySelector('#game-window');
      const bounds = canvas.getBoundingClientRect();
      const { engine } = window.caocaoWebTarget;
      return {
        x: bounds.left + (
          clientX + engine._cc_engine_client_origin_x()
        ) * bounds.width / canvas.width,
        y: bounds.top + (
          clientY + engine._cc_engine_client_origin_y()
        ) * bounds.height / canvas.height,
      };
    },
    { clientX, clientY },
  );
  const speedRoot = await pointAtClient(141, -10);
  await page.mouse.click(speedRoot.x, speedRoot.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.topMenuOpenRoot === '3',
  );
  const speedMenu = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      count: engine._cc_engine_top_menu_item_count(3),
      labels: [0, 1, 2, 3].map((index) => (
        engine.UTF8ToString(engine._cc_engine_top_menu_item_label(3, index))
      )),
      commands: [0, 1, 2, 3].map((index) => (
        engine._cc_engine_top_menu_item_command(3, index)
      )),
      checked: [0, 1, 2, 3].map((index) => (
        engine._cc_engine_top_menu_item_checked(3, index)
      )),
    };
  });
  assert.equal(speedMenu.count, 4);
  assert.deepEqual(speedMenu.labels, ['1x', '2x', '3x', '5x']);
  assert.deepEqual(speedMenu.commands, [0x7e80, 0x7e81, 0x7e82, 0x7e83]);
  assert.deepEqual(speedMenu.checked, [0, 1, 0, 0]);
  const threeTimes = await pointAtClient(150, 55);
  await page.mouse.click(threeTimes.x, threeTimes.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.playbackRate === '3',
  );
  assert.deepEqual(await page.evaluate(() => [0, 1, 2, 3].map((index) => (
    window.caocaoWebTarget.engine._cc_engine_top_menu_item_checked(3, index)
  ))), [0, 0, 1, 0]);
  assert.deepEqual(errors, []);
  console.log('PASS: playback control and shared speed menu scale the game clock');
} finally {
  await browser.close();
}
