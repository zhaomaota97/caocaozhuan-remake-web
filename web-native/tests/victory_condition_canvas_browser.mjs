import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 760 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/', {
    waitUntil: 'networkidle',
  });
  await page.waitForFunction(() => window.caocaozhuanWebTarget || window.caocaoWebTarget);

  const result = await page.evaluate(async () => {
    const { scene } = window.caocaoWebTarget;
    const title = Uint8Array.from([0xca, 0xa4, 0xc0, 0xfb, 0xcc, 0xf5, 0xbc, 0xfe]);
    const body = Uint8Array.from([
      0x20, 0x20, 0xbc, 0xdf, 0xc3, 0xf0, 0xcb, 0xf9,
      0xd3, 0xd0, 0xb5, 0xd0, 0xbe, 0xfc, 0xa3, 0xa1,
    ]);
    const limit = Uint8Array.from([
      0xcf, 0xde, 0xd6, 0xc6, 0xbb, 0xd8, 0xba, 0xcf, 0xca, 0xfd,
      0x20, 0x32, 0x30,
    ]);
    const heap = new Uint8Array(0x100);
    const rows = [
      { bytes: title, pointer: 0x00, y: 0x48, role: 0 },
      { bytes: body, pointer: 0x20, y: 0x98, role: 1 },
      { bytes: limit, pointer: 0x50, y: 0x118, role: 2 },
    ];
    for (const row of rows) heap.set(row.bytes, row.pointer);
    const fakeEngine = {
      HEAPU8: heap,
      _cc_engine_story_battle_condition_visible: () => 1,
      _cc_engine_story_battle_condition_row_count: () => rows.length,
      _cc_engine_story_battle_condition_row_text: (index) => rows[index].pointer,
      _cc_engine_story_battle_condition_row_text_size: (index) => rows[index].bytes.length,
      _cc_engine_story_battle_condition_row_x: () => 0,
      _cc_engine_story_battle_condition_row_y: (index) => rows[index].y,
      _cc_engine_story_battle_condition_row_height: () => 0x40,
      _cc_engine_story_battle_condition_row_role: (index) => rows[index].role,
    };
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 400;
    const context = canvas.getContext('2d');
    if (!scene.drawBattleCondition(context, fakeEngine, 0, 0)) {
      throw new Error('victory-condition renderer did not draw');
    }
    const rgb = (index) => scene.nativePaletteColor(index);
    const samples = [
      { x: 94, y: 40 + 0x48 + 4 + 2, palette: 0x12 },
      { x: 284, y: 40 + 0x98 + 4 + 2, palette: 0x12 },
      { x: 274, y: 40 + 0x118 + 4 + 2, palette: 0x12 },
    ].map((sample) => ({
      expected: rgb(sample.palette),
      actual: Array.from(context.getImageData(sample.x, sample.y, 1, 1).data.slice(0, 3)),
    }));
    return { samples };
  });

  for (const sample of result.samples) {
    assert.deepEqual(sample.actual, sample.expected);
  }
  assert.deepEqual(errors, []);
  console.log('PASS: native victory-condition glyph masks render through Canvas');
} finally {
  await browser.close();
}
