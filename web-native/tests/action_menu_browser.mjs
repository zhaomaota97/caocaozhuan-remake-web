import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const s00 = await readFile(new URL('../public/assets/native-scene/S_00.eex', import.meta.url));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

async function openBattle(page) {
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);
  await page.evaluate(async (bytes) => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
    engine._cc_engine_update(performance.now() + 3100);
    engine._cc_engine_media_finished(1, performance.now());
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_take_command();
    let time = performance.now();
    for (let step = 0; step < 30000 && !engine._cc_engine_story_choice_visible(); step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    if (engine._cc_engine_story_choice_visible()) {
      time += 15 * 50;
      engine._cc_engine_update(time);
      engine._cc_engine_set_pointer(220, 204);
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      time += 100;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 30000 && engine._cc_engine_queued_story_selector() < 0; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    const source = Uint8Array.from(bytes);
    const pointer = engine._malloc(source.length);
    engine.HEAPU8.set(source, pointer);
    const loaded = engine._cc_engine_story_load_queued(pointer, source.length);
    engine._free(pointer);
    if (loaded === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    for (let step = 0; step < 30000 && engine._cc_engine_story_scene_mode() !== 3; step += 1) {
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 30000 && engine._cc_engine_story_dialogue_visible(); step += 1) {
      engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    for (let step = 0; step < 60000; step += 1) {
      if (
        engine._cc_engine_story_dialogue_visible() === 0 &&
        engine._cc_engine_story_player_command_ready() === 1
      ) break;
      if (engine._cc_engine_story_dialogue_visible()) engine._cc_engine_story_advance();
      time += 50;
      engine._cc_engine_update(time);
    }
    window.caocaoWebTarget.render();
  }, [...s00]);
  await page.waitForFunction(
    () => {
      const dataset = document.querySelector('#game-window').dataset;
      return dataset.battleActionMenuReady === '1' && dataset.battleMapReady === '1';
    },
  );
}

async function pagePoint(page, x, y) {
  return page.evaluate(([clientX, clientY]) => {
    const { engine } = window.caocaoWebTarget;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (clientX + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top + (clientY + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, [x, y]);
}

async function selectFirstActor(page) {
  const target = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
      if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
      if (engine._cc_engine_story_battle_actor_selection(slot) === 1) continue;
      const x = engine._cc_engine_story_battle_actor_x(slot);
      const y = engine._cc_engine_story_battle_actor_y(slot);
      if (x >= engine._cc_engine_story_battle_width() ||
          y >= engine._cc_engine_story_battle_height()) continue;
      return {
        slot, worldX: x, worldY: y,
        clientX: x * 48 - engine._cc_engine_story_battle_camera_x() + 24,
        clientY: y * 48 - engine._cc_engine_story_battle_camera_y() +
          engine._cc_engine_story_battle_view_top() + 24,
      };
    }
    return null;
  });
  assert.ok(target);
  const point = await pagePoint(page, target.clientX, target.clientY);
  await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(100);
  return { ...target, point };
}

async function menuControlPoint(page, control) {
  return page.evaluate((id) => {
    const { engine } = window.caocaoWebTarget;
    const top = id === 0x507 ? 2 : id === 0x508 ? 23 : id === 0x509 ? 44 :
      id === 0x50b ? 69 : 95;
    const x = engine._cc_engine_story_battle_action_menu_x() + 3 + 40;
    const y = engine._cc_engine_story_battle_action_menu_y() + 3 + top + 10;
    const canvas = document.querySelector('#game-window');
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + (x + engine._cc_engine_client_origin_x()) * bounds.width / canvas.width,
      y: bounds.top + (y + engine._cc_engine_client_origin_y()) * bounds.height / canvas.height,
    };
  }, control);
}

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openBattle(page);

  const selected = await selectFirstActor(page);
  assert.equal(await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_phase()), 1);
  assert.equal(
    await page.evaluate(() => window.caocaoWebTarget.engine._cc_engine_story_battle_action_menu_visible()),
    0,
  );

  await page.mouse.click(selected.point.x, selected.point.y);
  await page.waitForTimeout(100);
  const opened = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      phase: engine._cc_engine_story_battle_phase(),
      visible: engine._cc_engine_story_battle_action_menu_visible(),
      x: engine._cc_engine_story_battle_action_menu_x(),
      y: engine._cc_engine_story_battle_action_menu_y(),
      moveCells: Array.from({ length: engine._cc_engine_story_battle_width() *
        engine._cc_engine_story_battle_height() }, (_, index) =>
        engine._cc_engine_story_battle_move_cell(index)).reduce((sum, value) => sum + value, 0),
    };
  });
  assert.equal(opened.phase, 3);
  assert.equal(opened.visible, 1);
  assert.equal(opened.moveCells, 0);
  const menuPlacement = await page.evaluate((worldX) => ({
    cameraX: window.caocaoWebTarget.engine._cc_engine_story_battle_camera_x(),
    viewWidth: window.caocaoWebTarget.engine._cc_engine_story_battle_view_width(),
  }), selected.worldX);
  const relativeX = selected.worldX * 48 - menuPlacement.cameraX;
  const expectedX = relativeX + (relativeX < menuPlacement.viewWidth / 2 ? 64 : -105);
  assert.equal(opened.x, expectedX);

  const beforeHover = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    const x = engine._cc_engine_client_origin_x() + engine._cc_engine_story_battle_action_menu_x() + 3;
    const y = engine._cc_engine_client_origin_y() + engine._cc_engine_story_battle_action_menu_y() + 3;
    return [...canvas.getContext('2d').getImageData(x, y, 83, 116).data];
  });
  const waitPoint = await menuControlPoint(page, 0x50b);
  await page.mouse.move(waitPoint.x, waitPoint.y);
  await page.waitForTimeout(100);
  const hover = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    const x = engine._cc_engine_client_origin_x() + engine._cc_engine_story_battle_action_menu_x() + 3;
    const y = engine._cc_engine_client_origin_y() + engine._cc_engine_story_battle_action_menu_y() + 3;
    return {
      control: engine._cc_engine_story_battle_action_menu_hovered(),
      pixels: [...canvas.getContext('2d').getImageData(x, y, 83, 116).data],
    };
  });
  assert.equal(hover.control, 0x50b);
  let changed = 0;
  for (let index = 0; index < beforeHover.length; index += 4) {
    if (beforeHover[index] !== hover.pixels[index] ||
        beforeHover[index + 1] !== hover.pixels[index + 1] ||
        beforeHover[index + 2] !== hover.pixels[index + 2]) changed += 1;
  }
  // The recovered Win32 owner-draw path paints normal and hover identically
  // for these non-themed push buttons. Pressing is the observable state change.
  assert.equal(changed, 0);

  await page.mouse.down();
  await page.waitForTimeout(50);
  const pressed = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    const canvas = document.querySelector('#game-window');
    const x = engine._cc_engine_client_origin_x() + engine._cc_engine_story_battle_action_menu_x() + 3;
    const y = engine._cc_engine_client_origin_y() + engine._cc_engine_story_battle_action_menu_y() + 3;
    return {
      control: engine._cc_engine_story_battle_action_menu_pressed(),
      pixels: [...canvas.getContext('2d').getImageData(x, y, 83, 116).data],
    };
  });
  assert.equal(pressed.control, 0x50b);
  changed = 0;
  for (let index = 0; index < hover.pixels.length; index += 4) {
    if (hover.pixels[index] !== pressed.pixels[index] ||
        hover.pixels[index + 1] !== pressed.pixels[index + 1] ||
        hover.pixels[index + 2] !== pressed.pixels[index + 2]) changed += 1;
  }
  assert.ok(changed > 100, `action-menu pressed state changed only ${changed} pixels`);
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await page.mouse.move(waitPoint.x, waitPoint.y);

  await page.mouse.click(waitPoint.x, waitPoint.y, { button: 'right' });
  await page.waitForTimeout(100);
  const restored = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    return {
      phase: engine._cc_engine_story_battle_phase(),
      menu: engine._cc_engine_story_battle_action_menu_visible(),
      selected: engine._cc_engine_story_battle_selected_slot(),
      x: engine._cc_engine_story_battle_actor_x(slot),
      y: engine._cc_engine_story_battle_actor_y(slot),
    };
  }, selected.slot);
  assert.equal(restored.phase, 0);
  assert.equal(restored.menu, 0);
  assert.equal(restored.selected, -1);
  assert.deepEqual([restored.x, restored.y], [selected.worldX, selected.worldY]);

  const moveActor = await selectFirstActor(page);
  assert.equal(moveActor.slot, selected.slot);
  const destination = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    const width = engine._cc_engine_story_battle_width();
    const height = engine._cc_engine_story_battle_height();
    const originX = engine._cc_engine_story_battle_actor_x(slot);
    const originY = engine._cc_engine_story_battle_actor_y(slot);
    for (let index = 0; index < width * height; index += 1) {
      if (engine._cc_engine_story_battle_move_cell(index) === 0) continue;
      const x = index % width;
      const y = Math.trunc(index / width);
      if (x === originX && y === originY) continue;
      return {
        x,
        y,
        clientX: x * 48 - engine._cc_engine_story_battle_camera_x() + 24,
        clientY: y * 48 - engine._cc_engine_story_battle_camera_y() + 64,
      };
    }
    return null;
  }, moveActor.slot);
  assert.ok(destination);
  const destinationPoint = await pagePoint(page, destination.clientX, destination.clientY);
  await page.mouse.click(destinationPoint.x, destinationPoint.y);
  await page.waitForTimeout(80);
  const moving = await page.evaluate(() => {
    const { engine, render } = window.caocaoWebTarget;
    render();
    return {
      phase: engine._cc_engine_story_battle_phase(),
      menu: engine._cc_engine_story_battle_action_menu_visible(),
    };
  });
  assert.equal(moving.phase, 2);
  assert.equal(moving.menu, 0);
  await page.waitForFunction(() => {
    const { engine } = window.caocaoWebTarget;
    return engine._cc_engine_story_battle_phase() === 3 &&
      engine._cc_engine_story_battle_action_menu_visible() === 1;
  }, null, { timeout: 10000 });
  const arrived = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    return {
      x: engine._cc_engine_story_battle_actor_x(slot),
      y: engine._cc_engine_story_battle_actor_y(slot),
    };
  }, moveActor.slot);
  assert.deepEqual([arrived.x, arrived.y], [destination.x, destination.y]);
  const waitAfterMove = await menuControlPoint(page, 0x50b);
  await page.mouse.move(waitAfterMove.x, waitAfterMove.y);
  await page.waitForTimeout(50);
  assert.equal(
    await page.evaluate(() =>
      window.caocaoWebTarget.engine._cc_engine_story_battle_action_menu_hovered()),
    0x50b,
  );
  await page.mouse.down();
  const pressedWait = await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    return {
      pressed: engine._cc_engine_story_battle_action_menu_pressed(),
      phase: engine._cc_engine_story_battle_phase(),
      menu: engine._cc_engine_story_battle_action_menu_visible(),
      selected: engine._cc_engine_story_battle_selected_slot(),
    };
  });
  assert.deepEqual(pressedWait, {
    pressed: 0x50b,
    phase: 3,
    menu: 1,
    selected: moveActor.slot,
  });
  await page.mouse.up();
  const releasedWait = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    return {
      flags: engine._cc_engine_story_battle_actor_flags(slot),
      phase: engine._cc_engine_story_battle_phase(),
      menu: engine._cc_engine_story_battle_action_menu_visible(),
      selected: engine._cc_engine_story_battle_selected_slot(),
      pressed: engine._cc_engine_story_battle_action_menu_pressed(),
    };
  }, moveActor.slot);
  assert.notEqual(releasedWait.flags & 2, 0);
  assert.deepEqual(
    [releasedWait.phase, releasedWait.menu, releasedWait.selected, releasedWait.pressed],
    [0, 0, -1, -1],
  );
  await page.waitForTimeout(100);
  const waited = await page.evaluate((slot) => {
    const { engine } = window.caocaoWebTarget;
    return {
      phase: engine._cc_engine_story_battle_phase(),
      menu: engine._cc_engine_story_battle_action_menu_visible(),
      selected: engine._cc_engine_story_battle_selected_slot(),
      x: engine._cc_engine_story_battle_actor_x(slot),
      y: engine._cc_engine_story_battle_actor_y(slot),
      flags: engine._cc_engine_story_battle_actor_flags(slot),
    };
  }, moveActor.slot);
  assert.equal(waited.phase, 0);
  assert.equal(waited.menu, 0);
  assert.equal(waited.selected, -1);
  assert.deepEqual([waited.x, waited.y], [destination.x, destination.y]);
  assert.notEqual(waited.flags & 2, 0, JSON.stringify(waited));
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native action menu waits for movement, owns input, cancels, restores and waits in place');
} finally {
  await browser.close();
}
