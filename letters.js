// Puddle Pets: letters and their sounds. Which letter comes next, which words go with it, and what is asked. No page here.
// The order is that of "Letters and Sounds" (phase two), which many schools follow: the first four already make words.

export const ORDER = [...'satpinmdgockeurhbfl'];
/** The sound of a letter. c and k are two letters for the same one, so they are never offered together. */
export const soundOf = (c) => (c === 'k' ? 'c' : c);
/** Words with a picture (words.js) that begin with the letter's sound */
export const WORDS = {
  s: ['sun', 'sock', 'soap'], a: ['apple', 'ant'], t: ['tent', 'teddy', 'tap'], p: ['pig', 'pen', 'pan'], i: ['igloo', 'ink'], n: ['nest', 'net', 'nut'], m: ['moon', 'mouse', 'map', 'mug'],
  d: ['dog', 'duck', 'dinosaur'], g: ['guitar', 'gate'], o: ['octopus', 'orange'], c: ['cat', 'cake', 'cup', 'carrot'], k: ['key', 'kite'], e: ['egg', 'elephant'], u: ['umbrella'],
  r: ['rainbow', 'rocket', 'ring'], h: ['hat', 'house', 'hen', 'heart'], b: ['ball', 'bus', 'bed', 'bag', 'bear', 'bug'], f: ['fish', 'fox', 'fan'], l: ['lion', 'leaf', 'log', 'lolly', 'lamb'],
};
export const ALL = ORDER.flatMap((c) => WORDS[c]);
/** Words of three letters that say just what they are written like */
export const SPELL = ['tap', 'pan', 'map', 'pig', 'dog', 'cat', 'pen', 'net', 'sun', 'nut', 'cup', 'mug', 'hen', 'hat', 'bus', 'bed', 'bag', 'bug', 'fan', 'log'];
// Pictures that have two right names: a teddy is a bear, a mug is a cup, an ant is a bug. Never both of them.
const SAME = [['teddy', 'bear'], ['mug', 'cup'], ['ant', 'bug']];
const twins = (a, b) => SAME.some((x) => x.includes(a) && x.includes(b));
// Too much alike for somebody who has just met one of them: to the ear, or to the eye
const NEAR = { a: 'eu', e: 'ai', i: 'e', o: 'u', u: 'ao', m: 'n', n: 'mh', b: 'dp', d: 'bpt', p: 'bd', t: 'd', c: 'g', k: 'g', g: 'c', s: 'f', f: 'st', h: 'n', l: 'i', r: 'n' };
const near = (a, b) => soundOf(a) === soundOf(b) || (NEAR[a] || '').includes(b) || (NEAR[b] || '').includes(a);
const letterOf = (word) => ORDER.find((c) => WORDS[c].includes(word));

export const freshAbc = () => ({ open: 0, seen: {} });          // how many letters have been met; and how it goes with each letter and each word
export const isAbc = (key) => ORDER.includes(key) || SPELL.includes(key);

