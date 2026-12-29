const CACHE_NAME = "jobsaathi-shell-v2";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(["/", "/manifest.webmanifest", "/favicon.png?v=6"]).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Never cache live API calls or APK download
  if (url.pathname.startsWith("/api/") || url.pathname.endsWith(".apk")) return;

  // Cache-first for hashed Vite assets (/assets/*) -> instant 0ms startup
  if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first with 2.5s timeout for HTML navigation so slow networks don't blank-screen
  event.respondWith(
    Promise.race([
      fetch(request).then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return res;
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 2500))
    ]).catch(() => caches.match(request).then((cached) => cached || caches.match("/")))
  );
});
