// Puddle Pets: everything that is heard. The storyteller's sentences are recordings (voice/); what pops, splashes and sings
// comes from sounds.js and music.js. Nothing ever waits for the sound: with the sound off, or asleep, the game goes on at the same pace.

import { cheerLasts, FX, use, warm } from './sounds.js';
import { mood, player, speaking } from './music.js';

let ctx = null;
let out = null;                          // everything goes through here
let wanted = { voice: true, sounds: true, music: true };
export const settings = (s) => { wanted = s; if (!s.voice) hush(); };

/** iPads and iPhones: a new iPad says that it is a Mac, but no Mac can be touched. */
export const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// Apple's sound system can get stuck when an app comes back from the background: it says that it runs, or that it will, and
// stays silent. So it is never put to sleep there and woken again. It is closed, and the next tap makes a new one.
let seen = null;                         // how far the clock of the sound was at the last tap
let asked = 0;                           // since when it has been asked to wake
let hum = null;
let deaf = false;                        // a sentence has waited for it in vain: the next ones don't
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
  use(ctx, out);
  seen = null; asked = 0; deaf = false;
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

export function load() { if (!loading) { loading = fetchAll(); loading.then(warm); } return loading; }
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
/** Are the recordings here? The letter games need them: the device's own voice would say the name of a letter, not its sound. */
export const recorded = () => !!(index && bytes);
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
/** The sound of a letter, for a grown-up who wants to know how it is said here. */
export function hearIt(...ids) { wanted = { voice: true, sounds: true }; return ids.reduce((was, id) => was.then((ok) => ok && say(id)), Promise.resolve(true)); }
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
  speaking(false);
  if (t.source) { try { t.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015); t.source.stop(ctx.currentTime + 0.08); } catch (err) { /* it is over */ } }
  clearTimeout(t.timer);
  t.done(false);
}
/** Says one sentence. -> a promise: true when it was said to the end, false when something else was said instead */
export function say(id) {
  hush();
  if (window.petsHeard) window.petsHeard.push(id);               // for the tests
  let me;
  const over = new Promise((done) => {
    me = { done };
    const begin = (wait = 0) => { clearTimeout(me.timer); me.timer = setTimeout(() => { if (talking === me) { talking = null; speaking(false); } done(true); }, (wait + lasts(id) + 40) / (window.petsHurry || 1)); };
    begin(wanted.voice && !(index && bytes) ? PATIENCE : 0);          // it may have to wait for its recording
    talking = me;
    if (!wanted.voice) return;
    // right after the first visit the recordings may still be on their way: a moment's patience, then the device's own voice
    patience = patience || new Promise((ok) => { setTimeout(ok, PATIENCE); });
    const here = index && bytes ? Promise.resolve() : Promise.race([load(), patience]);
    here.then(() => buffer(id)).then(async (sound) => {
      if (!ready()) {
        // after coming back an iPad only gets its sound when the finger is lifted: a short sound would be over by then
        if (!deaf && !document.hidden) begin(1500);
        await awake();
        if (talking !== me) return;
        if (!ready()) { if (!deaf && !document.hidden) { deaf = true; begin(); } return; }
      }
      if (talking !== me) return;
      deaf = false;
      begin();                           // it ends later when it starts later: nobody talks into it
      speaking(true);
      if (!sound) { ownVoice(id); return; }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = sound;
      source.connect(gain).connect(out);
      source.start();
      me.source = source; me.gain = gain;
    }).catch(() => {});
  });
  me.over = over;
  return over;
}
/** Until nobody speaks, whoever it was */
export async function silent() { while (talking) await talking.over; }
function ownVoice(id) {
  if (!('speechSynthesis' in window) || !words || !words[id] || document.hidden || id.startsWith('l.')) return;          // (better nothing than "ess" for "sss")
  const u = new SpeechSynthesisUtterance(words[id].t);
  u.lang = 'en-GB'; u.rate = 0.9; u.pitch = words[id].v === 'p' ? 1.5 : 1.1;
  window.speechSynthesis.speak(u);
}

// ---- the sounds and the music ----
/** Plays a sound (sounds.js). -> is there any? */
export function play(name, ...more) {
  if (!wanted.sounds || !ready()) return false;
  if (window.petsPlayed) window.petsPlayed.push([name, ...more]);          // for the tests
  try { FX[name](ctx.currentTime + 0.005, ...more); return true; } catch (err) { return false; /* only a sound */ }
}
/** The music of a screen, as long as somebody is there to hear it. */
export const withMusic = (there) => player(() => (ready() && !mic ? [ctx, out] : null), () => wanted.music !== false && there());
export { cheerLasts, mood };
