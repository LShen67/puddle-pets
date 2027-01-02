// Puddle Pets: the program. It remembers, goes from one screen to the next, and keeps small hands from leaving by accident.

import { APPLE, load, mood, newOwn, play, setOwn, settings, sleep, wake, withMusic } from './audio.js';
import { Home, Party, Pay, petPicture, Shop, Title, Who } from './home.js';
import { grownUps, lock } from './grown.js';
import { Look } from './look.js';
import { Letters } from './phonics.js';
import { Sum, THEMES } from './play.js';
import { asleep, bringHome, buy, canBuy, count, earn, friendsOf, owns, petOf, read, ROUND, roundDone } from './state.js';
import { nobody, opens, still } from './stage.js';
import { learnAbc, nextAbc } from './letters.js';
import { keyOf, learn, learnLook, mixed, nextLess, nextLook, nextSum } from './sums.js';
import { createSync, keyIn, storeOf } from './sync.js';
import { createShare } from './share.js';
import { call, drop, kept as voices, take } from './voices.js';

const SAVED = 'puddle-pets';
const host = document.getElementById('host');
let kept = readSaved();                  // what lies in the storage, as far as this page knows
let lost = false;                        // could the last change not be kept?

const app = {
  state: read(kept),
  shelf: 'food',
  now: null,                             // the screen that is up
  going: null,                           // the round of five sums that has begun: { themes, k, coins, sum, look: which one is a quick look }
  spelling: null,                        // the round of five letter games that has begun: { k, coins, had, task }

  /** -> was it kept? */
  save() { const done = app.keep(); sync.changed(); return done; },
  keep() { const text = JSON.stringify(app.state); try { localStorage.setItem(SAVED, text); kept = text; lost = false; } catch (err) { lost = true; /* then only for today */ } return !lost; },
  heard() { settings(app.state.set); },
  lock: () => lock(() => grownUps(app), sync.status().status === 'trouble'),
  get sync() { return sync; },
  get share() { return share; },

  /** Takes the old screen away and puts the new one up. quick: without the splash between them, when it is the same place drawn anew */
  show(make, quick = false) {
    const old = app.now;
    app.now = null;
    if (old) old.end();
    for (const x of host.querySelectorAll('.past, .water')) x.remove();          // somebody was quicker than the splash
    app.now = make();
    if (old && !quick && !still() && !document.hidden) opens(host, old.el);
    mood(app.now.music || '');
  },

  title() { app.show(() => new Title(host, app)); },

  /** hello: false, true, or 'morning' after a nap. calm: drawn anew while nobody was there, so it says nothing */
  home(hello = false, { got = null, grew = false, calm = false } = {}) {
    if (!petOf(app.state)) { if (app.state.chosen) app.round(); else app.show(() => new Who(host, app)); return; }
    app.show(() => new Home(host, app, { got, grew, hello, calm }), calm || app.now instanceof Home);
  },

  shop(shelf = app.shelf, calm = false) { if (asleep(app.state)) { app.home(false, { calm }); return; } app.show(() => new Shop(host, app, shelf, calm), calm || app.now instanceof Shop); },

  pay(id, from) {
    // it was tapped, and right then the other device spent the coins, or bought the same
    if (owns(app.state, id) || !canBuy(app.state, id)) { if (from === 'home') app.home(); else app.shop(); return; }
    app.show(() => new Pay(host, app, id, from));
  },

  bought(id, what) { app.home(false, { got: id, grew: !!(what && what.grew) }); },

  /** Five sums, in different places. Going home in between is fine: it goes on with the same one. */
  round() {
    const s = app.state;
    if (asleep(s) && petOf(s)) { app.home(); return; }
    if (!app.going) {
      const four = Object.keys(THEMES).sort(() => Math.random() - 0.5);
      if (!s.sums) four.sort((a, b) => (b === 'puddle') - (a === 'puddle'));
      const fifth = four[Math.floor(Math.random() * 3)];
      app.going = { themes: [...four, fifth], less: app.mixed(), k: petOf(s) ? 0 : s.won, coins: 0, sum: null };
      app.going.look = app.looks();
    }
    app.sum();
  },
  /** Which of the five is a quick look: one of those that are to add, once adding to five has begun. -1: none */
  looks() {
    const s = app.state;
    const free = [1, 2, 3, 4].filter((i) => !app.going.less[i]);
    return petOf(s) && s.stage && free.length ? free[Math.floor(Math.random() * free.length)] : -1;
  },
  /** The pet comes along: its head for the bar, and all of it */
  pal() { const pet = petOf(app.state) || { kind: friendsOf(app.state), wear: {} }; return { head: petPicture(pet, { crop: 'head' }), body: petPicture(pet) }; },

  sum() {
    const s = app.state;
    const g = app.going;
    if (g.k === g.look) { app.glance(); return; }
    const theme = g.themes[g.k];
    if (!g.sum) g.sum = (g.less && g.less[g.k] ? nextLess : nextSum)(s, s.last);
    const { sum } = g;
    const kind = friendsOf(s);
    app.show(() => new Sum(host, { theme, sum, stage: sum.less ? s.less.stage : s.stage, kind, done: g.k, first: !s.sums || (!!sum.less && !Object.keys(s.seen).some((x) => x.includes('-'))), pal: app.pal(), home: () => (petOf(s) ? app.home(false) : app.title()) }));
    const mine = app.now;
    mine.scene.run(async () => {
      const first = await mine.run();
      // kept at once, so nothing is lost when the page is closed during the show
      Object.assign(s, learn(s, sum, first, s.set.upto));
      s.last = [...s.last, keyOf(sum.a, sum.b, sum.less)].slice(-3);
      const tell = s.sums < 1;
      const over = app.won(g);
      await mine.cheer(tell);
      over();
    });
  },

  /** One of the five is a quick look (look.js). */
  glance() {
    const s = app.state;
    const g = app.going;
    if (!g.sum) g.sum = nextLook(s.look.stage);
    const look = g.sum;
    app.show(() => new Look(host, { look, stage: s.look.stage, kind: friendsOf(s), done: g.k, pal: app.pal(), home: () => app.home(false) }));
    const mine = app.now;
    mine.scene.run(async () => {
      const first = await mine.run();
      s.look = learnLook(s.look, first, s.set.upto);
      const over = app.won(g);
      await mine.cheer(false);
      over();
    });
  },

  /** One of the five sums is done. Kept at once, so nothing is lost when the page is closed during the show. -> what comes after the show */
  won(g) {
    const s = app.state;
    const won = !petOf(s);
    count(s);
    if (won) s.won = Math.min(ROUND - 1, s.won + 1); else g.coins += earn(s, 1);
    g.sum = null;
    g.k += 1;
    const last = g.k >= ROUND;
    if (last) {
      app.going = null;
      if (won) { bringHome(s); earn(s, 2); }
      roundDone(s, g.themes.includes('puddle'));
    }
    app.save();
    return () => { if (last) app.show(() => new Party(host, app, { n: g.coins, first: won })); else app.sum(); };
  },

  /** Five letter games (phonics.js). They win coins like the sums. */
  letters() {
    const s = app.state;
    if (asleep(s) || !petOf(s) || !s.set.voice) { app.home(); return; }
    if (!app.spelling) app.spelling = { k: 0, coins: 0, had: [], task: null };
    const g = app.spelling;
    if (!g.task) g.task = nextAbc(s.abc, g.had);
    const { task } = g;
    app.show(() => new Letters(host, { task, done: g.k, pal: app.pal(), home: () => app.home(false) }));
    const mine = app.now;
    mine.scene.run(async () => {
      const first = await mine.run();
      s.abc = learnAbc(s.abc, task, first);
      g.coins += earn(s, 1);
      g.had.push(task);
      g.task = null;
      g.k += 1;
      const last = g.k >= ROUND;
      if (last) { app.spelling = null; roundDone(s, false); }
      app.save();
      await mine.cheer(false);
      if (last) app.show(() => new Party(host, app, { n: g.coins, first: false, letters: true })); else app.letters();
    });
  },

  /** Which of five are to take away: that begins when adding to five goes well, unless a grown-up wants nothing else. */
  mixed() { const s = app.state; return mixed(s.set.less === 5 || s.stage > 1 || s.less.stage ? s.set.less : 0); },
  /** A grown-up chose how many: it counts from the next sum on. */
  mix() { if (app.going) { app.going.less = app.mixed(); app.going.sum = null; if (app.going.look >= app.going.k) app.going.look = app.looks(); } },
  /** A grown-up changed how big the sums may be: the one that waits is not from that list any more. */
  forget() { if (app.going) app.going.sum = null; },
  /** While the grown-ups' page is open, the game stands still. When it closes, the screen begins once more. */
  hold() { if (app.now) { app.now.end(); app.now = null; } mood(''); settings({ voice: false, sounds: false, music: false }); },
  back() { app.heard(); if (app.now) return; if (petOf(app.state)) app.home(false); else app.title(); },
  reset(state) { app.state = { ...state, born: Math.max(Date.now(), app.state.born + 1) }; app.going = null; app.spelling = null; app.shelf = 'food'; app.save(); },
};

