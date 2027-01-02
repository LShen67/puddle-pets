// Puddle Pets: one sum. A group of friends, then some more, and the question how many there are now. The child does the
// adding with a finger: each friend that is tapped goes in, and is counted aloud. Taking away is told the other way round:
// all are there, some want to leave, and each one that is tapped goes. How many are left?

import { Scene, animate, bounce, burst, confetti, fly, make, mudOnScreen, nobody, onTap, popIn, still, takes, wobble } from './stage.js';
import { cheerLasts, counted, family, lasts, play, say, soon } from './audio.js';
import { animal, ANIMALS } from './animals.js';
import { apple, coin, ICON, star } from './props.js';
import { canopy, flame, GOAL, PLACE, trunk } from './scenes.js';
import { LESS, STAGES } from './sums.js';

const BOOTS = [['#FFC933', '#E29A10'], ['#F2604B', '#C9402F'], ['#3E9BD6', '#2877AE'], ['#62BD68', '#3E9650']];
const some = (list, rnd = Math.random) => list[Math.floor(rnd() * list.length)];
/** The places where sums happen. tall: height of one thing for a width of 1. thing(group 0 or 1, number, kinds) -> its picture */
export const THEMES = {
  puddle: { tall: 1.35, hint: 'tap.friends', word: 'friend', intro: (n) => `puddle${n}`, more: (n) => `more${n}`, thing: (g, i, kinds) => animal(kinds[g], { rain: BOOTS[(i + g * 2) % 4] }), seat: (g, i, kinds) => animal(kinds[g], { rain: BOOTS[(i + g * 2) % 4] }) },
  apples: { tall: 1.08, hint: 'tap.apples', word: 'apple', intro: (n) => `apples${n}`, more: (n) => `green${n}`, thing: (g) => apple(g ? 'green' : 'red'), seat: (g) => apple(g ? 'green' : 'red') },
  bus: { tall: 1.35, hint: 'tap.friends', word: 'friend', intro: (n) => `bus${n}`, more: (n) => `more${n}`, thing: (g, i, kinds) => animal(kinds[g]), seat: (g, i, kinds) => animal(kinds[g], { crop: 'head' }) },
  rocket: { tall: 1, hint: 'tap.stars', word: 'star', intro: (n) => `rocket${n}`, more: (n) => `pink${n}`, thing: (g) => star(g ? 'pink' : 'yellow'), seat: (g) => star(g ? 'pink' : 'yellow') },
};
const SKY = { puddle: 'day', apples: 'day', bus: 'day', rocket: 'space' };

/** How big n things can be in a box, and where each one goes: rows of at most five, standing at the bottom. -> { size, at: [x, y] } */
export function rows(box, n, tall, most, middle = false) {
  let best = { size: 0 };
  for (let c = Math.min(5, n); c >= 1; c -= 1) {          // side by side if possible; a second row only when it makes them much bigger
    const r = Math.ceil(n / c);
    const size = Math.min(most, box.w / (c * 1.06 + 0.06), box.h / (r * tall * 1.04));
    if (size > best.size * 1.12) best = { size, c, r };
  }
  const { size, c, r } = best;
  const high = size * tall * 1.04;
  const top = middle ? box.y + (box.h - high * r) / 2 : box.y + box.h - high * r;
  const at = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / c);
    const here = Math.min(c, n - row * c);
    const step = Math.min(size * (middle ? 1.3 : 1.16), box.w / here);
    return [box.x + box.w / 2 + ((i % c) - (here - 1) / 2) * step, top + high * row + high / 2];
  });
  return { size, at };
}
/** Where everything goes on a screen of this size. */
export function plan(theme, W, H) {
  const short = Math.min(W, H);
  const upright = H > W * 0.92;
  const bar = Math.max(58, Math.min(92, short * 0.13));
  const side = upright ? 0 : Math.max(112, Math.min(230, W * 0.19));
  const foot = upright ? Math.max(112, Math.min(210, H * 0.2)) : 0;
  const area = { x: 0, y: bar, w: W - side, h: H - bar - foot };
  const cards = upright ? { x: 0, y: H - foot, w: W, h: foot } : { x: W - side, y: bar, w: side, h: H - bar };
  const g = GOAL[theme];
  const ratio = upright && g.upright ? g.upright : g.h / g.w;
  const narrow = !upright && area.h < 400;
  let goal;
  let crowds;
  if (theme === 'rocket') {
    const h = Math.min(area.h * 0.97, (area.w * (upright ? 0.42 : 0.34)) * ratio, 760);
    goal = { w: h / ratio, h, x: area.x + (area.w - h / ratio) / 2, y: area.y + (area.h - h) * (upright ? 0.5 : 0.7) };
    const w = goal.x - area.x;
    crowds = [{ x: area.x + 4, y: area.y, w: w - 8, h: area.h }, { x: goal.x + goal.w + 4, y: area.y, w: w - 8, h: area.h }];
  } else if (narrow) {
    const sign = theme === 'bus' ? 0.08 : 0;
    const w = Math.min(area.w * 0.57, (area.h * 0.93) / (ratio + sign));
    goal = { w, h: w * ratio, x: area.x + area.w - w - 6, y: area.y + area.h - w * ratio - (theme === 'bus' ? 4 : 10) };
    crowds = [{ x: area.x + 8, y: area.y, w: goal.x - area.x - 14, h: area.h - 8 }];
  } else {
    const part = { puddle: 0.47, apples: 0.46, bus: 0.56 }[theme];
    const w = Math.min(area.w * (theme === 'apples' ? 0.94 : 0.98), (area.h * part) / ratio, 980);
    goal = { w, h: w * ratio, x: area.x + (area.w - w) / 2, y: area.y + area.h - w * ratio - area.h * 0.015 };
    // the heads of the back row reach out of the puddle, and the sign of the bus over its roof
    const room = goal.y - area.y - { puddle: Math.max(4, w * (0.245 - ratio * 0.36)), apples: 6, bus: w * 0.05 }[theme];
    crowds = [{ x: area.x + 8, y: area.y, w: area.w - 16, h: room }];
  }
  return { W, H, upright, narrow, bar, area, cards, goal, crowds, most: short * (narrow ? 0.34 : upright ? 0.33 : 0.24) };
}

