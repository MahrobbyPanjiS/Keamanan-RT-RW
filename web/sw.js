const CACHE_VERSION = "keamanan-rtrw-shell-v1";
const SHELL = ["./", "./index.html", "./login.html", "./css/tokens.css", "./css/base.css", "./css/layout.css", "./css/components.css", "./manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.pathname.includes("/api/") || url.pathname === "/ws" || url.pathname.includes("/storage/uploads/") || url.hostname !== self.location.hostname) return;
  if (request.destination === "document") {
    event.respondWith(fetch(request).catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html"))));
    return;
  }
  if (["style", "script", "image", "font"].includes(request.destination) || url.pathname.includes("/assets/icons/")) {
    event.respondWith(caches.match(request).then((cached) => {
      const update = fetch(request).then((response) => {
        if (response.ok) caches.open(CACHE_VERSION).then((cache) => cache.put(request, response.clone()));
        return response;
      }).catch(() => cached);
      return cached || update;
    }));
  }
});
