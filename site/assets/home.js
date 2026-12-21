import { preferences } from "./storage/preferences.js";
import { el, toast } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { wordButton, slowButton } from "./components/audio-button.js";
import { journey, goalSummary, lessonTitle, stageName, mediaCoverage, percent } from "./domain/curriculum.js";
import { reviewCount } from "./domain/review/queue.js";
import { checkinToday, checkinState } from "./domain/checkin.js";
import { backupButtons } from "./components/progress-backup.js";
import { dayStr } from "./core/date.js";

// 每日一词：按日期确定性选取（一天一词，不刷新不变）
function wordOfTheDay(words) {
  const today = dayStr();
  let h = 2166136261 >>> 0;
  for (const c of today) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return words[(h >>> 0) % words.length];
}

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal, summary } = {}) {
  const { index, done, ci, stats: st, groups, current, next, learned, stampedTotal } = await journey(summary);
  if (signal?.aborted) return;
  view.textContent = "";
  view.classList.add("home-view"); // 首页铺满视口，三模块放大

  // —— start-card：继续学习 ——
  const dueTotal = reviewCount(st); // 与侧栏徽标同口径
  const start = el("div", { class: "start-card card" },
    el("div", { class: "kicker" }, next ? stageName(current) + "　/　" + current.current.title : "九幕全程已完成"),
    el("h1", { class: "page" }, next ? next.id + " · " + lessonTitle(next) : "温故知新"),
    el("div", { class: "dim" },
      `已学 ${done.size}/${index.length} 课 · 卡片 ${st.total} 张（待复习 ${st.due} / 未学 ${st.fresh}）`),
    el("div", { class: "row", style: "margin-top:16px" },
      el("a", { class: "btn primary", href: next ? `#/unit/${next.id}` : "#/units" }, next ? "开始学 →" : "回顾课程"),
      el("a", { class: "btn", href: "#/review" }, `去复习${dueTotal ? `（${dueTotal}）` : ""}`),
      el("a", { class: "btn", href: "#/kana" }, "五十音"),
    ),
  );
  view.append(start);

  // —— 打卡栏目：印章卡（手动 + 完成一课自动盖章）——
  view.append(stampCard(ci));

  // —— hero-row：能力护照 + 每日一词 ——
  const wort = el("div", { class: "wort-card card" },
    el("div", { class: "kicker" }, "每日一词 · 今日のことば"));
  const media = el("div", { class: "media-estimate" });
  loadDailyWord(wort, signal, media, learned);
  const chapters = groups.flatMap(s => s.chapters);
  const c = current.current;
  const level = current.jlptMap.primary;
  const levelUnits = index.filter(u => u.level === level);
  const levelPct = percent(levelUnits.filter(u => done.has(u.id)).length, levelUnits.length);
  const goalId = preferences.goalRoute();
  const goal = goalId !== "all" ? goalSummary(groups, goalId) : null;
  const nextChallenge = chapters.find(ch => !ch.stamped) ?? chapters[0];
  const stampWall = el("div", { class: "goshuin-wall" },
    el("div", { class: "row" },
      el("span", { class: "dim small" }, `御朱印集章册 · 已点亮 ${stampedTotal}/${chapters.length} 枚`),
      el("div", { class: "spacer" }),
      el("a", { class: "small", href: "#/challenge/" + nextChallenge.id },
        stampedTotal < chapters.length ? `挑战「${nextChallenge.stamp}」→` : "全部已点亮 ✓"),
    ),
    el("div", { class: "goshuin-grid" }, chapters.map(ch =>
      el("a", {
        class: `goshuin-chip jp${ch.stamped ? " lit" : ""}`,
        href: "#/challenge/" + ch.id,
        title: `${ch.id.slice(1)} ${ch.title}（${ch.stamped ? `已点亮 ${ch.challenge.best}%` : "点击参加御朱印挑战"}）`,
      }, ch.stamp))),
  );
  const passport = el("section", { class: "card passport" },
    el("div", { class: "row" }, el("div", { class: "kicker" }, "我的日语能力护照 · パスポート"),
      el("div", { class: "spacer" }), el("a", { href: "#/units/exam" }, "考级透视 →")),
    el("div", { class: "row" }, el("span", { class: "passport-mark jp" }, current.stamp),
      el("div", {}, el("h2", {}, stageName(current) + "　" + current.pct + "%"),
        el("div", { class: "dim small" }, current.ja + " · 已学 " + learned.size + " 词"))),
    el("div", { class: "ph-bar" }, el("i", { style: "width:" + current.pct + "%" })),
    el("div", {}, current.tagline),
    goal ? el("a", { class: "goal-pill small", href: "#/units" },
      `当前目标：${goal.route.label}（终点 ${stageName(goal.endStage)}）· ${goal.pct}%（${goal.finished}/${goal.total} 课）`) : null,
    el("div", { class: "dim small" }, "本幕目标 ≈ JLPT " + current.jlptMap.label),
    el("div", { class: "small" }, level + " 课程进度 " + levelPct + "% · " + current.finished + "/" + current.units.length + " 课（本幕）"),
    el("a", { href: "#/units/" + c.id }, "已完成 " + chapters.filter(ch => !ch.left).length + "/" + chapters.length
      + " 篇" + (c.left ? " · 「" + c.scene + "」还差 " + c.left + " 课 →" : " · 回顾终章 →")),
    stampWall,
    media);
  view.append(el("div", { class: "hero-row" }, passport, wort));

  const map = el("section", { class: "map-card card" }, el("div", { class: "kicker" }, "九幕课程地图 · コースマップ"));
  for (const s of groups) {
    const isTarget = goal && s.order === goal.route.endStage;
    const beyond = goal && s.order > goal.route.endStage;
    map.append(el("a", { class: `map-row${isTarget ? " goal-target" : beyond ? " beyond-goal" : ""}`, href: "#/units/" + s.current.id },
      el("span", { class: "ml" }, stageName(s), isTarget ? el("span", { class: "badge ok", style: "margin-left:6px" }, "终点") : null),
      el("span", { class: "mbar" }, el("i", { style: "width:" + s.pct + "%" })),
      el("span", { class: "mc" }, s.finished + "/" + s.units.length),
      el("span", { class: "badge" }, "≈ " + s.jlptMap.primary)));
  }
  view.append(map);

  // —— 探索胶囊 ——
  view.append(el("div", { class: "explore-row" },
    el("a", { class: "explore-chip", href: "#/units" }, "全部课程"),
    el("a", { class: "explore-chip", href: "#/review" }, "复习"),
    el("a", { class: "explore-chip", href: "#/kana" }, "五十音"),
    el("a", { class: "explore-chip", href: "#/about" }, "关于"),
    backupButtons(signal, "explore-chip"),
  ));
}

