const CACHE_NAME = "notevault-v1";
const ASSETS = ["/", "/index.html", "/styles.css", "/script.js", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  // Always fetch live data from Supabase; fallback to cache for static UI files
  if (event.request.url.includes("supabase.co")) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
