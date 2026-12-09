// 오프라인 캐시: 앱 파일은 먼저 네트워크(새 버전), 안 되면 캐시. 지도 타일은 캐시 우선.
const V = "nzt-v17", APP = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => {
  // index.html 이 가리키는 빌드 파일(이름에 해시가 붙는다)도 함께 받아 둔다
  e.waitUntil(caches.open(V).then(async (c) => {
    await c.addAll(APP);
    const html = await (await fetch("index.html", { cache: "no-store" })).text();
    const assets = [...html.matchAll(/(?:src|href)="(\.?\/?assets\/[^"]+)"/g)].map((m) => m[1]);
    await c.addAll(assets);
  }).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("nzt-") && k !== V && k !== "nzt-tiles" && k !== "nzt-guide").map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname.endsWith("tile.openstreetmap.org")) {
    e.respondWith(caches.open("nzt-tiles").then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.origin !== location.origin) return;   // 날씨·환율은 그대로 네트워크로
  if (u.pathname.includes("/guide/")) {       // 해설 사진: 한 번 받으면 계속 쓴다
    e.respondWith(caches.open("nzt-guide").then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.pathname.includes("/assets/")) {      // 해시가 붙은 파일은 바뀌지 않으므로 캐시 우선
    e.respondWith(caches.match(e.request).then((h) => h || fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); } return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow("./#move")))); });
