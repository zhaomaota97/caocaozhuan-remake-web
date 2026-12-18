import assert from 'node:assert/strict';
import fs from 'node:fs';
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

async function dialogCaptionPixels(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const x = Number(canvas.dataset.nativeDialogX);
    const y = Number(canvas.dataset.nativeDialogY);
    const width = Number(canvas.dataset.nativeDialogWidth);
    return Array.from(canvas.getContext('2d').getImageData(x, y, width, 31).data);
  });
}

async function dialogClosePoint(page) {
  return page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_native_dialog_x() +
      engine._cc_engine_native_dialog_width() - 12;
    const y = engine._cc_engine_native_dialog_y() + 4 +
      Math.trunc((
        engine._cc_engine_native_dialog_client_y() -
        engine._cc_engine_native_dialog_y() - 14
      ) / 2) + 7;
    return {
      x: bounds.left + (x + engine._cc_engine_client_origin_x()) *
        bounds.width / canvas.width,
      y: bounds.top + (y + engine._cc_engine_client_origin_y()) *
        bounds.height / canvas.height,
    };
  });
}

async function dialogControlPoint(page, controlId) {
  return page.evaluate((id) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    const x = engine._cc_engine_native_dialog_control_x(id) +
      Math.trunc(engine._cc_engine_native_dialog_control_width(id) / 2);
    const y = engine._cc_engine_native_dialog_control_y(id) +
      Math.trunc(engine._cc_engine_native_dialog_control_height(id) / 2);
    return {
      x: bounds.left + (x + engine._cc_engine_client_origin_x()) *
        bounds.width / canvas.width,
      y: bounds.top + (y + engine._cc_engine_client_origin_y()) *
        bounds.height / canvas.height,
    };
  }, controlId);
}

async function dialogControlPixels(page, controlId) {
  return page.evaluate((id) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_control_x(id);
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_control_y(id);
    return Array.from(canvas.getContext('2d').getImageData(
      x,
      y,
      engine._cc_engine_native_dialog_control_width(id),
      engine._cc_engine_native_dialog_control_height(id),
    ).data);
  }, controlId);
}

async function clientImageDiff(page, asset, width, height) {
  return page.evaluate(async ([assetPath, imageWidth, imageHeight]) => {
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const x = Number(canvas.dataset.nativeDialogClientX);
    const y = Number(canvas.dataset.nativeDialogClientY);
    const actual = context.getImageData(x, y, imageWidth, imageHeight).data;
    const response = await fetch(assetPath);
    if (!response.ok) throw new Error(`reference HTTP ${response.status}`);
    const bitmap = await createImageBitmap(await response.blob());
    const referenceCanvas = new OffscreenCanvas(imageWidth, imageHeight);
    const referenceContext = referenceCanvas.getContext('2d');
    referenceContext.drawImage(bitmap, 0, 0);
    const expected = referenceContext.getImageData(0, 0, imageWidth, imageHeight).data;
    let different = 0;
    for (let offset = 0; offset < actual.length; offset += 4) {
      if (actual[offset] !== expected[offset] ||
          actual[offset + 1] !== expected[offset + 1] ||
          actual[offset + 2] !== expected[offset + 2]) {
        different += 1;
      }
    }
    return different;
  }, [asset, width, height]);
}

async function dialogRegionAssetDiff(
  page, asset, sourceX, sourceY, destinationX, destinationY, width, height,
) {
  return page.evaluate(async ([
    assetPath, sourceRectX, sourceRectY, destinationRectX, destinationRectY,
    regionWidth, regionHeight,
  ]) => {
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const dialogX = Number(canvas.dataset.nativeDialogX);
    const dialogY = Number(canvas.dataset.nativeDialogY);
    const actual = context.getImageData(
      dialogX + destinationRectX,
      dialogY + destinationRectY,
      regionWidth,
      regionHeight,
    ).data;
    const response = await fetch(assetPath);
    if (!response.ok) throw new Error(`reference HTTP ${response.status}`);
    const bitmap = await createImageBitmap(await response.blob());
    const referenceCanvas = new OffscreenCanvas(regionWidth, regionHeight);
    const referenceContext = referenceCanvas.getContext('2d');
    referenceContext.drawImage(
      bitmap,
      sourceRectX, sourceRectY, regionWidth, regionHeight,
      0, 0, regionWidth, regionHeight,
    );
    const expected = referenceContext.getImageData(
      0, 0, regionWidth, regionHeight,
    ).data;
    let different = 0;
    for (let offset = 0; offset < actual.length; offset += 4) {
      if (actual[offset] !== expected[offset] ||
          actual[offset + 1] !== expected[offset + 1] ||
          actual[offset + 2] !== expected[offset + 2]) {
        different += 1;
      }
    }
    return different;
  }, [
    asset, sourceX, sourceY, destinationX, destinationY, width, height,
  ]);
}

