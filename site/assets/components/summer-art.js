import { el } from "../core/dom.js";
import { summer, summerIds } from "../domain/aoba.js";

// 咲的发髻和叶形发夹在门口、试饮台和茶会上保持一致。
export const sakiDrawing = `<ellipse cx="36" cy="35" rx="26" ry="28" fill="#492d30"/>
    <circle cx="48" cy="13" r="12" fill="#492d30"/>
    <path d="M9 74Q13 53 36 53T63 74" fill="#287469"/>
    <path d="M25 56l11 15 10-15" fill="#fff5cf"/>
    <path d="M16 32Q21 34 35 17Q38 29 55 32V40Q52 57 36 58Q20 57 16 40Z" fill="#ffcb9e"/>
    <path d="M21 39q4-6 9 0m12 0q4-6 9 0" stroke="#4a3030" fill="none" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M31 46q5 9 10 0Z" fill="#b74345"/>
    <g fill="#eb8f71"><ellipse cx="23" cy="45" rx="4" ry="2"/><ellipse cx="49" cy="45" rx="4" ry="2"/></g>
    <path d="M52 26Q41 24 46 15Q54 18 52 26Q56 15 63 21Q61 27 52 26Z" fill="#84c79a"/>
    <circle cx="52" cy="26" r="3" fill="#ffcf46"/>`;

export function sakiFace() {
  return el("span", { class: "mio-face", "aria-hidden": "true", html: `<svg viewBox="0 0 72 72">
    <circle cx="36" cy="36" r="36" fill="#ffdea4"/>
    ${sakiDrawing}</svg>` });
}

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const lantern = (x, y, lit) => `<g transform="translate(${x} ${y})">
  <path d="M0-10V17" stroke="#492539" stroke-width="4"/>
  <rect x="-9" y="-10" width="18" height="22" rx="7" fill="${lit ? "#ffc559" : "#ef6951"}"/>
  <path d="M-8-4h16m-16 6h16m-16 5h16" stroke="#a93739" opacity=".42"/>
  <path d="M-5-5v9" stroke="#ffefa9" stroke-width="3"/></g>`;
const bridge = `<path d="M-58 29Q0 1 58 29" fill="none" stroke="#f0ad6e" stroke-width="12"/>
  <path d="M-58 25Q0-3 58 25M-58 5Q0-23 58 5M-54 4v22m27-30v22M0-9v24m27-19v22M54 4v22" fill="none" stroke="#c64e3f" stroke-width="5"/>
  ${lantern(-54,-8,true)}${lantern(54,-8,true)}`;
const keys = `<rect x="-53" y="-21" width="106" height="50" rx="5" fill="#302338"/>
  ${repeat(12,i=>`<rect x="${-48+i*8}" y="2" width="7.6" height="20" fill="#fff0cf"/>`)}
  ${[1,2,4,5,6,8,9,11].map(i=>`<rect x="${-50+i*8}" y="1" width="5" height="13" fill="#2c1b2f"/>`).join("")}
  <path d="M-40 29v9m80-9v9" stroke="#392334" stroke-width="7"/>`;
export const camera = `<path d="M-38-18h20l6-12h24l6 12h20v48h-76Z" fill="#48344b"/>
  <path d="M-38-10h76V5h-76Z" fill="#d2aca0"/><circle r="22" cy="5" fill="#fff5d8"/><circle r="17" cy="5" fill="#314565"/>
  <circle r="9" cy="5" fill="#449693"/><circle cx="-5" cy="-1" r="4" fill="#ffecca"/>`;
