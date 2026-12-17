import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const root = new URL('../public/assets/native-scene/', import.meta.url);
const expected = [];
for (let scenario = 0; scenario <= 58; scenario += 1) {
  const suffix = String(scenario).padStart(2, '0');
  expected.push(`R_${suffix}.eex`);
  if (scenario <= 57) expected.push(`S_${suffix}.eex`);
}
const maps = [];
for (let mapId = 0; mapId <= 57; mapId += 1) {
  const suffix = String(mapId).padStart(2, '0');
  maps.push(`battle-${suffix}.png`, `minimap-${suffix}.png`);
}

assert.equal(expected.length, 117);
await Promise.all(expected.map((name) => access(new URL(name, root))));
await Promise.all(maps.map((name) => access(new URL(`maps/${name}`, root))));
await Promise.all([
  'native-terrain-index.json',
  'scene-palettes.json',
  'map-palettes.json',
].map((name) => access(new URL(`map-data/${name}`, root))));
console.log('PASS: all 117 campaign programs, 58 battle maps and map metadata are packaged');