// 词表较大，不阻塞继续学习和打卡。重试同时更新媒介词汇估算。
async function loadDailyWord(card, signal, media, learned) {
  const status = el("div", { class: "wzh" }, "正在加载…");
  card.append(status);
  let words;
  try {
    words = await getJSON("data/words-lite.json");
  } catch {
    if (signal?.aborted) return;
    status.replaceChildren("每日一词暂时无法加载　", el("button", { class: "play", onclick: () => {
      status.remove();
      loadDailyWord(card, signal, media, learned);
    } }, "重试"));
    return;
  }
  if (signal?.aborted) return;
  media.replaceChildren(el("div", { class: "dim small" }, "媒介词汇覆盖估算 · 按主题和词频加权，仅供参考"),
    ...mediaCoverage(words, learned).map(({ name, pct }) =>
      el("div", { class: "row small" }, name, el("span", { class: "ph-bar" },
        el("i", { style: "width:" + pct + "%" })), pct + "%")));
  const w = wordOfTheDay(words);
  status.replaceWith(
    el("div", { class: "wbig jp" }, w.w),
    el("div", { class: "wread" }, [w.r, w.p].filter(Boolean).join(" · ")),
    el("div", { class: "wzh" }, w.z),
    el("div", { class: "row", style: "margin-top:12px" },
      wordButton(w),
      slowButton(w.r || w.w),
    ),
  );
}

/** 打卡栏目 · 印章卡：朱印连续天数 + 本周 7 格印章 + 盖章按钮 */
function stampCard(ci) {
  const weekCount = ci.week.filter((d) => d.done).length;
  const cells = ci.week.map((d) => el("div", { class: `sc-cell${d.done ? "" : d.isToday ? " today" : " todo"}` },
    el("div", { class: "seal" }, d.done ? "✓" : d.isToday ? "今" : "·"),
    el("div", { class: "wd" }, d.label),
  ));

  const btn = el("button", { class: `sc-stamp-btn${ci.today ? " done" : ""}` }, ci.today ? "✓\n已打卡" : "盖章\n打卡");
  const card = el("div", { class: "stamp-card card" },
    el("div", { class: "sc-left" },
      el("div", { class: "kicker" }, "打卡 · スタンプ"),
      el("div", { class: "sc-hanko" },
        el("div", { class: "d" }, String(ci.streak)),
        el("div", { class: "t" }, "連続"),
      ),
      el("div", { class: "dim small" }, `连续打卡 ${ci.streak} 天 · 最长 ${ci.longest} 天`),
    ),
    el("div", { class: "sc-mid" },
      el("div", { class: "kicker" }, "本周印章 · 今週のスタンプ"),
      el("div", { class: "sc-week" }, cells),
      el("div", { class: "dim small" },
        `本周已集 ${weekCount} 枚 · 本月 ${ci.monthCount} 天 · 累计 ${ci.total} 天`),
    ),
    el("div", { class: "sc-right" },
      btn,
      el("div", { class: "dim small" }, ci.today ? "今天也在坚持，真棒" : "完成一课或通关篇章御朱印自动盖章，也可手动打卡"),
    ),
  );
  if (!ci.today) btn.addEventListener("click", async () => {
    await checkinToday(false);
    if (!card.isConnected) return;
    toast(`今日已打卡，连续 ${ci.streak + 1} 天`);
    card.replaceWith(stampCard(await checkinState()));
  });
  else btn.disabled = true;
  return card;
}
