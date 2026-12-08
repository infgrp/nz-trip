// 오프라인 캐시: 앱 파일은 먼저 네트워크(새 버전), 안 되면 캐시. 지도 타일·라이브러리는 캐시 우선.
const V = "nzt-v8", APP = ["./", "index.html", "app.js", "data.js", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(APP)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("nzt-") && k !== V && k !== "nzt-tiles").map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.hostname.includes("open-meteo")) return;
  if (u.hostname.endsWith("tile.openstreetmap.org")) {
    e.respondWith(caches.open("nzt-tiles").then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.hostname === "unpkg.com" || u.hostname === "cdn.jsdelivr.net") {   // 라이브러리·글꼴: 캐시 우선, 처음 받은 것은 저장
    e.respondWith(caches.match(e.request).then((h) => h || fetch(e.request).then((r) => { if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); } return r; })));
    return; }
  if (u.origin === location.origin) e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow("./#move")))); });
