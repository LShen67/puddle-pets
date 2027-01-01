// Puddle Pets: the same pet on more than one device, for a grown-up to switch on. Off until then.
// There is no server of our own: the shared copy is one file in a private GitHub repository that belongs to the family, and
// each device holds a key that reaches only that repository. Every device keeps its own full copy and works without the
// internet. A round is: read the shared copy, put it together with what is here (merge.js), send back what it was missing.

import { merge, sharedOf, textOf } from './merge.js';
import { read } from './state.js';

const API = 'https://api.github.com';
const KEPT = 'puddle-pets-sync';
const FILE = 'pets.json';
const SOON = 2000;                       // after a change here: wait for the next one
const GAP = 8000;                        // and never send more often than this
const LOOK = 45e3;                       // how often an open app looks for news
const AGAIN = 60e3;

export function storeOf(hostname) {
  const host = String(hostname || '').toLowerCase();
  return { owner: host.endsWith('.github.io') ? host.slice(0, -'.github.io'.length) : 'example', repo: 'puddle-pets-data' };
}
/** GitHub's own page for making the key, filled in as far as that is possible. */
export const keyPage = (store) => `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: 'Games for Leo sync', description: 'Lets Games for Leo keep the same pet on our devices', target_name: store.owner, expires_in: '366', contents: 'write' })}`;
/** From what was pasted: the key, or a link with the key in it. -> '' when it is neither */
export function keyIn(text) { let t = String(text || '').trim().replace(/^.*#sync=/, ''); try { t = decodeURIComponent(t); } catch (err) { /* as it is */ } return /^(github_pat_|gh[a-z]_)\w{20,}$/.test(t) ? t : ''; }

class Trouble extends Error { constructor(text, kind) { super(text); this.kind = kind; } }
const base64 = (text) => { let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
const plain = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/**
 * host: { state() the live state, apply(next) -> was it kept?, free() may it be changed now?, shown() the status is another,
 *         before() called before each round, store, storage, fetch, hidden(), locks }
 */
export function createSync(host) {
  const { store } = host;
  // { key, on, dev: this device, seq: what it sent last, base: what was last agreed, n: its number, at,
  //   tried: [{ seq, mine }] what was sent and never answered }
  const load = () => { try { const k = JSON.parse(host.storage.getItem(KEPT)); return k && typeof k === 'object' ? k : {}; } catch (err) { return {}; } };
  const keep = (x) => { try { host.storage.setItem(KEPT, JSON.stringify(x)); } catch (err) { throw new Trouble('This device cannot save right now, so it did not sync.', 'broken'); } };
  let status = 'idle';                   // idle, busy, waiting (it tries again by itself) or trouble (a grown-up is needed)
  let words = '';
  let going = null;
  let timer = null;
  let tried = 0;                         // when the last round began
  const set = (s, w = '') => { status = s; words = w; host.shown(); };
  const isOn = () => { const st = load(); return !!(st.key && st.on); };

  async function call(key, path, o = {}) {
    let r;
    try { r = await host.fetch(`${API}/repos/${store.owner}/${store.repo}${path}`, { cache: 'no-store', ...o, headers: { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json', ...(o.headers || {}) } }); } catch (err) { throw new Trouble('No connection just now. It will sync by itself later.', 'later'); }
    if (r.ok) return r.json();
    if (r.status === 401) throw new Trouble('The key has run out or was removed. Make a new one and paste it here.', 'key');
    if (r.status === 409 || (r.status === 422 && o.method)) throw new Trouble('Another device was saving too. It will try again.', 'again');
    if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after')))) throw new Trouble('GitHub asked the app to slow down. It will sync by itself later.', 'later');
    if (r.status === 404 && path.startsWith(`/contents/${FILE}`) && !o.method) return null;
    if (r.status === 403 || r.status === 404) throw new Trouble(o.method ? 'The key can read the shared copy, but not change it. Make one with Contents set to "Read and write".' : `The key does not reach ${store.repo}. When you make it, choose "Only select repositories" and pick ${store.repo}.`, 'key');
    throw new Trouble('GitHub is not answering properly. It will try again later.', 'later');
  }
  /** Is the store there, and private? */
  async function checkStore(key) {
    const repo = await call(key, '');
    if (repo.private !== true) throw new Trouble(`${store.repo} is not private, so nothing is sent there. Make it private on GitHub first.`, 'key');
  }
  /** The shared copy: { sha, n, by, state }, or null when there is none yet. */
  async function look(st) {
    const f = await call(st.key, `/contents/${FILE}?t=${Date.now()}`);
    if (!f) { await checkStore(st.key); return null; }        // no file yet, or no way in any more: GitHub says the same for both
    let box;
    try { box = JSON.parse(plain(f.content)); } catch (err) { box = null; }
    if (!box || box.app !== 'puddle-pets' || !box.state || !Array.isArray(box.state.pets)) throw new Trouble('The shared copy could not be read. Nothing on this device was changed.', 'broken');
    if (box.v > 1) throw new Trouble('Another device has a newer version. Close this app and open it again.', 'later');
    if (st.n && box.n < st.n) throw new Trouble('GitHub has not caught up yet. It will try again.', 'again');        // an older copy than the one we know
    return { sha: f.sha, n: box.n || 1, by: box.by || {}, state: read(JSON.stringify(box.state)) };
  }

  async function round(force) {
    host.before();
    const st = load();
    if (!st.key || !st.on) return;
    const stopped = () => { const now = load(); return !now.on || now.key !== st.key || now.dev !== st.dev; };
    const there = await look(st);
    if (stopped()) return;
    // What was sent last time arrived, but the answer was lost on the way: then our part is in there already.
    st.tried = Array.isArray(st.tried) ? st.tried : [];
    const landed = there && st.tried.find((x) => x.seq === there.by[st.dev]);
    if (landed) { st.base = landed.mine; st.tried = st.tried.filter((x) => x.seq > landed.seq); keep(st); }
    const full = (x) => (x ? read(JSON.stringify(x)) : null);
    const mine = JSON.parse(JSON.stringify(host.state()));
    const next = there ? merge(full(st.base), mine, there.state) : mine;
    const shared = sharedOf(next);
    let n = there ? there.n : st.n || 0;
    if (force || !there || textOf(shared) !== textOf(sharedOf(there.state))) {
      n += 1;
      st.seq = (st.seq || 0) + 1;
      st.tried = [...st.tried, { seq: st.seq, mine: sharedOf(mine) }].slice(-6);
      keep(st);
      const body = JSON.stringify({ app: 'puddle-pets', v: 1, n, by: { ...(there ? there.by : {}), [st.dev]: st.seq }, state: shared }, null, 1);
      try { await call(st.key, `/contents/${FILE}`, { method: 'PUT', keepalive: host.hidden(), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Sync', content: base64(body), ...(there ? { sha: there.sha } : {}) }) }); } catch (err) {
        if (err.kind !== 'later' && !stopped()) { st.tried.pop(); keep(st); }          // refused, so it surely did not arrive
        throw err;
      }
      if (stopped()) return;
    }
    // Here the game may have gone on meanwhile: that goes on top, and is sent in the next round.
    const now = JSON.parse(JSON.stringify(host.state()));
    const moved = textOf(now) !== textOf(mine);
    const last = moved ? merge(mine, now, next) : next;
    const news = textOf(last) !== textOf(now);
    if (news && !host.free()) throw new Trouble('Waiting for the game.', 'again');              // coins are being counted on the screen
    const before = load();
    const { tried: gone, ...rest } = st;
    keep({ ...rest, base: shared, n, at: Date.now() });
    if (news && !host.apply(last)) { keep(before); throw new Trouble('This device cannot save right now, so it did not sync.', 'broken'); }
    if (textOf(sharedOf(last)) !== textOf(shared)) soon();
  }
  const alone = (fn) => (host.locks ? host.locks.request(KEPT, fn) : fn());          // two windows on one device take turns

  /** One sync. -> '' when it worked, or what is wrong */
  function now(force = false) {
    if (going) return going;
    if (!isOn()) return Promise.resolve('');
    clearTimeout(timer); timer = null;
    tried = Date.now();
    going = (async () => {
      try {
        set('busy');
        for (let i = 0; ; i += 1) {
          try { await alone(() => round(force)); break; } catch (err) {
            if (err.kind !== 'again' || i >= 4) throw err;
            await new Promise((ok) => { setTimeout(ok, host.pause || 400 + Math.random() * 900); });
          }
        }
        set('idle');
        return '';
      } catch (err) {
        const text = err.kind ? err.message : 'Something went wrong. It will try again later.';
        const helpless = err.kind === 'key' || err.kind === 'broken';
        set(helpless ? 'trouble' : 'waiting', text);
        if (!helpless) { clearTimeout(timer); timer = setTimeout(() => { timer = null; now(); }, err.kind === 'again' ? GAP : AGAIN); }
        return text;
      } finally { going = null; }
    })();
    return going;
  }
  function soon() { if (!timer && status !== 'trouble' && isOn()) timer = setTimeout(() => { timer = null; now(); }, Math.max(SOON, GAP - (Date.now() - tried))); }

  return {
    store, isOn, now,
    key: () => load().key || '',
    status: () => ({ on: isOn(), status, words, at: load().at || 0 }),
    changed: soon,
    /** In view for a while: is there news? */
    look() { if (isOn() && !going && !timer && status !== 'trouble' && Date.now() - tried > LOOK) now(); },
    visible() { if (isOn() && !going && Date.now() - tried > 4000) now(); },
    hidden() { if (timer && status !== 'waiting') now(); },
    /** Switches it on, or takes a new key in place of an old one. -> '' when it worked, or what is wrong */
    async connect(text) {
      const key = keyIn(text);
      if (!key) return 'That does not look like a GitHub key. It starts with github_pat_ and is quite long.';
      if (going) await going;
      const old = load();
      try {
        await checkStore(key);
        keep({ ...old, key, on: true, dev: old.dev || Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36)).join('') });
      } catch (err) { return err.kind ? err.message : 'That did not work. Please try again.'; }
      status = 'idle';
      const wrong = await now(true);                 // it also writes, so a key that may only read is noticed now
      if (wrong && status === 'trouble') { if (old.key) keep(old); else host.storage.removeItem(KEPT); if (!old.key) set('idle'); else set('trouble', wrong); }
      return wrong && !(isOn() && status === 'waiting') ? wrong : '';
    },
    /** Stops here. The pets stay, on this device and in the shared copy. */
    leave() { clearTimeout(timer); timer = null; host.storage.removeItem(KEPT); set('idle'); },
  };
}
