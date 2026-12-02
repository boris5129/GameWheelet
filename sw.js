// 겜계부 오프라인 지원. 주소(https)로 열었을 때만 등록됩니다. HTML 파일을 직접 열 때는 쓰이지 않습니다.
// 화면 파일을 바꾸면 VERSION을 올려 예전 캐시를 지웁니다.
const VERSION = 'gyegyebu-v1';
const SHELL = ['./겜계부.html', './manifest.webmanifest', './pwa/icon-192.png', './pwa/icon-512.png', './pwa/icon-maskable-512.png', './pwa/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // 인터넷이 되면 최신 화면을 받고, 안 되면 저장해 둔 화면을 씁니다.
  event.respondWith(fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(VERSION).then((cache) => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request, { ignoreSearch: true })
    .then((hit) => hit || (request.mode === 'navigate' ? caches.match('./겜계부.html') : Response.error()))));
});
