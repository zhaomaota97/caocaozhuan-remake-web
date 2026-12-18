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

    engine._cc_engine_key_down(0x79);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x27);
    engine._cc_engine_key_down(0x28);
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
      scroll: engine._cc_engine_treasure_catalog_scroll_row(),
      detail: engine._cc_engine_treasure_catalog_detail_index(),
      rows: canvas.dataset.treasureCatalogRows,
      datasetScroll: canvas.dataset.treasureCatalogScroll,
      buttonLabel: canvas.dataset.nativeDialogButtonLabel,
      cursor: canvas.style.cursor,
    };
  });

  assert.deepEqual(opened, {
    resource: 333,
    x: 57,
    y: 2,
    width: 526,
    height: 435,
    clientWidth: 510,
    clientHeight: 396,
    scroll: 0,
    detail: -1,
    rows: '50',
    datasetScroll: '0',
    buttonLabel: '确定',
    cursor: 'default',
  });

  const okButtonPixels = await page.evaluate(async () => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_client_x() + 202;
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_client_y() + 137;
    const width = 75;
    const height = 21;
    const image = new Image();
    image.src = new URL(
      'assets/native-scene/native-dialog/325.png', location.href,
    ).href;
    await image.decode();
    const expected = document.createElement('canvas');
    expected.width = width;
    expected.height = height;
    expected.getContext('2d').drawImage(
      image, 409, 321, width, height, 0, 0, width, height,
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
    'treasure catalog default button must use the captured Win32 face',
  );

  const hovered = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const gridX = engine._cc_engine_native_dialog_control_x(1045);
    const gridY = engine._cc_engine_native_dialog_control_y(1045);
    engine._cc_engine_set_pointer(gridX + 170 + 12, gridY + 66 + 12);
    render();
    return {
      hovered: engine._cc_engine_treasure_catalog_hovered_index(),
      dataset: document.querySelector('#game-window').dataset.treasureCatalogHovered,
    };
  });
  assert.deepEqual(hovered, { hovered: 4, dataset: '4' });

  const detailOpened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    engine._cc_engine_set_screen_metrics(800, 650, 77, 80);
    engine._cc_engine_set_screen_pointer(610, 300);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    render();
    return {
      resource: engine._cc_engine_native_dialog_resource(),
      detail: engine._cc_engine_treasure_catalog_detail_index(),
      open: engine._cc_engine_treasure_catalog_detail_open(),
      originX: engine._cc_engine_native_item_detail_origin_x(),
      originY: engine._cc_engine_native_item_detail_origin_y(),
      dataset: document.querySelector('#game-window').dataset.treasureCatalogDetail,
      buttonLabel: document.querySelector('#game-window').dataset.nativeDialogButtonLabel,
    };
  });
  assert.deepEqual(detailOpened, {
    resource: 333,
    detail: 4,
    open: 1,
    originX: 222,
    originY: 71,
    dataset: '4',
    buttonLabel: '确认',
  });

  const detailDragged = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const originX = engine._cc_engine_native_item_detail_origin_x();
    const originY = engine._cc_engine_native_item_detail_origin_y();
    engine._cc_engine_set_pointer(originX + 20, originY + 20);
    engine._cc_engine_pointer_down();
    render();
    const draggingDown = engine._cc_engine_native_item_detail_dragging();
    const cursorDown = canvas.style.cursor;
    engine._cc_engine_set_pointer(originX + 50, originY + 46);
    render();
    const moved = {
      originX: engine._cc_engine_native_item_detail_origin_x(),
      originY: engine._cc_engine_native_item_detail_origin_y(),
      dragging: engine._cc_engine_native_item_detail_dragging(),
      cursor: canvas.style.cursor,
    };
    engine._cc_engine_pointer_up();
    render();
    const draggingUp = engine._cc_engine_native_item_detail_dragging();
    const cursorUp = canvas.style.cursor;
    engine._cc_engine_set_pointer(originX + 30, originY + 30);
    engine._cc_engine_pointer_down();
    window.dispatchEvent(new Event('blur'));
    render();
    const blurReleased = {
      dragging: engine._cc_engine_native_item_detail_dragging(),
      cursor: canvas.style.cursor,
    };
    window.dispatchEvent(new Event('focus'));
    return {
      draggingDown,
      cursorDown,
      moved,
      draggingUp,
      cursorUp,
      blurReleased,
    };
  });
  assert.deepEqual(detailDragged, {
    draggingDown: 1,
    cursorDown: 'move',
    moved: { originX: 252, originY: 97, dragging: 1, cursor: 'move' },
    draggingUp: 0,
    cursorUp: 'default',
    blurReleased: { dragging: 0, cursor: 'default' },
  });

  const detailPoint = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      x: engine._cc_engine_client_origin_x() +
         engine._cc_engine_native_item_detail_origin_x() + 20,
      y: engine._cc_engine_client_origin_y() +
         engine._cc_engine_native_item_detail_origin_y() + 20,
      width: engine._cc_engine_window_width(),
      height: engine._cc_engine_window_height(),
    };
  });
  const canvas = page.locator('#game-window');
  const canvasBox = await canvas.boundingBox();
  assert.ok(canvasBox);
  await page.mouse.click(
    canvasBox.x + detailPoint.x * canvasBox.width / detailPoint.width,
    canvasBox.y + detailPoint.y * canvasBox.height / detailPoint.height,
    { button: 'right' },
  );
  const detailRightClicked = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      resource: engine._cc_engine_native_dialog_resource(),
      detail: engine._cc_engine_treasure_catalog_detail_index(),
      open: engine._cc_engine_treasure_catalog_detail_open(),
      secondary: document.querySelector('#game-window').dataset.secondaryAction ?? '',
    };
  });
  assert.deepEqual(detailRightClicked, {
    resource: 333, detail: -1, open: 0, secondary: '',
  });

  const scrolled = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    for (let index = 0; index < 30; index += 1) {
      engine._cc_engine_scroll_native_dialog(1);
    }
    render();
    return {
      scroll: engine._cc_engine_treasure_catalog_scroll_row(),
      dataset: document.querySelector('#game-window').dataset.treasureCatalogScroll,
    };
  });
  assert.deepEqual(scrolled, { scroll: 11, dataset: '11' });

  const closed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    const x = engine._cc_engine_native_dialog_confirm_x();
    const y = engine._cc_engine_native_dialog_confirm_y();
    engine._cc_engine_set_pointer(x + 4, y + 4);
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
  console.log('treasure catalog browser checks passed');
} finally {
  await browser.close();
}
