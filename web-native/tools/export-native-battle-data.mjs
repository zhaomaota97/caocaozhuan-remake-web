import {readFile, writeFile} from "node:fs/promises";

const root = new URL("../../", import.meta.url);

function hexBytes(value, size) {
  const clean = value.trim().replaceAll(" ", "");
  if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(clean)) {
    throw new Error("Invalid native hexadecimal record");
  }
  const bytes = Buffer.from(clean, "hex");
  if (bytes.length < size) {
    throw new Error(`Native record is truncated: ${bytes.length}/${size}`);
  }
  return bytes.subarray(0, size);
}

function csvRows(text) {
  return text.replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1).filter(Boolean);
}

function parseCharacterRecord(recordId, source) {
  const output = Buffer.alloc(0x48);
  const word = ((recordId & 0xffff) | 0x1000) & 0xffff;
  output.writeUInt16LE(word, 0);
  source.copy(output, 8, 0, 0x0c);
  output[0x14] = 0;
  output[0x04] = source[0x0d];
  output[0x05] = source[0x0e];
  output[0x06] = 0;
  output[0x07] = 0;
  output[0x02] = source[0x0f];
  output[0x26] = source[0x10];
  output[0x2a] = source[0x11];
  for (let index = 0; index < 5; index += 1) {
    const value = source[0x12 + index];
    output[0x15 + index] = value;
    output[0x21 + index] = value;
  }
  output[0x1c] = source[0x17];
  output[0x1d] = source[0x18];
  output[0x1e] = 0;
  output[0x1f] = 0;
  output[0x20] = Math.min(source[0x19], 0xfa);
  output[0x27] = 0;
  output[0x28] = 0;
  output[0x29] = 0;
  output[0x2b] = source[0x1a];
  output[0x2c] = source[0x1b] || 1;
  output[0x2d] = source[0x1c];
  for (let index = 0; index < 2; index += 1) {
    const equipment = source[0x1d + index];
    output[0x2e + index * 3] = equipment;
    output[0x2f + index * 3] = equipment === 0xff ? 0xff : 1;
    output[0x30 + index * 3] = equipment === 0xff ? 0xff : 0;
  }
  output[0x34] = source[0x1f];
  output[0x35] = 0xff;
  output[0x36] = 0xff;
  const maxHp = output.readUInt16LE(0x1c);
  if (maxHp > 500) output.writeUInt16LE(500, 0x1c);
  return output;
}

const characterCsv = await readFile(new URL("data/mappings/characters.csv", root), "utf8");
const characterRows = csvRows(characterCsv);
if (characterRows.length !== 0x200) {
  throw new Error(`Expected 512 native characters, got ${characterRows.length}`);
}
const characters = Buffer.concat(characterRows.map((row, index) => {
  const columns = row.split(",");
  return parseCharacterRecord(index, hexBytes(columns.at(-1), 0x20));
}));
if (characters.length !== 0x200 * 0x48) throw new Error("Character table size mismatch");

const classCsv = await readFile(new URL("data/mappings/class-growth.csv", root), "utf8");
const classRows = csvRows(classCsv);
if (classRows.length !== 0x35) {
  throw new Error(`Expected 53 class rows, got ${classRows.length}`);
}
const classGrowth = Buffer.concat(classRows.map(row => hexBytes(row.split(",").at(-1), 0x1b)));
if (classGrowth.length !== 0x35 * 0x1b) throw new Error("Class-growth table size mismatch");

const itemJson = JSON.parse(await readFile(
  new URL("data/rules/native-equipment-attributes.json", root), "utf8",
));
if (itemJson.length !== 0x68) {
  throw new Error(`Expected 104 native items, got ${itemJson.length}`);
}
const items = Buffer.alloc(itemJson.length * 8);
for (const item of itemJson) {
  const offset = item.id * 8;
  items[offset] = item.id & 0xff;
  items[offset + 1] = item.categoryByte & 0xff;
  items[offset + 2] = item.equipmentEffectCategory & 0xff;
  items[offset + 3] = item.secondaryValue & 0xff;
  items.writeUInt16LE(item.baseValue & 0xffff, offset + 4);
  items.writeUInt16LE(item.growthValue & 0xffff, offset + 6);
}

