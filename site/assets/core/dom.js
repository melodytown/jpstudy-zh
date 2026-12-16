export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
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

export function toast(msg) {
  const t = el("div", { class: "card small", style: "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99" }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 1600);
}
