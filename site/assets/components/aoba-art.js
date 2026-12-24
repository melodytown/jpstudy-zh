import { el } from "../core/dom.js";
import { blocks, defaults, town } from "../domain/aoba.js";

// 统一用街区坐标绘制场景和道路，标牌用 HTML 保留键盘焦点与移动端字号。
const roof = (color, shade) => `<path fill="${shade}" d="M-56 0L-32-28H38L58-1V6H-56Z"/>
  <path d="M-56 0L-36-28H32L51 0Z" fill="${color}"/>
  <path d="M-47-7H42M-42-15H38M-37-23H34" stroke="#fff6d3" stroke-width="2" opacity=".35"/>`;
const glass = (x, y, w=18, h=18) => `<g transform="translate(${x} ${y})">
  <rect width="${w}" height="${h}" fill="#477880" stroke="#865237" stroke-width="2"/>
  <path d="M2 2H${w-2}L2 ${h-3}Z" fill="#a6c4bc"/>
  <path d="M${w/2} 0v${h}" stroke="#ffefbc" stroke-width="2"/></g>`;
const door = `<path d="M-10 9h20v31h-20Z" fill="#855535"/><path d="M-6 13H6V25H-6Z" fill="#ffd583"/><circle cx="6" cy="31" r="1.8" fill="#fff4c0"/>`;
const shop = (color, sign) => `
  <path d="M-46-12h92v52h-92Z" fill="#ffe5ad"/><path d="M46-12l9 7v45h-9Z" fill="#ca9763"/>
  ${glass(-39,8,23,24)}${glass(16,8,23,24)}${door}
  <path d="M-51-15h102v6H-51Z" fill="#69413a"/>
  <path d="M-47-10h94l8 16H-55Z" fill="${color}"/>
  <path d="M-39-10l-7 16m26-16l-3 16m23-16V6m20-16l3 16m16-16l7 16" stroke="#fff2ce" stroke-width="10"/>
  <path d="M-52 6h105" stroke="#845439" stroke-width="2"/>
  <rect x="-24" y="-36" width="48" height="24" rx="5" fill="${color}" stroke="#fff0c7" stroke-width="3"/>${sign}`;

