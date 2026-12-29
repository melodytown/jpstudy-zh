import { phrasePack } from "./phrases.js";
import { stageName, lessonTitle } from "./domain/curriculum.js";
import { preferences } from "./storage/preferences.js";
// 课详情（路由视图）
// 版式 1:1 对齐参考站 lesson 页：面包屑 → 黄导语 → 词汇表(四列) → 精读(对话式) →
// 语法框 → 提示框 → 生活任务卡 → 练习(7 题型引擎, ≥70% 达标) → 底部导航
import { el, toast } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { rubySpan, furiganaToRuby } from "./components/ruby.js";
import { slowButton, audioBtn } from "./components/audio-button.js";
import { ensureTtsAudio, audioForText, playAudio, playAudioSequence, playText } from "./services/audio.js";
import { speak } from "./services/tts.js";
import { progressForUnit, ensureUnitCards, saveScore, markTask } from "./domain/progress.js";
import { PASS_SCORE } from "./domain/exercise.js";
import { runExercises } from "./exercises.js";
import { posLabel } from "./chinese.js";
import { shops } from "./domain/market.js";
import { marketScene } from "./components/market.js";
import { stops as railStops } from "./domain/rail.js";
import { town } from "./domain/aoba.js";
import { exhibit } from "./domain/exhibit.js";
import { tea } from "./domain/tea.js";
import { radio } from "./domain/radio.js";
import { detour } from "./domain/detour.js";
import { north } from "./domain/north.js";
import { coastStops } from "./domain/coast.js";
import { coastScene } from "./components/coast.js";
import { railScene } from "./components/rail.js";
import { mioScene } from "./components/mio.js";
import { kanaGrid } from "./kana.js";

// 朗读列：词/例句 双轨播放——有录音放录音，没录音退回系统语音。
const ICO_WORD = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICO_SENT = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3v4l4-4h9a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z"/><path d="M7.5 8.5h9M7.5 12h6"/></svg>';

function playBtn(label, ico, { audio, text }) {
  const file = audio || audioForText(text);
  return file
    ? el("button", { class: "play-btn", title: `播放${label}语音`, onclick: () => playAudio(file) },
      el("span", { class: "ico", html: ico }), label)
    : el("button", { class: "play-btn tts", title: `${label}没有录音，用系统语音朗读`, onclick: () => speak(text) },
      el("span", { class: "ico", html: ico }), label);
}

// 词性 chip：按「・」首段归类（名/代 → 名，*動 → 动，*形/連体 → 形，其余中性）
function posChip(pos) {
  const head = String(pos ?? "").split("・")[0];
  const cls = /[動]/.test(head) ? "v" : /[形]/.test(head) || head === "連体" ? "adj" : /[名代]/.test(head) ? "n" : "other";
  return el("span", { class: `chip ${cls}`, title: posLabel(pos ?? "词") }, posLabel(head || "词"));
}

function secTitle(n, zh, de) {
  return el("div", { class: "sec-title" },
    el("span", { class: "n" }, String(n)),
    el("span", {}, zh),
    el("em", { class: "de" }, ` ${de}`));
}

function appendFooter(view, prev, completeBtn, next) {
  view.append(el("div", { class: "foot-nav" },
    prev ? el("a", { href: `#/unit/${prev.id}` }, `← ${prev.id}`) : el("span", {}),
    completeBtn,
    next ? el("a", { href: `#/unit/${next.id}` }, `${next.id} →`) : el("span", {}),
  ));
}