export class Sum {
  /**
   * sum: { a, b, total, choices, less: is it to take away? }, stage: one of STAGES, or of LESS.
   * pal: the pet that comes along, as a picture of its head. done: how many of the five coins there are already.
   */
  constructor(host, { theme, sum, stage, pal, kind, done, first, home }) {
    Object.assign(this, { theme, sum, pal, kind, done, first });
    this.t = THEMES[theme];
    this.help = (sum.less ? LESS : STAGES)[stage];
    this.el = make(`div.scene.sum.${theme}.sky-${SKY[theme]}`);
    this.scene = new Scene(this.el);
    this.el.innerHTML = PLACE[theme]();
    this.field = make('div.field');
    this.goal = make('div.goal', {}, GOAL[theme].draw().replace('<svg ', '<svg preserveAspectRatio="none" '));
    this.count = 0;
    this.seats = [];
    this.items = [];
    const others = ANIMALS.filter((k) => k !== kind);
    const one = some(others);
    this.kinds = [one, some(others.filter((k) => k !== one))];
    if (theme === 'apples') this.field.append(this.trunk = make('div.trunk', {}, trunk()), this.tree = make('div.canopy', {}, canopy()));
    this.field.append(this.goal);
    if (theme === 'rocket') this.goal.append(make('div.pilot', {}, pal.head), make('div.fire', {}, flame()));
    if (theme === 'bus') this.field.prepend(make('div.kerb'));
    if (theme === 'bus') this.goal.append(this.sign = make('b.sign', {}, ''));
    this.cards = make('div.cards');
    this.home = make('button.round.small.home', { 'aria-label': 'Home' }, ICON.home);
    // Small hands touch it by accident, and then the sum would be gone: the first tap only makes it big, the second one leaves.
    onTap(this.home, () => {
      play('tap');
      if (this.home.classList.contains('sure')) { home(); return; }
      this.home.classList.add('sure');
      wobble(this.home);
      this.scene.run(async () => { await this.scene.wait(3000); this.home.classList.remove('sure'); });
    });
    this.slots = make('div.slots', { 'aria-hidden': 'true' }, Array.from({ length: 5 }, (_, i) => make(`i${i < done ? '.got' : ''}`, {}, i < done ? coin() : '')));
    this.palButton = make('button.pal', { 'aria-label': 'Say it again' }, `${pal.head}<span class="again">${ICON.sound}</span>`);
    onTap(this.palButton, () => { bounce(this.palButton); if (this.again) this.again(); });
    this.field.append(this.cards, make('div.bar', {}, [this.home, this.slots, this.palButton]));
    this.el.append(this.field);
    host.append(this.el);
    const fit = () => this.place();
    window.addEventListener('resize', fit);
    this.scene.atEnd(() => { window.removeEventListener('resize', fit); this.el.remove(); });
    this.place();
  }

  place() {
    const r = this.field.getBoundingClientRect();
    if (!r.width) return;
    const p = this.plan = plan(this.theme, r.width, r.height);
    this.point(null);
    const put = (el, b) => { el.style.left = `${b.x}px`; el.style.top = `${b.y}px`; el.style.width = `${b.w}px`; el.style.height = `${b.h}px`; };
    this.el.style.setProperty('--bar', `${p.bar}px`);
    this.el.classList.toggle('upright', p.upright);
    this.el.classList.toggle('narrow', p.narrow);
    this.el.style.setProperty('--kerb', `${p.goal.x - p.W * 0.012}px`);
    put(this.goal, p.goal);
    this.goal.style.fontSize = `${p.goal.w / 10}px`;
    put(this.cards, p.cards);
    this.cards.style.setProperty('--c', `${Math.min(210, p.upright ? Math.min(p.cards.h * 0.86, (p.W - 20) / 3.2) : Math.min(p.cards.w * 0.9, (p.cards.h - 12) / 3.28))}px`);
    if (this.tree) {
      const c = p.crowds[0];
      put(this.tree, { x: c.x - 6, y: c.y - p.bar * 0.55, w: c.w + 12, h: c.h + p.bar * 0.55 });
      put(this.trunk, { x: c.x + c.w / 2 - c.w * 0.1, y: c.y + c.h * 0.75, w: c.w * 0.2, h: Math.max(c.h * 0.5, p.goal.y - c.y - c.h * 0.6) });
    }
    this.arrange();
    this.aside();
    if (this.eater) this.sit();
  }

