import { el } from "../core/dom.js";
import { detourIds, entry } from "../domain/detour.js";
import { north, northIds, cities, exits } from "../domain/north.js";

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const at = (x, y, k, shape) => `<g transform="translate(${x} ${y}) scale(${k})">${shape}</g>`;
export const pine = `<path d="M-4 0v-38h8V0Z" fill="#473d47"/><path d="M0-83l18 34h-7l15 24h-9l15 17h-64l15-17h-9l15-24h-7Z" fill="#246467"/>
  <path d="M0-83l18 34h-7l15 24h-9l15 17H0Z" fill="#144455"/>
  <path d="M0-83l11 22-10-6-8 6Z" fill="#fff4da"/>`;
const clock = `<path d="M-82-1v-65H82v64Z" fill="#f5dbb0"/>
  <path d="M-90-60l18-29H72l18 29Z" fill="#9c3e34"/>
  ${repeat(6,i=>`<path d="M${-73+i*26}-49h12v15h-12Zm0 22h12v16h-12Z" fill="#33566b"/>`)}
  <path d="M-31-2v-77l31-20 31 20V-2Z" fill="#fff1cc"/>
  <path d="M-22-77v-36h44v36Z" fill="#ffe4af"/>
  <path d="M-29-108l13-17L0-141l16 16 13 17ZM-38-56L0-86l38 30-9 2L0-73l-29 19Z" fill="#c8533a"/>
  <path d="M0-141v-15" stroke="#5b4235" stroke-width="3"/>
  <circle cy="-95" r="13" stroke="#384655" stroke-width="2" fill="#fff5e0"/>
  <path d="M0-105v10l7 4" stroke="#3b4353" stroke-width="2" fill="none"/>
  <path d="M-14-2v-28q14-24 28 0v28Z" fill="#983d32"/><path d="M-2-31h4v29h-4Z" fill="#f7bd72"/>`;
const canal = `<path d="M0 117H480V180H0Z" fill="#498b9b"/>
  <path d="M0 173L273 116h-273ZM480 154L326 116h154Z" fill="#d4ab81"/>
  ${repeat(4,i=>at(60+i*55,153-i*11,1-i*.12,`<path d="M-59 0v-47L0-82l59 35v32Z" fill="${i%2?"#86685c":"#bc6954"}"/>
    <path d="M-65-44L0-86l65 42-9 1L0-71l-54 31Z" fill="#34485a"/>
    <path d="M-30-38h14v16h-14Zm28 0h14v16H-2Zm28 0h14v16H26Z" fill="#ffcf78"/>`))}
  ${repeat(6,i=>at(454-i*24,147-i*6,1-i*.12,'<path d="M-2 0v-55h4V0Z" fill="#274359"/><path d="M-8-55h16l-3 16h-10Z" fill="#ffe19d" stroke="#274359" stroke-width="3"/>'))}
  ${repeat(16,i=>`<path d="M${112+i*59%230} ${170-i*7%32}h${9+i%4*7}" stroke="#ffda90" stroke-width="2"/>`)}`;
export const train = `<path d="M0-42h273q23 0 40 38H0Z" fill="#fff6d8"/>
  <path d="M0-35h280q11 2 20 18H0Z" fill="#235265"/>
  <path d="M0-15h305l3 5H0Z" fill="#da5d42"/>
  ${repeat(12,i=>`<path d="M${i*23+3}-35v18" stroke="#fff6d8" stroke-width="4"/>`)}
  <path d="M15-3h271" stroke="#363943" stroke-width="7"/>`;

