/* Service worker MAKSPRO R&D: menyimpan tampilan aplikasi agar cepat terbuka dan bisa dipasang di HP.
   Jawaban AI (/api) tidak pernah disimpan di sini. */
const VER = 'kantor-v3';
const SHELL = ['/', '/manifest.webmanifest', '/icons/192.png', '/icons/512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VER).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api') || u.pathname === '/sw.js') return;
  if (req.mode === 'navigate' || u.pathname === '/') {
    e.respondWith(fetch(req).then((res) => { if (res.ok) caches.open(VER).then((c) => c.put('/', res.clone())); return res; })
      .catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VER).then((c) => c.put(req, copy)); }
    return res;
  })));
});
