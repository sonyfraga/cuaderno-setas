// Guarda la app en el móvil para que abra sin cobertura. Los mapas y datos van siempre por internet.
importScripts("js/prevision.js");
const V = "setas-v88";
const SHELL = ["./","index.html","css/app.css","css/tema-bosque.css","icons/bosque.jpg","icons/bosque-fondo.jpg","js/app.js","js/videos.js","js/furgo.js","js/prevision.js","js/capas.js","js/extras.js","js/guia.js","js/reconoce.js","js/buscar.js","js/mejoras.js","js/rutas.js","js/tiempo.js","js/atras.js","js/companeros.js","js/alarma.js","js/subgrupos.js","vendor/leaflet-heat/leaflet-heat.js","js/config.js","manifest.webmanifest",
  "vendor/leaflet/leaflet.js","vendor/leaflet/leaflet.css","vendor/supabase/supabase.js",
  "icons/icon-192.png","icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== "tiles" && k !== "avisos" && k !== "fotos" && k !== "reco").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Fotos de referencia para preparar el reconocedor: solo se usan una vez, no se guardan
  if (u.searchParams.has("reco")) return;
  // Fotos de la guía (iNaturalist): se guardan en el móvil para verlas sin cobertura
  if (/(^|\.)inaturalist\.org$|inaturalist-open-data\.s3\.amazonaws\.com$/.test(u.hostname) && /\.(jpe?g|png)$/i.test(u.pathname)) {
    e.respondWith(caches.open("fotos").then(c => c.match(e.request.url).then(r => r || fetch(e.request).then(x => { if (x.ok || x.type === "opaque") c.put(e.request.url, x.clone()); return x; }))));
    return;
  }
  // Trozos de mapa: si se descargaron para usar sin conexión, salen del móvil
  if (/(^|\.)ign\.es$|iepnb\.gob\.es$|tile\.openstreetmap\.org$|tile\.opentopomap\.org$|elevation-tiles-prod|s3\.amazonaws\.com$|arcgisonline\.com$/.test(u.hostname)) {
    e.respondWith(caches.open("tiles").then(c => c.match(e.request.url)).then(r => r || fetch(e.request)));
    return;
  }
  if (u.origin !== location.origin) return;
  // Reconocedor de setas (modelo y motor, ~23 MB): se guarda una vez y sale del móvil
  if (/\/(modelo|vendor\/ort)\//.test(u.pathname)) {
    e.respondWith(caches.open("reco").then(c => c.match(e.request.url).then(r => r || fetch(e.request).then(x => { if (x.ok) c.put(e.request.url, x.clone()); return x; }))));
    return;
  }
  // Red primero (para recibir mejoras), copia guardada si no hay cobertura
  // "no-cache": pregunta siempre al servidor si hay versión nueva (si no la hay, no descarga nada)
  e.respondWith(fetch(e.request.url, {cache: "no-cache", credentials: "same-origin"}).then(r => { if (!r.ok) return r; const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
});

// Avisos de lluvia y de buen momento, aunque la app esté cerrada (Android decide cuándo)
self.addEventListener("periodicsync", e => {
  if (e.tag === "setas-avisos") e.waitUntil(PREV.comprobarAvisos((t, b, tag) => self.registration.showNotification(t, {body: b, tag, icon: "icons/icon-192.png", badge: "icons/icon-192.png"})).catch(() => {}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: "window"}).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./")));
});