  /** Where the pet stands when it eats the apples: on a wide screen more to the right, so that the card has its place. */
  eats() {
    const { goal, area, bar, upright } = this.plan;
    const s = Math.min(goal.w * 0.44, area.h * 0.44);
    return { s, x: goal.x + goal.w * (upright ? 0.5 : 0.74) - s / 2, y: Math.max(bar, goal.y - s * 1.08) };
  }

  /** The card with the sum stays clear of what was counted, and of the pet: to the left of it on a wide screen, above it on an upright one. */
  aside() {
    const { fact, theme, plan: p } = this;
    if (!fact) return;
    fact.style.left = ''; fact.style.fontSize = '';
    const size = parseFloat(getComputedStyle(fact).fontSize);
    const { s, x, y } = this.eats();
    if (p.upright) {
      const low = theme === 'apples' ? y + s * 0.2 : theme === 'rocket' ? this.goal.querySelector('.pilot').getBoundingClientRect().top - this.field.getBoundingClientRect().top : Infinity;
      fact.style.fontSize = `${size * Math.max(0.6, Math.min(1, (low - 4 - fact.offsetTop) / fact.offsetHeight))}px`;
    } else if (theme === 'apples' || theme === 'rocket' || (theme === 'bus' && p.narrow)) {          // elsewhere it covers nothing
      const end = theme === 'apples' ? x - s * 0.07 : p.goal.x;            // (the dragon's wings are wide)
      fact.style.fontSize = `${size * Math.min(1, (end - 20) / fact.offsetWidth)}px`;
      fact.style.left = `${end / 2}px`;
    }
  }

  /** The things that wait to be tapped. */
  arrange() {
    const n = this.items.length;
    if (!n) return;
    const { crowds, most } = this.plan;
    const where = [];
    let size = most;
    if (crowds.length === 2) {
      const left = Math.ceil(n / 2);
      const two = [rows(crowds[0], left, 1.14, most, true), rows(crowds[1], Math.max(1, n - left), 1.14, most, true)];
      size = Math.min(two[0].size, two[1].size);
      for (let i = 0; i < n; i += 1) where.push(i % 2 ? two[1].at[(i - 1) / 2] : two[0].at[i / 2]);
    } else {
      const c = crowds[0];
      const leaves = this.theme === 'apples';
      const box = leaves ? { x: c.x + c.w * 0.1, y: c.y + c.h * 0.02, w: c.w * 0.8, h: c.h * 0.84 } : c;
      const r = rows(box, n, this.t.tall, leaves ? most * 0.8 : most, leaves);
      size = r.size; where.push(...r.at);
    }
    this.items.forEach((el, i) => {
      const [x, y] = where[i];
      el.style.width = `${size}px`;
      el.style.height = `${size * this.t.tall}px`;
      el.style.left = `${x - size / 2}px`;
      el.style.top = `${y - (size * this.t.tall) / 2}px`;
    });
  }

  /** A place in the goal, for the next one. */
  seat(group, i) {
    const k = this.seats.length;
    let [x, y] = GOAL[this.theme].slots[k];
    if (this.theme === 'puddle' && (this.sum.less ? this.sum.a : this.sum.total) <= 5) y = 0.62;         // one row: in the middle of the puddle, not at its edge
    const el = make('button.seat.hide', { 'aria-label': `${this.t.word} ${k + 1}`, style: `left:${x * 100}%;top:${y * 100}%;z-index:${k < 5 ? 1 : 2}` }, `<span>${this.t.seat(group, i, this.kinds)}</span>${this.theme === 'puddle' ? '<i class="muck"></i>' : ''}<b class="tag">${k + 1}</b>`);
    onTap(el, () => this.recount(el));
    this.goal.append(el);
    this.seats.push(el);
    return el;
  }

