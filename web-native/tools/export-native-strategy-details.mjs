import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const effectsCsv = await readFile(
  resolve(root, 'data/mappings/effects.csv'),
  'utf8',
);
const messages = JSON.parse(await readFile(
  resolve(root, 'data/mappings/native-unit-info-messages.json'),
  'utf8',
));

function parseCsvLine(line) {
  const fields = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      fields.push(value);
      value = '';
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error('Unterminated CSV quote');
  fields.push(value);
  return fields;
}

const rows = effectsCsv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
const header = parseCsvLine(rows.shift() ?? '');
const indexes = new Map(header.map((name, index) => [name, index]));
const descriptions = new Map(
  messages.entries
    .filter((entry) => entry.kind === 'magic')
    .map((entry) => [entry.localId, entry.text]),
);

const effects = rows.map((line) => {
  const fields = parseCsvLine(line);
  const field = (name) => fields[indexes.get(name)] ?? '';
  const effectId = Number(field('id'));
  const record = Buffer.from(field('runtime_hex'), 'hex');
  if (record.length !== 0x46) {
    throw new Error(`Effect ${effectId} has ${record.length} bytes, expected 70`);
  }
  const description = descriptions.get(effectId);
  if (effectId < messages.magicCount && !description) {
    throw new Error(`Missing native IMSG text for effect ${effectId}`);
  }
  return {
    effectId,
    relation: record[0x0b],
    targetShape: record[0x0c],
    effectShape: record[0x0d],
    iconIndex: record[0x10],
    description,
  };
}).filter((effect) => effect.effectId < messages.magicCount);

effects.sort((left, right) => left.effectId - right.effectId);
if (effects.length !== messages.magicCount) {
  throw new Error(`Expected ${messages.magicCount} strategies, found ${effects.length}`);
}
effects.forEach((effect, index) => {
  if (effect.effectId !== index) {
    throw new Error(`Expected contiguous strategy id ${index}, found ${effect.effectId}`);
  }
});

const output = resolve(
  root,
  'web-native/public/assets/native-scene/strategy-menu/details.json',
);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify({
  source: 'data/mappings/effects.csv + native-unit-info-messages.json',
  effects,
}, null, 2)}\n`);
console.log(`Exported ${effects.length} native strategy detail records to ${output}`);
