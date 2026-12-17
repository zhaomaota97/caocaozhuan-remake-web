import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'dist');
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  const battleAssetRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    if (/battle-map-00|Unit_mov\/resource_/.test(request.url())) {
      battleAssetRequests.push(request.url());
    }
  });
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game-window');
    return canvas?.dataset.stage === 'press_video' && window.caocaoWebTarget;
  });

  const canvas = page.locator('#game-window');
  const box = await canvas.boundingBox();
  assert.ok(box);
  await canvas.screenshot({ path: path.join(outputDirectory, 'browser-press.png') });

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(0, performance.now());
  });
  await page.waitForFunction(() => document.querySelector('#game-window')?.dataset.stage === 'third_wave_still');
  await page.screenshot({ path: path.join(outputDirectory, 'browser-third-wave.png') });

  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_update(performance.now() + 3100);
  });
  await page.waitForFunction(() => document.querySelector('#game-window')?.dataset.stage === 'logo_video');
  await page.evaluate(() => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_media_finished(1, performance.now());
  });
  await page.waitForFunction(() => document.querySelector('#game-window')?.dataset.stage === 'application_menu');
  await canvas.screenshot({ path: path.join(outputDirectory, 'browser-smoke.png') });

  const firstButtonX = 321;
  const firstButtonY = 232;
  await page.mouse.click(
    box.x + (firstButtonX / 646) * box.width,
    box.y + (firstButtonY / 489) * box.height,
  );
  await page.waitForFunction(() => {
    const element = document.querySelector('#game-window');
    return element?.dataset.command === '1027' && element?.dataset.stage === 'opening_scene';
  });
  await page.waitForFunction(
    () => document.querySelector('#game-window')?.dataset.storyDialogue === '1',
  );
  assert.equal(await canvas.getAttribute('data-battle-map-ready'), '0');
  assert.equal(await canvas.getAttribute('data-battle-actors'), '0');
  assert.notEqual(await canvas.getAttribute('data-scene-mode'), '3');
  assert.deepEqual(battleAssetRequests, [], 'battle resources must stay lazy before mode 3');
  await canvas.screenshot({ path: path.join(outputDirectory, 'browser-opening.png') });
  const nativeOpening = await page.evaluate(() => document.querySelector('#game-window').toDataURL());
  await writeFile(
    path.join(outputDirectory, 'browser-opening-native.png'),
    Buffer.from(nativeOpening.split(',')[1], 'base64'),
  );
  const expectedToolbar = (
    await readFile(path.join(root, 'tests/fixtures/native-r00-first-dialogue-toolbar.png'))
  ).toString('base64');
  const toolbarDifference = await page.evaluate(async (referenceBase64) => {
    const element = document.querySelector('#game-window');
    const { engine } = window.caocaoWebTarget;
    const actual = document.createElement('canvas');
    actual.width = 640;
    actual.height = 40;
    actual.getContext('2d').drawImage(
      element,
      engine._cc_engine_client_origin_x(),
      engine._cc_engine_client_origin_y(),
      640,
      40,
      0,
      0,
      640,
      40,
    );
    const reference = new Image();
    reference.src = `data:image/png;base64,${referenceBase64}`;
    await reference.decode();
    const expected = document.createElement('canvas');
    expected.width = 640;
    expected.height = 40;
    expected.getContext('2d').drawImage(reference, 0, 0);
    const actualPixels = actual.getContext('2d').getImageData(0, 0, 640, 40).data;
    const expectedPixels = expected.getContext('2d').getImageData(0, 0, 640, 40).data;
    let difference = 0;
    for (let index = 0; index < actualPixels.length; index += 4) {
      if (actualPixels[index] !== expectedPixels[index] ||
          actualPixels[index + 1] !== expectedPixels[index + 1] ||
          actualPixels[index + 2] !== expectedPixels[index + 2]) {
        difference += 1;
      }
    }
    return difference;
  }, expectedToolbar);
  assert.equal(toolbarDifference, 0, `story toolbar differs at ${toolbarDifference} pixels`);

  const nativePixels = await page.evaluate(async () => {
    const element = document.querySelector('#game-window');
    const context = element.getContext('2d');
    const { engine, render } = window.caocaoWebTarget;
    const palette = new Uint8Array(await (await fetch(
      '/assets/native-scene/Pmpalet_0070.bin',
    )).arrayBuffer());
    const map = new Uint8Array(await (await fetch(
      '/assets/native-scene/Mmap_0070.bin',
    )).arrayBuffer());
    const mark = new Uint8Array(await (await fetch(
      '/assets/native-scene/Mark.e5',
    )).arrayBuffer());
    const portraits = await (await fetch(
      '/assets/native-scene/portraits.json',
    )).json();
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const panelX = clientX + engine._cc_engine_story_dialogue_x();
    const panelY = clientY + engine._cc_engine_story_dialogue_y();
    const rgb = (index) => [
      palette[index * 3 + 1] & 0xf0,
      palette[index * 3 + 2] & 0xf0,
      palette[index * 3] & 0xf0,
    ];
    const mapIndex = (x, y) => (
      ((y >> 3) * 80 + (x >> 3)) * 64 + (y & 7) * 8 + (x & 7)
    );
    const sample = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3));
    const mapActual = sample(clientX + 100, clientY + 240);
    const tailActual = sample(panelX + 336 + 2, panelY + 60);
    const rightPane = engine._cc_engine_story_dialogue_pane_right();
    const face = portraits.faces.find((row) => row.index === 180);
    const facePixels = Uint8Array.from(atob(face.pixelsBase64), (value) => value.charCodeAt(0));
    const faceOriginX = panelX + 360;
    const faceOriginY = panelY + 8;
    const portraitSamples = [[32, 40], [20, 20], [10, 10]].map(([x, y]) => {
      const source = facePixels[y * 64 + x];
      return {
        expected: rgb(source),
        actual: sample(faceOriginX + x, faceOriginY + y),
      };
    });
    engine._cc_engine_story_advance();
    render();
    const leftPanelX =
      engine._cc_engine_client_origin_x() + engine._cc_engine_story_dialogue_x();
    const leftPanelY =
      engine._cc_engine_client_origin_y() + engine._cc_engine_story_dialogue_y();
    const leftTailActual = sample(leftPanelX + 80, leftPanelY + 60);
    return {
      map: {
        expected: rgb(map[mapIndex(100, 200)]),
        rowMajor: rgb(map[200 * 640 + 100]),
        actual: mapActual,
      },
      tail: {
        transparentSource: mark[0x199c0 + 2],
        expected: rgb(mark[0x18dc0 + 12 * 48 + 2]),
        actual: tailActual,
      },
      leftTail: {
        paneRight: engine._cc_engine_story_dialogue_pane_right(),
        expected: rgb(mark[0x199c0]),
        mirroredExpected: rgb(mark[0x198c0]),
        actual: leftTailActual,
      },
      rightPane,
      portraitSamples,
    };
  });
  assert.equal(nativePixels.map.actual.join(','), nativePixels.map.expected.join(','));
  assert.notEqual(nativePixels.map.expected.join(','), nativePixels.map.rowMajor.join(','));
  assert.equal(nativePixels.tail.transparentSource, 0);
  assert.equal(nativePixels.tail.actual.join(','), nativePixels.tail.expected.join(','));
  assert.equal(nativePixels.rightPane, 1);
  assert.equal(nativePixels.leftTail.paneRight, 0);
  assert.notEqual(
    nativePixels.leftTail.expected.join(','),
    nativePixels.leftTail.mirroredExpected.join(','),
  );
  assert.equal(
    nativePixels.leftTail.actual.join(','),
    nativePixels.leftTail.expected.join(','),
    'the native left pane keeps the unchanging MARK.E5 0x199C0 tail resource',
  );
  for (const sample of nativePixels.portraitSamples) {
    assert.equal(sample.actual.join(','), sample.expected.join(','));
  }

  const choiceState = await page.evaluate(async () => {
    const { engine, render } = window.caocaoWebTarget;
    let time = performance.now();
    for (let index = 0; index < 8000 && !engine._cc_engine_story_choice_visible();
         index += 1) {
      time += 50;
      engine._cc_engine_update(time);
      if (engine._cc_engine_story_dialogue_visible()) {
        engine._cc_engine_story_advance();
      }
    }
    engine._cc_engine_set_pointer(220, 204);
    render();
    const context = document.querySelector('#game-window').getContext('2d');
    const palette = new Uint8Array(window.caocaoWebTarget.scene.palette);
    const mark = new Uint8Array(await (await fetch(
      '/assets/native-scene/Mark.e5',
    )).arrayBuffer());
    const clientX = engine._cc_engine_client_origin_x();
    const clientY = engine._cc_engine_client_origin_y();
    const panelX = clientX + (640 >> 1) - 0xd8;
    const panelY = clientY + (440 >> 1) - 0x30;
    const source = mark[0x199c0];
    const expected = [
      palette[source * 3 + 1] & 0xf0,
      palette[source * 3 + 2] & 0xf0,
      palette[source * 3] & 0xf0,
    ];
    return {
      visible: engine._cc_engine_story_choice_visible(),
      dialogue: engine._cc_engine_story_dialogue_visible(),
      count: engine._cc_engine_story_choice_count(),
      hovered: engine._cc_engine_story_choice_hovered(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
      tail: {
        expected,
        actual: Array.from(
          context.getImageData(panelX + 0x50, panelY + 0x3c, 1, 1).data.slice(0, 3),
        ),
      },
      surface: {
        expected: [
          palette[0x12 * 3 + 1] & 0xf0,
          palette[0x12 * 3 + 2] & 0xf0,
          palette[0x12 * 3] & 0xf0,
        ],
        actual: Array.from(
          context.getImageData(panelX + 0x72, panelY + 0x1b, 1, 1).data.slice(0, 3),
        ),
      },
      time,
    };
  });
  assert.equal(choiceState.visible, 1);
  assert.equal(choiceState.dialogue, 0);
  assert.equal(choiceState.count, 2);
  assert.equal(choiceState.hovered, 0);
  assert.equal(choiceState.unsupported, -1);
  assert.equal(
    choiceState.tail.actual.join(','),
    choiceState.tail.expected.join(','),
    '0x42CB6D uses the same native 0x199C0 tail resource as 0x42D5F1',
  );
  assert.equal(
    choiceState.surface.actual.join(','),
    choiceState.surface.expected.join(','),
    '0x42CB6D fills the choice text surface with native palette index 0x12',
  );
  await canvas.screenshot({ path: path.join(outputDirectory, 'browser-choice.png') });
  const selectedChoice = await page.evaluate((time) => {
    const { engine } = window.caocaoWebTarget;
    engine._cc_engine_set_pointer(220, 204);
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    engine._cc_engine_update(time + 100);
    return {
      visible: engine._cc_engine_story_choice_visible(),
      selected: engine._cc_engine_story_selected_choice(),
      gauge: engine._cc_engine_story_gauge(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
    };
  }, choiceState.time);
  assert.equal(selectedChoice.visible, 0);
  assert.equal(selectedChoice.selected, 0);
  assert.equal(selectedChoice.gauge, 60);
  assert.equal(selectedChoice.unsupported, -1);

  const painted = await page.evaluate(() => {
    const element = document.querySelector('#game-window');
    const context = element.getContext('2d');
    const pixels = context.getImageData(0, 0, element.width, element.height).data;
    let nonBlack = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index] !== 0 || pixels[index + 1] !== 0 || pixels[index + 2] !== 0) {
        nonBlack += 1;
      }
    }
    return nonBlack;
  });

  assert.ok(painted > 250000, `expected a painted game window, got ${painted} non-black pixels`);
  assert.deepEqual(pageErrors, []);
  console.log(`PASS: browser startup transaction rendered ${painted} pixels and dispatched command 1027`);
} finally {
  await browser.close();
}
