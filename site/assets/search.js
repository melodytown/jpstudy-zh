import { lessonTitle } from "./domain/curriculum.js";
// 全局检索（路由视图）：词 / 语法 / 单元，150ms 防抖
// 版式 1:1 对齐参考站 search 页（.search-row 体系）

import { el } from "./core/dom.js";
import { getCatalog, getJSON } from "./core/resources.js";
import { wordButton } from "./components/audio-button.js";
import { searchIndex } from "./domain/search.js";

let indexes;

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  let timer;
  const [wordsLite, grammar, index] = await Promise.all([
    getJSON("data/words-lite.json"),
    getJSON("data/grammar.json"),
    getCatalog(),
  ]);

  if (signal?.aborted) return;
  indexes ??= {
    words: searchIndex(wordsLite, w => [w.w, w.r, w.z], true),
    grammar: searchIndex(grammar, g => [g.pattern, g.zh?.note, g.meaningEn]),
    units: searchIndex(index, u => [u.id, u.scene, u.g.join(" "), u.first]),
  };
  view.append(
    el("div", { class: "kicker" }, "けんさく · 检索"),
    el("h1", { class: "page" }, "检索"),
    el("input", {
      class: "search-box", placeholder: "搜词（汉字/假名/中文）、语法、单元…",
      oninput: (e) => {
        clearTimeout(timer);
        const q = e.target.value;
        timer = setTimeout(() => run(q), 150);
      },
    }),
    el("div", { id: "results", class: "dim" }, "输入关键词开始检索。"),
  );
  const results = view.querySelector("#results");

  return () => clearTimeout(timer);

  function run(q) {
    q = q.trim().toLowerCase();
    results.textContent = "";
    if (!q) { results.append(el("div", { class: "dim" }, "输入关键词开始检索。")); return; }

    const words = indexes.words(q, 30);
    const gs = indexes.grammar(q, 15);
    const us = indexes.units(q, 15);

    if (!words.length && !gs.length && !us.length) {
      results.append(el("div", { class: "empty-note" }, `「${q}」没有匹配结果`));
      return;
    }

    function heading(label, count) {
      results.append(el("h2", {}, label + "　", el("span", { class: "dim small" }, count + " 条")));
    }
    function link(href, title, note, level, id) {
      results.append(el("a", { class: "search-row", href },
        el("div", { class: "sr-main" },
          el("div", { class: "sr-de jp" }, title),
          el("div", { class: "sr-zh" }, note)),
        el("div", { class: "sr-side" }, el("span", { class: "badge" }, level ?? ""), id)));
    }
    if (words.length) {
      heading("词", words.length);
      for (const w of words) {
        results.append(el("div", { class: "search-row" },
          el("div", { class: "sr-main" },
            el("div", { class: "sr-de jp" }, w.w, w.r ? el("span", { class: "dim small" }, `　${w.r}`) : null,
              w.p ? el("span", { class: "badge" }, `音调 ${w.p}`) : null),
            el("div", { class: "sr-zh" }, w.z)),
          el("div", { class: "sr-side" },
            el("span", { class: "badge" }, w.l ?? ""),
            wordButton(w),
            w.u ? el("a", { href: `#/unit/${w.u}/${w.i}` }, w.u) : null),
        ));
      }
    }
    if (gs.length) heading("语法", gs.length);
    for (const g of gs) link("#/grammar/" + g.id, g.pattern, g.zh?.note ?? "", g.level, g.unitId);
    if (us.length) heading("单元", us.length);
    for (const u of us) link("#/unit/" + u.id, lessonTitle(u), u.first + "…", u.level, u.id);
  }
}
