import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { openE5Container, readE5Resource } from '../web/e5-container.js';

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
const scenarioTargets = [];
for (let slot = 0; slot <= 9; slot += 1) {
  scenarioTargets.push('Sv' + String(slot).padStart(2, '0') + 'e.e5s');
}

assert.equal(expected.length, 117);
await Promise.all(expected.map((name) => access(new URL(name, root))));
await Promise.all(maps.map((name) => access(new URL(`maps/${name}`, root))));
const smallMapBytes = await readFile(new URL(
  '../../dist/assets/native-extracted/runtime-game/Smlmap.e5',
  import.meta.url,
));
const smallMapContainer = openE5Container(new Uint8Array(smallMapBytes));
assert.equal(smallMapContainer.count, 58);
for (let mapId = 0; mapId < smallMapContainer.count; mapId += 1) {
  const suffix = String(mapId).padStart(2, '0');
  const png = await readFile(new URL(`maps/minimap-${suffix}.png`, root));
  assert.equal(
    png.readUInt32BE(16) * png.readUInt32BE(20),
    readE5Resource(smallMapContainer, mapId).length,
    `SmallMap ${mapId} must preserve the native SMLMAP.E5 dimensions`,
  );
}
await Promise.all(scenarioTargets.map((name) => access(new URL(name, root))));
await Promise.all([
  'native-terrain-index.json',
  'scene-palettes.json',
  'map-palettes.json',
].map((name) => access(new URL(`map-data/${name}`, root))));
console.log(
  'PASS: 117 campaign programs, 58 native maps and SmallMaps, ' +
  'and 10 native scenario target partitions',
);
