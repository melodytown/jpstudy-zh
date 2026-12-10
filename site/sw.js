// jpstudy 离线缓存（Service Worker）
//
// 只在 https（托管环境）注册，见 index.html；localhost 开发与桌面版 127.0.0.1 不装 SW。
//
// 策略：
//   壳（HTML/JS/CSS/图标/manifest）  stale-while-revalidate —— 离线可用，联网时静默更新
//   data/*.json（含 data/units/）    network-first          —— 内容更新立即生效，离线回退缓存
//   media/*（音频）                  cache-first            —— 文件名按句唯一，缓存后不再请求
//   Google Fonts                     stale-while-revalidate —— 离线自动回退系统字体（站点本来就有兜底）
//
// 注意：不缓存 site/data 之外的任何动态内容；学习进度在 IndexedDB，与 SW 无关。
const SHELL = "jpstudy-shell-v5"; // v5：慢速标注 0.6× 对齐实际倍速（v4：词表朗读列双轨；v3：窄屏收尾；v2：词汇表/语法行堆叠）
const DATA = "jpstudy-data-v1";
const MEDIA = "jpstudy-media-v1";
const FONTS = "jpstudy-fonts-v1";
const CURRENT = [SHELL, DATA, MEDIA, FONTS];

const SHELL_FILES = [
  "index.html",
  "about.html",
  "manifest.json",
  "assets/app.css",
  "assets/app.js",
  "assets/lib.js",
  "assets/srs.js",
  "assets/pronounce.js",
  "assets/fav.js",
  "assets/about.js",
  "assets/exercises.js",
  "assets/favorites.js",
  "assets/grammar.js",
  "assets/home.js",
  "assets/kana.js",
  "assets/listening.js",
  "assets/phrases.js",
  "assets/reading.js",
  "assets/review.js",
  "assets/search.js",
  "assets/settings.js",
  "assets/unit.js",
  "assets/units.js",
  "assets/icon-180.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "vendor/ts-fsrs.js",
  "data/index.json",
  "data/words-lite.json",
  "data/grammar.json",
  "data/phrases.json",
  "data/kana.json",
  "data/listening.json",
];

// 预缓存壳：单个文件失败不阻断安装（宁可少缓存，不要装不上）
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) =>
      Promise.allSettled(SHELL_FILES.map((f) => c.add(new Request(f, { cache: "reload" }))))
    )
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("jpstudy-") && !CURRENT.includes(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

async function swr(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: true });
  const net = fetch(request).then((res) => {
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  return hit || (await net) || Response.error();
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    return hit || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // SPA 导航（#/路由）永远落在 index.html：联网走网络保证更新，离线回退缓存
  if (req.mode === "navigate") {
    e.respondWith(networkFirst(req, SHELL));
    return;
  }

  if (sameOrigin && url.pathname.includes("/data/")) {
    e.respondWith(networkFirst(req, DATA));
  } else if (sameOrigin && url.pathname.includes("/media/")) {
    e.respondWith(cacheFirst(req, MEDIA));
  } else if (sameOrigin && (url.pathname.includes("/assets/") || url.pathname.includes("/vendor/") || url.pathname.endsWith("/manifest.json"))) {
    e.respondWith(swr(req, SHELL));
  } else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(swr(req, FONTS));
  }
  // 其余请求（跨域杂项等）不拦截
});
