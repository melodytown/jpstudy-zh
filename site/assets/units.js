import { preferences } from "./storage/preferences.js";
import { el } from "./core/dom.js";
import { GOAL_ROUTES, goalSummary, journey, examProgress, percent, stageName, lessonTitle } from "./domain/curriculum.js";
import { phrasePack } from "./phrases.js";

const SHAPES = ["circle", "square", "tri", "diamond"];
const bar = pct => el("span", { class: "ph-bar" }, el("i", { style: "width:" + pct + "%" }));
const currentTag = () => el("span", { class: "map-current" }, "当前");
const arrow = () => el("span", { class: "ph-arrow", "aria-hidden": "true" });

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { id, signal, summary } = {}) {
  const data = await journey(summary);
  if (signal?.aborted) return;
  const { groups, next, current, prog, stampedTotal } = data;
  const totalChapters = groups.reduce((n, s) => n + s.chapters.length, 0);
  const exam = id === "exam";
  const target = groups.flatMap(s => s.chapters).find(c => c.id === id);
  view.replaceChildren(
    el("div", { class: "kicker" }, "旅居日本 · 九重境"),
    el("div", { class: "row" }, el("h1", { class: "page" }, "课程地图"),
      el("div", { class: "spacer" }),
      el("a", { class: "btn", href: exam ? "#/units" : "#/units/exam" }, exam ? "旅居能力线" : "JLPT 考级透视")),
    el("div", { class: "map-progress" },
      el("span", { class: "dim" }, `已完成 ${data.done.size}/${data.index.length} 课 · 御朱印 ${stampedTotal}/${totalChapters} 枚`),
      next ? el("a", { class: "map-resume", href: "#/unit/" + next.id }, "继续学习") : "全程已完成"),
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

  // —— 目标路线轻量滤镜 ——
  let goalId = preferences.goalRoute();
  const goalBar = el("div", { class: "goal-bar", role: "group", "aria-label": "学习目标路线" });
  const goalBanner = el("div", { class: "goal-banner card" });
  const stageList = el("div", { class: "stage-list" });

  function applyGoal() {
    const gs = goalSummary(groups, goalId);
    for (const b of goalBar.children) {
      const active = b.dataset.goal === gs.route.id;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    }
    if (gs.route.id === "all") {
      goalBanner.hidden = true;
    } else {
      goalBanner.hidden = false;
      const days = gs.left ? `约还需 ${gs.left} 天（按日均 1 课）` : "目标路线已全部完成 🎉";
      goalBanner.replaceChildren(
        el("div", { class: "row" },
          el("b", {}, `目标终点：${stageName(gs.endStage)}（≈ ${gs.endStage.jlptMap.label}）`),
          el("span", { class: "badge ok" }, `${gs.pct}%`),
          el("div", { class: "spacer" }),
          el("span", { class: "dim small" }, days)),
        el("div", { class: "dim small", style: "margin-top:4px" },
          `${gs.route.desc} · 路线内已完成 ${gs.finished}/${gs.total} 课 · 御朱印 ${gs.stamped}/${gs.totalStamps} 枚`),
        bar(gs.pct),
      );
    }
    for (const block of stageList.children) {
      const order = Number(block.dataset.order);
      const isActiveGoal = gs.route.id !== "all";
      block.classList.toggle("in-goal", isActiveGoal && order <= gs.route.endStage);
      block.classList.toggle("goal-target", isActiveGoal && order === gs.route.endStage);
      block.classList.toggle("beyond-goal", isActiveGoal && order > gs.route.endStage);
      const tag = block.querySelector(".goal-end-badge");
      if (tag instanceof HTMLElement) tag.hidden = !(isActiveGoal && order === gs.route.endStage);
    }
  }

  for (const r of GOAL_ROUTES) {
    const end = r.id === "all" ? "" : ` → 第${"一二三四五六七八九"[r.endStage - 1]}幕`;
    goalBar.append(el("button", {
      class: "lh-chip", "data-goal": r.id, "aria-label": r.label + end,
      onclick: () => { goalId = r.id; preferences.setGoalRoute(r.id); applyGoal(); },
    }, r.label, end ? el("span", { class: "goal-destination" }, end) : null));
  }

  view.append(goalBar, goalBanner, stageList);

  for (const stage of groups) {
    // 只有直达某篇的链接需要自动展开。当前进度独立于浏览位置。
    const open = !!target && stage.chapters.includes(target);
    const isCurrent = !!next && stage === current;
    const panel = el("div", { class: "stage-body" });
    const head = el("button", { class: "phase-head", "aria-current": isCurrent ? "step" : null },
      el("span", { class: "ph-title" },
        el("span", { class: "ph-name" }, stageName(stage)),
        isCurrent ? currentTag() : null,
        el("span", { class: "ph-count" }, stage.finished + "/" + stage.units.length + " 课")),
      bar(stage.pct),
      el("span", { class: "badge ok goal-end-badge", hidden: "" }, "目标终点"),
      stage.stamped ? el("span", { class: "badge goshuin-badge" }, `印 ${stage.stamped}/${stage.chapters.length}`) : null,
      el("span", { class: "badge" }, "≈ " + stage.jlptMap.label),
      arrow());
    const block = el("section", { class: isCurrent ? "phase-block is-current" : "phase-block", "data-order": String(stage.order) }, head, panel);
    function toggle(show) {
      block.classList.toggle("open", show);
      head.setAttribute("aria-expanded", String(show));
      panel.hidden = !show;
      if (!show) {
        for (const item of panel.querySelectorAll("details[open]")) item.removeAttribute("open");
        return;
      }
      if (panel.childElementCount) return;
      panel.append(el("div", { class: "stage-brief" }, el("b", {}, stage.tagline),
        el("ul", {}, stage.canDo.map(t => el("li", {}, t)))));
      for (const c of stage.chapters) {
        const grid = el("div", { class: "unit-grid" });
        const challengeCard = el("div", { class: `chapter-challenge${c.stamped ? " lit" : ""}` },
          el("span", { class: `goshuin-seal mini jp${c.stamped ? " lit" : ""}` }, c.stamp),
          el("div", { class: "cc-body" },
            el("b", {}, `御朱印通关挑战 · ${c.mission ?? c.scene}`),
            el("div", { class: "dim small" }, c.stamped
              ? `已点亮「${c.stamp}」字御朱印 · 最高 ${c.challenge.best}%`
              : c.mission ? "8 步剧情任务 · 再次挑战可体验另一段故事" : "8 题情景综合验收，≥70% 点亮本篇御朱印并自动打卡")),
          el("a", { class: c.stamped ? "btn" : "btn primary", href: "#/challenge/" + c.id },
            c.stamped ? "再次挑战" : "开始挑战 →"));
        const currentChapter = c.id === next?.chapterId;
        const details = el("details", { class: "chapter" },
          el("summary", { "aria-current": currentChapter ? "step" : null },
            el("span", { class: "chapter-num" }, c.id.slice(1)),
            el("span", { class: "chapter-title" }, c.title),
            el("span", { class: "chapter-progress" },
              currentChapter ? currentTag() : null,
              bar(percent(c.finished, c.units.length)),
              el("span", { class: "ph-count" }, c.left ? c.finished + "/" + c.units.length + " 课" : "✓ 完成"),
              c.stamped ? el("span", { class: "badge goshuin-badge jp" }, `印 · ${c.stamp}`) : null),
            arrow()),
          c.id === "c05" ? el("div", { class: "aoba-nav" }, el("a", { href: "#/aoba" }, "青叶町地图 →"),
            el("a", { href: "#/aoba/summer" }, "夏夜茶会 →"),
            el("a", { href: "#/aoba/outing" }, "夏日远足 →"),
            el("a", { href: "#/aoba/home" }, "我的公寓 →"))
            : c.id === "c09" ? el("div", { class: "aoba-nav" }, el("a", { href: "#/aoba/tea" }, "青叶町电台 · 最后一声门响 →"),
              el("a", { href: "#/aoba/home" }, "我的公寓 →"))
            : c.id === "c08" ? el("div", { class: "aoba-nav" }, el("a", { href: "#/aoba/radio" }, "青叶町电台 · 照片里听不见的声音 →"),
              el("a", { href: "#/aoba/home" }, "我的公寓 →"))
            : c.id === "c07" ? el("div", { class: "aoba-nav" }, el("a", { href: "#/aoba/exhibit" }, "青叶町摄影展 →"),
              el("a", { href: "#/aoba/home" }, "我的公寓 →"))
            : c.id === "c06" ? el("div", { class: "aoba-nav" }, el("a", { href: "#/aoba/north" }, "北海道之约 →"),
              el("a", { href: "#/aoba/detour" }, "临时改道 →"),
              el("a", { href: "#/aoba/home" }, "我的公寓 →")) : null,
          phrasePack(c),
          el("a", { class: "btn", href: "#/reading/" + c.id }, "本篇阅读库 →"), grid, challengeCard);
        const fill = () => {
          if (details.open && !grid.childElementCount) grid.append(...c.units.map(u => unitCard(u, prog.get(u.id), u === next)));
        };
        details.addEventListener("toggle", fill);
        details.open = c === target;
        fill();
        panel.append(details);
        if (c === target) requestAnimationFrame(() => {
          if (details.isConnected) details.scrollIntoView({ block: "start" });
        });
      }
    }
    toggle(open);
    head.addEventListener("click", () => toggle(panel.hidden));
    stageList.append(block);
  }
  applyGoal();
}

function unitCard(u, st, isCurrent) {
  const num = u.id.replace(/^u/, "");
  const shape = SHAPES[u.n % SHAPES.length];
  let status = "未开始";
  if (st?.inferred) status = "推定完成";
  else if (st?.done) status = "已完成";
  else if (st?.attempts) status = (st.passed ? "达标 " : "") + st.best + "%";
  else if (st?.known) status = `已学 ${st.known}/${u.wc} 词`;
  const pillPct = st?.done ? 100 : st?.best ?? percent(st?.known ?? 0, u.wc);
  return el("a", { class: "unit-card", href: `#/unit/${u.id}`, "aria-current": isCurrent ? "step" : null },
    el("div", { class: "unit-num" }, num),
    isCurrent ? currentTag() : el("div", { class: st?.done ? "unit-shape done" : `unit-shape ${shape}` }, st?.done ? "✓" : null),
    el("div", { class: "uc-title jp" }, lessonTitle(u)),
    el("div", { class: "dim small" }, u.keyLine ?? (u.g.length ? u.first : "场景巩固")),
    el("div", { class: "uc-foot" },
      el("div", { class: "progress-pill" }, el("i", { style: `width:${pillPct}%` })),
      el("span", { class: "dim small" }, status),
    ),
  );
}
