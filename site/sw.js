/* ================= 奶蛙壁纸 · 产品站 Service Worker（离线壳 nw-site-v1.4.6） =================
 * 目标：弱网/离线时首页、下载页与已看过的壁纸仍能打开；不缓存跨域请求与 POST。
 * 策略：
 *   - 安装期预缓存：三个页面 + 核心 CSS / JS / 字体样式 / 清单 / 图标（不预缓存大图与字体）
 *   - 导航请求（HTML）：网络优先 → 同路径缓存（忽略查询串）→ 404.html
 *   - 同源静态资源：stale-while-revalidate（先返回缓存，后台更新）
 *   - 图片：运行时缓存（上限 80，超出淘汰最旧）
 *   - 版本常量变化时清掉旧缓存；skipWaiting + clients.claim 立即接管
 */
const VERSION = 'nw-site-v1.4.6';
const SHELL_CACHE = VERSION + '-shell';
const RUNTIME_CACHE = VERSION + '-runtime';
const MAX_RUNTIME = 80;

const SHELL = [
  './', './index.html', './download.html', './404.html',
  './assets/css/site.css', './assets/js/site.js', './assets/js/stars.js',
  './assets/vendor/glightbox/glightbox.min.css', './assets/vendor/glightbox/glightbox.min.js',
  './assets/vendor/lenis/lenis.css', './assets/vendor/lenis/lenis.min.js',
  './assets/wallpapers.json', './assets/mf-logo.webp', './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf(VERSION + '-') !== 0).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function isCacheable(res) {
  return !!res && res.ok && (res.type === 'basic' || res.type === 'default');
}

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length <= max) return;
  await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}

async function networkFirst(req, fallbackUrl) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(req);
    if (isCacheable(res)) {
      const put = new URL(req.url).search ? Promise.resolve() : cache.put(req, res.clone());
      put.catch(() => {});
    }
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (fallbackUrl) {
      const fb = await cache.match(fallbackUrl);
      if (fb) return fb;
    }
    throw e;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  const network = fetch(req).then((res) => {
    if (isCacheable(res)) cache.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  if (hit) return hit;
  const res = await network;
  if (res) return res;
  return new Response('', { status: 504, statusText: 'offline' });
}

async function imageCacheFirst(req) {
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (isCacheable(res)) {
    cache.put(req, res.clone()).then(() => trimCache(RUNTIME_CACHE, MAX_RUNTIME)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, './404.html'));
    return;
  }
  if (url.pathname.endsWith('/sw.js')) return;
  if (/\.(?:webp|png|jpe?g|gif|ico|svg)$/i.test(url.pathname)) {
    event.respondWith(imageCacheFirst(req).catch(async () => (await caches.match(req)) || Response.error()));
    return;
  }
  if (/\.(?:css|js|json|woff2?|webmanifest)$/i.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  event.respondWith(fetch(req).catch(async () => (await caches.match(req)) || Response.error()));
});
