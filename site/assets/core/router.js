import { el } from "./dom.js";

/**
 * @typedef {object} ViewContext
 * @property {AbortSignal} [signal] 每次导航独立，退出视图时取消
 * @property {(remaining?: number) => void} [updateDue]
 * @property {ReturnType<typeof import("../domain/review/cards.js").cardSummary>} [summary]
 * @property {string} [id]
 * @property {string} [target] 课内词条或分区
 */

// 尚未开通的视图（AI 对话后置，见方案 D3）
const PLACEHOLDER = {
  chat: "对话",
};

export function createRouter({ main, routes, highlightNav, onNavigate, updateDue }) {
  let active;

  return async function navigate() {
    active?.abort();
    active = new AbortController();
    const { signal } = active;

    const hash = location.hash || "#/";
    let matched = null;
    for (const r of routes) {
      const m = hash.match(r.re);
      if (m) { matched = { r, m }; break; }
    }

    const context = onNavigate(signal, matched?.r);
    main.textContent = "";
    const view = el("div", { class: "view stagger" });
    main.append(view);
    window.scrollTo(0, 0);

    if (matched) {
      const { r, m } = matched;
      highlightNav(r.nav);
      document.title = typeof r.title === "function" ? r.title(m) : r.title;
      try {
        const mod = await r.load();
        if (signal.aborted) return;
        const args = r.args ? r.args(m) : {};
        const dispose = await mod.render(view, { ...args, ...context, signal, updateDue });
        if (typeof dispose === "function") {
          if (signal.aborted) dispose();
          else signal.addEventListener("abort", dispose, { once: true });
        }
      } catch (error) {
        if (signal.aborted) return;
        active.abort();
        view.replaceChildren(el("div", { class: "empty" }, "加载失败：" + error.message));
      }
      return;
    }

    // 占位视图
    const key = (hash.replace(/^#\//, "").split("/")[0]) || "";
    const name = PLACEHOLDER[key];
    if (name) {
      highlightNav(key);
      document.title = `日本語 · ${name}`;
      view.append(
        el("div", { class: "kicker" }, "即将上线"),
        el("h1", { class: "page" }, name),
        el("div", { class: "card" }, `「${name}」还在建设中。现在的完整功能：课程学习、FSRS 复习、五十音、关于。`),
      );
      return;
    }
    highlightNav("");
    document.title = "日本語 · 404";
    view.append(el("div", { class: "empty" }, "页面不存在　", el("a", { href: "#/" }, "回首页")));
  };
}
