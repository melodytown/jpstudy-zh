import { preferences } from "./storage/preferences.js";
// 课程页（路由视图）：phase 折叠块（按 N 级）+ 单元卡网格（大数字 + 几何图形 + 进度条）
// 版式 1:1 对齐参考站 units 页

import { el } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { courseSummary } from "./domain/progress.js";
const LEVEL_NAME = { N5: "N5 · 入门", N4: "N4 · 基础", N3: "N3 · 中级", N2: "N2 · 中上", N1: "N1 · 高级" };
const SHAPES = ["circle", "square", "tri", "diamond"];

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  const [index, { done, prog }] = await Promise.all([
    getJSON("data/index.json"), courseSummary(),
  ]);
  if (signal?.aborted) return;
  const next = index.find((u) => !done.has(u.id)) ?? index[0];

  view.textContent = "";
  view.append(
    el("div", { class: "kicker" }, "コース · 课程"),
    el("h1", { class: "page" }, "课程地图"),
    el("div", { class: "dim", style: "margin-bottom:18px" },
      `${index.length} 个单元 · N5 → N1 从易到难 · 未学完的下一课是 ${next.id}`),
  );

  for (const level of ["N5", "N4", "N3", "N2", "N1"]) {
    const us = index.filter((u) => u.level === level);
    if (!us.length) continue;
    const finished = us.filter((u) => done.has(u.id)).length;
    const passed = us.filter((u) => prog.get(u.id)?.passed).length;

    // 折叠状态：默认展开「下一课」所在的级别，其余收起（localStorage 记住手动选择）
    const open = preferences.levelOpen(level) ?? us.some((u) => u.id === next.id);

    const block = el("div", { class: `phase-block${open ? " open" : ""}` });
    const grid = el("div", { class: "unit-grid" });
    function fillGrid() {
      if (!grid.childElementCount) grid.append(...us.map(u => unitCard(u, prog.get(u.id))));
    }
    if (open) fillGrid();
    const head = el("div", { class: "phase-head", onclick: () => {
      const nowOpen = !block.classList.contains("open");
      if (nowOpen) fillGrid();
      block.classList.toggle("open", nowOpen);
      preferences.setLevelOpen(level, nowOpen);
    } },
      el("div", { class: "ph-title" },
        el("span", { class: "ph-name" }, LEVEL_NAME[level]),
        el("span", { class: "dim small" }, `${finished}/${us.length} 课`)),
      el("div", { class: "ph-bar" }, el("i", { style: `width:${Math.round((finished / us.length) * 100)}%` })),
      passed ? el("span", { class: "badge ok" }, `达标 ${passed}`) : null,
      el("span", { class: "ph-arrow" }, "▾"),
    );
    block.append(head, grid);
    view.append(block);
  }
}

function unitCard(u, st) {
  const num = u.id.replace(/^u/, "");
  const shape = SHAPES[u.index % SHAPES.length];
  const pillPct = st?.done ? 100 : st?.best ?? 0;
  return el("a", { class: "unit-card", href: `#/unit/${u.id}` },
    el("div", { class: "unit-num" }, num),
    el("div", { class: st?.done ? "unit-shape done" : `unit-shape ${shape}` }, st?.done ? "✓" : null),
    el("div", { class: "uc-title jp" }, (u.g.join(" / ") || "词汇课").slice(0, 34)),
    el("div", { class: "dim small" }, u.first ? `${u.first}…` : ""),
    el("div", { class: "uc-foot" },
      el("div", { class: "progress-pill" }, el("i", { style: `width:${pillPct}%` })),
      el("span", { class: "dim small" },
        st?.done ? "已完成" : st?.passed ? `达标 ${st.best}%` : st?.attempts ? `${st.best}%` : "未开始"),
    ),
  );
}
