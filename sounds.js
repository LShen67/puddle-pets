// Puddle Pets: what sounds when. Notes of the band (band.js), put together to coins, splashes, steps and tunes. All of it is in
// C and keeps to notes that go together, so it fits the music at home, whatever is tapped.

import { hertz, PLAYED, RATE, samples } from './band.js';

let ctx = null;                          // the sound system, and where everything goes
let out = null;
export const use = (context, to) => { ctx = context; out = to; };

// ---- notes: each is worked out once, and played higher or lower for its neighbours ----
const ready = new Map();                 // 'marimba 5' -> samples, later the browser's own kind of them
const EVERY = 5;                         // steps between two that are worked out
const place = (name, n) => (PLAYED[name] ? Math.round(n / EVERY) * EVERY : 0);
function work(name, at) { const key = `${name} ${at}`; if (!ready.has(key)) ready.set(key, samples(name, hertz(at))); return key; }
function buffer(name, at) {
  const key = work(name, at);
  const x = ready.get(key);
  if (!(x instanceof Float32Array)) return x;
  const b = ctx.createBuffer(1, x.length, RATE);
  b.getChannelData(0).set(x);
  b.made = name;                         // (the tests tell it from the voice by this)
  ready.set(key, b);
  return b;
}
const BAND = 0.74;                       // how loud the band is beside the storyteller (measured: see the README)
/** Plays one note. n: steps above middle C; for what has no tone: how much higher than usual */
export function hit(name, n, at, loud = 0.2, to = out) {
  const near = place(name, n);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  s.buffer = buffer(name, near);
  s.playbackRate.value = 2 ** ((n - near) / 12);
  g.gain.value = loud * BAND;
  s.connect(g).connect(to);
  s.start(at);
}
/** Works out in quiet moments what will be needed soon, one after the other, so that no tap has to wait for it. */
const SOON = [...['snap', 'drip', 'kick', 'clap', 'shaker', 'spring', 'block'].map((x) => [x, 0]), ...[0, 5, 10, 15].map((n) => ['marimba', n]), ...[10, 15, 20, 25, 30].map((n) => ['bell', n]), ...[0, 5, 10, 15].map((n) => ['uke', n]), ...[-25, -20, -15, -10].map((n) => ['bass', n]), ['drawer', 0], ['crowd', 0]];
export function warm() { const next = () => { const x = SOON.shift(); if (!x) return; work(...x); setTimeout(next, 90); }; setTimeout(next, 400); }

// ---- what is not a note: slides and hiss ----
const any = (low, high) => low + Math.random() * (high - low);
const one = (...list) => list[Math.floor(Math.random() * list.length)];
function tone(hz, at, long, { type = 'sine', loud = 0.2, to = hz, soft = 0.008, shake = 0 } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, at);
  if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + long);
  if (shake) { const v = ctx.createOscillator(); const d = ctx.createGain(); v.frequency.value = 7; d.gain.value = shake; v.connect(d).connect(o.detune); v.start(at); v.stop(at + long + 0.02); }
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + soft);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + long + 0.02);
}
let hiss = null;
function noise(at, long, { from = 1200, to = from, loud = 0.3, q = 0.8, kind = 'bandpass', soft = 0.006 } = {}) {
  if (!hiss || hiss.sampleRate !== ctx.sampleRate) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = hiss; s.loop = true;
  f.type = kind; f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + long);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + soft);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  s.connect(f).connect(g).connect(out);
  s.start(at, Math.random() * 0.5);
  s.stop(at + long + 0.02);
}

// ---- together ----
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];                 // one step up for each thing counted
const FIVE = [0, 2, 4, 7, 9];                                     // the five notes that always go together
const step = (k) => FIVE[k % 5] + 12 * Math.floor(k / 5);
/** A chord on the ukulele, string after string. */
export const strum = (notes, at, loud = 0.12, apart = 0.022, to = out) => notes.forEach((n, i) => hit('uke', n, at + i * apart, loud * (1 - i * 0.06), to));
const C = [0, 4, 7, 12];
const clap = (at, loud = 0.2) => hit('clap', any(-1.5, 1.5), at, loud);
const applause = (t, loud = 0.3) => hit('crowd', any(-1, 1), t, loud);

