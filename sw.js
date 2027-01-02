// Puddle Pets: works without the internet. The list below is written by tools/stamp.mjs whenever a file changes.
// ---- written ----
const VERSION = '94d3b7204859';
const FILES = [
  'animals.js',
  'app.js',
  'audio.js',
  'band.js',
  'fonts/playpen.woff2',
  'grown.js',
  'home.js',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-round-512.png',
  'icons/icon.svg',
  'index.html',
  'light.js',
  'manifest.webmanifest',
  'merge.js',
  'music.js',
  'play.js',
  'props.js',
  'scenes.js',
  'share.js',
  'sounds.js',
  'stage.js',
  'state.js',
  'style.css',
  'sums.js',
  'sync.js',
  'vendor/qrcode.js',
  'voice/index.json',
  'voice/lines.json',
  'voice/voice.bin',
  'voices.js',
];
// ---- end ----

const PREFIX = 'puddle-pets-';        // other apps can share this web address: only our own copies are ever touched
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  // All the files or none: a half-finished copy is never used. The very first copy starts at once; a newer one waits for
  // the page to say that it has loaded, so that no page is put together from two versions.
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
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
  if (!FILES.includes(path)) return;
  event.respondWith(caches.match(path, { cacheName: CACHE }).then((kept) => kept || fetch(request)));
});
