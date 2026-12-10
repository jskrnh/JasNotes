// Network-first cache of the app shell so JasNotes installs and opens fast.
// Board data (/api/*) is never cached here.
const C = 'jasnotes-v57';
const SHELL = ['/', '/index.html', '/login.html', '/app.css', '/app.js', '/login.js', '/icon.svg', '/manifest.webmanifest', '/theme.js', '/fonts/instrument-sans.woff2', '/fonts/fraunces.woff2', '/fonts/caveat.woff2', '/fonts/mycustomfont.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('/index.html')))
  );
});
