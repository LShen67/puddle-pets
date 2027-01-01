import test from 'node:test';
import assert from 'node:assert/strict';

// audio.js looks at the device as soon as it is loaded
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: '', maxTouchPoints: 0 }, configurable: true });
const { tidy } = await import('../voices.js');

const RATE = 24000;
const noise = (ms, loud) => Array.from({ length: (RATE * ms) / 1000 }, (_, i) => loud * Math.sin(i * 1.7) * Math.cos(i * 0.31));
const word = (ms, loud) => Array.from({ length: (RATE * ms) / 1000 }, (_, i) => loud * Math.sin((i / RATE) * 2 * Math.PI * 220));
const loudness = (x) => Math.sqrt(x.reduce((s, v) => s + (v / 32768) ** 2, 0) / x.length);

test('the silence around it is cut off, and quiet and loud ones come out alike', () => {
  const out = [0.01, 0.1, 0.9].map((loud) => tidy(Float32Array.from([...noise(900, 0.0001), ...word(800, loud), ...noise(1200, 0.0001)]), RATE));
  for (const x of out) { assert.ok(x.length / RATE > 0.8 && x.length / RATE < 1.1, String(x.length / RATE)); assert.ok(loudness(x) > 0.07 && loudness(x) < 0.16, String(loudness(x))); assert.ok(Math.max(...x) < 32000); assert.equal(x[0], 0); }
});
test('a tap on the button is no word, and silence is nothing', () => {
  assert.equal(tidy(Float32Array.from(noise(2000, 0.0002)), RATE), null);
  assert.equal(tidy(Float32Array.from([...noise(1000, 0.00001), ...word(40, 0.5), ...noise(1000, 0.00001)]), RATE), null);
  assert.equal(tidy(new Float32Array(0), RATE), null);
});
test('pauses between the words stay', () => {
  const x = tidy(Float32Array.from([...noise(500, 0.00001), ...word(300, 0.3), ...noise(700, 0.00001), ...word(300, 0.3), ...noise(500, 0.00001)]), RATE);
  assert.ok(x.length / RATE > 1.25 && x.length / RATE < 1.6);
});
