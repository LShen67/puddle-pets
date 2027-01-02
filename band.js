// Puddle Pets: the band. Every instrument is worked out number by number: no recordings, and nothing of the browser is
// needed here. Each gives the samples of one note, with a little of the room it is played in.

export const RATE = 32000;
const TAU = Math.PI * 2;
/** Steps above middle C -> how often it swings in a second */
export const hertz = (n) => 261.63 * 2 ** (n / 12);

/** Chance that is the same every time: a note sounds alike on every device, and can be tested. */
const dice = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; }; };
const silence = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

/** Parts that each ring and fade for themselves: [times the tone, how loud, seconds until it is almost gone] */
function rings(hz, parts, long, soft = 0.0015) {
  const x = silence(long);
  for (const [times, loud, fade] of parts) {
    const f = hz * times;
    if (f > RATE * 0.45) continue;
    const step = (TAU * f) / RATE;
    const down = Math.exp(-4.6 / (fade * RATE));
    let a = loud;
    for (let i = 0; i < x.length; i += 1) { x[i] += Math.sin(step * i) * a * Math.min(1, i / (soft * RATE)); a *= down; }
  }
  return x;
}
/** Hiss through a filter that lets one colour through. from, to: its middle in hertz */
function hiss(seconds, { from, to = from, wide = 1, loud = 1, soft = 0.002, fade = seconds, seed = 7, low = false }) {
  const x = silence(seconds);
  const rnd = dice(seed);
  let a = 0; let b = 0;
  const down = Math.exp(-4.6 / (fade * RATE));
  let v = loud;
  for (let i = 0; i < x.length; i += 1) {
    const f = 2 * Math.sin((Math.PI * Math.min(RATE / 6.2, from * (to / from) ** (i / x.length))) / RATE);
    b += f * a; const high = rnd() - b - wide * a; a += f * high;            // (a state variable filter)
    x[i] = (low ? b : a) * v * Math.min(1, i / (soft * RATE)); v *= down;
  }
  return x;
}
const add = (x, y, at = 0, loud = 1) => { const from = Math.round(at * RATE); for (let i = 0; i < y.length && i + from < x.length; i += 1) x[i + from] += y[i] * loud; return x; };

/** A small, soft room around it: what comes back from the walls. */
function room(x, wet = 0.16, tail = 0.45) {
  const out = new Float32Array(x.length + Math.round(tail * RATE));
  out.set(x);
  const back = new Float32Array(out.length);
  for (const [ms, keep] of [[29.7, 0.74], [37.1, 0.71], [41.1, 0.69], [43.7, 0.67]]) {
    const d = Math.round((ms * RATE) / 1000);
    const line = new Float32Array(d);
    let dull = 0;
    for (let i = 0, k = 0; i < out.length; i += 1, k = k + 1 === d ? 0 : k + 1) { const y = line[k]; back[i] += y * 0.25; dull += (y - dull) * 0.45; line[k] = (i < x.length ? x[i] : 0) + dull * keep; }
  }
  for (const ms of [5, 1.7]) {
    const d = Math.round((ms * RATE) / 1000);
    const line = new Float32Array(d);
    for (let i = 0, k = 0; i < back.length; i += 1, k = k + 1 === d ? 0 : k + 1) { const y = line[k]; const v = back[i] + y * 0.7; line[k] = v; back[i] = y - v * 0.7; }
  }
  for (let i = 0; i < out.length; i += 1) out[i] += back[i] * wet;
  const end = Math.round(0.08 * RATE);
  for (let i = 0; i < end; i += 1) out[out.length - 1 - i] *= i / end;
  return out;
}
/** As loud as asked at its loudest, so that one instrument is like the other; and its end fades, or it would click. */
function even(x, peak = 0.8) { const end = Math.min(x.length, Math.round(0.02 * RATE)); for (let i = 0; i < end; i += 1) x[x.length - 1 - i] *= i / end; let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); if (top) for (let i = 0; i < x.length; i += 1) x[i] *= peak / top; return x; }

/** A string that is plucked: a little hiss goes round and round, and gets softer and rounder each time. */
function string(hz, long, { bright = 0.5, keep = 0.996, seed = 11 } = {}) {
  const x = silence(long);
  const rnd = dice(seed);
  const d = RATE / hz - 0.5;
  const n = Math.floor(d);
  const part = d - n;
  const line = new Float32Array(n + 1);
  let soft = 0;
  for (let i = 0; i <= n; i += 1) { soft += (rnd() - soft) * bright; line[i] = soft; }
  const where = Math.max(2, Math.round(n * 0.21));                            // plucked near its end: that takes some overtones away
  const pick = line.map((v, i) => v - line[(i + where) % (n + 1)] * 0.8);
  line.set(pick);
  let last = 0;
  for (let i = 0, k = 0; i < x.length; i += 1, k = k === n ? 0 : k + 1) {
    const now = line[k]; const next = line[k === n ? 0 : k + 1];
    const v = now * part + next * (1 - part);
    x[i] = now;
    line[k] = (v * 0.5 + last * 0.5) * keep;
    last = v;
  }
  return x;
}

