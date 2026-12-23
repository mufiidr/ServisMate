// Service worker ServisMate: app shell offline sederhana (design keputusan 9).
const CACHE = "servismate-v4";
const ASET = ["/offline", "/ikon/logo-servismate.png", "/manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASET)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  // Navigasi: jaringan dulu, halaman offline bila gagal. Data pengguna tidak di-cache.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline")));
    return;
  }
  const url = new URL(req.url);
  // Nama berkas ikon tetap walau gambarnya diganti: jaringan dulu, salinan hanya saat offline.
  if (url.origin === location.origin && url.pathname.startsWith("/ikon/")) {
    e.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }
  if (url.origin === location.origin && url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const salinan = res.clone();
            caches.open(CACHE).then((c) => c.put(req, salinan));
            return res;
          }),
      ),
    );
  }
});
