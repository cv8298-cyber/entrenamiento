// Guarda la página para abrirla sin internet. Sólo sirve estos archivos.
const V = 'entrenamiento-636b61c4cb45', A = ["./", "index.html", "estilo.css", "figuras.js", "reglas.js", "app.js", "manifest.webmanifest", "icono-180.png", "icono-192.png", "icono-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(A.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('entrenamiento-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
