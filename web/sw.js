// Service worker: keeps a copy of every game file on the phone so the game
// opens and plays with no internet. Bump VERSION (here and in version.js) for
// every release; a test checks they match and that FILES lists every file.

const VERSION = '0.3.0';
const CACHE = `cat-nap-${VERSION}`;

const FILES = [
  './',
  'index.html',
  'styles.css',
  'version.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/app.js',
  'js/art.js',
  'js/boardview.js',
  'js/storage.js',
  'engine/engine.js',
  'engine/generator.js',
  'engine/grid.js',
  'engine/levels.js',
  'engine/progress.js',
  'engine/rng.js',
  'engine/rules.js',
  'engine/solver.js',
  'data/levels.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cat-nap-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(caches.match('index.html', { ignoreSearch: true }).then((hit) => hit || fetch(req)));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
