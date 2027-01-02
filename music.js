// Puddle Pets: the music at home and in the shop. Written for this game. Soft, with gaps, and never the same twice in a row:
// each time round another instrument has the tune, or nobody. It is never heard while there is something to count, and
// steps back whenever somebody speaks.

import { hit, strum } from './sounds.js';

// A bar has eight places (the lullaby six). Numbers are steps above middle C, a dot is a rest.
const line = (text) => text.trim().split(/\s+/).filter((x) => x !== '|').map((x) => (x === '.' ? null : +x));
const CHORD = { C: [0, 4, 7, 12], Am: [0, 4, 9, 12], F: [0, 5, 9, 12], G: [-1, 2, 7, 11], Dm: [2, 5, 9, 14], A7: [1, 4, 7, 9], G7: [-1, 2, 5, 7] };
const BASS = { C: [-12, -5], Am: [-15, -8], F: [-19, -12], G: [-17, -10], Dm: [-22, -15], A7: [-15, -8], G7: [-17, -10] };

export const SONGS = {
  home: {
    beat: 0.29, bar: 8, swing: 0.16, loud: 1, leads: ['marimba', '', 'bell', 'marimba', 'uke', ''],
    chords: 'C Am F G C Am F C F C Dm G F C Dm G C Am F G C Am F C'.split(' '),
    tune: line(`4 . 7 . 9 7 . . | 4 . 2 . 0 . . . | 0 . 5 . 4 . 0 . | 2 . . 4 2 . . . | 4 . 7 . 9 7 . . | 12 . 9 . 7 . . . | 9 . 7 . 5 . 2 . | 0 . . . . . . .
      | 9 . . 9 . 7 5 . | 7 . . . 4 . . . | 5 . . 5 . 4 2 . | 7 . . . . . . . | 9 . . 9 . 11 12 . | 7 . 4 . 0 . . . | 2 . 4 . 5 . 9 . | 7 . . . 7 . . .
      | 4 . 7 . 9 7 . . | 4 . 2 . 0 . . . | 0 . 5 . 4 . 0 . | 2 . . 4 2 . . . | 4 . 7 . 9 7 . . | 12 . 9 . 7 . . . | 9 . 7 . 5 . 2 . | 0 . . . . . . .`),
    // the ukulele: one string after the other
    band(at, k, chord, to) { const c = CHORD[chord]; if (k === 0) hit('bass', BASS[chord][0], at, 0.42, to); if (k === 4) hit('bass', BASS[chord][1], at, 0.32, to); hit('uke', c[[0, 2, 1, 3, 0, 2, 1, 2][k]], at, k % 2 ? 0.13 : 0.17, to); if (k % 2) hit('shaker', 0, at, 0.045, to); },
  },
  shop: {
    beat: 0.25, bar: 8, swing: 0.22, loud: 1, leads: ['bell', '', 'marimba', 'bell', ''],
    chords: 'C A7 Dm G7 C A7 G7 C F C Dm G7 F C G7 C'.split(' '),
    tune: line(`7 . 4 . 7 . 9 . | 7 . . 4 1 . . . | 2 . 5 . 9 . 5 . | 7 . 5 . 2 . . . | 7 . 4 . 7 . 12 . | 13 . . 9 7 . . . | 5 . 7 . 11 . 7 . | 12 . . . . . . .
      | 9 . 12 . 9 . 5 . | 7 . . 4 0 . . . | 5 . 9 . 5 . 2 . | 7 . . . 7 . . . | 9 . 12 . 9 . 5 . | 7 . 4 . 0 . . . | 2 . 5 . 11 . 7 . | 12 . . . 0 . . .`),
    // oom-pah, on tiptoe
    band(at, k, chord, to) { if (k % 4 === 0) { hit('bass', BASS[chord][k / 4], at, 0.42, to); hit('kick', 0, at, 0.1, to); } if (k % 4 === 2) { strum(CHORD[chord].slice(0, 3), at, 0.14, 0.008, to); hit('block', 4, at, 0.035, to); } },
  },
  night: {
    beat: 0.42, bar: 6, swing: 0, loud: 0.8, rounds: 2, wait: 3.2, leads: ['bell'],
    chords: 'C F C G C F G C'.split(' '),
    tune: line('7 . 4 . 7 . | 9 . . . 5 . | 7 . 4 . 0 . | 2 . . . . . | 4 . 7 . 12 . | 9 . . . 7 . | 5 . 2 . -1 . | 0 . . . . .'),
    band(at, k, chord, to) { const c = CHORD[chord]; if (k === 0) hit('bass', BASS[chord][0], at, 0.26, to); if (k % 2 === 0) hit('uke', c[k / 2], at, 0.1, to); },
  },
};
/** One place of a song: who plays what. round: the how many-th time it is played */
export function beat(song, i, round, at, to) {
  const k = i % song.bar;
  const late = k % 2 ? song.beat * song.swing : 0;
  const lead = song.leads[round % song.leads.length];
  const n = song.tune[i];
  if (lead && n !== null) hit(lead, n + { marimba: 0, bell: 12, uke: 0 }[lead], at + late, { marimba: 0.27, bell: 0.13, uke: 0.3 }[lead], to);
  song.band(at + late, k, song.chords[Math.floor(i / song.bar)], to);
}

