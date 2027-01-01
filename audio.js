// Puddle Pets: everything that is heard. The storyteller's sentences are recordings (voice/); pops, splashes and coins are
// made here. Nothing ever waits for the sound: with the sound off, or asleep, the game goes on at the same pace.

let ctx = null;
let out = null;                          // everything goes through here
let wanted = { voice: true, sounds: true };
export const settings = (s) => { wanted = s; if (!s.voice) hush(); };

/** iPads and iPhones: a new iPad says that it is a Mac, but no Mac can be touched. */
export const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// Apple's sound system can get stuck when an app comes back from the background: it says that it runs, or that it will, and
// stays silent. So it is never put to sleep there and woken again. It is closed, and the next tap makes a new one.
let seen = null;                         // how far the clock of the sound was at the last tap
let asked = 0;                           // since when it has been asked to wake
let hum = null;
let mic = false;                         // while a grown-up records: nothing else sounds
function build() {
  const Kind = window.AudioContext || window.webkitAudioContext;
  if (!Kind) return;
  // iPhones and iPads mute web pages in silent mode, unless a page says that it plays media. Somebody who can't read needs the voice.
  if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (err) { /* an older one */ } }
  else if (APPLE) {                      // older ones: as long as a silent recording plays, the rest is media as well
    try { hum = hum || Object.assign(new Audio('data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICA' + 'gICA'.repeat(52)), { loop: true }); hum.play().catch(() => {}); } catch (err) { /* then not */ }
  }
  ctx = new Kind();
  out = ctx.createDynamicsCompressor();
  out.threshold.value = -10; out.ratio.value = 6;
  out.connect(ctx.destination);
  seen = null; asked = 0;
}
function drop() { const old = ctx; ctx = null; out = null; if (hum) hum.pause(); if (old && old.state !== 'closed') old.close().catch(() => {}); }
/** It should sound, and doesn't: its clock stands still, or it was asked to wake a while ago. */
function stuck() {
  const now = performance.now();
  if (ctx.state !== 'running') return asked > 0 && now - asked > 700;
  const still = seen && now - seen.at > 400 && ctx.currentTime === seen.clock;
  if (!seen || now - seen.at > 400) seen = { at: now, clock: ctx.currentTime };
  return still;
}
/** To be called in a tap: browsers only let a page sound after one, and phones put the sound to sleep after a call. */
export function wake(tap = true) {
  if (document.hidden || mic) return;
  if (tap && ctx && (ctx.state === 'closed' || stuck())) drop();
  if (!ctx) { if (tap) build(); }
  if (ctx && ctx.state !== 'running') { asked = asked || performance.now(); ctx.resume().then(() => { asked = 0; }, () => {}); }
}
export function sleep() { hush(); if (APPLE) drop(); else if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
const ready = () => ctx && ctx.state === 'running' && !document.hidden;

/** The microphone and the loudspeaker share one sound system: for the time of a recording it belongs to the microphone. */
export function beforeMic() { mic = true; hush(); drop(); if (navigator.audioSession) { try { navigator.audioSession.type = 'play-and-record'; } catch (err) { /* an older one */ } } }
export function afterMic() { mic = false; if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (err) { /* an older one */ } } }

/** For a grown-up who hears nothing: everything from the start, and something to listen to. -> does it run, as far as one can tell? */
export async function tryOut() {
  wanted = { voice: true, sounds: true };
  drop(); build(); wake();
  await awake();
  const was = ctx ? ctx.currentTime : 0;
  play('hooray');
  await new Promise((ok) => { setTimeout(ok, 900); });
  say('hello1');
  return !!ready() && ctx.currentTime > was;
}

// ---- the voice ----
let index = null;                        // id -> [from, length, milliseconds], where a sentence lies in voice.bin
let words = null;                        // id -> { t: text }, for devices where the recordings can't be used
let bytes = null;
let loading = null;                      // kept when the recordings are here
const PATIENCE = 1800;
let patience = null;                     // ... and how long the sentences wait for them: once, at the beginning
const made = new Map();                  // id -> AudioBuffer
let talking = null;                      // { source, gain, done }

