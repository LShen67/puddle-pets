// Puddle Pets: the page for grown-ups. A small lock, held for two seconds, opens it.

import { make } from './stage.js';
import { ICON } from './props.js';
import { asleep, fresh, wakeUp } from './state.js';
import { LESS, within, withinLess } from './sums.js';
import { APPLE, hearIt, hearOwn, newOwn, setOwn, tryOut } from './audio.js';
import { ORDER, soundOf, SPELL, WORDS } from './letters.js';
import { keyPage } from './sync.js';
import { newName } from './share.js';
import { add, kept, MOST, record, remove, removeAll } from './voices.js';
import qrcode from './vendor/qrcode.js';

const $ = (id) => document.getElementById(id);
const HOLD = 1500;

/** The lock. Small fingers tap it; only a finger that stays opens the page. */
/** bad: the sync needs a grown-up, so there is a dot on it */
export function lock(open, bad = false) {
  const b = make(`button.lock${bad ? '.bad' : ''}`, { 'aria-label': 'For grown-ups: hold for two seconds' }, `${ICON.lock}<svg class="around" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/></svg><span>Hold for grown-ups</span>`);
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

const PARTS = ['progress', 'letters', 'sums', 'voice', 'sync'];
/** One of the five parts of the page. */
function part(which) {
  for (const p of PARTS) { $(`g-part-${p}`).hidden = p !== which; $(`g-tab-${p}`).setAttribute('aria-selected', String(p === which)); $(`g-tab-${p}`).tabIndex = p === which ? 0 : -1; }
  $('grown').scrollTop = 0;
}

let sure = 0;                            // when "Really?" was asked. (Out here, as the buttons below are told only once what to do)
let before = null;                       // how far the child was: a grown-up who tries all the choices changes nothing by it
/** News from the other device while this page is open: the child is as far as it says, unless it is only the choice here that holds it back. */
const catchOn = ({ sums, stage, run, slips, less, set }) => { if (before && (stage !== within(before.stage, set.upto) || less.stage !== withinLess(before.less.stage, set.upto))) before = { sums, stage, run, slips, less: { ...less } }; };
let minus = false;                       // which chart is shown
/** invited: a key that came with a link from another device */
export function grownUps(app, invited = '') {
  const d = $('grown');
  const { state } = app;
  const remember = () => { const { sums, stage, run, slips, less } = app.state; if (!before || before.sums !== sums) before = { sums, stage, run, slips, less: { ...less } }; };
  const draw = () => {
    const s = app.state;
    $('g-name').value = s.set.name;
    d.querySelector(`[name="g-upto"][value="${s.set.upto}"]`).checked = true;
    d.querySelector(`[name="g-nap"][value="${s.set.nap}"]`).checked = true;
    d.querySelector(`[name="g-less"][value="${s.set.less}"]`).checked = true;
    $('g-voice').checked = s.set.voice;
    $('g-sounds').checked = s.set.sounds;
    $('g-music').checked = s.set.music;
    $('g-wake').hidden = !asleep(s);
    const sign = minus ? '-' : '+';
    const knows = Object.entries(s.seen).filter(([key, x]) => key.includes(sign) && level(x) === 3).length;
    const top = minus ? LESS[s.less.stage].top : [3, 5, 5, 7, 10, 10, 10][s.stage];
    $('g-sums').textContent = s.sums ? `${s.sums} ${s.sums === 1 ? 'sum' : 'sums'} done. ${minus ? `Taking away: now from up to ${top}` : `Adding: now answers up to ${top}`}. ${knows} of these 45 are known well.` : 'Nothing yet. Play a round of five sums first.';
    for (const [id, on] of [['g-plus', !minus], ['g-minus', minus]]) $(id).setAttribute('aria-pressed', String(on));
    // all sums to ten: the first number downwards, the second across
    let cells = '<i class="h"></i>';
    for (let b = 1; b <= 9; b += 1) cells += `<i class="h">${minus ? '−' : '+'}${b}</i>`;
    for (let a = minus ? 2 : 1; a <= (minus ? 10 : 9); a += 1) {
      cells += `<i class="h">${a}</i>`;
      for (let b = 1; b <= 9; b += 1) { const x = s.seen[`${a}${sign}${b}`]; const is = minus ? a - b : a + b; cells += is > 10 || is < 1 ? '<i></i>' : `<i class="k${level(x)}" title="${a} ${minus ? '−' : '+'} ${b} = ${is}${x ? `: right at the first try ${x.ok} of ${x.n}` : ''}">${is}</i>`; }
    }
    $('g-chart').innerHTML = cells;
    $('g-chart').setAttribute('aria-label', `${knows} of 45 sums are known well`);
    const { open, seen } = s.abc;
    const read = SPELL.filter((w) => seen[w] && seen[w].ok);
    $('g-abc').textContent = open ? `${open} of ${ORDER.length} letters met.${read.length ? ` Words read: ${read.join(', ')}.` : ''}` : 'Not begun yet. Tap the purple button with the letter blocks at home.';
    $('g-abc-voice').hidden = s.set.voice;
    $('g-letters').innerHTML = ORDER.map((c, i) => `<button type="button" class="k${i >= open ? 0 : seen[c] ? level(seen[c]) : 2}" data-l="${c}" aria-label="Hear ${c}">${c}</button>`).join('');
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
    PARTS.forEach((p, i) => {
      $(`g-tab-${p}`).addEventListener('click', () => part(p));
      $(`g-tab-${p}`).addEventListener('keydown', (ev) => { const step = { ArrowRight: 1, ArrowLeft: PARTS.length - 1 }[ev.key]; if (!step) return; const to = PARTS[(i + step) % PARTS.length]; part(to); $(`g-tab-${to}`).focus(); });
    });
    $('g-name').addEventListener('input', () => { app.state.set.name = $('g-name').value.trim(); app.save(); });
    d.addEventListener('change', (ev) => {
      if (['g-name', 'g-key', 'g-share'].includes(ev.target.id)) return;             // kept while typing. And Safari loses the next tap when the page is drawn anew under the finger
      const s = app.state;
      if (ev.target.name === 'g-upto') { s.set.upto = ev.target.value === 'grow' ? 'grow' : +ev.target.value; const was = s.stage; s.stage = within(before.stage, s.set.upto); const same = s.stage === before.stage; s.run = same ? before.run : 0; s.slips = same ? before.slips : 0; const now = withinLess(before.less.stage, s.set.upto); if (was !== s.stage || now !== s.less.stage) app.forget(); s.less = now === before.less.stage ? { ...before.less } : { stage: now, run: 0, slips: 0 }; }
      if (ev.target.name === 'g-less') { s.set.less = +ev.target.value; app.mix(); }
      if (ev.target.name === 'g-nap') s.set.nap = +ev.target.value;
      if (ev.target.id === 'g-voice') s.set.voice = ev.target.checked;
      if (ev.target.id === 'g-sounds') s.set.sounds = ev.target.checked;
      if (ev.target.id === 'g-music') s.set.music = ev.target.checked;
      app.save();
      app.heard();
      const keep = d.scrollTop; draw(); d.scrollTop = keep;
    });
    for (const [id, on] of [['g-plus', false], ['g-minus', true]]) $(id).addEventListener('click', () => { minus = on; const at = d.scrollTop; draw(); d.scrollTop = at; });
    $('g-letters').addEventListener('click', (ev) => { const c = ev.target.dataset.l; if (c) hearIt(`l.${soundOf(c)}`, `l.${soundOf(c)}`, `w.${WORDS[c][0]}`); });
    $('g-wake').addEventListener('click', () => { wakeUp(app.state); app.save(); draw(); });
    $('g-reset').addEventListener('click', () => {
      if (!sure) { sure = Date.now(); $('g-reset').textContent = `Really? Pets, coins, the name and all settings go${app.sync.isOn() ? ', on every device' : ''}${takes.length ? `, and your ${takes.length === 1 ? 'recording' : 'recordings'}${takes.some((v) => app.share.known(v.name)) ? '' : ' on this one'}` : ''}. Tap again`; return; }
      if (Date.now() - sure < 1000) return;            // a double tap is not an answer: nobody has read the question yet
      app.reset(fresh());
      if (takes.length) removeAll().then((names) => { gone(app, names); return showTakes(app); }).catch(() => {});
      before = null; remember();
      draw();
      $('g-reset').textContent = app.sync.isOn() ? 'Done. The other device follows when it is open' : 'Done. Everything is new';
    });
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    d.addEventListener('close', () => { $('g-key').value = ''; $('g-qr').hidden = true; $('g-code').replaceChildren(); $('g-heard').textContent = ''; if (taking) taking.cancel(); app.back(); });
    syncing(app, draw);
    hearing();
    recording(app);
  }
  app.hold();
  draw();
  if (!d.open) d.showModal();            // (a link from the other device can come while it is open)
  // it opens where a grown-up is needed: a key that came with a link, or a sync that has stopped; else with how it is going
  part(invited || app.sync.status().status === 'trouble' ? 'sync' : 'progress');
  drawSync(app, invited);
  $('g-mine-say').textContent = '';
  showTakes(app).catch(() => {});
  return state;
}

// ---- is there no sound? ----
function hearing() {
  $('g-hear').addEventListener('click', async () => {
    $('g-heard').textContent = 'Listen…';
    const runs = await tryOut();
    $('g-heard').textContent = `${runs ? 'You should have heard a tune, and now "Hello!". If not, turn the volume up' : 'This device does not let the app make a sound at the moment. Close the app completely and open it again. Also turn the volume up'}${APPLE ? ' and switch off silent mode. With version 26.0 or 26.1, apps on the Home Screen of an iPad or iPhone lose their sound after the first time: update it in Settings, General, Software Update. Until then, play in Safari.' : '.'}`;
  });
}

// ---- the family's own voices ----
let takes = [];                          // all there are
let taking = null;                       // the one that is being recorded
/** Deleted here: then on the others as well, as long as they belong together. */
function gone(app, names) { if (app.sync.isOn()) { app.share.deleted(names); app.sync.changed(); } }
let drawn = '';                          // what the list shows
const shows = (app, list) => JSON.stringify(list.map((v) => [v.id, app.share.known(v.name)]));
async function showTakes(app) {
  const list = await kept();
  setOwn(list);
  takes = list;
  drawn = shows(app, list);
  $('g-record').hidden = takes.length >= MOST && !taking;
  $('g-takes').replaceChildren(...list.map(({ id, name, seconds }, i) => {
    const everywhere = app.share.known(name);
    const hear = make('button', { type: 'button', 'aria-label': `Listen to recording ${i + 1}` }, `▶ Recording ${i + 1} <small>${Math.max(1, Math.round(seconds))} s</small>`);
    const del = make('button.gone', { type: 'button', 'aria-label': `Delete recording ${i + 1}` }, '×');
    hear.addEventListener('click', () => hearOwn(id));
    del.addEventListener('click', () => { if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = everywhere ? 'Delete everywhere?' : 'Delete?'; return; } remove(id).then((was) => { gone(app, [was]); return showTakes(app); }).catch(() => {}); });
    return make('div.take', {}, [hear, del, ...(everywhere ? [make('span.both', {}, '✓ shared')] : [])]);
  }));
  drawShare(app);
}
function drawShare(app) {
  const on = app.sync.isOn();
  const waiting = takes.filter((v) => !app.share.known(v.name)).length;
  $('g-share-box').hidden = !on;
  $('g-share').checked = app.share.on();
  const { status } = app.sync.status();
  const full = takes.length >= MOST && !taking ? 'Four is the most. Delete one to record a new one. ' : '';
  $('g-share-say').textContent = full + (!on ? (takes.length ? 'To hear them on your other device as well, switch on Sync first.' : '') : !app.share.on() || !waiting ? '' : status === 'trouble' ? 'They wait until the sync works again: see the Sync tab.' : app.share.failed() || status === 'waiting' ? 'They could not be sent just now. The app tries again by itself.' : 'They are on their way …');
}
function recording(app) {
  const b = $('g-record');
  $('g-share').addEventListener('change', () => { app.share.share($('g-share').checked); drawShare(app); if ($('g-share').checked) app.sync.now(); });
  document.addEventListener('shared', () => { if ($('grown').open) kept().then((list) => (shows(app, list) !== drawn && !$('g-takes').querySelector('[data-sure]') ? showTakes(app) : drawShare(app))).catch(() => {}); });
  const say = (text) => { $('g-mine-say').textContent = text; };
  b.addEventListener('click', async () => {
    if (taking) { taking.stop(); return; }
    say('Waiting for the microphone. If you are asked, allow it.');
    const mine = taking = record((s) => { b.textContent = `Stop (${s})`; b.classList.add('on'); say('Speak now: "Well done!"'); });
    try {
      const pcm = await mine.sound;
      if (!pcm) { if ($('grown').open) say('Nothing was heard. Hold the device closer, and try again.'); } else { newOwn(await add(pcm, newName())); app.share.made(); app.sync.changed(); say('Done. Tap ▶ to listen. It is heard after the next right answer, and then now and again.'); }
    } catch (err) {
      say(err.name === 'NotAllowedError' ? 'The microphone is not allowed for this app. Allow it in the settings of this device or browser, and try again.' : err.name === 'NotFoundError' ? 'No microphone was found.' : err.name === 'NotSupportedError' ? 'This browser cannot record.' : 'That did not work. Please try again.');
    }
    taking = null;
    b.textContent = 'Record'; b.classList.remove('on');
    await showTakes(app).catch(() => {});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && taking) taking.cancel(); });
}

