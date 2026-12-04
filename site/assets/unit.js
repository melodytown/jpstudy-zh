// 课详情（路由视图）
// 版式 1:1 对齐参考站 lesson 页：面包屑 → 黄导语 → 词汇表(四列) → 精读(对话式) →
// 语法框 → 提示框 → 生活任务卡 → 练习(6 题型引擎, ≥70% 达标) → 底部导航
import { el, getJSON, rubySpan, audioBtn, toast, speak } from "./lib.js";
import {
  ensureUnitCards, completedUnits, unitProgress, saveScore, markTask, PASS_SCORE,
} from "./srs.js";
import { runExercises } from "./exercises.js";

// 词性 chip：按「・」首段归类（名/代 → 名，*動 → 动，*形/連体 → 形，其余中性）
function posChip(pos) {
  const head = String(pos ?? "").split("・")[0];
  const cls = /[動]/.test(head) ? "v" : /[形]/.test(head) || head === "連体" ? "adj" : /[名代]/.test(head) ? "n" : "other";
  return el("span", { class: `chip ${cls}` }, String(pos ?? "词").slice(0, 3));
}

function secTitle(n, zh, de) {
  return el("div", { class: "sec-title" },
    el("span", { class: "n" }, String(n)),
    el("span", {}, zh),
    el("em", { class: "de" }, ` ${de}`));
}

function taskText(unit) {
  const ws = unit.words;
  const names = ws.slice(0, 3).map((w) => w.w).join("、");
  const templates = [
    `用今天的 ${ws.length} 个新词（${names}…）各说或各写一个句子，遇到能用出来的场景就用出来。`,
    `把今天的 ${ws.length} 个新词讲给（想象中的）朋友听，每个词配一件你今天真实见到的事。`,
    `找一个今天的场景——吃饭、通课、买东西——在心里用日语描述它，至少用上 3 个本课新词（比如 ${names}）。`,
  ];
  return templates[unit.index % templates.length];
}

