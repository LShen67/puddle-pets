// Puddle Pets: letters and their sounds. A letter is met, and pictures come out of it. Then: which picture begins with this
// sound? Which letter makes it? And three letters, tapped one after the other, make a word. Always the sound, never the name of the letter.

import { bounce, fly, make, onTap, popIn, takes } from './stage.js';
import { Game } from './game.js';
import { play, soon } from './audio.js';
import { answerTo, beginsWith, soundOf, WORDS } from './letters.js';
import { ICON } from './props.js';
import { word } from './words.js';

const FLAGS = ['#F2604B', '#FFCB3D', '#3E9BD6', '#62BD68', '#F595A9', '#8A78C9'];
const bunting = () => `<div class="wall"><svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-10 8 Q300 96 600 40 T1210 20" fill="none" stroke="#C98F58" stroke-width="5"/>${Array.from({ length: 17 }, (_, i) => { const x = 20 + i * 72; const t = (x + 10) / 1220; const y = 8 + 66 * Math.sin(Math.min(1, t * 1.9) * Math.PI) * (t < 0.53 ? 1 : 0.2) + 20 * t; return `<path d="M${x} ${y.toFixed(0)} h50 l-25 48 Z" fill="${FLAGS[i % 6]}"/><path d="M${x} ${y.toFixed(0)} h50 l-5 9 h-40 Z" fill="#fff" opacity=".28"/>`; }).join('')}</svg></div><div class="floor"></div>`;
const sound = (c) => `l.${soundOf(c)}`;

export class Letters extends Game {
  /** task: from nextAbc (letters.js) */
  constructor(host, { task, pal, done, home }) {
    super({ cls: `abc.${task.kind}`, back: bunting(), pal, done, home });
    this.task = task;
    const { kind, key, letter } = task;
    this.top = make('div.top');
    this.blocks = (kind === 'spell' ? [...key] : [letter]).map((c, i) => {
      const el = make(`button.block${kind === 'find' ? '.ear' : ''}`, { 'aria-label': kind === 'find' ? 'Hear it again' : c, 'data-l': c }, kind === 'find' ? ICON.sound : `<b>${c}</b>`);
      el.style.setProperty('--i', i);
      return el;
    });
    this.pet = make('div.buddy2', {}, pal.body);
    this.top.append(...this.blocks, this.pet);
    this.field.append(this.top);
    this.enter(host);
  }

  place() {
    const { width: W, height: H } = this.field.getBoundingClientRect();
    if (!W) return;
    const upright = H > W * 0.92;
    const bar = Math.max(58, Math.min(92, Math.min(W, H) * 0.13));
    const h = H - bar;
    const spell = this.task.kind === 'spell';
    this.point(null);
    this.el.classList.toggle('upright', upright);
    this.el.style.setProperty('--bar', `${bar}px`);
    const c = Math.min((W - 24) / 3.3, h * 0.45, 290);
    this.el.style.setProperty('--c', `${c}px`);
    const b = Math.min(h * (upright ? 0.3 : 0.38), spell ? (W - 24) / (upright ? 3.4 : 4.6) : W * 0.42, 270);
    this.el.style.setProperty('--b', `${b}px`);
    // on an upright screen the pet sits below the three letters, as big as the room there allows
    this.el.style.setProperty('--pet', `${spell && upright ? Math.max(0, Math.min(b * 1.4, (h - c * 1.3 - b * 1.1 - Math.min(W, H) * 0.05 - bar * 0.1) / 1.36)) : b * 0.8}px`);
    this.middle = { x: W / 2, y: bar + h * 0.4, w: W, h };
  }

  /** A picture on a card */
  picture(id, delay = 0) {
    const el = make('button.card.pic', { 'aria-label': id, 'data-w': id }, word(id));
    this.cards.append(el);
    if (delay !== null) popIn(el, delay);
    return el;
  }

  /** The sound, and its block moves with it. on: is it still wanted? */
  async sounds(times = 2, on = () => true) {
    const { letter } = this.task;
    for (let i = 0; i < times; i += 1) {
      if (!on()) return false;
      bounce(this.blocks[0]);
      if (!(await this.scene.say(sound(letter)))) return false;
      await this.scene.wait(90);
    }
    return true;
  }

  /** One thing after the other, until something else is asked for: sentences, or whatever returns false when it was broken off */
  async follow(...steps) {
    const mine = this.telling = this.saying = {};
    const on = () => this.telling === mine;
    try {
      for (const step of steps) {
        const ok = typeof step === 'string' ? await this.scene.say(step) : await step(on);
        if (ok === false || !on()) return false;
      }
      return true;
    } finally { if (this.saying === mine) this.saying = null; }
  }

