import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL, answerTo, beginsWith, freshAbc, learnAbc, nextAbc, ORDER, readAbc, ready, soundOf, SPELL, WORDS } from '../letters.js';

const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** So many rounds of five. good: how often the first try is right. -> { abc, tasks, rounds: how many until all letters were met } */
function play(rounds, good, rnd, abc = freshAbc()) {
  const tasks = []; let all = 0;
  for (let r = 0; r < rounds; r += 1) { const had = []; for (let i = 0; i < 5; i += 1) { const t = nextAbc(abc, had, rnd); tasks.push({ ...t, open: abc.open, abc }); had.push(t); abc = learnAbc(abc, t, rnd() < good); } if (!all && abc.open === ORDER.length) all = r + 1; }
  return { abc, tasks, rounds: all };
}

test('every letter has words with a picture, and a word belongs to one letter', () => {
  assert.equal(new Set(ORDER).size, 19);
  assert.equal(new Set(ALL).size, ALL.length);
  const pictures = readFileSync(new URL('../words.js', import.meta.url), 'utf8');
  for (const c of ORDER) for (const w of WORDS[c]) { assert.equal(w[0], c, w); assert.match(pictures, new RegExp(`\\b${w}(:|,| \\})`), `${w} has no picture`); }
  for (const w of SPELL) { assert.equal(w.length, 3); assert.ok(ALL.includes(w), w); assert.ok([...w].every((c) => ORDER.includes(c)), w); }
});

test('it begins with a new letter, and the first four soon make a word', () => {
  for (let s = 1; s < 60; s += 1) {
    const { tasks } = play(4, 1, dice(s * 77));
    assert.deepEqual([tasks[0].kind, tasks[0].key], ['meet', 's']);
    assert.equal(tasks[1].letter, 's');
    assert.ok(tasks.some((t) => t.kind === 'meet' && t.key === 'p'), 'p in the first four rounds');
  }
});

test('always three to choose from, one of them right, and no two with the same sound', () => {
  for (const good of [1, 0.7, 0.3]) for (let s = 1; s < 40; s += 1) {
    for (const t of play(30, good, dice(s * 991)).tasks) {
      if (t.kind === 'meet') { assert.ok(t.choices.length >= 1 && t.choices.every((w) => WORDS[t.key].includes(w))); assert.equal(t.key, ORDER[t.open]); continue; }
      assert.equal(t.choices.length, 3, JSON.stringify(t));
      assert.equal(new Set(t.choices).size, 3);
      assert.ok(t.choices.includes(answerTo(t)), JSON.stringify(t));
      if (t.kind === 'find') assert.equal(new Set(t.choices.map(soundOf)).size, 3, t.choices.join());
      if (t.kind === 'first') { assert.equal(new Set(t.choices.map(beginsWith)).size, 3, t.choices.join()); assert.equal(t.choices.filter((w) => beginsWith(w) === soundOf(t.letter)).length, 1); }
      if (t.kind === 'spell') assert.ok([...t.key].every((c) => ORDER.indexOf(c) < t.open), `${t.key} with ${t.open} letters`);
      assert.ok(ORDER.indexOf(t.letter) < t.open, `${t.letter} has not been met`);
    }
  }
});

test('no two pictures that could have the same name, and not the same picture twice in a row', () => {
  const same = [['teddy', 'bear'], ['mug', 'cup'], ['ant', 'bug']];
  let again = 0; let twice = 0;
  for (const good of [1, 0.2]) for (let s = 1; s < 60; s += 1) {
    const { tasks } = play(40, good, dice(s * 76543));
    for (const [i, t] of tasks.entries()) {
      for (const [a, b] of same) assert.ok(!(t.choices.includes(a) && t.choices.includes(b)), `${t.kind} ${t.choices.join()}`);
      const was = tasks[i - 1];
      if (i % 5 && t.kind === 'first' && was.kind === 'first' && t.letter === was.letter && WORDS[t.letter].length > 1) { again += 1; if (answerTo(t) === answerTo(was)) twice += 1; }
    }
  }
  assert.ok(again > 20, `${again}`); assert.equal(twice, 0);
});

test('a letter is heard before it is looked for, and all kinds of games come', () => {
  const { tasks } = play(60, 0.9, dice(5));
  for (const c of ORDER) { const its = tasks.filter((t) => t.letter === c && (t.kind === 'first' || t.kind === 'find')); if (its.length) assert.equal(its[0].kind, 'first', c); }
  for (const k of ['meet', 'first', 'find', 'spell']) assert.ok(tasks.filter((t) => t.kind === k).length > 8, k);
});

test('who knows them gets on fast, who does not stays with a few', () => {
  const quick = []; const slow = [];
  for (let s = 1; s < 30; s += 1) { quick.push(play(80, 1, dice(s * 13)).rounds); slow.push(play(12, 0.33, dice(s * 13)).abc.open); }
  assert.ok(Math.max(...quick) <= 24 && Math.min(...quick) >= 8 && !quick.includes(0), quick.join());
  assert.ok(slow.reduce((a, b) => a + b) / slow.length < 6, slow.join());
});

test('who finds it hard is not kept with one letter', () => {
  let worst = 0;
  for (let s = 1; s < 80; s += 1) { let row = 0; let was = ''; for (const t of play(20, 0.15, dice(s * 54321)).tasks) { row = t.letter === was ? row + 1 : 1; was = t.letter; worst = Math.max(worst, row); } }
  assert.ok(worst <= 7, `${worst} times the same letter`);
});

test('a letter that went wrong comes back, and holds up the next one', () => {
  let abc = { open: 5, seen: Object.fromEntries([...'satpi'].map((c) => [c, { n: 2, ok: 2, due: false }])) };
  assert.ok(ready(abc));
  abc = learnAbc(abc, { kind: 'find', key: 'i' }, false);
  assert.ok(!ready(abc) && abc.seen.i.due);
  let n = 0; for (let s = 1; s < 200; s += 1) if (nextAbc(abc, [{ kind: 'find', key: 's', letter: 's' }], dice(s * 7654321)).letter === 'i') n += 1;
  assert.ok(n > 60, `${n} of 199`);
  assert.deepEqual(learnAbc(abc, { kind: 'find', key: 'i' }, null), abc, 'shown: no success, and no slip');
  const calm = { open: 5, seen: Object.fromEntries([...'satpi'].map((c) => [c, { n: 1, ok: 1, due: false }])) };
  assert.ok(ready(learnAbc(calm, { kind: 'first', key: 't' }, null)), 'who waits is not held up by it');
});

test('from storage only what makes sense', () => {
  assert.deepEqual(readAbc(null), freshAbc());
  assert.deepEqual(readAbc({ open: 99, seen: { s: { n: 2, ok: 3 }, zz: { n: 1, ok: 1 }, cat: { n: 2, ok: 1, due: 1 } } }), { open: 0, seen: { cat: { n: 2, ok: 1, due: true } } });
});
