import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, sharedOf, textOf } from '../merge.js';
import { bringHome, buy, count, dress, earn, fresh, FULL, petOf, PETS, read, roundDone, SHOP } from '../state.js';
import { learn } from '../sums.js';
import { createSync, keyIn, keyPage, storeOf } from '../sync.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
const home = (more = {}) => { const s = fresh(); s.chosen = 'piglet'; bringHome(s); return Object.assign(s, more); };
const KEY = `github_pat_${'a1'.repeat(20)}`;
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** A pretend GitHub with one private repository. lose: an answer gets lost after the file was written: none at all, or it breaks
 * off in the middle, or the browser sends the same once more by itself, and that is refused. */
function hub() {
  const g = { sha: 0, file: null, old: null, private: true, puts: 0, asked: 0, mode: '', lose: 0, stale: 0, offline: false };
  const answer = (status, body) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => { if (!body) throw new TypeError('lost'); return body; } });
  g.fetch = async (url, o) => {
    g.asked += 1; await null;
    if (g.mode === 'no answer') return new Promise(() => {});
    if (g.offline) throw new TypeError('offline');
    if (o.headers.Authorization !== `Bearer ${KEY}`) return answer(401, {});
    if (!url.includes('/contents/')) return answer(200, { private: g.private });
    if (o.method === 'PUT') {
      if (g.mode === 'read only') return answer(403, {});
      const b = JSON.parse(o.body);
      if ((b.sha || null) !== (g.file ? String(g.sha) : null)) return answer(409, {});
      g.old = g.file && { file: g.file, sha: g.sha }; g.file = b.content; g.sha += 1; g.puts += 1;
      if (g.lose) { g.lose -= 1; if (g.puts % 3 === 0) throw new TypeError('lost'); return g.puts % 3 === 1 ? answer(200, null) : answer(409, {}); }
      return answer(200, { content: { sha: String(g.sha) } });
    }
    if (g.mode === 'slow down') return answer(403, { message: 'You have exceeded a secondary rate limit.' });
    if (!g.file) return answer(404, {});
    if (g.stale && g.old) { g.stale -= 1; return answer(200, { sha: String(g.old.sha), content: g.old.file }); }
    return answer(200, { sha: String(g.sha), content: g.file });
  };
  return g;
}
function device(g, state = fresh(), more = {}) {
  const box = new Map();
  const d = { state, free: true, box };
  d.sync = createSync({ store: storeOf('someone.github.io'), storage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) }, fetch: g.fetch, hidden: () => false, before() {}, state: () => d.state, free: () => d.free, apply: (x) => { d.state = copy(x); return true; }, shown() {}, pause: 1, ...more });
  return d;
}
const end = (...list) => { for (const d of list) d.sync.leave(); };

test('whoever agrees, stays as they are; what only one side did, is taken over', () => {
  const base = home({ coins: 9, sums: 8, days: { '2027-01-01': 8 }, seen: { '1+2': { n: 3, ok: 2, due: false } } });
  const mine = copy(base); buy(mine, 'crown'); count(mine, Date.UTC(2027, 0, 2, 12)); mine.stage = 2;
  assert.equal(textOf(merge(base, copy(base), mine)), textOf(mine));
  assert.equal(textOf(merge(base, mine, copy(base))), textOf(mine));
});

test('both played: coins, meals and sums add up, and nothing bought is lost', () => {
  const base = home({ coins: 10, sums: 10 });
  const a = copy(base); buy(a, 'apple'); buy(a, 'ball'); earn(a, 2); a.sums += 2;            // 10 - 1 - 3 + 2
  const b = copy(base); buy(b, 'cake'); buy(b, 'bow'); earn(b, 5); b.sums += 5;              // 10 - 3 - 3 + 5
  const m = merge(base, a, b);
  assert.equal(m.coins, 10 - 4 + 2 - 6 + 5);
  assert.equal(m.pets[0].fed, 2);
  assert.equal(m.sums, 17);
  assert.deepEqual([...m.own].sort(), ['ball', 'bow']);
  assert.equal(m.pets[0].wear.hat, 'bow');
});