// ---- the other device: what was done there arrives here ----
const local = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: (k) => localStorage.removeItem(k) };
/** The family's own voices: shared when a grown-up wants it. One that has just come is the next to be heard. */
const share = createShare({
  storage: local,
  voices: { list: voices, name: call, save: async (...x) => { const id = await take(...x); if (id) newOwn(id); }, drop, has: async (name) => (await voices()).some((v) => v.name === name) },
  shown(news) { if (news) voices().then(setOwn, () => {}); document.dispatchEvent(new CustomEvent('shared', { detail: news })); },
});
const sync = createSync({
  store: storeOf(location.hostname), storage: local, share, locks: navigator.locks, fetch: (...x) => fetch(...x), hidden: () => document.hidden,
  before: () => { catchUp(); return !lost || app.keep(); },
  state: () => app.state,
  // not while coins are being counted on the screen: they would not be right any more. And a page that lies behind only sends:
  // what it took over would throw the game in front back to the cover
  free: () => !document.hidden && !(app.now instanceof Pay || app.now instanceof Party),
  apply(next) {
    const s = app.state;
    const was = JSON.stringify(s);
    // the same objects as before, for the screen that is up holds on to them
    const pets = next.pets.map((p) => Object.assign(s.pets.find((x) => x.kind === p.kind) || {}, p));
    Object.assign(s, next, { set: Object.assign(s.set, next.set), pets });
    if (!app.keep()) { app.state = read(was); app.title(); return false; }
    news(JSON.parse(was));
    return true;
  },
  shown() {
    const bad = sync.status().status === 'trouble';
    for (const b of document.querySelectorAll('.lock')) b.classList.toggle('bad', bad);
    document.dispatchEvent(new Event('synced'));
  },
});
/** Draws the screen anew when it shows something that has changed; but never under a child's finger. */
function news(was) {
  const { state: s, now } = app;
  const again = s.born !== was.born;                            // somebody started all over
  const who = friendsOf(s);
  if (again || !who) { app.going = null; app.spelling = null; }
  if (s.set.upto !== was.set.upto) app.forget();
  if (s.set.less !== was.set.less) app.mix();
  if (!now) return;                                             // the grown-ups' page looks for itself
  if (now instanceof Title) { if (!now.started && (who !== friendsOf(was) || !s.set.name !== !was.set.name)) app.title(); return; }
  if (again || !who) { if (who || now.sure || !(now instanceof Who)) app.title(); return; }
  if (now instanceof Who) { if (!now.sure) app.home(true); return; }
  const shown = (x) => JSON.stringify([x.pets, x.at, x.coins, x.own, x.nap, x.set.name]);
  if (shown(s) === shown(was)) return;
  const calm = nobody();
  if (now instanceof Home) { if (now.busy || now.washing || now.leaving) now.missed = true; else app.home(false, { calm }); } else if (now instanceof Shop && !now.leaving) app.shop(app.shelf, calm);
}
setInterval(() => { if (!document.hidden) sync.look(); }, 5000);
window.addEventListener('online', () => sync.visible());

