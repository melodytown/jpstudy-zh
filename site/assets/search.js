// 全局检索（路由视图）：词 / 语法 / 单元，150ms 防抖
// 版式 1:1 对齐参考站 search 页（.search-row 体系）
import { el, getJSON, playAudio, speak } from "./lib.js";

let timer = null;

export async function render(view) {
  const [wordsLite, grammar, index] = await Promise.all([
    getJSON("data/words-lite.json"),
    getJSON("data/grammar.json"),
    getJSON("data/index.json"),
  ]);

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

  function run(q) {
    q = q.trim().toLowerCase();
    results.textContent = "";
    if (!q) { results.append(el("div", { class: "dim" }, "输入关键词开始检索。")); return; }

    // 词：表面 / 读音 / 中文义
    const words = wordsLite.filter((w) =>
      w.w.toLowerCase().includes(q) || w.r?.toLowerCase().includes(q) || w.z?.toLowerCase().includes(q),
    ).slice(0, 30);
    // 语法：形式 / 中文讲解
    const gs = grammar.filter((g) =>
      g.pattern.toLowerCase().includes(q) || g.zh?.note?.toLowerCase().includes(q) || g.meaningEn?.toLowerCase().includes(q),
    ).slice(0, 15);
    // 单元：语法串 / 首词
    const us = index.filter((u) =>
      u.g.join(" ").toLowerCase().includes(q) || u.first?.toLowerCase().includes(q),
    ).slice(0, 15);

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
            w.a
              ? el("button", { class: "play", onclick: () => playAudio(w.a) }, "▶")
              : el("button", { class: "play", onclick: () => speak(w.w) }, "🗣"),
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
            el("div", { class: "sr-zh" }, g.zh?.note ?? g.meaningEn ?? "")),
          el("div", { class: "sr-side" }, el("span", { class: "badge" }, g.level ?? ""), g.unitId),
        ));
      }
    }
    if (us.length) {
      results.append(el("h2", {}, `单元　`, el("span", { class: "dim small" }, `${us.length} 条`)));
      for (const u of us) {
        results.append(el("a", { class: "search-row", href: `#/unit/${u.id}` },
          el("div", { class: "sr-main" },
            el("div", { class: "sr-de jp" }, u.g.join(" / ") || "词汇课"),
            el("div", { class: "sr-zh" }, `${u.first}…`)),
          el("div", { class: "sr-side" }, el("span", { class: "badge" }, u.level), u.id),
        ));
      }
    }
  }
}