function appendPractice(view, unit, st, { signal, updateDue }) {
  const topics = unit.kind === "kana"
    ? "听音选假名 / 平片配对 / 音节拼读"
    : unit.lesson ? (unit.lesson.chunks ? "拼句 / " : "") + "情境判断 / 听懂回答 / 对话接续 / 配对 / 跟读 / 中译日" : "读懂语境 / 活用 / 助词 / 排序 / 配对 / 听音 / 跟读 / 中译日";
  const history = st.best != null ? `　·　历史最好 ${st.best}%（${st.attempts} 次）` : "";
  const host = el("div");
  const intro = el("div", { class: "card" },
    el("div", { class: "row" },
      el("div", {},
        el("div", {}, `共 ${unit.drills.length} 题 · ${topics}`),
        el("div", { class: "dim small" }, `≥${PASS_SCORE}% 达标${history}`)),
      el("div", { class: "spacer" }),
      el("button", { class: "primary", onclick: () => {
        intro.remove();
        runExercises(host, unit.drills, { signal, onFinish });
      } }, "开始练习"),
    ),
  );
  view.append(intro, host);

  async function onFinish(pct) {
    try {
      await saveScore(unit.id, pct);
    } catch {
      if (!signal?.aborted) toast("本次练习成绩未能保存");
      return;
    }
    if (signal?.aborted) return;
    toast(pct >= PASS_SCORE ? `达标！${pct}%` : `${pct}%，还差一点`);
    updateDue?.();
  }
}

// —— u000 五十音入门课 ——
async function renderKana(view, unit, { scene, prev, next, done, st, signal, updateDue, stage, chapter }) {
  const kana = await getJSON("data/kana.json");
  if (signal?.aborted) return;
  document.title = `${unit.id} · ${unit.title}`;
  view.textContent = "";

  view.append(
    el("div", { class: "kicker" }, stageName(stage) + " · " + chapter.title),
    el("h1", { class: "page" }, `第 000 课 · ${unit.title}`),
  );
  view.append(el("div", { class: "crumb" },
    el("a", { href: "#/units" }, "课程"), " › ",
    el("a", { href: "#/units/" + chapter.id }, chapter.title), " › ",
    el("span", {}, unit.id),
    el("div", { class: "spacer" }),
    done ? el("span", { class: "badge ok" }, "✓ 已完成") : null,
    st.passed ? el("span", { class: "badge ok" }, `达标 ${st.best}%`) : null,
    el("span", { class: "badge" }, "假名 104"),
  ));
  if (scene) view.append(scene);

  if (unit.signs) view.append(signBoard(unit));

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
  let day = preferences.kanaDay();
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
    b.addEventListener("click", () => { day = i + 1; preferences.setKanaDay(day); drawGrid(); });
    dayRow.append(b);
  });
  dayBox.append(dayRow, gridHost);
  drawGrid();
  view.append(dayBox);

  // —— 3. 认读练习 ——
  view.append(secTitle(3, "认读练习", "れんどく"));
  appendPractice(view, unit, st, { signal, updateDue });

  // —— 4. 发音要点 ——
  view.append(secTitle(4, "发音要点", "はつおん"));
  view.append(el("div", { class: "card" }, unit.tips.map((t) =>
    el("div", { class: "goal-row" },
      el("div", { class: "goal-ic jp" }, t.ic),
      el("div", {},
        el("b", {}, t.t),
        el("div", { class: "dim small", style: "margin-top:2px" }, t.d)),
    ))));

  view.append(phrasePack(chapter));
  view.append(secTitle(5, "生活任务", "チャレンジ"));
  appendTask(view, unit, chapter, st, signal);

  // —— 底部导航 ——
  const completeBtn = el("button", { class: "ghost" }, done ? "✓ 已完成" : "完成本课");
  if (done) completeBtn.disabled = true;
  completeBtn.addEventListener("click", async () => {
    const r = await ensureUnitCards(unit.id, []);
    if (signal?.aborted) return;
    completeBtn.disabled = true;
    completeBtn.textContent = "✓ 已完成";
    toast(r.existed ? "已完成" : `本课已完成${r.checkedIn ? "，今日已自动打卡" : ""}，进入下一课吧`);
    updateDue?.();
  });
  appendFooter(view, prev, completeBtn, next);
}

function signBoard({ signs, caption, layout = "" }) {
  return el("div", { class: `station-signs ${layout}`, style: `--sign-count:${signs.length}` },
    el("div", { class: "sign-caption" }, caption + "　·　点按听读音"),
    signs.map(([arrow, word, kana, zh]) => el("button", {
      class: "station-sign",
      onclick: () => playText(kana, { audio: audioForText(word) || audioForText(kana) }),
    },
      el("span", { class: "direction" }, arrow),
      el("span", { class: "jp" }, word, kana === word ? null : el("small", {}, kana)),
      el("span", {}, zh))));
}

