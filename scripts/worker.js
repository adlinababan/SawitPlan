self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(KEY)
      .then((c) =>
        c.addAll(FILES.map((p) => new Request(p, { cache: "reload" }))),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("sawitplan-") && k !== KEY) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const path = e.request.mode === "navigate" ? "/" : url.pathname;
  if (!url.searchParams.has("check") && FILES.includes(path))
    e.respondWith(
      caches
        .open(KEY)
        .then(async (c) => (await c.match(path)) || fetch(e.request)),
    );
});
