// ADM MUNDO APP — service worker próprio do painel (scope /adm/).
// Separado do app principal: o painel instala como aplicativo próprio,
// sem depender do MUNDO APP já instalado.
const CACHE = "adm-mundo-app-v62";
const SHELL = ["/adm/", "/app.js?v=62", "/logo-mundo-app.png?v=4",
  "/adm/icon-192.png", "/adm/icon-512.png", "/favicon.svg"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) =>
    Promise.all(ks.filter((k) => k.startsWith("adm-mundo-app-") && k !== CACHE)
      .map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/img/") ||
      url.pathname.startsWith("/vid/") || url.pathname.startsWith("/proof/")) return;
  const versionedStatic = url.searchParams.has("v") ||
    url.pathname === "/adm/icon-192.png" || url.pathname === "/adm/icon-512.png" ||
    url.pathname === "/favicon.svg";
  if (versionedStatic) {
    e.respondWith(caches.match(e.request).then((hit) => hit ||
      fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return r;
      })));
    return;
  }
  // Painel sempre atualizado: rede primeiro, cache só como reserva offline.
  e.respondWith(
    fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then((m) => m || caches.match("/adm/")))
  );
});