  /** What was tapped is heard. Many quick taps on it: to its end, and then once more, or only bits of it would be heard. And who taps without an end hears the help as well. */
  hear(el, ...steps) {
    this.stray();
    if (this.busy || (this.saying && (this.saying.by === el || this.astray > 2))) { bounce(el); play('tap'); return; }
    this.scene.run(() => { const all = this.follow(...steps); this.saying.by = el; return all; });
  }

  async run() {
    const { task: { kind, key, letter, choices } } = this;
    soon(...[...new Set([...(kind === 'spell' ? key : letter)].map(sound))], ...(kind === 'find' ? choices.map(sound) : choices.map((w) => `w.${w}`)));
    await this.scene.wait(350);
    return this[kind]();
  }

  // ---- a new letter: each tap brings something out of it that begins with its sound ----
  async meet() {
    const { scene, task: { letter, choices }, blocks: [block] } = this;
    const hello = () => this.follow('abc.new', (on) => this.sounds(2, on), 'abc.tap');
    let waiting = false;
    let tapped = null;
    onTap(block, () => { bounce(block); play('pop'); this.touched = Date.now(); this.astray = 0; this.point(null); if (tapped) { const ok = tapped; tapped = null; ok(); } });
    popIn(block);
    this.again = () => { this.touched = Date.now(); scene.run(() => this.follow((on) => this.sounds(2, on), 'abc.tap')); };
    const first = new Promise((ok) => { tapped = ok; });          // who taps at once need not listen to all of it
    scene.run(hello);
    waiting = true;
    this.remind(() => waiting, () => this.again(), () => block);
    for (let i = 0; i < Math.max(2, choices.length); i += 1) {
      await scene.wait(i ? new Promise((ok) => { tapped = ok; }) : first);
      this.telling = null;
      this.busy = true;
      const id = choices[i];
      await this.sounds(1);
      if (id) {
        const el = this.picture(id, null);
        el.style.visibility = 'hidden';
        const r = el.getBoundingClientRect();
        const b = block.getBoundingClientRect();
        el.style.visibility = '';
        onTap(el, () => { bounce(el); this.hear(el, (on) => this.sounds(1, on), `w.${id}`); });
        const from = `translate(${b.left + b.width / 2 - r.left - r.width / 2}px, ${b.top + b.height / 2 - r.top - r.height / 2}px)`;
        play('hop');
        el.animate([{ transform: `${from} scale(.2)` }, { transform: 'translate(0, -18px) scale(1.1)', offset: 0.75 }, { transform: 'none' }], { duration: takes(480) / (window.petsHurry || 1), easing: 'ease-out' });
        await scene.wait(takes(300));
        await scene.say(`w.${id}`);
        await scene.wait(150);
      }
      this.busy = false;
      this.touched = Date.now();
    }
    waiting = false;
    this.busy = true;                      // now it says something itself
    return null;
  }

  /** The pictures come, each with its name: a mug might also be called a cup. */
  async name(ids) {
    this.busy = true;
    const cards = ids.map((id) => ({ el: this.picture(id, null), id, right: id === answerTo(this.task) }));
    for (const c of cards) c.el.classList.add('later');
    for (const c of cards) {
      onTap(c.el, () => { if (!this.asking) { bounce(c.el); play('tap'); } });
      c.el.classList.remove('later');
      popIn(c.el);
      play('pop');
      // put away in the middle of it: the name is said when somebody is there again
      do { while (document.hidden) await this.scene.wait(300); } while (!(await this.scene.say(`w.${c.id}`)) && document.hidden);
      await this.scene.wait(140);
    }
    return cards;
  }

  // ---- which picture begins with this sound? ----
  async first() {
    const { scene, task: { choices }, blocks: [block] } = this;
    popIn(block);
    this.again = null;
    const cards = await this.name(choices);
    this.repeats(block);
    return this.choose(cards, {
      ask: () => scene.run(() => this.follow(this.short() ? 'abc.again' : 'abc.first', (on) => this.sounds(2, on))),
      wrong: (card) => this.slip(card, [`l.${beginsWith(card.id)}`, `w.${card.id}`]),
    });
  }

  /** A tap on it says the sound once more; but not while something is being explained, or when it is solved. */
  repeats(el) { onTap(el, () => this.hear(el, (on) => this.sounds(1, on))); }

  /** Right after an explanation the question is a short one. */
  short() { const was = this.brief; this.brief = false; return was; }

  /** What was tapped is named, so that the two can be compared. */
  async slip(card, ids) {
    await this.scene.wait(200);
    await this.follow(...ids);
    await this.scene.wait(250);
    this.brief = true;
  }