// ---- the player ----
export const LEVEL = 0.34;               // how loud, beside the sounds
export const UNDER = 0.2;                // and what is left of that while somebody speaks
const where = {};                        // how far each song got: it goes on there, and doesn't begin anew each time
let now = null;                          // { name, ctx, gain, i, round, next }
let wish = '';
let may = () => false;                   // is it wanted, and is somebody there?
let sound = () => null;                  // -> [the sound system, where it goes], or null when it sleeps
let talks = false;
let clock = null;

function fade(seconds) {
  if (!now) return;
  const { name, ctx, gain, i, round } = now;
  where[name] = [Math.floor(i / (SONGS[name].bar * 2)) * SONGS[name].bar * 2, round];
  now = null;
  try { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4); setTimeout(() => gain.disconnect(), seconds * 1000 + 900); } catch (err) { /* it is closed */ }
}
function go() {
  const s = sound();
  if (now && (!s || s[0] !== now.ctx || now.name !== wish || !may())) fade(s && s[0] === now.ctx ? 0.5 : 0);
  if (!s || !wish || !may()) return;
  const [ctx, out] = s;
  const song = SONGS[wish];
  if (!now) {
    const [i, round] = where[wish] || [0, 0];
    if (song.rounds && round >= song.rounds) return;                     // (the lullaby ends, and then it is quiet)
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(LEVEL * song.loud * (talks ? UNDER : 1), ctx.currentTime, 0.5);
    gain.connect(out);
    now = { name: wish, ctx, gain, i, round, next: ctx.currentTime + 0.3 + (song.wait || 0) };
  }
  if (now.next < ctx.currentTime - 0.2) now.next = ctx.currentTime + 0.05;          // the page was held up
  while (now && now.next < ctx.currentTime + 0.6) {
    beat(song, now.i, now.round, now.next, now.gain);
    now.next += song.beat;
    now.i += 1;
    if (now.i >= song.tune.length) { now.i = 0; now.round += 1; if (song.rounds && now.round >= song.rounds) { where[now.name] = [0, now.round]; const old = now; now = null; setTimeout(() => old.gain.disconnect(), 4000); } }
  }
}
/** Which music belongs to this screen; '' for none. */
export function mood(name) {
  if (name === 'night' && wish !== 'night') delete where.night;
  wish = name;
  if (!clock && name) clock = setInterval(go, 200);
  go();
}
export function player(getSound, allowed) { sound = getSound; may = allowed; }
/** Somebody begins or stops to speak. */
export function speaking(on) {
  if (talks === on) return;
  talks = on;
  try { if (now) now.gain.gain.setTargetAtTime(LEVEL * SONGS[now.name].loud * (on ? UNDER : 1), now.ctx.currentTime, on ? 0.05 : 0.35); } catch (err) { /* it is closed */ }
}
/** For the tests */
export const playing = () => (now ? now.name : '');