export function load() { loading = loading || fetchAll(); return loading; }
async function fetchAll() {
  const get = (name) => fetch(new URL(`voice/${name}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(name); return r; });
  for (let i = 0; ; i += 1) {
    try {
      if (!index) index = await (await get('index.json')).json();
      if (!words) words = await (await get('lines.json')).json();
      if (!bytes) bytes = await (await get('voice.bin')).arrayBuffer();
      return;
    } catch (err) {
      if (i >= 5) { loading = null; return; }      // the device's own voice, then; the next sentence tries once more
      await new Promise((ok) => { setTimeout(ok, 1000 * 2 ** i); });
    }
  }
}
/** Unpacks the recordings. It needs no tap, and has nothing to do with what sounds. */
let unpack = null;
export function unpacker() {
  const Kind = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  for (const rate of [24000, 44100]) { if (!unpack && Kind) { try { unpack = new Kind(1, 1, rate); } catch (err) { /* older ones don't take every rate */ } } }
  return unpack;
}

// ---- the family's own voices (voices.js): they are said like the other sentences ----
const own = new Map();                   // 'own.3' -> AudioBuffer
let fresh = [];                          // new ones are heard first
let before = '';
export function setOwn(list) {
  own.clear();
  if (!unpacker()) return;
  for (const { id, pcm } of list) { const b = unpack.createBuffer(1, pcm.length, unpack.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = pcm[i] / 32768; own.set(`own.${id}`, b); }
  fresh = fresh.filter((id) => own.has(id));
}
export const newOwn = (id) => { fresh.push(`own.${id}`); };
/** Is it time for one of them? After some of the right answers, and always when sure. -> its id, or '' */
export function family(sure) {
  if (!own.size || !wanted.voice || !(sure || fresh.length || Math.random() < 0.35)) return '';
  const ids = [...own.keys()];
  const others = ids.filter((id) => id !== before);
  before = fresh.shift() || (others.length ? others : ids)[Math.floor(Math.random() * (others.length || 1))];
  return before;
}
/** One of them, for the grown-up who has just recorded it. */
export function hearOwn(id) { wanted = { voice: true, sounds: true }; return say(`own.${id}`); }

async function buffer(id) {
  if (own.has(id)) return own.get(id);
  if (made.has(id)) return made.get(id);
  if (!index || !bytes || !index[id] || !unpacker()) return null;
  const [from, length] = index[id];
  const piece = bytes.slice(from, from + length);
  const sound = await new Promise((ok) => { const p = unpack.decodeAudioData(piece, ok, () => ok(null)); if (p && p.catch) p.catch(() => ok(null)); });
  if (sound) made.set(id, sound);
  if (made.size > 120) made.delete(made.keys().next().value);
  return sound;
}
/** Some devices need up to a second to wake the sound: the first sentence waits for it, or it would never be heard. */
async function awake() { for (let i = 0; i < 15 && !ready() && !document.hidden; i += 1) await new Promise((ok) => { setTimeout(ok, 100); }); }
/** Makes sentences ready that will be needed in a moment. */
export const soon = (...ids) => { for (const id of ids) buffer(id).catch(() => {}); };
export const lasts = (id) => (own.has(id) ? own.get(id).duration * 1000 : index && index[id] ? index[id][2] : words && words[id] ? 500 + words[id].t.length * 62 : 900);

/** So long one counted thing takes: until the whole word has been heard. "Six" without its end is no number. */
export const counted = (n) => Math.max(450, lasts(`n${n}`));

/** Stops whoever is talking, softly. */
export function hush() {
  if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel();
  if (!talking) return;
  const t = talking;
  talking = null;
  if (t.source) { try { t.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015); t.source.stop(ctx.currentTime + 0.08); } catch (err) { /* it is over */ } }
  clearTimeout(t.timer);
  t.done(false);
}
/** Says one sentence. -> a promise: true when it was said to the end, false when something else was said instead */
export function say(id) {
  hush();
  if (window.petsHeard) window.petsHeard.push(id);               // for the tests
  return new Promise((done) => {
    const me = { done };
    const begin = (wait = 0) => { clearTimeout(me.timer); me.timer = setTimeout(() => { if (talking === me) talking = null; done(true); }, (wait + lasts(id) + 40) / (window.petsHurry || 1)); };
    begin(wanted.voice && !(index && bytes) ? PATIENCE : 0);          // it may have to wait for its recording
    talking = me;
    if (!wanted.voice) return;
    // right after the first visit the recordings may still be on their way: a moment's patience, then the device's own voice
    patience = patience || new Promise((ok) => { setTimeout(ok, PATIENCE); });
    const here = index && bytes ? Promise.resolve() : Promise.race([load(), patience]);
    here.then(() => buffer(id)).then(async (sound) => {
      if (!ready()) await awake();
      if (talking !== me || !ready()) return;
      begin();                           // it ends later when it starts later: nobody talks into it
      if (!sound) { ownVoice(id); return; }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = sound;
      source.connect(gain).connect(out);
      source.start();
      me.source = source; me.gain = gain;
    }).catch(() => {});
  });
}
function ownVoice(id) {
  if (!('speechSynthesis' in window) || !words || !words[id] || document.hidden) return;
  const u = new SpeechSynthesisUtterance(words[id].t);
  u.lang = 'en-GB'; u.rate = 0.9; u.pitch = words[id].v === 'p' ? 1.5 : 1.1;
  window.speechSynthesis.speak(u);
}

// ---- the sounds ----
const note = (n) => 261.63 * 2 ** (n / 12);                       // 0 is middle C
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];                 // one step up for each thing counted
function tone(hz, at, long, { type = 'sine', loud = 0.2, to = hz, soft = 0.008 } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, at);
  if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + long);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + soft);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + long + 0.02);
}
let hiss = null;
function noise(at, long, { from = 1200, to = from, loud = 0.3, q = 0.8, kind = 'bandpass', soft = 0.006 } = {}) {
  if (!hiss || hiss.sampleRate !== ctx.sampleRate) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = hiss; s.loop = true;
  f.type = kind; f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + long);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + soft);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  s.connect(f).connect(g).connect(out);
  s.start(at, Math.random() * 0.5);
  s.stop(at + long + 0.02);
}
const wood = (n, at, loud = 0.24) => { tone(note(n + 12), at, 0.34, { loud }); tone(note(n + 12) * 3.9, at, 0.07, { loud: loud * 0.35 }); };
// Well done! A short tune for each of the five sums, the last one the grandest. Steps above middle C, null is a rest.
const BEAT = 0.13;
const TUNES = [
  [0, 4, 7, 12, null, 7, 12],
  [7, 7, 9, 11, 12, null, 16],
  [12, 7, 9, 7, 4, 7, 12],
  [4, 5, 7, null, 7, 9, 11],
  [0, 4, 7, 12, 7, 12, 16, null, 14, 16, 17, 14],
];
/** How long such a tune is, in milliseconds. */
export const cheerLasts = (i) => (TUNES[i % 5].length * BEAT + 0.95) * 1000;
const clap = (at, loud = 0.16) => { noise(at, 0.05, { from: 1500, loud, q: 0.9 }); noise(at + 0.018, 0.09, { from: 1900, loud: loud * 0.8, q: 0.7 }); };
function cheer(t, i) {
  const tune = TUNES[i % 5];
  const horn = (n, at, long, loud) => { tone(note(n), at, long, { type: 'triangle', loud, soft: 0.015 }); tone(note(n + 12), at, long * 0.8, { loud: loud * 0.4, soft: 0.01 }); };
  tune.forEach((n, k) => {
    if (n !== null) horn(n, t + k * BEAT, BEAT * 1.7, 0.15);
    if (k % 4 === 0) tone(note(k % 8 ? -5 : -12), t + k * BEAT, 0.3, { type: 'triangle', loud: 0.16 });
    if (k % 2) clap(t + k * BEAT);
  });
  const end = t + tune.length * BEAT;
  [0, 4, 7, 12].forEach((n) => horn(n, end, 0.9, 0.085));                // all together
  tone(note(-12), end, 0.7, { type: 'triangle', loud: 0.16 });
  [0, 2, 3].forEach((k) => clap(end + k * BEAT));
  [16, 19, 24].forEach((n, k) => tone(note(n + 12), end + 0.1 + k * 0.07, 0.5, { loud: 0.045 }));
}
const FX = {
  cheer,
  count: (t, n) => wood(SCALE[(n - 1) % 10], t),
  pop: (t) => tone(420, t, 0.09, { to: 900, loud: 0.16 }),
  tap: (t) => tone(620, t, 0.06, { to: 420, loud: 0.1, type: 'triangle' }),
  hop: (t) => tone(260, t, 0.2, { to: 560, loud: 0.12, type: 'triangle' }),
  splash: (t) => { noise(t, 0.34, { from: 900, to: 2600, loud: 0.3, q: 0.6 }); noise(t + 0.03, 0.22, { from: 380, to: 160, loud: 0.45, q: 0.7, kind: 'lowpass' }); tone(190, t, 0.14, { to: 70, loud: 0.3 }); },
  thud: (t) => { tone(150, t, 0.13, { to: 60, loud: 0.3 }); noise(t, 0.05, { from: 700, loud: 0.1 }); },
  coin: (t) => { tone(1318, t, 0.1, { type: 'triangle', loud: 0.14 }); tone(1760, t + 0.07, 0.42, { type: 'triangle', loud: 0.15 }); },
  clink: (t) => { tone(2100, t, 0.12, { loud: 0.1 }); tone(1500, t + 0.02, 0.16, { type: 'triangle', loud: 0.08 }); },
  right: (t) => [0, 4, 7, 12].forEach((n, i) => wood(n, t + i * 0.09, 0.2)),
  hooray: (t) => { [[0, 0], [4, 0.1], [7, 0.2], [12, 0.34], [7, 0.48], [12, 0.6], [16, 0.72]].forEach(([n, d]) => wood(n, t + d, 0.2)); noise(t + 0.3, 0.9, { from: 5000, to: 7600, loud: 0.05, soft: 0.2 }); },
  oops: (t) => tone(330, t, 0.26, { to: 220, loud: 0.13, type: 'triangle' }),
  munch: (t) => { noise(t, 0.09, { from: 1500, to: 700, loud: 0.34, q: 1.2 }); noise(t + 0.13, 0.08, { from: 1100, to: 600, loud: 0.26, q: 1.2 }); },
  burp: (t) => { tone(118, t, 0.34, { type: 'sawtooth', to: 72, loud: 0.16, soft: 0.03 }); tone(61, t, 0.34, { type: 'square', to: 44, loud: 0.08 }); },
  beep: (t) => [0, 0.26].forEach((d) => { tone(392, t + d, 0.18, { type: 'square', loud: 0.07 }); tone(494, t + d, 0.18, { type: 'square', loud: 0.07 }); }),
  motor: (t) => { for (let i = 0; i < 16; i += 1) noise(t + i * 0.085, 0.07, { from: 170 + i * 9, loud: 0.34, q: 1.4, kind: 'lowpass' }); },
  rocket: (t) => { noise(t, 2.4, { from: 260, to: 1500, loud: 0.55, q: 0.5, kind: 'lowpass', soft: 0.25 }); tone(70, t, 2.2, { type: 'sawtooth', to: 220, loud: 0.1, soft: 0.3 }); },
  twinkle: (t) => [12, 16, 19, 24].forEach((n, i) => tone(note(n + 12), t + i * 0.06, 0.4, { loud: 0.06 })),
  bubble: (t) => tone(500 + Math.random() * 500, t, 0.08, { to: 1500, loud: 0.1 }),
  giggle: (t) => [0, 1, 2, 3, 4].forEach((i) => tone(820 + (i % 2) * 130 - i * 24, t + i * 0.095, 0.08, { to: 1080 - i * 30, loud: 0.1, type: 'triangle' })),
  boing: (t) => { tone(180, t, 0.3, { to: 520, loud: 0.16, type: 'triangle' }); },
  drum: (t) => [0, 0.16, 0.32, 0.4].forEach((d) => { tone(170, t + d, 0.14, { to: 80, loud: 0.34 }); noise(t + d, 0.05, { from: 1800, loud: 0.1 }); }),
  whoosh: (t) => noise(t, 0.4, { from: 500, to: 2400, loud: 0.13, soft: 0.14 }),
  night: (t) => [12, 9, 7, 4, 0].forEach((n, i) => tone(note(n), t + i * 0.34, 0.9, { loud: 0.1, soft: 0.04 })),
};
/** Plays a sound. -> is there any? */
export function play(name, n) {
  if (!wanted.sounds || !ready()) return false;
  try { FX[name](ctx.currentTime + 0.005, n); return true; } catch (err) { return false; /* only a sound */ }
}
