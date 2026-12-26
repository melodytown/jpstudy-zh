import { el } from "../core/dom.js";
import { outing, outingIds } from "../domain/aoba.js";
import { voice } from "./travel-ui.js";

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const at = (x, y, scale, svg) => `<g transform="translate(${x} ${y}) scale(${scale})">${svg}</g>`;
const tree = `<path d="M0 0v-47" stroke="#624536" stroke-width="7"/>
  <path d="M-29-16L-15-37H-23L-10-55H-16L0-84L19-55H11L25-37H16L30-16Z" fill="#277460"/>
  <path d="M0-84L19-55H11L25-37H16L30-16H0Z" fill="#195656"/>`;
export const bridge = `<path d="M-94 11Q0-45 94 11" fill="none" stroke="#853b31" stroke-width="13"/>
  <path d="M-94 7Q0-49 94 7M-94-9Q0-65 94-9" fill="none" stroke="#dc5740" stroke-width="6"/>
  ${repeat(9,i=>`<path d="M${(i-4)*23} ${-41+(i-4)**2*1.75}v25" stroke="#c84233" stroke-width="4"/>`)}`;
const gate = `<path d="M-63 0V-55H-47V0M47 0V-55H63V0" fill="#884932"/>
  <path d="M-74-56H74V-43H-74Z" fill="#af643d"/>
  <path d="M-85-56L-68-75H68L85-56Z" fill="#2b4859"/>
  <path d="M-24-62H24V-38H-24Z" fill="#ffde90"/>
  <text x="0" y="-44" text-anchor="middle" fill="#523624" font-size="16" font-weight="bold">公園</text>`;
const store = `<path d="M-60 0v-59H60V0Z" fill="#f2c18b"/>
  <path d="M-74-52l20-27H54l20 27Z" fill="#c2533b"/>
  <path d="M-49-38h51v31h-51ZM15-38h33V0H15Z" fill="#355769"/>
  <path d="M-25-38v31M-49-22H2M31-38V0" stroke="#ffe5a8" stroke-width="3"/>
  ${repeat(9,i=>`<path d="M${i*14-63}-53h14v12q-7 11-14 0Z" fill="${i%2?"#fff2c6":"#28776c"}"/>`)}`;
const windowFrame = `<path d="M-65 0v-68H65V0Z" fill="#724a3d"/><path d="M-58-60H58V-7H-58Z" fill="#74bdca"/>
  <path d="M-58-14l28-32 29 26 21-19 38 27v6H-58Z" fill="#377361"/>
  <path d="M0-65V0M-60-35H60" stroke="#fce0b9" stroke-width="5"/>
  <path d="M-72-1H72" stroke="#bd7047" stroke-width="8"/>`;
const sky = cloudy => `<path d="M0 0H480V180H0Z" fill="${cloudy ? "#9cbacc" : "#89d8e2"}"/>
  <circle cx="367" cy="43" r="27" fill="#fff2bc"/>
  <path d="M-5 70Q7 47 44 50Q58 15 94 48Q120 39 142 70M289 55Q298 39 322 40Q350 6 385 41Q408 33 440 55" fill="${cloudy ? "#6e8da6" : "#fff5d9"}"/>
  <path d="M0 92L90 51L142 75L229 15L308 75L359 63L480 99V152H0Z" fill="#527f8b"/>
  <path d="M178 50L229 15L280 54L247 42L234 48L222 36L210 46Z" fill="#f4f3de"/>
  <path d="M0 71Q61 91 132 80T275 100Q392 51 480 84V120H0Z" fill="#477c68"/>
  <path d="M0 110H480V180H0Z" fill="#398e9c"/>
  ${repeat(30,i=>`<path d="M${i*173%470} ${116+i*11%62}h${10+i%5*6}" stroke="#ace1d7" opacity=".76" stroke-width="2"/>`)}`;
