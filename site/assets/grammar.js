// 语法手册（路由视图）：全部语法点手风琴 + 过滤 + 收藏星 + 深链 #/grammar/:id
// 版式 1:1 对齐参考站 grammar 页（.acc 手风琴体系）
import { el } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { furiganaToRuby } from "./components/ruby.js";
import { speak } from "./services/tts.js";
import { favList, favToggle } from "./fav.js";

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal, id } = {}) {
  const list = await getJSON("data/grammar.json");
  if (signal?.aborted) return;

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
  const favorites = new Set(favList());
  const items = list.map((g, k) => accItem(g, k, favorites.has(g.id), g.id === id));
  host.append(...items);

  function applyFilter(q) {
    q = q.trim().toLowerCase();
    let shown = 0;
    for (const item of host.children) {
      if (!(item instanceof HTMLElement) || !item.classList.contains("acc")) continue;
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
    host.querySelector(".acc.open")?.scrollIntoView({ block: "start" });
  }
}

function accBody(g) {
  const notes = g.zh?.note?.split("\n").filter(Boolean) ?? [];
  const tips = g.zh?.counter ?? [];
  return el("div", { class: "acc-body" },
    el("div", { class: "grammar-detail" },
      g.formation ? el("section", { class: "grammar-form" },
        el("div", { class: "grammar-label" }, el("h4", {}, "接续"), el("span", {}, g.tags.join(" · "))),
        el("div", {}, g.formation)) : null,
      notes.length ? el("section", {},
        el("h4", {}, "用法"), notes.map(text => el("p", {}, text))) : null,
      tips.length ? el("section", { class: "grammar-tips" },
        el("h4", {}, "易错点"), el("ul", {}, tips.map(tip => el("li", {}, tip)))) : null,
      el("section", { class: "grammar-examples" },
        el("h4", {}, "例句"),
        g.examples.map(ex => el("div", { class: "sentence" },
          el("div", {},
            el("div", { class: "ja jp", lang: "ja" },
              ex.furigana ? el("span", { html: furiganaToRuby(ex.furigana) }) : ex.ja),
            ex.zh ? el("div", { class: "zh" }, ex.zh) : null),
          el("button", { class: "play", "aria-label": "朗读例句：" + ex.ja, onclick: () => speak(ex.ja) }, "▶"),
        ))),
      el("a", { class: "grammar-course", href: `#/unit/${g.unitId}` },
        `前往第 ${Number(g.unitId.slice(1))} 课学习 →`),
    ),
  );
}

function accItem(g, k, favorite, expanded) {
  const star = el("button", {
    class: `fav-btn${favorite ? " active" : ""}`, title: "收藏",
    onclick: (e) => { e.stopPropagation(); star.classList.toggle("active", favToggle(g.id)); },
  }, "★");

  const item = el("div", {
    class: "acc", "data-gid": g.id,
    "data-search": `${g.pattern} ${g.formation ?? ""} ${g.zh?.note ?? ""} ${g.examples.map(e => e.ja + " " + e.zh).join(" ")}`.toLowerCase(),
  },
    el("div", {
      class: "acc-head", onclick: toggle,
    },
      el("span", { class: "num" }, String(k + 1).padStart(2, "0")),
      el("div", {},
        el("h3", { class: "jp" }, g.pattern),
        el("div", { class: "de" }, g.zh?.note?.split("\n")[0] ?? ""),
      ),
      star,
      el("span", { class: "arrow" }, "▾"),
    ),
  );
  if (expanded) toggle();
  return item;

  function toggle() {
    if (item.classList.toggle("open") && !item.querySelector(".acc-body")) item.append(accBody(g));
  }
}
