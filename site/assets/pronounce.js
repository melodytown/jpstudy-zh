// 发音弹窗：长按 / 右键日文取词 → 弹出读音·音调·释义·播放
// 参考站 pronounce-popup 的交互模式（长按 500ms / contextmenu、按点取词），日语版查表代替音节切分

// 只在这些区域取词（正文类），按钮/输入框等 UI 不劫持
import { el, focusWord } from "./core/dom.js";
import { wordIndex } from "./domain/dictionary.js";
import { wordButton, slowButton } from "./components/audio-button.js";
const SCOPE = "#main";
const JP_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]/u;

let bubble = null;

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

  const word = (await wordIndex()).at(run, at - s);
  return word ? { ...word, matched: word.w } : { w: run, r: "", z: "", matched: run, bare: true };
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
      wordButton(entry),
      slowButton(entry.r || entry.w),
      entry.u ? el("a", { class: "pp-link", href: `#/unit/${entry.u}/${entry.i}`,
        onclick: e => {
          if (!e.ctrlKey && !e.metaKey && !e.shiftKey && focusWord(entry.i)) {
            e.preventDefault();
            close();
          }
        } }, `去 ${entry.u} 学 →`) : null,
    ),
  );
  document.body.append(bubble);
}

function close() {
  bubble?.remove();
  bubble = null;
}

export function initPronounce(signal) {
  // 桌面：右键取词
  document.addEventListener("contextmenu", async (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(SCOPE)) return;
    if (e.target.closest?.("button, a, input, textarea, select")) return;
    e.preventDefault();
    const entry = await wordAt(e.clientX, e.clientY);
    if (signal.aborted) return;
    if (entry) showPop(entry, e.clientX, e.clientY);
    else close();
  }, { signal });

  // 移动：长按 500ms 取词
  let timer = null;
  let startPt = null;
  signal.addEventListener("abort", () => { clearTimeout(timer); close(); }, { once: true });
  document.addEventListener("touchstart", (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(SCOPE)) return;
    if (e.target.closest?.("button, a, input, textarea, select")) return;
    const t = e.touches[0];
    startPt = { x: t.clientX, y: t.clientY };
    timer = setTimeout(async () => {
      const entry = await wordAt(startPt.x, startPt.y);
      if (!signal.aborted && entry) showPop(entry, startPt.x, startPt.y);
    }, 500);
  }, { passive: true, signal });
  document.addEventListener("touchend", () => clearTimeout(timer), { passive: true, signal });
  document.addEventListener("touchmove", () => clearTimeout(timer), { passive: true, signal });

  // 关闭：点空白 / Esc / 滚动
  document.addEventListener("click", (e) => {
    if (bubble && e.target instanceof Element && !e.target.closest(".pron-pop")) close();
  }, { signal });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); }, { signal });
  window.addEventListener("scroll", close, { passive: true, signal });
}
