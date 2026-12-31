var CAIXA = 'sunhub-1.3';
var ARQUIVOS = ['./', 'app.js?v=1.3', 'astro.js?v=1.0', 'vendor/leaflet.js?v=1.9.4', 'vendor/leaflet.css?v=1.9.4', 'manifest.webmanifest?v=1.3', 'icone-180.png?v=1.3', 'icone.svg?v=1.3'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CAIXA).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomes) {
    return Promise.all(nomes.filter(function (n) { return n.indexOf('sunhub-') === 0 && n !== CAIXA; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CAIXA).then(function (c) {
    var rede = fetch(req).then(function (r) {
      if (r.ok) c.put(req, r.clone());
      return r;
    });
    var espera = new Promise(function (ok) { setTimeout(ok, 2500); });
    return Promise.race([rede.catch(function () {}), espera]).then(function (r) {
      return r || c.match(req).then(function (g) { return g || rede; });
    });
  }));
});