  async gather(group, n) {
    const { scene } = this;
    const waiting = new Set();
    let queue = Promise.resolve();
    let last = Date.now();
    let done;
    const all = new Promise((ok) => { done = ok; });
    let inside = 0;
    const go = async (el, i, quick) => {
      const seat = this.seat(group, i);
      this.count += 1;
      const k = this.count;
      play('hop');
      const landed = fly(el, this.theme === 'bus' ? seat : seat.firstElementChild, { high: this.theme === 'rocket' ? 0.12 : 0.3, ms: 430, turn: this.theme === 'rocket' ? 360 : 0 }).then(() => {
        if (!scene.on) return;
        el.remove();
        this.items = this.items.filter((x) => x !== el);
        seat.classList.remove('hide');
        // the number is seen, heard and played in the same moment: when it lands
        if (!quick) { seat.classList.add('told'); play('count', k, this.theme); say(`n${k}`); }
        if (this.sign) this.sign.textContent = quick ? '' : String(k);
        this.landed(seat);
        inside += 1;
        if (inside === n) done();
      });
      // The next one sets off so that it lands when this number has been said. (Not by the clock alone: a slow device starts the
      // jump late, and then two would land together, and one number would cut off the other.)
      if (quick) { await scene.wait(110); return; }
      await scene.wait(landed);
      await scene.wait(Math.max(0, counted(k) - takes(430)));
    };
    this.items = Array.from({ length: n }, (_, i) => {
      const el = make('button.thing', { 'aria-label': this.t.word, 'data-i': i }, this.t.thing(group, i, this.kinds));
      waiting.add(el);
      onTap(el, () => {
        if (!waiting.has(el)) return;
        last = Date.now();
        this.point(null);
        const now = this.help.together ? [...waiting] : [el];
        for (const x of now) { waiting.delete(x); x.classList.add('going'); }
        play('tap');
        if (!this.help.together) animate(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.1,.86)' }, { transform: 'scale(1)' }], 160);
        for (const x of now) queue = queue.then(() => scene.on && go(x, +x.dataset.i, this.help.together));
        queue.catch(() => {});
      });
      this.field.append(el);
      return el;
    });
    this.arrange();
    this.items.forEach((el, i) => {
      const w = this.plan.W;
      if (this.theme === 'apples' || this.theme === 'rocket' || still()) popIn(el, i * 90);
      else animate(el, [{ transform: `translateX(${group ? w * 0.7 : -w * 0.7}px)` }, { transform: 'translateX(0)' }], 620 + i * 70, { ease: 'out' });
    });
    play({ rocket: 'twinkle', apples: 'rustle' }[this.theme] || 'steps', n);
    // who doesn't tap is helped: first by words, then by a hand
    scene.run(async () => {
      for (let help = 0; waiting.size;) {
        await scene.wait(600);
        const quiet = Date.now() - last;
        if (waiting.size && !nobody() && quiet > (this.first && !group && !help ? 3200 : 6500)) { last = Date.now(); help += 1; this.point([...waiting][0]); say(this.t.hint); }
      }
      this.point(null);
    });
    await scene.wait(all);
    if (!this.help.together) await scene.wait(Math.max(0, counted(this.count) - 380));          // the last number is said to its end
  }

  landed(seat) {
    const r = seat.getBoundingClientRect();
    if (this.theme === 'puddle') { play('splash'); burst(this.scene, { left: r.left, width: r.width, top: r.bottom - r.height * 0.15, height: 10 }, { n: 9, colours: ['#96653F', '#B58256', '#6E4630'], size: r.width * 0.2, far: r.width * 1.3, up: r.width * 1.1 }); }
    else if (this.theme === 'rocket') { play('twinkle'); burst(this.scene, r, { kind: 'star', n: 5, size: r.width * 0.3, far: r.width, up: r.width * 0.7 }); }
    else play('thud');
    bounce(seat.firstElementChild, 340);
  }

  /** A hand that shows what to tap. */
  point(el) {
    if (this.hand) { this.hand.remove(); this.hand = null; }
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    const f = this.field.getBoundingClientRect();
    const s = Math.max(44, Math.min(84, r.width * 0.75));
    this.hand = make('i.hand', { style: `width:${s}px;left:${Math.min(r.left - f.left + r.width * 0.45, f.width - s)}px;top:${Math.min(r.top - f.top + r.height * 0.5, f.height - s * 1.2)}px` }, ICON.hand);
    this.field.append(this.hand);
  }

  /** During the question: each one that is tapped is counted again. */
  recount(el) {
    if (this.letGo) { this.letGo(el); return; }          // not the question yet: this one leaves
    // "Can you find number nine?" It is on a friend as well as on a card, and whoever taps it there has found it.
    if (this.asking && this.finding && el.classList.contains('told')) {
      const n = +el.querySelector('.tag').textContent;
      if (n === this.finding) { this.touched = Date.now(); this.found(el); return; }
      if (this.busy || this.counting) return;            // something is being explained: no numbers in between
      this.touched = Date.now();
      bounce(el.firstElementChild); play('count', n, this.theme);
      // who looks for it on one friend after the other gets help as well, not only who waits
      this.astray += 1;
      const lost = this.astray % 3 === 0;
      this.scene.run(async () => { if (!(await this.scene.say(`n${n}`)) || !lost || this.busy || !this.finding) return; this.again(); this.point(this.right); });
      return;
    }
    if (!this.asking || this.busy || this.counting) { if (!this.busy && !this.counting && this.again) { bounce(el.firstElementChild); play('tap'); } return; }
    let k = this.seats.filter((x) => x.classList.contains('told')).length + 1;
    if (!this.help.numbers && k > this.seats.length) { for (const x of this.seats) x.classList.remove('told'); k = 1; }      // all are counted: once more from the start
    if (el.classList.contains('told')) { bounce(el.firstElementChild); play('tap'); return; }
    el.querySelector('.tag').textContent = k;
    el.classList.add('told');
    bounce(el.firstElementChild);
    play('count', k, this.theme);
    say(`n${k}`);
    this.touched = Date.now();
  }

  /** The app counts them aloud, one after the other; only as long as it is wanted. */
  async countAll(wanted = () => true) {
    for (const s of this.seats) s.classList.remove('told');
    for (const [i, s] of this.seats.entries()) {
      if (!wanted()) return;
      s.querySelector('.tag').textContent = i + 1;
      s.classList.add('told');
      bounce(s.firstElementChild);
      play('count', i + 1, this.theme);
      say(`n${i + 1}`);
      await this.scene.wait(counted(i + 1));
    }
  }

