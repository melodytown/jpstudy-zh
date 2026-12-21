import { preferences } from "./storage/preferences.js";
import { el } from "./core/dom.js";
import { journey, examProgress, percent, stageName, lessonTitle } from "./domain/curriculum.js";
import { phrasePack } from "./phrases.js";

const SHAPES = ["circle", "square", "tri", "diamond"];
const bar = pct => el("span", { class: "ph-bar" }, el("i", { style: "width:" + pct + "%" }));

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { id, signal, summary } = {}) {
  const data = await journey(summary);
  if (signal?.aborted) return;
  const { groups, next, current, prog } = data;
  const exam = id === "exam";
  const target = groups.flatMap(s => s.chapters).find(c => c.id === id);
  view.replaceChildren(
    el("div", { class: "kicker" }, "旅居日本 · 九重境"),
    el("div", { class: "row" }, el("h1", { class: "page" }, "课程地图"),
      el("div", { class: "spacer" }),
      el("a", { class: "btn", href: exam ? "#/units" : "#/units/exam" }, exam ? "旅居能力线" : "JLPT 考级透视")),
    el("div", { class: "dim" }, "已完成 " + data.done.size + " / " + data.index.length + " 课　",
      next ? el("a", { href: "#/unit/" + next.id }, "继续学习 " + next.id + " →") : "全程已完成"),
  );
  if (exam) {
    view.append(el("p", { class: "dim small" }, "词汇按已复习的卡片计算，语法按手动完成的课程计算，练习达到 70% 计为达标。"));
    for (const item of examProgress(data)) {
      const { level, units, words, known, grammar, covered, passed } = item;
      view.append(el("section", { class: "card exam-panel" }, el("h2", {}, level),
        ...[["词汇", known, words], ["语法", covered, grammar], ["达标单元", passed, units.length]].map(([label, n, total]) =>
          el("div", {}, label + " " + percent(n, total) + "%", bar(percent(n, total)),
            el("small", { class: "dim" }, n + " / " + total))),
        el("a", { href: "#/units/" + (units.find(u => !data.done.has(u.id)) ?? units[0]).chapterId }, "查看课程 →")));
    }
    return;
  }
  view.append(el("p", { class: "dim small" }, "每幕的目标等级仅供参考。旧版已复习的词会计入新课，整课词汇都学过时标为推定完成。"));
  for (const stage of groups) {
    const selected = stage.chapters.find(c => c === target);
    const open = target ? !!selected : preferences.levelOpen(stage.id) ?? stage === current;
    const panel = el("div", { class: "stage-body" });
    const head = el("button", { class: "phase-head", "aria-expanded": String(open) },
      el("span", { class: "ph-title" },
        el("span", { class: "ph-name" }, stageName(stage)),
        el("span", { class: "dim small" }, stage.finished + "/" + stage.units.length + " 课")),
      bar(stage.pct),
      el("span", { class: "badge" }, "≈ " + stage.jlptMap.label + " · " + stage.jlptMap.cefr),
      el("span", { class: "ph-arrow" }, "▾"));
    const block = el("section", { class: "phase-block" }, head, panel);
    function toggle(show) {
      block.classList.toggle("open", show);
      head.setAttribute("aria-expanded", String(show));
      panel.hidden = !show;
      if (!show || panel.childElementCount) return;
      panel.append(el("div", { class: "stage-brief" }, el("b", {}, stage.tagline),
        el("ul", {}, stage.canDo.map(t => el("li", {}, t)))));
      for (const c of stage.chapters) {
        const grid = el("div", { class: "unit-grid" });
        const details = el("details", { class: "chapter" },
          el("summary", {}, c.id.slice(1) + "　" + c.title,
            el("span", { class: "badge" + (c.left ? "" : " ok") }, c.left ? c.finished + "/" + c.units.length : "✓ 完成")),
          phrasePack(c),
          el("a", { class: "btn", href: "#/reading/" + c.id }, "本篇阅读库 →"), grid);
        const fill = () => {
          if (details.open && !grid.childElementCount) grid.append(...c.units.map(u => unitCard(u, prog.get(u.id))));
        };
        details.addEventListener("toggle", fill);
        details.open = c === (selected ?? stage.current);
        fill();
        panel.append(details);
        if (c === target) requestAnimationFrame(() => {
          if (details.isConnected) details.scrollIntoView({ block: "start" });
        });
      }
    }
    toggle(open);
    head.addEventListener("click", () => {
      toggle(panel.hidden);
      preferences.setLevelOpen(stage.id, !panel.hidden);
    });
    view.append(block);
  }
}

function unitCard(u, st) {
  const num = u.id.replace(/^u/, "");
  const shape = SHAPES[u.n % SHAPES.length];
  let status = "未开始";
  if (st?.inferred) status = "推定完成";
  else if (st?.done) status = "已完成";
  else if (st?.attempts) status = (st.passed ? "达标 " : "") + st.best + "%";
  else if (st?.known) status = `已学 ${st.known}/${u.wc} 词`;
  const pillPct = st?.done ? 100 : st?.best ?? percent(st?.known ?? 0, u.wc);
  return el("a", { class: "unit-card", href: `#/unit/${u.id}` },
    el("div", { class: "unit-num" }, num),
    el("div", { class: st?.done ? "unit-shape done" : `unit-shape ${shape}` }, st?.done ? "✓" : null),
    el("div", { class: "uc-title jp" }, lessonTitle(u)),
    el("div", { class: "dim small" }, u.keyLine ?? (u.g.length ? u.first : "场景巩固")),
    el("div", { class: "uc-foot" },
      el("div", { class: "progress-pill" }, el("i", { style: `width:${pillPct}%` })),
      el("span", { class: "dim small" }, status),
    ),
  );
}
