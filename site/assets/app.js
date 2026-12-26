// SPA 路由壳：hash 路由 + 共用侧栏/tabbar 外壳
// 结构对齐参考站 js/app.js 的路由模式（ROUTES 正则表 + 视图容器 + 导航高亮 + 到期徽标）
import { $, $$ } from "./core/dom.js";
import { createRouter } from "./core/router.js";
import { mountRuntimeNotice } from "./core/runtime.js";
import { cardSummary } from "./domain/review/cards.js";
import { reviewCount } from "./domain/review/queue.js";
import { stopPlayback } from "./services/audio.js";
import { initSpeech } from "./services/tts.js";
import { initPronounce } from "./pronounce.js";

const ROUTES = [
  { re: /^#\/aoba(?:\/(home|summer|outing|north|detour|exhibit))?$/, nav: "units", title: m => "青叶町 · " + ({ summer: "夏夜茶会", outing: "夏日远足", north: "北海道之约", detour: "临时改道", exhibit: "青叶町摄影展", home: "我的公寓" }[m[1]] ?? "街区地图"), load: () => import("./aoba.js"), args: m => ({ id: m[1] }) },
  { re: /^#\/$/, nav: "home", title: "日本語 · 课程", load: () => import("./home.js") },
  { re: /^#\/units(?:\/(exam|c\d{2}))?$/, nav: "units", title: "日本語 · 课程地图", load: () => import("./units.js"), args: m => ({ id: m[1] }) },
  { re: /^#\/unit\/(u\d+)$/, nav: "units", title: (m) => `日本語 · ${m[1]}`, load: () => import("./unit.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/challenge\/(c\d{2})$/, nav: "units", title: (m) => `日本語 · 御朱印挑战 ${m[1]}`, load: () => import("./challenge.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/review$/, nav: "review", title: "日本語 · 复习", load: () => import("./review.js") },
  { re: /^#\/kana$/, nav: "", title: "日本語 · 五十音", load: () => import("./kana.js") },
  { re: /^#\/about$/, nav: "", title: "日本語 · 关于", load: () => import("./about.js") },
  { re: /^#\/favorites$/, nav: "favorites", title: "日本語 · 收藏", load: () => import("./favorites.js") },
  { re: /^#\/grammar$/, nav: "grammar", title: "日本語 · 语法手册", load: () => import("./grammar.js") },
  { re: /^#\/grammar\/([\w-]+)$/, nav: "grammar", title: "日本語 · 语法手册", load: () => import("./grammar.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/phrases$/, nav: "phrases", title: "日本語 · 短语手册", load: () => import("./phrases.js") },
  { re: /^#\/listening$/, nav: "listening", title: "日本語 · 听力库", load: () => import("./listening.js") },
  { re: /^#\/reading(?:\/(c\d{2}))?$/, nav: "reading", title: "日本語 · 阅读库", load: () => import("./reading.js"), args: m => ({ id: m[1] }) },
  { re: /^#\/search$/, nav: "search", title: "日本語 · 检索", load: () => import("./search.js") },
  { re: /^#\/settings$/, nav: "settings", title: "日本語 · 设置", load: () => import("./settings.js") },
];

function highlightNav(key) {
  for (const a of $$("#nav a, #tabbar a")) {
    a.classList.toggle("on", !!key && a.dataset.route === key);
  }
}

// 待复习徽标：与复习页「剩余」同口径——到期卡 + 本轮新卡额度；复习中传入实时剩余数
let badgeRequest = 0;
async function updateDue(explicit = undefined, summary = undefined) {
  const request = ++badgeRequest;
  try {
    let n = explicit;
    if (n == null) {
      const { stats: st } = await (summary ?? cardSummary());
      if (request !== badgeRequest) return;
      n = reviewCount(st);
    }
    for (const id of ["nav-due", "tab-due"]) {
      const badge = document.getElementById(id);
      if (!badge) continue;
      badge.hidden = !n;
      badge.textContent = n || "";
    }
  } catch {}
}

// 移动端「更多」抽屉
const sheet = $("#more-sheet");
$$("#tabbar a[data-more]").forEach((a) =>
  a.addEventListener("click", (e) => { e.preventDefault(); sheet?.classList.toggle("open"); }));
sheet?.addEventListener("click", (e) => {
  if (e.target.tagName === "A" || e.target === sheet) sheet.classList.remove("open");
});

initSpeech();
mountRuntimeNotice();
const navigate = createRouter({
  main: $("#main"), routes: ROUTES, highlightNav, updateDue,
  onNavigate(signal, route) {
    signal.addEventListener("abort", stopPlayback, { once: true });
    initPronounce(signal);
    const summary = cardSummary(route?.nav === "review");
    updateDue(undefined, summary);
    return { summary };
  },
});
window.addEventListener("hashchange", navigate);
navigate();
