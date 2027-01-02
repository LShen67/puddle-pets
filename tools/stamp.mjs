// Writes the list of the app's files, the fingerprint of each, and a version made from all of them into sw.js, so devices
// notice a change, and never keep a mixture of old and new.
//   node tools/stamp.mjs     run after changing any file (a test fails when this was forgotten)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const files = () => ['index.html', 'manifest.webmanifest', 'style.css', ...readdirSync(root).filter((f) => f.endsWith('.js') && f !== 'sw.js'),
  ...readdirSync(root + 'fonts').filter((f) => f.endsWith('.woff2')).map((f) => 'fonts/' + f), ...readdirSync(root + 'icons').map((f) => 'icons/' + f), ...['index.json', 'lines.json', 'voice.bin'].map((f) => 'voice/' + f), 'vendor/qrcode.js'].sort();

export function stamped() {
  const hash = createHash('sha256');
  const marks = {};
  for (const f of files()) { const text = readFileSync(root + f); hash.update(f).update(text); marks[f] = createHash('sha256').update(text).digest('hex').slice(0, 16); }
  const block = `// ---- written ----\nconst VERSION = '${hash.digest('hex').slice(0, 12)}';\nconst FILES = ${JSON.stringify(marks, null, 2).replace(/"/g, "'").replace(/'\n\}/, "',\n}")};\n// ---- end ----`;
  return readFileSync(root + 'sw.js', 'utf8').replace(/\/\/ ---- written ----[\s\S]*?\/\/ ---- end ----/, () => block);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(root + 'sw.js', stamped());
