// 겜계부 오프라인 지원. 주소(https)로 열었을 때만 등록됩니다. HTML 파일을 직접 열 때는 쓰이지 않습니다.
// 화면 파일을 바꾸면 VERSION을 올려 예전 캐시를 지웁니다.
const VERSION = 'gyegyebu-v3';
const SHELL = ['./겜계부.html', './manifest.webmanifest', './pwa/icon-192.png', './pwa/icon-512.png', './pwa/icon-maskable-512.png', './pwa/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// 정기 결제 알림을 누르면 열려 있는 겜계부 창으로 가거나 새로 엽니다.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || './겜계부.html#spending/subscriptions';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const open = windows.find((client) => client.url.split('#')[0] === url.split('#')[0]);
    return open ? open.navigate(url).then((client) => (client || open).focus()) : self.clients.openWindow(url);
  }));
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
