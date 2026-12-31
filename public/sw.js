/* Just In Time Training Hub – service worker (app shell + offline) */
const VERSION = 'rth-v8';
const SHELL = ['/', '/management', '/admin', '/offline.html', '/install', '/js/install.js', '/css/app.css', '/js/core.js', '/js/mechart.js', '/js/learn.js', '/js/store.js', '/js/dash.js', '/js/forms.js', '/js/hubpages.js', '/js/management.js', '/js/admin.js', '/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return; // live data & files always from network
  // Network first so updates show immediately; cache as offline fallback.
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('/offline.html') : Response.error()))
  );
});
