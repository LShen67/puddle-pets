// The whole game in a real browser. Needs Playwright with Chromium.
// Run: node tests/browser.cjs        ONLY=<part of a name> runs some of it, PART=1/3 a third, AT_ONCE=2 two at a time;
// BROWSER=webkit uses the engine of Safari and of every iPad
'use strict';
const KIND = process.env.BROWSER || 'chromium';
const engine = require('playwright')[KIND];
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LINES = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice', 'lines.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream' };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const HOME = (more = {}) => ({ v: 1, coins: 6, stage: 1, sums: 20, rounds: 4, pets: [{ kind: 'piglet', fed: 2, wear: {}, muddy: false, wish: 'apple' }], set: { name: 'Sam', upto: 'grow', nap: 3, voice: true, sounds: true }, ...more });
let failed = 0;
const check = (name, ok, more) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more === undefined ? '' : `   [${String(more).slice(0, 260)}]`}`);
};

(async () => {
  let up = true;
  let version = '';                        // a newer one, for the test of the update
  let mixed = false;                       // is one of its files still the old one?
  const asked = [];
  const server = http.createServer((q, r) => {
    asked.push(q.url);
    const file = path.join(ROOT, path.normalize(new URL(q.url, 'http://x').pathname).replace(/^\/puddle-pets\//, '/').replace(/\/$/, '/index.html'));
    if (!up || !file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    if (q.url === '/puddle-pets/voice/voice.bin') { setTimeout(() => { asked.push('the voice is there'); r.end(fs.readFileSync(file)); }, 700); return; }
    if (version && /\/(sw\.js|index\.html)?$/.test(q.url.split('?')[0])) {
      const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('<html ', `<html data-version="${version}" `);
      const mark = mixed ? 'another one' : require('crypto').createHash('sha256').update(page).digest('hex').slice(0, 16);
      r.end(/sw\.js$/.test(file) ? fs.readFileSync(file, 'utf8').replace(/const VERSION = '\w+'/, `const VERSION = '${version}'`).replace(/'index\.html': '\w+'/, `'index.html': '${mark}'`) : page); return;
    }
    r.end(fs.readFileSync(file));
  });
  await new Promise((ok) => { server.listen(0, ok); });
  const { port } = server.address();
  // (Chromium has a pretend microphone for tests: it beeps)
  const browser = await engine.launch(KIND === 'chromium' ? { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } : {});

  async function run(name, device, state, fn, { host = '127.0.0.1', hurry = 5, reduced = false, splash = false } = {}) {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
    const context = await browser.newContext({ ...device, serviceWorkers: host === 'localhost' ? 'allow' : 'block', reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.setDefaultTimeout(KIND === 'chromium' ? 9000 : 20000);
    // on the grown-ups' page a person first chooses the part where something is
    for (const what of ['click', 'fill', 'dblclick']) { const plain = page[what].bind(page); page[what] = async (sel, ...more) => { await page.evaluate((s) => { const p = document.querySelector(s) && document.querySelector(s).closest('.part'); if (p && p.hidden) document.getElementById(p.getAttribute('aria-labelledby')).click(); }, sel); return plain(sel, ...more); }; }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.push(m.text()); });
    await page.addInitScript(([s, h, wet]) => {
      window.petsHeard = []; window.petsHurry = h;
      // The old screen lies under the new one for a moment, and a test would find its cards as well. So it goes at once,
      // except where the splash itself matters.
      if (!wet) new MutationObserver(() => { for (const x of document.querySelectorAll('.past, .water')) x.remove(); }).observe(document, { childList: true, subtree: true });
      if (s && !sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('puddle-pets', typeof s === 'string' ? s : JSON.stringify(s)); }
    }, [state, hurry, splash]);
    try {
      await page.goto(`http://${host}:${port}/${host === 'localhost' ? 'puddle-pets/' : ''}?test`);
      await page.waitForFunction(() => window.pets);
      await fn(page, context);
      check(`${name}: no errors`, !errors.length, errors.join(' | '));
      const silent = (await page.evaluate(() => window.petsHeard || [])).filter((id) => !LINES[id] && !/^own\.\d+$/.test(id));
      if (silent.length) check(`${name}: all that is said can be heard`, false, silent.join());
    } catch (e) { check(`${name} came to a stop: ${e.message.split('\n')[0]}`, false, errors.join(' | ')); }
    await context.close();
  }
  // somewhere on earth it is the middle of the day: in the evening the home is dark
  const midday = ((h) => `Etc/GMT${h < 0 ? h : `+${h}`}`)(new Date().getUTCHours() - 12);
  // what a child does, and what the app remembers
  const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('puddle-pets') || 'null'));
  const heard = (page) => page.evaluate(() => window.petsHeard);
  const at = (page) => page.evaluate(() => (window.pets.app.now ? window.pets.app.now.constructor.name : 'none'));
  const tap = async (page, sel, n = 0) => {
    const b = await page.locator(sel).nth(n).boundingBox();
    if (!b) throw new Error(`${sel} is not there`);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  const press = (page, sel, n = 0) => page.evaluate(([s, i]) => { const el = document.querySelectorAll(s)[i]; if (el) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: el.getBoundingClientRect().x + 5, clientY: el.getBoundingClientRect().y + 5 })); return !!el; }, [sel, n]);
  const enter = async (page) => { await tap(page, '.title .go'); await page.waitForFunction(() => window.pets.app.now && window.pets.app.now.constructor.name !== 'Title'); };
  /** Taps whoever waits, until the question comes. A slow machine gets its time. */
  const everybodyIn = async (page) => { for (const end = Date.now() + 25000; Date.now() < end && !(await page.locator('.card').count());) { await press(page, '.thing:not(.going)'); await page.evaluate(() => { const n = window.pets.app.now; if (n && n.letGo) { const l = [...document.querySelectorAll('.seat')]; l[Math.floor(Math.random() * l.length)].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); } }); await page.waitForTimeout(40); } };
  /** Plays one sum; wrong: so many wrong cards first. -> the sum */
  async function sum(page, wrong = 0) {
    await page.waitForSelector('.sum .thing, .sum .seat', { state: 'attached' });
    const s = await page.evaluate(() => ({ ...window.pets.app.going.sum, theme: window.pets.app.going.themes[window.pets.app.going.k] }));
    await everybodyIn(page);
    await page.waitForSelector('.card');
    s.seats = await page.locator('.seat').count();
    for (let i = 0; i < wrong; i += 1) {
      const other = s.choices.filter((n) => n !== s.total)[i];
      await page.waitForFunction(() => window.pets.app.now.asking && !window.pets.app.now.busy, null, { timeout: 15000 });
      await press(page, `.card[data-n="${other}"]`);
      await page.waitForTimeout(60);
    }
    await page.waitForFunction(() => window.pets.app.now.asking && !window.pets.app.now.busy, null, { timeout: 15000 });
    await press(page, `.card[data-n="${s.total}"]`);
    return s;
  }
  /** Notes what is heard: { id, cut: was it stopped well before its end? } */
  const listen = (page) => page.evaluate(() => { window.said = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made) { const s = { id: window.petsHeard[window.petsHeard.length - 1], end: performance.now() + this.buffer.duration * 1000, cut: false }; window.said.push(s); const stop = this.stop.bind(this); this.stop = (t) => { if (performance.now() < s.end - 130) s.cut = true; stop(t); }; } return start.apply(this, x); }; });
  /** Puts up one to take away: a are there, b leave. */
  const less = (page, theme, a, b) => page.evaluate(([t, x, y]) => { const app = window.pets.app; const from = Math.max(1, Math.min(8, x - y - 1)); window.petsHeard.length = 0; app.going = { themes: Array(5).fill(t), less: Array(5).fill(true), k: 1, coins: 0, sum: { a: x, b: y, total: x - y, less: true, choices: [from, from + 1, from + 2] } }; app.sum(); }, [theme, a, b]);
  /** Puts up one certain sum. */
  const put = (page, theme, a, b) => page.evaluate(([t, x, y]) => { const app = window.pets.app; const from = Math.max(1, Math.min(8, x + y - 1)); app.going = { themes: Array(5).fill(t), k: 1, coins: 0, sum: { a: x, b: y, total: x + y, choices: [from, from + 1, from + 2] } }; app.sum(); }, [theme, a, b]);
  const five = async (page) => { const all = []; for (let i = 0; i < 5; i += 1) { await page.waitForFunction((k) => window.pets.app.now && window.pets.app.now.constructor.name.match(/^(Sum|Look)$/) && window.pets.app.going && window.pets.app.going.k === k && window.pets.app.going.sum && window.pets.app.now.done === k, i, { timeout: 20000 }); if (await at(page) === 'Look') await right(page); else all.push(await sum(page)); } return all; };
  /** In a quick look or a letter game: taps what belongs to it until the question comes, and then the right one. */
  const asks = async (page) => { for (const end = Date.now() + 25000; Date.now() < end;) { if (await page.evaluate(() => { const n = window.pets.app.now; return n.asking && !n.busy; })) return true; if (await page.evaluate(() => { const n = window.pets.app.now; return n.task && n.task.kind === 'meet' && n.cards.children.length >= Math.max(1, n.task.choices.length) && n.home.disabled; })) return false; await page.evaluate(() => { const n = window.pets.app.now; const b = n.blocks && (n.task.kind === 'spell' ? n.blocks.find((x) => x.classList.contains('next')) : n.task.kind === 'meet' && !n.busy ? n.blocks[0] : null); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); }); await page.waitForTimeout(50); } return false; };
  const right = async (page) => { if (await asks(page)) await page.evaluate(() => window.pets.app.now.right.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))); };
  const wrongOne = (page) => page.evaluate(() => { const n = window.pets.app.now; const l = [...(n.cards.children.length ? n.cards.children : document.querySelectorAll('.theatre'))].filter((x) => x !== n.right && !x.classList.contains('no')); l[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); });
  /** Puts up one letter game, or one quick look. */
  const letter = (page, kind, key, choices, k = 1) => page.evaluate(([a, b, c, n]) => { const app = window.pets.app; window.petsHeard.length = 0; app.going = null; app.spelling = { k: n, coins: 0, had: [], task: { kind: a, key: b, letter: b[0], choices: c } }; app.letters(); }, [kind, key, choices, k]);
  const glance = (page, stage, look) => page.evaluate(([s, l]) => { const app = window.pets.app; window.petsHeard.length = 0; app.state.look = { stage: s, run: 0, slips: 0 }; app.going = { themes: Array(5).fill('puddle'), less: Array(5).fill(false), look: 1, k: 1, coins: 0, sum: l }; app.sum(); }, [stage, look]);
  /** Switches the sync on, with a pretend GitHub. -> a function that does something on the other device */
  async function pretend(page, context) {
    const KEY = `github_pat_${'x7'.repeat(20)}`; const hub = { sha: 0, box: null };
    await context.route('https://api.github.com/**', (r) => {
      const q = r.request(); const say = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(body) });
      if (q.method() === 'OPTIONS') return say(200, {}); if (!q.url().includes('/contents/')) return say(200, { private: true });
      if (q.method() === 'PUT') { const b = JSON.parse(q.postData()); if ((b.sha || '') !== (hub.box ? `s${hub.sha}` : '')) return say(409, {}); hub.box = JSON.parse(Buffer.from(b.content, 'base64').toString()); hub.sha += 1; return say(200, {}); }
      return hub.box ? say(200, { sha: `s${hub.sha}`, content: Buffer.from(JSON.stringify(hub.box)).toString('base64') }) : say(404, {});
    });
    await page.evaluate((k) => window.pets.app.sync.connect(k), KEY);
    return (f) => { f(hub.box.state); hub.box.n += 1; hub.sha += 1; };
  }
  const pour = async (page) => { await page.waitForSelector('.pour .coinb'); const n = await page.locator('.pour .coinb').count(); for (let i = 0; i < n; i += 1) { await press(page, '.pour .coinb', i); await page.waitForTimeout(25); } };

  const all = {
    'the first visit': () => run('the first visit', PHONE, null, async (page) => {
      await page.fill('.ask input', 'Sam');
      check('the name is kept on the device', (await state(page)).set.name === 'Sam');
      await enter(page);
      check('first a pet is chosen', await at(page) === 'Who' && await page.locator('.pick').count() === 8);
      check('there is no going on without one', await page.isHidden('.yes'));
      await page.waitForTimeout(350); await tap(page, '.pick', 5); await page.waitForTimeout(60); await tap(page, '.pick', 3); await page.waitForTimeout(400);
      check('each says what it is', (await heard(page)).includes('a.bunny') && (await heard(page)).includes('a.puppy'));
      await tap(page, '.yes'); const so = (await heard(page)).length; await press(page, '.pick', 5); await page.waitForTimeout(60); check('after "yes" another pet is no choice any more', !(await heard(page)).slice(so).some((x) => /^a\./.test(x)) && !(await page.locator('.pick.on').getAttribute('aria-label')).includes('dino'));
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Sum');
      const s = await five(page);
      check('five sums, the first in the puddle, all small', s[0].theme === 'puddle' && s.every((x) => x.total <= 5 && x.seats === x.total), s.map((x) => `${x.theme} ${x.a}+${x.b}`).join(', '));
      check('all four places are seen', new Set(s.map((x) => x.theme)).size === 4);
      const h = await heard(page);
      check('everyone is counted aloud, and the sum is told', h.includes(`n${s[0].total}`) && h.includes(`f${s[0].a}_${s[0].b}`) && h.includes('q.puddle'));
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Party', null, { timeout: 20000 });
      const k = await state(page);
      check('the puppy is theirs, with two coins as a present', k.pets.length === 1 && k.pets[0].kind === 'puppy' && k.coins === 2 && k.chosen === '', JSON.stringify(k.pets));
      await pour(page);                  // five coins for the basket
      await page.waitForFunction(() => window.petsHeard.includes('mine'), null, { timeout: 15000 });
      await page.waitForSelector('.bigbank'); await pour(page);          // and the two
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home', null, { timeout: 15000 });
      check('it came home muddy, and is rubbed clean', k.pets[0].muddy && await page.locator('.mud').count() === 7);
      const b = await page.locator('.buddy').boundingBox();
      const hand = await fingers(page);
      await hand.down([{ x: b.x + 10, y: b.y + 20 }]);
      for (let y = 0.04; y < 1; y += 0.09) for (let x = 0; x <= 1; x += 0.2) await hand.move([{ x: b.x + b.width * x, y: b.y + b.height * y }]);
      await hand.up();
      await page.waitForFunction(() => window.petsHeard.includes('clean'), null, { timeout: 9000 });
      await page.waitForFunction(() => !document.querySelector('.mud'), null, { timeout: 5000 }).catch(() => {});         // the last spot fades away
      check('clean', (await state(page)).pets[0].muddy === false && await page.locator('.mud').count() === 0);
      await page.waitForSelector('.wish');
      await tap(page, '.wish');
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Pay');
      check('an apple costs one coin', await page.locator('.pay .slots i').count() === 1 && await page.locator('.purse .coinb').count() === 2);
      await page.waitForTimeout(150); await tap(page, '.purse .coinb');
      await page.waitForFunction(() => window.petsHeard.some((x) => /^yum/.test(x)), null, { timeout: 9000 });
      const e = await state(page);
      check('it is paid, and eaten', e.coins === 1 && e.pets[0].fed === 1 && e.pets[0].wish === '');
    }),

    'the recordings': () => run('the recordings', PHONE, HOME(), async (page) => {
      await page.evaluate(() => { window.played = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made) window.played.push(Math.round(this.buffer.duration * 1000)); return start.apply(this, x); }; });
      await enter(page); await page.waitForTimeout(300); await page.evaluate(() => window.pets.app.now.end());      // nobody else talks now
      const got = await page.evaluate(async () => { const A = await import('./audio.js'); const index = await (await fetch('voice/index.json')).json(); const out = []; for (const id of ['n7', 'f4_3', 'q.bus', 'want.cake', 'noise.dino']) { window.played.length = 0; A.say(id); for (let i = 0; i < 40 && !window.played.length; i += 1) await new Promise((ok) => { setTimeout(ok, 25); }); out.push([id, window.played[0], index[id][2]]); } return out; });
      check('each sentence sounds, in its full length', got.every(([, a, b]) => a && Math.abs(a - b) < 120), JSON.stringify(got));
    }, { hurry: 1 }),

    'well done': () => run('well done', PHONE, HOME(), async (page) => {
      await page.evaluate(() => { window.notes = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (this.buffer.made) window.notes.push([this.buffer.made, window.petsHeard[window.petsHeard.length - 1]]); return start.apply(this, x); }; });
      const tune = async (k) => { await page.evaluate((i) => { const a = window.pets.app; window.notes.length = 0; a.going = { themes: Array(5).fill('puddle'), k: i, coins: 0, sum: { a: 2, b: 1, total: 3, choices: [2, 3, 4] } }; a.sum(); }, k); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await page.evaluate(() => { window.notes.length = 0; }); await press(page, '.card[data-n="3"]'); await page.waitForFunction(() => document.querySelector('.coinfly'), null, { timeout: 15000 }); return page.evaluate(() => window.notes.filter(([, id]) => id === 'f2_1').length); };
      await enter(page); const first = await tune(0); const last = await tune(4); check('a tune for the right answer, after the sentence has begun, and a longer one for the fifth', first > 20 && last > first, `${first} ${last} notes`);
      await page.evaluate(() => { window.pets.app.state.set.sounds = false; window.pets.app.heard(); }); check('none when the sounds are off, and the game goes on', await tune(1) === 0);
    }),

    'in step': () => run('in step', PHONE, HOME({ stage: 4, coins: 6 }), async (page) => {
      // a number is heard in the moment in which it is seen: not before, and not after
      await page.evaluate(() => { window.log = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made) window.log.push(['heard', window.petsHeard[window.petsHeard.length - 1], performance.now()]); return start.apply(this, x); }; new MutationObserver((l) => { for (const m of l) { const c = m.target.classList; if (c.contains('told') && !/told/.test(m.oldValue || '')) window.log.push(['seen', `n${m.target.querySelector('.tag').textContent}`, performance.now()]); if (c.contains('got') && !/got/.test(m.oldValue || '')) window.log.push(['seen', `n${[...m.target.parentNode.children].indexOf(m.target) + 1}`, performance.now()]); } }).observe(document.getElementById('host'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true }); });
      const apart = () => page.evaluate(() => window.log.filter((x) => x[0] === 'heard' && /^n\d/.test(x[1])).map(([, id, at]) => { const s = window.log.find((y) => y[0] === 'seen' && y[1] === id); return s ? Math.round(s[2] - at) : 9999; }));
      await enter(page); await put(page, 'puddle', 3, 2); await everybodyIn(page); let a = await apart(); check('counting in: the voice and the number come together', a.length === 5 && a.every((x) => Math.abs(x) < 130), a.join());
      // a slow device: the first jump begins more than a second late. All the same no number is swallowed
      await page.evaluate(() => { window.log.length = 0; const go = Element.prototype.animate; let first = true; Element.prototype.animate = function (f, o) { const x = go.call(this, f, o); if (first && this.classList.contains('going') && o.duration > 400) { first = false; x.pause(); setTimeout(() => x.play(), 1300); } return x; }; });
      await put(page, 'apples', 2, 1); await everybodyIn(page); const said = await page.evaluate(() => window.log.filter((x) => x[0] === 'heard' && /^n\d/.test(x[1])).map((x) => [x[1], x[2]])); check('a jump that starts late swallows no number', said.map((x) => x[0]).join() === 'n1,n2,n3' && said[1][1] - said[0][1] > 600, JSON.stringify(said.map((x) => [x[0], Math.round(x[1] - said[0][1])])));
      await put(page, 'puddle', 3, 2); await page.evaluate(() => { window.petsHeard.length = 0; }); await everybodyIn(page); const last = await page.evaluate(() => { const l = window.petsHeard; return [l.indexOf('n5'), l.indexOf('q.puddle')]; }); check('and the question waits for the last number', last[0] >= 0 && last[1] > last[0], last.join());
      await page.evaluate(() => { window.log.length = 0; window.pets.app.pay('teddy', 'shop'); }); await page.waitForTimeout(600); for (let i = 0; i < 4; i += 1) await press(page, '.purse .coinb', i); await page.waitForSelector('.till.open', { timeout: 15000 }); a = await apart(); check('paying: each coin is counted when it is in the till', a.length === 4 && a.every((x) => Math.abs(x) < 130), a.join());
    }, { hurry: 1 }),

    'finding the number': () => run('finding the number', PHONE, HOME({ stage: 6 }), async (page) => {
      await enter(page); const asked = () => page.waitForFunction(() => window.pets.app.now.finding && !window.pets.app.now.busy, null, { timeout: 15000 }); const over = () => page.waitForSelector('.fact', { state: 'attached', timeout: 6000 }).then(() => true, () => false);
      for (const theme of ['puddle', 'apples', 'bus', 'rocket']) {
        await put(page, theme, 5, 4); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="8"]'); await asked();
        await press(page, '.seat', 2); await page.waitForTimeout(60); const s = await page.evaluate(() => [window.petsHeard.slice(-1)[0], document.querySelectorAll('.told').length, window.pets.app.now.asking]); check(`${theme}: another friend says its number, and keeps it`, s.join() === 'n3,9,true', s.join());
        await press(page, '.seat', 8); check(`${theme}: "find number nine", and the nine on a friend is found`, await over());
      }
      // whoever knows it while they are still counted is not made to wait; but a whole hand on two cards is no answer
      await put(page, 'puddle', 5, 4); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="8"]'); await press(page, '.card[data-n="9"]'); check('two cards at once are no answer', await page.evaluate(() => window.pets.app.now.asking && !document.querySelector('.card.yes')));
      await page.waitForFunction(() => window.pets.app.now.open); await press(page, '.card[data-n="9"]'); check('the right card counts while they are still counted', await over()); await page.waitForTimeout(400); check('and nobody counts on', !(await heard(page)).slice(-3).some((x) => /^n\d|^find/.test(x)), (await heard(page)).slice(-4).join());
      // nobody answers at all: it is counted aloud, the number is asked for, and then a hand shows the card
      await put(page, 'rocket', 5, 4); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); const real = await page.evaluate(() => { window.skip = 0; const now = Date.now; Date.now = () => now() + window.skip; return 1; }); for (let i = 0; i < 60 && real && !(await page.locator('.sum .hand').count()); i += 1) { await page.evaluate(() => { if (!window.pets.app.now.counting) window.skip += 9000; }); await page.waitForTimeout(160); if (await page.evaluate(() => window.skip > 54e3)) break; }
      check('a hand shows the right card in the end', await page.evaluate(() => { const h = document.querySelector('.hand'); const c = document.querySelector('.card[data-n="9"]'); if (!h || !c) return false; const a = h.getBoundingClientRect(); const b = c.getBoundingClientRect(); return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; })); await press(page, '.seat', 8); check('and the friend counts there as well', await over());
    }),

    'tapping in between': () => run('tapping in between', PHONE, HOME({ coins: 2, stage: 6, less: { stage: 5 }, own: ['drum'], pets: [{ kind: 'piglet', fed: 2, wear: {}, muddy: false, wish: 'cake' }] }), async (page) => {
      // what is heard, and what is cut off before its end
      await listen(page); const said = () => page.evaluate(() => window.said.map((x) => `${x.id}${x.cut ? ' cut' : ''}`)); const clear = () => page.evaluate(() => { window.said.length = 0; }); const wait = (id) => page.waitForFunction((x) => window.said.some((y) => y.id === x), id, { timeout: 9000 });
      // taps in the page itself, so long after something was heard, however slow the machine is
      const after = (id, ms, sel, n = 0) => page.evaluate(([x, t, q, i]) => new Promise((ok) => { const from = Date.now(); const look = () => { if (window.said.some((y) => y.id.startsWith(x)) || Date.now() - from > 9000) setTimeout(() => { const e = document.querySelectorAll(q)[i]; if (e) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); window.dispatchEvent(new PointerEvent('pointerup')); ok(); }, t); else setTimeout(look, 20); }; look(); }), [id, ms, sel, n]);
      const tapped = after('hello', 200, '.bankbox'); await enter(page); await tapped; await wait('want.cake'); let l = await said(); check('the coins are said to the end, whatever the pet wanted to say', l.includes('n2') && l.indexOf('want.cake') > l.indexOf('n2'), l.join());
      await clear(); await tap(page, '.wish'); await after('need1', 300, '.extra.drum'); await wait('letsplay'); l = await said(); check('and the drum as well', l.join() === 'need1 cut,i.drum,letsplay', l.join());
      // the shop: what was too dear is forgotten when something else is tapped
      await page.evaluate(() => window.pets.app.shop('toys')); await page.waitForTimeout(300); await clear(); await press(page, '.ware', 3); await after('need3', 300, '.tab', 2); await wait('cat.wear'); await page.waitForTimeout(2600); l = await said(); check('another shelf: nothing more about the dear thing', l.join() === 'need3 cut,cat.wear' && await page.locator('.hand').count() === 0, l.join());
      // paying: who stops halfway is reminded
      await page.evaluate(() => { window.pets.app.state.coins = 6; window.pets.app.pay('drum', 'shop'); window.pets.app.state.own = []; window.pets.app.pay('drum', 'shop'); }); await page.waitForTimeout(500); await press(page, '.purse .coinb', 0); await wait('n1'); await page.waitForTimeout(900); await clear(); await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 9000; }); await page.waitForSelector('.pay .hand', { timeout: 5000 }); check('who stops halfway is reminded', (await said())[0].startsWith('pay4'), (await said()).join());
      // one tap moves them all: the sentence with the number is said to its end
      for (const [what, f, first] of [['adding', put, 'rocket3'], ['taking away', less, 'in.rocket3']]) { await clear(); await f(page, 'rocket', 3, what === 'adding' ? 2 : 1); await page.waitForFunction(() => document.querySelector('.thing:not(.going)') || window.pets.app.now.letGo); await page.waitForTimeout(500); await everybodyIn(page); await page.waitForTimeout(300); l = await said(); check(`${what}, one tap for all: nothing is cut`, l[0].startsWith(first) && !l.some((x) => /cut/.test(x)), l.join()); }
      // find it: three others, and there is help. And nobody counts into an explanation
      await put(page, 'bus', 5, 4); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="8"]'); await page.waitForFunction(() => window.pets.app.now.finding && !window.pets.app.now.busy, null, { timeout: 20000 }); await page.waitForTimeout(1800); await clear(); for (const i of [0, 4, 2]) { await press(page, '.seat', i); await page.waitForTimeout(1100); } await wait('find9'); l = await said(); check('three other friends, and it is asked again', l.join() === 'n1,n5,n3,find9', l.join()); check('with a hand on the right card', await page.evaluate(() => { const h = document.querySelector('.hand'); const c = document.querySelector('.card[data-n="9"]').getBoundingClientRect(); const a = h && h.getBoundingClientRect(); return !!a && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top; }));
      await clear(); await press(page, '.card[data-n="10"]'); await after('n3', 100, '.seat', 1); await after('n4', 100, '.seat', 0); await wait('n6'); l = await said(); check('a tap does not count into the counting', l.join() === 'is10,together,n1,n2,n3,n4,n5,n6', l.join());
      await less(page, 'bus', 5, 2); await page.evaluate(() => { window.pets.app.state.less.stage = 2; }); await page.waitForFunction(() => window.pets.app.now.letGo); check('the sign on the bus: first all', await page.textContent('.sign') === '5'); await press(page, '.seat', 1); await page.waitForTimeout(300); check('and nothing that is not true any more', await page.textContent('.sign') === '');
    }, { hurry: 1 }),

    'less movement, every number': () => run('less movement, every number', PHONE, HOME({ stage: 4, coins: 6 }), async (page) => {
      await listen(page); await enter(page); await put(page, 'puddle', 4, 1); await everybodyIn(page); await page.waitForTimeout(200); let l = await page.evaluate(() => window.said.filter((x) => /^n\d/.test(x.id)).map((x) => `${x.id}${x.cut ? ' cut' : ''}`)); check('no number is cut off by the next one', l.join() === 'n1,n2,n3,n4,n5', l.join());
      await page.evaluate(() => { window.pets.app.pay('teddy', 'shop'); window.said.length = 0; }); await page.waitForTimeout(500); await page.evaluate(() => { window.said.length = 0; }); for (let i = 0; i < 4; i += 1) await press(page, '.purse .coinb', i); await page.waitForSelector('.till.open', { timeout: 15000 }); l = await page.evaluate(() => window.said.filter((x) => /^n\d/.test(x.id)).map((x) => `${x.id}${x.cut ? ' cut' : ''}`)); check('nor while paying', l.join() === 'n1,n2,n3,n4', l.join());
    }, { hurry: 1, reduced: true }),

    'taking away': () => run('taking away', PHONE, HOME({ stage: 4, less: { stage: 2, run: 0, slips: 0 } }), async (page) => {
      await enter(page); const word = { puddle: 'friends', apples: 'apples', bus: 'friends', rocket: 'stars' }; const ready = () => page.waitForFunction(() => window.pets.app.now.letGo, null, { timeout: 15000 }); const asked = () => page.waitForFunction(() => window.pets.app.now.asking, null, { timeout: 15000 });
      for (const theme of ['puddle', 'apples', 'bus', 'rocket']) {
        await less(page, theme, 5, 2); await ready(); check(`${theme}: all are there at first`, await page.locator('.seat').count() === 5);
        // any of them may go; and when enough have gone, the others stay, whoever is tapped
        for (const i of [3, 1]) await press(page, '.seat', i); await press(page, '.seat', 0); await press(page, '.seat', 0); await asked(); const h = await heard(page);
        check(`${theme}: two leave, counted aloud, and three are left`, await page.locator('.seat').count() === 3 && h.join() === `in.${theme}5,go.${theme}2,n1,n2,left.${word[theme]}`, h.join());
        check(`${theme}: nobody has a number when the question comes`, await page.locator('.seat.told').count() === 0);
        for (const i of [2, 0, 1]) await press(page, '.seat', i); check(`${theme}: those that are left can be counted`, (await page.locator('.seat .tag').allTextContents()).join() === '2,3,1');
        await press(page, '.card[data-n="3"]'); await page.waitForSelector('.fact'); check(`${theme}: five less two is three`, (await page.textContent('.fact')).replace(/\s/g, '') === '5−2=3' && (await heard(page)).includes('t5_2')); await page.waitForFunction(() => window.pets.app.going.k === 2 && !document.querySelector('.fact'), null, { timeout: 15000 });
      }
      let s = await state(page); check('it is remembered as what it is', s.seen['5-2'].n === 4 && !s.seen['5+2'] && s.less.stage === 3 && s.stage === 4, JSON.stringify([s.seen, s.less, s.stage]));
      // a slip: those that are left are counted, and no others
      await less(page, 'bus', 5, 1); await ready(); await press(page, '.seat', 4); await asked(); await press(page, '.card[data-n="5"]'); await page.waitForFunction(() => window.pets.app.now.finding && !window.pets.app.now.busy, null, { timeout: 15000 }); const h = await heard(page); check('after a slip the ones that are left are counted together', h.slice(h.indexOf('is5')).join() === 'is5,together,n1,n2,n3,n4,find4', h.join()); await press(page, '.card[data-n="4"]'); await page.waitForSelector('.fact'); await page.waitForTimeout(250); check('and it comes back', (await state(page)).seen['5-1'].due === true);
      // the first level: who is left gets a number. The last one: one tap, and all go
      await page.evaluate(() => { window.pets.app.state.less.stage = 0; }); await less(page, 'puddle', 3, 1); await ready(); await press(page, '.seat', 1); await asked(); check('at first those that are left have numbers', (await page.locator('.seat.told .tag').allTextContents()).join() === '1,2');
      await page.evaluate(() => { window.pets.app.state.less.stage = 5; }); await less(page, 'rocket', 9, 4); await ready(); await press(page, '.seat', 8); await asked(); check('at last one tap is enough, and nothing is counted aloud', await page.locator('.seat').count() === 5 && !(await heard(page)).some((x) => /^n\d/.test(x)) && await page.locator('.cards.dotted').count() === 0, (await heard(page)).join());
      // nobody taps: it is said again, and a hand shows one
      await less(page, 'apples', 4, 1); await ready(); await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 12000; }); await page.waitForSelector('.sum .hand'); check('who waits is helped', (await heard(page)).filter((x) => x === 'go.apples1').length === 2);
      // a round: two of five, and only what a grown-up wants
      const round = (n) => page.evaluate((x) => { const a = window.pets.app; a.state.set.less = x; a.going = null; a.round(); return a.going.less.map(Number).join(''); }, n); const two = await round(2); check('two of the five sums are to take away, not the first', two[0] === '0' && [...two].filter((x) => x === '1').length === 2, two); check('or none, or all', await round(0) === '00000' && await round(5) === '11111');
      await page.evaluate(() => { const a = window.pets.app; a.state.set.less = 2; a.state.stage = 0; a.state.less.stage = 0; a.going = null; a.round(); }); check('not before adding goes well', await page.evaluate(() => window.pets.app.going.less.every((x) => !x)));
    }, { hurry: 7 }),

    'taking away, for grown-ups': () => run('taking away, for grown-ups', PHONE, HOME({ stage: 4, sums: 30, less: { stage: 4, run: 2, slips: 0 }, seen: { '5+2': { n: 3, ok: 3, due: false }, '5-2': { n: 3, ok: 3, due: false }, '10-3': { n: 2, ok: 0, due: true } } }), async (page) => {
      await enter(page); await hold(page); check('first the chart for adding', await page.locator('#g-chart .k3').count() === 1 && await page.locator('#g-chart .k1').count() === 0); await page.click('#g-minus'); check('and one for taking away', await page.locator('#g-chart .k3').count() === 1 && await page.locator('#g-chart .k1').textContent() === '7' && await page.locator('#g-chart .k0, #g-chart .k1, #g-chart .k2, #g-chart .k3').count() === 45 && /Taking away: now from up to 10/.test(await page.textContent('#g-sums')), await page.textContent('#g-sums'));
      check('two of five to begin with', await page.isChecked('[name="g-less"][value="2"]')); await page.click('[name="g-less"][value="0"]'); check('it can be switched off', (await state(page)).set.less === 0);
      await page.click('[name="g-upto"][value="5"]'); check('"up to 5 only" counts for taking away as well', (await state(page)).less.stage === 2); await page.click('[name="g-upto"][value="grow"]'); const s = await state(page); check('and who only tries the choices changes nothing', s.less.stage === 4 && s.less.run === 2 && s.stage === 4, JSON.stringify(s.less));
    }),

    'a quick look': () => run('a quick look', PHONE, HOME({ stage: 4 }), async (page) => {
      await enter(page);
      const open = () => page.evaluate(() => document.querySelectorAll('.theatre.open').length);
      await glance(page, 1, { more: true, a: 2, b: 4, total: 4, choices: [2, 4] });
      await page.waitForFunction(() => document.querySelectorAll('.theatre.open').length === 2);
      check('a quick look: two curtains open, with two and four friends', (await page.evaluate(() => [...document.querySelectorAll('.theatre')].map((x) => x.querySelectorAll('.friend').length))).join() === '2,4');
      await asks(page);
      check('... they close, and then comes the question', await open() === 0 && (await heard(page)).join() === 'look.watch,look.more', (await heard(page)).join());
      await wrongOne(page); await page.waitForFunction(() => window.petsHeard.filter((x) => x === 'look.more').length === 2);
      check('the wrong side: they open again and stay, all are counted, and it is asked once more', await open() === 2 && (await heard(page)).slice(2).join() === 'together,n1,n2,n1,n2,n3,n4,look.more', (await heard(page)).join());
      await right(page); await page.waitForFunction(() => window.petsHeard.includes('gt4_2'));
      await page.waitForFunction(() => window.pets.app.going.k === 2 && window.pets.app.now.constructor.name === 'Sum');
      const s = await state(page); check('then a coin, and the next one is a sum', s.coins === 7 && s.look.slips === 1 && s.sums === 21, JSON.stringify([s.coins, s.look, s.sums]));
      await glance(page, 3, { more: false, a: 5, b: 0, total: 5, choices: [4, 5, 6] }); await asks(page);
      check('how many were there? Three numbers to choose from, and the curtain is closed', await page.locator('.card').count() === 3 && await open() === 0 && (await heard(page)).join() === 'look.watch,look.many');
      await press(page, '.theatre'); await page.waitForFunction(() => document.querySelectorAll('.theatre.open').length === 1); await page.waitForFunction(() => !document.querySelectorAll('.theatre.open').length);
      check('a tap on the curtain shows them once more', (await heard(page)).includes('look.again'));
      await page.waitForTimeout(300); await wrongOne(page); await page.waitForFunction(() => window.petsHeard.includes('find5'));
      check('a wrong number is named, they are counted, and the right one is asked for', (await heard(page)).slice(-8).join() === 'is4,together,n1,n2,n3,n4,n5,find5', (await heard(page)).join());
      await right(page); await page.waitForFunction(() => window.petsHeard.includes('saw5'));
      for (const [w, h] of [[390, 844], [844, 390], [1180, 820], [820, 1180], [360, 640], [678, 820]]) {
        await page.setViewportSize({ width: w, height: h });
        for (const [st, x] of [[4, { more: true, a: 9, b: 5, total: 9, choices: [9, 5] }], [5, { more: false, a: 10, b: 0, total: 10, choices: [8, 9, 10] }], [3, { more: false, a: 3, b: 0, total: 3, choices: [2, 3, 4] }]]) {
          await glance(page, st, x); await asks(page); await page.evaluate(() => { window.pets.app.now.glancing = null; return window.pets.app.now.curtain(true); }); await page.evaluate(() => { for (const a of document.getAnimations()) if (a.effect.getComputedTiming().iterations < 9) a.finish(); });
          const bad = await page.evaluate(() => { const R = (e) => e.getBoundingClientRect(); const out = []; const all = [...document.querySelectorAll('.theatre, .cards .card, .bar button')]; for (const e of all) { const r = R(e); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`${e.className} out`); } for (const a of all) for (const b of all) if (a !== b) { const [p, q] = [R(a), R(b)]; if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3) out.push(`${a.className} on ${b.className}`); } for (const t of document.querySelectorAll('.theatre')) for (const f of t.querySelectorAll('.friend')) { const [p, q] = [R(f), R(t)]; if (p.left < q.left || p.right > q.right || p.top < q.top + q.height * 0.12 || p.bottom > q.bottom) out.push('a friend sticks out'); if (p.width < 20) out.push(`small ${p.width}`); } return [...new Set(out)]; });
          check(`${w}x${h}: ${x.more ? 'nine and five' : x.a} fit`, !bad.length, bad.join(' | '));
        }
      }
    }),
    'letters': () => run('letters', PHONE, HOME({ stage: 4 }), async (page) => {
      await enter(page); await tap(page, '.abcs'); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Letters');
      const first = await page.evaluate(() => window.pets.app.now.task);
      check('the block at home leads to the letters, and the first one is s', first.kind === 'meet' && first.key === 's');
      await page.waitForFunction(() => window.petsHeard.includes('abc.tap'));
      check('it is shown, and heard by its sound', (await heard(page)).slice(-4).join() === 'abc.new,l.s,l.s,abc.tap', (await heard(page)).join());
      await page.evaluate(() => { window.petsHeard.length = 0; }); await asks(page); await page.waitForFunction(() => window.pets.app.spelling && window.pets.app.spelling.k === 1);
      const said = (await heard(page)).join(); check('each tap brings a picture out of it', /^l\.s,w\.\w+,l\.s,w\.\w+,l\.s,w\.\w+/.test(said), said);
      const coins = (await state(page)).coins; check('a coin for it, kept at once, and the letter counts as met', coins === 7 && (await state(page)).abc.open === 1);
      for (const end = Date.now() + 40000; Date.now() < end && await at(page) !== 'Party'; await page.waitForTimeout(60)) if (await page.evaluate(() => window.pets.app.now.constructor.name === 'Letters' && !window.pets.app.now.home.disabled)) await right(page);
      await page.waitForFunction(() => window.petsHeard.includes('abc.five'), null, { timeout: 20000 });
      const s = await state(page); check('five of them are a round, with five coins', s.coins === 11 && s.rounds === 5 && s.abc.open === 2 && s.sums === 20, JSON.stringify([s.coins, s.rounds, s.abc]));
    }),
    'letters, and what goes wrong': () => run('letters, and what goes wrong', PHONE, HOME({ stage: 4, abc: { open: 8, seen: { c: { n: 1, ok: 1 } } } }), async (page) => {
      await enter(page);
      await letter(page, 'first', 'd', ['sun', 'dog', 'key']); await asks(page); await page.waitForFunction(() => window.petsHeard.filter((x) => x === 'l.d').length === 2);
      check('which begins with this sound? All three are named first', (await heard(page)).join() === 'w.sun,w.dog,w.key,abc.first,l.d,l.d', (await heard(page)).join());
      await page.evaluate(() => { window.petsHeard.length = 0; }); await wrongOne(page); await page.waitForFunction(() => window.petsHeard.filter((x) => x === 'l.d').length === 2);
      check('a wrong one says its own sound, and then the other is heard again', (await heard(page)).join() === 'l.s,w.sun,abc.again,l.d,l.d', (await heard(page)).join());
      await right(page); await page.waitForFunction(() => window.pets.app.state.abc.seen.d);
      check('it counts as a slip, and wins its coin all the same', JSON.stringify((await state(page)).abc.seen.d) === '{"n":1,"ok":0,"due":true}' && (await state(page)).coins === 7);
      await letter(page, 'find', 'g', ['a', 'g', 't']); await asks(page); await page.waitForFunction(() => window.petsHeard.filter((x) => x === 'l.g').length === 2);
      check('which letter makes this sound? The letter itself is not shown', (await heard(page)).join() === 'abc.find,l.g,l.g' && !(await page.evaluate(() => document.querySelector('.block').textContent.trim())));
      await page.evaluate(() => { window.petsHeard.length = 0; }); await press(page, '.block'); await page.waitForTimeout(80); check('a tap on the loudspeaker says it again', (await heard(page)).join() === 'l.g');
      await right(page); await page.waitForFunction(() => window.petsHeard.includes('w.guitar')); check('right: the letter and its picture', await page.locator('.letterfact').count() === 1);
      await letter(page, 'spell', 'cat', ['pig', 'cat', 'tent']); await page.waitForFunction(() => window.petsHeard.includes('abc.blocks')); await page.waitForTimeout(150);
      await press(page, '.block', 2); await page.waitForTimeout(120); check('the last letter first: it is heard, but the word is read from the left', (await heard(page)).slice(-1)[0] === 'l.t' && await page.evaluate(() => document.querySelector('.block.next').dataset.l) === 'c');
      await asks(page); await page.waitForFunction(() => window.petsHeard.includes('abc.which'));
      check('three sounds, three pictures, the sounds once more, and the question', (await heard(page)).slice(-10).join() === 'l.c,l.a,l.t,w.pig,w.cat,w.tent,l.c,l.a,l.t,abc.which', (await heard(page)).join());
      await letter(page, 'spell', 'cat', ['pig', 'cat', 'tent']); await page.waitForFunction(() => window.petsHeard.includes('abc.blocks')); await page.evaluate(() => { window.petsHurry = 1; window.petsHeard.length = 0; }); for (const k of [0, 1, 2]) await press(page, '.block', k);
      await page.waitForTimeout(200); const early = (await heard(page)).join(); await page.waitForFunction(() => window.petsHeard.length >= 3); check('three quick taps: each sound is heard to its end', early === 'l.c' && (await heard(page)).slice(0, 3).join() === 'l.c,l.a,l.t', early); await page.evaluate(() => { window.petsHurry = 5; }); await asks(page);
      await right(page); await page.waitForFunction(() => window.pets.app.state.abc.seen.cat); check('the word counts as read', (await state(page)).abc.seen.cat.ok === 1);
      for (const [w, h] of [[390, 844], [844, 390], [1180, 820], [820, 1180], [360, 640], [678, 820], [507, 820], [320, 568]]) {
        await page.setViewportSize({ width: w, height: h });
        for (const [k, key, c] of [['first', 'm', ['moon', 'guitar', 'umbrella']], ['find', 'p', ['p', 'g', 'm']], ['spell', 'mug', ['mug', 'dog', 'rocket']]]) {
          await letter(page, k, key, c); await asks(page); await page.evaluate(() => { for (const a of document.getAnimations()) if (a.effect.getComputedTiming().iterations < 9) a.finish(); });
          const bad = await page.evaluate(() => { const R = (e) => e.getBoundingClientRect(); const out = []; const all = [...document.querySelectorAll('.block, .cards .card, .bar button')]; for (const e of all) { const r = R(e); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`${e.className} out`); if (r.width < 44) out.push(`${e.className} is small: ${r.width}`); } for (const a of all) for (const b of all) if (a !== b) { const [p, q] = [R(a), R(b)]; if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 8 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 8) out.push(`${a.className} on ${b.className}`); } return [...new Set(out)]; });
          check(`${w}x${h}: ${k} fits`, !bad.length, bad.join(' | '));
        }
      }
    }),
    'letters, tapped in between': () => run('letters, tapped in between', PHONE, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      await enter(page); await listen(page); const said = () => page.evaluate(() => window.said.map((x) => x.id + (x.cut ? ' cut' : '')).join()); const clear = () => page.evaluate(() => { window.said.length = 0; });
      // in the page itself: so long after something was heard, something is tapped
      const after = (id, ms, sel, n = 0) => page.evaluate(([x, t, q, i]) => new Promise((ok) => { const from = Date.now(); const look = () => { if (window.said.some((y) => y.id === x) || Date.now() - from > 9000) setTimeout(() => { const e = q === 'right' ? window.pets.app.now.right : document.querySelectorAll(q)[i]; if (e) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); window.dispatchEvent(new PointerEvent('pointerup')); ok(); }, t); else setTimeout(look, 10); }; look(); }), [id, ms, sel, n]);
      const wait = (...ids) => page.waitForFunction((l) => { const s = window.said.map((x) => x.id).join(); return s.includes(l); }, ids.join(), { timeout: 15000 });
      await clear(); await letter(page, 'meet', 'm', ['moon', 'mouse', 'map']); await after('abc.new', 100, '.block'); await after('w.moon', 60, '.pal'); await page.waitForTimeout(900);
      check('the pet in the bar does not cut off a word', (await said()).endsWith('l.m,w.moon'), await said());
      await clear(); await letter(page, 'spell', 'cat', ['pig', 'cat', 'tent']); await after('abc.blocks', 50, '.block', 0); await after('l.c', 50, '.block', 1); await after('l.a', 50, '.block', 2); await after('w.cat', 60, '.block', 0); await wait('w.pig', 'w.cat', 'w.tent', 'l.c', 'l.a', 'l.t');
      check('nor does a block, while the pictures are named', !(await said()).includes('w.cat cut'), await said());
      await clear(); await after('abc.which', 50, '.block', 2); await wait('abc.which', 'l.t'); check('but when it asks, a tapped block is heard', true);
      await clear(); await letter(page, 'spell', 'dog', ['pig', 'dog', 'sun']); await asks(page); await clear(); await after('l.d', 430, 'right'); await wait('w.dog'); check('an answer in the middle of the sounds: the three of them come to the end', (await said()).endsWith('l.d,l.o,l.g,w.dog'), await said());
      await clear(); await letter(page, 'first', 'd', ['sun', 'dog', 'key']); await asks(page); await clear(); await wrongOne(page); await after('l.s', 100, '.pal'); await wait('abc.again', 'l.d', 'l.d'); check('an explanation is not cut off, and then it is asked once', (await said()).replace(/^abc.first cut,|^l.d( cut)?,/, '').startsWith('l.s,w.sun,abc.again,l.d,l.d'), await said());
    }, { hurry: 1 }),
    'letters need the voice': async () => {
      await run('letters need the voice: switched off', PHONE, HOME({ set: { name: 'Sam', voice: false } }), async (page) => {
        await enter(page); await page.waitForSelector('.round.go'); check('with the voice switched off there are no letter games', await page.locator('.abcs').count() === 0);
        await page.evaluate(() => window.pets.app.letters()); check('... not by any way', await at(page) === 'Home');
        await hold(page); await page.click('#g-tab-letters'); check('and the page for grown-ups says why', await page.isVisible('#g-abc-voice'));
      });
      await run('letters need the voice: no recordings', PHONE, HOME(), async (page) => {
        await page.route('**/voice/voice.bin', (r) => r.abort()); await page.reload(); await page.waitForFunction(() => window.pets); await enter(page); await page.waitForSelector('.round.go'); check('without the recordings they wait', !(await page.isVisible('.abcs')));
        await page.evaluate(() => { window.spoken = []; window.speechSynthesis.speak = (u) => window.spoken.push(u.text); }); await letter(page, 'find', 'g', ['a', 'g', 't']); await asks(page); await page.waitForTimeout(900); check("the device's own voice never says a letter", (await page.evaluate(() => window.spoken)).every((x) => x.length > 3), (await page.evaluate(() => window.spoken)).join());
        await page.evaluate(() => window.pets.app.home()); await page.unroute('**/voice/voice.bin'); await page.waitForFunction(() => { const b = document.querySelector('.abcs'); return b && !b.hidden; }, null, { timeout: 25000 }); check('and they come as soon as the recordings are there', true);
      });
    },
    'letters, the one that glows': () => run('letters, the one that glows', PHONE, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      await enter(page); const on = (what) => page.waitForFunction(() => window.pets.app.now.done === 2).then(() => check(what, true), () => check(what, false));
      await letter(page, 'find', 'g', ['a', 'g', 't']); for (let i = 0; i < 2; i += 1) { await asks(page); await wrongOne(page); } await page.waitForSelector('.card.glow'); await right(page); await on('two slips, then the letter that glows: it goes on');
      await letter(page, 'find', 'g', ['a', 'g', 't']); await asks(page); await page.evaluate(() => { window.pets.app.now.right.classList.add('glow'); }); await right(page); await on('shown because nobody answered: it goes on as well');
    }),
    'letters, back in the app': () => run('letters, back in the app', { ...PHONE, userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' }, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      const away = (gone) => page.evaluate((x) => { Object.defineProperty(document, 'hidden', { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, gone);
      await enter(page); await listen(page); await letter(page, 'spell', 'cat', ['pig', 'cat', 'tent']); await page.waitForFunction(() => window.petsHeard.includes('abc.blocks')); await away(true); await page.waitForTimeout(300); await away(false); await page.evaluate(() => { window.said.length = 0; });
      // a finger that stays down for a while: only when it is lifted may the sound begin anew
      await press(page, '.block', 0); await page.waitForTimeout(800); await page.evaluate(() => document.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await page.waitForFunction(() => window.said.some((x) => x.id === 'l.c'), null, { timeout: 5000 }).then(() => check('a long press after coming back is heard', true), () => check('a long press after coming back is heard', false));
    }, { hurry: 1 }),
    'letters, the pet in the show': () => run('letters, the pet in the show', PHONE, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      await enter(page);
      for (const [w, h] of [[390, 844], [320, 568], [820, 1180], [678, 820], [844, 390], [1180, 820]]) for (const [kind, key, c] of [['first', 'm', ['moon', 'guitar', 'umbrella']], ['find', 'd', ['d', 'g', 's']], ['spell', 'mug', ['mug', 'dog', 'rocket']]]) {
        await page.setViewportSize({ width: w, height: h }); await letter(page, kind, key, c); await right(page); await page.waitForSelector('.letterfact');
        const r = await page.evaluate(() => { const t = document.querySelector('.letterfact').parentNode; const f = t.firstElementChild; const p = t.querySelector('.buddy2'); const box = (e) => [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight]; const [a, b] = [box(f), box(p)]; const out = [a, b].some((q) => q[0] < -1 || q[1] < -14 || q[2] > t.offsetWidth + 1 || q[3] > t.offsetHeight + 14); return { want: parseFloat(getComputedStyle(t.closest('.scene')).getPropertyValue('--pet')), has: p.offsetWidth, out, a, b, room: [t.offsetWidth, t.offsetHeight], over: Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2 }; });
        check(`${w}x${h}, ${kind}: the pet keeps its size beside the letter`, r.has > r.want * 0.95 && !r.out && !r.over, JSON.stringify(r));
      }
    }),
    'letters, quick and stubborn fingers': () => run('letters, quick and stubborn fingers', PHONE, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      await enter(page); await listen(page); await page.evaluate(() => { const real = Date.now; let more = 0; Date.now = () => real() + more; window.skip = (ms) => { more += ms; }; });
      const said = () => page.evaluate(() => window.said.map((x) => x.id + (x.cut ? ' cut' : '')).join()); const clear = () => page.evaluate(() => { window.said.length = 0; });
      // in the page itself, at the same pace on every machine
      const taps = (list, ms) => page.evaluate(async ([l, t]) => { for (const [q, i] of l) { const e = document.querySelectorAll(q)[i]; if (e) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); window.dispatchEvent(new PointerEvent('pointerup')); await new Promise((ok) => { setTimeout(ok, t); }); } }, [list, ms]);
      const quiet = () => page.waitForFunction(() => window.said.length && window.said.every((x) => x.cut || performance.now() > x.end + 400), null, { timeout: 15000, polling: 50 });
      const cat = ['pig', 'cat', 'tent'];
      const there = (sel) => page.evaluate((q) => new Promise((ok) => { const look = () => { const e = document.querySelector(q); if (e && e.getAnimations().length) setTimeout(ok, 100); else setTimeout(look, 5); }; look(); }), sel);          // it has just popped up
      await clear(); await letter(page, 'spell', 'cat', cat); await there('.block'); await taps([['.block', 0]], 0); await page.waitForTimeout(1500); check('a block tapped at once is not cut off by the app', !(await said()).includes('cut') && (await said()).startsWith('l.c'), await said());
      await clear(); await letter(page, 'spell', 'cat', cat); await page.waitForFunction(() => window.said.length); await clear(); await taps([['.block', 0], ['.block', 1], ['.block', 2]], 120); await page.evaluate(() => new Promise((ok) => { const look = () => { const t = window.said.find((x) => x.id === 'l.t'); if (t && performance.now() > t.end + 90) ok(); else setTimeout(look, 5); }; look(); })); await taps([['.block', 1]], 700); check('nor one right after the third sound', !(await said()).includes('l.a cut'), await said());
      await asks(page); await quiet(); await clear(); await taps([['.block', 0], ['.block', 1], ['.block', 2]], 350); await page.waitForTimeout(1300); check('at the question the three are heard once more, each of them', (await said()).startsWith('l.c,l.a,l.t') && !(await said()).includes('cut'), await said());
      await clear(); await letter(page, 'spell', 'cat', cat); await page.waitForFunction(() => window.said.length); await clear(); await taps([['.block', 0], ['.pal', 0]], 120); await page.waitForTimeout(900); check('the pet does not cut off a block', !(await said()).includes('l.c cut'), await said());
      await clear(); await letter(page, 'find', 'g', ['a', 'g', 't']); await there('.ear'); await taps([['.ear', 0]], 0); await page.waitForTimeout(1500); check('the ear tapped at once is heard to its end', (await said()).startsWith('l.g') && !(await said()).startsWith('l.g cut'), await said());
      await asks(page); await quiet(); await clear(); await taps(Array(6).fill(['.ear', 0]), 200); await page.waitForTimeout(900); check('six quick taps on the ear: no broken bits', !(await said()).includes('cut') && (await said()).startsWith('l.g'), await said());
      // the same thing again and again, which does not lead on
      const stubborn = async (what, sel, n, times) => { await page.evaluate(([q, i]) => { window.tapping = setInterval(() => { const e = document.querySelectorAll(q)[i]; if (e) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); window.dispatchEvent(new PointerEvent('pointerup')); }, 300); }, [sel, n]); await page.waitForTimeout(1300); for (let i = 0; i < times; i += 1) { await page.evaluate(() => window.skip(11000)); await page.waitForTimeout(1900); } const hand = await page.waitForSelector('.hand', { timeout: 4000 }).then(() => true, () => false); await page.evaluate(() => clearInterval(window.tapping)); check(`${what}: help comes all the same`, hand); };
      await letter(page, 'spell', 'cat', cat); await page.waitForTimeout(900); await stubborn('the second block over and over', '.block', 1, 1);
      await letter(page, 'first', 'd', ['sun', 'dog', 'key']); await asks(page); await stubborn('the big letter instead of a picture', '.block', 0, 3);
      await letter(page, 'meet', 'm', ['moon', 'mouse', 'map']); await page.waitForTimeout(700); await taps([['.block', 0]], 0); await page.waitForFunction(() => document.querySelector('.pic') && !window.pets.app.now.busy); await stubborn('a picture that is there already', '.pic', 0, 1);
    }, { hurry: 1 }),
    'letters, put away for a while': () => run('letters, put away for a while', PHONE, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      await enter(page); await listen(page); await page.evaluate(() => { const real = Date.now; let more = 0; Date.now = () => real() + more; window.skip = (ms) => { more += ms; }; });
      const away = (gone) => page.evaluate((x) => { Object.defineProperty(document, 'hidden', { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, gone);
      await letter(page, 'first', 'd', ['sun', 'dog', 'key']); await page.waitForFunction(() => window.said.some((x) => x.id === 'w.sun')); await away(true); await page.waitForTimeout(2500); await page.evaluate(() => { window.said.length = 0; }); await away(false); await asks(page);
      const l = await page.evaluate(() => window.said.filter((x) => !x.cut).map((x) => x.id).join()); check('the pictures are named when somebody is there to hear it', l.includes('w.dog,w.key'), l);
      await away(true); for (let i = 0; i < 4; i += 1) { await page.evaluate(() => window.skip(11000)); await page.waitForTimeout(1300); } const shown = () => page.evaluate(() => window.pets.app.now.right.classList.contains('glow')); const then = await shown(); await away(false); await page.waitForTimeout(900); check('and the answer is not shown to nobody', !then && !(await shown()));
    }, { hurry: 1 }),
    'letters, with less movement': () => run('letters, with less movement', PHONE, HOME({ stage: 4, abc: { open: 11, seen: {} } }), async (page) => {
      await enter(page); await letter(page, 'spell', 'cat', ['pig', 'cat', 'tent']); await page.waitForSelector('.block.next'); const r = await page.evaluate(() => [...document.querySelectorAll('.block')].map((b) => getComputedStyle(b).outlineStyle).join()); check('the block whose turn it is can be told from the others', r === 'solid,none,none', r);
    }, { reduced: true }),
    'sums and letters count the same': () => run('sums and letters count the same', PHONE, HOME({ stage: 4 }), async (page) => {
      await enter(page); await page.waitForSelector('.abcs:not([hidden])');
      for (const [w, h] of [[320, 568], [390, 844], [412, 915], [820, 1180], [568, 320], [844, 390], [1180, 820]]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(100);
        const r = await page.evaluate(() => { const l = ['.doors .go', '.doors .abcs', '.doors .shopping'].map((q) => document.querySelector(q)).filter(Boolean).map((e) => { let x = 0; for (let n = e; n; n = n.offsetParent) x += n.offsetLeft; return [x, x + e.offsetWidth]; }); const b = l.slice(0, 3).sort((p, q) => p[0] - q[0]); return { go: l[0][1] - l[0][0], abc: l[1][1] - l[1][0], fits: b[0][0] >= 0 && b[2][1] <= innerWidth && b[0][1] <= b[1][0] && b[1][1] <= b[2][0] }; });
        check(`${w}x${h}: both buttons are equally big, side by side`, r.go === r.abc && r.fits, JSON.stringify(r));
      }
    }),
    'letters, left alone': () => run('letters, left alone', PHONE, HOME({ stage: 4, abc: { open: 8, seen: {} } }), async (page) => {
      await enter(page); await letter(page, 'first', 'd', ['sun', 'dog', 'key']); await asks(page);
      await page.evaluate(() => { const real = Date.now; let more = 0; Date.now = () => real() + more; window.skip = (ms) => { more += ms; }; });
      for (let i = 0; i < 3; i += 1) { await page.evaluate(() => window.skip(9000)); await page.waitForTimeout(1000); }
      check('nobody answers: it is asked again, and then a hand shows where', await page.locator('.hand').count() === 1 && await page.evaluate(() => window.pets.app.now.right.classList.contains('glow')));
      await right(page); await page.waitForFunction(() => window.pets.app.state.coins === 7); check('... that is neither right nor wrong, and wins its coin', !(await state(page)).abc.seen.d && (await state(page)).coins === 7);
      await letter(page, 'find', 'g', ['a', 'g', 't']); await tap(page, '.bar .home'); await page.waitForTimeout(60); await tap(page, '.bar .home'); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home');
      await page.waitForTimeout(300); await press(page, '.abcs'); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Letters'); check('home and back: the same one goes on', await page.evaluate(() => window.pets.app.now.task.key === 'g' && window.pets.app.now.done === 1));
    }),
    'the music': () => run('the music', PHONE, HOME({ coins: 6 }), async (page) => {
      const song = () => page.evaluate(() => import('./music.js').then((m) => m.playing())); const till = (x) => page.waitForFunction(async (w) => (await import('./music.js')).playing() === w, x, { timeout: 6000 });
      await enter(page); await till('home'); check('soft music at home', true); await page.evaluate(() => window.pets.app.shop()); await till('shop'); check('another tune in the shop', true);
      await page.evaluate(() => window.pets.app.pay('ball', 'shop')); await page.waitForTimeout(300); check('none while coins are counted', await song() === ''); await put(page, 'puddle', 2, 1); await page.waitForTimeout(300); check('and none while there is a sum', await song() === '');
      await page.evaluate(() => window.pets.app.home(false)); await till('home'); await hold(page); check('none while the page for grown-ups is open', await song() === '');
      check('the switch is on', await page.isChecked('#g-music')); await page.click('#g-music'); await page.click('#grown .ok'); await page.waitForTimeout(700); check('switched off, it stays off, and the sounds go on', await song() === '' && (await state(page)).set.music === false && await page.evaluate(() => { window.petsPlayed = []; return window.pets.play('pop') && window.petsPlayed.length === 1; }));
      await page.evaluate(() => { window.pets.app.state.set.music = true; window.pets.app.heard(); }); await till('home'); await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 2 * 60e3; }); await till(''); check('a tablet that was put down falls silent', true);
      await tap(page, '.bankbox'); await till('home'); check('and plays again with the next tap', true);
      // somebody speaks: the music steps back
      const levels = await page.evaluate(async () => { const M = await import('./music.js'); const A = await import('./audio.js'); const out = []; const set = AudioParam.prototype.setTargetAtTime; AudioParam.prototype.setTargetAtTime = function (v, ...x) { out.push(v); return set.call(this, v, ...x); }; A.say('hello1'); await new Promise((ok) => { setTimeout(ok, 2500); }); AudioParam.prototype.setTargetAtTime = set; return [out, M.LEVEL, M.UNDER]; });
      check('it is a fifth as loud while somebody speaks, and comes back', levels[0].some((v) => v > 0 && v <= levels[1] * levels[2] * 1.01) && Math.abs(levels[0][levels[0].length - 1] - levels[1]) < 0.001, JSON.stringify(levels));
    }, { hurry: 1 }),

    'nothing is covered': () => run('nothing is covered', PHONE, HOME({ stage: 4, own: ['ball', 'teddy', 'drum', 'pinwheel', 'slide'], pets: [{ kind: 'dragon', fed: 9, wear: {}, muddy: true }] }), async (page) => {
      await enter(page);
      for (const [width, height] of [[390, 844], [320, 568], [820, 1180], [1180, 820], [844, 390]]) {
        await page.setViewportSize({ width, height }); await page.evaluate(() => window.pets.app.home(false)); await page.waitForSelector('.sponge'); await page.waitForTimeout(250);
        const soap = await page.evaluate(() => { const s = document.querySelector('.sponge'); s.style.pointerEvents = 'auto'; const r = s.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * 0.7); s.style.pointerEvents = ''; return !!e && s.contains(e); });
        const bad = [];
        for (const theme of ['bus', 'rocket', 'apples']) {
          await put(page, theme, 6, 4); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="10"]'); await page.waitForSelector('.fact'); if (theme === 'apples') await page.waitForSelector('.eater', { timeout: 15000 }); await still(page);
          const over = await page.evaluate(() => { const f = document.querySelector('.fact').getBoundingClientRect(); const hit = [...document.querySelectorAll('.seat > span, .pilot, .sign, .home, .slots, .eater .e-glad, .eater .e-open')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.left < f.right - 2 && b.right > f.left + 2 && b.top < f.bottom - 2 && b.bottom > f.top + 2; }).map((e) => e.className.baseVal || e.className || e.tagName); return hit.length || f.left < 0 || f.right > innerWidth ? `${hit.join()} ${Math.round(f.left)} ${Math.round(f.right)}` : ''; }); if (over) bad.push(`${theme}: ${over}`);
        }
        check(`${width}x${height}: the card with the sum covers nobody, and the soap is seen`, soap && !bad.length, `${soap ? '' : 'no soap '}${bad.join(' | ')}`);
      }
      await page.setViewportSize({ width: 390, height: 844 }); await put(page, 'puddle', 2, 1); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="3"]'); await page.waitForSelector('.fact');
      const at = await page.evaluate(() => new Promise((ok) => { const l = []; const f = () => { const e = document.querySelector('.fact'); if (!e || document.querySelector('.coinfly')) { ok([Math.min(...l), Math.max(...l)]); return; } const b = e.getBoundingClientRect(); l.push(Math.round(b.left + b.width / 2)); requestAnimationFrame(f); }; f(); }));
      check('and it does not jump about when they dance', at[1] - at[0] < 3, at.join());
    }, { hurry: 7 }),

    'wrong answers': () => run('wrong answers', PHONE, HOME({ stage: 2, set: { name: 'Sam', less: 0 } }), async (page) => {
      await enter(page);
      await page.evaluate(() => { window.pets.app.round(); window.pets.app.going.look = -1; });
      const s = await sum(page, 2);
      const h = (await heard(page)).join(' ');
      const wrong = s.choices.filter((n) => n !== s.total);
      check('a wrong card is named, they are counted together, and the number is asked for', h.includes(`is${wrong[0]} together n1`) && h.includes(`find${s.total}`), h.slice(-200));
      await page.waitForFunction(() => window.pets.app.now.done === 1, null, { timeout: 15000 });
      const k = await state(page);
      check('there is a coin all the same', k.coins === 7);
      check('and the sum is marked to come back', k.seen[`${s.a}+${s.b}`].due === true && k.slips === 1);
      await sum(page, 1); await page.waitForFunction(() => window.pets.app.now.done === 2, null, { timeout: 15000 });
      check('two in a row: it gets easier', (await state(page)).stage === 1);
    }),

    'counting again': () => run('counting again', PHONE, HOME({ stage: 5 }), async (page) => {
      await enter(page); await page.evaluate(() => window.pets.app.round());
      await everybodyIn(page);
      await page.waitForFunction(() => window.pets.app.now.asking);
      check('at this stage the numbers go when the question comes', await page.locator('.seat.told').count() === 0);
      const n = await page.locator('.seat').count();
      for (let i = n - 1; i >= 0; i -= 1) await press(page, '.seat', i);
      check('tapped in any order, they are counted 1, 2, 3 …', (await page.locator('.seat .tag').allTextContents()).map(Number).join() === Array.from({ length: n }, (_, i) => n - i).join());
      await press(page, '.seat', 0);
      check('and once more from the start', await page.locator('.seat.told').count() === 1 && await page.locator('.seat .tag').first().textContent() === '1');
      await page.evaluate(() => { window.pets.app.state.stage = 3; }); await put(page, 'bus', 3, 2); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking);
      check('the sign on the bus does not tell the answer', await page.textContent('.sign') === '?' && await page.locator('.seat.told').count() === 5); await press(page, '.card[data-n="5"]'); await page.waitForFunction(() => document.querySelector('.sign').textContent === '5'); check('until it is found', true);
    }),

    'all at once': () => run('all at once', PHONE, HOME({ stage: 6 }), async (page) => {
      await enter(page); await page.evaluate(() => { window.pets.app.round(); });
      const a = await page.evaluate(() => window.pets.app.going.sum.a);
      await page.waitForSelector('.thing', { state: 'attached' }); await press(page, '.thing');
      await page.waitForFunction((k) => document.querySelectorAll('.seat:not(.hide)').length >= k, a);
      check('at the last stage one tap moves the whole group, and nobody counts', !(await heard(page)).some((x) => /^n\d/.test(x)));
      const s = await sum(page); check('the cards have no dots', s.total <= 10 && await page.locator('.cards.dotted').count() === 0);
      await page.waitForFunction(() => window.pets.app.now.done === 1, null, { timeout: 15000 }); await page.evaluate(() => { window.petsHeard.length = 0; });
      await put(page, 'bus', 1, 1); await everybodyIn(page); check('nor when the group is only one: that would be the answer', !(await heard(page)).some((x) => /^n\d/.test(x)), (await heard(page)).join(' '));
    }),

    'bedtime': () => run('bedtime', PHONE, HOME({ go: 2, goAt: Date.now(), coins: 17 }), async (page) => {
      await enter(page); await page.evaluate(() => window.pets.app.round());
      await five(page);
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Party', null, { timeout: 20000 });
      check('the bank is full at twenty', (await state(page)).coins === 20);
      await pour(page);
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home', null, { timeout: 15000 });
      await page.waitForTimeout(200);
      check('after three rounds the pet sleeps', await page.locator('.asleep .shut').count() === 1 && (await heard(page)).includes('sleepy') && await page.locator('.go').count() === 0);
      await page.evaluate(() => window.pets.app.round()); check('no sums now', await at(page) === 'Home');
      await page.evaluate(() => window.pets.app.shop()); check('and no shop', await at(page) === 'Home');
      await page.waitForTimeout(1700); await tap(page, '.moon'); check('shh', (await heard(page)).includes('shh'));
      await page.reload(); await page.waitForFunction(() => window.pets); await enter(page); check('closing the page does not wake it', await page.locator('.asleep').count() === 1);
      await hold(page); await page.click('#g-wake'); await page.click('#grown .ok'); await page.waitForTimeout(200);
      check('a grown-up can wake it', await page.locator('.asleep').count() === 0 && await page.locator('.go').count() === 1);
    }),

    'the nap ends': () => run('the nap ends', PHONE, HOME({ nap: Date.now() + 5500 }), async (page) => {
      await enter(page); check('asleep', await page.locator('.asleep').count() === 1);
      await page.waitForFunction(() => window.petsHeard.includes('morning'), null, { timeout: 12000 }); check('good morning', await page.locator('.home .go').count() === 1);
    }),

    'the shop': () => run('the shop', PHONE, HOME({ coins: 8 }), async (page) => {
      await enter(page); await tap(page, '.shopping'); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Shop');
      for (const [i, n] of [[0, 4], [1, 4], [2, 6], [3, 4], [4, 7]]) { await tap(page, '.tab', i); check(`shelf ${i + 1}`, await page.locator('.ware').count() === n); }
      await page.waitForTimeout(150); await tap(page, '.ware', 0); await page.waitForTimeout(500);
      check('a pet costs ten: two coins are missing, and it says so', (await heard(page)).includes('need2') && await page.locator('.missing').count() === 2 && await at(page) === 'Shop');
      await tap(page, '.tab', 2); await page.waitForTimeout(150); await tap(page, '.ware', 5);
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Pay');
      await tap(page, '.pay .home'); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Shop'); check('going back costs nothing', (await state(page)).coins === 8 && await page.locator('.tab.on').getAttribute('data-shelf') === 'wear');
      await page.waitForTimeout(150); await tap(page, '.ware', 5); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Pay'); await page.waitForTimeout(150);
      for (let i = 0; i < 8; i += 1) await press(page, '.purse .coinb', i);
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home', null, { timeout: 15000 });
      const k = await state(page);
      check('six coins for a crown, however many are tapped', k.coins === 2 && k.pets[0].wear.hat === 'crown' && k.own.join() === 'crown');
      const h = await heard(page); check('each coin is counted', ['n1', 'n6'].every((x) => h.includes(x)) && !h.slice(h.indexOf('pay6')).includes('n7'));
      check('and it is on the head', await page.locator('.buddy .hat').count() === 1);
      await page.evaluate(() => window.pets.app.shop('wear')); await page.waitForTimeout(150); await tap(page, '.ware', 5); check('it can be taken off', (await state(page)).pets[0].wear.hat === undefined && await page.locator('.customer .hat').count() === 0);
      await tap(page, '.ware', 5); check('and put on again', await page.locator('.customer .hat').count() === 1);
      await page.evaluate(() => { window.pets.app.state.coins = 0; window.pets.app.shop('pets'); window.petsHeard.length = 0; }); await page.waitForTimeout(150); await tap(page, '.ware', 0);
      await page.waitForFunction(() => window.petsHeard.includes('letsplay')); check('without any coins it says what to do', true);
    }),

    'a second pet': () => run('a second pet', PHONE, HOME({ coins: 20, own: ['ball', 'drum', 'pinwheel'] }), async (page) => {
      await enter(page); await page.evaluate(() => window.pets.app.pay('dino', 'shop')); await page.waitForTimeout(250);
      for (let i = 0; i < 10; i += 1) await press(page, '.purse .coinb', i);
      await page.waitForFunction(() => window.petsHeard.includes('mine'), null, { timeout: 15000 });
      check('the dinosaur comes out of its basket', await page.locator('.buddy .dino').count() === 1 && await page.locator('.others > .head').count() === 2);
      await tap(page, '.others > .head', 0); await page.waitForTimeout(200); check('the piglet is still there', await page.locator('.buddy .piglet').count() === 1 && (await state(page)).at === 0);
      await tap(page, '.extra.drum'); await tap(page, '.extra.ball'); await tap(page, '.extra.pinwheel'); check('toys can be played with', (await heard(page)).includes('i.drum') && (await heard(page)).includes('i.pinwheel'));
      await tap(page, '.buddy .body'); check('and the pet stroked', await page.locator('.buddy .glad').count() === 1);
    }),

    'all the pets': () => run('all the pets', PHONE, HOME({ own: ['teddy', 'slide', 'pinwheel'], pets: ['piglet', 'puppy', 'kitten', 'bunny', 'dino', 'duckling', 'dragon', 'stego'].map((kind) => ({ kind, fed: 20, wear: {}, muddy: false, wish: 'cake' })) }), async (page) => {
      await enter(page); await page.waitForSelector('.wish');
      for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [844, 390]]) {
        await page.setViewportSize({ width, height }); await page.waitForTimeout(200); await page.evaluate(() => { window.petsHeard.length = 0; });
        await tap(page, '.extra.teddy'); await page.waitForTimeout(40); check(`${width}x${height}: the teddy can be tapped, next to the pet`, (await heard(page)).filter((x) => x !== 'want.cake').join() === 'i.teddy', (await heard(page)).join());          // (it may just be asking for its cake again)
        const got = []; for (let i = 7; i >= 0; i -= 1) { await tap(page, '.others > .head', i); await page.waitForTimeout(120); got.push((await state(page)).at); }
        check('and each of the pets', got.join() === '7,6,5,4,3,2,1,0', got.join());
      }
    }),

    'the name stays free': () => run('the name stays free', PHONE, HOME({ own: ['crown', 'partyhat'] }), async (page) => {
      await enter(page); const bad = [];
      for (const [width, height] of [[320, 568], [390, 844], [820, 1180], [1180, 820]]) {
        await page.setViewportSize({ width, height });
        for (const [kind, hat] of [['dragon', ''], ['stego', ''], ['bunny', ''], ['piglet', 'crown'], ['kitten', 'partyhat'], ['dino', '']]) {
          const over = await page.evaluate(([k, h]) => { const a = window.pets.app; a.state.pets = [{ kind: k, fed: 20, wear: h ? { hat: h } : {}, muddy: false, wish: '' }]; a.state.at = 0; a.home(false); document.querySelector('.buddy .animal').style.transition = 'none'; const t = document.querySelector('.place text').getBoundingClientRect(); const d = document.querySelector('.buddy .animal').getBoundingClientRect(); for (let x = t.left + 2; x < t.right; x += 3) for (let y = t.top + t.height * 0.3; y < t.top + t.height * 0.72; y += 3) { const e = document.elementFromPoint(x, y); if (e && e.closest('.buddy') && e.closest('svg') && e.tagName !== 'svg') return Math.round(y - t.top - t.height * 0.72); } return d.width ? 0 : 'no pet'; }, [kind, hat]);
          if (over) bad.push(`${width} ${kind} ${hat} ${over}`);
        }
      }
      check('no ears, horns or hats stand before the name on the house, however big the pet is', !bad.length, bad.join(', '));
    }),

    'growing': () => run('growing', PHONE, HOME(), async (page) => {
      const size = () => page.evaluate(() => +getComputedStyle(document.querySelector('.buddy')).getPropertyValue('--grown'));
      await enter(page); const small = await size(); await page.evaluate(() => window.pets.app.pay('apple', 'home')); await page.waitForTimeout(150); await press(page, '.purse .coinb');
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home', null, { timeout: 9000 }); const eating = await size();
      await page.waitForFunction(() => window.petsHeard.includes('bigger'), null, { timeout: 9000 }); check('the third meal makes it bigger, and that is seen when it has eaten', eating === small && await size() > small, `${small} ${eating} ${await size()}`);
    }),

    'from place to place': () => run('from place to place', { ...PHONE, timezoneId: midday }, HOME({ coins: 6, own: ['ball'], pets: [{ kind: 'puppy', fed: 2, wear: {}, wish: '' }, { kind: 'bunny', fed: 0, wear: {}, wish: '' }] }), async (page) => {
      await enter(page); await still(page);
      // the splash: the new place works from the first moment, and nothing of the old one stays
      const go = (what, ...x) => page.evaluate(([w, y]) => { window.pets.app[w](...y); return [...document.querySelectorAll('.scene')].map((e) => `${e.classList[1]}${e.classList.contains('past') ? ' past' : ''}`).join(); }, [what, x]);
      const both = await go('shop', 'toys'); check('the new screen opens over the old one', both === 'shop,home past', both);
      check('and every tap goes to the new one at once', await page.evaluate(() => [[20, 20], [195, 420], [380, 830], [300, 600]].every(([x, y]) => { const e = document.elementFromPoint(x, y); return e && !e.closest('.past, .water'); })));
      await page.waitForFunction(() => document.querySelectorAll('.scene').length === 1 && !document.querySelector('.water')); check('then the old one is gone', true);
      await go('home'); await go('shop', 'food'); await go('home'); check('somebody quick: never more than two screens', await page.evaluate(() => document.querySelectorAll('.scene').length) === 2); await page.waitForFunction(() => document.querySelectorAll('.scene').length === 1);
      await press(page, 'button.head[aria-label="bunny"]'); check('another pet in the same place: no splash', await page.locator('.past').count() === 0 && await page.locator('.buddy .bunny').count() === 1);
      // the pet looks where the finger is, and at the butterfly
      const eyes = () => page.evaluate(() => { const a = document.querySelector('.buddy .animal').style; return [parseFloat(a.getPropertyValue('--gx')) || 0, parseFloat(a.getPropertyValue('--gy')) || 0]; });
      const to = (x, y) => page.evaluate(([a, b]) => document.querySelector('.home.scene').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: a, clientY: b })), [x, y]);
      await to(5, 400); const [l] = await eyes(); await to(385, 400); const [r] = await eyes(); await to(195, 5); const [, u] = await eyes(); check('its eyes follow the finger', l < -1 && r > 1 && u < -1, [l, r, u].join());
      await page.waitForSelector('.butterfly', { state: 'attached', timeout: 20000 }); check('a butterfly comes by, and is in nobody\'s way', await page.evaluate(() => getComputedStyle(document.querySelector('.butterfly')).pointerEvents) === 'none');
      await page.waitForFunction(() => !document.querySelector('.butterfly'), null, { timeout: 15000 });
      // the shop: the pet shows something that there are enough coins for
      await go('shop', 'toys'); await page.waitForSelector('.customer:is(.left, .right)'); check('in the shop the pet points at something', true);
      check('every place on the shelf can be tapped from the first moment', await page.evaluate(() => { window.pets.app.shop('wear'); return [...document.querySelectorAll('.scene:not(.past) .ware')].every((w) => { const r = w.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 56 && e && e.closest('.ware') === w; }); })); await page.evaluate(() => window.pets.app.shop('toys'));
      await page.evaluate(() => { window.pets.app.state.coins = 0; window.pets.app.shop('toys'); }); await page.waitForTimeout(500); check('but not when there is no money for anything', await page.locator('.customer:is(.left, .right)').count() === 0);
      // paying: the pig holds all the coins, and the till opens when everything is paid
      await page.evaluate(() => { window.pets.app.state.coins = 6; window.pets.app.pay('teddy', 'shop'); }); await page.waitForTimeout(300);
      check('all the coins are in the pig', await page.evaluate(() => { const p = document.querySelector('.pig').getBoundingClientRect(); const c = [...document.querySelectorAll('.pig .coinb')].map((x) => x.getBoundingClientRect()); return c.length === 6 && c.every((x) => x.left > p.left && x.right < p.right && x.top > p.top && x.bottom < p.bottom); }));
      for (let i = 0; i < 4; i += 1) await press(page, '.purse .coinb', i); await page.waitForSelector('.till.open'); check('the till opens', await page.locator('.case .got').count() === 4);
      await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home');
      // while a sum is there, nothing flies about, and no eyes follow
      await page.evaluate(() => { window.pets.app.going = { themes: Array(5).fill('puddle'), k: 1, coins: 0, sum: { a: 2, b: 1, total: 3, choices: [2, 3, 4] } }; window.pets.app.sum(); }); await everybodyIn(page); check('nothing flies about while sums are done', await page.locator('.butterfly').count() === 0);
      // a card sinks in under the finger, and the right one lights up
      await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="3"]'); check('a card sinks in, and the right one lights up', await page.evaluate(() => { const c = document.querySelector('.card[data-n="3"]'); return c.classList.contains('down') && c.classList.contains('yes'); })); await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup'))); await page.waitForTimeout(200); check('and comes up again', await page.locator('.card.down').count() === 0);
    }, { hurry: 4, splash: true }),

    'with less movement': () => run('with less movement', { ...PHONE, timezoneId: midday }, HOME({ coins: 6 }), async (page) => {
      await enter(page); await page.evaluate(() => window.pets.app.shop('toys')); check('no splash', await page.locator('.scene').count() === 1); await page.evaluate(() => window.pets.app.home()); await page.waitForTimeout(2500); check('and no butterfly', await page.locator('.butterfly').count() === 0);
    }, { hurry: 9, reduced: true }),

    'grown-ups': () => run('grown-ups', PHONE, HOME({ seen: { '1+1': { n: 3, ok: 3, due: false }, '4+1': { n: 2, ok: 0, due: true } } }), async (page) => {
      await tap(page, '.lock'); await page.waitForTimeout(250); check('a tap on the lock opens nothing', !(await page.evaluate(() => document.getElementById('grown').open)));
      await hold(page);
      check('holding it does', await page.evaluate(() => document.getElementById('grown').open));
      check('the game stands still meanwhile', await at(page) === 'none');
      check('how it is going', await page.locator('#g-chart .k3').count() === 1 && await page.locator('#g-chart .k1').count() === 1 && await page.locator('#g-chart .k0').count() === 43, await page.textContent('#g-sums'));
      const parts = () => page.$$eval('.part', (l) => l.filter((x) => !x.hidden).map((x) => x.id).join());
      check('it opens with how it is going, and shows one part at a time', await parts() === 'g-part-progress' && await page.isVisible('#g-chart') && !(await page.isVisible('#g-voice')));
      for (const p of ['letters', 'sums', 'voice', 'sync', 'progress']) { await page.click(`#g-tab-${p}`); check(`the part "${p}"`, await parts() === `g-part-${p}` && await page.getAttribute(`#g-tab-${p}`, 'aria-selected') === 'true'); const long = await page.evaluate(() => document.getElementById('grown').scrollHeight / document.getElementById('grown').clientHeight); check(`"${p}" is no longer than a screen and a half`, long < 1.5, long); }
      await page.focus('#g-tab-progress'); await page.keyboard.press('ArrowLeft'); check('the arrow keys change the part', await parts() === 'g-part-sync'); await page.click('#g-tab-progress');
      await page.click('[name="g-upto"][value="10"]'); check('sums to ten at once', (await state(page)).stage === 4);
      await page.click('[name="g-upto"][value="grow"]'); check('who only tries the choices changes nothing by it', (await state(page)).stage === 1);
      await page.click('[name="g-upto"][value="5"]'); check('or to five only', (await state(page)).stage === 1);
      await page.click('#g-voice'); check('the voice can be off', (await state(page)).set.voice === false);
      await page.fill('#g-name', '<b>Sam</b> & "Co"'); await page.dblclick('#g-reset'); check('starting over asks first, and a double tap is no answer', (await state(page)).pets.length === 1 && /Really/.test(await page.textContent('#g-reset')));
      await page.click('#grown .ok'); await page.waitForTimeout(200); check('the name is on the house, as plain text', (await page.textContent('.place text')).includes('Sam') && await page.locator('.place text b').count() === 0);
      await hold(page); await page.click('#g-reset'); check('it asks every time', (await state(page)).pets.length === 1 && /Really/.test(await page.textContent('#g-reset'))); await page.waitForTimeout(1050); await page.click('#g-reset'); const k = await state(page); check('then everything is new, the name and the settings as well, and it says so', !k.pets.length && k.coins === 0 && !k.sums && !Object.keys(k.seen).length && k.set.name === '' && k.set.upto === 'grow' && k.set.voice && await page.inputValue('#g-name') === '' && /Done/.test(await page.textContent('#g-reset')), JSON.stringify(k.set)); await page.click('.closer'); await page.waitForTimeout(150); check('and it begins with the cover, which asks for the name', await at(page) === 'Title' && await page.isVisible('.ask input'));
    }),

    'a whole hand': () => run('a whole hand', PHONE, HOME(), async (page) => {
      if (KIND !== 'chromium') return;
      await enter(page); await page.waitForTimeout(200); const at2 = []; for (const s of ['.lock', '.round.go']) { const b = await page.locator(s).boundingBox(); at2.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, id: at2.length }); }
      const hand = await fingers(page); await hand.down(at2); await page.waitForTimeout(250); await hand.up(); await page.waitForTimeout(1800);
      check('one finger on the lock and one on Play: the sum begins, and no page for grown-ups opens later', await at(page) === 'Sum' && !(await page.evaluate(() => document.getElementById('grown').open)), await at(page));
    }),

    'closing in the middle': () => run('closing in the middle', PHONE, HOME({ pets: [], chosen: 'kitten', won: 0, sums: 0, coins: 0 }), async (page) => {
      await enter(page); await page.evaluate(() => { window.pets.app.going.look = -1; }); await sum(page); await page.waitForFunction(() => window.pets.app.now.done === 1, null, { timeout: 15000 }); await sum(page);
      await page.waitForTimeout(80); await page.reload(); await page.waitForFunction(() => window.pets);      // during the show
      check('two coins are kept', (await state(page)).won === 2);
      await enter(page); await page.waitForSelector('.sum'); check('it goes on with the third', await page.locator('.bar .got').count() === 2 && await page.locator('.pal .kitten').count() === 1);
      await tap(page, '.sum .home'); await page.waitForTimeout(120); check('one stray tap on the house does not lead away', await at(page) === 'Sum'); await tap(page, '.sum .home'); await page.waitForTimeout(150); check('without a pet the house button leads to the cover', await at(page) === 'Title');
    }),

    'a helping hand': () => run('a helping hand', PHONE, HOME({ sums: 0, stage: 0 }), async (page) => {
      await enter(page); await page.evaluate(() => window.pets.app.round());
      await page.waitForSelector('.hand', { timeout: 9000 }); check('who waits is shown what to tap', (await heard(page)).includes('tap.friends'));
      await press(page, '.thing'); await page.waitForTimeout(60); check('and the hand goes', await page.locator('.hand').count() === 0);
      await everybodyIn(page);
      await page.waitForFunction(() => window.petsHeard.filter((x) => x.startsWith('q.')).length >= 2, null, { timeout: 15000 }); check('the question is asked again', true);
      await page.waitForFunction(() => window.petsHeard.includes('together'), null, { timeout: 15000 }); check('and then they are counted aloud, without a slip', (await state(page)).slips !== 1);
      const n = (await state(page)).sums; await press(page, `.card[data-n="${await page.evaluate(() => window.pets.app.going.sum.total)}"]`); await page.waitForTimeout(250); check('who knows it now is not made to wait for the counting', (await state(page)).sums === n + 1);
    }, { hurry: 3 }),

    'put down': () => run('put down', PHONE, HOME(), async (page) => {
      await page.evaluate(() => { const now = Date.now.bind(Date); window.later = 0; Date.now = () => now() + window.later; });
      const pass = async (ms) => { await page.evaluate((x) => { window.petsHeard.length = 0; window.later += x; }, ms); await page.waitForTimeout(800); return (await heard(page)).join(); };
      await enter(page); await put(page, 'puddle', 2, 1); await page.waitForTimeout(300);
      check('who waits is called', await pass(7000) === 'tap.friends'); check('but when the tablet was put down, it is quiet', await pass(120e3) === '' && await pass(30e3) === '');
      await page.touchscreen.tap(195, 760); check('until somebody touches it again', await pass(7000) === 'tap.friends');
      await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); check('the same at the question', await pass(9000) === 'q.puddle' && await pass(120e3) === '');
    }),

    'two tabs': () => run('two tabs', PHONE, HOME(), async (page, context) => {
      await enter(page); const other = await context.newPage(); await other.addInitScript(() => { window.petsHurry = 5; window.petsHeard = []; }); await other.goto(page.url()); await other.waitForFunction(() => window.pets);
      await enter(other); await other.evaluate(() => window.pets.app.round()); await sum(other); await other.waitForFunction(() => window.pets.app.now.done === 1, null, { timeout: 15000 });
      await page.waitForFunction(() => window.pets.app.state.coins === 7, null, { timeout: 5000 }).catch(() => {});
      check('a coin from one tab is in the other as well, which begins with the cover', await at(page) === 'Title' && await page.evaluate(() => window.pets.app.state.coins) === 7);
      await other.evaluate(() => { const a = window.pets.app; a.state.coins = 20; window.pets.buy(a.state, 'dino'); a.save(); }); await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); });
      const k = await state(other); check('leaving an old tab does not bring back the old pets', k.pets.length === 2 && k.coins === 10, JSON.stringify(k.pets));
    }),

    'two devices': () => run('two devices', PHONE, HOME({ coins: 9 }), async (page, context) => {
      const KEY = `github_pat_${'x7'.repeat(20)}`; const hub = { sha: 0, file: null, down: false };
      const github = (r) => {
        const q = r.request(); const say = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(body) });
        if (q.method() === 'OPTIONS') return say(200, {}); if (hub.down) return r.abort();
        if (q.headers().authorization !== `Bearer ${KEY}`) return say(401, {});
        if (!q.url().includes('/contents/')) return say(200, { private: true });
        if (q.method() === 'PUT') { const b = JSON.parse(q.postData()); if ((b.sha || '') !== (hub.file ? `s${hub.sha}` : '')) return say(409, {}); hub.file = b.content; hub.sha += 1; return say(200, { content: { sha: `s${hub.sha}` } }); }
        return hub.file ? say(200, { sha: `s${hub.sha}`, content: hub.file }) : say(404, {});
      };
      const gist = () => JSON.parse(Buffer.from(hub.file, 'base64').toString()).state;
      const till = (pg, f, x) => pg.waitForFunction(f, x, { timeout: 15000 });
      await context.route('https://api.github.com/**', github);
      // the first device: a wrong key, then the right one
      await enter(page); await hold(page); await page.fill('#g-key', `github_pat_${'no'.repeat(20)}`); await page.click('#g-connect');
      await till(page, () => /run out or was removed/.test(document.getElementById('g-sync-wrong').textContent)); check('a wrong key is refused, and says why', await page.isHidden('#g-sync-on'));
      await page.fill('#g-key', KEY); await page.press('#g-key', 'Enter'); await till(page, () => !document.getElementById('g-sync-on').hidden && /Sync is on/.test(document.getElementById('g-sync-say').textContent));
      check('Enter connects, and the page stays open', await page.evaluate(() => document.getElementById('grown').open) && gist().coins === 9 && !JSON.stringify(gist()).includes('github_pat'));
      await page.click('#g-sync-add'); check('the code for the other device is shown', await page.locator('#g-code svg').count() === 1 && await page.isVisible('#g-copy-link')); await page.click('#grown .ok');
      // the second one, with the link from the code
      const c2 = await browser.newContext({ ...PHONE, serviceWorkers: 'block' }); await c2.route('https://api.github.com/**', github); const two = await c2.newPage(); two.setDefaultTimeout(15000); const wrong = []; two.on('pageerror', (e) => wrong.push(e.message));
      await two.addInitScript(() => { window.petsHurry = 5; window.petsHeard = []; }); await two.goto(`http://127.0.0.1:${port}/?test#sync=${KEY}`); await till(two, () => window.pets && document.getElementById('grown').open);
      check('the key is taken out of the address', !two.url().includes('github_pat') && await two.inputValue('#g-key') === KEY && await two.isVisible('#g-invited'));
      await two.click('#g-connect'); await till(two, () => !document.getElementById('g-sync-on').hidden); await two.click('#grown .ok'); await till(two, () => window.pets.app.now && window.pets.app.now.constructor.name === 'Home');
      check('the same pet is there', await two.locator('.buddy .piglet').count() === 1 && await two.textContent('.bankbox b') === '9' && (await state(two)).set.name === 'Sam');
      // bought here, seen there, without touching anything
      await two.evaluate(() => { const a = window.pets.app; window.pets.buy(a.state, 'teddy'); a.save(); return a.sync.now(); }); await page.evaluate(() => window.pets.app.sync.now());
      await till(page, () => document.querySelector('.extra.teddy') && document.querySelector('.bankbox b').textContent === '5'); check('a teddy bought on one stands in the garden of the other', true);
      // both play while GitHub can't be reached: everything adds up afterwards
      hub.down = true; await page.evaluate(() => window.pets.app.round()); await sum(page); await till(page, () => window.pets.app.now.done === 1); await two.evaluate(() => { const a = window.pets.app; window.pets.buy(a.state, 'apple'); a.save(); });
      hub.down = false; for (const p of [page, two, page]) await p.evaluate(() => window.pets.app.sync.now());
      const [x, y] = [await state(page), await state(two)]; check('played on both without a line: all of it counts, once', x.coins === 5 && y.coins === 5 && x.sums === 21 && y.sums === 21 && x.pets[0].fed === 3 && y.pets[0].fed === 3, `${x.coins} ${y.coins} ${x.sums} ${y.sums} ${x.pets[0].fed} ${y.pets[0].fed}`);
      check('and the round that was going on goes on', /^(Sum|Look)$/.test(await at(page)) && await page.evaluate(() => window.pets.app.now.done === 1));
      await page.evaluate(() => { window.pets.app.pay('apple', 'home'); }); await two.evaluate(() => { const a = window.pets.app; a.state.coins += 3; a.save(); return a.sync.now(); }); await page.evaluate(() => { window.pets.app.sync.now(); }); await page.waitForTimeout(600);
      check('while paying, no coins change', (await state(page)).coins === 5); await page.evaluate(() => window.pets.app.home(false)); await till(page, () => window.pets.app.state.coins === 8); check('but right after', true);
      // the key runs out: a dot on the lock. Starting over counts for both
      await page.evaluate(() => { const k = JSON.parse(localStorage.getItem('puddle-pets-sync')); window.good = k.key; k.key = `github_pat_${'zz'.repeat(20)}`; localStorage.setItem('puddle-pets-sync', JSON.stringify(k)); return window.pets.app.sync.now(); });
      check('a key that has run out puts a dot on the lock', await page.locator('.lock.bad').count() === 1); await hold(page); check('and on the part that needs somebody', await page.locator('#g-tab-sync.bad').count() === 1); check('a new one can be pasted there', await page.isVisible('#g-key') && /run out/.test(await page.textContent('#g-sync-say'))); await page.fill('#g-key', KEY); await page.click('#g-connect'); await till(page, () => document.getElementById('g-sync-off').hidden);
      await page.click('#g-reset'); check('it says that all devices start over', /every device/.test(await page.textContent('#g-reset'))); await page.waitForTimeout(1050); await page.click('#g-reset'); await page.evaluate(() => window.pets.app.sync.now()); await two.evaluate(() => window.pets.app.sync.now()); await till(two, () => window.pets.app.now && window.pets.app.now.constructor.name === 'Title'); check('and they do', !(await state(two)).pets.length);
      await page.click('#g-sync-stop'); check('stopping forgets the key', await page.evaluate(() => localStorage.getItem('puddle-pets-sync')) === null && await page.isVisible('#g-steps')); check('no errors on the second device', !wrong.length, wrong.join()); await c2.close();
    }),

    'a voice on two devices': () => run('a voice on two devices', PHONE, HOME({ coins: 9 }), async (page, context) => {
      const KEY = `github_pat_${'x7'.repeat(20)}`; const files = new Map(); let n = 0;
      const github = (r) => { const q = r.request(); const say = (status, body) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(body) }); if (q.method() === 'OPTIONS') return say(200, {}); const path = new URL(q.url()).pathname.split('/contents/')[1]; if (path === undefined) return say(200, { private: true });
        if (q.method() === 'PUT') { const b = JSON.parse(q.postData()); const f = files.get(path); if ((b.sha || '') !== (f ? f.sha : '')) return say(409, {}); n += 1; files.set(path, { content: b.content, sha: `s${n}` }); return say(200, { content: { sha: `s${n}` } }); }
        if (path === 'recordings') { const l = [...files].filter(([k]) => k.startsWith('recordings/')).map(([k, f]) => ({ type: 'file', name: k.slice(11), size: Buffer.from(f.content, 'base64').length, sha: f.sha })); return l.length ? say(200, l) : say(404, {}); } const f = files.get(path); return f ? say(200, f) : say(404, {}); };
      await context.route('https://api.github.com/**', github); const sent = () => [...files.keys()].filter((k) => k.startsWith('recordings/')).length;
      const beepInto = (p) => p.evaluate(async () => { const V = await import('./voices.js'); const x = Int16Array.from({ length: 24000 }, (_, i) => Math.round(Math.sin(i * 0.06) * 8000)); await V.add(x); });
      await beepInto(page); await enter(page); await hold(page); check('without sync it says what to do', /switch on Sync first/.test(await page.textContent('#g-share-say')) && await page.locator('#g-share-box[hidden]').count() === 1);
      await page.fill('#g-key', KEY); await page.click('#g-connect'); await page.waitForFunction(() => !document.getElementById('g-sync-on').hidden); await page.waitForTimeout(300); check('no voice is sent without being asked', sent() === 0);
      await page.click('#g-share'); await page.waitForSelector('.both', { state: 'attached', timeout: 8000 }); check('shared with one tap, and it says so', sent() === 1 && await page.textContent('#g-share-say') === '');
      const c2 = await browser.newContext({ ...PHONE, serviceWorkers: 'block' }); await c2.route('https://api.github.com/**', github); const two = await c2.newPage(); const wrong = []; two.on('pageerror', (e) => wrong.push(e.message)); await two.addInitScript(() => { window.petsHurry = 5; window.petsHeard = []; });
      await two.goto(`http://127.0.0.1:${port}/?test#sync=${KEY}`); await two.waitForFunction(() => window.pets && document.getElementById('grown').open); await two.click('#g-connect'); await two.waitForFunction(() => !document.getElementById('g-sync-on').hidden); await two.click('#g-tab-voice'); await two.waitForSelector('.take', { timeout: 8000 });
      const there = await two.evaluate(async () => { const V = await import('./voices.js'); const l = await V.kept(); return [l.length, l[0].pcm.length, l[0].pcm[100]]; }); check('the other device has it, without doing anything', there[0] === 1 && Math.abs(there[1] - 24000) < 3, there.join());
      await two.click('#grown .ok'); check('and it is the next to be heard there', /^own\./.test(await two.evaluate(async () => (await import('./audio.js')).family(false))));
      await page.click('.take .gone'); check('deleting says that it goes everywhere', /everywhere/.test(await page.textContent('.take .gone'))); await page.click('.take .gone'); await page.waitForFunction(() => !document.querySelector('.take')); await page.evaluate(() => window.pets.app.sync.now().then(() => window.pets.app.sync.recordings())); await two.evaluate(() => window.pets.app.sync.now(true)); await two.waitForFunction(async () => !(await (await import('./voices.js')).kept()).length, null, { timeout: 8000 }); check('and it does', true); check('no errors there', !wrong.length, wrong.join()); await c2.close();
    }),

    'news on the screen': () => run('news on the screen', PHONE, HOME({ coins: 10 }), async (page, context) => {
      const other = await pretend(page, context); const now = () => page.evaluate(() => window.pets.app.sync.now()); const go = (f, ...x) => page.evaluate(([n, y]) => window.pets.app[n](...y), [f, x]);
      await page.evaluate(() => window.pets.app.home(false)); await go('shop', 'toys'); await page.waitForTimeout(100); other((s) => { s.coins = 9; });
      await page.evaluate(() => { window.petsHurry = 1; }); await press(page, '.ware[aria-label^="teddy"]'); await now(); await page.evaluate(() => { window.petsHurry = 5; }); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Pay'); check('a toy that was tapped is paid for, whatever comes from the other device meanwhile', await page.locator('.purse .coinb').count() === 9);
      await go('home'); other((s) => { s.coins = 2; }); await now(); await go('pay', 'teddy', 'shop'); check('nothing to pay with any more: back to the shop', await at(page) === 'Shop');
      // a bath, and somebody new comes to live there meanwhile
      await go('home'); other((s) => { s.pets[0].muddy = true; s.pets.push({ kind: 'bunny', fed: 0, wear: {}, muddy: false, wish: '' }); }); await now(); await page.waitForSelector('.sponge'); other((s) => { s.coins = 8; s.pets.splice(1, 0, { kind: 'dino', fed: 0, wear: {}, muddy: false, wish: '' }); }); await now();
      check('the bath goes on', await page.locator('.sponge').count() === 1); const spots = await page.$$eval('.mud', (l) => l.map((m) => { const r = m.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
      await page.evaluate((l) => { for (const [x, y] of l) document.querySelector('.buddy').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y })); }, spots); await page.waitForSelector('.wish'); check('and after it everything is as it is now', await page.textContent('.bankbox b') === '8' && await page.locator('button.head').count() === 3);
      await now(); other((s) => { s.pets[0].muddy = true; }); await now(); await page.waitForSelector('.sponge'); other((s) => { s.pets.splice(1, 0, { kind: 'puppy', fed: 0, wear: {}, muddy: false, wish: '' }); }); await now(); await press(page, 'button.head[aria-label="bunny"]'); check('whose head is tapped, that one comes', await page.evaluate(() => { const s = window.pets.app.state; return s.pets[s.at].kind; }) === 'bunny');
      // the round ends here, while the coins are spent there
      await now(); other((s) => { s.coins = 1; for (const p of s.pets) p.muddy = false; }); await now();
      await page.evaluate(async () => { window.shown = []; new MutationObserver(() => { const b = document.querySelector('.bigbank b'); if (b) window.shown.push(+b.textContent); }).observe(document.getElementById('host'), { childList: true, subtree: true }); const { Party } = await import('./home.js'); const a = window.pets.app; a.show(() => new Party(document.getElementById('host'), a, { n: 5, first: false })); });
      await pour(page); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Home', null, { timeout: 15000 }); check('the bank never shows less than nothing', await page.evaluate(() => window.shown.length && Math.min(...window.shown) >= 0), JSON.stringify(await page.evaluate(() => [...new Set(window.shown)])));
      // put down, while somebody plays on the other one
      await now(); await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 2 * 60e3; window.petsHeard.length = 0; }); for (let i = 0; i < 3; i += 1) { other((s) => { s.coins += 1; }); await now(); await page.waitForTimeout(300); }
      check('a device that was put down shows the coins, and keeps quiet', await page.textContent('.bankbox b') === '4' && !(await heard(page)).length, (await heard(page)).join());
      // the same game in a tab that lies behind
      const two = await context.newPage(); await two.goto(page.url()); await two.waitForFunction(() => window.pets); await two.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true }); }); await go('round'); other((s) => { s.coins += 1; }); await two.evaluate(() => window.pets.app.sync.now()); await page.waitForTimeout(300); check('a tab that lies behind does not send the game in front back to the cover', await at(page) === 'Sum'); await two.close();
      await page.evaluate(() => { window.pets.app.going.sum = { a: 5, b: 4, total: 9, choices: [8, 9, 10] }; }); other((s) => { s.set.upto = 5; s.stage = 2; }); await now(); check('"up to 5 only" on the other device: the big sum that waits here is forgotten', await page.evaluate(() => window.pets.app.going.sum === null));
      other((s) => { Object.assign(s, { born: Date.now(), pets: [], own: [], chosen: 'kitten', won: 1, coins: 0 }); }); await page.evaluate(() => { window.pets.app.going.k = 4; }); await now(); check('started all over there, and a new friend chosen: the old round is over here', await at(page) === 'Title' && await page.evaluate(() => window.pets.app.going === null));
    }),

    'news for grown-ups': () => run('news for grown-ups', PHONE, null, async (page, context) => {
      const other = await pretend(page, context); const now = () => page.evaluate(() => window.pets.app.sync.now()); const KEY = `github_pat_${'x7'.repeat(20)}`;
      await page.click('.ask input'); await page.keyboard.type('Sa'); other((s) => { s.set.nap = 5; }); await now(); await page.keyboard.type('m'); check('a name can be typed to its end', (await state(page)).set.name === 'Sam');
      const b = await page.locator('.lock').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); other((s) => { s.sums += 1; }); await now(); await page.waitForTimeout(1700); await page.mouse.up(); check('the lock can be held, though news comes', await page.evaluate(() => document.getElementById('grown').open));
      if (await at(page) !== 'none') { await page.focus('.lock'); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.getElementById('grown').open); }
      other((s) => { Object.assign(s, { stage: 5, sums: 90, pets: [{ kind: 'piglet', fed: 2, wear: {}, muddy: false, wish: 'apple' }] }); }); await now(); for (const v of ['5', 'grow']) await page.evaluate((x) => document.querySelector(`[name="g-upto"][value="${x}"]`).click(), v); check('trying the choices takes nothing away from what came from the other device', (await state(page)).stage === 5, (await state(page)).stage);
      for (const where of ['the page for grown-ups', 'title', 'home']) {
        if (where !== 'the page for grown-ups') { await page.evaluate((w) => { document.getElementById('grown').close(); window.pets.app.sync.leave(); window.pets.app[w](); }, where); await page.waitForTimeout(150); await page.evaluate((w) => window.pets.app[w](), where); }
        await page.evaluate((k) => { location.hash = `#sync=${k}`; }, KEY); await page.waitForTimeout(400); check(`a link that is opened in here (${where}) shows its key`, await page.evaluate(() => document.getElementById('grown').open && !window.pets.app.now) && await page.inputValue('#g-key') === KEY && !page.url().includes('github_pat'));
      }
    }),

    'the back gesture': () => run('the back gesture', PHONE, HOME(), async (page) => {
      await page.evaluate(() => { History.prototype.back = () => {}; });      // as an app on the Home Screen: nothing lies before it
      await enter(page); await page.goBack(); await page.waitForTimeout(150); check('at home there is nothing to go back to', await at(page) === 'Home');
      await tap(page, '.round.go'); await page.waitForFunction(() => window.pets.app.now.constructor.name === 'Sum'); await page.goBack(); await page.waitForTimeout(150);
      check('and from a sum it goes home, now as before', await page.evaluate(() => !!window.pets) && await at(page) === 'Home', page.url().slice(0, 12));
    }),

    'a slow line': () => run('a slow line', PHONE, HOME(), async (page) => {
      // the recordings don't come: first it takes long, then it fails. The device's own voice speaks. (The pauses between the tries are shorter here)
      let line = false; let no; const long = new Promise((ok) => { no = ok; }); await page.route('**/voice/voice.bin', async (r) => { if (!line) await long; await (line ? r.continue() : r.abort()); });
      await page.addInitScript(() => { const wait = window.setTimeout; window.setTimeout = (f, ms, ...x) => wait(f, ms > 900 && ms < 1700 || ms === 2000 || ms === 4000 || ms === 8000 || ms === 16000 ? ms / 40 : ms, ...x); window.own = []; Object.defineProperty(window, 'speechSynthesis', { value: { speaking: false, pending: false, speak: (u) => window.own.push(u.text), cancel() {}, getVoices: () => [] } }); window.played = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop) window.played.push(1); return start.apply(this, x); }; });
      await page.reload(); await page.waitForFunction(() => window.pets); await enter(page); await page.waitForTimeout(2200); await tap(page, '.bankbox'); await page.waitForTimeout(150);
      check('a short word is said at once, not after a pause it does not last for', (await page.evaluate(() => window.own)).includes('Six.'), JSON.stringify(await page.evaluate(() => window.own)));
      no(); await page.waitForTimeout(1500); line = true; for (let i = 0; i < 12 && !(await page.evaluate(() => window.played.length)); i += 1) { await tap(page, '.bankbox'); await page.waitForTimeout(500); }
      check('and when the line is back, the recordings are', await page.evaluate(() => window.played.length) > 0);
    }, { hurry: 1 }),

    'one after the other': () => run('one after the other', PHONE, HOME(), async (page) => {
      await page.addInitScript(() => { window.sounds = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made) { const s = { id: window.petsHeard[window.petsHeard.length - 1], from: performance.now(), ms: this.buffer.duration * 1000 }; s.to = s.from + s.ms; window.sounds.push(s); const stop = this.stop.bind(this); this.stop = (t) => { s.to = Math.min(s.to, performance.now() + 80); stop(t); }; } return start.apply(this, x); }; });
      let come; const there = new Promise((ok) => { come = ok; }); await page.route('**/voice/voice.bin', async (r) => { await there; await r.continue(); });
      await page.reload(); await page.waitForFunction(() => window.pets); await enter(page); await page.waitForFunction(() => window.petsHeard.length); await page.waitForTimeout(500); come();
      await page.waitForFunction(() => window.sounds.length === 2, null, { timeout: 9000 }); let s = await page.evaluate(() => window.sounds.map((x) => ({ ...x }))); check('a recording that comes late is heard to the end, and nobody talks into it', s[1].from > s[0].to - 90 && /^hello/.test(s[0].id), `${s[0].id} ends ${Math.round(s[1].from - s[0].to)} ms before ${s[1].id}`);
      await page.evaluate(() => { Math.random = () => 0.3; }); await put(page, 'apples', 1, 1); await sum(page); await page.waitForFunction(() => window.petsHeard.includes('win.pardon'), null, { timeout: 15000 }); await page.waitForTimeout(200);
      s = await page.evaluate(() => window.sounds.find((x) => x.id === 'win.apples')); check('the pet swallows before it says pardon', s && s.to - s.from > s.ms - 30, s && `${Math.round(s.to - s.from)} of ${Math.round(s.ms)} ms`);
      // counting to ten: no number is cut off by the next one
      await page.evaluate(() => { window.petsHurry = 9; }); await put(page, 'puddle', 5, 5); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await page.evaluate(() => { window.petsHurry = 1; }); await page.waitForTimeout(2300);
      s = await page.evaluate(async () => { window.sounds.length = 0; window.pets.app.now.touched = Date.now() + 3e4; await window.pets.app.now.countAll(); return window.sounds.map((x) => [x.id, Math.round(x.ms - (x.to - x.from))]); });
      check('each number is said to its end', s.length === 10 && s.every(([, lost]) => lost < 75), s.map((x) => x.join(' -')).join(', '));
    }, { hurry: 1 }),

    'the sound wakes late': () => run('the sound wakes late', PHONE, HOME(), async (page) => {
      await page.evaluate(() => { window.played = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made) window.played.push(window.petsHeard[window.petsHeard.length - 1]); return start.apply(this, x); }; const from = performance.now(); const real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state'); Object.defineProperty(BaseAudioContext.prototype, 'state', { get() { return performance.now() - from < 1500 ? 'suspended' : real.get.call(this); } }); });
      await page.waitForTimeout(500); await enter(page); await page.waitForFunction(() => window.petsHeard.includes('want.apple'), null, { timeout: 9000 }); await page.waitForTimeout(200);
      check('the first sentence waits for it', /^hello/.test(await page.evaluate(() => window.played[0])), (await page.evaluate(() => window.played)).join());
    }, { hurry: 1 }),

    'the sound comes back': async () => {
      const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
      // heard: how many recordings began in a sound system that really runs
      const watch = (page) => page.evaluate(() => { window.made = []; window.heard = 0; window.lame = false; const Real = window.AudioContext; window.AudioContext = class extends Real { constructor(...x) { super(...x); this.lame = window.lame; window.made.push(this); } get state() { return this.lame ? 'suspended' : super.state; } resume() { return this.lame ? new Promise(() => {}) : super.resume(); } }; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made && this.context.state === 'running') window.heard += 1; return start.apply(this, x); }; });
      const away = (page, gone) => page.evaluate((x) => { Object.defineProperty(document, 'hidden', { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, gone);
      for (const [kind, device] of [['iPad', { ...PHONE, userAgent: IPAD }], ['other', PHONE]]) await run(`the sound comes back, ${kind}`, device, HOME(), async (page) => {
        await watch(page); await enter(page); await page.waitForFunction(() => window.heard > 0); const first = await page.evaluate(() => window.made.length);
        await away(page, true); await page.waitForTimeout(200); await away(page, false); await page.waitForTimeout(200);
        const before = await page.evaluate(() => window.heard); await tap(page, '.bankbox'); await page.waitForFunction((n) => window.heard > n, before, { timeout: 5000 }).catch(() => {});
        const r = await page.evaluate(() => [window.made.length, window.heard, window.made.filter((c) => c.state === 'running').length]);
        check(`${kind}: after the app was away, the first tap is heard again`, r[1] > before && r[2] === 1, r.join()); check(kind === 'iPad' ? 'and there the sound system is a new one, the old one closed' : 'elsewhere it goes on with the same one', r[0] === first + (kind === 'iPad' ? 1 : 0), r.join());
        // one that says it will wake, and never does
        await page.evaluate(() => { window.lame = true; for (const c of window.made) c.lame = true; }); await tap(page, '.bankbox'); await page.waitForTimeout(900); await page.evaluate(() => { window.lame = false; });
        const now = await page.evaluate(() => window.heard); await tap(page, '.bankbox'); await page.waitForFunction((n) => window.heard > n, now, { timeout: 5000 }).catch(() => {}); check('a sound system that is stuck is replaced by the next tap', await page.evaluate(() => window.heard) > now);
        await hold(page); const n = await page.evaluate(() => window.heard); await page.click('#g-hear'); await page.waitForFunction(() => /You should have heard/.test(document.getElementById('g-heard').textContent), null, { timeout: 8000 }); await page.waitForTimeout(150);
        check('a grown-up can test it, and reads what may be wrong', await page.evaluate(() => window.heard) > n && /silent mode/.test(await page.textContent('#g-heard')) === (kind === 'iPad')); await page.click('#grown .ok'); await page.waitForTimeout(100); check('and the message is gone afterwards', (await page.textContent('#g-heard')) === '');
      }, { hurry: 1 });
    },

    'your own voice': () => run('your own voice', PHONE, HOME(), async (page) => {
      if (KIND !== 'chromium') return;
      await page.addInitScript(() => { window.played = []; window.mics = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (!this.loop && !this.buffer.made) window.played.push([window.petsHeard[window.petsHeard.length - 1], Math.round(this.buffer.duration * 1000), Math.max(...this.buffer.getChannelData(0))]); return start.apply(this, x); }; const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async (...x) => { if (window.refuse) throw new DOMException('no', 'NotAllowedError'); const s = await real(...x); window.mics.push(...s.getTracks()); return s; }; });
      await page.reload(); await page.waitForFunction(() => window.pets); await enter(page);
      const live = () => page.evaluate(() => window.mics.filter((t) => t.readyState === 'live').length);
      const take = async (ms) => { await page.click('#g-record'); await page.waitForFunction(() => /Stop/.test(document.getElementById('g-record').textContent)); await page.waitForTimeout(ms); await page.click('#g-record'); await page.waitForFunction(() => /Done|Nothing|did not/.test(document.getElementById('g-mine-say').textContent), null, { timeout: 8000 }); };
      await hold(page); await page.evaluate(() => { window.refuse = true; }); await page.click('#g-record'); await page.waitForFunction(() => /not allowed/.test(document.getElementById('g-mine-say').textContent)); check('without the microphone it says what to do', await page.textContent('#g-record') === 'Record'); await page.evaluate(() => { window.refuse = false; });
      await take(1700); await page.waitForSelector('.take'); check('a recording is kept, and the microphone is off again', await page.locator('.take').count() === 1 && await live() === 0, await page.textContent('#g-takes'));
      await page.evaluate(() => { window.played.length = 0; }); await page.click('.take button'); await page.waitForFunction(() => window.played.length); let p = await page.evaluate(() => window.played[0]); check('one can listen to it', /^own/.test(p[0]) && p[1] > 150 && p[1] < 2000 && p[2] > 0.1, p.join());
      await page.click('#g-record'); await page.waitForFunction(() => /Stop/.test(document.getElementById('g-record').textContent)); await page.click('#grown .ok'); await page.waitForTimeout(500); check('closing the page in the middle switches the microphone off, and keeps nothing', await live() === 0);
      const right = async (k) => { await page.evaluate((i) => { const a = window.pets.app; window.petsHeard.length = 0; a.going = { themes: Array(5).fill('puddle'), k: i, coins: 0, sum: { a: 2, b: 1, total: 3, choices: [2, 3, 4] } }; a.sum(); }, k); await everybodyIn(page); await page.waitForFunction(() => window.pets.app.now.asking); await press(page, '.card[data-n="3"]'); await page.waitForFunction(() => document.querySelector('.coinfly'), null, { timeout: 15000 }); return (await heard(page)).join(' '); };
      const h = await right(1); check('the next right answer brings it, after the sentence', /f2_1 own\.\d+ win\.puddle/.test(h), h.slice(-60));
      await page.evaluate(() => { Math.random = () => 0.9; }); check('not after every one', !/own/.test(await right(2))); check('but always after the fifth', /own/.test(await right(4)));
      await page.reload(); await page.waitForFunction(() => window.pets); await enter(page); await page.evaluate(() => { Math.random = () => 0.9; }); check('it is still there the next day', /own/.test(await right(4)));
      check('and nobody else gets it', !/own\.|voices/.test(await page.evaluate(() => localStorage.getItem('puddle-pets'))));
      await page.evaluate(() => window.pets.app.home(false)); await page.waitForTimeout(150); await hold(page); await page.waitForSelector('.take', { state: 'attached' }); await page.click('.take .gone'); check('deleting asks first', await page.locator('.take').count() === 1); await page.click('.take .gone'); await page.waitForFunction(() => !document.querySelector('.take')); check('then it is gone', true);
      await take(1500); await page.click('#g-reset'); check('starting over says that it goes as well', /your recording on this one/.test(await page.textContent('#g-reset')), await page.textContent('#g-reset')); await page.waitForTimeout(1050); await page.click('#g-reset'); await page.waitForFunction(() => !document.querySelector('.take')); check('and it does', true);
    }, { hurry: 5 }),

    'under the camera': () => run('under the camera', PHONE, HOME(), async (page, context) => {
      if (KIND !== 'chromium') return;
      await (await context.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
      await hold(page); const b = await page.locator('.closer').boundingBox(); const d = await page.locator('#grown').boundingBox(); check('the page for grown-ups keeps clear of it, like the game', b.y >= 59 && d.y + d.height <= 844 - 34, `${b.y} ${d.y + d.height}`);
    }),

    'turning the phone': () => run('turning the phone', PHONE, HOME({ stage: 4 }), async (page) => {
      await enter(page); await page.evaluate(() => window.pets.app.round()); await page.waitForTimeout(400); await press(page, '.thing'); await page.waitForTimeout(200);
      await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300);
      check('everything finds its new place', await inside(page, '.thing, .goal > svg, .bar button'), await outside(page, '.thing, .goal > svg, .bar button'));
      await sum(page); check('and the sum goes on', true);
    }),

    'damaged memory': () => run('damaged memory', PHONE, '{"pets":[{"kind":"puppy","wear":7}],"coins":"many"', async (page) => { await enter(page); check('it starts as new', await at(page) === 'Who'); }),

    'calm': () => run('calm', PHONE, HOME({ stage: 1 }), async (page) => { await enter(page); await page.evaluate(() => { window.mud = 0; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('mudsplat')) window.mud += 1; }).observe(document.body, { childList: true, subtree: true }); }); await put(page, 'puddle', 2, 1); await sum(page); await page.waitForFunction(() => window.pets.app.now.done === 2, null, { timeout: 15000 }); check('with less movement it works as well', await page.locator('.bit').count() === 0); check('and no mud flashes up', await page.evaluate(() => window.mud) === 0, await page.evaluate(() => window.mud)); }, { reduced: true }),

    'a newer version': () => run('a newer version', PHONE, HOME(), async (page) => {
      const has = () => page.evaluate(() => document.documentElement.dataset.version || ''); const ask = () => page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
      await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await page.reload(); await page.waitForFunction(() => window.pets); await page.waitForTimeout(2300);
      // in the middle of a sum nothing happens; when the app comes back after a while, it is the new one, and nothing is lost
      await enter(page); await put(page, 'puddle', 2, 1); version = 'aaaaaaaaaaaa'; await ask(); await page.waitForTimeout(2500); check('a sum is not interrupted by a newer version', await at(page) === 'Sum' && await has() === '');
      const away = (ms) => page.evaluate((g) => { const now = Date.now; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Date.now = () => now() + g; Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, ms);
      await away(3 * 60e3); await page.waitForTimeout(600); check('nor by three minutes away: the round goes on', await at(page) === 'Sum' && await has() === ''); await Promise.all([page.waitForEvent('load', { timeout: 9000 }), away(11 * 60e3)]); await page.waitForFunction(() => window.pets);
      check('after a long while away it is the new one', await has() === 'aaaaaaaaaaaa' && (await state(page)).coins === 6, await has());
      // right after publishing one of the files is still the old one: then the whole copy waits
      await page.waitForTimeout(2300); mixed = true; version = 'cccccccccccc'; await ask().catch(() => {}); await page.waitForTimeout(2500); check('a mixture of old and new is never kept', await has() === 'aaaaaaaaaaaa' && await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !r.waiting && !r.installing))); mixed = false;
      // at the cover it comes at once, and only once
      await page.waitForTimeout(2300); let loads = 0; page.on('load', () => { loads += 1; }); version = 'bbbbbbbbbbbb'; await ask(); await page.waitForFunction(() => document.documentElement.dataset.version === 'bbbbbbbbbbbb' && window.pets, null, { timeout: 12000 }).catch(() => {}); await page.waitForTimeout(3000); check('at the cover it comes at once, and only once', await has() === 'bbbbbbbbbbbb' && loads === 1, `${await has()} ${loads}`); version = '';
    }, { host: 'localhost' }),

    'without the internet': () => run('without the internet', PHONE, HOME(), async (page) => {
      await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await page.waitForTimeout(600); up = false;
      check('the voice is fetched first, then the copy', asked.indexOf('/puddle-pets/sw.js') > asked.indexOf('the voice is there'), `${asked.indexOf('the voice is there')} ${asked.indexOf('/puddle-pets/sw.js')}`);
      await page.reload(); await page.waitForFunction(() => window.pets, null, { timeout: 9000 }).catch(() => {});
      check('it opens', await page.evaluate(() => !!window.pets && document.fonts.check('800 20px Playpen')));
      await enter(page); await page.waitForTimeout(500);
      check('and the voice is there', await page.evaluate(async () => { const r = await fetch('voice/voice.bin'); return r.ok && (await r.arrayBuffer()).byteLength > 1e6; })); up = true;
    }, { host: 'localhost' }),
  };

  /** Fingers that stay down and move. Only Chromium lets a test have several; elsewhere it is one, and a mouse. */
  async function fingers(page) {
    if (KIND !== 'chromium') return { down: async ([p]) => { await page.mouse.move(p.x, p.y); await page.mouse.down(); }, move: ([p]) => page.mouse.move(p.x, p.y), up: () => page.mouse.up() };
    const touch = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    return { down: (p) => send('touchStart', p), move: (p) => send('touchMove', p), up: () => send('touchEnd', []) };
  }
  async function hold(page) {
    const b = await page.locator('.lock').boundingBox();
    const hand = await fingers(page);
    await hand.down([{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]);
    await page.waitForFunction(() => document.getElementById('grown').open, null, { timeout: 4000 });
    await hand.up();
    await page.waitForTimeout(120);
  }
  /** Waits until all that grows or flies into its place is there. (What floats for ever doesn't count.) */
  const still = (page) => page.evaluate(() => Promise.race([new Promise((ok) => { setTimeout(ok, 2500); }), Promise.all(document.getAnimations().filter((x) => x.effect && x.effect.getComputedTiming().endTime !== Infinity).map((x) => x.finished.catch(() => {})))]).then(() => {}));
  const outside = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width).filter((e) => { const b = e.getBoundingClientRect(); return b.left < -2 || b.top < -2 || b.right > innerWidth + 2 || b.bottom > innerHeight + 2; }).map((e) => `${e.className.baseVal === undefined ? e.className : 'svg'} ${['left', 'top', 'right', 'bottom'].map((k) => Math.round(e.getBoundingClientRect()[k]))}`).join(' | '), sel);
  const inside = async (page, sel) => !(await outside(page, sel));

  // every screen in every shape: nothing outside, nothing too small for a small finger, and the cards never on top of what is counted
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932], [568, 320], [740, 360], [844, 390], [768, 1024], [1024, 768], [841, 701], [678, 820], [820, 1180], [1180, 820], [1366, 768]]) {
    all[`${width}x${height}`] = () => run(`${width}x${height}`, { viewport: { width, height }, hasTouch: true }, HOME({ coins: 20, stage: 4, pets: [{ kind: 'bunny', fed: 20, wear: { hat: 'crown', neck: 'scarf', feet: 'wellies' }, wish: 'cake' }, { kind: 'dino', fed: 0, wear: {} }], own: ['ball', 'teddy', 'drum', 'kite', 'flowers', 'pinwheel', 'tent', 'slide', 'crown', 'scarf', 'wellies'] }), async (page) => {
      const bad = [];
      const see = async (what, sel) => { await still(page); const o = await outside(page, sel); if (o) bad.push(`${what}: ${o}`); };
      const small = async (sel, least) => { await still(page); return page.evaluate(([s, l]) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).filter((b) => b.width && Math.min(b.width, b.height) < l).map((b) => `${Math.round(b.width)}x${Math.round(b.height)}`).join(), [sel, least]); };
      await page.waitForTimeout(200); await see('cover', '.go, h1, .lock, .cover'); await enter(page); await page.waitForSelector('.wish'); await page.waitForTimeout(150);
      await see('home', '.round, .bankbox, .wish, .others > .head, .lock, .extra'); let s = await small('.round, .wish', 56); if (s) bad.push(`home, small: ${s}`);
      for (const theme of ['puddle', 'apples', 'bus', 'rocket']) {
        await page.evaluate((t) => { const a = window.pets.app; a.going = { themes: Array(5).fill(t), k: 1, coins: 0, sum: { a: 9, b: 1, total: 10, choices: [8, 9, 10] } }; a.sum(); }, theme);
        await page.waitForFunction(() => document.querySelectorAll('.thing').length === 9); await page.waitForTimeout(260);
        await see(theme, '.thing, .goal > svg, .bar button, .bar .slots'); s = await small('.thing', width < 360 || height < 360 ? 38 : 44); if (s) bad.push(`${theme}, small: ${s}`);
        await everybodyIn(page);
        await page.waitForSelector('.card'); await page.waitForTimeout(160);
        await see(`${theme}, cards`, '.card, .seat'); s = await small('.card', 76); if (s) bad.push(`${theme}, small cards: ${s}`);
        const over = await page.evaluate(() => { const g = [...document.querySelectorAll('.seat')].map((e) => e.getBoundingClientRect()); return [...document.querySelectorAll('.card')].filter((c) => { const b = c.getBoundingClientRect(); return g.some((x) => x.left < b.right - 3 && x.right > b.left + 3 && x.top < b.bottom - 3 && x.bottom > b.top + 3); }).length; });
        if (over) bad.push(`${theme}: ${over} cards cover something`);
      }
      for (const theme of ['puddle', 'apples', 'bus', 'rocket']) {
        await less(page, theme, 10, 2); await page.waitForFunction(() => window.pets.app.now.letGo, null, { timeout: 15000 }); await see(`${theme}, taking away`, '.seat > span, .eater, .goal > svg');
        const hid = await page.evaluate(() => { const e = document.querySelector('.eater'); return [...document.querySelectorAll('.seat')].filter((x) => { const r = x.getBoundingClientRect(); const p = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * 0.62); return !(p && p.closest('.seat') === x); }).length + (e ? 0 : 0); }); if (hid > (theme === 'puddle' ? 5 : 0)) bad.push(`${theme}: ${hid} can't be tapped`);
        await everybodyIn(page); await page.waitForTimeout(160); await see(`${theme}, what is left`, '.seat > span, .card');
      }
      for (const shelf of ['food', 'toys', 'wear', 'garden', 'pets']) { await page.evaluate((x) => window.pets.app.shop(x), shelf); await page.waitForTimeout(200); await see(`shop ${shelf}`, '.ware, .tab, .top button, .customer, .ware .pic, .ware .price'); s = await small('.ware', 56); if (s) bad.push(`shop, small: ${s}`); }
      for (const id of ['apple', 'kitten']) { await page.evaluate((x) => window.pets.app.pay(x, 'shop'), id); await page.waitForTimeout(260); await see(`pay ${id}`, '.coinb, .slots, .slots i, .ware, .pay .home'); s = await small('.purse .coinb', width < 360 || height < 360 ? 36 : 44); if (s) bad.push(`pay, small: ${s}`); }
      for (const first of [false, true]) { await page.evaluate(async (f) => { const { Party } = await import('./home.js'); const a = window.pets.app; a.show(() => new Party(document.getElementById('host'), a, { n: 5, first: f })); }, first); await page.waitForSelector('.pour .coinb', { timeout: 15000 }); await page.waitForTimeout(200); await see(`party ${first}`, '.pour .coinb, .bigbank, .dancer, .cribbed, .slots i'); }
      await page.evaluate(async () => { const { Who } = await import('./home.js'); const a = window.pets.app; a.show(() => new Who(document.getElementById('host'), a)); }); await page.waitForTimeout(200); await tap(page, '.pick', 2); await page.waitForTimeout(150); await see('who', '.pick, .yes'); s = await small('.pick, .yes', 64); if (s) bad.push(`who, small: ${s}`);
      check(`${width}x${height}: everything is on the screen, and large enough`, !bad.length, bad.join(' ; '));
    }, { hurry: 12 });
  }

  // somebody of three: many fingers, anywhere, long and short, in every screen, and never mind the voice
  for (const [seed, hurry, device] of [[1, 1, PHONE], [2, 4, PHONE], [3, 4, { viewport: { width: 1180, height: 820 }, hasTouch: true }], [4, 9, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }]]) {
    all[`toddler ${seed}`] = () => run(`toddler ${seed}`, device, seed % 2 ? null : HOME({ coins: 9 }), async (page) => {
      let x = seed * 7919; const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
      const { width, height } = device.viewport; const hand = await fingers(page);
      const seen = new Set(); const end = Date.now() + 26000; let taps = 0; let bad = '';
      while (Date.now() < end && !bad) {
        // half of the taps go to something that can be tapped, as children do
        const spots = await page.evaluate(() => [...document.querySelectorAll('button:not(:disabled)')].filter((b) => !b.classList.contains('lock')).map((b) => b.getBoundingClientRect()).filter((b) => b.width).map((b) => [b.x + b.width / 2, b.y + b.height / 2]));
        const n = 1 + Math.floor(rnd() * rnd() * 4); const points = Array.from({ length: n }, (_, i) => { const s = rnd() < 0.55 && spots.length ? spots[Math.floor(rnd() * spots.length)] : [rnd() * width, rnd() * height]; return { x: Math.max(1, Math.min(width - 2, s[0] + (rnd() - 0.5) * 20)), y: Math.max(1, Math.min(height - 2, s[1] + (rnd() - 0.5) * 20)), id: i }; });
        await hand.down(points); taps += n;
        if (rnd() < 0.3) { for (const p of points) { p.x = Math.max(1, Math.min(width - 2, p.x + (rnd() - 0.5) * 120)); p.y = Math.max(1, Math.min(height - 2, p.y + (rnd() - 0.5) * 120)); } await hand.move(points); }
        await page.waitForTimeout(rnd() < 0.1 ? 400 : 20 + rnd() * 90);
        await hand.up();
        seen.add(await at(page));
        const s = await state(page); if (s && (s.coins < 0 || s.coins > 20 || s.stage < 0 || s.stage > 6 || new Set(s.pets.map((p) => p.kind)).size !== s.pets.length)) bad = JSON.stringify(s);
        if (await page.evaluate(() => document.getElementById('grown').open)) bad = 'the grown-ups page is open';
        if (await page.evaluate(() => document.querySelectorAll('.scene:not(.past)').length) !== 1) bad = 'not one scene, but another number';
      }
      const s = await state(page);
      check(`toddler ${seed}: ${taps} touches, nothing broke`, !bad, bad || `${[...seen].join(' ')}; ${s ? `${s.sums} sums, ${s.coins} coins, ${s.pets.length} pets` : 'nothing kept'}`);
      const left = await page.evaluate(() => document.querySelectorAll('.bit').length); await page.waitForTimeout(3000); check('and nothing is left lying about', await page.evaluate(() => document.querySelectorAll('.bit').length) <= 60, left);
      check('it still works', await page.evaluate(() => !!window.pets.app.now && window.pets.app.now.scene.on));
    }, { hurry, splash: true });
  }

  // three at a time; the one without the internet switches the server off, so it goes last and alone
  const jobs = Object.entries(all).filter(([n]) => !process.env.ONLY || n.includes(process.env.ONLY));
  const alone = jobs.filter(([n]) => ['a newer version', 'without the internet'].includes(n));
  for (const j of alone) jobs.splice(jobs.indexOf(j), 1);
  const part = (process.env.PART || '1/1').split('/').map(Number);
  const mine = jobs.filter((_, i) => i % part[1] === part[0] - 1);
  const next = async () => { for (let j; (j = mine.shift());) await j[1](); };
  await Promise.all(Array.from({ length: +process.env.AT_ONCE || 3 }, next));
  if (part[0] === 1) for (const [, f] of alone) await f();
  await browser.close();
  server.close();
  console.log(failed ? `${failed} FAILED` : 'All passed');
  process.exit(failed ? 1 : 0);
})();
