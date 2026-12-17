import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const targetUrl = process.env.CAOCAO_WEB_URL ?? 'http://127.0.0.1:5175/';
const mapIds = [0, 1, 11, 57];
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 800, height: 650 } });
  const errors = [];
  const mapRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const match = request.url().match(/\/maps\/battle-(\d{2})\.png$/);
    if (match) mapRequests.push(Number(match[1]));
  });

  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.caocaoWebTarget?.scene));

  for (const mapId of mapIds) {
    const state = await page.evaluate(async (requestedMapId) => {
      const { engine, scene } = window.caocaoWebTarget;
      await scene.ensureBattleResources(requestedMapId);
      const terrain = scene.battleTerrain;
      const map = scene.battleMap;
      const context = map.getContext('2d');
      const samples = [];
      for (const [x, y] of [
        [0, 0],
        [Math.trunc(map.width / 2), Math.trunc(map.height / 2)],
        [map.width - 1, map.height - 1],
      ]) {
        const actual = Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3));
        samples.push({ x, y, actual });
      }
      const { decodeNativeIndexedPng } = await import('/indexed-png.js');
      const suffix = String(requestedMapId).padStart(2, '0');
      const bytes = new Uint8Array(await (await fetch(
        `/assets/native-scene/maps/battle-${suffix}.png`,
      )).arrayBuffer());
      const indexed = await decodeNativeIndexedPng(bytes);
      const expected = samples.map(({ x, y }) => {
        const index = indexed.indices[y * indexed.width + x];
        return [
          terrain.scenePalette[index * 3] * 16,
          terrain.scenePalette[index * 3 + 1] * 16,
          terrain.scenePalette[index * 3 + 2] * 16,
        ];
      });
      const portraitPalettes = (await (await fetch(
        '/assets/native-scene/portraits.json',
      )).json()).palettes;
      const portraitRecord = portraitPalettes.find(
        (row) => row.file === 'Spalet.e5' && row.index === requestedMapId,
      );
      const portraitBytes = Uint8Array.from(
        atob(portraitRecord.nativeBgrBase64),
        (value) => value.charCodeAt(0),
      );
      const hatchPixel = Array.from(
        scene.moveHatch.getContext('2d').getImageData(0, 0, 1, 1).data.slice(0, 3),
      );
      const systemPalette = await (await fetch(
        '/assets/native-scene/map-data/native-windows-system-palette.json',
      )).json();
      return {
        mapId: scene.battleMapId,
        terrain,
        mapWidth: map.width,
        mapHeight: map.height,
        engineWidth: engine._cc_engine_story_battle_width(),
        engineHeight: engine._cc_engine_story_battle_height(),
        actual: samples.map((sample) => sample.actual),
        expected,
        activePalette: Array.from(scene.palette),
        nativePalette: Array.from(scene.nativeScenePalette),
        systemPalette,
        portraitPalette: Array.from(scene.portraitPalette),
        portraitExpected: Array.from(portraitBytes),
        hatchPixel,
      };
    }, mapId);

    const terrainIndex = await page.evaluate(async (requestedMapId) => {
      const response = await fetch('/assets/native-scene/map-data/native-terrain-index.json');
      return (await response.json())[String(requestedMapId)];
    }, mapId);
    assert.equal(state.mapId, mapId);
    assert.equal(state.terrain.width, terrainIndex.width);
    assert.equal(state.terrain.height, terrainIndex.height);
    assert.equal(state.mapWidth, terrainIndex.width * 48);
    assert.equal(state.mapHeight, terrainIndex.height * 48);
    assert.equal(state.engineWidth, terrainIndex.width);
    assert.equal(state.engineHeight, terrainIndex.height);
    assert.deepEqual(state.actual, state.expected, `map ${mapId} palette mismatch`);
    const expectedActivePalette = state.nativePalette.map(
      (value) => (value & 0x0f) << 4,
    );
    for (const entry of state.systemPalette.entries) {
      const offset = entry.index * 3;
      expectedActivePalette[offset] = entry.b & 0xf0;
      expectedActivePalette[offset + 1] = entry.r & 0xf0;
      expectedActivePalette[offset + 2] = entry.g & 0xf0;
    }
    assert.deepEqual(
      state.activePalette,
      expectedActivePalette,
      `map ${mapId} active indexed palette mismatch`,
    );
    assert.deepEqual(
      state.portraitPalette,
      state.portraitExpected,
      `map ${mapId} portrait palette mismatch`,
    );
    assert.deepEqual(state.hatchPixel, [
      state.activePalette[0x5a * 3 + 1],
      state.activePalette[0x5a * 3 + 2],
      state.activePalette[0x5a * 3],
    ], `map ${mapId} movement overlay palette mismatch`);
  }

  assert.deepEqual(new Set(mapRequests), new Set(mapIds));
  assert.deepEqual(errors, []);
  console.log('PASS: dynamic battle maps use native terrain, indexed pixels and scene palettes');
} finally {
  await browser.close();
}
