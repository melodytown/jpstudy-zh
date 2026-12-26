import { preferences } from "./storage/preferences.js";
// 听力库（路由视图）：TTS 发音的选择题与听写，词级 diff 对答案
// 版式 1:1 对齐参考站 listening 页（.lh-* 体系）

import { el, toast } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { rubySpan } from "./components/ruby.js";
import { ensureTtsAudio, audioForText, playText } from "./services/audio.js";
const LEVELS = ["全部", "N5", "N4", "N3", "N2", "N1"];
const TYPES = [["全部", "全部"], ["quiz", "选择题"], ["dictation", "听写"]];
const PAGE = 30;

function saveBest(id, pct) {
  const m = preferences.bestScores();
  m[id] = Math.max(m[id] ?? 0, pct);
  preferences.setBestScores(m);
}

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  const [items] = await Promise.all([getJSON("data/listening.json"), ensureTtsAudio()]);
  if (signal?.aborted) return;
  let level = "全部", type = "全部", shown = PAGE;
  const best = preferences.bestScores();

  view.append(
    el("div", { class: "kicker" }, "ちょうかい · 听力"),
    el("h1", { class: "page" }, "听力库"),
    el("div", { class: "dim", style: "margin-bottom:16px" },
      `${items.length} 个听力练习 · 优先播放内置自然语音 · 选择题与听写`),
  );

  const filters = el("div", { class: "lh-filters" });
  const listHost = el("div", { class: "lh-list" });
  const more = el("div", { class: "row", style: "justify-content:center;margin-top:18px" });

  for (const lv of LEVELS) {
    filters.append(el("button", {
      class: `lh-chip${lv === level ? " active" : ""}`,
      onclick: (e) => {
        level = lv; shown = PAGE;
        for (const c of filters.children) c.classList.toggle("active", c === e.target);
        draw();
      },
    }, lv));
  }
  filters.append(el("span", { class: "spacer" }));
  for (const [key, label] of TYPES) {
    filters.append(el("button", {
      class: `lh-chip${key === type ? " active" : ""}`,
      onclick: (e) => {
        type = key; shown = PAGE;
        for (const c of filters.children) c.classList?.toggle("active", c === e.target);
        draw();
      },
    }, label));
  }

  view.append(filters, listHost, more);

  function draw() {
    const list = items.filter((it) =>
      (level === "全部" || it.level === level) && (type === "全部" || it.type === type));
    listHost.textContent = "";
    more.textContent = "";
    if (!list.length) {
      listHost.append(el("div", { class: "empty-note" }, "这个筛选下没有练习"));
      return;
    }
    for (const it of list.slice(0, shown)) {
      listHost.append(it.type === "quiz" ? quizCard(it, best[it.id]) : dictCard(it, best[it.id]));
    }
    if (list.length > shown) {
      more.append(el("button", { onclick: () => { shown += PAGE; draw(); } },
        `加载更多（还有 ${list.length - shown} 个）`));
    }
  }
  draw();
}

function head(it, label) {
  return el("div", { class: "lh-head" },
    el("span", { class: `lh-badge lv-${it.level.toLowerCase()}` }, it.level),
    el("span", { class: "lh-type-tag" }, label),
    el("a", { class: "lh-type-tag", href: `#/unit/${it.unitId}` }, it.unitId),
  );
}

// —— 选择题：听音选义 ——
function quizCard(it, best) {
  const card = el("div", { class: "lh-card" }, head(it, "选择题 · 4选1"));
  const file = it.audio || audioForText(it.text);
  card.append(el("div", { class: "lh-play-row" },
    el("button", { class: "lh-play-btn", onclick: () => playText(it.text, { audio: file }) }, "▶ 播放"),
    el("button", { class: "lh-play-btn slow", onclick: () => playText(it.text, { audio: file, rate: file ? 0.7 : 0.6 }) }, "🐢 慢速"),
    el("button", {
      class: "lh-play-btn", onclick: (e) => {
        e.target.disabled = true;
        card.insertBefore(el("div", { class: "lh-transcript" },
          el("div", { class: "lh-transcript-text jp" }, rubySpan(it.ruby, "ja"))), card.querySelector(".lh-quiz"));
      },
    }, "显示原文"),
    best != null ? el("span", { class: "lh-best-badge" }, `最好 ${best}%`) : null,
  ));
  const quiz = el("div", { class: "lh-quiz" },
    el("div", { class: "lh-q-text" }, "你听到的句子是什么意思？"));
  const opts = el("div", { class: "lh-q-opts" });
  const fb = el("div", {});
  for (const o of it.options) {
    opts.append(el("button", {
      class: "lh-opt",
      onclick: (e) => {
        if (opts.dataset.answered) return;
        opts.dataset.answered = "1";
        const ok = o === it.answer;
        e.target.classList.add(ok ? "correct" : "wrong");
        if (!ok) [...opts.children].find((x) => x.textContent === it.answer)?.classList.add("correct");
        saveBest(it.id, ok ? 100 : 0);
        fb.append(el("div", { class: `lh-q-feedback ${ok ? "ok" : "no"}` },
          el("b", {}, ok ? "✓ 正确" : "✗ 不对"),
          el("span", { class: "jp" }, it.text),
          el("span", { class: "dim small" }, `　${it.answer}`)));
      },
    }, o));
  }
  quiz.append(opts, fb);
  card.append(quiz);
  return card;
}

// —— 听写：输入听到的句子，词级 diff 对答案 ——
function dictCard(it, best) {
  const card = el("div", { class: "lh-card" }, head(it, "听写"));
  const file = it.audio || audioForText(it.text);
  card.append(el("div", { class: "lh-play-row" },
    el("button", { class: "lh-play-btn", onclick: () => playText(it.text, { audio: file }) }, "▶ 播放"),
    el("button", { class: "lh-play-btn slow", onclick: () => playText(it.text, { audio: file, rate: file ? 0.7 : 0.6 }) }, "🐢 慢速"),
    best != null ? el("span", { class: "lh-best-badge" }, `最好 ${best}%`) : null,
  ));
  const input = el("textarea", {
    class: "lh-dict-input", rows: 2, placeholder: "把你听到的句子写在这里（假名或汉字都可以）",
  });
  const check = el("button", { class: "primary", style: "margin-top:10px" }, "检查");
  const result = el("div", { class: "lh-dict-result" });
  card.append(el("div", { class: "lh-dict" }, input, check, result));

  check.addEventListener("click", () => {
    const v = input.value.trim();
    if (!v) { toast("先写点什么"); return; }
    const { hit, score } = diffChars(it.text, v);
    const pct = Math.round(score * 100);
    saveBest(it.id, pct);
    result.textContent = "";
    result.append(
      el("div", { class: `lh-score-result ${pct >= 70 ? "ok" : "no"}` }, `${pct}% ${pct >= 70 ? "✓ 达标" : "再听几遍"}`),
      el("div", { class: "lh-dict-diff jp" },
        [...it.text].map((ch, i) => el("span", { class: `lh-word ${hit[i] ? "ok" : "no"}` }, ch))),
      el("div", { class: "lh-dict-orig" },
        el("span", { class: "jp" }, rubySpan(it.ruby, "ja")),
        el("span", { class: "dim small" }, it.zh)),
    );
    check.disabled = true;
    input.disabled = true;
  });
  return card;
}

// 字符级 LCS：标出原文每个字是否被写对，并给出正确率
function diffChars(target, input) {
  const n = target.length, m = input.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = target[i] === input[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const hit = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (target[i] === input[j]) { hit[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { hit, score: n ? hit.filter(Boolean).length / n : 1 };
}
