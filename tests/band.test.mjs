import test from 'node:test';
import assert from 'node:assert/strict';
import { hertz, PLAYED, RATE, samples, STRUCK } from '../band.js';
import { LEVEL, SONGS, UNDER } from '../music.js';

/** How strong one tone is in it */
const strength = (x, f) => { let a = 0; let b = 0; for (let i = 0; i < x.length; i += 1) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / x.length); a += x[i] * w * Math.cos((2 * Math.PI * f * i) / RATE); b += x[i] * w * Math.sin((2 * Math.PI * f * i) / RATE); } return a * a + b * b; };

test('every instrument is in tune, to a tenth of a step', () => {
  for (const [name, notes] of [['marimba', [0, 5, 10, 15]], ['bell', [10, 15, 20, 25]], ['uke', [0, 5, 10, 15]], ['bass', [-20, -15, -10]]]) for (const n of notes) {
    const x = samples(name, hertz(n)).subarray(1600, 17600); let best = [0, 0];
    for (let c = -50; c <= 50; c += 2) { const s = strength(x, hertz(n + c / 100)); if (s > best[0]) best = [s, c]; }
    assert.ok(Math.abs(best[1]) <= 10, `${name} ${n}: ${best[1]} hundredths of a step`);
  }
});
test('each is sound, short, equally loud, and ends softly', () => {
  for (const name of [...Object.keys(PLAYED), ...Object.keys(STRUCK)]) {
    const x = samples(name, hertz(0)); assert.ok(x.every(Number.isFinite), name); assert.ok(x.length < RATE * 3, name);
    const top = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0); assert.ok(Math.abs(top - 0.8) < 0.001, name); assert.ok(Math.abs(x[x.length - 1]) < 0.002, name);
  }
});
test('the songs are whole, stay where the instruments sound well, and step back far enough for the voice', () => {
  for (const [name, s] of Object.entries(SONGS)) { assert.equal(s.tune.length, s.chords.length * s.bar, name); assert.ok(s.tune.every((n) => n === null || (Number.isInteger(n) && n >= -5 && n <= 16)), name); assert.ok(s.tune.filter((n) => n !== null).length < s.tune.length * 0.6, `${name} has room to breathe`); }
  assert.ok(LEVEL * UNDER < 0.08);
});