async function writeClientCapture(page, path, width, height) {
  const dataUrl = await page.evaluate(([imageWidth, imageHeight]) => {
    const canvas = document.querySelector('#game-window');
    const x = Number(canvas.dataset.nativeDialogClientX);
    const y = Number(canvas.dataset.nativeDialogClientY);
    const capture = document.createElement('canvas');
    capture.width = imageWidth;
    capture.height = imageHeight;
    capture.getContext('2d').drawImage(
      canvas, x, y, imageWidth, imageHeight, 0, 0, imageWidth, imageHeight,
    );
    return capture.toDataURL('image/png');
  }, [width, height]);
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync(path, Buffer.from(dataUrl.split(',')[1], 'base64'));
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

  const saveAsset = 'assets/native-scene/native-dialog/save-save.png';
  assert.equal(
    await dialogRegionAssetDiff(page, saveAsset, 5, 2, 0, 0, 362, 29),
    0,
    'save caption must come from the native dialog resource',
  );
  assert.equal(
    await dialogRegionAssetDiff(page, saveAsset, 8, 31, 3, 29, 356, 23),
    0,
    'save prompt and client face must come from the native dialog resource',
  );
  assert.equal(
    await dialogRegionAssetDiff(page, saveAsset, 283, 213, 278, 202, 75, 21),
    0,
    'save cancel button must use the live native dialog position and resource',
  );

  const saveSelected = await rowColors(page, 0);
  const saveNormal = await rowColors(page, 1);
  for (const color of ['189,56,37', '174,52,34', '160,48,32']) {
    assert.ok(saveSelected.includes(color), `missing save selected shade ${color}`);
    assert.ok(!saveNormal.includes(color), `normal row contains selected shade ${color}`);
  }

  assert.equal(
    await page.locator('#game-window').getAttribute('data-native-dialog-has-close-button'),
    '1',
  );
  const captionBefore = await dialogCaptionPixels(page);
  const closePoint = await dialogClosePoint(page);
  await page.mouse.move(closePoint.x, closePoint.y);
  await page.mouse.down();
  await page.waitForTimeout(100);
  const closePressState = await page.evaluate(() => {
    const canvas = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    return {
      pointerX: canvas.dataset.clientX,
      pointerY: canvas.dataset.clientY,
      closePressed: canvas.dataset.nativeDialogClosePressed,
      dialogX: canvas.dataset.nativeDialogX,
      dialogY: canvas.dataset.nativeDialogY,
      dialogWidth: canvas.dataset.nativeDialogWidth,
      clientOriginX: engine._cc_engine_client_origin_x(),
      clientOriginY: engine._cc_engine_client_origin_y(),
    };
  });
  assert.equal(closePressState.closePressed, '1', JSON.stringify(closePressState));
  const captionPressed = await dialogCaptionPixels(page);
  assert.ok(
    captionPressed.some((value, index) => value !== captionBefore[index]),
    'native caption must visibly enter the close-button pressed state',
  );
  const listPoint = await clientPoint(page, 40, 80);
  await page.mouse.move(listPoint.x, listPoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogClosePressed === '0',
  );
  await page.mouse.up();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '338',
  );
  const cancelBefore = await dialogControlPixels(page, 2);
  const cancelPoint = await dialogControlPoint(page, 2);
  await page.mouse.move(cancelPoint.x, cancelPoint.y);
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogPressedControl === '2',
  );
  const cancelPressed = await dialogControlPixels(page, 2);
  assert.ok(
    cancelPressed.some((value, index) => value !== cancelBefore[index]),
    'cancel button must render the native pressed frame',
  );
  await page.mouse.move(listPoint.x, listPoint.y);
  await page.mouse.up();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogPressedControl === '-1',
  );
  assert.equal(
    await page.locator('#game-window').getAttribute('data-native-dialog-resource'),
    '338',
  );

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '340',
  );
  assert.equal(
    await page.locator('#game-window').getAttribute('data-native-dialog-has-close-button'),
    '0',
  );
  assert.deepEqual(await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_control_default(6),
      engine._cc_engine_native_dialog_control_default(7),
    ];
  }), [1, 0]);
  const yesPoint = await dialogControlPoint(page, 6);
  await page.mouse.move(yesPoint.x, yesPoint.y);
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogPressedControl === '6',
  );
  const defaultButtonCorner = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_control_x(6);
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_control_y(6);
    return Array.from(canvas.getContext('2d').getImageData(x, y, 1, 1).data);
  });
  assert.deepEqual(defaultButtonCorner, [100, 100, 100, 255]);
  const outsideButton = await clientPoint(page, 20, 80);
  await page.mouse.move(outsideButton.x, outsideButton.y);
  await page.mouse.up();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '340',
  );
  const confirmGeometry = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      clientHeight: engine._cc_engine_native_dialog_client_height(),
      yesOffset: engine._cc_engine_native_dialog_control_x(6) -
        engine._cc_engine_native_dialog_client_x(),
      noOffset: engine._cc_engine_native_dialog_control_x(7) -
        engine._cc_engine_native_dialog_client_x(),
    };
  });
  assert.deepEqual(confirmGeometry, {
    width: 198,
    height: 125,
    clientWidth: 182,
    clientHeight: 86,
    yesOffset: 10,
    noOffset: 96,
  });
  const confirmAsset =
    'assets/native-scene/native-dialog/save-confirm.png';
  assert.equal(
    await dialogRegionAssetDiff(page, confirmAsset, 0, 0, 0, 0, 198, 31),
    0,
    'save confirmation caption must use the native resource title and frame',
  );
  assert.equal(
    await dialogRegionAssetDiff(page, confirmAsset, 0, 117, 0, 117, 198, 8),
    0,
    'save confirmation shell must use the native resource frame',
  );
  const confirmDiff = await clientImageDiff(
    page,
    'assets/native-scene/native-dialog/save-confirm-client.png',
    182,
    86,
  );
  if (process.env.CAOCAO_CAPTURE) {
    await writeClientCapture(page, 'test-results/save-confirm-client.png', 182, 86);
  }
  assert.equal(confirmDiff, 0);

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '339',
  );
  const noticeGeometry = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      width: engine._cc_engine_native_dialog_width(),
      height: engine._cc_engine_native_dialog_height(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      clientHeight: engine._cc_engine_native_dialog_client_height(),
      okOffset: engine._cc_engine_native_dialog_control_x(6) -
        engine._cc_engine_native_dialog_client_x(),
    };
  });
  assert.deepEqual(noticeGeometry, {
    width: 135,
    height: 125,
    clientWidth: 119,
    clientHeight: 86,
    okOffset: 22,
  });
  assert.equal(
    await dialogRegionAssetDiff(
      page,
      'assets/native-scene/native-dialog/save-notice.png',
      0, 0, 0, 0, 111, 31,
    ),
    0,
    'save notice caption must match the native resource',
  );
  assert.equal(
    await dialogRegionAssetDiff(
      page,
      'assets/native-scene/native-dialog/save-notice.png',
      103, 0, 127, 0, 8, 125,
    ),
    0,
    'save notice right frame must retain the native eight-pixel frame',
  );
  assert.equal(
    await clientImageDiff(
      page,
      'assets/native-scene/native-dialog/save-notice-client.png',
      119,
      86,
    ),
    0,
  );
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '0',
  );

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
  const loadAsset = 'assets/native-scene/native-dialog/save-load.png';
  assert.equal(
    await dialogRegionAssetDiff(page, loadAsset, 5, 2, 0, 0, 362, 29),
    0,
    'load caption must come from the native dialog resource',
  );
  assert.equal(
    await dialogRegionAssetDiff(page, loadAsset, 8, 31, 3, 29, 356, 23),
    0,
    'load prompt and client face must come from the native dialog resource',
  );
  assert.equal(
    await dialogRegionAssetDiff(page, loadAsset, 283, 213, 278, 202, 75, 21),
    0,
    'load cancel button must use the live native dialog position and resource',
  );
  const loadSelected = await rowColors(page, 0);
  for (const color of ['18,113,170', '17,104,157', '16,96,144']) {
    assert.ok(loadSelected.includes(color), `missing load selected shade ${color}`);
  }

  await page.keyboard.press('Escape');
  await page.evaluate(async () => {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('caocao-remake-web', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const title = new Uint8Array(20).fill(0);
    const battleName = new Uint8Array(24).fill(0);
    for (let index = 0; index < title.length; index += 1) {
      title[index] = index % 2 === 0 ? 0xb0 : 0xa1;
    }
    for (let index = 0; index < battleName.length; index += 1) {
      battleName[index] = index % 2 === 0 ? 0xb1 : 0xa2;
    }
    const bytes = new Uint8Array(18 + title.length + battleName.length);
    bytes.set([0x43, 0x43, 0x57, 0x53], 0);
    new DataView(bytes.buffer).setUint16(4, 1, true);
    bytes[6] = 3;
    bytes[7] = 9;
    new DataView(bytes.buffer).setUint32(10, 2, true);
    new DataView(bytes.buffer).setUint16(14, title.length, true);
    new DataView(bytes.buffer).setUint16(16, battleName.length, true);
    bytes.set(title, 18);
    bytes.set(battleName, 18 + title.length);
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('native-saves', 'readwrite');
      transaction.objectStore('native-saves').put({ bytes, savedAt: Date.now() }, 9);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });

  await page.reload({ waitUntil: 'networkidle' });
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
  for (let index = 0; index < 9; index += 1) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '340',
  );
  const expanded = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    return {
      width: engine._cc_engine_native_dialog_width(),
      clientWidth: engine._cc_engine_native_dialog_client_width(),
      selected: engine._cc_engine_save_dialog_selected_row(),
      slot: engine._cc_engine_pending_save_slot(),
      saveSlots: canvas.dataset.saveSlots,
      yesWidth: engine._cc_engine_native_dialog_control_width(6),
      noWidth: engine._cc_engine_native_dialog_control_width(7),
      yesX: engine._cc_engine_native_dialog_control_x(6),
      noX: engine._cc_engine_native_dialog_control_x(7),
    };
  });
  assert.ok(expanded.width > 198, JSON.stringify(expanded));
  assert.equal(expanded.clientWidth, expanded.width - 16);
  assert.equal(expanded.yesWidth, 75);
  assert.equal(expanded.noWidth, 75);
  assert.ok(expanded.noX > expanded.yesX);
  assert.equal(
    await dialogRegionAssetDiff(
      page,
      'assets/native-scene/native-dialog/save-confirm.png',
      190, 0, expanded.width - 8, 0, 8, 125,
    ),
    0,
    'expanded confirmation must move the native eight-pixel right frame',
  );
  if (process.env.CAOCAO_CAPTURE) {
    await writeClientCapture(
      page,
      'test-results/save-confirm-expanded-client.png',
      expanded.clientWidth,
      86,
    );
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '338',
  );
  const expandedClosePoint = await dialogClosePoint(page);
  await page.mouse.click(expandedClosePoint.x, expandedClosePoint.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogResource === '0',
  );
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_pending_save_action()),
    0,
    'closing the save dialog must cancel the pending save transaction',
  );

  assert.deepEqual(pageErrors, []);
  console.log('PASS: native save/load geometry, surfaces and selected-state palettes match');
  await context.close();
} finally {
  await browser.close();
}
