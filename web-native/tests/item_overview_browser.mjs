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

    // F10, 情报, 持有道具一览.
    engine._cc_engine_key_down(0x79);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x28);
    engine._cc_engine_key_down(0x0d);
    engine._cc_engine_take_command();
    render();
    const canvas = document.querySelector('#game-window');
    return {
      stage: engine._cc_engine_stage(),
      resource: engine._cc_engine_native_dialog_resource(),
      x: engine._cc_engine_native_dialog_x(),
      y: engine._cc_engine_native_dialog_y(),
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      clientHeight: engine._cc_engine_native_dialog_client_height(),
      tab: engine._cc_engine_item_overview_tab(),
      rows: engine._cc_engine_item_overview_row_count(),
      firstItem: engine._cc_engine_item_overview_row_item(0),
      datasetRows: canvas.dataset.itemOverviewRows,
      datasetTab: canvas.dataset.itemOverviewTab,
      cursor: canvas.style.cursor,
    };
  });

  assert.deepEqual(opened, {
    stage: 4,
    resource: 325,
    x: 73,
    y: 43,
    width: 493,
    height: 353,
    clientWidth: 477,
    clientHeight: 314,
    tab: 0,
    rows: 87,
    firstItem: 0,
    datasetRows: '87',
    datasetTab: '0',
    cursor: 'default',
  });

  const selected = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const listX = engine._cc_engine_native_dialog_control_x(1457);
    const listY = engine._cc_engine_native_dialog_control_y(1457);
    engine._cc_engine_set_pointer(listX + 20, listY + 18 + 8);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_key_down(0x28);
    render();
    return {
      selected: engine._cc_engine_item_overview_selected_row(),
      item: engine._cc_engine_item_overview_row_item(
        engine._cc_engine_item_overview_selected_row(),
      ),
    };
  });
  assert.deepEqual(selected, { selected: 1, item: 1 });

  const consumables = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const tabX = engine._cc_engine_native_dialog_control_x(1029);
    const tabY = engine._cc_engine_native_dialog_control_y(1029);
    engine._cc_engine_set_pointer(tabX + 64 + 10, tabY + 10);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_key_down(0x23);
    const endSelection = engine._cc_engine_item_overview_selected_row();
    engine._cc_engine_key_down(0x24);
    render();
    return {
      tab: engine._cc_engine_item_overview_tab(),
      rows: engine._cc_engine_item_overview_row_count(),
      firstItem: engine._cc_engine_item_overview_row_item(0),
      endSelection,
      homeSelection: engine._cc_engine_item_overview_selected_row(),
      datasetRows: document.querySelector('#game-window').dataset.itemOverviewRows,
    };
  });
  assert.deepEqual(consumables, {
    tab: 1,
    rows: 17,
    firstItem: 87,
    endSelection: 16,
    homeSelection: 0,
    datasetRows: '17',
  });

  const scrolled = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    for (let index = 0; index < 20; index += 1) {
      engine._cc_engine_scroll_native_dialog(1);
    }
    render();
    return {
      scroll: engine._cc_engine_item_overview_scroll_row(),
      dataset: document.querySelector('#game-window').dataset.itemOverviewScroll,
    };
  });
  assert.deepEqual(scrolled, { scroll: 2, dataset: '2' });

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
  console.log('item overview browser checks passed');
} finally {
  await browser.close();
}
