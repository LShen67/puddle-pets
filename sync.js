// Puddle Pets: the same pet on more than one device, for a grown-up to switch on. Off until then.
// There is no server of our own: the shared copy is one file in a private GitHub repository that belongs to the family, and
// each device holds a key that reaches only that repository. Every device keeps its own full copy and works without the
// internet. A round is: read the shared copy, put it together with what is here (merge.js), send back what it was missing.

import { merge, sharedOf, textOf } from './merge.js';
import { fresh, read } from './state.js';

const API = 'https://api.github.com';
const KEPT = 'puddle-pets-sync';
const FILE = 'pets.json';
const SOON = 2000;                       // after a change here: wait for the next one
const GAP = 8000;                        // and never send more often than this
const LOOK = 45e3;                       // how often an open app looks for news
const AGAIN = 60e3;
const PRIVATE = 60e3;                    // so long it is believed that the repository is still private
const PATIENCE = 20e3;                   // for one answer from GitHub
const OLDER = 5 * 60e3;                  // so long GitHub may still show an older copy

export function storeOf(hostname) {
  const host = String(hostname || '').toLowerCase();
  return { owner: host.endsWith('.github.io') ? host.slice(0, -'.github.io'.length) : 'example', repo: 'puddle-pets-data' };
}
/** GitHub's own page for making the key, filled in as far as that is possible. */
export const keyPage = (store) => `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: 'Games for Leo sync', description: 'Lets Games for Leo keep the same pet on our devices', target_name: store.owner, expires_in: '366', contents: 'write' })}`;
/** From what was pasted: the key, or a link with the key in it. -> '' when it is neither */
export function keyIn(text) { let t = String(text || '').trim().replace(/^.*#sync=/, ''); try { t = decodeURIComponent(t); } catch (err) { /* as it is */ } return /^(github_pat_|gh[a-z]_)\w{20,}$/.test(t) ? t : ''; }

// An older version knows nothing of taking away, or of letters, and leaves them out when it writes. But it passes on what the
// devices have noted under "by". So a copy of each travels there as well, under a name that no device has. (Two names: a version
// that knows taking away writes that copy anew, and would leave the letters out of it.)
const MINUS = '-';
const ABC = 'abc';
const abcOf = (s) => ({ born: s.born, look: s.look, abc: s.abc });
const minusOf = (s) => ({ born: s.born, less: s.less, set: { less: s.set.less }, seen: Object.fromEntries(Object.entries(s.seen).filter(([key]) => key.includes('-'))) });
/** What an older version left out is as it was: in that copy, or else when we last agreed. Unless somebody has started all over since. */
function filled(state, by, base) { return withAbc(withLess(state, by, base), by, base); }
function withAbc(state, by, base) {
  const was = (by && by[ABC]) || (base && base.abc ? abcOf(base) : null);
  return state.abc || !was || !was.abc || (state.born || 0) !== (was.born || 0) ? state : { ...state, look: was.look, abc: was.abc };
}
function withLess(state, by, base) {
  const was = (by && by[MINUS]) || (base && base.less ? minusOf(base) : null);
  if (state.less || !was || !was.less || !was.seen || (state.born || 0) !== (was.born || 0)) return state;
  return { ...state, less: was.less, set: { ...state.set, less: was.set && was.set.less }, seen: { ...was.seen, ...state.seen } };
}

class Trouble extends Error { constructor(text, kind) { super(text); this.kind = kind; } }
const base64 = (text) => { let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
const plain = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/**
 * host: { state() the live state, apply(next) -> was it kept?, free() may it be changed now?, shown() the status is another,
 *         before() called before each round -> false when the state is not kept on this device, store, storage, fetch, hidden(), locks,
 *         share: the recordings, if there are any (share.js) }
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

  /** o.none: is "not there" a good answer as well? */
  async function call(key, path, { none = false, ...o } = {}) {
    let r; let said; let late;
    const stop = new AbortController();
    const ask = async () => { const a = await host.fetch(`${API}/repos/${store.owner}/${store.repo}${path}`, { cache: 'no-store', signal: stop.signal, ...o, headers: { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json', ...(o.headers || {}) } }); return [a, a.ok ? await a.json() : await a.json().catch(() => null)]; };
    // An answer that never comes, or breaks off in the middle, is no answer: what was sent may have arrived all the same.
    try { [r, said] = await Promise.race([ask(), new Promise((ok, no) => { late = setTimeout(() => { no(new Error('no answer')); stop.abort(); }, host.patience || PATIENCE); })]); } catch (err) { throw new Trouble('No connection just now. It will sync by itself later.', 'later'); } finally { clearTimeout(late); }
    if (r.ok) return said;
    if (r.status === 401) throw new Trouble('The key has run out or was removed. Make a new one and paste it here.', 'key');
    if (r.status === 409 || (r.status === 422 && o.method)) throw new Trouble('Another device was saving too. It will try again.', 'again');
    if (r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after') || /rate limit/i.test((said && said.message) || '')))) throw new Trouble('GitHub asked the app to slow down. It will sync by itself later.', 'later');
    if (r.status === 404 && !o.method && (none || path.startsWith(`/contents/${FILE}`))) return null;
    if (r.status === 403 || r.status === 404) throw new Trouble(o.method ? 'The key can read the shared copy, but not change it. Make one with Contents set to "Read and write".' : `The key does not reach ${store.repo}. When you make it, choose "Only select repositories" and pick ${store.repo}.`, 'key');
    throw new Trouble('GitHub is not answering properly. It will try again later.', 'later');
  }
  /** Is the store there, and private? */
  let checked = 0;
  async function checkStore(key) {
    checked = 0;
    const repo = await call(key, '');
    if (repo.private !== true) throw new Trouble(`${store.repo} is not private, so nothing is sent there. Make it private on GitHub first.`, 'key');
    checked = Date.now();
  }
  /** The shared copy: { sha, n, by, state }, or null when there is none yet. */
  async function look(st) {
    const f = await call(st.key, `/contents/${FILE}?t=${Date.now()}`);
    if (!f) { await checkStore(st.key); return null; }        // no file yet, or no way in any more: GitHub says the same for both
    let box;
    try { box = JSON.parse(plain(f.content)); } catch (err) { box = null; }
    if (!box || box.app !== 'puddle-pets' || !box.state || !Array.isArray(box.state.pets)) throw new Trouble('The shared copy could not be read. Nothing on this device was changed. If it stays like this, delete pets.json on GitHub: this device then writes it anew.', 'broken');
    if (box.v > 1) throw new Trouble('Another device has a newer version. Close this app and open it again.', 'later');
    return { sha: f.sha, n: box.n || 1, by: box.by || {}, state: read(JSON.stringify(filled(box.state, box.by, st.base))) };
  }

  async function round(force) {
    // what is not kept here would be missing after the next start, and would then be taken away from the others
    if (host.before() === false) throw new Trouble('This device cannot save right now, so it did not sync.', 'broken');
    const st = load();
    if (!st.key || !st.on) return;
    const stopped = () => { const now = load(); return !now.on || now.key !== st.key || now.dev !== st.dev; };
    const there = await look(st);
    if (stopped()) return;
    if (there && st.n && there.n < st.n) {          // an older copy than the one we know
      if (!st.older) { st.older = Date.now(); keep(st); }
      if (Math.abs(Date.now() - st.older) < OLDER) throw new Trouble('GitHub has not caught up yet. It will try again.', 'again');
      st.base = null; st.tried = [];     // it stays like that: somebody put it back, or made it anew. Then it is as on the first day
    } else if (st.older) { delete st.older; keep(st); }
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
      const part = sharedOf(mine);
      const was = st.tried[st.tried.length - 1];
      if (!was || textOf(was.mine) !== textOf(part)) { st.seq = (st.seq || 0) + 1; st.tried = [...st.tried, { seq: st.seq, mine: part }].slice(-6); }        // (the same once more keeps its number)
      keep(st);
      const body = JSON.stringify({ app: 'puddle-pets', v: 1, n, by: { ...(there ? there.by : {}), [st.dev]: st.seq, [MINUS]: minusOf(shared), [ABC]: abcOf(shared) }, state: shared }, null, 1);
      if (Math.abs(Date.now() - checked) > PRIVATE) await checkStore(st.key);          // somebody may have made it public meanwhile
      // Even a refusal does not say that it has not arrived: when a line breaks, browsers send it again by themselves, and the second one is refused.
      await call(st.key, `/contents/${FILE}`, { method: 'PUT', keepalive: host.hidden(), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Sync', content: base64(body), ...(there ? { sha: there.sha } : {}) }) });
      if (stopped()) return;
    }
    // Here the game may have gone on meanwhile: that goes on top, and is sent in the next round.
    const now = JSON.parse(JSON.stringify(host.state()));
    const moved = textOf(now) !== textOf(mine);
    const last = moved ? merge(mine, now, next) : next;
    const news = textOf(last) !== textOf(now);
    if (news && !host.free()) throw new Trouble('Waiting for the game.', 'game');              // coins are being counted on the screen
    const before = load();
    const { tried: gone, older, ...rest } = st;
    keep({ ...rest, base: shared, n, at: Date.now() });
    if (news && !host.apply(last)) { keep(before); throw new Trouble('This device cannot save right now, so it did not sync.', 'broken'); }
    if (textOf(sharedOf(last)) !== textOf(shared)) soon();
  }
  let tapes = null;                      // the recordings that are on their way
  let more = false;
  function recordings(force) {
    if (!host.share || host.hidden()) return;
    if (tapes) { more = more || force; return; }
    const st = load();
    let sure = false;                    // is the repository still private? Or else no voice goes there
    const ask = async (path, { gone = false, ...o } = {}) => { if (!isOn() || load().key !== st.key) throw new Trouble('', 'later'); if (o.method && !gone && !sure) { await checkStore(st.key); sure = true; } return call(st.key, path, o); };
    tapes = alone(() => host.share.round(ask, force), `${KEPT}-recordings`).catch(() => {}).then(() => { tapes = null; if (more) { more = false; recordings(true); } });
  }
  /** Two windows on one device take turns. One that was put to sleep in the middle may never come to an end: then this one says so. */
  async function alone(fn, name = KEPT) {
    if (!host.locks) return fn();
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), (host.patience || PATIENCE) * 1.5);
    try { return await host.locks.request(name, { signal: stop.signal }, () => { clearTimeout(late); return fn(); }); } catch (err) { throw stop.signal.aborted ? new Trouble('The game is open twice on this device. Close the other window, and it will sync.', 'later') : err; } finally { clearTimeout(late); }
  }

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
        recordings(force);               // the pets are safe now. The voices come after them, and nobody waits for those
        return '';
      } catch (err) {
        const text = err.kind ? err.message : 'Something went wrong. It will try again later.';
        const helpless = err.kind === 'key' || err.kind === 'broken';
        set(helpless ? 'trouble' : 'waiting', text);
        clearTimeout(timer); timer = null;
        // (a page that lies behind takes nothing over before it is looked at again: see visible)
        if (!helpless && !(err.kind === 'game' && host.hidden())) timer = setTimeout(() => { timer = null; now(); }, err.kind === 'again' || err.kind === 'game' ? GAP : AGAIN);
        return text;
      } finally { going = null; }
    })();
    return going;
  }
  const since = () => Math.abs(Date.now() - tried);               // (a clock that was wrong, and has been put right, is no reason to wait for hours)
  function soon() { if (!timer && status !== 'trouble' && isOn()) timer = setTimeout(() => { timer = null; now(); }, Math.max(SOON, GAP - since())); }

  return {
    store, isOn, now,
    /** When the recordings that are on their way have arrived */
    recordings: async () => { while (tapes) await tapes; },
    key: () => load().key || '',
    status: () => ({ on: isOn(), status, words, at: load().at || 0 }),
    changed: soon,
    /** In view for a while: is there news? */
    look() { if (isOn() && !going && !timer && status !== 'trouble' && since() > LOOK) now(); },
    visible() { if (isOn() && !going && (status === 'waiting' || since() > 4000)) now(); },
    hidden() { if (timer && status !== 'waiting') now(); },
    /**
     * Switches it on, or takes a new key in place of an old one. -> '' when it worked, or what is wrong; or { pets, coins }, what is
     * left from before, when one of the devices was started all over. Then a grown-up says what counts: how is 'keep' or 'new'
     */
    async connect(text, how = '') {
      const key = keyIn(text);
      if (!key) return 'That does not look like a GitHub key. It starts with github_pat_ and is quite long.';
      let old;
      try {
        await checkStore(key);
        while (going) await going;
        old = load();
        if (!old.base && !how) {
          host.before();
          const there = await look({ key });
          const mine = host.state();
          const left = there && (there.state.born < mine.born ? there.state : there.state.born > mine.born ? mine : null);
          if (left && (left.pets.length || left.won || left.sums)) return { pets: left.pets.length, coins: left.coins };
        }
        // (agreed on nothing but an empty game: then the one that was started over later counts)
        keep({ ...old, ...(how === 'new' ? { base: sharedOf(fresh()) } : {}), key, on: true, dev: old.dev || Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36)).join('') });
      } catch (err) { return err.kind ? err.message.replace(/ It will .*/, ' Please try again in a moment.') : 'That did not work. Please try again.'; }        // (it is not on yet, so nothing happens by itself)
      status = 'idle';
      const wrong = await now(true);                 // it also writes, so a key that may only read is noticed now
      if (wrong && status === 'trouble') { if (old.key) keep(old); else host.storage.removeItem(KEPT); if (!old.key) set('idle'); else set('trouble', wrong); }
      return wrong && !(isOn() && status === 'waiting') ? wrong : '';
    },
    /** Stops here. The pets stay, on this device and in the shared copy. */
    leave() { clearTimeout(timer); timer = null; host.storage.removeItem(KEPT); if (host.share) host.share.leave(); set('idle'); },
  };
}
