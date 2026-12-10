// Service Worker: hält Spieldateien und Kartenkacheln im Browser, damit der zweite Start
// sofort lädt und Berlin auch bei wackliger Verbindung flüssig nachlädt.
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CODE = `bs-code-${VERSION}`;
const MAP = 'bs-map-v1';            // Kartenkacheln ändern sich nur mit neuen OSM-Daten

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('bs-code-') && k !== CODE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  // Seite selbst: immer zuerst Netz (neue Versionen sofort), sonst Cache
  if (req.mode === 'navigate' || path.endsWith('/index.html')) {
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CODE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req)));
    return;
  }
  const isMap = path.includes('/osm/');
  const isAsset = path.includes('/assets/');
  if (!isMap && !isAsset) return;
  // Gehashte Assets und Kacheln: Cache zuerst
  event.respondWith((async () => {
    const cache = await caches.open(isMap ? MAP : CODE);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  })());
});