  // ---- which letter makes this sound? ----
  async find() {
    const { scene, task: { choices, letter }, blocks: [ear] } = this;
    popIn(ear);
    const cards = choices.map((c, i) => { const el = make('button.card', { 'aria-label': c, 'data-l': c }, `<b>${c}</b>`); popIn(el, 150 + i * 130); return { el, id: c, right: c === letter }; });
    this.cards.append(...cards.map((c) => c.el));
    for (const c of cards) onTap(c.el, () => { if (!this.asking) { bounce(c.el); play('tap'); } });
    this.repeats(ear);
    await scene.wait(400);
    await scene.silent();          // was the ear tapped at once?
    return this.choose(cards, {
      ask: () => scene.run(() => this.follow(this.short() ? 'abc.again' : 'abc.find', (on) => this.sounds(2, on))),
      wrong: (card) => this.slip(card, [sound(card.id), sound(card.id)]),
    });
  }

  // ---- three letters, one word ----
  async blend(gap = 60, on = () => true) {
    for (const b of this.blocks) {
      if (!on()) return false;
      bounce(b);
      if (!(await this.scene.say(sound(b.dataset.l)))) return false;
      await this.scene.wait(gap);
    }
    return true;
  }

  async spell() {
    const { scene, blocks, task: { choices } } = this;
    blocks.forEach((b, i) => popIn(b, i * 130));
    let next = 0;
    let all;
    const done = new Promise((ok) => { all = ok; });
    // quick fingers: each sound is heard to its end, one after the other, or there would be nothing to put together
    let queue = Promise.resolve();
    const waiting = [];
    const mark = () => blocks.forEach((b, i) => b.classList.toggle('next', i === next));
    for (const [i, b] of blocks.entries()) {
      onTap(b, () => {
        bounce(b);
        if (this.busy) { play('tap'); return; }          // the pictures are being named, or it is solved
        const turn = i === next;          // (in any order they can be heard, but the word is read from left to right)
        if (turn) { next += 1; this.touched = Date.now(); this.astray = 0; this.point(null); b.classList.add('told'); mark(); } else this.stray();
        if (!turn && (waiting.includes(i) || waiting.length > 2 || (this.saying && this.astray > 2))) { play('tap'); return; }
        play('pop');
        this.telling = null;
        waiting.push(i);
        queue = queue.then(async () => { await scene.say(sound(b.dataset.l)); waiting.shift(); if (next >= blocks.length && !waiting.length) all(); });
        scene.run(() => queue);
      });
    }
    await scene.wait(400);
    mark();
    this.again = () => { if (waiting.length) return; this.touched = Date.now(); scene.run(() => this.follow('abc.blocks')); };          // (a sound that was tapped is heard first)
    while (waiting.length) await scene.wait(queue);
    if (!next) this.again();
    this.remind(() => next < blocks.length, () => this.again(), () => blocks[next]);
    await scene.wait(done);
    this.busy = true; this.again = null;
    for (const b of blocks) b.classList.remove('told');
    await scene.wait(200);
    const cards = await this.name(choices);
    return this.choose(cards, {
      ask: () => { const short = this.short(); scene.run(() => this.follow((on) => this.blend(60, on), ...(short ? [] : ['abc.which']))); },
      wrong: (card) => this.slip(card, [`w.${card.id}`]),
    });
  }

  /** Right: the letter and its word together, a tune, and the coin. */
  async cheer(tell) {
    const { scene, task, task: { kind, key, letter }, pet } = this;
    this.again = null; this.telling = null;
    this.home.disabled = true;
    this.palButton.classList.add('glad');
    pet.querySelector('.animal').classList.add('glad');
    const id = kind === 'find' ? WORDS[letter][0] : kind === 'meet' ? task.choices[0] : answerTo(task);
    const fact = make('div.fact.letterfact', { role: 'img', 'aria-label': `${kind === 'spell' ? key : letter}: ${id}` }, `<b class="a">${kind === 'spell' ? key : letter}</b><span>${word(id)}</span>`);
    if (kind === 'spell') { this.top.classList.add('joined'); await this.blend(0); } else if (kind === 'find') { const card = this.right; await scene.wait(fly(card, this.blocks[0], { ms: 420, high: 0.1 })); this.blocks[0].classList.remove('ear'); this.blocks[0].innerHTML = `<b>${letter}</b>`; card.style.visibility = 'hidden'; await this.sounds(1); } else await this.sounds(1);
    for (const b of this.blocks) b.remove();          // the letter, or the word, now stands beside its picture
    this.top.prepend(fact);
    popIn(fact);
    await scene.say(`w.${id}`);
    await scene.wait(150);
    await this.dance(fact, [pet.firstElementChild, ...this.cards.querySelectorAll('.pic')]);
    await this.reward(tell, this.middle);
  }
}
