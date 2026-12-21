/* 나의 일본어 첫걸음 오프라인 캐시 — 온라인이면 새 화면, 끊기면 마지막 화면과 발음 재생 */
const CACHE = "japanese-first-step-v1";

const CORE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
];
const AUDIO = Array.from({ length: 50 }, (_, i) => "./audio/p" + (i + 1) + ".mp3");
const ASSETS = CORE.concat(AUDIO);

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 발음 MP3 는 캐시 우선 — 한 번 받아 두면 오프라인에서도 바로 재생
  if (url.pathname.indexOf("/audio/") !== -1) {
    const key = new Request(url.origin + url.pathname);
    e.respondWith(
      caches.match(key).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  // 화면·매니페스트·아이콘은 네트워크 우선, 실패하면 캐시로 폴백
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          if (req.mode === "navigate") return caches.match("./index.html");
          return undefined;
        })
      )
  );
});
