import { readFile, writeFile } from 'node:fs/promises';

const args = new Map();
for (let index = 2; index + 1 < process.argv.length; index += 2) {
  args.set(process.argv[index], process.argv[index + 1]);
}
const charactersPath = args.get('--characters');
const classesPath = args.get('--classes');
const iconsPath = args.get('--icons');
const outputPath = args.get('--output');
if (!charactersPath || !classesPath || !iconsPath || !outputPath) {
  throw new Error('usage: --characters CSV --classes JSON --icons JSON --output JSON');
}

const characters = (await readFile(charactersPath, 'utf8'))
  .trimEnd()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [id, , raw] = line.split(',');
    return { id: Number(id), raw };
  });
const classes = JSON.parse(await readFile(classesPath, 'utf8')).rows.map(
  ({ classId, rawHex }) => ({ classId, raw: rawHex }),
);
const iconDocument = JSON.parse(await readFile(iconsPath, 'utf8'));
const resources = iconDocument.resources.map((row) => ({
  ...(row.barKind === undefined ? {} : { barKind: row.barKind }),
  ...(row.kind === undefined ? {} : { kind: row.kind }),
  ...(row.itemSlot === undefined ? {} : { itemSlot: row.itemSlot }),
  paletteBase: row.paletteBase,
  width: row.width,
  height: row.height,
  base64: row.base64,
}));

await writeFile(outputPath, `${JSON.stringify({ characters, classes, resources })}\n`);
console.log(`Exported ${characters.length} names, ${classes.length} classes and ${resources.length} resources`);