const buildings = {
  u042: shop("#ae4741", `<path d="M-13-26H13v10H-13Z" fill="#ffe7a5"/><path d="M0-16v-10q-15-11-11-2l11 2q15-11 11-2l-11 2" fill="none" stroke="#fff4c4" stroke-width="3"/>`),
  u043: `<path d="M-46-24h92v64h-92Z" fill="#ffefc9"/>
    <path d="M-56-22l23-19h66l23 19Z" fill="#b65233"/><path d="M-56-21H56" stroke="#7d3f2e" stroke-width="5"/>
    ${[-36,-9,18].map(x=>glass(x,-14)).join("")}${glass(-36,15)}${glass(18,15)}${door}
    <path d="M-50 7H50" stroke="#986646" stroke-width="5"/><path d="M-41-5v10m9-10V5m9-10V5M23-5V5m9-10V5m9-10V5" stroke="#795440" stroke-width="2"/>`,
  u044: shop("#c47a28", `<rect x="-16" y="-30" width="32" height="12" rx="6" fill="#fff0be"/>
    <path d="M-9-30l3 6m5-6l3 6m5-6l3 6" stroke="#c67726" stroke-width="2.5"/>`),
  u045: shop("#377383", `<path d="M-17-22l6 1l20-10q9-3 6 2L-7-16l-10-2Zm15-2l-7-6l4-2l11 5Z" fill="#fff7cb"/>`),
  u046: `<path d="M-49-2h98v42h-98Z" fill="#fff1cc"/>${roof("#457367","#285953")}
    ${glass(-39,12,23,19)}${glass(16,12,23,19)}${door}
    <path d="M-17-20L0-38l17 18V7h-34Z" fill="#f9d290"/><path d="M-22-17L0-40l22 23" stroke="#30544c" stroke-width="5" fill="none"/>
    <circle cy="-12" r="10" stroke="#6d4e38" stroke-width="2.5" fill="#fff7cf"/><path d="M0-19v7l6 3" fill="none" stroke="#554537" stroke-width="2"/>`,
  u047: `<path d="M-47-4h94v44h-94Z" fill="#e5d5b3"/>${roof("#486b81","#234554")}
    <path d="M-36 12h72v28h-72Z" fill="#264d59"/><path d="M-21 13v27m21-27v27m21-27v27" stroke="#ccd6c3" stroke-width="4"/>
    <rect x="-27" y="-16" width="54" height="20" rx="3" fill="#fff9da"/><text y="-1" text-anchor="middle" font-size="15" font-weight="bold" fill="#1f4e59">青葉駅</text>`,
};
const tree = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">
  <ellipse cy="14" rx="12" ry="5" fill="#789754"/><path d="M0 2v12" stroke="#855036" stroke-width="4"/>
  <circle cy="-4" r="13" fill="#33765c"/><circle cx="-4" cy="-9" r="10" fill="#75a851"/></g>`;

export function townMap(visits, { path = [], onPick = null } = {}) {
  const base = `<svg viewBox="0 0 480 336" aria-hidden="true">
    <path d="M0 0h480v336H0Z" fill="#bad18a"/>
    <path d="M-5 5Q143 42 270 10T490 20" stroke="#69b4bc" stroke-width="24" fill="none"/>
    <path d="M0 4Q143 41 270 9T490 19" stroke="#cde6cb" stroke-width="2" stroke-dasharray="18 12" fill="none"/>
    <path d="M160 0V336M320 0V336M0 165H480" stroke="#d1ac79" stroke-width="32"/>
    <path d="M160 0V336M320 0V336M0 165H480" stroke="#f7e4be" stroke-width="27"/>
    <path d="M0 316H480" stroke="#907864" stroke-width="20" stroke-dasharray="6 7"/>
    <path d="M0 310H480M0 322H480" stroke="#5e594c" stroke-width="3"/>
    <g transform="translate(26 300)">
      <rect width="156" height="27" rx="6" fill="#fff8da" stroke="#56686b" stroke-width="2"/>
      <path d="M0 20h156" stroke="#bf5633" stroke-width="4"/>
      ${Array.from({length:10},(_,i)=>`<rect x="${6+i*15}" y="4" width="10" height="11" rx="1" fill="#285868"/>`).join("")}
    </g>
    ${blocks.flatMap((row, j) => row.map((id,i)=>`<g transform="translate(${80+i*160} ${72+j*142})">
      <rect x="-62" y="-39" width="124" height="109" rx="12" fill="#e0d8a0"/>
      <ellipse cx="5" cy="37" rx="55" ry="8" fill="#a5a568"/>
      ${buildings[id]}${tree(-54,23,.85)}${tree(54,11,.86)}
    </g>`)).join("")}
    ${[30,65,234,264,438].map(x=>tree(x,16,.8)).join("")}
    <g stroke="#fff9e9" stroke-width="4">${[132,188,292,348].map(x=>`<path d="M${x} 155v20m5-20v20m5-20v20"/>`).join("")}</g>
    ${path.length > 1 ? `<path d="${path[1] === "u044" ? "M400 180V165H240V180" : "M400 180V147"}${path.length === 3 ? (path[1] === "u044" ? "V147" : "H320V165H240V147") : ""}" fill="none" stroke="#b04a2b" stroke-width="6" stroke-linecap="round" stroke-dasharray="7 9"/>` : ""}
    </svg>`;
  const map = el("div", { class: "aoba-map", html: base, role: "group", "aria-label": "青叶町街区地图" });
  for (const [j, row] of blocks.entries()) {
    for (const [i, id] of row.entries()) {
      const num = path.indexOf(id);
      const checked = visits[id] && !onPick;
      const label = town[id].place;
      const active = num >= 0;
      map.append(el(onPick ? "button" : "a", {
        class: "aoba-pin" + (active ? " here" : checked ? " visited" : ""),
        style: `left:${(i + .5) / 3 * 100}%;top:${(125+j*142)/336*100}%`,
        "aria-label": label + (checked ? " · 已到访" : ""),
        ...(onPick ? { onclick: () => onPick(id) } : { href: "#/unit/" + id }),
      }, el("span", {}, (num >= 0 ? (num + 1) + " " : checked ? "✓ " : "") + label)));
    }
  }
  return map;
}

const wood = "#855039";
export const fabrics = { pine: "#33766c", ochre: "#dd9a35", coral: "#bb5745", indigo: "#39657a", clay: "#b9543d", bare: "#daaf78" };
const bookcase = `<rect x="0" y="57" width="100" height="135" rx="3" fill="#704530"/>
  <path d="M6 65h88v117H6Z" fill="#50382e"/>
  ${[0,1,2].map(j => `<g transform="translate(0 ${92+40*j})">
    ${Array.from({length:9-j*2},(_,i)=>`<rect x="${9+i*9}" y="-${16+(i+2*j)%4*3}" width="8" height="${18+(i+2*j)%4*3}" rx="1" fill="${["#f5d18e","#cd7056","#6b9d8c","#fdf1d3","#48767d"][(i+j)%5]}"/>`).join("")}
    <path d="M5 4h90" stroke="#b77a4d" stroke-width="6"/></g>`).join("")}
  <path d="M-4 56h108" stroke="#ab6c40" stroke-width="9"/>
  <path d="M12 33h28l-4 18H16Z" fill="#c26039"/>
  <path d="M26 35Q-3 32 6 16Q20 11 26 35Q17 2 34 6Q39 19 26 35Q51 4 52 23Q48 34 26 35" fill="#41815b"/>`;
const desk = `<path d="M-3 139h110v10H-3Z" fill="#985833"/>
  <path d="M6 148v42m92-42v42" stroke="#6d4230" stroke-width="7"/>
  <path d="M36 170h35v27H36z" fill="#a36443"/><rect x="28" y="152" rx="5" width="51" height="30" fill="#345f5c"/>
  <path d="M13 139l-7-21l20-15" stroke="#383c37" stroke-width="4" fill="none"/>
  <path d="M20 112l14-12l11 16l-22 6Z" fill="#bf5035"/>
  <path d="M22 122l23-6l20 22H19" fill="#fff7c2" opacity=".65"/>`;

export function apartment(room, visits, memories = {}) {
  const { desk: side, curtains, rug } = { ...defaults, ...room };
  const cloth = fabrics[curtains];
  const deskX = side === "left" ? 22 : 358;
  const shelfX = 380 - deskX;
  const souvenir = memories.photo || memories.card;
  const scene = `<svg viewBox="0 0 480 277" role="img" aria-label="青叶町公寓，书桌靠${side === "left" ? "左" : "右"}，书架在另一侧">
    <rect width="480" height="277" fill="#f8e2b4"/>
    <path d="M0 0h480v14H0ZM0 166h480v12H0Z" fill="#99613e"/>
    <path d="M0 177h480v100H0Z" fill="#d79a63"/>
    <path d="M0 193h480M0 215h480M0 242h480M50 177l-45 100m148-100l-20 100m108-100v100m86-100l20 100m83-100l45 100" stroke="#b4784a" stroke-width="2" fill="none"/>
    <rect x="151" y="25" width="178" height="120" fill="${visits.u053 ? "#32466d" : "#9cd0d3"}"/>
    <circle cx="286" cy="61" r="20" fill="#fff4c7"/>
    <path d="M151 103L203 63L265 100L290 81L329 97V145H151Z" fill="#61998a"/>
    <path d="M170 145v-30h42V93h41v37h36v-28h40v43Z" fill="#f9cf91"/>
    <path d="M167 115l24-19l25 19m-11-21l28-20l28 20m21 10l26-19l21 19" fill="#ba5b40"/>
    <path d="M151 25h178v120H151ZM240 26v119M151 89h178" fill="none" stroke="#81573b" stroke-width="6"/>
    <path d="M137 17h62l-26 85l15 52h-51zm206 0h-62l26 85l-15 52h51z" fill="${cloth}"/>
    <path d="M152 22l-2 130m24-132l-12 81l9 53m153-133l5 131m-25-130l11 77l-8 55" fill="none" stroke="#fffbea" opacity=".23" stroke-width="5"/>
    <path d="M137 101h38m130 0h38" stroke="#fce29a" stroke-width="7"/>
    ${visits.u053 ? `<path d="M180 32q60 40 120 0" fill="none" stroke="#442c36" stroke-width="2"/>
      ${[190,213,240,267,290].map((x,i)=>`<rect x="${x-6}" y="${40+6*(2-Math.abs(i-2))}" width="12" height="17" rx="5" fill="${i%2 ? "#f56251" : "#ffca62"}"/>`).join("")}` : ""}
    <path d="M240 0v25" stroke="#674531" stroke-width="4"/>
    <path d="M206 47q34-54 68 0Z" fill="#cc722b"/><ellipse cx="240" cy="47" rx="34" ry="5" fill="#fff6b7"/>
    ${rug === "bare" ? "" : `<path d="M139 191h202l63 73H76Z" fill="${fabrics[rug]}"/>
    <path d="M145 198h190l50 59H95Z" fill="none" stroke="#f5d492" stroke-width="3" stroke-dasharray="6 4"/>`}
    <g transform="translate(${shelfX} 0)">${bookcase}
      ${visits.u042 ? `<g transform="rotate(-7 75 41)"><path d="M59 31h34v21H59Z" fill="#fff3c3"/><circle cx="85" cy="36" r="3" fill="#bd4f31"/><path d="M64 39h12m-12 6h23" stroke="#b87444" stroke-width="2"/></g>` : ""}
      ${visits.u045 ? '<rect x="59" y="152" width="31" height="21" fill="#d78c4e"/><path d="M69 151v-5h12v5" fill="none" stroke="#222" stroke-width="3"/>' : ""}
    </g>
    <g transform="translate(${deskX} 0)">${desk}
      ${visits.u046 ? '<path d="M49 124h46l6 15H44Z" fill="#fff8df"/><path d="M54 130h28m-27 4h20" stroke="#aa604c" stroke-width="2"/><circle cx="90" cy="132" r="4" fill="#b14936"/>' : ""}
      ${souvenir || visits.u047 ? `<rect x="34" y="48" width="60" height="49" fill="${wood}"/>
        <rect x="39" y="53" width="50" height="39" fill="#faf0c9"/>
        <path d="M42 88V57H86V88Z" fill="#98caca"/><circle cx="70" cy="66" r="7" fill="#ffcf81"/>
        <path d="M42 87L55 70L67 81L78 75L86 87Z" fill="#487956"/>
        ${visits.u047 ? '<path d="M40 64l45 17m-37 6l19-30" stroke="#fff2c1" stroke-width="4"/><circle cx="61" cy="72" r="4" fill="#c5502c"/>' : ""}` : ""}
    </g>
    <path d="M162 216v24m156-24v24" stroke="#704129" stroke-width="8"/>
    <ellipse cx="240" cy="216" rx="92" ry="24" fill="#74452e"/><ellipse cx="240" cy="210" rx="92" ry="23" fill="#d59354"/>
    <path d="M193 191h23v19q-11 6-23 0Z" fill="#ffedcd"/><ellipse cx="204.5" cy="191" rx="11.5" ry="4" fill="#815235"/>
    ${visits.u050 ? `<path d="M221 181h20l-2 24h-16Z" fill="#fff1dd"/><path d="M223 186h16l-2 17h-12Z" fill="${visits.u050 === "coffee" ? "#67362c" : "#c45a23"}"/><path d="M231 190l6-18h6" stroke="#d74539" fill="none" stroke-width="2"/>` : ""}
    ${visits.u044 ? `<ellipse cx="265" cy="208" rx="34" ry="11" fill="#fff2cc"/>
      ${visits.u044 === "cake" ? '<path d="M249 191l36 5l-10 17h-26Z" fill="#fff6df"/><path d="M250 202h31" stroke="#bf5138" stroke-width="4"/><circle cx="260" cy="191" r="6" fill="#d7463c"/>' : '<rect x="242" y="192" width="45" height="19" rx="10" fill="#ba6227"/><path d="M251 193l5 9m7-9l5 9m7-9l5 9" stroke="#ffcb75" stroke-width="3"/>'}` : ""}
  </svg>`;
  return el("div", { class: "aoba-flat", html: scene });
}

export function facade(id) {
  return el("div", { class: "aoba-front", html: `<svg viewBox="0 0 360 108" aria-hidden="true">
    <rect width="360" height="108" fill="#a5d4ce"/><circle cx="279" cy="24" r="19" fill="#fff0bf"/>
    <path d="M0 64L55 26L134 73L247 52L292 64L360 43V108H0Z" fill="#77a38a"/>
    <path d="M0 80h360v28H0Z" fill="#f7daaa"/>
    ${[16,50,94,266,311,343].map((x,i)=>tree(x,56+i%2*7,1.9)).join("")}
    <g transform="translate(180 48) scale(1.1)">${buildings[id]}</g></svg>` });
}
