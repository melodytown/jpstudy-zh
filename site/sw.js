// jpstudy 离线缓存（Service Worker）
//
// 只在 https（托管环境）注册，见 index.html；localhost 开发与桌面版 127.0.0.1 不装 SW。
//
// 策略：
//   Pages 带内容指纹的 JS/CSS、基础表   cache-first —— 文件变化时 URL 一起更新
//   HTML、未带版本的数据（含单课）       network-first —— 离线回退缓存
//   其余脚本、样式、图标和 manifest      stale-while-revalidate
//   media/*（音频）                  cache-first            —— 文件名按句唯一，缓存后不再请求
//   Google Fonts                     stale-while-revalidate —— 离线自动回退系统字体（站点本来就有兜底）
//
// 注意：不缓存 site/data 之外的任何动态内容；学习进度在 IndexedDB，与 SW 无关。
// 发布脚本注入带指纹的文件清单，直接运行源码时沿用下面的清单。
const RELEASE = null;
const SHELL = "jpstudy-shell-v38" + (RELEASE?.version ?? "");
const DATA = "jpstudy-data-v8";
const MEDIA = "jpstudy-media-v1";
const FONTS = "jpstudy-fonts-v1";
const CURRENT = [SHELL, DATA, MEDIA, FONTS];

const COMMON_FILES = [
  "./", // manifest 的 start_url，与 index.html 是两个不同的缓存键
  "index.html",
  "about.html",
  "manifest.json",
  "assets/icon-180.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
];
const SHELL_FILES = [
  "assets/app.css",
  "assets/app.js",
  "assets/chinese.js",
  "assets/components/audio-button.js",
  "assets/components/nav-rail.js",
  "assets/components/progress-backup.js",
  "assets/components/ruby.js",
  "assets/components/mio.js",
  "assets/components/mio-scene.js",
  "assets/domain/first-act.js",
  "assets/storage/journal.js",
  "assets/storage/market.js",
  "assets/domain/market.js",
  "assets/components/market.js",
  "assets/components/tea-street.js",
  "assets/storage/rail.js",
  "assets/domain/rail.js",
  "assets/components/rail.js",
  "assets/components/rail-art.js",
  "assets/components/travel-ui.js",
  "assets/components/coast.js",
  "assets/aoba.js",
  "assets/components/aoba-art.js",
  "assets/components/summer-art.js",
  "assets/components/summer-lesson.js",
  "assets/components/outing-art.js",
  "assets/components/outing-lesson.js",
  "assets/components/north-lesson.js",
  "assets/components/north-art.js",
  "assets/domain/north.js",
  "assets/domain/detour.js",
  "assets/components/detour-lesson.js",
  "assets/components/detour-art.js",
  "assets/components/picture-kit.js",
  "assets/domain/exhibit.js",
  "assets/domain/tea.js",
  "assets/components/tea-art.js",
  "assets/components/tea-sounds.js",
  "assets/components/tea-finale.js",
  "assets/domain/radio.js",
  "assets/domain/broadcast.js",
  "assets/components/radio-art.js",
  "assets/components/radio-lesson.js",
  "assets/components/exhibit-art.js",
  "assets/components/exhibit-lesson.js",
  "assets/components/aoba-lesson.js",
  "assets/domain/aoba.js",
  "assets/storage/aoba.js",
  "assets/components/coast-art.js",
  "assets/components/trip-album.js",
  "assets/domain/coast.js",
  "assets/components/menu-art.js",
  "assets/core/date.js",
  "assets/core/dom.js",
  "assets/core/resources.js",
  "assets/core/router.js",
  "assets/core/runtime.js",
  "assets/domain/checkin.js",
  "assets/domain/curriculum.js",
  "assets/domain/dictionary.js",
  "assets/domain/exercise.js",
  "assets/domain/search.js",
  "assets/domain/scenes.js",
  "assets/domain/progress.js",
  "assets/domain/review/cards.js",
  "assets/domain/review/queue.js",
  "assets/domain/review/scheduler.js",
  "assets/services/audio.js",
  "assets/services/tts.js",
  "assets/storage/backup.js",
  "assets/storage/database.js",
  "assets/storage/preferences.js",
  "assets/storage/snapshot.js",
  "assets/lib.js",
  "assets/srs.js",
  "assets/pronounce.js",
  "assets/fav.js",
  "assets/about.js",
  "assets/challenge.js",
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
  "vendor/ts-fsrs.js",
];
const DATA_FILES = [
  "data/index.json",
  "data/curriculum-stages.json",
  "data/challenges.json",
  "data/words-lite.json",
  "data/grammar.json",
  "data/phrases.json",
  "data/kana.json",
  "data/listening.json",
  "data/tts-audio.json",
];

// 保留完整离线清单，限制安装时的并发，避免和正在打开的课程抢带宽。
async function precache(name, files) {
  const cache = await caches.open(name);
  const queue = files.values();
  async function download() {
    for (const file of queue) {
      try {
        const request = new Request(file, { priority: "low" });
        if (file.includes("?v=")) await versionedData(request, cache);
        else if (file.startsWith("assets/build/")) await cache.add(request);
        else await cache.add(new Request(request, { cache: "reload" }));
      } catch { /* 单个资源失败不影响其他文件 */ }
    }
  }
  await Promise.all(Array.from({ length: name === DATA ? 1 : 2 }, download));
}

self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([
    precache(SHELL, COMMON_FILES.concat(RELEASE?.assets ?? SHELL_FILES)),
    precache(DATA, RELEASE?.data ?? DATA_FILES),
  ]));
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

// 每张表只占一个缓存键。Response.url 保留下载时的指纹，旧版只在断网时回退。
async function versionedData(request, cache) {
  const key = new URL(request.url);
  key.search = "";
  const hit = await cache.match(key);
  if (hit?.url === request.url) return hit;
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(key, res.clone()).catch(() => {});
    return res;
  } catch {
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
    e.respondWith(url.searchParams.has("v")
      ? caches.open(DATA).then(cache => versionedData(req, cache))
      : networkFirst(req, DATA));
  } else if (sameOrigin && url.pathname.includes("/assets/build/")) {
    e.respondWith(cacheFirst(req, SHELL));
  } else if (sameOrigin && url.pathname.includes("/media/")) {
    e.respondWith(cacheFirst(req, MEDIA));
  } else if (sameOrigin && (url.pathname.includes("/assets/") || url.pathname.includes("/vendor/") || url.pathname.endsWith("/manifest.json"))) {
    e.respondWith(swr(req, SHELL));
  } else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(swr(req, FONTS));
  }
  // 其余请求（跨域杂项等）不拦截
});
