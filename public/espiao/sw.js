var CAIXA = 'dossie-3.0';
var ARQUIVOS = ['./', 'style.css?v=3.0', 'palavras.js?v=3.0', 'game.js?v=3.0', '/mesa/mesa.js?v=3.0', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'fontes/elite.woff2', 'fontes/courier-400.woff2', 'fontes/courier-700.woff2', 'img/cortica.svg', 'img/pessoa.svg'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CAIXA).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomes) {
    return Promise.all(nomes.filter(function (n) { return n.indexOf('dossie-') === 0 && n !== CAIXA; }).map(function (n) { return caches.delete(n); }));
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
