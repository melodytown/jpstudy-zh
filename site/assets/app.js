// SPA 路由壳：hash 路由 + 双层分组居中滑轨导航外壳
// 结构对齐参考站 js/app.js 的路由模式（ROUTES 正则表 + 视图容器 + 导航高亮 + 到期徽标）
import { $ } from "./core/dom.js";
import { createRouter } from "./core/router.js";
import { mountRuntimeNotice } from "./core/runtime.js";
import { initNavRail } from "./components/nav-rail.js";
import { cardSummary } from "./domain/review/cards.js";
import { reviewCount } from "./domain/review/queue.js";
import { ensureTtsAudio, stopPlayback } from "./services/audio.js";
import { initSpeech } from "./services/tts.js";
import { initPronounce } from "./pronounce.js";

const ROUTES = [
  { re: /^#\/aoba(?:\/(home|summer|outing|north|detour|exhibit|radio|tea))?$/, nav: "units", title: m => "青叶町 · " + ({ summer: "夏夜茶会", outing: "夏日远足", north: "北海道之约", detour: "临时改道", exhibit: "青叶町摄影展", radio: "青叶町电台", tea: "最后一声门响", home: "我的公寓" }[m[1]] ?? "街区地图"), load: () => import("./aoba.js"), args: m => ({ id: m[1] }) },
  { re: /^#\/$/, nav: "home", title: "日本語 · 课程", load: () => import("./home.js") },
  { re: /^#\/units(?:\/(exam|c\d{2}))?$/, nav: "units", title: "日本語 · 课程地图", load: () => import("./units.js"), args: m => ({ id: m[1] }) },
  { re: /^#\/unit\/(u\d+)(?:\/([\w-]+))?$/, nav: "units", title: m => "日本語 · " + m[1], load: () => import("./unit.js"), args: m => ({ id: m[1], target: m[2] }) },
  { re: /^#\/challenge\/(c\d{2})$/, nav: "units", title: (m) => `日本語 · 御朱印挑战 ${m[1]}`, load: () => import("./challenge.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/review$/, nav: "review", title: "日本語 · 复习", load: () => import("./review.js") },
  { re: /^#\/kana$/, nav: "kana", title: "日本語 · 五十音", load: () => import("./kana.js") },
  { re: /^#\/about$/, nav: "about", title: "日本語 · 关于", load: () => import("./about.js") },
  { re: /^#\/favorites$/, nav: "favorites", title: "日本語 · 收藏", load: () => import("./favorites.js") },
  { re: /^#\/grammar$/, nav: "grammar", title: "日本語 · 语法手册", load: () => import("./grammar.js") },
  { re: /^#\/grammar\/([\w-]+)$/, nav: "grammar", title: "日本語 · 语法手册", load: () => import("./grammar.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/phrases$/, nav: "phrases", title: "日本語 · 短语手册", load: () => import("./phrases.js") },
  { re: /^#\/listening$/, nav: "listening", title: "日本語 · 听力库", load: () => import("./listening.js") },
  { re: /^#\/reading(?:\/(c\d{2}))?$/, nav: "reading", title: "日本語 · 阅读库", load: () => import("./reading.js"), args: m => ({ id: m[1] }) },
  { re: /^#\/search$/, nav: "search", title: "日本語 · 检索", load: () => import("./search.js") },
  { re: /^#\/settings$/, nav: "settings", title: "日本語 · 设置", load: () => import("./settings.js") },
];

const navRail = initNavRail();

function highlightNav(key) {
  navRail.highlight(key);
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
    for (const id of ["nav-due", "tab-due", "summon-due"]) {
      const badge = document.getElementById(id);
      if (!badge) continue;
      badge.hidden = !n;
      badge.textContent = n || "";
    }
    navRail.syncLayout();
  } catch {}
}

initSpeech();
ensureTtsAudio();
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
