/* 课时记录 · 离线 Service Worker：首次在线打开后缓存整页，断网也能正常运行 */
const CACHE = 'keshi-v1';
const CORE = ['./', 'index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === self.location.origin) {
    // 本站资源：缓存优先，离线直接读缓存
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then(
        (res) =>
          res ||
          fetch(e.request)
            .then((net) => {
              const copy = net.clone();
              caches.open(CACHE).then((c) => c.put(e.request, copy));
              return net;
            })
            .catch(() => caches.match('index.html'))
      )
    );
    return;
  }
  // 跨域资源（站酷快乐体字体）：在线优先并写入缓存，离线用缓存
  e.respondWith(
    fetch(e.request)
      .then((net) => {
        const copy = net.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return net;
      })
      .catch(() => caches.match(e.request))
  );
});