function readSaved() { try { return localStorage.getItem(SAVED); } catch (err) { return null; } }

// ---- sound: browsers let a page sound only after a tap, and phones put it to sleep again after a call ----
// (Apple counts a tap only when the finger has left: a new sound system made a moment earlier would stay asleep)
for (const e of APPLE ? ['touchend', 'click', 'keydown'] : ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(e, () => wake(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { sleep(); sync.hidden(); } else { wake(false); catchUp(); sync.visible(); } });

// ---- the same game open twice: what was won in the other tab counts here as well, and this one begins with the cover.
// Every change is kept at once, and nothing when a page is left: an old tab would put its old coins and pets over the new. ----
function catchUp() {
  const text = readSaved();
  if (text === kept || text === null) return;
  kept = text;
  app.state = read(text);
  app.heard();
  app.going = null; app.spelling = null;
  if (app.now) app.title();
}
for (const e of ['storage', 'pageshow']) window.addEventListener(e, catchUp);

// ---- small hands: no zooming, no menus, no selecting, no dragging ----
for (const e of ['gesturestart', 'contextmenu', 'dragstart', 'selectstart']) document.addEventListener(e, (ev) => { if (!ev.target.closest || !ev.target.closest('dialog, input')) ev.preventDefault(); });
document.addEventListener('touchmove', (ev) => { if (ev.cancelable && !(ev.target.closest && ev.target.closest('dialog, .shelf'))) ev.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', (ev) => { if (!ev.target.closest('dialog, input')) ev.preventDefault(); });
// The back gesture goes home first; only from there does it leave.
window.addEventListener('popstate', () => {
  if (location.hash.startsWith('#sync=')) return;               // a link from the other device, opened in here: that is no way back (see invited)
  if (document.getElementById('grown').open) { document.getElementById('grown').close(); history.pushState({ in: 1 }, ''); return; }
  if (app.now instanceof Title || app.now instanceof Home) { history.back(); return; }
  history.pushState({ in: 1 }, '');
  if (petOf(app.state)) app.home(false); else app.title();
});
// (Not only after the first tap: on the Home Screen there is nothing to go back to, so the game stays, and needs this again.)
document.addEventListener('pointerup', () => { if (!history.state || !history.state.in) history.pushState({ in: 1 }, ''); }, { capture: true });

// ---- the screen stays on while somebody plays ----
let awake = null;
let used = Date.now();
document.addEventListener('pointerdown', () => { used = Date.now(); }, { passive: true });
setInterval(async () => {
  const wanted = !document.hidden && Date.now() - used < 120e3 && !asleep(app.state);
  if (!wanted && awake) { awake.release().catch(() => {}); awake = null; } else if (wanted && !awake && navigator.wakeLock) {
    try { const got = await navigator.wakeLock.request('screen'); awake = got; got.addEventListener('release', () => { if (awake === got) awake = null; }); } catch (err) { used = 0; /* a low battery says no */ }
  }
}, 5000);

app.heard();
load();
withMusic(() => !nobody());
voices().then(setOwn, () => { /* no storage, no voices */ });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});      // so that the pets are not cleared away
app.title();
// A link or a QR code from another device of the family: the key is taken out of the address at once, and shown to a grown-up.
function invited() {
  if (!location.hash.startsWith('#sync=')) return;
  const key = keyIn(location.hash);
  history.replaceState(history.state, '', location.pathname + location.search);
  if (key) grownUps(app, key);
}
window.addEventListener('hashchange', invited);
invited();
sync.now();
if (/[?&]test\b/.test(location.search)) window.pets = { app, play, buy, read };       // for the tests in a browser

// A copy for use without the internet. A newer version takes over once this page has everything it needs.
// An app on the Home Screen is seldom really closed. So it asks for a newer version by itself, and begins anew with it when
// nothing is lost by that: at the cover, when it comes back after a while, or when it lies about at home. (The coins in the
// row of five are only known to this page: so a round that has begun goes on, unless it was left for long.)
let newer = false;
let left = 0;                            // when it was last put away
function anew() {
  const { now } = app;
  if (!newer || document.getElementById('grown').open || location.hash.startsWith('#sync=')) return;
  const waits = now instanceof Title ? !now.started && document.activeElement.tagName !== 'INPUT' : now instanceof Home ? nobody() && !now.busy : false;
  const away = left ? Date.now() - left : 0;
  if (waits || away > (app.going || app.spelling ? 10 * 60e3 : now instanceof Pay || now instanceof Party ? Infinity : 20e3)) { newer = false; location.reload(); }
}
if ('serviceWorker' in navigator && /(^|\.)(github\.io|localhost)$/.test(location.hostname)) {
  const loaded = new Promise((ready) => {
    const soon = () => setTimeout(ready, 1500);
    if (document.readyState === 'complete') soon();
    else window.addEventListener('load', soon, { once: true });
  });
  // Only when the voice is here: both load the same two megabytes, and on a slow line the child would wait twice as long.
  const had = navigator.serviceWorker.controller;            // (the very first copy is no news)
  if (had) navigator.serviceWorker.addEventListener('controllerchange', () => { newer = true; anew(); });
  let looked = Date.now();
  const look = () => { if (document.hidden || Date.now() - looked < 15 * 60e3) return; looked = Date.now(); navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update()).catch(() => {}); };
  setInterval(() => { look(); anew(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { left = Date.now(); return; } anew(); left = 0; look(); });
  Promise.race([load(), new Promise((ok) => { setTimeout(ok, 60e3); })]).then(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })).then(async (reg) => {
    await Promise.all([loaded, document.fonts.ready]);
    const swap = () => { if (reg.waiting) reg.waiting.postMessage('take-over'); };
    const watch = (worker) => worker && worker.addEventListener('statechange', swap);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    swap();
  }).catch(() => { /* it needs the internet, then */ });
}
