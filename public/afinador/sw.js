// app/sw.js — Service Worker offline clássico (v4.5 — política de cache segura, recarga de rede na instalação e atualização sem quebrar).
// Tipo do violão (nylon/aço) e a sol de nylon entram no cache da versão atual.
// Recebe a versão da constante única de versao.js via query string (?v=VERSAO) no registro
// e valida coerência com SW_VERSION em app/tests/meta.test.mjs.
const SW_URL = new URL(self.location.href);
const SW_VERSION = '5.0';
const QUERY_VERSION = SW_URL.searchParams.get('v');
// Se o navegador baixar o sw.js novo a partir de um registro antigo (?v=4.0), prevalece a versão mais nova (SW_VERSION)
const VERSAO =
  QUERY_VERSION && parseFloat(QUERY_VERSION) > parseFloat(SW_VERSION)
    ? QUERY_VERSION
    : SW_VERSION;
const CACHE_PREFIX = 'afinador-v';
const CACHE_NAME = `${CACHE_PREFIX}${VERSAO}`;

const SCOPE_PATH = (() => {
  try {
    const base =
      self.registration && self.registration.scope
        ? new URL(self.registration.scope).pathname
        : SW_URL.pathname.replace(/[^/]*$/, '');
    return base.endsWith('/') ? base : `${base}/`;
  } catch (_) {
    return '/';
  }
})();

const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pitch.js',
  './rastreador.js',
  './instruments.js',
  './settings.js',
  './audio-controller.js',
  './audio-worklet.js',
  './experience.js',
  './versao.js',
  './manifest.webmanifest',
  './favicon.svg',
  './fonts/inter-latin-wght-normal.woff2',
  './fonts/vetor.woff2',
  './assets/vetor-logo.webp',
  './assets/vetor-logo-negativo.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

function isCacheableRequest(req, url) {
  if (!req || req.method !== 'GET') return false;
  if (url.origin !== self.location.origin) return false;
  if (!url.pathname.startsWith(SCOPE_PATH)) return false;
  if (req.headers && typeof req.headers.has === 'function') {
    if (req.headers.has('authorization') || req.headers.has('range')) return false;
  }
  return true;
}

function isCacheableResponse(res) {
  if (!res || !res.ok) return false;
  if (res.status === 206) return false;
  if (res.type && res.type !== 'basic') return false;
  if (res.headers && typeof res.headers.get === 'function') {
    const cc = String(res.headers.get('cache-control') || '').toLowerCase();
    if (cc.includes('no-store') || cc.includes('private')) return false;
  }
  return true;
}

function makeOfflineErrorResponse() {
  if (typeof Response !== 'undefined' && typeof Response.error === 'function') {
    return Response.error();
  }
  return new Response('', { status: 504 });
}

// P1-7 (rev4.0): instalação atômica pedindo recarga de rede (cache: 'reload') para nunca instalar
// arquivos antigos do cache HTTP do navegador ao subir de versão; fallback para addAll em ambientes sem Request/cache.add.
function precacheAll(cache) {
  if (typeof Request === 'function' && typeof cache.add === 'function') {
    return Promise.all(
      ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })))
    );
  }
  return cache.addAll(ASSETS);
}

// Instalação atômica: só conclui se todos os assets forem cacheados no novo CACHE_NAME.
// O cache da versão anterior permanece intocado até a ativação explícita.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => precacheAll(cache))
  );
});

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data) return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSAO, cacheName: CACHE_NAME });
  }
});

// Ativação segura: remove apenas caches antigos do próprio Afinador (preserva outros apps do domínio).
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }
  if (!isCacheableRequest(req, url)) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (isCacheableResponse(res)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => {
          if (req.mode === 'navigate') {
            return caches.match('./index.html', { ignoreSearch: true }).then(
              (fallback) => fallback || makeOfflineErrorResponse()
            );
          }
          return makeOfflineErrorResponse();
        });
    })
  );
});