// ---- the same pet on two devices ----
const ago = (at) => { const m = Math.round((Date.now() - at) / 60e3); return !at ? '' : m < 1 ? 'Last synced just now.' : m < 60 ? `Last synced ${m} ${m === 1 ? 'minute' : 'minutes'} ago.` : `Last synced ${new Date(at).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`; };

function drawSync(app, invited) {
  const { on, status, words, at } = app.sync.status();
  const bad = on && status === 'trouble';
  $('g-tab-sync').classList.toggle('bad', bad);
  $('g-sync-on').hidden = !on;
  $('g-sync-off').hidden = on && !bad;
  $('g-sync-say').textContent = !on ? '' : status === 'busy' ? 'Syncing…' : status === 'idle' ? `Sync is on. ${ago(at)}` : words;
  $('g-sync-say').classList.toggle('bad', bad);
  drawShare(app);
  if (invited === undefined) return;
  $('g-sync-wrong').textContent = '';
  $('g-ask').hidden = true;
  $('g-key').value = invited;
  // On an iPad the link opens in Safari, but the app on the Home Screen keeps its things apart from Safari.
  const apart = APPLE && !navigator.standalone;
  $('g-invited').hidden = !invited;
  $('g-steps').hidden = !!invited;
  $('g-invited-say').textContent = apart ? 'The key from your other device is here. This page is Safari, and the app on the Home Screen keeps its own pet. So copy the key, open Games for Leo from its icon, hold the lock there, and paste it under "Same pet on two devices".' : 'The key from your other device is here. Tap Connect, and the same pet lives on this device as well.';
  $('g-copy-key').hidden = !apart;
}

