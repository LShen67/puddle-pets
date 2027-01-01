import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { files, root, stamped } from '../tools/stamp.mjs';

const text = (f) => readFileSync(root + f, 'utf8');
const scripts = files().filter((f) => f.endsWith('.js') && !f.startsWith('vendor/'));

test('sw.js lists the files as they are now (if not, run: node tools/stamp.mjs)', () => {
  assert.equal(text('sw.js'), stamped());
});

test('everything the page asks for is on the list, and nothing comes from another address', () => {
  const have = new Set(files());
  const asked = [...text('index.html').matchAll(/(?:href|src)="([^"#]+)"/g), ...text('style.css').matchAll(/url\(([^")%]+)\)/g)].map((m) => m[1]);
  const icons = JSON.parse(text('manifest.webmanifest')).icons.map((i) => i.src);
  for (const f of [...asked, ...icons]) assert.ok(have.has(f), `${f} is missing`);
  for (const f of scripts) for (const [, from] of text(f).matchAll(/^import .* from '\.\/(.+)';$/gm)) assert.ok(have.has(from), `${f} asks for ${from}`);
  for (const f of [...scripts, 'style.css', 'index.html']) assert.ok(!(f === 'sync.js' ? /https?:\/\/(?!(api\.)?github\.com\/?)/ : /https?:\/\/(?!www\.w3\.org)/).test(text(f)), `${f} names another address`);
});

test('every sentence that is said has a recording, and the recordings are the sentences', () => {
  const lines = JSON.parse(text('voice/lines.json'));
  const index = JSON.parse(text('voice/index.json'));
  assert.deepEqual(Object.keys(index), Object.keys(lines), 'voice/index.json and voice/lines.json are not from the same day');
  let at = 0;
  for (const [id, [from, length, ms]] of Object.entries(index)) { assert.equal(from, at, id); assert.ok(length > 1000 && ms > 300 && ms < 6000, id); at += length; }
  assert.equal(readFileSync(root + 'voice/voice.bin').length, at);
  // what the program says: whole names, and names that end in a number or a kind
  const ids = Object.keys(lines);
  let found = 0;
  for (const f of scripts) {
    for (const [, inside] of text(f).matchAll(/(?:say|tell|soon)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g)) {
      for (const [, id] of inside.matchAll(/'([a-z][a-z0-9.]*)'/g)) if (!['pets', 'morning'].includes(id)) { assert.ok(ids.includes(id), `${f} says ${id}`); found += 1; }
      for (const [, start] of inside.matchAll(/`([a-z][a-z.]*)\$\{/g)) if (start !== 'own.') { assert.ok(ids.some((x) => x.startsWith(start)), `${f} says ${start}…`); found += 1; }
    }
  }
  assert.ok(found > 40, `only ${found} found`);
  assert.equal(ids.filter((x) => /^f\d_\d$/.test(x)).length, 45, 'one sentence for each sum to ten');
});

test('no names of people, machines or models in the files', () => {
  const all = [...scripts, 'index.html', 'style.css', 'README.md', 'sw.js', ...readdirSync(root + 'tests').map((f) => 'tests/' + f), ...readdirSync(root + 'tools').map((f) => 'tools/' + f)];
  for (const f of all) { let t = ''; try { t = text(f); } catch (err) { continue; } assert.ok(!/\/(home|Users|tmp)\/[a-z]/.test(t), f); }
});
