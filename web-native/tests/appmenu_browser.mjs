import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const targetUrl = process.env.CAOCAO_WEB_URL ?? "http://127.0.0.1:5175/";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.caocaoWebTarget);

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const now = performance.now();
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now);
    window.caocaoWebTarget.render();
  });
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.stage === "application_menu",
  );
  const canvas = page.locator("#game-window");
  const compareMenuAsset = (path, crop = null) => page.evaluate(async ({ path, crop }) => {
    const { engine } = window.caocaoWebTarget;
    const element = document.querySelector("#game-window");
    const context = element.getContext("2d");
    const image = new Image();
    image.src = new URL(path, location.href).href;
    await image.decode();
    const width = engine._cc_engine_menu_width();
    const height = engine._cc_engine_menu_height();
    const expected = document.createElement("canvas");
    expected.width = width;
    expected.height = height;
    const expectedContext = expected.getContext("2d");
    if (crop) {
      expectedContext.drawImage(image, crop[0], crop[1], width, height, 0, 0, width, height);
    } else {
      expectedContext.drawImage(image, 0, 0);
    }
    const wanted = expectedContext.getImageData(0, 0, width, height).data;
    const actual = context.getImageData(
      engine._cc_engine_client_origin_x() + engine._cc_engine_menu_x(),
      engine._cc_engine_client_origin_y() + engine._cc_engine_menu_y(),
      width,
      height,
    ).data;
    let count = 0;
    for (let index = 0; index < wanted.length; index += 1) {
      if (wanted[index] !== actual[index]) count += 1;
    }
    return count;
  }, { path, crop });
  assert.equal(
    await compareMenuAsset("assets/native/native-main-menu-window.png"),
    0,
    "active main-menu window must match the native surface",
  );
  await page.evaluate(() => {
    window.caocaoWebTarget.engine._cc_engine_set_focus(0);
    window.caocaoWebTarget.render();
  });
  assert.equal(
    await compareMenuAsset("assets/native/native-main-menu-inactive.png", [5, 5]),
    0,
    "inactive main-menu window must crop the five-pixel PrintWindow shadow",
  );
  await page.evaluate(() => {
    window.caocaoWebTarget.engine._cc_engine_set_focus(1);
    window.caocaoWebTarget.render();
  });
  const box = await canvas.boundingBox();
  assert.ok(box);
  const point = (clientX, clientY) => page.evaluate(({ clientX, clientY }) => {
    const element = document.querySelector("#game-window");
    const bounds = element.getBoundingClientRect();
    const { engine } = window.caocaoWebTarget;
    return {
      x: bounds.left + (
        clientX + engine._cc_engine_client_origin_x()
      ) * bounds.width / element.width,
      y: bounds.top + (
        clientY + engine._cc_engine_client_origin_y()
      ) * bounds.height / element.height,
    };
  }, { clientX, clientY });
  const nativeToggleSnapshot = (controlId, radio) => page.evaluate(
    ({ controlId, radio }) => {
      const element = document.querySelector('#game-window');
      const context = element.getContext('2d');
      const { engine } = window.caocaoWebTarget;
      const clientX = engine._cc_engine_native_dialog_control_x(controlId);
      const clientY = engine._cc_engine_native_dialog_control_y(controlId);
      const height = engine._cc_engine_native_dialog_control_height(controlId);
      const x = engine._cc_engine_client_origin_x() + clientX;
      const y = engine._cc_engine_client_origin_y() + clientY +
        (radio ? 0 : Math.trunc((height - 12) / 2));
      return {
        clientX,
        clientY,
        face: Array.from(context.getImageData(x, y, 13, 13).data),
        interior: Array.from(context.getImageData(x + 5, y + 2, 1, 1).data),
      };
    },
    { controlId, radio },
  );

  assert.equal(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_top_menu_root_state(0),
  ), 1);
  const startGame = await point(318, 186);
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const element = document.querySelector("#game-window");
    const menuX = engine._cc_engine_client_origin_x() + engine._cc_engine_menu_x();
    const menuY = engine._cc_engine_client_origin_y() + engine._cc_engine_menu_y();
    window.__nativeAppMenuNormal = new Uint8ClampedArray(
      element.getContext("2d").getImageData(
        menuX,
        menuY,
        engine._cc_engine_menu_width(),
        engine._cc_engine_menu_height(),
      ).data,
    );
  });
  await page.mouse.move(startGame.x, startGame.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.hover === "0",
  );
  const hoverDifference = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const element = document.querySelector("#game-window");
    const menuX = engine._cc_engine_client_origin_x() + engine._cc_engine_menu_x();
    const menuY = engine._cc_engine_client_origin_y() + engine._cc_engine_menu_y();
    const current = element.getContext("2d").getImageData(
      menuX,
      menuY,
      engine._cc_engine_menu_width(),
      engine._cc_engine_menu_height(),
    ).data;
    let count = 0;
    for (let index = 0; index < current.length; index += 1) {
      if (current[index] !== window.__nativeAppMenuNormal[index]) count += 1;
    }
    return count;
  });
  // Resource 193 follows native push-button semantics: hover updates hit
  // state and the pointer, but does not repaint the button face.
  assert.equal(hoverDifference, 0, "main-menu hover must not synthesize a frame");
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.pressed === "0",
  );
  const pressedDifference = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const element = document.querySelector("#game-window");
    const menuX = engine._cc_engine_client_origin_x() + engine._cc_engine_menu_x();
    const menuY = engine._cc_engine_client_origin_y() + engine._cc_engine_menu_y();
    const buttonX = engine._cc_engine_menu_button_x(0) - engine._cc_engine_menu_x();
    const buttonY = engine._cc_engine_menu_button_y(0) - engine._cc_engine_menu_y();
    const buttonWidth = engine._cc_engine_menu_button_width(0);
    const buttonHeight = engine._cc_engine_menu_button_height(0);
    const width = engine._cc_engine_menu_width();
    const current = element.getContext("2d").getImageData(
      menuX,
      menuY,
      width,
      engine._cc_engine_menu_height(),
    ).data;
    let changed = 0;
    let outsideButton = 0;
    for (let index = 0; index < current.length; index += 4) {
      if (current[index] === window.__nativeAppMenuNormal[index] &&
          current[index + 1] === window.__nativeAppMenuNormal[index + 1] &&
          current[index + 2] === window.__nativeAppMenuNormal[index + 2] &&
          current[index + 3] === window.__nativeAppMenuNormal[index + 3]) continue;
      changed += 1;
      const pixel = index / 4;
      const x = pixel % width;
      const y = Math.floor(pixel / width);
      if (x < buttonX || x >= buttonX + buttonWidth ||
          y < buttonY || y >= buttonY + buttonHeight) outsideButton += 1;
    }
    return { changed, outsideButton };
  });
  assert.ok(pressedDifference.changed > 0, "pointer-down must paint the native pressed face");
  assert.equal(pressedDifference.outsideButton, 0);
  await page.mouse.up();
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.stage === "opening_scene",
  );
  assert.equal(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_top_menu_root_state(0),
  ), 0);

  await page.keyboard.press("F10");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuOpenRoot === "0",
  );
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuHoveredItem === "1",
  );
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  for (let index = 0; index < 4; index += 1) await page.keyboard.press("ArrowDown");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuHoveredItem === "7",
  );
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.command === "40073",
  );
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.nativeDialogResource === "348",
  );
  assert.equal(await canvas.getAttribute("data-native-dialog-width"), "315");
  assert.equal(await canvas.getAttribute("data-native-dialog-height"), "146");
  assert.equal(await canvas.getAttribute("data-native-dialog-client-width"), "299");
  assert.equal(await canvas.getAttribute("data-native-dialog-client-height"), "107");
  assert.deepEqual(await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_control_default(2),
      engine._cc_engine_native_dialog_control_default(1),
    ];
  }), [1, 0]);
  const dialogPixels = await page.evaluate(async () => {
    const element = document.querySelector("#game-window");
    const context = element.getContext("2d");
    const { engine } = window.caocaoWebTarget;
    const load = async (path) => {
      const image = new Image();
      image.src = new URL(path, location.href).href;
      await image.decode();
      return image;
    };
    const matches = async (path, x, y, width, height) => {
      const expected = document.createElement("canvas");
      expected.width = width;
      expected.height = height;
      const expectedContext = expected.getContext("2d");
      expectedContext.drawImage(await load(path), 0, 0);
      const wanted = expectedContext.getImageData(0, 0, width, height).data;
      const actual = context.getImageData(
        x + engine._cc_engine_client_origin_x(),
        y + engine._cc_engine_client_origin_y(),
        width,
        height,
      ).data;
      if (wanted.length !== actual.length) return false;
      for (let index = 0; index < wanted.length; index += 1) {
        if (wanted[index] !== actual[index]) return false;
      }
      return true;
    };
    return {
      client: await matches(
        "assets/native-scene/native-dialog/version-info-client.png",
        engine._cc_engine_native_dialog_client_x(),
        engine._cc_engine_native_dialog_client_y(),
        299,
        107,
      ),
      caption: await matches(
        "assets/native-scene/native-dialog/version-info-caption-active.png",
        engine._cc_engine_native_dialog_x(),
        engine._cc_engine_native_dialog_y(),
        315,
        31,
      ),
    };
  });
  assert.deepEqual(dialogPixels, { client: true, caption: true });
  await canvas.screenshot({
    path: path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "dist",
      "version-info-dialog.png",
    ),
  });
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.nativeDialogResource === "0",
  );
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.command === "2",
  );
  await page.keyboard.press("F10");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.nativeDialogResource === "107",
  );
  assert.equal(await canvas.getAttribute("data-native-dialog-width"), "261");
  assert.equal(await canvas.getAttribute("data-native-dialog-height"), "368");
  assert.equal(await canvas.getAttribute("data-native-dialog-client-width"), "245");
  assert.equal(await canvas.getAttribute("data-native-dialog-client-height"), "329");
  assert.deepEqual(await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return [
      engine._cc_engine_native_dialog_control_default(1),
      engine._cc_engine_native_dialog_control_default(2),
    ];
  }), [1, 0]);
  const environmentPixels = await page.evaluate(async () => {
    const element = document.querySelector("#game-window");
    const context = element.getContext("2d");
    const { engine } = window.caocaoWebTarget;
    const load = async (path) => {
      const image = new Image();
      image.src = new URL(path, location.href).href;
      await image.decode();
      return image;
    };
    const matches = async (path, x, y, width, height) => {
      const expected = document.createElement("canvas");
      expected.width = width;
      expected.height = height;
      const expectedContext = expected.getContext("2d");
      expectedContext.drawImage(await load(path), 0, 0);
      const wanted = expectedContext.getImageData(0, 0, width, height).data;
      const actual = context.getImageData(
        x + engine._cc_engine_client_origin_x(),
        y + engine._cc_engine_client_origin_y(),
        width,
        height,
      ).data;
      if (wanted.length !== actual.length) return { ok: false, count: -1, samples: [] };
      let count = 0;
      const samples = [];
      for (let index = 0; index < wanted.length; index += 4) {
        if (wanted[index] !== actual[index] ||
            wanted[index + 1] !== actual[index + 1] ||
            wanted[index + 2] !== actual[index + 2] ||
            wanted[index + 3] !== actual[index + 3]) {
          count += 1;
          if (samples.length < 16) {
            samples.push([(index / 4) % width, Math.floor(index / 4 / width)]);
          }
        }
      }
      return { ok: count === 0, count, samples };
    };
    return {
      client: await matches(
        "assets/native-scene/native-dialog/environment-settings-client.png",
        engine._cc_engine_native_dialog_client_x(),
        engine._cc_engine_native_dialog_client_y(),
        245,
        329,
      ),
      caption: await matches(
        "assets/native-scene/native-dialog/environment-settings-active.png",
        engine._cc_engine_native_dialog_x(),
        engine._cc_engine_native_dialog_y(),
        261,
        31,
      ),
    };
  });
  await canvas.screenshot({
    path: path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "dist",
      "environment-settings-dialog.png",
    ),
  });
  assert.equal(environmentPixels.client.count, 0);
  assert.equal(environmentPixels.caption.count, 0);
  const environmentCaptionBefore = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    return Array.from(context.getImageData(
      engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_x(),
      engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_y(),
      engine._cc_engine_native_dialog_width(),
      31,
    ).data);
  });
  const environmentClose = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const dialogX = engine._cc_engine_native_dialog_x();
    const dialogY = engine._cc_engine_native_dialog_y();
    const borderY = engine._cc_engine_native_dialog_client_y() - dialogY;
    return {
      x: dialogX + engine._cc_engine_native_dialog_width() - 12,
      y: dialogY + 4 + Math.trunc((borderY - 14) / 2) + 7,
    };
  });
  const environmentClosePoint = await point(environmentClose.x, environmentClose.y);
  await page.mouse.move(environmentClosePoint.x, environmentClosePoint.y);
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogClosePressed === '1',
  );
  const environmentCaptionPressed = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    return Array.from(context.getImageData(
      engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_x(),
      engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_y(),
      engine._cc_engine_native_dialog_width(),
      31,
    ).data);
  });
  assert.ok(environmentCaptionPressed.some(
    (value, index) => value !== environmentCaptionBefore[index],
  ));
  const environmentInside = await point(20, 80);
  await page.mouse.move(environmentInside.x, environmentInside.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogClosePressed === '0',
  );
  await page.mouse.up();
  assert.equal(await canvas.getAttribute('data-native-dialog-resource'), '107');
  const checkboxBefore = await nativeToggleSnapshot(1036, false);
  const checkboxPoint = await point(
    checkboxBefore.clientX + 3,
    checkboxBefore.clientY + 8,
  );
  await page.mouse.move(checkboxPoint.x, checkboxPoint.y);
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogPressedControl === '1036',
  );
  const checkboxPressed = await nativeToggleSnapshot(1036, false);
  assert.notDeepEqual(checkboxPressed.face, checkboxBefore.face);
  assert.deepEqual(checkboxPressed.interior.slice(0, 3), [240, 240, 240]);
  const checkboxOutside = await point(20, 80);
  await page.mouse.move(checkboxOutside.x, checkboxOutside.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogHoveredControl !== '1036',
  );
  const checkboxRestored = await nativeToggleSnapshot(1036, false);
  assert.deepEqual(checkboxRestored.face, checkboxBefore.face);
  await page.mouse.up();
  assert.equal(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_control_state(1036),
  ), 1);
  await page.mouse.click(checkboxPoint.x, checkboxPoint.y);
  await page.evaluate(() => window.caocaoWebTarget.render());
  assert.equal(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_control_state(1036),
  ), 0);

  const radioBefore = await nativeToggleSnapshot(1040, true);
  const radioPoint = await point(
    radioBefore.clientX + 5,
    radioBefore.clientY + 5,
  );
  await page.mouse.move(radioPoint.x, radioPoint.y);
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogPressedControl === '1040',
  );
  const radioPressed = await nativeToggleSnapshot(1040, true);
  assert.notDeepEqual(radioPressed.face, radioBefore.face);
  assert.deepEqual(radioPressed.interior.slice(0, 3), [240, 240, 240]);
  await page.mouse.move(checkboxOutside.x, checkboxOutside.y);
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.nativeDialogHoveredControl !== '1040',
  );
  const radioRestored = await nativeToggleSnapshot(1040, true);
  assert.deepEqual(radioRestored.face, radioBefore.face);
  await page.mouse.up();
  assert.equal(await page.evaluate(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_control_state(1040),
  ), 0);
  await page.mouse.click(radioPoint.x, radioPoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_native_dialog_control_state(1040) === 1,
  );
  const combo = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      x: engine._cc_engine_native_dialog_control_x(1488),
      y: engine._cc_engine_native_dialog_control_y(1488),
      width: engine._cc_engine_native_dialog_control_width(1488),
      height: engine._cc_engine_native_dialog_control_height(1488),
    };
  });
  const comboPoint = await point(
    combo.x + Math.trunc(combo.width / 2),
    combo.y + Math.trunc(combo.height / 2),
  );
  await page.mouse.click(comboPoint.x, comboPoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_environment_combo_open() === 1,
  );
  const comboOptionPoint = await point(
    combo.x + 4,
    combo.y + combo.height + 15,
  );
  await page.mouse.move(comboOptionPoint.x, comboOptionPoint.y);
  await page.waitForFunction(
    () => window.caocaoWebTarget.engine._cc_engine_environment_combo_hovered_option() === 1,
  );
  const comboHoverColor = await page.evaluate(({ combo }) => {
    const context = document.querySelector('#game-window').getContext('2d');
    const { engine } = window.caocaoWebTarget;
    const x = engine._cc_engine_client_origin_x() + combo.x + 2;
    const y = engine._cc_engine_client_origin_y() +
      combo.y + combo.height + 1 + 12 + 2;
    return Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3));
  }, { combo });
  assert.deepEqual(comboHoverColor, [0, 120, 215]);
  await page.keyboard.press('Escape');
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.nativeDialogResource === "0",
  );
  await page.keyboard.press("F10");
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuOpenRoot === "-1",
  );

  const root = await point(20, -10);
  await page.mouse.click(root.x, root.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuOpenRoot === "0",
  );

  const comparePopupSurface = (path) => page.evaluate(async (path) => {
    const { engine } = window.caocaoWebTarget;
    const element = document.querySelector("#game-window");
    const context = element.getContext("2d");
    const image = new Image();
    image.src = new URL(path, location.href).href;
    await image.decode();
    const root = engine._cc_engine_top_menu_open_root();
    const x = engine._cc_engine_client_origin_x() +
      engine._cc_engine_top_menu_popup_x(root) - 3;
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_top_menu_popup_y(root) - 3;
    const expected = document.createElement("canvas");
    expected.width = image.naturalWidth;
    expected.height = image.naturalHeight;
    const expectedContext = expected.getContext("2d");
    expectedContext.drawImage(image, 0, 0);
    const wanted = expectedContext.getImageData(
      0, 0, expected.width, expected.height,
    ).data;
    const actual = context.getImageData(
      x, y, expected.width, expected.height,
    ).data;
    let difference = 0;
    for (let index = 0; index < wanted.length; index += 1) {
      if (wanted[index] !== actual[index]) difference += 1;
    }
    return { width: expected.width, height: expected.height, difference };
  }, path);
  assert.deepEqual(
    await comparePopupSurface(
      "assets/native-scene/native-menu/appmenu-0-normal.png",
    ),
    { width: 146, height: 81, difference: 0 },
    "closed native popup surface must match the captured Win32 menu",
  );

  const item = await point(20, 10);
  await page.mouse.move(item.x, item.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.topMenuHoveredItem === "0",
  );
  assert.deepEqual(
    await comparePopupSurface(
      "assets/native-scene/native-menu/appmenu-0-hover.png",
    ),
    { width: 146, height: 81, difference: 0 },
    "hovered native popup surface must match the captured Win32 menu",
  );
  await canvas.screenshot({
    path: path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "dist",
      "appmenu-open.png",
    ),
  });

  const menuColors = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    const context = document.querySelector('#game-window').getContext('2d');
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const rootX = clientX + engine._cc_engine_top_menu_root_x(0);
    const rootY = clientY + engine._cc_engine_top_menu_root_y(0);
    const popupX = clientX + engine._cc_engine_top_menu_popup_x(0);
    const popupY = clientY + engine._cc_engine_top_menu_popup_y(0);
    const popupWidth = engine._cc_engine_top_menu_popup_width(0);
    const itemY = (index) => popupY +
      engine._cc_engine_top_menu_item_y(0, index);
    const sample = (x, y) => Array.from(
      context.getImageData(x, y, 1, 1).data.slice(0, 3),
    );
    return {
      menuBar: sample(clientX + engine._cc_engine_client_width() - 8, rootY + 8),
      openRoot: sample(rootX + engine._cc_engine_top_menu_root_width(0) - 4,
        rootY + 9),
      popup: sample(popupX + popupWidth - 6, itemY(1) + 11),
      hover: sample(popupX + popupWidth - 6, itemY(0) + 11),
    };
  });
  assert.deepEqual(menuColors, {
    menuBar: [240, 240, 240],
    openRoot: [243, 243, 243],
    popup: [249, 249, 249],
    hover: [240, 240, 240],
  });

  await page.mouse.click(item.x, item.y);
  await page.waitForFunction(
    () => document.querySelector("#game-window")?.dataset.nativeDialogResource === "337",
  );
  await page.evaluate(() => window.caocaoWebTarget.render());
  assert.equal(
    await canvas.getAttribute("data-top-menu-open-root"),
    "-1",
  );
  assert.deepEqual(pageErrors, []);
  console.log("PASS: browser APPMENU and native version/environment dialogs");
} finally {
  await browser.close();
}