  async ask() {
    const { scene, sum } = this;
    const { total, choices } = sum;
    if (!this.help.numbers) for (const s of this.seats) s.classList.remove('told');
    if (this.sign) this.sign.textContent = '?';       // it counted along, and would tell the answer now
    let misses = 0;
    let told = false;                      // was the number given away before the child had tried?
    let over = false;
    let turn = null;                       // what is being explained; the right card ends it at any time
    this.finding = 0;                      // the number that was asked for by its name
    this.astray = 0;                       // and so many others were tapped
    let solved;
    const right = new Promise((ok) => { solved = ok; });
    const cards = choices.map((n, i) => {
      const dots = Array.from({ length: n > 5 ? 10 : 5 }, (_, k) => (k < n ? '<i></i>' : '<i class="empty"></i>')).join('');
      const el = make('button.card', { 'aria-label': String(n), 'data-n': n }, `<b>${n}</b><span class="dots">${dots}</span>`);
      // (while they are counted after a slip, whoever knows it now need not wait for the end)
      onTap(el, () => { if (!over && !el.classList.contains('no') && (!this.busy || (this.open && n === total))) tapped(el, n); });
      popIn(el, 120 + i * 130);
      return el;
    });
    this.right = cards.find((c) => +c.dataset.n === total);
    this.cards.classList.toggle('dotted', this.help.dots);
    this.cards.append(...cards);
    const find = () => { this.finding = total; this.again = () => say(`find${total}`); this.again(); };
    const tapped = (el, n) => scene.run(async () => {
      const mine = turn = {};
      const on = () => turn === mine;
      this.busy = true;
      this.open = false;
      this.touched = Date.now();
      this.point(null);
      bounce(el);
      if (n === total) {
        over = true;
        play('right');
        el.classList.add('yes');
        for (const c of cards) if (c !== el) c.classList.add('no');
        solved(misses ? false : told ? null : true);
        return;
      }
      misses += 1;
      play('oops');
      el.classList.add('no');
      wobble(el);
      scene.run(async () => { await scene.wait(600); if (on()) this.open = true; });          // (not at once: a whole hand on two cards is no answer)
      await scene.say(`is${n}`);
      if (!on()) return;
      this.cards.classList.add('dotted');
      await scene.wait(150);
      if (!on()) return;
      await scene.say('together');
      await this.countAll(on);
      if (!on()) return;
      if (misses > 1) this.right.classList.add('glow');
      this.busy = false;
      find();
      this.touched = Date.now() + 1500;
    });
    /** Found on a friend: the number flies over to its card, and that is the answer. */
    this.found = (seat) => scene.run(async () => {
      if (over || (this.busy && !this.open)) return;
      turn = {};
      this.busy = true; this.open = false;
      this.point(null);
      const card = this.right;
      const r = seat.querySelector('.tag').getBoundingClientRect();
      const f = this.field.getBoundingClientRect();
      const n = make('b.found', { style: `left:${r.left - f.left}px;top:${r.top - f.top}px;width:${r.width}px;height:${r.height}px;font-size:${r.height * 0.66}px` }, String(total));
      this.field.append(n);
      bounce(seat.firstElementChild);
      play('count', total, this.theme); say(`n${total}`);
      await scene.wait(fly(n, card, { high: 0.25, ms: 620 }));
      n.remove();
      await scene.wait(Math.max(0, counted(total) - takes(620)));          // its name to the end, and then the sum
      tapped(card, total);
    });
    this.asking = true;
    this.touched = Date.now();
    this.again = () => { this.touched = Date.now(); say(sum.less ? `left.${this.t.word}s` : `q.${this.theme}`); };
    this.again();
    // nobody answers: the question again, then they are counted aloud
    scene.run(async () => {
      for (let help = 0; this.asking;) {
        await scene.wait(700);
        if (!this.asking || this.busy || nobody() || Date.now() - this.touched < 8500) continue;
        help += 1;
        this.touched = Date.now();
        if (help === 2) {
          // the cards can be tapped meanwhile: who knows it now is not made to wait
          const free = () => this.asking && !this.busy;
          this.counting = true;
          await scene.say('together');
          if (free()) await this.countAll(free);
          this.counting = false;
          if (!free()) continue;
          told = !misses;
          find();
        } else this.again();
        // asked for by its name, and still nothing: a hand shows where it is
        if (this.finding && help > 2) this.point(this.right);
        for (const c of cards) if (!c.classList.contains('no')) wobble(c);
        this.touched = Date.now() + 1500;
      }
    });
    const first = await scene.wait(right);
    this.asking = false;
    this.finding = 0;
    this.point(null);
    return first;
  }

