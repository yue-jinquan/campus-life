/* 我的大学 Campus Life — Service Worker */
/* 该文件同时被页面以 <script defer> 引用，仅用于发布时把 sw.js 打进应用目录；页面内不执行任何逻辑。 */
if (typeof window === 'undefined') {
const CACHE_VERSION = 'campus-life-shell-v3.1.0';
const CACHE_NAME = CACHE_VERSION;
const CORE_ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 单个资源失败不应让整个安装失败；核心页面会由 fetch 兜底缓存。
    await Promise.allSettled(CORE_ASSETS.map(url =>
      cache.add(new Request(url, { cache: 'reload' }))
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('campus-life-shell-') === 0 && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isCacheable(response) {
  return response && response.ok && response.type === 'basic';
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：缓存优先 + 后台刷新（stale-while-revalidate）。
  // 已安装的 PWA 冷启动可立刻命中缓存，不再等网络返回 296KB 的 HTML；
  // 新版本在后台静默写入缓存，下次启动即为最新。
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const direct = await cache.match(req);
      const entry = direct || await cache.match(new URL('./index.html', self.location.href).href);

      const revalidate = (async () => {
        try {
          const fresh = await fetch(req, { cache: 'no-store' });
          if (isCacheable(fresh)) await cache.put(req, fresh.clone());
          return fresh;
        } catch (e) { return null; }
      })();

      if (entry) return entry;

      const fresh = await revalidate;
      if (fresh) return fresh;

      const entries = await cache.keys();
      const html = entries.find(k => k.url.endsWith('.html') || k.url.endsWith('/'));
      if (html) return cache.match(html);
      return new Response('离线缓存尚未就绪，请联网打开一次应用。', { status: 503, headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
    })());
    return;
  }

  // 静态资源：缓存优先，未命中再请求并写入缓存。
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (isCacheable(res)) await cache.put(req, res.clone());
      return res;
    } catch (e) {
      return new Response('', { status: 504 });
    }
  })());
});
}
