// Puddle Pets: a quick look. A little theatre opens its curtain, friends are there for a moment, and it closes. Where were more
// of them? Or: how many? They stand like the dots on a die, or in rows of five, so that they can be seen without counting.

import { animate, bounce, make, onTap, popIn, still } from './stage.js';
import { Game, numberCard } from './game.js';
import { counted, lasts, play, say, soon } from './audio.js';
import { animal, ANIMALS } from './animals.js';
import { plan } from './play.js';
import { PLACE } from './scenes.js';
import { LOOK } from './sums.js';

const DIE = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
const TALL = 1.35;                       // height of a friend for a width of 1
/** Where n friends stand in a box of this size. -> { size, at: [x, y] the middle of each } */
export function spots(n, w, h) {
  if (n <= 5) {
    const size = Math.min(w / 3.2, h / (TALL * 1.95), n === 1 ? h * 0.44 : Infinity);
    const [dx, dy] = [Math.min((w - size) / 2, size * 1.5), (h - size * TALL) / 2];
    return { size, at: DIE[n].map(([x, y]) => [w / 2 + x * dx, h / 2 + y * dy]) };
  }
  const size = Math.min(w / 5.75, h / (TALL * 2.1));
  return { size, at: Array.from({ length: n }, (_, i) => [w / 2 + ((i % 5) - 2) * size * 1.06, h / 2 + (i < 5 ? -0.52 : 0.52) * size * TALL]) };
}

export class Look extends Game {
  /** look: { more, a, b, total, choices }, stage: one of LOOK */
  constructor(host, { look, stage, pal, done, kind, home }) {
    super({ cls: 'look.sky-day', back: PLACE.puddle(), pal, done, home });
    Object.assign(this, { look, time: LOOK[stage].time });
    const friends = ANIMALS.filter((k) => k !== kind).sort(() => Math.random() - 0.5);
    this.boxes = (look.more ? [look.a, look.b] : [look.a]).map((n, i) => {
      const el = make('button.theatre', { 'aria-label': look.more ? `curtain ${i + 1}` : 'curtain', 'data-n': n }, `<div class="inside">${`<i class="friend">${animal(friends[i])}<b class="tag"></b></i>`.repeat(n)}</div><i class="curtain l"></i><i class="curtain r"></i><i class="frill"></i>`);
      popIn(el, 100 + i * 140);
      this.field.append(el);
      return { el, n, right: n === look.total, friends: [...el.querySelectorAll('.friend')] };
    });
    this.enter(host);
  }

