// Puddle Pets: the family's own voices. A grown-up records "Well done!", and the child hears it after some right answers.
// The recordings are kept in this browser's own storage. They leave it only when a grown-up shares them (share.js).

import { afterMic, beforeMic, unpacker } from './audio.js';

export const MOST = 4;                   // recordings
export const LONG = 5000;                // milliseconds, each

/** Makes a recording ready: without the silence around it, as loud as the storyteller. x: -1 to 1. -> whole numbers, or null when nothing is heard */
export function tidy(x, rate) {
  const cut = x.length > rate ? Math.round(rate * 0.08) : 0;                  // the taps on the button, at both ends
  const y = x.subarray(cut, x.length - cut);
  const step = Math.round(rate / 100);
  const loud = [];
  for (let i = 0; i + step <= y.length; i += step) { let q = 0; for (let k = i; k < i + step; k += 1) q += y[k] * y[k]; loud.push(Math.sqrt(q / step)); }
  const top = loud.reduce((a, b) => Math.max(a, b), 0);
  if (top < 0.003) return null;
  const heard = (v) => v > top * 0.04;
  const from = loud.findIndex(heard);
  let to = loud.length - 1;
  while (!heard(loud[to])) to -= 1;
  if (loud.filter(heard).length < 12) return null;                             // a click is no word
  const a = Math.max(0, (from - 6) * step);
  const b = Math.min(y.length, (to + 14) * step);
  const most = loud.slice(from, to + 1).sort((p, q) => q - p).slice(0, Math.ceil((to - from + 1) * 0.6));
  const gain = Math.min(40, 0.112 / Math.sqrt(most.reduce((s, v) => s + v * v, 0) / most.length));
  const out = new Int16Array(b - a);
  const soft = Math.round(rate * 0.02);
  for (let i = 0; i < out.length; i += 1) {
    let v = y[a + i] * gain;
    if (Math.abs(v) > 0.6) v = Math.sign(v) * (0.6 + 0.3 * Math.tanh((Math.abs(v) - 0.6) / 0.3));
    out[i] = Math.round(v * Math.min(1, i / soft, (out.length - i) / soft) * 32767);
  }
  return out;
}

// ---- where they are kept ----
let store = null;
function open() {
  store = store || new Promise((ok, no) => {
    const q = indexedDB.open('puddle-pets-voices', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('voices', { autoIncrement: true });
    q.onsuccess = () => { q.result.onclose = () => { store = null; }; ok(q.result); };
    q.onerror = () => no(q.error);
  });
  store.catch(() => { store = null; });
  return store;
}
async function ask(mode, what) {
  const t = (await open()).transaction('voices', mode);
  const q = what(t.objectStore('voices'));
  return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
}
/** -> [{ id, name, pcm, rate, seconds }], the oldest first. name: what it is called on all devices; '' when it was never shared */
export async function kept() {
  const [ids, all] = [await ask('readonly', (s) => s.getAllKeys()), await ask('readonly', (s) => s.getAll())];
  const rate = unpacker().sampleRate;
  // (the first ones were kept without a name)
  return ids.map((id, i) => { const { name = '', pcm } = all[i] instanceof ArrayBuffer ? { pcm: all[i] } : all[i]; return { id, name, pcm: new Int16Array(pcm), rate, seconds: pcm.byteLength / 2 / rate }; });
}
const bytes = (pcm) => pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength);
export const add = (pcm, name = '') => ask('readwrite', (s) => s.add({ name, pcm: bytes(pcm) }));
/** Gives it the name it has on all devices. */
export const call = (id, name) => change(id, (s, v) => { if (v) s.put({ name, pcm: v.pcm || v }, id); });
/** One that comes from another device, which may have worked at another rate. */
export async function take(name, pcm, rate) {
  if ((await kept()).some((v) => v.name === name)) return null;
  const here = unpacker().sampleRate;
  const out = rate === here ? pcm : Int16Array.from({ length: Math.floor((pcm.length * here) / rate) }, (_, i) => { const x = (i * rate) / here; const k = Math.floor(x); return pcm[k] + ((pcm[k + 1] || 0) - pcm[k]) * (x - k); });
  return add(out, name);
}
export async function drop(name) { for (const v of await kept()) if (v.name === name) await remove(v.id); }
/** Looks at one and changes it in one go, so that nothing comes between. -> the name it had */
async function change(id, what) {
  const t = (await open()).transaction('voices', 'readwrite');
  const s = t.objectStore('voices');
  let name = '';
  const q = s.get(id);
  q.onsuccess = () => { name = (q.result && q.result.name) || ''; what(s, q.result); };
  return new Promise((ok, no) => { t.oncomplete = () => ok(name); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
}
/** -> the name it had on all devices, or '' */
export const remove = (id) => change(id, (s) => s.delete(id));
/** -> the names they had */
export async function removeAll() { const names = []; for (const { id } of await kept()) names.push(await remove(id)); return names.filter(Boolean); }

// ---- recording ----
/**
 * Begins to record; to be called in a tap. left(seconds) is called while it listens.
 * -> { stop() that was all, cancel() forget it, sound: a promise of the recording; null when nothing was heard, or it was cancelled }
 */
export function record(left) {
  let machine = null;
  let gone = false;
  let clock = null;
  const stop = () => { if (machine && machine.state === 'recording') machine.stop(); };
  const cancel = () => { gone = true; stop(); };
  const sound = (async () => {
    beforeMic();
    let stream = null;
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder || !unpacker()) throw Object.assign(new Error('none'), { name: 'NotSupportedError' });
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
      if (gone) return null;
      const parts = [];
      machine = new MediaRecorder(stream);
      const over = new Promise((ok, no) => { machine.onstop = ok; machine.onerror = (ev) => no(ev.error || new Error('recording')); });
      machine.ondataavailable = (ev) => { if (ev.data.size) parts.push(ev.data); };
      machine.start();
      const end = Date.now() + LONG;
      left(Math.round(LONG / 1000));
      clock = setInterval(() => { const ms = end - Date.now(); if (ms <= 0) stop(); else left(Math.ceil(ms / 1000)); }, 200);
      await over;
      if (gone) return null;
      const bytes = await new Blob(parts, { type: machine.mimeType }).arrayBuffer();
      const heard = await new Promise((ok, no) => { const p = unpacker().decodeAudioData(bytes, ok, no); if (p && p.catch) p.catch(no); });
      return tidy(heard.getChannelData(0), heard.sampleRate);
    } finally {
      clearInterval(clock);
      if (stream) for (const t of stream.getTracks()) t.stop();
      afterMic();
    }
  })();
  return { stop, cancel, sound };
}
