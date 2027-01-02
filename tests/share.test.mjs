import test from 'node:test';
import assert from 'node:assert/strict';
import { createShare, newName, unwav, wav } from '../share.js';
import { bringHome, fresh } from '../state.js';
import { createSync, storeOf } from '../sync.js';

const KEY = `github_pat_${'a1'.repeat(20)}`;
const copy = (x) => JSON.parse(JSON.stringify(x));
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const sound = (n) => Int16Array.from({ length: 900 + n }, (_, i) => Math.round(Math.sin(i * 0.1 + n) * 9000));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** A pretend GitHub that keeps files. stale: so many lists still show how it was; lose: so many answers get lost after the work was done */
function hub() {
  const g = { files: new Map(), before: null, n: 0, private: true, stale: 0, lose: 0, offline: false, sent: [] };
  const answer = (status, body) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => body });
  const size = (b64) => atob(b64).length;
  g.fetch = async (url, o) => {
    await null;
    if (g.offline) throw new TypeError('offline');
    const path = new URL(url).pathname.split('/contents/')[1];
    if (path === undefined) return answer(200, { private: g.private });
    if (o.method === 'PUT') {
      const b = JSON.parse(o.body); const f = g.files.get(path);
      if ((b.sha || null) !== (f ? f.sha : null)) return answer(f && !b.sha ? 422 : 409, {});
      g.before = new Map(g.files); g.n += 1; g.files.set(path, { content: b.content, sha: `s${g.n}` }); g.sent.push(path);
      if (g.lose) { g.lose -= 1; throw new TypeError('lost'); }
      return answer(200, { content: { sha: `s${g.n}` } });
    }
    if (path === 'recordings') {
      let files = g.files; if (g.stale && g.before) { g.stale -= 1; files = g.before; }
      const list = [...files].filter(([k]) => k.startsWith('recordings/')).map(([k, f]) => ({ type: 'file', name: k.slice(11), size: size(f.content), sha: f.sha }));
      return list.length ? answer(200, list) : answer(404, {});
    }
    const f = (g.oldFile ? g.before : g.files).get(path);
    return f ? answer(200, { sha: f.sha, content: f.content }) : answer(404, {});
  };
  return g;
}
function device(g, state = fresh()) {
  const box = new Map(); const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) };
  const d = { state, tapes: [], n: 0, news: 0 };
  d.share = createShare({ storage, shown: (x) => { d.news += x ? 1 : 0; }, voices: { list: async () => d.tapes.map((t) => ({ ...t })), name: async (id, name) => { d.tapes.find((t) => t.id === id).name = name; }, save: async (name, pcm, rate) => { if (d.noRoom) throw new Error('no room'); d.n += 1; d.tapes.push({ id: d.n, name, pcm, rate }); }, drop: async (name) => { d.tapes = d.tapes.filter((t) => t.name !== name); }, has: async (name) => d.tapes.some((t) => t.name === name) } });
  d.sync = createSync({ store: storeOf('someone.github.io'), storage, share: d.share, fetch: g.fetch, hidden: () => false, before() {}, state: () => d.state, free: () => true, apply: (x) => { d.state = copy(x); return true; }, shown() {}, pause: 1 });
  d.record = (k) => { d.n += 1; d.tapes.push({ id: d.n, name: '', pcm: sound(k), rate: 24000 }); d.share.made(); };
  d.remove = (i) => { const [t] = d.tapes.splice(i, 1); d.share.deleted([t.name]); };
  return d;
}
const home = () => { const s = fresh(); s.chosen = 'piglet'; bringHome(s); return s; };
const end = (...list) => { for (const d of list) d.sync.leave(); };
/** One sync, and the recordings with it */
const now = async (d, force) => { const r = await d.sync.now(force); await d.sync.recordings(); return r; };
const names = (d) => d.tapes.map((t) => t.name).sort().join();

test('a sound file keeps what is in it, and anything else is refused', () => {
  const x = sound(5); const { pcm, rate } = unwav(wav(x, 24000)); assert.ok(same(pcm, x)); assert.equal(rate, 24000);
  assert.equal(unwav(new Uint8Array(10)), null); assert.equal(unwav(new Uint8Array(500)), null); assert.equal(unwav(new TextEncoder().encode('gone')), null);
  assert.match(newName(), /^[a-z0-9]{6,40}\.wav$/); assert.notEqual(newName(), newName());
});

test('nothing is sent before a grown-up shares it; then the other device has it', async () => {
  const g = hub(); const a = device(g, home()); const b = device(g); a.record(1);
  assert.equal(await a.sync.connect(KEY), ''); assert.equal(await b.sync.connect(KEY), '');
  assert.ok(!g.sent.some((p) => p.startsWith('recordings/'))); assert.equal(b.tapes.length, 0);
  a.share.share(true); await now(a); assert.equal(g.sent.filter((p) => p.startsWith('recordings/')).length, 1); assert.ok(a.share.known(a.tapes[0].name));
  await now(b, true); assert.equal(b.tapes.length, 1); assert.ok(same(b.tapes[0].pcm, sound(1))); assert.equal(b.news, 1);
  await now(b, true); await now(a, true); assert.equal(b.tapes.length, 1); assert.equal(a.tapes.length, 1);
  // what the other one records itself stays there, until it is shared from there
  b.record(2); await now(b, true); await now(a, true); assert.equal(a.tapes.length, 1); b.share.share(true); await now(b); await now(a, true); assert.equal(a.tapes.length, 2);
  end(a, b);
});

