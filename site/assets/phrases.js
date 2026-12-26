// 短语手册（路由视图）：分类短语 + 过滤 + 逐句朗读
// 版式 1:1 对齐参考站 phrases 页（.phrase-cat / .phrase-row 体系）

import { el } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { furiganaToRuby } from "./components/ruby.js";
import { slowButton } from "./components/audio-button.js";
import { ensureTtsAudio, audioForText, playAudio, playText } from "./services/audio.js";
/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  const [{ phraseCats }] = await Promise.all([getJSON("data/phrases.json"), ensureTtsAudio()]);
  if (signal?.aborted) return;
  const total = phraseCats.reduce((n, c) => n + c.items.length, 0);

  view.append(
    el("div", { class: "kicker" }, "フレーズ · 短语"),
    el("h1", { class: "page" }, "短语手册"),
    el("div", { class: "dim", style: "margin-bottom:16px" },
      `${phraseCats.length} 个分类 · ${total} 条生活短语 · 汉字注音 · 点 🔊/🗣 朗读`),
    el("input", {
      class: "search-box", placeholder: "过滤：日文 / 中文 / 注记…",
      oninput: (e) => applyFilter(e.target.value),
    }),
    el("div", { id: "phrase-list" }),
  );

  const host = view.querySelector("#phrase-list");
  host.append(...phraseCats.map(phraseGroup));

  function applyFilter(q) {
    q = q.trim().toLowerCase();
    for (const block of host.querySelectorAll(".phrase-cat-block")) {
      if (!(block instanceof HTMLElement)) continue;
      let shown = 0;
      for (const row of block.querySelectorAll(".phrase-row")) {
        if (!(row instanceof HTMLElement)) continue;
        const hit = !q || row.dataset.search.includes(q);
        row.style.display = hit ? "" : "none";
        if (hit) shown++;
      }
      block.style.display = shown ? "" : "none";
    }
  }
}

function phraseGroup(cat) {
  const rows = el("div", { class: "phrase-cat" });
  for (const it of cat.items) {
    const file = it.audio || audioForText(it.ja);
    rows.append(el("div", {
      class: "phrase-row",
      "data-search": `${it.ja} ${it.zh} ${it.note ?? ""}`.toLowerCase(),
    },
      el("div", { style: "flex:1;min-width:0" },
        el("div", { class: "de jp" }, it.furigana ? el("span", { html: furiganaToRuby(it.furigana) }) : it.ja),
        el("div", { class: "zh" }, it.zh,
          it.note ? el("span", { class: "note" }, it.note) : null)),
      el("div", { class: "tools" },
        file
          ? el("button", { class: "play", title: "播放语音", onclick: () => playAudio(file) }, "🔊")
          : el("button", { class: "play", title: "系统语音朗读", onclick: () => playText(it.ja) }, "🗣"),
        slowButton(it.ja, file)),
    ));
  }
  return el("div", { class: "phrase-cat-block" },
    el("h2", {}, cat.title, el("span", { class: "de dim small" }, "　",
      cat.furigana ? el("span", { html: furiganaToRuby(cat.furigana) }) : cat.ja)),
    rows);
}

export function phrasePack(chapter) {
  const content = el("div");
  const pack = el("details", { class: "phrase-pack" },
    el("summary", {}, "本篇随身短语包 · " + chapter.scene), content);
  pack.addEventListener("toggle", async () => {
    if (!pack.open || content.childElementCount) return;
    content.textContent = "正在加载…";
    try {
      const [{ phraseCats }] = await Promise.all([getJSON("data/phrases.json"), ensureTtsAudio()]);
      content.replaceChildren(...phraseCats.filter(c => chapter.phraseCatIds.includes(c.id)).map(phraseGroup));
    } catch {
      content.textContent = "加载失败，收起后再打开可重试。";
    }
  });
  return pack;
}
