// Puddle Pets: which sum comes next. It starts small, grows by itself, and comes back to what was hard. No page here.

// top: the largest answer. numbers: the numbers stay on the friends when the question comes, so the last one tells how many.
// dots: the answer cards show dots as well. together: one tap moves the whole group, so there is something to work out.
// enough: right at the first try so many times in a row, and it goes on.
export const STAGES = [
  { top: 3, numbers: true, dots: true, together: false, enough: 2 },
  { top: 5, numbers: true, dots: true, together: false, enough: 3 },
  { top: 5, numbers: false, dots: true, together: false, enough: 3 },
  { top: 7, numbers: true, dots: true, together: false, enough: 3 },
  { top: 10, numbers: true, dots: true, together: false, enough: 4 },
  { top: 10, numbers: false, dots: true, together: false, enough: 4 },
  { top: 10, numbers: false, dots: false, together: true, enough: Infinity },
];
// Taking away has levels of its own, and begins with one less. top: as many are there at first. most: so many leave at most.
// numbers: those that are left get their numbers before the question comes. together: one tap, and all that want to leave go.
export const LESS = [
  { top: 3, most: 1, numbers: true, dots: true, together: false, enough: 2 },
  { top: 5, most: 2, numbers: true, dots: true, together: false, enough: 3 },
  { top: 5, most: 4, numbers: false, dots: true, together: false, enough: 3 },
  { top: 7, most: 4, numbers: false, dots: true, together: false, enough: 3 },
  { top: 10, most: 5, numbers: false, dots: true, together: false, enough: 4 },
  { top: 10, most: 9, numbers: false, dots: false, together: true, enough: Infinity },
];
/** What a grown-up chose: 'grow' (by itself), 5 (never more than five) or 10 (sums to ten at once). -> [lowest, highest stage] */
export const LIMITS = { grow: [0, 6], 5: [0, 2], 10: [4, 6] };
export const within = (stage, upto) => { const [low, high] = LIMITS[upto] || LIMITS.grow; return Math.max(low, Math.min(high, stage)); };
const LESS_LIMITS = { grow: [0, 5], 5: [0, 2], 10: [3, 5] };
export const withinLess = (stage, upto) => { const [low, high] = LESS_LIMITS[upto] || LESS_LIMITS.grow; return Math.max(low, Math.min(high, stage)); };
// A quick look: friends are seen for a moment, and then the curtain closes. It trains to see amounts without counting.
// more: two curtains, and the question on which side there are more (gap: by so many at least). Otherwise one, and how many there were.
// time: how long it stays open; 0: until it is answered.
export const LOOK = [
  { more: true, top: 5, gap: 2, time: 0, enough: 2 },
  { more: true, top: 5, gap: 1, time: 2800, enough: 2 },
  { more: false, top: 3, time: 2200, enough: 3 },
  { more: false, top: 5, time: 2200, enough: 4 },
  { more: true, top: 9, gap: 2, time: 2800, enough: 3 },
  { more: false, top: 10, time: 2800, enough: Infinity },
];
const LOOK_LIMITS = { grow: [0, 5], 5: [0, 3], 10: [0, 5] };
export const withinLook = (stage, upto) => { const [low, high] = LOOK_LIMITS[upto] || LOOK_LIMITS.grow; return Math.max(low, Math.min(high, stage)); };
/** '5+2' or '5-2' */
export const keyOf = (a, b, less = false) => `${a}${less ? '-' : '+'}${b}`;
const answerOf = (key) => { const [, a, sign, b] = /^(\d+)([+-])(\d+)$/.exec(key) || [0, 0, '+', 0]; return sign === '+' ? +a + +b : a - b; };
/** All that there are: 45 to add, 45 to take away. */
export const isSum = (key) => { const m = /^(\d{1,2})([+-])([1-9])$/.exec(key); return !!m && +m[1] >= 1 && (m[2] === '+' ? +m[1] + +m[3] <= 10 : +m[1] <= 10 && m[1] - m[3] >= 1); };

/** Which of the five sums of a round are to take away. some: 0 (none), 2 (two of five) or 5 (all). The first one is to add, unless all are not. */
export function mixed(some, rnd = Math.random) {
  const less = Array(5).fill(some >= 5);
  if (some > 0 && some < 5) { const places = [1, 2, 3, 4]; for (let i = 0; i < some; i += 1) less[places.splice(Math.floor(rnd() * places.length), 1)[0]] = true; }
  return less;
}

const pick = (list, weight, rnd) => {
  let left = rnd() * list.reduce((sum, x) => sum + weight(x), 0);
  for (const x of list) { left -= weight(x); if (left <= 0) return x; }
  return list[list.length - 1];
};

/**
 * The next sum. learnt: { stage, seen: { '2+1': { n, ok, due } } }, before: the keys of the last sums, the newest last.
 * -> { a, b, total, choices: three numbers, the smallest first }
 */
export function nextSum(learnt, before = [], rnd = Math.random) {
  const { top } = STAGES[learnt.stage];
  const known = learnt.stage ? Math.max(...STAGES.slice(0, learnt.stage).map((s) => s.top)) : 1;
  const lately = before.slice(-3);
  const answer = answerOf(lately[lately.length - 1] || '');
  let all = [];
  for (let a = 1; a < top; a += 1) for (let b = 1; a + b <= top; b += 1) all.push({ a, b, key: keyOf(a, b) });
  const fresh = all.filter((s) => !lately.includes(s.key) && s.a + s.b !== answer);
  if (fresh.length) all = fresh;
  else if (all.some((s) => s.key !== lately[lately.length - 1])) all = all.filter((s) => s.key !== lately[lately.length - 1]);
  const one = pick(all, (s) => {
    const had = learnt.seen[s.key];
    return (s.a + s.b > known ? 3 : 1)             // mostly what is new at this stage
      * (had && had.due ? 5 : 1)                   // what went wrong comes back
      * (learnt.stage < 3 && s.b > s.a ? 0.5 : 1)  // "two and one" is easier than "one and two"
      * (s.b === 1 && top > 5 ? 0.5 : 1);          // "one more" has been practised by then
  }, rnd);
  const total = one.a + one.b;
  return { a: one.a, b: one.b, total, choices: choicesFor(total, rnd) };
}