test('the same thing bought twice is paid for once, a bank never goes below nothing or above twenty', () => {
  const base = home({ coins: 20 });
  const a = copy(base); buy(a, 'dino'); const b = copy(base); buy(b, 'dino');
  const m = merge(base, a, b);
  assert.equal(m.coins, 10); assert.equal(m.pets.length, 2); assert.equal(petOf(m).kind, 'dino');
  const c = copy(base); buy(c, 'dino'); const d = copy(base); buy(d, 'bunny'); buy(d, 'slide');
  const n = merge(base, c, d);
  assert.equal(n.coins, 0); assert.equal(n.pets.length, 3);
});

test('the first time: both have played before, and each keeps the best of both', () => {
  const a = home({ coins: 4, sums: 12, stage: 2, own: ['ball'] }); a.set.voice = false;
  const b = fresh(); b.chosen = 'bunny'; bringHome(b); Object.assign(b, { coins: 9, sums: 30, stage: 4 }); b.set.name = 'Sam';
  const m = merge(null, a, b);
  assert.deepEqual([m.coins, m.sums, m.stage, m.set.name, m.set.voice], [9, 30, 4, 'Sam', false]);
  assert.deepEqual(m.pets.map((p) => p.kind).sort(), ['bunny', 'piglet']);
  assert.deepEqual(merge(null, fresh(), b).pets, b.pets, 'an empty device just gets everything');
});

test('the nap is for the child: the other device sleeps as well, and is woken as well', () => {
  const now = Date.UTC(2027, 0, 1, 12);
  const base = home({ go: 2, goAt: now - 60e3, rounds: 3 });
  const a = copy(base); roundDone(a, false, now); assert.ok(a.nap > now);
  const b = merge(base, copy(base), a); assert.equal(b.nap, a.nap);
  const woken = copy(b); woken.nap = 0; woken.go = 0; assert.equal(merge(a, copy(a), woken).nap, 0);
});

test('starting all over counts on every device', () => {
  const base = home({ coins: 9, sums: 9 });
  const again = { ...fresh(), born: 5 };
  const played = copy(base); earn(played, 3);
  for (const m of [merge(base, again, played), merge(base, played, again)]) { assert.equal(m.pets.length, 0); assert.equal(m.coins, 0); }
});

test('keys: taken from a link or as they are, and nothing else', () => {
  assert.equal(keyIn(` ${KEY}\n`), KEY);
  assert.equal(keyIn(`https://someone.github.io/puddle-pets/#sync=${KEY}`), KEY);
  for (const x of ['', 'hello', 'github_pat_', null, `${KEY} and more`]) assert.equal(keyIn(x), '');
  const page = new URL(keyPage(storeOf('someone.github.io')));
  assert.deepEqual([page.host, page.searchParams.get('target_name'), page.searchParams.get('contents')], ['github.com', 'someone', 'write']);
});

test('connecting: the second device gets the pet, and keeps its own sound', async () => {
  const g = hub(); const a = device(g, home({ coins: 7 })); const b = device(g); b.state.set.sounds = false;
  assert.equal(await a.sync.connect(KEY), ''); assert.equal(await b.sync.connect(KEY), '');
  assert.equal(b.state.coins, 7); assert.equal(petOf(b.state).kind, 'piglet'); assert.equal(b.state.set.sounds, false);
  assert.ok(!Buffer.from(g.file, 'base64').toString().includes('github_pat_'), 'the key is never in the file');
  end(a, b);
});

