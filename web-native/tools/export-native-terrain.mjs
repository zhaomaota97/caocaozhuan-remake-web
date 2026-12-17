import {readFile, writeFile} from "node:fs/promises";

const root = new URL("../../", import.meta.url);
const terrainText = await readFile(new URL("data/scenarios/S_00-terrain.json", root), "utf8");
const source = JSON.parse(terrainText.replace(/^\uFEFF/, ""));
const header = Buffer.alloc(4);
header.writeUInt16LE(source.width, 0);
header.writeUInt16LE(source.height, 2);
const output = Buffer.concat([header, Buffer.from(source.terrain)]);
const destination = new URL("web-native/public/assets/native-scene/S_00-terrain.bin", root);
await writeFile(destination, output);