// Every place counts with an instrument of its own.
const COUNTS = { puddle: ['marimba', 0, 0.34], apples: ['uke', 0, 0.36], bus: ['bell', 12, 0.2], rocket: ['bell', 24, 0.17] };
function count(t, n, where = 'puddle') {
  const [name, up, loud] = COUNTS[where] || COUNTS.puddle;
  hit(name, SCALE[(n - 1) % 10] + up, t, loud);
  if (n % 5 === 0) { strum(n === 5 ? [0, 4, 7] : C, t + 0.02, 0.13); hit('shaker', 0, t, 0.1); }          // a five is full, and a ten
}

// Each pet has a little tune and an instrument that are its own.
const PETS = {
  dragon: (t) => { [[-12, 0], [-5, 0.13], [0, 0.26]].forEach(([n, d]) => hit('bass', n, t + d, 0.5)); [7, 12].forEach((n, i) => hit('marimba', n, t + 0.4 + i * 0.09, 0.26)); noise(t + 0.5, 0.5, { from: 500, to: 1900, loud: 0.1, soft: 0.1 }); },
  stego: (t) => [[-12, 0], [-8, 0.2], [-5, 0.4], [0, 0.6]].forEach(([n, d], i) => { hit('bass', n, t + d, 0.5); hit('kick', 0, t + d, 0.26); if (i === 3) hit('marimba', 7, t + d, 0.24); }),
  piglet: (t) => [[7, 0], [4, 0.1], [7, 0.2], [12, 0.36]].forEach(([n, d]) => hit('uke', n, t + d, 0.34)),
  puppy: (t) => [0, 0.26].forEach((d) => { hit('snap', 0, t + d, 0.2); hit('marimba', 7, t + d, 0.24); hit('marimba', 12, t + d + 0.07, 0.3); }),
  kitten: (t) => [12, 16, 19, 21, 19].forEach((n, i) => hit('bell', n, t + i * 0.085, 0.13)),
  bunny: (t) => [[12, 0], [19, 0.09], [16, 0.24], [24, 0.33]].forEach(([n, d]) => { hit('bell', n, t + d, 0.14); hit('block', 7, t + d, 0.05); }),
  dino: (t) => [[-5, 0], [-5, 0.14], [0, 0.3], [4, 0.44]].forEach(([n, d]) => { hit('marimba', n, t + d, 0.34); hit('marimba', n - 12, t + d, 0.24); }),
  duckling: (t) => [[12, 0], [12, 0.11], [9, 0.22], [12, 0.38]].forEach(([n, d]) => { hit('marimba', n, t + d, 0.26); hit('drip', 4, t + d, 0.1); }),
};
const giggle = (t) => { const up = any(0.92, 1.12); [0, 1, 2, 3, 4].forEach((i) => tone((820 + (i % 2) * 130 - i * 24) * up, t + i * 0.095, 0.08, { to: (1080 - i * 30) * up, loud: 0.1, type: 'triangle' })); };

// What a toy does when it is tapped
const BEATS = ['k.s.kks.', 'kss.ks.s', 'k.kks.s.'];
const TOYS = {
  drum: (t) => { const b = one(...BEATS); [...b].forEach((x, i) => { if (x === 'k') hit('kick', 3, t + i * 0.115, 0.6); if (x === 's') { hit('snap', -4, t + i * 0.115, 0.3); hit('clap', -3, t + i * 0.115, 0.1); } hit('shaker', 0, t + i * 0.115, 0.07); }); hit('kick', 0, t + 0.92, 0.65); hit('bell', 24, t + 0.92, 0.1); },
  ball: (t) => [[0, 12, 1], [0.55, 9, 0.7], [0.86, 7, 0.5], [1.04, 4, 0.34], [1.15, 2, 0.24]].forEach(([d, n, l], i) => { if (!i) hit('spring', 0, t, 0.24); hit('marimba', n, t + d, 0.32 * l); hit('kick', 5, t + d, 0.3 * l); }),
  pinwheel: (t) => { noise(t, 0.9, { from: 500, to: 2400, loud: 0.1, soft: 0.3 }); for (let i = 0; i < 9; i += 1) hit('bell', 12 + step(i), t + i * 0.055 + i * i * 0.005, 0.1); },
  flowers: (t) => [4, 7, 12].forEach((n, i) => hit('bell', n + 12, t + i * 0.13, 0.15)),
  kite: (t) => { noise(t, 0.7, { from: 400, to: 1500, loud: 0.12, soft: 0.25 }); [0, 4, 7, 9, 12].forEach((n, i) => hit('uke', n, t + 0.08 + i * 0.075, 0.24)); },
  tent: (t) => { strum(C, t, 0.24); strum([0, 5, 9, 12], t + 0.24, 0.2); strum(C, t + 0.48, 0.26); },
  slide: (t) => { tone(1250, t, 0.62, { to: 330, loud: 0.11, soft: 0.04, shake: 35 }); hit('drip', -5, t + 0.64, 0.3); hit('marimba', 0, t + 0.64, 0.2); },
  teddy: (t) => { [[7, 0], [9, 0.14], [7, 0.28], [4, 0.42]].forEach(([n, d]) => hit('uke', n, t + d, 0.28)); hit('bell', 24, t + 0.56, 0.1); },
};

