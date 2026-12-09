// Service worker: guarda o app no celular para abrir sem internet.
const VERSION = 'v1.11.1';
const CACHE = 'local-crime-' + VERSION;
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/schema.js', 'js/sync.js', 'js/geo.js', 'js/calc.js', 'js/croquis.js', 'js/conteudo/index.js', 'js/conteudo/dados.js', 'js/conteudo/parse.js', 'js/conteudo/fontes.js',
  'js/listas-padrao.js', 'js/diligencias.js', 'js/consulta.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // planilha e mapas: rede direta
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
