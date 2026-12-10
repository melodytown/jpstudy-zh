// 课详情（路由视图）
// 版式 1:1 对齐参考站 lesson 页：面包屑 → 黄导语 → 词汇表(四列) → 精读(对话式) →
// 语法框 → 提示框 → 生活任务卡 → 练习(6 题型引擎, ≥70% 达标) → 底部导航
import { el, getJSON, rubySpan, audioBtn, playAudio, toast, speak, furiganaToRuby } from "./lib.js";
import {
  ensureUnitCards, completedUnits, unitProgress, saveScore, markTask, PASS_SCORE,
} from "./srs.js";
import { runExercises } from "./exercises.js";
import { kanaGrid } from "./kana.js";

// 朗读列：词/例句 双轨播放组——有录音放录音，没录音退回系统语音；0.5× 慢速恒为系统语音。
const ICO_WORD = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICO_SENT = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3v4l4-4h9a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z"/><path d="M7.5 8.5h9M7.5 12h6"/></svg>';

function playTrack(label, ico, { audio, text, slow }) {
  return el("div", { class: "play-track" },
    audio
      ? el("button", { class: "play-btn", title: `播放${label}录音`, onclick: () => playAudio(audio) },
        el("span", { class: "ico", html: ico }), label)
      : el("button", { class: "play-btn tts", title: `${label}没有录音，用系统语音朗读`, onclick: () => speak(text) },
        el("span", { class: "ico", html: ico }), label),
    el("button", { class: "play-btn mini", title: `${label}慢速朗读（系统语音）`, onclick: () => speak(slow, { rate: 0.6 }) }, "0.5×"));
}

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

// —— u000 五十音入门课 ——
async function renderKana(view, unit, { prev, next, done, st }) {
  const kana = await getJSON("data/kana.json");
  document.title = `${unit.id} · ${unit.title}`;
  view.textContent = "";

  view.append(
    el("div", { class: "kicker" }, `UNIT 000 · 入门 · ${unit.level}`),
    el("h1", { class: "page" }, `第 000 课 · ${unit.title}`),
  );
  view.append(el("div", { class: "crumb" },
    el("a", { href: "#/units" }, "课程"), " › ",
    el("a", { href: "#/units" }, unit.level), " › ",
    el("span", {}, unit.id),
    el("div", { class: "spacer" }),
    done ? el("span", { class: "badge ok" }, "✓ 已完成") : null,
    st.passed ? el("span", { class: "badge ok" }, `达标 ${st.best}%`) : null,
    el("span", { class: "badge" }, "假名 104"),
  ));
  view.append(el("div", { class: "intro" },
    "学习平假名与片假名的认读与发音，为正式课程打基础。",
    `学完你将能做到：见假名能读、听发音能写；练习 ≥${PASS_SCORE}% 达标。`));

  // —— 1. 学习目标 ——
  view.append(secTitle(1, "学习目标", "めあて"));
  view.append(el("div", { class: "card" }, unit.goals.map((g) =>
    el("div", { class: "goal-row" },
      el("div", { class: "goal-ic" }, "✓"),
      el("div", {},
        el("b", {}, g.t),
        el("div", { class: "dim small", style: "margin-top:2px" }, g.d)),
    ))));

  // —— 2. 五十音图（分天进度） ——
  view.append(secTitle(2, "五十音图", "五十音図"));
  const DAYS = [
    { label: "第 1 天", gyo: new Set(["あ", "か", "さ", "た"]) },
    { label: "第 2 天", gyo: new Set(["な", "は", "ま", "や", "ら", "わ"]) },
    { label: "第 3 天", gyo: null }, // 全部（浊音/半浊音/拗音）
  ];
  const dayKey = "kanaDay";
  let day = Math.min(Math.max(Number(localStorage.getItem(dayKey) ?? 1), 1), 3);
  const dayBox = el("div", { class: "card" });
  const dayRow = el("div", { class: "row", style: "margin-bottom:10px" });
  const gridHost = el("div", {});
  const drawGrid = () => {
    for (const b of dayRow.children) b.classList.toggle("primary", Number(b.dataset.day) === day);
    gridHost.textContent = "";
    const cfg = DAYS[day - 1];
    gridHost.append(el("div", { class: "dim small", style: "margin-bottom:6px" },
      cfg.gyo ? `今天学 ${[...cfg.gyo].join("・")} 行（高亮），其余先浏览` : "今天学浊音・半浊音・拗音"));
    gridHost.append(kanaGrid(kana, { highlightGyo: cfg.gyo }));
  };
  DAYS.forEach((cfg, i) => {
    const b = el("button", { "data-day": i + 1 }, `${cfg.label}`);
    b.addEventListener("click", () => { day = i + 1; localStorage.setItem(dayKey, day); drawGrid(); });
    dayRow.append(b);
  });
  dayBox.append(dayRow, gridHost);
  drawGrid();
  view.append(dayBox);

  // —— 3. 认读练习 ——
  view.append(secTitle(3, "认读练习", "れんどく"));
  const exHost = el("div", {});
  view.append(el("div", { class: "card" },
    el("div", { class: "row" },
      el("div", {},
        el("div", {}, `共 ${unit.drills.length} 题 · 听音选假名 / 平片配对 / 音节拼读`),
        el("div", { class: "dim small" }, `≥${PASS_SCORE}% 达标${st.best != null ? `　·　历史最好 ${st.best}%（${st.attempts} 次）` : ""}`)),
      el("div", { class: "spacer" }),
      el("button", { class: "primary", onclick: (e) => {
        e.target.closest(".card").remove();
        runExercises(exHost, unit.drills, { onFinish: async (pct) => {
          await saveScore(unit.id, pct);
          toast(pct >= PASS_SCORE ? `达标！${pct}%` : `${pct}%，还差一点`);
          updateBadges();
        }});
      } }, "开始练习"),
    ),
  ), exHost);

  // —— 4. 发音要点 ——
  view.append(secTitle(4, "发音要点", "はつおん"));
  view.append(el("div", { class: "card" }, unit.tips.map((t) =>
    el("div", { class: "goal-row" },
      el("div", { class: "goal-ic jp" }, t.ic),
      el("div", {},
        el("b", {}, t.t),
        el("div", { class: "dim small", style: "margin-top:2px" }, t.d)),
    ))));

  // —— 底部导航 ——
  const completeBtn = el("button", { class: "ghost" }, done ? "✓ 已完成" : "完成本课");
  if (done) completeBtn.disabled = true;
  completeBtn.addEventListener("click", async () => {
    const r = await ensureUnitCards(unit.id, []);
    completeBtn.disabled = true;
    completeBtn.textContent = "✓ 已完成";
    toast(r.existed ? "已完成" : "本课已完成，进入下一课吧");
    updateBadges();
  });
  view.append(el("div", { class: "foot-nav" },
    prev ? el("a", { href: `#/unit/${prev.id}` }, `← ${prev.id}`) : el("span", {}),
    completeBtn,
    next ? el("a", { href: `#/unit/${next.id}` }, `${next.id} →`) : el("span", {}),
  ));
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

  // —— 000 号课：五十音入门（无词/语法，专用版式） ——
  if (unit.kind === "kana") return renderKana(view, unit, { prev, next, done, st });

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
        el("div", { class: "play-stack" },
          playTrack("词", ICO_WORD, { audio: w.audio, text: w.w, slow: w.r || w.w }),
          ex ? playTrack("例句", ICO_SENT, { audio: ex.audio, text: ex.ja, slow: ex.ja }) : null)),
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