test('what can be wrong with a key is said, and nothing is switched on', async () => {
  const g = hub(); const a = device(g, home());
  assert.match(await a.sync.connect('hello'), /does not look like/);
  assert.match(await a.sync.connect(`github_pat_${'b'.repeat(30)}`), /run out or was removed/);
  g.private = false; assert.match(await a.sync.connect(KEY), /not private/); assert.equal(g.puts, 0);
  g.private = true; g.mode = 'read only'; assert.match(await a.sync.connect(KEY), /not change it/);
  assert.ok(!a.sync.isOn()); assert.equal(a.box.size, 0);
  end(a);
});

test('nothing new: nothing is sent', async () => {
  const g = hub(); const a = device(g, home()); const b = device(g);
  await a.sync.connect(KEY); await b.sync.connect(KEY); await a.sync.now(); const n = g.puts;
  for (let i = 0; i < 4; i += 1) { await a.sync.now(); await b.sync.now(); }
  assert.equal(g.puts, n); end(a, b);
});

test('while coins are counted on the screen nothing changes under them; afterwards it arrives, once', async () => {
  const g = hub(); const a = device(g, home({ coins: 5 })); const b = device(g);
  await a.sync.connect(KEY); await b.sync.connect(KEY);
  earn(a.state, 3); await a.sync.now();
  earn(b.state, 1); b.free = false; await b.sync.now(); assert.equal(b.state.coins, 6);
  b.free = true; earn(b.state, 1); await b.sync.now(); assert.equal(b.state.coins, 10);
  await a.sync.now(); assert.equal(a.state.coins, 10); end(a, b);
});

test('three devices, a bad line, lost answers, old answers: in the end all have the same, and every sum and meal is there once', async () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const rnd = dice(seed * 7919); const g = hub(); const list = [device(g, home()), device(g), device(g)];
    for (const d of list) assert.equal(await d.sync.connect(KEY), '');
    let sums = 0; let meals = 0; const bought = new Set(['piglet']);
    for (let i = 0; i < 120; i += 1) {
      const d = list[Math.floor(rnd() * 3)]; const s = d.state; const x = rnd();
      if (x < 0.45) { const first = rnd() < 0.7; Object.assign(s, learn(s, { a: 1 + Math.floor(rnd() * 5), b: 1 + Math.floor(rnd() * 5) }, first)); count(s); earn(s, 1); sums += 1; if (rnd() < 0.2) roundDone(s, true); } else if (x < 0.65) {
        const ids = Object.values(SHOP).flatMap((y) => Object.keys(y)); const id = ids[Math.floor(rnd() * ids.length)]; const r = buy(s, id);
        if (r) { if (r.shelf === 'food') meals += 1; else bought.add(id); }
      } else if (x < 0.7) { if (s.own.includes('bow')) dress(s, 'bow'); } else { g.offline = rnd() < 0.25; if (rnd() < 0.25) g.lose = 1; if (rnd() < 0.2) g.stale = 2; const busy = rnd() < 0.3; const p = d.sync.now(); if (busy) { await null; await null; count(d.state); earn(d.state, 1); sums += 1; } await p; g.offline = false; g.lose = 0; }
    }
    g.stale = 0;
    for (let k = 0; k < 3; k += 1) for (const d of list) assert.equal(await d.sync.now(), '', `seed ${seed}`);
    const [a, b, c] = list.map((d) => textOf(sharedOf(d.state)));
    assert.equal(a, b, `seed ${seed}`); assert.equal(b, c, `seed ${seed}`);
    const s = list[0].state;
    assert.equal(s.sums, sums, `seed ${seed}: sums`);
    assert.equal(Object.values(s.days).reduce((x, y) => x + y, 0), sums, `seed ${seed}: days`);
    assert.equal(s.pets.reduce((n, p) => n + p.fed, 0), meals, `seed ${seed}: meals`);
    assert.deepEqual(new Set([...s.own, ...s.pets.map((p) => p.kind)]), bought, `seed ${seed}: bought`);
    assert.ok(s.coins >= 0 && s.coins <= FULL && s.pets.every((p) => PETS.includes(p.kind)));
    assert.equal(textOf(read(JSON.stringify(s))), textOf(s));
    end(...list);
  }
});

