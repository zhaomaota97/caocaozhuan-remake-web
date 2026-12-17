import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = path.join(root, 'data', 'mappings', 'native-ui-templates.json');
const target = path.join(
  root,
  'web-native',
  'public',
  'assets',
  'native-scene',
  'party-setup',
  'template.json',
);

const document = JSON.parse(fs.readFileSync(source, 'utf8'));
const dialog = document.dialogs.find((row) => row.resourceId === 236);
if (!dialog) throw new Error('Native dialog resource 236 is missing');

const controls = dialog.controls.map((control) => ({
  id: control.id,
  style: control.style,
  rect: control.nativeRectPixels,
  text: control.text,
  windowClass: control.windowClass,
}));

fs.writeFileSync(target, `${JSON.stringify({
  resourceId: dialog.resourceId,
  title: dialog.title,
  window: dialog.nativeWindowPixels,
  client: dialog.nativeClientPixels,
  clientOrigin: dialog.nativeClientOriginPixels,
  controls,
}, null, 2)}\n`);

console.log(`Exported ${controls.length} resource-236 controls to ${target}`);