export async function render(view, { id = "u001" }) {
  const [unit, index, prog] = await Promise.all([
    getJSON(`data/units/${id}.json`),
    getJSON("data/index.json"),
    unitProgress(),
  ]);
  const pos = index.findIndex((u) => u.id === id);
  const prev = index[pos - 1];
  const next = index[pos + 1];
  const done = (await completedUnits()).has(id);
  const st = prog.get(id) ?? {};

  const title = unit.grammar.map((g) => g.pattern).join(" / ") || `第 ${unit.index} 课`;
  document.title = `${unit.id} · ${title}`;
  view.textContent = "";

  // —— 头部：kicker + 大标题 + 面包屑 ——
  view.append(
    el("div", { class: "kicker" }, `UNIT ${unit.id.slice(1)} · STAGE ${unit.stage} · ${unit.level}`),
    el("h1", { class: "page" }, title),
  );
  const crumb = el("div", { class: "crumb" },
    el("a", { href: "#/units" }, "课程"), " › ",
    el("a", { href: "#/units" }, unit.level), " › ",
    el("span", {}, unit.id),
    el("div", { class: "spacer" }),
    done ? el("span", { class: "badge ok" }, "✓ 已完成") : null,
    st.passed ? el("span", { class: "badge ok" }, `达标 ${st.best}%`) : null,
    el("span", { class: "badge" }, `新词 ${unit.words.length}`),
  );
  view.append(crumb);

  // —— 导语（黄） ——
  view.append(el("div", { class: "intro" },
    `本课 ${unit.words.length} 个新词、${unit.grammar.length} 个语法点、${unit.sentences.length} 句精读。`,
    `学完你将能读懂与「${unit.words.slice(0, 3).map((w) => w.w).join("、")}」有关的句子；练习 ≥${PASS_SCORE}% 达标。`));

  // —— 1. 新词：四列词汇表 ——
  view.append(secTitle(1, "新词", "たんご"));
  const table = el("table", { class: "vocab-table" });
  table.append(el("tr", {},
    el("th", {}, "词"), el("th", {}, "释义"), el("th", {}, "例句"), el("th", {}, "朗读")));
  for (const w of unit.words) {
    const ex = w.ex?.[0];
    table.append(el("tr", {},
      el("td", {},
        el("div", { class: "vw jp" }, w.w, posChip(w.pos)),
        el("div", { class: "pitch" }, [w.r, w.pitch].filter(Boolean).join(" · ")),
        w.confusable ? el("span", { class: "badge warn", title: `中文直觉：${w.confusable.zh}` }, "⚠ 同形异义") : null),
      el("td", {}, w.zh, w.confusable
        ? el("div", { class: "ex-zh" }, `日语义：${w.confusable.ja}｜中文陷阱：${w.confusable.zh}`)
        : null),
      el("td", {}, ex
        ? el("div", {}, el("span", { class: "jp" }, rubySpan(ex.ruby, "ja")),
          el("div", { class: "ex-zh" }, ex.zh))
        : el("span", { class: "ex-zh" }, "—")),
      el("td", {},
        w.audio ? audioBtn(w.audio) : el("button", { class: "play", title: "系统语音朗读", onclick: () => speak(w.w) }, "🗣"),
        el("button", { class: "play", title: "慢速", onclick: () => speak(w.r || w.w, { rate: 0.6 }) }, "🐢")),
    ));
  }
  view.append(el("div", { class: "card", style: "padding:8px 12px" }, table));

  // —— 2. 精读：对话式行（交替底色，1:1 参考站 .dialogue/.dline） ——
  view.append(secTitle(2, "精读", "ほんぶん"));
  const dialog = el("div", { class: "dialogue card" });
  unit.sentences.forEach((s, k) => {
    dialog.append(el("div", { class: `dline ${k % 2 ? "b" : "a"}` },
      el("span", { class: "sp" }, String(k + 1).padStart(2, "0")),
      el("span", {},
        el("span", { class: "jp" }, rubySpan(s.ruby, "ja")),
        el("span", { class: "zh" }, s.zh),
        el("span", { class: "row", style: "margin-top:4px" },
          s.audio
            ? audioBtn(s.audio)
            : el("button", { class: "play", title: "系统语音朗读", onclick: () => speak(s.ja) }, "🗣"),
          el("button", { class: "play", title: "慢速", onclick: () => speak(s.ja, { rate: 0.6 }) }, "🐢"),
          s.src === "tatoeba" ? el("span", { class: "badge" }, "Tatoeba") : null),
      ),
    ));
  });
  view.append(dialog);

  // —— 3. 语法框 ——
  view.append(secTitle(3, "语法", "ぶんぽう"));
  const gbox = el("div", { class: "card grammar-box" });
  if (!unit.grammar.length) {
    gbox.append(el("div", { class: "dim" }, "这一带的语法已经教完，剩下的是按难度推进的词汇课。"));
  }
  for (const g of unit.grammar) {
    const ex = g.examples?.[0];
    gbox.append(
      el("div", { class: "grow" },
        el("div", { class: "gpat jp" }, g.pattern),
        el("div", {}, g.formation ? el("span", { class: "badge" }, `接续：${g.formation}`) : null),
        el("div", { class: "gex jp" }, ex
          ? (ex.furigana ? el("span", { html: furiganaToRuby(ex.furigana) }) : ex.ja)
          : ""),
      ),
      g.zh?.note ? el("p", { class: "gnote" }, g.zh.note) : null,
    );
  }
  view.append(gbox);

  // —— 4. 提示框（同形异义 / 反例） ——
  const tips = [];
  for (const w of unit.words) {
    if (w.confusable) tips.push(`⚠ 「${w.w}」同形异义：日语义是「${w.confusable.ja}」，别按中文直觉理解成「${w.confusable.zh}」。`);
  }
  for (const g of unit.grammar) {
    for (const c of g.zh?.counter ?? []) tips.push(`反例/陷阱：${c}`);
    if (tips.length >= 3) break;
  }
  if (tips.length) {
    view.append(secTitle(4, "提示", "ワンポイント"));
    view.append(el("div", { class: "tip-box card" }, tips.slice(0, 3).map((t) => el("div", {}, t))));
  }

  // —— 5. 生活任务 ——
  view.append(secTitle(tips.length ? 5 : 4, "生活任务", "チャレンジ"));
  const taskBox = el("div", { class: "task-box card" },
    el("div", { class: "kicker" }, "チャレンジ"),
    el("h3", {}, "把今天学的用进生活"),
    el("p", {}, taskText(unit)),
  );
  const taskBtn = el("button", { class: "ghost" }, st.taskDone ? "✓ 已打卡" : "☐ 我完成了");
  if (st.taskDone) taskBtn.disabled = true;
  taskBtn.addEventListener("click", async () => {
    await markTask(unit.id);
    taskBtn.disabled = true;
    taskBtn.textContent = "✓ 已打卡";
    toast("生活任务已打卡");
  });
  taskBox.append(el("div", { class: "row", style: "margin-top:12px" }, taskBtn));
  view.append(taskBox);

  // —— 6. 练习（6 题型引擎） ——
  const exSec = secTitle(tips.length ? 6 : 5, "练习", "れんしゅう");
  view.append(exSec);
  const exHost = el("div", {});
  const exIntro = el("div", { class: "card" },
    el("div", { class: "row" },
      el("div", {},
        el("div", {}, `共 ${unit.drills.length} 题 · 活用 / 助词 / 中译日 / 排序 / 配对 / 听音 / 跟读`),
        el("div", { class: "dim small" }, `≥${PASS_SCORE}% 达标${st.best != null ? `　·　历史最好 ${st.best}%（${st.attempts} 次）` : ""}`)),
      el("div", { class: "spacer" }),
      el("button", { class: "primary", onclick: (e) => {
        e.target.closest(".card").remove();
        runExercises(exHost, unit.drills, { onFinish: async (pct) => {
          const r = await saveScore(unit.id, pct);
          toast(pct >= PASS_SCORE ? `达标！${pct}%` : `${pct}%，还差一点`);
          updateBadges();
        }});
      } }, "开始练习"),
    ),
  );
  view.append(exIntro, exHost);

  // —— 底部导航 ——
  const completeBtn = el("button", { class: "ghost" },
    done ? "已加入复习" : `完成本课，把 ${unit.words.length} 个词加入复习`);
  if (done) completeBtn.disabled = true;
  completeBtn.addEventListener("click", async () => {
    const r = await ensureUnitCards(unit.id, unit.words.map((w) => w.id));
    completeBtn.disabled = true;
    completeBtn.textContent = r.existed ? "这一课已经在复习里了" : `已加入 ${r.added} 张卡片`;
    toast(r.existed ? "已存在" : `+${r.added} 张卡`);
    updateBadges();
  });
  view.append(el("div", { class: "foot-nav" },
    prev ? el("a", { href: `#/unit/${prev.id}` }, `← ${prev.id}`) : el("span", {}),
    completeBtn,
    next ? el("a", { href: `#/unit/${next.id}` }, `${next.id} →`) : el("span", {}),
  ));
}

// 完成/打卡后刷新侧栏到期徽标（app.js 挂在 window 上）
function updateBadges() {
  window.__updateDue?.();
}

// OpenJLPT 的注音格式：{漢字|かんじ}
function furiganaToRuby(s) {
  const esc = (x) => x.replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;");
  return esc(s).replace(/\{([^|{}]+)\|([^}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
}
