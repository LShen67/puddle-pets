// Puddle Pets: the page for grown-ups. A small lock, held for two seconds, opens it.

import { make } from './stage.js';
import { ICON } from './props.js';
import { asleep, fresh, wakeUp } from './state.js';
import { within } from './sums.js';

const $ = (id) => document.getElementById(id);
const HOLD = 1500;

/** The lock. Small fingers tap it; only a finger that stays opens the page. */
export function lock(open) {
  const b = make('button.lock', { 'aria-label': 'For grown-ups: hold for two seconds' }, `${ICON.lock}<svg class="around" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/></svg><span>Hold for grown-ups</span>`);
  let timer = null;
  const stop = () => { clearTimeout(timer); timer = null; b.classList.remove('holding'); };
  const start = (ev) => {
    if (ev.button) return;
    stop();
    b.classList.add('holding', 'told');
    // another finger may have left this screen meanwhile: then the lock is gone, and nobody tells it that its finger was lifted
    timer = setTimeout(() => { stop(); if (b.isConnected) open(); }, HOLD);
  };
  b.addEventListener('pointerdown', (ev) => { if (ev.pointerId !== undefined && b.hasPointerCapture && b.hasPointerCapture(ev.pointerId)) b.releasePointerCapture(ev.pointerId); start(ev); });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
  b.addEventListener('click', (ev) => { if (ev.detail === 0) open(); });      // a keyboard, or a screen reader
  b.addEventListener('contextmenu', (ev) => ev.preventDefault());
  return b;
}

/** How well a sum is known: 0 not met, 1 hard, 2 getting there, 3 knows it */
export const level = (x) => (!x ? 0 : x.due ? 1 : x.ok >= 2 && x.ok / x.n >= 0.6 ? 3 : 2);

let sure = 0;                            // when "Really?" was asked. (Out here, as the buttons below are told only once what to do)
let before = null;                       // how far the child was: a grown-up who tries all the choices changes nothing by it
export function grownUps(app) {
  const d = $('grown');
  const { state } = app;
  const remember = () => { const { sums, stage, run, slips } = app.state; if (!before || before.sums !== sums) before = { sums, stage, run, slips }; };
  const draw = () => {
    const s = app.state;
    $('g-name').value = s.set.name;
    d.querySelector(`[name="g-upto"][value="${s.set.upto}"]`).checked = true;
    d.querySelector(`[name="g-nap"][value="${s.set.nap}"]`).checked = true;
    $('g-voice').checked = s.set.voice;
    $('g-sounds').checked = s.set.sounds;
    $('g-wake').hidden = !asleep(s);
    const knows = Object.values(s.seen).filter((x) => level(x) === 3).length;
    const top = [3, 5, 5, 7, 10, 10, 10][s.stage];
    $('g-sums').textContent = s.sums ? `${s.sums} ${s.sums === 1 ? 'sum' : 'sums'} done. Now: answers up to ${top}. ${knows} of the 45 sums are known well.` : 'Nothing yet. Play a round of five sums first.';
    // all sums to ten: the first number downwards, the second across
    let cells = '<i class="h"></i>';
    for (let b = 1; b <= 9; b += 1) cells += `<i class="h">+${b}</i>`;
    for (let a = 1; a <= 9; a += 1) {
      cells += `<i class="h">${a}</i>`;
      for (let b = 1; b <= 9; b += 1) { const x = s.seen[`${a}+${b}`]; cells += a + b > 10 ? '<i></i>' : `<i class="k${level(x)}" title="${a} + ${b} = ${a + b}${x ? `: right at the first try ${x.ok} of ${x.n}` : ''}">${a + b}</i>`; }
    }
    $('g-chart').innerHTML = cells;
    $('g-chart').setAttribute('aria-label', `${knows} of 45 sums are known well`);
    const days = Array.from({ length: 7 }, (_, i) => { const t = new Date(); t.setDate(t.getDate() - 6 + i); return [t.toLocaleDateString('en-GB', { weekday: 'short' }), s.days[`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`] || 0]; });
    const most = Math.max(10, ...days.map((x) => x[1]));
    $('g-days').innerHTML = days.map(([name, n]) => `<span><b>${n || ''}</b><i style="height:${Math.round((n / most) * 54)}px"></i>${name}</span>`).join('');
    $('g-days').setAttribute('aria-label', `Sums in the last seven days: ${days.map(([name, n]) => `${name} ${n}`).join(', ')}`);
    $('g-reset').textContent = 'Start all over';
    sure = 0;
  };
  remember();
  if (!d.dataset.ready) {
    d.dataset.ready = '1';
    $('g-name').addEventListener('input', () => { app.state.set.name = $('g-name').value.trim(); app.save(); });
    d.addEventListener('change', (ev) => {
      if (ev.target.id === 'g-name') return;             // kept while typing. And Safari loses the next tap when the page is drawn anew under the finger
      const s = app.state;
      if (ev.target.name === 'g-upto') { s.set.upto = ev.target.value === 'grow' ? 'grow' : +ev.target.value; const was = s.stage; s.stage = within(before.stage, s.set.upto); const same = s.stage === before.stage; s.run = same ? before.run : 0; s.slips = same ? before.slips : 0; if (was !== s.stage) app.forget(); }
      if (ev.target.name === 'g-nap') s.set.nap = +ev.target.value;
      if (ev.target.id === 'g-voice') s.set.voice = ev.target.checked;
      if (ev.target.id === 'g-sounds') s.set.sounds = ev.target.checked;
      app.save();
      app.heard();
      const keep = d.scrollTop; draw(); d.scrollTop = keep;
    });
    $('g-wake').addEventListener('click', () => { wakeUp(app.state); app.save(); draw(); });
    $('g-reset').addEventListener('click', () => {
      if (!sure) { sure = Date.now(); $('g-reset').textContent = 'Really? All coins and pets go. Tap again'; return; }
      if (Date.now() - sure < 1000) return;            // a double tap is not an answer: nobody has read the question yet
      const { set } = app.state;
      app.reset({ ...fresh(), set, stage: within(0, set.upto) });
      before = null; remember();
      draw();
    });
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    d.addEventListener('close', () => app.back());
  }
  app.hold();
  draw();
  d.showModal();
  d.scrollTop = 0;
  return state;
}
