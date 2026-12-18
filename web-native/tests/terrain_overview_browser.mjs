import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const opened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now);
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 2,
      engine._cc_engine_menu_button_y(0) + 2,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();

    // F10, intelligence menu, third row: terrain overview.
    engine._cc_engine_key_down(0x79);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x28);
    engine._cc_engine_key_down(0x28);
    engine._cc_engine_key_down(0x0d);
    engine._cc_engine_take_command();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      resource: engine._cc_engine_native_dialog_resource(),
      x: engine._cc_engine_native_dialog_x(),
      y: engine._cc_engine_native_dialog_y(),
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      clientHeight: engine._cc_engine_native_dialog_client_height(),
      selected: engine._cc_engine_terrain_overview_selected_row(),
      scroll: engine._cc_engine_terrain_overview_scroll_row(),
      datasetRows: canvas.dataset.terrainOverviewRows,
      cursor: canvas.style.cursor,
    };
  });

  assert.deepEqual(opened, {
    resource: 335,
    x: 17,
    y: 10,
    width: 606,
    height: 419,
    clientWidth: 590,
    clientHeight: 380,
    selected: -1,
    scroll: 0,
    datasetRows: '28',
    cursor: 'default',
  });

  const okButtonPixels = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_client_x() + 518;
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_client_y() + 356;
    const assetX = engine._cc_engine_native_dialog_client_x() -
      engine._cc_engine_native_dialog_x() + 518;
    const assetY = engine._cc_engine_native_dialog_client_y() -
      engine._cc_engine_native_dialog_y() + 356;
    const width = 66;
    const height = 21;
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/335.png',
      location.href,
    ).href;
    await image.decode();
    const expected = document.createElement('canvas');
    expected.width = width;
    expected.height = height;
    expected.getContext('2d').drawImage(
      image, assetX, assetY, width, height, 0, 0, width, height,
    );
    const wanted = expected.getContext('2d').getImageData(
      0, 0, width, height,
    ).data;
    const actual = context.getImageData(x, y, width, height).data;
    let difference = 0;
    for (let index = 0; index < wanted.length; index += 1) {
      if (wanted[index] !== actual[index]) difference += 1;
    }
    return difference;
  });
  assert.equal(
    okButtonPixels,
    0,
    'terrain overview default button must match the native capture',
  );

  const selected = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1026);
    const listY = engine._cc_engine_native_dialog_control_y(1026);
    engine._cc_engine_set_pointer(listX + 60, listY + 18 + 49 + 8);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return engine._cc_engine_terrain_overview_selected_row();
  });
  assert.equal(selected, 1);

  const keyboard = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_key_down(0x23);
    const end = {
      selected: engine._cc_engine_terrain_overview_selected_row(),
      scroll: engine._cc_engine_terrain_overview_scroll_row(),
    };
    engine._cc_engine_key_down(0x24);
    render();
    return {
      end,
      home: {
        selected: engine._cc_engine_terrain_overview_selected_row(),
        scroll: engine._cc_engine_terrain_overview_scroll_row(),
      },
    };
  });
  assert.deepEqual(keyboard, {
    end: { selected: 27, scroll: 22 },
    home: { selected: 0, scroll: 0 },
  });

  const scrolled = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    for (let index = 0; index < 30; index += 1) {
      engine._cc_engine_scroll_native_dialog(1);
    }
    render();
    return {
      scroll: engine._cc_engine_terrain_overview_scroll_row(),
      dataset: document.querySelector('#game-window').dataset.terrainOverviewScroll,
    };
  });
  assert.deepEqual(scrolled, { scroll: 22, dataset: '22' });

  const closed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_confirm_x();
    const y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 5, y + 5);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      visible: engine._cc_engine_native_dialog_visible(),
      resource: engine._cc_engine_native_dialog_resource(),
    };
  });
  assert.deepEqual(closed, { visible: 0, resource: 0 });
  assert.deepEqual(pageErrors, []);
  console.log('terrain overview browser checks passed');
} finally {
  await browser.close();
}
