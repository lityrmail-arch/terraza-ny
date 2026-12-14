// Service worker mínimo: hace la app instalable y guarda la cáscara para abrirla más rápido.
const CACHE = 'terraza-cache-v28';
const SHELL = ['./', './index.html', './solo-seguro.html', './solo-seguro.js', './main.js?v=28', './manifest.webmanifest', './icon-192.png', './icon-512.png', './terraza-360-v25.webp', './terraza-360-v24.webp', './city-world.js', './entorno-reflejos.jpg', './mesa-nogal.jpg', './sillon-lino.jpg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return; // el vídeo va directo (peticiones parciales)
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || url.pathname.endsWith('.mp4')) return; // CDN, PeerJS y demás: directo a la red
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
