import { lessonTitle } from "./domain/curriculum.js";
// 全局检索（路由视图）：词 / 语法 / 单元，150ms 防抖
// 版式 1:1 对齐参考站 search 页（.search-row 体系）

import { el } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { wordButton } from "./components/audio-button.js";
import { searchIndex } from "./domain/search.js";

let indexes;

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  let timer;
  const [wordsLite, grammar, index] = await Promise.all([
    getJSON("data/words-lite.json"),
    getJSON("data/grammar.json"),
    getJSON("data/index.json"),
  ]);

  if (signal?.aborted) return;
  indexes ??= {
    words: searchIndex(wordsLite, w => [w.w, w.r, w.z]),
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

    if (words.length) {
      results.append(el("h2", {}, `词　`, el("span", { class: "dim small" }, `${words.length} 条`)));
      for (const w of words) {
        results.append(el("div", { class: "search-row" },
          el("div", { class: "sr-main" },
            el("div", { class: "sr-de jp" }, w.w, w.r ? el("span", { class: "dim small" }, `　${w.r}`) : null,
              w.p ? el("span", { class: "badge" }, `音调 ${w.p}`) : null),
            el("div", { class: "sr-zh" }, w.z)),
          el("div", { class: "sr-side" },
            el("span", { class: "badge" }, w.l ?? ""),
            wordButton(w),
            w.u ? el("a", { href: `#/unit/${w.u}` }, w.u) : null),
        ));
      }
    }
    if (gs.length) {
      results.append(el("h2", {}, `语法　`, el("span", { class: "dim small" }, `${gs.length} 条`)));
      for (const g of gs) {
        results.append(el("a", { class: "search-row", href: `#/grammar/${g.id}` },
          el("div", { class: "sr-main" },
            el("div", { class: "sr-de jp" }, g.pattern),
            el("div", { class: "sr-zh" }, g.zh?.note ?? "")),
          el("div", { class: "sr-side" }, el("span", { class: "badge" }, g.level ?? ""), g.unitId),
        ));
      }
    }
    if (us.length) {
      results.append(el("h2", {}, `单元　`, el("span", { class: "dim small" }, `${us.length} 条`)));
      for (const u of us) {
        results.append(el("a", { class: "search-row", href: `#/unit/${u.id}` },
          el("div", { class: "sr-main" },
            el("div", { class: "sr-de jp" }, lessonTitle(u)),
            el("div", { class: "sr-zh" }, `${u.first}…`)),
          el("div", { class: "sr-side" }, el("span", { class: "badge" }, u.level), u.id),
        ));
      }
    }
  }
}