function wordGroup(title, words) {
  return el("section", { class: "lesson-group" },
    el("h3", {}, title),
    el("div", { class: "lesson-words" }, words.map(w =>
      el("button", { class: "lesson-word", title: "朗读 " + w.w,
        onclick: () => playText(w.w, { audio: w.audio || audioForText(w.w) || audioForText(w.r) }) },
        el("b", { class: "jp" }, w.w),
        el("span", { class: "dim small" }, w.r !== w.w && !/[a-z]/i.test(w.r) ? w.r : "", "　▶"),
        el("span", { class: "small" }, w.zh)))));
}

function starterVocabulary(unit) {
  const { groups } = unit.lesson;
  if (groups) {
    let start = 0;
    return groups.map(([title, count]) => {
      const group = wordGroup(title, unit.words.slice(start, start + count));
      start += count;
      return group;
    });
  }
  const core = unit.words.filter(w => w.inDialogue);
  const extra = unit.words.filter(w => !core.includes(w));
  if (!core.length) return [wordGroup("本课新词", unit.words)];
  return [wordGroup("对话里的新词", core),
    extra.length ? el("details", { class: "lesson-extra" }, el("summary", {}, "展开本课其他新词"),
      wordGroup("拓展词汇", extra)) : null].filter(Boolean);
}

function dialogueBox(lines, roles = false, speakers = null) {
  const dialog = el("div", { class: "dialogue card" });
  if (roles) {
    dialog.classList.add("hide-translation");
    const toggle = el("button", { class: "ghost small", onclick: () => {
      const hidden = dialog.classList.toggle("hide-translation");
      toggle.textContent = hidden ? "显示中文" : "遮住中文";
    } }, "显示中文");
    const lineFiles = lines.map((s) => s.audio || audioForText(s.ja));
    const allHaveAudio = lineFiles.length > 0 && lineFiles.every(Boolean);
    dialog.append(el("div", { class: "row" }, speakers
      ? el("button", {
        class: "ghost small",
        onclick: () => allHaveAudio ? playAudioSequence(lineFiles) : speak(lines.map(s => s.ja).join(" ")),
      }, "▶ 听完整对话")
      : "先听一遍，再和同伴交换角色。", toggle));
  }
  if (speakers) {
    dialog.classList.add("role-dialogue");
    const choose = el("div", { class: "row role-choice", "aria-label": "选择对话角色", role: "group" });
    const note = el("div", { class: "small dim", "aria-live": "polite" });
    function selectRole(role) {
      [...choose.children].forEach((b, i) => b.setAttribute("aria-pressed", String(role === i - 1)));
      dialog.querySelectorAll(".dline").forEach((line, k) => {
        line.classList.toggle("your-turn", k % 2 === role);
      });
      note.textContent = role < 0 ? "选一个角色，试着接下一句。" : "先看情境，试着接话。可以打开中文提示，说完再核对日文。";
    }
    ["看原文", ...speakers.map(name => name === "你" ? "我来接话" : "扮演" + name)].forEach((label, i) =>
      choose.append(el("button", { class: "small", onclick: () => selectRole(i - 1) },
        label)));
    dialog.append(choose, note);
    selectRole(-1);
  }
  lines.forEach((s, k) => {
    const lineAudio = s.audio || audioForText(s.ja);
    const line = el("div", { class: `dline ${k % 2 ? "b" : "a"}` },
      el("span", { class: "sp" }, speakers?.[k % 2] ?? (roles ? (k % 2 ? "乙" : "甲") : String(k + 1).padStart(2, "0"))),
      el("span", { class: "line-body" },
        el("span", { class: "jp" }, rubySpan(s.ruby, "ja")),
        el("span", { class: "zh" }, s.zh),
        el("span", { class: "row", style: "margin-top:4px" },
          lineAudio ? audioBtn(lineAudio) : el("button", { class: "play", title: "朗读", onclick: () => speak(s.ja) }, "🗣"),
          slowButton(s.ja, lineAudio),
          s.src === "tatoeba" ? el("span", { class: "badge" }, "Tatoeba") : null)));
    if (speakers) line.append(el("span", { class: "turn-prompt" },
      el("span", { class: "zh" }, s.zh),
      el("button", { class: "turn-reveal ghost small",
        onclick: () => line.classList.remove("your-turn") }, "轮到你了 · 核对原句")));
    dialog.append(line);
  });
  return dialog;
}