const itemTableCsv = await readFile(
  new URL('data/mappings/items.csv', root), 'utf8',
);
const itemDefinitionRows = csvRows(itemTableCsv);
const itemDefinitionCount = itemDefinitionRows.length;
if (itemDefinitionCount !== 0x68) throw new Error('Invalid item count');
const itemDefinitions = Buffer.concat(itemDefinitionRows.map((row, index) => {
  const record = hexBytes(row.split(',').at(-1), 0x19);
  if (record.length !== 0x19) {
    throw new Error('Invalid full item record');
  }
  return record;
}));
const movementJson = JSON.parse(await readFile(
  new URL("data/rules/class-movement.json", root), "utf8",
));
if (movementJson.length !== 0x35) {
  throw new Error(`Expected 53 movement classes, got ${movementJson.length}`);
}
const movement = Buffer.from(movementJson.map(row => row.baseMove & 0xff));

const terrainJson = JSON.parse(await readFile(
  new URL("data/rules/terrain-movement.json", root),
  "utf8",
));
if (terrainJson.length !== 27) {
  throw new Error(`Expected 27 terrain movement rows, got ${terrainJson.length}`);
}
const terrainCosts = Buffer.concat(terrainJson.map((row, index) => {
  if (row.movementType !== index || row.costs.length !== 30) {
    throw new Error(`Invalid terrain movement row ${index}`);
  }
  return Buffer.from(row.costs.map(value => value & 0xff));
}));

const terrainAdaptation = Buffer.concat(terrainJson.map((row, index) => {
  if (row.movementType !== index || row.adaptation.length !== 30) {
    throw new Error(`Invalid terrain adaptation row ${index}`);
  }
  return Buffer.from(row.adaptation.map(value => value & 0xff));
}));

const classRangeJson = JSON.parse(await readFile(
  new URL("data/rules/class-attack-ranges.json", root),
  "utf8",
));
if (classRangeJson.length !== 0x35) {
  throw new Error(`Expected 53 attack ranges, got ${classRangeJson.length}`);
}
const classRanges = Buffer.from(classRangeJson.map(row => row.range & 0xff));

const targetShapeJson = JSON.parse(await readFile(
  new URL("data/rules/target-shapes.json", root),
  "utf8",
));
if (targetShapeJson.shapes.length !== 16) {
  throw new Error(`Expected 16 target shapes, got ${targetShapeJson.shapes.length}`);
}
const shapeParts = [];
for (let index = 0; index < targetShapeJson.shapes.length; index += 1) {
  const shape = targetShapeJson.shapes[index];
  if (shape.id !== index) throw new Error(`Invalid target shape id ${shape.id}`);
  const shapeHeader = Buffer.alloc(3);
  shapeHeader[0] = shape.fullMap ? 1 : 0;
  shapeHeader.writeUInt16LE(shape.offsets.length, 1);
  const offsets = Buffer.alloc(shape.offsets.length * 2);
  shape.offsets.forEach(([dx, dy], offsetIndex) => {
    offsets.writeInt8(dx, offsetIndex * 2);
    offsets.writeInt8(dy, offsetIndex * 2 + 1);
  });
  shapeParts.push(shapeHeader, offsets);
}
const targetShapes = Buffer.concat(shapeParts);

const header = Buffer.alloc(24);
header.write("CCBD", 0, "ascii");
header.writeUInt16LE(4, 4);
header.writeUInt16LE(0x200, 6);
header.writeUInt16LE(0x48, 8);
header.writeUInt16LE(0x35, 10);
header.writeUInt16LE(0x1b, 12);
header.writeUInt16LE(0x68, 14);
header.writeUInt16LE(8, 16);
header.writeUInt16LE(0x35, 18);
header.writeUInt16LE(27, 20);
header.writeUInt16LE(0x35, 22);

const output = Buffer.concat([
  header, characters, classGrowth, items, movement,
  terrainCosts, terrainAdaptation, classRanges, targetShapes,
  itemDefinitions,
]);
const destination = new URL("web-native/public/assets/native-scene/battle-data.bin", root);
await writeFile(destination, output);
console.log(`Wrote ${output.length} native battle bytes to ${destination.pathname}`);
