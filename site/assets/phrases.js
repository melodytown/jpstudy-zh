// 短语手册（路由视图）：分类短语 + 过滤 + 逐句朗读
// 版式 1:1 对齐参考站 phrases 页（.phrase-cat / .phrase-row 体系）
import { el, getJSON, speak, furiganaToRuby } from "./lib.js";

export async function render(view) {
  const { phraseCats } = await getJSON("data/phrases.json");
  const total = phraseCats.reduce((n, c) => n + c.items.length, 0);

  view.append(
    el("div", { class: "kicker" }, "フレーズ · 短语"),
    el("h1", { class: "page" }, "短语手册"),
    el("div", { class: "dim", style: "margin-bottom:16px" },
      `${phraseCats.length} 个分类 · ${total} 条生活短语 · 汉字注音 · 点 🗣 朗读`),
    el("input", {
      class: "search-box", placeholder: "过滤：日文 / 中文 / 注记…",
      oninput: (e) => applyFilter(e.target.value),
    }),
    el("div", { id: "phrase-list" }),
  );

  const host = view.querySelector("#phrase-list");
  for (const cat of phraseCats) {
    const rows = el("div", { class: "phrase-cat" });
    for (const it of cat.items) {
      rows.append(el("div", {
        class: "phrase-row",
        "data-search": `${it.ja} ${it.zh} ${it.note ?? ""}`.toLowerCase(),
      },
        el("div", { style: "flex:1;min-width:0" },
          el("div", { class: "de jp" }, it.furigana ? el("span", { html: furiganaToRuby(it.furigana) }) : it.ja),
          el("div", { class: "zh" }, it.zh,
            it.note ? el("span", { class: "note" }, it.note) : null)),
        el("div", { class: "tools" },
          el("button", { class: "play", onclick: () => speak(it.ja) }, "🗣"),
          el("button", { class: "play", onclick: () => speak(it.ja, { rate: 0.6 }) }, "🐢")),
      ));
    }
    host.append(el("div", { class: "phrase-cat-block" },
      el("h2", {}, cat.title, el("span", { class: "de dim small" }, "　",
        cat.furigana ? el("span", { html: furiganaToRuby(cat.furigana) }) : cat.ja)),
      rows));
  }

  function applyFilter(q) {
    q = q.trim().toLowerCase();
    for (const block of host.querySelectorAll(".phrase-cat-block")) {
      let shown = 0;
      for (const row of block.querySelectorAll(".phrase-row")) {
        const hit = !q || row.dataset.search.includes(q);
        row.style.display = hit ? "" : "none";
        if (hit) shown++;
      }
      block.style.display = shown ? "" : "none";
    }
  }
}