  place() {
    const r = this.field.getBoundingClientRect();
    if (!r.width) return;
    const p = this.plan = plan('puddle', r.width, r.height);
    const { more } = this.look;
    this.point(null);
    this.el.style.setProperty('--bar', `${p.bar}px`);
    this.el.classList.toggle('upright', p.upright);
    const area = more ? { x: 0, y: p.bar, w: p.W, h: p.H - p.bar } : p.area;
    const two = more ? 2 : 1;
    const [cw, ch] = p.upright ? [area.w, area.h / two] : [area.w / two, area.h];          // on an upright screen one above the other
    const w = Math.min(cw * 0.9, (ch * 0.86) * 1.3, 620);
    const h = w / 1.3;
    this.middle = { x: area.x + area.w / 2, y: area.y + area.h / 2, w: area.w, h: area.h };
    this.boxes.forEach(({ el, n, friends }, i) => {
      Object.assign(el.style, { width: `${w}px`, height: `${h}px`, left: `${area.x + (p.upright ? 0 : i * cw) + (cw - w) / 2}px`, top: `${area.y + (p.upright ? i * ch : 0) + (ch - h) / 2}px`, fontSize: `${w / 10}px` });
      const { size, at } = spots(n, w * 0.86, h * 0.72);
      friends.forEach((f, k) => Object.assign(f.style, { width: `${size}px`, height: `${size * TALL}px`, left: `${at[k][0] - size / 2}px`, top: `${at[k][1] - (size * TALL) / 2}px` }));
    });
    const c = p.cards;
    Object.assign(this.cards.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
    this.cards.style.setProperty('--c', `${Math.min(210, p.upright ? Math.min(c.h * 0.86, (p.W - 20) / 3.2) : Math.min(c.w * 0.9, (c.h - 12) / 3.28))}px`);
  }

  /** The curtains open, or close. */
  curtain(open) {
    if (this.isOpen === open) return Promise.resolve();
    this.isOpen = open;
    play(open ? 'rustle' : 'hop', 3);
    for (const { el } of this.boxes) el.classList.toggle('open', open);
    return this.scene.wait(still() ? 60 : 420);
  }

  /** Open for a moment: everybody is there, and then they are not. */
  async glance() {
    const mine = this.glancing = {};
    const free = () => this.glancing === mine;
    await this.curtain(true);
    if (!free()) return false;
    for (const b of this.boxes) for (const f of b.friends) bounce(f.firstElementChild, 380);
    if (!this.time) return true;
    await this.scene.wait(this.time);
    if (!free()) return false;
    await this.curtain(false);
    return free();
  }

  async count({ friends }, on) {
    for (const [i, f] of friends.entries()) {
      if (!on()) return;
      f.querySelector('.tag').textContent = i + 1;
      f.classList.add('told');
      bounce(f.firstElementChild);
      play('count', i + 1, 'puddle');
      say(`n${i + 1}`);
      await this.scene.wait(counted(i + 1));
    }
  }

  async run() {
    const { scene, look: { more, a, b, total, choices } } = this;
    const question = more ? 'look.more' : 'look.many';
    soon('look.watch', question, more ? `gt${total}_${Math.min(a, b)}` : `saw${total}`);
    await scene.wait(450);
    const watch = say('look.watch');
    this.again = () => say('look.watch');
    await scene.wait(Math.min(700, lasts('look.watch')));
    this.touched = Date.now();
    await this.glance();
    await scene.wait(watch);
    let cards = this.boxes;
    if (!more) {
      cards = choices.map((n, i) => { const el = numberCard(n); popIn(el, i * 120); return { el, n, right: n === total }; });
      this.cards.classList.add('dotted');
      this.cards.append(...cards.map((c) => c.el));
      onTap(this.boxes[0].el, () => { if (this.asking && !this.busy) this.again(); });          // whoever taps the curtain wants to see them once more
    }
    let asked = false;
    return this.choose(cards, {
      ask: () => {
        if (this.finding) { say(`find${total}`); return; }
        if (!asked || this.isOpen) { asked = true; say(question); return; }
        scene.run(async () => { say('look.again'); await scene.wait(600); if (await this.glance() && this.asking && !this.busy) say(question); });
      },
      wrong: async (card, misses, on) => {
        this.glancing = null;
        if (more) await scene.wait(250); else await scene.say(`is${card.n}`);
        if (!on()) return;
        this.time = 0;                     // from now on they stay
        await this.curtain(true);
        if (!on()) return;
        for (const x of this.boxes) for (const f of x.friends) f.classList.remove('told');
        if (a + b <= 10) {
          await scene.say('together');
          for (const x of this.boxes) { if (!on()) return; await this.count(x, on); }
          if (!on()) return;
        } else await scene.wait(500);
        if (!more) this.finding = true;
      },
    });
  }

  async cheer(tell) {
    const { scene, look: { more, a, b, total } } = this;
    this.again = null; this.glancing = null;
    this.home.disabled = true;
    await this.curtain(true);
    for (const x of this.boxes) { const n = make('b.sum-of', {}, String(x.n)); x.el.append(n); popIn(n); x.el.classList.remove('no'); for (const f of x.friends) f.classList.remove('told'); }
    this.palButton.classList.add('glad');
    const best = this.boxes.find((x) => x.right);
    best.el.classList.add('yes');
    for (const f of best.friends) { f.querySelector('.animal')?.classList.add('glad'); bounce(f.firstElementChild); }
    await scene.say(more ? `gt${total}_${Math.min(a, b)}` : `saw${total}`);
    await this.dance(best.el.querySelector('.sum-of'), best.friends.map((f) => f.firstElementChild));
    if (!still()) animate(best.el, [{ transform: 'none' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'none' }], 500);
    await this.reward(tell, this.middle);
  }
}
