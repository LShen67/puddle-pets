// Puddle Pets: the stage. Making things, moving them, and scenes that can be left at any moment without leaving anything behind.

import { lasts, say, silent } from './audio.js';
import { ell, path, splash, star } from './props.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hurry = () => window.petsHurry || 1;                        // only the tests are in a hurry
export const still = () => calm.matches;

/** make('button.card', { 'aria-label': 'three' }, inside) -> an element; inside may be HTML or elements */
export function make(what, more = {}, inside = '') {
  const [tag, ...classes] = what.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (tag === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(more)) if (k === 'style') el.style.cssText = v; else el.setAttribute(k, v);
  if (typeof inside === 'string') el.innerHTML = inside; else el.append(...[].concat(inside));
  return el;
}

/** It sinks in under the finger, and stays down long enough to be seen. (Only the looks; the styles know "down".) */
function press(el) {
  const from = Date.now();
  el.classList.add('down');
  const up = () => { for (const e of ['pointerup', 'pointercancel']) window.removeEventListener(e, up); setTimeout(() => el.classList.remove('down'), Math.max(0, 130 - (Date.now() - from))); };
  for (const e of ['pointerup', 'pointercancel']) window.addEventListener(e, up);
}

/**
 * What a finger does, right when it touches: small children press long, slide a little, or use the whole hand. A mouse and
 * a keyboard work as well. Only one call for each touch.
 */
export function onTap(el, fn) {
  let touched = 0;
  el.addEventListener('pointerdown', (ev) => { if (ev.button) return; touched = ev.timeStamp; if (!el.disabled) { press(el); fn(ev); } });
  el.addEventListener('click', (ev) => { if (ev.detail === 0 && ev.timeStamp - touched > 700 && !el.disabled) fn(ev); });      // from the keyboard
}

// Was the tablet put down? Then nobody calls out again and again, until it is touched once more.
let used = Date.now();
for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => { used = Date.now(); }, { capture: true, passive: true });
export const nobody = () => Date.now() - used > 60e3;

export const GONE = Symbol('the scene is over');
/** One scene. When another one begins, whatever this one still wanted to do just never happens. */
export class Scene {
  constructor(el) { this.el = el; this.on = true; this.ends = []; }

  end() { if (!this.on) return; this.on = false; for (const f of this.ends.splice(0)) f(); }

  atEnd(f) { if (this.on) this.ends.push(f); else f(); }

  check() { if (!this.on) throw GONE; }

  /** Waits for a promise, or for so many milliseconds. Stops right here when the scene is over meanwhile. */
  async wait(what) {
    const r = await (typeof what === 'number' ? new Promise((ok) => { const t = setTimeout(ok, what / hurry()); this.atEnd(() => { clearTimeout(t); ok(); }); }) : what);
    this.check();
    return r;
  }

  say(id) { return this.wait(say(id)); }

  /** Until nobody speaks any more. What the app says by itself waits for what a child has just asked for. */
  silent() { return this.wait(silent()); }

  /** Starts a part of it that goes on by itself. */
  run(fn) { fn(this).catch((err) => { if (err !== GONE) throw err; }); }
}
export const pause = lasts;

// ---- moving ----
const ease = { out: 'cubic-bezier(.2,.8,.3,1)', in: 'cubic-bezier(.5,0,.9,.5)', bounce: 'cubic-bezier(.3,1.7,.5,1)', line: 'linear' };
/** So long a movement really takes: with less movement it is short. */
export const takes = (ms) => (still() ? Math.min(ms, 160) : ms);
/** -> a promise that is kept when it has arrived (or was taken away) */
export function animate(el, frames, ms, more = {}) {
  if (!el || !el.animate) return Promise.resolve();
  const a = el.animate(frames, { duration: takes(ms) / hurry(), easing: ease[more.ease] || more.ease || 'ease', fill: more.fill || 'none', delay: still() ? 0 : (more.delay || 0) / hurry(), iterations: still() ? 1 : more.times || 1 });
  return a.finished.then(() => {}, () => {});
}
/** Moves something from where it is to the place of another thing, in an arc, as if it jumped. */
export function fly(el, to, { high = 0.35, ms = 460, turn = 0, grow = true } = {}) {
  for (const a of el.getAnimations ? el.getAnimations() : []) if (a.effect.getComputedTiming().endTime !== Infinity) a.finish();          // somebody was quick: it was still coming in. (What glows has no end.)
  const a = el.getBoundingClientRect();
  const b = to.getBoundingClientRect ? to.getBoundingClientRect() : to;
  if (!a.width || !b.width) return Promise.resolve();
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const s = grow ? b.width / a.width : 1;
  const up = Math.max(40, Math.hypot(dx, dy) * high);
  const at = (t) => `translate(${(dx * t).toFixed(1)}px, ${(dy * t - up * 4 * t * (1 - t)).toFixed(1)}px) scale(${(1 + (s - 1) * t).toFixed(3)}) rotate(${(turn * t).toFixed(1)}deg)`;
  const steps = still() ? [0, 1] : [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1];
  return animate(el, steps.map((t) => ({ transform: at(t), offset: t })), ms, { ease: 'line' });
}
export const bounce = (el, ms = 420) => animate(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.14,.88)' }, { transform: 'scale(.92,1.12) translateY(-8%)' }, { transform: 'scale(1.04,.97)' }, { transform: 'scale(1)' }], ms);
export const wobble = (el) => animate(el, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], 420);
export const popIn = (el, delay = 0) => animate(el, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], 380, { delay, fill: 'backwards', ease: 'out' });