const some = (list, rnd) => list[Math.floor(rnd() * list.length)];
const mixed = (list, rnd) => { const l = [...list]; for (let i = l.length - 1; i > 0; i -= 1) { const k = Math.floor(rnd() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };
const weighed = (list, weight, rnd) => { let left = rnd() * list.reduce((sum, x) => sum + weight(x), 0); for (const x of list) { left -= weight(x); if (left <= 0) return x; } return list[list.length - 1]; };

/** Is it time for a new letter? The newest one has been answered right: once at the beginning, and as long as nothing ever went wrong; then twice, and more often where there was a slip. */
export function ready({ open, seen }) {
  if (open >= ORDER.length) return false;
  if (!open) return true;
  const x = seen[ORDER[open - 1]] || { n: 0, ok: 0 };
  if (open < 4 && x.n > 3) return true;          // nobody is kept with one and the same letter: with a few more of them it gets easier to hear
  if (ORDER.slice(0, open).filter((c) => seen[c] && seen[c].due).length > 1) return false;
  const never = !ORDER.some((c) => seen[c] && seen[c].n > seen[c].ok);
  return !x.due && x.ok >= (x.n > x.ok ? 3 : open < 4 || never ? 1 : 2);
}

/**
 * What comes next. abc: { open, seen }, before: what this round has had so far, the last one at the end: [{ kind, key }]
 * -> { kind: 'meet' (a new letter), 'first' (which picture begins with it?), 'find' (which letter is it?) or 'spell' (three letters, one word),
 *      key: the letter or the word, letter, choices: the pictures or the letters to choose from }
 */
export function nextAbc(abc, before = [], rnd = Math.random) {
  const last = before[before.length - 1] || {};
  const met = before.filter((x) => x.kind === 'meet').length;
  if (ready(abc) && last.kind !== 'meet' && met < (abc.open < 4 ? 2 : 1)) {
    const letter = ORDER[abc.open];
    return { kind: 'meet', key: letter, letter, choices: mixed(WORDS[letter], rnd).slice(0, 3) };
  }
  const open = ORDER.slice(0, abc.open);
  const had = (key) => abc.seen[key] || { n: 0, ok: 0, due: false };
  const words = SPELL.filter((w) => w !== last.key && [...w].every((c) => open.includes(c) && had(c).ok));
  if (words.length && last.kind !== 'meet' && last.kind !== 'spell' && rnd() < (open.some((c) => had(c).due) ? 0.25 : 0.5)) {          // (a letter that went wrong comes first)
    const key = weighed(words, (w) => (had(w).due ? 5 : had(w).ok ? 1 : 3), rnd);
    // at first the beginning alone tells which it is; later another one begins the same way
    const others = mixed([...new Set([...SPELL, 'sock', 'apple', 'moon', 'fish', 'egg'])].filter((w) => w !== key && !near(w[0], key[0]) && !twins(w, key)), rnd);
    const same = had(key).ok ? SPELL.filter((w) => w !== key && w[0] === key[0]) : [];
    const two = same.length ? [some(same, rnd)] : [];
    for (const w of others) if (two.length < 2 && !two.some((x) => near(x[0], w[0]) || twins(x, w))) two.push(w);
    return { kind: 'spell', key, letter: key[0], choices: mixed([key, ...two], rnd) };
  }
  const newest = open[open.length - 1];
  const all = open.length > 1 ? open.filter((c) => c !== last.letter || last.kind === 'meet') : open;
  const letter = last.kind === 'meet' ? last.letter : weighed(all, (c) => (had(c).due ? 8 : c === newest ? 4 : had(c).ok < 3 ? 2 : 1), rnd);
  // first by ear alone, then by eye
  const kind = !had(letter).ok || last.kind === 'find' || (last.kind !== 'first' && rnd() < 0.5) ? 'first' : 'find';
  const sure = had(letter).ok > 3;
  const fits = (c) => soundOf(c) !== soundOf(letter) && (sure || !near(c, letter));
  if (kind === 'find') {
    let others = mixed(open.filter(fits), rnd);
    if (others.length < 2) others = [...others, ...ORDER.slice(abc.open).filter(fits)];          // (letters it will meet soon)
    const two = [];
    for (const c of others) if (two.length < 2 && !two.some((x) => soundOf(x) === soundOf(c))) two.push(c);
    return { kind, key: letter, letter, choices: mixed([letter, ...two], rnd) };
  }
  // (the same letter twice in a row: then with another picture, if it has one)
  const others = WORDS[letter].filter((w) => !(last.choices || []).includes(w));
  const right = some(others.length && last.kind !== 'meet' ? others : WORDS[letter], rnd);
  const two = [];
  for (const c of mixed(ORDER.filter(fits), rnd)) { const w = some(WORDS[c].filter((x) => ![right, ...two].some((y) => twins(x, y))), rnd); if (w && two.length < 2 && !two.some((x) => soundOf(letterOf(x)) === soundOf(c))) two.push(w); }
  return { kind, key: letter, letter, choices: mixed([right, ...two], rnd) };
}
/** The right one among the choices */
export const answerTo = ({ kind, key, letter, choices }) => (kind === 'first' ? choices.find((w) => soundOf(letterOf(w)) === soundOf(letter)) : key);
/** The sound a picture begins with */
export const beginsWith = (word) => soundOf(letterOf(word));

/** After a game. first: right at the first try? null: it had been shown. -> the new abc */
export function learnAbc(abc, { kind, key }, first) {
  if (kind === 'meet') return { ...abc, open: Math.max(abc.open, ORDER.indexOf(key) + 1) };
  if (first === null) return abc;          // it says nothing about what is known: neither right nor wrong
  const had = abc.seen[key] || { n: 0, ok: 0, due: false };
  return { ...abc, seen: { ...abc.seen, [key]: { n: had.n + 1, ok: had.ok + (first ? 1 : 0), due: !first } } };
}
/** From storage: only what makes sense */
export function readAbc(x) {
  const abc = freshAbc();
  if (!x || typeof x !== 'object') return abc;
  if (Number.isInteger(x.open) && x.open >= 0 && x.open <= ORDER.length) abc.open = x.open;
  const count = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  for (const [key, v] of Object.entries(x.seen && typeof x.seen === 'object' ? x.seen : {})) if (isAbc(key) && v && count(v.n, 1, 1e6) && count(v.ok, 0, v.n)) abc.seen[key] = { n: v.n, ok: v.ok, due: !!v.due };
  return abc;
}