// Well done! A short tune for each of the five sums, the last one the grandest. Steps above middle C, null is a rest.
const BEAT = 0.13;
const TUNES = [
  [0, 4, 7, 12, null, 7, 12],
  [7, 7, 9, 11, 12, null, 16],
  [12, 7, 9, 7, 4, 7, 12],
  [4, 5, 7, null, 7, 9, 11],
  [0, 4, 7, 12, 7, 12, 16, null, 14, 16, 17, 14],
];
/** How long such a tune is, in milliseconds. */
export const cheerLasts = (i) => (TUNES[i % 5].length * BEAT + 0.95) * 1000;
/** The whole band: the marimba has the tune, bells above it, the ukulele and the bass below, and everybody claps. */
function cheer(t, i) {
  const tune = TUNES[i % 5];
  const last = i % 5 === 4;
  tune.forEach((n, k) => {
    const at = t + k * BEAT;
    if (n !== null) { hit('marimba', n, at, 0.26); hit('marimba', n + 12, at, 0.08); if (k % 2 === 0 || last) hit('bell', n + 12, at, 0.075); }
    if (k % 4 === 0) { hit('bass', k % 8 ? -17 : -12, at, 0.34); hit('kick', 0, at, 0.2); }
    if (k % 4 === 2) strum(k % 8 === 2 ? [0, 4, 7] : [-1, 2, 7], at, 0.13, 0.012);
    if (k % 2) clap(at, 0.17);
    hit('shaker', 0, at, k % 2 ? 0.06 : 0.1);
  });
  const end = t + tune.length * BEAT;
  strum([-5, 0, 4, 7, 12], end, 0.13, 0.018);                            // all together
  C.forEach((n) => hit('marimba', n + 12, end, 0.09));
  hit('bass', -12, end, 0.36);
  [0, 2, 3].forEach((k) => { clap(end + k * BEAT, 0.18); hit('kick', 0, end + k * BEAT, 0.2); });
  for (let k = 0; k < (last ? 9 : 5); k += 1) hit('bell', 12 + step(k + (last ? 1 : 3)), end + 0.06 + k * 0.05, 0.07);
  if (last) applause(end + 0.1, 0.26);
}

