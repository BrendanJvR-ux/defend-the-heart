// Offline play: the page is fetched fresh when there is a connection (so updates arrive) and from the cache when there
// isn't; the game's files, which have a new name for every version, come from the cache once fetched.
const CACHE = 'dth-v2';
const START = './';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll([START, './manifest.webmanifest', './icon-192.png', './icon-512.png']))); self.skipWaiting(); });
// (only this game's own old caches are cleared: a host may serve other things from the same origin)
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('dth-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // each page is kept under its own address (the game's start page under START, whatever its query), so another
    // page of the site can never become the offline start page
    const scope = new URL(START, self.location.href).pathname, isStart = url.pathname === scope || url.pathname === scope + 'index.html';
    const key = isStart ? START : url.pathname;
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return res; }).catch(() => caches.match(key).then((hit) => hit || caches.match(START))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
});
