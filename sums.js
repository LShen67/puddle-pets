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
/** What a grown-up chose: 'grow' (by itself), 5 (never more than five) or 10 (sums to ten at once). -> [lowest, highest stage] */
export const LIMITS = { grow: [0, 6], 5: [0, 2], 10: [4, 6] };
export const within = (stage, upto) => { const [low, high] = LIMITS[upto] || LIMITS.grow; return Math.max(low, Math.min(high, stage)); };
export const keyOf = (a, b) => `${a}+${b}`;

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
  const [x, y] = (lately[lately.length - 1] || '0+0').split('+').map(Number);
  let all = [];
  for (let a = 1; a < top; a += 1) for (let b = 1; a + b <= top; b += 1) all.push({ a, b, key: keyOf(a, b) });
  const fresh = all.filter((s) => !lately.includes(s.key) && s.a + s.b !== x + y);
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

/** Three numbers next to each other, the answer first, in the middle or last; now and then with a gap. All from 1 to 10. */
export function choicesFor(total, rnd = Math.random) {
  const places = [0, 1, 2].filter((i) => total - i >= 1 && total - i + 2 <= 10);
  const from = total - places[Math.floor(rnd() * places.length)];
  const three = [from, from + 1, from + 2];
  if (rnd() < 0.3 && three[0] !== total && three[0] > 1) three[0] -= 1;
  else if (rnd() < 0.3 && three[2] !== total && three[2] < 10) three[2] += 1;
  return three;
}

/** After a sum: first is true when it was right at the first try. -> the new { stage, run, slips, seen } */
export function learn(learnt, { a, b }, first, upto = 'grow') {
  const seen = { ...learnt.seen };
  const had = seen[keyOf(a, b)] || { n: 0, ok: 0 };
  // null: nobody answered until the number had been given away. That is no slip, but it doesn't show that it is known, either
  if (first === null) { seen[keyOf(a, b)] = { n: had.n + 1, ok: had.ok, due: !!had.due }; return { stage: within(learnt.stage, upto), run: learnt.run || 0, slips: learnt.slips || 0, seen }; }
  seen[keyOf(a, b)] = { n: had.n + 1, ok: had.ok + (first ? 1 : 0), due: !first };
  let { stage } = learnt;
  // An old easy sum says little: only those of this stage's size count towards the next one.
  const big = a + b > (stage ? STAGES[stage - 1].top - 2 : 0);
  let run = first ? (learnt.run || 0) + (big ? 1 : 0) : 0;
  let slips = first ? 0 : (learnt.slips || 0) + 1;
  if (run >= STAGES[stage].enough) { stage += 1; run = 0; slips = 0; } else if (slips >= 2) { stage -= 1; run = 0; slips = 0; }
  const ok = within(stage, upto);
  if (ok !== learnt.stage) run = 0;
  return { stage: ok, run, slips, seen };
}