/** name -> what sounds from the moment t on */
export const FX = {
  cheer, count, giggle, applause,
  pet: (t, kind) => (PETS[kind] || PETS.piglet)(t),
  /** stroked: its tune, or it giggles */
  stroke: (t, kind) => (Math.random() < 0.55 ? FX.pet(t, kind) : giggle(t)),
  toy: (t, id) => (TOYS[id] || TOYS.teddy)(t),
  pop: (t) => { hit('drip', any(-4, 4), t, 0.3); hit('marimba', 12 + one(...FIVE), t + 0.03, 0.14); },
  tap: (t) => hit('snap', any(-3, 2), t, 0.16),
  hop: (t) => { const up = any(0.9, 1.15); tone(260 * up, t, 0.2, { to: 560 * up, loud: 0.12, type: 'triangle' }); },
  steps: (t, n = 3) => { for (let i = 0; i < Math.min(14, 5 + n * 2); i += 1) hit(i % 2 ? 'block' : 'kick', i % 2 ? -7 : 7, t + i * 0.06 + any(0, 0.018), i % 2 ? 0.05 : 0.16); },
  rustle: (t) => [0, 0.07, 0.17, 0.23, 0.33].forEach((d, i) => hit('shaker', any(-4, 1), t + d, 0.16 - i * 0.02)),
  splash: (t) => { const up = any(0.85, 1.2); noise(t, 0.34, { from: 900 * up, to: 2600 * up, loud: 0.27, q: 0.6 }); noise(t + 0.03, 0.22, { from: 380, to: 160, loud: 0.42, q: 0.7, kind: 'lowpass' }); hit('kick', 2, t, 0.34); [0.1, 0.19, 0.26, 0.36].forEach((d) => hit('drip', any(-6, 7), t + d + any(0, 0.04), any(0.06, 0.16))); },
  thud: (t) => { hit('kick', 4, t, 0.5); hit('block', -5, t, 0.08); },
  /** k: the how many-th one. They climb, so that one hears it growing */
  coin: (t, k = 3) => { hit('bell', 12 + step(k - 1), t, 0.17); hit('bell', 19 + step(k - 1), t + 0.065, 0.19); },
  clink: (t, k = 0) => { hit('bell', 31 + (k % 3), t, 0.1); hit('snap', 6, t, 0.1); hit('bell', 24, t + 0.03, 0.06); },
  till: (t) => { hit('drawer', 0, t, 0.5); strum(C, t + 0.2, 0.16); },
  right: (t) => { C.forEach((n, i) => { hit('marimba', n, t + i * 0.08, 0.3); hit('bell', n + 12, t + i * 0.08, 0.07); }); strum(C, t + 0.32, 0.15); hit('bell', 24, t + 0.4, 0.13); hit('bell', 28, t + 0.47, 0.1); },
  hooray: (t) => { [[0, 0], [4, 0.1], [7, 0.2], [12, 0.34], [7, 0.48], [12, 0.6], [16, 0.72]].forEach(([n, d]) => { hit('marimba', n, t + d, 0.28); hit('bell', n + 12, t + d, 0.07); }); strum([-5, 0, 4, 7, 12], t + 0.72, 0.17); hit('bass', -12, t, 0.4); hit('bass', -12, t + 0.72, 0.45); applause(t + 0.5, 0.24); },
  oops: (t) => { hit('marimba', 4, t, 0.24); hit('marimba', 0, t + 0.17, 0.26); hit('drip', -7, t + 0.17, 0.12); },
  munch: (t) => { const up = any(0.85, 1.2); noise(t, 0.09, { from: 1500 * up, to: 700, loud: 0.34, q: 1.2 }); noise(t + 0.13, 0.08, { from: 1100 * up, to: 600, loud: 0.26, q: 1.2 }); hit('snap', any(-6, 0), t, 0.1); },
  burp: (t) => { tone(118, t, 0.34, { type: 'sawtooth', to: 72, loud: 0.16, soft: 0.03 }); tone(61, t, 0.34, { type: 'square', to: 44, loud: 0.08 }); },
  beep: (t) => [0, 0.26].forEach((d) => { tone(392, t + d, 0.18, { type: 'square', loud: 0.06 }); tone(494, t + d, 0.18, { type: 'square', loud: 0.06 }); tone(196, t + d, 0.18, { type: 'triangle', loud: 0.1 }); }),
  motor: (t) => { let at = 0; for (let i = 0; at < 1.5; i += 1) { noise(t + at, 0.07, { from: 170 + i * 9, loud: 0.34, q: 1.4, kind: 'lowpass' }); if (i % 2 === 0) hit('kick', i * 0.4, t + at, 0.16); at += Math.max(0.05, 0.11 - i * 0.003); } },
  rocket: (t) => { noise(t, 2.4, { from: 260, to: 1500, loud: 0.5, q: 0.5, kind: 'lowpass', soft: 0.25 }); tone(70, t, 2.2, { type: 'sawtooth', to: 220, loud: 0.1, soft: 0.3 }); for (let i = 0; i < 12; i += 1) hit('bell', 12 + step(i), t + 0.35 + i * 0.13 - i * i * 0.003, 0.09); },
  twinkle: (t) => { const from = one(0, 1, 2); for (let i = 0; i < 5; i += 1) hit('bell', 12 + step(i + from), t + i * 0.055, 0.1); },
  bubble: (t) => hit('drip', any(-5, 9), t, 0.28),
  boing: (t) => hit('spring', any(-2, 3), t, 0.3),
  whoosh: (t) => noise(t, 0.4, { from: 500, to: 2400, loud: 0.13, soft: 0.14 }),
  night: (t) => [12, 9, 7, 4, 0].forEach((n, i) => hit('bell', n + 12, t + i * 0.36, 0.11)),
};
