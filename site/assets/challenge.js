// 篇章末尾「御朱印通关挑战」（路由视图 #/challenge/:chapterId）
// 6–8 题情景综合验收，≥70% 点亮本篇专属御朱印并自动完成今日朱印打卡。
import { el, toast } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { PASS_SCORE } from "./domain/exercise.js";
import { saveChallengeScore } from "./domain/progress.js";
import { journey, stageName } from "./domain/curriculum.js";
import { runExercises } from "./exercises.js";
import { ensureTtsAudio } from "./services/audio.js";

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { id = "c01", signal, updateDue, summary } = {}) {
  const [challenges, data] = await Promise.all([
    getJSON("data/challenges.json"),
    journey(summary),
    ensureTtsAudio(),
  ]);
  if (signal?.aborted) return;

  const ch = challenges.find(c => c.chapterId === id);
  const allChapters = data.groups.flatMap(s => s.chapters.map(c => ({ stage: s, chapter: c })));
  const pos = allChapters.findIndex(x => x.chapter.id === id);
  const ctx = allChapters[pos];
  if (!ch || !ctx) {
    view.replaceChildren(
      el("div", { class: "card empty-note" }, `未找到篇章 ${id} 的御朱印挑战。`,
        el("div", { style: "margin-top:12px" }, el("a", { class: "btn", href: "#/units" }, "返回课程地图"))),
    );
    return;
  }

  const { stage, chapter } = ctx;
  const nextCtx = allChapters[pos + 1];
  const prevCtx = allChapters[pos - 1];
  const record = chapter.challenge;
  const stamped = !!record?.passed;

  document.title = `御朱印挑战 · ${chapter.title}`;
  view.textContent = "";

  const seal = el("div", { class: `goshuin-seal big jp${stamped ? " lit" : ""}`, "aria-label": stamped ? "已点亮御朱印" : "未点亮御朱印" },
    el("span", { class: "goshuin-char" }, ch.stamp),
    el("span", { class: "goshuin-sub" }, stamped ? "済" : "未"),
  );
  const statusBadge = el("span", { class: stamped ? "badge ok" : "badge" },
    stamped ? `✓ 御朱印已点亮 · 最高 ${record.best}%` : "未点亮");

  view.append(
    el("div", { class: "kicker" }, `${stageName(stage)} · 御朱印通关挑战　≈ ${ch.level}`),
    el("div", { class: "challenge-hero card" },
      seal,
      el("div", { class: "challenge-meta" },
        el("h1", { class: "page", style: "margin:0" }, `${chapter.id.slice(1)} · ${chapter.title}`),
        el("div", { class: "dim" }, `情景验收「${chapter.scene}」 · 共 ${ch.drills.length} 题 · ≥${PASS_SCORE}% 点亮御朱印`),
        el("div", { class: "row", style: "margin-top:10px" },
          statusBadge,
          el("span", { class: "badge" }, `本篇进度 ${chapter.finished}/${chapter.units.length} 课`),
          el("a", { class: "btn small", href: "#/units/" + chapter.id }, "回本篇课程"),
        ),
      ),
    ),
  );

  const banner = el("div", { "aria-live": "polite" });
  const host = el("div");
  const primary = { title: ch.mission, brief: ch.brief, drills: ch.drills };
  const rounds = ch.alternate ? [primary, ch.alternate] : [primary];
  let attempt = record?.attempts ?? 0;
  const story = el("div", { class: "mission-heading" });
  const intro = el("div", { class: "card" });
  const history = record ? `　·　历史最高 ${record.best}%（已挑战 ${record.attempts} 次）` : "";
  function describeRound() {
    const round = rounds[attempt % rounds.length];
    if (ch.mission) story.replaceChildren(
      el("div", { class: "kicker" }, stageName(stage) + "　／　故事 " + (attempt % rounds.length + 1) + " · 共 2 则"),
      el("h2", {}, round.title),
      el("div", {}, round.brief));
    return round;
  }
  function start() {
    if (signal?.aborted) return;
    intro.remove();
    banner.replaceChildren();
    const round = describeRound();
    attempt++;
    runExercises(host, round.drills, { signal, onFinish, onRetry: start });
    if (ch.mission) story.scrollIntoView({ block: "start" });
  }
  describeRound();
  intro.append(el("div", { class: "row" },
    el("div", {},
      el("div", {}, ch.mission ? "听留言、读线索、拼句接话，最后自己写一句。"
        : `综合题组：情境判断 / 听音选义 / 场景短语 / 词义配对 / 开口输出（共 ${ch.drills.length} 题）`),
      el("div", { class: "dim small" }, chapter.left ? "可提前挑战。通过后自动打卡。" : "通过后自动打卡。", history)),
    el("div", { class: "spacer" }),
    el("button", { class: "primary", onclick: start }, stamped ? "再次挑战" : "开始验收")));
  view.append(story, intro, host, banner);

  view.append(el("div", { class: "foot-nav" },
    prevCtx ? el("a", { href: "#/challenge/" + prevCtx.chapter.id }, `← ${prevCtx.chapter.id.slice(1)} ${prevCtx.chapter.title}`) : el("span", {}),
    el("a", { href: "#/" }, "查看首页集章册"),
    nextCtx ? el("a", { href: "#/challenge/" + nextCtx.chapter.id }, `${nextCtx.chapter.id.slice(1)} ${nextCtx.chapter.title} →`) : el("span", {}),
  ));

  async function onFinish(pct) {
    const finishedAttempt = attempt;
    let saved;
    try {
      saved = await saveChallengeScore(chapter.id, pct);
    } catch {
      if (!signal?.aborted) toast("本次验收成绩未能保存");
      return;
    }
    if (signal?.aborted || finishedAttempt !== attempt) return;
    if (saved.passedThisTime) {
      seal.setAttribute("aria-label", "已点亮御朱印");
      seal.classList.add("lit", "pop");
      seal.querySelector(".goshuin-sub").textContent = "済";
      statusBadge.className = "badge ok";
      statusBadge.textContent = `✓ 御朱印已点亮 · 最高 ${saved.best}%`;
      const msg = saved.newlyStamped
        ? `🎉 点亮「${ch.stamp}」字御朱印！${saved.checkedIn ? "今日已自动盖章打卡" : ""}`
        : `✓ 验收通过 ${pct}%！${saved.checkedIn ? "今日已自动盖章打卡" : ""}`;
      toast(msg);
      banner.replaceChildren(el("div", { class: "card goshuin-win" },
        el("div", { class: "row" },
          el("span", { class: "goshuin-seal mini lit jp" }, ch.stamp),
          el("div", {},
            el("b", {}, saved.newlyStamped ? `恭喜点亮本篇专属御朱印「${ch.stamp}」！` : `再次通过「${chapter.title}」情景验收（${pct}%）`),
            el("div", { class: "dim small" }, saved.checkedIn
              ? "已同步盖上今日朱印打卡，首页能力护照的御朱印集章册也已点亮。"
              : "成绩已同步到首页能力护照的御朱印集章册。")),
          el("div", { class: "spacer" }),
          el("a", { class: "btn primary", href: "#/" }, "看集章册 →"),
          nextCtx ? el("a", { class: "btn", href: "#/units/" + nextCtx.chapter.id }, "进入下一篇 →") : null,
        ),
      ));
    } else {
      statusBadge.textContent = saved.passed
        ? `✓ 御朱印已点亮 · 最高 ${saved.best}%` : `最高 ${saved.best}%（需 ≥${PASS_SCORE}%）`;
      const msg = saved.passed
        ? `本次 ${pct}%，未达标。已获得的「${ch.stamp}」印保留。`
        : `本次 ${pct}%，达到 ${PASS_SCORE}% 即可点亮御朱印。`;
      banner.replaceChildren(el("div", { class: "card" }, msg));
      toast(msg);
    }
    updateDue?.();
  }
}
