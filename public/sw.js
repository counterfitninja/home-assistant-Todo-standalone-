const CACHE_NAME = "todo-shell-v1";
const SHELL = ["/", "/offline.html", "/manifest.webmanifest", "/icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isShellRequest =
    url.origin === self.location.origin &&
    !event.request.headers.has("authorization") &&
    (url.pathname === "/" ||
      url.pathname === "/offline.html" ||
      url.pathname === "/manifest.webmanifest" ||
      url.pathname === "/icons/icon.svg" ||
      url.pathname.startsWith("/assets/"));
  if (!isShellRequest) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      }).catch(() => caches.match("/offline.html"));
    })
  );
});
