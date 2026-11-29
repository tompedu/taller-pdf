/* Taller PDF · service worker: guarda la app en el dispositivo para que abra rápido y funcione sin conexión.
   Los documentos del usuario nunca se envían ni se guardan aquí (salvo, un instante, el archivo que se
   comparte con la app desde otra aplicación de Android, que se entrega a la página y se borra). */
const VERSION = '__VERSION__';
const CACHE = 'taller-pdf-' + VERSION;
const ASSETS = __ASSETS__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('taller-pdf-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const SCOPE = new URL('./', self.location).pathname;
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  // Android: «Compartir» un PDF o una foto con Taller PDF
  if (r.method === 'POST' && u.pathname === SCOPE + 'compartir') {
    e.respondWith((async () => {
      try {
        const fd = await r.formData(), c = await caches.open('taller-compartido');
        for (const k of await c.keys()) await c.delete(k);
        let i = 0;
        for (const f of fd.getAll('files')) {
          if (!f || typeof f === 'string') continue;
          await c.put(SCOPE + '__compartido/' + (i++), new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Nombre': encodeURIComponent(f.name || 'documento') } }));
        }
      } catch (err) {}
      return Response.redirect(SCOPE + '?compartido=1', 303);
    })());
    return;
  }
  if (r.method !== 'GET') return;
  // páginas: primero la red (siempre la última versión); sin conexión, la copia guardada
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
        const res = await fetch(r, { signal: ctl.signal }); clearTimeout(t); return res;
      } catch (err) {
        return (await caches.match('./', { cacheName: CACHE })) || (await caches.match(r, { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }
  // archivos de la app: copia guardada (las URL llevan versión) y, si no está, la red
  e.respondWith((async () => {
    const hit = await caches.match(r, { cacheName: CACHE });
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.type === 'basic' && !u.pathname.startsWith(SCOPE + '__compartido')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  })());
});
