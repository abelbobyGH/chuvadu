// Offline support: try the network first, fall back to the saved copy when the
// connection is missing or slow.
const CACHE = 'chuvadu-4';
const FILES = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/icon-192.png',
  ...['app', 'body', 'figure', 'i18n', 'icons', 'plan', 'player', 'sound', 'store', 'data/exercises', 'data/moves'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('chuvadu-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const { request: r } = e, url = new URL(r.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (r.method !== 'GET' || (url.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(r, { ignoreSearch: !font });
    if (font && saved) return saved;
    const net = fetch(r, font ? {} : { cache: 'no-cache' }).then((res) => { if (res.ok || res.type === 'opaque') cache.put(r, res.clone()); return res; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => saved), new Promise((ok) => setTimeout(ok, 2500, saved))]);
  })());
});
