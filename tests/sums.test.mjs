import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, choicesFor, learn, nextSum, within } from '../sums.js';

// chance that is the same each time
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const start = (stage = 0) => ({ stage, run: 0, slips: 0, seen: {} });
/** A child who is right at the first try with this chance. -> the sums, and the stage after each */
function child(chance, n, rnd, upto = 'grow', from = start()) {
  let learnt = from;
  const before = [];
  const sums = [];
  for (let i = 0; i < n; i += 1) {
    const s = nextSum(learnt, before, rnd);
    before.push(`${s.a}+${s.b}`);
    const first = rnd() < chance;
    learnt = learn(learnt, s, first, upto);
    sums.push({ ...s, first, stage: learnt.stage });
  }
  return sums;
}

test('at every stage: two real groups, an answer within reach, three sensible cards', () => {
  const rnd = dice(3);
  STAGES.forEach((st, stage) => {
    const before = [];
    for (let i = 0; i < 400; i += 1) {
      const s = nextSum(start(stage), before, rnd);
      assert.ok(s.a >= 1 && s.b >= 1 && s.total === s.a + s.b && s.total <= st.top, JSON.stringify(s));
      assert.equal(s.choices.length, 3);
      assert.ok(s.choices.includes(s.total));
      assert.ok(s.choices[0] >= 1 && s.choices[0] < s.choices[1] && s.choices[1] < s.choices[2] && s.choices[2] <= 10, String(s.choices));
      before.push(`${s.a}+${s.b}`);
    }
  });
});

test('never the same sum twice in a row, nor the same answer', () => {
  for (const stage of [0, 1, 4, 6]) {
    const s = child(1, 300, dice(stage + 5), 'grow', start(stage)).map((x) => [`${x.a}+${x.b}`, x.total]);
    for (let i = 1; i < s.length; i += 1) { assert.notEqual(s[i][0], s[i - 1][0]); assert.notEqual(s[i][1], s[i - 1][1]); }
  }
});

test('the answer is not always on the same card', () => {
  const rnd = dice(11);
  for (const total of [3, 5, 8]) {
    const at = [0, 0, 0];
    for (let i = 0; i < 900; i += 1) at[choicesFor(total, rnd).indexOf(total)] += 1;
    for (const n of at) assert.ok(n > 220 && n < 380, `${total}: ${at}`);
  }
});

test('who is always right gets to sums to ten soon; who guesses stays with small ones', () => {
  for (let seed = 1; seed < 30; seed += 1) {
    const good = child(1, 40, dice(seed * 77));
    assert.ok(good.findIndex((x) => x.stage >= 4) <= 16, `seed ${seed}: ${good.findIndex((x) => x.stage >= 4)}`);
    assert.equal(good[39].stage, 6);
    assert.ok(good.slice(0, 3).every((x) => x.total <= 5));
  }
  let sum = 0;
  for (let seed = 1; seed < 60; seed += 1) sum += child(1 / 3, 40, dice(seed * 31))[39].stage;
  assert.ok(sum / 59 < 1.6, `on average stage ${sum / 59}`);
});

test('two slips in a row make it easier, and nothing falls below the first stage', () => {
  let l = { stage: 4, run: 2, slips: 0, seen: {} };
  l = learn(l, { a: 5, b: 4 }, false);
  assert.equal(l.stage, 4);
  l = learn(l, { a: 5, b: 3 }, false);
  assert.equal(l.stage, 3);
  for (let i = 0; i < 20; i += 1) l = learn(l, { a: 1, b: 1 }, false);
  assert.equal(l.stage, 0);
});

test('a number that was given away is no slip, and no success', () => {
  let l = { stage: 2, run: 2, slips: 1, seen: { '2+2': { n: 1, ok: 0, due: true } } };
  for (let i = 0; i < 9; i += 1) l = learn(l, { a: 2, b: i % 2 ? 2 : 1 }, null);
  assert.deepEqual([l.stage, l.run, l.slips], [2, 2, 1]);
  assert.deepEqual(l.seen, { '2+2': { n: 5, ok: 0, due: true }, '2+1': { n: 5, ok: 0, due: false } });
});

test('a sum that went wrong comes back soon', () => {
  const rnd = dice(21);
  let times = 0;
  for (let i = 0; i < 300; i += 1) {
    const l = learn(start(3), { a: 4, b: 3 }, false);
    const before = ['4+3'];
    for (let k = 0; k < 10; k += 1) { const s = nextSum(l, before, rnd); before.push(`${s.a}+${s.b}`); if (k && s.a === 4 && s.b === 3) { times += 1; break; } }
  }
  assert.ok(times > 150, `${times} of 300 within ten sums`);
});

test('a grown-up can hold it at five, or go to ten at once', () => {
  assert.ok(child(1, 80, dice(9), 5).every((x) => x.total <= 5));
  assert.equal(within(6, 5), 2);
  assert.equal(within(0, 10), 4);
  assert.ok(child(0.2, 60, dice(4), 10, start(4)).every((x) => x.stage >= 4));
});

test('in the end all 45 sums to ten are met', () => {
  const met = new Set(child(1, 700, dice(8), 'grow', start(6)).map((x) => `${x.a}+${x.b}`));
  assert.equal(met.size, 45);
});