/** The next one to take away. learnt: { less: { stage }, seen: { '5-2': … } } -> { a, b, total: what is left, less: true, choices } */
export function nextLess(learnt, before = [], rnd = Math.random) {
  const { stage } = learnt.less;
  const { top, most } = LESS[stage];
  const was = stage ? LESS[stage - 1] : { top: 0, most: 0 };
  const lately = before.slice(-3);
  const answer = answerOf(lately[lately.length - 1] || '');
  let all = [];
  for (let a = 2; a <= top; a += 1) for (let b = 1; b < a && b <= most; b += 1) all.push({ a, b, key: keyOf(a, b, true) });
  for (const rule of [(s) => !lately.includes(s.key) && s.a - s.b !== answer, (s) => !lately.includes(s.key), (s) => s.key !== lately[lately.length - 1]]) { const some = all.filter(rule); if (some.length) { all = some; break; } }
  const one = pick(all, (s) => {
    const had = learnt.seen[s.key];
    return (s.a > was.top || s.b > was.most ? 3 : 1) * (had && had.due ? 5 : 1) * (s.b === 1 && stage > 2 ? 0.5 : 1);
  }, rnd);
  const total = one.a - one.b;
  return { a: one.a, b: one.b, total, less: true, choices: choicesFor(total, rnd) };
}

/** Three numbers next to each other, the answer first, in the middle or last; now and then with a gap. All from 1 to 10. */
export function choicesFor(total, rnd = Math.random) {
  const places = [0, 1, 2].filter((i) => total - i >= 1 && total - i + 2 <= 10);
  const from = total - places[Math.floor(rnd() * places.length)];
  const three = [from, from + 1, from + 2];
  if (rnd() < 0.3 && three[0] !== total && three[0] > 1) three[0] -= 1;
  else if (rnd() < 0.3 && three[2] !== total && three[2] < 10) three[2] += 1;
  return three;
}

/** The next quick look. was: what was asked last time, so that it is not the same again. -> { more, a, b, total, choices } or { a, total, choices } */
export function nextLook(stage, was = null, rnd = Math.random) {
  const { more, top, gap } = LOOK[stage];
  const all = [];
  if (more) { for (let a = 1; a <= top; a += 1) for (let b = 1; b <= top; b += 1) if (Math.abs(a - b) >= gap && Math.max(a, b) > (top > 5 ? 4 : 1)) all.push({ more, a, b, total: Math.max(a, b) }); } else for (let a = stage > 3 ? 4 : 1; a <= top; a += 1) all.push({ more, a, b: 0, total: a });
  const fresh = all.filter((x) => !was || x.a !== was.a || x.b !== was.b);
  const one = fresh[Math.floor(rnd() * fresh.length)];
  return { ...one, choices: more ? [one.a, one.b] : choicesFor(one.total, rnd) };
}
/** After a quick look -> { stage, run, slips } */
export const learnLook = (look, first, upto = 'grow') => (first === null ? { ...look, stage: withinLook(look.stage, upto) } : climb(look, LOOK, true, first, (x) => withinLook(x, upto)));

/** One step on the ladder: up after enough right ones in a row, down after two slips. */
function climb({ stage, run = 0, slips = 0 }, steps, big, first, inside) {
  let to = stage;
  // An old easy sum says little: only those of this stage's size count towards the next one.
  let r = first ? run + (big ? 1 : 0) : 0;
  let s = first ? 0 : slips + 1;
  if (r >= steps[stage].enough) { to += 1; r = 0; s = 0; } else if (s >= 2) { to -= 1; r = 0; s = 0; }
  const ok = inside(to);
  if (ok !== stage) r = 0;
  return { stage: ok, run: r, slips: s };
}
/** After a sum: first is true when it was right at the first try. -> what is new: { stage, run, slips, seen }, or { less, seen } when it was to take away */
export function learn(learnt, { a, b, less = false }, first, upto = 'grow') {
  const key = keyOf(a, b, less);
  const had = learnt.seen[key] || { n: 0, ok: 0 };
  // null: nobody answered until the number had been given away. That is no slip, but it doesn't show that it is known, either
  const seen = { ...learnt.seen, [key]: first === null ? { n: had.n + 1, ok: had.ok, due: !!had.due } : { n: had.n + 1, ok: had.ok + (first ? 1 : 0), due: !first } };
  if (less) {
    const l = learnt.less;
    if (first === null) return { less: { stage: withinLess(l.stage, upto), run: l.run || 0, slips: l.slips || 0 }, seen };
    return { less: climb(l, LESS, a > (l.stage ? LESS[l.stage - 1].top - 2 : 0), first, (x) => withinLess(x, upto)), seen };
  }
  if (first === null) return { stage: within(learnt.stage, upto), run: learnt.run || 0, slips: learnt.slips || 0, seen };
  return { ...climb(learnt, STAGES, a + b > (learnt.stage ? STAGES[learnt.stage - 1].top - 2 : 0), first, (x) => within(x, upto)), seen };
}
