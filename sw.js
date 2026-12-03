// Guarda la app en el móvil para que abra sin cobertura. Los mapas y datos van siempre por internet.
const V = "setas-v2";
const SHELL = ["./","index.html","css/app.css","js/app.js","js/config.js","manifest.webmanifest",
  "vendor/leaflet/leaflet.js","vendor/leaflet/leaflet.css","vendor/supabase/supabase.js",
  "icons/icon-192.png","icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Red primero (para recibir mejoras), copia guardada si no hay cobertura
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
});
