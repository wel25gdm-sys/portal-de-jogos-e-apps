// MUNDO APP — service worker.
// Rede primeiro (vitrine sempre atualizada); cache só como reserva offline.
// Push: visitante instalado só novidades públicas; criador logado só os próprios projetos (separação no servidor).
const CACHE = "mundo-app-v67";
const SHELL = ["/", "/app.js?v=67", "/logo-mundo-app.png?v=4", "/icon-192.png", "/icon-512.png", "/capa.png", "/favicon.svg", "/capas/raposa-aventureira.jpg?v=1", "/capas/coroa-de-ouro.jpg?v=1"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) =>
    Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/img/") || url.pathname.startsWith("/vid/") || url.pathname === "/adm" || url.pathname.startsWith("/adm/")) return; // painel tem SW próprio
  const sameOrigin = url.origin === self.location.origin;
  // Estático versionado (?v=) e capas locais: cache primeiro, abre na hora.
  // A versão nova troca o nome do cache e o HTML (no-cache) aponta para ela,
  // então nunca fica preso numa versão velha depois de atualizar.
  const versionedStatic = sameOrigin && (url.searchParams.has("v") ||
    url.pathname.startsWith("/capas/") || url.pathname === "/icon-192.png" ||
    url.pathname === "/icon-512.png" || url.pathname === "/favicon.svg");
  if (versionedStatic) {
    e.respondWith(caches.match(e.request).then((hit) => hit ||
      fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return r;
      })));
    return;
  }
  // HTML e resto: rede primeiro (vitrine sempre atualizada), cache é reserva.
  e.respondWith(
    fetch(e.request).then((r) => {
      if (sameOrigin) {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(e.request).then((m) => m || caches.match("/")))
  );
});
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) { data = {}; }
  const title = data.title || "MUNDO APP";
  const url = typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/";
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || "Tem novidade no MUNDO APP.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || "mundo-app",
    data: { url },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const path = (e.notification.data && e.notification.data.url) || "/";
  const target = new URL(path, self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const client of list) {
      if (new URL(client.url).origin === self.location.origin && "focus" in client) {
        if ("navigate" in client) client.navigate(target).catch(() => {});
        return client.focus();
      }
    }
    return clients.openWindow(target);
  }));
});