function starterLesson(view, unit, chapter, st, signal) {
  const lesson = unit.lesson;
  if (lesson.signs && !Object.hasOwn(shops, unit.id) && !Object.hasOwn(railStops, unit.id) && !Object.hasOwn(coastStops, unit.id) && (!Object.hasOwn(town, unit.id) || Object.hasOwn(radio, unit.id) || Object.hasOwn(tea, unit.id))) view.append(signBoard(lesson));
  view.append(secTitle(1, "情境对话", "会話"), dialogueBox(unit.sentences.slice(0, lesson.turns), true, lesson.roles),
    secTitle(2, "从对话学表达", "表現"),
    el("div", { class: "card grammar-box" }, el("p", {}, lesson.tip),
      el("div", { class: "row" }, unit.grammar.map(g =>
        el("a", { class: "btn jp", href: "#/grammar/" + g.id }, g.pattern + " ↗")))),
    secTitle(3, "本课新词", "単語"), ...starterVocabulary(unit),
    phrasePack({ ...chapter, scene: lesson.title, phraseCatIds: lesson.phraseCatIds }));
  if (unit.sentences.length > lesson.turns) {
    view.append(el("details", { class: "lesson-extra" },
      el("summary", {}, "跨课复习 · 已学词精读"),
      dialogueBox(unit.sentences.slice(lesson.turns))));
  }
  view.append(secTitle(4, "生活任务", "チャレンジ"));
  appendTask(view, unit, chapter, st, signal);
  view.append(secTitle(5, "情境练习", "練習"));
}

function regularLesson(view, unit, chapter, st, signal, index, pos) {
  const f = unit.focus;
  if (f) {
    view.append(el("div", { class: "card lesson-focus" },
      el("div", { class: "kicker" }, f.review ? "换个语境再试一次" : "先听例句，猜一猜意思"),
      el("p", { class: "jp" }, f.furigana ? el("span", { html: furiganaToRuby(f.furigana) }) : f.ja),
      el("div", { class: "row" }, playBtn("朗读", ICO_SENT, { audio: null, text: f.ja }), slowButton(f.ja)),
      el("details", {}, el("summary", {}, "查看中文"), f.zh)));
  }
  view.append(secTitle(1, "从例句学表达", "表現"));
  const gbox = el("div", { class: "card grammar-box" });
  if (!unit.grammar.length) {
    const last = index.slice(0, pos).reverse().find(u => u.g.length);
    gbox.append(el("div", {}, "场景巩固 · 试着用本课新词改写上一课的例句。 ",
      el("a", { href: "#/unit/" + last.id }, "回顾 " + last.g.join(" / ") + " →")));
  }
  for (const g of unit.grammar) {
    const ex = g.examples?.[0];
    gbox.append(
      el("div", { class: "grow" },
        el("a", { class: "gpat jp", href: "#/grammar/" + g.id }, g.pattern + " ↗"),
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
    view.append(secTitle(2, "提示", "ワンポイント"));
    view.append(el("div", { class: "tip-box card" }, tips.slice(0, 3).map((t) => el("div", {}, t))));
  }

  let step = tips.length ? 3 : 2;
  view.append(secTitle(step++, "生活任务", "チャレンジ"));
  appendTask(view, unit, chapter, st, signal);

  view.append(phrasePack(chapter));
  // —— 1. 新词：四列词汇表 ——
  view.append(secTitle(step++, "本课词汇", "たんご"));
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
          playBtn("词", ICO_WORD, { audio: w.audio, text: w.w }),
          ex ? playBtn("例句", ICO_SENT, { audio: ex.audio, text: ex.ja }) : null)),
    ));
  }
  view.append(el("div", { class: "card", style: "padding:8px 12px" }, table));
  // —— 2. 精读：对话式行（交替底色，1:1 参考站 .dialogue/.dline） ——
  view.append(secTitle(step++, "跨课复习与精读", "ほんぶん"));
  view.append(dialogueBox(unit.sentences));

  view.append(secTitle(step, "练习", "れんしゅう"));
}