// ---- the instruments: a tone in hertz -> its samples ----
// The bars of a marimba are cut so that the next tones are four and ten times as high; those of a glockenspiel are not cut at all.
export const PLAYED = {
  marimba: (hz) => { const x = rings(hz, [[1, 1, 0.85], [2, 0.03, 0.3], [4, 0.24, 0.22], [10, 0.07, 0.06]], 0.95); add(x, hiss(0.03, { from: 900, wide: 1.4, loud: 0.25, fade: 0.025 })); return room(x, 0.2); },
  bell: (hz) => { const x = rings(hz, [[1, 1, 1.5], [1.002, 0.35, 1.3], [2.756, 0.34, 0.6], [5.404, 0.15, 0.3], [8.933, 0.05, 0.12]], 1.6, 0.001); return room(x, 0.26, 0.6); },
  uke: (hz) => { const x = string(hz, 1.3, { bright: 0.42, keep: 0.9935 }); add(x, rings(190, [[1, 0.1, 0.1], [2.1, 0.05, 0.08]], 0.16)); return room(x, 0.14); },
  bass: (hz) => { const x = string(hz, 1.1, { bright: 0.16, keep: 0.994, seed: 5 }); add(x, rings(hz, [[1, 0.5, 0.7], [2, 0.14, 0.35]], 1.1, 0.006)); return room(x, 0.08, 0.2); },
};
// ---- what has no tone ----
export const STRUCK = {
  shaker: () => room(hiss(0.09, { from: 7200, to: 5200, wide: 0.9, soft: 0.022, fade: 0.075, seed: 21 }), 0.1, 0.12),
  clap: () => { const x = silence(0.26); [[0, 0.6], [0.011, 0.7], [0.021, 1]].forEach(([at, loud], i) => add(x, hiss(0.1, { from: 1350 + i * 160, wide: 0.62, loud, soft: 0.0008, fade: i === 2 ? 0.1 : 0.012, seed: 31 + i }), at)); return room(x, 0.3, 0.3); },
  // a room full of hands: some three hundred claps in a second, each a little different, all over each other, or it would rattle
  crowd: () => {
    const x = silence(2.4);
    const rnd = dice(77);
    const some = (low, high) => low + (rnd() * 0.5 + 0.5) * (high - low);
    const hands = Array.from({ length: 24 }, (_, i) => hiss(0.06, { from: some(900, 2600), wide: some(0.3, 0.6), soft: 0.0006, fade: some(0.012, 0.03), seed: 1000 + i * 7919 }));
    for (let at = 0; at < 2.3; at += some(0.001, 0.006)) add(x, hands[Math.floor(some(0, 23.99))], at, some(0.25, 1) * Math.min(1, 0.3 + at * 3) * Math.min(1, (2.35 - at) * 0.9) ** 1.4);
    return room(x, 0.5, 0.5);
  },
  kick: () => { const x = silence(0.28); let p = 0; for (let i = 0; i < x.length; i += 1) { const t = i / RATE; p += (TAU * (48 + 95 * Math.exp(-t * 34))) / RATE; x[i] = Math.sin(p) * Math.exp(-t * 15) * Math.min(1, t * 900); } return add(x, hiss(0.02, { from: 1500, wide: 1, loud: 0.12 })); },
  block: () => room(rings(880, [[1, 1, 0.07], [2.3, 0.55, 0.045], [3.9, 0.2, 0.02]], 0.1, 0.0006), 0.24, 0.2),
  snap: () => room(add(rings(1500, [[1, 0.6, 0.03], [1.52, 0.4, 0.03]], 0.06, 0.0004), hiss(0.05, { from: 2100, wide: 0.5, loud: 0.8, fade: 0.03 })), 0.3, 0.25),
  spring: () => { const x = silence(0.62); let p = 0; for (let i = 0; i < x.length; i += 1) { const t = i / RATE; p += (TAU * (170 + 190 * Math.min(1, t * 5) + 70 * Math.sin(TAU * (19 - t * 9) * t) * Math.exp(-t * 3.2))) / RATE; x[i] = (Math.sin(p) + 0.3 * Math.sin(p * 2) + 0.12 * Math.sin(p * 3)) * Math.exp(-t * 6.5) * Math.min(1, t * 300); } return room(x, 0.16, 0.25); },
  drawer: () => { const x = silence(0.5); add(x, hiss(0.14, { from: 420, to: 900, wide: 0.9, soft: 0.05, loud: 0.5, seed: 3 })); add(x, hiss(0.06, { from: 1900, wide: 0.6, loud: 0.8, fade: 0.04, seed: 4 }), 0.13); add(x, rings(2093, [[1, 0.9, 0.34], [2.01, 0.4, 0.25], [2.99, 0.22, 0.16]], 0.36, 0.0008), 0.14); return room(x, 0.2, 0.35); },
  drip: () => { const x = silence(0.1); let p = 0; for (let i = 0; i < x.length; i += 1) { const t = i / RATE; p += (TAU * (620 + 9500 * t)) / RATE; x[i] = Math.sin(p) * Math.exp(-t * 42) * Math.min(1, t * 700); } return room(x, 0.3, 0.3); },
};

/** All that can be played, by name: 'marimba' with a tone, or 'clap' -> samples, all equally loud at their loudest */
export const samples = (name, hz = 0) => even((PLAYED[name] || STRUCK[name])(hz));
