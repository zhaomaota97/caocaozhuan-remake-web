import {readFile, writeFile} from "node:fs/promises";

const root = new URL("../../", import.meta.url);
const scenarioCount = 58;
const slotCount = 0x73;
const recordSize = 16;
const header = Buffer.alloc(8);
header.write("CCCD", 0, "ascii");
header.writeUInt16LE(1, 4);
header.writeUInt16LE(scenarioCount, 6);

const scenarios = [];
for (let scenario = 0; scenario < scenarioCount; scenario += 1) {
  const name = `S_${String(scenario).padStart(2, "0")}.json`;
  const document = JSON.parse(await readFile(
    new URL(`data/scenarios/native-units/${name}`, root),
    "utf8",
  ));
  const slots = Buffer.alloc(slotCount * recordSize);
  for (const unit of document.units) {
    if (!Number.isInteger(unit.slot) || unit.slot < 0 || unit.slot >= slotCount) {
      throw new Error(`${name}: invalid native slot ${unit.slot}`);
    }
    const offset = unit.slot * recordSize;
    slots[offset] = unit.slot;
    slots[offset + 1] = 1;
    slots.writeUInt16LE(unit.unitId, offset + 2);
    slots[offset + 4] = unit.level & 0xff;
    slots[offset + 5] = unit.classId & 0xff;
    for (const [index, key] of [
      "attack", "defense", "agility", "luck", "spirit",
    ].entries()) {
      const value = unit.combat?.[key];
      if (!Number.isInteger(value) || value < 0 || value > 0xffff) {
        throw new Error(`${name} slot ${unit.slot}: invalid ${key} ${value}`);
      }
      slots.writeUInt16LE(value, offset + 6 + index * 2);
    }
  }
  scenarios.push(slots);
}

const output = Buffer.concat([header, ...scenarios]);
const destination = new URL(
  "web-native/public/assets/native-scene/combat-data.bin",
  root,
);
await writeFile(destination, output);
console.log(`Wrote ${output.length} native combat bytes to ${destination.pathname}`);
