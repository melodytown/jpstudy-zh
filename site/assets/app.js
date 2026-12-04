// SPA 路由壳：hash 路由 + 共用侧栏/tabbar 外壳
// 结构对齐参考站 js/app.js 的路由模式（ROUTES 正则表 + 视图容器 + 导航高亮 + 到期徽标）
import { $, $$, el } from "./lib.js";
import { stats, NEW_PER_SESSION } from "./srs.js";
import "./pronounce.js"; // 发音弹窗：长按/右键取词（自初始化）

const ROUTES = [
  { re: /^#\/$/, nav: "home", title: "日本語 · 课程", load: () => import("./home.js") },
  { re: /^#\/units$/, nav: "units", title: "日本語 · 课程地图", load: () => import("./units.js") },
  { re: /^#\/unit\/(u\d+)$/, nav: "units", title: (m) => `日本語 · ${m[1]}`, load: () => import("./unit.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/review$/, nav: "review", title: "日本語 · 复习", load: () => import("./review.js") },
  { re: /^#\/kana$/, nav: "", title: "日本語 · 五十音", load: () => import("./kana.js") },
  { re: /^#\/about$/, nav: "", title: "日本語 · 关于", load: () => import("./about.js") },
  { re: /^#\/favorites$/, nav: "favorites", title: "日本語 · 收藏", load: () => import("./favorites.js") },
  { re: /^#\/grammar$/, nav: "grammar", title: "日本語 · 语法手册", load: () => import("./grammar.js") },
  { re: /^#\/grammar\/([\w-]+)$/, nav: "grammar", title: "日本語 · 语法手册", load: () => import("./grammar.js"), args: (m) => ({ id: m[1] }) },
  { re: /^#\/phrases$/, nav: "phrases", title: "日本語 · 短语手册", load: () => import("./phrases.js") },
  { re: /^#\/listening$/, nav: "listening", title: "日本語 · 听力库", load: () => import("./listening.js") },
  { re: /^#\/reading$/, nav: "reading", title: "日本語 · 阅读库", load: () => import("./reading.js") },
  { re: /^#\/search$/, nav: "search", title: "日本語 · 检索", load: () => import("./search.js") },
  { re: /^#\/settings$/, nav: "settings", title: "日本語 · 设置", load: () => import("./settings.js") },
];

// 尚未开通的视图（AI 对话后置，见方案 D3）
const PLACEHOLDER = {
  chat: "对话",
};

let cleanup = null;

function router() {
  const hash = location.hash || "#/";
  let matched = null;
  for (const r of ROUTES) {
    const m = hash.match(r.re);
    if (m) { matched = { r, m }; break; }
  }

  const main = $("#main");
  if (typeof cleanup === "function") { try { cleanup(); } catch {} cleanup = null; }
  main.textContent = "";
  const view = el("div", { class: "view stagger" });
  main.append(view);
  window.scrollTo(0, 0);

  if (matched) {
    const { r, m } = matched;
    highlightNav(r.nav);
    document.title = typeof r.title === "function" ? r.title(m) : r.title;
    r.load().then((mod) => {
      const args = r.args ? r.args(m) : {};
      return mod.render(view, args);
    }).then((c) => { cleanup = typeof c === "function" ? c : null; })
      .catch((e) => {
        view.textContent = "";
        view.append(el("div", { class: "empty" }, `加载失败：${e.message}`));
      });
    return;
  }

  // 占位视图
  const key = (hash.replace(/^#\//, "").split("/")[0]) || "";
  const name = PLACEHOLDER[key];
  if (name) {
    highlightNav(key);
    document.title = `日本語 · ${name}`;
    view.append(
      el("div", { class: "kicker" }, "Coming soon"),
      el("h1", { class: "page" }, name),
      el("div", { class: "card" }, `「${name}」还在建设中。现在的完整功能：课程学习、FSRS 复习、五十音、关于。`),
    );
    return;
  }
  highlightNav("");
  document.title = "日本語 · 404";
  view.append(el("div", { class: "empty" }, "页面不存在　", el("a", { href: "#/" }, "回首页")));
}

function highlightNav(key) {
  for (const a of $$("#nav a, #tabbar a")) {
    a.classList.toggle("on", !!key && a.dataset.route === key);
  }
}

// 待复习徽标：与复习页「剩余」同口径——到期卡 + 本轮新卡额度；复习中传入实时剩余数
async function updateDue(explicit) {
  try {
    let n = explicit;
    if (n == null) {
      const st = await stats();
      n = st.due + Math.min(st.fresh, NEW_PER_SESSION);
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

window.addEventListener("hashchange", () => { router(); updateDue(); });
window.__updateDue = updateDue; // 单元页完成/打卡后刷新徽标
router();
updateDue();