test('deleted on one, gone on all, and it does not come back', async () => {
  const g = hub(); const a = device(g, home()); const b = device(g); const c = device(g); for (const d of [a, b, c]) { await d.sync.connect(KEY); await d.sync.recordings(); } a.share.share(true); a.record(1); a.record(2);
  for (const d of [a, b, c]) await now(d, true); assert.equal(c.tapes.length, 2);
  b.remove(0); g.offline = true; await now(b, true); g.offline = false; await now(b, true);
  for (const d of [a, c, b, a]) await now(d, true); for (const d of [a, b, c]) assert.equal(d.tapes.length, 1); assert.equal(names(a), names(b)); assert.equal(names(a), names(c));
  end(a, b, c);
});

test('the pets never wait for the voices, and what is recorded meanwhile goes as well', async () => {
  const g = hub(); const a = device(g, home()); await a.sync.connect(KEY); await a.sync.recordings(); a.share.share(true); a.record(1);
  const plain = g.fetch; let open; const gate = new Promise((ok) => { open = ok; }); g.fetch = (url, o) => (url.includes('/recordings') ? gate.then(() => plain(url, o)) : plain(url, o));
  const b = device(g); b.sync.leave(); const d = device(g, home()); await d.sync.connect(KEY); d.share.share(true); d.record(2); await d.sync.now(true);          // comes back, though the gate is shut
  d.state.coins += 1; assert.equal(await d.sync.now(true), ''); d.record(3); open(); await d.sync.recordings(); await now(d); assert.ok(d.tapes.every((t) => d.share.known(t.name))); end(a, d);
});

test('a list that is not up to date deletes nothing', async () => {
  const g = hub(); const a = device(g, home()); await a.sync.connect(KEY); await a.sync.recordings(); a.share.share(true); a.record(1); await now(a); g.stale = 3;
  for (let i = 0; i < 5; i += 1) await now(a, true); assert.equal(a.tapes.length, 1); assert.equal([...g.files.keys()].filter((k) => k.startsWith('recordings/')).length, 1); end(a);
});

test('an old list and an old file bring nothing back', async () => {
  const g = hub(); const a = device(g, home()); await a.sync.connect(KEY); await a.sync.recordings(); a.share.share(true); a.record(1); await now(a); a.remove(0); await now(a, true); g.stale = 1; g.oldFile = true; await now(a, true); g.oldFile = false; assert.equal(a.tapes.length, 0); await now(a, true); await now(a, true); assert.equal(a.tapes.length, 0); end(a);
});
test('switched off and on again: what was to be deleted everywhere still is, and the rest comes back', async () => {
  const g = hub(); const a = device(g, home()); const b = device(g); for (const d of [a, b]) { await d.sync.connect(KEY); await d.sync.recordings(); } a.share.share(true); a.record(1); a.record(2); await now(a); await now(b, true); assert.equal(b.tapes.length, 2);
  g.offline = true; b.remove(0); await now(b, true); b.sync.leave(); assert.equal(b.share.on(), false); g.offline = false; b.tapes = []; await b.sync.connect(KEY); await b.sync.recordings(); await now(b, true); await now(a, true); assert.equal(a.tapes.length, 1); assert.equal(names(a), names(b)); end(a, b);
});
test('no room on this device: its own ones are sent all the same', async () => {
  const g = hub(); const a = device(g, home()); const b = device(g); for (const d of [a, b]) { await d.sync.connect(KEY); await d.sync.recordings(); d.share.share(true); } a.record(1); await now(a); b.noRoom = true; b.record(2);
  for (let i = 0; i < 6; i += 1) await now(b, true); await now(a, true); assert.equal(a.tapes.length, 2); assert.equal(b.tapes.length, 1); end(a, b);
});

test('no voice goes to a repository that has become public, and the pets go on', async () => {
  const g = hub(); const a = device(g, home()); await a.sync.connect(KEY); await a.sync.recordings(); g.private = false; a.share.share(true); a.record(1); assert.equal(await now(a, true), '');
  assert.ok(!g.sent.some((p) => p.startsWith('recordings/'))); assert.ok(a.share.failed()); g.private = true; await now(a); assert.ok(!a.share.failed()); assert.ok(a.share.known(a.tapes[0].name)); end(a);
});

test('three devices, anything in any order, lost answers and old lists: in the end all have the same, and only what was deleted is missing', async () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const rnd = dice(seed * 7919); const g = hub(); const all = [device(g, home()), device(g), device(g)]; for (const d of all) { await d.sync.connect(KEY); await d.sync.recordings(); d.share.share(true); }
    const alive = new Set(); let k = 0;
    for (let i = 0; i < 40; i += 1) {
      const d = all[Math.floor(rnd() * 3)]; const what = rnd();
      if (what < 0.25 && d.tapes.length < 6) { k += 1; d.record(k); alive.add(k); } else if (what < 0.38 && d.tapes.length) { const at = Math.floor(rnd() * d.tapes.length); alive.delete(d.tapes[at].pcm.length - 900); d.remove(at); } else { if (rnd() < 0.2) g.lose = 1; if (rnd() < 0.2) g.stale = 1; g.offline = rnd() < 0.1; await now(d, true); g.offline = false; }
    }
    g.lose = 0; g.stale = 0; for (let i = 0; i < 3; i += 1) for (const d of all) await now(d, true);
    for (const d of all) assert.deepEqual(d.tapes.map((t) => t.pcm.length - 900).sort((x, y) => x - y), [...alive].sort((x, y) => x - y), `seed ${seed}`);
    end(...all);
  }
});
