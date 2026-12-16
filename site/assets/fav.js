import { preferences } from "./storage/preferences.js";

export const favList = preferences.favorites;
export function favHas(id) { return favList().includes(id); }
export function favToggle(id) {
  const l = favList();
  const i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else l.push(id);
  preferences.setFavorites(l);
  return i < 0; // true = 已收藏
}