function drink(coffee, sugar) {
  return `<ellipse cy="32" rx="48" ry="8" fill="#995054"/>
    <path d="M-26-30H26L20 31H-20Z" fill="#d8f4ee"/><path d="M-22-15H22L17 28H-17Z" fill="${coffee ? "#6b3227" : "#dc7137"}"/>
    <path d="M6-6L18-44h15" fill="none" stroke="#e95154" stroke-width="5"/>
    <path d="M-15-11l10-4 5 10-10 4ZM6-6l10 3-2 10-10-3Z" fill="#fff3cd" opacity=".7"/>
    ${repeat(sugar,i=>`<rect x="${31+i%2*13}" y="${17-13*Math.floor(i/2)}" width="12" height="12" rx="2" fill="#fffadd" stroke="#d3aa71"/>`)}`;
}
const icons = {
  u048: `<path d="M-56 28Q-28-10-9 8Q11-29 51 14V33H-56Z" fill="#458b74"/>
    <path d="M-52 17H51V34H-52Z" fill="#419aaa"/><path d="M-42 22h39m11 6h30" stroke="#b6e3d9" stroke-width="3"/>
    <path d="M-50-6Q-57-27-34-26Q-19-55 6-34Q29-42 35-20Q53-19 46-6Z" fill="#abb9d6"/>
    <path d="M-36-5Q-42-18-22-19Q-10-40 14-21Q38-21 38-5Z" fill="#697e9e"/>`,
  u049: `<path d="M-46-23h92v55h-92Z" fill="#c57b53"/><path d="M-55-17l12-18h86l12 18Z" fill="#344762"/>
    <path d="M-16-14H16V32H-16Z" fill="#6a3938"/><path class="summer-light" d="M-12-10H12V10H-12Z" fill="#ffda7e"/>
    <path class="summer-light" d="M-40-8h18V9h-18ZM22-8h18V9H22Z" fill="#ffe893"/><circle cx="9" cy="18" r="2" fill="#ffe384"/>
    <path class="summer-shoes" d="M-38 30l9-8 6 3v7h-15ZM-20 30l9-8 6 3v7h-15Z" fill="#283657"/>`,
  u050: `<path d="M-46-30v58m92-58v58" stroke="#663348" stroke-width="6"/>
    <path d="M-50 6h100v28H-50Z" fill="#da9358"/>
    ${repeat(7,i=>`<path d="M${-49+14*i}-33h14v21q-7 12-14 0Z" fill="${i%2?"#fff2c9":"#dd5244"}"/>`)}
    <g transform="translate(-10 2) scale(.42)">${drink(false,1)}</g><g transform="translate(17 2) scale(.42)">${drink(true,0)}</g>`,
  u051: `<path d="M-28-35H28V35H-28Z" fill="#dd514f"/><path d="M-23-18H23V27H-23Z" fill="#ffdc8d"/>
    <path d="M-22-31h44v9h-44Z" fill="#fff1c1"/><rect x="-16" y="-5" width="32" height="24" rx="4" fill="#267267"/>
    <path d="M-14 0q0-15 28 0" fill="none" stroke="#292c49" stroke-width="7"/>
    <circle cy="10" r="6" fill="#eaddb9"/><circle cy="10" r="3" fill="#435971"/>`,
  u052: `<path d="M-53-17H53V31H-53Z" fill="#ffdaa0"/><path d="M-58-14l9-14h98l9 14Z" fill="#374468"/>
    ${[-46,-30,18,34].map(x=>`<path d="M${x}-8h12v12h-12Zm0 18h12v12h-12Z" fill="#d57c3d"/>`).join("")}
    <path d="M-15-24L0-39L15-24V31H-15Z" fill="#9b584a"/><circle cy="-16" r="9" fill="#fff1bc"/>
    <path d="M0-22v6l5 2" fill="none" stroke="#372c46" stroke-width="2"/><path d="M-8 4H8V31H-8Z" fill="#ffe27d"/>`,
  u053: bridge,
};
function night(width) {
  return `<rect width="100%" height="100%" fill="#223555"/>
    <circle cx="${width-47}" cy="32" r="19" fill="#ffe9a3"/>
    ${repeat(30,i=>`<circle cx="${i*79%width}" cy="${i*31%81}" r="${i%3*.6+.4}" fill="#fff9cf"/>`)}
    <path d="M0 6Q${width/2} 58 ${width} 6" fill="none" stroke="#131d37" stroke-width="3"/>
    ${repeat(8,i=>lantern(width*(i+.5)/8, 15+25*Math.sin((i+.5)/8*Math.PI), i%2))}`;
}
const positions = [[80,99],[240,99],[400,99],[400,246],[240,246],[80,246]];
export function summerMap(visits) {
  const html = `<svg viewBox="0 0 480 340" aria-hidden="true">
    ${night(480)}
    <path d="M0 93Q90 76 180 88T480 80V340H0Z" fill="#29625f"/>
    <path d="M0 145Q136 125 332 162T480 121V340H0Z" fill="#255256"/>
    <path d="M0 177Q222 117 98 225Q42 276 103 351" fill="none" stroke="#337b95" stroke-width="90"/>
    <path d="M0 177Q222 117 98 225Q42 276 103 351" fill="none" stroke="#7cb6b8" stroke-width="3" stroke-dasharray="16 16"/>
    <path d="M80 99H400V246H80" stroke="#eeb879" stroke-width="5" stroke-linecap="round" stroke-dasharray="5 12" fill="none"/>
    ${positions.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
      <ellipse cy="23" rx="65" ry="19" fill="#0a3046" opacity=".5"/>
      ${icons[summerIds[i]]}</g>`).join("")}
    </svg>`;
  const map = el("div", { class: "aoba-map summer-map", role: "group", "aria-label": "夏夜茶会路线", html });
  summerIds.forEach((id,i) => {
    const [x,y] = positions[i];
    map.append(el("a", { class: "aoba-pin" + (visits[id] ? " visited" : ""), href: "#/unit/" + id,
      style: `left:${x/480*100}%;top:${(y+47)/340*100}%` },
      el("span", {}, (visits[id] ? "✓ " : (i+1)+" ") + summer[id].place)));
  });
  return map;
}

// 同一张纪念照也出现在到站回执和公寓里。只从固定选项组合图形。
export function summerArt(id, visits, choice = visits[id], sugar = 0) {
  const rainy = id === "u048";
  const finale = id === "u053";
  const motif = id === "u050" && choice ? drink(choice === "coffee", sugar)
    : choice === "photo" ? camera : choice === "duet" || choice === "piano" ? keys : icons[id];
  const friends = choice === "duet" ? ["#e68455", "#679da0"] : ["#e68455", "#679da0", "#ffcb6b"];
  const people = friends.map((color, i) =>
    `<g transform="translate(${(i-(friends.length-1)/2)*23} ${choice === "duet" ? -12 : i===1?-2:1})"><path d="M-10 12q0-31 20 0" fill="${color}"/>
      <circle cy="-9" r="11" fill="#402c41"/><circle cy="-7" r="8" fill="#f5bc8d"/>
      <path d="M-9-7Q-9-24 9-10L3-12L0-8L-3-11Z" fill="#402c41"/>
      <path d="M-3-5q3 3 6 0" stroke="#8e4840" fill="none"/></g>`).join("");
  const view = rainy ? '<rect width="360" height="132" fill="#8cafbb"/>'
    : night(360);
  const svg = `<svg viewBox="0 0 360 132" aria-hidden="true">
    ${view}
    <path d="M0 80L50 45L127 80L242 51L360 74V132H0Z" fill="${rainy?"#618a7f":"#344564"}"/>
    ${repeat(12,i=>`<g transform="translate(${i*32} ${76+(i*13)%18})"><path d="M-14 16V-8L0-18L14-8V16Z" fill="#345353"/><path d="M-9-5h6v9h-6Zm13 0h6v9H4Z" fill="#ffca80"/></g>`)}
    <path d="M0 98H360V132H0Z" fill="#27647b"/>
    ${repeat(20,i=>`<path d="M${i*47%360} ${101+i*7%30}h${6+i%3*5}" stroke="${i%3?"#51999d":"#f6b868"}" stroke-width="2"/>`)}
    <g transform="translate(180 81) scale(1.18)">
      ${finale && choice ? people : ""}
      <g transform="translate(0 ${finale && choice ? 12 : 0})">${motif}</g>
    </g></svg>`;
  return el("div", { class: "aoba-front summer-art" + (choice === "closed" ? " closed" : ""), html: svg });
}
