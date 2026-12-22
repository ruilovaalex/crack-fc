// Guardado del juego en el navegador: la segunda vez abre casi al instante, y siempre con archivos de UNA sola versión.
// La página (index.html) descarga la versión nueva completa, comprueba cada archivo y recién ahí la activa.
const META = 'crackfc-meta', KEY = new URL('__activa', self.registration.scope).href; let act;
const active = async () => { if (act === undefined) { const r = await (await caches.open(META)).match(KEY); act = r ? await r.text() : ''; } return act; };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data === 'activa') act = undefined; });
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope) || q.headers.has('range')) return;
  if (q.mode === 'navigate' || /(\/|index\.html|files\.json|sw\.js)$/.test(u.pathname)) { // siempre lo más nuevo; sin internet, lo guardado
    e.respondWith((async () => { const c = await caches.open(META), k = u.origin + u.pathname; try { const r = await fetch(q.mode === 'navigate' ? u.href : q, { cache: 'no-cache' }); if (r.ok) c.put(k, r.clone()); return r; } catch (err) { const h = await c.match(k); if (h) return h; throw err; } })());
    return;
  }
  if (q.cache === 'no-cache' || q.cache === 'reload') return; // descarga de una versión nueva
  e.respondWith((async () => { const v = await active(); if (v) { const h = await (await caches.open('crackfc-' + v)).match(u.origin + u.pathname); if (h) return h; } return fetch(q); })());
});
