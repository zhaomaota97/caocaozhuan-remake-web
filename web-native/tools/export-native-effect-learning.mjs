import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../../", import.meta.url);
const source = JSON.parse(await readFile(
  new URL("data/mappings/native-effect-learning-table.json", root),
  "utf8",
));
const bytes = Buffer.from(source.bytesBase64, "base64");
const expected = source.rowCount * source.recordSize;
if (bytes.length !== expected) {
  throw new Error(`Expected ${expected} effect-learning bytes, got ${bytes.length}`);
}
const destination = new URL(
  "web-native/public/assets/native-scene/effect-learning.bin",
  root,
);
await writeFile(destination, bytes);
console.log(`Wrote ${bytes.length} native effect-learning bytes`);
