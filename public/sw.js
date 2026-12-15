// Only the public offline page and its icon are stored. Never cache account data or API calls.
const cacheName = 'foodbridge-offline-v1';
const fallback = ['/offline.html', '/app-icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(fallback)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('foodbridge-offline-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/__/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html', { cacheName })));
  } else if (url.pathname === '/app-icon.svg') {
    event.respondWith(caches.match('/app-icon.svg', { cacheName }).then(icon => icon || fetch(request)));
  }
});
