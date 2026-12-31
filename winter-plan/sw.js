/** 지호의 겨울방학 계획표 서비스 워커: 오프라인에서도 홈 화면 앱처럼 열립니다. */
const CACHE = 'jiho-winterplan-v4';
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './icon.svg',
  './fonts/Jua-Regular.subset.woff2',
  './fonts/Pretendard-Regular.subset.woff2',
  './fonts/Pretendard-Bold.subset.woff2',
  './fonts/Pretendard-ExtraBold.subset.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('jiho-winterplan-') && k !== CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// 인터넷이 되면 새 파일을 먼저 받고(항상 최신), 안 되면 캐시로 연다.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 다른 사이트 링크는 건드리지 않음

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const fb = await cache.match('./index.html');
        if (fb) return fb;
      }
      return new Response('오프라인 상태예요. 인터넷이 연결되면 다시 열어 주세요.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
