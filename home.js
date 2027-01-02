// Puddle Pets: everything around the sums. Choosing a pet, its home, the bath, the shop, paying with coins, and bedtime.

import { Scene, animate, bounce, burst, confetti, fly, make, nobody, onTap, popIn, still, takes, wobble } from './stage.js';
import { counted, load, play, recorded, say, soon } from './audio.js';
import { animal, TOP } from './animals.js';
import { bank, basket, butterfly, coin, heart, ICON, picture, piggy, soap, splash, standing } from './props.js';
import { cover, GOAL, home as homePlace } from './scenes.js';
import { asleep, buy, canBuy, dress, FULL, owns, PART, petOf, PETS, priceOf, ROUND, SHELVES, SHOP, sizeOf } from './state.js';

const some = (...list) => list[Math.floor(Math.random() * list.length)];
export const petPicture = (pet, more = {}) => animal(pet.kind, { wear: pet.wear || {}, ...more });
const evening = () => { const h = new Date().getHours(); return h >= 19 || h < 6; };
const coins = (n) => `<span class="price p${n}" aria-hidden="true">${`<i>${coin()}</i>`.repeat(n)}</span>`;

/** A pet looks at a place on the screen (or straight ahead again). */
function look(pet, x, y) {
  const svg = pet && pet.querySelector('.animal');
  if (!svg) return;
  const r = svg.getBoundingClientRect();
  const dx = x === undefined ? 0 : x - r.left - r.width / 2;
  const dy = x === undefined ? 0 : y - r.top - r.height * 0.45;
  const far = Math.max(r.width * 0.8, Math.hypot(dx, dy));
  svg.style.setProperty('--gx', `${((dx / far) * 3.4).toFixed(2)}px`);
  svg.style.setProperty('--gy', `${((dy / far) * 3).toFixed(2)}px`);
}

/** What all these screens have: a place behind, a field in front that stays clear of the camera and the corners. */
class Screen {
  constructor(host, cls, back = '') {
    this.el = make(`div.scene.${cls}`, {}, back);
    this.field = make('div.field');
    this.el.append(this.field);
    this.scene = new Scene(this.el);
    host.append(this.el);
    const fit = () => this.place();
    window.addEventListener('resize', fit);
    this.scene.atEnd(() => { window.removeEventListener('resize', fit); this.el.remove(); });
    this.again = null;
  }

  place() {
    const r = this.field.getBoundingClientRect();
    // a hundredth of the height there really is: in a browser's tab the bars take some of it away, and "vh" doesn't know
    this.el.style.setProperty('--high1', `${(r.height / 100).toFixed(3)}px`);
    this.el.classList.toggle('upright', r.height > r.width * 0.92);
    this.el.classList.toggle('flat', r.height < 430);
    this.point(null);
  }

  /** Drawn anew because of the other device, and nobody has touched this one for a while: then it does not begin to talk. */
  get hushed() { return !!this.calm && nobody(); }

  /** Says something now, and once more when nothing happens for a while. */
  tell(id, { every = 11000, show = null } = {}) {
    if (this.hushed) return;
    this.again = () => { this.touched = Date.now(); say(id); };
    this.again();
    const mine = this.telling = {};
    this.scene.run(async () => {
      for (let n = 0; n < 3; n += 1) {
        do await this.scene.wait(600); while (this.telling === mine && Date.now() - this.touched < every);
        if (this.telling !== mine) return;
        this.again();
        if (show) this.point(show());
      }
    });
  }

  quiet() { this.telling = null; this.point(null); }

  point(el) {
    if (this.hand) { this.hand.remove(); this.hand = null; }
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    const f = this.field.getBoundingClientRect();
    const s = Math.max(44, Math.min(84, r.width * 0.6));
    this.hand = make('i.hand', { style: `width:${s}px;left:${Math.min(r.left - f.left + r.width * 0.5, f.width - s)}px;top:${Math.min(r.top - f.top + r.height * 0.55, f.height - s * 1.2)}px` }, ICON.hand);
    this.field.append(this.hand);
  }

  end() { this.scene.end(); }
}

