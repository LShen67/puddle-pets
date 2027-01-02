// Puddle Pets: works without the internet. The list below is written by tools/stamp.mjs whenever a file changes.
// ---- written ----
const VERSION = '5296d41aa4d8';
const FILES = {
  'animals.js': 'c2cb17bf8dbbad6d',
  'app.js': '2906d328fa862b92',
  'audio.js': 'd9fba342181b663d',
  'band.js': 'f2d4ceb97a8fce94',
  'fonts/playpen.woff2': '2f8c821f6ba43d02',
  'game.js': '4280e9f969b70877',
  'grown.js': 'bc5b54746df50fc3',
  'home.js': '09b7ca6a298edff0',
  'icons/apple-touch-icon.png': 'c31a73591cdf52c8',
  'icons/icon-192.png': '03fc136dff4e79dc',
  'icons/icon-512.png': 'b57a3f32fa4c4d44',
  'icons/icon-round-512.png': '3d1d50fd2020cd51',
  'icons/icon.svg': '004278966ebc2f25',
  'index.html': '6d63598f7ac5dd4a',
  'letters.js': '42561a991bca0835',
  'light.js': '4c594b51de2f30e4',
  'look.js': '827a656ddad566dc',
  'manifest.webmanifest': '49fa8f107380114c',
  'merge.js': '2c05f89aab2481fc',
  'music.js': '216b81a784abb89e',
  'phonics.js': 'dde08b5a15ea613e',
  'play.js': '747749fa4d3ec457',
  'props.js': '074d9033a7b49b6b',
  'scenes.js': '5625c0f31bbe40ae',
  'share.js': '7a59abc88caf87ee',
  'sounds.js': 'cb5a22c8fe67a8b4',
  'stage.js': '9f76952dfb8f8406',
  'state.js': '6dd1e6266c1725cc',
  'style.css': '5bd6712f3d9d92ff',
  'sums.js': 'ceb3877f58b999ee',
  'sync.js': 'a4afe4e161360877',
  'vendor/qrcode.js': 'ea91d7118a539528',
  'voice/index.json': '30a7c770e873a472',
  'voice/lines.json': 'be983217fc7dd64f',
  'voice/voice.bin': 'bfe50211c1b7ff5a',
  'voices.js': '9dedcfedc2fe4711',
  'words.js': 'a5e34dcfec16c8cd',
};
// ---- end ----

const PREFIX = 'puddle-pets-';        // other apps can share this web address: only our own copies are ever touched
const CACHE = PREFIX + VERSION;

/** One file, as it was when this list was written. Right after a new version was published some may still be the old ones: then
 * this copy is not made, and the browser tries again later. */
async function fresh(f) {
  const answer = await fetch(new Request(`${f}?v=${VERSION}`, { cache: 'reload' }));
  if (!answer.ok) throw new Error(f);
  const mark = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await answer.clone().arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  if (mark !== FILES[f]) throw new Error(`${f} is not the one that belongs here`);
  return answer;
}

self.addEventListener('install', (event) => {
  // All the files or none: a half-finished copy is never used. The very first copy starts at once; a newer one waits for
  // the page to say that it has loaded, so that no page is put together from two versions.
  event.waitUntil(caches.open(CACHE)
    .then((cache) => Promise.all(Object.keys(FILES).map((f) => fresh(f).then((answer) => cache.put(f, answer)))))
    .then(() => (self.registration.active ? undefined : self.skipWaiting())));
});

self.addEventListener('message', (event) => {
  if (event.data === 'take-over') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const path = new URL(request.url).pathname.slice(new URL(self.registration.scope).pathname.length) || 'index.html';
  if (!(path in FILES)) return;
  event.respondWith(caches.match(path, { cacheName: CACHE }).then((kept) => kept || fetch(request)));
});
