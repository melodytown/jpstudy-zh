import { el } from "../core/dom.js";
import { dayOf, shops, order } from "../domain/market.js";
import { stops } from "../domain/rail.js";
import { coastStops, photoScene, shirtInPhoto, diaryLine } from "../domain/coast.js";
import { picture, voice } from "./travel-ui.js";
import { terminal } from "./rail-art.js";
import { food, teaRoom } from "./menu-art.js";
import { view, gallery, checkout } from "./coast-art.js";

const titles = ["商店街的下午茶", "茶屋与试衣间", "从机场到青叶", "海岸步道", "天气改变了计划", "相册与归途", "退房那天"];

export function souvenir(id, choice, entries, orders) {
  switch (id) {
    case "u036": return view("sea");
    case "u037": return gallery(choice === "hills");
    case "u038": return view(choice === "hill" ? "hill" : "rain");
    case "u039": return view(photoScene(entries), shirtInPhoto(orders));
    case "u040": return null;
    case "u041": return checkout(true);
  }
}

function keepsake(day, orders, entries) {
  if (day === 1) {
    const foodKey = orders.u026 ? "split" : orders.u025?.split(".")[1] ?? orders.u024 ?? orders.u023
      ?? orders.u022?.split(".")[0] ?? orders.u021;
    return el("span", { class: "food-art", html: food(foodKey) });
  }
  if (day === 2) {
    const seat = orders.u031 ?? orders.u027;
    if (seat) return picture(teaRoom(seat === "garden"));
    return el("span", { class: "food-art", html: food(shirtInPhoto(orders) ?? orders.u028 ?? "slip") });
  }
  if (day === 3) return picture(terminal);
  const scene = Object.keys(coastStops).find(key => entries[key] && coastStops[key].day === day);
  const art = souvenir(scene, entries[scene], entries, orders);
  return art ? picture(art) : null;
}

// 每次翻开都从当前记录生成。只读，既不补写未学的课，也不发放挑战印章。
export function tripAlbum(entries, orders, current) {
  const pages = titles.map((title, i) => ({ title, day: i + 1, items: [] }));
  for (const id of Object.keys(shops)) {
    const item = order(id, orders[id]);
    pages[dayOf(id) - 1].items.push({ id, title: shops[id][2], item });
  }
  for (const [id, stop] of Object.entries({ ...stops, ...coastStops })) {
    pages[(stop.day ?? 3) - 1].items.push({ id, title: stop.title, item: stop.choices[entries[id]] });
  }
  const count = pages.filter(p => p.items.some(row => row.item)).length;
  const book = el("details", { class: "rail-journal trip-album" },
    el("summary", {}, "我的七日旅记　" + count + " / 7 天有记录"));
  for (const { title, day, items } of pages) {
    const rows = items.filter(row => row.item);
    const missing = items.find(row => !row.item);
    const page = el("details", { class: "album-page" },
      el("summary", {}, "第 " + day + " 天 · " + title, el("small", {}, rows.length + " / " + items.length)));
    if (rows.length) page.append(keepsake(day, orders, entries) ?? "");
    const diary = diaryLine(day, orders, entries);
    if (diary) page.append(el("div", { class: "album-diary" }, voice(diary[0]),
      el("details", { class: "small" }, el("summary", {}, "看译文"), diary[1])));
    if (rows.length) page.append(el("div", { class: "small dim" }, "当时说过的话"));
    for (const { id, item } of rows) {
      const caption = id === "u029" && orders.u030 === "refund" ? item.label + "（已退）" : item.label;
      page.append(el("article", {},
        el("a", { href: "#/unit/" + id }, id.slice(1) + "　" + caption + (id === current ? " · 当前" : " ↗")),
        voice(item.line), item.zh ? el("details", { class: "small" }, el("summary", {}, "看译文"), item.zh) : null));
    }
    if (missing) page.append(el("a", { href: "#/unit/" + missing.id }, "补一段旅程 · " + missing.title + " →"));
    book.append(page);
  }
  return book;
}
