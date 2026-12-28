// Service worker ServisMate: app shell offline sederhana (design keputusan 9).
// Naikkan versinya setiap kali halaman offline atau form di dalamnya berubah, supaya HP mengambil yang baru.
const CACHE = "servismate-v6";
const ASET = ["/ikon/logo-servismate.png", "/manifest.webmanifest"];

/** Halaman offline beserta JS dan CSS-nya, supaya kotak catat bisa dipakai tanpa internet. */
async function simpanHalamanOffline() {
  const cache = await caches.open(CACHE);
  // Tanpa cookie: identitas pengguna tidak boleh ikut tersimpan di HP.
  const res = await fetch("/offline", { credentials: "omit", cache: "reload" });
  if (!res.ok) throw new Error(`Halaman offline gagal diambil: ${res.status}`);
  const statis = new Set((await res.clone().text()).match(/\/_next\/static\/[^"'\\\s<>)]+/g));
  await cache.addAll([...ASET, ...statis]);
  await cache.put("/offline", res);
}

self.addEventListener("install", (e) => {
  e.waitUntil(simpanHalamanOffline().then(() => self.skipWaiting()));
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
