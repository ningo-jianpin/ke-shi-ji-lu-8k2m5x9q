/* 课时记录 · 离线 Service Worker：首次在线打开后缓存整页，断网也能正常运行
   页面本身用"在线优先"：联网时总是取最新版，断网时读缓存。
   这样以后再换图标、改内容，手机打开一次就能更新，不会被旧缓存卡住。 */
const CACHE = 'keshi-v2';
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
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  if (url.origin === self.location.origin && isPage) {
    // 页面：在线优先，成功就更新缓存；断网读缓存
    e.respondWith(
      fetch(e.request)
        .then((net) => {
          const copy = net.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return net;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then((res) => res || caches.match('index.html')))
    );
    return;
  }
  if (url.origin === self.location.origin) {
    // 本站其他资源：缓存优先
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
