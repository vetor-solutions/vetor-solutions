/* Sunset 06 service worker v1.1.2 */
const VERSAO = "s6-1.1.2";
const SHELL = ["./", "index.html", "app.css?v=1.1.2", "app.js?v=1.1.2", "vendor/leaflet/leaflet.js",
  "vendor/leaflet/leaflet.css", "data/locais.json", "data/rotulos.json", "data/veiculos.json", "data/guia.json", "fonts/inter.woff2", "fonts/bricolage.woff2",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png"];
const TILES = "s6-tiles-1";
const MAX_TILES = 3000;
const MEU = /^(s6|vh)-/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => MEU.test(k) && k !== VERSAO && k !== TILES).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function aparar(cache) {
  const ks = await cache.keys();
  for (let i = 0; i < ks.length - MAX_TILES; i++) await cache.delete(ks[i]);
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/tiles/") || url.pathname.includes("/veiculos/fotos/")) {
    e.respondWith(caches.open(TILES).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) { c.put(e.request, r.clone()); aparar(c); }
      return r;
    }));
    return;
  }
  // páginas e dados: rede primeiro, cache se estiver offline
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request).then((m) => m || caches.match("index.html"))));
});