// 任务区单独练习，原路牌和练习答案始终保持一致。
function signChallenge(lesson) {
  const { indices: [a, b], answers } = lesson.swap;
  const signs = lesson.signs.map(row => row.slice());
  const field = el("div", { class: "sign-challenge" });
  const board = el("div", { "aria-live": "polite" }, signBoard(lesson));
  const solution = el("details", { hidden: "" },
    el("summary", {}, "查看参考答案"),
    answers.map(text => el("button", { class: "ghost jp", onclick: () => playText(text) }, text, " ▶")));
  const toggle = el("button", { class: "ghost", onclick: () => {
    [signs[a][0], signs[b][0]] = [signs[b][0], signs[a][0]];
    const changed = signs[a][0] !== lesson.signs[a][0];
    toggle.textContent = changed ? "还原指示牌" : "对调两个箭头";
    solution.open = false;
    solution.hidden = !changed;
    board.replaceChildren(signBoard({ signs, caption: changed ? "方向已变 · 试着说一说" : lesson.caption }));
  } }, "对调两个箭头");
  field.append(board, toggle, solution);
  return field;
}

function appendTask(view, unit, chapter, st, signal) {
  const taskBox = el("div", { class: "task-box card" },
    el("div", { class: "kicker" }, "チャレンジ"),
    el("h3", {}, unit.lesson?.title ?? unit.focus?.title ?? chapter.scene),
    unit.focus
      ? el("p", {}, unit.focus.task ?? ("先遮住日文，根据「" + unit.focus.zh + "」复述例句。再用「" + unit.focus.pattern + "」改说一件和自己有关的事。"))
      : el("p", {}, unit.lesson?.task ?? chapter.lifeTasks[(unit.index - Number(chapter.unitRange[0].slice(1))) % chapter.lifeTasks.length]),
  );
  if (unit.lesson?.swap) taskBox.append(signChallenge(unit.lesson));
  if (unit.lesson?.model) {
    const model = unit.lesson.model;
    const modelAudio = audioForText(model);
    taskBox.append(el("details", { class: "task-model" },
      el("summary", {}, "说完再核对 · 参考说法"),
      el("p", { class: "jp" }, model),
      el("button", { class: "ghost small", onclick: () => playText(model, { audio: modelAudio }) }, "▶ 听示范"), slowButton(model, modelAudio)));
  }
  const taskBtn = el("button", { class: "ghost" }, st.taskDone ? "✓ 已打卡" : "☐ 我完成了");
  if (st.taskDone) taskBtn.disabled = true;
  taskBtn.addEventListener("click", async () => {
    await markTask(unit.id);
    if (signal?.aborted) return;
    taskBtn.disabled = true;
    taskBtn.textContent = "✓ 已打卡";
    toast("生活任务已打卡");
  });
  taskBox.append(el("div", { class: "row", style: "margin-top:12px" }, taskBtn));
  view.append(taskBox);
}

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { id = "u001", signal, updateDue, summary } = {}) {
  const [unit, index, st, { stages }, scene] = await Promise.all([
    getJSON(`data/units/${id}.json`),
    getJSON("data/index.json"),
    progressForUnit(id, summary),
    getJSON("data/curriculum-stages.json"),
    Object.hasOwn(shops, id) ? marketScene(id, signal)
      : Object.hasOwn(railStops, id) ? railScene(id, signal)
      : Object.hasOwn(coastStops, id) ? coastScene(id, signal)
      : Object.hasOwn(exhibit, id) ? import("./components/exhibit-lesson.js").then(m => m.exhibitScene(id, signal))
      : (Object.hasOwn(radio, id) || Object.hasOwn(tea, id)) ? import("./components/radio-lesson.js").then(m => m.radioScene(id, signal))
      : (Object.hasOwn(north, id) || Object.hasOwn(detour, id)) ? import("./components/north-lesson.js").then(m => m.northScene(id, signal))
      : Object.hasOwn(town, id) ? import("./components/aoba-lesson.js").then(m => m.aobaScene(id, signal))
      : mioScene(id, signal),
    ensureTtsAudio(),
  ]);
  const pos = index.findIndex((u) => u.id === id);
  const prev = index[pos - 1];
  const next = index[pos + 1];
  if (signal?.aborted) return;
  const done = st.done && !st.inferred;
  const entry = index[pos];
  const stage = stages.find(s => s.chapters.some(c => c.id === entry.chapterId));
  const chapter = stage.chapters.find(c => c.id === entry.chapterId);

  // —— 000 号课：五十音入门（无词/语法，专用版式） ——
  if (unit.kind === "kana") return renderKana(view, unit, { scene, prev, next, done, st, signal, updateDue, stage, chapter });

  const title = lessonTitle(entry);
  document.title = `${unit.id} · ${title}`;
  view.textContent = "";

  // —— 头部：kicker + 大标题 + 面包屑 ——
  view.append(
    el("div", { class: "kicker" }, stageName(stage) + " · " + stage.ja + "　≈ " + unit.level),
    el("h1", { class: "page" }, title),
  );
  const crumb = el("div", { class: "crumb" },
    el("a", { href: "#/units" }, "课程"), " › ",
    el("a", { href: "#/units/" + chapter.id }, chapter.title), " › ",
    el("span", {}, unit.id),
    el("div", { class: "spacer" }),
    done ? el("span", { class: "badge ok" }, "✓ 已完成") : null,
    st.passed ? el("span", { class: "badge ok" }, `达标 ${st.best}%`) : null,
    el("span", { class: "badge" }, `新词 ${unit.words.length}`),
  );
  view.append(crumb);

  // 有互动开场时收起目标，随时可展开查看。
  if (scene) view.append(scene);
  const intro = el("div", { class: "intro" },
    unit.lesson?.goal ?? (unit.focus?.task ? "先听例句，想一想怎么开口。" + unit.focus.task : "本课练习「" + entry.scene + "」。先听下面的例句，再试着用自己的话复述。"),
    unit.lesson ? `对话 ${unit.lesson.turns} 句，学习 ${unit.grammar.length} 个表达，含拓展词共 ${unit.words.length} 词。` :
      `本课 ${unit.words.length} 个新词、${unit.grammar.length} 个新语法点、${unit.sentences.length} 句精读。`,
    st.inferred ? "本课词汇已全部复习，进度为推定完成。学完本课后可确认语法覆盖。" :
      st.known ? "其中已学 " + st.known + " 词。" : "");
  view.append(scene ? el("details", { class: "mio-goal" },
    el("summary", {}, "本课目标 · " + unit.lesson.turns + " 句对话" + (st.inferred ? " · 推定完成" : "")), intro) : intro);

  if (unit.lesson) starterLesson(view, unit, chapter, st, signal);
  else regularLesson(view, unit, chapter, st, signal, index, pos);
  appendPractice(view, unit, st, { signal, updateDue });
  if (chapter.mission && chapter.unitRange[1] === id) {
    view.append(el("a", { class: "chapter-challenge mission-entry", href: "#/challenge/" + chapter.id },
      el("span", { class: "goshuin-seal mini jp" }, chapter.stamp),
      el("div", { class: "cc-body" }, el("b", {}, "篇末挑战 · " + chapter.mission),
        el("div", { class: "dim small" }, "带上刚学的表达，完成 8 步现场任务 →"))));
  }

  // —— 底部导航 ——
  const completeBtn = el("button", { class: "ghost" },
    done ? "已加入复习" : st.inferred ? "确认学完本课" : `完成本课，把 ${unit.words.length} 个词加入复习`);
  if (done) completeBtn.disabled = true;
  completeBtn.addEventListener("click", async () => {
    const r = await ensureUnitCards(unit.id, unit.words.map((w) => w.id));
    if (signal?.aborted) return;
    completeBtn.disabled = true;
    completeBtn.textContent = r.existed || !r.added ? "✓ 已完成" : `已加入 ${r.added} 张卡片`;
    toast(r.added ? `已加入 ${r.added} 张卡片` : "已确认完成，保留原复习进度");
    updateDue?.();
  });
  appendFooter(view, prev, completeBtn, next);
}