function syncing(app, draw) {
  const { sync } = app;
  $('g-page').href = keyPage(sync.store);
  const copy = async (b, text) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch (err) { b.textContent = 'That did not work'; } setTimeout(() => { b.textContent = was; }, 2500); };
  const link = () => `${location.origin}${location.pathname.replace(/index\.html$/, '')}#sync=${encodeURIComponent(sync.key())}`;
  const connect = async (how) => {
    const b = $('g-connect');
    if (b.disabled) return;
    b.disabled = true; $('g-sync-wrong').textContent = ''; b.textContent = 'Connecting…';
    $('g-ask').hidden = true;
    const wrong = await sync.connect($('g-key').value, how);
    b.disabled = false; b.textContent = 'Connect';
    if (wrong.coins !== undefined) {
      const { pets, coins } = wrong;
      $('g-ask-say').textContent = `One of your devices was started all over, but there ${pets === 1 ? 'is' : 'are'} still ${pets || 'no'} ${pets === 1 ? 'pet' : 'pets'} and ${coins || 'no'} ${coins === 1 ? 'coin' : 'coins'} from before. What shall count?`;
      $('g-ask').hidden = false;
      return;
    }
    $('g-sync-wrong').textContent = wrong;
    if (wrong) return;
    $('g-key').value = '';
    draw(); drawSync(app);
  };
  $('g-connect').addEventListener('click', () => connect());
  $('g-ask-keep').addEventListener('click', () => connect('keep'));
  $('g-ask-new').addEventListener('click', () => connect('new'));
  $('g-key').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); connect(); } });
  $('g-copy-key').addEventListener('click', () => copy($('g-copy-key'), $('g-key').value));
  $('g-sync-now').addEventListener('click', () => sync.now());
  $('g-sync-add').addEventListener('click', () => {
    const open = $('g-qr').hidden;
    $('g-qr').hidden = !open;
    if (!open) { $('g-code').replaceChildren(); return; }
    const q = qrcode(0, 'M'); q.addData(link()); q.make();
    $('g-code').innerHTML = q.createSvgTag({ cellSize: 4, margin: 12, scalable: true });
  });
  $('g-copy-link').addEventListener('click', () => copy($('g-copy-link'), sync.key()));
  $('g-sync-stop').addEventListener('click', () => { sync.leave(); $('g-qr').hidden = true; $('g-code').replaceChildren(); drawSync(app, ''); });
  document.addEventListener('synced', () => { if ($('grown').open) { catchOn(app.state); if (sync.status().status === 'idle' && document.activeElement !== $('g-name')) { const at = $('grown').scrollTop; const asked = sure; if (!asked) draw(); $('grown').scrollTop = at; } drawSync(app); } });
}
