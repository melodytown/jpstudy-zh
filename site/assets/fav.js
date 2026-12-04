// 收藏（localStorage）：目前收藏语法条目，id = 语法 id
const KEY = "favGrammar";

export function favList() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; }
}
export function favHas(id) { return favList().includes(id); }
export function favToggle(id) {
  const l = favList();
  const i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else l.push(id);
  localStorage.setItem(KEY, JSON.stringify(l));
  return i < 0; // true = 已收藏
}