test('whatever happens to an answer, what was sent counts once', async () => {
  for (let k = 0; k < 3; k += 1) {
    const g = hub(); g.puts = k; const a = device(g, home({ coins: 5 })); await a.sync.connect(KEY);
    earn(a.state, 2); count(a.state); petOf(a.state).fed += 1; g.lose = 1; await a.sync.now(); await a.sync.now();
    assert.deepEqual([a.state.coins, a.state.sums, petOf(a.state).fed], [7, 1, 1], `way ${k}`); end(a);
  }
});

test('the same pet bought on both with just enough coins: it is paid for, once', () => {
  const base = home({ coins: 10 }); const a = copy(base); buy(a, 'dino'); const b = copy(base); buy(b, 'dino');
  assert.equal(merge(base, a, b).coins, 0);
});

test('asleep on one device: a round that ends on the other one a minute later wakes nobody', () => {
  const now = Date.UTC(2027, 0, 1, 12); const base = home({ go: 1, goAt: now - 3e5 });
  const a = copy(base); a.go = 2; roundDone(a, false, now); const b = copy(base); b.go = 0; roundDone(b, false, now + 60e3);
  for (const m of [merge(base, a, b), merge(base, b, a)]) assert.deepEqual([m.nap, m.go, m.goAt], [a.nap, 0, now + 60e3]);
});

test('the first pet: coins won on two devices add up; of two different ones the nearer one stays', () => {
  const s = (chosen, won) => Object.assign(fresh(), { chosen, won });
  assert.equal(merge(s('dragon', 1), s('dragon', 2), s('dragon', 3)).won, 4);
  for (const m of [merge(s('dragon', 1), s('dragon', 3), s('piglet', 0)), merge(s('', 0), s('piglet', 0), s('dragon', 3))]) assert.deepEqual([m.chosen, m.won], ['dragon', 3]);
});

test('a version that does not know a pet yet does not send it away: it keeps its place, its meals and its clothes', () => {
  const base = home({ coins: 20 }); buy(base, 'dragon'); buy(base, 'apple'); buy(base, 'bow');
  const old = copy(base); old.pets.pop(); old.at = 0; old.pets[0].fed = 5; earn(old, 2);       // as read there, and sent back
  const m = merge(base, copy(base), old); assert.deepEqual(petOf(m), petOf(base)); assert.equal(m.pets[0].fed, 5); assert.equal(m.coins, base.coins + 2);
});

test('no answer at all, or another window that fell asleep in its turn: the sync gives up for now, and works again later', async () => {
  const soon = (p) => Promise.race([p, new Promise((ok) => { setTimeout(() => ok('it hangs'), 1500); })]);
  const g = hub(); const a = device(g, home({ coins: 5 }), { patience: 40 }); await a.sync.connect(KEY);
  earn(a.state, 1); g.mode = 'no answer'; assert.match(await soon(a.sync.now()), /No connection/); g.mode = ''; assert.equal(await soon(a.sync.now()), '');
  let held = true; const locks = { request: (name, o, fn) => (held ? new Promise((ok, no) => { o.signal.addEventListener('abort', () => no(o.signal.reason)); }) : fn()) };
  const b = device(g, fresh(), { patience: 40, locks }); b.box.set('puddle-pets-sync', JSON.stringify({ key: KEY, on: true, dev: 'b' }));
  assert.match(await soon(b.sync.now()), /open twice/); held = false; assert.equal(await soon(b.sync.now()), ''); assert.equal(b.state.coins, 6); end(a, b);
});

test('"slow down" is no matter for a grown-up, and what is not switched on promises nothing', async () => {
  const g = hub(); const a = device(g, home()); await a.sync.connect(KEY); g.mode = 'slow down'; assert.match(await a.sync.now(), /slow down/); assert.equal(a.sync.status().status, 'waiting');
  const b = device(g); g.offline = true; assert.match(await b.sync.connect(KEY), /No connection just now\. Please try again/); assert.ok(!b.sync.isOn()); end(a, b);
});

