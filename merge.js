// Puddle Pets: puts together what was done on two devices. No page and no network here.
// base is what both had when they last agreed. What was added since on either side counts: coins won, coins spent, meals, sums.
// Nothing is taken away from a child: whatever was bought anywhere is there, and two of the same are paid for once.

import { FULL, priceOf, read, ROUND } from './state.js';

/** What the devices share: all but whether voice, sounds and music are on, which each device has for itself. */
export function sharedOf(s) { const c = JSON.parse(JSON.stringify(s)); delete c.set.voice; delete c.set.sounds; delete c.set.music; return c; }
/** The same content gives the same text, whatever order it was written in. */
export const textOf = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((n) => [n, v[n]])) : v));
const same = (a, b) => textOf(a) === textOf(b);

/** -> the state for this device. base null: they never agreed on anything, so each keeps the best of both. */
export function merge(base, mine, theirs) {
  const own = { voice: mine.set.voice, sounds: mine.set.sounds, music: mine.set.music };
  const done = (s) => read(JSON.stringify({ ...s, set: { ...s.set, ...own } }));
  // somebody started all over: then that counts, on every device
  if (base && mine.born !== theirs.born) return done(mine.born > theirs.born ? mine : theirs);

  const lead = mine.sums >= theirs.sums ? mine : theirs;          // without a base: who has played more
  const either = (get, both = (m) => m) => {
    const m = get(mine); const t = get(theirs);
    if (!base) return get(lead);
    const b = get(base);
    return same(m, b) ? t : same(t, b) ? m : both(m, t);
  };
  const number = (get) => (base ? Math.max(0, get(mine) + get(theirs) - get(base)) : Math.max(get(mine), get(theirs)));
  const out = { ...theirs, set: {}, born: Math.max(mine.born, theirs.born) };
  for (const k of ['sums', 'rounds']) out[k] = number((s) => s[k]);

  // the same thing bought on both before they knew of each other: one of them is paid back
  let back = 0;
  out.own = [...new Set([...theirs.own, ...mine.own])];
  if (base) for (const id of out.own) if (mine.own.includes(id) && theirs.own.includes(id) && !base.own.includes(id)) back += priceOf(id);

  const petIn = (s, kind) => (s ? s.pets.find((p) => p.kind === kind) : undefined);
  out.pets = [...new Set([...theirs.pets, ...mine.pets].map((p) => p.kind))].map((kind) => {
    const m = petIn(mine, kind); const t = petIn(theirs, kind); const b = petIn(base, kind);
    if (!m || !t) return m || t;
    if (base && !b && base.pets.length) back += priceOf(kind);
    const was = b || { fed: 0, wear: {}, muddy: false, wish: '' };
    const pick = (get) => (base ? (same(get(m), get(was)) ? get(t) : get(m)) : get(lead === mine ? m : t));
    const wear = {};
    for (const part of ['hat', 'neck', 'feet']) { const id = pick((p) => p.wear[part] || ''); if (id) wear[part] = id; }
    return { kind, fed: base ? Math.max(0, m.fed + t.fed - was.fed) : Math.max(m.fed, t.fed), wear, muddy: pick((p) => p.muddy), wish: pick((p) => p.wish) };
  });
  out.coins = Math.min(FULL, base ? Math.max(0, mine.coins + theirs.coins - base.coins + back) : number((s) => s.coins));
  // (a pet never goes away. If it is missing there, that device has an older version that does not know it: then it did not choose another)
  const called = (s) => (s.pets[s.at] ? s.pets[s.at].kind : '');
  const kind = base && called(base) && !petIn(theirs, called(base)) ? called(mine) : either(called);
  out.at = Math.max(0, out.pets.findIndex((p) => p.kind === kind));
  // the first pet, while it is being won: the coins for it add up. Two different ones: the one that is nearer to coming home
  if (mine.chosen && mine.chosen === theirs.chosen) Object.assign(out, { chosen: mine.chosen, won: Math.min(ROUND - 1, number((s) => (s.chosen === mine.chosen ? s.won : 0))) });
  else {
    const first = !theirs.chosen || (mine.chosen && mine.won > theirs.won) ? mine : !mine.chosen || theirs.won > mine.won ? theirs : either((s) => ({ chosen: s.chosen, won: s.won }));
    Object.assign(out, { chosen: first.chosen, won: first.won });
  }

  Object.assign(out, either((s) => ({ stage: s.stage, run: s.run, slips: s.slips }), (m, t) => (t.stage > m.stage ? t : m)));
  out.less = either((s) => s.less, (m, t) => (t.stage > m.stage ? t : m));
  out.look = either((s) => s.look, (m, t) => (t.stage > m.stage ? t : m));
  out.last = either((s) => s.last);
  Object.assign(out, either((s) => ({ go: s.go, goAt: s.goAt }), (m, t) => (t.goAt > m.goAt ? t : m)));
  out.nap = either((s) => s.nap, (m, t) => Math.max(m, t));       // the nap is for the child, so for both; a round that ends on the other device wakes nobody
  if (out.nap > out.goAt) out.go = 0;

  const known = (get) => {
    const all = {};
    const [mineIs, theirsIs, baseIs] = [get(mine), get(theirs), (base && get(base)) || {}];
    for (const key of new Set([...Object.keys(theirsIs), ...Object.keys(mineIs)])) {
      const none = { n: 0, ok: 0, due: false };
      const m = mineIs[key] || none; const t = theirsIs[key] || none; const b = baseIs[key] || none;
      if (!base) all[key] = m.n >= t.n ? m : t;
      else all[key] = { n: Math.max(1, m.n + t.n - b.n), ok: Math.max(0, m.ok + t.ok - b.ok), due: m.n === b.n ? t.due : m.due };
    }
    return all;
  };
  out.seen = known((s) => s.seen);
  out.abc = { open: Math.max(mine.abc.open, theirs.abc.open), seen: known((s) => (s.abc ? s.abc.seen : {})) };          // (a base from before there were letters)
  out.days = {};
  for (const d of new Set([...Object.keys(theirs.days), ...Object.keys(mine.days)])) {
    const b = (base && base.days[d]) || 0;
    const more = (s) => (s.days[d] === undefined ? 0 : s.days[d] - b);           // (an old day is cleared away sooner on one of them)
    out.days[d] = base ? b + more(mine) + more(theirs) : Math.max(mine.days[d] || 0, theirs.days[d] || 0);
  }
  for (const old of Object.keys(out.days).sort().slice(0, -14)) delete out.days[old];

  for (const k of ['name', 'upto', 'less', 'nap']) out.set[k] = either((s) => s.set[k]);
  if (!base && !out.set.name) out.set.name = mine.set.name || theirs.set.name;
  return done(out);
}
