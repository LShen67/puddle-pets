// Puddle Pets: what is remembered. Coins, pets, what was bought, and how the sums are going. No page here.

import { isSum, LESS, LOOK, STAGES, within, withinLess, withinLook } from './sums.js';
import { freshAbc, readAbc } from './letters.js';

export const PETS = ['dragon', 'stego', 'piglet', 'puppy', 'kitten', 'bunny', 'dino', 'duckling'];
export const SHOP = {
  food: { apple: 1, carrot: 1, lolly: 2, cake: 3 },
  toys: { ball: 3, teddy: 4, drum: 4, kite: 5 },
  wear: { partyhat: 3, bow: 3, glasses: 4, scarf: 4, wellies: 5, crown: 6 },
  garden: { flowers: 2, pinwheel: 4, tent: 7, slide: 9 },
  pets: Object.fromEntries(PETS.map((k) => [k, 10])),
};
export const SHELVES = Object.keys(SHOP);
export const shelfOf = (id) => SHELVES.find((s) => id in SHOP[s]);
export const priceOf = (id) => SHOP[shelfOf(id)][id];
export const PART = { partyhat: 'hat', bow: 'hat', glasses: 'hat', crown: 'hat', scarf: 'neck', wellies: 'feet' };   // where it is worn: one of each
export const FULL = 20;                  // coins the piggy bank holds: few enough to be counted
export const ROUND = 5;                  // sums in one go
const GROWS = [3, 8, 15];                // after so many meals the pet is bigger
export const sizeOf = (pet) => GROWS.filter((n) => pet.fed >= n).length;
const REST = 30 * 60e3;                  // how long the pet naps, and the pause after which the count starts again

export const fresh = () => ({
  v: 1, coins: 0, stage: 0, run: 0, slips: 0, seen: {}, last: [],
  less: { stage: 0, run: 0, slips: 0 },  // taking away has levels of its own
  look: { stage: 0, run: 0, slips: 0 },  // and so has the quick look
  abc: freshAbc(),                       // the letters (letters.js)
  chosen: '', won: 0, pets: [], at: 0, own: [],
  rounds: 0, sums: 0, go: 0, goAt: 0, nap: 0, days: {},
  born: 0,                               // when a grown-up last started all over
  set: { name: '', upto: 'grow', less: 2, nap: 3, voice: true, sounds: true, music: true },
});