test('an older file was put back on GitHub: after some minutes the devices believe it, and nobody loses anything', async (t) => {
  const g = hub(); const a = device(g, home({ coins: 5 })); await a.sync.connect(KEY); const first = g.file;
  for (let i = 0; i < 3; i += 1) { earn(a.state, 1); await a.sync.now(); }
  g.file = first; g.sha += 1; assert.match(await a.sync.now(), /not caught up/);
  const real = Date.now; t.after(() => { Date.now = real; }); Date.now = () => real() + 6 * 60e3;
  assert.equal(await a.sync.now(), ''); assert.equal(a.state.coins, 8); earn(a.state, 1); assert.equal(await a.sync.now(), ''); assert.equal(a.state.coins, 9); end(a);
});

test('a device that cannot save sends nothing: it would be taken away again after the next start', async () => {
  const g = hub(); let room = true; const a = device(g, home({ coins: 5 }), { before: () => room }); await a.sync.connect(KEY); const n = g.puts;
  room = false; earn(a.state, 3); assert.match(await a.sync.now(), /cannot save/); assert.equal(g.puts, n); room = true; assert.equal(await a.sync.now(), ''); assert.equal(g.puts, n + 1); end(a);
});

test('waiting for the game asks GitHub once, not five times; and a clock that was put right is no reason to stop looking', async (t) => {
  const g = hub(); const a = device(g, home()); const b = device(g); await a.sync.connect(KEY); await b.sync.connect(KEY);
  earn(a.state, 1); await a.sync.now(); b.free = false; const n = g.asked; await b.sync.now(); assert.equal(g.asked, n + 1); b.free = true;
  const real = Date.now; t.after(() => { Date.now = real; }); Date.now = () => real() + 864e5; await b.sync.now(); Date.now = real; b.sync.look(); assert.equal(b.sync.status().status, 'busy'); await b.sync.now();
  end(a, b);
});

test('a key is pasted while a sync is on its way: what that one brought does not count twice', async () => {
  const g = hub(); const slow = async (url, o) => { if (!url.includes('/contents/')) await new Promise((ok) => { setTimeout(ok, 40); }); return g.fetch(url, o); };
  const a = device(g, home({ coins: 5 }), { fetch: slow }); const b = device(g); await a.sync.connect(KEY); await b.sync.connect(KEY); earn(b.state, 3); await b.sync.now();
  const p = a.sync.connect(KEY); await a.sync.now(); assert.equal(await p, ''); assert.equal(a.state.coins, 8); end(a, b);
});

test('started all over before connecting: a grown-up is asked, and both answers do what they say', async () => {
  for (const [later, how] of [['first', 'keep'], ['first', 'new'], ['second', 'keep'], ['second', 'new']]) {
    const g = hub(); const old = home({ coins: 6, sums: 7, own: ['ball'] }); const again = () => ({ ...fresh(), born: 5 });
    const a = device(g, later === 'first' ? again() : copy(old)); const b = device(g, later === 'first' ? copy(old) : again());
    assert.equal(await a.sync.connect(KEY), ''); const n = g.puts;
    assert.deepEqual(await b.sync.connect(KEY), { pets: 1, coins: 6 }); assert.ok(!b.sync.isOn() && g.puts === n, 'nothing happens before the answer');
    assert.equal(await b.sync.connect(KEY, how), ''); await a.sync.now(); await b.sync.now();
    for (const d of [a, b]) assert.deepEqual([d.state.pets.length, d.state.coins, d.state.sums, d.state.own.length], how === 'keep' ? [1, 6, 7, 1] : [0, 0, 0, 0], `${later} ${how}`);
    end(a, b);
  }
  // nothing from before: no question
  const g = hub(); const a = device(g, home({ coins: 3 })); const b = device(g); await a.sync.connect(KEY); assert.equal(await b.sync.connect(KEY), ''); end(a, b);
});