  /** The whole sum, from the first friend to the coin. -> was it right at the first try? null: yes, but it had been told */
  async run() {
    if (this.sum.less) return this.takeAway();
    const { scene, sum: { a, b, total }, t } = this;
    soon(t.intro(a), t.more(b), `q.${this.theme}`, `f${a}_${b}`, ...Array.from({ length: total }, (_, i) => `n${i + 1}`));
    await scene.wait(350);
    this.again = () => say(t.intro(a));
    this.again();
    await this.gather(0, a);
    await scene.wait(520);
    await scene.silent();          // (where one tap moves them all, the sentence may not be over yet)
    this.again = () => say(t.more(b));
    this.again();
    await this.gather(1, b);
    await scene.wait(620);
    await scene.silent();
    return this.ask();
  }

  // ---- taking away: first so many are there, then some leave, and now? ----
  async takeAway() {
    const { scene, theme, sum: { a, b, total }, t } = this;
    const [first, then] = [`in.${theme}${a}`, `go.${theme}${b}`];
    soon(first, then, `left.${t.word}s`, `t${a}_${b}`, ...Array.from({ length: Math.max(b, total) }, (_, i) => `n${i + 1}`));
    await scene.wait(350);
    for (let i = 0; i < a; i += 1) { const seat = this.seat(0, i); seat.classList.remove('hide'); popIn(seat.firstElementChild, i * 80); }
    if (this.sign) this.sign.textContent = a;
    play(theme === 'rocket' ? 'twinkle' : theme === 'apples' ? 'rustle' : 'steps', a);
    this.again = () => say(first);
    this.again();
    await scene.wait(Math.max(a * 80 + 400, lasts(first) + 250));
    if (theme === 'apples') this.sit();
    this.again = () => say(then);
    this.again();
    await this.leave(b, then);
    await scene.wait(450);
    await scene.silent();
    // at first those that are left get their numbers, so that the last one tells how many
    if (this.help.numbers) {
      for (const [i, s] of this.seats.entries()) { s.querySelector('.tag').textContent = i + 1; s.classList.add('told'); bounce(s.firstElementChild, 300); play('count', i + 1, theme); await scene.wait(300); }
      await scene.wait(250);
    }
    return this.ask();
  }

  /** Each one that is tapped leaves, and is counted aloud, until b are gone. Any of them will do. */
  async leave(b, hint) {
    const { scene } = this;
    const going = new Set();
    let queue = Promise.resolve();
    let last = Date.now();
    let k = 0;
    let gone = 0;
    let done;
    const all = new Promise((ok) => { done = ok; });
    const go = async (seat, quick) => {
      const n = k += 1;
      if (this.sign) this.sign.textContent = '';          // it would not be right any more, and must not tell the answer
      // its number is seen and heard in the same moment, and then it goes
      if (!quick) { seat.querySelector('.tag').textContent = n; seat.classList.add('told'); play('count', n, this.theme); say(`n${n}`); bounce(seat.firstElementChild, 260); await scene.wait(280); }
      this.seats = this.seats.filter((x) => x !== seat);
      this.off(seat, n, quick).then(() => { gone += 1; if (gone === b) done(); });
      await scene.wait(quick ? 110 : Math.max(0, counted(n) - 280));
    };
    this.letGo = (seat) => {
      if (going.has(seat)) return;
      if (going.size >= b) { bounce(seat.firstElementChild); return; }          // enough: this one stays
      last = Date.now();
      this.point(null);
      play('tap');
      const now = this.help.together ? [seat, ...this.seats.filter((x) => x !== seat).reverse()].slice(0, b) : [seat];
      for (const x of now) { going.add(x); queue = queue.then(() => scene.on && go(x, this.help.together)); }
      queue.catch(() => {});
    };
    scene.run(async () => {
      for (let help = 0; going.size < b;) {
        await scene.wait(600);
        const quiet = Date.now() - last;
        if (going.size < b && !nobody() && quiet > (this.first && !help ? lasts(hint) + 2200 : 6500 + (help ? 0 : lasts(hint)))) { last = Date.now(); help += 1; this.point(this.seats.find((x) => !going.has(x))); say(hint); }
      }
      this.point(null);
    });
    await scene.wait(all);
    this.letGo = null;
  }