const whole = (x, low, high) => Number.isInteger(x) && x >= low && x <= high;
/** From storage, whatever is in there: only what makes sense is taken over. */
export function read(text) {
  const s = fresh();
  let k;
  try { k = JSON.parse(text); } catch (err) { return s; }
  if (!k || typeof k !== 'object') return s;
  if (whole(k.coins, 0, FULL)) s.coins = k.coins;
  for (const x of ['run', 'slips', 'rounds', 'sums', 'go']) if (whole(k[x], 0, 1e6)) s[x] = k[x];
  for (const x of ['goAt', 'nap', 'born']) if (Number.isFinite(k[x]) && k[x] >= 0) s[x] = k[x];
  const set = k.set && typeof k.set === 'object' ? k.set : {};
  if (typeof set.name === 'string') s.set.name = set.name.slice(0, 20);
  if (['grow', 5, 10].includes(set.upto)) s.set.upto = set.upto;
  if ([0, 2, 3, 5].includes(set.nap)) s.set.nap = set.nap;
  if ([0, 2, 5].includes(set.less)) s.set.less = set.less;
  for (const x of ['voice', 'sounds', 'music']) if (typeof set[x] === 'boolean') s.set[x] = set[x];
  if (whole(k.stage, 0, STAGES.length - 1)) s.stage = k.stage;
  s.stage = within(s.stage, s.set.upto);
  const less = k.less && typeof k.less === 'object' ? k.less : {};
  if (whole(less.stage, 0, LESS.length - 1)) s.less.stage = less.stage;
  for (const x of ['run', 'slips']) if (whole(less[x], 0, 1e6)) s.less[x] = less[x];
  s.less.stage = withinLess(s.less.stage, s.set.upto);
  const look = k.look && typeof k.look === 'object' ? k.look : {};
  if (whole(look.stage, 0, LOOK.length - 1)) s.look.stage = look.stage;
  for (const x of ['run', 'slips']) if (whole(look[x], 0, 1e6)) s.look[x] = look[x];
  s.look.stage = withinLook(s.look.stage, s.set.upto);
  s.abc = readAbc(k.abc);
  for (const [key, x] of Object.entries(k.seen || {})) {
    if (isSum(key) && x && whole(x.n, 1, 1e6) && whole(x.ok, 0, x.n)) s.seen[key] = { n: x.n, ok: x.ok, due: !!x.due };
  }
  if (Array.isArray(k.last)) s.last = k.last.filter((x) => typeof x === 'string' && isSum(x)).slice(-3);
  if (Array.isArray(k.own)) s.own = [...new Set(k.own.filter((id) => ['toys', 'wear', 'garden'].includes(shelfOf(id))))];
  const kinds = new Set();
  for (const p of Array.isArray(k.pets) ? k.pets : []) {
    if (!p || !PETS.includes(p.kind) || kinds.has(p.kind)) continue;
    kinds.add(p.kind);
    const wear = {};
    for (const [part, id] of Object.entries(p.wear || {})) if (PART[id] === part && s.own.includes(id)) wear[part] = id;
    s.pets.push({ kind: p.kind, fed: whole(p.fed, 0, 1e6) ? p.fed : 0, wear, muddy: !!p.muddy, wish: typeof p.wish === 'string' && p.wish in SHOP.food ? p.wish : '' });
  }
  if (whole(k.at, 0, s.pets.length - 1)) s.at = k.at;
  if (!s.pets.length && PETS.includes(k.chosen)) { s.chosen = k.chosen; if (whole(k.won, 0, ROUND - 1)) s.won = k.won; }
  for (const [d, n] of Object.entries(k.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(d) && whole(n, 1, 1e5)) s.days[d] = n;
  return s;
}

export const petOf = (s) => s.pets[s.at] || null;
export const friendsOf = (s) => (petOf(s) ? petOf(s).kind : s.chosen);       // who comes along to the sums
export const canBuy = (s, id) => s.coins >= priceOf(id);
export const owns = (s, id) => (shelfOf(id) === 'pets' ? s.pets.some((p) => p.kind === id) : s.own.includes(id));

/** Coins into the bank; it holds twenty. -> how many went in */
export function earn(s, n) { const k = Math.min(n, FULL - s.coins); s.coins += k; return k; }

/** Pays for it and hands it over. -> { shelf, grew } or null when there are too few coins */
export function buy(s, id) {
  if (!canBuy(s, id) || owns(s, id)) return null;
  const shelf = shelfOf(id);
  const pet = petOf(s);
  s.coins -= priceOf(id);
  let grew = false;
  if (shelf === 'food') { const was = sizeOf(pet); pet.fed += 1; pet.wish = ''; grew = sizeOf(pet) > was; } else if (shelf === 'pets') { s.pets.push({ kind: id, fed: 0, wear: {}, muddy: false, wish: '' }); s.at = s.pets.length - 1; } else s.own.push(id);
  if (shelf === 'wear') pet.wear[PART[id]] = id;
  return { shelf, grew };
}
/** Puts something on that is owned already, or takes it off again. -> is it on now? */
export function dress(s, id) {
  const pet = petOf(s);
  const part = PART[id];
  if (pet.wear[part] === id) { delete pet.wear[part]; return false; }
  pet.wear[part] = id;
  return true;
}

const dayOf = (now) => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** One sum is done: for the grown-ups' page. Only the last two weeks are kept. */
export function count(s, now = Date.now()) {
  s.sums += 1;
  const d = dayOf(now);
  s.days[d] = (s.days[d] || 0) + 1;
  for (const old of Object.keys(s.days).sort().slice(0, -14)) delete s.days[old];
}
/** Five sums are done. puddle: was there mud? (A bath every other time is enough.) -> is it time for a nap? */
export function roundDone(s, puddle, now = Date.now()) {
  if (now - s.goAt > REST || now < s.goAt) s.go = 0;         // (or the clock was wrong, and has been put right)
  s.rounds += 1;
  s.go += 1;
  s.goAt = now;
  const pet = petOf(s);
  const sleepy = !!s.set.nap && s.go >= s.set.nap;
  if (pet) {
    if (puddle && s.rounds % 2 && !sleepy) pet.muddy = true;
    if (!pet.wish) pet.wish = Object.keys(SHOP.food)[(s.rounds + pet.fed) % 4];
  }
  if (sleepy) { s.nap = now + REST; s.go = 0; }
  return sleepy;
}
export const asleep = (s, now = Date.now()) => s.nap > now && s.nap - now <= REST;     // (a clock that was set back is no reason to sleep for days)
export function wakeUp(s) { s.nap = 0; s.go = 0; }
/** The first pet is won, not bought. */
export function bringHome(s) { s.pets.push({ kind: s.chosen, fed: 0, wear: {}, muddy: false, wish: 'apple' }); s.at = s.pets.length - 1; s.chosen = ''; s.won = 0; }