test('taking away is shared as well: its level, what was met, and how much of it a grown-up wants', () => {
  const base = home({ stage: 4, sums: 20, seen: { '5-2': { n: 2, ok: 1, due: true } } }); const a = copy(base); const b = copy(base);
  Object.assign(a, learn(a, { a: 5, b: 2, less: true }, true)); a.less = { stage: 2, run: 1, slips: 0 }; b.set.less = 5; Object.assign(b, learn(b, { a: 4, b: 1, less: true }, true));
  const m = merge(base, a, b); assert.equal(m.less.stage, 2); assert.deepEqual(m.seen['5-2'], { n: 3, ok: 2, due: false }); assert.deepEqual(m.seen['4-1'], { n: 1, ok: 1, due: false }); assert.equal(m.set.less, 5); assert.equal(m.stage, 4); assert.equal(textOf(merge(base, b, a)), textOf(m));
});

test('an older version on the other device leaves taking away out, and nothing is lost', async () => {
  const g = hub(); const a = device(g, home({ stage: 4, sums: 20, coins: 5, less: { stage: 3, run: 1, slips: 0 }, seen: { '5-2': { n: 4, ok: 3, due: false }, '2+1': { n: 2, ok: 2, due: false } } })); a.state.set.less = 5; assert.equal(await a.sync.connect(KEY), '');
  // the older one takes it over, wins two coins, and writes what it knows
  const open = () => JSON.parse(Buffer.from(g.file, 'base64').toString()); const box = open(); delete box.state.less; delete box.state.set.less; delete box.state.seen['5-2']; box.state.coins += 2; box.state.sums += 1; box.state.seen['2+1'].n += 1; box.n += 1; g.file = Buffer.from(JSON.stringify(box)).toString('base64'); g.sha += 1;
  assert.equal(await a.sync.now(true), ''); assert.equal(a.state.coins, 7); assert.equal(a.state.sums, 21); assert.deepEqual(a.state.less, { stage: 3, run: 1, slips: 0 }); assert.equal(a.state.set.less, 5); assert.deepEqual(a.state.seen['5-2'], { n: 4, ok: 3, due: false }); assert.equal(a.state.seen['2+1'].n, 3); end(a);
});

const box = (g) => JSON.parse(Buffer.from(g.file, 'base64').toString());
const write = (g, b) => { b.n += 1; g.file = Buffer.from(JSON.stringify(b)).toString('base64'); g.sha += 1; };
/** What an older version makes of the shared copy: it knows nothing of taking away, and passes on what it finds under "by" */
const older = (g, change) => { const b = box(g); delete b.state.less; delete b.state.set.less; for (const k of Object.keys(b.state.seen)) if (k.includes('-')) delete b.state.seen[k]; change(b.state); write(g, b); };
const taker = () => home({ stage: 4, sums: 20, less: { stage: 3, run: 1, slips: 0 }, seen: { '5-2': { n: 4, ok: 3, due: false }, '4-1': { n: 1, ok: 1, due: false }, '2+1': { n: 2, ok: 2, due: false } } });

