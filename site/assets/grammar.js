// 语法手册（路由视图）：全部语法点手风琴 + 过滤 + 收藏星 + 深链 #/grammar/:id
// 版式 1:1 对齐参考站 grammar 页（.acc 手风琴体系）
import { el, getJSON, furiganaToRuby, speak } from "./lib.js";
import { favHas, favToggle } from "./fav.js";

export async function render(view, { id } = {}) {
  const list = await getJSON("data/grammar.json");

  view.append(
    el("div", { class: "kicker" }, "ぶんぽう · 语法手册"),
    el("h1", { class: "page" }, "语法手册"),
    el("div", { class: "dim", style: "margin-bottom:16px" },
      `${list.length} 条语法 · 按课程首次出现排序 · 点星标收藏`),
    el("input", {
      class: "search-box", placeholder: "过滤：形式 / 中文讲解 / 例句…",
      oninput: (e) => applyFilter(e.target.value),
    }),
    el("div", { id: "grammar-list" }),
  );

  const host = view.querySelector("#grammar-list");
  list.forEach((g, k) => host.append(accItem(g, k)));

  function applyFilter(q) {
    q = q.trim().toLowerCase();
    let shown = 0;
    for (const item of host.children) {
      const hit = !q || item.dataset.search.includes(q);
      item.style.display = hit ? "" : "none";
      if (hit) shown++;
    }
    let note = host.querySelector(".empty-note");
    if (!shown) {
      if (!note) host.append(el("div", { class: "empty-note" }, "没有匹配的语法点"));
    } else if (note) note.remove();
  }

  // 深链：#/grammar/:id 打开并滚动到该条
  if (id) {
    const target = host.querySelector(`[data-gid="${CSS.escape(id)}"]`);
    if (target) {
      target.classList.add("open");
      target.scrollIntoView({ block: "center" });
    }
  }
}

function accItem(g, k) {
  const body = el("div", { class: "acc-body" },
    el("div", { style: "padding:18px 24px" },
      el("div", { class: "row" },
        g.formation ? el("span", { class: "badge" }, `接续：${g.formation}`) : null,
        ...(g.tags ?? []).map((t) => el("span", { class: "badge" }, t)),
        el("a", { class: "btn ghost small", href: `#/unit/${g.unitId}` }, `去 ${g.unitId} 学这一课`),
      ),
      g.zh?.note ? el("p", { style: "margin-top:12px" }, g.zh.note) : null,
      g.zh?.counter?.length
        ? el("p", { class: "small", style: "margin-top:10px" },
          el("strong", {}, "反例/陷阱："),
          el("span", { class: "dim" }, g.zh.counter.join("；")))
        : null,
      g.meaningEn ? el("p", { class: "dim small", style: "margin-top:10px" }, g.meaningEn) : null,
      ...(g.examples ?? []).map((ex) => el("div", { class: "sentence", style: "margin-top:10px" },
        el("div", { class: "ja jp" }, ex.furigana ? el("span", { html: furiganaToRuby(ex.furigana) }) : ex.ja),
        el("div", { class: "row", style: "margin-top:4px" },
          el("button", { class: "play", onclick: () => speak(ex.ja) }, "🗣"),
          ex.en ? el("span", { class: "zh" }, ex.en) : null),
      )),
    ),
  );

  const star = el("button", {
    class: `fav-btn${favHas(g.id) ? " active" : ""}`, title: "收藏",
    onclick: (e) => { e.stopPropagation(); star.classList.toggle("active", favToggle(g.id)); },
  }, "★");

  const item = el("div", {
    class: "acc", "data-gid": g.id,
    "data-search": `${g.pattern} ${g.formation ?? ""} ${g.zh?.note ?? ""} ${g.meaningEn ?? ""}`.toLowerCase(),
  },
    el("div", {
      class: "acc-head", onclick: () => item.classList.toggle("open"),
    },
      el("span", { class: "num" }, String(k + 1).padStart(2, "0")),
      el("div", {},
        el("h3", { class: "jp" }, g.pattern),
        el("div", { class: "de" }, g.zh?.note ? g.zh.note.slice(0, 40) : (g.meaningEn ?? "")),
      ),
      star,
      el("span", { class: "arrow" }, "▾"),
    ),
    body,
  );
  return item;
}
