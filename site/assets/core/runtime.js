import { el } from "./dom.js";

// ---------- 运行时信息（只有桌面版提供 /__jpstudy） ----------
// 静态服务器（python -m http.server）下取不到，返回 null，页面当作普通站点用。
export async function runtimeInfo() {
  try {
    const r = await fetch("__jpstudy", { cache: "no-store" });
    if (!r.ok) return null;
    const info = await r.json();
    return info?.app === "jpstudy" ? info : null;
  } catch {
    return null;
  }
}

// 跑在备用端口时提醒一句：进度按端口隔离，换个端口就等于换了一套进度。
export async function mountRuntimeNotice() {
  const info = await runtimeInfo();
  if (!info || info.primary) return;
  const bar = el("div", { class: "notice" },
    el("strong", {}, `备用端口 ${info.port}　`),
    "默认端口 17321 被别的程序占用，本次改用这个端口。学习进度按端口隔离：这里看到的进度与默认端口互不相通，要迁移请用首页的「导出进度 / 导入进度」。",
  );
  // SPA 外壳没有 header.top，提醒条置顶全宽（路由切换不会清掉它）
  document.body.prepend(bar);
}
