// Puddle Pets: what all the games have in common, whether it is a sum, a quick look or a letter: the bar with the five coins,
// the pet that says everything once more, the way home, the helping hand, the tune after a right answer, and the coin.

import { Scene, animate, bounce, confetti, fly, make, nobody, onTap, still, wobble } from './stage.js';
import { cheerLasts, family, play, say } from './audio.js';
import { coin, ICON } from './props.js';

export class Game {
  /** cls: the looks; back: the place behind; pal: the pet that comes along; done: how many of the five coins there are already */
  constructor({ cls, back, pal, done, home }) {
    Object.assign(this, { pal, done });
    this.el = make(`div.scene.${cls}`, {}, back);
    this.scene = new Scene(this.el);
    this.field = make('div.field');
    this.cards = make('div.cards');
    this.home = make('button.round.small.home', { 'aria-label': 'Home' }, ICON.home);
    // Small hands touch it by accident, and then the game would be gone: the first tap only makes it big, the second one leaves.
    onTap(this.home, () => {
      play('tap');
      if (this.home.classList.contains('sure')) { home(); return; }
      this.home.classList.add('sure');
      wobble(this.home);
      this.scene.run(async () => { await this.scene.wait(3000); this.home.classList.remove('sure'); });
    });
    this.slots = make('div.slots', { 'aria-hidden': 'true' }, Array.from({ length: 5 }, (_, i) => make(`i${i < done ? '.got' : ''}`, {}, i < done ? coin() : '')));
    this.palButton = make('button.pal', { 'aria-label': 'Say it again' }, `${pal.head}<span class="again">${ICON.sound}</span>`);
    // (not while something is being explained: it would be cut off, and the question comes by itself after it)
    onTap(this.palButton, () => { bounce(this.palButton); if (this.again && !this.busy) this.again(); });
  }

  /** Puts it up, once the game has added what belongs to it. */
  enter(host) {
    this.field.append(this.cards, make('div.bar', {}, [this.home, this.slots, this.palButton]));
    this.el.append(this.field);
    host.append(this.el);
    const fit = () => this.place();
    window.addEventListener('resize', fit);
    this.scene.atEnd(() => { window.removeEventListener('resize', fit); this.el.remove(); });
    this.place();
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

  /** Nobody taps: it is said again after a while, and then a hand shows where. open: is it still waiting? -> how often it had to help */
  remind(open, again, show = () => null, { first = 7500, every = 8500 } = {}) {
    this.touched = Date.now();
    this.scene.run(async () => {
      for (let help = 0; open();) {
        await this.scene.wait(600);
        if (document.hidden) { this.touched = Date.now(); continue; }          // nobody sees it: no help, and nothing is given away
        if (!open() || this.busy || nobody() || Date.now() - this.touched < (help ? every : first)) continue;
        help += 1;
        this.touched = Date.now();
        await this.scene.silent();
        if (!open() || this.busy || document.hidden) continue;
        again(help);
        if (show(help)) this.point(show(help));
        this.touched = Date.now() + 1500;
      }
      this.point(null);
    });
  }

  /** Something was tapped that does not lead on. Twice that is as good as anything; then help comes as if nobody had tapped. */
  stray() { this.astray = (this.astray || 0) + 1; if (this.astray < 3) this.touched = Date.now(); }

  /**
   * One of these is the right one. cards: [{ el, right }], ask(): says the question, wrong(card, how many, on): explains; on() tells
   * whether that is still wanted. -> right at the first try? null: it had been shown before the child tried
   */
  async choose(cards, { ask, wrong }) {
    const { scene } = this;
    let misses = 0;
    let shown = false;
    let over = false;
    let turn = null;
    let solved;
    const right = new Promise((ok) => { solved = ok; });
    const goal = cards.find((c) => c.right);
    this.right = goal.el;
    const tapped = (card) => scene.run(async () => {
      const mine = turn = {};
      const on = () => turn === mine && !over;
      this.busy = true; this.open = false; this.touched = Date.now(); this.astray = 0;
      this.point(null);
      bounce(card.el);
      if (card.right) {
        over = true;
        play('right');
        card.el.classList.add('yes');
        for (const c of cards) if (c !== card) c.el.classList.add('no');
        solved(misses ? false : shown ? null : true);
        return;
      }
      misses += 1;
      play('oops');
      card.el.classList.add('no');
      wobble(card.el);
      scene.run(async () => { await scene.wait(600); if (on()) this.open = true; });          // whoever knows it now need not wait for the end
      await wrong(card, misses, on);
      if (!on()) return;
      if (misses > 1) goal.el.classList.add('glow');
      this.busy = false;
      this.again();
      this.touched = Date.now() + 1500;
    });
    for (const card of cards) onTap(card.el, () => { if (!over && this.asking && !card.el.classList.contains('no') && (!this.busy || (this.open && card.right))) tapped(card); });
    this.asking = true;
    this.busy = false;
    this.again = () => { this.touched = Date.now(); ask(); };
    this.again();
    this.remind(() => this.asking, (help) => { this.again(); if (help > 2) { shown = shown || !misses; goal.el.classList.add('glow'); } for (const c of cards) if (!c.el.classList.contains('no')) wobble(c.el); }, (help) => (help > 2 ? goal.el : null));
    const first = await scene.wait(right);
    this.asking = false;
    this.point(null);
    return first;
  }

  /** The tune, and everybody dances to it, one after the other. Sometimes somebody of the family says "Well done!"; after the fifth always */
  async dance(card, others) {
    const { scene } = this;
    confetti(scene, 26);
    if (play('cheer', this.done)) {
      const long = cheerLasts(this.done);
      const dance = (...list) => { if (!still()) for (const el of list) bounce(el, 300); };            // with less movement they only listen
      dance(card);
      if (others.length) for (let at = 0, i = 0; at < long - 500; at += 130, i += 1) { dance(others[i % others.length]); await scene.wait(130); } else await scene.wait(Math.max(0, long - 500));
      dance(...others);
      await scene.wait(450);
    }
    const voice = family(this.done === 4);
    if (voice) { bounce(card); await scene.say(voice); await scene.wait(150); }
  }

  /** The coin flies up to its place. middle: where it appears, in the field */
  async reward(tell, { x, y, w, h }) {
    const { scene } = this;
    const slot = this.slots.children[Math.min(4, this.done)];
    const s = Math.min(150, w * 0.3, h * 0.34);
    const c = make('i.coinfly', { style: `width:${s}px;left:${x - s / 2}px;top:${y - s / 2}px` }, coin());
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

  end() { this.scene.end(); }
}
/** Number cards, as in the sums: with their dots */
export const numberCard = (n) => make('button.card', { 'aria-label': String(n), 'data-n': n }, `<b>${n}</b><span class="dots">${Array.from({ length: n > 5 ? 10 : 5 }, (_, k) => (k < n ? '<i></i>' : '<i class="empty"></i>')).join('')}</span>`);
