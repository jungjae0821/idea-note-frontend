const scope = new URL(self.registration.scope);
const CACHE_PREFIX = `idea-note-shell:${scope.pathname}:`;
const CACHE = `${CACHE_PREFIX}v2`;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(CACHE_PREFIX) && name !== CACHE)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(scope.pathname) ||
    url.pathname.startsWith(new URL("api/", scope).pathname) ||
    /signin|signout|callback/.test(url.pathname)
  )
    return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res.ok && new URL(res.url).pathname === scope.pathname) {
            const c = await caches.open(CACHE);
            await c.put(scope.href, res.clone());
          }
          return res;
        })
        .catch(
          async () =>
            (await (await caches.open(CACHE)).match(scope.href)) ||
            new Response(
              "오프라인 조회를 준비하려면 인터넷에 연결한 뒤 앱을 한 번 열어주세요.",
              {
                status: 503,
                headers: { "Content-Type": "text/plain; charset=utf-8" },
              },
            ),
        ),
    );
  } else if (/\.(js|css|woff2?|svg)$/.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res.ok) {
            const c = await caches.open(CACHE);
            await c.put(req, res.clone());
          }
          return res;
        })
        .catch(
          async () =>
          (await (await caches.open(CACHE)).match(req)) || new Response("", { status: 503 }),
        ),
    );
  }
});