  /** One of them goes: home over the meadow, off the bus, up into the sky, or into the pet. -> a promise: it is gone */
  off(seat, n, quick) {
    const { theme, field, plan: p, t, kinds } = this;
    const body = seat.firstElementChild;
    const r = body.getBoundingClientRect();
    if (theme === 'apples') {
      const e = this.eater.getBoundingClientRect();
      const z = r.width * 0.34;
      seat.classList.remove('told');
      return fly(body, { left: e.left + e.width / 2 - z / 2, top: e.top + e.height * 0.52, width: z, height: z }, { ms: 520, high: 0.3, turn: 200 }).then(() => { if (!this.scene.on) return; seat.remove(); play('munch'); bounce(this.eater.firstElementChild, 300); });
    }
    const f = field.getBoundingClientRect();
    const w = theme === 'bus' ? Math.min(p.most * 0.62, r.width * 1.25) : r.width;
    const h = w * (theme === 'rocket' ? 1 : t.tall);
    const [x, y] = [r.left - f.left + (r.width - w) / 2, r.top - f.top + (r.height - h) / 2];
    const el = make('div.thing.going.off', { style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px;font-size:${this.goal.style.fontSize}` }, `${theme === 'bus' ? t.thing(0, n, kinds) : body.innerHTML}${quick ? '' : `<b class="tag">${n}</b>`}`);
    if (!quick) el.classList.add('told');
    field.append(el);
    if (theme === 'puddle') { play('splash'); burst(this.scene, { left: r.left, width: r.width, top: r.bottom - r.height * 0.15, height: 10 }, { n: 7, colours: ['#96653F', '#B58256', '#6E4630'], size: r.width * 0.18, far: r.width, up: r.width }); } else play('hop');
    seat.remove();
    if (theme === 'rocket') {          // it stays in the sky, small and far away
      const box = p.crowds[n % p.crowds.length];
      const s = Math.max(16, w * 0.42);
      const to = { left: f.left + box.x + (0.12 + 0.76 * Math.random()) * Math.max(0, box.w - s), top: f.top + box.y + box.h * (0.06 + 0.4 * Math.random()), width: s, height: s };
      const [dx, dy] = [to.left + s / 2 - (r.left + r.width / 2), to.top + s / 2 - (r.top + r.height / 2)];
      play('twinkle');
      return animate(el, [{ transform: 'none' }, { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 46}px) scale(1.15) rotate(130deg)`, offset: 0.4 }, { transform: `translate(${dx}px, ${dy}px) scale(${s / w}) rotate(360deg)` }], 820, { ease: 'out', fill: 'forwards' }).then(() => { el.classList.remove('told'); el.classList.add('far'); });
    }
    // over the meadow, or along the pavement, in hops; to the side where nothing stands in the way
    const side = p.upright && n % 2 === 0 ? 1 : -1;
    const dx = side < 0 ? -(x + w + 20) : p.W - x + 20;
    const dy = p.narrow ? 0 : p.goal.y - h * (theme === 'bus' ? 0.86 : 0.72) - y;
    const at = (q, up) => ({ transform: `translate(${(dx * q).toFixed(1)}px, ${(dy - up * h).toFixed(1)}px)` });
    return animate(el, [{ transform: 'none', easing: 'ease-out' }, { ...at(0.1, 0.5), easing: 'ease-in' }, { ...at(0.22, 0), easing: 'ease-out' }, { ...at(0.35, 0.28), easing: 'ease-in' }, { ...at(0.48, 0), easing: 'ease-out' }, { ...at(0.61, 0.28), easing: 'ease-in' }, { ...at(0.74, 0), easing: 'ease-out' }, { ...at(0.87, 0.28), easing: 'ease-in' }, at(1, 0)], 1250, { ease: 'line', fill: 'forwards' }).then(() => el.remove());
  }

  /** The pet comes, and sits by the box of apples. */
  sit() {
    const { s, x, y } = this.eats();
    const come = !this.eater;
    if (come) { this.eater = make('div.eater', {}, this.pal.body); this.field.insertBefore(this.eater, this.goal); }
    Object.assign(this.eater.style, { width: `${s}px`, left: `${x}px`, top: `${y}px` });
    if (!come) return Promise.resolve();
    play('boing');
    return animate(this.eater, [{ transform: 'translateY(90%) scale(.8)' }, { transform: 'translateY(-6%)', offset: 0.7 }, { transform: 'none' }], 460, { ease: 'out' });
  }

  /** Right! The sum in numbers, a little show, and a coin. */
  async cheer(tellCoin) {
    const { scene, sum: { a, b, total, less } } = this;
    const said = `${less ? 't' : 'f'}${a}_${b}`;
    this.again = null;
    this.home.disabled = true;
    const fact = make('div.fact', { role: 'img', 'aria-label': less ? `${a} take away ${b} leaves ${total}` : `${a} and ${b} makes ${total}` }, `<b class="a">${a}</b><i>${less ? '−' : '+'}</i><b class="b">${b}</b><i>=</i><b class="c">${total}</b>`);
    this.field.append(fact);
    this.fact = fact;
    this.aside();
    // each part of it comes when it is said: "four and three makes seven" (measured in the recordings)
    const spoken = lasts(said);
    [...fact.children].forEach((x, i) => popIn(x, spoken * (less ? [0, 0.13, 0.36, 0.54, 0.67] : [0, 0.15, 0.28, 0.4, 0.55])[i]));
    this.palButton.classList.add('glad');
    bounce(this.palButton);
    const [x, y, z] = [less ? [] : this.seats.slice(0, a), less ? [] : this.seats.slice(a), this.seats];
    say(said);
    const long = Math.max(1700, spoken);
    x.forEach((s) => bounce(s.firstElementChild));
    await scene.wait(long * 0.3);
    y.forEach((s) => bounce(s.firstElementChild));
    await scene.wait(long * (less ? 0.37 : 0.27));
    z.forEach((s) => { s.classList.add('glad'); bounce(s.firstElementChild); });
    if (this.sign) this.sign.textContent = total;
    await scene.wait(long * (less ? 0.33 : 0.43) + 150);
    for (const s of this.seats) s.classList.remove('told');
    // the tune comes when the sentence is over, and everybody dances to it, one after the other
    confetti(scene, 26);
    if (play('cheer', this.done)) {
      const long = cheerLasts(this.done);
      const dance = (...list) => { if (!still()) for (const el of list) bounce(el, 300); };            // with less movement they only listen
      dance(fact);
      for (let at = 0, i = 0; at < long - 500; at += 130, i += 1) { dance(this.seats[i % this.seats.length].firstElementChild); await scene.wait(130); }
      dance(...this.seats.map((s) => s.firstElementChild));
      await scene.wait(450);
    }
    // and sometimes somebody of the family says "Well done!"; after the fifth sum always
    const voice = family(this.done === 4);
    if (voice) { bounce(fact); await scene.say(voice); await scene.wait(150); }
    await this[this.theme]();
    await this.reward(tellCoin);
  }

  /** The coin flies up to its place. */
  async reward(tell) {
    const { scene } = this;
    const slot = this.slots.children[Math.min(4, this.done)];
    const { area, goal } = this.plan;
    const s = Math.min(150, area.w * 0.3, area.h * 0.34);
    const c = make('i.coinfly', { style: `width:${s}px;left:${goal.x + goal.w / 2 - s / 2}px;top:${area.y + area.h / 2 - s / 2}px` }, coin());
    this.field.append(c);
    play('coin', this.done + 1);
    if (tell) say('coin');
    await scene.wait(animate(c, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.15) rotate(8deg)', offset: 0.6 }, { transform: 'scale(1) rotate(0)' }], 420, { ease: 'out' }));
    await scene.wait(tell ? 900 : 220);
    await scene.wait(fly(c, slot, { high: 0.1, ms: 560, turn: 360 }));
    c.remove();
    slot.classList.add('got');
    slot.innerHTML = coin();
    play('clink', this.done);
    bounce(slot);
  }

  // ---- four little shows ----
  async puddle() {
    const { scene } = this;
    say('win.puddle');
    for (let i = 0; i < 3; i += 1) {
      for (const [k, s] of this.seats.entries()) animate(s.firstElementChild, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(0) scale(1.1,.86)', offset: 0.14 }, { transform: `translateY(-${46 + (k % 3) * 12}%) scale(.95,1.06)`, offset: 0.5 }, { transform: 'translateY(0) scale(1.14,.84)', offset: 0.88 }, { transform: 'translateY(0) scale(1)' }], 620, { delay: (k % 4) * 35 });
      await scene.wait(still() ? 300 : 545);
      play('splash');
      for (const s of this.seats.slice(0, 6)) { const r = s.getBoundingClientRect(); burst(scene, { left: r.left, width: r.width, top: r.bottom - 14, height: 10 }, { n: 5, colours: ['#96653F', '#B58256'], size: r.width * 0.22, far: r.width * 1.6, up: r.width * 1.5 }); }
      if (i === 1) mudOnScreen(scene);
      await scene.wait(250);
    }
    await scene.wait(1100);
  }

  async apples() {
    const { scene } = this;
    await scene.wait(this.sit());
    const { eater } = this;
    const yummy = say('win.apples');
    eater.firstElementChild.classList.add('glad');
    const step = Math.max(150, Math.min(330, 2100 / this.seats.length));
    for (const seat of this.seats) {
      const r = eater.getBoundingClientRect();
      const z = seat.getBoundingClientRect().width * 0.3;
      play('munch');
      fly(seat.firstElementChild, { left: r.left + r.width / 2 - z / 2, top: r.top + r.height * 0.52, width: z, height: z }, { ms: step * 1.25, high: 0.25 }).then(() => seat.remove());
      bounce(eater.firstElementChild, step * 0.9);
      await scene.wait(step);
    }
    await scene.wait(500);
    eater.firstElementChild.classList.remove('glad');
    if (Math.random() < 0.6) { await scene.wait(yummy); play('burp'); wobble(eater); await scene.wait(480); await scene.say('win.pardon'); }
    await scene.wait(250);
  }

  async bus() {
    const { scene, plan: p } = this;
    say('win.bus');
    play('beep');
    await scene.wait(animate(this.goal, [{ transform: 'none' }, { transform: 'translateY(-1.5%) rotate(-.6deg)' }, { transform: 'none' }], 260, { times: 3 }));
    this.goal.classList.add('driving');
    play('motor');
    await scene.wait(animate(this.goal, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4%)', offset: 0.18 }, { transform: `translateX(${p.W * 1.15}px)` }], 1900, { ease: 'cubic-bezier(.6,0,.8,.6)', fill: 'forwards' }));
    await scene.wait(200);
  }

  async rocket() {
    const { scene, plan: p } = this;
    const long = lasts('win.rocket');
    say('win.rocket');
    animate(this.goal, [{ transform: 'translate(0,0)' }, { transform: 'translate(-1%,0)' }, { transform: 'translate(1%,-.3%)' }, { transform: 'translate(0,0)' }], 130, { times: Math.round((long * 0.72) / 130) });
    await scene.wait(long * 0.62);
    this.goal.classList.add('driving');
    play('rocket');
    await scene.wait(animate(this.goal, [{ transform: 'translateY(0)' }, { transform: 'translateY(3%)', offset: 0.16 }, { transform: `translateY(-${p.H * 1.35}px)` }], 1750, { ease: 'cubic-bezier(.7,0,.9,.6)', fill: 'forwards' }));
    await scene.wait(250);
  }

  end() { this.scene.end(); }
}
