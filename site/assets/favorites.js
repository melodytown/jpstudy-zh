// 收藏夹（路由视图）：收藏的语法条目
import { el } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { favList, favToggle } from "./fav.js";

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  const list = await getJSON("data/grammar.json");
  if (signal?.aborted) return;
  const favs = new Set(favList());
  const mine = list.filter((g) => favs.has(g.id));

  view.append(
    el("div", { class: "kicker" }, "おきにいり · 收藏"),
    el("h1", { class: "page" }, "收藏"),
    el("div", { class: "dim", style: "margin-bottom:18px" }, `${mine.length} 条收藏 · 在语法手册点星标收藏`),
  );

  if (!mine.length) {
    view.append(el("div", { class: "card favorites-empty" },
      el("p", {}, "还没有收藏。到语法手册给难记的语法点加星标，它们会出现在这里。"),
      el("a", { class: "btn primary", href: "#/grammar" }, "去语法手册"),
    ));
    return;
  }

  for (const g of mine) {
    view.append(el("div", { class: "card", style: "display:flex;gap:14px;align-items:flex-start" },
      el("div", { style: "flex:1" },
        el("div", { class: "jp", style: "font-size:1.25rem;font-weight:600" }, g.pattern),
        el("div", { class: "dim small", style: "margin-top:4px" }, g.zh?.note ?? ""),
        el("div", { class: "row", style: "margin-top:10px" },
          el("a", { class: "btn ghost small", href: `#/grammar/${g.id}` }, "看讲解"),
          el("a", { class: "btn ghost small", href: `#/unit/${g.unitId}` }, `去 ${g.unitId}`)),
      ),
      el("button", {
        class: "fav-btn active", title: "取消收藏",
        onclick: (e) => { favToggle(g.id); e.target.closest(".card").remove(); },
      }, "★"),
    ));
  }
}