const landscape = (view, rain) => sky(rain || view === "clouds") +
  (view === "gate" ? '<path d="M0 108H480V180H0Z" fill="#8da958"/><path d="M191 109H284L344 180H119Z" fill="#eaca92"/>' :
    '<path d="M0 111Q86 120 117 164L103 179H0ZM480 118Q430 115 367 162L380 180H480Z" fill="#6e9759"/>') +
  at(28,163,1.45,tree) + at(72,139,.95,tree) + at(439,164,1.25,tree) +
  (view === "bridge" ? at(240,146,1.5,bridge) : "") +
  (rain ? repeat(39,i=>`<path d="M${i*73%486} ${i*31%180}l-6 14" stroke="#ebffff" opacity=".68" stroke-width="2"/>`) : "");

export function outingMap(visits) {
  const icons = [gate, at(-38,0,.94,tree)+at(22,-8,.76,bridge), windowFrame, store];
  const points = [[105,118],[374,118],[374,248],[105,248]];
  const html = `<svg viewBox="0 0 480 310" aria-hidden="true">
    ${sky(false)}
    <path d="M0 92Q170 137 255 115T480 98V128H0Z" fill="#8da958"/>
    <path d="M0 173q230 33 480-6v150H0Z" fill="#b6cc7e"/>
    <path d="M0 118Q168 131 200 167T290 315" stroke="#398e9c" stroke-width="44" fill="none"/>
    <path d="M105 118H374V244H105" stroke="#ffe5ad" stroke-width="15" fill="none" stroke-linejoin="round"/>
    <path d="M105 118H374V244H105" stroke="#b46847" stroke-width="4" fill="none" stroke-dasharray="6 8"/>
    ${at(240,247,.45,bridge)}
    ${[22,188,309,462].map((x,i)=>at(x,214+i%2*25,.66,tree)).join("")}
    ${points.map(([x,y],i)=>at(x,y,.86,icons[i])).join("")}
    </svg>`;
  const map = el("div", { class: "aoba-map outing-map", html, role: "group", "aria-label": "夏日远足路线" });
  outingIds.forEach((id,i) => {
    const [x,y] = points[i];
    map.append(el("a", { class: "aoba-pin" + (visits[id] ? " visited" : ""), href: "#/unit/" + id,
      style: `left:${x/480*100}%;top:${(y+26)/310*100}%` },
      el("span", {}, (visits[id] ? "✓ " : (i+1)+" ") + outing[id].place)));
  });
  return map;
}

export function outingArt(id, view = "") {
  const station = id === "u054" || id === "u055";
  const subject = id === "u054" ? gate : id === "u055" ? bridge : "";
  const photo = (id === "u056" || id === "u057") && view !== "clouds";
  const frame = id === "u056" && !view
    ? '<path d="M0 0H480V180H0ZM117 0V180M362 0V180" fill="none" stroke="#714431" stroke-width="13"/>' : "";
  return el("div", { class: "aoba-front", html: `<svg viewBox="0 0 480 180" aria-hidden="true">
    ${landscape(id === "u054" ? "gate" : view || (station ? "" : "bridge"), photo)}
    ${station ? at(237,143,1.33,subject) : ""}
    ${frame}</svg>` });
}

export function postcard(visits) {
  const [label, jp, zh] = outing.u057.choices[visits.u057];
  const front = outingArt("u057", visits.u056);
  front.setAttribute("role", "img");
  front.setAttribute("aria-label", visits.u056 === "mountain" ? "明信片正面 · 云里的远山" : "明信片正面 · 雨中的红桥");
  const back = el("div", { class: "outing-back" },
    el("div", { class: "outing-address" },
      el("b", {}, visits.u057 === "saki" ? "さきさんへ" : "澪さんへ"),
      el("span", { class: "outing-stamp", "aria-hidden": "true" }, "青葉町")),
    voice(jp), el("details", { class: "small" }, el("summary", {}, "看译文"), zh));
  const turn = el("button", { class: "ghost", onclick: () => {
    const flip = !front.hidden;
    front.hidden = flip;
    back.hidden = !flip;
    turn.textContent = flip ? "看正面照片" : "翻到背面听留言";
  } }, "翻到背面听留言");
  back.hidden = true;
  return el("section", { class: "outing-card" }, front, back,
    el("div", {}, el("b", {}, label), turn));
}