// ---- the cover ----
export class Title extends Screen {
  constructor(host, app) {
    super(host, 'title.sky-day', cover());
    const { state } = app;
    const word = (text, from) => `<span>${[...text].map((c, i) => `<b style="--i:${i + from}">${c}</b>`).join('')}</span>`;
    const who = petOf(state) ? petOf(state).kind : state.chosen;
    const three = [who || 'piglet', ...['frog', 'duckling', 'lamb', 'puppy'].filter((k) => k !== who)].slice(0, 3);
    this.field.append(
      make('h1', { 'aria-label': 'Games for Leo' }, `${word('Games', 0)} <span class="line">${word('for', 5)}${word('Leo', 8)}</span>`),
      make('div.cover', {}, `${GOAL.puddle.draw()}<div class="trio">${three.map((k, i) => `<div style="--i:${i}">${animal(k, { rain: [['#FFC933', '#E29A10'], ['#F2604B', '#C9402F'], ['#3E9BD6', '#2877AE']][i], cls: i === 1 ? '' : 'glad' })}</div>`).join('')}</div>`),
    );
    if (!state.rounds && !state.set.name && !state.chosen && !state.pets.length) {
      const box = make('label.ask', {}, '<span>For a grown-up: who is playing?</span>');
      const input = make('input', { type: 'text', maxlength: 20, placeholder: 'First name, if you like', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
      input.addEventListener('input', () => { state.set.name = input.value.trim(); app.save(); });
      input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') input.blur(); });
      box.append(input, make('small', {}, 'It stays on this device.'));
      this.field.append(box);
      this.el.classList.add('early');
    }
    const go = make('button.round.go.big', { 'aria-label': 'Play' }, ICON.play);
    for (const d of this.field.querySelectorAll('.trio > div')) onTap(d, () => { play('hop'); bounce(d.firstElementChild); });
    // Here it is the letting go that counts, not the touch: only then may a page sound, and this tap has to wake the sound.
    const start = () => { if (this.started) return; this.started = true; play('pop'); bounce(go); this.scene.run(async () => { await this.scene.wait(240); app.home(true); }); };
    for (const e of ['click', 'touchend', 'pointerup']) go.addEventListener(e, start);
    this.field.append(go, app.lock());
    this.place();
  }
}

// ---- who comes home with me? ----
export class Who extends Screen {
  get music() { return 'home'; }

  constructor(host, app) {
    super(host, 'who.sky-day', homePlace(false, '', false));
    const grid = make('div.picks');
    let chosen = null;
    const yes = make('button.round.go.yes', { 'aria-label': 'Yes', disabled: '' }, ICON.tick);
    PETS.forEach((kind, i) => {
      const b = make('button.pick', { 'aria-label': kind }, `<div class="sit">${animal(kind)}</div><div class="front">${basket()}</div>`);
      popIn(b, 150 + i * 90);
      onTap(b, () => {
        if (this.sure) return;
        this.quiet();
        for (const x of grid.children) { x.classList.toggle('on', x === b); x.querySelector('.animal').classList.toggle('glad', x === b); }
        chosen = kind;
        play('pet', kind);
        animate(b.querySelector('.sit'), [{ transform: 'translateY(0)' }, { transform: 'translateY(-24%)' }, { transform: 'translateY(0)' }], 420, { ease: 'out' });
        if (yes.disabled) { yes.disabled = false; popIn(yes); }
        const mine = this.turn = {};
        this.scene.run(async () => { await this.scene.say(`a.${kind}`); if (this.turn !== mine) return; await this.scene.say(`noise.${kind}`); if (this.turn !== mine) return; await this.scene.wait(2500); if (this.turn === mine) this.point(yes); });
      });
      grid.append(b);
    });
    onTap(yes, () => {
      if (!chosen || this.sure) return;
      this.sure = true; this.turn = null; this.point(null);
      app.state.chosen = chosen; app.state.won = 0; app.save();
      play('hooray'); confetti(this.scene, 26);
      for (const x of grid.children) if (!x.classList.contains('on')) animate(x, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.6)' }], 300, { fill: 'forwards' });
      this.scene.run(async () => { await this.scene.say('please'); await this.scene.wait(200); app.round(); });
    });
    this.field.append(grid, yes);
    this.place();
    soon('please', ...PETS.map((k) => `a.${k}`), ...PETS.map((k) => `noise.${k}`));
    this.tell('who', { show: () => grid.children[1] });
  }
}

// ---- where things stand at home: middle of the foot, and how wide; parts of the width, the height and the shorter side ----
const SPOT = {
  upright: { tent: [0.135, 0.668, 0.27], slide: [0.855, 0.668, 0.27], flowers: [0.105, 0.752, 0.19], pinwheel: [0.89, 0.755, 0.2], kite: [0.15, 0.3, 0.22], ball: [0.185, 0.79, 0.15], drum: [0.825, 0.792, 0.16], teddy: [0.3, 0.772, 0.16] },
  wide: { tent: [0.2, 0.77, 0.34], slide: [0.8, 0.77, 0.34], flowers: [0.31, 0.84, 0.17], pinwheel: [0.69, 0.84, 0.19], kite: [0.17, 0.33, 0.22], ball: [0.378, 0.95, 0.15], drum: [0.655, 0.95, 0.16], teddy: [0.742, 0.91, 0.16] },
};
const MUD = [[30, 30, 24], [64, 22, 20], [76, 42, 17], [20, 50, 16], [40, 72, 24], [66, 74, 20], [52, 54, 15]];   // on the pet: left, top, width in %

export class Home extends Screen {
  get music() { return this.napping ? 'night' : 'home'; }

  /** got: what was just bought; grew: and it was the meal that makes the pet bigger; hello: say hello first; calm: see hushed */
  constructor(host, app, { got = null, grew = false, hello = false, calm = false } = {}) {
    const s = app.state;
    const night = asleep(s) || evening();
    super(host, `home.sky-${night ? 'night' : 'day'}${asleep(s) ? '.asleep' : ''}`, homePlace(night, s.set.name));
    Object.assign(this, { app, s, grew, calm, pet: petOf(s), napping: asleep(s) });
    this.garden = make('div.garden');
    this.buddy = make('div.buddy');
    this.body = make('button.body', { 'aria-label': 'Your pet' });
    this.buddy.append(this.body);
    this.bank = make('button.bankbox', { 'aria-label': `${s.coins} coins` }, `${bank()}<b>${s.coins}</b>`);
    onTap(this.bank, () => { bounce(this.bank.firstElementChild); play('clink'); this.quiet(); say(s.coins ? `n${s.coins}` : 'letsplay'); });
    onTap(this.body, () => this.stroke());
    this.field.append(this.garden, this.buddy, this.bank, app.lock());
    this.drawPet();
    this.big(sizeOf(this.pet) - (grew ? 1 : 0));        // it grows when it has eaten, not before
    this.drawGarden(got);
    this.place();
    if (this.napping) this.night(hello); else { this.day(got, hello); this.life(night); }
  }

  /** Small things that go on by themselves: the pet looks where the finger is, and now and then a butterfly comes by. */
  life(night) {
    const { scene, body } = this;
    let seen = 0;                          // when it last looked at a finger
    const eyes = (ev) => { seen = Date.now(); look(body, ev.clientX, ev.clientY); };
    for (const e of ['pointerdown', 'pointermove']) this.el.addEventListener(e, eyes, { passive: true });
    scene.run(async () => { for (;;) { await scene.wait(1200); if (seen && Date.now() - seen > 2600 && !this.guest) { seen = 0; look(body); } } });
    if (night || still()) return;
    scene.run(async () => {
      for (;;) {
        await scene.wait(5000 + Math.random() * 7000);
        if (this.washing || this.busy || document.hidden) continue;
        const { width: W, height: H } = this.el.getBoundingClientRect();
        const guest = this.guest = make('i.butterfly', { 'aria-hidden': 'true' }, butterfly(...some(['#F58ABF', '#FFE07A'], ['#6FC3F2', '#FFF3C4'], ['#FFB04A', '#FFF0B0'])));
        this.field.before(guest);
        const from = Math.random() < 0.5 ? 1 : 0;
        const y = H * (0.16 + Math.random() * 0.14);
        const steps = Array.from({ length: 15 }, (_, i) => { const t = i / 14; const x = -60 + (W + 120) * (from ? 1 - t : t); return { transform: `translate(${x.toFixed(0)}px, ${(y + Math.sin(t * 9) * H * 0.05 + Math.sin(t * 23) * H * 0.018).toFixed(0)}px) rotate(${(from ? -1 : 1) * 14}deg)`, easing: 'ease-in-out' }; });
        const over = animate(guest, steps, 9000, { ease: 'line' }).then(() => { guest.remove(); this.guest = null; });
        while (this.guest) { if (Date.now() - seen > 2600) { const r = guest.getBoundingClientRect(); look(body, r.left, r.top); } await Promise.race([over, scene.wait(260)]); scene.check(); }
        if (!seen) look(body);
      }
    });
  }

  drawPet(pet = this.pet) { this.body.innerHTML = petPicture(pet, { cls: this.napping ? 'shut' : '' }); }

  big(size) { this.size = size; this.grow(); }

  /** As big as it has grown; but on a narrow screen no bigger than the name on the house allows, or it would stand before it. */
  grow() {
    const name = this.el.querySelector('.place text');
    let room = 1;
    if (name && name.textContent && this.foot) {
      const r = name.getBoundingClientRect();
      const free = this.foot - (r.top - this.field.getBoundingClientRect().top + r.height * 0.8);          // (nothing hangs below the line in most names)
      room = Math.max(0.7, Math.min(1, free / (((218 - Math.min(TOP[this.pet.kind], { crown: -16, partyhat: -33 }[this.pet.wear.hat] || 99)) / 200) * this.wide * 1.08)));
    }
    this.buddy.style.setProperty('--grown', ([0.84, 0.92, 1, 1.08][this.size] * room).toFixed(3));
  }

  drawGarden(but) {
    this.garden.replaceChildren();
    for (const id of this.s.own.filter((x) => !PART[x])) if (id !== but) this.add(id);
  }

  add(id) {
    const b = make(`button.extra.${id}`, { 'aria-label': id, 'data-id': id }, picture(id));
    onTap(b, () => { if (this.napping) { this.shh(); return; } this.quiet(); this.toy(id, b); });
    this.garden.append(b);
    return b;
  }

  place() {
    super.place();
    if (!this.buddy) return;
    const { width: W, height: H } = this.field.getBoundingClientRect();
    const up = this.el.classList.contains('upright');
    const short = Math.min(W, H);
    const w = up ? Math.min(W * 0.62, (H * 0.43) / 1.35) : Math.min(W * 0.34, (H * 0.61) / 1.35);
    const foot = H * (up ? 0.762 : 0.95);
    this.foot = foot - w * 1.35 * 0.03; this.wide = w;
    if (this.size !== undefined) this.grow();
    // upright, the teddy, the ball and the drum stand nearer than the pet, so they are in front of it, and can be tapped.
    // While it is washed the pet is in front of them all, or the drum would hide the soap
    Object.assign(this.buddy.style, { width: `${w}px`, height: `${w * 1.35}px`, left: `${W / 2 - w / 2}px`, top: `${foot - w * 1.35}px`, zIndex: this.washing ? 97 : up ? 76 : 78 });
    const heads = this.field.querySelector('.others');         // one below the other, but never under the bubble: then a second column
    if (heads) heads.style.setProperty('--rows', Math.max(1, Math.floor((foot - w * 1.39 - heads.offsetTop + 6) / (heads.firstElementChild.offsetWidth + 6))));
    for (const b of this.garden.children) {
      const [x, y, size] = SPOT[up ? 'upright' : 'wide'][b.dataset.id];
      const s = size * short;
      Object.assign(b.style, { width: `${s}px`, height: `${s * 1.08}px`, left: `${W * x - s / 2}px`, top: `${H * y - s * 1.08}px`, zIndex: Math.round(y * 100) });
    }
  }

  // ---- awake ----
  day(got, hello) {
    const { app, s, scene } = this;
    const go = make('button.round.go', { 'aria-label': 'Play' }, ICON.play);
    const shop = make('button.round.shopping', { 'aria-label': 'Shop' }, ICON.basket);
    onTap(go, () => { if (this.leaving) return; this.leaving = true; play('pop'); bounce(go); scene.run(async () => { await scene.wait(220); app.round(); }); });
    onTap(shop, () => { if (this.leaving) return; this.leaving = true; play('pop'); bounce(shop); scene.run(async () => { await scene.wait(220); app.shop(); }); });
    const letters = make('button.round.abcs', { 'aria-label': 'Letters' }, ICON.abc);
    onTap(letters, () => { if (this.leaving) return; this.leaving = true; play('pop'); bounce(letters); scene.run(async () => { await scene.wait(220); app.letters(); }); });
    this.go = go;
    // the letters need the voice, and its recordings: without them there would be nothing to listen to
    this.field.append(make('div.doors', {}, [go, ...(s.set.voice ? [letters] : []), shop]));
    if (!recorded()) { letters.hidden = true; load().then(() => { if (scene.on && recorded()) { letters.hidden = false; popIn(letters); } }); }
    if (s.pets.length > 1) {
      const row = make('div.others');
      s.pets.forEach((p, i) => {
        const b = make(`button.head${i === s.at ? '.on' : ''}`, { 'aria-label': p.kind }, petPicture(p, { crop: 'head' }));
        onTap(b, () => { const now = s.pets.indexOf(p); if (now === s.at || now < 0 || this.leaving) return; s.at = now; app.save(); play('pet', p.kind); app.home(false); });
        row.append(b);
      });
      this.field.append(row);
      this.place();
    }
    scene.run(async () => {
      if (got) { this.busy = true; await this.arrives(got); this.busy = false; }
      if (this.missed) { app.home(false); return; }            // news came meanwhile
      if (this.pet.muddy) { this.bath(); return; }
      if (hello && !got) await scene.say(hello === 'morning' ? 'morning' : some('hello1', 'hello2'));
      await scene.silent();          // the child may have asked for something else meanwhile
      this.wish();
    });
  }

  /** What the pet would like: a picture in a bubble, with its price in coins. */
  wish() {
    const { app, s, pet, scene } = this;
    if (!pet.wish) {
      this.tell(s.coins >= FULL ? 'full' : 'letsplay', { every: 14000, show: () => (s.coins >= FULL ? this.field.querySelector('.shopping') : this.go) });
      return;
    }
    const id = pet.wish;
    const b = make('button.wish', { 'aria-label': `${id}, ${priceOf(id)} coins` }, `${picture(id)}${coins(priceOf(id))}`);
    onTap(b, () => {
      if (this.leaving) return;
      bounce(b); play('pop');
      if (canBuy(s, id)) { this.leaving = true; scene.run(async () => { await scene.wait(200); app.pay(id, 'home'); }); } else { this.quiet(); const turn = this.turn = {}; scene.run(async () => { await scene.say(`need${priceOf(id) - s.coins}`); await scene.silent(); if (this.turn === turn) this.tell('letsplay', { show: () => this.go }); }); }
    });
    this.buddy.append(b);
    popIn(b);
    if (!this.hushed) play('pop');
    this.tell(`want.${id}`, { every: 9000, show: () => (canBuy(s, id) ? b : this.go) });
  }

  stroke() {
    if (this.napping) { this.shh(); return; }
    if (this.washing) return;
    const a = this.buddy.querySelector('.animal');
    this.touched = Date.now();
    a.classList.add('glad');
    clearTimeout(this.gladly);
    this.gladly = setTimeout(() => a.classList.remove('glad'), 1100);
    bounce(this.body);
    play('stroke', this.pet.kind);
    const r = this.buddy.getBoundingClientRect();
    const h = make('i.bit', { style: `left:${r.left + r.width * (0.25 + Math.random() * 0.5) - this.el.getBoundingClientRect().left}px;top:${r.top + r.height * 0.2}px;width:34px;height:34px` }, heart());
    this.el.append(h);
    animate(h, [{ transform: 'scale(0)' }, { transform: 'translateY(-30px) scale(1.1)', offset: 0.3 }, { transform: 'translateY(-110px) scale(.9)', opacity: 0 }], 1200, { ease: 'out' }).then(() => h.remove());
    if (Math.random() < 0.3 && Date.now() - (this.spoke || 0) > 4000) { this.spoke = Date.now(); say(some('giggle', `noise.${this.pet.kind}`)); }
  }

  toy(id, b) {
    const { body } = this;
    play('toy', id);
    if (id === 'drum') { wobble(b); } else if (id === 'ball') { animate(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-130%) rotate(160deg)', easing: 'ease-in' }, { transform: 'translateY(0) rotate(300deg)', easing: 'ease-out' }, { transform: 'translateY(-45%) rotate(340deg)', easing: 'ease-in' }, { transform: 'translateY(0) rotate(360deg)' }], 1100); } else if (id === 'pinwheel') { animate(b.querySelector('.spin'), [{ transform: 'rotate(0)' }, { transform: 'rotate(1440deg)' }], 1800, { ease: 'out' }); } else { bounce(b); }
    animate(body, [{ transform: 'translateY(0)' }, { transform: 'translateY(-14%)' }, { transform: 'translateY(0)' }], 420, { ease: 'out', delay: 120 });
    say(`i.${id}`);
  }

  // ---- something new ----
  async arrives(id) {
    const { scene, pet, body } = this;
    const a = this.buddy.querySelector('.animal');
    await scene.wait(350);
    if (id in SHOP.food) {
      const food = make('div.food', {}, picture(id));
      this.buddy.append(food);
      popIn(food); play('pop');
      await scene.wait(650);
      a.classList.add('glad');
      for (let i = 0; i < 3; i += 1) { play('munch'); bounce(body, 300); animate(food, [{ transform: `scale(${1 - i * 0.3})` }, { transform: `scale(${0.7 - i * 0.3}) translateY(-14%)` }], 300, { fill: 'forwards' }); await scene.wait(420); }
      food.remove();
      await scene.say(some('yum1', 'yum2'));
      if (this.grew) { play('hooray'); this.big(sizeOf(pet)); burst(scene, this.buddy.getBoundingClientRect(), { kind: 'star', n: 14, size: 30, far: 190, up: 200, ms: 1100 }); await scene.say('bigger'); }
      a.classList.remove('glad');
    } else if (PART[id]) {
      play('twinkle'); burst(scene, this.buddy.getBoundingClientRect(), { kind: 'star', n: 10, size: 24, far: 160, up: 150, ms: 900 });
      a.classList.add('glad'); bounce(body);
      await scene.say('thanks');
      a.classList.remove('glad');
    } else if (id in SHOP.pets) {
      await this.outOfBasket(body);
    } else {
      const b = this.add(id);
      this.place();
      popIn(b); play('twinkle'); burst(scene, b.getBoundingClientRect(), { kind: 'star', n: 9, size: 22, far: 110, up: 110, ms: 900 });
      a.classList.add('glad');
      await scene.wait(400);
      await scene.say('thanks');
      a.classList.remove('glad');
    }
  }

  async outOfBasket(body) {
    const { scene } = this;
    const b = make('div.crib', {}, basket());
    this.buddy.append(b);
    const a = this.buddy.querySelector('.animal');
    play('boing');
    await scene.wait(animate(body, [{ transform: 'translateY(22%) scale(.9)' }, { transform: 'translateY(26%) scale(.94,.84)', offset: 0.25 }, { transform: 'translateY(-34%) scale(1)', offset: 0.65 }, { transform: 'translateY(0)' }], 900));
    play('hooray'); confetti(scene);
    a.classList.add('glad');
    animate(b, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(40%)' }], 500, { fill: 'forwards' }).then(() => b.remove());
    await scene.say('mine');
    await scene.wait(500);
    a.classList.remove('glad');
  }

  // ---- muddy! Rub it clean ----
  bath() {
    const { app, pet, scene } = this;
    this.washing = true;
    this.place();
    const spots = MUD.map(([x, y, w]) => { const i = make('i.mud', { style: `left:${x}%;top:${y}%;width:${w}%` }, splash(some('#8A5A3C', '#96653F'))); this.buddy.append(i); return i; });
    const sponge = make('i.sponge', {}, soap());
    this.buddy.append(sponge);
    const rub = (ev) => {
      if (!this.washing) return;
      const f = this.buddy.getBoundingClientRect();
      sponge.classList.add('held');
      sponge.style.left = `${ev.clientX - f.left}px`; sponge.style.top = `${ev.clientY - f.top}px`;
      this.touched = Date.now();
      this.point(null);
      for (const m of spots) {
        if (!m.isConnected || m.going) continue;
        const r = m.getBoundingClientRect();
        if (Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2) < r.width * 0.5 + 26) {
          m.going = true; play('bubble');
          burst(scene, r, { kind: 'ring', n: 6, size: 24, far: 50, up: 90, ms: 900 });
          animate(m, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.4)' }], 260).then(() => m.remove());
        }
      }
      if (spots.every((m) => m.going)) {
        this.washing = false;
        this.place();
        pet.muddy = false; app.save();
        this.quiet();
        scene.run(async () => { sponge.remove(); play('twinkle'); const a = this.buddy.querySelector('.animal'); a.classList.add('glad'); burst(scene, this.buddy.getBoundingClientRect(), { kind: 'ring', n: 16, size: 34, far: 170, up: 210, ms: 1300 }); await scene.say('clean'); a.classList.remove('glad'); await scene.wait(200); if (this.missed) app.home(false); else this.wish(); });
      }
    };
    this.buddy.addEventListener('pointerdown', rub);
    const move = (ev) => { if (ev.pointerType !== 'mouse' || ev.buttons) rub(ev); };
    this.el.addEventListener('pointermove', move);
    this.tell('muddy', { every: 8000, show: () => spots.find((m) => !m.going) });
  }

  // ---- asleep ----
  night(hello) {
    const moon = make('button.round.moon', { 'aria-label': 'Sleeping' }, ICON.moon);
    onTap(moon, () => this.shh());
    this.field.append(make('div.doors', {}, [moon]));
    this.buddy.append(make('div.zzz', { 'aria-hidden': 'true' }, '<b>z</b><b>z</b><b>z</b>'));
    if (!this.hushed) { play('night'); if (!hello) say('sleepy'); else this.shh(); }
    this.scene.run(async () => { while (asleep(this.s)) await this.scene.wait(1000); play('hooray'); this.app.home('morning'); });
  }

  shh() { if (Date.now() - (this.spoke || 0) < 1500) return; this.spoke = Date.now(); animate(this.body, [{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], 500); say('shh'); }
}

// ---- the shop ----
const SIGN = { food: 'apple', toys: 'ball', wear: 'partyhat', garden: 'flowers' };
export class Shop extends Screen {
  get music() { return 'shop'; }

  constructor(host, app, shelf = 'food', calm = false) {
    super(host, 'shop');
    Object.assign(this, { app, calm, s: app.state });
    if (shelf === 'pets' && PETS.every((k) => owns(this.s, k))) shelf = 'food';
    const back = make('button.round.small.home', { 'aria-label': 'Back home' }, ICON.home);
    onTap(back, () => { play('tap'); app.home(false); });
    this.customer = make('button.customer', { 'aria-label': 'Your pet' });
    onTap(this.customer, () => { play('stroke', petOf(this.s).kind); bounce(this.customer.firstElementChild); });
    const purse = make('button.bankbox', { 'aria-label': `${this.s.coins} coins` }, `${bank()}<b>${this.s.coins}</b>`);
    onTap(purse, () => { this.turn = null; bounce(purse.firstElementChild); play('clink'); say(this.s.coins ? `n${this.s.coins}` : 'letsplay'); });
    this.tabs = make('div.tabs');
    for (const x of SHELVES) {
      if (x === 'pets' && PETS.every((k) => owns(this.s, k))) continue;
      const b = make('button.tab', { 'aria-label': x, 'data-shelf': x }, x === 'pets' ? animal(PETS.find((k) => !owns(this.s, k)), { crop: 'head' }) : picture(SIGN[x]));
      onTap(b, () => { if (this.leaving) return; play('pop'); this.quiet(); this.turn = null; this.show(x); say(`cat.${x}`); });
      this.tabs.append(b);
    }
    this.shelf = make('div.shelf');
    this.el.prepend(make('div.floor'));
    this.field.append(make('div.top', {}, [back, this.customer, purse]), this.tabs, this.shelf);
    this.dressUp();
    this.show(shelf);
    this.place();
    this.tell('shop', { every: 15000 });
  }

  dressUp() { this.customer.innerHTML = petPicture(petOf(this.s)); look(this.customer); }

  show(shelf) {
    const { app, s, scene } = this;
    app.shelf = shelf;
    for (const b of this.tabs.children) b.classList.toggle('on', b.dataset.shelf === shelf);
    const ids = Object.keys(SHOP[shelf]).filter((id) => shelf !== 'pets' || !owns(s, id));
    this.shelf.className = `shelf n${ids.length}`;
    this.shelf.style.setProperty('--lines', ids.some((id) => !owns(s, id) && priceOf(id) > 5) ? 2 : 1);
    const wares = ids.map((id, i) => {
      const mine = owns(s, id);
      const b = make(`button.ware${mine ? '.mine' : canBuy(s, id) ? '' : '.dear'}`, { 'aria-label': `${id}${mine ? '' : `, ${priceOf(id)} coins`}` }, `<span class="pic">${shelf === 'pets' ? animal(id).replace('<svg ', '<svg preserveAspectRatio="xMidYMax" ') : standing(id)}</span><span class="board">${mine ? `<span class="have">${ICON.tick}</span>` : coins(priceOf(id))}</span>`);
      const worn = () => { b.classList.toggle('worn', petOf(s).wear[PART[id]] === id); };
      worn();
      popIn(b.firstElementChild, i * 60);           // only the thing: its place on the shelf can be tapped at once
      onTap(b, () => {
        if (this.leaving) return;
        this.quiet();
        this.turn = null;              // what was going to be said about another thing is not needed any more
        bounce(b.querySelector('.pic'));
        if (mine) {
          if (PART[id]) { const on = dress(s, id); app.save(); this.dressUp(); [...this.shelf.children].forEach((x) => x.dispatchEvent(new Event('worn'))); play(on ? 'twinkle' : 'whoosh'); bounce(this.customer.firstElementChild); } else play('tap');
          say(`i.${id}`);
          return;
        }
        play('pop');
        scene.run(async () => {
          if (canBuy(s, id)) { this.leaving = true; await scene.say(shelf === 'pets' ? `a.${id}` : `i.${id}`); app.pay(id, 'shop'); return; }
          const turn = this.turn = {};
          // the coins that are missing, shown and told
          const all = [...b.querySelectorAll('.price i')];
          all.forEach((c, k) => c.classList.toggle('missing', k >= s.coins));
          wobble(b);
          const short = priceOf(id) - s.coins;
          if (short < 10) await scene.say(`need${short}`);        // (ten: there is no such sentence; "Let's play" follows at once)
          if (this.turn === turn) { await scene.wait(300); if (this.turn === turn) { await scene.say('letsplay'); if (this.turn === turn) this.point(this.field.querySelector('.home')); } }
        });
      });
      b.addEventListener('worn', worn);
      return b;
    });
    this.shelf.replaceChildren(...wares, make('i.niche'), make('i.niche'));          // (empty places; the styles know how many are needed)
    this.wants(ids, wares);
  }

  /** The pet looks at something that there are enough coins for, and points at it; best at what it would like to eat. */
  wants(ids, wares) {
    const { s, scene, customer } = this;
    customer.classList.remove('left', 'right');
    look(customer);
    const can = ids.filter((id) => !owns(s, id) && canBuy(s, id));
    if (!can.length) return;
    const ware = wares[ids.indexOf(can.includes(petOf(s).wish) ? petOf(s).wish : some(...can))];
    scene.run(async () => {
      await scene.wait(900);
      if (!ware.isConnected || this.leaving) return;
      const a = ware.getBoundingClientRect();
      const b = customer.getBoundingClientRect();
      look(customer, a.left + a.width / 2, a.top + a.height / 2);
      customer.classList.add(a.left + a.width / 2 < b.left + b.width / 2 ? 'left' : 'right');
      bounce(ware.querySelector('.pic'));
    });
  }
}

// ---- paying: coin by coin out of the pig into the till, counted aloud ----
export class Pay extends Screen {
  constructor(host, app, id, from) {
    super(host, 'pay');
    const { scene } = this;
    const s = app.state;
    const price = priceOf(id);
    const back = make('button.round.small.home', { 'aria-label': 'Back' }, ICON.back);
    onTap(back, () => { if (paid) return; play('tap'); if (from === 'home') app.home(false); else app.shop(); });
    const ware = make('div.ware.big', {}, `<span class="pic">${id in SHOP.pets ? animal(id) : standing(id)}</span>`);
    const slots = make(`div.slots.n${price}`, {}, Array.from({ length: price }, () => make('i')));
    const purse = make('div.purse');
    let k = 0;
    let busy = Promise.resolve();
    let paid = false;
    for (let i = 0; i < s.coins; i += 1) {
      const c = make('button.coinb', { 'aria-label': 'coin' }, coin());
      popIn(c, i * 35);
      onTap(c, () => {
        if (c.used || k >= price) { if (!c.used) wobble(c); return; }
        c.used = true;
        this.touched = Date.now(); this.point(null);          // who stops halfway is reminded as well
        k += 1;
        if (k === price) this.quiet();
        const mine = k;
        c.classList.add('going');
        busy = busy.then(async () => {
          if (!scene.on) return;
          const slot = slots.children[mine - 1];
          play('coin', mine);
          bounce(pig.firstElementChild, 300);
          const landed = fly(c.firstElementChild, slot, { high: 0.2, ms: 380, turn: 360 }).then(() => { if (!scene.on) return; c.style.visibility = 'hidden'; slot.innerHTML = coin(); slot.classList.add('got'); play('clink', mine); say(`n${mine}`); this.touched = Date.now(); bounce(slot); });          // (said when it is in)
          await scene.wait(landed);
          await scene.wait(Math.max(0, counted(mine) - takes(380)));
          if (mine < price) return;
          paid = true;
          await scene.wait(takes(380));        // it was said later than it was tapped, by as long as the coin flies
          play('till');
          await scene.wait(520);
          play('hooray');
          ware.classList.add('sold');
          till.classList.add('open');
          burst(scene, ware.getBoundingClientRect(), { kind: 'star', n: 12, size: 26, far: 170, up: 170, ms: 1000 });
          const r = buy(s, id);
          app.save();
          await scene.say('yours');
          app.bought(id, r);
        }).catch(() => {});
      });
      purse.append(c);
    }
    const drawer = make('i.drawer');
    const till = make('div.till', {}, [ware, make('div.case', {}, [slots, drawer])]);
    const pig = make('div.pig', { style: `--rows:${Math.ceil(s.coins / 5)};--places:${price > 5 ? 2 : 1}` }, [make('div.face', {}, piggy()), purse]);
    this.el.prepend(make('div.floor'));
    this.field.append(back, till, pig);
    this.place();
    soon('yours', ...Array.from({ length: price }, (_, i) => `n${i + 1}`));
    this.tell(`pay${price}`, { every: 8000, show: () => [...purse.children].find((c) => !c.used) });
  }
}

// ---- five sums are done ----
/** Coins in a row; each one that is tapped goes into something. Who waits is helped. */
async function pour(screen, n, into, each) {
  const { scene, field } = screen;
  const row = make('div.pour');
  field.append(row);
  let k = 0;
  let last = Date.now();
  let queue = Promise.resolve();
  let done;
  const all = new Promise((ok) => { done = ok; });
  const waiting = [];
  for (let i = 0; i < n; i += 1) {
    const c = make('button.coinb', { 'aria-label': 'coin' }, coin());
    popIn(c, i * 110);
    const go = () => {
      const at = waiting.indexOf(c);
      if (at < 0) return;
      waiting.splice(at, 1);
      last = Date.now();
      screen.point(null);
      queue = queue.then(async () => {
        k += 1;
        play('coin', k);
        const mine = k;
        const landed = fly(c.firstElementChild, into(), { high: 0.3, ms: 460, turn: 360 }).then(() => { if (!scene.on) return; c.style.visibility = 'hidden'; play('clink', mine); say(`n${mine}`); each(mine); if (mine === n) done(); });
        await scene.wait(landed);
        await scene.wait(Math.max(0, counted(mine) - takes(460)));
      }).catch(() => {});
    };
    c.go = go;
    onTap(c, go);
    waiting.push(c);
    row.append(c);
  }
  scene.run(async () => { while (waiting.length) { await scene.wait(400); const quiet = Date.now() - last; if (quiet > 3400 && waiting.length === n) screen.point(waiting[0]); if (quiet > 7000) waiting[0].go(); } });
  await scene.wait(all);
  await scene.wait(counted(n) + 100);
  row.remove();
}

export class Party extends Screen {
  /** n: coins of this round; first: the pet has just been won; letters: it was a round of letter games */
  constructor(host, app, { n, first, letters = false }) {
    super(host, 'party.sky-day', homePlace(false, app.state.set.name));
    const { scene } = this;
    const s = app.state;
    confetti(scene, 60);
    play('hooray');
    soon('mine', 'gift', 'bank', letters ? 'abc.five' : 'five', 'full');
    if (first) {
      const pet = petOf(s);
      const crib = make('div.cribbed', {}, `<div class="sit">${petPicture(pet)}</div><div class="front">${basket()}</div>`);
      const slots = make('div.slots.n5', {}, Array.from({ length: ROUND }, () => make('i')));
      this.field.append(crib, slots);
      this.place();
      scene.run(async () => {
        await scene.say('five');
        await pour(this, ROUND, () => [...slots.children].find((x) => !x.classList.contains('got')) || slots, (k) => { const x = slots.children[k - 1]; x.classList.add('got'); x.innerHTML = coin(); bounce(crib.querySelector('.sit')); });
        play('boing');
        const sit = crib.querySelector('.sit');
        crib.querySelector('.front').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60%)', opacity: 0 }], { duration: still() ? 100 : 700, fill: 'forwards' });
        sit.querySelector('.animal').classList.add('glad');
        await scene.wait(animate(sit, [{ transform: 'translateY(0)' }, { transform: 'translateY(6%) scale(1.05,.9)', offset: 0.2 }, { transform: 'translateY(-46%)', offset: 0.6 }, { transform: 'translateY(-8%)' }], 900, { fill: 'forwards' }));
        confetti(scene, 70); play('hooray');
        await scene.say('mine');
        await scene.wait(300);
        slots.remove();
        const box = make('div.bigbank', {}, `${bank()}<b>${s.coins - 2}</b>`);
        this.field.append(box);
        crib.classList.add('aside');
        popIn(box);
        say('gift');
        await pour(this, 2, () => box.firstElementChild, (k) => { box.querySelector('b').textContent = s.coins - 2 + k; bounce(box.firstElementChild); });
        app.home(false);
      });
      return;
    }
    n = Math.min(n, s.coins);              // the other device may have spent some already
    const was = s.coins - n;
    const box = make('div.bigbank', {}, `${bank()}<b>${was}</b>`);
    const dancer = make('div.dancer', {}, petPicture(petOf(s), { cls: 'glad' }));
    this.field.append(dancer, box);
    popIn(box, 300);
    this.place();
    scene.run(async () => {
      await scene.say(letters ? 'abc.five' : 'five');
      if (n) {
        say('bank');
        await pour(this, n, () => box.firstElementChild, (k) => { box.querySelector('b').textContent = was + k; bounce(box.firstElementChild); });
        if (s.coins < FULL) await scene.say(`n${s.coins}`);
      }
      if (s.coins >= FULL) await scene.say('full');
      await scene.wait(250);
      app.home(false);
    });
  }
}
