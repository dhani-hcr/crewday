/* Crewday service worker: makes the app installable and opens offline.
   Network first, so a refresh always gets the newest version; the cache is only a fallback.
   Only this site's own files are touched: Apps Script calls, fonts and POSTs go straight to the network. */
const CACHE = 'crewday-v2';
const CORE = ['./', 'index.html', 'config.js', 'templates.js', 'demo.js', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) {
        const copy = res.clone();
        const key = req.mode === 'navigate' ? new Request(url.pathname) : req;
        caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const c = await caches.open(CACHE);
      return (await c.match(req, { ignoreSearch: true }))
        || (req.mode === 'navigate' && (await c.match(new Request(url.pathname)) || await c.match('./') || await c.match('index.html')))
        || Response.error();
    }
  })());
});
