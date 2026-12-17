import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = resolve(
  process.argv[2] ?? fileURLToPath(new URL("../public/assets/audio/", import.meta.url)),
);
const output = resolve(
  process.argv[3] ?? fileURLToPath(new URL("../tests/fixtures/audio-manifest.json", import.meta.url)),
);

const files = [];
async function walk(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolute = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(absolute, relative);
    } else if (entry.isFile()) {
      files.push({ relative, absolute });
    }
  }
}

await walk(source);
const manifest = [];
for (const file of files) {
  const bytes = await readFile(file.absolute);
  manifest.push({
    path: file.relative,
    size: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}

await writeFile(output, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(`Wrote ${manifest.length} audio hashes to ${output}`);
