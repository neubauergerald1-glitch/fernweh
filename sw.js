// Service Worker: App offline verfügbar machen (Daten-Sync läuft direkt über api.github.com)
const CACHE = 'fernweh-v6';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'meilen.js', 'laender.js', 'vendor/d3.min.js', 'vendor/topojson-client.min.js', 'geo/countries-50m.json', 'geo/world-countries.json', 'geo/country-names.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.hostname === 'api.github.com') return;
  // Netzwerk zuerst (immer aktuellste Version), bei Offline aus dem Cache
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok && (url.origin === location.origin || url.hostname.includes('fonts.') || url.hostname === 'cdn.jsdelivr.net')) {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
