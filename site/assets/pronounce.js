// 发音弹窗：长按 / 右键日文取词 → 弹出读音·音调·释义·播放
// 参考站 pronounce-popup 的交互模式（长按 500ms / contextmenu、按点取词），日语版查表代替音节切分
import { el, getJSON, playAudio, speak } from "./lib.js";

// 只在这些区域取词（正文类），按钮/输入框等 UI 不劫持
const SCOPE = "#main";
const JP_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]/u;

let dict = null;      // surface → entry
let bubble = null;

async function ensureDict() {
  if (dict) return dict;
  const words = await getJSON("data/words-lite.json");
  dict = new Map();
  for (const w of words) {
    if (w.w?.length >= 1 && !dict.has(w.w)) dict.set(w.w, w);
  }
  return dict;
}

// 从点击点取词：caretRangeFromPoint → 文本节点 + 偏移 → 扩展成日文词串 → 词典最长匹配且覆盖点击位置
async function wordAt(x, y) {
  const range = document.caretRangeFromPoint?.(x, y);
  if (!range) return null;
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return null;
  const text = node.textContent ?? "";
  let at = range.startOffset;
  if (at >= text.length) at = text.length - 1;
  if (at < 0 || !JP_CHAR.test(text[at] ?? "")) return null;

  // 扩展成连续日文串
  let s = at, e = at;
  while (s > 0 && JP_CHAR.test(text[s - 1])) s--;
  while (e < text.length - 1 && JP_CHAR.test(text[e + 1])) e++;
  const run = text.slice(s, e + 1);

  const d = await ensureDict();
  let best = null;
  for (const [surface, w] of d) {
    if (surface.length < 1) continue;
    let from = 0;
    for (;;) {
      const hit = run.indexOf(surface, from);
      if (hit < 0) break;
      // 命中区间要覆盖点击位置
      if (hit <= at - s && at - s < hit + surface.length) {
        if (!best || surface.length > best.surface.length) best = { surface, w };
      }
      from = hit + 1;
    }
  }
  return best ? { ...best.w, matched: best.surface } : { w: run, r: "", z: "", matched: run, bare: true };
}

function showPop(entry, x, y) {
  bubble?.remove();
  const pos = entry.p ? `音调 ${entry.p}` : "";
  bubble = el("div", {
    class: "pron-pop",
    style: `left:${Math.min(Math.max(8, x - 110), innerWidth - 240)}px;top:${Math.min(y + 14, innerHeight - 190)}px`,
  },
    el("div", { class: "pp-word jp" }, entry.matched ?? entry.w),
    entry.r || pos
      ? el("div", { class: "pp-read" }, [entry.r, pos].filter(Boolean).join(" · "))
      : null,
    entry.z ? el("div", { class: "pp-mean" }, entry.z) : null,
    entry.bare
      ? el("div", { class: "pp-mean dim" }, "词表里没有这个词，可以听发音")
      : null,
    el("div", { class: "row", style: "margin-top:10px" },
      el("button", {
        class: "play",
        onclick: () => (entry.a ? playAudio(entry.a) : speak(entry.w)),
      }, entry.a ? "▶" : "🗣"),
      el("button", { class: "play", onclick: () => speak(entry.r || entry.w, { rate: 0.6 }) }, "🐢"),
      entry.u ? el("a", { class: "pp-link", href: `#/unit/${entry.u}` }, `去 ${entry.u} 学 →`) : null,
    ),
  );
  document.body.append(bubble);
}

function close() {
  bubble?.remove();
  bubble = null;
}

export function initPronounce() {
  // 桌面：右键取词
  document.addEventListener("contextmenu", async (e) => {
    if (!e.target.closest?.(SCOPE)) return;
    if (e.target.closest?.("button, a, input, textarea, select")) return;
    e.preventDefault();
    const entry = await wordAt(e.clientX, e.clientY);
    if (entry) showPop(entry, e.clientX, e.clientY);
    else close();
  });

  // 移动：长按 500ms 取词
  let timer = null;
  let startPt = null;
  document.addEventListener("touchstart", (e) => {
    if (!e.target.closest?.(SCOPE)) return;
    if (e.target.closest?.("button, a, input, textarea, select")) return;
    const t = e.touches[0];
    startPt = { x: t.clientX, y: t.clientY };
    timer = setTimeout(async () => {
      const entry = await wordAt(startPt.x, startPt.y);
      if (entry) showPop(entry, startPt.x, startPt.y);
    }, 500);
  }, { passive: true });
  document.addEventListener("touchend", () => clearTimeout(timer), { passive: true });
  document.addEventListener("touchmove", () => clearTimeout(timer), { passive: true });

  // 关闭：点空白 / Esc / 滚动
  document.addEventListener("click", (e) => {
    if (bubble && !e.target.closest?.(".pron-pop")) close();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  window.addEventListener("scroll", close, { passive: true });
}

if (typeof document !== "undefined") initPronounce();