export function vista(city, rail = false) {
  const port = city === "otaru";
  const sky = port ? "#f6b790" : "#91cfdd";
  const scene = `<svg viewBox="0 0 480 180" aria-hidden="true">
    <rect width="480" height="180" fill="${sky}"/>
    <circle cx="${port?326:115}" cy="41" r="26" fill="#fff1be"/>
    <path d="M-9 53Q5 32 36 35Q59 0 97 30Q133 26 143 53M345 51Q366 31 389 34Q416 9 446 31Q474 24 494 51" fill="#fff4d9"/>
    <path d="M0 85L90 48L155 75L205 39L324 90L396 52L480 71V156H0Z" fill="#557c91"/>
    <path d="M171 64L205 39L254 60L220 55L207 59L193 54Z" fill="#fff6df"/>
    <path d="M0 78Q110 127 238 84T480 89V180H0Z" fill="#47786b"/>
    ${port || !city ? canal : '<path d="M0 134H480V180H0Z" fill="#e9b25d"/><path d="M262 134h58l68 46H203Z" fill="#fbe5ad"/>'}
    ${port ? "" : at(city ? 282 : 332,145,.92,clock)}
    ${[0,44,419,474].map((x,i)=>at(x,157,1.25-i%2*.5,pine)).join("")}
    ${rail ? '<path d="M0 167H480" stroke="#363943" stroke-width="7"/>'+at(0,163,1,train) : ""}
    </svg>`;
  return el("div", { class: "aoba-front north-vista", role: "img",
    "aria-label": (port ? "小樽运河" : city ? "札幌钟楼" : "小樽运河与札幌钟楼") + (rail ? "与北行列车" : ""), html: scene });
}

export function ticket(visits, compact = false) {
  const city = cities[visits.u058];
  const data = [
    ["会合", exits[visits.u059]], ["票封", visits.u060 && (visits.u060 === "red" ? "红色" : "蓝色")],
    ["午餐", visits.u061 && (visits.u061 === "fish" ? "鱼料理" : "肉料理")],
    ["饮品", visits.u062 && (visits.u062 === "tea" ? "热茶" : "凉水")],
  ];
  return el("section", { class: "north-ticket", "aria-label": "北海道旅行票" },
    vista(visits.u058, true),
    el("div", { class: "north-dest" }, el("b", {}, "青叶町　→　" + (city || "北海道")),
      el("span", {}, visits.u058 ? "周六出发" : "待定出发日")),
    el("div", { class: "north-fields" }, data.map(([label, value]) =>
      el("div", {}, el("small", {}, label), el("b", {}, value || "—")))),
    compact ? el("a", { class: "north-return", href: "#/aoba/north" }, "翻开北海道行程 →")
      : el("div", { class: "north-hops" }, northIds.map((id, i) =>
        el("a", { href: "#/unit/" + id, class: visits[id] ? "visited" : "",
          "aria-label": id.slice(1) + " " + north[id].goal + (visits[id] ? " 已到访" : "") },
          el("b", {}, visits[id] ? "✓" : String(i+1)), ["约定","认路","装票","会合","午餐"][i]))));
}

export function itinerary(visits, compact = false) {
  const pages = [
    ["入住", "u063", "u064", "u065", "u066"],
    ["改道", "u067", "u068", "u069", "u070", "u071"],
    ["返程", "u072", "u073"],
  ];
  return el("section", { class: "north-ticket detour-book", "aria-label": "北海道旅行手记" },
    compact ? null : vista(visits.u058, true),
    el("div", { class: "north-dest" }, el("b", {}, (cities[visits.u058] || "北海道") + " · 旅行手记"),
      el("span", {}, "063 — 073")),
    pages.map(([title, ...ids]) => el("div", { class: "detour-row" }, el("b", {}, title),
      el("div", {}, ids.map(id => el("a", { href: "#/unit/" + id, class: visits[id] ? "visited" : "" },
        entry(visits, id) || id.slice(1)))))),
    compact ? el("a", { class: "north-return", href: "#/aoba/detour" },
      "翻开旅行手记 · " + detourIds.filter(id => visits[id]).length + " / " + detourIds.length + " →") : null);
}

export function envelope(color, packed, sealed = false) {
  return el("div", { class: "north-envelope " + color },
    color !== "plain" ? el("span", {}, color === "red" ? "红信封" : "蓝信封") : null,
    sealed ? null : el("div", { class: "north-stub" }, (packed ? "✓　" : "") + "乗車券　× 2"),
    el("div", { class: sealed ? "north-fold sealed" : "north-fold" }, el("b", { lang: "ja" }, packed ? "切符" : "？")));
}

export function dispenser(left, right) {
  return el("div", { class: "north-machine" },
    el("div", { class: "north-keys" }, left, right),
    el("div", { class: "north-spouts", "aria-hidden": "true" }, el("i"), el("i")),
    el("div", { class: "north-tray" }, el("span", { class: "north-cup" })));
}