test('a device that is brought up to date last does not wipe what was learnt about taking away', async () => {
  for (const between of [false, true]) {
    const g = hub(); const a = device(g, taker()); a.state.set.less = 5; await a.sync.connect(KEY); const b = device(g, home({ stage: 4, sums: 20 }));
    older(g, (s) => { s.sums += 1; }); if (between) await a.sync.now(true);
    assert.equal(await b.sync.connect(KEY), ''); b.state.sums += 1; await b.sync.now(true); await a.sync.now(true); await b.sync.now(true);
    for (const d of [a, b]) { assert.equal(d.state.less.stage, 3); assert.equal(d.state.set.less, 5); assert.equal(d.state.seen['5-2'].n, 4); assert.equal(d.state.seen['4-1'].ok, 1); } end(a, b);
  }
});
test('started all over on a device with an older version: taking away begins anew as well', async () => {
  const g = hub(); const a = device(g, taker()); await a.sync.connect(KEY); const s = fresh(); older(g, (x) => { for (const k of Object.keys(x)) delete x[k]; Object.assign(x, copy(s), { born: a.state.born + 5, seen: {} }); delete x.less; delete x.set.less; });
  await a.sync.now(true); assert.equal(a.state.sums, 0); assert.equal(a.state.less.stage, 0); assert.deepEqual(a.state.seen, {}); end(a);
});
test('a repository that has become public gets nothing any more', async () => {
  const g = hub(); const a = device(g, home()); await a.sync.connect(KEY); const puts = g.puts; g.private = false; const real = Date.now; Date.now = () => real() + 120e3;
  try { a.state.coins += 1; assert.match(await a.sync.now(true), /not private/); assert.equal(g.puts, puts); assert.equal(a.sync.status().status, 'trouble'); } finally { Date.now = real; } end(a);
});

// ---- letters: the version before them knows taking away and writes that copy anew, but passes on the one with the letters ----
const noLetters = (g, change) => { const b = box(g); delete b.state.abc; delete b.state.look; change(b.state); b.by['-'] = { born: b.state.born, less: b.state.less, set: { less: b.state.set.less }, seen: {} }; write(g, b); };
const reader = () => home({ stage: 4, sums: 20, look: { stage: 2, run: 1, slips: 0 }, abc: { open: 6, seen: { s: { n: 3, ok: 3, due: false }, tap: { n: 2, ok: 1, due: true } } } });
test('letters are on both devices, and what was learnt on each adds up', async () => {
  const g = hub(); const a = device(g, reader()); await a.sync.connect(KEY); const b = device(g, home({ stage: 4, sums: 5 })); assert.equal(await b.sync.connect(KEY), '');
  assert.equal(b.state.abc.open, 6); assert.equal(b.state.look.stage, 2);
  a.state.abc.open = 7; a.state.abc.seen.s = { n: 4, ok: 4, due: false }; b.state.abc.seen.s = { n: 5, ok: 4, due: true }; await a.sync.now(true); await b.sync.now(true); await a.sync.now(true);
  for (const d of [a, b]) { assert.equal(d.state.abc.open, 7); assert.deepEqual(d.state.abc.seen.s, { n: 6, ok: 5, due: true }); assert.deepEqual(d.state.abc.seen.tap, { n: 2, ok: 1, due: true }); } end(a, b);
});
test('a device that is brought up to date last does not wipe the letters', async () => {
  for (const between of [false, true]) {
    const g = hub(); const a = device(g, reader()); await a.sync.connect(KEY); const b = device(g, home({ stage: 4, sums: 20 }));
    noLetters(g, (s) => { s.sums += 1; }); if (between) await a.sync.now(true);
    assert.equal(await b.sync.connect(KEY), ''); b.state.sums += 1; await b.sync.now(true); await a.sync.now(true); await b.sync.now(true);
    for (const d of [a, b]) { assert.equal(d.state.abc.open, 6); assert.equal(d.state.look.stage, 2); assert.equal(d.state.abc.seen.s.n, 3); } end(a, b);
  }
});
test('started all over on a device that knows no letters: they begin anew as well', async () => {
  const g = hub(); const a = device(g, reader()); await a.sync.connect(KEY); noLetters(g, (x) => { for (const k of Object.keys(x)) delete x[k]; Object.assign(x, copy(fresh()), { born: a.state.born + 5 }); delete x.abc; delete x.look; });
  await a.sync.now(true); assert.equal(a.state.abc.open, 0); assert.deepEqual(a.state.abc.seen, {}); assert.equal(a.state.look.stage, 0); end(a);
});
