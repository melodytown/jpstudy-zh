export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const k in props) {
    if (!Object.hasOwn(props, k)) continue;
    const v = props[k];
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

export const qs = (k) => new URLSearchParams(location.search).get(k);

// 查词浮窗和词条链接共用，避免在当前课内重复加载并丢失练习。
export function focusWord(id) {
  const word = document.getElementById("word-" + id);
  if (!word) return false;
  const extra = word.closest("details");
  if (extra) extra.open = true;
  if (word.tagName === "TR") word.tabIndex = -1;
  word.focus({ preventScroll: true });
  word.scrollIntoView({ block: "center" });
  return true;
}

export function toast(msg) {
  const t = el("div", { class: "card small", style: "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99" }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 1600);
}
