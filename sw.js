// Service worker: funciona offline e sempre busca a versão mais nova quando há internet.
const CACHE = "francais-v8";
const ASSETS = ["./","index.html","css/style.css","css/y2k.css","manifest.webmanifest","icon.svg",
  "js/core.js","js/player.js","js/builders.js","js/views.js","js/views2.js","js/views3.js","js/views4.js","js/views5.js","js/data/more.js","js/data/conj.js",
  "js/data/vocab.js","js/data/grammar.js","js/data/texts.js","js/data/texts2.js","js/data/oral.js","js/data/practice.js","js/data/writing.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});
