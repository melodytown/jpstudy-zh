// 阅读库（路由视图）：按单元的分级读本 + 点词弹义（.gl → .gl-bubble）
// 版式 1:1 对齐参考站 reading 页交互
import { el, getJSON, playAudio, speak, audioBtn } from "./lib.js";

const LEVELS = ["全部", "N5", "N4", "N3", "N2", "N1"];
let bubble = null;

export async function render(view) {
  const index = await getJSON("data/index.json");
  view.textContent = ""; // 读本内“回阅读库”是视图内重渲染，必须先清干净
  let level = "全部";

  const chips = el("div", { class: "lh-filters" });
  for (const lv of LEVELS) {
    const b = el("button", {
      class: `lh-chip${lv === level ? " active" : ""}`,
      onclick: () => {
        level = lv;
        for (const c of chips.children) c.classList.toggle("active", c.textContent === lv);
        drawList();
      },
    }, lv);
    chips.append(b);
  }
  const listHost = el("div", {});
  view.append(
    el("div", { class: "kicker" }, "よむ · 阅读"),
    el("h1", { class: "page" }, "阅读库"),
    el("div", { class: "dim", style: "margin-bottom:16px" },
      `${index.length} 个读本 · 按课分级 · 生词点一下看读音和意思`),
    chips, listHost,
  );

  function drawList() {
    listHost.textContent = "";
    const us = index.filter((u) => (level === "全部" || u.level === level) && u.sc > 0);
    listHost.append(el("div", { class: "rd-list" }, us.slice(0, 60).map((u) =>
      el("div", {
        class: "rd-card", onclick: () => openRead(view, index, u.id),
      },
        el("div", { class: "rd-card-head" },
          el("span", { class: "badge" }, u.level),
          el("span", { class: "dim small" }, u.id)),
        el("div", { class: "rd-card-title jp" }, (u.g.join(" / ") || "词汇课").slice(0, 30)),
        el("div", { class: "rd-card-meta" }, `${u.sc} 句 · 新词 ${u.wc} · ${u.first}…`),
      ))));
    if (us.length > 60) {
      listHost.append(el("div", { class: "dim small", style: "margin-top:12px" },
        `共 ${us.length} 个读本，先显示前 60 个（用检索找具体单元更快）`));
    }
  }
  drawList();
  window.scrollTo(0, 0);
}

// —— 读本正文：句子 + 点词弹义 ——
async function openRead(view, index, unitId) {
  const [unit, wordsLite] = await Promise.all([
    getJSON(`data/units/${unitId}.json`),
    getJSON("data/words-lite.json"),
  ]);
  const dict = new Map();
  for (const w of wordsLite) if (w.w?.length >= 2 && !dict.has(w.w)) dict.set(w.w, w);

  view.textContent = "";
  const pos = index.findIndex((u) => u.id === unitId);
  view.append(
    el("div", { class: "rd-back" },
      el("button", { class: "ghost", onclick: () => render(view) }, "← 回阅读库")),
    el("div", { class: "kicker" }, `${unit.level} · ${unit.id}`),
    el("h1", { class: "page" }, (unit.grammar.map((g) => g.pattern).join(" / ") || `第 ${unit.index} 课`)),
    el("div", { class: "rd-read-meta" }, `${unit.sentences.length} 句 · 点带点线的词看释义`),
    el("div", { class: "rd-text" }),
    el("div", { class: "row", style: "margin-top:24px" },
      pos > 0 ? el("button", { class: "ghost", onclick: () => openRead(view, index, index[pos - 1].id) }, "← 上一本") : null,
      el("div", { class: "spacer" }),
      el("a", { class: "btn primary", href: `#/unit/${unitId}` }, "去这一课学"),
      el("div", { class: "spacer" }),
      pos < index.length - 1 ? el("button", { class: "ghost", onclick: () => openRead(view, index, index[pos + 1].id) }, "下一本 →") : null,
    ),
  );

  const text = view.querySelector(".rd-text");
  for (const s of unit.sentences) {
    const p = el("div", { class: "rd-p" });
    p.append(glossSpans(s.ja, dict));
    p.append(el("div", { class: "row", style: "margin-top:2px" },
      s.audio ? audioBtn(s.audio) : el("button", { class: "play", onclick: () => speak(s.ja) }, "🗣"),
      el("button", { class: "play", onclick: () => speak(s.ja, { rate: 0.6 }) }, "🐢"),
      el("span", { class: "dim small" }, s.zh)));
    text.append(p);
  }
  window.scrollTo(0, 0);
}

// 在句子里找出词典词（最长匹配优先），包成可点的 .gl
function glossSpans(ja, dict) {
  const frag = document.createDocumentFragment();
  const marks = []; // [start, len, entry]
  for (const [surface, w] of dict) {
    let from = 0;
    for (;;) {
      const at = ja.indexOf(surface, from);
      if (at < 0) break;
      marks.push([at, surface.length, w]);
      from = at + 1;
    }
  }
  marks.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const used = new Array(ja.length).fill(false);
  const picked = [];
  for (const [at, len, w] of marks) {
    if (used[at] || used[at + len - 1]) continue;
    for (let i = at; i < at + len; i++) used[i] = true;
    picked.push([at, len, w]);
  }
  picked.sort((a, b) => a[0] - b[0]);
  let cur = 0;
  for (const [at, len, w] of picked) {
    if (at > cur) frag.append(document.createTextNode(ja.slice(cur, at)));
    const span = el("span", { class: "gl" }, ja.slice(at, at + len));
    span.addEventListener("click", (e) => {
      e.stopPropagation();
      showBubble(w, e.clientX, e.clientY);
    });
    frag.append(span);
    cur = at + len;
  }
  if (cur < ja.length) frag.append(document.createTextNode(ja.slice(cur)));
  return frag;
}

function showBubble(w, x, y) {
  bubble?.remove();
  bubble = el("div", { class: "gl-bubble", style: `left:${Math.min(x, innerWidth - 300)}px;top:${Math.min(y + 12, innerHeight - 170)}px` },
    el("div", { class: "gl-bubble-word jp" }, w.w),
    el("div", { class: "gl-bubble-mean" }, [w.r, w.p ? `音调 ${w.p}` : ""].filter(Boolean).join(" · ")),
    el("div", { class: "gl-bubble-mean" }, w.z),
    el("div", { class: "gl-bubble-actions" },
      el("button", {
        class: "play",
        onclick: () => (w.a ? playAudio(w.a) : speak(w.w)),
      }, w.a ? "▶" : "🗣"),
      el("button", { class: "play", onclick: () => speak(w.r || w.w, { rate: 0.6 }) }, "🐢"),
      w.u ? el("a", { class: "pp-link", href: `#/unit/${w.u}` }, `去 ${w.u} 学这个词 →`) : null,
    ),
  );
  document.body.append(bubble);
}

// 点空白 / Esc 关闭气泡
if (typeof document !== "undefined") {
  document.addEventListener("click", () => bubble?.remove());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") bubble?.remove(); });
}
