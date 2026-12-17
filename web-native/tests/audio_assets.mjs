import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";

const audioRoot = new URL("../public/assets/audio/", import.meta.url);
const manifest = JSON.parse(await readFile(
  new URL("./fixtures/audio-manifest.json", import.meta.url),
  "utf8",
));

const files = [];
async function walk(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      await walk(new URL(`${entry.name}/`, directory), relative);
    } else if (entry.isFile()) {
      files.push(relative);
    }
  }
}

await walk(audioRoot);
const manifestPaths = manifest.map(({ path }) => path);
assert.equal(new Set(manifestPaths).size, manifestPaths.length,
  "audio manifest must not contain duplicate paths");
assert.deepEqual(files.sort(), manifestPaths.slice().sort(),
  "packaged audio file set must exactly match the native manifest");
assert.equal(manifest.length, 147, "native audio bank contains 147 files");

for (const entry of manifest) {
  const bytes = await readFile(new URL(entry.path, audioRoot));
  assert.equal(bytes.length, entry.size, `unexpected size for ${entry.path}`);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.sha256,
    `audio content changed for ${entry.path}`);
  if (entry.path.endsWith(".wav")) {
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF", `${entry.path} is not RIFF`);
    assert.equal(bytes.toString("ascii", 8, 12), "WAVE", `${entry.path} is not WAVE`);
  }
}

// 0x47467A reads the upper-case root bank while the shared native sound
// dispatcher uses the lower-case path. Preserve both spellings for hosts that
// expose a case-sensitive static filesystem.
for (let index = 0; index <= 36; index += 1) {
  const suffix = String(index).padStart(2, "0");
  const root = manifest.find(({ path }) => path === `Se_m_${suffix}.wav`);
  const native = manifest.find(({ path }) => path === `native/se_m_${suffix}.wav`);
  assert.ok(root, `missing root Se_m_${suffix}.wav`);
  assert.ok(native, `missing native/se_m_${suffix}.wav`);
  assert.equal(root.sha256, native.sha256,
    `case-sensitive SE_M copies differ for ${suffix}`);
}

const bgmTracks = manifest
  .filter(({ path }) => path.startsWith("bgm/"))
  .map(({ path }) => Number(path.slice(4, 6)));
assert.deepEqual(bgmTracks, [
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
]);

console.log("PASS: 147 native audio assets match by path, case, size and SHA-256");
