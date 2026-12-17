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
const branch = (body) => {
  const payload = Buffer.concat([u16(0), u16(body.length), body]);
  return Buffer.concat([u16(payload.length), payload]);
};
const story = (body) => Buffer.concat([
  Buffer.from([0x45, 0x45, 0x58, 0, 1, 2, 0, 0, 0, 0]),
  u32(14),
  u16(1),
  branch(body),
]);
const word = (tag, value) => Buffer.concat([u16(tag), u16(value)]);
const text = (tag, bytes) => Buffer.concat([
  u16(tag), Buffer.from(bytes), Buffer.from([0]),
]);

const bytes = story(Buffer.concat([
  u16(104), word(2, 1), word(2, 2),
  u16(96), word(38, 0), text(5, [0xb0, 0xb1]), word(76, 0),
  u16(98), word(38, 1),
  u16(99), word(38, 1), text(5, [0xb2]), word(38, 0),
  u16(97),
  u16(95),
  u16(0),
]));
const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.caocaoWebTarget);

  const result = await page.evaluate(async (source) => {
    const { engine, scene } = window.caocaoWebTarget;
    const sourceBytes = Uint8Array.from(source);
    const pointer = engine._malloc(sourceBytes.length);
    engine.HEAPU8.set(sourceBytes, pointer);
    const loaded = engine._cc_engine_story_load(pointer, sourceBytes.length);
    engine._free(pointer);
    if (loaded === 0) throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));

    engine._cc_engine_reset(0);
    engine._cc_engine_media_finished(0, 0);
    engine._cc_engine_update(3000);
    engine._cc_engine_media_finished(1, 3000);
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    const canvas = document.querySelector('#game-window');
    const context = canvas.getContext('2d');
    const render = () => scene.drawDuel(
      context, engine,
      engine._cc_engine_client_origin_x(), engine._cc_engine_client_origin_y(),
    );
    engine._cc_engine_pointer_up();
    render();
    const opening = {
      window: canvas.dataset.storyDuelWindow,
      phase: canvas.dataset.storyDuelPhase,
      stages: canvas.dataset.storyDuelStages,
      portraits: canvas.dataset.storyDuelPortraits,
      nameLayers: canvas.dataset.storyDuelNameLayers,
      center: canvas.dataset.storyDuelCenter,
      active: engine._cc_engine_story_duel_active(),
      unsupported: engine._cc_engine_story_unsupported_opcode(),
      viewWidth: engine._cc_engine_story_battle_width(),
      viewHeight: engine._cc_engine_story_battle_height(),
    };

    engine._cc_engine_update(4000);
    render();
    const left = canvas.dataset.storyDuelStages;
    engine._cc_engine_update(5500);
    render();
    const right = canvas.dataset.storyDuelStages;
    engine._cc_engine_update(9250);
    render();
    for (let attempt = 0; attempt < 80 && canvas.dataset.storyDuelLogo === 'pending'; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      render();
    }
    engine._cc_engine_update(10300);
    render();
    const beforeText = canvas.dataset.storyDuelTextPages;
    engine._cc_engine_update(10350);
    render();
    const firstCharacter = canvas.dataset.storyDuelTextPages;
    const firstPanels = canvas.dataset.storyDuelTextPanels;
    engine._cc_engine_update(10600);
    render();
    const secondPane = canvas.dataset.storyDuelTextPages;
    const secondPanels = canvas.dataset.storyDuelTextPanels;
    engine._cc_engine_update(10650);
    render();
    const secondCharacter = canvas.dataset.storyDuelTextPages;
    engine._cc_engine_update(13150);
    render();
    const closing = {
      phase: canvas.dataset.storyDuelPhase,
      textPages: canvas.dataset.storyDuelTextPages,
    };
    engine._cc_engine_update(14650);
    render();
    return {
      opening,
      left,
      right,
      beforeText,
      firstCharacter,
      firstPanels,
      secondPane,
      secondPanels,
      secondCharacter,
      closing,
      complete: {
        phase: canvas.dataset.storyDuelPhase,
        logo: canvas.dataset.storyDuelLogo,
        stages: canvas.dataset.storyDuelStages,
        active: engine._cc_engine_story_duel_active(),
      },
    };
  }, [...bytes]);

  const viewWidth = result.opening.viewWidth * 48 || 640;
  const viewHeight = result.opening.viewHeight * 48 || 400;
  assert.equal(
    result.opening.window,
    [Math.trunc(viewWidth / 2) - 0x138, Math.trunc(viewHeight / 2) - 0x88, 624, 384].join(','),
  );
  assert.equal(result.opening.phase, '1');
  assert.equal(result.opening.stages, '0000');
  assert.equal(result.opening.portraits, '24,24;536,280');
  assert.equal(
    result.opening.nameLayers,
    '24:0,24:1,172:2,60:3;24:0,24:1,154:2,42:3',
  );
  assert.equal(result.opening.center, '31:3,24:2,21:1,18:0:VS');
  assert.equal(result.opening.active, 1);
  assert.equal(result.opening.unsupported, -1);
  assert.equal(result.left, '1000');
  assert.equal(result.right, '1110');
  assert.equal(result.complete.phase, '3');
  assert.equal(result.complete.logo, '1');
  assert.equal(result.complete.stages, '1111');
  assert.equal(result.beforeText, '0:0;0:0');
  assert.equal(result.firstCharacter, '0:2;0:0');
  assert.equal(result.firstPanels, '120,32,0x120,0x40');
  assert.equal(result.secondPane, '0:2;0:0');
  assert.equal(result.secondPanels, '120,32,0x120,0x40;184,288,0x120,0x40');
  assert.equal(result.secondCharacter, '0:2;0:1');
  assert.equal(result.closing.phase, '3');
  assert.equal(result.closing.textPages, '0:2;0:1');
  assert.equal(result.complete.active, 0);
  assert.deepEqual(pageErrors, []);
  console.log('PASS: native duel viewport, staged opening, text pacing and LOGO.E5 entry 5');
} finally {
  await browser.close();
}