// ---- from one screen to the next ----
let finger = { x: 0, y: 0, at: -1e9 };
document.addEventListener('pointerdown', (ev) => { finger = { x: ev.clientX, y: ev.clientY, at: Date.now() }; }, { capture: true, passive: true });
/** All of the screen but a puddle: its edge is a ring of points, never quite round, and always the same number, so that it can grow. */
const hole = (W, H, x, y, r) => { const ring = Array.from({ length: 91 }, (_, i) => { const a = ((i % 90) / 90) * Math.PI * 2; const far = r * (1 + 0.08 * Math.sin(a * 3 + 1) + 0.055 * Math.sin(a * 7)); return `${(x + Math.cos(a) * far).toFixed(1)}px ${(y + Math.sin(a) * far * 0.92).toFixed(1)}px`; }); return `polygon(evenodd, 0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px, 0px 0px, ${ring.join()})`; };
/**
 * The new screen shows through a puddle that grows in the old one, from where the finger was, with a bright edge of water.
 * The new one lies there complete and takes every tap from the first moment; the old one is only a picture above it, for half a second.
 */
export function opens(host, old) {
  const { left, top, width: W, height: H } = host.getBoundingClientRect();
  const there = Date.now() - finger.at < 1600;
  const [x, y] = there ? [finger.x - left, finger.y - top] : [W / 2, H / 2];
  const all = (Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) / 0.92) * 1.17;
  const water = make('i.water');
  old.classList.add('past');
  old.setAttribute('aria-hidden', 'true');
  host.append(water, old);
  const grows = (el, more) => animate(el, [{ clipPath: hole(W, H, x, y, 0) }, { clipPath: hole(W, H, x, y, all * more) }], 480, { ease: 'cubic-bezier(.5,.05,.6,.95)', fill: 'both' });
  grows(old, 1.18);
  return grows(water, 1).then(() => { old.remove(); water.remove(); });
}

// ---- drops, confetti, hearts: things that fly off and are gone ----
const bit = (kind, colour) => {
  if (kind === 'drop') return `<svg viewBox="0 0 20 20">${ell(10, 10, 8, 9, colour)}</svg>`;
  if (kind === 'paper') return `<svg viewBox="0 0 20 20">${path('M4 3 L17 5 L15 17 L3 15 Z', colour)}</svg>`;
  if (kind === 'ring') return `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="2"/></svg>`;
  return star('yellow');
};
/** A burst from the middle of a rectangle. */
export function burst(scene, rect, { kind = 'drop', colours = ['#96653F'], n = 9, size = 15, far = 90, up = 90, ms = 620 } = {}) {
  if (still()) return;
  const host = scene.el.getBoundingClientRect();
  const x = rect.left + rect.width / 2 - host.left;
  const y = rect.top + rect.height / 2 - host.top;
  for (let i = 0; i < n; i += 1) {
    const s = size * (0.6 + Math.random() * 0.8);
    const el = make('i.bit', { style: `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px` }, bit(kind, colours[i % colours.length]));
    scene.el.append(el);
    const a = (Math.random() - 0.5) * 2;
    const h = up * (0.5 + Math.random() * 0.7);
    animate(el, [{ transform: 'translate(0,0) scale(.6)' }, { transform: `translate(${a * far * 0.55}px, ${-h}px) scale(1) rotate(${a * 120}deg)`, offset: 0.42, easing: 'ease-in' }, { transform: `translate(${a * far}px, ${h * 0.5}px) scale(.7) rotate(${a * 300}deg)`, opacity: 0.2 }], ms * (0.8 + Math.random() * 0.5), { ease: 'ease-out' }).then(() => el.remove());
  }
}
export function confetti(scene, n = 46) {
  if (still()) return;
  const { width, height } = scene.el.getBoundingClientRect();
  for (let i = 0; i < n; i += 1) {
    const s = 9 + Math.random() * 12;
    const el = make('i.bit', { style: `left:${Math.random() * width}px;top:-30px;width:${s}px;height:${s}px` }, i % 7 ? bit('paper', ['#F2604B', '#FFCB3D', '#3E9BD6', '#62BD68', '#F595A9', '#8A78C9'][i % 6]) : bit('star'));
    scene.el.append(el);
    animate(el, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${(Math.random() - 0.5) * 160}px, ${height + 60}px) rotate(${(Math.random() - 0.5) * 1400}deg)` }], 1900 + Math.random() * 1500, { delay: Math.random() * 900, fill: 'backwards', ease: 'cubic-bezier(.3,.2,.7,.9)' }).then(() => el.remove());
  }
}
/** Mud on the screen itself. It slides down and is gone. */
export function mudOnScreen(scene, n = 7) {
  if (still()) return;
  const { width, height } = scene.el.getBoundingClientRect();
  for (let i = 0; i < n; i += 1) {
    const s = Math.min(width, height) * (0.16 + Math.random() * 0.2);
    const el = make('i.bit.mudsplat', { style: `left:${Math.random() * (width - s)}px;top:${Math.random() * (height * 0.66 - s * 0.5)}px;width:${s}px;height:${s}px` }, splash(i % 2 ? '#8A5A3C' : '#96653F'));
    scene.el.append(el);
    const turn = Math.random() * 360;
    animate(el, [{ transform: `scale(0) rotate(${turn}deg)` }, { transform: `scale(1.15) rotate(${turn}deg)`, offset: 0.1 }, { transform: `scale(1) rotate(${turn}deg)`, offset: 0.16, opacity: 1 }, { transform: `translateY(14px) scale(1) rotate(${turn}deg)`, offset: 0.6, opacity: 1 }, { transform: `translateY(${height * 0.3}px) scale(.9) rotate(${turn}deg)`, opacity: 0 }], 1900, { delay: i * 130, fill: 'backwards' }).then(() => el.remove());
  }
}
