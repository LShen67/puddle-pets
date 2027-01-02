// Puddle Pets: the family's own voices on every device. Each recording is a file of its own in the same private repository as the
// pets (sync.js). Nothing is sent before a grown-up switches it on, on the device where the recordings are; the others fetch them
// by themselves. A recording that was deleted leaves an empty file behind: only that says "gone". If one is just missing in
// the list, GitHub may not have caught up yet, and nothing is deleted for it.

const KEPT = 'puddle-pets-share';
const PLACE = '/contents/recordings';
const NAME = /^[a-z0-9]{6,40}\.wav$/;
const EMPTY = 44;                        // bytes: a file as short as that holds no sound
const GAP = 40e3;                        // how often to look for recordings of the others
const FULL = 30 * 60e3;                  // and when there was no room for one

const base64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const bytesOf = (b64) => Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0));
export const newName = () => `${Date.now().toString(36)}${Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(36).padStart(2, '0')).join('')}.wav`;

/** Samples as whole numbers <-> a sound file that every player knows */
export function wav(pcm, rate) {
  const b = new Uint8Array(44 + pcm.length * 2);
  const v = new DataView(b.buffer);
  const word = (at, text) => { for (let i = 0; i < text.length; i += 1) b[at + i] = text.charCodeAt(i); };
  word(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, x, true));
  return b;
}
/** -> { pcm, rate }, or null when it is not one of ours */
export function unwav(b) {
  if (b.length <= EMPTY || b.length > 1e6) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.length);
  const rate = v.getUint32(24, true);
  if (v.getUint32(0) !== 0x52494646 || v.getUint32(36) !== 0x64617461 || v.getUint16(34, true) !== 16 || v.getUint16(22, true) !== 1 || rate < 8000 || rate > 96000) return null;
  const pcm = new Int16Array(Math.floor((b.length - 44) / 2));
  for (let i = 0; i < pcm.length; i += 1) pcm[i] = v.getInt16(44 + i * 2, true);
  return { pcm, rate };
}

/**
 * voices: { list() -> [{ id, name, pcm, rate }], name(id, name), save(name, pcm, rate), drop(name), has(name) }, storage,
 * shown(): something has changed
 */
export function createShare({ voices, storage, shown = () => {} }) {
  // { on: are those of this device sent?, gone: [names deleted here, the others don't know yet], there: [names all can have] }
  const load = () => { try { const k = JSON.parse(storage.getItem(KEPT)); return { on: !!k.on, gone: Array.isArray(k.gone) ? k.gone : [], there: Array.isArray(k.there) ? k.there : [] }; } catch (err) { return { on: false, gone: [], there: [] }; } };
  const keep = (x) => { try { storage.setItem(KEPT, JSON.stringify({ ...load(), ...x })); } catch (err) { /* then it asks once more next time */ } };
  let looked = 0;
  let full = 0;                          // when a recording of the others could not be kept here
  let asked = 1; let done = 0;           // is there something to send? (It may come while the last ones are still on their way)
  let wrong = false;                     // did the last time fail?

  /** After each sync. call(path, options) asks GitHub; it is sure by then that the repository is private. */
  async function round(call, force = false) {
    if (!force && asked === done && Math.abs(Date.now() - looked) < GAP) return;
    const until = asked;
    try {
      const list = await call(`${PLACE}?t=${Date.now()}`, { none: true });
      const there = new Map((Array.isArray(list) ? list : []).filter((f) => f && f.type === 'file' && NAME.test(f.name)).map((f) => [f.name, f]));
      let news = false;
      const has = (f) => f && f.size > EMPTY;
      // deleted here: an empty file takes its place
      for (const name of load().gone) {
        const f = there.get(name);
        // (Only when the list itself says so it is settled: an old list and an old file could bring it back.)
        if (has(f)) { await call(`${PLACE}/${name}`, { gone: true, method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'A recording was deleted', content: btoa('gone'), sha: f.sha }) }); there.set(name, { ...f, size: 4 }); }
        else if (f) keep({ gone: load().gone.filter((x) => x !== name) });
      }
      const gone = new Set(load().gone);
      let mine = await voices.list();
      if (load().on) for (const v of mine) if (!v.name) { v.name = newName(); await voices.name(v.id, v.name); }
      // deleted on another device
      for (const v of mine) if (v.name && there.has(v.name) && !has(there.get(v.name))) { await voices.drop(v.name); news = true; }
      mine = mine.filter((v) => !(v.name && there.has(v.name) && !has(there.get(v.name))));
      // from the others
      for (const [name, f] of there) {
        if (!has(f) || gone.has(name) || mine.some((v) => v.name === name) || (full && Date.now() - full < FULL)) continue;
        const file = await call(`${PLACE}/${name}?t=${Date.now()}`, { none: true });
        const sound = file && typeof file.content === 'string' ? unwav(bytesOf(file.content)) : null;
        if (!sound || load().gone.includes(name)) continue;
        // no room on this device: that is no reason to keep its own ones from the others
        try { await voices.save(name, sound.pcm, sound.rate); news = true; full = 0; } catch (err) { full = Date.now(); }
      }
      // to the others
      for (const v of mine) {
        if (!load().on || !v.name || there.has(v.name) || load().gone.includes(v.name) || !(await voices.has(v.name))) continue;
        const said = await call(`${PLACE}/${v.name}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'A recording', content: base64(wav(v.pcm, v.rate)) }) });
        there.set(v.name, { name: v.name, size: EMPTY + v.pcm.length * 2, sha: said && said.content && said.content.sha });
      }
      keep({ there: [...there.values()].filter(has).map((f) => f.name) });
      looked = Date.now(); done = until; wrong = false;
      shown(news);
    } catch (err) { wrong = true; asked += 1; shown(false); throw err; }
  }

  return {
    round,
    on: () => load().on,
    share(on) { keep({ on }); asked += 1; },
    /** A recording was made here. */
    made() { asked += 1; },
    /** Recordings were deleted here: on every device, if they are there. */
    deleted(names) { const known = names.filter(Boolean); if (known.length) { keep({ gone: [...new Set([...load().gone, ...known])].slice(-40), there: load().there.filter((x) => !known.includes(x)) }); asked += 1; } },
    /** Is this one on the other devices as well (or can they have it)? */
    known: (name) => !!name && load().there.includes(name),
    failed: () => wrong,
    /** The sync was switched off here. What is still to be deleted elsewhere stays noted, for the day it is switched on again. */
    leave() { keep({ on: false, there: [] }); looked = 0; full = 0; asked += 1; wrong = false; },
  };
}
